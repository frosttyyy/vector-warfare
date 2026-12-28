// VECTOR WARFARE v1.7 — Overcrit and expanded slot perks (LL.Perks17).
// Overcrit: a crit can roll again for a second crit-damage multiplier. Chance = (Crit chance above 100%) × conversion + flat Overcrit chance.
// An Overcrit hit multiplies the crit hit by Crit Damage × (1 + Overcrit damage), so it stacks on top of the normal crit.
// Slot perks now have 4 tiers per gear slot: Rare = Minor (stat, scales with rarity), Epic = Signature, Legendary = Tactical, Mythic = Apex.
(function (LL) {
  const G = LL.G, L = LL.Loadout, M = LL.Meta, play = (n, a) => LL.Audio.play(n, a);
  const RI = r => LL.RARITIES.indexOf(r);
  const PK = LL.Perks17 = {};
  PK.MINOR_SCALE = [0, 1, 1.25, 1.5, 2]; // by rarity index: Rare 1×, Epic 1.25×, Legendary 1.5×, Mythic 2×
  PK.BASE = { conv: 1, chance: 0, dmg: 0 };

  // ---- perk definitions (merged into LL.SLOT_PERKS so the existing UI and itemPerks read them) ----
  const DEF = {
    core: { minor: { name: 'Tuned Cell', desc: s => '+' + r1(3 * s) + '% fire rate.' },
      apex: { name: 'Cascade Reactor', desc: () => '+8% fire rate. Hits on hostiles above 80% Hull deal +20% damage.' } },
    plating: { minor: { name: 'Laminate Layer', desc: s => '+' + r1(1.5 * s) + '% damage reduction.' },
      apex: { name: 'Reactive Lattice', desc: () => 'Taking a hit hardens the plate: −20% damage taken for 2s (6s cooldown).' } },
    thruster: { minor: { name: 'Vector Trim', desc: s => '+' + r1(4.5 * s) + '% move speed.' },
      apex: { name: 'Afterburn Wake', desc: () => '+12% move speed and −15% dash cooldown. Dashing grants +25% damage for 2s.' } },
    gauntlets: { minor: { name: 'Heavy Rounds', desc: s => '+' + r1(3 * s) + '% damage.' },
      apex: { name: 'Breaker Overcrit', desc: () => '+15% Overcrit chance and +30% Overcrit damage.' } },
    optics: { minor: { name: 'Ranging Lens', desc: s => '+' + r1(2 * s) + '% crit chance.' },
      apex: { name: 'Overwatch Lattice', desc: () => '+8% crit chance. Crit chance above 100% converts to Overcrit at 1.5×.' } }
  };
  function r1(x) { return Math.round(x * 10) / 10; }
  for (const k in DEF) if (LL.SLOT_PERKS[k]) Object.assign(LL.SLOT_PERKS[k], DEF[k]);

  // ---- which tiers an equipped item grants ----
  const basePerkMap = L.perkMap;
  L.perkMap = sv => {
    const m = basePerkMap(sv);
    for (const it of L.equippedItems(sv)) {
      if (!LL.SLOT_PERKS[it.slot]) continue; const ri = RI(it.rarity);
      const e = m[it.slot] || (m[it.slot] = { sig: false, tac: false, amp: 1 });
      e.minor = ri >= 1 ? PK.MINOR_SCALE[Math.min(4, ri)] : 0;
      e.apex = ri >= 4;
    }
    return m;
  };
  const baseItemPerks = L.itemPerks;
  L.itemPerks = it => {
    const out = baseItemPerks(it); if (!it || !LL.SLOT_PERKS[it.slot]) return out;
    const P = LL.SLOT_PERKS[it.slot], ri = RI(it.rarity);
    if (ri >= 1 && P.minor) out.unshift({ tier: 'Minor', name: P.minor.name, desc: P.minor.desc(PK.MINOR_SCALE[Math.min(4, ri)]) });
    if (ri >= 4 && P.apex) { const at = out.findIndex(p => p.tier === 'Mythic Unique'); out.splice(at < 0 ? out.length : at, 0, { tier: 'Apex', name: P.apex.name, desc: P.apex.desc() }); }
    return out;
  };

  // ---- stats: shared by the run (Loadout.applyStats) and the Armory pre-run snapshot ----
  PK.apply = (st, pm) => {
    pm = pm || {};
    const mi = k => (pm[k] && pm[k].minor) || 0, ap = k => !!(pm[k] && pm[k].apex);
    st.rate += 0.03 * mi('core') + (ap('core') ? 0.08 : 0);
    st.armor = Math.min(0.75, st.armor + 0.015 * mi('plating'));
    if (st.move !== undefined) st.move *= 1 + 0.045 * mi('thruster') + (ap('thruster') ? 0.12 : 0);
    if (st.dashCd !== undefined && ap('thruster')) st.dashCd *= 0.85;
    st.dmg *= 1 + 0.03 * mi('gauntlets');
    st.crit += 0.02 * mi('optics') + (ap('optics') ? 0.08 : 0);
    const op = M.operator ? M.operator().id : '';
    st.ocConv = PK.BASE.conv * (ap('optics') ? 1.5 : 1);
    st.ocChance = PK.BASE.chance + (ap('gauntlets') ? 0.15 : 0) + (op === 'deadeye' ? 0.1 : 0);
    st.ocDmg = PK.BASE.dmg + (ap('gauntlets') ? 0.3 : 0);
    return st;
  };
  // v1.9 (Frost): Overcrit scales with crit chance and stacks. Excess = (crit − 100%) × conversion + flat Overcrit chance.
  // Every whole 100% of excess is a guaranteed Overcrit tier, the remainder is the chance of one more (OVERCRIT X1, X2 … X5).
  // Tier 1 multiplies the crit by Crit Damage × (1 + Overcrit damage); every further tier multiplies again at half strength.
  PK.OC_MAX = 5; PK.OC_STEP = 0.5;
  PK.ocExcess = st => Math.max(0, Math.max(0, (st.crit || 0) - 1) * (st.ocConv || 1) + (st.ocChance || 0));
  PK.ocChance = st => Math.min(1, PK.ocExcess(st));
  PK.ocMul = st => (st.critMul || 2) * (1 + (st.ocDmg || 0));
  PK.ocTierMul = (st, n) => { if (n <= 0) return 1; const m = PK.ocMul(st); return m * Math.pow(1 + (m - 1) * PK.OC_STEP, n - 1); };
  PK.ocRoll = st => { const x = Math.min(PK.OC_MAX, PK.ocExcess(st)); let n = Math.floor(x); if (n < PK.OC_MAX && Math.random() < x - n) n++; return n; };
  PK.ocExpect = st => { const x = Math.min(PK.OC_MAX, PK.ocExcess(st)), n = Math.floor(x), f = x - n; return (1 - f) * PK.ocTierMul(st, n) + f * PK.ocTierMul(st, Math.min(PK.OC_MAX, n + 1)); };
  // expected damage factor from crits + Overcrit tiers (crit chance capped at 100% for the base crit roll)
  PK.critFactor = st => { const c = Math.min(1, st.crit || 0), cm = st.critMul || 2; return 1 + c * (cm - 1) + c * cm * (PK.ocExpect(st) - 1); };

  const baseApply = L.applyStats;
  L.applyStats = st => { baseApply(st); PK.apply(st, G.perks); };
  const basePre = M.preRunStats;
  M.preRunStats = () => PK.apply(basePre(), L.perkMap());
  // Power rating: replace the uncapped crit term with the crit + Overcrit expectation (Minor/Apex stats already flow through preRunStats)
  const basePower = M.power;
  M.power = st => {
    if (!st || st.critMul === undefined) return basePower(st);
    const old = 1 + st.crit * (st.critMul - 1);
    return basePower(Object.assign({}, st, { offMul: (st.offMul || 1) * PK.critFactor(st) / old }));
  };

  // ---- combat: Overcrit roll, Cascade Reactor, Afterburn Wake (outermost hurt wrapper) ----
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    if (e && !e.dead && G.state === 'run' && G.stats) {
      const pm = G.perks || {};
      if (pm.core && pm.core.apex && e.hp > e.max * 0.8) dmg *= 1.2;
      if (G.ld && G.ld.wakeT > G.time) dmg *= 1.25;
      const ocn = o.crit && !o.overcrit ? PK.ocRoll(G.stats) : 0;
      if (ocn > 0) {
        o.overcrit = ocn; dmg *= PK.ocTierMul(G.stats, ocn); LL.FX.ocTier = ocn;
        G.ocN = (G.ocN || 0) + 1; G.ocTop = Math.max(G.ocTop || 0, ocn);
        if (G.fxBudget > 0) { G.fxBudget--; LL.FX.ring(e.x, e.y, ocn >= 3 ? '#ffd36b' : '#ff4a5a', e.r * 0.6, e.r * (2 + 0.5 * ocn), 0.22 + 0.04 * ocn, 3 + ocn); }
        play('overcrit', ocn);
      }
    }
    try { return baseHurt(e, dmg, o); } finally { LL.FX.ocTier = 0; }
  };
  // Reactive Lattice: −20% damage taken for 2s after a hit, 6s cooldown
  const baseDmgP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const ld = G.ld, pm = G.perks || {};
    if (ld && pm.plating && pm.plating.apex) {
      if (ld.latUntil > G.time) dmg *= 0.8;
      else if (!(ld.latReady > G.time) && dmg > 0) { ld.latUntil = G.time + 2; ld.latReady = G.time + 6; play('block'); }
    }
    return baseDmgP(dmg, fx, fy, deb);
  };
  // Afterburn Wake: +25% damage for 2s after a dash
  const baseDash = L.onDash;
  L.onDash = (...a) => { const r = baseDash ? baseDash(...a) : undefined, pm = G.perks || {}; if (G.ld && pm.thruster && pm.thruster.apex) G.ld.wakeT = G.time + 2; return r; };
  const dO = LL.OPERATORS.deadeye; if (dO && dO.desc.indexOf('Overcrit') < 0) dO.desc = dO.desc.replace('2.25× Crit Damage,', '2.25× Crit Damage, +10% Overcrit chance,');
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.ocN = 0; G.ocTop = 0; return baseNew(...a); };
})(window.LL);

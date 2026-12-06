// LAST LIGHT v0.3.1 — operators, difficulty, Foundry skill tree, power/threat ratings, 3-to-1 gear fusion
(function (LL) {
  const U = LL.U;
  const M = LL.Meta = {};
  const S = () => LL.Save.data;

  M.operator = () => LL.OPERATORS[S().armory.operator] || LL.OPERATORS.deadeye;
  M.difficulty = () => LL.DIFFICULTIES[S().settings.difficulty] || LL.DIFFICULTIES.standard;
  // v0.3.2: the starting weapon is the equipped Primary Weapon blueprint (no free selection).
  M.weaponItem = () => S().inventory.find(i => i.id === S().armory.equipped.weapon) || S().inventory.find(i => i.slot === 'weapon');
  M.startWeapon = () => (M.weaponItem() || { weapon: 'pulse' }).weapon;
  M.sector = () => LL.sector(S().progress.sector);

  // Flat bonus bundle from Operator + Skill Tree (gear is aggregated separately in Gear.aggregate)
  M.bonus = () => {
    const r = id => LL.Save.rank(id), op = M.operator().id;
    const b = {
      dmg: 0.04 * r('dmg'), rate: 0, crit: 0.02 * r('crit'), critMul: 0, hp: 10 * r('hull'), hpMul: 1, armor: 0.02 * r('armor'),
      move: 0, dashcd: 0.05 * r('dash'), pickup: 0.1 * r('magnet'), cdr: 0, scrapMul: 1 + 0.08 * r('scrap'), luck: 1 + 0.06 * r('luck'),
      rerollDisc: 4 * r('reroll'), freeRerolls: r('reroll') >= 3 ? 1 : 0, startLv: r('start'), dashShock: false, opId: op
    };
    b.dmgMul = 1; // v1.1 Operator classes
    if (op === 'deadeye') { b.crit += 0.15; b.critMul += 0.25; }
    else if (op === 'vulcan') { b.dmgMul = 1.25; b.rate += 0.2; }
    else if (op === 'bulwark') { b.hpMul = 1.55; b.armor += 0.25; }
    else if (op === 'spectre') { b.move += 0.22; b.dashcd += 0.2; b.dmgMul = 1.18; b.scrapMul *= 1.15; }
    return b;
  };

  // Enemy HP scale per wave (shared by spawner + threat estimate). Early waves softened.
  // v1.0: +3.5%/wave beyond wave 5 to match 6 simultaneous weapons
  M.hpScale = (wave, pushes) => (0.85 + 0.15 * Math.min(1, (wave - 1) / 3) + 0.24 * (wave - 1) + 0.12 * Math.pow(Math.max(0, wave - 8), 1.3)) * (1 + 0.35 * pushes) * (1 + 0.035 * Math.max(0, wave - 5));

  // ---- Power & Threat ----
  // Power = 100 * offense^0.8 * weapons^0.75 * defense^0.35
  //   offense = dmg * rate / (1-cdr) * (1 + crit*(critMul-1)); weapons = Σ(weapon lv, evolved = 8) + 0.3 * Σ passive lv
  //   defense = (maxHp/100) / (1-armor)
  M.power = st => {
    // v1.0: offMul/defMul/wepMul carry sets, charms, S-Grade primaries and operator class (Loadout.powerMods)
    const offense = st.dmg * st.rate / (1 - (st.cdr || 0)) * (1 + st.crit * (st.critMul - 1)) * (st.offMul || 1);
    const defense = (st.maxHp / 100) / (1 - st.armor) * (st.defMul || 1);
    return Math.round(100 * Math.pow(offense, 0.8) * Math.pow(Math.max(1, st.weapons * (st.wepMul || 1)), 0.75) * Math.pow(defense, 0.35));
  };
  // Threat = 100 * diff.hp * hpScale(wave) * sqrt(diff.spawn * spawnRate(wave)/2.6)
  M.threat = (wave, pushes = 0) => {
    const d = M.difficulty(), rate = 2.0 + wave * 0.6 + pushes * 0.8;
    const elite = 1 + 1.6 * (M.sector().eliteChance + (d.elite || 0) + wave * 0.003);
    return Math.round(100 * M.effHp(d) * (1 + (d.grow || 0) * (wave - 1)) * M.sector().hp * M.hpScale(wave, pushes) * Math.sqrt(d.spawn * rate / 2.6) * Math.sqrt(d.dmg || 1) * elite / 1.07);
  };
  // v1.3: effective Hull multiplier (difficulty hp through hostile plating) and the TTK-calibrated readout threat.
  // Power grows roughly as DPS^0.8, so a fair Power-vs-Hull comparison uses Threat^0.8; K anchors a fresh Common loadout
  // at Medium Sector 01 wave 10 to EVEN. Raw M.threat still drives portal gates and the Medium / Hard commander adapt.
  M.effHp = d => (d || M.difficulty()).hp / (1 - ((d || M.difficulty()).hostArmor || 0));
  M.threatV = (wave, pushes = 0) => Math.round(LL.V13.threatK * Math.pow(Math.max(1, M.threat(wave, pushes)), LL.V13.threatExp));
  // v1.3 raid readout: Crucible threat = tier rec × effHp^0.8, then the Power-adaptive Hull it will spawn with (×adapt^0.8)
  M.raidReadout = (pw, t) => {
    t = t || M.raidTier(); const V = LL.V13, dk = S().settings.difficulty, i = Math.max(0, LL.RAID_TIERS.indexOf(t));
    const raw = t.rec * Math.pow(M.effHp(), 0.8), k = (V.endgame.includes(dk) ? V.raidAdapt.high : V.raidAdapt.low)[i] || 0;
    const adapt = pw > raw && k ? Math.min(V.endgame.includes(dk) ? V.raidCap : V.raidCapLow, Math.pow(pw / raw, 1.25 * k)) : 1;
    return { p: pw, t: Math.round(raw * Math.pow(adapt, 0.8)), raw: Math.round(raw), adapt };
  };
  // ---- v0.3.4 Power projection: expected in-run scaling ----
  // levels(w) = lv0 + lvPerWave·(w−1) + startLv; weapons term grows by wShare·levels (cap wCap, +3 per evolution after evoWave),
  // support modules (pShare·levels) add offense (+offPerP each) and HP (+hpPerP each) plus 0.3 weapons-score per level.
  M.projectStats = (base, wave) => {
    const Pj = LL.PROJ, lv = Pj.lv0 + Pj.lvPerWave * (wave - 1) + M.bonus().startLv, pl = Math.min(30, Pj.pShare * lv);
    const evos = wave >= Pj.evoWave ? 1 + Math.floor((wave - Pj.evoWave) / 6) : 0;
    const weapons = Math.min(Pj.wCap, base.weapons + Pj.wShare * lv) + 3 * evos + 0.3 * pl;
    return Object.assign({}, base, { weapons, dmg: base.dmg * (1 + Pj.offPerP * pl), maxHp: base.maxHp * (1 + Pj.hpPerP * pl) });
  };
  M.projectPower = (wave, base) => M.power(M.projectStats(base || M.preRunStats(), wave));
  // Deploy readout: entry = projected power after the first wave's levels vs Threat(start wave); mid = projected wave 10 vs Threat(10)
  M.readout = startWave => {
    const base = M.preRunStats(), w0 = startWave || 1, w10 = Math.max(10, w0 + 4);
    const entryP = M.projectPower(w0 + 1, base), entryT = M.threatV(w0), midP = M.projectPower(w10, base), midT = M.threatV(w10); // v1.3: TTK-calibrated threat
    return { w0, w10, entryP, entryT, entry: M.threatLabel(entryP, entryT), midP, midT, mid: M.threatLabel(midP, midT) };
  };
  // ---- v0.3.3 Wave-skip Deployment Portal ----
  // A start wave is open when live Power ≥ PORTAL_GATE × Threat(start wave). Skipped waves grant bonus run levels (drafts).
  M.portalOpen = (wave, power) => wave <= 1 || power >= LL.PORTAL_GATE * M.threat(wave);
  // v1.1: skipped waves pay out the run levels an organic run would have earned (see LL.PORTAL_SIM):
  // per-wave XP = (enemies × shard value + swarm rush + commander bounty) × elite share × yield growth, scaled by
  // difficulty XP, sector yield, operator/gear XP bonuses and the Field Briefing node, then solved against G.xpNeed.
  M.portalXpMul = () => {
    const Q = LL.PORTAL_SIM, d = M.difficulty(), sc = M.sector(), op = M.operator();
    const raw = Math.pow(d.xp || 1, 0.12) * Math.pow(sc.reward || 1, 0.08) * (1 + (op.xpGain || 0) * 0.5) * (1 + 0.01 * LL.Save.rank('start')) * (1 + (LL.Loadout && LL.Loadout.xpBonus ? LL.Loadout.xpBonus() : 0) * 0.5);
    return U.clamp(raw, Q.lo, Q.hi);
  };
  M.portalWaveXP = w => {
    const Q = LL.PORTAL_SIM, n = (2 + 0.6 * w) * Q.ramp * Q.len, shard = Q.shard * (w <= 5 ? Q.early : 1);
    const x = w % 5 === 0 ? n * 0.8 * shard + Q.bossShards * (4 + w) : n * shard + (w >= 2 ? (Q.swarmBase + Q.swarmPer * w) * Q.swarmXp : 0);
    return x * Q.elite * Q.yield * (1 + Q.growth * (w - 1));
  };
  M.portalLevels = wave => {
    if (wave <= 1) return 0;
    let xp = 0; for (let w = 1; w < wave; w++) xp += M.portalWaveXP(w);
    xp *= M.portalXpMul();
    const need = LL.G && LL.G.xpNeed ? LL.G.xpNeed : (l => Math.round(4 + l * 3.5 + Math.pow(l, 1.5)));
    let L = 1; while (L < 400 && xp >= need(L)) { xp -= need(L); L++; }
    return L - 1;
  };
  M.portalWave = power => { const w = S().settings.portalWave; return M.portalOpen(w, power) ? w : 1; };
  // ---- v0.3.3 Raid threat: raid boss HP relative to a Standard wave-5 commander ----
  M.raidTier = () => LL.RAID_TIERS[S().settings.raidTier] || LL.RAID_TIERS[0];
  M.raidThreat = t => Math.round((t || M.raidTier()).rec);
  M.threatLabel = (power, threat) => {
    const k = power / threat;
    return k >= 1.25 ? ['LOW', '#9fe06b'] : k >= 0.8 ? ['EVEN', '#f0c84a'] : k >= 0.5 ? ['HIGH', '#e0883a'] : ['EXTREME', '#ff4f3a'];
  };
  // Pre-run stat snapshot (starting loadout: 1 weapon at Lv.1, no passives)
  M.preRunStats = () => {
    const g = LL.Gear.aggregate(S()), b = M.bonus(), acc = S().account.level;
    return {
      dmg: (1 + g.dmg + 0.01 * (acc - 1) + b.dmg) * LL.Ascend.dmgMul() * (b.dmgMul || 1), rate: 1 + g.rate + b.rate,
      crit: 0.05 + g.crit + b.crit,
      maxHp: Math.round((LL.BASE_HULL + g.hp + b.hp) * b.hpMul), armor: Math.min(0.75, g.armor + b.armor), weapons: 1 + b.startLv * 0.6 + (LL.RARITIES.indexOf(g.weaponRarity) >= 2 ? 1 : 0) + (M.operator().weapon && M.operator().weapon !== g.weapon ? 1 : 0),
      critMul: 2 + b.critMul + g.critdmg, cdr: Math.min(0.5, b.cdr + g.cdr), ...(LL.Loadout ? (({ off, def, wep }) => ({ offMul: off, defMul: def, wepMul: wep }))(LL.Loadout.powerMods()) : {})
    };
  };

  // ---- Skill tree ----
  M.canRank = id => { const n = LL.SKILLS.find(s => s.id === id); return n && LL.Save.rank(id) < n.max && LL.Save.perkSpent() < LL.Save.perkTotal(); };
  M.rankUp = id => { if (!M.canRank(id)) return false; S().skills[id] = LL.Save.rank(id) + 1; LL.Save.save(); return true; };
  M.respec = () => { S().skills = {}; LL.Save.save(); };

  // ---- Operator unlock ----
  M.buyOperator = id => {
    const o = LL.OPERATORS[id];
    if (!o || LL.Save.opUnlocked(id) || S().account.scrap < o.cost) return false;
    S().account.scrap -= o.cost; S().unlocks.operators.push(id); LL.Save.save(); return true;
  };

  // ---- 3-to-1 Gear Fusion ----
  M.fuseCost = rarity => Math.round(25 * Math.pow(LL.RARITIES.indexOf(rarity) + 1, 1.5));
  M.fuseCheck = ids => {
    const inv = S().inventory, items = ids.map(id => inv.find(i => i.id === id)).filter(Boolean);
    if (items.length !== 3) return { ok: false, why: 'Select 3 items' };
    if (items.some(i => i.slot === 'charm')) return { ok: false, why: 'Charms cannot be fused' };
    const r = items[0].rarity;
    if (!items.every(i => i.rarity === r)) return { ok: false, why: 'All 3 must share a rarity' };
    if (r === 'mythic') return { ok: false, why: 'Mythic is the top tier' };
    const wSel = items.filter(i => i.slot === 'weapon').length, wLeft = inv.filter(i => i.slot === 'weapon' && !ids.includes(i.id)).length;
    if (wSel && wSel < 2 && !wLeft) return { ok: false, why: 'Keep at least one weapon blueprint' };
    const cost = M.fuseCost(r);
    if (S().account.scrap < cost) return { ok: false, why: 'Need ' + cost + ' scrap' };
    return { ok: true, items, rarity: r, cost };
  };
  M.fuse = ids => {
    const c = M.fuseCheck(ids); if (!c.ok) return null;
    const counts = {}; c.items.forEach(i => counts[i.slot] = (counts[i.slot] || 0) + 1);
    const slot = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0]; // majority slot preference
    const next = LL.RARITIES[LL.RARITIES.indexOf(c.rarity) + 1];
    let out;
    if (slot === 'weapon') { const wc = {}; c.items.forEach(i => { if (i.weapon) wc[i.weapon] = (wc[i.weapon] || 0) + 1; }); out = LL.Gear.makeWeapon(next, Object.keys(wc).sort((a, b) => wc[b] - wc[a])[0]); }
    else out = LL.Gear.make(next, slot);
    // carry one inherited modifier forward when the new tier can hold modifiers
    const inherited = U.shuffle(c.items.flatMap(i => i.mods)).find(m => !out.mods.includes(m) && LL.MODS[m] && LL.MODS[m].min <= LL.RARITIES.indexOf(next) && (LL.SLOT_MODS[out.slot] || []).includes(m)); // v1.2: slot-locked
    if (inherited && !LL.Gear.kitOf(out) && LL.RARITY_MODS[next][1] > 0) { if (out.mods.length >= LL.RARITY_MODS[next][1]) out.mods[0] = inherited; else out.mods.push(inherited); }
    S().account.scrap -= c.cost;
    for (const it of c.items) {
      for (const s of LL.GEAR_SLOTS) if (S().armory.equipped[s] === it.id) S().armory.equipped[s] = null;
      S().inventory.splice(S().inventory.indexOf(it), 1);
    }
    S().inventory.push(out);
    if (!S().armory.equipped.weapon) S().armory.equipped.weapon = (out.slot === 'weapon' ? out : S().inventory.find(i => i.slot === 'weapon')).id;
    LL.Save.save();
    return out;
  };
  M.fuseTouchesEquipped = ids => ids.some(id => LL.Gear.isEquipped(S(), id));
  // 1-click Fuse All Common/Rare: never touches equipped items. Same-slot triples first, then mixed leftovers.
  M.fuseAll = () => {
    let n = 0;
    for (const r of ['common', 'rare']) {
      const pool = () => S().inventory.filter(i => i.rarity === r && !LL.Gear.isEquipped(S(), i.id));
      for (const slot of LL.GEAR_SLOTS) {
        let g = pool().filter(i => i.slot === slot);
        while (g.length >= 3 && M.fuseCheck(g.slice(0, 3).map(i => i.id)).ok) { M.fuse(g.slice(0, 3).map(i => i.id)); n++; g = pool().filter(i => i.slot === slot); }
      }
      let left = pool().filter(i => i.slot !== 'weapon');
      while (left.length >= 3 && M.fuseCheck(left.slice(0, 3).map(i => i.id)).ok) { M.fuse(left.slice(0, 3).map(i => i.id)); n++; left = pool().filter(i => i.slot !== 'weapon'); }
    }
    return n;
  };
})(window.LL);

// ================= v1.2 P3 — recalibrated Wave 10 Power projection =================
// v1.1 under-projected strong S-Grade/Mythic builds (23k projected vs 32.6k reached by wave 9) because it capped the weapons term
// at 25, counted only one evolution, gave support modules a flat +5% damage, and ignored in-run gear procs (Signature/Tactical perks,
// Uniques, handcrafted kits) that scale with rarity. v1.2 models the full 6-weapon build:
//   lv(w)      = lv0 + lvPerWave·(w−1) + startLv
//   weaponLv   = min(30, base.weapons + wShare·lv)                  (6 weapons × Lv.5)
//   evos(w)    = w ≥ evoWave ? min(6, 1 + ⌊(w − evoWave)/evoEvery⌋) : 0, each evolution adds +3 (Lv.5 → 8)
//   modules    = min(30, pShare·lv): damage ×(1 + offPerP·m), fire rate ×(1 + ratePerP·m), crit +critPerP·m, Hull ×(1 + hpPerP·m)
//   gearAmp    = 1 + ampPerTier·Σ(rarity index of equipped Legendary+ gear) + grade bonus (S +0.08, SS +0.16), applied to offense
(function (LL) {
  const M = LL.Meta, S = () => LL.Save.data;
  Object.assign(LL.PROJ, { lvPerWave: 2.7, wShare: 0.6, pShare: 0.38, offPerP: 0.04, ratePerP: 0.015, critPerP: 0.006, hpPerP: 0.035, evoWave: 8, evoEvery: 3, wCap: 30, ampPerTier: 0.014, ampS: 0.08, ampSS: 0.16 });
  M.gearAmp = () => {
    const P = LL.PROJ, items = LL.Loadout ? LL.Loadout.equippedItems() : [];
    let a = 1; for (const it of items) { const ri = LL.RARITIES.indexOf(it.rarity); if (ri >= 3) a += P.ampPerTier * ri * (it.unique || it.set ? 1.25 : 1); }
    const g = LL.Grade.fam(M.weaponItem()); if (g === 's') a += P.ampS; else if (g === 'ss') a += P.ampSS;
    return a;
  };
  M.projectStats = (base, wave) => {
    const P = LL.PROJ, lv = P.lv0 + P.lvPerWave * (wave - 1) + M.bonus().startLv, pl = Math.min(30, P.pShare * lv);
    const evos = wave >= P.evoWave ? Math.min(6, 1 + Math.floor((wave - P.evoWave) / P.evoEvery)) : 0;
    const weapons = Math.min(P.wCap, base.weapons + P.wShare * lv) + 3 * evos + 0.3 * pl;
    return Object.assign({}, base, { weapons, dmg: base.dmg * (1 + P.offPerP * pl), rate: base.rate * (1 + P.ratePerP * pl), crit: base.crit + P.critPerP * pl,
      maxHp: base.maxHp * (1 + P.hpPerP * pl), offMul: (base.offMul || 1) * M.gearAmp() });
  };
})(window.LL);

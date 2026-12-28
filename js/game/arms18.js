// VECTOR WARFARE v1.8 Tier 3 — arms & armory: Secondary weapon (+ denser hostiles), Ultimate slot (+ SSS VX-100), Overdrive
// Tech-Mod socket (weapon-specific designs), SS-family Ascendant perks, charm buff, uncapped inventories, fusion automation
// (gear, charms, Tech-Parts, Twin), crate auto-open and inventory sorting. Loads after content18.js. UI in js/ui/ui10.js.
(function (LL) {
  const U = LL.U, G = LL.G, M = LL.Meta, Gear = LL.Gear, L = LL.Loadout, TP = LL.TechParts, FX = LL.FX;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a), RI = r => LL.RARITIES.indexOf(r);
  const A = LL.A18 = {};

  // =====================================================================================================
  // A. No inventory caps (Frost). Item, charm and Tech-Part storage are unlimited; auto-salvage rules still apply on banking.
  // =====================================================================================================
  Gear.INV_CAP = Infinity;
  if (TP) TP.CAP = Infinity;
  // Charms buffed ×1.5 (every charm effect reads CHARM_MUL)
  for (const k in LL.CHARM_MUL) LL.CHARM_MUL[k] *= 1.5;

  // =====================================================================================================
  // B. Secondary weapon. Any standard or S-Grade blueprint other than the Primary (SS / SSS stay Primary-only). It starts the
  // run as a second weapon at Lv.1 (Lv.2 from Epic), deals rarity-scaled damage and adds 40% of its blueprint stats.
  // Compensation: hostile density ×1.3 while a Secondary is equipped (spawn rate, wave counts and the Threat readout).
  // =====================================================================================================
  A.SEC_MUL = { common: 0.55, rare: 0.62, epic: 0.7, legendary: 0.8, mythic: 0.9 };
  A.SEC_STAT = 0.4; A.DENSITY = 1.3;
  A.secOk = (it, sv) => {
    sv = sv || S(); if (!it || it.slot !== 'weapon' || !LL.WEAPONS[it.weapon] || LL.Grade.isSS(it)) return false;
    const pid = sv.armory.equipped.weapon, p = pid && sv.inventory.find(i => i.id === pid);
    return it.id !== pid && (!p || p.weapon !== it.weapon);
  };
  A.secItem = sv => { sv = sv || S(); const id = sv.armory.equipped.secondary, it = id && sv.inventory.find(i => i.id === id); return it && A.secOk(it, sv) ? it : null; };
  A.secMul = it => (A.SEC_MUL[it.rarity] || 0.55) + (LL.Grade.of(it) === 's' ? 0.15 : 0) + 0.002 * (it.lvl || 0);
  A.setSecondary = id => {
    const sv = S(), it = sv.inventory.find(i => i.id === id);
    if (!A.secOk(it, sv)) return false;
    sv.armory.equipped.secondary = it.id; LL.Save.save(); return true;
  };
  A.clearSecondary = () => { S().armory.equipped.secondary = null; LL.Save.save(); };
  const dCache = new WeakMap();
  const baseDiff = M.difficulty;
  M.difficulty = () => {
    const d = baseDiff(); if (!LL.Save.data || !A.secItem()) return d;
    let c = dCache.get(d); if (!c) { c = Object.assign({}, d, { spawn: d.spawn * A.DENSITY, secDense: true }); dCache.set(d, c); }
    return c;
  };
  const baseIsEq = Gear.isEquipped;
  Gear.isEquipped = (save, id) => baseIsEq(save, id) || (!!id && (save.armory.equipped.secondary === id || save.armory.equipped.ultimate === id));

  // =====================================================================================================
  // C. Ultimate slot (`armory.equipped.ultimate`, items with slot 'ultimate'). Legendary / Mythic modules from raid bosses,
  // Sector 07–09 commanders on Cataclysmic+ and Sanctum depth III+; one SSS module (VX-100) is forged with Solaris.
  // Effect strength m = rarity (Legendary 1, Mythic 1.35, SSS 2.2) × (1 + 1% per level). Damage is measured in seconds of
  // your live DPS, so it scales with the build instead of a fixed ATK.
  // =====================================================================================================
  LL.GEAR_STATS.ultimate = [['dmg', 'Damage', 0.05, '%'], ['hp', 'Max HP', 12, ''], ['crit', 'Crit Chance', 0.025, '%'], ['armor', 'Damage Reduction', 0.02, '%']];
  if (LL.SLOT_NOUN) LL.SLOT_NOUN.ultimate = ['Ultimate Module'];
  LL.ULTIMATES = {
    arc7: { name: 'Dead Short', cls: 'Discharge Module', cd: 14, col: '#8fd6d8',
      desc: m => 'Every 14s, discharges into the 8 nearest hostiles within 650px: ' + (1.2 * m).toFixed(1) + 's of your DPS each, plus Shock.' },
    hx3: { name: 'Iron Lung', cls: 'Survival Module', cd: 40, col: '#f2c14e',
      desc: m => 'When a hit leaves you under 40% Hull: ' + Math.round(Math.min(70, 45 * m)) + '% less damage taken for 5s and a shield worth ' + Math.round(30 * m) + '% Max Hull. 40s cooldown.' },
    tk5: { name: 'Killbox', cls: 'Designator Module', cd: 15, col: '#ff6a3d',
      desc: m => 'Every 15s, marks a 320px killbox on the densest group or the commander for 6s: hostiles inside take +' + Math.round(35 * m) + '% damage.' },
    mr9: { name: 'Rolling Thunder', cls: 'Artillery Module', cd: 18, col: '#ffb04a',
      desc: m => 'Every 18s, calls 10 telegraphed shells (150px) onto the toughest hostiles: ' + (0.6 * m).toFixed(1) + 's of your DPS each.' },
    ov2: { name: 'Full Throttle', cls: 'Overclock Module', cd: 24, col: '#e0a030',
      desc: m => 'Every 24s, 6s of overclock: +' + Math.round(40 * m) + '% fire rate, +' + Math.round(30 * m) + '% move speed, +' + Math.round(12 * m) + '% crit chance.' },
    vx100: { name: 'Terminus', cls: 'Orbital Command Module', cd: 10, col: '#e8183a', sss: true,
      desc: m => 'SSS. +12% damage, +8% damage reduction. Every 10s an orbital lance strikes the toughest hostile in 900px: ' + (3 * m).toFixed(1) + 's of your DPS plus 4% Max Hull (commanders 1.5%), then a 4s killbox (+40% damage taken) on the impact.' }
  };
  A.ULT_MUL = { legendary: 1, mythic: 1.35 };
  A.ultMag = it => (LL.ULTIMATES[it.ult].sss ? 2.2 : (A.ULT_MUL[it.rarity] || 1)) * (1 + 0.01 * (it.lvl || 0));
  A.makeUlt = (rarity, id) => {
    id = id || U.pick(Object.keys(LL.ULTIMATES).filter(k => !LL.ULTIMATES[k].sss));
    const def = LL.ULTIMATES[id], sss = !!def.sss; rarity = sss ? 'mythic' : rarity === 'mythic' ? 'mythic' : 'legendary';
    const n = sss ? 4 : rarity === 'mythic' ? 3 : 2, fl = sss ? 0.85 : 0.3;
    const stats = U.shuffle(LL.GEAR_STATS.ultimate.slice()).slice(0, n).map(([k]) => ({ k, q: fl + (1 - fl) * Math.random() }));
    return { id: U.uid(), slot: 'ultimate', ult: id, rarity, name: def.name, lvl: 0, stats, mods: [], roll: 50, usss: sss || undefined };
  };
  A.ultItem = sv => { sv = sv || S(); const id = sv.armory.equipped.ultimate, it = id && sv.inventory.find(i => i.id === id); return it && it.slot === 'ultimate' && LL.ULTIMATES[it.ult] ? it : null; };
  // SSS forge: 30 Solaris + 300,000 Scrap + one unequipped Mythic Ultimate (its level carries over)
  A.SSS_ULT_COST = { solaris: 30, scrap: 300000 };
  A.sssUltFodder = () => S().inventory.find(i => i.slot === 'ultimate' && i.rarity === 'mythic' && !i.usss && !Gear.isEquipped(S(), i.id));
  A.canForgeUlt = () => { const a = S().account; return (a.solaris || 0) >= A.SSS_ULT_COST.solaris && a.scrap >= A.SSS_ULT_COST.scrap && !!A.sssUltFodder(); };
  A.forgeUlt = () => {
    if (!A.canForgeUlt()) return null;
    const sv = S(), f = A.sssUltFodder(), out = A.makeUlt('mythic', 'vx100');
    out.lvl = Math.min(A.ultMax(out), f.lvl || 0);
    sv.account.solaris -= A.SSS_ULT_COST.solaris; sv.account.scrap -= A.SSS_ULT_COST.scrap;
    sv.inventory.splice(sv.inventory.indexOf(f), 1); sv.inventory.push(out); LL.Save.save(); return out;
  };
  const baseGradeOf = LL.Grade.of; // the VX-100 module reads as SSS everywhere it is displayed (plate, crest, ribbon)
  LL.Grade.of = it => it && it.usss ? 'sss' : baseGradeOf(it);
  A.ultMax = it => it.usss ? 100 : (LL.RARITY_MAXLVL[it.rarity] || 50);
  const baseMaxLvl = Gear.maxLvl;
  Gear.maxLvl = it => it && it.slot === 'ultimate' ? A.ultMax(it) : baseMaxLvl(it);
  const baseStatValue = Gear.statValue;
  Gear.statValue = (it, s) => it && it.usss ? baseStatValue(Object.assign({}, it, { usss: undefined }), s) * 4 : baseStatValue(it, s); // SSS module stats ×4 (Mythic base)

  // aggregate: Ultimate stats in full, Secondary blueprint stats at 40%
  const baseAgg = Gear.aggregate;
  Gear.aggregate = save => {
    const b = baseAgg(save), u = A.ultItem(save), sc = A.secItem(save);
    if (u) for (const s of u.stats) b[s.k] = (b[s.k] || 0) + Gear.statValue(u, s);
    if (sc) for (const s of sc.stats) b[s.k] = (b[s.k] || 0) + Gear.statValue(sc, s) * A.SEC_STAT;
    return b;
  };

  // =====================================================================================================
  // D. Overdrive Tech-Mod socket: a 4th socket per weapon class holding one design made for that weapon. Designs are collected
  // (duplicates raise rank, max III, +25% effect per rank) and stored in `techparts.od = { own:{id:rank}, sock:{wid:id} }`.
  // Designs per weapon: SSS 3, SS 2, S-Grade 2, standard 1. Effects are applied to that weapon's hits only (G.tpCtx).
  // fx keys: dmg (mult), rate (fire-rate mult), n (extra projectiles), crit (crit damage mult), boss (vs commanders/elites),
  // every:[n, %, r] (every nth hit detonates), status:[kind, dur, stacks], chain:[chance, %] (arc to a second hostile),
  // exec (execute non-commanders below %), burnHit (Scorch on hit).
  // =====================================================================================================
  const OD = (w, name, major, desc, fx) => ({ w, name, major, desc, fx });
  LL.OVERDRIVE = {
    od_pulse: OD('pulse', 'Gauss Rail Conversion', true, 'Every 5th hit punches a 120px rail burst for 150% of the hit. +15% damage.', { dmg: 1.15, every: [5, 1.5, 120] }),
    od_scatter: OD('scatter', 'Breaching Slugs', true, '+2 pellets per blast, +30% damage to commanders and elites.', { n: 2, boss: 1.3 }),
    od_tri: OD('tri', 'Linked Burst Governor', false, '+20% fire rate, +10% damage.', { rate: 1.2, dmg: 1.1 }),
    od_orbit: OD('orbit', 'Grinder Teeth', false, '+25% damage, hits add Rupture.', { dmg: 1.25, status: ['rupture', 3, 1] }),
    od_singularity: OD('singularity', 'Collapse Seed', false, '+25% damage.', { dmg: 1.25 }),
    od_arcwelder: OD('arcwelder', 'Overvolt Arc', true, '35% of hits arc to a second hostile for 70% damage and Shock.', { chain: [0.35, 0.7], status: ['shock', 2, 1] }),
    od_razor: OD('razor', 'Serrated Edge Kit', true, 'Discs Bleed (2 stacks) and deal +40% crit damage.', { status: ['bleed', 3, 2], crit: 1.4 }),
    od_cryo: OD('cryo', 'Liquid-Nitrogen Feed', true, 'Hits Chill; non-commanders below 10% Hull shatter (execute). +10% damage.', { status: ['chill', 2, 1], exec: 0.1, dmg: 1.1 }),
    od_magspike: OD('magspike', 'Shaped-Charge Spikes', true, 'Every 3rd hit detonates for 120% of the hit in 140px.', { every: [3, 1.2, 140] }),
    od_ionbeacon: OD('ionbeacon', 'Ion Saturation', false, '+20% damage, hits Shock.', { dmg: 1.2, status: ['shock', 2, 1] }),
    od_seeker: OD('seeker', 'Swarm Logic', true, '+2 micro-missiles per pod, +10% damage.', { n: 2, dmg: 1.1 }),
    od_repulsor: OD('repulsor', 'Hammer Wave', false, '+30% damage, hits Rupture.', { dmg: 1.3, status: ['rupture', 3, 1] }),
    // S-Grade: 2 each
    od_voidcore1: OD('voidcore', 'Event Lattice', true, 'Every 4th hit collapses a 160px void burst for 140% of the hit.', { every: [4, 1.4, 160] }),
    od_voidcore2: OD('voidcore', 'Dense Payload', false, '+20% damage, +30% vs commanders.', { dmg: 1.2, boss: 1.3 }),
    od_glaive1: OD('glaive', 'Maelstrom Edge', true, '40% of hits arc to a second hostile for 80%; hits Bleed.', { chain: [0.4, 0.8], status: ['bleed', 3, 1] }),
    od_glaive2: OD('glaive', 'Balanced Haft', false, '+20% fire rate, +25% crit damage.', { rate: 1.2, crit: 1.25 }),
    od_chrono1: OD('chrono', 'Ballista Pin-Shot', true, '+60% crit damage and +35% vs commanders and elites.', { crit: 1.6, boss: 1.35 }),
    od_chrono2: OD('chrono', 'Fast Breech', false, '+25% fire rate.', { rate: 1.25 }),
    od_mortar1: OD('mortar', 'Hammerfall Cluster', true, 'Every 2nd hit throws a 170px secondary blast for 90% of the hit.', { every: [2, 0.9, 170] }),
    od_mortar2: OD('mortar', 'Thermite Fill', false, 'Hits Scorch; +15% damage.', { burnHit: 1, dmg: 1.15 }),
    // SS: 2 each
    od_sovereign1: OD('sovereign', 'Sovereign Decree', true, 'Every 4th hit triggers a 200px solar flare for 160% of the hit; +20% vs commanders.', { every: [4, 1.6, 200], boss: 1.2 }),
    od_sovereign2: OD('sovereign', 'Crown Optics', false, '+30% crit damage, +15% fire rate.', { crit: 1.3, rate: 1.15 }),
    od_cataclysm1: OD('cataclysm', 'Cascade Failure', true, '50% of hits arc to a second hostile for 90% and Rupture it.', { chain: [0.5, 0.9], status: ['rupture', 3, 2] }),
    od_cataclysm2: OD('cataclysm', 'Overpressure Core', false, '+30% damage.', { dmg: 1.3 }),
    // SSS: 3
    od_null1: OD('nullmeridian', 'Meridian Collapse', true, 'Every 3rd lance hit implodes a 220px void burst for 180% of the hit and Ruptures.', { every: [3, 1.8, 220], status: ['rupture', 3, 2] }),
    od_null2: OD('nullmeridian', 'Severance Protocol', true, 'Non-commanders below 15% Hull are unmade instantly; +25% vs commanders.', { exec: 0.15, boss: 1.25 }),
    od_null3: OD('nullmeridian', 'Twin-Lance Overclock', false, '+25% fire rate, +20% damage, +30% crit damage.', { rate: 1.25, dmg: 1.2, crit: 1.3 })
  };
  A.odFor = wid => Object.keys(LL.OVERDRIVE).filter(k => LL.OVERDRIVE[k].w === wid);
  A.odData = sv => { sv = sv || S(); const t = sv.techparts; t.od = t.od || { own: {}, sock: {} }; return t.od; };
  A.odGrant = id => { const d = A.odData(); const was = d.own[id] || 0; d.own[id] = Math.min(3, was + 1); if (was >= 3) S().account.scrap += 5000; return { id, rank: d.own[id], dup: was >= 3 }; };
  A.odRoll = () => { // half the time a design for your Primary, else any non-retired weapon
    const sv = S(), p = sv.inventory.find(i => i.id === sv.armory.equipped.weapon), pw = p && p.weapon;
    const live = Object.keys(LL.OVERDRIVE).filter(k => !(LL.WEAPONS[LL.OVERDRIVE[k].w] || {}).retired);
    const mine = pw ? A.odFor(pw) : [];
    return A.odGrant(mine.length && Math.random() < 0.5 ? U.pick(mine) : U.pick(live));
  };
  A.odSet = (wid, id) => { const d = A.odData(); if (id && (!d.own[id] || LL.OVERDRIVE[id].w !== wid)) return false; d.sock[wid] = id || null; LL.Save.save(); return true; };
  A.odActive = wid => { const d = A.odData(), id = d.sock[wid]; return id && d.own[id] && LL.OVERDRIVE[id] && LL.OVERDRIVE[id].w === wid ? { id, def: LL.OVERDRIVE[id], k: 1 + 0.25 * (d.own[id] - 1) } : null; };
  const scale = (v, k) => 1 + (v - 1) * k; // multiplier scaled by rank
  A.odPower = sv => { // primary's Overdrive counts toward Power like the other sockets
    sv = sv || S(); const p = sv.inventory.find(i => i.id === sv.armory.equipped.weapon); if (!p) return 1;
    const d = A.odData(sv), id = d.sock[p.weapon]; if (!id || !d.own[id] || !LL.OVERDRIVE[id]) return 1;
    return 1 + (LL.OVERDRIVE[id].major ? 0.12 : 0.08) * (1 + 0.25 * (d.own[id] - 1));
  };

  // runtime: apply rate / projectile mods to weapon instances at run start, hit effects in hurtEnemy
  const applyOd = w => { const o = A.odActive(w.id); w.od = o; if (!o) return; const f = o.def.fx; if (f.rate) w.rateMul = (w.rateMul || 1) * scale(f.rate, o.k); if (f.n) w.extraN = (w.extraN || 0) + f.n; };
  const baseMakeW = G.makeWeapon;
  G.makeWeapon = id => { const w = baseMakeW(id); if (G.run && LL.Save.data) applyOd(w); return w; };

  const baseNew = G.newRun;
  G.newRun = (...a) => {
    const r = baseNew(...a);
    for (const w of G.weapons) if (!w.od) applyOd(w);
    const sc = A.secItem();
    if (sc && G.weapons.length < LL.MAX_WEAPONS && !G.weapons.some(w => w.id === sc.weapon)) {
      const w = G.makeWeapon(sc.weapon); w.lv = RI(sc.rarity) >= 2 ? 2 : 1; w.secondary = true; w.secMul = A.secMul(sc); if (!w.od) applyOd(w);
      G.weapons.splice(1, 0, w);
    }
    G.ult = { t: 4, act: 0, beacon: null, shells: [], hxCd: 0, hxT: 0, ovT: 0 };
    return r;
  };

  let odDepth = 0;
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    const w = G.tpCtx;
    if (w && w.secondary) dmg *= w.secMul || 0.6;
    // killbox (TK-5 / VX-100 impact)
    const bk = G.ult && G.ult.beacon; if (bk && bk.t > 0 && e && U.dist2(e.x, e.y, bk.x, bk.y) < bk.r * bk.r) dmg *= 1 + bk.amp;
    const od = w && w.od && !odDepth ? w.od : null;
    if (!od || !e || e.dead) return baseHurt(e, dmg, o);
    const f = od.def.fx, k = od.k;
    if (f.dmg) dmg *= scale(f.dmg, k);
    if (f.crit && o.crit) dmg *= scale(f.crit, k);
    if (f.boss && (e.boss || e.elite)) dmg *= scale(f.boss, k);
    if (f.exec && !e.boss && e.hp - dmg < e.max * f.exec * Math.min(1.5, k)) dmg = Math.max(dmg, e.hp + 1);
    const r = baseHurt(e, dmg, o);
    odDepth++;
    try {
      if (f.status && LL.Status) LL.Status.apply(e, f.status[0], f.status[1], f.status[2]);
      if (f.burnHit && LL.Status) LL.Status.apply(e, 'burn', 3, f.burnHit);
      if (f.every) { w.odN = (w.odN || 0) + 1; if (w.odN >= f.every[0]) { w.odN = 0; G.blast(e.x, e.y, f.every[2] * (G.stats.area || 1), dmg * f.every[1] * k, '#ffb04a', false); } }
      if (f.chain && Math.random() < f.chain[0]) {
        let best = null, bd = 360 * 360; for (const q of G.enemies) { if (q === e || q.dead || q.attached) continue; const d2 = U.dist2(q.x, q.y, e.x, e.y); if (d2 < bd) { bd = d2; best = q; } }
        if (best) { FX.arc(e.x, e.y, best.x, best.y, '#8fd6d8', 0.14, 6); baseHurt(best, dmg * f.chain[1] * k, { kind: 'arc' }); }
      }
    } finally { odDepth--; }
    return r;
  };

  // =====================================================================================================
  // E. Ultimate runtime
  // =====================================================================================================
  const dpsRef = () => LL.V18.dpsRef(), fromDps = (fn, name) => LL.V18.fromDps(fn, name);
  const tough = (x, y, R) => { let best = null, bh = -1; for (const e of G.enemies) { if (e.dead || e.attached || U.dist2(e.x, e.y, x, y) > R * R) continue; const h = e.hp + (e.boss ? 1e18 : 0); if (h > bh) { bh = h; best = e; } } return best; };
  const densest = () => { if (G.boss && !G.boss.dead) return G.boss; let best = null, bn = -1; const L2 = G.enemies.filter(e => !e.dead && !e.attached).slice(0, 80); for (const e of L2) { let n = 0; for (const q of L2) if (U.dist2(e.x, e.y, q.x, q.y) < 300 * 300) n++; if (n > bn) { bn = n; best = e; } } return best; };
  A.ultFire = (u, def, m) => {
    const P = G.player, ref = dpsRef();
    if (u.ult === 'arc7') {
      const list = G.enemies.filter(e => !e.dead && !e.attached && U.dist2(e.x, e.y, P.x, P.y) < 650 * 650).sort((a, b) => U.dist2(a.x, a.y, P.x, P.y) - U.dist2(b.x, b.y, P.x, P.y)).slice(0, 8);
      let px = P.x, py = P.y;
      for (const e of list) { FX.arc(px, py, e.x, e.y, def.col, 0.25, 8); px = e.x; py = e.y; fromDps(() => G.hurtEnemy(e, ref * 1.2 * m, { kind: 'ult', silent: false }), LL.ULTIMATES[u.ult].name); if (LL.Status) LL.Status.apply(e, 'shock', 3, 1); }
      if (list.length) { FX.ring(P.x, P.y, def.col, P.r, 180, 0.35, 4); play('ultArc'); }
      return list.length > 0;
    }
    if (u.ult === 'tk5') { const t = densest(); if (!t) return false; G.ult.beacon = { x: t.x, y: t.y, r: 320, t: 6, max: 6, amp: 0.35 * m, col: def.col }; play('target'); return true; }
    if (u.ult === 'mr9') {
      const tg = G.enemies.filter(e => !e.dead && !e.attached).sort((a, b) => b.hp - a.hp).slice(0, 5); if (!tg.length) return false;
      for (let i = 0; i < 10; i++) { const e = tg[i % tg.length]; G.ult.shells.push({ x: e.x + U.rand(-70, 70), y: e.y + U.rand(-70, 70), t: 0.7 + i * 0.12, T: 0.7 + i * 0.12, r: 150, dmg: ref * 0.6 * m }); }
      play('lock'); return true;
    }
    if (u.ult === 'ov2') { G.ult.ovT = 6; G.ult.ovM = m; G.recalc(); FX.ring(P.x, P.y, def.col, P.r, 220, 0.5, 6); play('perk'); return true; }
    if (u.ult === 'vx100') {
      const e = tough(P.x, P.y, 900); if (!e) return false;
      G.ult.shells.push({ x: e.x, y: e.y, t: 0.55, T: 0.55, r: 170, dmg: ref * 3 * m, lance: true, tgt: e });
      play('ultBuild'); return true;
    }
    return false;
  };
  A.ultUpdate = dt => {
    const u = A.ultItem(), U2 = G.ult; if (!u || !U2 || !G.player) return;
    const def = LL.ULTIMATES[u.ult], m = A.ultMag(u);
    if (U2.beacon && (U2.beacon.t -= dt) <= 0) U2.beacon = null;
    if (U2.ovT > 0 && (U2.ovT -= dt) <= 0) { U2.ovT = 0; G.recalc(); }
    if (U2.hxT > 0) U2.hxT -= dt; if (U2.hxCd > 0) U2.hxCd -= dt;
    for (let i = U2.shells.length - 1; i >= 0; i--) {
      const s = U2.shells[i]; s.t -= dt; if (s.t > 0) continue;
      U2.shells.splice(i, 1);
      if (s.lance) {
        const e = s.tgt && !s.tgt.dead ? s.tgt : null, x = e ? e.x : s.x, y = e ? e.y : s.y;
        FX.explosion(x, y, s.r, '#e8183a', true); G.shake(6);
        fromDps(() => { if (e) G.hurtEnemy(e, s.dmg + e.max * (e.boss ? 0.015 : 0.04), { kind: 'ult' }); G.blast(x, y, s.r, s.dmg * 0.3, '#e8183a', true); }, LL.ULTIMATES[u.ult].name);
        U2.beacon = { x, y, r: 260, t: 4, max: 4, amp: 0.4, col: '#e8183a' }; play('ultStrike', true);
      } else fromDps(() => G.blast(s.x, s.y, s.r, s.dmg, '#ffb04a', true), LL.ULTIMATES[u.ult].name);
    }
    if (u.ult === 'hx3') return; // reactive only
    if ((U2.t -= dt) <= 0) U2.t = A.ultFire(u, def, m) ? def.cd : 1;
    U2.cdMax = def.cd;
  };
  const baseUpdate = G.update;
  G.update = dt => { baseUpdate(dt); if (G.state === 'run') A.ultUpdate(dt); };
  // HX-3: reactive damage cut + shield
  const baseDmgP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const U2 = G.ult, u = U2 && A.ultItem(); let m = 0;
    if (u && u.ult === 'hx3' && U2.hxT > 0) dmg *= 1 - Math.min(0.7, 0.45 * A.ultMag(u));
    const r = baseDmgP(dmg, fx, fy, deb), P = G.player;
    if (u && u.ult === 'hx3' && U2.hxCd <= 0 && P && P.hp > 0 && P.hp < P.maxHp * 0.4) {
      m = A.ultMag(u); U2.hxCd = 40; U2.hxT = 5; P.shield = Math.max(P.shield || 0, P.maxHp * 0.3 * m);
      FX.ring(P.x, P.y, '#f2c14e', P.r, 160, 0.5, 6); play('hardline'); LL.UI.banner('HARDLINE FRAME ENGAGED', 1.0);
    }
    return r;
  };
  // stat effects (OV-2 overclock, VX-100 passive, SS-family Ascendant perks): shared by run and pre-run
  A.applyStats = (st, sv, live) => {
    const u = A.ultItem(sv);
    if (u && u.ult === 'vx100') { st.dmg *= 1.12; st.armor = Math.min(0.8, st.armor + 0.08); }
    if (live && G.ult && G.ult.ovT > 0) { const m = G.ult.ovM || 1; st.rate *= 1 + 0.4 * m; if (st.move !== undefined) st.move *= 1 + 0.3 * m; st.crit += 0.12 * m; }
    A.ssApply(st, sv);
    return st;
  };
  const baseApply = L.applyStats;
  L.applyStats = st => { baseApply(st); A.applyStats(st, S(), true); };
  const basePre = M.preRunStats;
  M.preRunStats = () => A.applyStats(basePre(), S(), false);
  const basePM = L.powerMods;
  L.powerMods = sv => {
    const p = basePM(sv), sc = A.secItem(sv), u = A.ultItem(sv);
    if (sc) p.off *= 1 + 0.3 * A.secMul(sc);
    p.off *= A.odPower(sv);
    if (u) p.off *= 1 + (u.usss ? 0.25 : 0.08 * A.ultMag(u));
    return p;
  };

  // =====================================================================================================
  // F. SS-family Ascendant perks: a 5th perk tier on SS / SSS equipment and weapons (shown in the Inspector, applied in stats)
  // =====================================================================================================
  LL.SS_PERKS = {
    weapon: { name: 'Null Dominion', desc: '+15% damage, +10% fire rate.', st: s => { s.dmg *= 1.15; s.rate *= 1.1; } },
    core: { name: 'Singular Reactor', desc: '+12% damage, +8% fire rate.', st: s => { s.dmg *= 1.12; s.rate *= 1.08; } },
    plating: { name: 'Last Bulkhead', desc: '+15% Max Hull, +5% damage reduction.', st: s => { s.maxHp *= 1.15; s.armor = Math.min(0.8, s.armor + 0.05); } },
    thruster: { name: 'Vector Override', desc: '−20% dash cooldown, +15% move speed, +8% damage.', st: s => { if (s.dashCd !== undefined) s.dashCd *= 0.8; if (s.move !== undefined) s.move *= 1.15; s.dmg *= 1.08; } },
    gauntlets: { name: 'Breaker Protocol', desc: '+30% crit damage, +6% crit chance.', st: s => { s.critMul += 0.3; s.crit += 0.06; } },
    optics: { name: 'Hunter Lattice', desc: '+15% range, +10% crit chance.', st: s => { if (s.range !== undefined) s.range *= 1.15; s.crit += 0.1; } }
  };
  A.ssEquipped = sv => { sv = sv || S(); return LL.GEAR_SLOTS.map(s => sv.inventory.find(i => i.id === sv.armory.equipped[s])).filter(it => it && LL.Grade.isSS(it)); };
  A.ssApply = (st, sv) => { for (const it of A.ssEquipped(sv)) { const p = LL.SS_PERKS[it.slot]; if (p) p.st(st); } };
  const baseItemPerks = L.itemPerks;
  L.itemPerks = it => {
    const out = baseItemPerks(it);
    if (it && LL.Grade.isSS(it) && LL.SS_PERKS[it.slot]) out.push({ tier: 'Ascendant', name: LL.SS_PERKS[it.slot].name, desc: LL.SS_PERKS[it.slot].desc });
    if (it && it.slot === 'ultimate' && LL.ULTIMATES[it.ult]) out.push({ tier: it.usss ? 'SSS Siege Core' : 'Siege Core', name: LL.ULTIMATES[it.ult].cls, desc: LL.ULTIMATES[it.ult].desc(A.ultMag(it)) });
    return out;
  };

  // =====================================================================================================
  // G. Drops: Ultimates and Overdrive designs from raid bosses, Sector 07–09 commanders (Cataclysmic+) and the Sanctum (depth III+)
  // =====================================================================================================
  A.dropUlt = (chance, mythic) => {
    if (Math.random() >= chance || !G.player) return null;
    const it = A.makeUlt(Math.random() < mythic ? 'mythic' : 'legendary');
    G.drops.push({ type: 'gear', x: G.player.x + U.rand(-40, 40), y: G.player.y + U.rand(-40, 40), item: it, mag: true });
    LL.UI.toast('Siege Core: ' + it.name); play('perk'); return it;
  };
  A.dropOd = chance => { if (Math.random() >= chance) return null; const g = A.odRoll(); LL.UI.toast('Surge mod: ' + LL.OVERDRIVE[g.id].name + (g.dup ? ' (max rank, +5,000 Scrap)' : ' · Rank ' + g.rank)); (G.run.od = G.run.od || []).push(g.id); return g; };
  if (G.onRaidBossKilled) {
    const baseRK = G.onRaidBossKilled;
    G.onRaidBossKilled = e => { baseRK(e); const ti = (M.raidTier().id || 0); A.dropUlt(0.08 + 0.04 * ti, 0.25 + 0.05 * ti); A.dropOd(0.35 + 0.05 * ti); };
  }
  const baseBK = G.onBossKilled;
  G.onBossKilled = (...a) => {
    const r = baseBK(...a);
    const hi = ['cataclysm', 'extinction'].includes(S().settings.difficulty);
    if (G.mode === 'dungeon' && G.dg && G.dg.depth >= 3) { A.dropUlt(0.06, 0.3); A.dropOd(0.2); }
    else if (G.sector && G.sector.tier >= 7 && hi && G.mode !== 'raid') { A.dropUlt(0.04, 0.3); A.dropOd(0.1); }
    return r;
  };

  // =====================================================================================================
  // H. Automation: fusion (gear up to a rarity, charms, Tech-Parts, Twin), crate auto-open
  // =====================================================================================================
  A.protect = it => !!(it.unique || it.set || LL.Grade.of(it) || it.fz || it.usss || it.slot === 'ultimate' || (Gear.kitOf && Gear.kitOf(it)));
  A.fuseGear = maxR => {
    const top = Math.min(RI(maxR || 'rare'), RI('legendary')); let n = 0;
    for (let ri = 0; ri <= top; ri++) {
      const r = LL.RARITIES[ri];
      const pool = () => S().inventory.filter(i => i.rarity === r && i.slot !== 'charm' && i.slot !== 'ultimate' && !Gear.isEquipped(S(), i.id) && !A.protect(i));
      for (const slot of LL.GEAR_SLOTS) {
        let g = pool().filter(i => i.slot === slot), guard = 0;
        while (g.length >= 3 && guard++ < 500) { const ids = g.slice(0, 3).map(i => i.id); if (!M.fuseCheck(ids).ok) break; M.fuse(ids); n++; g = pool().filter(i => i.slot === slot); }
      }
    }
    return n;
  };
  A.fuseCharms = () => { // 3 identical unequipped charms of one rarity → the same charm one rarity up (Mythic is the top)
    const sv = S(); let n = 0, again = true;
    while (again) {
      again = false;
      const groups = {};
      for (const it of sv.inventory) if (it.slot === 'charm' && it.rarity !== 'mythic' && !Gear.isEquipped(sv, it.id)) (groups[it.charm + '|' + it.rarity] = groups[it.charm + '|' + it.rarity] || []).push(it);
      for (const [k, g] of Object.entries(groups)) {
        while (g.length >= 3) {
          const use = g.splice(0, 3), [cid, r] = k.split('|'), cost = M.fuseCost(r);
          if (sv.account.scrap < cost) return n;
          for (const it of use) sv.inventory.splice(sv.inventory.indexOf(it), 1);
          sv.account.scrap -= cost; sv.inventory.push(L.makeCharm(LL.RARITIES[RI(r) + 1], cid)); n++; again = true;
        }
      }
    }
    if (n) LL.Save.save(); return n;
  };
  A.mergeParts = () => {
    if (!TP) return 0; let n = 0, again = true;
    while (again) { again = false; for (const id of Object.keys(LL.TECH_PARTS)) for (const r of LL.TP_RARITIES) while (TP.mergeable(id, r)) { if (!TP.merge(id, r)) break; n++; again = true; } }
    return n;
  };
  A.autoTwin = () => { // pairs of the same identity (weapon, SS pattern, Unique or set piece), Epic+, into the equipped / better copy
    const V = LL.V17; if (!V || !V.twinFuse) return 0; let n = 0, guard = 0, again = true;
    while (again && guard++ < 300) {
      again = false;
      const sv = S(), groups = {};
      for (const it of sv.inventory) { const k = V.kindKey(it); if (!k || k.startsWith('g:') || RI(it.rarity) < 2 || (it.fz || 0) >= V.TWIN_MAX) continue; (groups[k + '|' + it.rarity + '|' + (LL.Grade.of(it) || '')] = groups[k + '|' + it.rarity + '|' + (LL.Grade.of(it) || '')] || []).push(it); }
      for (const g of Object.values(groups)) {
        if (g.length < 2) continue;
        g.sort((a, b) => (Gear.isEquipped(sv, b.id) - Gear.isEquipped(sv, a.id)) || ((b.fz || 0) - (a.fz || 0)) || ((b.lvl || 0) - (a.lvl || 0)));
        const other = g.slice(1).find(o => !Gear.isEquipped(sv, o.id)); if (!other) continue;
        const c = V.twinCheck([g[0].id, other.id]); if (!c.ok) continue;
        if (V.twinFuse([g[0].id, other.id])) { n++; again = true; break; }
      }
    }
    return n;
  };
  A.autoFuseAll = () => {
    const af = S().settings.autoFuse || {};
    const r = { gear: af.gear && af.gear !== 'off' ? A.fuseGear(af.gear) : 0, charms: af.charms ? A.fuseCharms() : 0, parts: af.parts ? A.mergeParts() : 0, twin: af.twin ? A.autoTwin() : 0 };
    r.total = r.gear + r.charms + r.parts + r.twin; if (r.total) LL.Save.save(); return r;
  };
  A.runAllNow = () => { const r = { gear: A.fuseGear((S().settings.autoFuse || {}).gear === 'off' ? 'rare' : (S().settings.autoFuse || {}).gear), charms: A.fuseCharms(), parts: A.mergeParts(), twin: A.autoTwin() }; r.total = r.gear + r.charms + r.parts + r.twin; LL.Save.save(); return r; };
  // run after banking a run and after crate openings
  const baseEnd = G.endRun;
  G.endRun = (...a) => { const r = baseEnd(...a); try { if (S().settings.autoFuse && S().settings.autoFuse.onBank) A.autoFuseAll(); } catch (err) { console.warn('auto-fuse', err); } return r; };

  // crate auto-open: ×10 batches until funds run out, a stop rule triggers, or 25 batches; auto-salvage rules apply to the haul
  A.autoOpen = (type, stop) => {
    const C = LL.Crates, sv = S(), all = [], kept = []; let designs = 0, batches = 0, salv = 0, hit = null;
    while (batches < 25) {
      const n = C.price(type, 10).ok ? 10 : C.price(type, 1).ok ? 1 : 0; if (!n) break;
      const res = C.open(type, n); if (!res) break; batches++; designs += res.designs || 0;
      for (const it of res.items) {
        all.push(it);
        if (!it.autoSalvaged && !LL.Grade.of(it) && !it.unique && Gear.shouldAutoSalvage(it, sv.settings)) {
          const i = sv.inventory.indexOf(it); if (i >= 0) { sv.inventory.splice(i, 1); sv.account.scrap += Gear.salvageValue(it); if (it.slot === 'weapon') sv.account.designs += Gear.designYield(it); salv++; continue; }
        }
        kept.push(it);
      }
      hit = res.items.find(it => (stop === 's' && LL.Grade.of(it)) || (stop === 'mythic' && (it.rarity === 'mythic' || LL.Grade.of(it))));
      if (hit) break;
    }
    if (sv.settings.autoFuse && sv.settings.autoFuse.onBank) A.autoFuseAll();
    LL.Save.save();
    return { items: kept, all, designs, batches, salvaged: salv, stopHit: hit || null, type };
  };

  // =====================================================================================================
  // I. Inventory sorting (Armory) — `UI.invSort`: power (default), rarity, level, newest, slot
  // =====================================================================================================
  A.SORTS = { power: 'Power', rarity: 'Rarity', level: 'Level', newest: 'Newest', slot: 'Slot' };
  A.sortInv = (list, mode, score) => {
    const gr = it => ({ sss: 3, ss: 2, s: 1 })[LL.Grade.of(it)] || 0, sl = it => ['weapon', ...LL.GEAR_SLOTS.filter(s => s !== 'weapon'), 'ultimate', 'charm'].indexOf(it.slot);
    const by = {
      rarity: (x, y) => (gr(y) - gr(x)) || (RI(y.rarity) - RI(x.rarity)) || ((y.lvl || 0) - (x.lvl || 0)),
      level: (x, y) => ((y.lvl || 0) - (x.lvl || 0)) || (RI(y.rarity) - RI(x.rarity)),
      newest: () => 0,
      slot: (x, y) => (sl(x) - sl(y)) || (gr(y) - gr(x)) || (RI(y.rarity) - RI(x.rarity))
    }[mode];
    if (mode === 'newest') return list.reverse();
    return by ? list.sort(by) : list.sort((x, y) => (score(y) - score(x)) || ((y.lvl || 0) - (x.lvl || 0)) || (y.roll - x.roll));
  };


  // =====================================================================================================
  // K. Longevity (Frost: "SSS took a couple of hours; an SS in a survivor game takes days, weeks or months"). Top-grade
  // progression costs are raised ~3–6× and S-Grade drops are rarer. Items already owned are untouched.
  // =====================================================================================================
  A.LONG = { ssForge: { solar: 45, voidc: 35, scrap: 150000 }, ssGear: { solar: 36, voidc: 36, scrap: 120000 }, sss: { solaris: 80, scrap: 1500000 },
    track: [6, 10, 16, 24, 34], sChance: { sgrade: 0.04, vault: 0.1 }, pityS: 120 };
  Object.assign(LL.SS_FORGE, A.LONG.ssForge);
  if (LL.SS_GEAR_FORGE) Object.assign(LL.SS_GEAR_FORGE, A.LONG.ssGear);
  if (LL.V16 && LL.V16.SSS_COST) Object.assign(LL.V16.SSS_COST, A.LONG.sss);
  LL.SS_TRACK.solarCost.splice(0, 5, ...A.LONG.track); LL.SS_TRACK.voidCost.splice(0, 5, ...A.LONG.track);
  Object.assign(LL.SGRADE_CHANCE, A.LONG.sChance); LL.PITY_S = A.LONG.pityS;
  A.SSS_ULT_COST.solaris = 120; A.SSS_ULT_COST.scrap = 2500000;
  // item levels past 50 get steeper: ×(1 + ((lvl − 50) / 20)²)
  const baseUpCost = Gear.upgradeCost;
  Gear.upgradeCost = it => { const lv = it.lvl || 0, x = Math.max(0, lv - 50) / 20; return Math.round(baseUpCost(it) * (1 + x * x)); };
  if (LL.V18 && LL.V18.RAID_DROPS) { const R = LL.V18.RAID_DROPS; R.sChance = 0.03; R.sPer = 0.015; R.cores = [[0, 0], [0, 1], [1, 1], [1, 1], [1, 2]]; }

  // =====================================================================================================
  // L. Modifier v2 (Frost: "more meaningful equipment modifiers, not just incendiary trail when dashing"). The v1.0 procs dealt
  // fixed numbers (30–70 × damage stat) that vanish in the endgame; each modifier now adds an effect measured in seconds of
  // your live DPS or in % Max Hull, so it keeps its weight at any Power. Old effects stay; texts describe the whole package.
  // =====================================================================================================
  const MD = LL.MODS, has = k => G.mods && G.mods.has(k);
  Object.assign(MD.smelter, { name: 'Thermite Wake', desc: 'Dashing leaves a burning trail and primes your guns: for 3s every hit Scorches, and burning hostiles take +20% damage.' });
  Object.assign(MD.afterburner, { desc: 'Dash travels 30% farther and leaves plasma puddles; for 2s after a dash, +25% fire rate.' });
  Object.assign(MD.breach, { desc: 'Dash ends in a 200px shockwave worth 1.5s of your DPS that Ruptures (3 stacks).' });
  Object.assign(MD.scavenger, { desc: 'Kills restore 0.3% Max Hull.' });
  Object.assign(MD.detonator, { desc: 'Kills have a 15% chance to explode in 150px for 0.5s of your DPS.' });
  Object.assign(MD.static, { desc: 'Every 2.5s, arc lightning chains through 3 hostiles for 0.6s of your DPS each and Shocks them.' });
  Object.assign(MD.redline, { desc: 'Below 35% Hull: +35% fire rate and 20% less damage taken.' });
  Object.assign(MD.overclock, { desc: 'While standing still: +25% fire rate and +15% damage.' });
  Object.assign(MD.era, { desc: 'When your shield breaks, a 260px shockwave deals 2s of your DPS.' });
  Object.assign(MD.siphon, { desc: 'Crits restore 0.2% Max Hull as shield (up to 30% Max Hull).' });
  Object.assign(MD.voidtread, { desc: 'Dashing slams a 160px seismic stake for 1s of your DPS that Ruptures (2 stacks).' });
  Object.assign(MD.spall, { desc: '+10% damage reduction.' });
  const baseDash = L.onDash;
  L.onDash = (...a) => {
    baseDash(...a); const P = G.player; if (!P || !G.stats) return;
    const ref = dpsRef();
    if (has('smelter')) G.m18smelt = G.time + 3;
    if (has('afterburner')) G.m18burn = G.time + 2;
    if (has('voidtread')) { fromDps(() => G.blast(P.x, P.y, 160 * (G.stats.area || 1), ref * 1, '#d9a227', false), MD.voidtread.name); for (const e of G.enemies) if (!e.dead && U.dist2(e.x, e.y, P.x, P.y) < 160 * 160) LL.Status.apply(e, 'rupture', 4, 2); }
    if (has('breach')) setTimeout0(0.16, () => { fromDps(() => G.blast(P.x, P.y, 200 * (G.stats.area || 1), ref * 1.5, LL.PAL.dash, true), MD.breach.name); for (const e of G.enemies) if (!e.dead && U.dist2(e.x, e.y, P.x, P.y) < 200 * 200) LL.Status.apply(e, 'rupture', 4, 3); });
  };
  const q0 = []; function setTimeout0(t, fn) { q0.push({ t, fn }); }
  const baseKill = L.onKill;
  L.onKill = (e, ...a) => {
    baseKill(e, ...a); const P = G.player; if (!P || !e) return;
    if (has('scavenger')) G.heal(P.maxHp * 0.003);
    if (has('detonator') && Math.random() < 0.15) fromDps(() => G.blast(e.x, e.y, 150 * (G.stats.area || 1), dpsRef() * 0.5, '#ff8a3d', false), MD.detonator.name);
  };
  const baseShieldBreak = L.onShieldBreak;
  L.onShieldBreak = (...a) => { if (baseShieldBreak) baseShieldBreak(...a); const P = G.player; if (has('era') && P && !(G.m18era > G.time)) { G.m18era = G.time + 6; fromDps(() => G.blast(P.x, P.y, 260, dpsRef() * 2, LL.PAL.dash, true), MD.era.name); } };
  const baseHurt2 = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    if (e && !e.dead && G.player) {
      if (G.m18smelt > G.time) { if (!o.m18) LL.Status.apply(e, 'burn', 3, 1); }
      if (has('smelter') && e.burnT > 0) dmg *= 1.2;
      if (has('overclock') && Math.hypot(G.player.vx || 0, G.player.vy || 0) < 20) dmg *= 1.15;
      if (o.crit && has('siphon')) { const P = G.player; P.shield = Math.min(P.maxHp * 0.3, Math.max(P.shield || 0, (P.shield || 0) + P.maxHp * 0.002)); }
    }
    return baseHurt2(e, dmg, o);
  };
  const baseTaken = L.dmgTakenMul;
  L.dmgTakenMul = (...a) => { let m = baseTaken(...a); const P = G.player; if (has('redline') && P && P.hp < P.maxHp * 0.35) m *= 0.8; if (has('spall')) m *= 0.978; return m; }; // spall 8% → ~10% total
  const baseFR = G.fireRateMul;
  G.fireRateMul = () => Math.min(LL.RATE_CAP, baseFR() * (G.m18burn > G.time ? 1.25 : 1));
  let staticT = 2.5;
  const baseUpd3 = G.update;
  G.update = dt => {
    baseUpd3(dt); if (G.state !== 'run') return;
    for (let i = q0.length - 1; i >= 0; i--) if ((q0[i].t -= dt) <= 0) { const f = q0[i].fn; q0.splice(i, 1); f(); }
    if (has('static') && (staticT -= dt) <= 0) {
      staticT = 2.5; const P = G.player, ref = dpsRef(); let x = P.x, y = P.y; const hit = new Set();
      for (let k = 0; k < 3; k++) { let best = null, bd = 520 * 520; for (const e of G.enemies) { if (e.dead || e.attached || hit.has(e)) continue; const d2 = U.dist2(e.x, e.y, x, y); if (d2 < bd) { bd = d2; best = e; } } if (!best) break; hit.add(best); FX.arc(x, y, best.x, best.y, '#f4e27a', 0.16, 7); fromDps(() => G.hurtEnemy(best, ref * 0.6, { kind: 'arc', m18: true }), MD.static.name); LL.Status.apply(best, 'shock', 2, 1); x = best.x; y = best.y; }
    }
  };
  const baseNew3 = G.newRun; G.newRun = (...a) => { q0.length = 0; staticT = 2.5; G.m18smelt = G.m18burn = G.m18era = 0; return baseNew3(...a); };
  // =====================================================================================================
  // J. Save
  // =====================================================================================================
  A.sanitizeUlt = it => {
    it.rarity = it.usss ? 'mythic' : it.rarity === 'mythic' ? 'mythic' : 'legendary';
    if (it.usss && it.ult !== 'vx100') delete it.usss;
    if (it.ult === 'vx100') it.usss = true;
    it.name = LL.ULTIMATES[it.ult].name; it.mods = [];
    it.stats = (Array.isArray(it.stats) ? it.stats : []).filter(s => s && LL.GEAR_STATS.ultimate.some(g => g[0] === s.k)).map(s => ({ k: s.k, q: U.clamp(+s.q || 0, 0, 1) }));
    if (!it.stats.length) it.stats = [{ k: 'dmg', q: 0.5 }];
    it.lvl = U.clamp(Math.floor(+it.lvl || 0), 0, A.ultMax(it));
    delete it.grade; delete it.set; delete it.unique;
  };
  if (TP && TP.sanitize) { const baseTPS = TP.sanitize; TP.sanitize = d => { const od = d.techparts && d.techparts.od; const r = baseTPS(d); if (od && d.techparts) d.techparts.od = od; return r; }; } // keep Overdrive designs through the v1.4 rebuild
  A.sanitize = d => {
    const eq = d.armory.equipped;
    if (eq.secondary === undefined) eq.secondary = null;
    if (eq.ultimate === undefined) eq.ultimate = null;
    const sec = eq.secondary && d.inventory.find(i => i.id === eq.secondary);
    if (!sec || !A.secOk(sec, d)) eq.secondary = null;
    const ul = eq.ultimate && d.inventory.find(i => i.id === eq.ultimate);
    if (!ul || ul.slot !== 'ultimate') eq.ultimate = null;
    const t = d.techparts || (d.techparts = {}), od = t.od && typeof t.od === 'object' ? t.od : {};
    const own = {}, sock = {};
    for (const [k, v] of Object.entries(od.own || {})) if (LL.OVERDRIVE[k]) own[k] = U.clamp(Math.floor(+v || 0), 1, 3);
    for (const [w, k] of Object.entries(od.sock || {})) if (LL.WEAPONS[w] && k && own[k] && LL.OVERDRIVE[k].w === w) sock[w] = k;
    t.od = { own, sock };
    const af = d.settings.autoFuse && typeof d.settings.autoFuse === 'object' ? d.settings.autoFuse : {};
    d.settings.autoFuse = { gear: ['off', 'common', 'rare', 'epic', 'legendary'].includes(af.gear) ? af.gear : 'off', charms: !!af.charms, parts: !!af.parts, twin: !!af.twin, onBank: !!af.onBank };
    d.settings.invSort = A.SORTS[d.settings.invSort] ? d.settings.invSort : 'power';
    d.settings.autoOpenStop = ['none', 'mythic', 's'].includes(d.settings.autoOpenStop) ? d.settings.autoOpenStop : 's';
    return d;
  };
})(window.LL);

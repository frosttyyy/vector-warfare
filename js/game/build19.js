// VECTOR WARFARE v1.9 Tier 3 — build crafting (LL.B19). Loads after v19.js.
// A. Artifacts: one equipped, a scaling passive (crit chance, crit damage, fire rate, raw attack or damage reduction) that reads
//    your own stats and grows with your in-run level, plus one class synergy and one weapon synergy each.
// B. Operator Specializations: a 10-node tree per class, funded by Operator XP (account XP earned while running that class).
// C. Slot Mastery: salvaged / fused gear feeds a per-slot mastery track (+1.5% item stats per level, milestones at 10 / 20).
// D. End-game XP scaling (raid tier and cycles, swarm depth, dungeon depth, pushes) and artifact / Fragment drops.
// E. Build presets (3 slots).
// Every bonus is expressed as a key (dmg, rate, crit, cdmg, dr, hull, boss, heat, sapN, ...) summed in B.keys(); generic keys
// apply to stats in B.apply(), combat keys are read through G.b19.K in the wrappers below and in v19.js through V19.sk().
(function (LL) {
  const B = LL.B19 = {}, G = LL.G, U = LL.U, M = LL.Meta, L = LL.Loadout, FX = LL.FX, Gear = LL.Gear, V = LL.V19;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a), RI = r => LL.RARITIES.indexOf(r);
  const opId = () => (M.operator ? M.operator().id : 'baseline');

  // =====================================================================================================
  // A. Artifacts. Save: d.arts = { inv:[{u, id, r, lv, fs}], eq, seq, frag, g }.
  // Magnitude m = rarity × (1 + 8% per level above 1); in a run × Resonance (1 + 0.5% per operator level, max +50%).
  // =====================================================================================================
  B.ART_R = ['rare', 'epic', 'legendary', 'mythic'];
  B.ART_RM = { rare: 1, epic: 1.4, legendary: 1.9, mythic: 2.6 };
  B.ART_MAX = { rare: 10, epic: 15, legendary: 20, mythic: 25 };
  B.ART_DIS = { rare: 6, epic: 14, legendary: 32, mythic: 70 };
  B.ASSEMBLE = 60; // Fragments for a random artifact
  const pct = v => Math.round(v * 1000) / 10 + '%';
  B.ARTS = {
    gunsight: { name: 'Cold Eye', kind: 'crit', icon: 'art_gunsight', col: '#e8483a',
      apply: (st, m) => { st.crit += 0.01 * m + 0.025 * m * Math.max(0, st.crit); },
      txt: m => '+' + pct(0.01 * m) + ' crit chance, plus ' + pct(0.025 * m) + ' of your own crit chance',
      cls: 'deadeye', clsK: { oc: 0.08 }, clsT: '+8% Overcrit chance', wep: 'chrono', wepK: { crit: 0.1 }, wepT: '+10% crit chance' },
    breaker: { name: 'Fault Finder', kind: 'critdmg', icon: 'art_breaker', col: '#ff8a3d',
      apply: (st, m) => { st.critMul += 0.04 * m + 0.03 * m * Math.max(0, st.critMul - 1); },
      txt: m => '+' + pct(0.04 * m) + ' crit damage, plus ' + pct(0.03 * m) + ' of your own crit damage bonus',
      cls: 'vulcan', clsK: { heat: 0.3 }, clsT: 'Heat bonuses +30%', wep: 'voidcore', wepK: { cdmg: 0.5 }, wepT: '+50% crit damage' },
    governor: { name: 'Metronome', kind: 'rate', icon: 'art_governor', col: '#f2c14e',
      apply: (st, m) => { st.rate *= 1 + 0.022 * m + 0.015 * m * Math.max(0, st.rate - 1); },
      txt: m => '+' + pct(0.022 * m) + ' fire rate, plus ' + pct(0.015 * m) + ' of your own fire rate bonus',
      cls: 'vulcan', clsK: { heatGain: 0.25 }, clsT: 'Heat builds 25% faster', wep: 'glaive', wepK: { rate: 0.12 }, wepT: '+12% fire rate' },
    cyclic: { name: 'Hungry Belt', kind: 'atk', icon: 'art_cyclic', col: '#d9a23a',
      apply: () => {},
      txt: m => 'Kills load Feed (max 30, drains after 2s without a kill): +' + pct(0.004 * m) + ' damage per Feed',
      cls: 'spectre', clsK: { feedCap: 15 }, clsT: 'Feed cap 45', wep: 'pulse', wepK: { feedMul: 0.5 }, wepT: 'Feed +50% stronger' },
    tungsten: { name: 'Dead Weight', kind: 'atk', icon: 'art_tungsten', col: '#c9b48a',
      apply: (st, m, lv) => { st.dmg *= 1 + 0.025 * m + 0.0015 * m * Math.min(100, lv || 1); },
      txt: m => '+' + pct(0.025 * m) + ' damage, plus ' + pct(0.0015 * m) + ' per run level (up to Lv.100)',
      cls: 'bulwark', clsK: { veng: 0.03 }, clsT: 'Vengeance +3% per stack', wep: 'mortar', wepK: { area: 0.15, blast: 0.15 }, wepT: '+15% area, +15% explosion damage' },
    hammer: { name: 'Door Knocker', kind: 'atk', icon: 'art_hammer', col: '#e0883a',
      apply: (st, m) => { st.dmg *= 1 + 0.015 * m; },
      txt: m => '+' + pct(0.015 * m) + ' damage, +' + pct(0.05 * m) + ' damage to commanders and raid bosses',
      cls: 'spectre', clsK: { phase: 0.2 }, clsT: 'Phase Strike +20% damage', wep: 'sovereign', wepK: { boss: 0.25 }, wepT: '+25% damage to commanders' },
    bulkhead: { name: 'Watertight', kind: 'dr', icon: 'art_bulkhead', col: '#9aa39d',
      apply: (st, m) => { st.armor = Math.min(0.85, 1 - (1 - st.armor) * (1 - Math.min(0.4, 0.02 * m))); st.maxHp = Math.round(st.maxHp * (1 + 0.02 * m)); },
      txt: m => 'Cuts remaining damage taken by ' + pct(Math.min(0.4, 0.02 * m)) + ', +' + pct(0.02 * m) + ' Max Hull',
      cls: 'bulwark', clsK: { dr: 0.06 }, clsT: '+6% damage reduction', wep: 'repulsor', wepK: { hull: 0.1 }, wepT: '+10% Max Hull' },
    ablative: { name: 'Shed Skin', kind: 'dr', icon: 'art_ablative', col: '#b8c2b0',
      apply: () => {},
      txt: m => 'Damage reduction rises as Hull drops: up to ' + pct(Math.min(0.5, 0.05 * m)) + ' at 0% Hull',
      cls: 'spectre', clsK: { regen: 0.3 }, clsT: 'Regeneration +30%', wep: 'cryo', wepK: { dr: 0.04 }, wepT: '+4% damage reduction' },
    demo: { name: 'Short Fuse', kind: 'atk', icon: 'art_demo', col: '#a3b86c',
      apply: (st, m) => { if (st.area !== undefined) st.area *= 1 + 0.02 * m; },
      txt: m => '+' + pct(0.02 * m) + ' area, +' + pct(0.04 * m) + ' explosion damage',
      cls: 'sapper', clsK: { sapN: 1 }, clsT: '+1 Breach Sentry', wep: 'cataclysm', wepK: { blast: 0.3 }, wepT: '+30% explosion damage' },
    lattice: { name: 'Empty Quarter', kind: 'crit', icon: 'art_lattice', col: '#c23a4a', minR: 2,
      apply: (st, m) => { st.crit += 0.008 * m; st.critMul += 0.03 * m; st.dmg *= 1 + 0.01 * m; },
      txt: m => '+' + pct(0.008 * m) + ' crit chance, +' + pct(0.03 * m) + ' crit damage, +' + pct(0.01 * m) + ' damage',
      cls: 'baseline', clsK: { dmg: 0.1, rate: 0.1 }, clsT: '+10% damage and fire rate', wep: 'nullmeridian', wepK: { dmg: 0.18 }, wepT: '+18% damage' }
  };
  B.KIND = { crit: 'Crit Chance', critdmg: 'Crit Damage', rate: 'Fire Rate', atk: 'Raw Attack', dr: 'Damage Reduction' };
  B.d = () => { const d = S(); if (!d.arts || typeof d.arts !== 'object') d.arts = { inv: [], eq: null, seq: 1, frag: 0, g: 0 }; return d.arts; };
  B.artMag = (a, live) => {
    if (!a) return 0;
    const base = (B.ART_RM[a.r] || 1) * (1 + 0.08 * ((a.lv || 1) - 1));
    return live ? base * B.resonance() : base;
  };
  B.resonance = () => 1 + Math.min(0.5, 0.005 * B.opLevel(opId()));
  B.eqArt = () => { const d = B.d(); return d.inv.find(a => a.u === d.eq && B.ARTS[a.id]) || null; };
  B.mkArt = (id, r) => { const d = B.d(); return { u: 'a' + (d.seq++), id, r, lv: 1, fs: 0 }; };
  B.rollArt = (minI, luck) => {
    let i = Math.max(0, Math.min(3, minI | 0)); const w = [60, 28, 10, 2], roll = Math.random() * 100 / Math.max(1, luck || 1);
    let acc = 100; for (let k = 3; k > i; k--) { acc -= w[k]; if (roll >= acc) { i = k; break; } }
    const r = B.ART_R[i], pool = Object.keys(B.ARTS).filter(k => (B.ARTS[k].minR || 0) <= i);
    return B.mkArt(pool[Math.floor(Math.random() * pool.length)], r);
  };
  B.grantArt = a => { const d = B.d(); d.inv.push(a); if (!d.eq) d.eq = a.u; return a; };
  B.equipArt = u => { const d = B.d(); if (!d.inv.some(a => a.u === u)) return false; d.eq = d.eq === u ? null : u; LL.Save.save(); return true; };
  B.lvCost = a => { const f = { rare: 1, epic: 1.3, legendary: 1.7, mythic: 2.2 }[a.r] || 1; return { frag: Math.round((3 + 2 * a.lv) * f), scrap: Math.round(1500 * Math.pow(a.lv, 1.6) * f) }; };
  B.canLv = a => { if (!a || a.lv >= B.ART_MAX[a.r]) return false; const c = B.lvCost(a); return B.d().frag >= c.frag && S().account.scrap >= c.scrap; };
  B.levelArt = u => { const a = B.d().inv.find(x => x.u === u); if (!B.canLv(a)) return false; const c = B.lvCost(a); B.d().frag -= c.frag; S().account.scrap -= c.scrap; a.fs = (a.fs || 0) + c.frag; a.lv++; LL.Save.save(); return true; };
  B.disYield = a => (B.ART_DIS[a.r] || 6) + Math.floor((a.fs || 0) / 2);
  B.dismantle = u => {
    const d = B.d(), i = d.inv.findIndex(x => x.u === u); if (i < 0) return 0;
    const a = d.inv[i]; if (a.lk) return 0;
    const y = B.disYield(a); d.inv.splice(i, 1); if (d.eq === u) d.eq = null; d.frag += y; LL.Save.save(); return y;
  };
  B.toggleArtLock = u => { const a = B.d().inv.find(x => x.u === u); if (!a) return null; if (a.lk) delete a.lk; else a.lk = 1; LL.Save.save(); return !!a.lk; };
  B.assemble = () => { const d = B.d(); if (d.frag < B.ASSEMBLE) return null; d.frag -= B.ASSEMBLE; const a = B.grantArt(B.rollArt(0, 1)); LL.Save.save(); return a; };

  // =====================================================================================================
  // B. Operator Specializations. Save: d.spec = { xp:{op:n}, n:{op:{node:rank}} }.
  // Operator level 1–40 (points = level − 1). Rows: I 3 nodes × 5 ranks × 1 pt, II 3 × 3 × 2 pts (5 pts in tree),
  // III 2 × 1 × 4 pts (12 pts), IV capstone 1 of 2 × 6 pts (22 pts). Full tree = 47 pts > 39, so builds choose.
  // =====================================================================================================
  B.OP_MAX = 40;
  B.opNeed = l => Math.round(900 * Math.pow(l, 1.35));
  B.ROW = { 1: { max: 5, cost: 1, req: 0 }, 2: { max: 3, cost: 2, req: 5 }, 3: { max: 1, cost: 4, req: 12 }, 4: { max: 1, cost: 6, req: 22 } };
  const N = (id, row, n, fx, d) => ({ id, row, n, fx, d });
  B.SPEC = {
    baseline: { name: 'Line Infantry', nodes: [
      N('b1', 1, 'Drill Discipline', { dmg: 0.03 }, '+3% damage'), N('b2', 1, 'Cycle Training', { rate: 0.025 }, '+2.5% fire rate'), N('b3', 1, 'Plate Drill', { hull: 0.04 }, '+4% Max Hull'),
      N('b4', 2, 'Marksman Course', { crit: 0.02, cdmg: 0.06 }, '+2% crit chance, +6% crit damage'), N('b5', 2, 'Hardening Course', { dr: 0.03 }, '+3% damage reduction'), N('b6', 2, 'Breach Course', { boss: 0.06 }, '+6% damage to commanders'),
      N('b7', 3, 'Combined Arms', { dmg: 0.08, rate: 0.05 }, '+8% damage, +5% fire rate'), N('b8', 3, 'Field Logistics', { move: 0.09, dash: 0.1, area: 0.1 }, '+9% move, −10% dash cooldown, +10% area'),
      N('b_std', 4, 'Standard Issue', { dmg: 0.1, rate: 0.1, dr: 0.08 }, '+10% damage, +10% fire rate, +8% damage reduction'),
      N('b_adapt', 4, 'Field Adaptation', { adapt: 1 }, '+4% damage per weapon in the run, +2% damage reduction per evolved weapon') ] },
    deadeye: { name: 'Precision Marksman', nodes: [
      N('d1', 1, 'Steady Hands', { crit: 0.015 }, '+1.5% crit chance'), N('d2', 1, 'Hollow Tips', { cdmg: 0.06 }, '+6% crit damage'), N('d3', 1, 'Spotter Feed', { elite: 0.05 }, '+5% damage to elites and commanders'),
      N('d4', 2, 'Overpressure', { oc: 0.04 }, '+4% Overcrit chance'), N('d5', 2, 'Tungsten Core', { ocd: 0.12 }, '+12% Overcrit damage'), N('d6', 2, 'Long Glass', { far: 0.06 }, '+6% damage beyond 380px'),
      N('d7', 3, 'Relay Shot', { crit: 0.05, cdmg: 0.2 }, '+5% crit chance, +20% crit damage'), N('d8', 3, 'Fault Finder', { boss: 0.15 }, '+15% damage to commanders'),
      N('d_kill', 4, 'Killshot Protocol', { killshot: 1 }, 'Overcrits hit commanders +12% harder per tier. X3+ Overcrits execute other hostiles under 30% Hull'),
      N('d_rico', 4, 'Ricochet Doctrine', { rico: 0.35 }, 'Crits ricochet to the nearest other hostile for 35% of the hit') ] },
    vulcan: { name: 'Heavy Gunner', nodes: [
      N('v1', 1, 'Barrel Cycling', { rate: 0.025 }, '+2.5% fire rate'), N('v2', 1, 'Hot Rounds', { dmg: 0.03 }, '+3% damage'), N('v3', 1, 'Heat Sink', { heatGain: 0.08 }, 'Heat builds 8% faster'),
      N('v4', 2, 'Redline Optics', { heat: 0.12 }, 'Heat bonuses +12%'), N('v5', 2, 'Burst Discipline', { crit: 0.02, cdmg: 0.05 }, '+2% crit chance, +5% crit damage'), N('v6', 2, 'Heat Retention', { heatHold: 0.4 }, 'Heat waits 0.4s longer before cooling'),
      N('v7', 3, 'Fast Feed', { rate: 0.08, oc: 0.05 }, '+8% fire rate, +5% Overcrit chance'), N('v8', 3, 'Thermal Bloom', { area: 0.12, blast: 0.15 }, '+12% area, +15% explosion damage'),
      N('v_sus', 4, 'Sustained Burn', { heatFloor: 60, heat: 0.4 }, 'Once Heat hits 100 it never cools below 60. Heat bonuses +40%'),
      N('v_slag', 4, 'Slag Vent', { slag: 1 }, 'Venting releases a 280px slag blast (25 Primary hits) that Ruptures 5. Vent Overcrit +15%') ] },
    bulwark: { name: 'Siege Wall', nodes: [
      N('w1', 1, 'Reinforced Frame', { hull: 0.05 }, '+5% Max Hull'), N('w2', 1, 'Spall Liner', { dr: 0.02 }, '+2% damage reduction'), N('w3', 1, 'Ram Plate', { dmg: 0.03 }, '+3% damage'),
      N('w4', 2, 'Kinetic Store', { veng: 0.02 }, 'Vengeance +2% damage per stack'), N('w5', 2, 'Bulkhead Doctrine', { dr: 0.03, hull: 0.04 }, '+3% damage reduction, +4% Max Hull'), N('w6', 2, 'Counterweight', { boss: 0.06 }, '+6% damage to commanders'),
      N('w7', 3, 'Anchor Line', { dr: 0.06, hull: 0.12 }, '+6% damage reduction, +12% Max Hull'), N('w8', 3, 'Shock Ram', { dmg: 0.1, area: 0.1 }, '+10% damage, +10% area'),
      N('w_ret', 4, 'Iron Retort', { retort: 1 }, 'Each hit taken stores Retort (max 5, one per 0.5s, drains 1 per 2s): +12% damage per Retort'),
      N('w_siege', 4, 'Siegebreaker', { siege: 1 }, 'Each Vengeance stack also gives 3% damage reduction and +6% damage to commanders') ] },
    spectre: { name: 'Phase Raider', nodes: [
      N('s1', 1, 'Light Frame', { move: 0.045 }, '+4.5% move speed'), N('s2', 1, 'Quickstep', { dash: 0.04 }, '−4% dash cooldown'), N('s3', 1, 'Ghost Rounds', { dmg: 0.03 }, '+3% damage'),
      N('s4', 2, 'Phase Edge', { phase: 0.1 }, 'Phase Strike +10% damage'), N('s5', 2, 'Recovery Loop', { regen: 0.2 }, 'Regeneration +20%'), N('s6', 2, 'Ambush Doctrine', { crit: 0.02, cdmg: 0.05 }, '+2% crit chance, +5% crit damage'),
      N('s7', 3, 'Slipstream', { move: 0.12, dash: 0.12, rate: 0.05 }, '+12% move, −12% dash cooldown, +5% fire rate'), N('s8', 3, 'Predator Window', { phaseT: 0.5, phase: 0.15 }, 'Phase Strike lasts +0.5s and hits +15% harder'),
      N('s_ghost', 4, 'Ghost Step', { ghost: 1, phaseT: 1 }, 'Phase Strike lasts +1s. Kills during it cut dash cooldown by 0.3s'),
      N('s_echo', 4, 'Echo Strike', { echo: 1 }, 'Every dash fires 6 tungsten lances for 2 Primary hits each') ] },
    sapper: { name: 'Breach Engineer', nodes: [
      N('p1', 1, 'Packed Charges', { blast: 0.05 }, '+5% explosion damage'), N('p2', 1, 'Wide Fuse', { area: 0.03 }, '+3% area'), N('p3', 1, 'Field Drill', { rate: 0.02 }, '+2% fire rate'),
      N('p4', 2, 'Sentry Tuning', { sap: 0.12 }, 'Breach Sentry rounds +12% damage'), N('p5', 2, 'Det-Cord Spool', { cord: 0.15 }, 'Det-Cord builds 15% faster'), N('p6', 2, 'Thermite Fill', { sapDet: 0.15 }, 'Sentry detonations +15% damage'),
      N('p7', 3, 'Fourth Emplacement', { sapN: 1 }, '+1 Breach Sentry'), N('p8', 3, 'Breaching Doctrine', { boss: 0.12, blast: 0.12 }, '+12% damage to commanders, +12% explosion damage'),
      N('p_grid', 4, 'Overmind Grid', { sapN: 2, sap: 0.25 }, '+2 Breach Sentries, sentry rounds +25% damage'),
      N('p_shape', 4, 'Shaped Charge', { sapDet: 0.6, cord: 0.4 }, 'Detonations and Cascades +60% damage, Det-Cord builds 40% faster') ] }
  };
  B.sd = () => { const d = S(); if (!d.spec || typeof d.spec !== 'object') d.spec = { xp: {}, n: {} }; return d.spec; };
  B.opXp = op => B.sd().xp[op] || 0;
  B.opLevel = op => { let x = B.opXp(op), l = 1; while (l < B.OP_MAX && x >= B.opNeed(l)) { x -= B.opNeed(l); l++; } return l; };
  B.opProg = op => { let x = B.opXp(op), l = 1; while (l < B.OP_MAX && x >= B.opNeed(l)) { x -= B.opNeed(l); l++; } return { l, x, need: l < B.OP_MAX ? B.opNeed(l) : 0 }; };
  B.nodes = op => (B.SPEC[op] || B.SPEC.baseline).nodes;
  B.node = (op, id) => B.nodes(op).find(n => n.id === id);
  B.rank = (op, id) => ((B.sd().n[op] || {})[id]) | 0;
  B.spent = op => B.nodes(op).reduce((a, n) => a + B.rank(op, n.id) * B.ROW[n.row].cost, 0);
  B.points = op => B.opLevel(op) - 1;
  B.free = op => B.points(op) - B.spent(op);
  B.canRank = (op, id) => {
    const n = B.node(op, id); if (!n) return { ok: false, why: 'Unknown node' };
    const R = B.ROW[n.row], r = B.rank(op, id);
    if (r >= R.max) return { ok: false, why: 'Maxed' };
    if (B.spent(op) < R.req) return { ok: false, why: R.req + ' points in this tree first' };
    if (n.row === 4 && B.nodes(op).some(x => x.row === 4 && x.id !== id && B.rank(op, x.id))) return { ok: false, why: 'One capstone per tree' };
    if (B.free(op) < R.cost) return { ok: false, why: 'Needs ' + R.cost + ' point' + (R.cost > 1 ? 's' : '') };
    return { ok: true };
  };
  B.rankUp = (op, id) => { if (!B.canRank(op, id).ok) return false; const s = B.sd(); (s.n[op] = s.n[op] || {})[id] = B.rank(op, id) + 1; LL.Save.save(); return true; };
  B.respec = op => { B.sd().n[op] = {}; LL.Save.save(); };

  // =====================================================================================================
  // C. Slot Mastery. Save: d.smast = { <slot>: xp }. Level 1–25; +1.5% stat values per level above 1 for every item in that slot.
  // =====================================================================================================
  B.SM_MAX = 25;
  B.SM_W = [2, 5, 12, 30, 80];
  B.smNeed = l => Math.round(10 * Math.pow(l, 1.5));
  B.SM_MILE = {
    weapon: [{ dmg: 0.05 }, { dmg: 0.08 }, 'damage'], core: [{ rate: 0.04 }, { rate: 0.06 }, 'fire rate'], plating: [{ dr: 0.03 }, { dr: 0.04 }, 'damage reduction'],
    thruster: [{ dash: 0.08, move: 0.06 }, { dash: 0.06, move: 0.09 }, 'dash / move'], gauntlets: [{ cdmg: 0.15 }, { cdmg: 0.25 }, 'crit damage'], optics: [{ crit: 0.03 }, { crit: 0.04 }, 'crit chance']
  };
  B.smd = () => { const d = S(); if (!d.smast || typeof d.smast !== 'object') d.smast = {}; return d.smast; };
  B.smProg = slot => { let x = B.smd()[slot] || 0, l = 1; while (l < B.SM_MAX && x >= B.smNeed(l)) { x -= B.smNeed(l); l++; } return { l, x, need: l < B.SM_MAX ? B.smNeed(l) : 0 }; };
  B.smLevel = slot => B.smProg(slot).l;
  B.smFeed = it => {
    if (!it || !B.SM_MILE[it.slot]) return 0;
    const g = LL.Grade.of(it), x = (B.SM_W[RI(it.rarity)] || 2) * (g === 's' ? 3 : g ? 6 : 1);
    const d = B.smd(); d[it.slot] = (d[it.slot] || 0) + x; return x;
  };
  const baseSV = Gear.statValue;
  Gear.statValue = (it, s) => { const v = baseSV(it, s); return it && B.SM_MILE[it.slot] && LL.Save.data ? v * (1 + 0.015 * (B.smLevel(it.slot) - 1)) : v; };
  const baseSalv = Gear.salvage;
  Gear.salvage = (save, id) => { const it = save.inventory.find(i => i.id === id), v = baseSalv(save, id); if (v > 0 && it) B.smFeed(it); return v; };
  const baseBank = Gear.bank;
  Gear.bank = (save, items) => { const r = baseBank(save, items); for (const it of r.salvaged || []) B.smFeed(it); return r; };
  const baseFuse = M.fuse;
  M.fuse = ids => { const inv = S().inventory, items = ids.map(id => inv.find(i => i.id === id)).filter(Boolean), out = baseFuse(ids); if (out) for (const it of items) if (!inv.includes(it)) B.smFeed(it); return out; };

  // =====================================================================================================
  // Keys: spec nodes + artifact synergies + slot mastery milestones
  // =====================================================================================================
  B.keys = (sv, op, wid) => {
    const K = {}, add = (o, k) => { for (const x in o) K[x] = (K[x] || 0) + o[x] * (k || 1); };
    op = op || opId();
    for (const n of B.nodes(op)) { const r = B.rank(op, n.id); if (r) add(n.fx, r); }
    const a = B.eqArt(), d = a && B.ARTS[a.id];
    if (d) { if (d.cls === op) add(d.clsK); if (d.wep === wid) add(d.wepK); }
    for (const sl in B.SM_MILE) { const l = B.smLevel(sl), m = B.SM_MILE[sl]; if (l >= 10) add(m[0]); if (l >= 20) add(m[1]); }
    return K;
  };
  B.synergy = (op, wid) => { const a = B.eqArt(), d = a && B.ARTS[a.id]; return { cls: !!(d && d.cls === op), wep: !!(d && d.wep === wid) }; };
  const primaryId = sv => { const it = M.weaponItem ? M.weaponItem() : null; return it ? it.weapon : null; };
  B.apply = (st, K, live) => {
    const k = x => K[x] || 0;
    if (K.dmg) st.dmg *= 1 + k('dmg');
    if (K.rate) st.rate *= 1 + k('rate');
    if (K.crit) st.crit += k('crit');
    if (K.cdmg) st.critMul += k('cdmg');
    if (K.dr) st.armor = Math.min(0.85, 1 - (1 - st.armor) * (1 - Math.min(0.5, k('dr'))));
    if (K.hull) st.maxHp = Math.round(st.maxHp * (1 + k('hull')));
    if (K.move && st.move !== undefined) st.move *= 1 + k('move');
    if (K.dash && st.dashCd !== undefined) st.dashCd *= 1 - Math.min(0.5, k('dash'));
    if (K.area && st.area !== undefined) st.area *= 1 + k('area');
    if (K.oc) st.ocChance = (st.ocChance || 0) + k('oc');
    if (K.ocd) st.ocDmg = (st.ocDmg || 0) + k('ocd');
    if (K.adapt && live) { st.dmg *= 1 + (0.04 + k('adaptX')) * (G.weapons ? G.weapons.length : 1); const ev = G.weapons ? G.weapons.filter(w => w.evo).length : 0; if (ev) st.armor = Math.min(0.85, 1 - (1 - st.armor) * (1 - 0.02 * ev)); }
    else if (K.adapt) st.dmg *= 1.04 + k('adaptX');
    const a = B.eqArt(), d = a && B.ARTS[a.id];
    if (d) d.apply(st, B.artMag(a, live), live ? (G.player ? G.player.lvl : 1) : 1);
    return st;
  };
  const baseApply = L.applyStats;
  L.applyStats = st => {
    baseApply(st);
    const wid = G.weapons && G.weapons[0] ? G.weapons[0].id : primaryId();
    const K = B.keys(S(), opId(), wid);
    G.b19 = Object.assign(G.b19 || {}, { K });
    B.apply(st, K, true);
  };
  const basePre = M.preRunStats;
  M.preRunStats = () => B.apply(basePre(), B.keys(S(), opId(), primaryId()), false);
  const basePM = L.powerMods;
  L.powerMods = sv => {
    const p = basePM(sv), K = B.keys(sv || S(), opId(), primaryId()), k = x => K[x] || 0;
    p.off *= 1 + 0.25 * (k('boss') + k('elite')) + 0.15 * k('far') + 0.2 * k('blast') + 0.15 * k('phase') + 0.1 * k('sap') + 0.08 * k('sapN') + 0.1 * k('heat') + (K.killshot || K.rico || K.slag || K.echo || K.retort || K.siege ? 0.08 : 0);
    const a = B.eqArt(); if (a && a.id === 'cyclic') p.off *= 1 + 0.06 * B.artMag(a); if (a && a.id === 'hammer') p.off *= 1 + 0.01 * B.artMag(a); if (a && a.id === 'demo') p.off *= 1 + 0.015 * B.artMag(a);
    if (a && a.id === 'ablative') p.def *= 1 + 0.02 * B.artMag(a);
    return p;
  };
  if (V) V.sk = x => (G.b19 && G.b19.K && G.b19.K[x]) || 0;

  // =====================================================================================================
  // Combat
  // =====================================================================================================
  const K = x => (G.b19 && G.b19.K && G.b19.K[x]) || 0;
  const R = () => G.b19 || (G.b19 = { K: {} });
  B.curBoss = false;
  const PK = LL.Perks17;
  if (PK) { const baseTier = PK.ocTierMul; PK.ocTierMul = (st, n) => baseTier(st, n) * (B.curBoss && n > 0 && K('killshot') ? 1 + 0.12 * n : 1); }
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    o = o || {};
    if (!e || e.dead || G.state !== 'run' || !G.stats || !G.b19) return baseHurt(e, dmg, o);
    const r = R(), P = G.player;
    let m = 1;
    if (e.boss) m *= 1 + K('boss');
    if (e.boss || e.elite) m *= 1 + K('elite');
    if (K('far') && P && U.dist2(P.x, P.y, e.x, e.y) > 144400) m *= 1 + K('far');
    if (o.blast) m *= 1 + K('blast');
    const op = G.op && G.op.id;
    if (op === 'bulwark' && G.ld && G.ld.kv) { m *= 1 + K('veng') * G.ld.kv; if (K('siege') && e.boss) m *= 1 + (0.06 + K('siegeX')) * G.ld.kv; }
    if (op === 'spectre' && G.phaseT > G.time) m *= 1 + K('phase');
    if (r.ret) m *= 1 + (0.12 + K('retX')) * r.ret;
    const a = B.eqArt();
    if (a) {
      const am = B.artMag(a, true);
      if (a.id === 'cyclic' && r.feed) m *= 1 + 0.004 * am * r.feed * (1 + K('feedMul'));
      else if (a.id === 'hammer' && e.boss) m *= 1 + 0.05 * am;
      else if (a.id === 'demo' && o.blast) m *= 1 + 0.04 * am;
    }
    B.curBoss = !!e.boss;
    let res;
    try { res = baseHurt(e, dmg * m, o); } finally { B.curBoss = false; }
    if (K('killshot') && o.overcrit >= 3 && !e.dead && !e.boss && e.hp < e.max * (0.3 + K('killX'))) G.killEnemy(e);
    if (K('rico') && o.crit && !o.rico && G.time - (r.ricoT || 0) > 0.05) {
      r.ricoT = G.time; const n = LL.Weapons.nearest(e.x, e.y, 320, new Set([e]));
      if (n) { G.hurtEnemy(n, dmg * m * K('rico'), { rico: true, silent: true }); if (G.fxBudget > 0) { G.fxBudget--; FX.ring(n.x, n.y, '#e8d9a8', 3, n.r + 14, 0.15, 2); } }
    }
    return res;
  };
  const baseKill = L.onKill;
  L.onKill = (e, ...rest) => {
    const res = baseKill(e, ...rest), r = R(), a = B.eqArt(), P = G.player;
    if (a && a.id === 'cyclic') { r.feed = Math.min(30 + K('feedCap'), (r.feed || 0) + 1); r.feedT = G.time; }
    if (K('ghost') && G.op && G.op.id === 'spectre' && G.phaseT > G.time && P) P.dashCd = Math.max(0, P.dashCd - 0.3 - K('ghostX'));
    return res;
  };
  const baseDP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const P = G.player, r = R();
    if (P && G.state === 'run' && dmg > 0 && !(P.inv > 0 || P.dashT > 0)) {
      const a = B.eqArt();
      if (a && a.id === 'ablative') dmg *= 1 - Math.min(0.5, 0.05 * B.artMag(a, true)) * (1 - P.hp / Math.max(1, P.maxHp));
      if (K('siege') && G.ld && G.ld.kv) dmg *= 1 - 0.03 * G.ld.kv;
      if (K('retort') && G.time - (r.retT || 0) > 0.5) { r.ret = Math.min(5, (r.ret || 0) + 1); r.retT = G.time; r.retD = G.time; }
    }
    return baseDP(dmg, fx, fy, deb);
  };
  const baseDash = L.onDash;
  L.onDash = (...args) => {
    const res = baseDash ? baseDash(...args) : undefined, P = G.player;
    if (G.op && G.op.id === 'spectre' && K('phaseT') && G.phaseT > G.time) G.phaseT += K('phaseT');
    if (K('echo') && P && V && V.hitRef) {
      const ref = V.hitRef() * 2;
      const lances = 6 + K('echoX');
      for (let i = 0; i < lances; i++) { const ang = (P.face || 0) + (i - (lances - 1) / 2) * 0.22, s = LL.Weapons.mkShot(P.x, P.y, ang, 1500, ref, 0.55, 4.5, 99, '#e8d9a8', 'lance', G.rollCrit()); G.shots.push(s); }
      FX.ring(P.x, P.y, '#e8d9a8', P.r, 110, 0.25, 3);
    }
    return res;
  };
  const baseUpd = L.update;
  L.update = dt => {
    baseUpd(dt);
    const r = G.b19, P = G.player; if (!r || !P) return;
    if (r.feed && G.time - (r.feedT || 0) > 2 && (r.feedD = (r.feedD || 0) + dt) > 0.4) { r.feedD = 0; r.feed--; }
    if (r.ret && G.time - (r.retD || 0) > 2) { r.ret--; r.retD = G.time; }
    if (G.op && G.op.id === 'spectre' && K('regen') && P.hp > 0 && P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.035 * K('regen') * dt);
  };
  // Slag Vent (VULCAN capstone): called from v19.js when Heat vents
  if (V) V.onVent = () => {
    if (!K('slag') || !V.hitRef) return;
    const P = G.player, Rr = 280 * (1 + K('slagX')) * (G.stats.area || 1);
    G.blast(P.x, P.y, Rr, V.hitRef() * 25, '#ff7a2a', true);
    for (const e of G.query(P.x, P.y, Rr)) if (!e.dead && LL.Status) LL.Status.apply(e, 'rupture', 5, 3);
    FX.ring(P.x, P.y, '#ff7a2a', P.r, Rr, 0.5, 8); G.shake(6);
  };
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.b19 = { K: {}, feed: 0, ret: 0 }; return baseNew(...a); };

  // =====================================================================================================
  // D. End-game XP scaling, Operator XP, artifact and Fragment drops
  // =====================================================================================================
  B.xpMul = () => {
    let m = 1;
    if (G.mode === 'raid') { const t = G.raid && G.raid.tier ? G.raid.tier.id | 0 : 0; m += 0.5 * t + 0.25 * ((G.v18 && G.v18.cycle) | 0); }
    else if (G.mode === 'swarm') m += 0.04 * Math.max(0, G.wave - 15);
    else if (G.mode === 'dungeon') m += 0.3 * Math.max(0, ((G.dg && G.dg.depth) || 1) - 1);
    m += 0.1 * ((G.run && G.run.pushes) | 0);
    return Math.min(6, m);
  };
  B.rollDrops = kind => {
    const out = { arts: [], frag: 0 }, ext = kind === 'extract', luck = (G.diff && G.diff.luck) || 1, chance = (p, minI) => { if (Math.random() < (ext ? p : p * 0.5)) out.arts.push(B.rollArt(minI, luck)); };
    if (G.mode === 'raid') {
      const t = G.raid && G.raid.tier ? G.raid.tier.id | 0 : 0, wins = ((G.v18 && G.v18.cycle) | 0) + (G.raid && G.raid.won && !(G.v18 && G.v18.cycle) ? 1 : 0);
      for (let i = 0; i < Math.min(5, wins); i++) chance(0.6 + 0.08 * t, t >= 4 ? 2 : t >= 2 ? 1 : 0);
      out.frag += 4 * (t + 1) * Math.max(1, wins);
    } else if (G.mode === 'dungeon') { const dp = (G.dg && G.dg.depth) || 1; if (dp >= 3) chance(0.25 + 0.05 * dp, dp >= 8 ? 1 : 0); out.frag += 2 * dp; }
    else if (G.mode === 'swarm') { if (G.wave >= 25) chance(0.2 + 0.01 * (G.wave - 25), G.wave >= 45 ? 1 : 0); out.frag += Math.floor(G.wave / 5); }
    else { const bk = (G.run && G.run.bossKills) | 0, hi = ['extreme', 'cataclysmic', 'extinction'].includes(S().settings.difficulty); if (hi) for (let i = 0; i < bk; i++) chance(0.08, 0); out.frag += bk; }
    if (!ext) out.frag = Math.floor(out.frag / 2);
    return out;
  };
  const opXpOf = a => { let t = a.xp || 0; for (let l = 1; l < (a.level || 1); l++) t += LL.Save.acctXpNeed(l); return t; };
  const baseEnd = G.endRun;
  G.endRun = (...args) => {
    const kind = args[0], sv = S(), op = opId(), lv0 = B.opLevel(op), before = opXpOf(sv.account), mul = B.xpMul();
    let drops = null; try { drops = B.rollDrops(kind); } catch (err) { console.warn('artifact drops', err); }
    if (drops) { for (const a of drops.arts) B.grantArt(a); B.d().frag += drops.frag; }
    G.b19end = { drops, mul, op, lv0 };
    const d = G.diff, old = d ? d.xp : 1;
    let res;
    try { if (d) d.xp = (old || 1) * mul; res = baseEnd(...args); } finally { if (d) d.xp = old; }
    const gain = Math.max(0, opXpOf(S().account) - before);
    if (gain) { const s = B.sd(); s.xp[op] = (s.xp[op] || 0) + gain; G.b19end.opXp = gain; G.b19end.lv1 = B.opLevel(op); }
    LL.Save.save();
    if (G.b19end.lv1 > lv0 && LL.UI && LL.UI.toast) LL.UI.toast((LL.OPERATORS[op] || {}).name + ' Specialization Lv.' + G.b19end.lv1 + ' · +' + (G.b19end.lv1 - lv0) + ' point' + (G.b19end.lv1 - lv0 > 1 ? 's' : ''));
    return res;
  };

  // =====================================================================================================
  // E. Build presets: d.builds = [ {n, op, eq:{...armory.equipped}, ch:[charms], art, art2:[support, support]} | null ] × 3
  // =====================================================================================================
  B.PRESETS = 3;
  B.bd = () => { const d = S(); if (!Array.isArray(d.builds)) d.builds = [null, null, null]; while (d.builds.length < B.PRESETS) d.builds.push(null); return d.builds; };
  B.snapshot = () => { // v2.1: the build as a preset object (presets and run history)
    const d = S();
    return { n: (LL.OPERATORS[d.armory.operator] || {}).name + ' · ' + ((M.weaponItem() || {}).name || 'Build'), op: d.armory.operator, eq: Object.assign({}, d.armory.equipped), ch: (d.armory.charms || []).slice(), art: B.d().eq || null, art2: LL.A20 ? LL.A20.rack().slice(0, 2) : [null, null] };
  };
  B.savePreset = i => {
    if (i < 0 || i >= B.PRESETS) return false;
    B.bd()[i] = B.snapshot(); LL.Save.save(); return true;
  };
  B.loadPreset = i => B.applyBuild(B.bd()[i]);
  B.applyBuild = p => {
    const d = S(); if (!p) return { ok: false, missing: 0 };
    const has = id => id && d.inventory.some(it => it.id === id); let missing = 0;
    if (LL.Save.opUnlocked(p.op)) d.armory.operator = p.op;
    for (const k in p.eq) { if (!p.eq[k]) { if (k !== 'weapon') d.armory.equipped[k] = null; continue; } if (has(p.eq[k])) d.armory.equipped[k] = p.eq[k]; else missing++; }
    d.armory.charms = (p.ch || []).filter(has); missing += (p.ch || []).length - d.armory.charms.length;
    if (p.art && B.d().inv.some(a => a.u === p.art)) B.d().eq = p.art; else if (p.art) missing++;
    if (LL.A20) { // v2.0.6: support artifacts. Presets saved before v2.0.6 have no art2 and keep the current supports
      const r = LL.A20.rack(), own = u => !!u && B.d().inv.some(a => a.u === u);
      if (Array.isArray(p.art2)) for (let k = 0; k < 2; k++) { const u = p.art2[k] || null; r[k] = own(u) ? u : null; if (u && !r[k]) missing++; }
      for (let k = 0; k < 2; k++) if (r[k] && (r[k] === B.d().eq || (k && r[k] === r[0]))) r[k] = null;
    }
    LL.Save.save(); return { ok: true, missing };
  };
  B.clearPreset = i => { B.bd()[i] = null; LL.Save.save(); };

  // =====================================================================================================
  // Save (part of schema v19)
  // =====================================================================================================
  B.cleanBuild = p => { if (!p || typeof p !== 'object' || !LL.OPERATORS[p.op] || !p.eq || typeof p.eq !== 'object') return null; return { n: String(p.n || 'Build').slice(0, 60), op: p.op, eq: Object.assign({}, p.eq), ch: Array.isArray(p.ch) ? p.ch.filter(x => typeof x === 'string') : [], art: typeof p.art === 'string' ? p.art : null, ...(Array.isArray(p.art2) ? { art2: [0, 1].map(k => typeof p.art2[k] === 'string' ? p.art2[k] : null) } : {}) }; };
  B.sanitize = d => {
    const a = d.arts && typeof d.arts === 'object' ? d.arts : null;
    if (!a) {
      d.arts = { inv: [], eq: null, seq: 1, frag: 0, g: 1 };
      const s = { u: 'a1', id: 'tungsten', r: 'rare', lv: 1, fs: 0 }; d.arts.inv.push(s); d.arts.eq = 'a1'; d.arts.seq = 2; // starter: Dead Weight
    } else {
      const inv = Array.isArray(a.inv) ? a.inv : [], seen = new Set(); let seq = Math.max(1, Math.floor(+a.seq || 1));
      a.inv = inv.filter(x => x && B.ARTS[x.id] && B.ART_R.includes(x.r)).map(x => {
        let u = typeof x.u === 'string' && x.u ? x.u : 'a' + (seq++); if (seen.has(u)) u = 'a' + (seq++); seen.add(u);
        const o = { u, id: x.id, r: x.r, lv: U.clamp(Math.floor(+x.lv || 1), 1, B.ART_MAX[x.r]), fs: Math.max(0, Math.floor(+x.fs || 0)) }; if (x.lk) o.lk = 1; return o;
      });
      for (const x of a.inv) { const n = parseInt(x.u.slice(1), 10); if (n >= seq) seq = n + 1; }
      a.seq = seq; a.frag = Math.max(0, Math.floor(+a.frag || 0)); a.g = 1;
      if (!a.inv.some(x => x.u === a.eq)) a.eq = null;
    }
    const sp = d.spec && typeof d.spec === 'object' ? d.spec : {}, xp = {}, n = {};
    for (const op in LL.OPERATORS) {
      const v = Math.max(0, Math.floor(+((sp.xp || {})[op]) || 0)); if (v) xp[op] = v;
      const src = (sp.n || {})[op] || {}, out = {};
      for (const nd of B.nodes(op)) { const r = Math.floor(+src[nd.id] || 0); if (r > 0) out[nd.id] = Math.min(B.ROW[nd.row].max, r); }
      n[op] = out;
    }
    d.spec = { xp, n };
    for (const op in LL.OPERATORS) { // refund when over-spent or the capstone rule is broken
      const caps = B.nodes(op).filter(x => x.row === 4 && n[op][x.id]).length;
      const spent = B.nodes(op).reduce((t, x) => t + (n[op][x.id] | 0) * B.ROW[x.row].cost, 0);
      let x = xp[op] || 0, l = 1; while (l < B.OP_MAX && x >= B.opNeed(l)) { x -= B.opNeed(l); l++; }
      if (caps > 1 || spent > l - 1) n[op] = {};
    }
    const sm = d.smast && typeof d.smast === 'object' ? d.smast : {}, smo = {};
    for (const sl in B.SM_MILE) { const v = Math.max(0, Math.floor(+sm[sl] || 0)); if (v) smo[sl] = v; }
    d.smast = smo;
    const bl = Array.isArray(d.builds) ? d.builds : [];
    d.builds = [0, 1, 2].map(i => B.cleanBuild(bl[i]));
  };
})(window.LL);

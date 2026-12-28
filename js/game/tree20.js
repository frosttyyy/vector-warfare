// VECTOR WARFARE v2.0.3 — Foundry Atlas (passive web around the Foundry tree), stronger capstones, Reactor Core tree
// (replaces the Core Ascension node set). LL.T20. Loads after arms20.js.
// Atlas: 6 sectors × (3 lanes × 7 rings + 1 keystone) = 132 nodes. A node can be taken when it touches the hub or a taken node.
// Atlas nodes spend Perk Points (1 per account level), the same pool as the Foundry tree. Save field d.atlas = { n: { id: 1 } }.
(function (LL) {
  const T = LL.T20 = {}, G = LL.G, U = LL.U, M = LL.Meta, L = LL.Loadout, St = LL.Status, FX = LL.FX;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);

  // =====================================================================================================
  // A. Atlas data
  // =====================================================================================================
  // stat keys: dmg (more damage), rate (more fire rate), crit, critMul, hull (more Max Hull), dr, move, dash, dodge, area, dur,
  // cdr, blast, burn (damage-over-time damage), stHit (damage to targets carrying a status), boss, far, oc, ocd, regen (% Max Hull/s),
  // xp, scrap, luck, pickup
  T.STAT = {
    dmg: [0.03, v => '+' + pc(v) + ' damage'], rate: [0.025, v => '+' + pc(v) + ' fire rate'], crit: [0.012, v => '+' + pc(v) + ' crit chance'],
    critMul: [0.05, v => '+' + pc(v) + ' crit damage'], hull: [0.04, v => '+' + pc(v) + ' Max Hull'], dr: [0.012, v => '+' + pc(v) + ' damage reduction'],
    move: [0.03, v => '+' + pc(v) + ' move speed'], dash: [0.03, v => '-' + pc(v) + ' dash cooldown'], dodge: [0.01, v => '+' + pc(v) + ' dodge chance'],
    area: [0.03, v => '+' + pc(v) + ' area'], dur: [0.04, v => '+' + pc(v) + ' effect duration'], cdr: [0.012, v => '+' + pc(v) + ' cooldown recovery'],
    blast: [0.05, v => '+' + pc(v) + ' explosion damage'], burn: [0.05, v => '+' + pc(v) + ' damage over time'], stHit: [0.03, v => '+' + pc(v) + ' damage to targets with a status'],
    boss: [0.04, v => '+' + pc(v) + ' damage to commanders'], far: [0.04, v => '+' + pc(v) + ' damage to targets beyond 300px'],
    oc: [0.02, v => '+' + pc(v) + ' Overcrit chance'], ocd: [0.06, v => '+' + pc(v) + ' Overcrit damage'], regen: [0.001, v => 'Regenerate ' + pc(v) + ' Max Hull per second'],
    xp: [0.03, v => '+' + pc(v) + ' XP'], scrap: [0.04, v => '+' + pc(v) + ' Scrap'], luck: [0.025, v => '+' + pc(v) + ' higher-rarity drop chance'], pickup: [0.06, v => '+' + pc(v) + ' pickup radius']
  };
  function pc(v) { const x = Math.round(v * 1000) / 10; return x + '%'; }
  T.SECT = [
    { k: 'gun', name: 'Gunnery', col: '#dc4a52', small: ['dmg', 'crit', 'critMul', 'rate'],
      not: [['Deadeye Drill', { crit: 0.05, critMul: 0.2 }], ['Killing Zone', { far: 0.15, dmg: 0.03 }], ['Sustained Barrage', { rate: 0.08, dmg: 0.04 }], ['Armour-Piercing Rounds', { boss: 0.12, oc: 0.04 }]],
      key: ['Fire Superiority', 'Overcrit converts from crit chance 50% faster. +25% crit damage. −10% fire rate.', { critMul: 0.25, rate: -0.1 }, 'fireSup'] },
    { k: 'ord', name: 'Ordnance', col: '#e07a3c', small: ['blast', 'area', 'dmg'],
      not: [['Shaped Charges', { blast: 0.2 }], ['Wide Dispersal', { area: 0.12 }], ['Shrapnel Packing', { blast: 0.05 }, 'Explosions Shred (+3% damage taken per stack, up to 10).', 'shrap'], ['Demolition Crews', { blast: 0.1, area: 0.06, dmg: 0.04 }]],
      key: ['Saturation Doctrine', 'Explosions deal +40% damage and cover +20% area. Other hits deal −10% damage.', { area: 0.2 }, 'satur'] },
    { k: 'mob', name: 'Mobility', col: '#62b46c', small: ['move', 'dash', 'dodge', 'dmg'],
      not: [['Slipstream', { move: 0.12, dash: 0.1 }], ['Evasive Drill', { dodge: 0.05 }], ['Hit and Run', { move: 0.045 }, 'After you dash, hits deal +20% damage for 1.5s.', 'hitRun'], ['Runner\'s High', { pickup: 0.25, move: 0.06, dodge: 0.02 }]],
      key: ['Ghost Protocol', '+8% dodge chance. After you dash or dodge, hits deal +30% damage for 1.5s. −15% Max Hull.', { dodge: 0.08, hull: -0.15 }, 'ghost'] },
    { k: 'arm', name: 'Armour', col: '#8fb4e0', small: ['hull', 'dr', 'regen'],
      not: [['Reactive Plating', { dr: 0.04, hull: 0.05 }], ['Deep Reserves', { hull: 0.15 }], ['Counter-Fire', { dr: 0.02 }, 'After you take a hit, hits deal +25% damage for 2s.', 'counter'], ['Field Repairs', { regen: 0.004, hull: 0.04 }]],
      key: ['Bastion Hull', '+30% Max Hull, +8% damage reduction. A single hit takes at most 20% of your Max Hull. −8% move speed.', { hull: 0.3, dr: 0.08, move: -0.08 }, 'bastion'] },
    { k: 'rea', name: 'Reactor', col: '#e0a53c', small: ['burn', 'dur', 'cdr', 'stHit'],
      not: [['Thermal Feed', { burn: 0.2, stHit: 0.05 }], ['Overclock', { cdr: 0.05, rate: 0.04 }], ['Cryogenic Lattice', { dur: 0.05 }, 'Hits on Chilled or Frozen targets deal +15% damage.', 'cryo'], ['Chain Reaction', { dur: 0.15, stHit: 0.08 }]],
      key: ['Cascade Reactor', 'Statuses you inflict last 50% longer. Targets take +5% damage per different status on them, up to +25%. −10% area.', { area: -0.1 }, 'cascade'] },
    { k: 'log', name: 'Logistics', col: '#a67ee0', small: ['xp', 'scrap', 'luck', 'pickup'],
      not: [['Requisitions', { scrap: 0.15 }], ['Field Promotions', { xp: 0.12 }], ['Supply Lines', { luck: 0.1, pickup: 0.2 }], ['Battlefield Salvage', { scrap: 0.08, xp: 0.06, luck: 0.05 }]],
      key: ['Quartermaster General', '+30% Scrap, +20% XP, +15% higher-rarity drop chance and 1 free reroll per run.', { scrap: 0.3, xp: 0.2, luck: 0.15 }, 'qm'] }
  ];
  const LANES = ['l', 'm', 'r'], RINGS = 7, NOT_AT = { m3: 0, l5: 1, r5: 2, m7: 3 };
  T.NODES = { hub: { id: 'hub', kind: 'hub', name: 'Foundry Atlas', desc: 'Your starting point. Every Atlas path begins here.', cost: 0, x: 0, y: 0, adj: [] } };
  T.EDGES = [];
  const edge = (a, b) => { T.NODES[a].adj.push(b); T.NODES[b].adj.push(a); T.EDGES.push([a, b]); };
  const rad = r => 90 + r * 82;
  T.SECT.forEach((s, si) => {
    const a0 = -Math.PI / 2 + si * Math.PI / 3;
    for (let r = 1; r <= RINGS; r++) LANES.forEach((ln, li) => {
      const id = 'at_' + s.k + '_' + ln + r, ang = a0 + (li - 1) * (0.29 - r * 0.012), R = rad(r), slot = ln + r;
      const n = { id, sect: s.k, si, ring: r, lane: ln, x: Math.cos(ang) * R, y: Math.sin(ang) * R, adj: [] };
      if (slot in NOT_AT) { const nt = s.not[NOT_AT[slot]]; Object.assign(n, { kind: 'notable', name: nt[0], fx: nt[1], txt: nt[2] || '', flag: nt[3] || null, cost: 2 }); }
      else { const k = s.small[(r + li) % s.small.length]; Object.assign(n, { kind: 'small', name: s.name + ' ' + (T.STAT[k] ? k : ''), fx: { [k]: T.STAT[k][0] }, cost: 1 }); }
      T.NODES[id] = n;
    });
    const kid = 'at_' + s.k + '_k', R = rad(RINGS + 1) + 14;
    T.NODES[kid] = { id: kid, sect: s.k, si, ring: RINGS + 1, kind: 'key', name: s.key[0], txt: s.key[1], fx: s.key[2], flag: s.key[3], cost: 4, x: Math.cos(a0) * R, y: Math.sin(a0) * R, adj: [] };
    const id = (ln, r) => 'at_' + s.k + '_' + ln + r;
    edge('hub', id('m', 1)); edge(id('m', 1), id('l', 1)); edge(id('m', 1), id('r', 1));
    for (let r = 1; r < RINGS; r++) for (const ln of LANES) edge(id(ln, r), id(ln, r + 1));
    edge(id('l', 4), id('m', 4)); edge(id('m', 4), id('r', 4));
    for (const ln of LANES) edge(id(ln, RINGS), kid);
  });
  T.SECT.forEach((s, si) => { const nx = T.SECT[(si + 1) % 6]; for (const r of [3, 6]) edge('at_' + s.k + '_r' + r, 'at_' + nx.k + '_l' + r); });
  // small-node names: grounded labels per stat
  const SN = { dmg: 'Hardened Rounds', rate: 'Feed Ramp', crit: 'Spotter Link', critMul: 'Hollow Points', hull: 'Frame Plating', dr: 'Spall Liner', move: 'Servo Tuning', dash: 'Thruster Bleed', dodge: 'Juke Drill',
    area: 'Wide Charge', dur: 'Sustain Coil', cdr: 'Coolant Cycle', blast: 'Det Cord', burn: 'Thermite Mix', stHit: 'Exploit Weakness', boss: 'Commander Hunter', far: 'Long Barrel', oc: 'Overpressure', ocd: 'Overpressure Feed',
    regen: 'Patch Kit', xp: 'After-Action Report', scrap: 'Salvage Crew', luck: 'Supply Contact', pickup: 'Recovery Net' };
  for (const n of Object.values(T.NODES)) if (n.kind === 'small') n.name = SN[Object.keys(n.fx)[0]] || n.name;
  T.fxText = fx => Object.entries(fx || {}).map(([k, v]) => T.STAT[k] ? (v < 0 ? T.STAT[k][1](-v).replace(/^[+-]/, '−') : T.STAT[k][1](v)) : '').filter(Boolean).join(', ');
  T.desc = n => n.kind === 'key' ? n.txt : [T.fxText(n.fx), n.txt].filter(Boolean).join('. ');

  // =====================================================================================================
  // B. Allocation (adjacency from the hub), refunds keep the web connected
  // =====================================================================================================
  T.d = () => { const d = S(); if (!d.atlas || typeof d.atlas !== 'object') d.atlas = { n: {} }; if (!d.atlas.n || typeof d.atlas.n !== 'object') d.atlas.n = {}; return d.atlas; };
  T.has = id => id === 'hub' || !!T.d().n[id];
  T.spent = () => Object.keys(T.d().n).reduce((a, id) => a + (T.NODES[id] ? T.NODES[id].cost : 0), 0);
  T.inSect = k => Object.keys(T.d().n).filter(id => T.NODES[id] && T.NODES[id].sect === k).length;
  T.count = () => Object.keys(T.d().n).length;
  T.free = () => LL.Save.perkTotal() - LL.Save.perkSpent();
  T.reach = id => !T.has(id) && T.NODES[id].adj.some(T.has);
  T.canTake = id => { const n = T.NODES[id]; return !!n && id !== 'hub' && T.reach(id) && T.free() >= n.cost; };
  T.take = id => { if (!T.canTake(id)) return false; T.d().n[id] = 1; LL.Save.save(); return true; };
  const connected = set => { const seen = new Set(['hub']), q = ['hub']; while (q.length) { const c = q.pop(); for (const o of T.NODES[c].adj) if (set.has(o) && !seen.has(o)) { seen.add(o); q.push(o); } } return seen; };
  T.canRefund = id => { if (!T.d().n[id]) return false; const set = new Set(Object.keys(T.d().n)); set.delete(id); return connected(set).size - 1 === set.size; };
  T.refund = id => { if (!T.canRefund(id)) return false; delete T.d().n[id]; LL.Save.save(); return true; };
  T.respec = () => { const n = T.count(); T.d().n = {}; LL.Save.save(); return n; };
  T.path = id => { // shortest unallocated path from the taken web to id (for the "plan" preview)
    if (!T.NODES[id] || T.has(id)) return [];
    const prev = { [id]: null }, q = [id];
    while (q.length) { const c = q.shift(); if (T.has(c)) { const out = []; let x = prev[c]; while (x) { out.push(x); x = prev[x]; } return out; } for (const o of T.NODES[c].adj) if (!(o in prev)) { prev[o] = c; q.push(o); } }
    return [];
  };
  const basePS = LL.Save.perkSpent;
  LL.Save.perkSpent = () => basePS() + T.spent();
  if (LL.Ascend) { const baseAsc = LL.Ascend.ascend; LL.Ascend.ascend = (...a) => { const got = baseAsc(...a); if (got) { T.d().n = {}; LL.Save.save(); } return got; }; }

  // aggregated effects of the taken web
  T.agg = () => {
    const o = {}, f = new Set();
    for (const id of Object.keys(T.d().n)) { const n = T.NODES[id]; if (!n) continue; for (const k in n.fx) o[k] = (o[k] || 0) + n.fx[k]; if (n.flag) f.add(n.flag); }
    // Foundry capstone upgrades (v2.0.3): applied here so every effect sits in one place
    const r = id => LL.Save.rank(id);
    if (r('b_myth')) { o.dmg = (o.dmg || 0) + 0.15; o.critMul = (o.critMul || 0) + 0.25; o.oc = (o.oc || 0) + 0.1; }
    if (r('r_myth')) { o.area = (o.area || 0) + 0.1; o.stHit = (o.stHit || 0) + 0.25; o.burn = (o.burn || 0) + 0.25; }
    if (r('h_myth')) { o.hull = (o.hull || 0) + 0.15; o.dr = (o.dr || 0) + 0.04; o.dmg = (o.dmg || 0) + 0.07; f.add('lastLight'); }
    if (r('apex')) o.rate = (o.rate || 0) + 0.06;
    if (r('zpf')) o.dur = (o.dur || 0) + 0.1;
    if (r('salvage')) o.hull = (o.hull || 0) + 0.06;
    const C = T.coreAgg(); for (const k in C.o) o[k] = (o[k] || 0) + C.o[k]; for (const x of C.f) f.add(x);
    return { o, f };
  };

  // =====================================================================================================
  // C. Reactor Core tree (replaces the Core Ascension node set; Cores themselves are unchanged)
  // =====================================================================================================
  const A = LL.Ascend;
  A.NODES = {
    c_amp: { name: 'Reactor Amplification', desc: '×1.15 damage per rank (multiplies with itself)', max: 10, cost: 1, row: 0, col: 0 },
    c_hull: { name: 'Reactor Shielding', desc: '+8% Max Hull and +1% damage reduction per rank', max: 10, cost: 1, row: 0, col: 1 },
    c_salv: { name: 'Salvage Lattice', desc: '+10% Scrap and +5% higher-rarity drop chance per rank', max: 5, cost: 1, row: 0, col: 2 },
    c_crit: { name: 'Resonant Barrels', desc: '+3% crit chance and +10% crit damage per rank', max: 5, cost: 1, row: 1, col: -0.25, req: 'c_amp', reqN: 3 },
    c_boss: { name: 'Overpressure', desc: '+8% damage to commanders and raid bosses per rank', max: 5, cost: 1, row: 1, col: 0.25, req: 'c_amp', reqN: 3 },
    c_dodge: { name: 'Phase Dampers', desc: '+2% dodge chance per rank', max: 5, cost: 1, row: 1, col: 0.75, req: 'c_hull', reqN: 3 },
    c_regen: { name: 'Auto-Repair Loop', desc: 'Regenerate 0.2% Max Hull per second per rank', max: 5, cost: 1, row: 1, col: 1.25, req: 'c_hull', reqN: 3 },
    c_relic: { name: 'Relic Resonance', desc: '+10% Mythic drop weight and +0.1 stat-roll floor per rank', max: 5, cost: 1, row: 1, col: 1.75, req: 'c_salv', reqN: 2 },
    c_start: { name: 'Forward Deployment', desc: '+1 starting weapon level per rank. Rank 3: +1 free reroll per run', max: 3, cost: 1, row: 1, col: 2.25, req: 'c_salv', reqN: 2 },
    c_k_over: { name: 'Surge Core', desc: '×1.2 damage. After you dash, hits deal +35% damage for 2s.', max: 1, cost: 4, row: 2, col: 0, key: true, excl: 'cap' },
    c_k_bast: { name: 'Bastion Core', desc: '+25% Max Hull and +6% damage reduction. Above 80% Hull, hits deal +20% damage.', max: 1, cost: 4, row: 2, col: 1, key: true, excl: 'cap' },
    c_k_harv: { name: 'Harvest Core', desc: '×1.1 damage, +25% Scrap, +20% XP and +20% higher-rarity drop chance.', max: 1, cost: 4, row: 2, col: 2, key: true, excl: 'cap' },
    c_mast: { name: 'Core Mastery', desc: '×1.03 damage and +3% Max Hull per rank', max: 20, cost: 2, row: 3, col: 1, req: 'cap' }
  };
  T.CORE_T2 = ['c_crit', 'c_boss', 'c_dodge', 'c_regen', 'c_relic', 'c_start'];
  A.cost = k => (A.NODES[k] && A.NODES[k].cost) || 1;
  A.spent = () => Object.entries(A.data().nodes).reduce((a, [k, v]) => a + (A.NODES[k] ? v * A.cost(k) : 0), 0);
  A.free = () => A.data().cores - A.spent();
  A.capTaken = () => Object.keys(A.NODES).find(k => A.NODES[k].excl === 'cap' && A.rank(k) > 0) || null;
  A.reqMet = k => {
    const n = A.NODES[k]; if (!n) return false;
    if (n.excl === 'cap') { const c = A.capTaken(); if (c && c !== k) return false; return T.CORE_T2.filter(x => A.rank(x) >= Math.min(3, A.NODES[x].max)).length >= 2; }
    if (n.req === 'cap') return !!A.capTaken();
    return !n.req || A.rank(n.req) >= (n.reqN || 1);
  };
  A.reqText = k => {
    const n = A.NODES[k]; if (!n) return '';
    if (n.excl === 'cap') return A.capTaken() && A.capTaken() !== k ? 'Another Core capstone is active · reset Cores to swap' : 'Any two second-tier nodes at rank 3';
    if (n.req === 'cap') return 'A Core capstone';
    return n.req ? A.NODES[n.req].name + ' rank ' + (n.reqN || 1) : '';
  };
  A.canBuy = k => { const n = A.NODES[k]; return !!n && A.rank(k) < n.max && A.reqMet(k) && A.free() >= A.cost(k); };
  A.buy = k => { if (!A.canBuy(k)) return false; A.data().nodes[k] = A.rank(k) + 1; LL.Save.save(); return true; };
  A.respec = () => { A.data().nodes = {}; LL.Save.save(); };
  A.dmgMul = () => Math.pow(1.15, A.rank('c_amp')) * Math.pow(1.03, A.rank('c_mast')) * (A.rank('c_k_over') ? 1.2 : 1) * (A.rank('c_k_harv') ? 1.1 : 1);
  A.mythicMul = () => 1 + 0.1 * A.rank('c_relic');
  A.rollFloor = () => Math.min(0.5, 0.1 * A.rank('c_relic'));
  A.startLv = () => A.rank('c_start');
  T.coreAgg = () => {
    const rk = A.rank, o = {}, f = new Set(), add = (k, v) => { if (v) o[k] = (o[k] || 0) + v; };
    add('hull', 0.08 * rk('c_hull') + 0.03 * rk('c_mast') + (rk('c_k_bast') ? 0.25 : 0)); add('dr', 0.01 * rk('c_hull') + (rk('c_k_bast') ? 0.06 : 0));
    add('scrap', 0.1 * rk('c_salv') + (rk('c_k_harv') ? 0.25 : 0)); add('luck', 0.05 * rk('c_salv') + (rk('c_k_harv') ? 0.2 : 0)); add('xp', rk('c_k_harv') ? 0.2 : 0);
    add('crit', 0.03 * rk('c_crit')); add('critMul', 0.1 * rk('c_crit')); add('boss', 0.08 * rk('c_boss')); add('dodge', 0.02 * rk('c_dodge')); add('regen', 0.002 * rk('c_regen'));
    if (rk('c_k_over')) f.add('overCore'); if (rk('c_k_bast')) f.add('bastCore'); if (rk('c_start') >= 3) f.add('reroll');
    return { o, f };
  };

  // =====================================================================================================
  // D. Apply: Meta.bonus (menu + run), G.recalc (run-only stats), preRunStats (Power)
  // =====================================================================================================
  const baseBonus = M.bonus;
  M.bonus = () => {
    const b = baseBonus(), { o, f } = T.agg(), v = k => o[k] || 0;
    b.dmgMul = (b.dmgMul || 1) * (1 + v('dmg'));
    b.crit += v('crit'); b.critMul += v('critMul');
    b.hpMul *= Math.max(0.1, 1 + v('hull')); b.armor += v('dr');
    b.move += v('move'); b.dashcd += v('dash'); b.pickup += v('pickup'); b.cdr = (b.cdr || 0) + v('cdr');
    b.scrapMul *= 1 + v('scrap'); b.luck *= 1 + v('luck');
    b.freeRerolls += (f.has('qm') ? 1 : 0) + (f.has('reroll') ? 1 : 0);
    b.t20 = { o, f };
    return b;
  };
  const baseRecalc = G.recalc;
  G.recalc = initial => {
    baseRecalc(initial);
    const t = G.meta && G.meta.t20; if (!t || !G.stats) return;
    const v = k => t.o[k] || 0, st = G.stats;
    st.rate *= Math.max(0.1, 1 + v('rate')); st.area *= Math.max(0.1, 1 + v('area')); st.dur *= 1 + v('dur') + (t.f.has('cascade') ? 0.5 : 0);
    st.xpMul *= 1 + v('xp'); st.burnMul = (st.burnMul || 1) * (1 + v('burn'));
    st.ocChance = (st.ocChance || 0) + v('oc'); st.ocDmg = (st.ocDmg || 0) + v('ocd');
    if (t.f.has('fireSup')) st.ocConv = (st.ocConv || 1) * 1.5;
    G.b20 = Object.assign(G.b20 || {}, { dodge: v('dodge') });
  };
  const basePre = M.preRunStats;
  M.preRunStats = () => {
    const st = basePre(), { o, f } = T.agg(), v = k => o[k] || 0;
    st.rate *= Math.max(0.1, 1 + v('rate')); st.ocChance = (st.ocChance || 0) + v('oc'); st.ocDmg = (st.ocDmg || 0) + v('ocd');
    if (f.has('fireSup')) st.ocConv = (st.ocConv || 1) * 1.5;
    return st;
  };
  const basePM = L.powerMods;
  if (basePM) L.powerMods = sv => {
    const p = basePM(sv), { o, f } = T.agg(), v = k => o[k] || 0;
    p.off *= 1 + 0.5 * v('blast') + 0.4 * v('stHit') + 0.3 * v('boss') + 0.3 * v('far') + 0.3 * v('burn') + (f.has('satur') ? 0.15 : 0) + (f.has('ghost') ? 0.12 : 0) + (f.has('counter') || f.has('hitRun') ? 0.06 : 0) + (f.has('cascade') ? 0.12 : 0) + (f.has('overCore') ? 0.1 : 0) + (f.has('bastCore') ? 0.08 : 0) + (f.has('cryo') ? 0.05 : 0);
    p.def *= 1 + 0.6 * v('dodge') + 30 * v('regen') + (f.has('bastion') ? 0.25 : 0);
    return p;
  };

  // =====================================================================================================
  // E. Combat hooks
  // =====================================================================================================
  const R = () => G.t20 || (G.t20 = { dashT: 0, hitT: 0, dodges: 0, ghostT: 0, saved: false });
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    o = o || {};
    const t = G.meta && G.meta.t20;
    if (!t || !e || e.dead || G.state !== 'run') return baseHurt(e, dmg, o);
    const v = k => t.o[k] || 0, f = t.f, P = G.player, r = R();
    let m = 1;
    if (o.blast) m *= 1 + v('blast') + (f.has('satur') ? 0.4 : 0); else if (f.has('satur')) m *= 0.9;
    if (e.boss) m *= 1 + v('boss');
    if (v('far') && P && U.dist2(P.x, P.y, e.x, e.y) > 90000) m *= 1 + v('far');
    if (v('stHit') || f.has('cascade') || f.has('cryo')) {
      const n = L.statusCount(e);
      if (n > 0) m *= 1 + v('stHit');
      if (f.has('cascade')) m *= 1 + 0.05 * Math.min(5, n);
      if (f.has('cryo') && (e.chillT > 0 || e.frozenT > 0)) m *= 1.15;
    }
    if (f.has('hitRun') && r.dashT > G.time) m *= 1.2;
    if (f.has('ghost') && r.ghostT > G.time) m *= 1.3;
    if (f.has('counter') && r.hitT > G.time) m *= 1.25;
    if (f.has('overCore') && r.dashT + 0.5 > G.time) m *= 1.35;
    if (f.has('bastCore') && P && P.hp > P.maxHp * 0.8) m *= 1.2;
    const res = baseHurt(e, dmg * m, o);
    if (f.has('shrap') && o.blast && !e.dead && LL.V20S) LL.V20S.apply(e, 'shredded', 4, 1);
    return res;
  };
  const baseDash = L.onDash;
  L.onDash = (...a) => { const res = baseDash ? baseDash(...a) : undefined; const t = G.meta && G.meta.t20; if (t && G.state === 'run') { const r = R(); r.dashT = G.time + 1.5; if (t.f.has('ghost')) r.ghostT = G.time + 1.5; } return res; };
  const baseDP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const t = G.meta && G.meta.t20, P = G.player;
    if (t && P && G.state === 'run' && dmg > 0 && !(P.inv > 0 || P.dashT > 0)) {
      if (t.f.has('bastion')) dmg = Math.min(dmg, P.maxHp * 0.2 / Math.max(0.15, 1 - (G.stats.armor || 0)));
      if (t.f.has('counter')) R().hitT = G.time + 2;
    }
    return baseDP(dmg, fx, fy, deb);
  };
  // Juggernaut Chassis (Hull Mythic): once per run, a lethal hit leaves you at 30% Hull with 2s of invulnerability
  const baseLethal = L.onLethal;
  L.onLethal = () => {
    if (baseLethal()) return true;
    const t = G.meta && G.meta.t20, r = R(), P = G.player;
    if (!t || !t.f.has('lastLight') || r.saved || !P) return false;
    r.saved = true; P.hp = P.maxHp * 0.3; P.inv = 2;
    LL.UI.banner('JUGGERNAUT CHASSIS · LAST STAND', 1.4); play('evolve'); FX.ring(P.x, P.y, '#d9a227', P.r, 240, 0.5, 7);
    return true;
  };
  const baseApply = St.apply;
  St.apply = (e, kind, dur, n) => { const t = G.meta && G.meta.t20; return baseApply(e, kind, t && t.f.has('cascade') && G.state === 'run' ? dur * 1.5 : dur, n); };
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.t20 = { dashT: 0, hitT: 0, dodges: 0, ghostT: 0, saved: false }; return baseNew(...a); };
  const baseUpd = G.update;
  G.update = dt => {
    baseUpd(dt);
    const t = G.meta && G.meta.t20, P = G.player; if (!t || G.state !== 'run' || !P) return;
    const reg = t.o.regen || 0;
    if (reg > 0 && P.hp > 0 && P.hp < P.maxHp && !St.pHas('corroded')) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * reg * dt);
    if (t.f.has('ghost') && G.v20) { const r = R(); if (G.v20.dodges > r.dodges) { r.dodges = G.v20.dodges; r.ghostT = G.time + 1.5; } }
  };

  // Foundry capstone text (effects in T.agg)
  const sk = id => LL.SKILLS.find(n => n.id === id);
  const capTxt = { b_myth: 'Upgraded in v2.0.3: +30% damage, +50% crit damage and +10% Overcrit chance. Every gun counts as the Primary for Apex Fire-Control salvos.',
    r_myth: 'Upgraded in v2.0.3: +30% area, +25% status duration, +15% Drone and Field damage, +25% damage to targets with a status and +25% damage over time.',
    h_myth: 'Upgraded in v2.0.3: +35% Max Hull, +10% damage reduction and +15% damage. Once per run, a lethal hit leaves you at 30% Hull instead.' };
  const capDesc = { b_myth: '+30% damage, +50% crit damage and +10% Overcrit chance. Every gun counts as the Primary for Apex Fire-Control salvos.',
    r_myth: '+30% area, +25% status duration, +15% Drone and Field damage, +25% damage to targets with a status and +25% damage over time.',
    h_myth: '+35% Max Hull, +10% damage reduction and +15% damage. Once per run, a lethal hit leaves you at 30% Hull instead.' };
  for (const k in capDesc) { const n = sk(k); if (n) n.desc = capDesc[k]; }
  T.CAP_NOTE = capTxt;
  for (const [k, add] of [['apex', ' Also +6% fire rate.'], ['zpf', ' Also +10% effect duration.'], ['salvage', ' Also +6% Max Hull.']]) { const n = sk(k); if (n && !n.desc.endsWith(add)) n.desc += add; }

  // =====================================================================================================
  // F. Save
  // =====================================================================================================
  T.sanitize = d => {
    if (!d.atlas || typeof d.atlas !== 'object' || Array.isArray(d.atlas)) d.atlas = { n: {} };
    const n = d.atlas.n && typeof d.atlas.n === 'object' ? d.atlas.n : {}, set = new Set(Object.keys(n).filter(id => T.NODES[id] && id !== 'hub' && n[id]));
    const keep = connected(set); d.atlas.n = {}; for (const id of set) if (keep.has(id)) d.atlas.n[id] = 1;
    const g = d.grants || (d.grants = {});
    if (!g.v20cores) { g.v20cores = true; if ((d.ascension && d.ascension.cores) > 0) g.v20coresNote = true; d.ascension.nodes = {}; }
    // over-spent (account level dropped, e.g. after Core Ascension): refund the Atlas first
    const spentAtlas = Object.keys(d.atlas.n).reduce((a, id) => a + T.NODES[id].cost, 0);
    if (LL.Tree && LL.Tree.spentOf && LL.Tree.spentOf(d.skills || {}) + spentAtlas > (d.account ? d.account.level : 1)) d.atlas.n = {};
  };
})(window.LL);

// VECTOR WARFARE v2.7.0 — Crossfire, the passive web (LL.T20), with the stronger Foundry capstones and the Reactor Core tree of v2.0.3.
// Crossfire replaces the 132-node Foundry Atlas: 4 paths on the compass points, 4 bridges between them, 4 corners, 48 nodes with 1 to 3
// ranks. Combat effects of the web are in web28.js. Every rank costs one Perk Point (1 per account level), the pool it shares with the
// Foundry tree. Save field d.atlas = { n: { id: rank } }. Loads after arms20.js.
(function (LL) {
  const T = LL.T20 = {}, G = LL.G, U = LL.U, M = LL.Meta, L = LL.Loadout, St = LL.Status, FX = LL.FX;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);

  // =====================================================================================================
  // A. Web data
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
    xp: [0.03, v => '+' + pc(v) + ' XP'], scrap: [0.04, v => '+' + pc(v) + ' Scrap'], luck: [0.025, v => '+' + pc(v) + ' higher-rarity drop chance'], pickup: [0.06, v => '+' + pc(v) + ' pickup radius'], pierce: [1, v => '+' + v + ' pierce']
  };
  function pc(v) { const x = Math.round(v * 1000) / 10; return x + '%'; }
  // Paths: k (key), name, col, a (compass angle), what it is for. Order matters: bridge i joins path i and path i + 1.
  T.SECT = [
    { k: 'gun', name: 'Firing Line', sub: 'Direct damage', col: '#dc4a52', a: -90 },
    { k: 'ord', name: 'Blast Radius', sub: 'Area damage', col: '#e08a3c', a: 0 },
    { k: 'rea', name: 'Slow Burn', sub: 'Damage over time', col: '#8fbf4a', a: 90 },
    { k: 'arm', name: 'Staying Power', sub: 'Hull, shield, speed', col: '#8fb4e0', a: 180 }
  ];
  // Node rows: slot, name, ranks, stats per rank, glyph, text of its mechanic for r ranks.
  // Slots: s start, a/b inner pair, c/d outer pair (left, right as seen from the centre), x/y/z capstones, e/f edge.
  const P1 = {
    gun: [
      ['s', 'First Round', 1, { dmg: 0.1 }, 'b_hard'],
      ['a', 'Steady Aim', 3, { crit: 0.04 }, 'b_cal'], ['b', 'Quick Hands', 3, { rate: 0.05 }, 'multi'],
      ['c', 'Hollow Points', 3, { critMul: 0.15 }, 'lethal'], ['d', 'Follow-Up', 3, null, 'shred', r => 'Each hit on the same hostile adds ' + 2 * r + '% damage to the next one, up to 3 times'],
      ['x', 'Between the Eyes', 1, null, 'b_exec', () => 'Crits deal 40% more damage to hostiles above 80% Hull'],
      ['y', 'Lucky Eight', 1, null, 'apex', () => 'Every 8th hit deals double damage'],
      ['z', 'Red Mist', 1, null, 'h_adr', () => 'Each kill gives +2% fire rate for 5 seconds, up to 30%'],
      ['e', 'Headhunter', 3, { boss: 0.08 }, 'a_boss'], ['f', 'Long Reach', 3, { far: 0.08 }, 'b_range']
    ],
    ord: [
      ['s', 'Wide Berth', 1, { area: 0.1 }, 'radius'],
      ['a', 'Packed Charge', 3, { blast: 0.08 }, 'd_heavy'], ['b', 'Through and Through', 2, { pierce: 1 }, 'b_pen'],
      ['c', 'Ricochet', 3, null, 'r_link', r => 8 * r + '% chance for a hit to jump to a nearby hostile for 40% damage'], ['d', 'Crowd Work', 3, null, 'drone', r => '+' + 2 * r + '% damage for each other hostile close to the target, up to 6'],
      ['x', 'Aftershock', 1, null, 'r_casc', () => 'Explosions go off again after 0.4 seconds for 35% damage'],
      ['y', 'Domino', 1, null, 'b_over', () => 'Killed hostiles explode for 30% of the killing hit'],
      ['z', 'Overbuilt', 1, { area: 0.3, rate: -0.08 }, 'd_over'],
      ['e', 'Shaped Charge', 3, { blast: 0.1 }, 'velo'], ['f', 'Blast Doors', 3, { area: 0.06 }, 'd_prec']
    ],
    rea: [
      ['s', 'Pilot Light', 1, null, 'ignite', () => 'Hits set hostiles smouldering for 20% of the damage dealt, over 3 seconds'],
      ['a', 'Fuel Mix', 3, { burn: 0.1 }, 'potency'], ['b', 'Long Fuse', 3, { dur: 0.1 }, 'zpf'],
      ['c', 'Open Wounds', 3, null, 'h_last', r => 8 * r + '% chance for a hit to open a wound: 80% of the damage dealt again, over 3 seconds'], ['d', 'Kindling', 3, null, 'r_amp', r => 'Damage over time is ' + 4 * r + '% stronger for each different status on the hostile'],
      ['x', 'Fever Pitch', 1, null, 'r_coil', () => 'Damage over time can crit, for double damage'],
      ['y', 'Incubation', 1, null, 'm_rea', () => 'When a hostile dies, the damage over time left on it moves to the 3 nearest hostiles'],
      ['z', 'Terminal', 1, null, 'r_feed', () => 'Damage over time is 60% stronger on hostiles below 35% Hull'],
      ['e', 'Slow Poison', 3, { stHit: 0.05 }, 'r_cap'], ['f', 'Hot Coals', 3, { burn: 0.12 }, 'r_myth']
    ],
    arm: [
      ['s', 'Thick Skin', 1, { hull: 0.1 }, 'h_frame'],
      ['a', 'Laminate', 3, { hull: 0.05, dr: 0.01 }, 'plate'], ['b', 'Light Feet', 3, { move: 0.05 }, 'vector'],
      ['c', 'Spare Shield', 3, null, 'h_kin', r => 'After 4 seconds without a hit, a shield charges up to ' + 8 * r + '% of Max Hull'], ['d', 'Side Step', 3, { dodge: 0.02, dash: 0.04 }, 'd_intc'],
      ['x', 'Shatterglass', 1, null, 'd_fort', () => 'When your shield breaks it explodes for 600% ATK around you. 3 second cooldown'],
      ['y', 'Second Wind', 1, null, 'h_med', () => 'Dropping below 35% Hull repairs 25% of it over 3 seconds. 25 second cooldown'],
      ['z', 'Never Stop', 1, null, 'h_refl', () => 'You take 15% less damage while moving'],
      ['e', 'Deep Reserves', 3, { hull: 0.06 }, 'm_hul'], ['f', 'Overtime', 3, { regen: 0.002 }, 'regen']
    ]
  };
  const BR = [
    ['Shatter', 'b_over', r => 'Crits burst for ' + 6 * r + '% of the hit in a small area'],
    ['Contagion', 'r_casc', r => 'Smouldering and wounded hostiles pass ' + 6 * r + '% of each tick to 4 others close by'],
    ['Slash and Burn', 'ignite', r => 'Moving leaves burning ground for ' + 60 * r + '% ATK per second. Damage over time restores up to ' + (0.5 * r) + '% Max Hull as shield per second'],
    ['Momentum', 'velo', r => 'While moving, +' + 5 * r + '% damage per 300 move speed, up to ' + 12 * r + '%. While shielded, +' + 4 * r + '% damage']
  ];
  const CO = [
    ['Glass Storm', 'b_myth', { hull: -0.15 }, 'Shatter bursts are 60% wider, 50% stronger, and also hit the first target'],
    ['Epidemic', 'r_myth', { dmg: -0.1 }, 'Contagion reaches twice as far, and infected hostiles take 20% more damage'],
    ['Walking Fire', 'zpf', { hull: -0.1 }, 'Burning ground is 60% wider, lasts twice as long and slows hostiles by 30%'],
    ['Full Tilt', 'h_myth', null, 'Momentum counts twice while you move. After 1 second of standing still you take 25% more damage']
  ];
  T.NODES = { hub: { id: 'hub', kind: 'hub', name: 'Crossfire', max: 1, need: 0, x: 0, y: 0, adj: [], gl: 'core' } };
  T.EDGES = [];
  const link = (a, b) => { T.NODES[a].adj.push(b); T.NODES[b].adj.push(a); T.EDGES.push([a, b]); };
  const at = (deg, r) => { const a = deg * Math.PI / 180; return { x: Math.cos(a) * r * 1.2, y: Math.sin(a) * r * 0.94 }; }; // the map is wider than tall
  const SLOT = { s: [0, 92, 'start', 0], a: [-23, 168, 'node', 1], b: [23, 168, 'node', 1], c: [-20, 250, 'node', 2], d: [20, 250, 'node', 2], x: [-24, 328, 'cap', 3], y: [0, 316, 'cap', 3], z: [24, 328, 'cap', 3], e: [-10.5, 398, 'edge', 1], f: [10.5, 398, 'edge', 1] };
  T.SECT.forEach((p, i) => {
    for (const [k, name, max, fx, gl, txt] of P1[p.k]) { const [da, r, kind, need] = SLOT[k]; T.NODES[p.k + '_' + k] = Object.assign({ id: p.k + '_' + k, sect: p.k, kind, name, max, fx: fx || {}, gl, txt, need, adj: [] }, at(p.a + da, r)); }
    const n = k => p.k + '_' + k; link('hub', n('s'));
    for (const [a, b] of ['sa', 'sb', 'ac', 'bd', 'cx', 'cy', 'dy', 'dz', 'xe', 'ye', 'yf', 'zf']) link(n(a), n(b));
  });
  T.SECT.forEach((p, i) => { // bridges on the diagonals, and the corner behind each
    const q = T.SECT[(i + 1) % 4], id = 'br_' + p.k, co = 'co_' + p.k, pair = [p.k, q.k], [bn, bg, bt] = BR[i], [cn, cg, cf, ct] = CO[i];
    T.NODES[id] = Object.assign({ id, pair, kind: 'bridge', name: bn, max: 3, fx: {}, gl: bg, txt: bt, need: 2, adj: [] }, at(p.a + 45, 262));
    T.NODES[co] = Object.assign({ id: co, pair, kind: 'corner', name: cn, max: 1, fx: cf || {}, gl: cg, txt: () => ct, need: 3, both: 6, adj: [] }, at(p.a + 45, 372));
    link(p.k + '_d', id); link(q.k + '_c', id); link(id, co);
  });
  T.fxText = (fx, r = 1) => Object.entries(fx || {}).map(([k, v]) => T.STAT[k] ? (v < 0 ? T.STAT[k][1](-v * r).replace(/^[+-]/, '−') : T.STAT[k][1](v * r)) : '').filter(Boolean).join(', ');
  T.desc = (n, r = 1) => [n.txt ? n.txt(r) : '', T.fxText(n.fx, r)].filter(Boolean).join('. ');

  // =====================================================================================================
  // B. Allocation: a node opens once a linked node holds enough ranks (n.need, or all it has). Corners also ask for points in both
  // paths. Removing a rank is allowed as long as everything else stays open.
  // =====================================================================================================
  T.d = () => { const d = S(); if (!d.atlas || typeof d.atlas !== 'object') d.atlas = { n: {} }; if (!d.atlas.n || typeof d.atlas.n !== 'object') d.atlas.n = {}; return d.atlas; };
  const need = (n, from) => Math.min(n.need, T.NODES[from].max);
  const inPath = (m, k) => Object.keys(m).reduce((a, id) => a + (T.NODES[id] && T.NODES[id].sect === k ? m[id] : 0), 0);
  const bothOk = (m, n) => !n.both || n.pair.every(k => inPath(m, k) >= n.both);
  const opens = (m, id, ok) => { const n = T.NODES[id]; return n.adj.some(a => a === 'hub' || ((m[a] || 0) > 0 && m[a] >= need(n, a) && (!ok || ok.has(a)))) && bothOk(m, n); };
  const valid = m => { // the ids that can be reached from the hub with these ranks
    const ok = new Set(); let grew = true; while (grew) { grew = false; for (const id of Object.keys(m)) if (!ok.has(id) && opens(m, id, ok)) { ok.add(id); grew = true; } }
    return ok;
  };
  T.rank = id => id === 'hub' ? 1 : T.d().n[id] | 0;
  T.has = id => T.rank(id) > 0;
  T.spent = () => Object.keys(T.d().n).reduce((a, id) => a + (T.NODES[id] ? T.d().n[id] | 0 : 0), 0);
  T.inSect = k => inPath(T.d().n, k);
  T.total = Object.values(T.NODES).reduce((a, n) => a + (n.kind === 'hub' ? 0 : n.max), 0);
  T.count = () => Object.keys(T.d().n).length;
  T.free = () => LL.Save.perkTotal() - LL.Save.perkSpent();
  T.reach = id => id !== 'hub' && !!T.NODES[id] && opens(T.d().n, id);
  T.canTake = id => { const n = T.NODES[id]; return !!n && id !== 'hub' && T.rank(id) < n.max && T.reach(id) && T.free() >= 1; };
  T.take = id => { if (!T.canTake(id)) return false; T.d().n[id] = T.rank(id) + 1; LL.Save.save(); return true; };
  T.canRefund = id => { if (id === 'hub' || !T.has(id)) return false; const m = Object.assign({}, T.d().n); if (--m[id] <= 0) delete m[id]; const ok = valid(m); return Object.keys(m).every(k => ok.has(k)); };
  T.refund = id => { if (!T.canRefund(id)) return false; const m = T.d().n; if (--m[id] <= 0) delete m[id]; LL.Save.save(); return true; };
  T.respec = () => { const n = T.spent(); T.d().n = {}; LL.Save.save(); return n; };
  // the cheapest way to the first rank of a closed node: a list of [id, ranks to add] in order. Corners can still ask for more (T.missing).
  T.path = id => {
    if (!T.NODES[id] || T.has(id)) return [];
    const m = T.d().n, dist = { hub: 0 }, prev = {}, done = new Set(); for (const k of Object.keys(m)) dist[k] = 0;
    for (;;) {
      let c = null; for (const k in dist) if (!done.has(k) && (c === null || dist[k] < dist[c])) c = k; if (c === null || c === id) break; done.add(c);
      for (const o of T.NODES[c].adj) { if (o === 'hub' || done.has(o) || T.has(o)) continue; const up = c === 'hub' ? 0 : Math.max(0, need(T.NODES[o], c) - Math.max(1, m[c] | 0)), d = dist[c] + up + 1; if (dist[o] === undefined || d < dist[o]) { dist[o] = d; prev[o] = [c, up]; } }
    }
    const out = []; let x = id, add = 1; while (prev[x]) { const [c, up] = prev[x]; out.unshift([x, add]); x = c; add = T.has(c) || c === 'hub' ? up : up + 1; } if (x !== 'hub' && add > 0 && T.has(x)) out.unshift([x, add]);
    return out;
  };
  T.pathCost = p => p.reduce((a, [, r]) => a + r, 0);
  T.missing = id => { const n = T.NODES[id]; return n && n.both ? n.pair.filter(k => T.inSect(k) < n.both).map(k => T.SECT.find(s => s.k === k).name) : []; };
  T.takePath = id => { const p = T.path(id); if (!p.length || T.pathCost(p) > T.free()) return false; const m = Object.assign({}, T.d().n); for (const [k, r] of p) m[k] = (m[k] | 0) + r; if (valid(m).size !== Object.keys(m).length) return false; T.d().n = m; LL.Save.save(); return true; };
  const basePS = LL.Save.perkSpent;
  LL.Save.perkSpent = () => basePS() + T.spent();
  if (LL.Ascend) { const baseAsc = LL.Ascend.ascend; LL.Ascend.ascend = (...a) => { const got = baseAsc(...a); if (got) { T.d().n = {}; LL.Save.save(); } return got; }; }

  // aggregated effects of the taken web
  T.agg = () => {
    const o = {}, f = new Set();
    const w = {}; // ranks of the web, read by web28.js
    for (const id of Object.keys(T.d().n)) { const n = T.NODES[id], r = T.rank(id); if (!n || !r) continue; w[id] = r; for (const k in n.fx) o[k] = (o[k] || 0) + n.fx[k] * r; }
    // Foundry capstone upgrades (v2.0.3): applied here so every effect sits in one place
    const r = id => LL.Save.rank(id);
    if (r('b_myth')) { o.dmg = (o.dmg || 0) + 0.15; o.critMul = (o.critMul || 0) + 0.25; o.oc = (o.oc || 0) + 0.1; }
    if (r('r_myth')) { o.area = (o.area || 0) + 0.1; o.stHit = (o.stHit || 0) + 0.25; o.burn = (o.burn || 0) + 0.25; }
    if (r('h_myth')) { o.hull = (o.hull || 0) + 0.15; o.dr = (o.dr || 0) + 0.04; o.dmg = (o.dmg || 0) + 0.07; f.add('lastLight'); }
    if (r('apex')) o.rate = (o.rate || 0) + 0.06;
    if (r('zpf')) o.dur = (o.dur || 0) + 0.1;
    if (r('salvage')) o.hull = (o.hull || 0) + 0.06;
    if (r('logxp')) { o.xp = (o.xp || 0) + 0.06 * r('logxp'); o.scrap = (o.scrap || 0) + 0.04 * r('logxp'); }
    const C = T.coreAgg(); for (const k in C.o) o[k] = (o[k] || 0) + C.o[k]; for (const x of C.f) f.add(x);
    return { o, f, w };
  };

  // =====================================================================================================
  // C. Reactor Core (replaces the Core Ascension node set; Cores themselves are unchanged)
  // =====================================================================================================
  // v2.7.0: a reactor instead of a tree. Six rods take Cores as fuel. Fuel raises the stage (T.STAGES), every stage pays a bonus and
  // the first three stages that carry a slot open one for a cell. Cells are strong, exclusive picks that can be pulled out again.
  // Past the last stage Overburn takes any Cores that are left. A.NODES keeps the save format: { id: rank }.
  const A = LL.Ascend;
  A.NODES = {
    k_out: { name: 'Output', desc: r => '×' + Math.pow(1.13, r).toFixed(2) + ' damage', max: 10, cost: 1 },
    k_cas: { name: 'Casing', desc: r => '+' + 8 * r + '% Max Hull, +' + r + '% damage reduction', max: 10, cost: 1 },
    k_foc: { name: 'Focus', desc: r => '+' + 2 * r + '% crit chance, +' + 8 * r + '% crit damage', max: 10, cost: 1 },
    k_bre: { name: 'Breach', desc: r => '+' + 5 * r + '% damage to commanders', max: 10, cost: 1 },
    k_pur: { name: 'Purge', desc: r => '+' + r + '% dodge chance, repairs ' + (0.1 * r).toFixed(1) + '% Max Hull per second', max: 10, cost: 1 },
    k_rec: { name: 'Reclaim', desc: r => '+' + 6 * r + '% Scrap, +' + 3 * r + '% higher-rarity drops', max: 10, cost: 1 },
    k_burn: { name: 'Overburn', desc: r => '×' + Math.pow(1.02, r).toFixed(2) + ' damage, +' + 2 * r + '% Max Hull', max: 50, cost: 2 }
  };
  T.RODS = ['k_out', 'k_foc', 'k_bre', 'k_rec', 'k_pur', 'k_cas']; // clockwise from the top right, as they stand in the vessel
  T.CELL = {
    k_surge: { name: 'Surge', col: '#ff8a3a', gl: 'apex', desc: '×1.2 damage. Hits deal 35% more for 2 seconds after a dash.' },
    k_bast: { name: 'Bastion', col: '#8fb4e0', gl: 'd_fort', desc: '+25% Max Hull and +6% damage reduction. Hits deal 20% more while you are above 80% Hull.' },
    k_harv: { name: 'Harvest', col: '#d6b864', gl: 'a_luck', desc: '×1.1 damage, +25% Scrap, +20% XP and +20% higher-rarity drops.' },
    k_relic: { name: 'Relic', col: '#b884e0', gl: 'relic', desc: '+50% Mythic drop weight, and gear never rolls a stat in the lower half of its range.' },
    k_vang: { name: 'Vanguard', col: '#8fbf4a', gl: 'start', desc: 'Weapons start a run 3 levels higher, and you get 1 more free reroll.' },
    k_melt: { name: 'Meltdown', col: '#e2503a', gl: 'r_feed', desc: 'Falling below 30% Hull vents the reactor: 1200% ATK and a 1.5 second stun around you. 30 second cooldown.' }
  };
  for (const k in T.CELL) A.NODES[k] = Object.assign({ max: 1, cost: 3, cell: true }, T.CELL[k]);
  T.STAGES = [{ at: 6, slot: 1 }, { at: 18, slot: 1 }, { at: 36, slot: 0 }, { at: 60, slot: 1 }]; // each: ×1.1 damage, +5% Max Hull
  T.coreFuel = () => T.RODS.reduce((a, k) => a + A.rank(k), 0);
  T.coreStage = () => { const f = T.coreFuel(); return T.STAGES.filter(s => f >= s.at).length; };
  T.cellSlots = () => T.STAGES.slice(0, T.coreStage()).reduce((a, s) => a + s.slot, 0);
  T.cellsIn = () => Object.keys(T.CELL).filter(k => A.rank(k) > 0);
  A.cost = k => (A.NODES[k] && A.NODES[k].cost) || 1;
  A.spent = () => Object.entries(A.data().nodes).reduce((a, [k, v]) => a + (A.NODES[k] ? v * A.cost(k) : 0), 0);
  A.free = () => A.data().cores - A.spent();
  A.reqMet = k => { const n = A.NODES[k]; return !!n && (n.cell ? T.cellsIn().length < T.cellSlots() : k !== 'k_burn' || T.coreStage() >= T.STAGES.length); };
  A.reqText = k => { const n = A.NODES[k]; return !n || A.reqMet(k) ? '' : n.cell ? (T.cellSlots() ? 'No free port' : 'Opens at stage I') : 'Opens at stage IV'; };
  A.canBuy = k => { const n = A.NODES[k]; return !!n && A.rank(k) < n.max && A.reqMet(k) && A.free() >= A.cost(k); };
  A.buy = k => { if (!A.canBuy(k)) return false; A.data().nodes[k] = A.rank(k) + 1; LL.Save.save(); return true; };
  A.pull = k => { if (!T.CELL[k] || !A.rank(k)) return false; delete A.data().nodes[k]; LL.Save.save(); return true; };
  A.respec = () => { A.data().nodes = {}; LL.Save.save(); };
  A.dmgMul = () => Math.pow(1.13, A.rank('k_out')) * Math.pow(1.1, T.coreStage()) * Math.pow(1.02, A.rank('k_burn')) * (A.rank('k_surge') ? 1.2 : 1) * (A.rank('k_harv') ? 1.1 : 1);
  A.mythicMul = () => A.rank('k_relic') ? 1.5 : 1;
  A.rollFloor = () => A.rank('k_relic') ? 0.5 : 0;
  A.startLv = () => A.rank('k_vang') ? 3 : 0;
  T.coreAgg = () => {
    const rk = A.rank, o = {}, f = new Set(), add = (k, v) => { if (v) o[k] = (o[k] || 0) + v; };
    add('hull', 0.08 * rk('k_cas') + 0.05 * T.coreStage() + 0.02 * rk('k_burn') + 0.25 * rk('k_bast')); add('dr', 0.01 * rk('k_cas') + 0.06 * rk('k_bast'));
    add('scrap', 0.06 * rk('k_rec') + 0.25 * rk('k_harv')); add('luck', 0.03 * rk('k_rec') + 0.2 * rk('k_harv')); add('xp', 0.2 * rk('k_harv'));
    add('crit', 0.02 * rk('k_foc')); add('critMul', 0.08 * rk('k_foc')); add('boss', 0.05 * rk('k_bre')); add('dodge', 0.01 * rk('k_pur')); add('regen', 0.001 * rk('k_pur'));
    if (rk('k_surge')) f.add('overCore'); if (rk('k_bast')) f.add('bastCore'); if (rk('k_vang')) f.add('reroll'); if (rk('k_melt')) f.add('melt');
    return { o, f };
  };

  // =====================================================================================================
  // D. Apply: Meta.bonus (menu + run), G.recalc (run-only stats), preRunStats (Power)
  // =====================================================================================================
  const baseBonus = M.bonus;
  M.bonus = () => {
    const b = baseBonus(), { o, f, w } = T.agg(), v = k => o[k] || 0;
    b.dmgMul = (b.dmgMul || 1) * (1 + v('dmg'));
    b.crit += v('crit'); b.critMul += v('critMul');
    b.hpMul *= Math.max(0.1, 1 + v('hull')); b.armor += v('dr');
    b.move += v('move'); b.dashcd += v('dash'); b.pickup += v('pickup'); b.cdr = (b.cdr || 0) + v('cdr');
    b.scrapMul *= 1 + v('scrap'); b.luck *= 1 + v('luck');
    b.freeRerolls += (f.has('reroll') ? 1 : 0);
    b.t20 = { o, f, w };
    return b;
  };
  const baseRecalc = G.recalc;
  G.recalc = initial => {
    baseRecalc(initial);
    const t = G.meta && G.meta.t20; if (!t || !G.stats) return;
    const v = k => t.o[k] || 0, st = G.stats;
    st.rate *= Math.max(0.1, 1 + v('rate')); st.area *= Math.max(0.1, 1 + v('area')); st.dur *= 1 + v('dur');
    st.xpMul *= 1 + v('xp'); st.bonusPierce = (st.bonusPierce || 0) + v('pierce'); // damage over time: web28.js
    st.ocChance = (st.ocChance || 0) + v('oc'); st.ocDmg = (st.ocDmg || 0) + v('ocd');
    G.b20 = Object.assign(G.b20 || {}, { dodge: v('dodge') });
  };
  const basePre = M.preRunStats;
  M.preRunStats = () => {
    const st = basePre(), { o, f } = T.agg(), v = k => o[k] || 0;
    st.rate *= Math.max(0.1, 1 + v('rate')); st.ocChance = (st.ocChance || 0) + v('oc'); st.ocDmg = (st.ocDmg || 0) + v('ocd');
    return st;
  };
  const basePM = L.powerMods;
  if (basePM) L.powerMods = sv => {
    const p = basePM(sv), { o, f } = T.agg(), v = k => o[k] || 0;
    const n = id => T.rank(id), any = (...a) => a.reduce((x, [id, k]) => x + n(id) * k, 0);
    p.off *= 1 + 0.5 * v('blast') + 0.4 * v('stHit') + 0.3 * v('boss') + 0.3 * v('far') + 0.3 * v('burn') + 0.05 * v('pierce') + (f.has('overCore') ? 0.1 : 0) + (f.has('bastCore') ? 0.08 : 0) + (f.has('melt') ? 0.03 : 0) +
      any(['gun_d', 0.05], ['gun_x', 0.08], ['gun_y', 0.12], ['gun_z', 0.15], ['ord_c', 0.03], ['ord_d', 0.05], ['ord_x', 0.12], ['ord_y', 0.08], ['rea_s', 0.18], ['rea_c', 0.06], ['rea_d', 0.03], ['rea_x', 0.15], ['rea_y', 0.06], ['rea_z', 0.08], ['br_gun', 0.05], ['br_ord', 0.05], ['br_rea', 0.04], ['br_arm', 0.07], ['co_gun', 0.12], ['co_ord', 0.12], ['co_rea', 0.06], ['co_arm', 0.15]);
    p.def *= 1 + 0.6 * v('dodge') + 30 * v('regen') + any(['arm_c', 0.05], ['arm_x', 0.03], ['arm_y', 0.12], ['arm_z', 0.12], ['br_rea', 0.03]);
    return p;
  };

  // =====================================================================================================
  // E. Combat hooks
  // =====================================================================================================
  const R = () => G.t20 || (G.t20 = { dashT: 0, saved: false });
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    o = o || {};
    const t = G.meta && G.meta.t20;
    if (!t || !e || e.dead || G.state !== 'run') return baseHurt(e, dmg, o);
    const v = k => t.o[k] || 0, f = t.f, P = G.player, r = R();
    let m = 1;
    if (o.blast) m *= 1 + v('blast');
    if (e.boss) m *= 1 + v('boss');
    if (v('far') && P && U.dist2(P.x, P.y, e.x, e.y) > 90000) m *= 1 + v('far');
    if (v('stHit') && L.statusCount(e) > 0) m *= 1 + v('stHit');
    if (f.has('overCore') && r.dashT + 0.5 > G.time) m *= 1.35;
    if (f.has('bastCore') && P && P.hp > P.maxHp * 0.8) m *= 1.2;
    return baseHurt(e, dmg * m, o);
  };
  const baseDash = L.onDash;
  L.onDash = (...a) => { const res = baseDash ? baseDash(...a) : undefined; const t = G.meta && G.meta.t20; if (t && G.state === 'run') R().dashT = G.time + 1.5; return res; };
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
  // Meltdown cell
  const baseDP = G.damagePlayer;
  G.damagePlayer = (...a) => {
    const res = baseDP(...a), P = G.player, t = G.meta && G.meta.t20, r = R();
    if (t && t.f.has('melt') && P && P.hp > 0 && P.hp < P.maxHp * 0.3 && !(r.meltT > G.time) && G.state === 'run') {
      r.meltT = G.time + 30; const p = G.weapons && G.weapons[0], atk = (p ? LL.Weapons.stats(p).dmg : 20) * G.stats.dmg, rad = 420;
      FX.ring(P.x, P.y, '#ffb45a', P.r, rad, 0.5, 9); FX.explosion(P.x, P.y, rad * 0.6, '#ff7a2a'); G.shake(12); play('evolve');
      for (const e of G.query(P.x, P.y, rad)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < (rad + e.r) ** 2) { G.hurtEnemy(e, atk * 12, { silent: true, blast: true, w28: true }); if (!e.dead) LL.V20S.apply(e, 'stun', 1.5); }
    }
    return res;
  };
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.t20 = { dashT: 0, saved: false }; return baseNew(...a); };
  const baseUpd = G.update;
  G.update = dt => {
    baseUpd(dt);
    const t = G.meta && G.meta.t20, P = G.player; if (!t || G.state !== 'run' || !P) return;
    const reg = t.o.regen || 0;
    if (reg > 0 && P.hp > 0 && P.hp < P.maxHp && !St.pHas('corroded')) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * reg * dt);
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
    const old = d.atlas.n && typeof d.atlas.n === 'object' ? d.atlas.n : {}, m = {}, g0 = d.grants || (d.grants = {});
    if (!g0.v27web) { g0.v27web = true; if (Object.keys(old).some(id => id.startsWith('at_'))) g0.v27webNote = true; } // v2.7.0: the Foundry Atlas is gone, its points are free again
    for (const id of Object.keys(old)) { const n = T.NODES[id], r = Math.floor(+old[id]); if (n && id !== 'hub' && r > 0) m[id] = Math.min(n.max, r); }
    let ok = valid(m); while (ok.size < Object.keys(m).length) { for (const id of Object.keys(m)) if (!ok.has(id)) delete m[id]; ok = valid(m); }
    d.atlas.n = m;
    const g = d.grants || (d.grants = {});
    if (!g.v27cores) { g.v27cores = true; if ((d.ascension && d.ascension.cores) > 0) g.v20coresNote = true; d.ascension.nodes = {}; } // v2.7.0 reactor: every Core is free again
    { const m = d.ascension.nodes, fuel = T.RODS.reduce((a, k) => a + (m[k] | 0), 0), st = T.STAGES.filter(s => fuel >= s.at), sl = st.reduce((a, s) => a + s.slot, 0); let n = 0; for (const k in T.CELL) if (m[k] && ++n > sl) delete m[k]; if (st.length < T.STAGES.length) delete m.k_burn; }
    // over-spent (account level dropped, e.g. after Core Ascension): refund the web first
    const spentAtlas = Object.values(d.atlas.n).reduce((a, r) => a + r, 0);
    if (LL.Tree && LL.Tree.spentOf && LL.Tree.spentOf(d.skills || {}) + spentAtlas > (d.account ? LL.Save.LV.points(d.account) : 1)) d.atlas.n = {};
  };
})(window.LL);

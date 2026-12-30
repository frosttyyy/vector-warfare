// VECTOR WARFARE v2.5.0 — command doctrine (LL.C25): Class Mastery with talents and a signature trait per class, Deployment Terms
// (boons, drawbacks and one trade before a run), Draft Favor, and Routes after a commander. Loads after kit24.js.
// Screens are in js/ui/ui23.js. Save field: d.c25 (additive, schema stays 20). Run state: G.c25.
(function (LL) {
  const C = LL.C25 = {}, G = LL.G, U = LL.U, B = LL.B19, L = LL.Loadout, E = LL.Enemies, D = LL.Drafts, K = LL.K24, Q = LL.Q23, M = LL.Meta;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);
  C.d = () => { const d = S(); if (!d.c25 || typeof d.c25 !== 'object') d.c25 = { t: {}, terms: [], fav: {} }; return d.c25; };
  const opId = () => M.operator().id;

  // =====================================================================================================
  // A. Class Mastery. Five ranks per class, read from the Operator level that already exists (no second bar to fill).
  //    Every rank strengthens the class and wins back a fifth of its drawback; ranks 3 and 5 add a perk; talents open at 1, 2 and 4.
  //    All values are build19 keys, so runs, Power and Threat read them the same way.
  // =====================================================================================================
  C.RANKS = [4, 10, 18, 27, 36]; // Operator level for ranks 1 to 5
  C.TIER_AT = [1, 2, 4];         // mastery rank that opens each talent tier
  C.SIG = { base: 0.24, perRank: 0.02 };
  C.MAST = {
    baseline: { up: { dmg: 0.02, move: 0.015 }, upT: '+2% damage, +1.5% move speed', soft: { hull: 0.022 }, softT: '+2.2% Max Hull, against the class penalty of 10%',
      p3: ['Road Legs', '−12% dash cooldown', { dash: 0.12 }], p5: ['Pathfinder', '+10% fire rate, and the signature trait caps 8 points higher', { rate: 0.1, sigp: 0.08 }] },
    deadeye: { up: { crit: 0.01, cdmg: 0.05 }, upT: '+1% crit chance, +5% crit damage', soft: { rate: 0.0175 }, softT: '+1.8% fire rate, against the class penalty of 8%',
      p3: ['Second Lens', '+10% damage beyond 380 px', { far: 0.1 }], p5: ['Master Marksman', '+10% Overcrit chance, and the signature trait caps 8 points higher', { oc: 0.1, sigp: 0.08 }] },
    vulcan: { up: { dmg: 0.02, rate: 0.01 }, upT: '+2% damage, +1% fire rate', soft: { hull: 0.022 }, softT: '+2.2% Max Hull, against the class penalty of 10%',
      p3: ['Hot Start', 'Heat bonuses +20%', { heat: 0.2 }], p5: ['Master Gunner', 'Heat builds 25% faster, and the signature trait caps 8 points higher', { heatGain: 0.25, sigp: 0.08 }] },
    bulwark: { up: { hull: 0.03, dmg: 0.015 }, upT: '+3% Max Hull, +1.5% damage', soft: { move: 0.01575 }, softT: '+1.6% move speed, against the class penalty of 5%',
      p3: ['Deep Reserves', '+4% damage reduction', { dr: 0.04 }], p5: ['Master of the Wall', 'Vengeance +3% damage per stack, and the signature trait caps 8 points higher', { veng: 0.03, sigp: 0.08 }] },
    spectre: { up: { dmg: 0.02, dash: 0.015 }, upT: '+2% damage, −1.5% dash cooldown', soft: { hull: 0.03 }, softT: '+3% Max Hull, for the class without a Hull bonus',
      p3: ['Long Shadow', 'Phase Strike lasts 0.4 s longer', { phaseT: 0.4 }], p5: ['Master Raider', 'Phase Strike +20% damage, and the signature trait caps 8 points higher', { phase: 0.2, sigp: 0.08 }] },
    sapper: { up: { blast: 0.03, area: 0.01 }, upT: '+3% explosion damage, +1% area', soft: { rate: 0.0105 }, softT: '+1.1% fire rate, against the class penalty of 5%',
      p3: ['Spare Spool', 'Det-Cord builds 20% faster', { cord: 0.2 }], p5: ['Master Engineer', '+1 Breach Sentry, and the signature trait caps 8 points higher', { sapN: 1, sigp: 0.08 }] }
  };
  C.SIGN = {
    baseline: ['Unbroken March', 'Keep moving. Ground covered without being hit builds damage; a hit takes half of it away.'],
    deadeye: ['Stand-off', 'Keep your distance. Damage builds while no hostile is within 220 px and drains when one gets close.'],
    vulcan: ['Belt Discipline', 'Keep the barrels hot. Damage builds while Heat is at 50 or more and drains below it.'],
    bulwark: ['Close Order', 'Stand in the crowd. Each hostile within 260 px adds damage, full at eight. A commander counts as four.'],
    spectre: ['Cut Through', 'Dash through hostiles. Each one you pass adds a sixth of the bonus for 6 seconds.'],
    sapper: ['Massed Charges', 'Kill with explosions. Each one adds a twelfth of the bonus; it drains after 2 seconds without another.']
  };
  const T = (n, txt, fx) => ({ n, txt, fx });
  C.TAL = {
    baseline: [[T('Long Stride', '+12% move speed, −10% dash cooldown', { move: 0.12, dash: 0.1 }), T('Packed Mess', '+12% Max Hull', { hull: 0.12 })],
      [T('Point Man', '+15% damage within 240 px', { near: 0.15 }), T('Overwatch', '+15% damage beyond 380 px', { far: 0.15 })],
      [T('Post Relay', 'Forward Post recharges 25% faster', { abcd: 0.25 }), T('Field Promotion', '+8% damage, +10% fire rate', { dmg: 0.08, rate: 0.1 })]],
    deadeye: [[T('Match Barrel', '+6% crit chance', { crit: 0.06 }), T('Soft Lead', '+25% crit damage', { cdmg: 0.25 })],
      [T('Opening Shot', '+25% damage to hostiles above 80% Hull', { first: 0.25 }), T('Follow-through', '+15% damage to commanders', { boss: 0.15 })],
      [T('Snap Sight', 'Kill Lane recharges 25% faster', { abcd: 0.25 }), T('Overmatch', '+12% Overcrit chance', { oc: 0.12 })]],
    vulcan: [[T('Belt Feeder', 'Heat builds 20% faster', { heatGain: 0.2 }), T('Muzzle Brake', '+8% fire rate', { rate: 0.08 })],
      [T('Thick Barrel', 'Heat waits 1.2 s longer before cooling', { heatHold: 1.2 }), T('Rip and Close', '+15% damage within 240 px', { near: 0.15 })],
      [T('Fast Purge', 'Barrage Vent recharges 25% faster', { abcd: 0.25 }), T('White Heat', 'Heat bonuses +30%', { heat: 0.3 })]],
    bulwark: [[T('Double Plate', '+15% Max Hull', { hull: 0.15 }), T('Ram Stance', '+15% damage within 240 px', { near: 0.15 })],
      [T('Grudge', 'Vengeance +3% damage per stack', { veng: 0.03 }), T('Spaced Armor', '+7% damage reduction', { dr: 0.07 })],
      [T('Quick Emplacement', 'Field Barrier recharges 25% faster', { abcd: 0.25 }), T('Last Stand', '+35% damage while below half Hull', { low: 0.35 })]],
    spectre: [[T('Bare Frame', '−15% dash cooldown', { dash: 0.15 }), T('Padded Frame', '+18% Max Hull', { hull: 0.18 })],
      [T('Long Window', 'Phase Strike lasts 0.6 s longer', { phaseT: 0.6 }), T('Sharp Window', 'Phase Strike +20% damage', { phase: 0.2 })],
      [T('Short Night', 'Blackout recharges 25% faster', { abcd: 0.25 }), T('Knife Work', '+25% damage to hostiles above 80% Hull', { first: 0.25 })]],
    sapper: [[T('Wider Charge', '+12% area', { area: 0.12 }), T('Hotter Charge', '+15% explosion damage', { blast: 0.15 })],
      [T('Twin Spool', 'Det-Cord builds 30% faster', { cord: 0.3 }), T('Sentry Drill', 'Breach Sentry rounds +30% damage', { sap: 0.3 })],
      [T('Prepped Fuses', 'Charge Line recharges 25% faster', { abcd: 0.25 }), T('Bunker Plan', '+18% damage to commanders', { boss: 0.18 })]]
  };
  C.rank = op => { if (C.d().off) return 0; const l = B.opLevel(op); let r = 0; for (const n of C.RANKS) if (l >= n) r++; return r; };
  C.pick = (op, tier) => { const p = (C.d().t[op] || [])[tier]; return p === 1 || p === 2 ? p : 0; };
  C.tierOpen = (op, tier) => C.rank(op) >= C.TIER_AT[tier];
  C.setTalent = (op, tier, p) => {
    if (!C.TAL[op] || !C.tierOpen(op, tier) || (p !== 1 && p !== 2)) return false;
    const t = C.d().t, a = t[op] || (t[op] = [0, 0, 0]); a[tier] = a[tier] === p ? 0 : p; LL.Save.save(); return true;
  };
  C.unpicked = op => [0, 1, 2].filter(i => C.tierOpen(op, i) && !C.pick(op, i)).length;
  C.sigMax = op => { const r = C.rank(op); return C.SIG.base + C.SIG.perRank * r + (r >= 5 ? C.MAST[op].p5[2].sigp : 0); };
  C.keys = op => {
    const X = C.MAST[op], r = X ? C.rank(op) : 0, out = {}, add = (o, k) => { for (const x in o) out[x] = (out[x] || 0) + o[x] * (k || 1); }; if (!r) return out;
    add(X.up, r); add(X.soft, r); if (r >= 3) add(X.p3[2]); if (r >= 5) add(X.p5[2]);
    for (let i = 0; i < 3; i++) { const p = C.tierOpen(op, i) && C.pick(op, i); if (p) add(C.TAL[op][i][p - 1].fx); }
    return out;
  };
  const baseKeys = B.keys;
  B.keys = (sv, op, wid) => { op = op || opId(); const o = baseKeys(sv, op, wid), m = C.keys(op); for (const k in m) o[k] = (o[k] || 0) + m[k]; return o; };
  const basePM = L.powerMods;
  L.powerMods = sv => { // the signature counts at half its cap, the situational talents at a fair share of their value
    const p = basePM(sv), op = opId(), m = C.keys(op); if (!C.d().off) p.off *= 1 + 0.5 * C.sigMax(op);
    p.off *= 1 + 0.4 * (m.near || 0) + 0.3 * (m.first || 0) + 0.2 * (m.low || 0) + 0.1 * (m.abcd || 0); return p;
  };
  if (LL.L21) LL.L21.SOURCES.push(['class25', 'Class Mastery', 'Mastery rank, talents and the signature trait of this class', d => { d.c25 = Object.assign({}, d.c25, { off: true }); }]);

  // =====================================================================================================
  // B. Deployment Terms. Drawbacks earn points, boons cost them; the total may not go below zero. At most three of each, plus one
  //    trade, which carries its own price. Off in the Weekly Operation (scores stay comparable) and in the Proving Ground.
  // =====================================================================================================
  C.MAX = { boon: 3, draw: 3, trade: 1 };
  C.TERMS = {
    b_card: { t: 'boon', p: 3, n: 'Wider Brief', txt: 'One more card in every draft.', ic: 'cards' },
    b_life: { t: 'boon', p: 3, n: 'Spare Frame', txt: 'Once per run, a lethal hit leaves you at 40% Hull.', ic: 'life' },
    b_dmg: { t: 'boon', p: 2, n: 'Hot Loads', txt: '+20% damage.', ic: 'dmg' },
    b_hull: { t: 'boon', p: 2, n: 'Bolted Plate', txt: '+25% Max Hull.', ic: 'hull' },
    b_abil: { t: 'boon', p: 2, n: 'Priority Power', txt: 'Your class ability recharges 30% faster.', ic: 'abil' },
    b_level: { t: 'boon', p: 2, n: 'Advance Party', txt: 'Start with 3 extra levels.', ic: 'level' },
    b_scrap: { t: 'boon', p: 2, n: 'Salvage Rights', txt: 'The run pays 40% more Scrap.', ic: 'scrap' },
    b_gear: { t: 'boon', p: 2, n: 'Quartermaster', txt: 'Commanders drop one more item, Epic or better.', ic: 'gear' },
    b_reroll: { t: 'boon', p: 1, n: 'Second Opinion', txt: '4 free rerolls.', ic: 'reroll' },
    d_boss: { t: 'draw', p: 3, n: 'Iron Officers', txt: 'Commanders and raid bosses have 60% more Hull and deal 15% more damage.', ic: 'boss' },
    d_heal: { t: 'draw', p: 2, n: 'Field Rations', txt: 'All healing is halved.', ic: 'heal' },
    d_hull: { t: 'draw', p: 2, n: 'Thin Skin', txt: '−25% Max Hull.', ic: 'crack' },
    d_fast: { t: 'draw', p: 2, n: 'Forced March', txt: 'Hostiles move 20% faster.', ic: 'fast' },
    d_crowd: { t: 'draw', p: 2, n: 'Packed Front', txt: '30% more hostiles arrive.', ic: 'crowd' },
    d_elite: { t: 'draw', p: 2, n: 'Officer Corps', txt: '10% more hostiles are Elites.', ic: 'elite' },
    d_dash: { t: 'draw', p: 1, n: 'Stiff Joints', txt: 'Dash takes 40% longer to recharge.', ic: 'dash' },
    d_reroll: { t: 'draw', p: 1, n: 'Sealed Orders', txt: 'No rerolls.', ic: 'seal' },
    d_abil: { t: 'draw', p: 2, n: 'Dead Circuit', txt: 'Your class ability is offline.', ic: 'off' },
    t_glass: { t: 'trade', p: 0, n: 'Stripped Hull', txt: '+35% damage, −30% Max Hull.', ic: 'dmg' },
    t_plate: { t: 'trade', p: 0, n: 'Siege Plate', txt: '+35% Max Hull, −12% move speed.', ic: 'hull' },
    t_rate: { t: 'trade', p: 0, n: 'Open Bolt', txt: '+25% fire rate, and you take 20% more damage.', ic: 'fast' },
    t_study: { t: 'trade', p: 0, n: 'Narrow Brief', txt: '+35% XP in the run, one card fewer in every draft.', ic: 'cards' },
    t_blood: { t: 'trade', p: 0, n: 'Blood Money', txt: 'The run pays 50% more Scrap, and you take 25% more damage.', ic: 'scrap' }
  };
  const CLASH = [['b_reroll', 'd_reroll'], ['b_abil', 'd_abil'], ['b_card', 't_study']];
  C.balance = l => l.reduce((a, k) => a + (C.TERMS[k].t === 'draw' ? C.TERMS[k].p : -C.TERMS[k].p), 0);
  C.count = (l, t) => l.filter(k => C.TERMS[k].t === t).length;
  C.cleanTerms = a => { // keeps the order, drops what is unknown, doubled, over the limit, contradictory or unpaid
    const out = []; for (const k of Array.isArray(a) ? a : []) { const x = C.TERMS[k]; if (x && !out.includes(k) && C.count(out, x.t) < C.MAX[x.t] && !CLASH.some(c => c.includes(k) && c.some(o => o !== k && out.includes(o)))) out.push(k); }
    while (C.balance(out) < 0) { let i = out.length - 1; while (C.TERMS[out[i]].t !== 'boon') i--; out.splice(i, 1); } return out;
  };
  C.termBlock = k => { // why a term cannot be added right now, or null
    const l = C.d().terms, x = C.TERMS[k]; if (l.includes(k)) return null;
    const c = CLASH.find(p => p.includes(k) && p.some(o => o !== k && l.includes(o))); if (c) return 'Conflicts with ' + C.TERMS[c.find(o => o !== k)].n;
    if (x.t !== 'trade' && C.count(l, x.t) >= C.MAX[x.t]) return 'Three ' + (x.t === 'boon' ? 'boons' : 'drawbacks') + ' at most';
    if (x.t === 'boon' && C.balance(l) < x.p) return 'Needs ' + (x.p - C.balance(l)) + ' more point' + (x.p - C.balance(l) > 1 ? 's' : ''); return null;
  };
  C.toggleTerm = k => {
    const d = C.d(), x = C.TERMS[k]; if (!x) return false;
    if (d.terms.includes(k)) d.terms = C.cleanTerms(d.terms.filter(o => o !== k)); // boons it paid for go with it, the newest first
    else { if (C.termBlock(k)) return false; if (x.t === 'trade') d.terms = d.terms.filter(o => C.TERMS[o].t !== 'trade'); d.terms = d.terms.concat(k); }
    LL.Save.save(); return true;
  };
  C.live = () => !!(G.c25 && !G.wk && !G.lab);
  const has = k => C.live() && G.c25.has[k] === true;
  C.has = has;

  // =====================================================================================================
  // C. Draft Favor. Six points tilt what drafts offer: favored 1, strongly favored 2, avoided 1. Evolutions are never affected.
  // =====================================================================================================
  C.FAV = { points: 6, cost: { 1: 1, 2: 2, '-1': 1 }, mul: { 1: 2, 2: 3.5, '-1': 0.25 }, next: { 0: 1, 1: 2, 2: -1, '-1': 0 } };
  C.favIds = () => Object.keys(LL.WEAPONS).filter(k => !LL.WEAPONS[k].sgrade && !LL.WEAPONS[k].retired).concat(Object.keys(LL.PASSIVES));
  C.favSpent = f => Object.values(f || C.d().fav).reduce((a, v) => a + (C.FAV.cost[v] || 0), 0);
  C.cycleFav = id => { // next state that the points allow
    const f = C.d().fav; let v = f[id] || 0; const rest = C.favSpent() - (C.FAV.cost[v] || 0);
    for (let i = 0; i < 4; i++) { v = C.FAV.next[v]; if (!v || rest + C.FAV.cost[v] <= C.FAV.points) break; }
    const was = f[id] || 0; if (v) f[id] = v; else delete f[id]; LL.Save.save(); return v !== was;
  };
  D.weight = (o, w) => { const v = o.id && !G.lab && !G.wk && o.kind !== 'syn' && C.d().fav[o.id]; return v ? w * C.FAV.mul[v] : w; }; // read by D.options (drafts.js)
  D.extraCards = () => (has('b_card') ? 1 : 0) - (has('t_study') ? 1 : 0);

  // =====================================================================================================
  // D. Routes (Sector Ops and Swarm Mode). After a commander the way on is a choice of three; it holds until the next commander falls.
  // =====================================================================================================
  C.ROUTES = {
    // v2.7.0.48: every road that pays more also costs more on the way, not only at the commander. hp, dmg, spd, spawn and elite act on all hostiles.
    main: { n: 'Main Road', txt: 'Nothing changes on the way to the next commander.', loot: 1.15, risk: 0 },
    salvage: { n: 'Breaker Yards', txt: '+45% Scrap until the next commander falls. Hostiles have 25% more Hull and the commander 50% more.', loot: 1.2, risk: 1, scrap: 0.45, hp: 1.25, bossHp: 1.5 },
    officers: { n: 'Officer Quarter', txt: '20% more hostiles are Elites, and all hostiles deal 20% more damage. The loot multiplier rises further.', loot: 1.4, risk: 2, elite: 0.2, dmg: 1.2 },
    depot: { n: 'Supply Depot', txt: 'Repair 40% Hull and gain 1 free reroll. Hostiles move 10% faster. The loot multiplier rises less.', loot: 1.05, risk: 0, heal: 0.4, rr: 1, spd: 1.1 },
    flank: { n: 'Flank Road', txt: 'The next commander has 30% less Hull and deals 15% less damage, but 25% more hostiles arrive. The loot multiplier rises less.', loot: 1.05, risk: 0, bossHp: 0.7, bossDmg: 0.85, spawn: 1.25 },
    column: { n: 'Armored Column', txt: '50% more hostiles arrive with 30% more Hull. You gain 30% more XP.', loot: 1.2, risk: 1, spawn: 1.5, hp: 1.3, xp: 1.3 },
    vault: { n: 'Vault Road', txt: 'The next commander has 80% more Hull, deals 40% more damage and drops 2 extra items: Epic or better before wave 15, Legendary or better after it.', loot: 1.25, risk: 2, bossHp: 1.8, bossDmg: 1.4, items: 2 }
  };
  C.canRoute = () => !!(G.c25 && !G.dg && !G.rush && !G.lab && (G.mode === 'sector' || G.mode === 'swarm'));
  C.offer = () => { // rolled once per stop, so reopening the screen shows the same roads
    const R = G.c25; if (!C.canRoute()) return null;
    if (!R.offer) { const l = Object.keys(C.ROUTES).filter(k => k !== 'main' && k !== R.last); R.offer = ['main']; while (R.offer.length < 3) R.offer.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); }
    return R.offer;
  };
  const route = () => (G.c25 && C.ROUTES[G.c25.route]) || null;
  const setDiff = () => { // difficulty of this run = terms + road, always from the untouched copy
    const R = G.c25, r = route() || {}, o = {}; if (!R.diff0) return; const d = R.diff0;
    const sp = (has('d_crowd') ? 1.3 : 1) * (r.spawn || 1), el = (has('d_elite') ? 0.1 : 0) + (r.elite || 0);
    const fs = (has('d_fast') ? 1.2 : 1) * (r.spd || 1); if (fs !== 1) o.spd = d.spd * fs; if (r.hp) o.hp = d.hp * r.hp; if (r.dmg) o.dmg = (d.dmg || 1) * r.dmg; if (sp !== 1) o.spawn = d.spawn * sp; if (el) o.elite = (d.elite || 0) + el; G.diff = Object.assign({}, d, o);
  };
  const endRoute = () => { const R = G.c25, r = route(); if (!r) return; if (r.scrap) { const n = Math.round(Math.max(0, G.run.scrap - R.s0) * r.scrap); G.run.scrap += n; } R.last = R.route; R.route = null; setDiff(); if (G.stats) G.recalc(); };
  C.take = k => { // called by the Extract screen: pushes on, then puts the road in force
    const R = G.c25, r = C.ROUTES[k]; if (!r || !C.offer() || !R.offer.includes(k)) return false;
    R.offer = null; const mult = G.run.mult; G.choosePush(); G.run.mult = mult * r.loot; // choosePush always applies ×1.25
    R.route = k; R.s0 = G.run.scrap; R.taken = (R.taken || 0) + 1; setDiff(); G.recalc(); if (r.heal) G.heal(G.player.maxHp * r.heal); if (r.rr) G.freeRerolls += r.rr;
    LL.UI.banner(r.n.toUpperCase() + ' — WAVE ' + G.wave, 1.8); play('route25'); return true;
  };

  // =====================================================================================================
  // E. Run hooks
  // =====================================================================================================
  const baseNew = G.newRun;
  G.newRun = (...a) => {
    const l = C.cleanTerms(C.d().terms); G.c25 = { terms: l, has: Object.fromEntries(l.map(k => [k, true])), sig: 0, sigT: 0, passed: null, life: false, route: null, offer: null, last: null, s0: 0, taken: 0, diff0: null };
    const r = baseNew(...a), R = G.c25; R.diff0 = G.diff; if (!C.live()) { R.terms = []; R.has = {}; } setDiff();
    if (has('b_level')) G.pendingLevels += 3; if (has('b_reroll')) G.freeRerolls += 4; if (has('d_reroll')) G.freeRerolls = 0; return r;
  };
  const baseReroll = D.reroll, baseCan = D.canReroll;
  D.canReroll = () => !has('d_reroll') && baseCan(); D.reroll = () => { if (has('d_reroll')) { play('deny'); return false; } return baseReroll(); };
  const baseRecalc = G.recalc;
  G.recalc = initial => {
    const P = G.player, max0 = P ? P.maxHp : 0, hp0 = P ? P.hp : 0; baseRecalc(initial); const st = G.stats; if (!st || !G.c25) return; const r = route();
    if (r && r.xp) st.xpMul *= r.xp; if (!C.live() || !G.c25.terms.length) return;
    if (has('b_dmg')) st.dmg *= 1.2; if (has('t_glass')) st.dmg *= 1.35; if (has('t_rate')) st.rate *= 1.25; if (has('t_study')) st.xpMul *= 1.35;
    if (has('d_dash')) st.dashCd *= 1.4; if (has('t_plate')) st.move *= 0.88;
    const h = (has('b_hull') ? 1.25 : 1) * (has('d_hull') ? 0.75 : 1) * (has('t_glass') ? 0.7 : 1) * (has('t_plate') ? 1.35 : 1);
    if (h !== 1) { st.maxHp = Math.max(1, Math.round(st.maxHp * h)); P.maxHp = st.maxHp; P.hp = initial ? P.maxHp : Math.min(P.maxHp, hp0 + Math.max(0, P.maxHp - max0)); } // a gain adds Hull, as in the base rule
  };
  const baseHeal = G.heal; G.heal = n => baseHeal(has('d_heal') ? n * 0.5 : n);
  const baseDmgP = G.damagePlayer;
  G.damagePlayer = (dmg, ...a) => { const R = G.c25, P = G.player, h0 = P ? P.hp + (P.shield || 0) : 0; if (dmg > 0) dmg *= (has('t_rate') ? 1.2 : 1) * (has('t_blood') ? 1.25 : 1); const r = baseDmgP(dmg, ...a); if (R && P && G.op && G.op.id === 'baseline' && P.hp + (P.shield || 0) < h0) R.sig *= 0.5; return r; };
  const baseLethal = L.onLethal;
  L.onLethal = () => {
    if (baseLethal()) return true; const R = G.c25, P = G.player; if (!has('b_life') || R.life || !P) return false;
    R.life = true; P.hp = P.maxHp * 0.4; P.inv = 2; LL.UI.banner('SPARE FRAME', 1.4); play('revive'); LL.FX.ring(P.x, P.y, '#f0cf82', P.r, 240, 0.5, 7); return true;
  };
  // Commander Hull and damage: terms and the current road, once per commander. Dungeon Sanctums build on the value written here.
  const tune = () => {
    const e = G.boss; if (!e || e.c25 || !G.c25) return; e.c25 = true; const r = route() || {}, hp = (has('d_boss') ? 1.6 : 1) * (r.bossHp || 1), dm = (has('d_boss') ? 1.15 : 1) * (r.bossDmg || 1);
    if (hp !== 1) { e.hp *= hp; e.max *= hp; for (const p of G.enemies) if (p.parent === e && !p.dead) { p.hp *= hp; p.max *= hp; } } e.dmg *= dm;
  };
  for (const n of ['spawnBoss', 'spawnRaidBoss']) { const f = E[n]; E[n] = (...a) => { const r = f(...a); tune(); return r; }; }
  const drop = (e, min) => G.drops.push({ type: 'gear', x: e.x + U.rand(-50, 50), y: e.y + U.rand(-50, 50), item: LL.Gear.make(LL.Gear.rollRarity(G.run.mult, min)), mag: true });
  const baseKill = G.onBossKilled;
  G.onBossKilled = e => { const r = baseKill(e), rt = route(); if (has('b_gear')) drop(e, 2); if (rt && rt.items) for (let i = 0; i < rt.items; i++) drop(e, G.wave < 15 ? 2 : 3); endRoute(); return r; };
  const baseRaidK = G.onRaidBossKilled; if (baseRaidK) G.onRaidBossKilled = e => { const r = baseRaidK(e); if (has('b_gear')) drop(e, 2); return r; };
  const baseEnd = G.endRun;
  G.endRun = (...a) => { const R = G.c25; if (R && !R.ended && G.run) { R.ended = true; if (!G.lab) { endRoute(); G.run.scrap = Math.round(G.run.scrap * (has('b_scrap') ? 1.4 : 1) * (has('t_blood') ? 1.5 : 1)); } R.rank0 = C.rank(opId()); R.op = opId(); } const r = baseEnd(...a); return r; };
  const baseUse = Q.use;
  Q.use = () => { if (has('d_abil')) { play('deny'); return false; } const r = baseUse(); if (r) { const k = (G.b19 && G.b19.K && G.b19.K.abcd) || 0; G.q23.cd *= (1 - k) * (has('b_abil') ? 0.7 : 1); } return r; };

  // ---- Deploy Threat readout: hostile terms raise it, terms that strengthen you lower it. Weighted like Power and Threat.
  C.threatMul = () => {
    if (!C.d().terms.length) return 1;
    const on = k => C.d().terms.includes(k), d = M.difficulty(), el = 1 + 1.6 * (M.sector().eliteChance + (d.elite || 0));
    const foe = (on('d_crowd') ? Math.sqrt(1.3) : 1) * (on('d_elite') ? (el + 0.16) / el : 1) * (on('d_fast') ? 1.06 : 1) * (on('d_boss') ? 1.2 : 1);
    const off = (on('b_dmg') ? 1.2 : 1) * (on('t_glass') ? 1.35 : 1) * (on('t_rate') ? 1.25 : 1);
    const def = (on('b_hull') ? 1.25 : 1) * (on('d_hull') ? 0.75 : 1) * (on('t_glass') ? 0.7 : 1) * (on('t_plate') ? 1.35 : 1) * (on('d_heal') ? 0.9 : 1) / (on('t_rate') ? 1.2 : 1) / (on('t_blood') ? 1.25 : 1);
    return foe / (Math.pow(off, 0.8) * Math.pow(def, 0.35));
  };
  const inMenu = () => !G.state || G.state === 'menu';
  const baseReadout = M.readout;
  M.readout = startWave => {
    const r = baseReadout(startWave); if (!inMenu()) return r;
    const k = C.threatMul(); if (k === 1) return r;
    r.entryT = Math.max(1, Math.round(r.entryT * k)); r.midT = Math.max(1, Math.round(r.midT * k));
    r.entry = M.threatLabel(r.entryP, r.entryT); r.mid = M.threatLabel(r.midP, r.midT); return r;
  };
  const baseRaidRead = M.raidReadout;
  M.raidReadout = (pw, t) => { const r = baseRaidRead(pw, t), k = inMenu() ? C.threatMul() : 1; return k === 1 ? r : Object.assign({}, r, { t: Math.max(1, Math.round(r.t * k)) }); };

  // ---- signature traits: R.sig runs from 0 to 1 and becomes up to C.sigMax extra damage
  C.sigNow = () => G.c25 && G.op && C.SIGN[G.op.id] ? G.c25.sig * C.sigMax(G.op.id) : 0;
  const key = k => (G.b19 && G.b19.K && G.b19.K[k]) || 0;
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    if (!e || e.dead || !G.c25 || !G.player || G.state !== 'run') return baseHurt(e, dmg, o); const P = G.player; let m = 1 + (G.c25.max || 0) * G.c25.sig;
    if (key('near') && U.dist2(P.x, P.y, e.x, e.y) < 57600) m *= 1 + key('near'); if (key('first') && e.hp > e.max * 0.8) m *= 1 + key('first'); if (key('low') && P.hp < P.maxHp * 0.5) m *= 1 + key('low');
    const alive = e.hp > 0, r = baseHurt(e, dmg * m, o);
    if (alive && e.dead && o && o.blast && G.op.id === 'sapper') { G.c25.sig = Math.min(1, G.c25.sig + 1 / 12); G.c25.sigT = 2; } return r;
  };
  const baseUpd = L.update;
  L.update = dt => {
    baseUpd(dt); const R = G.c25, P = G.player, op = G.op && G.op.id; if (!R || !P || !C.SIGN[op]) return;
    if (R.max === undefined || R.maxOp !== op) { R.max = C.d().off ? 0 : C.sigMax(op); R.maxOp = op; }
    const go = v => { R.sig = U.clamp(R.sig + v * dt, 0, 1); }, near = r => G.query(P.x, P.y, r).filter(e => !e.dead && !e.attached);
    if (op === 'baseline') { const d = R.px === undefined ? 0 : Math.hypot(P.x - R.px, P.y - R.py); R.px = P.x; R.py = P.y; if (d < 120) R.sig = Math.min(1, R.sig + d / 2600); }
    else if (op === 'vulcan') go(G.v19 && G.v19.heat >= 50 ? 0.16 : -0.3);
    else if (op === 'spectre') {
      if (P.dashT > 0) { if (!R.passed) R.passed = new Set(); for (const e of near(P.r + 26)) if (!R.passed.has(e)) { R.passed.add(e); R.sig = Math.min(1, R.sig + 1 / 6); R.sigT = 6; } } else R.passed = null;
      if (R.sigT > 0) R.sigT -= dt; else go(-0.5);
    } else if (op === 'sapper') { if (R.sigT > 0) R.sigT -= dt; else go(-0.25); }
    else { R.scan = (R.scan || 0) - dt; if (R.scan <= 0) { R.scan = 0.15; const l = near(op === 'deadeye' ? 220 : 260); R.n = op === 'deadeye' ? l.length : l.reduce((a, e) => a + (e.boss ? 4 : 1), 0); } if (op === 'deadeye') go(R.n ? -0.5 : 0.12); else { const to = Math.min(1, R.n / 8); go((to - R.sig) * 4); } }
  };

  // =====================================================================================================
  // F. Suspended runs keep their terms, favor and road
  // =====================================================================================================
  const basePack = K.pack;
  K.pack = () => { const o = basePack(), R = G.c25; if (R) o.c25 = JSON.parse(JSON.stringify({ terms: R.terms, fav: C.d().fav, life: R.life, route: R.route, last: R.last, back: R.route ? Math.max(0, G.run.scrap - R.s0) : 0 })); return o; };
  const baseResume = K.resume;
  K.resume = () => {
    const s = S().sus, x = s && s.c25; if (!s || G.lab) return baseResume(); const d = C.d(), keep = d.terms; d.terms = x ? x.terms.slice() : []; let ok;
    try { ok = baseResume(); } finally { d.terms = keep; LL.Save.save(); }
    if (ok && x) { const R = G.c25; R.life = x.life; R.last = x.last; if (C.ROUTES[x.route]) { R.route = x.route; R.s0 = Math.max(0, G.run.scrap - x.back); setDiff(); const f = G.player.hp / G.player.maxHp; G.recalc(); G.player.hp = Math.max(1, G.player.maxHp * f); } }
    return ok;
  };
  const cleanFav = f => { const out = {}, ids = C.favIds(); for (const k in f && typeof f === 'object' ? f : {}) if (ids.includes(k) && [1, 2, -1].includes(f[k]) && C.favSpent(out) + C.FAV.cost[f[k]] <= C.FAV.points) out[k] = f[k]; return out; };
  C.cleanSus = x => { if (!x || typeof x !== 'object') return null; return { terms: C.cleanTerms(x.terms), life: x.life === true, route: C.ROUTES[x.route] ? x.route : null, last: C.ROUTES[x.last] ? x.last : null, back: Number.isFinite(+x.back) ? Math.max(0, +x.back) : 0 }; };
  C.sanitize = d => {
    const o = d.c25 && typeof d.c25 === 'object' ? d.c25 : {}, t = {}; for (const op in C.TAL) { const a = o.t && o.t[op]; if (Array.isArray(a)) t[op] = [0, 1, 2].map(i => a[i] === 1 || a[i] === 2 ? a[i] : 0); }
    d.c25 = { t, terms: C.cleanTerms(o.terms), fav: cleanFav(o.fav) };
  };
})(window.LL);

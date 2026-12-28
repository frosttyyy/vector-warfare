// VECTOR WARFARE v1.6 — Skill-tree depth + Core Ascension tree.
// Foundry tree: each branch gains two mutually exclusive Doctrines (trade-off modifiers) that gate its keystone,
// and a 10-rank Mastery sink after the keystone. Core Ascension becomes a small tree around the three original upgrades.
(function (LL) {
  const G = LL.G, T = LL.Tree, M = LL.Meta, A = LL.Ascend;
  const S = () => LL.Save.data;
  const r = id => LL.Save.rank(id);
  const node = id => LL.SKILLS.find(n => n.id === id);

  // ---------------- Foundry tree additions ----------------
  const ADD = [
    { id: 'd_sustain', name: 'Doctrine: Sustained Fire', desc: '+14% fire rate, +6% projectile speed, but −6% damage', max: 1, cost: 2, b: 0, c: 0, row: 3, req: ['lethal', 'multi'], reqAll: true, reqN: 2, excl: 'bal', doc: true },
    { id: 'd_heavy', name: 'Doctrine: Heavy Calibre', desc: '+18% damage, +15% crit damage, but −8% fire rate', max: 1, cost: 2, b: 0, c: 1, row: 3, req: ['lethal', 'multi'], reqAll: true, reqN: 2, excl: 'bal', doc: true },
    { id: 'm_bal', name: 'Ballistics Mastery', desc: '+1.5% damage, +0.5% crit chance', per: true, max: 10, cost: 1, b: 0, c: 0.5, row: 5, req: ['apex'] },
    { id: 'd_over', name: 'Doctrine: Overcharge', desc: '+15% area, +20% status duration, but −6% max Hull', max: 1, cost: 2, b: 1, c: 0, row: 3, req: ['potency', 'drone'], reqAll: true, reqN: 2, excl: 'rea', doc: true },
    { id: 'd_prec', name: 'Doctrine: Precision Reactor', desc: '+10% weapon cooldown recovery, +10% Drone / Field damage, but −10% area', max: 1, cost: 2, b: 1, c: 1, row: 3, req: ['potency', 'drone'], reqAll: true, reqN: 2, excl: 'rea', doc: true },
    { id: 'm_rea', name: 'Reactor Mastery', desc: '+1.5% area, +2% status duration', per: true, max: 10, cost: 1, b: 1, c: 0.5, row: 5, req: ['zpf'] },
    { id: 'd_fort', name: 'Doctrine: Fortress', desc: '+15% max Hull, +4% damage reduction, but −6% move speed', max: 1, cost: 2, b: 2, c: 0, row: 3, req: ['vector', 'magnet'], reqAll: true, reqN: 2, excl: 'hul', doc: true },
    { id: 'd_intc', name: 'Doctrine: Interceptor', desc: '+15% move speed, −12% dash cooldown, but −8% max Hull', max: 1, cost: 2, b: 2, c: 1, row: 3, req: ['vector', 'magnet'], reqAll: true, reqN: 2, excl: 'hul', doc: true },
    { id: 'm_hul', name: 'Hull Mastery', desc: '+2% max Hull, +0.15 shield per second', per: true, max: 10, cost: 1, b: 2, c: 0.5, row: 5, req: ['salvage'] }
  ];
  const at = LL.SKILLS.findIndex(n => n.b === 'log');
  LL.SKILLS.splice(at < 0 ? LL.SKILLS.length : at, 0, ...ADD);
  // keystones now need either Doctrine of their branch and sit one row lower
  for (const [k, a, b2] of [['apex', 'd_sustain', 'd_heavy'], ['zpf', 'd_over', 'd_prec'], ['salvage', 'd_fort', 'd_intc']]) { const n = node(k); n.row = 4; n.req = [a, b2]; n.reqAll = false; delete n.reqN; }
  LL.TREE_ROWS = [52, 190, 345, 500, 655, 810];

  // exclusivity: a Doctrine locks the other Doctrine of its branch
  T.exclTaken = n => !!n.excl && LL.SKILLS.some(o => o !== n && o.excl === n.excl && r(o.id) > 0);
  const baseCan = M.canRank;
  M.canRank = id => { const n = node(id); return !!n && !T.exclTaken(n) && baseCan(id); };
  const baseValid = T.valid;
  T.valid = sk => {
    if (!baseValid(sk)) return false;
    const seen = {}; for (const n of LL.SKILLS) if (n.excl && (sk[n.id] || 0) > 0) { if (seen[n.excl]) return false; seen[n.excl] = true; }
    return true;
  };
  // v16: keystone prerequisites moved, so refund once more (notice only if points were spent)
  const baseMig = T.migrate;
  T.migrate = d => {
    const raw = T.raw && typeof T.raw === 'object' ? T.raw : {};
    if (!d.grants.v16tree) { const had = Object.values(raw).some(v => +v > 0); d.grants.v16tree = true; if (d.grants.v14tree) { d.skills = {}; if (had) d.grants.v14treeNote = true; } }
    baseMig(d);
  };

  // effects
  const baseBonus = M.bonus;
  M.bonus = () => {
    const b = baseBonus();
    if (r('d_sustain')) { b.rate += 0.14; b.dmgMul *= 0.94; }
    if (r('d_heavy')) { b.dmgMul *= 1.18; b.critMul += 0.15; b.rate -= 0.08; }
    if (r('d_over')) b.hpMul *= 0.94;
    if (r('d_prec')) b.cdr += 0.1;
    if (r('d_fort')) { b.hpMul *= 1.15; b.armor += 0.04; b.move -= 0.06; }
    if (r('d_intc')) { b.move += 0.15; b.dashcd += 0.12; b.hpMul *= 0.92; }
    b.dmg += 0.04 * r('m_bal'); b.crit += 0.015 * r('m_bal'); // v1.7: Masteries are Rare 2-rank nodes
    b.hpMul *= 1 + 0.05 * r('m_hul');
    b.t16 = { sustain: !!r('d_sustain'), over: !!r('d_over'), prec: !!r('d_prec'), mrea: r('m_rea'), mhul: r('m_hul') };
    return b;
  };
  const baseRecalc = G.recalc;
  G.recalc = initial => {
    baseRecalc(initial);
    const t = G.meta && G.meta.t16; if (!t) return;
    if (t.sustain) G.stats.projSpd *= 1.06;
    if (t.over) { G.stats.area *= 1.15; G.stats.dur *= 1.2; }
    if (t.prec) G.stats.area *= 0.9;
    G.stats.area *= 1 + 0.05 * t.mrea; G.stats.dur *= 1 + 0.06 * t.mrea;
  };
  const DRONE = new Set(['drone', 'field']);
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    const t = G.meta && G.meta.t16;
    if (t && t.prec && G.tpCtx && (LL.WEAPON_FAM[G.tpCtx.id] || []).some(f => DRONE.has(f))) dmg *= 1.1;
    const a = G.meta && G.meta.asc;
    if (a && a.boss && e && e.boss) dmg *= 1 + 0.06 * a.boss;
    return baseHurt(e, dmg, o);
  };
  const basePick = G.updatePickups;
  G.updatePickups = dt => {
    basePick(dt);
    const t = G.meta && G.meta.t16, P = G.player;
    if (t && t.mhul && !LL.Status.pHas('corroded')) { const cap = P.maxHp * 0.1; if (P.shield < cap) P.shield = Math.min(cap, P.shield + 0.4 * t.mhul * dt); }
  };

  // ---------------- Core Ascension tree ----------------
  Object.assign(A.NODES.amp, { row: 0, col: 0, cost: 1 });
  Object.assign(A.NODES.relic, { row: 0, col: 1, cost: 1 });
  Object.assign(A.NODES.start, { row: 0, col: 2, cost: 1 });
  Object.assign(A.NODES, {
    a_crit: { name: 'Resonant Barrels', desc: '+3% crit chance per rank', max: 5, cost: 1, row: 1, col: -0.25, req: 'amp', reqN: 3 },
    a_boss: { name: 'Overpressure', desc: '+6% damage to Commanders and raid bosses per rank', max: 5, cost: 1, row: 1, col: 0.25, req: 'amp', reqN: 3 },
    a_luck: { name: 'Quartermaster Lattice', desc: '+6% higher-rarity drop chance per rank', max: 5, cost: 1, row: 1, col: 0.75, req: 'relic', reqN: 2 },
    a_scrap: { name: 'Salvage Protocols', desc: '+8% Scrap per rank', max: 5, cost: 1, row: 1, col: 1.25, req: 'relic', reqN: 2 },
    a_reroll: { name: 'Drop-Pod Arsenal', desc: '+1 free reroll per run per rank', max: 2, cost: 1, row: 1, col: 1.75, req: 'start', reqN: 1 },
    a_hull: { name: 'Hardened Frame', desc: '+5% max Hull per rank', max: 5, cost: 1, row: 1, col: 2.25, req: 'start', reqN: 1 },
    a_core: { name: 'Ascendant Core', desc: '+10% damage and +10% max Hull. Needs any three second-tier upgrades at rank 3 or more (Drop-Pod Arsenal counts at rank 2).', max: 1, cost: 3, row: 2, col: 1, key: true }
  });
  A.cost = k => (A.NODES[k] && A.NODES[k].cost) || 1;
  A.spent = () => Object.entries(A.data().nodes).reduce((a, [k, v]) => a + v * A.cost(k), 0);
  A.free = () => A.data().cores - A.spent();
  A.reqMet = k => {
    const n = A.NODES[k]; if (!n) return false;
    if (k === 'a_core') return ['a_crit', 'a_boss', 'a_luck', 'a_scrap', 'a_reroll', 'a_hull'].filter(x => A.rank(x) >= Math.min(3, A.NODES[x].max)).length >= 3;
    return !n.req || A.rank(n.req) >= (n.reqN || 1);
  };
  A.canBuy = k => { const n = A.NODES[k]; return !!n && A.rank(k) < n.max && A.reqMet(k) && A.free() >= A.cost(k); };
  A.buy = k => { if (!A.canBuy(k)) return false; A.data().nodes[k] = A.rank(k) + 1; LL.Save.save(); return true; };
  A.respec = () => { A.data().nodes = {}; LL.Save.save(); };
  const baseBonus2 = M.bonus;
  M.bonus = () => {
    const b = baseBonus2(), rk = A.rank;
    b.crit += 0.03 * rk('a_crit'); b.luck *= 1 + 0.06 * rk('a_luck'); b.scrapMul *= 1 + 0.08 * rk('a_scrap');
    b.freeRerolls += rk('a_reroll'); b.hpMul *= (1 + 0.05 * rk('a_hull')) * (rk('a_core') ? 1.1 : 1);
    if (rk('a_core')) b.dmgMul *= 1.1;
    b.asc = { boss: rk('a_boss') };
    return b;
  };
})(window.LL);

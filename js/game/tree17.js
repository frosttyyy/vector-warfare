// VECTOR WARFARE v1.7 — Foundry Skill Tree rework: tiered nodes on a 9-column grid (3 per branch).
// Tiers: Common = up to 3 ranks (1 pt), Rare = up to 2 ranks (2 pts), Legendary = 1 rank (Doctrines 3 pts, keystones 4 pts),
// Mythic = 1 rank capstone (6 pts). Existing node ids keep their effects (per-rank values raised in tree.js / tree16.js);
// twelve new nodes live here. Saves get a one-time full refund (grants.v17tree).
(function (LL) {
  const G = LL.G, T = LL.Tree, M = LL.Meta, St = LL.Status, U = LL.U;
  const r = id => LL.Save.rank(id);
  const byId = {}; for (const n of LL.SKILLS) byId[n.id] = n;
  const TIER_COST = { common: 1, rare: 2, legendary: 3, mythic: 6 };
  LL.TREE_TIERS = { core: { name: 'Core', col: '#f2b33d' }, common: { name: 'Common', col: '#8e96a0' }, rare: { name: 'Rare', col: '#4f8fe0' }, legendary: { name: 'Legendary', col: '#dcb653' }, mythic: { name: 'Mythic', col: '#e2495c' } };

  // [id, tier, branch, col, row, req, reqAll, name?, desc?] — desc is per rank for multi-rank nodes
  const ADD = {
    b_cal: { name: 'Spotter Optics', desc: '+2% crit chance' },
    b_range: { name: 'Long Barrel', desc: '+4% damage to targets beyond 300px' },
    b_hard: { name: 'Hardened Rounds', desc: '+2% damage, +4% crit damage' },
    b_exec: { name: 'Execution Protocol', desc: '+10% damage to hostiles below 30% Hull' },
    b_myth: { name: 'Sovereign Fire-Control', desc: '+15% damage and +25% crit damage. Every gun in the loadout counts as the Primary for Apex Fire-Control salvos.' },
    r_cap: { name: 'Capacitor Banks', desc: '+4% damage from non-Primary weapons' },
    r_amp: { name: 'Status Amplifier', desc: '+4% damage to hostiles carrying any status' },
    r_coil: { name: 'Coolant Loop', desc: '+3% area, +2% fire rate' },
    r_feed: { name: 'Feedback Loop', desc: 'Kills on hostiles carrying a status refund 0.05s of every weapon cooldown (up to 1s per second)' },
    r_myth: { name: 'Singularity Reactor', desc: '+20% area, +25% status duration and +15% Drone / Field damage.' },
    h_frame: { name: 'Reinforced Frame', desc: '+4% max Hull' },
    h_kin: { name: 'Kinetic Buffer', desc: '+2% damage reduction' },
    h_med: { name: 'Field Medic', desc: 'Regenerate 0.25% max Hull per second' },
    h_last: { name: 'Last Stand', desc: 'Below 35% Hull: +10% damage and 5% less damage taken' },
    h_myth: { name: 'Juggernaut Chassis', desc: '+20% max Hull, +6% damage reduction and +8% damage.' }
  };
  const LAYOUT = [
    // Ballistics (b0)
    ['velo', 'common', 0, 0, 1, ['ignite']], ['shred', 'common', 0, 1, 1, ['ignite']], ['b_cal', 'common', 0, 2, 1, ['ignite']],
    ['lethal', 'rare', 0, 0, 2, ['velo', 'shred', 'b_cal']], ['multi', 'rare', 0, 1, 2, ['velo', 'shred', 'b_cal']], ['b_range', 'common', 0, 2, 2, ['velo', 'shred', 'b_cal']],
    ['d_sustain', 'legendary', 0, 0, 3, ['lethal', 'multi', 'b_range']], ['b_hard', 'common', 0, 1, 3, ['lethal', 'multi', 'b_range']], ['d_heavy', 'legendary', 0, 2, 3, ['lethal', 'multi', 'b_range']],
    ['apex', 'legendary', 0, 1, 4, ['d_sustain', 'd_heavy']],
    ['m_bal', 'rare', 0, 0, 5, ['apex']], ['b_exec', 'rare', 0, 2, 5, ['apex']],
    ['b_myth', 'mythic', 0, 1, 6, ['m_bal', 'b_exec'], true],
    // Reactor (b1)
    ['cool', 'common', 1, 0, 1, ['ignite']], ['radius', 'common', 1, 1, 1, ['ignite']], ['r_cap', 'common', 1, 2, 1, ['ignite']],
    ['potency', 'rare', 1, 0, 2, ['cool', 'radius', 'r_cap']], ['drone', 'rare', 1, 1, 2, ['cool', 'radius', 'r_cap']], ['r_amp', 'common', 1, 2, 2, ['cool', 'radius', 'r_cap']],
    ['d_over', 'legendary', 1, 0, 3, ['potency', 'drone', 'r_amp']], ['r_coil', 'common', 1, 1, 3, ['potency', 'drone', 'r_amp']], ['d_prec', 'legendary', 1, 2, 3, ['potency', 'drone', 'r_amp']],
    ['zpf', 'legendary', 1, 1, 4, ['d_over', 'd_prec']],
    ['m_rea', 'rare', 1, 0, 5, ['zpf']], ['r_feed', 'rare', 1, 2, 5, ['zpf']],
    ['r_myth', 'mythic', 1, 1, 6, ['m_rea', 'r_feed'], true],
    // Hull (b2)
    ['plate', 'common', 2, 0, 1, ['ignite']], ['regen', 'common', 2, 1, 1, ['ignite']], ['h_frame', 'common', 2, 2, 1, ['ignite']],
    ['vector', 'rare', 2, 0, 2, ['plate', 'regen', 'h_frame']], ['magnet', 'rare', 2, 1, 2, ['plate', 'regen', 'h_frame']], ['h_kin', 'common', 2, 2, 2, ['plate', 'regen', 'h_frame']],
    ['d_fort', 'legendary', 2, 0, 3, ['vector', 'magnet', 'h_kin']], ['h_med', 'common', 2, 1, 3, ['vector', 'magnet', 'h_kin']], ['d_intc', 'legendary', 2, 2, 3, ['vector', 'magnet', 'h_kin']],
    ['salvage', 'legendary', 2, 1, 4, ['d_fort', 'd_intc']],
    ['m_hul', 'rare', 2, 0, 5, ['salvage']], ['h_last', 'rare', 2, 2, 5, ['salvage']],
    ['h_myth', 'mythic', 2, 1, 6, ['m_hul', 'h_last'], true]
  ];
  const DESC = { // refreshed per-rank text for existing nodes (values match tree.js / tree16.js)
    velo: '+5% damage, +6% projectile speed', shred: '+7% damage to Commanders, Lieutenants and Elites', lethal: '+3% crit chance, +15% crit damage', multi: '+7% fire rate',
    cool: '+5% weapon cooldown recovery', radius: '+7% area and +5% effect duration', potency: '+15% burn and bleed damage, +8% status duration', drone: '+12% damage from Drone and Field weapons',
    plate: '+15 max Hull, +1.5% damage reduction', regen: '+0.8 shield per second, up to 10% of max Hull', vector: '+6% move speed, −7% dash cooldown', magnet: '+15% pickup radius, +4% XP',
    m_bal: '+4% damage, +1.5% crit chance', m_rea: '+5% area, +6% status duration', m_hul: '+5% max Hull, +0.4 shield per second',
    scrap: '+10% scrap yield', luck: '+8% higher-rarity drop chance', reroll: '−4 reroll cost; rank 3: +1 free reroll', start: 'Start runs +1 level (bonus draft)', logxp: '+6% XP, +4% scrap yield'
  };
  const MAXES = { common: 3, rare: 2, legendary: 1, mythic: 1 };
  const out = [byId.ignite];
  Object.assign(byId.ignite, { tier: 'core', b: 'core', row: 0, c: 1, max: 1, cost: 1 });
  for (const [id, tier, b, c, row, req, all] of LAYOUT) {
    const n = byId[id] || (byId[id] = Object.assign({ id, per: tier === 'common' || tier === 'rare' }, ADD[id]));
    Object.assign(n, { tier, b, c, row, req, max: MAXES[tier], cost: n.key ? 4 : TIER_COST[tier], per: MAXES[tier] > 1 });
    if (all) { n.reqAll = true; n.reqN = 1; } else { n.reqAll = false; delete n.reqN; }
    if (DESC[id]) n.desc = DESC[id];
    if (tier === 'mythic') n.myth = true;
    out.push(n);
  }
  for (const id of ['reroll', 'scrap', 'luck', 'start', 'logxp']) { const n = byId[id]; Object.assign(n, { tier: 'common', max: 3, cost: 1, per: true, desc: DESC[id] }); out.push(n); }
  LL.SKILLS.length = 0; LL.SKILLS.push(...out);
  LL.TREE_GRID = { cols: 9, rows: 7 };

  // one-time refund: node maxes, costs and prerequisites all changed
  const baseMig = T.migrate;
  T.migrate = d => {
    const raw = T.raw && typeof T.raw === 'object' ? T.raw : {};
    if (!d.grants.v17tree) { const had = Object.values(raw).some(v => +v > 0) || Object.keys(d.skills || {}).length > 0; d.grants.v17tree = true; d.skills = {}; d.grants.v17treeNote = had; }
    baseMig(d);
  };

  // ---------------- effects of the new nodes ----------------
  const baseBonus = M.bonus;
  M.bonus = () => {
    const b = baseBonus();
    b.crit += 0.02 * r('b_cal');
    b.dmg += 0.02 * r('b_hard'); b.critMul += 0.04 * r('b_hard');
    b.rate += 0.02 * r('r_coil');
    b.hpMul *= 1 + 0.04 * r('h_frame');
    b.armor += 0.02 * r('h_kin');
    if (r('b_myth')) { b.dmgMul *= 1.15; b.critMul += 0.25; }
    if (r('h_myth')) { b.hpMul *= 1.2; b.armor += 0.06; b.dmgMul *= 1.08; }
    b.t17 = { range: r('b_range'), exec: r('b_exec'), cap: r('r_cap'), amp: r('r_amp'), coil: r('r_coil'), feed: r('r_feed'), rmyth: !!r('r_myth'), bmyth: !!r('b_myth'), med: r('h_med'), last: r('h_last') };
    return b;
  };
  const baseRecalc = G.recalc;
  G.recalc = initial => {
    baseRecalc(initial);
    const t = G.meta && G.meta.t17; if (!t) return;
    G.stats.area *= (1 + 0.03 * t.coil) * (t.rmyth ? 1.2 : 1);
    if (t.rmyth) G.stats.dur *= 1.25;
  };
  const DRONE = new Set(['drone', 'field']);
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    const t = G.meta && G.meta.t17;
    if (t && e && !e.dead && G.state === 'run') {
      const P = G.player, w = G.tpCtx;
      if (t.range && U.dist2(P.x, P.y, e.x, e.y) > 300 * 300) dmg *= 1 + 0.04 * t.range;
      if (t.exec && e.hp < e.max * 0.3) dmg *= 1 + 0.1 * t.exec;
      if (t.cap && w && w !== G.weapons[0]) dmg *= 1 + 0.04 * t.cap;
      if (t.amp && LL.Loadout.statusCount(e) > 0) dmg *= 1 + 0.04 * t.amp;
      if (t.rmyth && w && (LL.WEAPON_FAM[w.id] || []).some(f => DRONE.has(f))) dmg *= 1.15;
      if (t.last && P.hp < P.maxHp * 0.35) dmg *= 1 + 0.1 * t.last;
    }
    return baseHurt(e, dmg, o);
  };
  const baseDmgP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const t = G.meta && G.meta.t17, P = G.player;
    if (t && t.last && P && P.hp < P.maxHp * 0.35) dmg *= 1 - 0.05 * t.last;
    return baseDmgP(dmg, fx, fy, deb);
  };
  const baseKill = LL.Loadout.onKill;
  LL.Loadout.onKill = e => {
    baseKill(e);
    const t = G.meta && G.meta.t17;
    if (t && t.feed && LL.Loadout.statusCount(e) > 0 && (G.feedBudget || 0) > 0) { const k = 0.05 * t.feed; G.feedBudget -= k; for (const w of G.weapons) if (w.cd > 0) w.cd = Math.max(0, w.cd - k); }
  };
  const basePick = G.updatePickups;
  G.updatePickups = dt => {
    basePick(dt);
    const t = G.meta && G.meta.t17, P = G.player; if (!t || !P) return;
    G.feedBudget = Math.min(1, (G.feedBudget || 0) + dt);
    if (t.med && P.hp > 0 && P.hp < P.maxHp && !St.pHas('corroded')) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.0025 * t.med * dt);
  };
  // Sovereign Fire-Control: Apex salvos also trigger from any weapon's 10th volley (counted across the loadout)
  const baseVolley = LL.Loadout.onVolley;
  LL.Loadout.onVolley = w => {
    baseVolley(w);
    const t = G.meta && G.meta.t17, tr = G.meta && G.meta.tree;
    if (!t || !t.bmyth || !tr || !tr.apex || w === G.weapons[0] || G.apexT > 0) return;
    G.apexN2 = (G.apexN2 || 0) + 1; if (G.apexN2 % 10) return;
    G.apexT = 0.3; for (const x of G.weapons) if (x !== w) x.cd = Math.min(x.cd, 0);
  };
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.feedBudget = 1; G.apexN2 = 0; return baseNew(...a); };
})(window.LL);

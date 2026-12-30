// VECTOR WARFARE v1.4 P3 — Foundry Skill Tree: Central Ignition + 3 branches (Ballistics / Reactor / Hull) with keystones,
// plus the Field Logistics strip. Replaces the flat v1.3 LL.SKILLS list; spent points are refunded once on v14 migration.
(function (LL) {
  const G = LL.G, U = LL.U, FX = LL.FX;
  const S = () => LL.Save.data;
  // b: branch (0 Ballistics, 1 Reactor, 2 Hull, 'core', 'log'), c: column inside the branch (0/1, keystones 0.5), row: tier
  // req: node ids, any one of them at rank >= 1 (reqAll: every one at rank >= reqN)
  LL.SKILLS = [
    { id: 'ignite', name: 'Central Ignition', desc: '+3% damage, +10 max Hull. Opens all three branches.', max: 1, cost: 1, b: 'core', row: 0 },
    // ---- I · Ballistics
    { id: 'velo', name: 'Muzzle Velocity', desc: '+4% damage, +5% projectile speed', per: true, max: 5, cost: 1, b: 0, c: 0, row: 1, req: ['ignite'] },
    { id: 'shred', name: 'Armor Shred', desc: '+5% damage to Commanders, Lieutenants and Elites', per: true, max: 4, cost: 1, b: 0, c: 1, row: 1, req: ['ignite'] },
    { id: 'lethal', name: 'Crit Lethality', desc: '+2% crit chance, +10% crit damage', per: true, max: 4, cost: 2, b: 0, c: 0, row: 2, req: ['velo', 'shred'] },
    { id: 'multi', name: 'Multishot Feed', desc: '+5% fire rate', per: true, max: 4, cost: 2, b: 0, c: 1, row: 2, req: ['velo', 'shred'] },
    { id: 'apex', name: 'Apex Fire-Control', desc: 'Every 10th Primary volley triggers a full salvo: every gun fires at once and hits deal +40% damage for 0.3 s.', max: 1, cost: 4, b: 0, c: 0.5, row: 3, req: ['lethal', 'multi'], reqAll: true, reqN: 2, key: true },
    // ---- II · Reactor
    { id: 'cool', name: 'Cooldown Discipline', desc: '+4% weapon cooldown recovery', per: true, max: 4, cost: 1, b: 1, c: 0, row: 1, req: ['ignite'] },
    { id: 'radius', name: 'Field Radius', desc: '+6% area and +4% effect duration', per: true, max: 4, cost: 1, b: 1, c: 1, row: 1, req: ['ignite'] },
    { id: 'potency', name: 'Status Potency', desc: '+10% burn and bleed damage, +6% status duration', per: true, max: 4, cost: 2, b: 1, c: 0, row: 2, req: ['cool', 'radius'] },
    { id: 'drone', name: 'Drone Overclock', desc: '+8% damage from Drone and Field weapons', per: true, max: 4, cost: 2, b: 1, c: 1, row: 2, req: ['cool', 'radius'] },
    { id: 'zpf', name: 'Zero-Point Feedback', desc: 'Any status you inflict refunds 0.06 s of weapon and skill cooldowns (up to 1.5 s refunded per second).', max: 1, cost: 4, b: 1, c: 0.5, row: 3, req: ['potency', 'drone'], reqAll: true, reqN: 2, key: true },
    // ---- III · Hull
    { id: 'plate', name: 'Ablative Plating', desc: '+12 max Hull, +1% damage reduction', per: true, max: 5, cost: 1, b: 2, c: 0, row: 1, req: ['ignite'] },
    { id: 'regen', name: 'Shield Regen', desc: '+0.6 shield per second, up to 10% of max Hull', per: true, max: 4, cost: 1, b: 2, c: 1, row: 1, req: ['ignite'] },
    { id: 'vector', name: 'Thruster Vectoring', desc: '+4.5% move speed, -5% dash cooldown', per: true, max: 4, cost: 2, b: 2, c: 0, row: 2, req: ['plate', 'regen'] },
    { id: 'magnet', name: 'XP Magnet', desc: '+12% pickup radius, +3% XP', per: true, max: 4, cost: 2, b: 2, c: 1, row: 2, req: ['plate', 'regen'] },
    { id: 'salvage', name: 'Tactical Salvage Protocol', desc: '+25% Scrap and Weapon Designs. XP you collect also charges an overcharge shield (25% of its value, up to 25% of max Hull).', max: 1, cost: 4, b: 2, c: 0.5, row: 3, req: ['vector', 'magnet'], reqAll: true, reqN: 2, key: true },
    // ---- Field Logistics (kept from v1.3; need Central Ignition)
    { id: 'reroll', name: 'Draft Broker', desc: '-4 reroll cost; rank 3: +1 free reroll', per: true, max: 3, cost: 1, b: 'log', req: ['ignite'] },
    { id: 'scrap', name: 'Salvage Rights', desc: '+8% scrap yield', per: true, max: 5, cost: 1, b: 'log', req: ['ignite'] },
    { id: 'luck', name: 'Quartermaster Ties', desc: '+6% higher-rarity drop chance', per: true, max: 5, cost: 1, b: 'log', req: ['ignite'] },
    { id: 'start', name: 'Field Briefing', desc: 'Start runs +1 level (bonus draft)', per: true, max: 3, cost: 1, b: 'log', req: ['ignite'] },
    { id: 'logxp', name: 'After-Action Report', desc: '+6% XP, +4% scrap yield', per: true, max: 3, cost: 1, b: 'log', req: ['ignite'] } // v2.7.0: applied in tree20.js T.agg
  ];
  LL.TREE_BRANCHES = [
    { name: 'Ballistics', num: 'I', key: 'apex', col: '#f2b33d' },
    { name: 'Reactor', num: 'II', key: 'zpf', col: '#e8a23a' },
    { name: 'Hull', num: 'III', key: 'salvage', col: '#d9a227' }
  ];

  const T = LL.Tree = {};
  const node = id => LL.SKILLS.find(n => n.id === id);
  const r = id => LL.Save.rank(id);
  T.node = node;
  T.cost = n => (n && n.cost) || 1;
  T.reqMet = (n, sk) => {
    const rk = id => sk ? (sk[id] || 0) : r(id);
    if (!n.req) return true;
    return n.reqAll ? n.req.every(id => rk(id) >= (n.reqN || 1)) : n.req.some(id => rk(id) >= 1);
  };
  T.reqText = n => !n.req ? '' : n.reqAll ? 'Requires ' + n.req.map(id => node(id).name + ' ' + (n.reqN || 1)).join(' + ') : 'Requires ' + n.req.map(id => node(id).name).join(' or ');
  T.spentOf = sk => LL.SKILLS.reduce((a, n) => a + (sk[n.id] || 0) * T.cost(n), 0);
  // a node can be refunded only if no invested node still depends on it (used by the validator and future single refunds)
  T.valid = sk => {
    for (const n of LL.SKILLS) if ((sk[n.id] || 0) > 0 && !T.reqMet(n, sk)) return false;
    return true;
  };

  // ---------- Save hooks ----------
  LL.Save.perkSpent = () => T.spentOf(S().skills);
  LL.Meta.canRank = id => { const n = node(id); return !!n && r(id) < n.max && T.reqMet(n) && LL.Save.perkSpent() + T.cost(n) <= LL.Save.perkTotal(); };
  LL.Meta.rankUp = id => { if (!LL.Meta.canRank(id)) return false; S().skills[id] = r(id) + 1; LL.Save.save(); if (node(id).key) LL.Audio.play('keystone'); return true; };
  // v12 -> v14: refund every point once (old flat tree ids no longer exist), then keep the tree valid on every load
  T.migrate = d => {
    if (!d.grants.v14tree) { const raw = T.raw && typeof T.raw === 'object' ? T.raw : {}; d.skills = {}; d.grants.v14tree = true; d.grants.v14treeNote = Object.values(raw).some(v => +v > 0); }
    T.raw = null;
    const sk = d.skills || {};
    if (!T.valid(sk) || T.spentOf(sk) > LL.Save.LV.points(d.account)) d.skills = {};
  };

  // ---------- Stat effects ----------
  const baseBonus = LL.Meta.bonus;
  LL.Meta.bonus = () => {
    const b = baseBonus();
    // v1.3 formula read old ids; recompute the tree part on top of a clean base (dmg/crit/hp/armor/dashcd/pickup ids no longer exist, so they read 0)
    b.dmg += 0.03 * r('ignite') + 0.05 * r('velo'); // v1.7 per-rank values raised (ranks capped at 3 / 2 / 1 by node tier)
    b.hp += 10 * r('ignite') + 15 * r('plate');
    b.armor += 0.015 * r('plate');
    b.crit += 0.03 * r('lethal'); b.critMul += 0.15 * r('lethal');
    b.rate += 0.07 * r('multi');
    b.cdr += 0.05 * r('cool');
    b.move += 0.06 * r('vector'); b.dashcd += 0.07 * r('vector');
    b.pickup += 0.05 * r('magnet'); b.scrapMul *= 1 + 0.02 * r('scrap'); b.luck *= 1 + 0.02 * r('luck'); // base bonus already adds 0.10/rank for the kept 'magnet' id
    if (r('salvage')) b.scrapMul *= 1.25;
    b.tree = { velo: r('velo'), shred: r('shred'), radius: r('radius'), potency: r('potency'), drone: r('drone'), regen: r('regen'), magnet: r('magnet'), apex: !!r('apex'), zpf: !!r('zpf'), salvage: !!r('salvage') };
    return b;
  };
  const baseRecalc = G.recalc;
  G.recalc = initial => {
    baseRecalc(initial);
    const t = G.meta && G.meta.tree; if (!t) return;
    G.stats.projSpd *= 1 + 0.06 * t.velo;
    G.stats.area *= 1 + 0.07 * t.radius;
    G.stats.dur *= (1 + 0.05 * t.radius) * (1 + 0.08 * t.potency);
    G.stats.burnMul = (G.stats.burnMul || 1) * (1 + 0.15 * t.potency);
    G.stats.xpMul *= 1 + 0.04 * t.magnet;
  };
  // Armor Shred / Drone Overclock / Apex overdrive window
  const DRONE = new Set(['drone', 'field']);
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    const t = G.meta && G.meta.tree;
    if (t && e && !e.dead) {
      if (t.shred && (e.boss || e.elite || (e.affix && e.affix.length))) dmg *= 1 + 0.07 * t.shred;
      if (t.drone && G.tpCtx && (LL.WEAPON_FAM[G.tpCtx.id] || []).some(f => DRONE.has(f))) dmg *= 1 + 0.12 * t.drone;
      if (G.apexT > 0) dmg *= 1.4;
    }
    return baseHurt(e, dmg, o);
  };
  // bleed scales with Status Potency too (bleed ticks read G.stats.dmg; scale via a temporary multiplier around St.update)
  const St = LL.Status, baseStUpd = St.update;
  St.update = (e, dt) => {
    const t = G.meta && G.meta.tree;
    if (!t || !t.potency || !St.has(e, 'bleed')) return baseStUpd(e, dt);
    const d0 = G.stats.dmg; G.stats.dmg = d0 * (1 + 0.15 * t.potency);
    try { baseStUpd(e, dt); } finally { G.stats.dmg = d0; }
  };
  // Status duration (Status Potency) + Zero-Point Feedback refunds
  const baseApply = St.apply;
  St.apply = (e, kind, dur, n) => {
    const t = G.meta && G.meta.tree;
    if (!e || e.dead) return baseApply(e, kind, dur, n);
    if (t && t.potency) dur *= 1 + 0.08 * t.potency;
    baseApply(e, kind, dur, n);
    if (t && t.zpf && G.state === 'run' && G.zpfBudget >= 0.06) {
      G.zpfBudget -= 0.06;
      for (const w of G.weapons) if (w.cd > 0) w.cd = Math.max(0, w.cd - 0.06);
      for (const s of LL.Skills.slots) if (s.cd > 0) s.cd = Math.max(0, s.cd - 0.06);
    }
  };
  // Apex Fire-Control: every 10th Primary volley → all guns fire now, +40% damage for 0.3 s
  const baseVolley = LL.Loadout.onVolley;
  LL.Loadout.onVolley = w => {
    baseVolley(w);
    const t = G.meta && G.meta.tree;
    if (!t || !t.apex || w !== G.weapons[0] || G.apexT > 0) return;
    G.apexN = (G.apexN || 0) + 1;
    if (G.apexN % 10) return;
    G.apexT = 0.3;
    for (const x of G.weapons) if (x !== w) x.cd = Math.min(x.cd, 0);
    const P = G.player; FX.ring(P.x, P.y, '#f2b33d', P.r, 120, 0.3, 4); LL.Audio.play('keystone');
  };
  // Shield Regen, Tactical Salvage overcharge, budgets (per frame via updatePickups)
  const basePick = G.updatePickups;
  G.updatePickups = dt => {
    const P = G.player, t = G.meta && G.meta.tree;
    const xp0 = P.xp, l0 = P.lvl;
    basePick(dt);
    if (!t) return;
    G.apexT = Math.max(0, (G.apexT || 0) - dt);
    G.zpfBudget = Math.min(1.5, (G.zpfBudget || 0) + 1.5 * dt);
    if (LL.Status.pHas('corroded')) return;
    if (t.regen) { const cap = P.maxHp * 0.1; if (P.shield < cap) P.shield = Math.min(cap, P.shield + 0.8 * t.regen * dt); }
    if (t.salvage) {
      let gain = P.xp - xp0; for (let l = l0; l < P.lvl; l++) gain += G.xpNeed(l);
      const cap = P.maxHp * 0.25; if (gain > 0 && P.shield < cap) P.shield = Math.min(cap, P.shield + 0.25 * gain);
    }
  };
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.apexT = 0; G.apexN = 0; G.zpfBudget = 1.5; return baseNew(...a); };
  // Tactical Salvage: +25% Weapon Designs from commanders
  const baseBoss = G.onBossKilled;
  G.onBossKilled = e => {
    const sv = S(), d0 = sv.account.designs;
    baseBoss(e);
    if (G.meta && G.meta.tree && G.meta.tree.salvage) { const add = Math.round((sv.account.designs - d0) * 0.25); if (add > 0) sv.account.designs += add; }
  };
})(window.LL);

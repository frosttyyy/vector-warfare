// VECTOR WARFARE v1.8 Tier 4 — skill tree pass: six Legendary nodes on the open row-4 slots (two per branch), stronger
// Mythic capstones, Field wording (Orbit Drone retired), and Command Ranks: an uncapped long-term track fed by every point
// of account XP, spent on six stat lines with rising costs. Loads after arms18.js; UI in ui10.js.
(function (LL) {
  const G = LL.G, M = LL.Meta, U = LL.U, L = LL.Loadout, S = () => LL.Save.data;
  const r = id => (LL.Save.data ? LL.Save.rank(id) : 0);
  const T18 = LL.T18 = {};
  const byId = {}; for (const n of LL.SKILLS) byId[n.id] = n;

  // ---- wording: no drones left in the draft pool ----
  if (byId.drone) Object.assign(byId.drone, { name: 'Field Emitter Overclock', desc: '+12% damage from Field weapons (Stray Current, Cold Snap, Stand Clear)' });
  if (byId.d_prec) byId.d_prec.desc = '+10% weapon cooldown recovery, +10% Field weapon damage, but −10% area';
  if (byId.r_myth) byId.r_myth.desc = '+20% area, +25% status duration, +15% Field weapon damage and +10% damage.';
  if (byId.b_myth) byId.b_myth.desc = '+25% damage and +35% crit damage. Every gun in the loadout counts as the Primary for Apex Fire-Control salvos.';
  if (byId.h_myth) byId.h_myth.desc = '+25% max Hull, +8% damage reduction and +12% damage.';

  // ---- six Legendary nodes (row 4, columns 0 and 2 of each branch; 3 pts; need the branch's row-3 centre node) ----
  const NEW = [
    ['b_pen', 0, 0, 'b_hard', 'Penetrator Cores', '+15% damage to Commanders, Lieutenants and Elites, +10% crit damage.'],
    ['b_over', 0, 2, 'b_hard', 'Overkill Transfer', '35% of the damage that overkills a hostile carries to the nearest hostile within 300px.'],
    ['r_casc', 1, 0, 'r_coil', 'Cascade Fuse', '+6% damage per different status on the target (max +24%).'],
    ['r_link', 1, 2, 'r_coil', 'Secondary Linkage', '+20% Secondary weapon damage and +8% fire rate for every non-Primary weapon.'],
    ['h_refl', 2, 0, 'h_med', 'Bulkhead Reflex', 'After a hit, take 25% less damage for 1.5s (6s cooldown).'],
    ['h_adr', 2, 2, 'h_med', 'Adrenal Surge', 'Kills while you are below 50% Hull restore 0.5% Max Hull.']
  ];
  const logStart = LL.SKILLS.findIndex(n => n.b === 'log');
  const add = NEW.map(([id, b, c, req, name, desc]) => (byId[id] = { id, name, desc, tier: 'legendary', b, c, row: 4, req: [req], reqAll: false, max: 1, cost: 3, per: false, t18: true }));
  LL.SKILLS.splice(logStart < 0 ? LL.SKILLS.length : logStart, 0, ...add);

  const baseBonus = M.bonus;
  M.bonus = () => {
    const b = baseBonus();
    if (r('b_myth')) { b.dmgMul *= 1.25 / 1.15; b.critMul += 0.1; }
    if (r('r_myth')) b.dmgMul *= 1.1;
    if (r('h_myth')) { b.hpMul *= 1.25 / 1.2; b.armor += 0.02; b.dmgMul *= 1.12 / 1.08; }
    if (r('b_pen')) b.critMul += 0.1;
    // Command Ranks. Every 10 ranks in one track is a milestone (v2.7.0)
    const c = T18.ranks(), m = k => Math.floor(c[k] / T18.STEP);
    b.dmg += 0.05 * m('fire'); b.rate += 0.03 * m('cadence'); b.critMul += 0.1 * m('lethal'); b.hpMul *= 1 + 0.05 * m('bulwark'); b.pickup += 0.02 * c.mobility + 0.05 * m('mobility'); b.scrapMul *= 1 + 0.05 * m('fortune');
    b.dmg += 0.02 * c.fire; b.rate += 0.015 * c.cadence; b.crit += 0.01 * Math.min(30, c.lethal); b.critMul += 0.03 * c.lethal;
    b.hpMul *= 1 + 0.03 * c.bulwark; b.armor += Math.min(0.15, 0.003 * c.bulwark); b.move += Math.min(0.45, 0.0225 * c.mobility); b.dashcd += Math.min(0.3, 0.01 * c.mobility);
    b.scrapMul *= 1 + 0.02 * c.fortune; b.luck *= 1 + 0.01 * c.fortune;
    return b;
  };
  const baseHurt = G.hurtEnemy;
  let ovDepth = 0;
  G.hurtEnemy = (e, dmg, o = {}) => {
    if (!e || e.dead || G.state !== 'run') return baseHurt(e, dmg, o);
    const w = G.tpCtx;
    if (r('b_pen') && (e.boss || e.elite || e.lieutenant)) dmg *= 1.15;
    if (r('r_casc')) { const n = Math.min(4, L.statusCount ? L.statusCount(e) : 0); dmg *= 1 + 0.06 * n; }
    if (r('r_link') && w && w.secondary) dmg *= 1.2;
    const hp0 = e.hp, res = baseHurt(e, dmg, o);
    if (r('b_over') && !ovDepth && e.dead && !e.boss && dmg > hp0 && hp0 > 0) {
      const over = (dmg - hp0) * 0.35; let best = null, bd = 300 * 300;
      for (const q of G.enemies) { if (q === e || q.dead || q.attached) continue; const d2 = U.dist2(q.x, q.y, e.x, e.y); if (d2 < bd) { bd = d2; best = q; } }
      if (best && over > 0) { ovDepth++; try { LL.FX.arc(e.x, e.y, best.x, best.y, '#ffb04a', 0.12, 5); baseHurt(best, over, { kind: 'overkill' }); } finally { ovDepth--; } }
    }
    return res;
  };
  const baseFR = G.fireRateMul;
  G.fireRateMul = () => { let m = baseFR(); if (r('r_link') && G.tpCtx && G.tpCtx !== G.weapons[0]) m = Math.min(LL.RATE_CAP, m * 1.08); return m; };
  const baseDmgP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    if (r('h_refl') && G.reflT > G.time) dmg *= 0.75;
    const P = G.player, h0 = P ? P.hp : 0, res = baseDmgP(dmg, fx, fy, deb);
    if (r('h_refl') && P && P.hp < h0 && !(G.reflCd > G.time)) { G.reflT = G.time + 1.5; G.reflCd = G.time + 6; }
    return res;
  };
  const baseKill = L.onKill;
  L.onKill = (e, ...a) => { baseKill(e, ...a); const P = G.player; if (r('h_adr') && P && P.hp < P.maxHp * 0.5) G.heal(P.maxHp * 0.005); };

  // =====================================================================================================
  // Command Ranks: account.cmd = { xp, ranks:{fire, cadence, lethal, bulwark, mobility, fortune} }. All account XP from runs
  // also fills Command XP; a rank costs 2,500 × 1.09^(ranks owned) XP, so the track keeps going for weeks.
  // =====================================================================================================
  T18.STEP = 10;
  T18.TRACKS = {
    fire: { name: 'Firepower', desc: '+2% damage', mile: '+5% damage', col: '#ff8a3d', now: (r, m) => '+' + (2 * r + 5 * m) + '% damage' },
    cadence: { name: 'Cadence', desc: '+1.5% fire rate', mile: '+3% fire rate', col: '#f2c14e', now: (r, m) => '+' + +(1.5 * r + 3 * m).toFixed(1) + '% fire rate' },
    lethal: { name: 'Lethality', desc: '+1% crit chance (first 30 ranks), +3% crit damage', mile: '+10% crit damage', col: '#e8483a', now: (r, m) => '+' + Math.min(30, r) + '% crit chance, +' + (3 * r + 10 * m) + '% crit damage' },
    bulwark: { name: 'Bulwark', desc: '+3% Max Hull, +0.3% damage reduction (up to 15%)', mile: '+5% Max Hull', col: '#9aa39d', now: (r, m) => '+' + Math.round(((1 + 0.03 * r) * (1 + 0.05 * m) - 1) * 100) + '% Max Hull, +' + +Math.min(15, 0.3 * r).toFixed(1) + '% damage reduction' },
    mobility: { name: 'Mobility', desc: '+2.25% move speed (up to 45%), −1% dash cooldown (up to 30%), +2% pickup radius', mile: '+5% pickup radius', col: '#8fd6d8', now: (r, m) => '+' + +Math.min(45, 2.25 * r).toFixed(1) + '% move speed, −' + Math.min(30, r) + '% dash cooldown, +' + (2 * r + 5 * m) + '% pickup' },
    fortune: { name: 'Fortune', desc: '+2% Scrap, +1% drop quality', mile: '+5% Scrap', col: '#9fd0a0', now: (r, m) => '+' + Math.round(((1 + 0.02 * r) * (1 + 0.05 * m) - 1) * 100) + '% Scrap, +' + r + '% drop quality' }
  };
  T18.data = () => { const a = S().account; if (!a.cmd) a.cmd = { xp: 0, ranks: {} }; return a.cmd; };
  T18.ranks = () => { const out = {}; const d = LL.Save.data ? T18.data().ranks : {}; for (const k in T18.TRACKS) out[k] = d[k] | 0; return out; };
  T18.total = () => Object.values(T18.ranks()).reduce((a, b) => a + b, 0);
  T18.cost = () => Math.round(2500 * Math.pow(1.09, T18.total()));
  T18.buy = k => { const d = T18.data(), c = T18.cost(); if (!T18.TRACKS[k] || d.xp < c) return false; d.xp -= c; d.ranks[k] = (d.ranks[k] | 0) + 1; LL.Save.save(); return true; };
  T18.buyTo = k => { let n = 0; const goal = (Math.floor(T18.ranks()[k] / T18.STEP) + 1) * T18.STEP; while (T18.ranks()[k] < goal && T18.buy(k)) n++; return n; }; // up to the next milestone
  T18.respec = () => { const d = T18.data(); let n = T18.total(), refund = 0; while (n > 0) { n--; refund += Math.round(2500 * Math.pow(1.09, n)); } d.xp += refund; d.ranks = {}; LL.Save.save(); return refund; };
  const totXp = a => { let t = a.xp || 0; for (let l = 1; l < (a.level || 1); l++) t += LL.Save.acctXpNeed(l); return t; };
  const baseEnd = G.endRun;
  G.endRun = (...a) => {
    const acc = S().account, before = totXp(acc);
    const res = baseEnd(...a);
    const gain = Math.max(0, totXp(S().account) - before);
    if (gain) { T18.data().xp += gain; G.cmdGain = gain; LL.Save.save(); }
    return res;
  };
  T18.sanitize = d => {
    const c = d.account.cmd && typeof d.account.cmd === 'object' ? d.account.cmd : {};
    const ranks = {}; for (const k in T18.TRACKS) { const v = Math.floor(+((c.ranks || {})[k]) || 0); if (v > 0) ranks[k] = Math.min(500, v); }
    d.account.cmd = { xp: Math.max(0, Math.floor(+c.xp || 0)), ranks };
  };
})(window.LL);

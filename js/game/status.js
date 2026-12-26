// LAST LIGHT v0.3.4 — enemy status effects (Gravitized I/II, Ruptured, Corroded, Bleeding, Shocked; Scorched = burn, Chilled/Frozen = chillT/frozenT)
// and Operator debuffs (Chilled, Jammed, Corroded) with dash / Med-Pack cleanse.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G;
  const St = LL.Status = {};
  // per-kind tuning. take = extra damage taken (per stack where stacking), slow = move multiplier
  St.DEF = {
    grav: { name: 'Gravitized', color: '#d9a227' },          // lvl 1: ×0.7 move, -10% max HP · lvl 2: ×0.5 move, -25% max HP total
    rupture: { name: 'Ruptured', color: '#e8483a', max: 5, take: 0.06 },
    corrode: { name: 'Corroded', color: '#b9e86a', take: 0.2 },
    bleed: { name: 'Bleeding', color: '#c8323a', max: 8 },
    shock: { name: 'Shocked', color: '#8fd6d8', take: 0.12 }
  };
  const GRAV_CUT = [0, 0.1, 0.25], GRAV_SLOW = [1, 0.7, 0.5];

  // apply(e, kind, dur, n): n = stacks to add (rupture/bleed) or level (grav)
  St.apply = (e, kind, dur, n = 1) => {
    if (!e || e.dead) return;
    if (kind === 'burn' || kind === 'scorch') { e.burnT = Math.max(e.burnT || 0, dur); e.burn = Math.max(e.burn || 0, (5 + G.wave * 0.8) * G.stats.dmg * n * (G.stats.burnMul || 1)); return; }
    if (kind === 'chill') { e.chillT = Math.max(e.chillT || 0, dur); return; }
    if (kind === 'freeze') { if (!e.boss) e.frozenT = Math.max(e.frozenT || 0, dur); return; }
    const fx = e.fx || (e.fx = {}), cur = fx[kind] || (fx[kind] = { t: 0, n: 0 });
    cur.t = Math.max(cur.t, dur);
    if (kind === 'grav') {
      const lvl = Math.max(cur.n, Math.min(2, n));
      const cut = GRAV_CUT[lvl] * (e.boss ? 0.4 : 1), prev = e.gravCut || 0;
      if (cut > prev) { const base = e.max / (1 - prev); e.max = base * (1 - cut); e.hp = Math.min(e.hp, e.max); e.gravCut = cut; } // Max HP reduction (bosses at 40%)
      cur.n = lvl;
    } else if (St.DEF[kind] && St.DEF[kind].max) cur.n = Math.min(St.DEF[kind].max, cur.n + n);
    else cur.n = 1;
  };
  St.has = (e, kind) => !!(e.fx && e.fx[kind] && e.fx[kind].t > 0);
  St.stacks = (e, kind) => St.has(e, kind) ? e.fx[kind].n : 0;
  St.clear = (e, kind) => { if (e.fx && e.fx[kind]) e.fx[kind].t = 0; };
  // extra damage taken from statuses
  St.takenMul = e => {
    if (!e.fx) return 1;
    let m = 1;
    if (St.has(e, 'rupture')) m += St.DEF.rupture.take * e.fx.rupture.n;
    if (St.has(e, 'corrode')) m += St.DEF.corrode.take;
    if (St.has(e, 'shock')) m += St.DEF.shock.take;
    return m;
  };
  St.slowMul = e => St.has(e, 'grav') ? GRAV_SLOW[e.fx.grav.n] * (e.boss ? 1.3 : 1) : 1;
  // timers + bleed damage over time (called from Enemies.update)
  // v2.0.6: every damage-over-time tick removes Hull here, so the damage report, the tier list and boss damage can count it.
  // e.dotBy[kind] is the damage-log key of the weapon or skill that applied it (stamped in report206.js).
  G.dotHit = (e, d, kind) => { const h0 = Math.max(0, e.hp); e.hp -= d; const r = Math.min(d, h0); if (r > 0 && G.onDot) G.onDot(e, r, (e.dotBy && e.dotBy[kind]) || 'dot'); };
  St.update = (e, dt) => {
    if (!e.fx) return;
    for (const k in e.fx) { const s = e.fx[k]; if (s.t > 0) { s.t -= dt; if (s.t <= 0) s.n = 0; } }
    if (St.has(e, 'bleed')) {
      const dps = (4 + G.wave * 0.6) * G.stats.dmg * e.fx.bleed.n;
      G.dotHit(e, dps * dt, 'bleed'); e.bleedAcc = (e.bleedAcc || 0) + dps * dt; e.bleedNumT = (e.bleedNumT || 0) - dt;
      if (e.bleedNumT <= 0) { e.bleedNumT = 0.5; if (LL.Save.data.settings.damageNumbers) FX.num(e.x, e.y - e.r, e.bleedAcc, 'bleed', e); e.bleedAcc = 0; }
      if (Math.random() < dt * 6 * e.fx.bleed.n / 4) FX.add({ x: e.x + U.rand(-e.r, e.r) * 0.5, y: e.y, vx: U.rand(-20, 20), vy: 50, life: 0.4, max: 0.4, size: 2, color: '#8a1c22', drag: 2, kind: 'smoke' });
    }
  };

  // ---- Operator debuffs ----
  St.PDEF = {
    chilled: { name: 'Chilled', color: '#c9ddd2', desc: '-30% move speed, -25% dash distance' },
    jammed: { name: 'Jammed', color: '#8fd6d8', desc: '-35% weapon cooldown recovery' },
    corroded: { name: 'Corroded', color: '#b9e86a', desc: '+20% damage taken, no shield gain' }
  };
  St.pApply = (kind, dur) => {
    if (LL.Loadout && LL.Loadout.blockDebuff(kind)) return; // Titan-Cleaver: Jammed immunity
    const P = G.player; if (!P || P.dashT > 0) return;
    const d = P.deb || (P.deb = {});
    if (!(d[kind] > 0)) LL.Audio.play('debuff');
    dur *= LL.Loadout ? LL.Loadout.debuffMul() : 1; // Glacial Ward Charm
    d[kind] = Math.max(d[kind] || 0, dur); P.debMax = P.debMax || {}; P.debMax[kind] = Math.max(P.debMax[kind] || 0, d[kind]);
  };
  St.pHas = kind => !!(G.player && G.player.deb && G.player.deb[kind] > 0);
  St.pCleanse = why => {
    const P = G.player; if (!P || !P.deb) return;
    let any = false; for (const k in P.deb) if (P.deb[k] > 0) { P.deb[k] = 0; any = true; }
    if (any) { FX.ring(P.x, P.y, '#fff0c0', P.r, P.r * 3.5, 0.3, 3); if (why) LL.UI.toast('Debuffs cleansed (' + why + ')'); }
  };
  St.pUpdate = dt => {
    const P = G.player; if (!P.deb) return;
    for (const k in P.deb) if (P.deb[k] > 0) { P.deb[k] -= dt; if (P.deb[k] <= 0) { P.deb[k] = 0; if (P.debMax) P.debMax[k] = 0; } }
  };
})(window.LL);

// VECTOR WARFARE v1.0 — S-Grade weapons (equip-only primaries): Void-Core Singularity Launcher / Abyssal Event Horizon,
// Twin-Helix Arc Glaive / Valkyrie Saw-Array, Chrono-Rift Splitter / Omega Bifurcation Beam, Dreadnought Siege Mortar / Cataclysm Orbital Battery.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G, Wp = LL.Weapons, St = LL.Status;
  const play = n => LL.Audio.play(n);
  const hurtIn = (x, y, r, dmg, o) => { for (const e of G.query(x, y, r)) if (!e.dead && U.dist2(x, y, e.x, e.y) < (r + e.r) ** 2) G.hurtEnemy(e, dmg, o); };

  // ---------- Void-Core: implosion spheres (reuse base well physics) + shield bubble ----------
  Wp.custom.voidcore = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    for (let i = 0; i < s.n; i++) {
      const t = G.findTarget(P.x, P.y, range), a = ang + (i - (s.n - 1) / 2) * 0.5, dist = t ? Math.min(range, U.dist(P.x, P.y, t.x, t.y)) : range * 0.6;
      G.wells.push({ vc: true, abyss: w.evo, x: P.x, y: P.y, sx: P.x, sy: P.y, tx: P.x + Math.cos(a) * dist, ty: P.y + Math.sin(a) * dist, t: 0, fly: dist / (s.speed * G.stats.projSpd), state: 'fly',
        pullR: s.r * G.stats.area, pullT: (w.evo ? 1.8 : 1.3) * G.stats.dur, dmg: s.dmg * G.stats.dmg, evo: w.evo, arcs: w.evo ? 4 : 0, arcDmg: s.dmg * 0.4 * G.stats.dmg, color: w.evo ? '#ffb347' : '#e0a04a', crit: G.rollCrit(), tick: 0 });
    }
    play('horizon');
  };
  function voidBubble(dt) { // shield bubble while standing inside a Void-Core horizon
    const P = G.player; let inside = 0;
    for (const wl of G.wells) if (wl.vc && wl.state !== 'fly' && U.dist2(P.x, P.y, wl.x, wl.y) < wl.pullR * wl.pullR) inside = Math.max(inside, wl.abyss ? 2 : 1);
    if (inside && !LL.Status.pHas('corroded')) P.shield = Math.min(P.maxHp * 0.3, (P.shield || 0) + P.maxHp * 0.05 * inside * dt);
  }

  // ---------- Twin-Helix Arc Glaive / Valkyrie Saw-Array ----------
  function crescent(x, y, a, sp, dmg, life, col, ret) {
    const s = Wp.mkShot(x, y, a, sp, dmg, life, 22, 99, col, 'crescent', G.rollCrit());
    s.src = 'glaive'; s.ret = ret; s.life0 = life; s.evo = !!ret; G.shots.push(s); return s;
  }
  Wp.custom.glaive = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    const sp = s.speed * G.stats.projSpd, life = range / sp, dmg = s.dmg * G.stats.dmg;
    if (!w.evo) {
      w.flip = !w.flip; const base = w.flip ? ang : ang + Math.PI; // forward crescent, then reverse slash
      for (let i = 0; i < s.n; i++) crescent(P.x, P.y, base + (i - (s.n - 1) / 2) * 0.28, sp, dmg, life * (w.flip ? 1 : 0.6), s.color, false);
      FX.cone(P.x, P.y, base, 0.8, s.color, 6, 1); play('saw');
    } else {
      for (let i = 0; i < s.n; i++) crescent(P.x, P.y, ang + (i - (s.n - 1) / 2) * 0.32, sp, dmg, life * 2, s.color, true);
      FX.ring(P.x, P.y, s.color, P.r, 70, 0.25, 3); play('saw');
    }
  };
  function updateCrescents(dt) { // boomerang return for Valkyrie saws
    const P = G.player;
    for (const s of G.shots) {
      if (s.kind !== 'crescent' || !s.ret) continue;
      if (s.life < s.life0 * 0.5) { const dx = P.x - s.x, dy = P.y - s.y, d = Math.hypot(dx, dy) || 1, v = Math.hypot(s.vx, s.vy); s.vx += (dx / d * v - s.vx) * Math.min(1, dt * 6); s.vy += (dy / d * v - s.vy) * Math.min(1, dt * 6); if (d < 30) s.life = 0; if (!s.returned) { s.returned = true; s.hit && s.hit.clear && s.hit.clear(); } }
    }
  }

  // ---------- Chrono-Rift Splitter / Omega Bifurcation Beam ----------
  Wp.custom.chrono = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    w.beat = (w.beat || 0) + 1;
    if (w.evo) { // hitscan bifurcating rift beam
      Wp.prism(Object.assign({}, s, { dmg: s.dmg }), ang, range, P.x, P.y);
      if (w.beat % 3 === 0) { const t = G.findTarget(P.x, P.y, range); if (t) G.rifts.push({ x: t.x, y: t.y, t: 0, T: 0.45, r: 110 * G.stats.area, dmg: s.dmg * 1.6 * G.stats.dmg }); }
      play('prism'); return;
    }
    if (w.beat % 2) { // kinetic lances
      for (let i = 0; i < s.n; i++) { const sh = Wp.mkShot(P.x, P.y, ang + (i - (s.n - 1) / 2) * 0.06, s.speed * G.stats.projSpd, s.dmg * G.stats.dmg, range / s.speed, 4.5, 99, s.color, 'rail', G.rollCrit()); sh.src = 'pulse'; G.shots.push(sh); }
      FX.cone(P.x, P.y, ang, 0.25, s.color, 6, 1.6); play('railstorm');
    } else { // delayed void-shatter at the target
      const t = G.findTarget(P.x, P.y, range), x = t ? t.x : P.x + Math.cos(ang) * 260, y = t ? t.y : P.y + Math.sin(ang) * 260;
      G.rifts.push({ x, y, t: 0, T: 0.4, r: (s.n > 1 ? 105 : 85) * G.stats.area, dmg: s.dmg * 1.3 * G.stats.dmg }); play('gravitize');
    }
  };
  function updateRifts(dt) {
    for (let i = G.rifts.length - 1; i >= 0; i--) {
      const r = G.rifts[i]; r.t += dt; G.tpCtx = r.tp || null; // v1.4 Tech-Part attribution
      if (r.t >= r.T) {
        hurtIn(r.x, r.y, r.r, r.dmg, { kind: 'evo', status: ['grav', 3, 1] });
        FX.ring(r.x, r.y, '#c8d6ff', 8, r.r * 1.4, 0.35, 5); FX.burst(r.x, r.y, '#c8d6ff', 16, 1.6, 0.4, 2); play('detonate');
        G.rifts.splice(i, 1);
      }
    }
  }

  // ---------- Dreadnought Siege Mortar / Cataclysm Orbital Battery ----------
  Wp.custom.mortar = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    const t = G.findTarget(P.x, P.y, range), tx = t ? t.x : P.x + Math.cos(ang) * 320, ty = t ? t.y : P.y + Math.sin(ang) * 320;
    const a = Math.atan2(ty - P.y, tx - P.x);
    for (let i = 0; i < s.n; i++) {
      const off = (i - (s.n - 1) / 2) * (w.evo ? 70 : 55), x = tx + Math.cos(a) * off + U.rand(-15, 15), y = ty + Math.sin(a) * off + U.rand(-15, 15);
      G.pshells.push({ sx: P.x, sy: P.y, x, y, t: -i * (w.evo ? 0.12 : 0.08), T: w.evo ? 0.5 : 0.75, r: (w.evo ? 85 : 62) * G.stats.area, dmg: s.dmg * G.stats.dmg, orbital: w.evo });
    }
    play(w.evo ? 'hellstorm' : 'hydra');
  };
  function updatePShells(dt) {
    for (let i = G.pshells.length - 1; i >= 0; i--) {
      const m = G.pshells[i]; m.t += dt; G.tpCtx = m.tp || null; // v1.4 Tech-Part attribution
      if (m.t >= m.T) {
        G.blast(m.x, m.y, m.r, m.dmg, m.orbital ? '#ff5a1f' : '#ff7a2a', m.orbital, ['scorch', 3, 1.2]);
        let n = 0; for (const q of G.pools) if (q.src === 'napalm') n++;
        if (n < 30) G.pools.push({ src: 'napalm', x: m.x, y: m.y, r: m.r * 0.7, t: 2.2, max: 2.2, dps: m.dmg * 0.35, tick: 0, color: '#ff7a2a' });
        if (m.orbital) FX.ring(m.x, m.y, '#fff0c0', 10, m.r * 1.6, 0.4, 5);
        G.pshells.splice(i, 1);
      }
    }
  }

  const baseUpdate = Wp.update;
  Wp.update = dt => { baseUpdate(dt); G.tpCtx = null; voidBubble(dt); updateCrescents(dt); updateRifts(dt); updatePShells(dt); if (G.rifts.length > 40) G.rifts.splice(0, G.rifts.length - 40); if (G.pshells.length > 60) G.pshells.splice(0, G.pshells.length - 60); };

  // ---------- rendering hooks (called from draw.js) ----------
  Wp.drawSGrade = ctx => {
    for (const r of G.rifts) { const k = r.t / r.T; ctx.strokeStyle = FX.rgba('#c8d6ff', 0.4 + 0.5 * k); ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, U.TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = FX.rgba('#0a0c14', 0.35 + 0.3 * k); ctx.beginPath(); ctx.arc(r.x, r.y, r.r * k, 0, U.TAU); ctx.fill(); }
    for (const m of G.pshells) {
      if (m.t < 0) continue;
      const k = m.t / m.T, x = U.lerp(m.sx, m.x, k), y = U.lerp(m.sy, m.y, k) - Math.sin(k * Math.PI) * (m.orbital ? 0 : 160);
      ctx.strokeStyle = FX.rgba('#ff7a2a', 0.5); ctx.lineWidth = 1.5; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(m.x, m.y, m.r * (1 - k * 0.3), 0, U.TAU); ctx.stroke(); ctx.setLineDash([]);
      if (m.orbital) { ctx.globalCompositeOperation = 'lighter'; LL.S26.beam(ctx, m.x, m.y - 900, m.x, m.y, 4 + 8 * k, '#ff8a3a', 0.35 + 0.65 * k); ctx.globalCompositeOperation = 'source-over'; }
      else { ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.arc(x, y, 6, 0, U.TAU); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#ff7a2a', x, y, 16); ctx.globalCompositeOperation = 'source-over'; }
    }
  };
})(window.LL);

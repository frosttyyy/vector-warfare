// LAST LIGHT v0.3.2 — Mag-Spike Launcher, Ion Beacon, Seeker Micro-Pod, Repulsor Shock-Wave
// (+ Swarm-Needle Array, Solstice Orbital Strike, Hellstorm Cluster Barrage, Aegis Nova Field) and Mythic blueprint procs.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G, Wp = LL.Weapons;
  const play = n => LL.Audio.play(n);

  // ---------------- Mag-Spike Launcher / Swarm-Needle Array ----------------
  function splitOnKill(s, e) {
    if (!e.dead || s.child) return;
    for (let i = 0; i < 2; i++) { const c = Wp.mkShot(e.x, e.y, Math.random() * U.TAU, 700, s.dmg * 0.6, 0.6, 2.2, 1, '#fff0b0', 'needle', false); c.child = true; c.evo = true; G.shots.push(c); }
  }
  Wp.custom.magspike = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    for (let i = 0; i < s.n; i++) {
      const a = ang + (i - (s.n - 1) / 2) * 0.28 + U.rand(-0.06, 0.06), sp = s.speed * G.stats.projSpd;
      const sh = Wp.mkShot(P.x + Math.cos(a) * 14, P.y + Math.sin(a) * 14, a, sp, s.dmg * G.stats.dmg, range / sp * 1.5, 2.6, (s.pierce || 0) + G.stats.bonusPierce, s.color, 'needle', G.rollCrit());
      sh.evo = w.evo; if (w.evo) sh.onHit = splitOnKill;
      G.shots.push(sh);
    }
    play(w.evo ? 'needle' : 'magspike');
  };

  // ---------------- Ion Beacon / Solstice Orbital Strike ----------------
  Wp.custom.ionbeacon = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    if (!w.evo) {
      const pool = G.enemies.filter(e => !e.dead && U.dist2(P.x, P.y, e.x, e.y) < range * range);
      for (let i = 0; i < s.n; i++) {
        const t = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
        const x = t ? t.x : P.x + Math.cos(ang) * 200, y = t ? t.y : P.y + Math.sin(ang) * 200;
        G.ions.push({ kind: 'beam', x, y, r: s.beamR * G.stats.area, t: s.life * G.stats.dur, max: s.life * G.stats.dur, dmg: s.dmg * G.stats.dmg * G.stats.zap, tick: 0, scorch: 0 });
        FX.ring(x, y, s.color, 4, 50, 0.3, 3);
      }
      play('ion');
    } else {
      const t = G.findTarget(P.x, P.y, range), x = t ? t.x : P.x + Math.cos(ang) * 260, y = t ? t.y : P.y + Math.sin(ang) * 260;
      G.ions.push({ kind: 'solstice', x, y, t: 0, conv: s.conv, strikeT: s.strikeT * G.stats.dur, r: s.strikeR * G.stats.area, dmg: s.dmg * G.stats.dmg * G.stats.zap, n: s.n, tick: 0, rot: Math.random() * U.TAU, struck: false });
      play('solstice');
    }
  };
  function hurtIn(x, y, r, dmg, o) { for (const e of G.query(x, y, r)) if (!e.dead && U.dist2(x, y, e.x, e.y) < (r + e.r) ** 2) G.hurtEnemy(e, dmg, o); }
  function scorch(x, y, r, dps, t) {
    let n = 0; for (const q of G.pools) if (q.src === 'ion') n++;
    if (n < 34) G.pools.push({ src: 'ion', x, y, r, t, max: t, dps, tick: 0, color: '#ffb347' });
  }
  function updateIons(dt) {
    for (let i = G.ions.length - 1; i >= 0; i--) {
      const b = G.ions[i];
      if (b.kind === 'conv' || b.kind === 'sol2') continue; G.tpCtx = b.tp || null; // v1.4 Tech-Part attribution // v0.3.4 converging ion kinds are driven by weapons4.js
      if (b.kind === 'beam') {
        b.t -= dt; b.tick -= dt; b.scorch -= dt;
        const n = Wp.nearest(b.x, b.y, 320);
        if (n) { const dx = n.x - b.x, dy = n.y - b.y, d = Math.hypot(dx, dy) || 1; b.x += dx / d * 115 * dt; b.y += dy / d * 115 * dt; }
        if (b.tick <= 0) { b.tick = 0.2; hurtIn(b.x, b.y, b.r, b.dmg * 0.25, { silent: true }); }
        if (b.scorch <= 0) { b.scorch = 0.35; scorch(b.x, b.y, b.r * 0.8, b.dmg * 0.5, 1.6); }
        if (Math.random() < dt * 30) FX.add({ x: b.x + U.rand(-b.r, b.r) * 0.6, y: b.y, vx: U.rand(-60, 60), vy: -U.rand(60, 200), life: 0.3, max: 0.3, size: 1.6, color: '#ffcf6a', drag: 3, kind: 'streak' });
        if (b.t <= 0) G.ions.splice(i, 1);
      } else {
        b.t += dt; b.tick -= dt; b.rot += dt * 2.2;
        if (b.t < b.conv) {
          const R = 240 * (1 - b.t / b.conv);
          if (b.tick <= 0) { b.tick = 0.25; for (let k = 0; k < b.n; k++) { const a = b.rot + k * U.TAU / b.n; hurtIn(b.x + Math.cos(a) * R, b.y + Math.sin(a) * R, 30, b.dmg * 0.08, { silent: true, kind: 'evo' }); } }
        } else {
          if (!b.struck) {
            b.struck = true; FX.explosion(b.x, b.y, b.r, '#ffe08a', true); FX.ring(b.x, b.y, '#fff0c0', 10, b.r * 2.2, 0.5, 8);
            G.shake(10); G.hitstop = Math.max(G.hitstop, 0.05); play('implode');
            hurtIn(b.x, b.y, b.r, b.dmg, { kind: 'evo', blast: true });
            for (let k = 0; k < 6; k++) { const a = k / 6 * U.TAU; scorch(b.x + Math.cos(a) * b.r * 0.7, b.y + Math.sin(a) * b.r * 0.7, 40, b.dmg * 0.35, 2.6); }
          }
          if (b.tick <= 0) { b.tick = 0.15; hurtIn(b.x, b.y, b.r, b.dmg * 0.12, { silent: true, kind: 'evo' }); }
          if (b.t > b.conv + b.strikeT) G.ions.splice(i, 1);
        }
      }
    }
  }

  // ---------------- Seeker Micro-Pod / Hellstorm Cluster Barrage ----------------
  Wp.custom.seeker = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    const spread = w.evo ? 1.4 : 0.5;
    for (let i = 0; i < s.n; i++) {
      const a = ang + (s.n > 1 ? (i / (s.n - 1) - 0.5) * spread : 0), sp = s.speed * G.stats.projSpd;
      const sh = Wp.mkShot(P.x + Math.cos(a) * 16, P.y + Math.sin(a) * 16, a, sp, s.dmg * G.stats.dmg, range / sp * 1.6, 4.5, 0, s.color, 'missile', G.rollCrit());
      sh.blastR = 68 * G.stats.area; sh.evo = w.evo; if (w.evo) sh.cluster = s.bomblets;
      G.shots.push(sh);
    }
    FX.cone(P.x, P.y, ang + Math.PI, 0.8, '#5a4a3a', 6, 0.6); FX.smoke(P.x, P.y, 2, '#3a332c', 8);
    play('missile'); if (w.evo) G.shake(3, ang + Math.PI);
  };

  // ---------------- Repulsor Shock-Wave / Aegis Nova Field ----------------
  Wp.custom.repulsor = (w, dt) => {
    const s = Wp.stats(w), P = G.player;
    if (!w.evo) {
      w.cd -= dt * G.cdTick(w, s.cd);
      if (w.cd > 0) return;
      w.cd = s.cd;
      const R = s.pulseR * G.stats.area;
      FX.ring(P.x, P.y, s.color, P.r, R, 0.35, 5); FX.ring(P.x, P.y, '#fff0c0', P.r, R * 0.8, 0.25, 2);
      for (const e of G.query(P.x, P.y, R)) {
        if (e.dead || U.dist2(P.x, P.y, e.x, e.y) > (R + e.r) ** 2) continue;
        const a = Math.atan2(e.y - P.y, e.x - P.x);
        G.hurtEnemy(e, s.dmg * G.stats.dmg, { silent: true, kx: Math.cos(a) * 420, ky: Math.sin(a) * 420 });
      }
      for (let j = G.eshots.length - 1; j >= 0; j--) { const b = G.eshots[j]; if (U.dist2(P.x, P.y, b.x, b.y) < R * R) { FX.burst(b.x, b.y, s.color, 3, 0.4); G.eshots[j] = G.eshots[G.eshots.length - 1]; G.eshots.pop(); } }
      play('repulse');
      return;
    }
    const R = s.auraR * G.stats.area; w.auraR = R;
    w.tick = (w.tick || 0) - dt * G.cdTick(w, s.tick);
    if (w.tick <= 0) {
      w.tick = s.tick;
      for (const e of G.query(P.x, P.y, R)) {
        if (e.dead || U.dist2(P.x, P.y, e.x, e.y) > (R + e.r) ** 2) continue;
        G.hurtEnemy(e, s.dmg * G.stats.dmg * s.tick * 5, { silent: true, kind: 'evo' });
        e.chillT = Math.max(e.chillT || 0, 0.5);
        if (Math.random() < 0.12) { e.stunT = Math.max(e.stunT || 0, 0.2); FX.arc(P.x, P.y, e.x, e.y, s.color, 0.1, 5); }
      }
      play('tesla');
    }
    for (let j = G.eshots.length - 1; j >= 0; j--) { const b = G.eshots[j]; if (U.dist2(P.x, P.y, b.x, b.y) < R * R) { FX.burst(b.x, b.y, s.color, 3, 0.4); G.eshots[j] = G.eshots[G.eshots.length - 1]; G.eshots.pop(); } }
  };

  // ---------------- Mythic blueprint proc: temporary mini-evolution ----------------
  function mythicProcs(dt) {
    for (const w of G.weapons) {
      if (!w.mythic) continue;
      if (w.proc > 0) { w.proc -= dt; if (w.proc <= 0) { w.proc = 0; w.evo = false; w.burstLeft = 0; } }
      else if (!w.evo) {
        w.procT -= dt;
        if (w.procT <= 0) { w.procT = 9; w.proc = 2.5; w.evo = true; w.cd = 0; const P = G.player; FX.ring(P.x, P.y, LL.PAL.rarity.mythic, 10, 140, 0.4, 5); LL.UI.toast('MYTHIC OVERDRIVE'); play('perk'); }
      }
    }
  }

  const baseUpdate = Wp.update;
  Wp.update = dt => { mythicProcs(dt); baseUpdate(dt); G.tpCtx = null; updateIons(dt); G.tpCtx = null; };
})(window.LL);

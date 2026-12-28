// LAST LIGHT v0.3.1 — expansion arsenal: Singularity Projector, Arc-Welder Coil, Razor-Disc Launcher, Cryo-Chem Sprayer
// (+ evolutions Event Horizon Launcher, Storm-Grid Pylon, Ripper Saw-Storm, Absolute-Zero Torrent). Registers into Weapons.custom.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G, Wp = LL.Weapons;
  const play = n => LL.Audio.play(n);

  Wp.ready = (w, dt, cd, range) => ready(w, dt, cd, range);
  Wp.nearest = (x, y, r, skip) => nearest(x, y, r, skip);
  // shared: cooldown tick + aim gate (respects all 3 targeting modes). Returns angle or null.
  function ready(w, dt, cd, range) {
    w.cd -= dt * G.cdTick(w, cd);
    if (w.cd > 0) return null;
    const ang = G.aim(range);
    if (w === G.weapons[0]) G.lastAim = ang;
    if (ang === null) { w.cd = 0; return null; }
    w.cd = cd;
    LL.Loadout.onVolley(w);
    return ang;
  }
  // nearest enemy to a point, excluding a set
  function nearest(x, y, r, skip) {
    let best = null, bd = r * r;
    for (const e of G.query(x, y, r)) { if (e.dead || (skip && skip.has(e))) continue; const d = U.dist2(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  // ---------------- Singularity Projector / Event Horizon Launcher ----------------
  Wp.custom.singularity = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = ready(w, dt, s.cd, range); if (ang === null) return;
    const t = G.findTarget(P.x, P.y, range), dist = t ? Math.min(range, U.dist(P.x, P.y, t.x, t.y)) : range * 0.7;
    for (let i = 0; i < s.n; i++) {
      const a = ang + (i - (s.n - 1) / 2) * 0.4;
      G.wells.push({ x: P.x, y: P.y, sx: P.x, sy: P.y, tx: P.x + Math.cos(a) * dist, ty: P.y + Math.sin(a) * dist, t: 0, fly: dist / (s.speed * G.stats.projSpd), state: 'fly',
        pullR: s.pullR * G.stats.area, pullT: s.pullT * G.stats.dur, dmg: s.dmg * G.stats.dmg, evo: w.evo, arcs: s.arcs || 0, arcDmg: (s.arcDmg || 0) * G.stats.dmg * G.stats.zap, color: s.color, crit: G.rollCrit(), tick: 0 });
    }
    play(w.evo ? 'horizon' : 'singularity');
  };
  function updateWells(dt) {
    for (let i = G.wells.length - 1; i >= 0; i--) {
      const wl = G.wells[i]; if (wl.eh) continue; G.tpCtx = wl.tp || null; // v1.4 Tech-Part attribution // Event Horizon well is driven by weapons4.js
      wl.t += dt;
      if (wl.state === 'fly') {
        const k = Math.min(1, wl.t / wl.fly);
        wl.x = U.lerp(wl.sx, wl.tx, k); wl.y = U.lerp(wl.sy, wl.ty, k);
        if (k >= 1) { wl.state = 'pull'; wl.t = 0; FX.ring(wl.x, wl.y, wl.color, wl.pullR, 8, 0.4, 3); }
        continue;
      }
      // pull phase: drag non-boss enemies inward, light tick damage
      const force = (wl.evo ? 360 : 230);
      wl.tick -= dt;
      for (const e of G.query(wl.x, wl.y, wl.pullR)) {
        if (e.dead) continue;
        const dx = wl.x - e.x, dy = wl.y - e.y, d = Math.hypot(dx, dy) || 1;
        if (d > wl.pullR + e.r) continue;
        if (!e.boss && d > 6) { const v = force * (0.35 + 1 - d / wl.pullR); e.x += dx / d * v * dt; e.y += dy / d * v * dt; }
        if (wl.tick <= 0) G.hurtEnemy(e, wl.dmg * 0.1, { silent: true, kind: wl.evo ? 'evo' : null, status: ['grav', 2.5, 1] });
      }
      if (wl.tick <= 0) wl.tick = 0.25;
      for (let q = 0; q < (wl.evo ? 3 : 1); q++) if (Math.random() < dt * 40 * FX.vfx()) { const a = Math.random() * U.TAU, r = wl.pullR * U.rand(0.6, 1); FX.add({ x: wl.x + Math.cos(a) * r, y: wl.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.2 - Math.sin(a) * 120, vy: -Math.sin(a) * r * 2.2 + Math.cos(a) * 120, life: 0.4, max: 0.4, size: 2, color: wl.color, drag: 0, kind: 'streak' }); }
      if (wl.t >= wl.pullT) {
        // implosion
        G.blast(wl.x, wl.y, wl.pullR * 0.75, wl.dmg * (wl.crit ? G.stats.critMul : 1), wl.color, wl.evo);
        FX.ring(wl.x, wl.y, '#fff0c0', wl.pullR * 1.1, 4, 0.3, 5);
        // distortion shockwaves + dense spark spray
        for (const [r1, life, w, c] of [[wl.pullR * 1.6, 0.45, 6, wl.color], [wl.pullR * 2.3, 0.7, 3, '#ffd07a'], [wl.pullR * (wl.evo ? 3.2 : 2.6), 0.95, 2, '#fff0c0']]) FX.ring(wl.x, wl.y, c, 6, r1, life, w);
        FX.burst(wl.x, wl.y, '#fff0c0', wl.evo ? 34 : 18, wl.evo ? 2.4 : 1.6, 0.55, 2); FX.burst(wl.x, wl.y, wl.color, wl.evo ? 26 : 12, 1.3, 0.7, 2.6);
        if (!wl.evo && LL.A27) LL.A27.shards(wl); // v2.6.2
        if (wl.evo) {
          const hit = new Set();
          for (let k = 0; k < wl.arcs; k++) {
            const e = nearest(wl.x, wl.y, wl.pullR * 1.7, hit); if (!e) break;
            hit.add(e); FX.arc(wl.x, wl.y, e.x, e.y, '#f4e27a', 0.2); G.hurtEnemy(e, wl.arcDmg, { silent: true, kind: 'evo' }); e.stunT = Math.max(e.stunT || 0, 0.4);
          }
          G.hitstop = Math.max(G.hitstop, 0.04); G.shake(9);
        } else G.shake(4);
        play('implode');
        G.wells.splice(i, 1);
      }
    }
  }

  // ---------------- Arc-Welder Coil / Storm-Grid Pylon ----------------
  Wp.custom.arcwelder = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player, dmg = s.dmg * G.stats.dmg * G.stats.zap;
    if (w.evo) {
      w.boltT = (w.boltT === undefined ? 0.5 : w.boltT) - dt * G.fireRateMul();
      if (w.boltT <= 0) {
        w.boltT = s.boltCd;
        let pool = G.enemies.filter(e => !e.dead && U.dist2(P.x, P.y, e.x, e.y) < 560 * 560);
        const shocked = pool.filter(e => LL.Status.has(e, 'shock')); if (shocked.length >= s.bolts) pool = shocked;
        for (let i = 0; i < s.bolts && pool.length; i++) {
          const e = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], R = s.boltR * G.stats.area;
          G.bolts.push({ x: e.x, y: e.y, t: 0.35, max: 0.35, r: R });
          FX.explosion(e.x, e.y, R * 0.8, '#fff1a0');
          for (const o of G.query(e.x, e.y, R)) if (!o.dead && U.dist2(e.x, e.y, o.x, o.y) < (R + o.r) ** 2) { G.hurtEnemy(o, s.boltDmg * G.stats.dmg * G.stats.zap, { silent: true, kind: 'evo' }); o.stunT = Math.max(o.stunT || 0, s.stun * G.stats.dur); }
        }
        if (pool.length || s.bolts) { play('storm'); G.shake(4); }
      }
    }
    const ang = ready(w, dt, s.cd, range); if (ang === null) return;
    const mode = LL.Save.data.settings.aimMode;
    const first = mode === 'auto' ? G.findTarget(P.x, P.y, range) : nearest(P.x + Math.cos(ang) * range * 0.5, P.y + Math.sin(ang) * range * 0.5, range * 0.6);
    if (!first) { w.cd = 0.1; return; }
    const hit = new Set(); let cur = { x: P.x, y: P.y }, e = first;
    for (let k = 0; k < s.n && e; k++) {
      FX.arc(cur.x, cur.y, e.x, e.y, s.color, w.evo ? 0.16 : 0.12, w.evo ? 9 : 7);
      if (LL.A27) LL.A27.link(w, k ? cur : P, e, dmg); // v2.6.2: the arc stays lit
      hit.add(e); const crit = G.rollCrit();
      G.hurtEnemy(e, dmg * (crit ? G.stats.critMul : 1), { crit, silent: !crit, kind: w.evo ? 'evo' : null, status: ['shock', 2] });
      if (w.evo) e.stunT = Math.max(e.stunT || 0, 0.15);
      cur = e; e = nearest(cur.x, cur.y, 210, hit);
    }
    FX.burst(P.x, P.y, s.color, 4, 0.5, 0.2, 1.5);
    play(w.evo ? 'storm' : 'arcweld');
  };

  // ---------------- Razor-Disc Launcher / Ripper Saw-Storm ----------------
  function discBounce(s, e) {
    if (LL.A27 && LL.A27.grind(s, e)) return; // v2.6.2: digs into elites and commanders
    s.hits.add(e);
    if (s.pierce <= 0) { // v1.1: final bounce shatters the disc into 3 seeking carbide fragments
      for (let i = 0; i < 3; i++) { const f = Wp.mkShot(e.x, e.y, Math.random() * U.TAU, 460, s.dmg * 0.45, 0.8, 3, 0, '#cfd6dc', 'mini', false); G.shots.push(f); }
      FX.burst(e.x, e.y, '#fff0d0', 8, 0.9, 0.25, 1.6); return;
    }
    const n = nearest(e.x, e.y, 320, s.hits);
    if (!n) return;
    const sp = Math.hypot(s.vx, s.vy), a = Math.atan2(n.y - s.y, n.x - s.x);
    s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp; s.life = Math.max(s.life, 0.8);
    FX.burst(s.x, s.y, '#fff0d0', 5, 0.6, 0.2, 1.4); play('disc');
  }
  Wp.custom.razor = (w, dt) => {
    const s = Wp.stats(w), P = G.player;
    if (!w.evo) {
      const ang = ready(w, dt, s.cd, 520 * G.stats.range); if (ang === null) return;
      for (let i = 0; i < s.n; i++) {
        const a = ang + (i - (s.n - 1) / 2) * 0.3;
        const sh = Wp.mkShot(P.x + Math.cos(a) * 16, P.y + Math.sin(a) * 16, a, s.speed * G.stats.projSpd, s.dmg * G.stats.dmg, 2.4, 11, s.bounces + G.stats.bonusPierce, s.color, 'disc', G.rollCrit());
        sh.onHit = discBounce; sh.spin = Math.random() * 6; G.shots.push(sh);
      }
      play('disc');
      return;
    }
    // evolved: superheated saws orbit in expanding spirals
    w.sawT = (w.sawT || 0) + dt;
    const ph = (w.sawT % s.period) / s.period, R = U.lerp(s.r0, s.r1 * G.stats.area, Math.sin(ph * Math.PI));
    w.orbA += s.spin * dt;
    w.saws = w.saws || []; w.saws.length = s.n;
    const sawR = s.sawR * G.stats.area, dmg = s.dmg * G.stats.dmg;
    for (let i = 0; i < s.n; i++) {
      const a = w.orbA + i * U.TAU / s.n, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R;
      w.saws[i] = { x, y, a, r: sawR };
      if (Math.random() < dt * 30) FX.add({ x, y, vx: -Math.sin(a) * 260, vy: Math.cos(a) * 260, life: 0.25, max: 0.25, size: 1.6, color: '#ffb04a', drag: 5, kind: 'streak' });
      for (const e of G.query(x, y, sawR + 30)) {
        if (e.dead || U.dist2(x, y, e.x, e.y) > (sawR + e.r) ** 2) continue;
        if ((w.hits.get(e) || 0) > G.time) continue;
        w.hits.set(e, G.time + s.hitCd);
        const crit = G.rollCrit(), ka = Math.atan2(e.y - P.y, e.x - P.x);
        G.hurtEnemy(e, dmg * (crit ? G.stats.critMul : 1), { crit, kx: Math.cos(ka) * 140, ky: Math.sin(ka) * 140, ignite: true, kind: 'evo', status: ['bleed', 3, 1] });
        FX.burst(x, y, '#ffb04a', 4, 0.6, 0.25, 1.6); play('saw');
      }
    }
    if (Math.random() < dt) w.hits.forEach((_, e) => { if (e.dead) w.hits.delete(e); });
  };

  // ---------------- Cryo-Chem Sprayer / Absolute-Zero Torrent ----------------
  Wp.custom.cryo = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.spray, P = G.player;
    const ang = ready(w, dt, s.cd, range); if (ang === null) return;
    w.ang = ang; w.sprayT = 0.15;
    const arc = s.arc * (0.9 + 0.1 * G.stats.spray), dmg = s.dmg * G.stats.dmg;
    for (const e of G.query(P.x, P.y, range)) {
      if (e.dead) continue;
      const d = U.dist(P.x, P.y, e.x, e.y);
      if (d > range + e.r || Math.abs(U.angDiff(ang, Math.atan2(e.y - P.y, e.x - P.x))) > arc / 2 + e.r / Math.max(d, 1)) continue;
      G.hurtEnemy(e, dmg, { silent: true, kind: 'cryo' });
      e.chillT = Math.max(e.chillT || 0, 1.4 * G.stats.chill * (w.evo ? 1 : LL.WEAPONS.cryo.chillMul || 1));
      if (w.evo && !e.boss && !(e.frozenT > 0)) {
        e.frost = (e.frost || 0) + 0.14 * G.stats.chill;
        if (e.frost >= 1) { e.frost = 0; e.frozenT = s.freeze * G.stats.dur; FX.ring(e.x, e.y, '#f2f7f0', e.r, e.r * 2.2, 0.3, 3); play('freeze'); }
      }
    }
    const mx = P.x + Math.cos(ang) * 18, my = P.y + Math.sin(ang) * 18;
    FX.cone(mx, my, ang, arc, s.color, w.evo ? 7 : 4, range / 260);
    FX.add({ x: mx, y: my, vx: Math.cos(ang + U.rand(-arc, arc) / 2) * range * 1.6, vy: Math.sin(ang + U.rand(-arc, arc) / 2) * range * 1.6, life: 0.45, max: 0.45, size: w.evo ? 10 : 7, color: '#9aa8a2', drag: 3, kind: 'smoke', grow: 40 });
    play('cryo');
  };

  // Frozen enemies shatter into piercing ice shrapnel when Absolute-Zero Torrent is equipped
  Wp.onKill = e => {
    if (!(e.frozenT > 0)) return;
    const w = G.weapons.find(x => x.id === 'cryo' && x.evo); if (!w) return;
    const s = LL.EVOLVED.abszero;
    for (let i = 0; i < s.shards; i++) {
      const sh = Wp.mkShot(e.x, e.y, i / s.shards * U.TAU + Math.random() * 0.3, 760 * G.stats.projSpd, s.shardDmg * G.stats.dmg, 0.45, 3, 2, '#f2f7f0', 'shard', G.rollCrit());
      sh.evo = true; G.shots.push(sh);
    }
    FX.burst(e.x, e.y, '#f2f7f0', 16, 1.2, 0.4, 2.2); G.shake(2); play('shatter');
  };

  function updateBolts(dt) { for (let i = G.bolts.length - 1; i >= 0; i--) if ((G.bolts[i].t -= dt) <= 0) G.bolts.splice(i, 1); }

  const baseUpdate = Wp.update;
  Wp.update = dt => { baseUpdate(dt); G.tpCtx = null; updateWells(dt); updateBolts(dt); };
})(window.LL);

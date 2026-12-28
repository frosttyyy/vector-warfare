// VECTOR WARFARE v1.1 — S-Grade / SS-Grade arsenal (replaces the v1.0 S-Grade handlers from weapons5.js; ids kept for saves).
// X-12 Blackwell (voidcore) / Event Horizon · K-9 Maelstrom (glaive) / Tempest Saw-Array · M84 Ballista (chrono) / Bifurcation Rail-Cannon
// G7 Hammerfall (mortar) / Hellstorm Orbital Array · VX-00 Sovereign / Zero-Meridian Cross-Cut · VX-09 Cataclysm / Zero-Hour Payload.
// Weapon level tables store ATK in `dmg`; every effect below is a % of that ATK (× run damage), matching the design sheet.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G, Wp = LL.Weapons, St = LL.Status;
  const play = (n, a) => LL.Audio.play(n, a);
  const TAU = U.TAU;
  const atk = s => s.dmg * G.stats.dmg;
  const ssE = () => (G.ss && G.ss.e) || 0, ssV = () => (G.ss && G.ss.v) || 0;
  const lighter = ctx => { ctx.globalCompositeOperation = 'lighter'; }, normal = ctx => { ctx.globalCompositeOperation = 'source-over'; };
  const strike = (e, dmg, o) => { const c = G.rollCrit(); return G.hurtEnemy(e, dmg * (c ? G.stats.critMul : 1), Object.assign({ crit: c, silent: !c }, o)); };
  function hurtIn(x, y, r, dmg, o, each) {
    let sum = 0;
    for (const e of G.query(x, y, r)) if (!e.dead && U.dist2(x, y, e.x, e.y) < (r + e.r) ** 2) { sum += strike(e, dmg, o) || 0; if (each) each(e); }
    return sum;
  }
  const cap = (k, n) => { const a = G[k]; if (a.length > n) a.splice(0, a.length - n); };
  const poolCount = src => { let n = 0; for (const q of G.pools) if (q.src === src) n++; return n; };
  function scorch(x, y, r, dps, t, src, color) { if (poolCount(src) < 34) G.pools.push({ src, x, y, r, t, max: t, dps, tick: 0, color: color || '#ff7a2a' }); }
  function heavyHit(mag, stop) { G.shake(mag); if (stop) G.hitstop = Math.max(G.hitstop, stop); }

  // ---------- run state ----------
  const baseNewRun = G.newRun;
  G.newRun = () => {
    G.vortex = []; G.sweeps = []; G.arty = []; G.spheres = []; G.slashes = []; G.m84q = []; G.craters = []; G.pImmune = 0;
    baseNewRun();
    const it = LL.Meta.weaponItem(), ev = it && it.ev;
    G.ss = { e: ev ? U.clamp(ev.e | 0, 0, 5) : 0, v: ev ? U.clamp(ev.v | 0, 0, 5) : 0 };
  };

  // ---------- shared: lobbed artillery (Blackwell gravity shells, Hammerfall rounds, orbital strikes) ----------
  function lob(o) { G.arty.push(Object.assign({ t: 0, sx: G.player.x, sy: G.player.y }, o)); }
  function landArty(m) {
    if (m.kind === 'bw') { // X-12 Blackwell: 220% blast, then singularity
      hurtIn(m.x, m.y, m.r, m.dmg, { kind: m.evo ? 'evo' : null, blast: true, status: ['grav', 2.5, 1] });
      FX.explosion(m.x, m.y, m.r, '#4f93ea', true); FX.spark4(m.x, m.y, '#cfe4ff', m.r * 0.9); FX.ring(m.x, m.y, '#cfe4ff', m.r * 0.2, m.r * 1.25, 0.4, 6);
      G.vortex.push({ x: m.x, y: m.y, r: m.vR, t: 0, T: m.vT, tick: 0, dmg: m.tickDmg, evo: m.evo, acc: 0, atk: m.atk, col: m.evo ? '#8cc0ff' : '#4f93ea', rot: Math.random() * TAU });
      heavyHit(m.evo ? 9 : 6, 0.03); play('blackwell');
    } else if (m.kind === 'hf' || m.kind === 'orb') { // G7 Hammerfall / Hellstorm orbital: 170px blast + scorch zone + crater
      G.blast(m.x, m.y, m.r, m.dmg, m.kind === 'orb' ? '#ff5a1f' : '#ff7a2a', true, ['scorch', 3, 1.2]);
      FX.ring(m.x, m.y, '#fff0c0', 10, m.r * 1.35, 0.45, 7); FX.smoke(m.x, m.y, 6, '#2a2420', m.r * 0.35);
      scorch(m.x, m.y, m.r * 0.72, m.burn, 4 * G.stats.dur, 'scorch');
      G.craters.push({ x: m.x, y: m.y, r: m.r * 0.62, t: 9, max: 9, seed: Math.random() * 99 }); cap('craters', 40);
      heavyHit(m.kind === 'orb' ? 7 : 10, m.kind === 'orb' ? 0 : 0.035); play('siege');
    }
  }
  function updateArty(dt) {
    for (let i = G.arty.length - 1; i >= 0; i--) {
      const m = G.arty[i]; m.t += dt; G.tpCtx = m.tp || null; // v1.4 Tech-Part attribution
      if (m.t >= m.T) { G.arty.splice(i, 1); landArty(m); }
    }
  }

  // ---------- X-12 Blackwell / Event Horizon ----------
  Wp.custom.voidcore = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    const big = (s.big || 1) * G.stats.area, A = atk(s), used = new Set();
    for (let i = 0; i < s.n; i++) {
      let t = i === 0 ? G.findTarget(P.x, P.y, range) : Wp.nearest(P.x, P.y, range, used);
      if (t) used.add(t);
      const a = ang + (t ? 0 : (i - (s.n - 1) / 2) * 0.6), d = t ? U.dist(P.x, P.y, t.x, t.y) : range * 0.6;
      const x = t ? t.x : P.x + Math.cos(a) * d, y = t ? t.y : P.y + Math.sin(a) * d;
      lob({ kind: 'bw', x, y, t: -i * 0.15, T: U.clamp(d / s.speed, 0.35, 0.8), r: 130 * big, dmg: 2.2 * A, atk: A, evo: w.evo,
        vR: (w.evo ? s.r : 165) * big, vT: (w.evo ? 3.4 : 2.8) * G.stats.dur, tickDmg: 0.35 * A, arc: 140 });
    }
    FX.cone(P.x, P.y, ang, 0.5, '#4f93ea', 8, 1.2); FX.smoke(P.x, P.y, 2, '#3a332c', 10); G.shake(3, ang + Math.PI); play('hammer');
  };
  function updateVortex(dt) {
    const P = G.player; let inside = false;
    for (let i = G.vortex.length - 1; i >= 0; i--) {
      const v = G.vortex[i]; v.t += dt; G.tpCtx = v.tp || null; v.tick -= dt; v.rot += dt * (v.evo ? 3.2 : 2.2); // v1.4 Tech-Part attribution
      const grow = Math.min(1, v.t / 0.25), R = v.r * grow, force = v.evo ? 420 : 300;
      for (const e of G.query(v.x, v.y, R)) {
        if (e.dead) continue;
        const dx = v.x - e.x, dy = v.y - e.y, d = Math.hypot(dx, dy) || 1;
        if (d > R + e.r) continue;
        if (!e.boss && d > 8) { const f = force * (0.4 + 1 - d / R); e.x += dx / d * f * dt; e.y += dy / d * f * dt; }
        if (v.tick <= 0) { const dealt = strike(e, v.dmg, { kind: v.evo ? 'evo' : null, status: ['grav', 2.5, v.evo ? 2 : 1] }); if (v.evo) v.acc += dealt || 0; }
      }
      if (v.tick <= 0) v.tick = 0.4;
      const pin = U.dist2(P.x, P.y, v.x, v.y) < R * R; if (pin) inside = true;
      // projectile immunity inside any vortex; Event Horizon also swallows every hostile round inside its radius (banked)
      for (let j = G.eshots.length - 1; j >= 0; j--) {
        const b = G.eshots[j];
        const eat = (v.evo && U.dist2(b.x, b.y, v.x, v.y) < R * R) || (pin && U.dist2(b.x, b.y, P.x, P.y) < (P.r + (b.r || 4) + 30) ** 2);
        if (!eat) continue;
        FX.add({ x: b.x, y: b.y, vx: (v.x - b.x) * 3, vy: (v.y - b.y) * 3, life: 0.25, max: 0.25, size: 2, color: v.col, drag: 2, kind: 'streak' });
        if (v.evo) v.acc += v.atk * 0.5;
        G.eshots[j] = G.eshots[G.eshots.length - 1]; G.eshots.pop();
      }
      if (Math.random() < dt * 50 * FX.vfx()) { const a = Math.random() * TAU, r = R * U.rand(0.7, 1.05); FX.add({ x: v.x + Math.cos(a) * r, y: v.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.4 - Math.sin(a) * 160, vy: -Math.sin(a) * r * 2.4 + Math.cos(a) * 160, life: 0.38, max: 0.38, size: 2, color: v.col, drag: 0, kind: 'streak' }); }
      if (v.t >= v.T) {
        G.vortex.splice(i, 1);
        if (v.evo) { // Event Horizon collapse: 220% ATK + everything it banked (capped at 30× ATK)
          const dmg = 2.2 * v.atk + Math.min(v.acc, 30 * v.atk);
          hurtIn(v.x, v.y, v.r * 1.1, dmg, { kind: 'evo', blast: true, status: ['grav', 3, 2] });
          FX.ring(v.x, v.y, '#fff0c0', v.r * 1.3, 6, 0.3, 8); FX.ring(v.x, v.y, '#8cc0ff', 10, v.r * 1.6, 0.7, 10); FX.explosion(v.x, v.y, v.r, '#8cc0ff', true); FX.spark4(v.x, v.y, '#ffffff', v.r * 1.5);
          heavyHit(16, 0.08); play('collapse');
        } else { hurtIn(v.x, v.y, v.r * 0.6, 0.6 * v.atk, { kind: null, blast: true }); FX.ring(v.x, v.y, v.col, v.r, 4, 0.25, 4); FX.burst(v.x, v.y, '#fff0c0', 14, 1.4, 0.35, 2); play('implode'); }
      }
    }
    G.pImmune = inside ? 0.15 : Math.max(0, G.pImmune - dt);
  }

  // ---------- sweeps (K-9 Maelstrom crescents, VX-00 Divine blade) ----------
  // a sweep is a rotating plasma blade: it travels a0 -> a1 (radians, either direction) over T and hits each enemy once.
  function sweep(o) { G.sweeps.push(Object.assign({ t: 0, hit: new Set(), cur: o.a0, follow: true }, o)); }
  const ease = k => 1 - Math.pow(1 - k, 2.2);
  function updateSweeps(dt) {
    const P = G.player;
    for (let i = G.sweeps.length - 1; i >= 0; i--) {
      const s = G.sweeps[i]; G.tpCtx = s.tp || null; // v1.4 Tech-Part attribution
      if (s.delay > 0) { s.delay -= dt; continue; }
      s.t += dt; if (s.follow) { s.x = P.x + (s.ox || 0); s.y = P.y + (s.oy || 0); }
      const k = Math.min(1, s.t / s.T), span = s.a1 - s.a0, dir = Math.sign(span) || 1, sw = Math.abs(span) * ease(k);
      s.cur = s.a0 + dir * sw;
      for (const e of G.query(s.x, s.y, s.R)) {
        if (e.dead || s.hit.has(e)) continue;
        const d2 = U.dist2(s.x, s.y, e.x, e.y); if (d2 > (s.R + e.r) ** 2) continue;
        let p = (Math.atan2(e.y - s.y, e.x - s.x) - s.a0) * dir; p = ((p % TAU) + TAU) % TAU;
        if (p > sw + 0.05) continue;
        s.hit.add(e);
        const ka = Math.atan2(e.y - s.y, e.x - s.x);
        strike(e, s.dmg, { kind: 'evo', kx: Math.cos(ka) * 220, ky: Math.sin(ka) * 220, status: s.status });
        if (s.onHit) s.onHit(e);
        FX.burst(e.x, e.y, s.col, 3, 0.6, 0.2, 1.6);
      }
      if (s.deflect) for (let j = G.eshots.length - 1; j >= 0; j--) { // Tempest: deflect a share of hostile rounds the blade crosses
        const b = G.eshots[j]; if (b.dfl === s) continue;
        const d2 = U.dist2(s.x, s.y, b.x, b.y); if (d2 > s.R * s.R) continue;
        let p = (Math.atan2(b.y - s.y, b.x - s.x) - s.a0) * dir; p = ((p % TAU) + TAU) % TAU; if (p > sw) continue;
        b.dfl = s; if (Math.random() < s.deflect) { FX.burst(b.x, b.y, s.col, 3, 0.5); G.eshots[j] = G.eshots[G.eshots.length - 1]; G.eshots.pop(); }
      }
      if (s.t >= s.T + 0.18) G.sweeps.splice(i, 1);
    }
  }

  // ---------- K-9 Maelstrom / Tempest Saw-Array ----------
  Wp.custom.glaive = (w, dt) => {
    const s = Wp.stats(w), P = G.player, R = s.range * G.stats.area, A = atk(s);
    if (w.evo) tempestSaws(w, s, dt, A);
    const ang = Wp.ready(w, dt, s.cd, R * 1.05 * G.stats.range); if (ang === null) return;
    if (!w.evo) {
      w.flip = !w.flip; const dir = w.flip ? 1 : -1, base = w.flip ? ang : ang + Math.PI, span = 2.2 * (s.span || 1);
      for (let k = 0; k < s.n; k++) sweep({ a0: base - dir * span / 2, a1: base + dir * span / 2, R: R * (k ? 0.78 : 1), T: 0.24, delay: k * 0.07, dmg: 2.2 * A, col: '#8fd6d8', status: ['shock', 2], width: 34 });
      FX.cone(P.x, P.y, base, 1.2, '#8fd6d8', 10, 1.6); G.shake(2.5, base); play('maelstrom', w.flip ? 1 : 0);
    } else {
      w.flip = !w.flip; const dir = w.flip ? 1 : -1;
      sweep({ a0: ang, a1: ang + dir * TAU, R, T: 0.34, dmg: 2.2 * A, col: '#d8f4f6', status: ['shock', 2.5], deflect: 0.5, width: 42 });
      sweep({ a0: ang + Math.PI, a1: ang + Math.PI - dir * TAU, R: R * 0.62, T: 0.3, delay: 0.12, dmg: 1.4 * A, col: '#8fd6d8', status: ['shock', 2.5], deflect: 0.5, width: 26 });
      FX.ring(P.x, P.y, '#d8f4f6', P.r, R, 0.32, 5); G.shake(4); play('maelstrom', 2);
    }
  };
  function tempestSaws(w, s, dt, A) {
    const P = G.player; w.orbA = (w.orbA || 0) + dt * 4.2; w.saws = w.saws || [];
    w.saws.length = s.n;
    for (let i = 0; i < s.n; i++) {
      const a = w.orbA + i * TAU / s.n, R = 150 * G.stats.area, x = P.x + Math.cos(a) * R, y = P.y + Math.sin(a) * R, sr = 24 * G.stats.area;
      w.saws[i] = { x, y, a, r: sr };
      for (const e of G.query(x, y, sr + 30)) {
        if (e.dead || U.dist2(x, y, e.x, e.y) > (sr + e.r) ** 2 || (w.hits.get(e) || 0) > G.time) continue;
        w.hits.set(e, G.time + 0.25); strike(e, 0.6 * A, { kind: 'evo', status: ['shock', 2] }); FX.burst(x, y, '#d8f4f6', 3, 0.5, 0.2, 1.4); play('saw');
      }
    }
    if (Math.random() < dt) w.hits.forEach((_, e) => { if (e.dead) w.hits.delete(e); });
  }

  // ---------- M84 Ballista / Bifurcation Rail-Cannon ----------
  const M84_WIN = 1.6;
  function m84Check(e, A, chain) {
    if (e.dead || !e.m84r || !e.m84b || G.time - e.m84r > M84_WIN || G.time - e.m84b > M84_WIN) return;
    e.m84r = 0; e.m84b = 0; G.m84q.push({ x: e.x, y: e.y, A, chain: chain || 0 });
  }
  function m84Rail(s, e) { e.m84r = G.time; e.chillT = Math.max(e.chillT || 0, 1.6 * (s.amp || 1) * G.stats.chill); m84Check(e, s.atk, s.amp > 1 ? 1 : 0); }
  Wp.custom.chrono = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player, A = atk(s);
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    w.beat = (w.beat || 0) + 1;
    if (w.evo) { // converging hitscan beams: prime both marks at once
      const t = G.findTarget(P.x, P.y, range), tx = t ? t.x : P.x + Math.cos(ang) * range * 0.7, ty = t ? t.y : P.y + Math.sin(ang) * range * 0.7;
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      for (const sg of [-1, 1]) {
        const ox = P.x + nx * 46 * sg, oy = P.y + ny * 46 * sg, a = Math.atan2(ty - oy, tx - ox), L = Math.hypot(tx - ox, ty - oy) + 140;
        const ex = ox + Math.cos(a) * L, ey = oy + Math.sin(a) * L;
        for (const e of G.query((ox + ex) / 2, (oy + ey) / 2, L / 2 + 30)) {
          if (e.dead || segD2(e.x, e.y, ox, oy, ex, ey) > (e.r + 14) ** 2) continue;
          strike(e, 1.65 * A * 0.6, { kind: 'evo', status: ['shock', 2.5] });
          e.chillT = Math.max(e.chillT || 0, 3.2 * G.stats.chill); e.m84r = G.time; e.m84b = G.time; m84Check(e, A, 1);
        }
        G.slashes.push({ x1: ox, y1: oy, x2: ex, y2: ey, t: 0.22, max: 0.22, w: 9, col: '#c8d6ff' });
      }
      FX.ring(tx, ty, '#c8d6ff', 6, 70, 0.25, 4); G.shake(3, ang + Math.PI); play('ballista', 1); return;
    }
    if (w.beat % 2) { // piercing cryo-rails (165%)
      for (let i = 0; i < s.n; i++) {
        const sp = s.speed * G.stats.projSpd, sh = Wp.mkShot(P.x, P.y, ang + (i - (s.n - 1) / 2) * 0.05, sp, 1.65 * A, range / sp, 5, 99, '#bfe4ff', 'rail', G.rollCrit());
        sh.src = 'm84'; sh.atk = A; sh.onHit = m84Rail; sh.evo = true; G.shots.push(sh);
      }
      FX.cone(P.x, P.y, ang, 0.2, '#bfe4ff', 8, 1.8); G.shake(2, ang + Math.PI); play('ballista', 0);
    } else { // concussive blast at the target (145%, 105px)
      const t = G.findTarget(P.x, P.y, range), x = t ? t.x : P.x + Math.cos(ang) * 300, y = t ? t.y : P.y + Math.sin(ang) * 300;
      G.m84q.push({ blast: true, x, y, sx: P.x, sy: P.y, t: 0, T: 0.16, r: 105 * G.stats.area, A });
      play('concuss');
    }
  };
  function segD2(px, py, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = U.clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1); return U.dist2(px, py, x1 + dx * t, y1 + dy * t); }
  function updateM84(dt) {
    let budget = 6;
    for (let i = G.m84q.length - 1; i >= 0; i--) {
      const q = G.m84q[i]; G.tpCtx = q.tp || null; // v1.4 Tech-Part attribution
      if (q.blast) {
        q.t += dt; if (q.t < q.T) continue;
        G.m84q.splice(i, 1);
        hurtIn(q.x, q.y, q.r, 1.45 * q.A, { blast: true, kx: 0, ky: 0 }, e => { e.m84b = G.time; m84Check(e, q.A, 0); });
        FX.ring(q.x, q.y, '#e8e4d8', 8, q.r * 1.2, 0.3, 6); FX.burst(q.x, q.y, '#e8e4d8', 12, 1.3, 0.3, 2); G.shake(3);
        G.slashes.push({ x1: q.sx, y1: q.sy, x2: q.x, y2: q.y, t: 0.08, max: 0.08, w: 3, col: '#e8e4d8' });
        continue;
      }
      if (budget-- <= 0) break; // detonation (250%); Bifurcation chains into nearby primed targets
      G.m84q.splice(i, 1);
      const R = 120 * G.stats.area;
      G.blast(q.x, q.y, R, 2.5 * q.A, '#c8d6ff', true, ['shock', 2.5]);
      FX.ring(q.x, q.y, '#ffffff', 6, R * 1.4, 0.35, 6); heavyHit(7, 0.02); play('m84det');
      if (q.chain && q.chain < 5) for (const n of G.query(q.x, q.y, R * 1.5)) if (!n.dead && (G.time - (n.m84r || -9) < M84_WIN || G.time - (n.m84b || -9) < M84_WIN)) { n.m84r = 0; n.m84b = 0; G.m84q.push({ x: n.x, y: n.y, A: q.A, chain: q.chain + 1 }); FX.arc(q.x, q.y, n.x, n.y, '#c8d6ff', 0.15); }
    }
  }

  // ---------- G7 Hammerfall / Hellstorm Orbital Array ----------
  Wp.custom.mortar = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player, A = atk(s);
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    const t = G.findTarget(P.x, P.y, range), tx = t ? t.x : P.x + Math.cos(ang) * 360, ty = t ? t.y : P.y + Math.sin(ang) * 360;
    const R = 170 * G.stats.area;
    if (!w.evo) {
      const used = new Set(t ? [t] : []);
      for (let i = 0; i < s.n; i++) {
        let x = tx, y = ty;
        if (i) { const o = Wp.nearest(tx, ty, 420, used); if (o) { used.add(o); x = o.x; y = o.y; } else { const a = Math.random() * TAU; x = tx + Math.cos(a) * 180; y = ty + Math.sin(a) * 180; } }
        lob({ kind: 'hf', x, y, t: -i * 0.22, T: 0.95, r: R, dmg: 2.3 * A, burn: 0.7 * A, arc: 260 });
      }
      FX.cone(P.x, P.y, ang, 0.4, '#ff7a2a', 12, 1.6); FX.smoke(P.x, P.y, 4, '#3a332c', 12); G.shake(5, ang + Math.PI); play('hammer');
    } else { // staggered orbital ring around the target
      for (let i = 0; i < s.n; i++) {
        const a = i / s.n * TAU + Math.random() * 0.3, rr = i === 0 ? 0 : 150;
        lob({ kind: 'orb', x: tx + Math.cos(a) * rr, y: ty + Math.sin(a) * rr, t: -i * 0.13, T: 0.55, r: R, dmg: 1.8 * A, burn: 0.7 * A, orbital: true });
      }
      G.shake(4); play('orbital');
    }
  };

  // ---------- VX-00 Sovereign / Zero-Meridian Cross-Cut ----------
  function svMark(e, k, A) {
    e[k] = G.time;
    if (e.svS && e.svV && Math.abs(e.svS - e.svV) < 1 && G.time - Math.min(e.svS, e.svV) < 1.2 && G.sovEvo) {
      e.svS = 0; e.svV = 0; const R = 200 * G.stats.area;
      G.blast(e.x, e.y, R, 2 * A * (1 + 0.06 * (ssE() + ssV())), '#ff4d6d', true, ['scorch', 2, 1]);
      FX.ring(e.x, e.y, '#fff1b8', 8, R * 1.3, 0.4, 7); heavyHit(8, 0.03); play('collapse');
    }
  }
  Wp.custom.sovereign = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player, A = atk(s), E = ssE(), V = ssV();
    G.sovEvo = w.evo; w.bob = (w.bob || 0) + dt;
    const face = G.lastAim !== null && G.lastAim !== undefined ? G.lastAim : P.face, nx = -Math.sin(face), ny = Math.cos(face);
    w.solar = { x: P.x + nx * 34 + Math.cos(w.bob * 3) * 3, y: P.y + ny * 34 + Math.sin(w.bob * 3) * 3 };
    w.voidb = { x: P.x - nx * 34 + Math.cos(w.bob * 3 + 2) * 3, y: P.y - ny * 34 + Math.sin(w.bob * 3 + 2) * 3 };
    // Divine blade (E-track): wide crescent
    const ang = Wp.ready(w, dt, s.cd, range);
    if (ang !== null) {
      w.cyc = (w.cyc || 0) + 1; w.flip = !w.flip;
      const dir = w.flip ? 1 : -1, R = 260 * G.stats.area * (1 + 0.05 * E), dmg = 1.8 * A * (1 + 0.2 * E), span = 2.6; // v1.6: E/V +20% per rank
      const t = w.evo ? G.findTarget(P.x, P.y, range) : null;
      if (t) { const a0 = Math.random() * TAU; sweep({ follow: false, x: t.x, y: t.y, a0, a1: a0 + dir * TAU, R: R * 0.7, T: 0.26, dmg, col: '#fff1b8', status: ['scorch', 2, 1], onHit: e => { svMark(e, 'svS', A); if (E >= 3) LL.Status.apply(e, 'rupture', 4, 2); }, width: 30 }); } // converging strike on the target
      else sweep({ a0: ang - dir * span / 2, a1: ang + dir * span / 2, R, T: 0.22, dmg, col: '#fff1b8', status: ['scorch', 2, 1], onHit: e => { svMark(e, 'svS', A); if (E >= 3) LL.Status.apply(e, 'rupture', 4, 2); }, width: 36 });
      if (E >= 5) sweep({ a0: ang + Math.PI + dir * span / 2, a1: ang + Math.PI - dir * span / 2, R: R * 0.7, T: 0.22, delay: 0.1, dmg: dmg * 0.6, col: '#fff1b8', onHit: e => svMark(e, 'svS', A), width: 24 });
      if (w.evo && w.cyc % 3 === 0 && t) { // cross-screen X slash
        for (const off of [Math.PI / 4, -Math.PI / 4]) {
          const a = face + off, L = 1100, x1 = t.x - Math.cos(a) * L / 2, y1 = t.y - Math.sin(a) * L / 2, x2 = t.x + Math.cos(a) * L / 2, y2 = t.y + Math.sin(a) * L / 2;
          for (const e of G.query(t.x, t.y, L / 2)) if (!e.dead && segD2(e.x, e.y, x1, y1, x2, y2) < (e.r + 22) ** 2) strike(e, 3 * A * (1 + 0.06 * (E + V)), { kind: 'evo' });
          G.slashes.push({ x1, y1, x2, y2, t: 0.35, max: 0.35, w: 16, col: off > 0 ? '#fff1b8' : '#ff4d6d' });
        }
        heavyHit(10, 0.05); play('collapse');
      }
      FX.burst(w.solar.x, w.solar.y, '#fff1b8', 6, 0.8, 0.25, 1.6); play('solar');
    }
    // Void blade (V-track): piercing lances on its own cooldown
    w.cd2 = (w.cd2 || 0) - dt * G.cdTick(w, s.cd2);
    if (w.cd2 <= 0) {
      const a = G.aim(range);
      if (a === null) w.cd2 = 0;
      else {
        w.cd2 = s.cd2;
        const n = s.n + (V >= 5 ? 1 : 0), t = w.evo ? G.findTarget(P.x, P.y, range) : null, src = w.voidb;
        for (let i = 0; i < n; i++) {
          const aa = t ? Math.atan2(t.y - src.y, t.x - src.x) + (i - (n - 1) / 2) * 0.05 : a + (i - (n - 1) / 2) * 0.1, sp = s.speed * G.stats.projSpd;
          const sh = Wp.mkShot(src.x, src.y, aa, sp, 2.4 * A * (1 + 0.2 * V), range * 1.3 / sp, 6, 99, '#ff4d6d', 'lance', G.rollCrit());
          sh.evo = true; sh.src = 'sovereign'; sh.onHit = (q, e) => { svMark(e, 'svV', A); if (V >= 3) LL.Status.apply(e, 'shock', 3); }; G.shots.push(sh);
        }
        FX.ring(src.x, src.y, '#ff4d6d', 4, 40, 0.2, 3); G.shake(2, a + Math.PI); play('voidlance');
      }
    }
  };

  // ---------- VX-09 Cataclysm / Zero-Hour Payload ----------
  Wp.custom.cataclysm = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player, A = atk(s), E = ssE(), V = ssV();
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    for (let i = 0; i < s.n; i++) {
      const a = ang + (i - (s.n - 1) / 2) * 0.35, sp = s.speed * G.stats.projSpd;
      G.spheres.push({ x: P.x + Math.cos(a) * 30, y: P.y + Math.sin(a) * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: range / sp, r: 50, t: 0, chainT: 0.25,
        state: 'fly', A, dmg: 2.8 * A, chain: (s.chain || 5) + Math.floor(V / 2), chainDmg: 1.1 * A * (1 + 0.2 * V), implR: (w.evo ? 280 : 210) * G.stats.area * (1 + 0.05 * E),
        blast: 4 * A * (1 + 0.2 * E), evo: w.evo, ct: 0, E3: E >= 3, V3: V >= 3 });
    }
    FX.cone(P.x, P.y, ang, 0.6, '#ff4d6d', 14, 1.4); G.shake(5, ang + Math.PI); play('cataclysm');
  };
  function sphereChain(sp) {
    const hit = new Set(); let cx = sp.x, cy = sp.y;
    for (let k = 0; k < sp.chain; k++) {
      const n = Wp.nearest(cx, cy, k ? 240 : 300, hit); if (!n) break;
      hit.add(n); FX.arc(cx, cy, n.x, n.y, '#fff1b8', 0.16, 8); strike(n, sp.chainDmg, { kind: 'evo', status: ['shock', sp.V3 ? 3 : 2] }); if (sp.E3) LL.Status.apply(n, 'rupture', 4, 2); cx = n.x; cy = n.y;
    }
    if (hit.size) play('zap');
  }
  function updateSpheres(dt) {
    for (let i = G.spheres.length - 1; i >= 0; i--) {
      const sp = G.spheres[i]; sp.t += dt; G.tpCtx = sp.tp || null; // v1.4 Tech-Part attribution
      if (sp.state === 'fly') {
        sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
        if ((sp.chainT -= dt) <= 0) { sp.chainT = 0.3; sphereChain(sp); } // v1.6: 0.5s -> 0.3s
        let impact = sp.life <= 0 || sp.x < G.B.x0 + 40 || sp.y < G.B.y0 + 40 || sp.x > G.B.x1 - 40 || sp.y > G.B.y1 - 40;
        for (const e of G.query(sp.x, sp.y, sp.r + 40)) if (!e.dead && U.dist2(sp.x, sp.y, e.x, e.y) < (sp.r + e.r) ** 2) { strike(e, sp.dmg, { kind: 'evo', blast: true }); impact = true; break; }
        if (impact) { sp.state = 'collapse'; sp.ct = 0; play('implode'); FX.ring(sp.x, sp.y, '#ff4d6d', sp.implR, 10, 0.55, 5); }
      } else {
        sp.ct += dt;
        // v1.2: thermobaric charge-up only (no gravity pull; X-12 Blackwell is the sole singularity source)
        if (sp.ct >= 0.55) {
          G.spheres.splice(i, 1);
          G.blast(sp.x, sp.y, sp.implR, sp.blast, '#ff4d6d', true, ['scorch', 3, 1.5]);
          FX.ring(sp.x, sp.y, '#fff1b8', 10, sp.implR * 1.45, 0.6, 10); FX.ring(sp.x, sp.y, '#ff4d6d', 20, sp.implR * 1.9, 0.9, 5);
          for (let k = 0; k < 6; k++) { const a = Math.random() * TAU; FX.arc(sp.x, sp.y, sp.x + Math.cos(a) * sp.implR, sp.y + Math.sin(a) * sp.implR, '#fff1b8', 0.2, 8); }
          if (sp.evo) scorch(sp.x, sp.y, sp.implR * 0.6, 0.6 * sp.A, 3.2 * G.stats.dur, 'thermo', '#ff4d6d');
          G.craters.push({ x: sp.x, y: sp.y, r: sp.implR * 0.55, t: 9, max: 9, seed: Math.random() * 99 }); cap('craters', 40);
          heavyHit(14, 0.07); play('collapse');
        }
      }
    }
  }

  // ---------- per-frame ----------
  const baseUpdate = Wp.update;
  Wp.update = dt => {
    if (!G.vortex) G.vortex = [], G.sweeps = [], G.arty = [], G.spheres = [], G.slashes = [], G.m84q = [], G.craters = [];
    baseUpdate(dt); G.tpCtx = null;
    updateArty(dt); updateVortex(dt); updateSweeps(dt); updateM84(dt); updateSpheres(dt); G.tpCtx = null;
    for (let i = G.slashes.length - 1; i >= 0; i--) if ((G.slashes[i].t -= dt) <= 0) G.slashes.splice(i, 1);
    for (let i = G.craters.length - 1; i >= 0; i--) if ((G.craters[i].t -= dt) <= 0) G.craters.splice(i, 1);
    cap('vortex', LL.LIST_CAPS.vortex); cap('sweeps', LL.LIST_CAPS.sweeps); cap('arty', LL.LIST_CAPS.arty); cap('spheres', LL.LIST_CAPS.spheres); cap('slashes', 40);
    if (G.m84q.length > 60) G.m84q.splice(0, G.m84q.length - 60);
  };

  // ---------- rendering ----------
  // under-layer (called from draw.js after pools): scorch craters
  Wp.drawUnder = ctx => {
    for (const c of G.craters || []) {
      if (!G.vis(c.x, c.y, c.r + 20)) continue;
      const k = Math.min(1, c.t / c.max * 1.6);
      ctx.globalAlpha = 0.55 * k; ctx.fillStyle = '#0c0a09'; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.35 * k; ctx.strokeStyle = '#2a1c14'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.92, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) { const a = c.seed + i * 0.9, r0 = c.r * 0.3, r1 = c.r * (0.85 + 0.25 * Math.sin(c.seed + i)); ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * r0, c.y + Math.sin(a) * r0); ctx.lineTo(c.x + Math.cos(a + 0.12) * r1, c.y + Math.sin(a + 0.12) * r1); ctx.stroke(); }
      if (k > 0.4) { // still hot: glow, a ring and its ticks
        const h = (k - 0.4) / 0.6; lighter(ctx); ctx.globalAlpha = h * 0.3; FX.drawGlow(ctx, '#ff7a2a', c.x, c.y, c.r * 0.7); ctx.globalAlpha = h * 0.8; ctx.strokeStyle = '#ff9a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.8, 0, TAU);
        for (let i = 0; i < 10; i++) { const a = c.seed + i / 10 * TAU; ctx.moveTo(c.x + Math.cos(a) * c.r * 0.92, c.y + Math.sin(a) * c.r * 0.92); ctx.lineTo(c.x + Math.cos(a) * c.r * 1.14, c.y + Math.sin(a) * c.r * 1.14); } ctx.stroke(); normal(ctx);
      }
    }
    ctx.globalAlpha = 1;
  };
  function drawArty(ctx, A) {
    for (const m of G.arty) {
      if (m.t < 0) continue;
      const k = Math.min(1, m.t / m.T);
      // impact telegraph (always full strength: it is the readable part)
      ctx.strokeStyle = FX.rgba(m.kind === 'bw' ? '#4f93ea' : '#ff7a2a', 0.35 + 0.5 * k); ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -G.time * 40;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r * (1.15 - 0.15 * k), 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = FX.rgba(m.kind === 'bw' ? '#4f93ea' : '#ff4a2a', 0.06 + 0.12 * k); ctx.beginPath(); ctx.arc(m.x, m.y, m.r * k, 0, TAU); ctx.fill();
      if (m.orbital) { // descending orbital lance
        lighter(ctx); ctx.globalAlpha = A * (0.3 + 0.7 * k);
        ctx.strokeStyle = FX.rgba('#ffcf6a', 0.4); ctx.lineWidth = 10 + 24 * k; ctx.beginPath(); ctx.moveTo(m.x, m.y - 900); ctx.lineTo(m.x, m.y); ctx.stroke();
        ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 2 + 4 * k; ctx.beginPath(); ctx.moveTo(m.x, m.y - 900); ctx.lineTo(m.x, m.y); ctx.stroke();
        FX.drawGlow(ctx, '#ff5a1f', m.x, m.y, 40 + 60 * k); ctx.globalAlpha = 1; normal(ctx); continue;
      }
      const x = U.lerp(m.sx, m.x, k), y = U.lerp(m.sy, m.y, k) - Math.sin(k * Math.PI) * (m.arc || 160), sc = 1 + Math.sin(k * Math.PI) * 0.6;
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(U.lerp(m.sx, m.x, k), U.lerp(m.sy, m.y, k), 9, 5, 0, 0, TAU); ctx.fill();
      const a = Math.atan2(m.y - m.sy - Math.cos(k * Math.PI) * (m.arc || 160) * 2, m.x - m.sx);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(sc, sc);
      if (m.kind === 'bw') { ctx.fillStyle = '#1a1610'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8cc0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 9, G.time * 8, G.time * 8 + 4); ctx.stroke(); }
      else { ctx.fillStyle = '#3a2c1a'; ctx.fillRect(-11, -5, 18, 10); ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(7, -5); ctx.lineTo(7, 5); ctx.fill(); ctx.fillStyle = '#2a2014'; ctx.fillRect(-13, -7, 4, 14); }
      ctx.restore();
      lighter(ctx); ctx.globalAlpha = A; FX.drawGlow(ctx, m.kind === 'bw' ? '#4f93ea' : '#ff7a2a', x, y, 26 * sc); ctx.globalAlpha = 1; normal(ctx);
    }
  }
  function drawVortex(ctx, A) {
    for (const v of G.vortex) {
      if (!G.vis(v.x, v.y, v.r + 40)) continue;
      const grow = Math.min(1, v.t / 0.25), R = v.r * grow, life = 1 - v.t / v.T;
      // lensing disc: dark core with a soft edge (gravity distortion read)
      const g = ctx.createRadialGradient(v.x, v.y, 0, v.x, v.y, R);
      g.addColorStop(0, 'rgba(4,4,6,0.92)'); g.addColorStop(0.28, 'rgba(8,8,10,0.75)'); g.addColorStop(0.7, 'rgba(12,10,8,0.28)'); g.addColorStop(1, 'rgba(12,10,8,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(v.x, v.y, R, 0, TAU); ctx.fill();
      lighter(ctx); ctx.globalAlpha = A;
      for (let i = 0; i < 3; i++) { // inward-travelling distortion rings
        const p = ((G.time * 0.9 + i / 3) % 1), rr = R * (1 - p);
        ctx.strokeStyle = FX.rgba(v.col, 0.35 * p); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(v.x, v.y, rr, 0, TAU); ctx.stroke();
      }
      ctx.save(); ctx.translate(v.x, v.y); ctx.scale(1, 0.42); ctx.rotate(v.rot); // tilted accretion ring
      ctx.strokeStyle = FX.rgba(v.col, 0.55); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, TAU * 0.7); ctx.stroke();
      ctx.strokeStyle = FX.rgba('#fff0c0', 0.8); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0.4, TAU * 0.45); ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 4; i++) { const a = -v.rot * 1.4 + i / 4 * TAU; ctx.strokeStyle = FX.rgba(v.col, 0.35); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(v.x, v.y, R * 0.72, a, a + 0.7); ctx.stroke(); }
      FX.drawGlow(ctx, v.col, v.x, v.y, R * 0.55); FX.drawGlow(ctx, '#fff0c0', v.x, v.y, 10 + 6 * Math.sin(G.time * 14));
      ctx.strokeStyle = FX.rgba(v.col, 0.25 + 0.5 * (1 - life)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(v.x, v.y, R, -Math.PI / 2, -Math.PI / 2 + TAU * life); ctx.stroke();
      ctx.globalAlpha = 1; normal(ctx);
      if (v.evo && v.acc > 0) { ctx.fillStyle = '#fff0c0'; ctx.font = 'bold 12px Bahnschrift, Arial Narrow, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('BANK ' + U.fmt(Math.round(v.acc)), v.x, v.y - R - 8); }
    }
    if (G.pImmune > 0) { const P = G.player; lighter(ctx); ctx.strokeStyle = FX.rgba('#d9a227', 0.6); ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.lineDashOffset = G.time * 30; ctx.beginPath(); ctx.arc(P.x, P.y, P.r + 14, 0, TAU); ctx.stroke(); ctx.setLineDash([]); normal(ctx); }
  }
  function drawSweeps(ctx, A) {
    lighter(ctx); ctx.lineCap = 'round';
    for (const s of G.sweeps) {
      if (s.delay > 0) continue;
      const span = s.a1 - s.a0, dir = Math.sign(span) || 1, fade = s.t > s.T ? 1 - (s.t - s.T) / 0.18 : 1, trail = Math.min(Math.abs(s.cur - s.a0), 1.6);
      const from = s.cur - dir * trail, a0 = Math.min(from, s.cur), a1 = Math.max(from, s.cur);
      ctx.globalAlpha = A * fade;
      // smeared wedge (motion smear) + crescent band at the rim + bright leading edge
      ctx.fillStyle = FX.rgba(s.col, 0.12); ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.arc(s.x, s.y, s.R, a0, a1); ctx.closePath(); ctx.fill();
      for (const [rr, w, al] of [[1, s.width || 30, 0.28], [0.86, (s.width || 30) * 0.45, 0.4], [0.97, 4, 0.95]]) { ctx.strokeStyle = FX.rgba(al > 0.9 ? '#ffffff' : s.col, al); ctx.lineWidth = w; ctx.beginPath(); ctx.arc(s.x, s.y, s.R * rr - (s.width || 30) * 0.3, a0, a1); ctx.stroke(); }
      const bx = s.x + Math.cos(s.cur) * s.R * 0.85, by = s.y + Math.sin(s.cur) * s.R * 0.85;
      ctx.strokeStyle = FX.rgba(s.col, 0.8); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x + Math.cos(s.cur) * s.R * 0.3, s.y + Math.sin(s.cur) * s.R * 0.3); ctx.lineTo(s.x + Math.cos(s.cur) * s.R, s.y + Math.sin(s.cur) * s.R); ctx.stroke();
      FX.drawGlow(ctx, s.col, bx, by, 44);
    }
    for (const q of G.m84q) if (q.blast) { const k = q.t / q.T; ctx.globalAlpha = 1; ctx.strokeStyle = FX.rgba('#e8e4d8', 0.5 + 0.4 * k); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1.2 - 0.2 * k), 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(q.x - 14, q.y); ctx.lineTo(q.x + 14, q.y); ctx.moveTo(q.x, q.y - 14); ctx.lineTo(q.x, q.y + 14); ctx.stroke(); }
    for (const l of G.slashes) {
      const k = l.t / l.max; ctx.globalAlpha = A * k;
      ctx.strokeStyle = FX.rgba(l.col, 0.35); ctx.lineWidth = l.w * 2.2; ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, l.w * 0.3 * k); ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      if (l.w > 8) { const mx = (l.x1 + l.x2) / 2, my = (l.y1 + l.y2) / 2, r = l.w * (1 + 1.6 * (1 - k)); ctx.strokeStyle = FX.rgba(l.col, k); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx, my - r); ctx.lineTo(mx + r, my); ctx.lineTo(mx, my + r); ctx.lineTo(mx - r, my); ctx.closePath(); ctx.stroke(); }
    }
    ctx.globalAlpha = 1; normal(ctx);
  }
  function drawSpheres(ctx, A) {
    for (const sp of G.spheres) {
      if (!G.vis(sp.x, sp.y, sp.implR)) continue;
      const col = '#ff4d6d', k = sp.state === 'collapse' ? sp.ct / 0.55 : 0, r = sp.r * (1 - 0.6 * k);
      if (sp.state === 'collapse') { ctx.strokeStyle = FX.rgba(col, 0.5 + 0.4 * k); ctx.lineWidth = 3; ctx.setLineDash([10, 6]); ctx.lineDashOffset = G.time * 60; ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.implR * (1 - 0.85 * k), 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
      lighter(ctx); ctx.globalAlpha = A;
      FX.drawGlow(ctx, col, sp.x, sp.y, r * 2.4); FX.drawGlow(ctx, '#fff1b8', sp.x, sp.y, r * 0.9);
      ctx.strokeStyle = FX.rgba('#fff1b8', 0.7); ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const a = G.time * (5 + i) + i * 2; ctx.beginPath(); ctx.arc(sp.x, sp.y, r * (0.75 + 0.1 * i), a, a + 1.2); ctx.stroke(); }
      if (sp.state === 'fly') { ctx.strokeStyle = FX.rgba(col, 0.3); ctx.lineWidth = r * 0.9; ctx.beginPath(); ctx.moveTo(sp.x - sp.vx * 0.12, sp.y - sp.vy * 0.12); ctx.lineTo(sp.x, sp.y); ctx.stroke(); }
      ctx.globalAlpha = 1; normal(ctx);
      ctx.fillStyle = '#fff6f0'; ctx.beginPath(); ctx.arc(sp.x, sp.y, r * 0.3, 0, TAU); ctx.fill();
    }
  }
  function drawBlades(ctx, A) {
    for (const w of G.weapons) {
      if (w.id === 'glaive' && w.evo && w.saws) for (const s of w.saws) {
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(G.time * 16); ctx.fillStyle = '#1a2224'; ctx.beginPath(); ctx.arc(0, 0, s.r * 0.7, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d8f4f6'; for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(s.r * 0.3, -3); ctx.lineTo(s.r, 0); ctx.lineTo(s.r * 0.3, 3); ctx.fill(); }
        ctx.restore(); lighter(ctx); ctx.globalAlpha = A; FX.drawGlow(ctx, '#8fd6d8', s.x, s.y, s.r * 1.6); ctx.globalAlpha = 1; normal(ctx);
      }
      if (w.id !== 'sovereign' || !w.solar) continue;
      for (const [b, col, rot] of [[w.solar, '#fff1b8', 0], [w.voidb, '#ff4d6d', Math.PI]]) {
        const P = G.player, a = Math.atan2(b.y - P.y, b.x - P.x) + rot * 0;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a + G.time * (rot ? -2 : 2) * 0.3);
        ctx.fillStyle = '#16130c'; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(0, -6); ctx.lineTo(-11, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(0, -3.5); ctx.lineTo(-8, 0); ctx.lineTo(0, 3.5); ctx.closePath(); ctx.fill();
        ctx.restore(); lighter(ctx); ctx.globalAlpha = A; FX.drawGlow(ctx, col, b.x, b.y, 22); ctx.globalAlpha = 1; normal(ctx);
      }
    }
  }
  const baseDraw = Wp.drawSGrade;
  Wp.drawSGrade = ctx => {
    baseDraw(ctx);
    if (!G.vortex) return;
    const A = LL.FX.vfx();
    drawVortex(ctx, A); drawArty(ctx, A); drawSweeps(ctx, A); drawSpheres(ctx, A); drawBlades(ctx, A);
  };
})(window.LL);

// ================= v1.2 P3 — S/SS combat readability: color-coded shell trails, grade aura, shake clamp =================
(function (LL) {
  const G = LL.G, FX = LL.FX, U = LL.U, Wp = LL.Weapons, TAU = Math.PI * 2;
  const GRADE_COL = { s: '#d9a227', ss: '#ff4d6d' };
  function shellPos(m, k) { return [U.lerp(m.sx, m.x, k), U.lerp(m.sy, m.y, k) - Math.sin(k * Math.PI) * (m.arc || 160)]; }
  function drawTrails(ctx, A) { // fading ember tail behind every lobbed S-Grade shell (Blackwell gold, Hammerfall orange)
    if (!G.arty || !G.arty.length) return;
    ctx.globalCompositeOperation = 'lighter';
    for (const m of G.arty) {
      if (m.t < 0 || m.orbital) continue;
      const col = m.kind === 'bw' ? '#4f93ea' : '#ff7a2a';
      for (let j = 1; j <= 5; j++) {
        const k = (m.t - j * 0.035) / m.T; if (k <= 0) break;
        const [x, y] = shellPos(m, Math.min(1, k)); ctx.globalAlpha = A * (0.55 - j * 0.09); FX.drawGlow(ctx, col, x, y, 16 - j * 2);
      }
      if (m.kind === 'bw') { // corkscrew wake
        ctx.globalAlpha = A * 0.8; ctx.strokeStyle = '#8cc0ff'; ctx.lineWidth = 2; ctx.beginPath();
        for (let j = 0; j <= 14; j++) { const k = Math.max(0, (m.t - j * 0.018) / m.T), [x, y] = shellPos(m, Math.min(1, k)), w = Math.sin(j * 1.25 + G.time * 26) * (3 + j * 0.7); ctx[j ? 'lineTo' : 'moveTo'](x, y + w); }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function drawGradeAura(ctx, A) { // thin rotating crest ring under the operator while an S / SS Primary is equipped
    const w = G.weapons && G.weapons[0], P = G.player; if (!w || !P) return;
    const wd = LL.WEAPONS[w.id], g = wd.ss ? 'ss' : wd.sgrade ? 's' : null; if (!g) return;
    const R = P.r + 18, t = G.time;
    ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
    ctx.strokeStyle = FX.rgba(GRADE_COL[g], 0.45 * A); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(P.x, P.y, R, 0, TAU); ctx.stroke();
    if (g === 'ss') { ctx.strokeStyle = FX.rgba('#fff1b8', 0.4 * A); ctx.lineDashOffset = t * 30; ctx.beginPath(); ctx.arc(P.x, P.y, R + 5, 0, TAU); ctx.stroke(); }
    ctx.setLineDash([]);
    if (w.evo) { ctx.strokeStyle = FX.rgba(GRADE_COL[g], 0.7 * A); ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = t * 2.4 + i * TAU / 3; ctx.beginPath(); ctx.arc(P.x, P.y, R + 10, a, a + 0.35); ctx.stroke(); } }
  }
  const prevDraw = Wp.drawSGrade;
  Wp.drawSGrade = ctx => { if (G.player && G.weapons) { const A = FX.vfx(); drawGradeAura(ctx, A); drawTrails(ctx, A); } prevDraw(ctx); };
  // stacked heavy hits (multi-shell volleys, chained detonations) no longer throw the camera: offsets clamp at 22px
  const baseShake = G.shake;
  G.shake = (mag, ang) => { baseShake(mag, ang); G.shakeX = U.clamp(G.shakeX, -22, 22); G.shakeY = U.clamp(G.shakeY, -22, 22); };
})(window.LL);

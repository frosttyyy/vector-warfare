// LAST LIGHT v0.3.4 — weapon & evolution overhaul: status-on-hit, Ragnarok detonations, Hellfire airburst, Prism Lance refraction,
// Tesla Pylon Grid, Absolute-Zero shatter waves, Event Horizon (single dominant well), Mag-Spike warheads / Hydra Ordnance Array,
// converging Ion Beacon / Solstice supernova, Repulsor A/B rhythm / Aegis Bastion Field. Registers over Weapons.custom.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G, Wp = LL.Weapons, St = LL.Status;
  const play = n => LL.Audio.play(n);
  const CR = '#e8483a';
  function hurtIn(x, y, r, dmg, o) { let sum = 0; for (const e of G.query(x, y, r)) if (!e.dead && U.dist2(x, y, e.x, e.y) < (r + e.r) ** 2) sum += G.hurtEnemy(e, dmg, o) || 0; return sum; }

  // ---------------- status on projectile hit ----------------
  Wp.onShotHit = (s, e) => {
    const k = s.src || s.kind;
    if (k === 'pulse') St.apply(e, 'rupture', 6, 1);
    else if (k === 'helios') {
      const stacks = St.stacks(e, 'rupture');
      if (stacks >= LL.EVOLVED.helios.detonate && !e.dead) { // Ragnarok: detonate ruptured target
        St.clear(e, 'rupture');
        const R = 60 + stacks * 12;
        G.blast(e.x, e.y, R, s.dmg * 0.45 * stacks, CR, stacks >= 5);
        FX.ring(e.x, e.y, '#a9c1f0', 6, R * 1.3, 0.3, 4); play('detonate');
      } else St.apply(e, 'rupture', 6, 2);
    }
    else if (k === 'scatter') St.apply(e, 'bleed', 3, 1);
    else if (k === 'tri') St.apply(e, 'shock', 2);
    else if (k === 'glaive') St.apply(e, 'shock', 2.5);
    else if (k === 'disc') St.apply(e, 'bleed', 4, 2);
    else if (k === 'flak') St.apply(e, 'scorch', 2.6, 1.2);
    if (s.wh) WH[s.wh].hit(s, e);
    // Chain Ricochet synergy: one bounce to a nearby enemy for 60%
    if (G.syn.has('ricochet') && !s.ric && s.kind !== 'missile' && s.kind !== 'flakshell' && s.kind !== 'crescent' && s.kind !== 'disc') {
      const skip = new Set([e]), n = Wp.nearest(e.x, e.y, 260, skip);
      if (n) { const a = Math.atan2(n.y - e.y, n.x - e.x), r = Wp.mkShot(e.x, e.y, a, 900, s.dmg * 0.6, 0.4, Math.max(2.5, s.r * 0.8), 0, s.color, 'bolt', s.crit); r.ric = true; r.src = s.src; G.shots.push(r); }
    }
  };

  // ---------------- Hellfire Airburst ----------------
  Wp.airburst = s => {
    const E = LL.EVOLVED.hellfire, n = E.frags;
    for (let i = 0; i < n; i++) { const a = i / n * U.TAU + U.rand(-0.1, 0.1), f = Wp.mkShot(s.x, s.y, a, U.rand(380, 520) * G.stats.projSpd, E.fragDmg * G.stats.dmg, 0.45, 3.5, 0, '#ff5a1f', 'flak', G.rollCrit()); f.src = 'flak'; f.evo = true; G.shots.push(f); }
    FX.explosion(s.x, s.y, 70, '#ff5a1f'); FX.ring(s.x, s.y, '#ffb04a', 10, 120, 0.3, 4); play('flakburst');
  };

  // ---------------- Prism Lance Array (hitscan refraction) ----------------
  function rayHit(x, y, ang, len, skip) {
    const dx = Math.cos(ang), dy = Math.sin(ang); let best = null, bt = len;
    for (let t = 0; t < len; t += 80) {
      for (const e of G.query(x + dx * (t + 40), y + dy * (t + 40), 140)) { // wide enough for bosses (r ≤ ~110) whose centre sits off the ray
        if (e.dead || (skip && skip.has(e))) continue;
        const ex = e.x - x, ey = e.y - y, along = ex * dx + ey * dy; if (along < 0 || along > bt) continue;
        if ((ex - dx * along) ** 2 + (ey - dy * along) ** 2 < (e.r + 6) ** 2) { bt = along; best = e; }
      }
      if (best) break;
    }
    return { e: best, t: bt };
  }
  function laserHit(e, dmg, crit) {
    G.hurtEnemy(e, dmg * (crit ? G.stats.critMul : 1), { crit, kind: 'evo', status: ['shock', 2.5] });
    if (crit) Wp.chain(e, dmg * 0.6, 3);
    FX.burst(e.x, e.y, '#ffe9a8', 6, 0.8, 0.25, 1.8);
  }
  Wp.prism = (st, ang, range, mx, my) => {
    const dmg = st.dmg * G.stats.dmg, h = rayHit(mx, my, ang, range), x2 = mx + Math.cos(ang) * h.t, y2 = my + Math.sin(ang) * h.t;
    G.lasers.push({ x1: mx, y1: my, x2, y2, t: 0.14, max: 0.14, w: 7, col: '#ff9ad6' });
    if (!h.e) return;
    laserHit(h.e, dmg, G.rollCrit());
    const skip = new Set([h.e]), R = st.refractR * G.stats.range;
    FX.add({ x: x2, y: y2, vx: 0, vy: 0, life: 0.18, max: 0.18, size: 34, color: '#fff6dc', drag: 0, kind: 'flash' });
    for (let i = 0; i < st.refract; i++) {
      const a = ang + (i - (st.refract - 1) / 2) * st.spread, r = rayHit(x2, y2, a, R, skip);
      G.lasers.push({ x1: x2, y1: y2, x2: x2 + Math.cos(a) * r.t, y2: y2 + Math.sin(a) * r.t, t: 0.14, max: 0.14, w: 4, col: ['#ffd35a', '#8fd14f', '#5fa2f0'][i % 3] });
      if (r.e) { skip.add(r.e); laserHit(r.e, dmg * 0.7, G.rollCrit()); }
    }
  };

  // ---------------- Tesla Pylon Grid (Orbit Drone evolution) ----------------
  function segD2(px, py, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = U.clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1); return U.dist2(px, py, x1 + dx * t, y1 + dy * t); }
  function pylonGrid(w, dt) {
    const s = Wp.stats(w), P = G.player; w.orbs = [];
    w.arcT = (w.arcT || 0) - dt * G.cdTick(w, s.arcCd);
    if (w.arcT <= 0) {
      w.arcT = s.arcCd;
      const mine = G.pylons.filter(p => p.w === w);
      if (mine.length >= s.n) G.pylons.splice(G.pylons.indexOf(mine[0]), 1);
      const a = Math.random() * U.TAU, d = U.rand(60, 150);
      G.pylons.push({ w, x: U.clamp(P.x + Math.cos(a) * d, G.B.x0 + 60, G.B.x1 - 60), y: U.clamp(P.y + Math.sin(a) * d, G.B.y0 + 60, G.B.y1 - 60), t: s.life * G.stats.dur, tick: 0, ph: Math.random() * 6 });
      FX.ring(G.pylons[G.pylons.length - 1].x, G.pylons[G.pylons.length - 1].y, s.color, 4, 60, 0.3, 3); play('pylon');
    }
    const mine = G.pylons.filter(p => p.w === w), dmg = s.dmg * G.stats.dmg * G.stats.zap;
    for (const p of mine) {
      p.t -= dt; p.tick -= dt;
      for (let j = G.eshots.length - 1; j >= 0; j--) { const b = G.eshots[j]; if (U.dist2(p.x, p.y, b.x, b.y) < s.zapR * s.zapR) { FX.arc(p.x, p.y, b.x, b.y, s.color, 0.1, 4); G.eshots[j] = G.eshots[G.eshots.length - 1]; G.eshots.pop(); } }
    }
    if (!w.gridT || (w.gridT -= dt) <= 0) { // tether lines: pylon ring + link to the Operator
      w.gridT = s.tick;
      const pts = mine.concat([{ x: P.x, y: P.y }]);
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j]; if (U.dist2(a.x, a.y, b.x, b.y) > 420 * 420) continue;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, r = Math.hypot(a.x - b.x, a.y - b.y) / 2 + 20;
        for (const e of G.query(mx, my, r)) if (!e.dead && segD2(e.x, e.y, a.x, a.y, b.x, b.y) < (s.tetherW + e.r) ** 2) { G.hurtEnemy(e, dmg * s.tick * 4, { silent: true, kind: 'evo', status: ['shock', 2] }); if (!e.boss) e.stunT = Math.max(e.stunT || 0, 0.2); }
      }
      if (mine.length) play('tesla');
    }
    for (let i = G.pylons.length - 1; i >= 0; i--) if (G.pylons[i].t <= 0) { const p = G.pylons[i]; FX.ring(p.x, p.y, s.color, 4, 90, 0.35, 3); G.pylons.splice(i, 1); }
  }
  Wp.custom.orbit = (w, dt) => w.evo ? pylonGrid(w, dt) : Wp.updateOrbit(w, dt);

  // ---------------- Absolute-Zero shatter waves ----------------
  const baseCryo = Wp.custom.cryo;
  Wp.custom.cryo = (w, dt) => {
    baseCryo(w, dt);
    if (!w.evo) return;
    const s = Wp.stats(w), P = G.player;
    w.waveT = (w.waveT === undefined ? s.waveCd : w.waveT) - dt * G.cdTick(w, s.waveCd);
    if (w.waveT > 0) return;
    w.waveT = s.waveCd;
    const R = s.waveR * G.stats.area;
    FX.ring(P.x, P.y, '#f2f7f0', P.r, R, 0.45, 6); FX.ring(P.x, P.y, '#c9ddd2', P.r, R * 0.8, 0.35, 3); play('freeze');
    for (const e of G.query(P.x, P.y, R)) {
      if (e.dead || U.dist2(P.x, P.y, e.x, e.y) > (R + e.r) ** 2) continue;
      if (e.frozenT > 0) { G.hurtEnemy(e, s.shardDmg * 3 * G.stats.dmg, { kind: 'cryo' }); if (!e.dead) e.frozenT = 0; FX.burst(e.x, e.y, '#f2f7f0', 10, 1.2); }
      else if (e.chillT > 0) St.apply(e, 'freeze', s.freeze * G.stats.dur);
      else St.apply(e, 'chill', 2);
    }
  };

  // ---------------- Event Horizon Launcher: one dominant well ----------------
  const baseSing = Wp.custom.singularity;
  Wp.custom.singularity = (w, dt) => {
    if (!w.evo) return baseSing(w, dt);
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    if (G.wells.some(x => x.eh && x.w === w)) { w.cd = Math.max(w.cd, 0.2); return; } // only one horizon at a time
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    const t = G.findTarget(P.x, P.y, range), dist = t ? Math.min(range, U.dist(P.x, P.y, t.x, t.y)) : range * 0.7;
    G.wells.push({ eh: true, w, x: P.x, y: P.y, sx: P.x, sy: P.y, tx: P.x + Math.cos(ang) * dist, ty: P.y + Math.sin(ang) * dist, t: 0, fly: dist / (s.speed * G.stats.projSpd), state: 'fly',
      pullR: s.pullR * G.stats.area, pullT: s.pullT * G.stats.dur, dmg: s.dmg * G.stats.dmg, evo: true, color: s.color, crit: G.rollCrit(), tick: 0, acc: 0 });
    play('horizon');
  };
  function updateHorizon(dt) {
    for (let i = G.wells.length - 1; i >= 0; i--) {
      const wl = G.wells[i]; if (!wl.eh) continue; G.tpCtx = wl.tp || null; // v1.4 Tech-Part attribution
      wl.t += dt;
      if (wl.state === 'fly') {
        const k = Math.min(1, wl.t / wl.fly); wl.x = U.lerp(wl.sx, wl.tx, k); wl.y = U.lerp(wl.sy, wl.ty, k);
        if (k >= 1) { wl.state = 'pull'; wl.t = 0; FX.ring(wl.x, wl.y, wl.color, wl.pullR, 10, 0.5, 5); play('gravitize'); G.shake(5); }
        continue;
      }
      const E = LL.EVOLVED.horizon; wl.tick -= dt;
      for (const e of G.query(wl.x, wl.y, wl.pullR)) {
        if (e.dead) continue;
        const dx = wl.x - e.x, dy = wl.y - e.y, d = Math.hypot(dx, dy) || 1; if (d > wl.pullR + e.r) continue;
        const v = E.force * (e.boss ? 0.12 : 1) * (0.3 + 1 - d / wl.pullR); if (d > 8) { e.x += dx / d * v * dt; e.y += dy / d * v * dt; }
        if (wl.tick <= 0) wl.acc += G.hurtEnemy(e, wl.dmg, { silent: true, kind: 'evo', status: ['grav', 4, 1] }) || 0;
      }
      if (wl.tick <= 0) wl.tick = E.tick;
      for (let q = 0; q < 3; q++) if (Math.random() < dt * 45 * FX.vfx()) { const a = Math.random() * U.TAU, r = wl.pullR * U.rand(0.5, 1); FX.add({ x: wl.x + Math.cos(a) * r, y: wl.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2 - Math.sin(a) * 160, vy: -Math.sin(a) * r * 2 + Math.cos(a) * 160, life: 0.45, max: 0.45, size: 2.2, color: Math.random() < 0.5 ? wl.color : '#fff0c0', drag: 0, kind: 'streak' }); }
      if (wl.t >= wl.pullT) { // collapse: 100% of lifetime damage + Gravitized II
        const R = wl.pullR * 1.15, dmg = wl.acc + wl.dmg * 2;
        G.blast(wl.x, wl.y, R, dmg * (wl.crit ? G.stats.critMul : 1), wl.color, true);
        for (const e of G.query(wl.x, wl.y, R * 1.25)) if (!e.dead && U.dist2(wl.x, wl.y, e.x, e.y) < (R * 1.25) ** 2) St.apply(e, 'grav', 6, 2);
        for (const [r1, life, w, c] of [[R * 0.4, 0.3, 10, '#fff0c0'], [R * 1.4, 0.55, 7, wl.color], [R * 2.2, 0.9, 4, '#ffd07a'], [R * 3, 1.2, 2, '#fff0c0']]) FX.ring(wl.x, wl.y, c, 8, r1, life, w);
        FX.burst(wl.x, wl.y, '#fff0c0', 50, 2.8, 0.7, 2.4); FX.burst(wl.x, wl.y, wl.color, 40, 1.8, 0.9, 3);
        if (LL.Save.data.settings.damageNumbers) FX.num(wl.x, wl.y - 30, dmg, 'evo', null);
        G.hitstop = Math.max(G.hitstop, 0.08); G.shake(14); play('collapse');
        G.wells.splice(i, 1);
      }
    }
  }

  // ---------------- Mag-Spike warheads / Hydra Ordnance Array ----------------
  const WH = {
    corrosive: { col: '#b9e86a', mul: 0.9, hit: (s, e) => St.apply(e, 'corrode', 4) },
    frag: { col: '#ff8a3d', mul: 0.8, hit: (s, e) => { G.blast(s.x, s.y, 55 * G.stats.area, s.dmg * 0.6, '#ff8a3d'); } },
    thermite: { col: '#ff5a1f', mul: 0.85, hit: (s, e) => St.apply(e, 'scorch', 3, 1.3) },
    sabot: { col: '#cfd6dc', mul: 2.2, hit: (s, e) => { FX.burst(e.x, e.y, '#ffffff', 8, 1.2, 0.2, 1.6); } }
  };
  const WH_KEYS = Object.keys(WH);
  Wp.custom.magspike = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    if (!w.evo) {
      const mix = U.shuffle(WH_KEYS.slice()); // varied volley: each warhead type before repeats
      for (let i = 0; i < s.n; i++) {
        const k = mix[i % 4], d = WH[k], a = ang + (i - (s.n - 1) / 2) * 0.24 + U.rand(-0.05, 0.05), sp = s.speed * G.stats.projSpd * (k === 'sabot' ? 1.6 : 1);
        const sh = Wp.mkShot(P.x + Math.cos(a) * 14, P.y + Math.sin(a) * 14, a, sp, s.dmg * d.mul * G.stats.dmg, range / sp * 1.5, k === 'sabot' ? 3.6 : 2.8, (k === 'sabot' ? 1 : 0) + G.stats.bonusPierce, d.col, k === 'sabot' ? 'sabot' : 'needle', G.rollCrit());
        sh.wh = k; sh.src = 'magspike'; G.shots.push(sh);
      }
      play('warhead');
      return;
    }
    const sp = s.speed * G.stats.projSpd;
    for (let i = 0; i < s.n; i++) { // agile micro-missiles
      const a = ang + (i - 1) * 0.6, m = Wp.mkShot(P.x, P.y, a, sp, s.dmg * G.stats.dmg, range / sp * 1.8, 3.5, 0, '#e8d08a', 'missile', G.rollCrit());
      m.blastR = 50 * G.stats.area; m.evo = true; m.boomCol = '#ffcf6a'; G.shots.push(m);
    }
    const sg = Wp.mkShot(P.x, P.y, ang, sp * 0.55, s.siegeDmg * G.stats.dmg, range / (sp * 0.55) * 1.6, 8, 0, '#ff7a2a', 'missile', G.rollCrit());
    sg.siege = true; sg.blastR = s.siegeR * G.stats.area; sg.evo = true; sg.boomCol = '#ff7a2a'; sg.blastSt = ['scorch', 3, 1.5];
    sg.onBoom = b => { // splits into 2 secondary seekers
      FX.ring(b.x, b.y, '#fff0c0', 10, b.blastR * 1.6, 0.6, 7); G.shake(8); play('siege');
      for (const sgn of [-1, 1]) { const c = Wp.mkShot(b.x, b.y, Math.random() * U.TAU, 420, b.dmg * 0.4, 1.8, 4, 0, '#ffcf6a', 'missile', false); c.blastR = 60 * G.stats.area; c.evo = true; G.shots.push(c); }
    };
    G.shots.push(sg);
    FX.cone(P.x, P.y, ang + Math.PI, 0.9, '#5a4a3a', 8, 0.7); FX.smoke(P.x, P.y, 3, '#3a332c', 10); G.shake(3, ang + Math.PI); play('hydra');
  };

  // ---------------- Ion Beacon (converging beams) / Solstice (tracking supernova) ----------------
  Wp.custom.ionbeacon = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    const t = G.findTarget(P.x, P.y, range), x = t ? t.x : P.x + Math.cos(ang) * 220, y = t ? t.y : P.y + Math.sin(ang) * 220;
    if (!w.evo) G.ions.push({ kind: 'conv', x, y, n: s.n, R0: LL.WEAPONS.ionbeacon.convR * G.stats.area, t: 0, life: LL.WEAPONS.ionbeacon.life * G.stats.dur, r: LL.WEAPONS.ionbeacon.beamR * G.stats.area, dmg: s.dmg * G.stats.dmg * G.stats.zap, tick: 0, rot: Math.random() * U.TAU });
    else G.ions.push({ kind: 'sol2', x, y, tgt: t, n: s.n, R0: 260, t: 0, conv: s.conv, strikeT: s.strikeT * G.stats.dur, r: s.strikeR * G.stats.area, dmg: s.dmg * G.stats.dmg * G.stats.zap, tick: 0, rot: Math.random() * U.TAU, struck: false });
    play(w.evo ? 'solstice' : 'ion');
  };
  Wp.ionPts = b => { const k = b.kind === 'conv' ? Math.min(1, b.t / b.life) : Math.min(1, b.t / b.conv), R = b.R0 * (1 - k) ** 1.4, out = []; for (let i = 0; i < b.n; i++) { const a = b.rot + i * U.TAU / b.n; out.push([b.x + Math.cos(a) * R, b.y + Math.sin(a) * R]); } return out; };
  function scorchPool(x, y, r, dps, t) { let n = 0; for (const q of G.pools) if (q.src === 'ion') n++; if (n < 34) G.pools.push({ src: 'ion', x, y, r, t, max: t, dps, tick: 0, color: '#ffb347' }); }
  function updateIons2(dt) {
    for (let i = G.ions.length - 1; i >= 0; i--) {
      const b = G.ions[i]; if (b.kind !== 'conv' && b.kind !== 'sol2') continue; G.tpCtx = b.tp || null; // v1.4 Tech-Part attribution
      b.t += dt; b.tick -= dt; b.rot += dt * (b.kind === 'conv' ? 1.6 : 2.4);
      if (b.kind === 'conv') {
        const n = Wp.nearest(b.x, b.y, 260); if (n) { const dx = n.x - b.x, dy = n.y - b.y, d = Math.hypot(dx, dy) || 1; b.x += dx / d * 60 * dt; b.y += dy / d * 60 * dt; }
        const k = Math.min(1, b.t / b.life), r = b.r * (1 + k * 1.2);
        if (b.tick <= 0) { b.tick = 0.2; for (const [x, y] of Wp.ionPts(b)) hurtIn(x, y, r, b.dmg * 0.22 * (1 + k), { silent: true, status: ['scorch', 1.5, 0.6] }); }
        if (b.t >= b.life) { // thermal blast
          const R = 60 + 22 * b.n;
          G.blast(b.x, b.y, R * G.stats.area, b.dmg * 1.4 * b.n, '#ffb347', b.n >= 3, ['scorch', 3, 1]);
          FX.ring(b.x, b.y, '#fff0c0', 8, R * 1.6, 0.4, 5); scorchPool(b.x, b.y, R * 0.6, b.dmg * 0.5, 2); play('thermal');
          G.ions.splice(i, 1);
        }
      } else {
        if (b.t < b.conv) {
          if (b.tgt && !b.tgt.dead) { const dx = b.tgt.x - b.x, dy = b.tgt.y - b.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, LL.EVOLVED.solstice.track * dt); b.x += dx / d * v; b.y += dy / d * v; }
          else b.tgt = Wp.nearest(b.x, b.y, 300);
          if (b.tick <= 0) { b.tick = 0.2; for (const [x, y] of Wp.ionPts(b)) hurtIn(x, y, 36, b.dmg * 0.1, { silent: true, kind: 'evo', status: ['scorch', 2, 1] }); }
        } else {
          if (!b.struck) { // supernova collapse
            b.struck = true;
            G.blast(b.x, b.y, b.r * 1.6, b.dmg * 1.6, '#ffe08a', true, ['scorch', 4, 1.5]);
            for (const [r1, life, w, c] of [[b.r * 0.5, 0.25, 12, '#fff6dc'], [b.r * 2.2, 0.6, 8, '#ffe08a'], [b.r * 3.4, 1.0, 3, '#ff7a2a']]) FX.ring(b.x, b.y, c, 6, r1, life, w);
            for (let k = 0; k < 8; k++) { const a = k / 8 * U.TAU; scorchPool(b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r, 44, b.dmg * 0.4, 2.8); }
            G.shake(12); G.hitstop = Math.max(G.hitstop, 0.06); play('collapse');
          }
          if (b.tick <= 0) { b.tick = 0.15; hurtIn(b.x, b.y, b.r, b.dmg * 0.1, { silent: true, kind: 'evo' }); }
          if (b.t > b.conv + b.strikeT) G.ions.splice(i, 1);
        }
      }
    }
  }

  // ---------------- Repulsor A/B rhythm / Aegis Bastion Field ----------------
  const weak = b => !b.rail && b.r <= 6.5;
  function pulse(kind, R, dmg, col) {
    const P = G.player;
    if (kind === 'A') { // kinetic burst + knockback
      FX.ring(P.x, P.y, col, P.r, R, 0.35, 6); FX.ring(P.x, P.y, '#fff0c0', P.r, R * 0.8, 0.25, 2);
      for (const e of G.query(P.x, P.y, R)) { if (e.dead || U.dist2(P.x, P.y, e.x, e.y) > (R + e.r) ** 2) continue; const a = Math.atan2(e.y - P.y, e.x - P.x); G.hurtEnemy(e, dmg, { silent: true, kx: Math.cos(a) * 460, ky: Math.sin(a) * 460 }); }
      if (LL.A27) LL.A27.slam(P, R, dmg); // v2.6.2
      play('bastionA');
    } else if (kind === 'B') { // cryo-static: heavy chill, strips weak rounds
      FX.ring(P.x, P.y, '#c9ddd2', P.r, R * 1.1, 0.45, 5); FX.ring(P.x, P.y, '#8fd6d8', P.r, R * 0.7, 0.3, 2);
      for (const e of G.query(P.x, P.y, R * 1.1)) { if (e.dead || U.dist2(P.x, P.y, e.x, e.y) > (R * 1.1 + e.r) ** 2) continue; G.hurtEnemy(e, dmg * 0.35, { silent: true, kind: 'cryo' }); St.apply(e, 'chill', 2.4 * G.stats.chill); }
      for (let j = G.eshots.length - 1; j >= 0; j--) { const b = G.eshots[j]; if (weak(b) && U.dist2(P.x, P.y, b.x, b.y) < (R * 1.1) ** 2) { FX.burst(b.x, b.y, '#c9ddd2', 3, 0.4); G.eshots[j] = G.eshots[G.eshots.length - 1]; G.eshots.pop(); } }
      play('bastionB');
    } else { // C: overload discharge arcs across slowed targets
      let n = 0;
      for (const e of G.query(P.x, P.y, R * 1.5)) {
        if (e.dead || n >= LL.EVOLVED.nova.arcs || !(e.chillT > 0 || e.frozenT > 0 || St.has(e, 'grav'))) continue;
        n++; FX.arc(P.x, P.y, e.x, e.y, '#8fd6d8', 0.16, 8); G.hurtEnemy(e, dmg * 1.4 * G.stats.zap, { silent: true, kind: 'evo', status: ['shock', 2.5] });
      }
      FX.ring(P.x, P.y, '#8fd6d8', P.r, R * 0.5, 0.2, 4); play('overload');
    }
  }
  Wp.custom.repulsor = (w, dt) => {
    const s = Wp.stats(w), P = G.player;
    if (!w.evo) {
      w.cd -= dt * G.cdTick(w, s.cd); if (w.cd > 0) return;
      w.cd = s.cd; w.beat = (w.beat || 0) + 1;
      pulse(w.beat % 2 ? 'A' : 'B', s.pulseR * G.stats.area, s.dmg * G.stats.dmg, s.color);
      return;
    }
    const R = s.auraR * G.stats.area; w.auraR = R;
    for (const e of G.query(P.x, P.y, R)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < (R + e.r) ** 2) e.chillT = Math.max(e.chillT || 0, 0.3);
    for (let j = G.eshots.length - 1; j >= 0; j--) { const b = G.eshots[j]; if (weak(b) && U.dist2(P.x, P.y, b.x, b.y) < R * R) { FX.burst(b.x, b.y, s.color, 3, 0.4); G.eshots[j] = G.eshots[G.eshots.length - 1]; G.eshots.pop(); } }
    w.cd -= dt * G.cdTick(w, s.beat); if (w.cd > 0) return;
    w.cd = s.beat; w.beat = ((w.beat || 0) + 1) % 3; w.beatFlash = 0.25;
    pulse('ABC'[w.beat], R * 1.05, s.dmg * G.stats.dmg, s.color);
  };

  // ---------------- per-frame ----------------
  function updateLasers(dt) { for (let i = G.lasers.length - 1; i >= 0; i--) if ((G.lasers[i].t -= dt) <= 0) G.lasers.splice(i, 1); }
  const baseUpdate = Wp.update;
  Wp.update = dt => { baseUpdate(dt); G.tpCtx = null; updateHorizon(dt); updateIons2(dt); G.tpCtx = null; updateLasers(dt); for (let i = G.pylons.length - 1; i >= 0; i--) if (!G.weapons.includes(G.pylons[i].w)) G.pylons.splice(i, 1); };
})(window.LL);

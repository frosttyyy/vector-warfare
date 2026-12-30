// VECTOR WARFARE v2.6.2 — second layer for the older weapons (LL.A27). Loads after time27.js; looks are in js/render/look27.js.
// Every standard weapon keeps its attack and gains one thing that pays off for staying on target or for placing shots well.
// Damage is a share of the weapon's own hit, so upgrades, Tech-Parts and the damage report count it as that weapon.
(function (LL) {
  const A = LL.A27 = {}, G = LL.G, U = LL.U, FX = LL.FX, Wp = LL.Weapons, St = LL.Status, TAU = U.TAU, play = (n, v) => LL.Audio.play(n, v);
  A.N = {
    pulse: { darts: 12, rip: 0.3, out: 4, outK: 0.6 }, scatter: { every: 3, k: 5, pierce: 2 }, tri: { hits: 3, win: 0.5, k: 1.5, r: 95 }, orbit: { cd: 1.1, range: 340, k: 0.6 },
    mass: { n: 5, k: 0.45 }, link: { t: 0.9, tick: 0.25, k: 0.28, end: 0.6, w: 16, cap: 16 }, grind: { t: 0.6, tick: 0.12, k: 0.35 }, ice: { every: 0.16, t: 2.6, cap: 16 }, pin: 0.5,
    rod: { t: 2.4, tick: 0.3, k: 0.18, reach: 300, cap: 8 }, sat: { n: 4, win: 0.7, near: 120, r: 150, k: 1.8 }, slam: { r: 0.5, k: 1.7 }, tear: { every: 6, len: 400, r: 115, t: 4, in: 2.5, tick: 0.4, k: 0.5, pull: 70, slow: 0.6, slowBoss: 0.85, take: 0.15, max: 3 }
  };
  const N = A.N, fresh = () => ({ links: [], grind: [], ice: [], rods: [], booms: [], slabs: [], cuts: [] });
  A.st = () => G.a27 || (G.a27 = fresh());
  const baseNew = G.newRun; G.newRun = (...a) => { G.a27 = fresh(); return baseNew(...a); };
  const seg2 = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy || 1, t = U.clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1); return U.dist2(px, py, x1 + dx * t, y1 + dy * t); };
  const along = (x1, y1, x2, y2, w, fn) => { const r = Math.hypot(x2 - x1, y2 - y1) / 2 + w + 30; for (const e of G.query((x1 + x2) / 2, (y1 + y2) / 2, r)) if (!e.dead && seg2(e.x, e.y, x1, y1, x2, y2) < (w + e.r) ** 2) fn(e); };
  const cap = (L, n) => { if (L.length > n) L.splice(0, L.length - n); };
  const as = (w, fn) => { const p = G.tpCtx; G.tpCtx = w || null; try { fn(); } finally { G.tpCtx = p; } }; // run a hit in a weapon's name

  // ---------------- hits ----------------
  const baseHit = Wp.onShotHit;
  Wp.onShotHit = (s, e) => {
    baseHit(s, e); if (s.a27) { if (s.a27 === 'mass') St.apply(e, 'grav', 2, 1); else if (s.a27 === 'breach') { St.apply(e, 'stagger', 1.6); if (!e.boss) { e.stunT = Math.max(e.stunT || 0, 0.35); const v = Math.hypot(s.vx, s.vy) || 1; G.hurtEnemy(e, s.dmg * 0.05, { silent: true, kx: s.vx / v * 520, ky: s.vy / v * 520 }); } FX.ring(e.x, e.y, '#ffb45a', 8, 70, 0.22, 5); G.shake(2); } return; }
    const w = s.tp; if (e.dead || !w || w.evo) return;
    if (s.src === 'pulse' && s.kind === 'gauss') { // darts stay in the plate until the rail's magnets rip them out
      e.dart27 = (e.dart27 || 0) + 1; e.dartT = G.time + 3; if (e.dart27 < N.pulse.darts) return; e.dart27 = 0;
      G.hurtEnemy(e, s.dmg * N.pulse.rip * N.pulse.darts, { kind: 'evo' }); FX.ring(e.x, e.y, '#a9c1f0', 6, e.r + 46, 0.28, 6); FX.burst(e.x, e.y, '#dbe6ff', 10, 1.2, 0.3, 2); play('ripcord');
      const skip = new Set([e]); for (let i = 0; i < N.pulse.out; i++) { const t = Wp.nearest(e.x, e.y, 320, skip); if (t) skip.add(t); const q = Wp.mkShot(e.x, e.y, t ? Math.atan2(t.y - e.y, t.x - e.x) : Math.random() * TAU, 1100, s.dmg * N.pulse.outK, 0.35, 3, 0, '#a9c1f0', 'needle', false); q.a27 = 'dart'; G.shots.push(q); }
    } else if (s.src === 'tri') { // three rounds on one target inside half a second fix its position
      if (G.time - (e.tri27t || -9) > N.tri.win) e.tri27 = 0; e.tri27t = G.time; e.tri27 = (e.tri27 || 0) + 1; if (e.tri27 < N.tri.hits) return; e.tri27 = 0;
      G.blast(e.x, e.y, N.tri.r * G.stats.area, s.dmg * N.tri.k, '#f08ac8', false, ['shock', 2]); FX.ring(e.x, e.y, '#ffd0ec', 90, 20, 0.22, 6); FX.ring(e.x, e.y, '#f08ac8', 10, N.tri.r * 1.2, 0.34, 6); play('triBeacon');
    } else if (s.wh === 'sabot' && !e.boss) { // nailed to the floor, the nearest hostile is reeled in on the same cable
      e.stunT = Math.max(e.stunT || 0, N.pin); e.pin27 = G.time + 0.7; e.pinA = Math.atan2(s.vy, s.vx); const t = Wp.nearest(e.x, e.y, 170, new Set([e])); if (t && !t.boss) { const d = U.dist(t.x, t.y, e.x, e.y), k = Math.max(0, d - e.r - t.r - 6) * 0.6 / (d || 1); t.x += (e.x - t.x) * k; t.y += (e.y - t.y) * k; e.pinTo = t; }
    }
  };

  // Scattergun: every third blast is a breaching slug on top of the pellets
  const LO = LL.Loadout, baseVolley = LO.onVolley;
  LO.onVolley = w => {
    baseVolley(w); if (w.id !== 'scatter' || w.evo || (w.br27 = (w.br27 || 0) + 1) % N.scatter.every) return;
    const st = Wp.stats(w), P = G.player, a = G.aim(st.range * G.stats.range); if (a === null) return; const sp = st.speed * 1.3 * G.stats.projSpd;
    const s = Wp.mkShot(P.x + Math.cos(a) * 20, P.y + Math.sin(a) * 20, a, sp, st.dmg * N.scatter.k * G.stats.dmg, st.range * G.stats.range * 1.3 / sp, 8, N.scatter.pierce + G.stats.bonusPierce, '#ffb45a', 'slug', G.rollCrit()); s.src = 'scatter'; s.a27 = 'breach'; G.shots.push(s);
    FX.muzzle(s.x, s.y, a, '#ffd08a', 120); G.shake(4, a + Math.PI); play('slug');
  };

  // Hornet Nest: four warheads on one spot set each other off
  const baseSeek = Wp.custom.seeker;
  Wp.custom.seeker = (w, dt) => { const n = G.shots.length; baseSeek(w, dt); for (let i = n; i < G.shots.length; i++) if (G.shots[i].kind === 'missile') G.shots[i].onBoom = A.saturate; };
  A.saturate = s => {
    const B = A.st().booms, now = G.time; for (let i = B.length - 1; i >= 0; i--) if (now - B[i].t > N.sat.win) B.splice(i, 1); B.push({ x: s.x, y: s.y, t: now });
    const near = B.filter(b => U.dist2(b.x, b.y, s.x, s.y) < N.sat.near ** 2); if (near.length < N.sat.n) return; for (const b of near) B.splice(B.indexOf(b), 1);
    let x = 0, y = 0; for (const b of near) { x += b.x / near.length; y += b.y / near.length; } G.blast(x, y, N.sat.r * G.stats.area, s.dmg * N.sat.k, '#ff7a2a', true, ['scorch', 2.5, 1]); FX.ring(x, y, '#ffe0a0', 16, N.sat.r * 1.35, 0.42, 7); G.shake(6); play('satchel');
  };

  // Sinkhole: what was pulled in is thrown back out
  A.shards = wl => { const a0 = Math.random() * TAU; for (let i = 0; i < N.mass.n; i++) { const s = Wp.mkShot(wl.x, wl.y, a0 + i / N.mass.n * TAU, 620, wl.dmg * N.mass.k, 0.55, 7, 3, '#f0a848', 'slug', false); s.a27 = 'mass'; s.tp = wl.tp || null; G.shots.push(s); } };

  // Stray Current: the arc stays lit between the hostiles it welded together
  A.link = (w, a, b, dmg) => { const L = A.st().links; L.push({ w, a, b, dmg, t: N.link.t, tick: N.link.tick, s: Math.random() * 99 }); cap(L, N.link.cap); };
  // Loose Teeth: a disc that meets an elite or commander digs in before it moves on. True = the disc is taken over.
  A.grind = (s, e) => { if (!(e.boss || e.elite) || e.dead || s.dug || A.st().grind.length >= 8) return false; s.dug = true; s.hits.add(e); const g = { s: Object.assign({}, s), e, a: Math.atan2(s.y - e.y, s.x - e.x), t: N.grind.t, tick: 0, w: s.tp }; s.life = -2; A.st().grind.push(g); return true; };
  // Lightning Rod: rods stay upright and carry current between them
  A.plant = o => { if (o.skill) return; const L = A.st().rods; L.push({ x: o.x, y: o.y, t: N.rod.t * (G.stats.dur || 1), max: N.rod.t * (G.stats.dur || 1), dmg: o.dmg, w: o.tp, lance: o.lance }); cap(L, N.rod.cap); };
  // Cold Snap: coolant freezes to the floor
  const baseCryo = Wp.custom.cryo;
  Wp.custom.cryo = (w, dt) => {
    baseCryo(w, dt); if (w.sprayT > 0) w.sprayT -= dt; else return; w.iceT = (w.iceT || 0) - dt; if (w.iceT > 0) return; w.iceT = N.ice.every;
    const P = G.player, L = A.st().ice, R = Wp.stats(w).range * G.stats.spray * LL.A20.CRYO.range, a = w.ang + U.rand(-0.5, 0.5), d = R * U.rand(0.35, 0.9), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d, r = U.rand(52, 78) * G.stats.area;
    const old = L.find(i => U.dist2(i.x, i.y, x, y) < (r * 0.7) ** 2); if (old) { old.t = Math.max(old.t, N.ice.t * 0.85); return; } L.push({ x, y, r, t: N.ice.t, max: N.ice.t, v: Math.random() * 4 | 0 }); cap(L, N.ice.cap);
  };
  // Stand Clear: the kinetic pulse slams what stands close
  A.slam = (P, R, dmg) => { for (const e of G.query(P.x, P.y, R * N.slam.r)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < (R * N.slam.r + e.r) ** 2) { G.hurtEnemy(e, dmg * (N.slam.k - 1), { silent: true }); St.apply(e, 'stagger', 1.5); } A.st().slabs.push({ x: P.x, y: P.y, R, t: 0, T: 0.42, s: Math.random() * 9 }); };
  // Orbit Drone: the drones carry cutters
  const baseOrbit = Wp.custom.orbit;
  Wp.custom.orbit = (w, dt) => {
    baseOrbit(w, dt); if (w.evo || !w.orbs || !w.orbs.length) return; w.cutT = (w.cutT || 0) - dt * G.fireRateMul(); if (w.cutT > 0) return;
    w.cutI = ((w.cutI || 0) + 1) % w.orbs.length; w.cutT = N.orbit.cd / w.orbs.length; const o = w.orbs[w.cutI], e = Wp.nearest(o.x, o.y, N.orbit.range); if (!e) return; o.hot = 1;
    const c = G.rollCrit(); G.lasers.push({ x1: o.x, y1: o.y, x2: e.x, y2: e.y, t: 0.11, max: 0.11, w: 4, col: '#b9e86a' }); G.hurtEnemy(e, Wp.stats(w).dmg * G.stats.dmg * N.orbit.k * (c ? G.stats.critMul : 1), { crit: c, silent: !c, status: ['shock', 1.5] }); FX.burst(e.x, e.y, '#b9e86a', 3, 0.6, 0.2, 1.5); play('orbit');
  };
  // Null Meridian: every sixth volley opens a Reality Tear in the floor. It stays, draws hostiles in, and marks whoever comes near.
  St.DEF.torn = { name: 'Torn', color: '#e8183a', take: N.tear.take, desc: 'Slowed by 40% (commanders 15%) and takes 15% more damage. From a Reality Tear.' };
  const baseTk = St.takenMul; St.takenMul = e => baseTk(e) + (St.has(e, 'torn') ? N.tear.take : 0);
  const baseSl = St.slowMul; St.slowMul = e => baseSl(e) * (St.has(e, 'torn') ? (e.boss ? N.tear.slowBoss : N.tear.slow) : 1);
  if (LL.A20 && LL.A20.STATUS) LL.A20.STATUS.push(['torn', 'Torn', '#e8183a', 'Slowed by 40% (commanders 15%) and takes 15% more damage. From a Reality Tear.']);
  A.tear = (w, x, y, ang, range, atk) => {
    const T = N.tear, e = G.findTarget(x, y, range), d = e ? Math.min(range, Math.hypot(e.x - x, e.y - y)) : range * 0.6, a = ang + (Math.random() < 0.5 ? -1 : 1) * U.rand(0.5, 1.1), ar = Math.sqrt(G.stats.area), len = T.len * ar;
    const cx = x + Math.cos(ang) * d, cy = y + Math.sin(ang) * d;
    const near = A.st().cuts.find(c => U.dist2(c.cx, c.cy, cx, cy) < (len * 0.6) ** 2 && c.t < c.T * 0.86); // a tear never opens across another one: the old wound is torn open again
    if (near) { near.t = Math.min(near.t, 0.22); near.re = G.time; near.in.clear(); near.atk = atk; G.shake(5, ang); play('tear'); return; }
    A.st().cuts.push({ x: cx - Math.cos(a) * len / 2, y: cy - Math.sin(a) * len / 2, cx, cy, a, len, r: T.r * ar, t: 0, T: T.t * Math.min(1.5, G.stats.dur || 1), tick: T.tick, s: Math.random() * 99, atk, wp: w, in: new Set() });
    const L = A.st().cuts; while (L.length > T.max) L.shift(); G.shake(6, ang); play('tear');
  };
  const tearHit = (c, e, k) => { const q = G.rollCrit(); G.hurtEnemy(e, c.atk * k * (q ? G.stats.critMul : 1), { crit: q, silent: !q, kind: 'evo', status: ['unmade', 4, 1] }); };
  const tearRun = (c, dt) => {
    const T = N.tear, ux = Math.cos(c.a), uy = Math.sin(c.a), tick = (c.tick -= dt) <= 0; if (tick) c.tick += T.tick;
    as(c.wp, () => along(c.x, c.y, c.x + ux * c.len, c.y + uy * c.len, c.r, e => {
      if (!c.in.has(e)) { c.in.add(e); tearHit(c, e, T.in); FX.burst(e.x, e.y, '#ff5a70', 6, 1, 0.3, 2); } else if (tick) tearHit(c, e, T.k);
      if (e.dead) return; St.apply(e, 'torn', 0.4);
      if (e.boss || e.attached) return; // a light pull towards the nearest point of the wound
      const t = U.clamp((e.x - c.x) * ux + (e.y - c.y) * uy, c.len * 0.1, c.len * 0.9), dx = c.x + ux * t - e.x, dy = c.y + uy * t - e.y, d = Math.hypot(dx, dy); if (d > 10) { const v = Math.min(d, T.pull * dt); e.x += dx / d * v; e.y += dy / d * v; }
    }));
  };

  // ---------------- per frame ----------------
  const upd = dt => {
    const R = A.st();
    for (let i = R.links.length - 1; i >= 0; i--) { const l = R.links[i]; if ((l.t -= dt) <= 0 || l.a.dead || l.b.dead || U.dist2(l.a.x, l.a.y, l.b.x, l.b.y) > 460 * 460) { R.links.splice(i, 1); continue; } if ((l.tick -= dt) > 0) continue; l.tick = N.link.tick; as(l.w, () => along(l.a.x, l.a.y, l.b.x, l.b.y, N.link.w, e => G.hurtEnemy(e, l.dmg * N.link.k * (e === l.a || e === l.b ? N.link.end : 1), { silent: true, status: ['shock', 1.5] }))); }
    for (let i = R.grind.length - 1; i >= 0; i--) {
      const g = R.grind[i], s = g.s, e = g.e; g.t -= dt; g.a += dt * 1.6; s.x = e.x + Math.cos(g.a) * (e.r + 4); s.y = e.y + Math.sin(g.a) * (e.r + 4);
      if (!e.dead && (g.tick -= dt) <= 0) { g.tick = N.grind.tick; as(g.w, () => G.hurtEnemy(e, s.dmg * N.grind.k, { silent: true, status: ['bleed', 3, 1] })); const t = g.a + Math.PI / 2; for (let q = 0; q < 3; q++) FX.add({ x: s.x, y: s.y, vx: Math.cos(t + U.rand(-0.5, 0.5)) * 420, vy: Math.sin(t + U.rand(-0.5, 0.5)) * 420, life: 0.24, max: 0.24, size: 2, color: '#ffc46a', drag: 4, kind: 'streak' }); play('grind'); }
      if (g.t <= 0 || e.dead) { R.grind.splice(i, 1); const v = 640, q = Object.assign(s, { vx: Math.cos(g.a) * v, vy: Math.sin(g.a) * v, life: 1.4, hits: new Set([e]) }); if (e.dead) q.dug = false; G.shots.push(q); }
    }
    for (let i = R.rods.length - 1; i >= 0; i--) if ((R.rods[i].t -= dt) <= 0) R.rods.splice(i, 1);
    if (R.rods.length > 1 && (R.rodT = (R.rodT || 0) - dt) <= 0) { R.rodT = N.rod.tick; for (let i = 1; i < R.rods.length; i++) { const a = R.rods[i - 1], b = R.rods[i]; if (U.dist2(a.x, a.y, b.x, b.y) < N.rod.reach ** 2) as(b.w, () => along(a.x, a.y, b.x, b.y, 18, e => G.hurtEnemy(e, b.dmg * N.rod.k, { silent: true, status: ['shock', 1.5] }))); } }
    for (let i = R.ice.length - 1; i >= 0; i--) if ((R.ice[i].t -= dt) <= 0) R.ice.splice(i, 1);
    if (R.ice.length && (R.iceT = (R.iceT || 0) - dt) <= 0) { R.iceT = 0.25; for (const p of R.ice) for (const e of G.query(p.x, p.y, p.r)) if (!e.dead && U.dist2(e.x, e.y, p.x, p.y) < p.r * p.r) e.chillT = Math.max(e.chillT || 0, 0.8); }
    for (let i = R.slabs.length - 1; i >= 0; i--) if ((R.slabs[i].t += dt) >= R.slabs[i].T) R.slabs.splice(i, 1);
    for (let i = R.cuts.length - 1; i >= 0; i--) { const c = R.cuts[i]; c.t += dt; tearRun(c, dt); if (c.t >= c.T) R.cuts.splice(i, 1); }
    if (G.ult && G.ult.hits) for (let i = G.ult.hits.length - 1; i >= 0; i--) if ((G.ult.hits[i].t -= dt) <= 0) G.ult.hits.splice(i, 1);
  };
  const baseWU = Wp.update; Wp.update = (...a) => { const r = baseWU(...a); upd(a[0]); G.tpCtx = null; return r; };

  // ---------------- card text ----------------
  const more = { pulse: ' 12 flechettes in one target are ripped out for 360% and fly at 4 others.', scatter: ' Every 3rd blast adds a breaching slug (500%, pierces, Staggers).', tri: ' 3 rounds on one target within 0.5s detonate for 150%.', orbit: ' Drones also fire cutting beams at hostiles nearby (60%).', singularity: ' The implosion throws out 5 mass shards (45%).', arcwelder: ' Arcs stay lit between targets for 0.9s and burn whatever crosses them.', razor: ' Discs dig into elites and commanders for 5 extra hits (35%).', cryo: ' Coolant freezes to the floor and Chills hostiles on it.', magspike: ' Sabots nail a hostile down for 0.5s and reel in the nearest one.', ionbeacon: ' Rods stay standing for 2.4s with current between them.', seeker: ' 4 warheads on one spot set off a 150px saturation blast (180%).', repulsor: ' Pulse A slams hostiles close to you for 170% and Staggers them.' };
  for (const k in more) { const d = LL.WEAPONS[k], i = d.desc.indexOf(' Lv.5 Signature:'); d.desc = i < 0 ? d.desc + more[k] : d.desc.slice(0, i) + more[k] + d.desc.slice(i); }
  LL.WEAPONS.nullmeridian.desc += ' Every 6th volley opens a Reality Tear for 4s: hostiles near it are pulled in, slowed by 40%, take 15% more damage, and take 250% ATK on contact plus 50% every 0.4s.';
})(window.LL);

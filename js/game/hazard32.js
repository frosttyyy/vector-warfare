// VECTOR WARFARE v3.0.0 — sector hazards (LL.H32). Loads after field22.js.
// Every sector has its own hazard and only one event runs at a time (two on the Hollowline Front). Hazards never block or shove
// the Operator. Warnings and pauses stretch with the game speed, so at 5x there is still time to read them.
// Sectors 04 to 06 keep the mag-rail, slag and rift hazards from sectors.js; the others are defined here. Drawing: js/render/draw32.js.
(function (LL) {
  const H = LL.H32 = {}, G = LL.G, U = LL.U, FX = LL.FX, St = LL.Status, play = (n, a) => LL.Audio.play(n, a), TAU = U.TAU;
  H.slow = () => U.clamp(0.4 + 0.6 * ((LL.Save.data.settings.gameSpeed) || 1), 1, 3.4); // 1x: 1, 2x: 1.6, 5x: 3.4 times the game time

  // warn and every in seconds at 1x; hull = share of Max Hull a common hostile loses; dmg = base damage to the Operator
  H.DEF = {
    ladle: { sector: 'foundry', name: 'Ladle Pour', warn: 1.8, every: 11, hull: 0.4, dmg: 13, r: 125, pool: 2.6, col: '#ff7a2a', txt: 'A crane ladle tips over the crowd and leaves a pool of molten iron for a few seconds.' },
    vent: { sector: 'cryo', name: 'Frost Vents', warn: 1.6, every: 10, hull: 0.12, dmg: 8, r: 92, col: '#cfe6e4', txt: 'Three floor vents in a row burst with coolant and freeze hostiles. You are only chilled.' },
    arc: { sector: 'reactor', name: 'Coil Discharge', warn: 1.5, every: 9, hull: 0.26, dmg: 12, w: 44, len: 560, col: '#ffb46a', txt: 'Two containment coils rise and discharge into each other. Hostiles between them are stunned.' },
    cutter: { sector: 'shipbreak', name: 'Gantry Cutter', warn: 1.9, every: 12, hull: 0.5, dmg: 15, w: 640, len: 620, run: 2.2, col: '#ffcf7a', txt: 'A plasma cutter on the gantry sweeps one marked strip of deck from end to end.' },
    geyser: { sector: 'deepbore', name: 'Magma Vein', warn: 1.6, every: 10, hull: 0.36, dmg: 13, r: 82, n: 6, step: 0.2, col: '#ff5a1e', txt: 'A vein cracks open and erupts point by point along its length.' },
    well: { sector: 'zeropoint', name: 'Relay Collapse', warn: 2, every: 12, hull: 0.4, dmg: 15, r: 170, pull: 330, col: '#e8d38a', txt: 'A relay node drags hostiles together, then collapses. It cannot drag you.' },
    barrage: { sector: 'hollowline', name: 'Creeping Barrage', warn: 1.7, every: 8, hull: 0.45, dmg: 16, r: 88, n: 8, step: 0.16, col: '#ffb04a', txt: 'Heavy guns behind the line walk two rows of shells across the front.' }
  };
  for (const k in H.DEF) { const d = H.DEF[k], sc = LL.SECTORS.find(s => s.id === d.sector); if (sc) { sc.haz32 = k; sc.hazardName = d.name; sc.hazardTxt = d.txt; } }
  const DESC = { cryo: 'Frost-etched slate. Armored units between bursting coolant vents.', hollowline: 'A collapsed front line twice the size of any sector: more room, more hostiles, more loot, and shells for everyone.' };
  for (const k in DESC) { const sc = LL.SECTORS.find(s => s.id === k); if (sc) sc.desc = DESC[k]; }

  H.on = () => !!(G.hz32 && !G.lab && !G.dg);
  const newRun = G.newRun;
  G.newRun = (...a) => {
    G.hz32 = null; const r = newRun(...a), k = G.sector && G.sector.haz32;
    if (k && !G.lab && !G.dg && G.mode !== 'dungeon') { G.hz = G.hz2 = null; G.zones = []; G.hz32 = { k, ev: [], t: 9, told: false }; }
    return r;
  };

  // the busiest spot near the Operator, but never on top of them
  const spot = (keep) => {
    const P = G.player, L = G.enemies; let best = null, bs = 0;
    for (let i = 0; i < 12 && L.length; i++) {
      const e = L[Math.random() * L.length | 0]; if (e.dead || e.boss || e.attached) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > 620 || d < 90) continue;
      const n = G.query(e.x, e.y, 130).length + 1; if (n > bs) { bs = n; best = [e.x, e.y]; }
    }
    if (!best) { const a = Math.random() * TAU, d = U.rand(260, 420); best = [P.x + Math.cos(a) * d, P.y + Math.sin(a) * d]; }
    let dx = best[0] - P.x, dy = best[1] - P.y, d = Math.hypot(dx, dy) || 1; if (d < keep) { best[0] = P.x + dx / d * keep; best[1] = P.y + dy / d * keep; }
    return [U.clamp(best[0], G.B.x0 + 150, G.B.x1 - 150), U.clamp(best[1], G.B.y0 + 150, G.B.y1 - 150)];
  };
  const pDmg = base => base * (1 + 0.07 * (G.wave - 1)) * (G.diff.dmg || 1) * (G.sector.dmg || 1);
  const hurt = (e, D) => { // Hull share for common hostiles, half for Elites; commanders only take the status
    if (!e.boss) { e.hp -= e.max * D.hull * (e.elite ? 0.5 : 1); e.flash = 0.07; }
    if (D === H.DEF.vent) { St.apply(e, 'freeze', 1.6); St.apply(e, 'chill', 4); } else if (D === H.DEF.arc) { if (!e.boss) e.stunT = Math.max(e.stunT || 0, 1.3); St.apply(e, 'shock', 4); } else if (D !== H.DEF.well) St.apply(e, 'burn', 3, 1);
    if (e.hp <= 0) G.killEnemy(e);
  };
  const DEB = { vent: ['chilled', 2.5], arc: ['jammed', 1.5], ladle: ['corroded', 2], geyser: ['corroded', 2] };
  const hitP = (k, x, y) => { const D = H.DEF[k]; G.hitBy('hazard', D.name); G.damagePlayer(pDmg(D.dmg), x, y, DEB[k] || null); };
  const near = (x, y, r) => U.dist2(x, y, G.player.x, G.player.y) < (r + G.player.r * 0.5) ** 2;
  const blast = (k, x, y, r) => {
    const D = H.DEF[k]; for (const e of G.query(x, y, r + 60).slice()) if (!e.dead && !e.attached && !(e.arrT > 0) && U.dist2(x, y, e.x, e.y) < (r + e.r) ** 2) hurt(e, D);
    if (near(x, y, r)) hitP(k, x, y);
  };

  // ---------------- one entry per hazard: make places it, fire runs once, live runs while it is going ----------------
  const K = {
    ladle: { make: D => { const [x, y] = spot(D.r + 70); return { x, y }; }, snd: 'mortarUp', fire: (o, D) => { FX.explosion(o.x, o.y, D.r, D.col, true); G.shake(6); play('slagBurst'); blast('ladle', o.x, o.y, D.r); o.life = D.pool; o.tick = 0.3; },
      live: (o, D, dt) => { if ((o.tick -= dt) > 0) return; o.tick = 0.3; const r = D.r * 0.8; for (const e of G.query(o.x, o.y, r + 40).slice()) if (!e.dead && !e.boss && !e.attached && U.dist2(o.x, o.y, e.x, e.y) < (r + e.r) ** 2) { e.hp -= e.max * 0.05; St.apply(e, 'burn', 2, 1); if (e.hp <= 0) G.killEnemy(e); } if (near(o.x, o.y, r)) hitP('ladle', o.x, o.y); } },
    vent: { make: D => { const [x, y] = spot(D.r + 90), a = Math.atan2(y - G.player.y, x - G.player.x) + Math.PI / 2; return { x, y, a, pts: [-1, 0, 1].map(i => [x + Math.cos(a) * i * 205, y + Math.sin(a) * i * 205]) }; }, snd: 'vent23', fire: (o, D) => { play('tankFrost'); G.shake(3); for (const [x, y] of o.pts) { FX.burst(x, y, '#e8f6f4', 16, 1.3, 0.6, 3); FX.smoke(x, y, 5, '#a9bdbb', 26); blast('vent', x, y, D.r); } o.life = 0.7; } },
    arc: { make: D => { const [x, y] = spot(120), a = Math.random() * TAU, c = Math.cos(a) * D.len / 2, s = Math.sin(a) * D.len / 2; return { x, y, a, x1: x - c, y1: y - s, x2: x + c, y2: y + s }; }, snd: 'charge',
      fire: (o, D) => { play('tankShock'); G.shake(4); const c = Math.cos(o.a), s = Math.sin(o.a), inside = (x, y, r) => { const u = (x - o.x) * c + (y - o.y) * s, v = -(x - o.x) * s + (y - o.y) * c; return Math.abs(u) < D.len / 2 + r && Math.abs(v) < D.w / 2 + r; }; for (const e of G.query(o.x, o.y, D.len / 2 + 40).slice()) if (!e.dead && !e.attached && inside(e.x, e.y, e.r)) hurt(e, D); if (inside(G.player.x, G.player.y, G.player.r * 0.4)) hitP('arc', o.x, o.y); o.life = 0.45; } },
    cutter: { make: D => { const [x, y] = spot(60), v = Math.random() < 0.5; return { x, y, v, dir: Math.random() < 0.5 ? -1 : 1, hit: new Set() }; }, snd: 'railhum', fire: (o, D) => { play('cutter'); o.life = D.run; },
      live: (o, D, dt) => { // the beam lies across the strip and moves along it
        const p = o.pos = (1 - o.life / D.run - 0.5) * D.len * o.dir, wd = D.w / 2 * 0.36; if ((o.snd = (o.snd || 0) - dt) <= 0) { o.snd = 0.7; play('cutter'); }
        const inside = (x, y, r) => { const u = o.v ? y - o.y : x - o.x, w = o.v ? x - o.x : y - o.y; return Math.abs(u - p) < 16 + r && Math.abs(w) < wd + r; };
        for (const e of G.query(o.v ? o.x : o.x + p, o.v ? o.y + p : o.y, wd + 50).slice()) if (!e.dead && !e.attached && !o.hit.has(e) && inside(e.x, e.y, e.r)) { o.hit.add(e); hurt(e, D); }
        if (inside(G.player.x, G.player.y, G.player.r * 0.4)) hitP('cutter', o.x, o.y);
        if (Math.random() < dt * 50) { const q = U.rand(-wd, wd); FX.burst(o.v ? o.x + q : o.x + p, o.v ? o.y + p : o.y + q, '#ffe0a0', 2, 1, 0.3, 2); }
      } },
    geyser: { make: D => { const [x, y] = spot(D.r + 60), a = Math.atan2(y - G.player.y, x - G.player.x) + Math.PI / 2 + U.rand(-0.3, 0.3), pts = []; for (let i = 0; i < D.n; i++) { const q = (i - (D.n - 1) / 2) * 118, j = U.rand(-34, 34); pts.push([x + Math.cos(a) * q - Math.sin(a) * j, y + Math.sin(a) * q + Math.cos(a) * j]); } return { x, y, a, pts }; }, snd: 'slag', row: 'slagBurst' },
    well: { make: D => { const [x, y] = spot(D.r + 60); return { x, y }; }, snd: 'gravitize', warnTick: (o, D, dt) => { const v = 210 * dt / H.slow(); for (const e of G.query(o.x, o.y, D.pull)) { if (e.dead || e.boss || e.attached || e.arrT > 0) continue; const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy); if (d < 26 || d > D.pull) continue; e.x += dx / d * v; e.y += dy / d * v; } },
      fire: (o, D) => { play('implode'); G.shake(8); FX.ring(o.x, o.y, D.col, 20, D.r * 1.5, 0.5, 6); FX.burst(o.x, o.y, '#fff3cf', 20, 1.5); blast('well', o.x, o.y, D.r); o.life = 0.4; } },
    barrage: { make: D => { const [x, y] = spot(D.r + 60), a = Math.random() * TAU, pts = []; for (let i = 0; i < D.n; i++) { const q = (Math.floor(i / 2) - (D.n / 2 - 1) / 2) * 165 + (i % 2) * 60, w = i % 2 ? 95 : -95; pts.push([x + Math.cos(a) * q - Math.sin(a) * w, y + Math.sin(a) * q + Math.cos(a) * w]); } return { x, y, a, pts }; }, snd: 'mortarUp', row: 'warhead' }
  };
  H.KIND = K;
  H.start = k => { const D = H.DEF[k], o = K[k].make(D); o.k = k; o.t = 0; o.T = D.warn * H.slow(); o.done = 0; o.life = 0; G.hz32.ev.push(o); play(K[k].snd); if (!G.hz32.told) { G.hz32.told = true; LL.UI.toast(D.name); } return o; };
  H.update = dt => {
    const R = G.hz32, k = R.k, D = H.DEF[k], busy = G.extractDelay > 0 || G.mode === 'swarm' && G.sm && G.sm.state !== 'fight';
    if (!busy && (R.t -= dt) <= 0 && R.ev.length < (G.sector.mega ? 2 : 1)) { R.t = (D.every + U.rand(-1.5, 2)) * H.slow() * (G.boss && !G.boss.dead ? 1.5 : 1); H.start(k); }
    for (let i = R.ev.length - 1; i >= 0; i--) {
      const o = R.ev[i], Q = K[k]; o.t += dt;
      if (Q.row) { // a row of points, one after another
        const st = D.step * Math.sqrt(H.slow()); while (o.done < o.pts.length && o.t >= o.T + o.done * st) { const [x, y] = o.pts[o.done++]; FX.explosion(x, y, D.r, D.col, false); G.shake(4); play(Q.row); blast(k, x, y, D.r); }
        if (o.t > o.T + o.pts.length * st + 0.3) R.ev.splice(i, 1); continue;
      }
      if (!o.done) { if (Q.warnTick) Q.warnTick(o, D, dt); if (o.t >= o.T) { o.done = 1; Q.fire(o, D); } continue; }
      if (Q.live) Q.live(o, D, dt); if ((o.life -= dt) <= 0) R.ev.splice(i, 1);
    }
  };
  const update = G.update; G.update = dt => { const t0 = G.time; update(dt); if (G.state === 'run' && G.time !== t0 && H.on()) H.update(dt); };
})(window.LL);

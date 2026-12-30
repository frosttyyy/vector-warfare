// VECTOR WARFARE v3.0.0 — sector hazards, blast screens and the arenas of the other modes (LL.D32). Loads after draw26.js.
(function (LL) {
  const D = LL.D32 = {}, R = LL.Render, G = LL.G, U = LL.U, FX = LL.FX, H = LL.H32, F = LL.F22, W = LL.D253, TAU = U.TAU, still = () => LL.Save.data.settings.motion === false;
  const glow = (c, col, x, y, r, a) => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a === undefined ? 1 : Math.max(0, Math.min(1, a)); FX.drawGlow(c, col, x, y, r); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
  const poly = (c, P, fill, stroke, lw) => { c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } };
  const once = {}; // painted once: a machine part or a floor
  const sprite = (key, w, h, paint) => { if (once[key]) return once[key]; const m = document.createElement('canvas'); m.width = w; m.height = h; const g = m.getContext('2d'); if (!g) return null; paint(g, w, h); return (once[key] = m); };
  const noise = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

  // ---------------- blast screen: two posts and a taut mesh, thin enough to read as something you walk through ----------------
  D.screen = (c, w) => {
    const horiz = w.w > w.h, L = horiz ? w.w : w.h, k = Math.max(0, w.hp / F.WALL_HP), acc = ((G.sector || {}).floor || {}).accent || '#d9a227', hit = Math.max(0, 1 - ((G.time || 0) - (w.hitT || -9)) * 5);
    c.save(); c.translate(w.x, w.y); if (!horiz) c.rotate(Math.PI / 2);
    c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(-L / 2, 5, L, 5); c.fillStyle = FX.rgba(acc, 0.05 + 0.05 * k + 0.25 * hit); c.fillRect(-L / 2, -7, L, 13);
    const n = Math.round(L / 13); c.strokeStyle = FX.rgba(acc, 0.32 + 0.3 * hit); c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < n; i++) { if (noise(i, w.seed) > 0.25 + k * 0.9) continue; const x = -L / 2 + i * L / n; c.moveTo(x, -7); c.lineTo(x + L / n, 6); c.moveTo(x + L / n, -7); c.lineTo(x, 6); } c.stroke();
    c.strokeStyle = FX.rgba('#f4e6c4', 0.4 + 0.5 * hit); c.lineWidth = 1.4; c.beginPath(); c.moveTo(-L / 2, -7); c.lineTo(L / 2, -7); c.stroke(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.moveTo(-L / 2, 6); c.lineTo(L / 2, 6); c.stroke();
    for (const s of [-1, 1]) { c.save(); c.translate(s * L / 2, 0); poly(c, [[-8, -10], [8, -10], [10, -4], [10, 7], [6, 11], [-6, 11], [-10, 7], [-10, -4]], '#17141a', '#050406', 2); poly(c, [[-6, -8], [6, -8], [8, -3], [-8, -3]], '#5a5259'); c.fillStyle = acc; c.fillRect(-4, 1, 8, 3); c.fillStyle = '#2b262d'; c.fillRect(-7, 6, 14, 2); c.restore(); }
    c.restore(); if (hit > 0 && w.hx !== undefined) glow(c, acc, w.hx, w.hy, 34, hit);
  };

  // ---------------- hazards ----------------
  const ladle = () => sprite('ladle', 150, 130, (g) => { g.translate(75, 66); poly(g, [[-46, -30], [46, -30], [36, 34], [20, 46], [-20, 46], [-36, 34]], '#2b262a', '#070608', 4); poly(g, [[-46, -30], [-28, -30], [-22, 40], [-36, 34]], '#4a4247'); poly(g, [[28, -30], [46, -30], [36, 34], [24, 42]], '#171418'); g.fillStyle = '#0a090b'; g.fillRect(-52, -8, 104, 9); g.fillStyle = '#8a6a34'; g.fillRect(-52, -8, 104, 2); poly(g, [[-40, -30], [40, -30], [30, -20], [-30, -20]], '#ff8a2a'); poly(g, [[-28, -28], [26, -28], [18, -23], [-20, -23]], '#ffe0a0'); g.fillStyle = '#3a3438'; for (const s of [-1, 1]) g.fillRect(s * 52 - 5, -58, 10, 58); g.fillRect(-57, -62, 114, 8); });
  const grate = () => sprite('grate', 90, 90, g => { g.translate(45, 45); poly(g, Array.from({ length: 8 }, (_, i) => [Math.cos(i * TAU / 8 + 0.39) * 40, Math.sin(i * TAU / 8 + 0.39) * 40]), '#15171a', '#050607', 4); g.strokeStyle = '#5b6468'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#050607'; for (let i = -3; i <= 3; i++) g.fillRect(-28 + Math.abs(i) * 3, i * 8 - 2, 56 - Math.abs(i) * 6, 4); g.fillStyle = '#8d979a'; for (let i = 0; i < 4; i++) g.fillRect(Math.cos(i * TAU / 4) * 34 - 2, Math.sin(i * TAU / 4) * 34 - 2, 4, 4); });
  const coil = (c, x, y, k, col) => { c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(-16, -8, 38, 28); poly(c, [[-17, -14], [17, -14], [21, 4], [15, 17], [-15, 17], [-21, 4]], '#1c181b', '#060506', 2.5); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#6a4a30' : '#a8703c'; c.fillRect(-10 + i, -12 - i * 7 * k, 20 - i * 2, 5); } c.restore(); glow(c, col, x, y - 24 * k, 20 + 26 * k, 0.35 + 0.6 * k); };
  const bolt = (c, x1, y1, x2, y2, amp, s, col, lw) => { const n = 14, dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1; c.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? (noise(i, s) - 0.5) * 2 * amp : 0; c[i ? 'lineTo' : 'moveTo'](x1 + dx * u - dy / d * j, y1 + dy * u + dx / d * j); } c.strokeStyle = col; c.lineWidth = lw; c.stroke(); };
  const crack = (c, P, k, col) => { c.lineJoin = 'miter'; for (const [lw, cl] of [[13, 'rgba(4,2,2,.8)'], [5, FX.rgba(col, 0.35 + 0.6 * k)], [1.6, FX.rgba('#ffe8b8', k)]]) { c.beginPath(); P.forEach((p, i) => { if (i) { const q = P[i - 1], mx = (p[0] + q[0]) / 2 + (noise(i, 3) - 0.5) * 30, my = (p[1] + q[1]) / 2 + (noise(i, 5) - 0.5) * 30; c.lineTo(mx, my); c.lineTo(p[0], p[1]); } else c.moveTo(p[0], p[1]); }); c.strokeStyle = cl; c.lineWidth = lw; c.stroke(); } };
  D.kinds = {
    ladle: (c, o, d, k) => {
      if (!o.done) { W.warnCircle(c, o.x, o.y, d.r, k, d.col, o.T - o.t); return; }
      const a = Math.min(1, o.life / 0.6), r = d.r * 0.82, P = Array.from({ length: 18 }, (_, i) => { const q = i * TAU / 18, z = r * (0.82 + noise(i, o.x) * 0.26 + 0.02 * Math.sin(G.time * 3 + i)); return [o.x + Math.cos(q) * z, o.y + Math.sin(q) * z * 0.94]; });
      c.globalAlpha = a; poly(c, P, '#b2360e', '#250a04', 7); poly(c, P.map(p => [o.x + (p[0] - o.x) * 0.72, o.y + (p[1] - o.y) * 0.72]), '#ff8426'); poly(c, P.map(p => [o.x + (p[0] - o.x) * 0.36, o.y + (p[1] - o.y) * 0.36]), '#ffd98a'); c.fillStyle = 'rgba(40,10,4,.6)'; for (let i = 0; i < 7; i++) c.fillRect(o.x + (noise(i, o.y) - 0.5) * r * 1.3, o.y + (noise(i, o.x + 2) - 0.5) * r * 1.2, 9 + i % 3 * 5, 3); c.globalAlpha = 1; glow(c, d.col, o.x, o.y, d.r * 1.5, 0.5 * a);
    },
    vent: (c, o, d, k) => { const g = grate(); for (const [x, y] of o.pts) { if (g) c.drawImage(g, x - 45, y - 45); if (!o.done) { W.warnCircle(c, x, y, d.r, k, d.col, o.T - o.t); if (!still()) for (let i = 0; i < 4; i++) { const u = (G.time * 1.4 + i / 4) % 1; c.fillStyle = 'rgba(225,240,238,' + (0.3 * k * (1 - u)).toFixed(3) + ')'; c.fillRect(x - 20 + i * 12, y - u * 40, 3, 12); } } else { const u = 1 - o.life / 0.7; c.save(); c.translate(x, y); for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + x, l = d.r * (0.5 + 0.5 * Math.min(1, u * 4)) * (0.75 + noise(i, x) * 0.35); c.rotate(TAU / 12); poly(c, [[l * 0.35, -7], [l, 0], [l * 0.35, 7]], 'rgba(214,238,238,' + (0.75 * (1 - u)).toFixed(3) + ')', 'rgba(255,255,255,' + (0.8 * (1 - u)).toFixed(3) + ')', 1); } c.restore(); glow(c, d.col, x, y, d.r * 1.3, 0.7 * (1 - u)); } } },
    arc: (c, o, d, k) => {
      if (!o.done) { c.save(); c.translate(o.x1, o.y1); c.rotate(o.a); W.warnLane(c, d.len, d.w / 2, k, d.col); c.restore(); if (Math.random() < k * 0.5) bolt(c, o.x1, o.y1 - 20, o.x1 + (o.x2 - o.x1) * k * 0.4, o.y1 + (o.y2 - o.y1) * k * 0.4, 16, G.time, FX.rgba('#fff0d0', 0.5), 1.4); }
      else { const a = o.life / 0.45, s = Math.floor(G.time * 40); for (const [q, col, lw] of [[24, FX.rgba(d.col, a * 0.8), 9], [18, FX.rgba('#fff4dc', a), 3.4], [32, FX.rgba(d.col, a), 1.6]]) bolt(c, o.x1, o.y1 - 22, o.x2, o.y2 - 22, q, s + lw, col, lw); for (let i = 0; i < 4; i++) glow(c, d.col, o.x1 + (o.x2 - o.x1) * (i + 0.5) / 4, o.y1 + (o.y2 - o.y1) * (i + 0.5) / 4, 110, 0.5 * a); }
      const up = o.done ? 1 : Math.min(1, k * 1.6); coil(c, o.x1, o.y1, up, d.col); coil(c, o.x2, o.y2, up, d.col);
    },
    cutter: (c, o, d, k) => {
      const wd = d.w / 2 * 0.36, L = d.len; c.save(); c.translate(o.x, o.y); if (o.v) { c.rotate(Math.PI / 2); c.scale(1, -1); } if (o.dir < 0) c.scale(-1, 1); // strip along +x
      c.fillStyle = 'rgba(6,5,6,.55)'; for (const s of [-1, 1]) { c.fillRect(-L / 2, s * (wd + 8) - 4, L, 8); } c.fillStyle = '#5a4c38'; for (const s of [-1, 1]) c.fillRect(-L / 2, s * (wd + 8) - 4, L, 1.5);
      if (!o.done) { c.save(); c.translate(-L / 2, 0); W.warnLane(c, L, wd, k, d.col); c.restore(); }
      const x = o.done ? (1 - o.life / d.run - 0.5) * L : -L / 2; if (o.done) { const g = c.createLinearGradient(-L / 2, 0, x, 0); g.addColorStop(0, 'rgba(255,110,40,0)'); g.addColorStop(1, 'rgba(255,130,50,.34)'); c.fillStyle = g; c.fillRect(-L / 2, -wd, x + L / 2, wd * 2); }
      c.fillStyle = '#1d1a1e'; c.fillRect(x - 13, -wd - 22, 26, 22); c.fillRect(x - 13, wd, 26, 22); c.fillStyle = '#d9a227'; c.fillRect(x - 13, -wd - 22, 26, 3); c.fillRect(x - 13, wd + 19, 26, 3);
      if (o.done) { const j = 1 + 0.2 * Math.sin(G.time * 60); c.fillStyle = 'rgba(255,130,50,.8)'; c.fillRect(x - 7 * j, -wd, 14 * j, wd * 2); c.fillStyle = '#fff3d6'; c.fillRect(x - 2.5, -wd, 5, wd * 2); } c.restore();
      if (o.done) { const p = x * o.dir; for (let i = -1; i <= 1; i++) glow(c, '#ff9a4a', o.v ? o.x + i * wd * 0.7 : o.x + p, o.v ? o.y + p : o.y + i * wd * 0.7, 80, 0.7); }
    },
    geyser: (c, o, d, k) => { crack(c, o.pts, o.done ? 1 : k, d.col); o.pts.forEach(([x, y], i) => { if (i >= o.done) { const q = U.clamp((o.t) / (o.T + i * d.step * Math.sqrt(H.slow())), 0, 1); W.warnCircle(c, x, y, d.r, q, d.col, 0); } }); },
    well: (c, o, d, k) => {
      const u = o.done ? o.life / 0.4 : 1, n = 5; c.save(); c.translate(o.x, o.y); c.lineWidth = 2; for (let i = 0; i < n; i++) { const q = still() ? i / n : 1 - (G.time * 0.7 + i / n) % 1, r = 30 + q * (d.pull - 30); c.strokeStyle = FX.rgba(d.col, 0.34 * (1 - q) * u); poly(c, Array.from({ length: 10 }, (_, j) => [Math.cos(j * TAU / 10 + q * 2) * r, Math.sin(j * TAU / 10 + q * 2) * r]), null, FX.rgba(d.col, 0.36 * (1 - q) * u), 2); }
      c.restore(); if (!o.done) W.warnCircle(c, o.x, o.y, d.r, k, d.col, o.T - o.t);
      c.save(); c.translate(o.x, o.y); c.rotate(G.time * (1 + 3 * k)); for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); poly(c, [[12, -7], [34 - 8 * k, -10], [38 - 8 * k, 0], [34 - 8 * k, 10], [12, 7]], '#221d1a', '#070506', 2); c.fillStyle = d.col; c.fillRect(26 - 8 * k, -2, 6, 4); } c.restore(); glow(c, d.col, o.x, o.y, 26 + 70 * k, 0.8 * u); poly(c, Array.from({ length: 6 }, (_, j) => [o.x + Math.cos(j * TAU / 6) * (6 + 5 * k), o.y + Math.sin(j * TAU / 6) * (6 + 5 * k)]), '#050403', '#fff3cf', 1.6);
    },
    barrage: (c, o, d, k) => { const st = d.step * Math.sqrt(H.slow()); o.pts.forEach(([x, y], i) => { if (i < o.done) return; const T = o.T + i * st; W.warnCircle(c, x, y, d.r, U.clamp(o.t / T, 0, 1), d.col, i ? 0 : T - o.t); }); }
  };
  D.over = { // what hangs above the fight
    ladle: (c, o, d, k) => { if (o.done && o.life < d.pool - 0.35) return; const im = ladle(), z = o.done ? 1 : 1.25 - 0.25 * k, y = o.y - 120 - (1 - k) * 150; if (!im) return; c.save(); c.globalAlpha = o.done ? Math.max(0, (o.life - d.pool + 0.35) / 0.35) : Math.min(1, k * 3); c.translate(o.x, y); c.rotate(k > 0.8 ? (k - 0.8) * 3.4 : 0); c.scale(z, z); c.drawImage(im, -75, -66); c.restore(); if (k > 0.86 || o.done) { c.fillStyle = 'rgba(255,170,80,.9)'; c.fillRect(o.x - 9, y + 20, 18, o.y - y - 20); c.fillStyle = '#fff0c8'; c.fillRect(o.x - 3, y + 20, 6, o.y - y - 20); } },
    barrage: (c, o, d) => { const st = d.step * Math.sqrt(H.slow()); o.pts.forEach(([x, y], i) => { const left = o.T + i * st - o.t; if (i < o.done || left > 0.35) return; const u = left / 0.35, X = x + u * 130, Y = y - u * 520; c.strokeStyle = 'rgba(255,190,100,.5)'; c.lineWidth = 5; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 26, Y - 104); c.stroke(); poly(c, [[X, Y + 10], [X + 8, Y - 4], [X + 13, Y - 26], [X + 1, Y - 24], [X - 5, Y - 2]], '#2a2524', '#ffdf9a', 1.4); }); }
  };
  const evs = (c, M) => { const Z = G.hz32; if (!Z || G.state === 'menu') return; const d = H.DEF[Z.k], f = M[Z.k]; if (f) for (const o of Z.ev) if (G.vis(o.x, o.y, 620)) f(c, o, d, U.clamp(o.t / o.T, 0, 1)); };
  const under = R.drawEndgameUnder; R.drawEndgameUnder = c => { if (D.arena) D.arena(c); under(c); evs(c, D.kinds); };
  const over = R.drawEndgameOver; R.drawEndgameOver = c => { over(c); evs(c, D.over); if (D.arenaOver) D.arenaOver(c); };
  D.kit = { glow, poly, sprite, noise };
})(window.LL);

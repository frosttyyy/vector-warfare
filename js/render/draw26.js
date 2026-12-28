// VECTOR WARFARE v2.6.0 — the field in the Blackout look. Loads after draw253.js.
//   A. hostiles: dark hulls with a bright outline, one color per type   B. operator light   C. numbered objective markers
//   D. threat livery: embers, ash, edge light (the floor part is in draw253.js)
// The state cues of every hostile stay: charge glow, shield arc, phase shimmer, tether ring. No shadowBlur.
(function (LL) {
  const U = LL.U, G = LL.G, FX = LL.FX, R = LL.Render, B = LL.D253, PAL = LL.PAL, TAU = U.TAU, D = LL.D26 = {};
  const still = () => LL.Save.data.settings.motion === false, now = () => performance.now() / 1000; // markers pulse in real time, so 5x speed does not make them flicker
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };

  // ---------------- A. hostiles ----------------
  Object.entries({ skitterer: '#ee4650', rammer: '#f07f32', hulk: '#b6d83c', aegis: '#9ab0cc', sniper: '#f056a4', hopper: '#ffa032', medic: '#6fd08a', stalker: '#b46af0', turret: '#e89a4e', brood: '#dc4f94', sapper: '#8fd8ec', microdrone: '#f28aa6' })
    .forEach(([k, col]) => { if (LL.ENEMIES[k]) LL.ENEMIES[k].color = col; });
  const fills = {}; const deep = hex => fills[hex] || (fills[hex] = (() => { const [r, g, b] = FX.rgb(hex); return 'rgb(' + [10 + r * 0.12, 7 + g * 0.09, 10 + b * 0.1].map(Math.round).join(',') + ')'; })());
  const shape = (c, pts) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); };
  const ngon = (c, n, r, rot) => { c.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); };
  const hull = (c, e, col, w) => { c.lineJoin = 'round'; c.fillStyle = e.flash > 0 ? '#fff6e0' : deep(e.color); c.fill(); c.strokeStyle = 'rgba(4,3,5,0.9)'; c.lineWidth = (w || 2.6) + 3; c.stroke(); c.strokeStyle = col; c.lineWidth = w || 2.6; c.stroke(); };
  const pip = (c, x, w) => { c.fillStyle = '#ffe9dc'; c.fillRect(x, -1.5, w, 3); };
  const aura = (c, e, k) => { add(c); const a = c.globalAlpha; c.globalAlpha = a * 0.34; FX.drawGlow(c, e.color, 0, 0, e.r * (k || 2.3)); c.globalAlpha = a; src(c); };
  const shieldArc = (c, e, r) => {
    if (!(e.shield > 0)) { c.strokeStyle = '#555'; c.setLineDash([4, 6]); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r, -1.15, 1.15); c.stroke(); c.setLineDash([]); return; }
    add(c); c.strokeStyle = FX.rgba('#5f9be4', 0.25 + 0.4 * e.shield / Math.max(1, e.shieldMax || e.shield) + (e.shieldFlash > 0 ? 0.35 : 0)); c.lineWidth = 11; c.beginPath(); c.arc(0, 0, r, -1.15, 1.15); c.stroke(); c.strokeStyle = '#e4f0ff'; c.lineWidth = 2; c.stroke(); src(c);
  };
  Object.assign(LL.D22.kinds, {
    skitterer: (c, e, col) => { aura(c, e); c.rotate(e.ang); const r = e.r + 2; shape(c, [[r + 3, 0], [-r, -r * 0.85], [-r * 0.4, 0], [-r, r * 0.85]]); hull(c, e, col, 2.4); pip(c, -1, 6); },
    microdrone: (c, e, col) => { c.rotate(e.ang); shape(c, [[e.r + 4, 0], [-e.r, -e.r], [-e.r, e.r]]); hull(c, e, col, 1.8); },
    rammer: (c, e, col) => {
      aura(c, e); c.rotate(e.ang); const hot = e.state === 'aim' || e.state === 'lunge', r = e.r, L = e.state === 'lunge' ? 34 : 12 + Math.sin(G.time * 30 + e.flank * 9) * 3;
      add(c); c.lineCap = 'round'; for (const [w, s] of [[8, 'rgba(255,122,42,0.35)'], [3, 'rgba(255,240,192,0.8)']]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(-r, 0); c.lineTo(-r - L, 0); c.stroke(); } src(c); c.lineCap = 'butt';
      shape(c, [[r + 8, 0], [r * 0.35, -r], [-r * 0.9, -r * 0.7], [-r * 0.9, r * 0.7], [r * 0.35, r]]); hull(c, e, col, 3); shape(c, [[r + 5, 0], [r * 0.42, -r * 0.8], [r * 0.3, 0], [r * 0.42, r * 0.8]]); c.fillStyle = hot ? '#ffd9c0' : FX.rgba(e.color, 0.55); c.fill(); pip(c, -r * 0.5, 9);
      if (hot) { add(c); FX.drawGlow(c, PAL.telegraph, 0, 0, r * 2); src(c); }
    },
    hulk: (c, e, col) => {
      aura(c, e); c.rotate(e.ang); const r = e.r; ngon(c, 6, r + 4, 0); hull(c, e, col, 3.4); ngon(c, 6, r * 0.62, 0); c.strokeStyle = FX.rgba(e.color, 0.5); c.lineWidth = 2; c.stroke();
      c.fillStyle = '#0a090c'; c.fillRect(0, -7, r + 13, 14); c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(0, -7, r + 13, 14); const ch = Math.max(0, 1 - e.atk / 1.0); if (ch > 0) { add(c); FX.drawGlow(c, PAL.shell, r + 11, 0, 14 + ch * 22); src(c); }
    },
    aegis: (c, e, col) => { aura(c, e); c.rotate(e.ang); ngon(c, 6, e.r + 2, Math.PI / 6); hull(c, e, col, 3); c.fillStyle = FX.rgba(e.color, 0.7); c.fillRect(e.r * 0.4, -e.r * 0.7, 5, e.r * 1.4); shieldArc(c, e, e.r + 12); pip(c, -e.r * 0.4, 9); },
    sniper: (c, e, col) => { aura(c, e); c.rotate(e.ang); c.fillStyle = col; c.fillRect(e.r * 0.4, -2, e.r + 24, 4); ngon(c, 5, e.r + 2, 0); hull(c, e, col, 2.6); if (e.state === 'aim') { add(c); FX.drawGlow(c, PAL.telegraph, e.r + 20, 0, 16); src(c); } pip(c, -4, 9); },
    hopper: (c, e, col) => { aura(c, e); const q = e.hopT > 0 ? 1.25 : 0.85 + Math.sin(G.time * 10) * 0.05; c.rotate(e.ang); c.scale(q, 2 - q); c.beginPath(); c.arc(0, 0, e.r + 1, 0, TAU); hull(c, e, col, 2.6); c.fillStyle = col; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + G.time * 2; c.fillRect(Math.cos(a) * e.r * 0.5 - 2, Math.sin(a) * e.r * 0.5 - 2, 4, 4); } add(c); FX.drawGlow(c, '#ffb04a', 0, 0, 9 + Math.sin(G.time * 16) * 3); src(c); },
    medic: (c, e, col) => { aura(c, e); c.rotate(e.ang); ngon(c, 4, e.r + 3, 0); hull(c, e, col, 2.8); c.fillStyle = col; c.fillRect(-2, -e.r * 0.5, 4, e.r); c.fillRect(-e.r * 0.5, -2, e.r, 4); c.rotate(G.time * 3); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, e.r + 8, 0, 1.2); c.stroke(); c.beginPath(); c.arc(0, 0, e.r + 8, Math.PI, Math.PI + 1.2); c.stroke(); },
    stalker: (c, e, col) => { c.save(); if (e.state === 'phase') c.globalAlpha = 0.35 + 0.3 * Math.sin(G.time * 40); aura(c, e); c.rotate(e.ang); const r = e.r; shape(c, [[r + 8, 0], [-r, -r], [-r * 0.35, 0], [-r, r]]); hull(c, e, col, 2.6); shape(c, [[r * 0.4, 0], [-r * 0.5, -r * 0.45], [-r * 0.2, 0], [-r * 0.5, r * 0.45]]); c.fillStyle = col; c.fill(); c.restore(); },
    turret: (c, e, col) => { aura(c, e); ngon(c, 8, e.r + 3, Math.PI / 8); hull(c, e, col, 3); c.rotate(e.ang); c.fillStyle = col; for (const s of [-1, 1]) c.fillRect(e.r * 0.2, s * 5 - 2, e.r + 8, 4); ngon(c, 6, e.r * 0.5, 0); hull(c, e, col, 2); if (e.shield > 0) shieldArc(c, e, e.r + 11); },
    brood: (c, e, col) => { aura(c, e); c.rotate(e.ang); c.beginPath(); c.arc(0, 0, e.r + 2, 0, TAU); hull(c, e, col, 3); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + G.time * 0.6; c.fillStyle = e.released && i % 2 ? '#2a1620' : col; c.beginPath(); c.arc(Math.cos(a) * e.r * 0.6, Math.sin(a) * e.r * 0.6, 3.6, 0, TAU); c.fill(); } },
    sapper: (c, e, col) => { aura(c, e); c.rotate(e.ang); c.strokeStyle = FX.rgba(e.color, 0.55); c.lineWidth = 2.4; c.beginPath(); for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const lg = Math.sin(G.time * 12 + k * 2 + s) * 3; c.moveTo(-4 + k * 8, s * e.r * 0.5); c.lineTo(-6 + k * 10 + lg, s * (e.r + 7)); } c.stroke(); ngon(c, 6, e.r, 0); hull(c, e, col, 2.6); c.fillStyle = col; c.fillRect(-e.r * 0.7, -3.5, e.r * 0.7, 7); }
  });
  // commander parts and drones keep their own art; a thin outline ties them to the rest

  // ---------------- B. operator light ----------------
  const under = R.drawEndgameUnder;
  R.drawEndgameUnder = c => {
    const P = G.player; if (P && G.state !== 'menu') { add(c); c.globalAlpha = 0.16; FX.drawGlow(c, '#ffe8c0', P.x, P.y, 560); c.globalAlpha = 0.42; FX.drawGlow(c, '#2f74d8', P.x, P.y, 180); c.globalAlpha = 1; src(c); }
    if (under) under(c);
  };
  const outline = c => {
    const P = G.player; if (G.q23 && G.q23.black > 0) return; const q = P.r + 26, l = 7; // four corners mark the Operator; a ring here would cut through the armour
    for (const [w, k] of [[4, '#0a1420'], [2, '#7db4f4']]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(P.x + u * q, P.y + v * (q - l)); c.lineTo(P.x + u * q, P.y + v * q); c.lineTo(P.x + u * (q - l), P.y + v * q); } c.stroke(); }
    const od = G.odMul ? G.odMul() - 1 : 0; if (od > 0) { add(c); c.globalAlpha = Math.min(1, od * 1.6); FX.drawGlow(c, '#ffdca0', P.x, P.y, 90 + od * 60); c.strokeStyle = '#fff3dc'; c.lineWidth = 3; c.beginPath(); c.arc(P.x, P.y, P.r + 31 + (still() ? 0 : Math.sin(G.time * 22) * 2), 0, TAU); c.stroke(); c.globalAlpha = 1; src(c); }
  };

  // ---------------- C. objectives: number, light, arrow, label, edge plate ----------------
  const GOLD = '#ffd23f', INK = '#0b0a08';
  const metres = d => Math.max(1, Math.round(d / 20)) + ' m';
  const disc = (c, n, x, y, r, hurt) => { c.fillStyle = INK; c.fillRect(x - r - 3, y - r - 3, r * 2 + 6, r * 2 + 6); c.fillStyle = hurt ? '#e8404f' : GOLD; c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = hurt ? '#fff' : INK; c.font = '600 ' + Math.round(r * 1.35) + 'px ' + R.F_NUM; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y + 1); c.textBaseline = 'alphabetic'; };
  // plate with number, name and one line; returns its width
  const plate = (c, o, line, x, y) => { // x, y: centre
    c.font = '600 20px ' + R.F_NUM; const w = Math.max(c.measureText(o.name).width, (c.font = '600 15px ' + R.F_TXT, c.measureText(line).width)) + 78, h = 58, X = x - w / 2, Y = y - h / 2, col = o.hurt ? '#e8404f' : GOLD;
    c.fillStyle = 'rgba(9,8,10,0.94)'; c.fillRect(X, Y, w, h); c.strokeStyle = col; c.lineWidth = 2.5; c.strokeRect(X, Y, w, h); disc(c, o.n, X + 31, y, 16, o.hurt); c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '600 20px ' + R.F_NUM; c.fillText(o.name, X + 60, y - 3); c.fillStyle = col; c.font = '600 15px ' + R.F_TXT; c.fillText(line, X + 60, y + 19); return w;
  };
  D.plate = plate;
  const list = () => LL.UI.objs26 ? LL.UI.objs26() : [];
  const over = R.drawEndgameOver;
  R.drawEndgameOver = c => {
    if (over) over(c); if (!G.player || G.state === 'menu') return; outline(c);
    const P = G.player, L = list(); if (!L.length) return; const t = still() ? 0.5 : 0.5 + 0.5 * Math.sin(now() * 4);
    for (const o of L) {
      const d = Math.hypot(o.x - P.x, o.y - P.y), a = Math.atan2(o.y - P.y, o.x - P.x);
      add(c); B.beam(c, GOLD, o.x, o.y, 1100); c.globalAlpha = 0.45 + 0.25 * t; FX.drawGlow(c, GOLD, o.x, o.y, 120); c.globalAlpha = 1; src(c);
      if (d > 260) { c.strokeStyle = FX.rgba(GOLD, 0.5); c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([1, 22]); c.beginPath(); c.moveTo(P.x + Math.cos(a) * 190, P.y + Math.sin(a) * 190); c.lineTo(o.x - Math.cos(a) * 70, o.y - Math.sin(a) * 70); c.stroke(); c.setLineDash([]); c.lineCap = 'butt'; }
      if (o.can) { disc(c, o.n, o.x, o.y - 92, 15); continue; }
      const r = 52 + 7 * t, q = 20; c.strokeStyle = FX.rgba(GOLD, 0.9); c.lineWidth = 4; c.beginPath(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(o.x + u * (r - q), o.y + v * r); c.lineTo(o.x + u * r, o.y + v * r); c.lineTo(o.x + u * r, o.y + v * (r - q)); } c.stroke();
      plate(c, o, (o.p > 0 ? Math.floor(o.p * 100) + '%. ' : '') + Math.ceil(o.left) + ' s left', o.x, o.y - 118);
    }
  };
  R.extraPointers = () => { // screen space, under the HUD and over every effect
    const P = G.player, L = list(), W = G.viewW, H = G.viewH; if (!L.length || G.state === 'menu') return; const c = document.getElementById('game').getContext('2d');
    const near = L[0].can ? [L.reduce((a, b) => U.dist2(a.x, a.y, P.x, P.y) < U.dist2(b.x, b.y, P.x, P.y) ? a : b)] : L, px = P.x - G.cam.x + W / 2, py = P.y - G.cam.y + H / 2, k = still() ? 0 : Math.sin(now() * 5) * 5;
    for (const o of near) {
      const d = Math.hypot(o.x - P.x, o.y - P.y), a = Math.atan2(o.y - P.y, o.x - P.x); if (d < 230) continue;
      const cx = Math.cos(a), cy = Math.sin(a); disc(c, o.n, px + cx * 82, py + cy * 82, 16, o.hurt);
      c.save(); c.translate(px + cx * (124 + k), py + cy * (124 + k)); c.rotate(a); c.beginPath(); for (const [i, q] of [[-20, -7], [2, -7], [2, -18], [26, 0], [2, 18], [2, 7], [-20, 7]].entries()) c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = o.hurt ? '#e8404f' : GOLD; c.fill(); c.restore();
      B.tell(c, metres(d), px + cx * 186, py + cy * 176, 21);
      const sx = o.x - G.cam.x + W / 2, sy = o.y - G.cam.y + H / 2, x0 = 150, x1 = W - 170, y0 = 330, y1 = H - 250; // clear of every HUD zone
      if (sx > 20 && sx < W - 20 && sy > 20 && sy < H - 20) continue;
      const m = Math.min((cx > 0 ? x1 - px : x0 - px) / (cx || 1e-6), (cy > 0 ? y1 - py : y0 - py) / (cy || 1e-6)), ex = U.clamp(px + cx * m, x0, x1), ey = U.clamp(py + cy * m, y0, y1), w = plate(c, o, metres(d), ex, ey);
      c.save(); c.translate(ex + (Math.abs(cx) > 0.5 ? Math.sign(cx) * (w / 2 + 22 + k) : 0), ey + (Math.abs(cx) > 0.5 ? 0 : Math.sign(cy) * (50 + k))); c.rotate(Math.abs(cx) > 0.5 ? (cx > 0 ? 0 : Math.PI) : (cy > 0 ? Math.PI / 2 : -Math.PI / 2)); R.arrow(c, GOLD, 18); c.restore();
    }
  };

  // ---------------- D. threat livery on screen ----------------
  const AIR = { extreme: { n: 20, col: ['#ff8a3d', '#ffb04a'], up: 46 }, cata: { n: 30, col: ['#ff5a3a', '#d8343e'], up: 60 }, ext: { n: 46, col: ['#c8c2c8', '#e0245a', '#8a8488'], up: -38 }, raid: { n: 10, col: ['#e6c86a'], up: 18 } };
  const seed = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }, mod = (a, b) => ((a % b) + b) % b;
  let edge = null, eKey = '';
  const hullEdge = R.hullEdge;
  R.hullEdge = c => {
    const W = G.viewW, H = G.viewH, liv = B.livery(), A = AIR[liv], st = LL.Save.data.settings;
    if (liv === 'cata' || liv === 'ext') {
      const key = liv + W + 'x' + H; if (eKey !== key) { eKey = key; edge = document.createElement('canvas'); const w = edge.width = Math.round(W / 4), h = edge.height = Math.round(H / 4), g = edge.getContext('2d'), k = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.46, w / 2, h / 2, Math.max(w, h) * 0.6); k.addColorStop(0, FX.rgba(B.LIV[liv], 0)); k.addColorStop(1, FX.rgba(B.LIV[liv], liv === 'ext' ? 0.26 : 0.22)); g.fillStyle = k; g.fillRect(0, 0, w, h); }
      c.drawImage(edge, 0, 0, W, H);
      if (liv === 'ext') { c.globalAlpha = 0.7; c.fillStyle = B.tape(c, B.LIV.ext, '#0b0a0c', 20); c.fillRect(0, H - 6, W, 6); c.fillRect(0, 7, 6, H); c.fillRect(W - 6, 7, 6, H); c.globalAlpha = 1; }
    }
    if (A && st.atmos !== false && !still()) { add(c); const t = now(); for (let i = 0; i < A.n * FX.q; i++) { const s = seed(i), v = 0.6 + seed(i + 50) * 0.8, y = mod(seed(i + 90) * H - t * A.up * v, H + 20) - 10, x = mod(s * W + Math.sin(t * 0.7 + i) * 26 + t * 9, W); c.globalAlpha = 0.35 + 0.4 * seed(i + 7); FX.drawGlow(c, A.col[i % A.col.length], x, y, 5 + 6 * seed(i + 20)); } c.globalAlpha = 1; src(c); }
    if (hullEdge) hullEdge(c);
  };
  // the floor carries the threat look, so a new threat needs a new floor
  let painted = ''; const baseNew = G.newRun; G.newRun = (...a) => { const r = baseNew(...a), k = B.livery(); if (painted !== k) { painted = k; R.dropFloor(); } return r; };
})(window.LL);

// VECTOR WARFARE v2.6.2 — looks of Borrowed Time (LL.D27): clock dials on the ground, the three hands, Temporal Energy.
// Loads after shots26.js. A dial is one painted sprite, drawn upright (no rotated full-size sprites); only the hands move.
(function (LL) {
  const D = LL.D27 = {}, G = LL.G, U = LL.U, FX = LL.FX, Wp = LL.Weapons, St = LL.Status, TAU = U.TAU, lift = FX.lift, rgba = FX.rgba, UP = -Math.PI / 2;
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };
  const poly = (c, p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); };
  const GOLD = '#ffd84a', NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

  // ---------------- painted once ----------------
  // the dial: a burnt plate, a minute track, bar numerals and a skeleton gear train in the middle
  const DIAL = (g, hex) => {
    const c = 256, hot = lift(hex, 0.6), P = (a, r) => [c + Math.cos(a) * r, c + Math.sin(a) * r];
    const k = g.createRadialGradient(c, c, 0, c, c, 252); k.addColorStop(0, rgba('#ffa42a', 0.34)); k.addColorStop(0.42, rgba('#d8781a', 0.13)); k.addColorStop(0.8, rgba('#e08a1e', 0.2)); k.addColorStop(0.95, rgba('#ffb52e', 0.36)); k.addColorStop(1, rgba(hex, 0)); g.fillStyle = k; g.fillRect(0, 0, 512, 512);
    const ring = (r, w, col, a) => { g.strokeStyle = rgba(col, a); g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); };
    ring(240, 12, hex, 0.16); ring(240, 3.4, hot, 0.95); ring(222, 1.6, hex, 0.8); ring(164, 1.6, hex, 0.55); ring(158, 5, '#e08a1e', 0.25);
    for (let i = 0; i < 60; i++) { const a = UP + i / 60 * TAU, big = i % 5 === 0, [x0, y0] = P(a, big ? 214 : 225), [x1, y1] = P(a, 238); g.strokeStyle = rgba(big ? hot : hex, big ? 1 : 0.7); g.lineWidth = big ? 6 : 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 38px Georgia, "Times New Roman", serif';
    for (let i = 0; i < 12; i++) { g.save(); const [x, y] = P(UP + i / 12 * TAU, 190); g.translate(x, y); g.rotate(i / 12 * TAU); g.scale(0.82, 1.05); g.fillStyle = rgba(hex, 0.3); g.fillText(NUM[i], 0, 2.5); g.fillStyle = hot; g.fillText(NUM[i], 0, 0); g.restore(); }
    const gear = (x, y, r, n, a) => { g.strokeStyle = rgba(hex, a); g.lineWidth = 2.2; g.beginPath(); for (let i = 0; i < n * 4; i++) { const q = (i + 0.5) / (n * 4) * TAU, R = r + (i % 4 < 2 ? 7 : 0); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * R, y + Math.sin(q) * R); } g.closePath(); g.stroke(); for (let i = 0; i < 5; i++) { const q = i / 5 * TAU + r; g.beginPath(); g.moveTo(x + Math.cos(q) * r * 0.25, y + Math.sin(q) * r * 0.25); g.lineTo(x + Math.cos(q) * r * 0.85, y + Math.sin(q) * r * 0.85); g.stroke(); } };
    gear(c, c, 62, 20, 0.42); gear(c + 62, c + 70, 34, 12, 0.32); gear(c - 78, c + 34, 40, 14, 0.32); gear(c - 20, c - 92, 28, 10, 0.32);
  };
  D.dial = hex => FX.sprite('dial27', hex || GOLD, 512, 512, DIAL);
  // Hands as a clockmaker cuts them, along +x and 256 long from the pivot: a steel sweep hand with a ring counterweight and a lacquered
  // tip, a gilt moon-tipped minute hand, and a pierced bronze spade for the hours. Each is bevelled along its spine. `side` says which
  // bevel is in the light, 'x' is the bare silhouette (the shadow). Painted at 1.5x.
  const HX = 72, HW = 336, HH = 112, METAL = { s: ['#ffffff', '#c9ccd2', '#7d8490', '#3d434e'], m: ['#fff6cf', '#e9bd57', '#a8701f', '#573509'], h: ['#ffe2a0', '#c98a35', '#80501a', '#3a2008'] };
  const CUT = {
    s: g => { g.moveTo(-64, 0); g.lineTo(-57, -4.5); g.arc(-44, 0, 12.5, Math.PI + 0.5, -0.32); g.lineTo(-10, -3.4); g.lineTo(60, -2.6); g.lineTo(256, -0.7); g.lineTo(256, 0.7); g.lineTo(60, 2.6); g.lineTo(-10, 3.4); g.arc(-44, 0, 12.5, 0.32, Math.PI - 0.5); g.closePath(); g.moveTo(-37, 0); g.arc(-44, 0, 7, 0, TAU, true); },
    m: g => { g.moveTo(-34, -5); g.lineTo(-26, -7.5); g.lineTo(0, -5); g.lineTo(150, -6.5); g.lineTo(158, -10); g.lineTo(165, -6.2); g.arc(180, 0, 16.5, Math.PI + 0.4, -0.42); g.quadraticCurveTo(214, -4.6, 256, 0); g.quadraticCurveTo(214, 4.6, 195, 6.7); g.arc(180, 0, 16.5, 0.42, Math.PI - 0.4); g.lineTo(158, 10); g.lineTo(150, 6.5); g.lineTo(0, 5); g.lineTo(-26, 7.5); g.lineTo(-34, 5); g.closePath(); g.moveTo(194, 1.8); g.arc(183, 1.8, 10.5, 0, TAU, true); },
    h: g => { for (const e of [-1, 1]) { const y = v => v * e; if (e < 0) { g.moveTo(-34, 0); g.lineTo(-34, y(7)); g.lineTo(-22, y(11)); g.lineTo(0, y(8)); g.lineTo(96, y(8.5)); g.lineTo(104, y(15)); g.lineTo(113, y(15)); g.lineTo(120, y(9)); g.bezierCurveTo(134, y(9), 131, y(28), 144, y(37)); g.bezierCurveTo(158, y(45), 178, y(38), 188, y(25)); g.bezierCurveTo(198, y(13), 226, y(9), 256, 0); } else { g.bezierCurveTo(226, 9, 198, 13, 188, 25); g.bezierCurveTo(178, 38, 158, 45, 144, 37); g.bezierCurveTo(131, 28, 134, 9, 120, 9); g.lineTo(113, 15); g.lineTo(104, 15); g.lineTo(96, 8.5); g.lineTo(0, 8); g.lineTo(-22, 11); g.lineTo(-34, 7); g.closePath(); } }
      for (const e of [-1, 1]) { g.moveTo(143, 6 * e); g.bezierCurveTo(141, 18 * e, 147, 30 * e, 157, 30 * e); g.bezierCurveTo(170, 30 * e, 178, 20 * e, 180, 9 * e); g.quadraticCurveTo(160, 11 * e, 143, 6 * e); g.closePath(); } } // two pierced eyes, the spine runs between them
  };
  const hand = (kind, side) => FX.sprite('hand27' + kind + side, GOLD, HW * 1.5, HH * 1.5, g => {
    g.scale(1.5, 1.5); g.translate(HX, HH / 2); const M = METAL[kind], cut = () => { g.beginPath(); CUT[kind](g); }, boss = { s: 8.5, m: 13, h: 18 }[kind];
    if (side === 'x') { g.fillStyle = '#000'; cut(); g.fill('evenodd'); g.beginPath(); g.arc(0, 0, boss, 0, TAU); g.fill(); return; }
    cut(); g.strokeStyle = '#120b03'; g.lineWidth = kind === 's' ? 2 : 3; g.lineJoin = 'miter'; g.stroke(); // the dark edge of the blank
    g.save(); cut(); g.clip('evenodd');
    const h = { s: 5, m: 17, h: 40 }[kind], bev = (y0, y1, lit) => { const k = g.createLinearGradient(0, y0, 0, y1); if (lit) { k.addColorStop(0, M[1]); k.addColorStop(0.55, M[0]); k.addColorStop(1, M[1]); } else { k.addColorStop(0, M[2]); k.addColorStop(1, M[3]); } g.fillStyle = k; g.fillRect(-HX, Math.min(y0, y1), HW, Math.abs(y1 - y0)); };
    g.fillStyle = M[side === 0 ? 1 : 3]; g.fillRect(-HX, -HH / 2, HW, HH / 2); g.fillStyle = M[side === 1 ? 1 : 3]; g.fillRect(-HX, 0, HW, HH / 2);
    bev(0, -h, side === 0); bev(0, h, side === 1);
    g.globalCompositeOperation = 'overlay'; for (let i = 0; i < 90; i++) { const v = Math.sin(i * 78.233) * 43758.5453, r = v - Math.floor(v), x = -HX + ((i * 47.3) % HW); g.fillStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.2)'; g.fillRect(x, -h + r * h * 2, 26 + 40 * r, 0.6); } // brushed along its length
    g.globalCompositeOperation = 'multiply'; const age = g.createLinearGradient(-HX, 0, 256, 0); age.addColorStop(0, '#b99a78'); age.addColorStop(0.3, '#ffffff'); age.addColorStop(0.62, '#e6d0ac'); age.addColorStop(0.8, '#ffffff'); g.fillStyle = age; g.fillRect(-HX, -h, HW, h * 2); g.globalCompositeOperation = 'source-over';
    cut(); g.strokeStyle = rgba(M[0], 0.75); g.lineWidth = kind === 'h' ? 2.6 : 1.5; g.stroke(); // polished rim, inside the edge only
    if (kind === 's') { g.fillStyle = side ? '#a3182a' : '#d8283c'; g.fillRect(196, -4, 60, 4); g.fillStyle = side ? '#d8283c' : '#8c1222'; g.fillRect(196, 0, 60, 4); }
    g.restore();
    g.strokeStyle = rgba(M[0], 0.85); g.lineWidth = 0.8; g.beginPath(); g.moveTo(boss, 0); g.lineTo(kind === 'm' ? 164 : kind === 'h' ? 250 : 190, 0); if (kind === 'm') { g.moveTo(197, 0); g.lineTo(252, 0); } g.stroke(); // the spine catches light
    if (kind === 'h') { g.strokeStyle = rgba(M[3], 0.9); g.lineWidth = 1; g.beginPath(); for (const y of [-4.6, 4.6]) { g.moveTo(26, y); g.lineTo(90, y); } g.stroke(); } // engraved lines
    // the boss: a turned collar held by a slotted screw
    const disc = (r, a, b) => { const k = g.createLinearGradient(-r * 0.6, -r, r * 0.6, r); k.addColorStop(0, side ? b : a); k.addColorStop(1, side ? a : b); g.fillStyle = k; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
    g.fillStyle = '#120b03'; g.beginPath(); g.arc(0, 0, boss + 1.4, 0, TAU); g.fill(); disc(boss, M[0], M[3]); disc(boss * 0.8, M[2], M[1]); disc(boss * 0.52, '#eef0f2', '#59606c'); g.save(); g.rotate(0.7); g.fillStyle = '#14100a'; g.fillRect(-boss * 0.46, -boss * 0.09, boss * 0.92, boss * 0.18); g.restore();
  });
  // the edge of a hand's swing: a hot front that cools behind it
  const swing = (c, x, y, R, a0, a1, w, A) => {
    const d = a1 - a0, n = Math.max(2, Math.ceil(Math.abs(d) / 0.09)); if (Math.abs(d) < 0.02) return;
    for (let i = 0; i < n; i++) { const p = (i + 1) / n, ri = R * (0.42 - 0.12 * i / n), r0 = R * (0.42 - 0.12 * p), b0 = a0 + d * i / n, b1 = a0 + d * (i + 1) / n; c.fillStyle = rgba(p > 0.85 ? '#ffd84a' : p > 0.5 ? '#ffae2a' : '#d8701a', A * p * p * 0.6); c.beginPath(); c.arc(x, y, R, b0, b1, d < 0); c.lineTo(x + Math.cos(b1) * r0, y + Math.sin(b1) * r0); c.lineTo(x + Math.cos(b0) * ri, y + Math.sin(b0) * ri); c.closePath(); c.fill(); }
    c.strokeStyle = rgba('#fff2c0', A * 0.85); c.lineWidth = w; c.beginPath(); c.arc(x, y, R, a0 + d * 0.35, a1, d < 0); c.stroke();
  };
  // The light stands still while the hand turns, so its two bevels trade places. fat widens the hand without making it longer.
  const put = (c, kind, x, y, a, L, fat) => {
    const k = L / 256, q = k * (fat || 1), al = c.globalAlpha, lit = U.clamp(0.5 + 0.6 * (0.85 * Math.cos(a) - 0.5 * Math.sin(a)), 0, 1);
    c.save(); c.translate(x, y); c.rotate(a); if (lit < 0.99) c.drawImage(hand(kind, 1), -HX * k, -HH / 2 * q, HW * k, HH * q); if (lit > 0.01) { c.globalAlpha = al * lit; c.drawImage(hand(kind, 0), -HX * k, -HH / 2 * q, HW * k, HH * q); } c.restore();
  };
  const cast = (c, kind, x, y, a, L, al) => { const k = L / 256; c.save(); c.globalAlpha = al; c.translate(x, y); c.rotate(a); c.drawImage(hand(kind, 'x'), -HX * k, -HH / 2 * k, HW * k, HH * k); c.restore(); };

  // ---------------- on the ground ----------------
  const dialAt = (c, d, V) => {
    const im = D.dial(), wind = d.t < 0 ? 1 + d.t / LL.T27.N.wind : 1, p = U.clamp(d.t / d.T, 0, 1), end = d.T - d.t; if (d.t < -LL.T27.N.wind) return;
    const r = d.r * (d.t < 0 ? 0.55 + 0.45 * wind : 1), a = d.t < 0 ? wind * 0.6 : end < 0.35 ? 1 : 0.82 + 0.12 * Math.sin(d.t * TAU);
    c.globalAlpha = 0.5 * wind; c.fillStyle = '#0c0803'; c.beginPath(); c.arc(d.x, d.y, r * 0.95, 0, TAU); c.fill();
    add(c); c.globalAlpha = a * (0.55 + 0.45 * V); c.drawImage(im, d.x - r * 1.05, d.y - r * 1.05, r * 2.1, r * 2.1);
    if (d.hot > 0) { c.globalAlpha = d.hot * V; FX.drawGlow(c, '#ffb02a', d.x, d.y, r * 1.1); c.drawImage(im, d.x - r * 1.05, d.y - r * 1.05, r * 2.1, r * 2.1); }
    // Time left: one hand jumps forward with every tick (d.at, set by the ticker in time27.js) and strikes twelve as the clock runs out.
    // The bright band on the rim is what is left, the dark part of the face is spent.
    const f = v => U.clamp((v || 0) / d.T, 0, 1), age = d.t < 0 ? 1 : (G.time - (d.beat || 0)) / 0.16, k = age >= 1 ? 1 : 1 + Math.sin(age * 9) * 0.45 * (1 - age) - (1 - age) ** 3, p1 = f(d.at), p0 = f(d.was), last = d.t > 0 && end < 1;
    const ang = d.t < 0 ? UP - (1 - wind) * TAU : UP + (p0 + (p1 - p0) * k) * TAU, n = 60, gone = Math.round(p1 * n);
    src(c); if (d.t > 0 && p1 > 0) { c.globalAlpha = 0.5; c.fillStyle = '#080502'; c.beginPath(); c.moveTo(d.x, d.y); c.arc(d.x, d.y, r * 0.98, UP, ang); c.closePath(); c.fill(); }
    if (d.t > 0) { add(c); c.globalAlpha = (last ? 0.75 + 0.25 * Math.max(0, 1 - age) : 0.8) * (0.5 + 0.5 * V); c.strokeStyle = last ? '#fff2c0' : GOLD; c.lineWidth = r * 0.05; const seg = TAU * r * 1.03 / n; c.setLineDash([seg * 0.68, seg * 0.32]); c.beginPath(); c.arc(d.x, d.y, r * 1.03, UP + (gone + 0.16) / n * TAU, UP + TAU); c.stroke(); c.setLineDash([]); src(c); }
    const L = r * 0.8; cast(c, 'm', d.x + 5, d.y + 8, ang, L, 0.5 * wind); c.globalAlpha = wind; put(c, 'm', d.x, d.y, ang, L, 1.15);
    if (age < 1 && d.t > 0) { add(c); c.globalAlpha = (1 - age) * V; FX.drawGlow(c, GOLD, d.x + Math.cos(ang) * L, d.y + Math.sin(ang) * L, 40); src(c); }
    c.globalAlpha = 1;
  };
  // where the hour hand came down: a trench in its outline, still hot along the middle
  const scar = (c, o, V) => {
    const k = 1 - o.t / o.T, N = i => { const v = Math.sin(i * 12.9898 + o.s) * 43758.5453; return v - Math.floor(v); }, n = 12; if (!o.p) { o.p = []; for (let i = 0; i <= n; i++) o.p.push(0.65 + 0.6 * N(i), 0.65 + 0.6 * N(i + 40)); }
    const path = w => { c.beginPath(); for (const e of [0, 1]) for (let j = 0; j <= n; j++) { const i = e ? n - j : j, t = i / n, b = (t < 0.48 ? 0.3 : t < 0.76 ? 0.3 + 0.8 * Math.sin((t - 0.48) / 0.28 * 2.2) : 0.95 * (1 - t) / 0.24) * w * o.p[i * 2 + e]; c[!e && !j ? 'moveTo' : 'lineTo'](t * o.L * 0.98, (e ? 1 : -1) * b); } c.closePath(); };
    c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.globalAlpha = 0.7 * Math.min(1, k * 2); c.fillStyle = '#2b1f10'; path(o.w * 0.72); c.fill(); c.fillStyle = '#080502'; path(o.w * 0.5); c.fill();
    const hot = Math.max(0, (k - 0.35) / 0.65); if (hot) { add(c); c.globalAlpha = hot * (0.4 + 0.6 * V); c.fillStyle = '#c8620f'; path(o.w * 0.26); c.fill(); c.fillStyle = '#ffd88a'; path(o.w * 0.1); c.fill(); src(c); }
    c.restore(); c.globalAlpha = 1;
  };
  const baseUnder = Wp.drawUnder;
  Wp.drawUnder = c => {
    baseUnder(c); const R = G.t27; if (!R) return; const V = FX.vfx();
    for (const d of R.dials) if (G.vis(d.x, d.y, d.r + 40)) dialAt(c, d, V);
    for (const o of R.scars) if (G.vis(o.x, o.y, o.L + 40)) scar(c, o, V);
    const w = LL.T27.weapon(), P = G.player;
    if (w && P && R.m === 1) { // Clock Hands: a faint dial under the Operator, so the hands read as a clock
      const r = 250 * G.stats.area, k = Math.min(1, R.sw * 2.5); add(c); c.globalAlpha = 0.26 * k * (0.5 + 0.5 * V); c.drawImage(D.dial(), P.x - r, P.y - r, r * 2, r * 2); src(c); c.globalAlpha = 1;
    }
  };

  // ---------------- above the hostiles ----------------
  const SHARD = 14;
  function wave(c, w, V) {
    const k = w.t / w.T, e = 1 - (1 - k) ** 3, r = Math.max(4, w.R * e), a = (1 - k) * V; add(c); c.globalAlpha = a;
    if (w.big) { // the release: the whole field stops. Twelve bars of light run out from the Operator
      FX.drawGlow(c, GOLD, w.x, w.y, 420 * (1 - k)); c.fillStyle = '#fff2c0'; for (let i = 0; i < 12; i++) { const q = UP + i / 12 * TAU, L = i % 3 ? 70 : 150, x = Math.cos(q), y = Math.sin(q), h = i % 3 ? 5 : 12; c.beginPath(); c.moveTo(w.x + x * (r - L) - y * h, w.y + y * (r - L) + x * h); c.lineTo(w.x + x * r, w.y + y * r); c.lineTo(w.x + x * (r - L) + y * h, w.y + y * (r - L) - x * h); c.closePath(); c.fill(); }
      c.strokeStyle = GOLD; c.lineWidth = 26 * (1 - k) + 2; c.globalAlpha = a * 0.5; c.beginPath(); c.arc(w.x, w.y, r, 0, TAU); c.stroke();
    } else {
      const q0 = w.noon ? 12 : SHARD; c.fillStyle = w.noon ? '#fff2c0' : GOLD; // glass shards fly off the dial
      for (let i = 0; i < q0; i++) { const q = i / q0 * TAU + (w.noon ? UP : w.x), x = Math.cos(q), y = Math.sin(q), L = (w.noon ? 60 : 34) * (1 - k * 0.6), h = (w.noon ? 7 : 5) * (1 - k); c.beginPath(); c.moveTo(w.x + x * (r - L), w.y + y * (r - L)); c.lineTo(w.x + x * (r - L * 0.3) - y * h, w.y + y * (r - L * 0.3) + x * h); c.lineTo(w.x + x * r, w.y + y * r); c.lineTo(w.x + x * (r - L * 0.3) + y * h, w.y + y * (r - L * 0.3) - x * h); c.closePath(); c.fill(); }
      FX.drawGlow(c, w.noon ? '#fff0b0' : GOLD, w.x, w.y, w.R * 0.8 * (1 - k));
      if (w.crack !== undefined) { c.strokeStyle = '#ffdf8a'; c.lineWidth = 5 * (1 - k); c.beginPath(); for (let i = 0; i < 7; i++) { const q = w.crack + (i - 3) * 0.42; let x = w.x, y = w.y; c.moveTo(x, y); for (let j = 1; j < 4; j++) { const t = q + Math.sin(i * 7 + j * 3) * 0.4; x += Math.cos(t) * w.R * 0.3; y += Math.sin(t) * w.R * 0.3; c.lineTo(x, y); } } c.stroke(); }
    }
    src(c); c.globalAlpha = 1;
  }
  const LOOK = { s: { fat: 1.25, edge: 2, trail: 0.9, glow: 24, tip: '#ff8a5a' }, m: { fat: 1.12, edge: 5.5, trail: 1, glow: 38, tip: '#ffb83a' }, h: { fat: 1, edge: 0, trail: 0, glow: 46, tip: '#ff9a2a' } };
  function handsAt(c, R, V) {
    const P = G.player, h = R.h, N = LL.T27.N, k = Math.min(1, R.sw * 3), L0 = h.units; if (!L0) return;
    if (h.full) { const t = 1 - (1 - Math.min(1, h.full.t / N.mid.T)) ** 2.6; add(c); swing(c, P.x, P.y, N.mid.R * G.stats.area, h.full.a + TAU * Math.max(0, t - 0.6), h.full.a + TAU * t, 9, V); src(c); }
    for (const kind of ['h', 'm', 's']) for (const u of L0) if (u.k === kind) { // the heavy hand lies lowest
      const o = LOOK[kind], pc = N.pace[kind], x = P.x + u.x, y = P.y + u.y, act = N.act * pc, live = u.st === 'act' && !h.full, up = u.lift, L = u.L * k * (1 + 0.16 * up), sp = Math.hypot(u.vx, u.vy);
      if (sp > 160 && kind !== 'h') { add(c); for (let i = 1; i < 4; i++) { c.globalAlpha = V * 0.2 * (1 - i / 4) * Math.min(1, sp / 700); put(c, kind, x - u.vx * 0.016 * i, y - u.vy * 0.016 * i, u.a, L, o.fat); } src(c); c.globalAlpha = 1; } // ghosts while it flies
      if (kind === 'h' && u.st === 'wind') { // the strip it will hit, filling as the hand rises
        const W = N.hand.h.w * Math.sqrt(G.stats.area); c.save(); c.translate(x, y); c.rotate(u.a0); c.globalAlpha = 0.1 + 0.16 * up; c.fillStyle = GOLD; c.fillRect(0, -W, u.L * up, W * 2); c.globalAlpha = 0.35 + 0.5 * up; c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); for (const e of [-1, 1]) { c.moveTo(0, W * e); c.lineTo(u.L, W * e); c.moveTo(u.L - 16, W * e); c.lineTo(u.L, W * e); c.lineTo(u.L, W * e * 0.6); } c.stroke(); c.restore(); c.globalAlpha = 1;
      }
      if (live && kind !== 'h') { const t = 1 - (1 - Math.min(1, u.t / act)) ** 2.6; add(c); swing(c, x, y, L, u.a0 + u.da * Math.max(0, t - (kind === 's' ? 0.6 : 0.8)), u.a, o.edge, V * o.trail * (1 - 0.6 * u.t / act)); src(c); }
      cast(c, kind, x + 4 + 10 * up, y + 7 + 46 * up, u.a, L, 0.46 - 0.2 * up);
      const yy = y - 30 * up;
      if (kind === 'h' && live && u.t >= act * 0.16) { const f = 1 - U.clamp((u.t - act * 0.16) / 0.32, 0, 1); if (f > 0) { add(c); c.globalAlpha = V * f; LL.S26.beam(c, x, y, x + Math.cos(u.a) * u.L, y + Math.sin(u.a) * u.L, 46 * f + 4, GOLD, f); src(c); c.globalAlpha = 1; } }
      put(c, kind, x, yy, u.a, L, o.fat * (1 + 0.12 * up));
      add(c); c.globalAlpha = V * (live ? 1 : 0.6); FX.drawGlow(c, o.tip, x + Math.cos(u.a) * L, yy + Math.sin(u.a) * L, o.glow * (1 + 0.5 * up)); src(c); c.globalAlpha = 1;
    }
  }
  const LOST = () => FX.sprite('lost27', GOLD, 64, 64, (g, hex) => { g.strokeStyle = rgba(hex, 0.95); g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke(); g.lineWidth = 4; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; g.beginPath(); g.moveTo(32 + Math.cos(a) * 17, 32 + Math.sin(a) * 17); g.lineTo(32 + Math.cos(a) * 25, 32 + Math.sin(a) * 25); g.stroke(); } });
  const baseTop = Wp.drawSGrade;
  Wp.drawSGrade = c => {
    const R = G.t27, V = FX.vfx(), P = G.player;
    if (R && P && G.weapons) {
      if (R.m === 1 && LL.T27.weapon()) handsAt(c, R, V);
      for (const w of R.waves) if (w.big || G.vis(w.x, w.y, w.R + 60)) wave(c, w, V);
      // Lost in Time: a stopped watch over the head, its hand running down with the time left
      let n = 0; c.strokeStyle = '#fff2c0'; c.lineWidth = 2;
      for (const e of G.enemies) { if (e.dead || !St.has(e, 'lost') || !G.vis(e.x, e.y, e.r) || ++n > 60) continue; const s = e.boss ? 22 : 11, y = e.y - e.r - s - 5, a = UP - e.fx.lost.t * 2.1; c.fillStyle = 'rgba(12,8,3,0.75)'; c.beginPath(); c.arc(e.x, y, s, 0, TAU); c.fill(); c.drawImage(LOST(), e.x - s * 1.2, y - s * 1.2, s * 2.4, s * 2.4); c.beginPath(); c.moveTo(e.x, y - s * 0.45); c.lineTo(e.x, y); c.lineTo(e.x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7); c.stroke(); }
    }
    baseTop(c);
  };
})(window.LL);

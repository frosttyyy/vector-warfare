// VECTOR WARFARE v2.7.0 — live pictures (LL.Pic): the style of the Operator portrait for the rest of the game. Loads after ui27.js.
// A menu places <canvas data-pic="kind:id">, and the loop here paints every one that is on screen (30 times a second, none in a match).
//   op:<class>      the Operator, breathing and looking at the pointer          sector:<id>   a view of the sector
//   crate:<kind>    an armoured crate, warm inside                              rank:<track>  a machine per Command Rank
//   reactor         the Reactor Core at its stage                               boss:<id>     a commander's face (also V.bossFace in a match)
// Heavy parts are painted once into cached canvases; a frame moves and lights them. Nothing here changes the game.
(function (LL) {
  const G = LL.G, U = LL.U, FX = LL.FX, V = LL.Vit, K = V.kit, { mix, canvas, seeded, path, vert, still, metal } = K, clamp = U.clamp, TAU = U.TAU;
  const Pic = LL.Pic = { kinds: {} }, cache = {}, S = () => LL.Save.data;
  const glow = (c, col, x, y, r, a = 1) => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; FX.drawGlow(c, col, x, y, r); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
  const once = (key, w, h, s, paint) => { const k = key + '|' + w + 'x' + h + '@' + s; if (cache[k]) return cache[k]; const [cv, g] = canvas(w, h, s); if (!g) return null; paint(g, seeded(11 + key.length * 7)); return (cache[k] = cv); };
  const poly = (c, p, fill, line, lw) => { path(c, p); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 1; c.stroke(); } };
  const ngon = (n, x, y, r, a = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(a + i * TAU / n) * r, y + Math.sin(a + i * TAU / n) * r]);
  const flick = (t, n) => 0.82 + 0.1 * Math.sin(t * 7.3 + n) + 0.08 * Math.sin(t * 17.1 + n * 3);
  const scan = (c, x, y, w, h, t, q) => { c.fillStyle = 'rgba(0,0,0,0.1)'; for (let i = y; i < y + h; i += 3) c.fillRect(x, i, w, 1); if (!q) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x, y + (t * 24) % (h + 24) - 12, w, 12); } };
  const scuffs = (g, r, x, y, w, h, n) => { g.strokeStyle = 'rgba(240,226,190,0.16)'; g.lineWidth = 0.6; g.beginPath(); for (let i = 0; i < n; i++) { const a = x + r() * w, b = y + r() * h; g.moveTo(a, b); g.lineTo(a + 2 + r() * 7, b - r() * 2.5); } g.stroke(); };
  let mx = 0, my = 0; if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });

  // ---------------- Operators ----------------
  Pic.kinds.op = (c, w, h, id, t, o) => {
    const op = LL.OPERATORS[id] || LL.OPERATORS.deadeye, z = h / 118, W = w / z, cx = W / 2, q = o.still; c.save(); c.scale(z, z);
    c.fillStyle = vert(c, 0, 118, mix('#15161c', op.color, 0.24), mix('#0b0b10', op.color, 0.06), '#050507'); c.fillRect(0, 0, W, 118);
    c.globalAlpha = 0.14; c.fillStyle = op.color; for (let x = 6; x < W; x += 24) c.fillRect(x, 0, 7, 118); c.globalAlpha = 1; glow(c, op.color, cx - 26, 14, 50);
    const A = K.operator(op, Math.max(1, Math.round(o.s * z * 2) / 2)); if (A) {
      const n = id.length, br = q ? 0 : Math.sin(t * 1.5 + n) * 1.1, dx = q ? 0 : o.lx * 3.4, dy = q ? 0 : o.ly * 2, blink = q ? 1 : (t * 0.37 + n * 0.31) % 1 > 0.985 ? 0.3 : 1;
      c.drawImage(A.body, cx - 76, 58 + br, 152, 110); c.drawImage(A.head, cx - 47 + dx, 2 + dy + br * 0.6, 94, 94); c.globalAlpha = blink * (o.dim || 1); c.drawImage(A.vis, cx - 47 + dx * 1.25, 2 + dy * 1.2 + br * 0.6, 94, 94); c.globalAlpha = 1;
      glow(c, A.col, cx + dx * 1.25, 46 + dy, 30, 0.5 * blink * (o.dim || 1));
      if (o.hurt) { c.save(); c.translate(cx + dx * 1.25, 49 + dy); c.scale(1.3, 1.3); for (const [lw, col, f] of [[1.9, '#050305', 0], [0.7, '#ff8a7a', 0.8]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (const L of [[[-3, -26], [2, -14], [-3, -7], [6, 2]], [[2, -14], [13, -17]], [[6, 2], [15, 9], [12, 20]], [[-3, -7], [-15, -3], [-19, 7]]]) L.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] + f, p[1] + f)); c.stroke(); } c.restore(); }
    }
    c.fillStyle = 'rgba(255,255,255,0.05)'; path(c, [[0, 0], [W * 0.5, 0], [W * 0.18, 118], [0, 118]]); c.fill(); scan(c, 0, 0, W, 118, t, q); c.restore();
  };

  // ---------------- commanders: half a face in facets, the other half mirrored in shade ----------------
  // f: [points, light]; e: eyes [x, y, r]; x: extra parts painted on top; m: a hot mouth
  const FACE = {
    warden: { f: [[[[0, -40], [18, -36], [28, -22], [0, -24]], 1], [[[28, -30], [46, -44], [42, -14], [30, -10]], 0.7], [[[0, -24], [28, -22], [32, 2], [0, -2]], 0.62], [[[32, 2], [28, 34], [12, 42], [14, 10]], 0.8], [[[0, -2], [32, 2], [14, 10], [0, 8]], 0.4]], e: [[15, -9, 6]], m: [[0, 14], [11, 14], [10, 36], [0, 38]] },
    toll: { f: [[[[0, -46], [12, -42], [20, -8], [0, -12]], 0.9], [[[12, -42], [30, -20], [36, 40], [22, 44], [20, -8]], 0.55], [[[0, 4], [20, 4], [18, 44], [0, 46]], 0.72], [[[0, -12], [20, -8], [20, 4], [0, 4]], 0.25]], e: [[9, -3, 3.4]], stripe: [0, 20, 17, 7] },
    juggernaut: { f: [[[[26, -40], [44, -40], [44, 0], [26, 0]], 0.9], [[[0, -24], [22, -22], [30, 0], [0, -4]], 1], [[[0, -4], [30, 0], [36, 20], [0, 14]], 0.6], [[[36, 20], [28, 40], [0, 40], [0, 14]], 0.8]], e: [[13, 5, 4]], bore: [[35, -34, 7]] },
    carrier: { f: [[[[0, -18], [24, -26], [48, -12], [44, 0], [0, -4]], 1], [[[0, -4], [44, 0], [26, 12], [0, 14]], 0.55], [[[0, 14], [26, 12], [14, 38], [0, 42]], 0.75], [[[18, -26], [21, -46], [24, -26]], 0.8]], e: [[0, 4, 6], [15, 4, 3.4], [27, 3, 2.4]] },
    colossus: { f: [[[[0, -44], [14, -42], [18, -30], [0, -28]], 1], [[[18, -30], [40, -20], [46, 12], [30, 4], [22, -18]], 0.72], [[[46, 12], [34, 42], [16, 44], [22, 24], [30, 4]], 0.55], [[[0, -28], [18, -30], [22, -18], [0, -20]], 0.5], [[[0, 32], [22, 24], [16, 44], [0, 46]], 0.7]], e: [[0, 4, 17]], e2: [[8, -35, 2]] },
    crucible: { f: [[[[0, -42], [34, -36], [40, -24], [0, -28]], 1], [[[0, -28], [40, -24], [42, 0], [0, -6]], 0.62], [[[24, 0], [42, 0], [38, 42], [22, 44]], 0.8], [[[0, 34], [22, 34], [22, 44], [0, 46]], 0.6]], e: [[14, -17, 4]], m: [[0, -4], [23, -1], [21, 32], [0, 32]] },
    valiant: { f: [[[[0, -36], [22, -30], [24, -18], [0, -22]], 1], [[[24, -30], [46, -24], [46, -14], [24, -16]], 0.8], [[[0, -22], [24, -18], [36, 4], [0, 0]], 0.7], [[[0, 0], [36, 4], [14, 44], [0, 48]], 0.5], [[[0, 0], [9, 2], [4, 46], [0, 48]], 0.95]], e: [[5, -13, 2.6], [12, -12, 2.6], [19, -10.5, 2.6]], bore: [[43, -19, 3.4]] },
    vulcan9: { f: [[[[0, -34], [42, -38], [46, -24], [18, -14], [0, -16]], 1], [[[0, -16], [18, -14], [24, 2], [0, 0]], 0.45], [[[24, -14], [38, -18], [36, 20], [24, 26], [24, 2]], 0.7], [[[0, 0], [24, 2], [24, 26], [14, 42], [0, 44]], 0.82]], e: [[11, -7, 5]], vein: 1 },
    nullarch: { f: [[[[4, -48], [16, -40], [26, -12], [5, -14]], 1], [[[5, -14], [26, -12], [22, 16], [6, 8]], 0.6], [[[6, 8], [22, 16], [12, 46], [5, 34]], 0.8], [[[30, -30], [40, -18], [36, 6], [30, -4]], 0.5]], e: [[13, -4, 3.6]], split: 1 },
    maulwerk: { f: [[[[30, -34], [46, -30], [46, 40], [30, 42]], 0.55], [[[0, -38], [26, -34], [30, -10], [0, -14]], 1], [[[0, -14], [30, -10], [28, 8], [0, 6]], 0.6], [[[0, 6], [28, 8], [20, 22], [24, 28], [12, 36], [14, 42], [0, 48]], 0.85]], e: [[14, -4, 4.4]], tread: 1 },
    halberd: { f: [[[[0, -50], [6, -36], [10, -14], [0, -14]], 1], [[[10, -20], [40, -30], [32, -4], [14, 0]], 0.7], [[[0, -14], [10, -14], [16, 14], [0, 16]], 0.5], [[[0, 16], [16, 14], [8, 44], [0, 48]], 0.8]], e: [[0, 0, 8]] },
    motherlode: { f: [[[[0, -44], [22, -36], [26, -20], [0, -24]], 1], [[[26, -20], [42, -6], [40, 20], [26, 12]], 0.65], [[[0, -24], [26, -20], [26, 12], [0, 14]], 0.5], [[[0, 14], [26, 12], [40, 20], [22, 42], [0, 46]], 0.8]], e: [[0, -6, 6], [14, -13, 4], [14, 2, 4], [33, 4, 3.4], [10, 26, 4]] },
    architect: { f: [[[[0, -48], [5, -30], [14, -44], [18, -26], [30, -34], [28, -14], [0, -18]], 1], [[[0, -18], [28, -14], [24, 6], [0, 2]], 0.55], [[[24, 6], [18, 36], [8, 44], [10, 14]], 0.8], [[[0, 2], [24, 6], [10, 14], [0, 12]], 0.35]], e: [[13, -5, 4.6]], m: [[0, 18], [8, 18], [6, 40], [0, 42]] },
    mini: { f: [[[[0, -34], [20, -30], [30, -12], [0, -14]], 1], [[[0, -14], [30, -12], [30, 8], [0, 4]], 0.55], [[[30, 8], [20, 34], [0, 40], [0, 4]], 0.8]], e: [[13, -4, 4.4]] }
  };
  const flip = p => p.map(q => [-q[0], q[1]]);
  const faceArt = (id, col, s) => once('face' + id + col, 104, 104, s, (g, r) => {
    const F = FACE[id], base = mix('#3b3a42', col, 0.24), tone = k => k < 1 ? mix('#07070a', base, clamp(k, 0, 1)) : mix(base, '#ffffff', clamp(k - 1, 0, 1)); g.translate(52, 52);
    const facet = (p, k) => { const ys = p.map(q => q[1]), a = Math.min(...ys), b = Math.max(...ys); poly(g, p, vert(g, a, b, tone(k * 1.3), tone(k * 0.68)), tone(k * 1.6), 0.6); };
    for (const [p, k] of F.f) { facet(p, k * 0.5); facet(flip(p), k); }
    for (const q of [-1, 1]) {
      if (F.tread) for (let y = -32; y < 40; y += 7) { g.fillStyle = '#08070a'; g.fillRect(q * 38 - 7, y, 14, 3); g.fillStyle = tone(q < 0 ? 1.3 : 0.7); g.fillRect(q * 38 - 7, y + 3, 14, 1); }
      if (F.bore) for (const [x, y, w] of F.bore) { poly(g, ngon(6, q * x, y, w), '#050406', tone(q < 0 ? 1.7 : 0.9), 1.6); }
      if (F.stripe) { const [, y, w, h] = F.stripe; for (let i = 0; i < 3; i++) poly(g, [[q * 1, y + i * 8 + 4], [q * w, y + i * 8 - 3], [q * w, y + i * 8 - 3 + h * 0.6], [q * 1, y + i * 8 + 4 + h * 0.6]], q < 0 ? '#c9a24a' : '#6b5526'); }
    }
    if (F.m) { poly(g, F.m.concat(flip(F.m).reverse()), '#060304', tone(1.3), 1); }
    for (const [x, y, w] of F.e.concat(F.e2 || [])) for (const q of x ? [-1, 1] : [1]) poly(g, ngon(6, q * x, y, w + 2, Math.PI / 6), '#050406', tone(q < 0 || !x ? 1.5 : 0.85), 0.9);
    for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 60, y = (r() - 0.5) * 70; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, y, 1.8, 1.8); g.fillStyle = 'rgba(255,240,210,0.3)'; g.fillRect(x, y, 1.8, 0.6); } // rivets
    g.globalCompositeOperation = 'source-atop'; scuffs(g, r, -46, -46, 92, 92, 26); const k = g.createLinearGradient(8, 0, 50, 0); k.addColorStop(0, FX.rgba(col, 0)); k.addColorStop(1, FX.rgba(col, 0.42)); g.fillStyle = k; g.fillRect(-52, -52, 104, 104); g.globalCompositeOperation = 'source-over';
  });
  const CR = (() => { const r = seeded(77), l = []; for (let i = 0; i < 9; i++) { let x = (r() - 0.5) * 60, y = (r() - 0.5) * 60, a = r() * TAU; const p = [[x, y]]; for (let j = 0; j < 4; j++) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * 9; y += Math.sin(a) * 9; p.push([x, y]); } l.push(p); } return l; })();
  // o: k hull 0..1, hit 0..1, rage (last phase), lx ly where it looks
  Pic.kinds.boss = (c, w, h, id, t, o) => {
    id = FACE[id] ? id : 'mini'; const F = FACE[id], d = o.col || (LL.BOSSES.find(b => b.id === id) || {}).color || '#e8483a', q = o.still, k = o.k === undefined ? 1 : o.k, hit = o.hit || 0, z = Math.min(w, h) / 104; c.save(); c.scale(z, z); const W = w / z, H = h / z, cx = W / 2, cy = H / 2;
    c.fillStyle = vert(c, 0, H, mix('#17131a', d, o.rage ? 0.42 : 0.22), '#0b090d', '#050406'); c.fillRect(0, 0, W, H); glow(c, d, cx + 24, 12, 60, o.rage ? 0.9 : 0.6);
    if (!q) for (let i = 0; i < 9; i++) { const u = (t * (0.18 + i * 0.021) + i * 0.137) % 1; c.fillStyle = FX.rgba(d, (1 - u) * 0.8); c.fillRect((i * 37.7) % W + Math.sin(t + i) * 3, H - u * H, 1.4, 2.6); }
    const j = q ? 0 : hit * 4, jx = (Math.random() - 0.5) * j, jy = (Math.random() - 0.5) * j, br = q ? 0 : Math.sin(t * (o.rage ? 3.4 : 1.7)) * 1, gx = q ? 0 : o.lx * 2.4, gy = q ? 0 : o.ly * 1.8, im = faceArt(id, d, Math.max(1, Math.round(o.s * z * 2) / 2)); if (!im) { c.restore(); return; }
    if (F.split) { const gap = 1.5 + (q ? 0 : Math.sin(t * 1.1) * 1.5); glow(c, '#ffffff', cx, cy, 34, 0.35 * flick(t, 1)); for (const s of [0, 1]) c.drawImage(im, s * im.width / 2, 0, im.width / 2, im.height, cx - 52 + s * 52 + (s ? gap : -gap) + jx, cy - 52 + (s ? br : -br) + jy, 52, 104); }
    else c.drawImage(im, cx - 52 + gx * 0.5 + jx, cy - 52 + br + jy, 104, 104);
    c.save(); c.translate(cx + gx * 0.5 + jx, cy + br + jy); const lit = (q ? 1 : flick(t, 2)) * (k < 0.35 && !q && Math.random() < 0.12 ? 0.35 : 1), hot = mix(d, '#ffffff', 0.35);
    if (F.m) { const p = F.m.concat(flip(F.m).reverse()); c.save(); path(c, p); c.clip(); const ys = F.m.map(a => a[1]), a = Math.min(...ys), b = Math.max(...ys); c.fillStyle = vert(c, a, b, FX.rgba('#7a1c08', 0.9), '#ff7a2a', '#ffe09a'); c.globalAlpha = 0.65 + 0.35 * lit; c.fillRect(-30, a, 60, b - a); c.globalAlpha = 1; c.fillStyle = '#0a0506'; for (let y = a + 3; y < b; y += 6) c.fillRect(-30, y, 60, 2.2); c.restore(); glow(c, '#ff7a2a', 0, (F.m[0][1] + F.m[2][1]) / 2, 26, 0.7 * lit); }
    if (F.vein) { c.strokeStyle = FX.rgba('#ff8a3a', 0.5 + 0.5 * lit); c.lineWidth = 1.5; c.beginPath(); for (const p of [[[4, 6], [10, 14], [6, 24], [12, 36]], [[-6, 8], [-12, 18], [-8, 32]], [[-30, -10], [-28, 2], [-32, 14]], [[30, -8], [32, 8]]]) p.forEach((a, i) => c[i ? 'lineTo' : 'moveTo'](a[0], a[1])); c.stroke(); }
    for (const [x, y, w2] of F.e.concat(F.e2 || [])) for (const s of x ? [-1, 1] : [1]) { const ex = s * x, a = ngon(6, ex, y, w2, Math.PI / 6); poly(c, a, FX.rgba(mix(d, '#2a0608', 0.4), 1)); c.globalAlpha = lit; poly(c, ngon(6, ex + gx * w2 * 0.09, y + gy * w2 * 0.09, w2 * 0.62, Math.PI / 6), hot); poly(c, ngon(6, ex + gx * w2 * 0.12, y + gy * w2 * 0.12, w2 * 0.26, Math.PI / 6), '#fffaf0'); c.globalAlpha = 1; glow(c, d, ex, y, w2 * 3.4, 0.75 * lit); }
    if (k < 0.85) { const n = Math.ceil((0.85 - k) / 0.85 * CR.length); for (const [lw, col, f] of [[2, '#050305', 0], [0.8, k < 0.4 ? '#ff9a5a' : '#cfc5b4', 0.8]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i < n; i++) CR[i].forEach((p, m) => c[m ? 'lineTo' : 'moveTo'](p[0] * 0.8 + f, p[1] * 0.8 + f)); c.stroke(); } if (k < 0.5 && !q && Math.random() < 0.2) glow(c, '#ffe0a0', CR[n - 1][2][0] * 0.8, CR[n - 1][2][1] * 0.8, 12); }
    c.restore(); if (hit > 0.05) { c.fillStyle = 'rgba(255,240,225,' + (0.28 * hit).toFixed(3) + ')'; c.fillRect(0, 0, W, H); } scan(c, 0, 0, W, H, t, q); c.restore();
  };

  // ---------------- sectors: a far layer, a near layer and one thing that moves ----------------
  const HAZE = { foundry: '#d9772f', cryo: '#9cc4d8', reactor: '#e2503a', drydock: '#8fa6c8', munitions: '#d9a227', blacksite: '#b8483e', shipbreak: '#c98a4a', deepbore: '#ff6a2a', zeropoint: '#d8d2c0', hollowline: '#a89a80' };
  const VIEW = {
    foundry: g => { for (const x of [20, 74, 128]) { g.fillRect(x, 16, 26, 44); g.fillRect(x + 8, 4, 8, 14); } g.fillRect(0, 12, 170, 4); g.fillRect(98, 12, 14, 16); },
    cryo: g => { for (const [x, h] of [[14, 36], [46, 46], [92, 40], [126, 50]]) { g.fillRect(x, 60 - h, 24, h); g.fillRect(x + 4, 56 - h, 16, 4); } g.fillRect(0, 36, 170, 3); g.fillRect(0, 43, 170, 2); },
    reactor: g => { poly(g, [[52, 60], [60, 10], [110, 10], [118, 60]], g.fillStyle); g.fillRect(0, 48, 170, 12); for (const x of [14, 32, 132, 150]) g.fillRect(x, 22, 7, 38); },
    drydock: g => { poly(g, [[18, 38], [96, 26], [158, 30], [150, 42], [40, 48]], g.fillStyle); for (const x of [6, 60, 118, 160]) g.fillRect(x, 4, 4, 56); g.fillRect(0, 6, 170, 4); },
    munitions: g => { for (let x = 10; x < 160; x += 22) { poly(g, [[x, 60], [x, 34], [x + 6, 22], [x + 12, 34], [x + 12, 60]], g.fillStyle); } g.fillRect(0, 8, 170, 6); g.fillRect(70, 12, 16, 14); },
    blacksite: g => { g.fillRect(0, 0, 40, 60); g.fillRect(130, 0, 40, 60); g.fillRect(40, 0, 90, 8); poly(g, [[70, 60], [70, 24], [85, 14], [100, 24], [100, 60]], g.fillStyle); },
    shipbreak: g => { g.fillRect(12, 6, 6, 54); g.fillRect(150, 6, 6, 54); g.fillRect(12, 6, 144, 5); g.fillRect(92, 10, 3, 18); poly(g, [[34, 60], [44, 34], [84, 30], [92, 44], [130, 40], [140, 60]], g.fillStyle); },
    deepbore: g => { poly(g, [[0, 0], [52, 0], [40, 26], [54, 60], [0, 60]], g.fillStyle); poly(g, [[170, 0], [120, 0], [132, 30], [116, 60], [170, 60]], g.fillStyle); g.fillRect(80, 0, 10, 34); poly(g, [[74, 34], [96, 34], [85, 50]], g.fillStyle); },
    zeropoint: g => { poly(g, [[80, 60], [84, 6], [88, 6], [92, 60]], g.fillStyle); for (const y of [16, 26, 38]) g.fillRect(85 - y * 0.6, y, y * 1.2, 2.4); g.fillRect(0, 52, 170, 8); for (const x of [18, 138]) g.fillRect(x, 34, 18, 20); },
    hollowline: g => { for (const [x, h, w] of [[4, 26, 20], [30, 40, 14], [52, 20, 26], [96, 44, 12], [112, 30, 22], [144, 22, 20]]) poly(g, [[x, 60], [x, 60 - h], [x + w * 0.4, 56 - h], [x + w * 0.6, 64 - h], [x + w, 60 - h * 0.7], [x + w, 60]], g.fillStyle); }
  };
  Pic.kinds.sector = (c, w, h, id, t, o) => {
    if (!VIEW[id]) id = 'foundry'; const col = HAZE[id], z = h / 60, W = w / z, q = o.still || !o.live, im = once('view' + id, 170, 60, Math.max(1, Math.round(o.s * z * 2) / 2), (g, r) => {
      g.fillStyle = vert(g, 0, 60, '#0c0b0f', mix('#141118', col, 0.3), mix('#1c1512', col, 0.55)); g.fillRect(0, 0, 170, 60);
      g.save(); g.translate(-14, 9); g.scale(1.1, 0.85); g.fillStyle = mix('#1b191f', col, 0.34); VIEW[id](g); g.restore(); const f = g.createLinearGradient(0, 20, 0, 60); f.addColorStop(0, FX.rgba(col, 0)); f.addColorStop(1, FX.rgba(col, 0.4)); g.fillStyle = f; g.fillRect(0, 0, 170, 60); // haze between the layers
      g.save(); g.fillStyle = '#0d0b0f'; VIEW[id](g); g.restore(); g.fillStyle = FX.rgba(mix(col, '#ffffff', 0.4), 0.75); for (let i = 0; i < 12; i++) g.fillRect(4 + r() * 160, 22 + r() * 32, 2, 1.2); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.strokeRect(0, 0, 170, 60);
    }); if (!im) return; c.save(); c.scale(z, z); c.translate(W - 170, 0); c.drawImage(im, 0, 0, 170, 60);
    const f = q ? 0.7 : flick(t, id.length);
    if (id === 'foundry') { c.fillStyle = vert(c, 28, 58, '#ffe6a8', '#ff7a2a'); c.fillRect(103, 28, 2.6, 28); glow(c, '#ff8a3a', 104, 56, 24, f); }
    else if (id === 'cryo') for (let i = 0; i < 4; i++) { const u = q ? 0.4 : (t * 0.2 + i * 0.25) % 1; glow(c, '#b8dcea', 60 + i * 24 + u * 8, 30 - u * 18, 9 + u * 10, (1 - u) * 0.5); }
    else if (id === 'reactor') { glow(c, '#ff5a3a', 85, 30, 30, f); c.fillStyle = FX.rgba('#ffd0a0', f); for (let i = 0; i < 4; i++) c.fillRect(72, 18 + i * 8, 26, 1.6); }
    else if (id === 'drydock') { const u = q ? 0.3 : (t * 0.5) % 1; for (const [x, y] of [[40, 47], [96, 26], [157, 31]]) glow(c, u < 0.2 ? '#ff4a3a' : '#d8e2f4', x, y, u < 0.2 ? 14 : 7, 0.9); }
    else if (id === 'munitions') { const u = q ? 0 : Math.abs(Math.sin(t * 1.4)); c.fillStyle = '#17141a'; c.fillRect(72, 14 + u * 5, 12, 12); if (u > 0.93) glow(c, '#ffd36b', 78, 34, 22); }
    else if (id === 'blacksite') { glow(c, '#ff3a3a', 85, 38, 26, 0.4 + 0.5 * (q ? 0.5 : Math.sin(t * 1.3) ** 2)); c.fillStyle = '#ffe0d8'; c.fillRect(84, 26, 2, 34); }
    else if (id === 'shipbreak') { if (q || (t * 3 | 0) % 5 < 3) { glow(c, '#ffd9a0', 93, 34, 16 * f); if (!q) for (let i = 0; i < 5; i++) { const u = (t * 2 + i * 0.2) % 1; c.fillStyle = '#ffc060'; c.fillRect(93 + Math.sin(i * 9) * 16 * u, 34 + u * u * 24, 1.3, 1.3); } } }
    else if (id === 'deepbore') { glow(c, '#ff6a2a', 85, 58, 44, f); c.fillStyle = '#ffd08a'; c.fillRect(56, 57, 60, 3); }
    else if (id === 'zeropoint') { const u = q ? 0.5 : (t * 0.6) % 1; glow(c, '#ffffff', 86, 8, 12, 0.9); c.strokeStyle = 'rgba(255,250,230,' + (0.7 * (1 - u)).toFixed(3) + ')'; c.lineWidth = 1.2; poly(c, ngon(6, 86, 8, 6 + u * 44), null, c.strokeStyle, 1.2); }
    else { const u = q ? 1 : (t * 0.9 + Math.sin(t * 0.7)) % 3; if (u < 0.16) { c.fillStyle = 'rgba(255,220,170,0.3)'; c.fillRect(0, 0, 170, 40); } glow(c, '#ff8a4a', 106, 52, 16, f * 0.8); }
    c.restore();
  };

  // ---------------- crates ----------------
  const CRATE = { ordnance: ['#8a62bd', 2], sgrade: ['#d6b864', 3], vault: ['#d23a50', 4], techc: ['#5b8fc9', 2] };
  Pic.kinds.crate = (c, w, h, id, t, o) => {
    const [col, bands] = CRATE[id] || CRATE.ordnance, q = o.still, z = h / 104, W = w / z, im = once('crate' + id, 190, 104, Math.max(1, Math.round(o.s * z * 2) / 2), (g, r) => {
      const X = 25, Y = 34, A = 140, B = 56, base = mix('#33313a', col, 0.2);
      poly(g, [[X - 12, Y + B + 8], [X + A + 12, Y + B + 8], [X + A, Y + B - 6], [X, Y + B - 6]], 'rgba(0,0,0,0.6)');
      poly(g, [[X + 12, Y - 16], [X + A - 12, Y - 16], [X + A, Y], [X, Y]], vert(g, Y - 16, Y, mix(base, '#ffffff', 0.32), mix(base, '#ffffff', 0.1)), mix(base, '#ffffff', 0.45), 0.8); // lid
      g.fillStyle = vert(g, Y, Y + B, mix(base, '#000000', 0.05), mix(base, '#000000', 0.62)); g.fillRect(X, Y, A, B); g.fillStyle = '#060507'; g.fillRect(X, Y + 13, A, 4); // seam
      for (let i = 0; i < bands; i++) { const x = X + A * (i + 0.5) / bands - 7; g.fillStyle = vert(g, Y - 14, Y + B, mix(col, '#ffffff', 0.25), mix(col, '#000000', 0.6)); poly(g, [[x + 1, Y - 16], [x + 13, Y - 16], [x + 14, Y], [x, Y]], g.fillStyle); g.fillRect(x, Y, 14, B); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x + 13, Y, 1.4, B); for (const y of [Y + 5, Y + 24, Y + B - 6]) { g.fillStyle = '#0b090c'; g.fillRect(x + 5, y, 4, 4); g.fillStyle = 'rgba(255,240,210,0.6)'; g.fillRect(x + 5, y, 4, 1); } }
      g.fillStyle = '#0b090d'; g.fillRect(X + A / 2 - 14, Y + 7, 28, 20); g.strokeStyle = mix(col, '#ffffff', 0.3); g.strokeRect(X + A / 2 - 13.5, Y + 7.5, 27, 19); // lock
      for (const x of [X, X + A - 9]) for (const y of [Y, Y + B - 9]) { g.fillStyle = mix(base, '#ffffff', 0.24); g.fillRect(x, y, 9, 9); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x + 2, y + 7, 7, 2); }
      scuffs(g, r, X, Y, A, B, 44); g.strokeStyle = 'rgba(255,240,210,0.3)'; g.beginPath(); g.moveTo(X, Y + 0.5); g.lineTo(X + A, Y + 0.5); g.stroke();
    }); if (!im) return; c.save(); c.scale(z, z); const x = W / 2 - 95, p = q ? 0.7 : 0.6 + 0.4 * Math.sin(t * 1.8 + id.length);
    c.fillStyle = vert(c, 0, 104, mix('#121016', col, 0.26), '#0a080c', '#141116'); c.fillRect(0, 0, W, 104); glow(c, col, W / 2, 20, 90, 0.45); for (let i = 0; i < 2; i++) { c.fillStyle = 'rgba(255,240,210,0.05)'; const a = W / 2 + (i ? 70 : -70); path(c, [[a - 8, 0], [a + 8, 0], [a + 40, 104], [a - 40, 104]]); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, 92, W, 12); c.drawImage(im, x, 0, 190, 104);
    c.fillStyle = FX.rgba(mix(col, '#ffffff', 0.45), p); c.fillRect(x + 25, 48, 140, 1.4); glow(c, col, W / 2, 49, 60, 0.5 * p); // light in the seam
    const b = q ? 0 : (t * 1.2) % 3 | 0; for (let i = 0; i < 3; i++) { c.fillStyle = i === b ? mix(col, '#ffffff', 0.6) : '#2a2630'; c.fillRect(x + 87 + i * 6, 46, 4, 4); }
    if (!q) for (let i = 0; i < 8; i++) { const u = (t * (0.1 + i * 0.013) + i * 0.17) % 1; c.fillStyle = FX.rgba(mix(col, '#ffffff', 0.5), Math.sin(u * Math.PI) * 0.6); c.fillRect((i * 53.3) % W, 88 - u * 80, 1.5, 1.5); }
    c.restore();
  };

  // ---------------- Command Ranks: one machine per track ----------------
  Pic.kinds.rank = (c, w, h, id, t, o) => {
    const T = LL.T18.TRACKS[id], col = T ? T.col : '#c9a24a', r = LL.T18.ranks()[id] | 0, q = o.still, z = Math.min(w / 80, h / 90), W = w / z, H = h / z, oy = (H - 90) / 2, st = mix('#3a3942', col, 0.16), hi = mix(st, '#ffffff', 0.35), cx = W / 2; c.save(); c.scale(z, z);
    c.fillStyle = vert(c, 0, H, mix('#15131a', col, 0.2), '#0a090c', '#060507'); c.fillRect(0, 0, W, H); c.translate(0, oy); glow(c, col, cx - 16, 8, 60, 0.4); const steel = (y0, y1) => vert(c, y0, y1, hi, st, '#0c0b0f'), on = Math.min(1, 0.25 + r / 30), f = q ? 0.8 : flick(t, id.length);
    if (id === 'fire') { const k = q ? 0 : Math.max(0, 1 - (t * 1.6 % 1) * 5); c.save(); c.translate(-k * 5, 0); c.fillStyle = steel(28, 62); c.fillRect(-4, 28, cx - 6, 34); c.fillStyle = steel(35, 55); c.fillRect(cx - 12, 35, 34, 20); c.fillStyle = '#060507'; for (let i = 0; i < 4; i++) c.fillRect(cx - 8 + i * 7, 38, 3.4, 4); c.fillStyle = FX.rgba('#ff5a1a', 0.7 * on); c.fillRect(cx - 12, 45, 34, 10); c.fillStyle = steel(31, 59); c.fillRect(cx + 22, 31, 7, 28); c.restore(); if (k > 0) { glow(c, '#ffb45a', cx + 36, 45, 26 * k + 8, k); poly(c, [[cx + 28, 39], [cx + 34 + 30 * k, 45], [cx + 28, 51]], '#fff1c8'); } else glow(c, '#ff7a2a', cx + 28, 45, 14, on); }
    else if (id === 'cadence') { const u = q ? 0 : (t * (0.8 + r * 0.02)) % 1; for (let i = -1; i < W / 15 + 1; i++) { const x = i * 15 + u * 15, y = 42 + Math.sin(x * 0.07) * 7; c.fillStyle = '#17141a'; c.fillRect(x - 1, y + 4, 16, 9); poly(c, [[x + 3, y + 22], [x + 3, y - 8], [x + 6.5, y - 18], [x + 10, y - 8], [x + 10, y + 22]], vert(c, y - 18, y + 22, '#ffe9ac', col, '#4a3410'), 'rgba(0,0,0,0.7)', 0.8); c.fillStyle = '#c86a3a'; poly(c, [[x + 3, y - 8], [x + 6.5, y - 18], [x + 10, y - 8]], '#c8703e'); } }
    else if (id === 'lethal') { const a = q ? 0 : t * 0.5; for (const [R, n, v] of [[34, 8, 1], [24, 6, -1.6]]) { c.save(); c.translate(cx, 45); c.rotate(a * v); for (let i = 0; i < n; i++) { c.rotate(TAU / n); c.fillStyle = i % 2 ? st : hi; c.fillRect(R - 3, -5, 5, 10); } c.restore(); } c.strokeStyle = FX.rgba(col, 0.9); c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx - 40, 45); c.lineTo(cx - 9, 45); c.moveTo(cx + 9, 45); c.lineTo(cx + 40, 45); c.moveTo(cx, 6); c.lineTo(cx, 36); c.moveTo(cx, 54); c.lineTo(cx, 84); c.stroke(); poly(c, ngon(4, cx, 45, 6), '#fff0e6'); glow(c, col, cx, 45, 26 * (0.6 + 0.4 * f), on + 0.3); }
    else if (id === 'bulwark') { const n = 2 + Math.min(4, Math.floor(r / 8)); for (let i = n - 1; i >= 0; i--) { const x = cx - 24 + i * 10, y = 10 + i * 3; poly(c, [[x - 18, y], [x + 18, y], [x + 22, y + 34], [x, y + 64 - i * 2], [x - 22, y + 34]], vert(c, y, y + 64, mix(hi, '#ffffff', i ? 0 : 0.1), mix(st, '#000000', i * 0.12), '#0c0b0f'), i ? '#060507' : mix(col, '#ffffff', 0.3), 1.2); } c.fillStyle = 'rgba(0,0,0,0.5)'; for (const [x, y] of [[-36, 18], [-12, 18], [-36, 42], [-12, 42]]) c.fillRect(cx + x, y, 3, 3); const u = q ? 0.5 : (t * 0.3) % 1.6; c.save(); path(c, [[cx - 42, 10], [cx - 6, 10], [cx - 2, 44], [cx - 24, 74], [cx - 46, 44]]); c.clip(); c.fillStyle = 'rgba(255,255,255,0.2)'; const x = cx - 60 + u * 80; path(c, [[x, 0], [x + 8, 0], [x - 12, 90], [x - 20, 90]]); c.fill(); c.restore(); }
    else if (id === 'mobility') { for (const y of [28, 62]) { c.fillStyle = steel(y - 13, y + 13); poly(c, [[cx - 8, y - 9], [cx + 30, y - 13], [cx + 46, y - 6], [cx + 46, y + 6], [cx + 30, y + 13], [cx - 8, y + 9]], c.fillStyle, '#060507'); c.fillStyle = '#0a090c'; for (let i = 0; i < 3; i++) c.fillRect(cx + 4 + i * 8, y - 8, 3, 16); const L = (24 + 22 * on) * (q ? 1 : 0.85 + 0.15 * flick(t * 2, y)); poly(c, [[cx - 8, y - 8], [cx - 8 - L, y], [cx - 8, y + 8]], FX.rgba(col, 0.85)); poly(c, [[cx - 8, y - 4], [cx - 8 - L * 0.55, y], [cx - 8, y + 4]], '#ffffff'); glow(c, col, cx - 18, y, 26, 0.8); } }
    else { const rr = seeded(5), n = 10 + Math.min(20, r); for (let i = 0; i < n; i++) { const x = cx + (rr() - 0.5) * 74 * (1 - i / 60), y = 82 - i * 1.7 - rr() * 5, a = rr() * TAU, s = 5 + rr() * 6; poly(c, ngon(i % 3 ? 6 : 4, x, y, s, a), i % 4 ? vert(c, y - s, y + s, hi, st, '#0c0b0f') : vert(c, y - s, y + s, '#ffe9ac', '#c9a24a', '#4a3410'), '#060507', 0.8); } if (!q) for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i * 0.33) % 1; glow(c, '#fff1b8', cx - 24 + i * 24, 60 - i * 6, 10 * Math.sin(u * Math.PI), 0.9); } }
    c.fillStyle = 'rgba(255,255,255,0.04)'; path(c, [[0, -oy], [W * 0.45, -oy], [W * 0.15, 90 + oy], [0, 90 + oy]]); c.fill(); scan(c, 0, -oy, W, H, t, q); c.restore();
  };

  // ---------------- the Reactor Core: six rods, a vessel, three cell ports ----------------
  Pic.kinds.reactor = (c, w, h, id, t, o) => {
    const T = LL.T20, A = LL.Ascend, q = o.still, z = Math.min(w, h) / 400, W = w / z, H = h / z, cx = W / 2, cy = H / 2, st = T.coreStage(), heat = clamp(T.coreFuel() / 60, 0, 1), col = mix('#a8322c', '#ffb45a', heat), rods = T.RODS; c.save(); c.scale(z, z);
    c.clearRect(0, 0, W, H); glow(c, col, cx, cy, 200, 0.25 + 0.4 * heat);
    const im = once('vessel', 400, 400, Math.max(1, Math.round(o.s * z * 2) / 2), (g, r) => {
      g.translate(200, 200); const ring = (R, i, a, b) => { g.beginPath(); ngon(12, 0, 0, R, Math.PI / 12).forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); ngon(12, 0, 0, i, Math.PI / 12).reverse().forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fillStyle = vert(g, -R, R, a, b, '#0b0a0d'); g.fill('evenodd'); g.strokeStyle = '#050406'; g.lineWidth = 1.5; g.stroke(); };
      ring(188, 160, '#57515a', '#28252c'); ring(158, 148, '#8a7244', '#3a2d18'); ring(112, 96, '#4a4650', '#211f26');
      for (let i = 0; i < 24; i++) { const a = i * TAU / 24, x = Math.cos(a) * 173, y = Math.sin(a) * 173; g.fillStyle = '#060507'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = 'rgba(255,240,210,0.45)'; g.fillRect(x - 3, y - 3, 6, 1.6); }
      g.globalCompositeOperation = 'source-atop'; scuffs(g, r, -190, -190, 380, 380, 120); g.globalCompositeOperation = 'source-over';
    }); if (im) c.drawImage(im, cx - 200, cy - 200, 400, 400); c.translate(cx, cy);
    // stage lamps around the outer ring
    for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.32, on = i < st; c.save(); c.rotate(a); c.translate(174, 0); c.rotate(Math.PI / 2); c.fillStyle = '#060507'; c.fillRect(-19, -8, 38, 16); c.fillStyle = on ? '#ffd98a' : '#2b2426'; c.fillRect(-16, -5, 32, 10); c.restore(); if (on) glow(c, '#ffb45a', Math.cos(a) * 174, Math.sin(a) * 174, 26, 0.7 * (q ? 1 : flick(t, i))); }
    // rods: they slide in and heat up with their rank
    rods.forEach((k, i) => { const a = -Math.PI / 2 + (i + 0.5) * TAU / 6, u = A.rank(k) / A.NODES[k].max; c.save(); c.rotate(a); const x0 = 66 + (1 - u) * 22; c.fillStyle = vert(c, -13, 13, '#6a6470', '#2c2930', '#0e0d11'); c.fillRect(x0, -13, 150 - x0, 26); c.strokeStyle = '#050406'; c.strokeRect(x0, -13, 150 - x0, 26); for (let j = 0; j < 10; j++) { c.fillStyle = j < u * 10 ? mix('#c8402a', '#fff0b8', j / 12 + (q ? 0 : 0.08 * Math.sin(t * 4 + j + i))) : '#141217'; c.fillRect(x0 + 5 + j * ((138 - x0) / 10), -6, (138 - x0) / 10 - 2.4, 12); } c.restore(); if (u) glow(c, col, Math.cos(a) * 92, Math.sin(a) * 92, 46, 0.6 * u); });
    // the plasma: turning shells of light around a bright heart
    const live = heat > 0 ? 1 : 0.25, b = q ? 1 : 1 + 0.05 * Math.sin(t * (2 + 3 * heat)); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { c.save(); c.rotate((q ? i : t * (0.25 + 0.5 * heat) * (i % 2 ? -1 : 1) + i)); c.scale(1, 0.62 + 0.3 * Math.sin(i * 2 + (q ? 0 : t * 0.7))); c.globalAlpha = 0.5 * live; poly(c, ngon(6 + i, 0, 0, (28 + i * 9 + heat * 8) * b), null, mix(col, '#ffffff', 0.3), 2.4); c.restore(); }
    c.globalAlpha = 1; FX.drawGlow(c, col, 0, 0, (70 + 50 * heat) * b); c.globalAlpha = live; FX.drawGlow(c, '#fff0c8', 0, 0, (26 + 26 * heat) * b); c.globalAlpha = 1;
    if (!q && heat > 0) for (let i = 0; i < 6 + 10 * heat; i++) { const u = (t * (0.35 + (i % 5) * 0.08) + i * 0.173) % 1, a = i * 2.4 + t * 0.4, R = 14 + u * 64; c.fillStyle = FX.rgba('#ffd9a0', (1 - u) * 0.9); c.fillRect(Math.cos(a) * R - 1, Math.sin(a) * R - 1, 2.2, 2.2); }
    c.globalCompositeOperation = 'source-over';
    const cells = T.cellsIn(), n = T.cellSlots(); for (let i = 0; i < 3; i++) { const x = (i - 1) * 46, y = 174 - Math.abs(i - 1) * 9, k = cells[i]; poly(c, ngon(6, x, y, 19, Math.PI / 6), '#0a080b', i < n ? '#d6b864' : '#3a343c', 2); if (k) { poly(c, ngon(6, x, y, 12, Math.PI / 6), mix(T.CELL[k].col, '#ffffff', 0.15)); glow(c, T.CELL[k].col, x, y, 34, q ? 0.9 : flick(t, i)); } else if (i >= n) { c.strokeStyle = '#3a343c'; c.beginPath(); c.moveTo(x - 6, y - 6); c.lineTo(x + 6, y + 6); c.moveTo(x + 6, y - 6); c.lineTo(x - 6, y + 6); c.stroke(); } }
    c.restore();
  };

  // ---------------- painting ----------------
  Pic.draw = (el, t, extra) => {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const c = el.getContext && el.getContext('2d'); if (!c) return; const R = el.getBoundingClientRect(), s = clamp(Math.round((R.width / w) * (window.devicePixelRatio || 1) * 4) / 4, 1, 2.5), cw = Math.round(w * s), ch = Math.round(h * s); if (el.width !== cw || el.height !== ch) { el.width = cw; el.height = ch; }
    const [kind, id] = el.dataset.pic.split(':'), f = Pic.kinds[kind]; if (!f) return; c.setTransform(s, 0, 0, s, 0, 0);
    const dx = mx - R.x - R.width / 2, dy = my - R.y - R.height * 0.4, d = Math.hypot(dx, dy) || 1, g = Math.min(1, d / 160); f(c, w, h, id, t, Object.assign({ s, still: still(), lx: dx / d * g, ly: dy / d * g }, el.dataset.hurt ? { hurt: 1, dim: 0.35 } : null, extra));
  };
  let last = 0; const loop = now => {
    if (typeof requestAnimationFrame === 'undefined') return; requestAnimationFrame(loop); if (now - last < 33) return; last = now; if (G.state === 'run') return;
    for (const el of document.querySelectorAll('#screens canvas[data-pic]')) { if (!el.offsetParent) continue; const live = /^(sector|threat)/.test(el.dataset.pic) || el.dataset.idle ? el.closest('.on,.sel,:hover') : 1; if (el._p && (still() || !live) && el._w === el.clientWidth) continue; Pic.draw(el, now / 1000, { live }); el._p = 1; el._w = el.clientWidth; }
  };
  if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(loop);
  // in a match: the commander next to its bar. It looks at the Operator, flinches when hit and cracks as its Hull falls.
  const B = { b: null, k: 1, hit: 0, t: 0 };
  V.bossFace = dt => {
    const el = document.getElementById('bossface'), b = G.boss, P = G.player; if (!el || !b || !P || !el.clientWidth) return; const k = clamp(b.hp / Math.max(1, b.max), 0, 1); if (B.b !== b) { B.b = b; B.k = k; B.hit = 0; } if (k < B.k - 0.0015) B.hit = Math.min(1, B.hit + 0.25 + (B.k - k) * 12); B.k = k; B.hit = Math.max(0, B.hit - dt * 4); B.t += dt;
    const a = Math.atan2(P.y - b.y, P.x - b.x), pic = 'boss:' + (FACE[b.bossId] ? b.bossId : 'mini'); if (el.dataset.pic !== pic) el.dataset.pic = pic; Pic.draw(el, B.t, { k, hit: B.hit, rage: b.phase === 2 || k < 0.25, col: b.color, lx: Math.cos(a), ly: Math.sin(a) });
  };
  Pic.FACE = FACE; Pic.html = (pic, cls, more) => '<canvas class="pic28 ' + (cls || '') + '" data-pic="' + pic + '" aria-hidden="true"' + (more || '') + '></canvas>';
})(window.LL);

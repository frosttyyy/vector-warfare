// VECTOR WARFARE v2.6.1 — vitals: the operator, Hull, shield and heartbeat panel in the top left, and the bars of the same make
// that the commander and the marked hostiles use. Loads before hud26.js.
//   LL.Vit.panel(dt)            paints #vit26 (425 x 134, HUD pixels)
//   LL.Vit.tank(c, o)           a glass tank with moving fluid, a slow damage trail, cracks and embers in the empty part
//   LL.Vit.field(c, x, y, w, h, k, ghost, col)   the small bar over a hostile: flat rectangles, cheap enough for a crowd
// The art is painted once per size and class into cached canvases; a frame only moves those parts. No shadowBlur.
(function (LL) {
  const U = LL.U, G = LL.G, FX = LL.FX, V = LL.Vit = {}, $ = id => document.getElementById(id), clamp = U.clamp;
  const still = () => LL.Save.data.settings.motion === false;
  const mix = (a, b, k) => { const p = FX.rgb(a), q = FX.rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const canvas = (w, h, s) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const g = c.getContext('2d'); if (g) g.scale(s, s); return [c, g]; };
  const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647;
  const path = (c, p) => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); };
  const vert = (c, y0, y1, ...s) => { const g = c.createLinearGradient(0, y0, 0, y1); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };

  // ---------------- the tank ----------------
  const FLUID = { hull: ['#f0505e', '#c01c34', '#45060f', '#ff8a86'], shield: ['#8fc4ff', '#3f7fd0', '#12305e', '#d8ecff'] };
  const flows = {}; // soft light and dark swirls, tiled sideways
  const flow = (h, s, col) => {
    const key = h + col + s; if (flows[key]) return flows[key];
    const W = 260, [t, g] = canvas(W, h, s), r = seeded(77); if (!g) return null;
    for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * h, rx = 10 + r() * 34, ry = 2 + r() * h * 0.2, lite = i % 3; for (const o of [-W, 0, W]) { g.save(); g.translate(x + o, y); g.scale(1, ry / rx); const k = g.createRadialGradient(0, 0, 0, 0, 0, rx); k.addColorStop(0, lite ? FX.rgba(col, 0.2) : 'rgba(20,0,6,0.46)'); k.addColorStop(1, lite ? FX.rgba(col, 0) : 'rgba(20,0,6,0)'); g.fillStyle = k; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); } }
    return (flows[key] = t);
  };
  const cracks = {}; // one web of fractures per cell, seeded, so the same cell always breaks the same way
  const crackOf = (i, w, h) => {
    const key = i + '|' + Math.round(w) + '|' + h; if (cracks[key]) return cracks[key];
    const r = seeded(31 + i * 97), cx = w * (0.3 + r() * 0.4), cy = h * (0.3 + r() * 0.4), l = [];
    for (let k = 0; k < 6; k++) { let a = k / 6 * U.TAU + r() * 0.7, x = cx, y = cy; const p = [[x, y]]; for (let j = 0; j < 4; j++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * w * 0.2; y += Math.sin(a) * h * 0.26; p.push([clamp(x, 0, w), clamp(y, 0, h)]); } l.push(p); }
    return (cracks[key] = l);
  };
  // o: { x, y, w, h, k, ghost, t (s), n cells, gap, kind, s scale, beat 0..1, chips }
  V.tank = (c, o) => {
    const { x, y, w, h, k, t, n, kind } = o, gap = o.gap || 3, cw = (w - gap * (n - 1)) / n, P = FLUID[kind || 'hull'], fx = x + w * clamp(k, 0, 1), gx = x + w * clamp(o.ghost, 0, 1), beat = o.beat || 0;
    const cells = f => { c.beginPath(); for (let i = 0; i < n; i++) f(x + i * (cw + gap), i); };
    cells(q => c.rect(q, y, cw, h)); c.fillStyle = vert(c, y, y + h, '#050305', '#150609', '#1e090e'); c.fill();
    // the empty part: broken glass, still hot next to the fluid
    c.lineWidth = 1; for (let i = 0; i < n; i++) {
      const q = x + i * (cw + gap); if (q + cw <= fx + 1) continue; const d = clamp((q - fx) / (w * 0.4), 0, 1), first = q <= fx;
      if (k <= 0.995 && o.chips !== false) { c.save(); c.beginPath(); c.rect(Math.max(q, fx), y, cw, h); c.clip(); c.translate(q, y); c.beginPath(); for (const p of crackOf(i, cw, h)) p.forEach((z, j) => c[j ? 'lineTo' : 'moveTo'](z[0], z[1])); c.strokeStyle = 'rgba(0,0,0,0.9)'; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = FX.rgba(P[0], (first ? 0.75 : 0.5) * (1 - d) + 0.14); c.lineWidth = 0.9; c.stroke(); c.restore(); }
    }
    if (gx > fx + 0.5) { c.save(); c.beginPath(); c.rect(fx, y, gx - fx, h); c.clip(); cells(q => c.rect(q, y, cw, h)); c.fillStyle = vert(c, y, y + h, '#fff0d8', '#ffb27a', '#a8401c'); c.fill(); c.restore(); }
    if (fx > x + 0.5) {
      c.save(); c.beginPath(); c.rect(x, y, fx - x, h); c.clip(); cells(q => c.rect(q, y, cw, h)); c.clip();
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, P[0]); g.addColorStop(0.4, P[1]); g.addColorStop(1, P[2]); c.fillStyle = g; c.fillRect(x, y, w, h);
      const T = flow(h, o.s || 1, P[3]); if (T) for (const [v, a] of [[16, 0.95], [-9, 0.7]]) { c.globalAlpha = a; const off = ((t * v) % 260 + 260) % 260; for (let q = x - off; q < fx; q += 260) c.drawImage(T, q, y, 260, h); } c.globalAlpha = 1;
      if (beat > 0) { c.fillStyle = FX.rgba(P[3], 0.4 * beat); c.fillRect(x, y, w, h); }
      const m = c.createLinearGradient(fx - 22, 0, fx, 0); m.addColorStop(0, FX.rgba(P[3], 0)); m.addColorStop(1, FX.rgba(P[3], 0.75)); if (k < 0.998) { c.fillStyle = m; c.fillRect(fx - 22, y, 22, h); }
      c.restore();
      if (k < 0.998) { c.strokeStyle = '#fff3ec'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i <= 6; i++) c[i ? 'lineTo' : 'moveTo'](fx - 1 + Math.sin(t * 5 + i * 1.3) * 1.1, y + h * i / 6); c.stroke(); }
    }
    cells(q => { c.rect(q, y + 1.5, cw, h * 0.2); }); c.fillStyle = 'rgba(255,255,255,0.16)'; c.fill(); // glass
    cells(q => { c.rect(q + 0.5, y + 0.5, cw - 1, h - 1); }); c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 1; c.stroke();
  };
  V.field = (c, x, y, w, h, k, ghost, col, notch) => {
    c.fillStyle = '#050406'; c.fillRect(x - 3, y - 3, w + 6, h + 6); c.fillStyle = '#6f5a34'; c.fillRect(x - 2, y - 2, w + 4, h + 4); c.fillStyle = '#0c0608'; c.fillRect(x - 1, y - 1, w + 2, h + 2); c.fillStyle = '#26090f'; c.fillRect(x, y, w, h);
    if (ghost > k) { c.fillStyle = '#ffcf9a'; c.fillRect(x + w * k, y, w * (ghost - k), h); }
    c.fillStyle = col; c.fillRect(x, y, w * k, h); c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(x, y + h * 0.58, w * k, h * 0.42); c.fillStyle = 'rgba(255,255,255,0.38)'; c.fillRect(x, y, w * k, Math.max(1, h * 0.22));
    if (k < 1 && k > 0) { c.fillStyle = '#fff3ec'; c.fillRect(x + w * k - 1, y, 1.4, h); }
    c.fillStyle = '#050406'; for (let i = 1; i < notch; i++) c.fillRect(x + w * i / notch - 0.6, y, 1.2, h);
  };

  // ---------------- the operator ----------------
  // Half a helmet in flat facets, [points, light]. The right half is the mirror image in shade, so the lamp stands top left.
  const HEAD = {
    baseline: { f: [[[[0, -30], [11, -28], [18, -18], [0, -19]], 1], [[[0, -19], [18, -18], [20, -8], [0, -10]], 0.72], [[[20, -8], [22, 4], [17, 14], [15, 1]], 0.62], [[[15, 2], [17, 14], [9, 25], [6, 10]], 0.8], [[[0, 8], [6, 10], [9, 25], [0, 27]], 0.5]], v: [[0, -9], [17, -8], [14, 3], [6, 8], [0, 7]] },
    deadeye: { f: [[[[0, -31], [13, -26], [21, -12], [0, -17]], 0.9], [[[0, -17], [21, -12], [22, -5], [0, -9]], 0.6], [[[22, -5], [25, 12], [18, 27], [16, 1]], 0.42], [[[16, 1], [18, 27], [9, 26], [7, 6]], 0.7], [[[0, 4], [7, 6], [9, 26], [0, 28]], 0.55]], v: [[0, -8], [18, -5], [15, 1], [0, 3]], scope: 1, hood: 1 },
    vulcan: { f: [[[[0, -28], [14, -27], [21, -15], [0, -17]], 1], [[[0, -17], [21, -15], [22, -7], [0, -9]], 0.55], [[[22, -7], [23, 8], [19, 16], [14, 2]], 0.7], [[[4, 4], [14, 2], [19, 16], [12, 26], [4, 27]], 0.85], [[[0, 20], [4, 20], [4, 27], [0, 28]], 0.4]], v: [[0, -8], [19, -7], [14, 2], [4, 4], [4, 20], [0, 20]], cans: 1 },
    bulwark: { f: [[[[0, -29], [17, -28], [25, -16], [0, -18]], 1], [[[0, -18], [25, -16], [26, -6], [0, -7]], 0.75], [[[26, -6], [27, 12], [20, 18], [18, 0]], 0.6], [[[0, 0], [18, 0], [20, 18], [12, 27], [0, 28]], 0.85]], v: [[0, -6], [19, -5], [18, 0], [0, 0]], collar: 1 },
    spectre: { f: [[[[0, -33], [8, -30], [15, -17], [4, -13], [0, -20]], 1], [[[15, -17], [18, -4], [13, 0], [4, -13]], 0.62], [[[18, -4], [15, 13], [6, 28], [5, 10], [13, 0]], 0.75], [[[0, 24], [6, 28], [0, 30]], 0.5]], v: [[0, -18], [4, -12], [13, 0], [5, 10], [4, 24], [0, 25]] },
    sapper: { f: [[[[0, -30], [15, -27], [22, -14], [0, -16]], 0.95], [[[0, -16], [22, -14], [23, 0], [20, 6], [0, -3]], 0.58], [[[20, 6], [18, 18], [9, 21], [7, 7], [0, -3]], 0.74], [[[0, 6], [7, 7], [9, 21], [0, 23]], 0.5]], v: null, mask: 1 }
  };
  const flip = p => p.map(q => [-q[0], q[1]]);
  const art = {};
  const operator = (op, s0) => {
    const s = s0 * 1.35; // painted small, shown larger
    const id = HEAD[op.id] ? op.id : 'baseline', key = id + s; if (art[key]) return art[key];
    const H = HEAD[id], col = op.color, base = mix('#3a3942', col, 0.42), tone = k => k < 1 ? mix('#07070a', base, clamp(k, 0, 1)) : mix(base, '#ffffff', clamp(k - 1, 0, 1));
    const facet = (g, p, k) => { const ys = p.map(q => q[1]), a = Math.min(...ys), b = Math.max(...ys); g.fillStyle = vert(g, a, b, tone(k * 1.28), tone(k * 0.72)); path(g, p); g.fill(); g.strokeStyle = tone(k * 1.55); g.lineWidth = 0.5; g.stroke(); };
    const both = (g, p, k) => { facet(g, p, k * 0.5); facet(g, flip(p), k); };
    // shoulders, chest and collar
    const [body, b] = canvas(124, 90, s); if (!b) return null; b.translate(62, 0);
    if (id === 'spectre' || id === 'deadeye') both(b, [[0, 6], [18, 10], [30, 30], [0, 34]], 0.4); // mantle
    both(b, [[7, 20], [24, 26], [33, 90], [0, 90], [0, 26]], 0.62); both(b, id === 'bulwark' ? [[20, 12], [48, 22], [60, 50], [58, 90], [30, 90]] : [[22, 26], [42, 30], [54, 52], [54, 90], [31, 90]], 0.92); both(b, id === 'bulwark' ? [[20, 12], [48, 22], [52, 32], [23, 24]] : [[22, 26], [42, 30], [47, 39], [25, 34]], 1.3);
    both(b, [[0, 40], [16, 38], [20, 60], [0, 66]], 0.95);
    if (id === 'bulwark') both(b, [[13, 0], [27, 6], [25, 32], [10, 38]], 0.8);
    if (id === 'vulcan') for (const q of [-1, 1]) { b.fillStyle = '#0b0a0c'; b.fillRect(q * 40 - 7, 44, 14, 20); for (let i = 0; i < 4; i++) { b.fillStyle = i % 2 ? '#7a3512' : '#ff8a3a'; b.fillRect(q * 40 - 5, 47 + i * 4, 10, 1.8); } }
    if (id === 'sapper') for (let i = 0; i < 4; i++) { b.fillStyle = '#17150f'; b.fillRect(-32 + i * 17, 62, 13, 24); b.fillStyle = mix('#5a4a26', col, 0.35); b.fillRect(-31 + i * 17, 64, 11, 6); b.fillStyle = '#d3b25f'; b.fillRect(-31 + i * 17, 72, 11, 1.5); }
    b.strokeStyle = 'rgba(0,0,0,0.55)'; b.lineWidth = 1; b.beginPath(); b.moveTo(0, 26); b.lineTo(0, 90); b.stroke();
    const r = seeded(9); b.strokeStyle = 'rgba(255,255,255,0.14)'; b.lineWidth = 0.6; b.beginPath(); for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 100, y = 38 + r() * 50; b.moveTo(x, y); b.lineTo(x + 3 + r() * 6, y - 1 - r() * 3); } b.stroke(); // wear
    // helmet
    const [head, h] = canvas(72, 72, s); h.translate(36, 36);
    if (H.hood) { h.fillStyle = vert(h, -36, 34, mix('#1c1a1c', col, 0.22), '#0a090b'); path(h, [[0, -36], [19, -30], [30, -8], [31, 20], [21, 35], [-21, 35], [-31, 20], [-30, -8], [-19, -30]]); h.fill(); }
    if (H.cans) for (const q of [-1, 1]) { h.fillStyle = vert(h, 2, 24, tone(q < 0 ? 1.1 : 0.6), tone(0.3)); h.fillRect(q * 21 - 5, 3, 10, 19); h.fillStyle = '#08070a'; for (let i = 0; i < 3; i++) h.fillRect(q * 21 - 4, 7 + i * 5, 8, 1.6); }
    for (const [p, k] of H.f) both(h, p, k);
    if (H.mask) { for (const q of [-1, 1]) { h.fillStyle = '#0a090b'; path(h, [[q * 3, -5], [q * 9, -10], [q * 17, -8], [q * 18, 0], [q * 12, 5], [q * 5, 3]]); h.fill(); h.strokeStyle = tone(q < 0 ? 1.5 : 0.9); h.lineWidth = 1.4; h.stroke(); } h.fillStyle = vert(h, 9, 28, tone(0.95), tone(0.3)); path(h, [[-8, 10], [8, 10], [10, 20], [6, 29], [-6, 29], [-10, 20]]); h.fill(); h.fillStyle = '#08070a'; for (let i = 0; i < 4; i++) h.fillRect(-6, 14 + i * 3.4, 12, 1.5); }
    if (H.v) { h.fillStyle = '#050507'; path(h, H.v.concat(flip(H.v).reverse())); h.fill(); }
    h.fillStyle = mix(base, col, 0.75); h.fillRect(-1.4, -28, 2.8, 8); // rank stripe
    // the lit part of the visor on its own, so it can flicker
    const [vis, v] = canvas(72, 72, s); v.translate(36, 36); const lit = mix(col, '#ffffff', 0.2);
    if (H.v) { v.fillStyle = vert(v, -10, 14, lit, FX.rgba(mix(col, '#7a2a18', 0.35), 0.85)); path(v, H.v.concat(flip(H.v).reverse()).map(q => [q[0] * 0.9, q[1] * 0.92])); v.fill(); v.save(); v.clip(); v.fillStyle = 'rgba(255,255,255,0.5)'; path(v, [[-20, -14], [-9, -14], [-14, 26], [-26, 26]]); v.fill(); v.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = -20; y < 28; y += 3) v.fillRect(-24, y, 48, 1); v.restore(); }
    if (H.mask) for (const q of [-1, 1]) { v.fillStyle = vert(v, -9, 4, lit, mix(col, '#1c2408', 0.5)); path(v, [[q * 4.5, -4], [q * 9.5, -8.4], [q * 15.5, -6.8], [q * 16.4, -0.6], [q * 11.6, 3.4], [q * 6, 2]]); v.fill(); v.fillStyle = 'rgba(255,255,255,0.6)'; path(v, [[q * 10 - 3, -7], [q * 10, -7.4], [q * 10 - 3, 0], [q * 10 - 5, 0]]); v.fill(); }
    if (H.scope) { v.fillStyle = '#0a090b'; path(v, [[6, -9], [12, -12], [18, -9], [18, -1], [12, 2], [6, -1]]); v.fill(); v.strokeStyle = tone(1.5); v.lineWidth = 1.4; v.stroke(); v.fillStyle = '#ffdf9a'; path(v, [[8.5, -7.5], [12, -9.4], [15.5, -7.5], [15.5, -2.5], [12, -0.6], [8.5, -2.5]]); v.fill(); v.fillStyle = '#c8501e'; v.fillRect(11, -6.4, 2, 3); }
    const rim = (g, w, h) => { // lamp color on the right edge, dark towards the bottom
      g.setTransform(s, 0, 0, s, 0, 0); g.globalCompositeOperation = 'source-atop'; const k = g.createLinearGradient(w * 0.62, 0, w, 0); k.addColorStop(0, FX.rgba(col, 0)); k.addColorStop(1, FX.rgba(col, 0.5)); g.fillStyle = k; g.fillRect(0, 0, w, h); const d = g.createLinearGradient(0, h * 0.45, 0, h); d.addColorStop(0, 'rgba(3,3,6,0)'); d.addColorStop(1, 'rgba(3,3,6,0.62)'); g.fillStyle = d; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    }; rim(b, 124, 90); rim(h, 72, 72);
    return (art[key] = { body, head, vis, col });
  };

  V.kit = { mix, canvas, seeded, path, vert, still, operator }; // the painter's tools, shared with pic28.js
  // ---------------- the panel ----------------
  const W = 425, H = 134, PW = 88, PH = 118, BX = 110, BW = 301; let S = 0, plate = null, opId = '';
  const M = V.m = { hp: 1, ghost: 1, hold: 0, sh: 0, shHit: 0, hit: 0, heal: 0, ph: 0, t: 0, ecg: new Float32Array(190), head: 0, acc: 0, bits: [], last: null, lastSh: 0 };
  V.reset = () => { Object.assign(M, { hp: 1, ghost: 1, hold: 0, sh: 0, shHit: 0, hit: 0, heal: 0, last: null, lastSh: 0 }); M.bits.length = 0; M.ecg.fill(0); };
  const metal = (g, x, y, w, h) => { // a dark milled frame with a bright top edge, bolts and scuffs
    g.fillStyle = vert(g, y, y + h, '#3b3428', '#1b1816', '#0e0d0f', '#241f18'); g.fillRect(x, y, w, h); g.strokeStyle = '#050406'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); g.fillStyle = 'rgba(230,214,164,0.55)'; g.fillRect(x + 1, y + 1, w - 2, 1); g.fillStyle = 'rgba(230,214,164,0.2)'; g.fillRect(x + 1, y + 1, 1, h - 2);
  };
  V.kit.metal = metal;
  const well = (g, x, y, w, h) => { g.fillStyle = '#040305'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(230,214,164,0.22)'; g.fillRect(x, y + h, w, 1); };
  const buildPlate = s => {
    const [c, g] = canvas(W, H, s), r = seeded(5); if (!g) return null;
    g.fillStyle = vert(g, 0, H, '#1b181d', '#100e13', '#09080b'); g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.05; for (let i = 0; i < 260; i++) { g.fillStyle = r() > 0.5 ? '#fff' : '#000'; g.fillRect(r() * W, r() * H, 14 + r() * 70, 0.7); } g.globalAlpha = 1; // brushed
    g.strokeStyle = '#a9822f'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, W - 1, H - 1); g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeRect(1.5, 1.5, W - 3, H - 3);
    metal(g, 5, 5, PW + 6, PH + 6); well(g, 8, 8, PW, PH);
    metal(g, BX - 5, 37, BW + 10, 42); well(g, BX - 1, 41, BW + 2, 34); metal(g, BX - 5, 82, BW + 10, 16); well(g, BX - 1, 85, BW + 2, 10); well(g, BX + 148, 103, BW - 144, 23);
    g.strokeStyle = 'rgba(211,178,95,0.1)'; g.lineWidth = 0.5; g.beginPath(); for (let x = BX + 156; x < BX + BW + 3; x += 10) { g.moveTo(x, 103); g.lineTo(x, 126); } g.moveTo(BX + 148, 114.5); g.lineTo(BX + BW + 4, 114.5); g.stroke();
    for (const [x, y] of [[BX - 2.5, 40], [BX + BW + 2.5, 40], [BX - 2.5, 76], [BX + BW + 2.5, 76], [8, 8], [PW + 8, 8], [8, PH + 8], [PW + 8, PH + 8]]) { g.fillStyle = '#050406'; g.fillRect(x - 1.8, y - 1.8, 3.6, 3.6); g.fillStyle = '#8d784c'; g.fillRect(x - 1.1, y - 1.1, 2.2, 1.1); }
    g.strokeStyle = 'rgba(240,226,190,0.28)'; g.lineWidth = 0.6; g.beginPath(); for (let i = 0; i < 34; i++) { const e = r(), x = e < 0.5 ? 5 + r() * PW : BX + r() * BW, y = e < 0.5 ? (r() < 0.5 ? 6 : PH + 9) : (r() < 0.5 ? 38.5 : 77.5); g.moveTo(x, y); g.lineTo(x + 2 + r() * 7, y + r() * 1.4); } g.stroke();
    return c;
  };
  let hex = null; const hexTile = s => { if (hex && hex.s === s) return hex; const [c, g] = canvas(16, 10, s); g.strokeStyle = 'rgba(214,236,255,0.6)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 5); g.lineTo(3, 0); g.moveTo(3, 0); g.lineTo(8, 0); g.moveTo(8, 0); g.lineTo(11, 5); g.lineTo(8, 10); g.moveTo(11, 5); g.lineTo(16, 5); g.moveTo(0, 5); g.lineTo(3, 10); g.lineTo(8, 10); g.stroke(); return (hex = { c, s }); };
  // one heartbeat, 0..1: a small rise, the spike, a slow wave
  const pulse = p => { const b = (m, w, a) => a * Math.exp(-Math.pow((p - m) / w, 2)); return b(0.16, 0.03, 0.16) - b(0.255, 0.012, 0.22) + b(0.285, 0.013, 1) - b(0.32, 0.014, 0.34) + b(0.5, 0.055, 0.26); };

  V.panel = dt => {
    const el = $('vit26'), P = G.player; if (!el || !el.getContext || !P) return; const c = el.getContext('2d'); if (!c) return;
    if (!(M.look > 0) || M.vw !== innerWidth) { M.look = 20; M.vw = innerWidth; M.z = (el.getBoundingClientRect().width || W) / W; } M.look--; // reading a size makes the browser lay the page out again, so not on every frame
    const z = M.z * (window.devicePixelRatio || 1), s = clamp(Math.round(z * 4) / 4, 1, 3); if (s !== S) { S = s; el.width = W * s; el.height = H * s; plate = buildPlate(s); }
    const op = G.op || LL.OPERATORS.deadeye, k = clamp(P.hp / Math.max(1, P.maxHp), 0, 1), quiet = still(); dt = Math.min(dt, 0.1); const idle = G.state !== 'run'; M.t += dt; const t = quiet ? 0 : M.t;
    // state: a hit holds the damage trail for a moment, then it drains
    if (M.last === null || op.id !== opId) { M.last = k; M.ghost = k; opId = op.id; }
    if (k < M.last - 0.004) { M.hit = Math.min(1, 0.45 + (M.last - k) * 4); M.hold = 0.35; if (!quiet) for (let i = 0; i < 7 && M.bits.length < 26; i++) M.bits.push({ x: BX + BW * k + Math.random() * 6, y: 42 + Math.random() * 30, vx: 20 + Math.random() * 90, vy: -60 + Math.random() * 50, r: 1 + Math.random() * 2.6, a: Math.random() * 6, l: 0.7 }); }
    else if (k > M.last + 0.004) M.heal = 0.5; M.last = k;
    if ((M.hold -= dt) <= 0) M.ghost = Math.max(k, M.ghost - dt * 0.55); if (M.ghost < k) M.ghost = k; M.hit = Math.max(0, M.hit - dt * 3); M.heal = Math.max(0, M.heal - dt);
    const sh = clamp((P.shield || 0) / Math.max(1, P.maxHp), 0, 1); if (sh < M.lastSh - 0.002) M.shHit = 1; M.lastSh = sh; M.shHit = Math.max(0, M.shHit - dt * 3.5); M.sh += (sh - M.sh) * Math.min(1, dt * 12);
    const low = k < 0.3, rate = k <= 0 ? 0 : 0.95 + (1 - k) * 1.75; const beat = low && !quiet ? Math.max(0, 1 - Math.abs(M.ph - 0.3) * 6) : 0;
    M.acc += dt; while (M.acc > 0.013) { M.acc -= 0.013; M.ph = (M.ph + 0.013 * rate) % 1; M.head = (M.head + 1) % M.ecg.length; M.ecg[M.head] = (k <= 0 ? 0 : pulse(M.ph)) + (M.hit > 0.3 ? (Math.random() - 0.5) * 0.5 * M.hit : 0); }

    c.setTransform(S, 0, 0, S, 0, 0); if (plate) c.drawImage(plate, 0, 0, W, H);
    // ---- operator
    c.save(); c.beginPath(); c.rect(8, 8, PW, PH); c.clip(); const cx = 8 + PW / 2, alarm = low ? (quiet ? 0.5 : 0.35 + 0.65 * beat) : 0;
    c.fillStyle = vert(c, 8, 8 + PH, mix('#15161c', op.color, 0.24), mix('#0b0b10', op.color, 0.06), '#050507'); c.fillRect(8, 8, PW, PH);
    c.globalAlpha = 0.16; c.fillStyle = op.color; for (let i = 0; i < 4; i++) c.fillRect(8 + i * 24 + 4, 8, 7, PH); c.globalAlpha = 1; // cabin lamps
    c.globalCompositeOperation = 'lighter'; FX.drawGlow(c, low ? '#ff3a4a' : op.color, cx - 26, 22, 46 + 12 * alarm); c.globalCompositeOperation = 'source-over';
    const A = operator(op, S); if (A) {
      const br = quiet ? 0 : Math.sin(M.t * (1.5 + (1 - k) * 2.2)) * 1.1, f = P.face || 0, j = M.hit * (quiet ? 0 : 3), jx = (Math.random() - 0.5) * j, jy = (Math.random() - 0.5) * j, dx = quiet ? 0 : Math.cos(f) * 3.2, dy = quiet ? 0 : Math.sin(f) * 1.8, droop = low ? 2.5 : 0;
      c.drawImage(A.body, cx - 76 + jx * 0.4, 66 + br + jy * 0.4, 152, 110);
      c.drawImage(A.head, cx - 47 + dx + jx, 10 + dy + br * 0.6 + jy + droop, 94, 94);
      const bad = k < 0.5 ? (0.5 - k) * 1.6 : 0, fl = quiet ? 1 : 1 - (Math.random() < bad * 0.22 ? 0.55 : 0) - M.hit * 0.4 * Math.random(); c.globalAlpha = clamp(fl, 0.15, 1); c.drawImage(A.vis, cx - 47 + dx * 1.25 + jx, 10 + dy * 1.2 + br * 0.6 + jy + droop, 94, 94);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.55; FX.drawGlow(c, low ? '#ff5a4a' : A.col, cx + dx * 1.25 + jx, 54 + dy + droop, 30); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      if (k < 0.6) { c.save(); c.translate(cx + dx * 1.25, 57 + dy + droop); c.scale(1.3, 1.3); c.strokeStyle = '#050305'; c.lineWidth = 1.7; const L = [[[-3, -26], [2, -14], [-3, -7], [6, 2]], [[2, -14], [13, -17]], [[6, 2], [15, 9], [12, 20]], [[-3, -7], [-15, -3], [-19, 7]], [[-15, -3], [-13, 14], [-5, 20]]], n = k < 0.2 ? 5 : k < 0.35 ? 4 : k < 0.5 ? 2 : 1; for (const [w, q, o] of [[1.9, '#050305', 0], [0.7, low ? '#ff8a7a' : '#d8d2c4', 0.8]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); for (let i = 0; i < n; i++) L[i].forEach((p, m) => c[m ? 'lineTo' : 'moveTo'](p[0] + o, p[1] + o)); c.stroke(); } c.restore(); }
    }
    if (alarm) { const g = c.createLinearGradient(0, 8 + PH, 0, 40); g.addColorStop(0, FX.rgba('#ff2a3a', 0.5 * alarm)); g.addColorStop(1, FX.rgba('#ff2a3a', 0)); c.fillStyle = g; c.fillRect(8, 8, PW, PH); }
    if (M.hit > 0.05) { c.fillStyle = FX.rgba('#ff4654', 0.35 * M.hit); c.fillRect(8, 8, PW, PH); if (!quiet) { c.fillStyle = 'rgba(255,240,230,0.3)'; for (let i = 0; i < 4; i++) c.fillRect(8, 8 + Math.random() * PH, PW, 1 + Math.random() * 3 * M.hit); } }
    c.fillStyle = 'rgba(0,0,0,0.1)'; for (let y = 8; y < 8 + PH; y += 3) c.fillRect(8, y, PW, 1); if (!quiet) { const y = 8 + (M.t * 26) % (PH + 24) - 12; c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(8, y, PW, 12); }
    c.fillStyle = 'rgba(255,255,255,0.05)'; path(c, [[8, 8], [54, 8], [22, 8 + PH], [8, 8 + PH]]); c.fill(); c.restore();
    // ---- Hull
    V.tank(c, { x: BX, y: 42, w: BW, h: 32, k, ghost: M.ghost, t, n: 10, gap: 3, kind: 'hull', s: S, beat: Math.max(beat * 0.7, M.heal) });
    if (k > 0.002 && k < 0.998) { c.globalCompositeOperation = 'lighter'; FX.drawGlow(c, '#ff5a5a', BX + BW * k, 58, 26 + 10 * beat); c.globalCompositeOperation = 'source-over'; }
    for (let i = M.bits.length - 1; i >= 0; i--) { const b = M.bits[i]; if ((b.l -= dt) <= 0) { M.bits.splice(i, 1); continue; } b.vy += 330 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 7; c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.globalAlpha = Math.min(1, b.l * 2.4); c.fillStyle = i % 3 ? '#ff8a8a' : '#ffe6de'; path(c, [[-b.r, -b.r * 0.4], [b.r, 0], [-b.r * 0.3, b.r]]); c.fill(); c.restore(); }
    // ---- shield: a charged mesh
    if (M.sh > 0.004 || M.shHit > 0) {
      const w = BW * M.sh; c.save(); c.beginPath(); c.rect(BX, 86, Math.max(w, M.shHit * BW), 8); c.clip(); c.fillStyle = vert(c, 86, 94, '#a8d2ff', '#3f7fd0', '#17406f'); c.fillRect(BX, 86, w, 8); const T = hexTile(S); for (let x = BX - (quiet ? 0 : M.t * 7 % 16); x < BX + w; x += 16) c.drawImage(T.c, x, 85, 16, 10);
      if (!quiet) { const q = BX + (M.t * 130) % (BW + 160) - 80, g = c.createLinearGradient(q - 40, 0, q + 40, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(BX, 86, w, 8); }
      if (M.shHit > 0) { c.fillStyle = FX.rgba('#d8ecff', 0.7 * M.shHit); c.fillRect(BX, 86, BW, 8); } c.restore();
      if (w > 2) { c.globalCompositeOperation = 'lighter'; FX.drawGlow(c, '#4f93ea', BX + w, 90, 13); c.globalCompositeOperation = 'source-over'; }
    }
    // ---- heartbeat
    const n = M.ecg.length, ex = BX + 150, ew = BW - 148, col = low ? '#ff5a66' : k < 0.5 ? '#ffb27a' : '#e6d6a4', Y = i => 120 - M.ecg[i] * 14; c.lineJoin = 'bevel'; c.lineCap = 'butt';
    for (const [w, a] of [[3.4, 0.2], [1.3, 1]]) for (const [from, to, fade] of [[1, Math.floor(n * 0.5), 0.45], [Math.floor(n * 0.5), n - 9, 1]]) { // two passes: the older half is dimmer
      c.strokeStyle = FX.rgba(col, a * fade); c.lineWidth = w; c.beginPath(); let pen = false; for (let q = from; q <= to; q++) { const i = (M.head + 9 + q) % n; if (i === 0) pen = false; const x = ex + ew * i / (n - 1); c[pen ? 'lineTo' : 'moveTo'](x, Y(i)); pen = true; } c.stroke();
    }
    c.fillStyle = '#fff'; c.fillRect(ex + ew * M.head / (n - 1) - 1, Y(M.head) - 1, 2.4, 2.4);
  };

  // ---------------- the commander's bar: the same tank, one cell per Hull gate ----------------
  const B = { g: 1, hold: 0, b: null, last: 1 };
  V.boss = dt => {
    if (V.bossFace) V.bossFace(dt); // pic28.js
    const el = $('bosstank'), b = G.boss; if (!el || !el.getContext || !b) return; const c = el.getContext('2d'); if (!c) return;
    if (!(B.look > 0) || B.vw !== innerWidth || B.b !== b) { B.look = 20; B.vw = innerWidth; B.w = el.clientWidth; B.h = el.clientHeight; B.z = B.w ? el.getBoundingClientRect().width / B.w : 1; } B.look--; if (!B.w) { B.look = 0; return; }
    const w = B.w, h = B.h, s = clamp(Math.round(B.z * (window.devicePixelRatio || 1) * 4) / 4, 1, 3), cw = Math.round(w * s), ch = Math.round(h * s); if (el.width !== cw || el.height !== ch) { el.width = cw; el.height = ch; }
    const k = clamp(b.hp / Math.max(1, b.max), 0, 1); if (B.b !== b) { B.b = b; B.g = B.last = k; } if (k < B.last - 0.002) B.hold = 0.3; B.last = k; if ((B.hold -= dt) <= 0) B.g = Math.max(k, B.g - dt * 0.4); if (B.g < k) B.g = k;
    c.setTransform(s, 0, 0, s, 0, 0); metal(c, 0, 0, w, h); c.fillStyle = '#040305'; c.fillRect(4, 4, w - 8, h - 8);
    V.tank(c, { x: 5, y: 5, w: w - 10, h: h - 10, k, ghost: B.g, t: still() ? 0 : M.t, n: 4, gap: 5, kind: 'hull', s });
  };
})(window.LL);

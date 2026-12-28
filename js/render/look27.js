// VECTOR WARFARE v2.6.2 — looks of the older weapons' second layer (js/game/arms27.js), of Null Meridian's lances and of the Terminus Array (LL.L27).
// Loads after shock27.js. Ground pieces go under the hostiles, everything else over them.
(function (LL) {
  const L = LL.L27 = {}, K = LL.K27, G = LL.G, U = LL.U, FX = LL.FX, Wp = LL.Weapons, TAU = U.TAU, lift = FX.lift, rgba = FX.rgba;
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };
  const poly = (c, p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); };
  const N = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
  const still = () => !LL.Save.data.settings.motion;

  // ---------------- current between two points: a live wire, redrawn 20 times a second ----------------
  L.wire = (c, x1, y1, x2, y2, col, s, k) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, n = Math.max(3, Math.min(9, len / 34 | 0)), nx = -dy / len, ny = dx / len, z = still() ? s : s + Math.floor(G.time * 20) * 3.7; c.beginPath(); c.moveTo(x1, y1);
    for (let i = 1; i < n; i++) { const t = i / n, o = (N(z + i * 5) - 0.5) * 26 + Math.sin(t * Math.PI) * 9 * Math.sin(s + G.time * 5); c.lineTo(x1 + dx * t + nx * o, y1 + dy * t + ny * o); } c.lineTo(x2, y2);
    c.strokeStyle = rgba(col, 0.28 * k); c.lineWidth = 8; c.stroke(); c.strokeStyle = rgba(col, 0.85 * k); c.lineWidth = 2.6; c.stroke(); c.strokeStyle = rgba('#ffffff', 0.9 * k); c.lineWidth = 1; c.stroke();
  };
  // ---------------- ice on the floor: four painted sheets ----------------
  const sheet = v => FX.sprite('ice27' + v, '#a8d8e8', 192, 192, g => {
    const pts = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, r = 62 + 30 * N(i * 3 + v * 17); pts.push(96 + Math.cos(a) * r, 96 + Math.sin(a) * r); }
    const k = g.createRadialGradient(96, 96, 10, 96, 96, 94); k.addColorStop(0, 'rgba(214,240,248,0.42)'); k.addColorStop(0.7, 'rgba(140,196,214,0.3)'); k.addColorStop(1, 'rgba(90,150,176,0.12)'); g.fillStyle = k; poly(g, pts); g.fill(); g.strokeStyle = 'rgba(230,250,255,0.5)'; g.lineWidth = 1.4; g.stroke();
    for (let i = 0; i < 10; i++) { const x = 96 + (N(i * 3 + v) - 0.5) * 104, y = 96 + (N(i * 5 + v) - 0.5) * 104, z = 12 + 22 * N(i * 7), t = N(i + v) * TAU; g.fillStyle = 'rgba(240,252,255,' + (0.06 + 0.1 * N(i + v)) + ')'; poly(g, [x + Math.cos(t) * z, y + Math.sin(t) * z, x + Math.cos(t + 1.3) * z * 0.7, y + Math.sin(t + 1.3) * z * 0.7, x + Math.cos(t + 3) * z, y + Math.sin(t + 3) * z, x + Math.cos(t + 4.6) * z * 0.6, y + Math.sin(t + 4.6) * z * 0.6]); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 7; i++) { let a = N(i + v * 5) * TAU, x = 96 + (N(i * 3) - 0.5) * 40, y = 96 + (N(i * 7) - 0.5) * 40; g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += (N(i * 5 + j + v) - 0.5) * 1.3; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); } } g.stroke();
    for (let i = 0; i < 9; i++) { const a = N(i * 11 + v) * TAU, r = 48 + 36 * N(i * 13 + v), x = 96 + Math.cos(a) * r, y = 96 + Math.sin(a) * r, h = 8 + 10 * N(i); g.fillStyle = 'rgba(120,180,200,0.75)'; poly(g, [x - 3.4, y, x, y - h, x, y + 2]); g.fill(); g.fillStyle = 'rgba(244,254,255,0.9)'; poly(g, [x, y + 2, x, y - h, x + 3.4, y]); g.fill(); }
  });
  L.spray = (c, w, P) => { // the coolant itself: a fan of cold that breaks into needles
    const k = U.clamp(w.sprayT / 0.15, 0, 1), s = Wp.stats(w), R = s.range * G.stats.spray * LL.A20.CRYO.range, h = Math.min(2.4, s.arc * LL.A20.CRYO.arc) / 2, t = still() ? 0 : G.time; if (k <= 0 || w.ang === undefined) return; c.save(); c.translate(P.x, P.y); c.rotate(w.ang); add(c);
    const g = c.createRadialGradient(0, 0, 14, 0, 0, R); g.addColorStop(0, rgba('#e8fbff', 0.42 * k)); g.addColorStop(0.3, rgba('#8fc8dc', 0.24 * k)); g.addColorStop(0.75, rgba('#5f9cb8', 0.05 * k)); g.addColorStop(1, rgba('#5f9cb8', 0)); c.fillStyle = g; c.beginPath(); c.moveTo(10, 0); for (let i = 0; i <= 12; i++) { const a = -h + i / 12 * h * 2, r = R * (0.84 + 0.16 * N(i + Math.floor(t * 14) * 3)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill();
    c.fillStyle = rgba(w.evo ? '#ffffff' : '#d8f4fc', 0.8 * k); c.beginPath(); for (let i = 0; i < 26; i++) { const p = (N(i * 3) + t * (1.5 + N(i))) % 1, a = (N(i * 7) - 0.5) * 2 * h, r = 20 + p * R * 0.94, l = 9 + 15 * p, q = 1.1 + 2 * p, ca = Math.cos(a), sa = Math.sin(a), x = ca * r, y = sa * r; c.moveTo(x + ca * l, y + sa * l); c.lineTo(x - sa * q, y + ca * q); c.lineTo(x - ca * l * 0.6, y - sa * l * 0.6); c.lineTo(x + sa * q, y - ca * q); } c.fill(); src(c); c.restore();
  };
  // ---------------- drone: a small tracked cutter, not a glowing dot ----------------
  L.drone = (c, o, col) => {
    o.hot = Math.max(0, (o.hot || 0) - 0.06); c.save(); c.translate(o.x, o.y); c.rotate(o.a + Math.PI / 2); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-9, 1, 20, 14); c.fillStyle = '#12150d'; poly(c, [12, 0, 5, -9, -9, -9, -13, -4, -13, 4, -9, 9, 5, 9]); c.fill(); c.fillStyle = '#4a5238'; poly(c, [10, 0, 4, -7, -8, -7, -8, -1]); c.fill(); c.fillStyle = '#2c3222'; poly(c, [10, 0, 4, 7, -8, 7, -8, 1]); c.fill();
    c.fillStyle = col; c.fillRect(-7, -5, 7, 1.8); c.fillRect(-7, 3.2, 7, 1.8); c.save(); c.translate(12, 0); c.rotate(G.time * 22); c.fillStyle = '#c4c8b8'; for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); poly(c, [0, -2, 8, -3, 6, 1.6]); c.fill(); } c.restore(); c.fillStyle = '#f4ffe0'; c.fillRect(-1, -1.8, 4, 3.6); add(c); FX.drawGlow(c, col, 1, 0, 13 + 22 * o.hot); FX.drawGlow(c, col, -13, 0, 9); src(c); c.restore();
  };
  // ---------------- standing rod ----------------
  const rod = (c, o) => { const k = Math.min(1, o.t * 3), h = (o.lance ? 74 : 52) * k, w = o.lance ? 6 : 4; c.fillStyle = 'rgba(0,0,0,0.45)'; poly(c, [o.x - w, o.y, o.x + h * 0.55, o.y + h * 0.22, o.x + h * 0.55, o.y + h * 0.32, o.x + w, o.y + 5]); c.fill(); c.fillStyle = '#17120b'; poly(c, [o.x - w - 1.5, o.y - h, o.x, o.y - h - 9, o.x + w + 1.5, o.y - h, o.x + w + 1.5, o.y + 3, o.x, o.y + 7, o.x - w - 1.5, o.y + 3]); c.fill(); c.fillStyle = '#8c8474'; poly(c, [o.x - w, o.y - h, o.x, o.y - h - 7, o.x, o.y + 5, o.x - w, o.y + 2]); c.fill(); c.fillStyle = '#4c463a'; poly(c, [o.x, o.y - h - 7, o.x + w, o.y - h, o.x + w, o.y + 2, o.x, o.y + 5]); c.fill(); const f = o.t / o.max; c.fillStyle = rgba('#ff9a3a', f); c.fillRect(o.x - w, o.y - h * 0.4, w * 2, h * 0.4); c.fillStyle = rgba('#fff0c0', f); c.fillRect(o.x - w, o.y - 4, w * 2, 5); for (let i = 1; i < 4; i++) { c.fillStyle = '#17120b'; c.fillRect(o.x - w, o.y - h * (0.3 + i * 0.2), w * 2, 1.6); } add(c); FX.drawGlow(c, '#ff9a3a', o.x, o.y - 4, 34 * f); src(c); };
  // ---------------- Repulsor: floor plates kicked up along the front ----------------
  const slabs = (c, o) => { const t = o.t / o.T, r = o.R * (1 - Math.pow(1 - t, 2.4)), f = 1 - t, n = 22; for (let i = 0; i < n; i++) { const a = o.s + i / n * TAU + 0.12 * N(i), q = r * (0.9 + 0.1 * N(i * 3)), l = 9 + 9 * N(i * 7), h = Math.sin(t * Math.PI) * 16 * (0.5 + N(i)), x = o.x + Math.cos(a) * q, y = o.y + Math.sin(a) * q; c.globalAlpha = f; c.save(); c.translate(x, y - h); c.rotate(a + 0.3 * (N(i) - 0.5) + t); c.fillStyle = '#17130c'; poly(c, [-l * 0.5, -l, l * 0.45, -l * 0.8, l * 0.6, l * 0.7, -l * 0.4, l]); c.fill(); c.fillStyle = '#c8a254'; poly(c, [l * 0.45, -l * 0.8, l * 0.6, l * 0.7, l * 0.3, l * 0.6, l * 0.2, -l * 0.7]); c.fill(); c.restore(); } c.globalAlpha = 1; };

  // ---------------- Null Meridian lance: a black splinter with burning edges ----------------
  LL.S26.own.nullance = (c, s) => {
    const v = Math.hypot(s.vx, s.vy) || 1, r = s.r, Q = 150, hex = s.color === '#7a1f5c' ? '#c02a8a' : '#e8183a', t = G.time * 30; c.save(); c.transform(s.vx / v, s.vy / v, -s.vy / v, s.vx / v, s.x, s.y); add(c); c.drawImage(LL.S26.tracer(hex), -Q * 1.25, -r * 3.4, Q * 1.4, r * 6.8);
    c.strokeStyle = rgba(hex, 0.8); c.lineWidth = 1.6; c.beginPath(); for (const e of [-1, 1]) for (let i = 0; i <= 7; i++) { const x = 6 - i * Q * 0.15; c[i ? 'lineTo' : 'moveTo'](x, e * (r * 0.7 + i * 2.2 + (N(i + Math.floor(t) + e) - 0.5) * 9)); } c.stroke(); src(c);
    c.fillStyle = '#060206'; poly(c, [30, 0, 4, -r * 0.95, -Q * 0.5, -r * 0.5, -Q * 0.95, 0, -Q * 0.5, r * 0.5, 4, r * 0.95]); c.fill(); c.fillStyle = lift(hex, 0.7); poly(c, [34, 0, 4, -r * 1.15, -Q * 0.34, -r * 0.62, 3, -r * 0.62]); c.fill(); poly(c, [34, 0, 4, r * 1.15, -Q * 0.34, r * 0.62, 3, r * 0.62]); c.fill(); c.restore(); add(c); FX.drawGlow(c, hex, s.x, s.y, 26); src(c);
  };
  // ---------------- Sovereign: a gold sabre and a crimson pike, each with its own hilt and heat ----------------
  L.blade = (c, b, a, sun, A) => {
    const hex = sun ? '#ffd98a' : '#ff4d6d', t = still() ? 0 : G.time; c.save(); c.translate(b.x, b.y); c.rotate(a); add(c); c.globalAlpha = A; c.drawImage(LL.S26.tracer(hex), -44, -11, 62, 22); for (let i = 0; i < 4; i++) { const p = (t * 1.6 + i / 4) % 1; c.fillStyle = rgba(hex, 0.7 * (1 - p)); c.fillRect(24 - p * 58, (N(i) - 0.5) * 18 * p - 1, 8 * (1 - p) + 2, 2); } FX.drawGlow(c, hex, 8, 0, 26); src(c); c.globalAlpha = 1;
    c.fillStyle = '#120d08'; if (sun) { poly(c, [44, -3, 30, 5, 2, 8, -12, 4, -12, -5, 10, -7]); c.fill(); c.fillStyle = '#d9a227'; poly(c, [41, -2, 29, 3.4, 2, 6, -9, 2.6, -9, -1]); c.fill(); c.fillStyle = '#fff8dc'; poly(c, [41, -2.4, 10, -5, -9, -3, -9, -0.6, 12, -1]); c.fill(); }
    else { poly(c, [46, 0, 26, -8, 20, -3, -14, -3.4, -14, 3.4, 20, 3, 26, 8]); c.fill(); c.fillStyle = '#8a1a34'; poly(c, [43, 0, 27, 6, 22, 1.6, -12, 1.8, -12, 0]); c.fill(); c.fillStyle = '#ffc4c8'; poly(c, [43, 0, 27, -6, 22, -1.6, -12, -1.8, -12, 0]); c.fill(); }
    c.fillStyle = '#120d08'; c.fillRect(-15, -9, 5, 18); c.fillRect(-26, -3, 12, 6); c.fillStyle = hex; c.fillRect(-14, -7.5, 2.6, 15); c.fillRect(-24, -1.4, 8, 2.8); c.restore();
  };
  // Breaching slug and mass shard keep the slug body; the slug gets a compressed-air cone in front
  const brackets = (c, e, k, col) => { const r = e.r + 9 + 16 * (1 - k), l = 7; c.strokeStyle = rgba(col, 0.35 + 0.6 * k); c.lineWidth = 2; c.beginPath(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(e.x + u * r, e.y + v * (r - l)); c.lineTo(e.x + u * r, e.y + v * r); c.lineTo(e.x + u * (r - l), e.y + v * r); } c.stroke(); };

  // ---------------- under the hostiles ----------------
  const baseUnder = Wp.drawUnder;
  Wp.drawUnder = c => {
    baseUnder(c); const R = G.a27, V = FX.vfx();
    if (R) { for (const p of R.ice) if (G.vis(p.x, p.y, p.r)) { const k = p.t / p.max, z = p.r * 1.12; c.globalAlpha = Math.min(1, k * 2) * Math.min(1, (1 - k) * 12) * 0.62; c.drawImage(sheet(p.v), p.x - z, p.y - z, z * 2, z * 2); } c.globalAlpha = 1; for (const o of R.cuts) K.rift(c, o, 0.5 + 0.5 * V); }
    const u = G.ult; if (u && u.beacon && u.beacon.t > 0) K.killbox(c, u.beacon);
  };
  // ---------------- over them ----------------
  const baseTop = Wp.drawSGrade;
  Wp.drawSGrade = c => {
    const R = G.a27, V = 0.45 + 0.55 * FX.vfx(), P = G.player;
    if (R) {
      for (const w of G.weapons) if (w.id === 'cryo' && P) L.spray(c, w, P);
      for (const o of R.slabs) slabs(c, o);
      if (R.links.length) { add(c); for (const l of R.links) { L.wire(c, l.a.x, l.a.y, l.b.x, l.b.y, l.w.evo ? '#f4e27a' : '#8fd6d8', l.s, V * Math.min(1, l.t * 3)); FX.drawGlow(c, '#8fd6d8', l.b.x, l.b.y, 20); } src(c); }
      if (R.rods.length) { add(c); for (let i = 1; i < R.rods.length; i++) { const a = R.rods[i - 1], b = R.rods[i]; if (U.dist2(a.x, a.y, b.x, b.y) < LL.A27.N.rod.reach ** 2) for (const h of [10, 38]) L.wire(c, a.x, a.y - h, b.x, b.y - h, '#ffcf6a', i * 7 + h, V * Math.min(1, a.t * 3)); } src(c); for (const o of R.rods) if (G.vis(o.x, o.y, 90)) rod(c, o); }
      for (const g of R.grind) { LL.S26.saw(c, g.s.x, g.s.y, g.s.r + 5, -G.time * 40, g.s.color); add(c); FX.drawGlow(c, '#ffb04a', g.s.x, g.s.y, 26); src(c); }
      for (const e of G.enemies) { // darts in the plate, pinned hostiles, triangulation count
        if (e.dead || !G.vis(e.x, e.y, e.r)) continue;
        if (e.dart27 && e.dartT > G.time) for (let i = 0; i < e.dart27; i++) { const a = N(i * 5 + (e.max % 97)) * TAU, d = e.r * (0.35 + 0.5 * N(i * 3)); c.save(); c.translate(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); c.rotate(a + 0.5 * (N(i) - 0.5)); c.fillStyle = '#0c0e14'; c.fillRect(-4, -1.8, 15, 3.6); c.fillStyle = e.dart27 > 8 ? '#ffffff' : '#a9c1f0'; c.fillRect(-3, -0.9, 13, 1.8); c.restore(); } else if (e.dart27) e.dart27 = 0;
        if (e.pin27 > G.time) { c.save(); c.translate(e.x, e.y); c.rotate(e.pinA); c.fillStyle = '#11100c'; poly(c, [e.r + 20, 0, e.r + 4, -4.5, -e.r - 22, -3.4, -e.r - 22, 3.4, e.r + 4, 4.5]); c.fill(); c.fillStyle = '#dfe3e8'; poly(c, [e.r + 17, 0, e.r + 4, -3, -e.r - 20, -2, -e.r - 20, 0]); c.fill(); c.restore(); const t = e.pinTo; if (t && !t.dead) { c.strokeStyle = 'rgba(207,214,220,0.8)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(e.x, e.y); c.quadraticCurveTo((e.x + t.x) / 2, (e.y + t.y) / 2 + 10, t.x, t.y); c.stroke(); } }
        if (e.tri27 && G.time - e.tri27t < 0.5) { c.fillStyle = '#ffd0ec'; for (let i = 0; i < e.tri27; i++) { const a = -Math.PI / 2 + i * TAU / 3, d = e.r + 13; c.save(); c.translate(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); c.rotate(a); poly(c, [-6, 0, 4, -5, 4, 5]); c.fill(); c.restore(); } }
      }
      let n = 0; for (const s of G.shots) if (s.kind === 'missile' && s.onBoom === LL.A27.saturate && s.tgt && !s.tgt.dead && s.tgt.lk27 !== G.time && n++ < 10) { s.tgt.lk27 = G.time; brackets(c, s.tgt, U.clamp(1 - U.dist(s.x, s.y, s.tgt.x, s.tgt.y) / 360, 0, 1), '#ff9a4a'); }
    }
    baseTop(c);
    const u = G.ult; if (u) { for (const s of u.shells) if (G.vis(s.x, s.y, s.r + 60)) { if (s.lance) K.terminus(c, s, V); else if (s.t < 0.8) { const k = 1 - s.t / 0.8; K.mark(c, s.x, s.y, s.r, k, '#ffb04a', { heads: 2 }); if (k > 0.6) { const f = (k - 0.6) / 0.4, y = s.y - 700 * (1 - f); add(c); LL.S26.beam(c, s.x + 60 * (1 - f), y - 90, s.x + 52 * (1 - f), y, 5, '#ffb04a', 0.9); src(c); } } } if (u.hits) for (const h of u.hits) K.lance(c, h, V); }
  };
})(window.LL);

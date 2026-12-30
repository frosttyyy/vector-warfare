// VECTOR WARFARE v2.6.2 — what a hit looks like (LL.K27). Loads after clock27.js. Looks only.
// A blast used to be a circle whatever made it, so every weapon ended up as the same stack of rings (and Hammerfall's craters read as
// clocks). Each weapon now has its own shock shape, drawn as one filled path. A plain circle is left to the Repulsor and to real area limits;
// a dial with ticks is left to Borrowed Time.
(function (LL) {
  const K = LL.K27 = {}, G = LL.G, U = LL.U, FX = LL.FX, TAU = U.TAU, lift = FX.lift, rgba = FX.rgba;
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };
  const poly = (c, p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); };
  const N = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }; // fixed noise
  const still = () => !LL.Save.data.settings.motion;

  // ---------------- A. shock shapes ----------------
  // weapon id -> shape. A new weapon needs a row here, otherwise it gets the blast crown.
  K.SHAPE = {
    pulse: 'dart', scatter: 'crown', tri: 'delta', orbit: 'volt', singularity: 'shear', arcwelder: 'volt', razor: 'slit', cryo: 'shard', magspike: 'dart', ionbeacon: 'crack', seeker: 'crown', repulsor: 'wave',
    voidcore: 'shear', glaive: 'slit', chrono: 'shard', mortar: 'crown', sovereign: 'slit', cataclysm: 'prong', nullmeridian: 'rift', escapement: 'wave'
  };
  let blast = 0; // inside FX.explosion: a blast with no weapon behind it (a dying hostile, a barrel) throws a crown
  FX.shapeOf = () => { if (FX.hint) return FX.hint; const w = G.tpCtx; return w && w.id ? K.SHAPE[w.id] || 'crown' : blast ? 'crown' : null; };
  const boom = FX.explosion; FX.explosion = (...a) => { blast++; try { boom(...a); } finally { blast--; } };

  // every shape gets: c, centre, reach q, life left f (1 -> 0), seed s, colour, weight w. Additive, alpha already set.
  const jag = (c, x, y, n, s, r0, r1, dir) => { for (let j = 0; j <= n; j++) { const i = dir > 0 ? j : n - j, a = i / n * TAU + s, r = i % 2 ? r1(i % n) : r0(i % n), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; c[j ? 'lineTo' : 'moveTo'](px, py); } c.closePath(); };
  const crescent = (c, x, y, r, a, span, th) => { c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.arc(x, y, r, a, a + span); const m = a + span / 2, k = r - th * 2; c.quadraticCurveTo(x + Math.cos(m) * k * 1.12, y + Math.sin(m) * k * 1.12, x + Math.cos(a) * r, y + Math.sin(a) * r); };
  // painted once per colour, 256 px, reach 118; only flipped, never turned, so a crowd of them stays cheap
  const put = (c, im, x, y, q, s) => { const z = q * 128 / 118, i = Math.floor(s * 97) & 3; c.save(); c.transform(i & 1 ? 1 : -1, 0, 0, i & 2 ? 1 : -1, x, y); c.drawImage(im, -z, -z, z * 2, z * 2); c.restore(); };
  const spoke = (g, a, r0, r1, w, col0, col1) => { const k = g.createLinearGradient(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0, 128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); k.addColorStop(0, col0); k.addColorStop(0.72, col1); k.addColorStop(1, col1); g.fillStyle = k; const p = r0 + (r1 - r0) * 0.8, nx = -Math.sin(a) * w, ny = Math.cos(a) * w; poly(g, [128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0, 128 + Math.cos(a) * p + nx, 128 + Math.sin(a) * p + ny, 128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1, 128 + Math.cos(a) * p - nx, 128 + Math.sin(a) * p - ny]); g.fill(); };
  const lobe = a => 0.74 + 0.13 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7 + 2.4) + 0.05 * Math.sin(a * 13);
  const ejecta = hex => FX.sprite('ejecta27', hex, 256, 256, (g, h, r) => {
    for (let i = 0; i < 190; i++) { const a = r() * TAU, L = 118 * lobe(a) * (0.72 + r() * 0.32), hot = r() > 0.7; spoke(g, a, L * (0.45 + r() * 0.3), Math.min(124, L), 0.6 + r() * 2.6, rgba(h, 0), rgba(hot ? lift(h, 0.65) : h, hot ? 0.75 : 0.32)); }
    for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 118 * lobe(a) * (0.86 + r() * 0.2), z = 0.8 + r() * 2.2; g.fillStyle = rgba(lift(h, 0.5), 0.7); poly(g, [128 + Math.cos(a) * (d + z * 2), 128 + Math.sin(a) * (d + z * 2), 128 + Math.cos(a + 0.03) * d, 128 + Math.sin(a + 0.03) * d, 128 + Math.cos(a) * (d - z), 128 + Math.sin(a) * (d - z)]); g.fill(); }
  });
  const plasma = hex => FX.sprite('plasma27', hex, 256, 256, (g, h, r) => {
    for (let i = 0; i < 46; i++) { // each tongue bends, thins and may fork
      let a = r() * TAU, d = 44 + r() * 22, n = 7, t = (r() - 0.5) * 0.24; const L = (112 - d) * (0.55 + r() * 0.5) / n, P = [[128 + Math.cos(a) * d, 128 + Math.sin(a) * d]]; for (let j = 0; j < n; j++) { a += t + (r() - 0.5) * 0.1; d += L; P.push([128 + Math.cos(a) * d, 128 + Math.sin(a) * d]); }
      for (const [w, al, k] of [[7, 0.1, 0], [3.4, 0.3, 0.25], [1.3, 0.85, 0.8]]) for (let j = 1; j <= n; j++) { g.strokeStyle = rgba(lift(h, k), al * Math.sin(j / n * Math.PI * 0.85 + 0.3)); g.lineWidth = w * (1.15 - j / n); g.beginPath(); g.moveTo(P[j - 1][0], P[j - 1][1]); g.lineTo(P[j][0], P[j][1]); g.stroke(); }
    }
  });
  const shearS = hex => FX.sprite('shear27', hex, 256, 256, (g, h, r) => {
    for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3 + 0.4 * k, sp = 1.2 + 0.5 * r(), R = 116 - k * 9, ox = Math.cos(a0) * 5, oy = Math.sin(a0) * 5;
      for (let i = 0; i < 34; i++) { const p = i / 34, w = sp * (1 - p * 0.8) * (0.7 + 0.3 * r()), m = a0 + sp / 2 + (r() - 0.5) * 0.12, q = R - p * 30; g.strokeStyle = rgba(p < 0.15 ? '#ffffff' : lift(h, 0.4 - p * 0.4), (p < 0.15 ? 0.7 : 0.42) * (1 - p)); g.lineWidth = 0.8 + 1.4 * (1 - p); g.beginPath(); g.arc(128 + ox, 128 + oy, q, m - w / 2, m + w / 2); g.stroke(); } }
  });
  const SH = {
    crown: (c, x, y, q, f, s, col) => put(c, ejecta(col), x, y, q, s), // dirt and flame thrown outward in uneven lobes
    crack: (c, x, y, q, f, s, col, w) => { // the floor splits: tapered fissures, no edge
      c.beginPath(); for (let i = 0; i < 9; i++) { const a = s + i / 9 * TAU + 0.4 * N(i + s), b = a + 0.3 * (N(i * 3 + s) - 0.5), r = q * (0.6 + 0.4 * N(i * 5 + s)), h = (1.5 + w * 0.9) * f + 0.5, mx = x + Math.cos(a) * r * 0.5, my = y + Math.sin(a) * r * 0.5; c.moveTo(x + Math.cos(a) * q * 0.12, y + Math.sin(a) * q * 0.12); c.lineTo(mx - Math.sin(a) * h, my + Math.cos(a) * h); c.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); c.lineTo(mx + Math.sin(a) * h, my - Math.cos(a) * h); } c.fill();
    },
    shard: (c, x, y, q, f, s, col, w) => { // plates of ice or glass flying out, each lit on one side
      for (const side of [0, 1]) { c.fillStyle = side ? rgba(lift(col, 0.75), 0.95) : rgba(col, 0.55); c.beginPath(); for (let i = 0; i < 12; i++) { const a = s + i / 12 * TAU + 0.3 * N(i), r = q * (0.84 + 0.16 * N(i * 3 + s)), l = Math.min(26, q * 0.17) * (0.5 + 0.7 * N(i * 7)) * (0.4 + 0.6 * f), t = a + 0.5 * (N(i * 11) - 0.5), cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r, dx = Math.cos(t) * l, dy = Math.sin(t) * l, k = side ? -0.42 : 0.42; c.moveTo(cx + dx, cy + dy); c.lineTo(cx - dy * k, cy + dx * k); c.lineTo(cx - dx * 0.7, cy - dy * 0.7); c.closePath(); } c.fill(); }
    },
    volt: (c, x, y, q, f, s, col, w) => { // a loop of current that never holds the same line
      const z = still() ? 0 : Math.floor(G.time * 24); for (const [lw, al, k] of [[3 + w * 0.8, 0.45, col], [1.3, 1, '#ffffff']]) { c.strokeStyle = rgba(k, al); c.lineWidth = lw * (0.4 + 0.6 * f); c.beginPath(); for (let i = 0; i <= 26; i++) { const a = s + i / 26 * TAU, r = q * (0.86 + 0.2 * N(i % 26 + z)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke(); }
    },
    slit: (c, x, y, q, f, s, col, w) => { // two crossing cuts
      for (let i = 0; i < 2; i++) { const a = s + i * (1.1 + 0.5 * N(s)), l = q * (i ? 0.7 : 1.05), h = (2 + w * 1.4) * f, dx = Math.cos(a), dy = Math.sin(a); for (const [k, cl, al] of [[1, col, 0.8], [0.36, '#ffffff', 1]]) { c.fillStyle = rgba(cl, al); c.beginPath(); c.moveTo(x - dx * l, y - dy * l); c.lineTo(x - dy * h * k, y + dx * h * k); c.lineTo(x + dx * l, y + dy * l); c.lineTo(x + dy * h * k, y - dx * h * k); c.fill(); } }
    },
    shear: (c, x, y, q, f, s, col) => put(c, shearS(col), x, y, q, s), // space pulled out of line: torn crescents off centre
    rift: (c, x, y, q, f, s, col, w) => { // a tear: ragged black-hearted wound with lit lips
      for (const [k, al, cl] of [[1, 0.75, col], [0.4, 0.95, lift(col, 0.75)]]) { c.fillStyle = rgba(cl, al); c.beginPath(); for (let j = 0; j < 4; j++) { const a = s + j * TAU / 4 + 0.25 * N(j + s), dx = Math.cos(a), dy = Math.sin(a), L = q * (j % 2 ? 0.72 : 1.08); for (const e of [1, -1]) for (let i = 0; i <= 5; i++) { const t = e > 0 ? i / 5 : 1 - i / 5, h = e * (1 - Math.abs(t * 2 - 0.7)) * (3 + w * 1.5) * k * f * (0.6 + 0.8 * N(i * 3 + j + e)), r = L * (0.18 + 0.82 * t); c[e > 0 && !i ? 'moveTo' : 'lineTo'](x + dx * r - dy * h, y + dy * r + dx * h); } c.closePath(); } c.fill(); }
    },
    dart: (c, x, y, q, f, s, col, w) => { // four heads thrown apart; they fade as they get far from the hit
      c.globalAlpha *= Math.min(1, 55 / q); c.beginPath(); for (let i = 0; i < 4; i++) { const a = s + i * TAU / 4, dx = Math.cos(a), dy = Math.sin(a), l = Math.min(18, 3 + q * 0.22) * (0.4 + 0.6 * f), h = l * 0.7; c.moveTo(x + dx * q, y + dy * q); c.lineTo(x + dx * (q - l) - dy * h, y + dy * (q - l) + dx * h); c.lineTo(x + dx * (q - l * 0.55), y + dy * (q - l * 0.55)); c.lineTo(x + dx * (q - l) + dy * h, y + dy * (q - l) - dx * h); } c.fill();
    },
    delta: (c, x, y, q, f, s, col, w) => { // three points locked: an open triangle, heavy at the corners
      const g = s + (1 - f) * 0.7, P = (i, r) => [x + Math.cos(g + i * TAU / 3) * r, y + Math.sin(g + i * TAU / 3) * r]; c.beginPath(); for (let i = 0; i < 3; i++) { const p = P(i, q * 1.1), a = P(i + 1, q * 1.1), b = P(i + 2, q * 1.1), m = P(i, q * (1.1 - 0.34 * f - 0.05)), k = 0.36; c.moveTo(p[0], p[1]); c.lineTo(p[0] + (a[0] - p[0]) * k, p[1] + (a[1] - p[1]) * k); c.lineTo(m[0], m[1]); c.lineTo(p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k); } c.fill();
    },
    prong: (c, x, y, q, f, s, col) => put(c, plasma(col), x, y, q, s) // plasma under pressure: branching tongues
  };
  // returns false when the caller should draw the plain wave
  K.shock = (c, r, q, t) => { const d = SH[r.k]; if (!d || q < 5) return false; const f = 1 - t; c.fillStyle = r.color.length === 7 ? rgba(r.color, 0.85) : r.color; d(c, r.x, r.y, q, f, r.s, r.color.length === 7 ? r.color : '#fff0c0', Math.min(9, r.w)); return true; };

  // ---------------- B. craters: broken ground that glows in the cracks ----------------
  K.crater = (c, o) => {
    if (!o.p) { // shape is worked out once per crater
      o.p = []; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = o.r * (0.8 + 0.3 * N(i * 3 + o.seed)); o.p.push(Math.cos(a) * r, Math.sin(a) * r * 0.94); }
      o.f = []; for (let i = 0; i < 7; i++) { let a = o.seed + i / 7 * TAU + 0.5 * N(i + o.seed), x = Math.cos(a) * o.r * 0.16, y = Math.sin(a) * o.r * 0.16; const L = [x, y], n = 4; for (let j = 1; j <= n; j++) { a += (N(i * 9 + j + o.seed) - 0.5) * 0.9; const s = o.r * (0.2 + 0.12 * N(j + i)); x += Math.cos(a) * s; y += Math.sin(a) * s; L.push(x, y); } o.f.push(L); }
      o.hex = o.hex || '#ff7a2a';
    }
    const k = Math.min(1, o.t / o.max * 1.6), hot = Math.max(0, (o.t / o.max - 0.35) / 0.65);
    c.save(); c.translate(o.x, o.y); c.globalAlpha = 0.62 * k; c.fillStyle = '#0b0807'; poly(c, o.p); c.fill(); c.globalAlpha = 0.5 * k; c.fillStyle = '#1d1410'; // lifted slabs along the rim
    for (let i = 0; i < 36; i += 6) { const x = o.p[i], y = o.p[i + 1], x2 = o.p[(i + 2) % 36], y2 = o.p[(i + 3) % 36]; poly(c, [x * 0.86, y * 0.86, x * 1.12, y * 1.12, x2 * 1.06, y2 * 1.06, x2 * 0.84, y2 * 0.84]); c.fill(); }
    if (hot > 0) add(c);
    const line = (w, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); for (const L of o.f) { const n = L.length / 2 - 1; for (let q = 0; q <= 2 * n; q++) { const j = q <= n ? q : 2 * n - q, e = q <= n ? 1 : -1, m = Math.min(n - 1, j) * 2, dx = L[m + 2] - L[m], dy = L[m + 3] - L[m + 1], v = Math.hypot(dx, dy) || 1, h = w * (1 - j / n) * e; c[q ? 'lineTo' : 'moveTo'](L[j * 2] - dy / v * h, L[j * 2 + 1] + dx / v * h); } c.closePath(); } c.fill(); }; // fissures taper to a point
    if (hot > 0) { c.globalAlpha = hot * 0.4; FX.drawGlow(c, o.hex, 0, 0, o.r * 0.75); line(6, o.hex, hot * 0.5); line(2.6, lift(o.hex, 0.55), hot); src(c); } else line(2.4, '#2a1a12', 0.7 * k);
    c.restore(); c.globalAlpha = 1;
  };

  // ---------------- C. aim marks: where your own ordnance will land ----------------
  // k runs 0 -> 1. Corner brackets close to the blast width; heavy arrowheads march in and meet the round.
  K.mark = (c, x, y, r, k, col, o = {}) => {
    const q = r * (1.22 - 0.22 * k), l = Math.min(34, r * 0.28), a = 0.4 + 0.55 * k; c.save(); c.translate(x, y); if (o.tilt) c.rotate(o.tilt);
    const e = q * 0.72; c.strokeStyle = rgba(col, a); c.lineWidth = o.w || 2.5; c.beginPath(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(u * e, v * (e - l)); c.lineTo(u * e, v * e); c.lineTo(u * (e - l), v * e); } c.stroke();
    if (o.heads) { c.fillStyle = rgba(col, a); for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4); for (let j = 0; j < o.heads; j++) { const d = U.lerp(q * 0.98, r * 0.2, Math.min(1, k + j * 0.16)) + j * 3, h = Math.min(9, r * 0.075) * (1 - j * 0.18); c.globalAlpha = 1 - j * 0.3; poly(c, [d - h * 1.5, 0, d + h * 0.5, -h, d, 0, d + h * 0.5, h]); c.fill(); } c.restore(); } c.globalAlpha = 1; }
    if (o.fill) { c.fillStyle = rgba(col, 0.05 + 0.13 * k); const g = r * 0.72 * k; poly(c, [-g, -g, g, -g, g, g, -g, g]); c.fill(); }
    c.restore();
  };

  // ---------------- D. gravity shells and spheres ----------------
  // Cataclysm: a caged star. Tongues of plasma, three swinging clamps; on collapse the clamps fold in and the tongues invert.
  K.sphere = (c, o, r, k, A) => {
    const col = '#ff4d6d', t = G.time, x = o.x, y = o.y; add(c); c.globalAlpha = A; FX.drawGlow(c, col, x, y, r * 2.4);
    if (k > 0) { const R = o.implR * (1 - 0.8 * k); c.globalAlpha = A * (0.35 + 0.5 * k); c.fillStyle = rgba(col, 0.75); c.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.8, l = R * (0.72 + 0.28 * N(i)), h = 0.07 + 0.05 * k; c.moveTo(x + Math.cos(a - h) * r * 0.8, y + Math.sin(a - h) * r * 0.8); c.lineTo(x + Math.cos(a + h * 0.5) * l * 0.6, y + Math.sin(a + h * 0.5) * l * 0.6); c.lineTo(x + Math.cos(a + 0.05) * l, y + Math.sin(a + 0.05) * l); c.lineTo(x + Math.cos(a + h * 1.6) * l * 0.55, y + Math.sin(a + h * 1.6) * l * 0.55); c.lineTo(x + Math.cos(a + h * 2) * r * 0.8, y + Math.sin(a + h * 2) * r * 0.8); } c.fill(); c.globalAlpha = A; }
    for (const [q, cl, al, n, v] of [[1.05, col, 0.5, 11, 3], [0.74, '#ff9a5a', 0.7, 9, -4], [0.46, '#fff1b8', 0.95, 7, 6]]) { c.fillStyle = rgba(cl, al); c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + t * v * 0.5, g = r * q * (i % 2 ? 1 + 0.16 * Math.sin(t * 17 + i * 2.3) : 0.68); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * g, y + Math.sin(a) * g); } c.closePath(); c.fill(); }
    if (o.state === 'fly') { const v = Math.hypot(o.vx, o.vy) || 1, ux = o.vx / v, uy = o.vy / v; c.fillStyle = rgba(col, 0.3); c.beginPath(); for (const [s, l] of [[-0.75, 1.7], [0, 2.9], [0.75, 1.9]]) { const bx = x - uy * r * s, by = y + ux * r * s, w = r * 0.32; c.moveTo(bx - uy * w, by + ux * w); c.lineTo(bx - ux * r * l, by - uy * r * l); c.lineTo(bx + uy * w, by - ux * w); } c.fill(); }
    c.globalAlpha = 1; src(c);
    c.save(); c.translate(x, y); c.rotate(-t * 1.7); for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); const d = r * (1.12 - 0.3 * k); c.fillStyle = '#120a0c'; poly(c, [d - 7, -14, d + 5, -17, d + 11, 0, d + 5, 17, d - 7, 14, d - 1, 0]); c.fill(); c.fillStyle = '#5a2a34'; poly(c, [d - 1, -10, d + 4, -13, d + 8, 0, d + 4, 13, d - 1, 10, d + 3, 0]); c.fill(); c.fillStyle = '#ffd0c0'; c.fillRect(d + 4, -2, 4, 4); } c.restore();
  };
  // Null Meridian's Void Well: an eclipse. A black sun, a burning rim, and the fragments of what it already ate.
  const CORONA = (g, hex, r) => { for (let i = 0; i < 90; i++) { const a = r() * TAU, w = 0.012 + r() * 0.035, l = 58 + Math.pow(r(), 2.4) * 66; g.fillStyle = rgba(r() > 0.7 ? lift(hex, 0.6) : hex, 0.14 + r() * 0.3); g.beginPath(); g.moveTo(128 + Math.cos(a - w) * 50, 128 + Math.sin(a - w) * 50); g.lineTo(128 + Math.cos(a) * l, 128 + Math.sin(a) * l); g.lineTo(128 + Math.cos(a + w) * 50, 128 + Math.sin(a + w) * 50); g.fill(); } g.fillStyle = 'rgba(0,0,0,1)'; };
  K.corona = hex => FX.sprite('corona27', hex, 256, 256, CORONA);
  K.eclipse = (c, x, y, r, a, A, hex = '#e8183a') => { // r: radius of the black disc
    const im = K.corona(hex), z = r * 2.5, b = 1 + (still() ? 0 : 0.05 * Math.sin(G.time * 11)); add(c); c.globalAlpha = A; FX.drawGlow(c, hex, x, y, r * 2.6); c.save(); c.translate(x, y); c.rotate(a); c.drawImage(im, -z * b, -z * b, z * 2 * b, z * 2 * b); c.rotate(-a * 2.3); c.globalAlpha = A * 0.6; c.drawImage(im, -z * 0.8, -z * 0.8, z * 1.6, z * 1.6); c.restore(); src(c);
    c.globalAlpha = Math.min(1, A * 1.3); c.fillStyle = '#050205'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); add(c); c.globalAlpha = A; c.fillStyle = '#ffd8d0'; c.beginPath(); crescent(c, x, y, r * 1.03, a * 0.4 - 2.3, 1.5, r * 0.12); c.fill(); FX.drawGlow(c, '#ffe0d0', x + Math.cos(a * 0.4 - 1.55) * r, y + Math.sin(a * 0.4 - 1.55) * r, r * 0.5); src(c); c.globalAlpha = 1;
  };
  const debris = (c, x, y, R, rot, n, col, A) => { // slabs on a decaying orbit, dark with one lit edge
    for (let i = 0; i < n; i++) { const p = (N(i * 5) + G.time * (0.22 + 0.1 * N(i))) % 1, q = R * (1 - p * 0.72), a = rot * 1.3 + i * 2.4 + p * 4, s = (5 + 9 * N(i * 3)) * (1 - p * 0.5), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; c.save(); c.translate(px, py); c.rotate(a * 2.2); c.globalAlpha = A * Math.min(1, p * 6) * (1 - p * 0.4); c.fillStyle = '#170a12'; poly(c, [-s, -s * 0.5, s * 0.4, -s * 0.8, s, s * 0.2, -s * 0.2, s * 0.8]); c.fill(); c.fillStyle = col; poly(c, [-s, -s * 0.5, s * 0.4, -s * 0.8, s * 0.3, -s * 0.45, -s * 0.75, -s * 0.25]); c.fill(); c.restore(); } c.globalAlpha = 1;
  };
  K.nullWell = (c, v, R, A) => { const end = Math.max(0, (v.t - v.T + 0.35) / 0.35); debris(c, v.x, v.y, R, v.rot, 9, '#e8406a', A); K.eclipse(c, v.x, v.y, Math.max(4, R * 0.17 * (1 + 0.6 * end)), v.rot * 0.6, A); };
  K.debris = debris;

  // ---------------- E. Eclipse Sentence: a black sun falls on the condemned, four blades close, the ground stays cut ----------------
  K.sentence = (c, m) => {
    const k = U.clamp(m.t / m.T, 0, 1), r = (m.e ? m.e.r : 30) + 16, A = 0.55 + 0.45 * k, h = 300 * (1 - k) * (1 - k); c.save(); c.translate(m.x, m.y);
    c.fillStyle = 'rgba(10,2,8,' + (0.55 * k) + ')'; c.beginPath(); c.ellipse(0, 0, r * (1 + k), r * (1 + k) * 0.86, 0, 0, TAU); c.fill();
    for (let i = 0; i < 4; i++) { c.save(); c.rotate(Math.PI / 4 + i * TAU / 4 + (1 - k) * 0.7); const d = U.lerp(r + 130, r * 0.72, k * k); c.fillStyle = '#12050a'; poly(c, [d, 0, d + 26, -13, d + 96, -7, d + 82, 0, d + 96, 7, d + 26, 13]); c.fill(); c.fillStyle = '#e8183a'; poly(c, [d + 6, 0, d + 28, -8, d + 84, -4, d + 30, -2]); c.fill(); c.fillStyle = '#ffd8d0'; poly(c, [d, 0, d + 24, -4, d + 30, 0, d + 24, 4]); c.fill(); c.restore(); }
    c.restore(); K.eclipse(c, m.x, m.y - h, r * (0.55 + 0.35 * k), G.time * 0.7, A);
    add(c); c.globalAlpha = 0.5 * k; c.fillStyle = '#e8183a'; poly(c, [m.x - 2, m.y - h, m.x - 7, m.y, m.x + 7, m.y, m.x + 2, m.y - h]); c.fill(); c.globalAlpha = 1; src(c);
  };
  // Reality Tear, left on the floor by Null Meridian: { x, y, a, len, r, t, T }. The floor sags towards a wound with torn lips; there is
  // depth behind it and strands of floor still hold the two sides together.
  const DIP = () => FX.sprite('dip27', '#e8183a', 512, 320, g => { // painted once: a long basin, darker towards the middle, with contour lines that bunch up as the floor drops
    g.save(); g.scale(1, 320 / 512); const k = g.createRadialGradient(256, 256, 20, 256, 256, 250); k.addColorStop(0, 'rgba(4,1,5,0.95)'); k.addColorStop(0.35, 'rgba(12,3,9,0.8)'); k.addColorStop(0.72, 'rgba(22,6,14,0.4)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 512, 512);
    const lit = g.createRadialGradient(256, 330, 30, 256, 300, 215); lit.addColorStop(0, 'rgba(232,70,88,0)'); lit.addColorStop(0.55, 'rgba(232,70,88,0.2)'); lit.addColorStop(1, 'rgba(232,70,88,0)'); g.fillStyle = lit; g.fillRect(0, 250, 512, 262); g.restore(); // the near slope catches the light of the wound
    for (let i = 0; i < 7; i++) { // lit on the far side, in shadow on the near side: reads as a hollow
      const f = 1 - (i / 7) ** 0.7 * 0.86, rx = 244 * f, ry = 150 * f; for (const [a0, a1, col, al] of [[0.04, 0.96, '#ff9aa2', 0.24 + i * 0.07], [1.04, 1.96, '#7a3440', 0.26 + i * 0.04]]) { g.strokeStyle = rgba(col, al); g.lineWidth = 1.6 + i * 0.45; g.beginPath(); for (let j = 0; j <= 30; j++) { const q = (a0 + (a1 - a0) * j / 30) * Math.PI, w = 1 + 0.045 * Math.sin(q * 5 + i * 1.7) + 0.03 * Math.sin(q * 11 + i); g[j ? 'lineTo' : 'moveTo'](256 + Math.cos(q) * rx * w, 160 + Math.sin(q) * ry * w); } g.stroke(); }
    }
    for (let i = 0; i < 26; i++) { const q = i / 26 * TAU + N(i) * 0.2, r0 = 0.95 - 0.25 * N(i + 9), r1 = 0.32 + 0.2 * N(i + 5); g.strokeStyle = rgba('#c0505c', 0.2 + 0.2 * N(i + 3)); g.lineWidth = 1.3; g.beginPath(); g.moveTo(256 + Math.cos(q) * 240 * r0, 160 + Math.sin(q) * 146 * r0); g.lineTo(256 + Math.cos(q + 0.05) * 240 * r1, 160 + Math.sin(q + 0.05) * 146 * r1); g.stroke(); }
  });
  K.tear = (c, o, A) => {
    const k = o.t / o.T, open = Math.min(1, o.t / 0.22) ** 0.6 * (k > 0.86 ? (1 - k) / 0.14 : 1) * (1 + 0.05 * Math.sin(o.t * 3.1) + 0.3 * Math.max(0, 1 - (G.time - (o.re || -9)) * 3)), n = 22, W = 30 * o.r / 115; if (open <= 0) return;
    if (!o.p) { o.p = []; let y = 0; for (let i = 0; i <= n; i++) { y = y * 0.86 + (N(i * 3 + o.s) - 0.5) * 11; o.p.push(y, 0.86 + 0.3 * N(i * 7 + o.s) + (i % 5 === 2 ? 0.28 : 0), 0.86 + 0.3 * N(i * 11 + o.s) + (i % 6 === 4 ? 0.28 : 0)); } }
    const edge = (i, e, h) => o.p[i * 3] + e * h * o.p[i * 3 + (e > 0 ? 2 : 1)] * Math.sin(i / n * Math.PI) ** 0.9 * open;
    const lips = (h, dy = 0) => { c.beginPath(); for (const e of [-1, 1]) for (let j = 0; j <= n; j++) { const i = e < 0 ? j : n - j; c[e < 0 && !j ? 'moveTo' : 'lineTo'](i / n * o.len, edge(i, e, h) + dy); } c.closePath(); };
    c.save(); c.translate(o.x, o.y); c.rotate(o.a);
    const rx = (o.len / 2 + o.r) * (0.75 + 0.25 * Math.min(1, open)), ry = o.r * 1.12 * Math.min(1, open); c.globalAlpha = Math.min(1, open); c.drawImage(DIP(), o.len / 2 - rx, -ry, rx * 2, ry * 2);
    c.fillStyle = '#3a0d16'; lips(W * 1.65); c.fill(); c.fillStyle = '#7d1424'; lips(W * 1.3); c.fill(); // raw layers under the floor
    add(c); c.globalAlpha = A * 0.9; c.fillStyle = '#ff4258'; lips(W * 1.08); c.fill(); src(c); c.globalAlpha = 1; c.fillStyle = '#050106'; lips(W * 0.9); c.fill();
    c.save(); lips(W * 0.9); c.clip(); // what lies behind: slow violet and crimson depth, a few drifting lights
    add(c); for (let i = 0; i < 5; i++) { const p = (N(i * 5 + o.s) + G.time * 0.06 * (i % 2 ? 1 : -1) + 9) % 1; c.globalAlpha = A * (0.3 + 0.2 * Math.sin(G.time * 1.7 + i)); FX.drawGlow(c, i % 2 ? '#7a1f5c' : '#b0123a', p * o.len, (N(i + o.s) - 0.5) * W, 54); } c.fillStyle = '#ffd6da'; for (let i = 0; i < 12; i++) { const p = (N(i * 7 + o.s) + G.time * 0.03) % 1, z = 1 + 1.6 * N(i * 3); c.globalAlpha = A * (0.35 + 0.6 * N(i + Math.floor(G.time * 5 + i))); c.fillRect(p * o.len, (N(i * 13 + o.s) - 0.5) * W * 1.6, z, z); } c.restore(); src(c); c.globalAlpha = Math.min(1, open);
    c.strokeStyle = '#a81c30'; c.fillStyle = '#5a0f1c'; for (let i = 4; i < n - 2; i += 5) { const x = i / n * o.len, x2 = x + (N(i + o.s) - 0.5) * 26, y0 = edge(i, -1, W), y1 = edge(i, 1, W), m = 1.4 + 1.6 * N(i * 2 + o.s); if (y1 - y0 < 8) continue; c.beginPath(); c.moveTo(x - 5, y0); c.quadraticCurveTo((x + x2) / 2 - m / 2, (y0 + y1) / 2, x2 - 5, y1); c.lineTo(x2 + 5, y1); c.quadraticCurveTo((x + x2) / 2 + m / 2, (y0 + y1) / 2, x + 5, y0); c.closePath(); c.fill(); c.lineWidth = 0.8; c.stroke(); }
    add(c); c.fillStyle = '#ff9aa4'; for (let i = 0; i < 12; i++) { const p = (N(i * 5 + o.s) + G.time * 0.7) % 1, x = o.len * (0.06 + 0.88 * N(i * 9 + o.s)), y = (i % 2 ? 1 : -1) * o.r * (1 - p) ** 1.4, L = 4 + 12 * p; c.globalAlpha = A * Math.min(1, open) * Math.sin(p * Math.PI) * 0.8; poly(c, [x - 1.4, y, x, y - L / 2, x + 1.4, y, x, y + L / 2]); c.fill(); } // chips of floor slide in
    c.restore(); src(c); c.globalAlpha = 1;
  };

  // ---------------- F. Terminus: the satellite itself, its lattice, the lance and the killbox ----------------
  K.sat = (c, x, y, s, a, k) => { // seen from below: hub, two panel wings, a lens that charges
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); for (const e of [-1, 1]) { c.fillStyle = '#0b0a0d'; c.fillRect(e > 0 ? 20 : -98, -17, 78, 34); for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? '#3a1820' : '#4c1e28'; c.fillRect((e > 0 ? 23 : -95) + i * 25, -14, 22, 13); c.fillRect((e > 0 ? 23 : -95) + i * 25, 1, 22, 13); } c.fillStyle = '#d9a227'; c.fillRect(e > 0 ? 14 : -22, -3, 8, 6); }
    c.fillStyle = '#0b0a0d'; poly(c, [-16, -26, 16, -26, 24, -10, 24, 10, 16, 26, -16, 26, -24, 10, -24, -10]); c.fill(); c.fillStyle = '#4a4450'; poly(c, [-13, -22, 13, -22, 20, -8, 0, -4, -20, -8]); c.fill(); c.fillStyle = '#2b2730'; poly(c, [-20, 8, 0, 4, 20, 8, 13, 22, -13, 22]); c.fill(); c.fillStyle = '#d9a227'; c.fillRect(-13, -24, 26, 2); c.fillStyle = '#e8183a'; poly(c, [0, -9, 9, 0, 0, 9, -9, 0]); c.fill(); add(c); FX.drawGlow(c, '#ff4d5a', 0, 0, 14 + 40 * k); src(c); c.restore();
  };
  K.terminus = (c, s, A) => {
    const e = s.tgt && !s.tgt.dead ? s.tgt : s, x = e.x, y = e.y, k = U.clamp(1 - s.t / s.T, 0, 1), sx = x + 60 * (1 - k), sy = y - 330 + 20 * k, scale = 0.75 * (s.k || 1) ** 0.3; c.globalAlpha = Math.min(1, k * 4);
    K.mark(c, x, y, s.r, k, '#e8183a', { w: 3, heads: 3, fill: 1 }); // lattice on the ground
    c.strokeStyle = rgba('#e8183a', 0.35 + 0.4 * k); c.lineWidth = 1.2; c.beginPath(); for (let i = -1; i <= 1; i++) { const d = i * s.r * 0.48; c.moveTo(x - s.r * 0.72, y + d); c.lineTo(x + s.r * 0.72, y + d); c.moveTo(x + d, y - s.r * 0.72); c.lineTo(x + d, y + s.r * 0.72); } c.stroke();
    add(c); for (const o of [-1, 1]) { c.strokeStyle = rgba('#ff5a68', 0.7 * k); c.lineWidth = 1.5; const w = 70 * (1 - k); c.beginPath(); c.moveTo(sx + o * 56 * scale, sy); c.lineTo(x + o * w, y); c.stroke(); } src(c);
    K.sat(c, sx, sy, scale, -0.12 + 0.12 * k, k * k); c.globalAlpha = 1;
  };
  K.lance = (c, l, A) => { // the strike: a solid column, falling plates of light and a split in the floor
    const f = l.t / l.max; add(c); c.globalAlpha = A; LL.S26.beam(c, l.x, l.y - 330, l.x, l.y, 46 * l.k * (0.35 + 0.65 * f), '#e8183a', f); c.fillStyle = rgba('#ffd8d0', 0.8 * f); for (let i = 0; i < 6; i++) { const p = (N(i) + (1 - f) * 2.4) % 1, w = 34 * l.k * (1 - p * 0.4), yy = l.y - 330 * (1 - p); poly(c, [l.x - w, yy - 9, l.x, yy, l.x + w, yy - 9, l.x, yy + 7]); c.fill(); } src(c); c.globalAlpha = Math.min(1, f * 1.6); K.sat(c, l.x, l.y - 330 - 22 * f, 0.75 * l.k ** 0.3, 0, f); c.globalAlpha = 1;
  };
  K.killbox = (c, b) => { // the circle is the real limit; the corners and the hatch say what it is
    const f = Math.min(1, (b.max - b.t) * 5, b.t * 3), q = b.r * 0.72, t = still() ? 0 : G.time; c.save(); c.translate(b.x, b.y); c.globalAlpha = f; c.fillStyle = rgba(b.col, 0.07); c.beginPath(); c.arc(0, 0, b.r, 0, TAU); c.fill(); c.strokeStyle = rgba(b.col, 0.4); c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = b.col; c.lineWidth = 5; const l = 46; c.beginPath(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.moveTo(u * q, v * (q - l)); c.lineTo(u * q, v * q); c.lineTo(u * (q - l), v * q); } c.stroke();
    c.fillStyle = rgba(b.col, 0.5); for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4); for (let j = 0; j < 3; j++) { const d = q - 14 - ((t * 40 + j * 24) % 72); c.globalAlpha = f * (0.3 + 0.7 * (d / q)); poly(c, [d, 0, d + 12, -11, d + 7, 0, d + 12, 11]); c.fill(); } c.restore(); }
    c.globalAlpha = f; c.fillStyle = b.col; const w = q * 2 * (b.t / b.max); c.fillRect(-w / 2, q + 6, w, 4); c.restore(); c.globalAlpha = 1;
  };

  // ---------------- G. standing under an S, SS or SSS Primary: the crest, no spinning rings ----------------
  K.crest = (c, P, g, col, evo, A) => {
    const t = still() ? 0 : G.time, n = g === 'sss' ? 6 : g === 'ss' ? 4 : 2, R = P.r + 32, b = 1 + 0.05 * Math.sin(t * 3); c.save(); c.translate(P.x, P.y); c.rotate(P.face);
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; c.save(); c.rotate(a); c.translate(R * b, 0); c.globalAlpha = 0.85 * A; c.fillStyle = '#0d0b08'; poly(c, [-3, -8, 6, -5, 10, 0, 6, 5, -3, 8, 0, 0]); c.fill(); c.fillStyle = rgba(col, 0.9); poly(c, [-1, -5, 5, -3, 8, 0, 5, 3, -1, 5, 2, 0]); c.fill(); if (evo) { c.fillStyle = '#fff1b8'; c.fillRect(4, -1.2, 5, 2.4); } c.restore(); } c.restore(); c.globalAlpha = 1;
  };
})(window.LL);

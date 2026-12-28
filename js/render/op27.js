// VECTOR WARFARE v2.6.2 — the Operator, seen from above (LL.Render.drawOp / drawHead). Loads after look27.js; called from draw.js drawPlayer.
// Local frame: +x is forward, u = Operator radius. Order: boots, pack, torso, arms, pauldrons, [plating and wounds from draw23.js], weapon, helmet.
// Every class shares the frame and differs in pack, pauldrons and helmet, so it can be told by its outline alone.
(function (LL) {
  const R = LL.Render, G = LL.G, U = LL.U, FX = LL.FX, rgba = FX.rgba, lift = FX.lift;
  const poly = (c, p, u, sy) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i] * u, p[i + 1] * u * (sy || 1)); c.closePath(); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; };
  const INK = '#0d0b09', STEEL = '#3b3832', EDGE = '#8d8577';
  // pauldron outline (right side, mirrored), helmet outline (right half, mirrored)
  const KIT = {
    baseline: { pad: [0.42, 0.62, 0.3, 1.16, -0.3, 1.2, -0.56, 0.78, -0.4, 0.56], head: [0.5, 0, 0.4, 0.3, -0.1, 0.42, -0.42, 0.26, -0.46, 0] },
    deadeye: { pad: [0.5, 0.6, 0.26, 1.0, -0.34, 1.12, -0.5, 0.7, -0.3, 0.52], head: [0.62, 0, 0.36, 0.26, -0.14, 0.36, -0.56, 0.16, -0.62, 0] },
    vulcan: { pad: [0.4, 0.62, 0.42, 1.26, -0.4, 1.34, -0.66, 0.9, -0.46, 0.56], head: [0.42, 0, 0.4, 0.34, -0.06, 0.46, -0.44, 0.34, -0.5, 0] },
    bulwark: { pad: [0.62, 0.56, 0.56, 1.32, -0.46, 1.42, -0.76, 0.86, -0.5, 0.52], head: [0.46, 0, 0.42, 0.4, -0.12, 0.5, -0.5, 0.38, -0.54, 0] },
    spectre: { pad: [0.56, 0.5, 0.02, 0.98, -0.78, 1.24, -0.5, 0.66, -0.3, 0.46], head: [0.7, 0, 0.22, 0.28, -0.24, 0.32, -0.6, 0.12, -0.5, 0] },
    sapper: { pad: [0.38, 0.62, 0.34, 1.18, -0.44, 1.24, -0.62, 0.8, -0.42, 0.56], head: [0.44, 0, 0.44, 0.36, 0, 0.44, -0.4, 0.4, -0.5, 0] }
  };
  R.opPad = op => (KIT[op.id] || KIT.baseline).pad;
  const mirror = p => { const o = p.slice(); for (let i = p.length - 2; i >= 0; i -= 2) if (p[i + 1]) o.push(p[i], -p[i + 1]); return o; };
  for (const k in KIT) KIT[k].full = mirror(KIT[k].head);
  const kit = op => KIT[op.id] || KIT.baseline;
  const box = (c, u, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * u, y * u, w * u, h * u); };
  const PACK = {
    baseline: (c, u, col) => { for (const s of [-1, 1]) { box(c, u, -1.22, s * 0.32 - 0.22, 0.62, 0.44, INK); box(c, u, -1.14, s * 0.32 - 0.15, 0.46, 0.13, EDGE); box(c, u, -1.14, s * 0.32 + 0.02, 0.46, 0.13, STEEL); } box(c, u, -0.96, -0.07, 0.3, 0.14, col); },
    deadeye: (c, u, col) => { c.save(); c.rotate(0.42); box(c, u, -1.42, -0.2, 1.5, 0.4, INK); box(c, u, -1.36, -0.13, 1.36, 0.1, EDGE); box(c, u, -1.36, 0, 1.36, 0.13, STEEL); box(c, u, -1.1, -0.2, 0.12, 0.4, col); box(c, u, -0.5, -0.2, 0.12, 0.4, col); c.restore(); c.strokeStyle = EDGE; c.lineWidth = 1; c.beginPath(); c.moveTo(-0.7 * u, 0.6 * u); c.lineTo(-1.7 * u, 1.0 * u); c.stroke(); box(c, u, -1.76, 0.94, 0.14, 0.14, '#ff4654'); },
    vulcan: (c, u, col) => { for (const s of [-1, 1]) { const y = s * 0.5; c.fillStyle = INK; poly(c, [-1.4, y - 0.26, -1.22, y - 0.42, -0.7, y - 0.42, -0.52, y - 0.26, -0.52, y + 0.26, -0.7, y + 0.42, -1.22, y + 0.42, -1.4, y + 0.26], u); c.fill(); c.fillStyle = '#6a5a34'; poly(c, [-1.3, y - 0.22, -1.18, y - 0.32, -0.74, y - 0.32, -0.62, y - 0.22, -0.62, y + 0.1, -1.3, y + 0.1], u); c.fill(); for (let i = 0; i < 4; i++) box(c, u, -1.24 + i * 0.16, y - 0.3, 0.06, 0.58, '#d8a24a'); for (let i = 0; i < 5; i++) box(c, u, -0.48 + i * 0.19, s * (0.84 + 0.06 * Math.sin(i)), 0.1, 0.16 * s, '#d8a24a'); } box(c, u, -1.06, -0.06, 0.5, 0.12, col); },
    bulwark: (c, u, col) => { c.fillStyle = INK; poly(c, [-1.34, -0.7, -0.6, -0.86, -0.6, 0.86, -1.34, 0.7], u); c.fill(); c.fillStyle = STEEL; poly(c, [-1.24, -0.6, -0.68, -0.74, -0.68, 0.74, -1.24, 0.6], u); c.fill(); for (let i = 0; i < 4; i++) box(c, u, -1.14, -0.5 + i * 0.29, 0.38, 0.12, INK); box(c, u, -1.24, -0.6, 0.07, 1.2, col); },
    spectre: (c, u, col) => { const f = 0.06 * Math.sin(G.time * 7); for (const s of [-1, 1]) { c.fillStyle = INK; poly(c, [-0.4, s * 0.3, -1.1, s * 0.62, -1.86, s * (1.0 + f), -1.34, s * 0.34, -0.7, s * 0.08], u); c.fill(); c.fillStyle = '#39424a'; poly(c, [-0.5, s * 0.32, -1.08, s * 0.56, -1.66, s * (0.88 + f), -1.24, s * 0.4], u); c.fill(); c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-0.6 * u, s * 0.34 * u); c.lineTo(-1.7 * u, s * (0.9 + f) * u); c.stroke(); } },
    sapper: (c, u, col) => { c.fillStyle = INK; c.fillRect(-1.36 * u, -0.62 * u, 0.8 * u, 1.24 * u); box(c, u, -1.28, -0.54, 0.64, 1.08, '#5a5230'); for (let i = 0; i < 3; i++) { box(c, u, -1.22, -0.46 + i * 0.34, 0.5, 0.24, '#2a2616'); box(c, u, -0.84, -0.42 + i * 0.34, 0.1, 0.16, (G.time * 3 | 0) % 3 === i ? '#ff6a4a' : '#6a2a1a'); } box(c, u, -1.28, -0.02, 0.64, 0.05, col); }
  };
  R.drawOp = (c, P, op, body, mv) => {
    const u = P.r, k = kit(op), hex = body[0] === '#' && body.length === 7 ? body : '#ffffff', moving = !!(mv.x || mv.y), w = moving ? Math.sin(G.time * 15) : 0, base = '#16120d';
    // boots: they follow the way you walk, not the way you aim
    c.save(); c.rotate((moving ? Math.atan2(mv.y, mv.x) : P.face) - P.face); for (const s of [-1, 1]) { const x = w * s * 0.42 - 0.12; c.fillStyle = INK; poly(c, [x - 0.36, s * 0.42 - 0.24, x + 0.36, s * 0.42 - 0.24, x + 0.52, s * 0.42, x + 0.36, s * 0.42 + 0.24, x - 0.36, s * 0.42 + 0.24], u); c.fill(); box(c, u, x + 0.1, s * 0.42 - 0.15, 0.28, 0.3, '#5c564a'); } c.restore();
    (PACK[op.id] || PACK.baseline)(c, u, op.color);
    // torso: chest plate, spine and belly in three tones
    const T = [0.62, -0.42, 0.34, -0.8, -0.5, -0.82, -0.74, -0.4, -0.74, 0.4, -0.5, 0.82, 0.34, 0.8, 0.62, 0.42]; c.fillStyle = base; poly(c, T.map(v => v * 1.14), u); c.fill(); c.fillStyle = shade(hex, 0.62); poly(c, T, u); c.fill(); c.fillStyle = shade(hex, 0.86); poly(c, [0.62, -0.42, 0.34, -0.8, -0.5, -0.82, -0.74, -0.4, -0.3, -0.12, 0.62, -0.12], u); c.fill();
    c.strokeStyle = 'rgba(12,10,8,0.7)'; c.lineWidth = 1; c.beginPath(); for (const y of [-0.46, 0.46]) { c.moveTo(-0.62 * u, y * u); c.lineTo(0.2 * u, y * 1.1 * u); } c.moveTo(-0.3 * u, -0.8 * u); c.lineTo(-0.3 * u, 0.8 * u); c.stroke();
    // arms run forward to the weapon
    for (const s of [-1, 1]) { const ex = 0.62, ey = s * 0.92, hx = s > 0 ? 0.92 : 1.32, hy = s * 0.26; c.lineJoin = 'miter'; for (const [lw, col] of [[0.46, INK], [0.3, '#4a453a']]) { c.strokeStyle = col; c.lineWidth = lw * u; c.beginPath(); c.moveTo(0, s * 0.86 * u); c.lineTo(ex * u, ey * u); c.lineTo(hx * u, hy * u); c.stroke(); } box(c, u, hx - 0.14, hy - 0.16, 0.3, 0.32, '#1c1913'); box(c, u, ex - 0.12, ey - 0.12, 0.24, 0.24, shade(hex, 0.7)); }
    // pauldrons: dark rim, plate, lit bevel, rivets, class stripe
    for (const s of [-1, 1]) { const p = k.pad; c.save(); c.scale(1, s); c.fillStyle = INK; poly(c, p.map((v, i) => i % 2 ? 0.88 + (v - 0.88) * 1.2 : -0.05 + (v + 0.05) * 1.16), u); c.fill(); c.fillStyle = shade(hex, s < 0 ? 1 : 0.78); poly(c, p, u); c.fill(); c.fillStyle = s < 0 ? lift(hex, 0.45) : shade(hex, 0.95); const m = i => [(p[i] * 0.8 - 0.01), (0.88 + (p[i + 1] - 0.88) * 0.76)], a = m(2), b = m(4); poly(c, [p[2], p[3], p[4], p[5], b[0], b[1], a[0], a[1]], u); c.fill(); c.strokeStyle = 'rgba(12,10,8,0.75)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-0.44 * u, 0.8 * u); c.lineTo(0.3 * u, 0.76 * u); c.moveTo(-0.08 * u, 0.79 * u); c.lineTo(-0.1 * u, 0.6 * u); c.stroke(); c.restore(); }
  };
  R.drawHead = (c, P, op, body, dark) => {
    const u = P.r, k = kit(op), hex = body[0] === '#' && body.length === 7 ? body : '#ffffff', f = k.full, vis = dark ? '#586064' : op.id === 'spectre' ? '#7fe0c0' : op.id === 'bulwark' ? '#ff8a4a' : '#ffe9b0';
    c.save(); c.translate(-0.08 * u, 0); c.fillStyle = INK; poly(c, f.map(v => v * 1.24), u); c.fill(); c.fillStyle = shade(hex, 0.8); poly(c, f, u); c.fill(); c.save(); poly(c, f, u); c.clip(); c.fillStyle = lift(hex, 0.35); c.fillRect(-u, -u, u * 2, u * 0.86); c.fillStyle = shade(hex, 0.55); c.fillRect(-0.62 * u, -0.07 * u, u * 0.9, u * 0.14); c.fillStyle = INK; c.fillRect(0.1 * u, -u, 0.26 * u, u * 2); c.fillStyle = vis; c.fillRect(0.17 * u, -0.3 * u, 0.13 * u, 0.6 * u); c.fillStyle = '#ffffff'; c.fillRect(0.17 * u, -0.26 * u, 0.13 * u, 0.2 * u); c.restore();
    if (op.id === 'deadeye') { box(c, u, 0.18, -0.56, 0.42, 0.2, INK); box(c, u, 0.5, -0.52, 0.1, 0.12, '#9ab8f0'); } else if (op.id === 'sapper') { for (const s of [-1, 1]) box(c, u, 0.02, s * 0.48 - 0.08, 0.3, 0.16, '#d8a24a'); } else if (op.id === 'vulcan') box(c, u, -0.5, -0.05, 0.5, 0.1, '#d8a24a');
    c.restore(); if (!dark) { c.globalCompositeOperation = 'lighter'; FX.drawGlow(c, vis, 0.2 * u, 0, 0.7 * u); c.globalCompositeOperation = 'source-over'; }
  };
})(window.LL);

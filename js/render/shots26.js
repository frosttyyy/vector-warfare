// VECTOR WARFARE v2.6.1 — rounds in flight, beams, blade sweeps and gravity wells (LL.S26). Loads after draw26.js. Looks only.
// Every round is a painted tracer (one cached sprite per color) and, where the real thing would have one, a solid body on top:
// darts, sabots, shells, missiles, saws, ice. A hostile round is always red with a dark rim and is as big as its hit area.
(function (LL) {
  const U = LL.U, G = LL.G, FX = LL.FX, TAU = U.TAU, S = LL.S26 = {}, lift = FX.lift, rgba = FX.rgba;
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };
  const poly = (c, p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.closePath(); };
  const flick = (n, r) => { const x = Math.sin((Math.floor(G.time * (r || 30)) + n) * 12.9898) * 43758.5453; return x - Math.floor(x); };

  // ---------------- tracer: head at the right end, tapering to nothing ----------------
  const tracer = hex => FX.sprite('trace', hex, 160, 32, g => {
    for (const [h, a, c, from] of [[14, 0.3, hex, 0], [8, 0.62, hex, 14], [4, 0.95, lift(hex, 0.45), 40], [2, 1, '#ffffff', 78]]) { const k = g.createLinearGradient(from, 0, 150, 0); k.addColorStop(0, rgba(c, 0)); k.addColorStop(0.7, rgba(c, a * 0.6)); k.addColorStop(1, rgba(c, a)); g.fillStyle = k; poly(g, [from, 16, 132, 16 - h, 148, 16 - h * 0.62, 158, 16, 148, 16 + h * 0.62, 132, 16 + h]); g.fill(); }
  });
  const steel = (c, L, h, p, tint) => { c.fillStyle = '#0d0c0f'; poly(c, p); c.fill(); c.fillStyle = tint; c.fillRect(-L, -h * 0.62, L * 1.7, h * 0.5); }; // dark body, lit along the top
  const BODY = {
    dart: (c, s, r) => { steel(c, r * 1.6, r * 0.6, [r * 3.4, 0, r, -r * 0.7, -r * 2.4, -r * 0.7, -r * 3, -r * 1.5, -r * 2.6, 0, -r * 3, r * 1.5, -r * 2.4, r * 0.7, r, r * 0.7], '#e6eaf2'); },
    slug: (c, s, r) => { steel(c, r * 1.8, r, [r * 3, 0, r * 1.6, -r, -r * 2.2, -r, -r * 2.2, r, r * 1.6, r], lift(s.color, 0.55)); c.fillStyle = s.color; c.fillRect(-r * 1.2, -r, r * 0.6, r * 2); },
    sabot: (c, s, r) => { steel(c, r * 2.4, r * 0.5, [r * 5, 0, r * 2, -r * 0.55, -r * 3, -r * 0.55, -r * 4, -r * 1.7, -r * 3.4, 0, -r * 4, r * 1.7, -r * 3, r * 0.55, r * 2, r * 0.55], '#fff0cc'); },
    shell: (c, s, r) => { c.fillStyle = '#1b130a'; poly(c, [r * 2.6, 0, r * 1.2, -r, -r * 2, -r, -r * 2, r, r * 1.2, r]); c.fill(); c.fillStyle = '#d8a24a'; c.fillRect(-r * 1.9, -r * 0.8, r * 2.5, r * 1.6); c.fillStyle = '#fff0c0'; c.fillRect(-r * 1.9, -r * 0.7, r * 3, r * 0.45); c.fillStyle = '#7a3a12'; c.fillRect(r * 0.6, -r * 0.8, r * 0.5, r * 1.6); },
    scrap: (c, s, r) => { c.rotate(s.x * 0.05); c.fillStyle = '#1a100a'; poly(c, [-r * 1.4, -r, r * 0.8, -r * 1.3, r * 1.5, r * 0.4, -r * 0.4, r * 1.3]); c.fill(); c.fillStyle = '#ffb06a'; poly(c, [-r, -r * 0.6, r * 0.6, -r, r * 0.7, -r * 0.2, -r * 0.6, 0]); c.fill(); },
    missile: (c, s, r) => {
      const L = Math.max(9, r * 2.6), h = Math.max(2.6, r * 0.75); c.fillStyle = '#17140f'; poly(c, [-L, -h * 2.1, -L * 0.45, -h, -L * 0.45, h, -L, h * 2.1, -L * 0.8, 0]); c.fill(); c.fillStyle = '#b9b2a4'; c.fillRect(-L * 0.85, -h, L * 1.45, h * 2); c.fillStyle = '#f4eee0'; c.fillRect(-L * 0.85, -h, L * 1.45, h * 0.7); c.fillStyle = '#4c463c'; c.fillRect(-L * 0.85, h * 0.4, L * 1.45, h * 0.6);
      c.fillStyle = s.color; c.fillRect(-L * 0.1, -h, L * 0.16, h * 2); c.fillStyle = '#c8331e'; poly(c, [L * 0.6, -h, L * 1.15, 0, L * 0.6, h]); c.fill();
    },
    can: (c, s, r) => { c.rotate(G.time * 9 + s.y * 0.1); c.fillStyle = '#17110b'; c.fillRect(-r * 1.4, -r, r * 2.8, r * 2); c.fillStyle = '#5a4a34'; c.fillRect(-r * 1.2, -r * 0.8, r * 2.4, r * 0.7); c.fillStyle = '#ff7a2a'; c.fillRect(-r * 0.3, -r, r * 0.6, r * 2); }
  };
  // t: trail length in seconds of flight, w: width in radii, b: body, plus extras
  const KIND = {
    bolt: { t: 0.034, w: 5.4 }, prism: { t: 0.06, w: 5 }, mini: { t: 0.045, w: 5, b: 'dart' }, needle: { t: 0.05, w: 5, b: 'dart' }, pellet: { t: 0.034, w: 4.4, b: 'slug' }, gauss: { t: 0.05, w: 6, b: 'dart', coil: 1 }, sabot: { t: 0.075, w: 5, b: 'sabot', bow: 1 },
    slug: { t: 0.075, w: 6, b: 'slug', bow: 1 }, lance: { t: 0.085, w: 6.4, bow: 1 }, rail: { t: 0.1, w: 5.4, bow: 1, coil: 1 }, stream: { t: 0.045, w: 6.5, heat: 1 }, heavy: { t: 0.055, w: 5, b: 'shell' }, missile: { t: 0.02, w: 3, b: 'missile', jet: 1 }, flak: { t: 0.034, w: 5.4, b: 'scrap', heat: 1 }, bomblet: { t: 0.05, w: 4, b: 'can' }
  };
  S.saw = (c, x, y, r, a, col) => {
    c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#0f0e11'; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; c[i ? 'lineTo' : 'moveTo'](Math.cos(q) * (r + 2), Math.sin(q) * (r + 2)); c.lineTo(Math.cos(q + 0.42) * (r - 3), Math.sin(q + 0.42) * (r - 3)); } c.closePath(); c.fill();
    c.fillStyle = '#aeb0b8'; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; c[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r); c.lineTo(Math.cos(q + 0.42) * (r - 4), Math.sin(q + 0.42) * (r - 4)); } c.closePath(); c.fill(); c.fillStyle = '#e9eaf0'; poly(c, [-r * 0.7, -r * 0.1, r * 0.1, -r * 0.7, r * 0.3, -r * 0.45, -r * 0.45, r * 0.25]); c.fill();
    c.fillStyle = '#26242a'; poly(c, [r * 0.42, 0, r * 0.21, r * 0.36, -r * 0.21, r * 0.36, -r * 0.42, 0, -r * 0.21, -r * 0.36, r * 0.21, -r * 0.36]); c.fill(); c.fillStyle = col; c.fillRect(-1.6, -1.6, 3.2, 3.2); c.restore();
  };
  const own = {
    disc: (c, s) => { // a saw: motion blur first, teeth on top, sparks thrown back
      const r = s.r + 4, a = s.spin = (s.spin || 0) + 0.5, v = Math.atan2(s.vy, s.vx); add(c); c.save(); c.translate(s.x, s.y); c.rotate(v); c.drawImage(tracer(s.color), -r * 4.2, -r * 0.9, r * 4.6, r * 1.8); c.rotate(a - v); c.globalAlpha *= 0.55; for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.strokeStyle = rgba(lift(s.color, 0.4), 0.5); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r + 1.5, 0, 1.2); c.stroke(); } c.restore(); src(c);
      S.saw(c, s.x, s.y, r, a, s.color);
    },
    shard: (c, s) => { // ice: three facets and a frost trail
      const a = Math.atan2(s.vy, s.vx); c.save(); c.translate(s.x, s.y); c.rotate(a); add(c); c.drawImage(tracer('#9fd8e8'), -34, -6, 42, 12); src(c); c.fillStyle = '#7fb4c8'; poly(c, [12, 0, 2, 4.5, -10, 1.5, -6, 0]); c.fill(); c.fillStyle = '#eefaff'; poly(c, [12, 0, 1, -4.5, -10, -1.5, -6, 0]); c.fill(); c.fillStyle = '#c4e8f4'; poly(c, [12, 0, 1, -1.4, -8, 0, 1, 1.4]); c.fill(); c.restore();
    },
    crescent: (c, s) => { // a blade of plasma: thick in the middle, points at both ends
      const a = Math.atan2(s.vy, s.vx), r = s.r; c.save(); c.translate(s.x, s.y); c.rotate(a + (s.ret ? G.time * 14 : 0)); add(c);
      for (const [th, col, al] of [[0.95, s.color, 0.3], [0.6, s.color, 0.6], [0.26, '#ffffff', 0.95]]) { c.fillStyle = rgba(col, al); c.beginPath(); c.arc(-r * 0.5, 0, r, -1.25, 1.25); c.quadraticCurveTo(-r * 0.5 + r * (1 - th) * 1.1, 0, -r * 0.5 + Math.cos(-1.25) * r, Math.sin(-1.25) * r); c.fill(); }
      if (!s.ret) for (let i = 0; i < 4; i++) { const y = (flick(i * 7 + 1, 24) - 0.5) * r * 1.5; c.strokeStyle = rgba(s.color, 0.4); c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, y); c.lineTo(-r * (0.9 + flick(i, 24)), y); c.stroke(); }
      c.restore(); FX.drawGlow(c, s.color, s.x, s.y, r * 1.2); src(c);
    },
    flakshell: (c, s) => { const r = s.r + 2; c.save(); c.translate(s.x, s.y); add(c); c.rotate(Math.atan2(s.vy, s.vx)); c.drawImage(tracer('#ff7a2a'), -r * 6, -r * 1.3, r * 6.6, r * 2.6); src(c); c.rotate(G.time * 12); c.fillStyle = '#140d08'; poly(c, [r, r * 0.42, r * 0.42, r, -r * 0.42, r, -r, r * 0.42, -r, -r * 0.42, -r * 0.42, -r, r * 0.42, -r, r, -r * 0.42]); c.fill(); c.fillStyle = '#6a4a2a'; poly(c, [-r * 0.7, -r * 0.3, -r * 0.3, -r * 0.7, r * 0.3, -r * 0.7, r * 0.1, -r * 0.2]); c.fill(); c.fillStyle = flick(3, 20) > 0.5 ? '#ffe0a0' : '#ff7a2a'; c.fillRect(-r * 0.3, -r * 0.3, r * 0.6, r * 0.6); c.restore(); },
    siege: (c, s) => { const a = Math.atan2(s.vy, s.vx); c.save(); c.translate(s.x, s.y); c.rotate(a); add(c); const f = 0.8 + flick(1, 40) * 0.5; c.drawImage(tracer('#ff7a2a'), -14 - 70 * f, -13, 74 * f, 26); src(c); c.fillStyle = '#16120d'; poly(c, [-18, -11, -8, -6, -8, 6, -18, 11, -14, 0]); c.fill(); c.fillStyle = '#4a3a22'; c.fillRect(-13, -6, 22, 12); c.fillStyle = '#8a7248'; c.fillRect(-13, -6, 22, 4); c.fillStyle = '#d3b25f'; c.fillRect(-2, -6, 3, 12); c.fillStyle = '#e0582a'; poly(c, [9, -6, 18, 0, 9, 6]); c.fill(); c.fillStyle = '#ffc08a'; poly(c, [9, -6, 18, 0, 9, -1]); c.fill(); c.restore(); }
  };

  S.own = own; S.tracer = tracer; // look27.js adds the Null Meridian lance
  S.shots = c => {
    const A = FX.vfx(), list = []; c.globalAlpha = A;
    for (const s of G.shots) { if (!G.vis(s.x, s.y, 90)) continue; const f = s.src === 'nullmeridian' ? own.nullance : own[s.kind] || (s.siege && own.siege); if (f) { c.globalAlpha = A; f(c, s); } else list.push(s); }
    // trails for everyone, then bodies: two passes, so the blend mode changes twice and not per round
    add(c); c.globalAlpha = A;
    for (const s of list) {
      const K = KIND[s.kind] || KIND.bolt, v = Math.hypot(s.vx, s.vy) || 1, L = Math.max(24, v * K.t), w = s.r * K.w * (s.crit ? 1.25 : 1), T = tracer(s.color), cx = s.vx / v, cy = s.vy / v; c.save(); c.transform(cx, cy, -cy, cx, s.x, s.y);
      if (s.evo) { c.globalAlpha = A * 0.45; c.drawImage(T, -L * 1.7, -w * 0.95, L * 1.7 + w * 0.5, w * 1.9); c.globalAlpha = A; }
      if (K.jet) { const f = 0.7 + flick(s.x | 0, 40) * 0.6, h = Math.max(5, s.r * 2.2); c.drawImage(tracer('#ffb45a'), -10 - 30 * f, -h, 34 * f, h * 2); FX.drawGlow(c, '#ff8a3a', -12, 0, 13); } else c.drawImage(T, -L, -w / 2, L + w * 0.35, w);
      if (K.coil) { c.strokeStyle = rgba(lift(s.color, 0.3), 0.6); c.lineWidth = 1.2; c.beginPath(); for (let i = 1; i < 4; i++) { const x = -((G.time * 260 + i * 17 + (s.x | 0)) % 51) - 6, q = s.r * (1.9 - i * 0.3); c.moveTo(x, -q); c.lineTo(x + 3, 0); c.lineTo(x, q); } c.stroke(); }
      if (K.bow) { const q = s.r; c.strokeStyle = rgba(lift(s.color, 0.35), 0.55); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-q * 3.4, -q * 3.2); c.lineTo(q * 3.6, 0); c.lineTo(-q * 3.4, q * 3.2); c.stroke(); } // bow shock
      if (K.heat) { c.strokeStyle = 'rgba(255,190,110,0.55)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 5; i++) c[i ? 'lineTo' : 'moveTo'](-i * L * 0.22, Math.sin(G.time * 50 + i * 1.9 + s.x) * s.r * 0.9); c.stroke(); }
      c.restore();
    }
    src(c); c.globalAlpha = Math.min(1, A + 0.25);
    for (const s of list) { const K = KIND[s.kind]; if (!K || !K.b) continue; const v = Math.hypot(s.vx, s.vy) || 1; c.save(); c.transform(s.vx / v, s.vy / v, -s.vy / v, s.vx / v, s.x, s.y); BODY[K.b](c, s, Math.max(2, s.r)); c.restore(); }
    c.globalAlpha = 1;
  };

  // ---------------- hostile rounds: never dimmed by the effects setting ----------------
  const RED = '#ff4654';
  const orb = () => FX.sprite('foe', RED, 48, 48, g => { // radius 16 in a 48 px sprite
    const P = (r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16; g[i ? 'lineTo' : 'moveTo'](24 + Math.cos(a) * r, 24 + Math.sin(a) * r); } g.closePath(); g.fill(); };
    P(20, 'rgba(8,2,4,0.85)'); P(17, '#ff4654'); P(13, '#5a0a16'); P(9, '#ff8a6a'); P(5.5, '#fff2e6'); g.fillStyle = 'rgba(255,255,255,0.35)'; poly(g, [11, 18, 18, 9, 30, 9, 16, 22]); g.fill();
  });
  S.hostile = c => {
    if (!G.eshots.length) return; add(c); const T = tracer(RED), O = orb();
    for (const b of G.eshots) { if (!G.vis(b.x, b.y, 40)) continue; const v = Math.hypot(b.vx, b.vy) || 1, L = b.rail ? v * 0.05 : Math.min(46, 14 + v * 0.07), w = b.r * (b.rail ? 2.6 : 2.9), q = b.r * 3.4; FX.drawGlow(c, RED, b.x, b.y, q); c.save(); c.transform(b.vx / v, b.vy / v, -b.vy / v, b.vx / v, b.x, b.y); c.drawImage(T, -L - b.r, -w / 2, L + b.r * 1.2, w); c.restore(); }
    src(c);
    for (const b of G.eshots) { if (!G.vis(b.x, b.y, 40)) continue; if (b.rail) { const v = Math.hypot(b.vx, b.vy) || 1; c.save(); c.transform(b.vx / v, b.vy / v, -b.vy / v, b.vx / v, b.x, b.y); c.fillStyle = '#12040a'; poly(c, [b.r * 3, 0, -b.r * 2, -b.r * 1.2, -b.r * 1.2, 0, -b.r * 2, b.r * 1.2]); c.fill(); c.fillStyle = '#ffe2d8'; poly(c, [b.r * 2.4, 0, -b.r, -b.r * 0.6, -b.r * 0.6, 0, -b.r, b.r * 0.6]); c.fill(); c.restore(); continue; } const q = b.r * 1.5; c.drawImage(O, b.x - q, b.y - q, q * 2, q * 2); }
  };

  // ---------------- beams: haze, body, white core, and energy running along it ----------------
  S.beam = (c, x1, y1, x2, y2, w, col, k) => {
    const a = c.globalAlpha, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, p = 0.9 + 0.1 * Math.sin(G.time * 55); c.save(); c.transform(dx / len, dy / len, -dy / len, dx / len, x1, y1); c.lineCap = 'butt';
    for (const [m, q, al] of [[3.4, col, 0.13], [2, col, 0.26], [1, col, 0.75], [0.62, lift(col, 0.45), 0.8]]) { const h = w * m * p * (0.55 + 0.45 * k) / 2; c.fillStyle = rgba(q, al * k); poly(c, [0, -h * 0.6, Math.min(26, len * 0.2), -h, len - Math.min(18, len * 0.1), -h, len, 0, len - Math.min(18, len * 0.1), h, Math.min(26, len * 0.2), h, 0, h * 0.6]); c.fill(); }
    c.fillStyle = rgba('#ffffff', 0.95 * k); c.fillRect(0, -Math.max(0.8, w * 0.16), len, Math.max(1.6, w * 0.32));
    c.strokeStyle = rgba(lift(col, 0.55), 0.8 * k); c.lineWidth = Math.max(1, w * 0.12); const st = Math.max(16, len / 26); for (const f of [0, Math.PI]) { c.beginPath(); for (let x = 0, i = 0; x <= len; x += st, i++) c[i ? 'lineTo' : 'moveTo'](x, Math.sin(x * 0.05 - G.time * 34 + f) * w * 0.62); c.stroke(); }
    c.restore(); c.globalAlpha = a * k; const z = Math.max(16, w * 2.4); c.save(); c.translate(x2, y2); c.rotate(flick(2, 20) * 6); c.drawImage(FX.flare(col), -z, -z, z * 2, z * 2); c.restore(); FX.drawGlow(c, col, x1, y1, z * 0.8); c.globalAlpha = a;
  };

  // ---------------- a blade sweep: the cut is thin where it began and full at the edge ----------------
  S.sweep = (c, s, a0, a1, dir) => {
    const R = s.R, W = s.width || 30, n = 16, at = (k, r) => { const a = dir > 0 ? U.lerp(a0, a1, k) : U.lerp(a1, a0, k); return [s.x + Math.cos(a) * r, s.y + Math.sin(a) * r]; }, span = a1 - a0; if (span < 0.02) return;
    if (c.createConicGradient) { const g = c.createConicGradient(a0, s.x, s.y), e = Math.min(0.999, span / TAU); g.addColorStop(0, rgba(s.col, dir > 0 ? 0 : 0.26)); g.addColorStop(e, rgba(s.col, dir > 0 ? 0.26 : 0)); g.addColorStop(Math.min(1, e + 0.001), rgba(s.col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(s.x, s.y); c.arc(s.x, s.y, R, a0, a1); c.closePath(); c.fill(); }
    for (const [th, al, col] of [[1.25, 0.24, s.col], [0.8, 0.5, s.col], [0.3, 1, '#ffffff']]) { c.fillStyle = rgba(col, al); c.beginPath(); for (let i = 0; i <= n; i++) { const p = at(i / n, R); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } const tip = at(1.02, R - W * th * 0.45); c.lineTo(tip[0], tip[1]); for (let i = n; i >= 0; i--) { const p = at(i / n, R - W * th * Math.pow(i / n, 1.6)); c.lineTo(p[0], p[1]); } c.closePath(); c.fill(); }
    c.lineWidth = 1.4; c.strokeStyle = rgba(lift(s.col, 0.4), 0.45); c.beginPath(); for (let i = 0; i < 6; i++) { const r = R * (0.42 + 0.5 * flick(i * 5 + 2, 14)), k0 = 0.35 + 0.4 * flick(i * 3 + 1, 14); for (let j = 0; j <= 6; j++) { const p = at(U.lerp(k0, 0.98, j / 6), r); c[j ? 'lineTo' : 'moveTo'](p[0], p[1]); } } c.stroke(); // air torn along with it
    const h = at(1, R), b = at(1, R * 0.24), q = at(0.94, R * 0.5); c.fillStyle = rgba(s.col, 0.55); c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(h[0], h[1]); c.lineTo(q[0], q[1]); c.closePath(); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(h[0], h[1]); c.stroke();
    FX.drawGlow(c, s.col, h[0], h[1], 34);
  };

  // ---------------- gravity: matter dragged round and in, painted once and turned ----------------
  const SWIRL = (g, hex, r) => { g.lineCap = 'butt'; for (let i = 0; i < 210; i++) { let q = 30 + Math.pow(r(), 0.8) * 94, a = r() * TAU; const l = 0.25 + r() * 1.1, n = 9, in_ = q * (0.1 + r() * 0.16); g.lineWidth = 0.5 + r() * 2.2; g.strokeStyle = rgba(r() > 0.75 ? lift(hex, 0.6) : hex, (0.12 + r() * 0.5) * (1 - q / 132)); g.beginPath(); for (let j = 0; j <= n; j++) { const b = a + l * j / n, w = q - in_ * j / n; g[j ? 'lineTo' : 'moveTo'](128 + Math.cos(b) * w, 128 + Math.sin(b) * w); } g.stroke(); } };
  S.swirl = (c, x, y, R, rot, hex, A, evo) => {
    const T = FX.sprite('swirl', hex, 256, 256, SWIRL), H = FX.sprite('swirl', lift(hex, 0.5), 256, 256, SWIRL), put = (img, r, a, al, sq, tilt) => { c.save(); c.translate(x, y); if (sq) { c.rotate(tilt); c.scale(1, sq); } c.rotate(a); c.globalAlpha = Math.min(1, A * al); c.drawImage(img, -r, -r, r * 2, r * 2); c.restore(); };
    put(T, R, rot, 1); if (R > 60) put(H, R * 0.5, rot * 2.6, 0.9); if (evo || R > 60) put(H, R * 0.66, rot * 2.1, evo ? 1 : 0.8, 0.34, evo ? 0.5 : -0.4); if (evo) put(T, R * 0.8, rot * 1.7 + 2, 0.7);
    const f = 1 - (G.time * 0.8) % 1, q = R * (0.35 + 0.65 * f); c.globalAlpha = A * 0.4 * (1 - f) * 2; c.drawImage(FX.wave(hex), x - q, y - q, q * 2, q * 2); c.globalAlpha = A;
  };
})(window.LL);

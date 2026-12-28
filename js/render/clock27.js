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
  // a hand along +x, 256 long from the pivot at x = 40. Three different tools, not one hand in three sizes.
  const hand = kind => FX.sprite('hand27' + kind, GOLD, 304, 80, g => {
    g.translate(40, 40); const steel = (p, a, b) => { const k = g.createLinearGradient(0, -20, 0, 20); k.addColorStop(0, a); k.addColorStop(0.5, a); k.addColorStop(0.501, b); k.addColorStop(1, b); g.fillStyle = k; g.strokeStyle = '#1a1206'; g.lineWidth = 3; poly(g, p); g.stroke(); g.fill(); };
    if (kind === 's') { steel([-34, -7, -12, -5, -8, -2.2, 236, -1.4, 256, 0, 236, 1.4, -8, 2.2, -12, 5, -34, 7], '#fffbe4', '#f0a83c'); g.fillStyle = '#e8404f'; g.fillRect(150, -1.6, 62, 3.2); }
    else if (kind === 'm') { steel([-18, -5, 20, -4, 60, -9, 176, -13, 196, -22, 256, 0, 196, 22, 176, 13, 60, 9, 20, 4, -18, 5], '#fff0b8', '#c88a26'); g.fillStyle = '#2a1c08'; poly(g, [72, 0, 92, -4, 168, -6, 178, 0, 168, 6, 92, 4]); g.fill(); g.fillStyle = '#fff'; poly(g, [196, -22, 256, 0, 202, -6]); g.fill(); }
    else { steel([-22, -10, 14, -8, 40, -15, 128, -16, 150, -34, 206, -30, 256, 0, 206, 30, 150, 34, 128, 16, 40, 15, 14, 8, -22, 10], '#ffe08a', '#a8661a'); g.fillStyle = '#241606'; poly(g, [150, 0, 176, -18, 204, 0, 176, 18]); g.fill(); g.fillStyle = '#fff6d0'; poly(g, [164, 0, 176, -8, 190, 0, 176, 8]); g.fill(); g.fillStyle = '#5a3a10'; for (const x of [44, 64, 84, 104]) g.fillRect(x, -10, 8, 20); }
  });
  // the edge of a hand's swing: a hot front that cools behind it
  const swing = (c, x, y, R, a0, a1, w, A) => {
    const d = a1 - a0, n = Math.max(2, Math.ceil(Math.abs(d) / 0.09)); if (Math.abs(d) < 0.02) return;
    for (let i = 0; i < n; i++) { const p = (i + 1) / n, ri = R * (0.42 - 0.12 * i / n), r0 = R * (0.42 - 0.12 * p), b0 = a0 + d * i / n, b1 = a0 + d * (i + 1) / n; c.fillStyle = rgba(p > 0.85 ? '#ffd84a' : p > 0.5 ? '#ffae2a' : '#d8701a', A * p * p * 0.6); c.beginPath(); c.arc(x, y, R, b0, b1, d < 0); c.lineTo(x + Math.cos(b1) * r0, y + Math.sin(b1) * r0); c.lineTo(x + Math.cos(b0) * ri, y + Math.sin(b0) * ri); c.closePath(); c.fill(); }
    c.strokeStyle = rgba('#fff2c0', A * 0.85); c.lineWidth = w; c.beginPath(); c.arc(x, y, R, a0 + d * 0.35, a1, d < 0); c.stroke();
  };
  const put = (c, kind, x, y, a, L, sc) => { const im = hand(kind), k = L / 256; c.save(); c.translate(x, y); c.rotate(a); c.drawImage(im, -40 * k, -40 * (sc || 1), 304 * k, 80 * (sc || 1)); c.restore(); };

  // ---------------- on the ground ----------------
  const dialAt = (c, d, V) => {
    const im = D.dial(), wind = d.t < 0 ? 1 + d.t / LL.T27.N.wind : 1, p = U.clamp(d.t / d.T, 0, 1), end = d.T - d.t; if (d.t < -LL.T27.N.wind) return;
    const r = d.r * (d.t < 0 ? 0.55 + 0.45 * wind : 1), a = d.t < 0 ? wind * 0.6 : end < 0.35 ? 1 : 0.82 + 0.12 * Math.sin(d.t * TAU);
    c.globalAlpha = 0.5 * wind; c.fillStyle = '#0c0803'; c.beginPath(); c.arc(d.x, d.y, r * 0.95, 0, TAU); c.fill();
    add(c); c.globalAlpha = a * (0.55 + 0.45 * V); c.drawImage(im, d.x - r * 1.05, d.y - r * 1.05, r * 2.1, r * 2.1);
    if (d.hot > 0) { c.globalAlpha = d.hot * V; FX.drawGlow(c, '#ffb02a', d.x, d.y, r * 1.1); c.drawImage(im, d.x - r * 1.05, d.y - r * 1.05, r * 2.1, r * 2.1); }
    // the wedge of time already spent fills towards twelve
    if (d.t > 0) { c.globalAlpha = 0.16 * V + 0.06; c.fillStyle = '#ffb83a'; c.beginPath(); c.moveTo(d.x, d.y); c.arc(d.x, d.y, r * 0.62, UP, UP + p * TAU); c.closePath(); c.fill(); }
    src(c); c.globalAlpha = 1;
    const spin = d.t < 0 ? wind * 5 : 0, tick = Math.floor(d.t * 4) + U.clamp((d.t * 4 % 1) * 4, 0, 1);
    put(c, 'h', d.x, d.y, UP + (d.t < 0 ? -spin : p * TAU / 12 - TAU / 12), r * 0.44, 0.5); put(c, 'm', d.x, d.y, UP + (d.t < 0 ? spin * 2 : p * TAU), r * 0.66, 0.42); if (d.t > 0) put(c, 's', d.x, d.y, UP + tick * TAU / 24, r * 0.8, 0.4);
    c.fillStyle = '#fff6d0'; c.fillRect(d.x - 3, d.y - 3, 6, 6);
  };
  // where the hour hand came down: a trench in its outline, still hot along the middle
  const scar = (c, o, V) => {
    const k = 1 - o.t / o.T, N = i => { const v = Math.sin(i * 12.9898 + o.s) * 43758.5453; return v - Math.floor(v); }, n = 12; if (!o.p) { o.p = []; for (let i = 0; i <= n; i++) o.p.push(0.65 + 0.6 * N(i), 0.65 + 0.6 * N(i + 40)); }
    const path = w => { c.beginPath(); for (const e of [0, 1]) for (let j = 0; j <= n; j++) { const i = e ? n - j : j, t = i / n, b = (t < 0.55 ? 0.35 + 0.2 * t : t < 0.7 ? 1 : (1 - t) / 0.3) * w * o.p[i * 2 + e]; c[!e && !j ? 'moveTo' : 'lineTo'](t * o.L * 0.98, (e ? 1 : -1) * b); } c.closePath(); };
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
  // the pivot of a loose hand: a small gear that turns at the pace of its hand
  const HUB = () => FX.sprite('hub27', GOLD, 64, 64, g => { g.translate(32, 32); const gear = (r, d, n) => { g.beginPath(); for (let i = 0; i < n * 4; i++) { const q = (i + 0.5) / (n * 4) * TAU, k = i % 4 < 2 ? r + d : r; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * k, Math.sin(q) * k); } g.closePath(); }; g.fillStyle = '#1a1206'; gear(23, 7, 10); g.fill(); const k = g.createLinearGradient(0, -26, 0, 26); k.addColorStop(0, '#ffe9a8'); k.addColorStop(1, '#94601a'); g.fillStyle = k; gear(20.5, 6.5, 10); g.fill(); g.fillStyle = '#1a1206'; for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; g.beginPath(); g.arc(Math.cos(q) * 12, Math.sin(q) * 12, 4.4, 0, TAU); g.fill(); } g.fillStyle = '#e8404f'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); g.fillStyle = '#ffd0c8'; g.fillRect(-2, -3, 3, 2); });
  const LOOK = { s: { w: 0.62, hub: 24, edge: 2, trail: 0.9, glow: 28, tip: GOLD }, m: { w: 0.68, hub: 34, edge: 5.5, trail: 1, glow: 44, tip: '#ffb83a' }, h: { w: 0.86, hub: 46, edge: 0, trail: 0, glow: 64, tip: '#ff9a2a' } };
  function handsAt(c, R, V) {
    const P = G.player, h = R.h, N = LL.T27.N, k = Math.min(1, R.sw * 3), L0 = h.units; if (!L0) return;
    if (h.full) { const t = 1 - (1 - Math.min(1, h.full.t / N.mid.T)) ** 2.6; add(c); swing(c, P.x, P.y, N.mid.R * G.stats.area, h.full.a + TAU * Math.max(0, t - 0.6), h.full.a + TAU * t, 9, V); src(c); }
    for (const kind of ['h', 'm', 's']) for (const u of L0) if (u.k === kind) { // the heavy hand lies lowest
      const o = LOOK[kind], pc = N.pace[kind], x = P.x + u.x, y = P.y + u.y, act = N.act * pc, live = u.st === 'act' && !h.full, up = u.lift, L = u.L * k * (1 + 0.16 * up), sp = Math.hypot(u.vx, u.vy);
      if (sp > 160 && kind !== 'h') { add(c); for (let i = 1; i < 4; i++) { c.globalAlpha = V * 0.2 * (1 - i / 4) * Math.min(1, sp / 700); put(c, kind, x - u.vx * 0.016 * i, y - u.vy * 0.016 * i, u.a, L, o.w); } src(c); c.globalAlpha = 1; } // ghosts while it flies
      if (kind === 'h' && u.st === 'wind') { // the strip it will hit, filling as the hand rises
        const W = N.hand.h.w * Math.sqrt(G.stats.area); c.save(); c.translate(x, y); c.rotate(u.a0); c.globalAlpha = 0.1 + 0.16 * up; c.fillStyle = GOLD; c.fillRect(0, -W, u.L * up, W * 2); c.globalAlpha = 0.35 + 0.5 * up; c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); for (const e of [-1, 1]) { c.moveTo(0, W * e); c.lineTo(u.L, W * e); c.moveTo(u.L - 16, W * e); c.lineTo(u.L, W * e); c.lineTo(u.L, W * e * 0.6); } c.stroke(); c.restore(); c.globalAlpha = 1;
      }
      if (live && kind !== 'h') { const t = 1 - (1 - Math.min(1, u.t / act)) ** 2.6; add(c); swing(c, x, y, L, u.a0 + u.da * Math.max(0, t - (kind === 's' ? 0.6 : 0.8)), u.a, o.edge, V * o.trail * (1 - 0.6 * u.t / act)); src(c); }
      const sh = 7 + 46 * up; c.save(); c.globalAlpha = 0.42 - 0.2 * up; c.strokeStyle = '#000'; c.lineWidth = (kind === 's' ? 5 : kind === 'm' ? 11 : 24) * (1 + 0.5 * up); c.beginPath(); c.moveTo(x + 4, y + sh); c.lineTo(x + 4 + Math.cos(u.a) * L * 0.92, y + sh + Math.sin(u.a) * L * 0.92); c.stroke(); c.restore();
      const yy = y - 30 * up;
      if (kind === 'h' && live && u.t >= act * 0.16) { const f = 1 - U.clamp((u.t - act * 0.16) / 0.32, 0, 1); if (f > 0) { add(c); c.globalAlpha = V * f; LL.S26.beam(c, x, y, x + Math.cos(u.a) * u.L, y + Math.sin(u.a) * u.L, 46 * f + 4, GOLD, f); src(c); c.globalAlpha = 1; } }
      put(c, kind, x, yy, u.a, L, o.w * (1 + 0.3 * up));
      const z = o.hub * k; c.save(); c.translate(x, yy); c.rotate(G.time * 3.2 / pc * (kind === 'm' ? -1 : 1)); c.drawImage(HUB(), -z / 2, -z / 2, z, z); c.restore();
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

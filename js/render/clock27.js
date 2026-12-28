// VECTOR WARFARE v2.6.2 — looks of the VX-12 Escapement (LL.D27): clock dials on the ground, the three hands, Temporal Energy.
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
  const shadow = (c, x, y, a, L, w) => { c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = w; c.beginPath(); c.moveTo(x + 5, y + 9); c.lineTo(x + 5 + Math.cos(a) * L * 0.94, y + 9 + Math.sin(a) * L * 0.94); c.stroke(); };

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
  const baseUnder = Wp.drawUnder;
  Wp.drawUnder = c => {
    baseUnder(c); const R = G.t27; if (!R) return; const V = FX.vfx();
    for (const d of R.dials) if (G.vis(d.x, d.y, d.r + 40)) dialAt(c, d, V);
    const w = LL.T27.weapon(), P = G.player;
    if (w && P && R.m === 1) { // Clock Hands: a faint dial under the Operator, so the hands read as a clock
      const r = LL.T27.N.sec.R * G.stats.area * 1.04, k = Math.min(1, R.sw * 2.5); add(c); c.globalAlpha = 0.26 * k * (0.5 + 0.5 * V); c.drawImage(D.dial(), P.x - r, P.y - r, r * 2, r * 2); src(c); c.globalAlpha = 1;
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
  function handsAt(c, R, V) {
    const P = G.player, h = R.h, N = LL.T27.N, ar = G.stats.area, x = P.x, y = P.y, k = Math.min(1, R.sw * 3), w = LL.T27.weapon(), two = w.ssev && w.ssev.e >= 5;
    const Ls = N.sec.R * ar * k, Lm = N.min.R * ar * k, Lh = N.hr.R * ar * k, bt = N.sec.turn / 12, q = U.clamp(h.beat / (bt * 0.75), 0, 1);
    add(c); for (let i = 0; i < (two ? 2 : 1); i++) swing(c, x, y, Ls, h.sec - 0.75 + i * Math.PI, h.sec + i * Math.PI, 1.6, V * (0.55 + 0.25 * (1 - q)));
    if (h.mv) { const t = 1 - (1 - Math.min(1, h.mv.t / N.min.T)) ** 2.6; swing(c, x, y, Lm, h.mv.a0 + h.mv.da * Math.max(0, t - 0.75), h.mv.a0 + h.mv.da * t, 5, V * (1 - h.mv.t / N.min.T * 0.5)); }
    if (h.full) { const t = 1 - (1 - Math.min(1, h.full.t / N.mid.T)) ** 2.6; swing(c, x, y, N.mid.R * ar, h.full.a + TAU * Math.max(0, t - 0.6), h.full.a + TAU * t, 8, V); }
    const s = h.slam; let hs = 1, lh = Lh * 0.62;
    if (s) { // raised (thin and short), then down at full reach
      const u = Math.min(1, s.t / N.hr.wind); if (!s.done) { lh = Lh * (0.62 + 0.2 * u); hs = 1 + 0.35 * u; c.globalAlpha = 0.35 + 0.5 * u; c.strokeStyle = GOLD; c.lineWidth = 2; const W = N.hr.w * Math.sqrt(ar), ux = Math.cos(s.a), uy = Math.sin(s.a); c.beginPath(); for (const g of [-1, 1]) { c.moveTo(x - uy * W * g + ux * 40, y + ux * W * g + uy * 40); c.lineTo(x - uy * W * g + ux * Lh, y + ux * W * g + uy * Lh); } c.stroke(); c.globalAlpha = 1; }
      else { const f = 1 - U.clamp((s.t - N.hr.wind) / 0.32, 0, 1); lh = Lh; hs = 1 + 0.5 * f; c.globalAlpha = V * f; LL.S26.beam(c, s.x, s.y, s.x + Math.cos(s.a) * s.L, s.y + Math.sin(s.a) * s.L, 40 * f + 4, GOLD, f); c.globalAlpha = 1; }
    }
    src(c); const lm = h.mv || h.full ? Lm : Lm * 0.72;
    shadow(c, x, y, h.hour, lh, 12); shadow(c, x, y, h.min, lm, 7);
    put(c, 'h', x, y, h.hour, lh, 0.62 * hs); put(c, 'm', x, y, h.min, lm, 0.56); put(c, 's', x, y, h.sec, Ls, 0.6); if (two) put(c, 's', x, y, h.sec + Math.PI, Ls, 0.6);
    add(c); FX.drawGlow(c, GOLD, x + Math.cos(h.sec) * Ls, y + Math.sin(h.sec) * Ls, 26); FX.drawGlow(c, '#ffb83a', x + Math.cos(h.min) * lm, y + Math.sin(h.min) * lm, 34); FX.drawGlow(c, '#ff9a2a', x + Math.cos(h.hour) * lh, y + Math.sin(h.hour) * lh, 46 * hs); src(c);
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

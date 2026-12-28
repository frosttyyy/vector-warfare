// VECTOR WARFARE v2.5.3 — the plate look on the battlefield. Loads after draw23.js.
// Everything here is either painted once (floor, pattern tiles, edge sprites) or drawn with those cached parts. No shadowBlur.
//   A. hazard tape, plates and edge glow: shared parts   B. sector floor   C. arena border lamps   D. threat outlines   E. low-Hull edge
(function (LL) {
  const U = LL.U, G = LL.G, FX = LL.FX, R = LL.Render, TAU = U.TAU;
  const D = LL.D253 = {};
  const GOLD = '#b98a35', RAIL = '#6f5424', HAZ = '#ffc22e';
  const still = () => LL.Save.data && LL.Save.data.settings.motion === false;
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };
  R.F_NUM = "'Big Shoulders','Bahnschrift','Arial Narrow',sans-serif"; R.F_TXT = "'Barlow','Bahnschrift',sans-serif"; const F_HEAD = "'Big Shoulders Inline','Big Shoulders','Bahnschrift',sans-serif";
  // the floor carries lettering, so repaint it once the bundled fonts are ready
  if (typeof document !== 'undefined' && document.fonts && document.fonts.load) Promise.all([document.fonts.load('800 40px "Big Shoulders Inline"'), document.fonts.load('800 20px "Big Shoulders"'), document.fonts.load('600 12px "Barlow"')]).then(() => { if (G.state === 'menu') R.dropFloor(); }, () => {});

  // ---------------- A. shared parts ----------------
  // diagonal hazard stripes as a repeating tile; one per colour
  const tapes = {};
  D.tape = (c, col, dark, s) => {
    s = s || 20; const key = col + dark + s; if (tapes[key]) return tapes[key];
    const t = document.createElement('canvas'); t.width = t.height = s; const g = t.getContext('2d'); if (dark) { g.fillStyle = dark; g.fillRect(0, 0, s, s); }
    g.fillStyle = col; g.beginPath(); g.moveTo(0, s); g.lineTo(s, 0); g.lineTo(s / 2, 0); g.lineTo(0, s / 2); g.closePath(); g.moveTo(s, s); g.lineTo(s, s / 2); g.lineTo(s / 2, s); g.closePath(); g.fill();
    return (tapes[key] = c.createPattern(t, 'repeat'));
  };
  // a disc that is clear in the middle and strong at the rim, so the ground inside a warning stays readable
  const rims = {};
  D.rim = (c, col, x, y, r, a) => {
    let s = rims[col]; if (!s) { s = rims[col] = document.createElement('canvas'); s.width = s.height = 256; const g = s.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, FX.rgba(col, 0.1)); gr.addColorStop(0.55, FX.rgba(col, 0.22)); gr.addColorStop(1, FX.rgba(col, 0.95)); g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 128, 0, TAU); g.fill(); }
    const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(s, x - r, y - r, r * 2, r * 2); c.globalAlpha = o;
  };
  // stepped plate outline, the same corner as the menu frames
  D.step = (c, x, y, w, h, k) => { const X = x + w, Y = y + h; c.beginPath(); c.moveTo(x + 2 * k, y); for (const [a, b] of [[X - 2 * k, y], [X - 2 * k, y + k], [X - k, y + k], [X - k, y + 2 * k], [X, y + 2 * k], [X, Y - 2 * k], [X - k, Y - 2 * k], [X - k, Y - k], [X - 2 * k, Y - k], [X - 2 * k, Y], [x + 2 * k, Y], [x + 2 * k, Y - k], [x + k, Y - k], [x + k, Y - 2 * k], [x, Y - 2 * k], [x, y + 2 * k], [x + k, y + 2 * k], [x + k, y + k], [x + 2 * k, y + k]]) c.lineTo(a, b); c.closePath(); };
  D.plate = (c, x, y, w, h, hot) => {
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(25,21,15,0.94)'); g.addColorStop(1, 'rgba(10,9,8,0.92)');
    D.step(c, x, y, w, h, 5); c.fillStyle = g; c.fill(); c.strokeStyle = hot ? '#e2503a' : GOLD; c.lineWidth = 1.4; c.stroke();
    D.step(c, x + 4, y + 4, w - 8, h - 8, 4); c.strokeStyle = hot ? '#6b2c22' : '#4a3a1e'; c.lineWidth = 1; c.stroke();
  };
  // warning outline: a hazard band just inside the edge. The band crawls slowly unless motion is off
  D.band = (c, path, w, a, col) => {
    const o = still() ? 0 : (G.time * 14) % 20; c.save(); path(c); c.clip(); c.globalAlpha *= a; c.translate(o, 0); path(c, -o); c.strokeStyle = D.tape(c, col || HAZ, 'rgba(12,9,5,0.85)'); c.lineWidth = w * 2; c.stroke(); c.restore();
  };
  D.bandArc = (c, x, y, r, w, a, col) => {
    const o = still() ? 0 : (G.time * 14) % 20; c.save(); c.globalAlpha *= a; c.translate(o, 0); c.strokeStyle = D.tape(c, col || HAZ, 'rgba(12,9,5,0.85)'); c.lineWidth = w; c.beginPath(); c.arc(x - o, y, Math.max(1, r - w / 2), 0, TAU); c.stroke(); c.restore();
  };

  // ---------------- B. sector floor ----------------
  const text = (g, t, x, y, size, col, a) => { g.save(); g.globalAlpha = a; g.fillStyle = col; g.font = '800 ' + size + 'px ' + F_HEAD; g.textAlign = 'center'; g.fillText(t, x, y); const w = g.measureText(t).width / 2 + 26; g.fillStyle = D.tape(g, col, '', 20); g.fillRect(x - w - 90, y - size * 0.46, 90, 14); g.fillRect(x + w, y - size * 0.46, 90, 14); g.restore(); };
  const rail = (g, x0, y0, x1, y1, col) => { const v = x0 === x1; g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = col; g.lineWidth = 1.5; for (const o of [-3, 3]) { g.beginPath(); g.moveTo(x0 + (v ? o : 0), y0 + (v ? 0 : o)); g.lineTo(x1 + (v ? o : 0), y1 + (v ? 0 : o)); g.stroke(); } };
  const diamond = (g, x, y, r, col) => { for (const [k, s, f] of [[1, col, '#0c0b0a'], [0.5, '', col]]) { g.beginPath(); g.moveTo(x, y - r * k); g.lineTo(x + r * k, y); g.lineTo(x, y + r * k); g.lineTo(x - r * k, y); g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = 2; g.stroke(); } } };
  D.plates = (g, sc) => { // deck plates: lit from the top left, seams engraved
    const F = sc.floor, W = G.W, H = G.H, S = 120, [r, q, b] = F.plate; g.fillStyle = F.base; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += S) for (let y = 0; y < H; y += S) {
      const v = Math.random() * 7 - 3.5, gr = g.createLinearGradient(x, y, x + S, y + S), rgb = d => 'rgb(' + [r, q, b].map(n => Math.max(0, Math.round(n + v + d))).join(',') + ')';
      gr.addColorStop(0, rgb(6)); gr.addColorStop(0.5, rgb(0)); gr.addColorStop(1, rgb(-6)); g.fillStyle = gr; g.fillRect(x + 1.5, y + 1.5, S - 3, S - 3);
      g.fillStyle = 'rgba(255,232,190,0.05)'; g.fillRect(x + 1.5, y + 1.5, S - 3, 1.5); g.fillRect(x + 1.5, y + 1.5, 1.5, S - 3); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x + 1.5, y + S - 3, S - 3, 1.5); g.fillRect(x + S - 3, y + 1.5, 1.5, S - 3);
      g.fillStyle = 'rgba(0,0,0,0.45)'; for (const [bx, by] of [[9, 9], [S - 12, 9], [9, S - 12], [S - 12, S - 12]]) g.fillRect(x + bx, y + by, 3, 3); g.fillStyle = 'rgba(255,232,190,0.07)'; for (const [bx, by] of [[9, 12], [S - 12, 12], [9, S - 9], [S - 12, S - 9]]) g.fillRect(x + bx, y + by, 3, 1);
      const u = Math.random(); if (u < 0.1) { g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(x + 24 + i * 12, y + 28); g.lineTo(x + 24 + i * 12, y + S - 28); g.stroke(); } }
      else if (u < 0.17) { g.strokeStyle = 'rgba(255,232,190,0.045)'; g.lineWidth = 1.2; D.step(g, x + 16, y + 16, S - 32, S - 32, 6); g.stroke(); }
    }
    for (let i = 0; i < 160 * (W / 2400) * (H / 2400); i++) { const x = Math.random() * W, y = Math.random() * H, n = U.rand(30, 120), k = g.createRadialGradient(x, y, 0, x, y, n); k.addColorStop(0, 'rgba(0,0,0,' + U.rand(0.08, 0.2).toFixed(2) + ')'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(x - n, y - n, n * 2, n * 2); } // soot, soft edged
    for (const kx of [0.25, 0.75]) for (const ky of [0.25, 0.75]) { const x = W * kx, y = H * ky, n = 520, k = g.createRadialGradient(x, y, 0, x, y, n); k.addColorStop(0, FX.rgba(F.accent, 0.085)); k.addColorStop(1, FX.rgba(F.accent, 0)); g.fillStyle = k; g.fillRect(x - n, y - n, n * 2, n * 2); } // work lights
  };
  D.marks = (g, sc, L) => { // engraved rails, rings and bay lettering
    const F = sc.floor, W = G.W, H = G.H, col = F.mark;
    for (const k of [0.25, 0.75]) { rail(g, W * k, 70, W * k, H - 70, col); rail(g, 70, H * k, W - 70, H * k, col); }
    for (const r of [320, 700]) {
      g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 11; g.beginPath(); g.arc(W / 2, H / 2, r, 0, TAU); g.stroke(); g.strokeStyle = col; g.lineWidth = 1.6; for (const o of [-4, 4]) { g.beginPath(); g.arc(W / 2, H / 2, r + o, 0, TAU); g.stroke(); }
      const n = r > 500 ? 120 : 60; for (let i = 0; i < n; i++) { const a = i / n * TAU, l = i % 5 ? 7 : 15; g.lineWidth = i % 5 ? 1 : 2; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * (r - 8), H / 2 + Math.sin(a) * (r - 8)); g.lineTo(W / 2 + Math.cos(a) * (r - 8 - l), H / 2 + Math.sin(a) * (r - 8 - l)); g.stroke(); }
      g.strokeStyle = D.tape(g, FX.rgba(F.accent, 0.26), 'rgba(0,0,0,0.3)', 24); g.lineWidth = 16; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8; g.beginPath(); g.arc(W / 2, H / 2, r + 18, a - 60 / r, a + 60 / r); g.stroke(); } // hazard arcs on the diagonals
      for (let i = 0; i < 4; i++) diamond(g, W / 2 + Math.cos(i * TAU / 4) * r, H / 2 + Math.sin(i * TAU / 4) * r, 12, col);
    }
    for (const kx of [0.25, 0.75]) for (const ky of [0.25, 0.75]) { // bay corners in hazard tape
      diamond(g, W * kx, H * ky, 22, col); g.fillStyle = D.tape(g, FX.rgba(F.accent, 0.24), 'rgba(0,0,0,0.3)', 24);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = W * kx + sx * 190, y = H * ky + sy * 190; g.fillRect(Math.min(x, x - sx * 70), y - 7, 70, 14); g.fillRect(x - 7, Math.min(y, y - sy * 70), 14, 70); }
    }
    [[L[0], 0.25, 0.25], [L[1], 0.75, 0.25], [L[2], 0.25, 0.75], [L[3], 0.75, 0.75]].forEach(([t, x, y]) => text(g, t, W * x, H * y - 62, 68, col, 0.95)); text(g, L[4], W / 2, H / 2 - 352, 84, col, 0.95);
  };
  D.border = (g, sc) => { // hazard border, worn, with a railed inner edge and a shadow falling inwards
    const F = sc.floor, W = G.W, H = G.H, B = 40, n = 170;
    for (const [x0, y0, x1, y1, x, y, w, h] of [[B, 0, B + n, 0, B, B, n, H - B * 2], [W - B, 0, W - B - n, 0, W - B - n, B, n, H - B * 2], [0, B, 0, B + n, B, B, W - B * 2, n], [0, H - B, 0, H - B - n, B, H - B - n, W - B * 2, n]]) { const k = g.createLinearGradient(x0, y0, x1, y1); k.addColorStop(0, 'rgba(0,0,0,0.6)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(x, y, w, h); }
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(B, B, W - B * 2, H - B * 2); g.clip('evenodd'); g.fillStyle = D.tape(g, F.accent, '#12100b', 56); g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(8,7,5,0.34)'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < W * 0.45; i++) { const s = Math.floor(Math.random() * 4), t = Math.random() * W, o = Math.random() * B; g.fillStyle = 'rgba(8,7,5,' + U.rand(0.2, 0.7).toFixed(2) + ')'; g.fillRect(s < 2 ? t : s === 2 ? o : W - o, s < 2 ? (s ? o : H - o) : t, U.rand(2, 14), U.rand(1, 5)); } g.restore();
    for (const [i, w, col] of [[B, 7, '#0a0908'], [B, 2, GOLD], [B + 8, 1.2, RAIL], [B - 7, 1.2, '#0a0908']]) { g.strokeStyle = col; g.lineWidth = w; g.strokeRect(i, i, W - i * 2, H - i * 2); }
    for (const x of [B, W - B]) for (const y of [B, H - B]) diamond(g, x, y, 26, GOLD);
  };

  // ---------------- C. arena border: a slow run of lamps, brighter where you are close ----------------
  const under = R.drawEndgameUnder;
  R.drawEndgameUnder = c => {
    if (under) under(c); if (G.dg || G.lab || !G.player || G.state === 'menu') return; const P = G.player, W = G.W, H = G.H, x0 = G.cam.x - G.viewW / 2 - 60, x1 = x0 + G.viewW + 120, y0 = G.cam.y - G.viewH / 2 - 60, y1 = y0 + G.viewH + 120;
    if (x0 > 60 && y0 > 60 && x1 < W - 60 && y1 < H - 60) return; const col = ((G.sector || {}).floor || {}).accent || HAZ, S = 150, t = still() ? 0 : G.time * 1.6; add(c);
    const lamp = (x, y, i) => { const k = still() ? 0.35 : Math.pow(0.5 + 0.5 * Math.sin(t - i * 0.7), 6), d = U.dist2(x, y, P.x, P.y), n = d < 90000 ? 1 - d / 90000 : 0; c.globalAlpha = 0.25 + 0.5 * k + 0.25 * n; FX.drawGlow(c, col, x, y, 22 + 16 * k + 22 * n); };
    for (const y of [40, H - 40]) if (y > y0 && y < y1) for (let i = Math.max(1, Math.floor(x0 / S)); i * S < Math.min(x1, W - 60); i++) lamp(i * S, y, i);
    for (const x of [40, W - 40]) if (x > x0 && x < x1) for (let i = Math.max(1, Math.floor(y0 / S)); i * S < Math.min(y1, H - 60); i++) lamp(x, i * S, i + 5);
    c.globalAlpha = 1; src(c);
  };

  // ---------------- D. threat outlines and small marks ----------------
  D.warnCircle = (c, x, y, r, k, col) => { // k 0..1: time to impact
    D.rim(c, col, x, y, r, 0.3 + 0.2 * k); D.rim(c, col, x, y, Math.max(1, r * k), 0.3 + 0.25 * k);
    D.bandArc(c, x, y, r, Math.min(9, r * 0.16), 0.8); c.strokeStyle = 'rgba(8,8,8,0.7)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r + 1, 0, TAU); c.stroke(); c.strokeStyle = FX.rgba(col, 0.95); c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#ffe2c8'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke();
  };
  // Legendary and better drops stand under a thin column of light
  const beams = {};
  D.beam = (c, col, x, y, h) => { let s = beams[col]; if (!s) { s = beams[col] = document.createElement('canvas'); s.width = 32; s.height = 128; const g = s.getContext('2d'), a = g.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, FX.rgba(col, 0)); a.addColorStop(1, FX.rgba(col, 0.8)); g.fillStyle = a; g.fillRect(0, 0, 32, 128); const b = g.createLinearGradient(0, 0, 32, 0); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, '#000'); b.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = b; g.fillRect(0, 0, 32, 128); } c.drawImage(s, x - 11, y - h, 22, h); };
  D.gear = (c, d, col) => {
    const m = still() ? 0 : Math.sin(G.time * 3 + d.x) * 2, x = d.x, y = d.y + m; for (const [r, f, s] of [[14, '#0c0b0a', col], [9, 'rgba(0,0,0,0)', col], [4.5, col, '']]) { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fillStyle = f; c.fill(); if (s) { c.globalAlpha = r > 10 ? 1 : 0.55; c.strokeStyle = s; c.lineWidth = r > 10 ? 2.4 : 1.2; c.stroke(); c.globalAlpha = 1; } }
  };
  R.arrow = (c, col, s) => { // two nested vectors with a dark edge
    c.lineJoin = 'round'; for (const [o, k, a] of [[0, 1, 1], [-s * 0.85, 0.72, 0.5]]) { c.globalAlpha = a; c.beginPath(); c.moveTo(o + s, 0); c.lineTo(o - s * 0.6 * k, -s * 0.75 * k); c.lineTo(o - s * 0.15 * k, 0); c.lineTo(o - s * 0.6 * k, s * 0.75 * k); c.closePath(); c.strokeStyle = 'rgba(8,7,5,0.85)'; c.lineWidth = 4; c.stroke(); c.fillStyle = col; c.fill(); } c.globalAlpha = 1;
  };

  // ---------------- E. low Hull: a thin crimson falloff, then hazard tape on the screen edge ----------------
  let edge = null, eW = 0, eH = 0, eK = 0;
  R.hullEdge = c => {
    const P = G.player, W = G.viewW, H = G.viewH, want = P.hp > 0 ? U.clamp((0.5 - P.hp / Math.max(1, P.maxHp)) / 0.35, 0, 1) : 0; eK += (want - eK) * 0.08; if (eK < 0.02) return;
    if (!edge || eW !== W || eH !== H) {
      eW = W; eH = H; edge = document.createElement('canvas'); const w = edge.width = Math.max(1, Math.round(W / 4)), h = edge.height = Math.max(1, Math.round(H / 4)), g = edge.getContext('2d'), d = Math.min(w, h) * 0.2;
      for (const [x0, y0, x1, y1] of [[0, 0, d, 0], [w, 0, w - d, 0], [0, 0, 0, d], [0, h, 0, h - d]]) { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(210,44,26,0.5)'); gr.addColorStop(0.35, 'rgba(190,40,24,0.17)'); gr.addColorStop(1, 'rgba(170,36,24,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    }
    const m = still() ? 0.85 : 0.78 + 0.22 * Math.sin(G.time * 3.4); c.globalAlpha = U.clamp(eK * m, 0, 1); c.drawImage(edge, 0, 0, W, H);
    const t = U.clamp((eK - 0.45) / 0.4, 0, 1); if (t > 0) { // tape slides in from the sides and the bottom
      const n = 9 * t, o = still() ? 0 : (G.time * 16) % 20; c.globalAlpha = 0.85; c.save(); c.translate(0, o); c.fillStyle = D.tape(c, HAZ, '#12100b'); c.fillRect(0, -o, n, H); c.fillRect(W - n, -o, n, H); c.restore(); c.save(); c.translate(o, 0); c.fillStyle = D.tape(c, HAZ, '#12100b'); c.fillRect(-o, H - n, W, n); c.restore();
      c.fillStyle = '#0a0908'; c.fillRect(n, 0, 2, H - n); c.fillRect(W - n - 2, 0, 2, H - n); c.fillRect(n, H - n - 2, W - n * 2, 2);
    }
    c.globalAlpha = 1;
  };
})(window.LL);

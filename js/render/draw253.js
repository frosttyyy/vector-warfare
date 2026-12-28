// VECTOR WARFARE v2.5.3 — the plate look on the battlefield. Loads after draw23.js.
// Everything here is either painted once (floor, pattern tiles, edge sprites) or drawn with those cached parts. No shadowBlur.
//   A. hazard tape, slabs and edge glow: shared parts   B. sector floor   C. arena border lamps   D. warnings   E. low-Hull edge
(function (LL) {
  const U = LL.U, G = LL.G, FX = LL.FX, R = LL.Render, TAU = U.TAU;
  const D = LL.D253 = {};
  const HAZ = '#ffc22e';
  const still = () => LL.Save.data && LL.Save.data.settings.motion === false;
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };
  R.F_NUM = "'Oswald','Bahnschrift','Arial Narrow',sans-serif"; R.F_TXT = "'IBM Plex Sans','Bahnschrift',sans-serif"; const F_HEAD = "'Teko','Bahnschrift',sans-serif"; // v2.6.0: match overlays use Oswald and Plex
  // the floor carries lettering, so repaint it once the bundled fonts are ready
  if (typeof document !== 'undefined' && document.fonts && document.fonts.load) Promise.all([document.fonts.load('600 40px "Teko"'), document.fonts.load('600 20px "Oswald"'), document.fonts.load('600 12px "IBM Plex Sans"')]).then(() => { if (G.state === 'menu') R.dropFloor(); }, () => {});

  // ---------------- A. shared parts ----------------
  // diagonal hazard stripes as a repeating tile; one per colour
  const tapes = {};
  D.tape = (c, col, dark, s) => {
    s = s || 20; const key = col + dark + s; if (tapes[key]) return tapes[key];
    const t = document.createElement('canvas'); t.width = t.height = s; const g = t.getContext('2d'); if (dark) { g.fillStyle = dark; g.fillRect(0, 0, s, s); }
    g.fillStyle = col; g.beginPath(); g.moveTo(0, s); g.lineTo(s, 0); g.lineTo(s / 2, 0); g.lineTo(0, s / 2); g.closePath(); g.moveTo(s, s); g.lineTo(s, s / 2); g.lineTo(s / 2, s); g.closePath(); g.fill();
    return (tapes[key] = c.createPattern(t, 'repeat'));
  };
  // a slab with a one pixel line, the same as the menu frames
  D.plate = (c, x, y, w, h, hot) => {
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(21,18,26,0.94)'); g.addColorStop(1, 'rgba(8,7,11,0.92)');
    c.fillStyle = g; c.fillRect(x, y, w, h); c.strokeStyle = hot ? '#d23a50' : '#5a4828'; c.lineWidth = 1.2; c.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
  };

  // ---------------- B. sector floor (v2.6.0): black ground, a hex grid in the sector's color, and marks that follow the threat ----------------
  D.livery = () => { const st = LL.Save.data.settings; return G.mode === 'raid' || G.rush ? 'raid' : ({ standard: 'calm', veteran: 'hard', overdrive: 'extreme', cataclysm: 'cata', extinction: 'ext' })[st.difficulty] || 'calm'; };
  D.LIV = { calm: '#3d5a80', hard: '#d08a2c', extreme: '#e2602c', cata: '#d8343e', ext: '#e0245a', raid: '#d3b25f' };
  const mix = (a, b, k) => { const p = FX.rgb(a), q = FX.rgb(b); return 'rgb(' + p.map((v, i) => Math.round(v + (q[i] - v) * k)).join(',') + ')'; };
  const hexagon = (g, x, y, r) => { g.moveTo(x, y - r); for (let i = 1; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * TAU; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } };
  D.plates = (g, sc) => {
    const F = sc.floor, W = G.W, H = G.H, S = 72, dx = Math.sqrt(3) * S, dy = 1.5 * S, L = D.LIV[D.livery()]; g.fillStyle = '#060608'; g.fillRect(0, 0, W, H);
    for (const [kx, ky, n, a] of [[0.25, 0.25, 620, 0.11], [0.75, 0.25, 620, 0.09], [0.25, 0.75, 620, 0.09], [0.75, 0.75, 620, 0.11], [0.5, 0.5, 760, 0.1]]) { const x = W * kx, y = H * ky, k = g.createRadialGradient(x, y, 0, x, y, n); k.addColorStop(0, FX.rgba(kx === 0.5 ? L : F.accent, a)); k.addColorStop(1, FX.rgba(L, 0)); g.fillStyle = k; g.fillRect(x - n, y - n, n * 2, n * 2); } // work lights
    g.strokeStyle = mix('#14161c', F.accent, 0.08); g.lineWidth = 2; g.beginPath(); let row = 0;
    for (let y = 0; y < H + S; y += dy, row++) for (let x = row % 2 ? dx / 2 : 0; x < W + dx; x += dx) hexagon(g, x, y, S - 3); g.stroke();
    row = 0; for (let y = 0; y < H + S; y += dy, row++) for (let x = row % 2 ? dx / 2 : 0; x < W + dx; x += dx) { const u = Math.random(); if (u > 0.16) continue; g.beginPath(); hexagon(g, x, y, S - 9); g.fillStyle = u < 0.07 ? 'rgba(255,240,214,0.018)' : 'rgba(0,0,0,0.35)'; g.fill(); if (u < 0.03) { g.strokeStyle = FX.rgba(F.accent, 0.16); g.lineWidth = 1.5; g.stroke(); } }
  };
  const cracks = (g, col, n) => { // jagged fissures with a hot core
    for (let i = 0; i < n; i++) {
      let x = U.rand(160, G.W - 160), y = U.rand(160, G.H - 160), a = Math.random() * TAU; const pts = [[x, y]]; for (let k = 0; k < 9; k++) { a += U.rand(-0.8, 0.8); const l = U.rand(26, 64); x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
      for (const [w, c] of [[9, FX.rgba(col, 0.08)], [4, 'rgba(0,0,0,0.8)'], [1.6, FX.rgba(col, 0.5)]]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); }
    }
  };
  const text = (g, t, x, y, size, col) => { g.fillStyle = col; g.font = '600 ' + size + 'px ' + F_HEAD; g.textAlign = 'center'; g.fillText(t, x, y); };
  D.marks = (g, sc, L) => { // two thin rings, four bays and their names, kept faint so shots and warnings own the picture
    const F = sc.floor, W = G.W, H = G.H, liv = D.livery(), col = liv === 'raid' ? D.LIV.raid : F.accent, line = FX.rgba(col, liv === 'raid' ? 0.5 : 0.14);
    for (const r of [320, 700]) {
      g.strokeStyle = line; g.lineWidth = liv === 'raid' && r === 700 ? 7 : 2; g.beginPath(); g.arc(W / 2, H / 2, r, 0, TAU); g.stroke();
      if (liv === 'raid') { g.setLineDash([3, 16]); g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H / 2, r + 26, 0, TAU); g.stroke(); g.setLineDash([]); }
      g.lineWidth = 2; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, l = i % 6 ? 10 : 26; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * (r - 6), H / 2 + Math.sin(a) * (r - 6)); g.lineTo(W / 2 + Math.cos(a) * (r - 6 - l), H / 2 + Math.sin(a) * (r - 6 - l)); g.stroke(); }
    }
    g.strokeStyle = FX.rgba(F.accent, 0.2); g.lineWidth = 3;
    for (const kx of [0.25, 0.75]) for (const ky of [0.25, 0.75]) for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = W * kx + sx * 190, y = H * ky + sy * 190; g.beginPath(); g.moveTo(x - sx * 54, y); g.lineTo(x, y); g.lineTo(x, y - sy * 54); g.stroke(); } // bay corners
    [[L[0], 0.25, 0.25], [L[1], 0.75, 0.25], [L[2], 0.25, 0.75], [L[3], 0.75, 0.75]].forEach(([t, x, y]) => text(g, t, W * x, H * y - 118, 58, FX.rgba(F.accent, 0.14))); text(g, L[4], W / 2, H / 2 - 352, 70, FX.rgba(F.accent, 0.14));
    if (liv === 'cata') cracks(g, D.LIV.cata, Math.round(26 * W / 2400)); if (liv === 'ext') cracks(g, D.LIV.ext, Math.round(40 * W / 2400));
  };
  D.border = (g, sc) => { // arena edge: a line in the threat color; hazard tape only where the threat earns it
    const W = G.W, H = G.H, B = 40, n = 190, liv = D.livery(), L = D.LIV[liv], tape = liv === 'hard' || liv === 'cata' || liv === 'ext'; g.fillStyle = 'rgba(4,4,6,0.42)'; g.fillRect(0, 0, W, H); // sector machinery sits back
    for (const [x0, y0, x1, y1, x, y, w, h] of [[B, 0, B + n, 0, B, B, n, H - B * 2], [W - B, 0, W - B - n, 0, W - B - n, B, n, H - B * 2], [0, B, 0, B + n, B, B, W - B * 2, n], [0, H - B, 0, H - B - n, B, H - B - n, W - B * 2, n]]) { const k = g.createLinearGradient(x0, y0, x1, y1); k.addColorStop(0, FX.rgba(L, 0.2)); k.addColorStop(1, FX.rgba(L, 0)); g.fillStyle = k; g.fillRect(x, y, w, h); }
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(B, B, W - B * 2, H - B * 2); g.clip('evenodd'); g.fillStyle = '#030304'; g.fillRect(0, 0, W, H);
    if (tape) { g.beginPath(); g.rect(B - 22, B - 22, W - B * 2 + 44, H - B * 2 + 44); g.rect(B - 4, B - 4, W - B * 2 + 8, H - B * 2 + 8); g.clip('evenodd'); g.fillStyle = D.tape(g, L, '#0b0a0c', 40); g.fillRect(0, 0, W, H); } g.restore();
    g.strokeStyle = L; g.lineWidth = 3; g.strokeRect(B, B, W - B * 2, H - B * 2); g.strokeStyle = FX.rgba(L, 0.35); g.lineWidth = 1.2; g.strokeRect(B + 9, B + 9, W - B * 2 - 18, H - B * 2 - 18);
  };

  // ---------------- C. arena border: a slow run of lamps, brighter where you are close ----------------
  const under = R.drawEndgameUnder;
  R.drawEndgameUnder = c => {
    if (under) under(c); if (G.dg || G.lab || !G.player || G.state === 'menu') return; const P = G.player, W = G.W, H = G.H, x0 = G.cam.x - G.viewW / 2 - 60, x1 = x0 + G.viewW + 120, y0 = G.cam.y - G.viewH / 2 - 60, y1 = y0 + G.viewH + 120;
    if (x0 > 60 && y0 > 60 && x1 < W - 60 && y1 < H - 60) return; const col = D.LIV[D.livery()], S = 150, t = still() ? 0 : G.time * 1.6; add(c);
    const lamp = (x, y, i) => { const k = still() ? 0.35 : Math.pow(0.5 + 0.5 * Math.sin(t - i * 0.7), 6), d = U.dist2(x, y, P.x, P.y), n = d < 90000 ? 1 - d / 90000 : 0; c.globalAlpha = 0.25 + 0.5 * k + 0.25 * n; FX.drawGlow(c, col, x, y, 22 + 16 * k + 22 * n); };
    for (const y of [40, H - 40]) if (y > y0 && y < y1) for (let i = Math.max(1, Math.floor(x0 / S)); i * S < Math.min(x1, W - 60); i++) lamp(i * S, y, i);
    for (const x of [40, W - 40]) if (x > x0 && x < x1) for (let i = Math.max(1, Math.floor(y0 / S)); i * S < Math.min(y1, H - 60); i++) lamp(x, i * S, i + 5);
    c.globalAlpha = 1; src(c);
  };

  // ---------------- D. threat outlines and small marks ----------------
  // Warning language (v2.6.0): the outline shows where, the fill shows when. Red is danger and nothing else.
  D.WARN = '#ff4654';
  D.warnCircle = (c, x, y, r, k, col, left) => { // k 0..1: time to impact; left: seconds, printed when the circle has room for it
    c.fillStyle = FX.rgba(col, 0.13); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = FX.rgba(col, 0.2 + 0.28 * k); c.beginPath(); c.arc(x, y, Math.max(1, r * k), 0, TAU); c.fill();
    const n = Math.max(10, Math.round(r * TAU / 26)), d = r * TAU / n; c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = 'rgba(6,4,6,0.75)'; c.lineWidth = 6; c.stroke(); c.setLineDash([d * 0.62, d * 0.38]); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); c.setLineDash([]);
    if (left > 0.05 && r > 52) D.tell(c, left.toFixed(1) + 's', x, y, Math.min(30, 14 + r * 0.12));
  };
  // Countdown labels are the same few dozen strings all the time, so each one is outlined once and then copied.
  const tags = new Map();
  D.tell = (c, t, x, y, size) => {
    const z = Math.round(size / 2) * 2, key = z + t; let m = tags.get(key);
    if (!m) {
      if (tags.size > 260) tags.clear(); m = document.createElement('canvas'); const g = m.getContext('2d'), font = '600 ' + z * 2 + 'px ' + R.F_NUM; if (!g) return; g.font = font; m.width = Math.ceil(g.measureText(t).width) + 24; m.height = Math.ceil(z * 2.7) + 12;
      g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = 'rgba(8,3,6,0.9)'; g.strokeText(t, m.width / 2, m.height / 2); g.fillStyle = '#fff'; g.fillText(t, m.width / 2, m.height / 2); if (!document.fonts || document.fonts.status === 'loaded') tags.set(key, m);
    }
    c.drawImage(m, x - m.width / 4, y - m.height / 4, m.width / 2, m.height / 2);
  };
  // A lane from an attacker, drawn along +x: outline, a fill that runs out from the attacker, chevrons that point the way it goes
  D.warnLane = (c, len, half, k, col) => {
    c.fillStyle = FX.rgba(col, 0.13); c.fillRect(0, -half, len, half * 2); c.fillStyle = FX.rgba(col, 0.2 + 0.24 * k); c.fillRect(0, -half, len * k, half * 2);
    c.strokeStyle = 'rgba(6,4,6,0.7)'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -half); c.lineTo(len, -half); c.moveTo(0, half); c.lineTo(len, half); c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.stroke();
    const s = Math.min(half * 0.55, 20), step = Math.max(58, s * 4.5); if (half < 9) return; c.lineWidth = 3; c.lineJoin = 'miter'; for (let x = step * 0.7; x < len - s; x += step) { c.strokeStyle = x < len * k ? '#ffd8da' : FX.rgba(col, 0.75); c.beginPath(); c.moveTo(x - s * 0.5, -s); c.lineTo(x + s * 0.5, 0); c.lineTo(x - s * 0.5, s); c.stroke(); }
  };
  D.warnCone = (c, x, y, len, a0, a1, k, col, left) => {
    c.beginPath(); c.moveTo(x, y); c.arc(x, y, len, a0, a1); c.closePath(); c.fillStyle = FX.rgba(col, 0.13); c.fill(); c.strokeStyle = 'rgba(6,4,6,0.7)'; c.lineWidth = 6; c.stroke(); c.strokeStyle = col; c.lineWidth = 3; c.stroke();
    c.fillStyle = FX.rgba(col, 0.2 + 0.24 * k); c.beginPath(); c.moveTo(x, y); c.arc(x, y, Math.max(1, len * k), a0, a1); c.closePath(); c.fill();
    if (left > 0.05) { const a = (a0 + a1) / 2; D.tell(c, left.toFixed(1) + 's', x + Math.cos(a) * len * 0.6, y + Math.sin(a) * len * 0.6, 26); }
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
    c.globalAlpha = 1;
  };
})(window.LL);

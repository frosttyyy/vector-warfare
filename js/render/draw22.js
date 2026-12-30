// VECTOR WARFARE v2.2.0 — battlefield rendering (LL.D22). Loads after draw20.js.
// A. Wear: scorch, wrecks and casings are painted once into the cached sector floor, so they cost nothing per frame.
// B. Atmosphere: per-sector particles computed from the clock (no pool) plus one slow light wash.
// C. Cover, tanks, crates, squads, objectives. D. Commander arrival and staged breakup. E. Hit marks by damage type.
(function (LL) {
  const D = LL.D22 = {}, R = LL.Render, G = LL.G, U = LL.U, FX = LL.FX, F = LL.F22, PAL = LL.PAL, TAU = U.TAU;
  const S = () => LL.Save.data.settings, play = (n, a) => LL.Audio.play(n, a), hex6 = c => c && c[0] === '#' && c.length === 7 ? c : '#d9a227';
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };
  const FONT = "'Oswald','Bahnschrift','Arial Narrow',sans-serif";

  // =====================================================================================================
  // A. Battlefield wear
  // =====================================================================================================
  const CELL = 60, MAXD = 5; let dark = new Map(), dirty = false, frameN = 0, scorchSpr = null;
  const scorch = () => {
    if (scorchSpr) return scorchSpr;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 60);
    gr.addColorStop(0, 'rgba(6,5,4,0.85)'); gr.addColorStop(0.45, 'rgba(10,8,6,0.5)'); gr.addColorStop(1, 'rgba(10,8,6,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(8,6,5,0.45)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + Math.random() * 0.3, r0 = 18 + Math.random() * 14, r1 = 40 + Math.random() * 22; g.beginPath(); g.moveTo(64 + Math.cos(a) * r0, 64 + Math.sin(a) * r0); g.lineTo(64 + Math.cos(a) * r1, 64 + Math.sin(a) * r1); g.stroke(); }
    return (scorchSpr = c);
  };
  // the floor canvas, or null when wear is off, the budget for this frame is spent, or this spot is already dark enough
  const floorAt = (x, y, cost) => {
    if (!S().atmos || G.dg || G.lab || frameN >= 10) return null;
    if (x < 60 || y < 60 || x > G.W - 60 || y > G.H - 60) return null;
    const k = Math.floor(x / CELL) * 1000 + Math.floor(y / CELL), n = dark.get(k) || 0; if (n + cost > MAXD) return null;
    const f = R.floorCanvas && R.floorCanvas(); if (!f) return null;
    dark.set(k, n + cost); frameN++; dirty = true; return f.getContext('2d');
  };
  D.stampScorch = (x, y, r, a) => { const g = floorAt(x, y, 1); if (!g) return; g.save(); g.globalAlpha = a || 0.35; g.translate(x, y); g.rotate(Math.random() * TAU); g.drawImage(scorch(), -r, -r, r * 2, r * 2); g.restore(); };
  D.stampWreck = e => {
    const g = floorAt(e.x, e.y, e.boss ? 2 : 1); if (!g) return; const r = e.r, col = hex6(e.color), n = e.boss ? 16 : e.heavy ? 6 : 2;
    g.save(); g.translate(e.x, e.y); g.globalAlpha = e.heavy ? 0.4 : 0.22; g.drawImage(scorch(), -r * 1.7, -r * 1.7, r * 3.4, r * 3.4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, d = Math.random() * r * (e.boss ? 1.5 : 1.1), w = r * U.rand(0.18, 0.5), h = r * U.rand(0.1, 0.26);
      g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(Math.random() * TAU); g.globalAlpha = 0.5; g.fillStyle = '#0a0908'; g.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);
      g.fillStyle = i % 3 ? '#2a2522' : col; g.globalAlpha = i % 3 ? 0.75 : 0.3; g.fillRect(-w / 2, -h / 2, w, h); g.restore();
    }
    g.restore();
  };
  D.stampRubble = c => { const g = floorAt(c.x, c.y, 1); if (!g) return; g.save(); for (let i = 0; i < 14; i++) { g.save(); g.translate(c.x + U.rand(-c.w, c.w) * 0.6, c.y + U.rand(-c.h, c.h) * 0.6); g.rotate(Math.random() * TAU); g.globalAlpha = 0.7; g.fillStyle = i % 3 ? '#322d26' : '#4a4233'; const s = U.rand(5, 15); g.fillRect(-s / 2, -s / 3, s, s * 0.66); g.restore(); } g.restore(); };
  let brass = 0;
  FX.onSettle = p => { if (brass > 900 || !S().atmos || G.dg || G.lab || Math.random() > 0.5) return; const f = R.floorCanvas && R.floorCanvas(); if (!f || G.state !== 'run') return; brass++; dirty = true; const g = f.getContext('2d'); g.save(); g.translate(p.x, p.y); g.rotate(p.rot || 0); g.globalAlpha = 0.55; g.fillStyle = '#8a6e34'; g.fillRect(-3, -1, 6, 2.2); g.restore(); };
  const baseKill = G.killEnemy;
  G.killEnemy = e => { const was = e.dead; baseKill(e); if (!was && e.dead && !e.attached && e.r > 8 && (e.heavy || Math.random() < 0.4) && !e.boss) D.stampWreck(e); };
  const baseBoom = FX.explosion;
  FX.explosion = (x, y, r, col, big) => { baseBoom(x, y, r, col, big); if (r >= 58 && G.state === 'run' && Math.random() < 0.6) D.stampScorch(x, y, r * (big ? 1 : 0.8), big ? 0.4 : 0.25); };
  // Hollowline landmarks, baked into the floor so each quarter of the map reads differently
  R.floorExtra = (g, sc) => {
    if (!sc.mega) return;
    for (const m of F.MARKS) {
      const x = m.x * G.W, y = m.y * G.H; g.save(); g.translate(x, y);
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.arc(0, 0, 260, 0, TAU); g.fill(); g.strokeStyle = '#6a4a26'; g.lineWidth = 5; g.setLineDash([26, 16]); g.beginPath(); g.arc(0, 0, 250, 0, TAU); g.stroke(); g.setLineDash([]);
      if (m.k === 'crawler') { g.rotate(0.35); for (const s of [-1, 1]) { g.fillStyle = '#17130f'; g.fillRect(-120, s * 62 - 17, 240, 34); g.fillStyle = '#3a3026'; for (let i = -115; i < 115; i += 15) g.fillRect(i, s * 62 - 15, 7, 30); } g.fillStyle = '#4a3d2e'; g.fillRect(-105, -46, 210, 92); g.fillStyle = '#2a231b'; g.fillRect(-60, -30, 80, 60); g.fillStyle = '#14100c'; g.fillRect(40, -34, 50, 40); g.strokeStyle = '#7a5a30'; g.lineWidth = 3; g.strokeRect(-105, -46, 210, 92); }
      else if (m.k === 'mast') { g.strokeStyle = '#4a4438'; g.lineWidth = 10; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU - Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 95, Math.sin(a) * 95); g.stroke(); g.fillStyle = '#2a2620'; g.fillRect(Math.cos(a) * 95 - 15, Math.sin(a) * 95 - 15, 30, 30); } g.fillStyle = '#38322a'; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.fill(); g.strokeStyle = '#a07a3a'; g.lineWidth = 3; for (const r of [16, 27, 36]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } }
      else if (m.k === 'pit') { g.fillStyle = '#120e0b'; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.fill(); g.strokeStyle = '#4a3a28'; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.stroke(); g.fillStyle = '#3e362c'; g.fillRect(-26, -26, 52, 52); g.save(); g.rotate(-0.7); g.fillStyle = '#524638'; g.fillRect(0, -9, 118, 18); g.fillStyle = '#1a1511'; g.fillRect(104, -11, 16, 22); g.restore(); }
      else { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if ((i + j) % 4 === 3) continue; g.fillStyle = (i + j) % 2 ? '#3c342a' : '#4a3a24'; g.fillRect(-88 + i * 60, -70 + j * 52, 50, 42); g.strokeStyle = '#1a1612'; g.lineWidth = 2; g.strokeRect(-88 + i * 60, -70 + j * 52, 50, 42); g.beginPath(); g.moveTo(-88 + i * 60, -49 + j * 52); g.lineTo(-38 + i * 60, -49 + j * 52); g.stroke(); } }
      g.restore(); g.fillStyle = '#7a5630'; g.globalAlpha = 0.8; g.font = 'bold 40px ' + FONT; g.textAlign = 'center'; g.fillText(m.n, x, y + 226); g.globalAlpha = 1;
    }
  };

  // =====================================================================================================
  // B. Atmosphere
  // =====================================================================================================
  // k = kind, n = count, v = drift in px/s, c = colour, l = wash colour, a = wash strength, s = wash speed
  D.AIR = {
    foundry: { k: 'ash', n: 46, v: [14, -20], c: '#8a7a66', l: '#ff9a4a', a: 0.05, s: 0.5 }, cryo: { k: 'sleet', n: 70, v: [-190, 250], c: '#dfe8e2', l: '#c8dcd8', a: 0.05, s: 0.25 },
    reactor: { k: 'spark', n: 40, v: [10, -70], c: '#ff8a3d', l: '#ff5a2a', a: 0.07, s: 0.9 }, drydock: { k: 'dust', n: 34, v: [22, 4], c: '#aeb6b8', l: '#d8cfb0', a: 0.05, s: 0.18 },
    munitions: { k: 'spark', n: 54, v: [30, -60], c: '#ffb04a', l: '#ff7a2a', a: 0.07, s: 0.7 }, blacksite: { k: 'dust', n: 36, v: [-8, -6], c: '#a08a86', l: '#e8483a', a: 0.05, s: 0.35 },
    shipbreak: { k: 'spark', n: 38, v: [-24, 46], c: '#ffcf6a', l: '#e0a030', a: 0.05, s: 0.6 }, deepbore: { k: 'ash', n: 64, v: [-12, -34], c: '#c8683a', l: '#ff6a2a', a: 0.08, s: 0.55 },
    zeropoint: { k: 'dust', n: 44, v: [0, -26], c: '#c8b0a8', l: '#ff5a3a', a: 0.06, s: 0.4 }, hollowline: { k: 'ash', n: 84, v: [-70, 38], c: '#9a8674', l: '#ff8a3a', a: 0.07, s: 0.3 }
  };
  const seedOf = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, mod = (a, n) => ((a % n) + n) % n;
  const airborne = c => {
    const st = S(); if (!st.atmos || G.lab) return; const A = D.AIR[(G.sector || {}).id] || D.AIR.foundry, t = G.time || 0, W = G.viewW + 80, H = G.viewH + 80, x0 = G.cam.x - W / 2, y0 = G.cam.y - H / 2;
    const q = FX.q * (FX.glowQ < 0.6 ? 0.5 : 1) * (st.clarity ? 0.4 : 1), n = Math.round(A.n * q); c.save();
    if (FX.glowQ >= 0.6 && !st.clarity) { const a = A.a * (0.55 + 0.45 * Math.sin(t * A.s)), ox = Math.sin(t * A.s * 0.37) * W * 0.28, oy = Math.cos(t * A.s * 0.29) * H * 0.25, s = FX.glow(A.l, 128), r = W * 0.62; add(c); c.globalAlpha = Math.max(0, a); c.drawImage(s, G.cam.x + ox - r, G.cam.y + oy - r, r * 2, r * 2); src(c); }
    if (A.k === 'spark') add(c); c.fillStyle = A.c; c.strokeStyle = A.c; c.lineWidth = 1.2; c.beginPath();
    for (let i = 0; i < n; i++) {
      const d = 0.5 + seedOf(i, 1), sw = Math.sin(t * (0.6 + seedOf(i, 2)) + i) * 14, x = x0 + mod(seedOf(i, 3) * W + t * A.v[0] * d - G.cam.x * (d - 0.5) * 0.4 + sw - x0, W), y = y0 + mod(seedOf(i, 4) * H + t * A.v[1] * d - G.cam.y * (d - 0.5) * 0.4 - y0, H);
      if (A.k === 'sleet') { c.moveTo(x, y); c.lineTo(x + A.v[0] * 0.045 * d, y + A.v[1] * 0.045 * d); }
      else if (A.k === 'spark') { const f = 0.5 + 0.5 * Math.sin(t * 5 + i * 2.4); c.moveTo(x, y); c.lineTo(x - A.v[0] * 0.08 * f, y - A.v[1] * 0.08 * f); }
      else { const r = (A.k === 'ash' ? 1.8 : 1.3) * d; c.rect(x - r / 2, y - r / 2, r * (A.k === 'ash' ? 1.6 : 1), r); }
    }
    c.globalAlpha = (A.k === 'spark' ? 0.55 : A.k === 'sleet' ? 0.3 : 0.38) * Math.min(1, 0.5 + 0.5 * FX.dim); if (A.k === 'sleet' || A.k === 'spark') c.stroke(); else c.fill();
    c.restore();
  };

  // =====================================================================================================
  // C. Cover, squads, objectives
  // =====================================================================================================
  const wallDraw = (c, w) => {
    const x = w.x - w.w / 2, y = w.y - w.h / 2, k = Math.max(0, w.hp / F.WALL_HP), side = 11, acc = ((G.sector || {}).floor || {}).accent || '#d9a227', horiz = w.w > w.h;
    c.fillStyle = 'rgba(0,0,0,0.42)'; c.fillRect(x + 6, y + 10, w.w, w.h + 4);
    c.fillStyle = '#12100d'; c.fillRect(x, y + w.h - side, w.w, side); // front face
    const lit = c.createLinearGradient(x, y, x + w.w, y + w.h); lit.addColorStop(0, '#57504a'); lit.addColorStop(1, '#332e28'); c.fillStyle = lit; c.fillRect(x, y, w.w, w.h - side); c.fillStyle = '#7d7263'; c.fillRect(x, y, w.w, 2); // top face, lit edge
    c.fillStyle = '#241f1a'; if (horiz) for (let i = 1; i < 4; i++) c.fillRect(x + w.w * i / 4 - 1, y + 3, 2, w.h - side - 3); else for (let i = 1; i < 4; i++) c.fillRect(x + 2, y + (w.h - side) * i / 4 - 1, w.w - 4, 2);
    c.fillStyle = LL.D253.tape(c, acc, '#12100b'); const m = 26; if (horiz) { for (const s of [x, x + w.w - m]) c.fillRect(s, y + 2, m, w.h - side - 2); } else for (const s of [y + 2, y + w.h - side - m]) c.fillRect(x, s, w.w, m); // hazard ends
    c.fillStyle = '#8d6a2c'; c.fillRect(x + 4, y + w.h - side + 5, w.w - 8, 1);
    if (k < 0.75) { c.strokeStyle = 'rgba(8,8,8,0.85)'; c.lineWidth = 2; c.beginPath(); const n = k < 0.35 ? 5 : k < 0.55 ? 3 : 2; for (let i = 0; i < n; i++) { const px = x + w.w * seedOf(i, w.seed), py = y + (w.h - side) * seedOf(i, w.seed + 1); c.moveTo(px, py); c.lineTo(px + 15 * (seedOf(i, 7) - 0.5) * 2, py + 12 * (seedOf(i, 8) - 0.5) * 2); c.lineTo(px + 22 * (seedOf(i, 9) - 0.5) * 2, py + 14); } c.stroke(); }
  };
  const tankDraw = (c, k) => {
    const T = F.TANK[k.k], hot = k.fuse > 0;
    if (hot) { const f = 1 - k.fuse / F.FUSE; c.fillStyle = FX.rgba(PAL.telegraph, 0.08 + 0.12 * f); c.beginPath(); c.arc(k.x, k.y, T.r, 0, TAU); c.fill(); c.strokeStyle = FX.rgba(PAL.telegraph, 0.9); c.lineWidth = 2; c.setLineDash([10, 7]); c.beginPath(); c.arc(k.x, k.y, T.r, 0, TAU); c.stroke(); c.setLineDash([]); c.strokeStyle = '#ffe2c8'; c.lineWidth = 3; c.beginPath(); c.arc(k.x, k.y, T.r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.stroke(); }
    const j = hot ? U.rand(-1.5, 1.5) : 0; c.save(); c.translate(k.x + j, k.y);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(4, 7, k.r * 1.05, k.r * 0.85, 0, 0, TAU); c.fill();
    c.fillStyle = '#1b1814'; c.beginPath(); c.arc(0, 0, k.r, 0, TAU); c.fill(); c.fillStyle = hot && Math.sin(G.time * 40) > 0 ? '#fff0d0' : '#4f4840'; c.beginPath(); c.arc(0, -1, k.r - 3, 0, TAU); c.fill();
    c.strokeStyle = T.col; c.lineWidth = 4; c.beginPath(); c.arc(0, -1, k.r - 7, 0, TAU); c.stroke();
    c.fillStyle = '#15120e'; c.beginPath(); c.arc(0, -1, 7, 0, TAU); c.fill(); c.fillStyle = T.col;
    if (k.k === 'fuel') { c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 3); c.lineTo(-5, 3); c.closePath(); c.fill(); } else if (k.k === 'coolant') { c.fillRect(-1, -7, 2, 12); c.fillRect(-6, -2, 12, 2); } else { c.beginPath(); c.moveTo(2, -7); c.lineTo(-4, 0); c.lineTo(0, 0); c.lineTo(-2, 5); c.lineTo(4, -2); c.lineTo(0, -2); c.closePath(); c.fill(); }
    c.restore();
  };
  const crateDraw = (c, k) => { c.save(); c.translate(k.x, k.y); c.rotate(k.a); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-14, -10, 34, 28); c.fillStyle = '#4a4230'; c.fillRect(-18, -14, 34, 26); c.fillStyle = '#5d533c'; c.fillRect(-18, -14, 34, 4); c.strokeStyle = '#1c1912'; c.lineWidth = 2; c.strokeRect(-18, -14, 34, 26); c.beginPath(); c.moveTo(-7, -14); c.lineTo(-7, 12); c.moveTo(5, -14); c.lineTo(5, 12); c.stroke(); c.fillStyle = '#c9b48a'; c.fillRect(-3, -4, 5, 6); c.restore(); };
  const crawlerDraw = (c, o) => {
    const t = o.in ? G.time * 30 : 0;
    c.strokeStyle = FX.rgba('#ffcf6a', 0.28); c.lineWidth = 3; c.setLineDash([14, 12]); c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x1, o.y1); c.stroke(); c.setLineDash([]);
    c.strokeStyle = FX.rgba('#ffcf6a', 0.7); c.lineWidth = 3; c.strokeRect(o.x1 - 26, o.y1 - 26, 52, 52); c.strokeStyle = FX.rgba(o.in ? '#9fe06b' : '#ffcf6a', 0.35); c.lineWidth = 2; c.beginPath(); c.arc(o.x, o.y, F.OBJ.crawler.near, 0, TAU); c.stroke();
    c.save(); c.translate(o.x, o.y); c.rotate(o.ang); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-42, -24, 92, 58);
    for (const s of [-1, 1]) { c.fillStyle = '#15120e'; c.fillRect(-46, s * 25 - 8, 92, 16); c.fillStyle = '#403a32'; for (let i = 0; i < 7; i++) c.fillRect(-46 + mod(i * 13.2 + t, 90), s * 25 - 7, 5, 14); }
    c.fillStyle = '#5a5138'; c.fillRect(-40, -20, 80, 40); c.fillStyle = '#6d6244'; c.fillRect(-40, -20, 80, 4); c.fillStyle = '#2a2d2c'; c.fillRect(16, -15, 20, 30); c.fillStyle = '#ffd88a'; c.fillRect(31, -11, 4, 22); c.fillStyle = '#d9a227'; for (let i = 0; i < 3; i++) c.fillRect(-34 + i * 15, -13, 11, 26); c.fillStyle = '#1c1912'; for (let i = 0; i < 3; i++) c.fillRect(-34 + i * 15, -2, 11, 3); c.restore();
    const k = Math.max(0, o.hp / 100); c.fillStyle = 'rgba(8,8,8,0.85)'; c.fillRect(o.x - 42, o.y - 50, 84, 9); c.fillStyle = k < 0.35 ? '#e2503a' : '#9fe06b'; c.fillRect(o.x - 40, o.y - 48, 80 * k, 5);
  };
  const relayDraw = (c, o) => {
    const r = F.OBJ.relay.r, col = o.in ? '#9fe06b' : '#ffcf6a'; c.fillStyle = FX.rgba(col, 0.06); c.beginPath(); c.arc(o.x, o.y, r, 0, TAU); c.fill(); c.strokeStyle = FX.rgba(col, 0.7); c.lineWidth = 2; c.setLineDash([12, 8]); c.lineDashOffset = -G.time * 14; c.beginPath(); c.arc(o.x, o.y, r, 0, TAU); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    c.strokeStyle = '#9fe06b'; c.lineWidth = 6; c.beginPath(); c.arc(o.x, o.y, r - 8, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, o.p)); c.stroke();
    c.save(); c.translate(o.x, o.y); c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-14, -8, 40, 32); c.fillStyle = '#2b2620'; c.fillRect(-18, -14, 36, 30); c.fillStyle = '#5c5246'; c.fillRect(-18, -14, 36, 5); c.fillStyle = '#857a68'; c.fillRect(-3, -46, 6, 38); c.fillRect(-14, -44, 28, 4); c.fillRect(-10, -34, 20, 3); add(c); FX.drawGlow(c, col, 0, -48, 16 + 5 * Math.sin(G.time * 6)); src(c); c.restore();
  };
  const canDraw = (c, k, i) => {
    const W = F.REWARDS[k.k], b = Math.sin(G.time * 4 + i * 2) * 3; c.strokeStyle = FX.rgba(W.col, 0.8); c.lineWidth = 2.5; c.beginPath(); c.arc(k.x, k.y, 30, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, G.f22.canT / 14)); c.stroke();
    c.save(); c.translate(k.x, k.y - 4 + b); add(c); FX.drawGlow(c, W.col, 0, 0, 40); src(c); c.fillStyle = '#1b1814'; c.fillRect(-11, -16, 22, 32); c.fillStyle = W.col; c.fillRect(-11, -8, 22, 5); c.fillRect(-11, 5, 22, 5); c.fillStyle = '#6b6152'; c.fillRect(-8, -20, 16, 5); c.restore();
    c.textAlign = 'center'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.font = 'bold 17px ' + FONT; c.strokeText(W.name, k.x, k.y - 58); c.fillStyle = '#fff0c0'; c.fillText(W.name, k.x, k.y - 58); c.font = 'bold 13px ' + FONT; c.strokeText(W.txt(), k.x, k.y - 41); c.fillStyle = '#d8cfb8'; c.fillText(W.txt(), k.x, k.y - 41);
  };
  R.fieldArt = { wall: wallDraw, tank: tankDraw, crate: crateDraw, crawler: crawlerDraw, relay: relayDraw }; // also used by the Codex pictures
  const baseUnder = R.drawEndgameUnder;
  R.drawEndgameUnder = c => {
    if (baseUnder) baseUnder(c); const f = G.f22; if (!f || G.state === 'menu') return;
    for (const sq of f.squads) { // a formation reads as one unit while it holds
      if (!sq.on) continue; c.strokeStyle = 'rgba(255,106,61,0.3)'; c.lineWidth = 2; c.setLineDash([5, 7]); c.beginPath(); let p = null; for (const e of sq.m) { if (e.dead) continue; if (p) { c.moveTo(p.x, p.y); c.lineTo(e.x, e.y); } p = e; } c.stroke(); c.setLineDash([]);
    }
    const o = f.obj; if (o && o.k === 'relay') relayDraw(c, o);
    for (const k of f.cover) { if (k.gone || !G.vis(k.x, k.y, 230)) continue; if (k.t === 'wall') wallDraw(c, k); else if (k.t === 'tank') tankDraw(c, k); else crateDraw(c, k); }
    if (o && o.k === 'crawler') crawlerDraw(c, o);
    f.cans.forEach((k, i) => canDraw(c, k, i));
  };
  const baseOver = R.drawEndgameOver;
  R.drawEndgameOver = c => {
    if (baseOver) baseOver(c); if (!G.player || G.state === 'menu') return;
    const o = G.f22 && G.f22.obj;
    if (o && o.e && !o.e.dead) { const e = o.e; c.strokeStyle = FX.rgba('#ffcf6a', 0.6 + 0.3 * Math.sin(G.time * 8)); c.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.arc(e.x, e.y, e.r + 14, a - 0.35, a + 0.35); c.stroke(); } const k = Math.max(0, e.hp / e.max); c.fillStyle = 'rgba(8,8,8,0.85)'; c.fillRect(e.x - 32, e.y - e.r - 24, 64, 8); c.fillStyle = '#ffcf6a'; c.fillRect(e.x - 30, e.y - e.r - 22, 60 * k, 4); }
    airborne(c);
  };
  // objective markers (numbers, arrows, light, edge plates) are drawn by draw26.js
  // the courier: a lean runner with a signal pack
  D.kinds = { courier: (c, e, col, dk, core) => {
    c.rotate(e.ang); const leg = Math.sin(G.time * 26) * 7; c.strokeStyle = '#1c1814'; c.lineWidth = 4; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(-2, s * 6); c.lineTo(6 + leg * s, s * 14); c.lineTo(14 + leg * s, s * 12); } c.stroke();
    c.fillStyle = dk; c.beginPath(); c.moveTo(e.r + 7, 0); c.lineTo(2, -e.r * 0.75); c.lineTo(-e.r, -e.r * 0.5); c.lineTo(-e.r, e.r * 0.5); c.lineTo(2, e.r * 0.75); c.closePath(); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(e.r + 3, 0); c.lineTo(1, -e.r * 0.5); c.lineTo(-e.r * 0.7, -e.r * 0.3); c.lineTo(-e.r * 0.7, e.r * 0.3); c.lineTo(1, e.r * 0.5); c.closePath(); c.fill();
    c.fillStyle = '#2b2620'; c.fillRect(-e.r - 4, -8, 13, 16); c.fillStyle = '#857a68'; c.fillRect(-e.r - 2, -1.5, 9, 3); if (Math.sin(G.time * 12) > 0) core(-e.r + 2, 0, 3, '#ffcf6a');
  } };
  R.drawKind = (c, e, col, dk, core) => { const f = D.kinds[e.type]; if (!f) return false; f(c, e, col, dk, core); return true; };

  // =====================================================================================================
  // D. Commander arrival and breakup
  // =====================================================================================================
  R.drawArrive = (c, e, drawEnemy) => {
    const T = F.ARRIVE, k = U.clamp((T - e.arrT) / (T * 0.65), 0, 1), z = 1 - k * k; // 0 = landed
    c.fillStyle = 'rgba(0,0,0,' + (0.15 + 0.35 * k) + ')'; c.beginPath(); c.ellipse(e.x, e.y + 6, e.r * (0.5 + 0.8 * k), e.r * (0.35 + 0.6 * k), 0, 0, TAU); c.fill();
    c.strokeStyle = FX.rgba(PAL.telegraph, 0.8); c.lineWidth = 2; c.setLineDash([10, 7]); c.beginPath(); c.arc(e.x, e.y, e.r * 1.4, 0, TAU); c.stroke(); c.setLineDash([]);
    c.save(); c.globalAlpha = Math.min(1, 0.25 + k); c.translate(e.x, e.y - z * 420); c.scale(1 + z * 0.8, 1 + z * 0.8); c.translate(-e.x, -e.y); drawEnemy(e); c.restore();
    if (z > 0.02) { add(c); FX.drawGlow(c, '#ff8a3d', e.x, e.y - z * 420 + e.r, e.r * 1.2); src(c); }
  };
  const W22 = D.wrecks = [];
  G.breakup = (e, k) => {
    if (G.lab) return false; G.hitstop = Math.max(G.hitstop, 0.08); G.shake(9 * k); FX.explosion(e.x, e.y, 70 * k, '#ffb04a'); play('breakup');
    const g = Object.assign({}, e, { flash: 0, hp: e.max, mini: false, elite: false, fx: null, affix: null, burnT: 0, frozenT: 0, chillT: 0, stunT: 0, drT: 0, apex: false, lieutenant: false, guarded: false, enraged: false, vent: 0, arrT: 0, act: null, state: 'chase' });
    W22.push({ e: g, k, t: 0, T: 0.6 + 0.35 * k, n: 0, a: Math.random() * TAU }); if (W22.length > 4) W22.shift(); return true;
  };
  const updateWrecks = dt => {
    for (let i = W22.length - 1; i >= 0; i--) {
      const w = W22[i], e = w.e; w.t += dt; const stage = Math.floor(w.t / (w.T / 5));
      if (stage > w.n && w.n < 4) { w.n++; const a = w.a + w.n * 2.4, x = e.x + Math.cos(a) * e.r * 0.8, y = e.y + Math.sin(a) * e.r * 0.8; FX.explosion(x, y, 46 * w.k + 14, w.n % 2 ? '#ff8a3d' : hex6(e.color)); FX.burst(x, y, '#3a2c22', 6, 1.3, 0.7, 4); G.shake(5 * w.k); play('breakup'); }
      if (w.t < w.T) continue;
      W22.splice(i, 1); FX.explosion(e.x, e.y, 160 * w.k, '#ffb04a', true); G.shake(15 * w.k); play('commanderBlow', true);
      for (const [r0, r1, life, wd, col] of [[20, 420, 0.9, 10, '#fff0c0'], [10, 600, 1.2, 4, '#ff8a3d']]) FX.ring(e.x, e.y, col, r0, r1 * w.k, life, wd);
      e.boss = true; e.heavy = true; D.stampWreck(e); D.stampScorch(e.x, e.y, e.r * 2.6, 0.55);
    }
  };
  R.drawWrecks = (c, drawEnemy) => {
    for (const w of W22) { // the hull splits into three wedges that drift apart
      const e = w.e, k = w.t / w.T, off = k * k * e.r * 0.8, R2 = e.r * 2.4;
      for (let i = 0; i < 3; i++) { const a = w.a + i * TAU / 3; c.save(); c.translate(Math.cos(a) * off + U.rand(-2, 2), Math.sin(a) * off + U.rand(-2, 2)); c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, R2, a - TAU / 6, a + TAU / 6); c.closePath(); c.clip(); c.globalAlpha = 1 - k * 0.35; drawEnemy(e); c.restore(); }
      add(c); FX.drawGlow(c, '#ff8a3d', e.x, e.y, e.r * (0.7 + 1.5 * k)); FX.drawGlow(c, '#fff4d6', e.x, e.y, e.r * 0.9 * k); src(c);
    }
  };

  // =====================================================================================================
  // E. Hit marks by damage type
  // =====================================================================================================
  const TYPE = { scatter: 'ball', hellfire: 'heat', cataclysm: 'heat', mortar: 'heat', seeker: 'heat', ionbeacon: 'heat', cryo: 'cold', arcwelder: 'arc', orbit: 'arc', glaive: 'arc', repulsor: 'arc', helios: 'ball', raillance: 'arc', storm: 'arc', tesla: 'arc', valkyrie: 'arc', abszero: 'cold', orbital: 'heat', zerohour: 'heat', hellstorm: 'heat', solstice: 'heat' };
  const byKind = { flak: 'heat', bomblet: 'heat', missile: 'heat', shard: 'cold', prism: 'arc' };
  D.typeOf = (key, kind) => byKind[kind] || TYPE[key] || 'ball';
  let budget = 0;
  D.mark = (type, x, y, a, crit) => {
    if (budget <= 0 || !G.vis(x, y, 20)) return false; budget--;
    const c = Math.cos(a), s = Math.sin(a);
    if (type === 'heat') { FX.add({ x, y, vx: 0, vy: -10, life: 0.16, max: 0.16, size: crit ? 26 : 17, color: '#ff8a3d', drag: 0, kind: 'flash' }); for (let i = 0; i < (crit ? 5 : 2); i++) FX.add({ x: x + U.rand(-5, 5), y, vx: U.rand(-45, 45), vy: U.rand(-120, -50), life: 0.45, max: 0.45, size: 2.2, color: i % 2 ? '#ffcf6a' : '#ff7a2a', drag: 2, kind: 'streak' }); }
    else if (type === 'cold') { for (let i = 0; i < (crit ? 6 : 3); i++) { const b = i / (crit ? 6 : 3) * TAU + a; FX.add({ x: x + Math.cos(b) * 3, y: y + Math.sin(b) * 3, vx: Math.cos(b) * 210, vy: Math.sin(b) * 210, life: 0.2, max: 0.2, size: 1.6, color: '#eaf4ef', drag: 11, kind: 'streak' }); } FX.ring(x, y, '#c8e0dc', 3, crit ? 22 : 13, 0.18, 1.5); }
    else if (type === 'arc') { for (let i = 0; i < (crit ? 3 : 1); i++) { const b = a + U.rand(-1.3, 1.3), d = U.rand(20, 34); FX.arc(x, y, x + Math.cos(b) * d, y + Math.sin(b) * d, '#8fd6d8', 0.1, 4); } FX.add({ x, y, vx: 0, vy: 0, life: 0.08, max: 0.08, size: 12, color: '#d8f0f0', drag: 0, kind: 'flash' }); }
    else { for (let i = 0; i < (crit ? 5 : 2); i++) { const b = a + Math.PI + U.rand(-0.7, 0.7), v = U.rand(180, 380); FX.add({ x, y, vx: Math.cos(b) * v, vy: Math.sin(b) * v, life: 0.16, max: 0.16, size: 1.8, color: i ? '#ffe2a0' : '#fff8e8', drag: 7, kind: 'streak' }); } if (crit) FX.add({ x: x - c * 2, y: y - s * 2, vx: 0, vy: 0, life: 0.07, max: 0.07, size: 14, color: '#fff4d6', drag: 0, kind: 'flash' }); }
    return true;
  };
  FX.impact = (s, e) => { D.shot = true; const d = Math.hypot(s.vx, s.vy) || 1, a = Math.atan2(s.vy, s.vx); return D.mark(D.typeOf(s.src, s.kind), e.x - s.vx / d * e.r * 0.7, e.y - s.vy / d * e.r * 0.7, a, s.crit); };
  const baseHurt = G.hurtEnemy; // hits without a round (beams, fields, chains): one mark per hostile every 0.14 s
  G.hurtEnemy = (e, dmg, o) => {
    const shot = D.shot; D.shot = false; const r = baseHurt(e, dmg, o); if (shot || !e || !(r > 0) || (o && o.blast) || G.lab) return r;
    const t = G.time || 0; if ((e.mk22 || 0) > t) return r; const w = G.tpCtx, key = w ? (w.evo && LL.WEAPONS[w.id] ? LL.WEAPONS[w.id].evo : w.id) : null, kd = o && o.kind;
    const type = kd === 'burn' ? 'heat' : kd === 'cryo' ? 'cold' : key ? D.typeOf(key) : null; if (!type) return r;
    e.mk22 = t + 0.14; D.mark(type, e.x + U.rand(-e.r, e.r) * 0.5, e.y + U.rand(-e.r, e.r) * 0.5, Math.random() * TAU, o && o.crit); return r;
  };

  D.update = dt => { frameN = 0; budget = Math.round(20 * FX.q); updateWrecks(dt); };
  const baseNew = G.newRun;
  G.newRun = (...a) => { W22.length = 0; dark = new Map(); brass = 0; frameN = 0; budget = 20; if (dirty && R.dropFloor) { R.dropFloor(); dirty = false; } return baseNew(...a); };
})(window.LL);

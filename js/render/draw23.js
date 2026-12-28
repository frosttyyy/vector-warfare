// VECTOR WARFARE v2.3.0 — class identity rendering (LL.D23). Loads after draw22.js.
// A. Loadout on the Operator: Primary barrel, plating, set stripe, SS / SSS trim. B. Hull damage. C. Class abilities. D. Commander scars.
(function (LL) {
  const D = LL.D23 = {}, R = LL.Render, G = LL.G, U = LL.U, FX = LL.FX, Q = LL.Q23, PAL = LL.PAL, TAU = U.TAU, S = () => LL.Save.data;
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };
  const RAR = r => (LL.PAL.rarity && LL.PAL.rarity[r]) || '#8e9a9c';

  // =====================================================================================================
  // A. Loadout. Read once per run (gear cannot change during one); the barrel also follows evolution.
  //    Barrel shape per weapon: a new Primary needs a row here, otherwise it gets the standard rotary barrel.
  // =====================================================================================================
  D.BARREL = {
    pulse: 'rail', chrono: 'rail', nullmeridian: 'lance', escapement: 'escape', scatter: 'bore', tri: 'triple', arcwelder: 'prong', razor: 'disc', glaive: 'disc', cryo: 'nozzle', magspike: 'spike', ionbeacon: 'dish',
    seeker: 'pod', repulsor: 'ring', voidcore: 'mortar', mortar: 'mortar', sovereign: 'blades', cataclysm: 'siege'
  };
  let gear = null;
  D.readGear = () => {
    gear = { set: null, plate: null, plateSS: false, thr: null, core: null, sss: false, ss: false };
    try {
      const L = LL.Loadout, items = L.equippedItems(), by = s => items.find(i => i.slot === s), cnt = L.setCounts(), top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0], w = by('weapon');
      if (top && cnt[top] >= 2 && LL.SETS[top]) gear.set = { col: LL.SETS[top].color, n: cnt[top] };
      const ss = i => !!i && (LL.Grade.isSS(i) || LL.Grade.of(i) === 'sss' || !!i.ssg), p = by('plating'), t = by('thruster'), c = by('core');
      if (p) { gear.plate = RAR(p.rarity); gear.plateSS = ss(p); } if (t) gear.thr = ss(t) ? '#ffd36b' : RAR(t.rarity); if (c) gear.core = ss(c) ? '#ff4d6d' : RAR(c.rarity);
      const wd = w && LL.WEAPONS[w.weapon]; gear.sss = !!((w && LL.Grade.of(w) === 'sss') || (wd && wd.sss)); gear.ss = !gear.sss && !!((wd && wd.ss) || items.some(ss));
    } catch (err) { console.warn('loadout art', err); }
    return gear;
  };
  D.gear = () => gear;
  const GUN = '#2a2414', GUN2 = '#4a3c22', EDGE = '#6d5a34';
  const box = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  // drawn in the Operator's own frame (+x is forward); r = Operator radius, k = recoil offset, col = weapon colour, on = evolved
  D.shape = {
    rail: (c, r, k, col, on) => { box(c, 2 + k * 0.5, -4, r + 4, 8, GUN); box(c, r - 2 + k, -4.5, on ? 24 : 19, 2.6, GUN2); box(c, r - 2 + k, 1.9, on ? 24 : 19, 2.6, GUN2); box(c, r + k, -0.8, on ? 20 : 15, 1.6, col); },
    lance: (c, r, k, col) => { box(c, 2 + k * 0.5, -6, r + 4, 12, '#1a1012'); for (const s of [-1, 1]) { c.fillStyle = '#4a1a22'; c.beginPath(); c.moveTo(r - 2 + k, s * 7); c.lineTo(r + 26 + k, s * 3); c.lineTo(r - 2 + k, s * 2); c.closePath(); c.fill(); } box(c, r + k, -0.9, 22, 1.8, col); add(c); FX.drawGlow(c, col, r + 20 + k, 0, 11); src(c); },
    bore: (c, r, k, col, on) => { box(c, 2 + k * 0.5, -6, r + 2, 12, GUN); c.fillStyle = GUN2; c.beginPath(); c.moveTo(r + k, -5); c.lineTo(r + 12 + k, on ? -10 : -8); c.lineTo(r + 12 + k, on ? 10 : 8); c.lineTo(r + k, 5); c.closePath(); c.fill(); box(c, r + 10.5 + k, on ? -9 : -7, 2, on ? 18 : 14, col); },
    triple: (c, r, k, col, on) => { box(c, 2 + k * 0.5, -7, r + 2, 14, GUN); for (const y of [-5.5, 0, 5.5]) { box(c, r - 2 + k, y - 1.6, y ? 12 : 17, 3.2, GUN2); box(c, r + (y ? 9 : 14) + k, y - 1.6, 2, 3.2, on ? '#fff0c0' : col); } },
    prong: (c, r, k, col) => { box(c, 2 + k * 0.5, -4, r + 4, 8, GUN); c.strokeStyle = GUN2; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(r + k, s * 3); c.lineTo(r + 7 + k, s * 8); c.lineTo(r + 15 + k, s * 4); c.stroke(); } add(c); FX.drawGlow(c, col, r + 13 + k, 0, 8 + Math.sin(G.time * 22) * 2); src(c); },
    disc: (c, r, k, col, on) => { box(c, 2 + k * 0.5, -5, r + 4, 10, GUN); c.save(); c.translate(r + 9 + k, 0); c.rotate(G.time * 9); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = i % 2 ? 5 : on ? 10 : 8; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.fillStyle = GUN; c.beginPath(); c.arc(0, 0, 2.4, 0, TAU); c.fill(); c.restore(); },
    nozzle: (c, r, k, col) => { box(c, 2 + k * 0.5, -4, r + 2, 8, GUN); box(c, -4, r * 0.45, 12, 6, GUN2); box(c, -2, r * 0.45 + 2, 8, 2, col); c.fillStyle = GUN2; c.beginPath(); c.moveTo(r + k, -3); c.lineTo(r + 11 + k, -6); c.lineTo(r + 11 + k, 6); c.lineTo(r + k, 3); c.closePath(); c.fill(); box(c, r + 10 + k, -5, 1.6, 10, col); },
    spike: (c, r, k, col) => { box(c, 2 + k * 0.5, -5, r + 4, 10, GUN); c.fillStyle = col; c.beginPath(); c.moveTo(r + 2 + k, -3); c.lineTo(r + 21 + k, 0); c.lineTo(r + 2 + k, 3); c.closePath(); c.fill(); box(c, r + k, -6, 4, 12, GUN2); },
    dish: (c, r, k, col) => { box(c, 2 + k * 0.5, -3, r + 6, 6, GUN); c.strokeStyle = GUN2; c.lineWidth = 3.4; c.beginPath(); c.arc(r + 15 + k, 0, 9, Math.PI * 0.62, Math.PI * 1.38); c.stroke(); add(c); FX.drawGlow(c, col, r + 12 + k, 0, 8); src(c); },
    pod: (c, r, k, col, on) => { box(c, 0, -3, r + 8, 6, GUN); for (const s of [-1, 1]) { box(c, 0 + k * 0.6, s * (r * 0.72) - 5, 17, 10, GUN2); for (const y of on ? [-3, 0, 3] : [-2, 2]) box(c, 15 + k * 0.6, s * (r * 0.72) + y - 1, 3, 2, col); } },
    ring: (c, r, k, col) => { box(c, 2 + k * 0.5, -4, r + 2, 8, GUN); c.strokeStyle = GUN2; c.lineWidth = 4; c.beginPath(); c.ellipse(r + 9 + k, 0, 5, 9, 0, 0, TAU); c.stroke(); c.strokeStyle = col; c.lineWidth = 1.4; c.beginPath(); c.ellipse(r + 9 + k, 0, 5, 9, 0, 0, TAU); c.stroke(); },
    mortar: (c, r, k, col, on) => { box(c, 0 + k * 0.5, -7, r + 2, 14, GUN); box(c, r - 2 + k, -7, on ? 16 : 13, 14, GUN2); box(c, r + (on ? 12 : 9) + k, -8, 3, 16, EDGE); c.fillStyle = '#0c0a08'; c.beginPath(); c.arc(r + (on ? 15 : 12) + k, 0, 3.4, 0, TAU); c.fill(); box(c, r + 1 + k, -7, 2, 14, col); },
    blades: (c, r, k, col) => { box(c, 0, -4, r + 4, 8, GUN); for (const s of [-1, 1]) { c.fillStyle = col; c.beginPath(); c.moveTo(4 + k, s * (r - 1)); c.lineTo(r + 22 + k, s * (r * 0.42)); c.lineTo(6 + k, s * (r - 6)); c.closePath(); c.fill(); box(c, -4, s * (r - 3) - 3, 10, 6, GUN2); } },
    escape: (c, r, k, col) => { // a clock movement: escape wheel between two steel bridges
      box(c, 1 + k * 0.5, -7, r + 3, 14, '#1a150c'); for (const s of [-1, 1]) { c.fillStyle = '#3d3118'; c.beginPath(); c.moveTo(r - 4 + k, s * 9); c.lineTo(r + 19 + k, s * 7); c.lineTo(r + 23 + k, s * 3); c.lineTo(r - 4 + k, s * 4); c.closePath(); c.fill(); box(c, r - 2 + k, s * 7 - 0.7, 20, 1.4, '#a8863a'); }
      const e = G.t27 ? G.t27.e : 0; c.save(); c.translate(r + 10 + k, 0); c.rotate(Math.floor(G.time * 8) * TAU / 24); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, q = i % 2 ? 5.4 : 8.6; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.fillStyle = '#1a150c'; c.fillRect(-3, -3, 6, 6); c.fillStyle = '#fff6d0'; c.fillRect(-1, -1, 2, 2); c.restore();
      add(c); FX.drawGlow(c, col, r + 10 + k, 0, 9 + 11 * e); src(c);
    },
    siege: (c, r, k, col) => { box(c, 0 + k * 0.5, -8, r + 4, 16, '#1c1210'); for (const s of [-1, 1]) box(c, r - 2 + k, s * 6 - 2.4, 18, 4.8, GUN2); box(c, r + 14 + k, -9, 3, 18, EDGE); add(c); FX.drawGlow(c, col, r + 6 + k, 0, 10 + Math.sin(G.time * 9) * 2); src(c); }
  };
  // returns true when it drew the Primary (draw.js then skips its standard barrel)
  R.drawPrimary = (c, P, kick) => {
    const w = G.weapons && G.weapons[0], f = w && D.shape[D.BARREL[w.id]]; if (!f) return false;
    f(c, P.r, kick, (G.weaponDef(w) || {}).color || PAL.player, !!w.evo); return true;
  };
  // plates and set stripe over the hull, before the barrel
  R.drawRig = (c, P, op) => {
    const g = gear, r = P.r, st = G.q23 ? G.q23.stage : 0; if (!g) return;
    if (g.thr) for (const s of [-1, 1]) { box(c, -r - 3.6, s * r * 0.34 - 2, 3, 4, GUN2); box(c, -r - 4, s * r * 0.34 - 1.6, 1.3, 3.2, g.thr); }
    if (g.plate) for (const s of [-1, 1]) { // side plates: the first is thrown at stage 2, the second at stage 3
      if ((s < 0 && st >= 2) || (s > 0 && st >= 3)) { c.strokeStyle = 'rgba(10,8,6,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * 0.5, s * r * 0.72); c.lineTo(-r * 0.1, s * r * 0.88); c.lineTo(r * 0.3, s * r * 0.66); c.stroke(); continue; }
      c.strokeStyle = g.plateSS ? '#ffd36b' : g.plate; c.lineWidth = g.plateSS ? 1.7 : 1.2; const q = R.opPad(op), X = i => q[i] * r * 0.93, Y = i => s * r * (0.88 + (q[i + 1] - 0.88) * 0.9); c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(2), Y(2)); c.lineTo(X(4), Y(4)); c.lineTo(X(6), Y(6)); c.stroke(); // trim on the pauldron, in the plating's rarity
      if (g.set) { box(c, -r * 0.26, s * r * 0.9 - 0.9, r * 0.36, 1.8, g.set.col); if (g.set.n >= 4) box(c, r * 0.17, s * r * 0.9 - 0.9, 1.8, 1.8, g.set.col); }
    }
    if (g.core) { c.fillStyle = '#0d0b08'; c.beginPath(); c.arc(-r * 0.62, 0, 2.6, 0, TAU); c.fill(); c.fillStyle = g.core; c.beginPath(); c.arc(-r * 0.62, 0, 1.6, 0, TAU); c.fill(); }
    if (st) D.wounds(c, r, st);
  };
  // SSS: fracture shards turning around the hull. Drawn in world space under the shield ring.
  D.aura = (c, P) => {
    const g = gear; if (!g || !g.sss) return; c.save(); c.translate(P.x, P.y);
    if (g.sss) { c.fillStyle = '#e8183a'; for (let i = 0; i < 5; i++) { const a = G.time * 0.8 + i / 5 * TAU, q = P.r + 40 + Math.sin(G.time * 2 + i) * 2; c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.rotate(a + 0.6); c.beginPath(); c.moveTo(-4, -1.4); c.lineTo(4, 0); c.lineTo(-3, 2); c.closePath(); c.fill(); c.restore(); } }
    c.restore();
  };

  // =====================================================================================================
  // B. Hull damage: gashes on the hull and a crimson screen edge that grows below 50% Hull (replaces the full-screen tint)
  // =====================================================================================================
  const GASH = [[[-0.5, -0.4], [-0.15, -0.15], [-0.2, 0.15]], [[0.1, 0.55], [0.3, 0.2], [0.05, 0.05]], [[-0.7, 0.45], [-0.4, 0.2], [-0.45, 0]], [[0.45, -0.5], [0.2, -0.3], [0.3, -0.05]]];
  D.wounds = (c, r, st) => {
    const n = st + 1, pulse = 0.6 + 0.4 * Math.sin(G.time * 11); c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const L = GASH[i]; for (const [w, col] of [[3.4, 'rgba(10,8,6,0.85)'], [1.2, st > 1 ? 'rgba(255,' + (st > 2 ? 90 : 138) + ',50,' + (0.5 + 0.5 * pulse).toFixed(2) + ')' : 'rgba(60,48,34,0.9)']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); L.forEach(([x, y], j) => c[j ? 'lineTo' : 'moveTo'](x * r, y * r)); c.stroke(); } }
    c.lineCap = 'butt';
  };
  let edge = null, eW = 0, eH = 0, eK = 0;
  R.hullEdge = c => {
    const P = G.player, want = P.hp > 0 ? U.clamp((0.5 - P.hp / Math.max(1, P.maxHp)) / 0.4, 0, 1) : 0; eK += (want - eK) * 0.08; if (eK < 0.02) return;
    if (!edge || eW !== G.viewW || eH !== G.viewH) { // quarter-size sprite, rebuilt only when the view changes
      eW = G.viewW; eH = G.viewH; edge = document.createElement('canvas'); const w = edge.width = Math.max(1, Math.round(eW / 4)), h = edge.height = Math.max(1, Math.round(eH / 4)), g = edge.getContext('2d'), d = Math.min(w, h) * 0.3;
      for (const [x0, y0, x1, y1] of [[0, 0, d, 0], [w, 0, w - d, 0], [0, 0, 0, d], [0, h, 0, h - d]]) { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(200,34,24,0.62)'); gr.addColorStop(0.4, 'rgba(180,36,24,0.2)'); gr.addColorStop(1, 'rgba(170,36,24,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    }
    c.globalAlpha = U.clamp(eK * (S().settings.motion && eK > 0.6 ? 0.9 + 0.1 * Math.sin(G.time * 5) : 0.9), 0, 1); c.drawImage(edge, 0, 0, eW, eH); c.globalAlpha = 1;
  };

  // =====================================================================================================
  // C. Class abilities
  // =====================================================================================================
  const under = R.drawEndgameUnder;
  R.drawEndgameUnder = c => {
    if (under) under(c); const q = G.q23; if (!q) return; const N = Q.N, t = G.time;
    if (q.lane) {
      const L = q.lane, w = N.lane.w, len = N.lane.len, k = Math.min(1, L.t * 2, (Q.ABIL.deadeye.dur - L.t) * 6 + 0.2); c.save(); c.translate(L.x, L.y); c.rotate(L.a); c.globalAlpha = k;
      c.fillStyle = 'rgba(232,217,168,0.07)'; c.fillRect(0, -w / 2, len, w); c.strokeStyle = 'rgba(255,226,160,0.6)'; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, s * w / 2); c.lineTo(len, s * w / 2); c.stroke(); }
      c.fillStyle = 'rgba(255,226,160,0.5)'; for (let i = 0; i < 9; i++) { const x = i * 100 + 40; c.fillRect(x, -w / 2, 2, i % 3 ? 9 : 18); c.fillRect(x, w / 2 - (i % 3 ? 9 : 18), 2, i % 3 ? 9 : 18); }
      const sx = (t * 700) % len; c.fillStyle = 'rgba(255,240,200,0.14)'; c.fillRect(sx, -w / 2, 26, w); c.restore();
    }
    if (q.post) {
      const p = q.post, r = N.post.r; c.save(); c.translate(p.x, p.y); c.fillStyle = 'rgba(207,214,220,' + (p.in ? 0.08 : 0.04) + ')'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(207,214,220,0.35)'; c.lineWidth = 2; c.setLineDash([18, 12]); c.lineDashOffset = -t * 20; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.setLineDash([]);
      c.strokeStyle = p.in ? '#f2c14e' : '#cfd6dc'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * U.clamp(p.t / Q.ABIL.baseline.dur, 0, 1)); c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-11, -8, 26, 22); c.fillStyle = '#3a3a34'; c.fillRect(-13, -11, 26, 22); c.fillStyle = '#7d858a'; c.fillRect(-10, -8, 20, 4); c.fillStyle = '#f2c14e'; c.fillRect(-3, -1, 6, 8); c.fillRect(-7, 1.6, 14, 3); c.strokeStyle = '#9aa0a6'; c.lineWidth = 2; c.beginPath(); c.moveTo(11, -10); c.lineTo(17, -28); c.stroke(); c.restore();
      add(c); FX.drawGlow(c, '#f2c14e', p.x + 17, p.y - 28, 7 + Math.sin(t * 6) * 2); src(c);
    }
    for (const m of q.line) { const k = U.clamp(m.t / 0.6, 0, 1); c.fillStyle = '#1b1a12'; c.beginPath(); c.arc(m.x, m.y, 9, 0, TAU); c.fill(); c.fillStyle = '#a3b86c'; c.fillRect(m.x - 6, m.y - 2, 12, 4); c.strokeStyle = 'rgba(255,170,70,' + (0.85 - k * 0.6).toFixed(2) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(m.x, m.y, 12 + k * 44, 0, TAU); c.stroke(); }
  };
  const over = R.drawEndgameOver;
  R.drawEndgameOver = c => {
    if (over) over(c); const q = G.q23, P = G.player; if (!q || !P) return;
    if (q.bar) {
      const b = q.bar, h = Q.N.bar.len / 2, k = b.hp / Q.N.bar.hp; c.save(); c.translate(b.x, b.y); c.rotate(b.a); if (b.t < 1.2 && Math.floor(G.time * 8) % 2) c.globalAlpha = 0.65;
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-4, -h + 5, 18, h * 2); for (let i = 0; i < 5; i++) { const y = -h + i * h * 0.4; c.fillStyle = i % 2 ? '#4a3c22' : '#3c321f'; c.fillRect(-9, y + 1, 18, h * 0.4 - 2); c.fillStyle = '#c9a24a'; c.fillRect(6, y + 1, 3, h * 0.4 - 2); if (k < 0.8 - i * 0.15) { c.fillStyle = '#15110b'; c.fillRect(-5, y + 8, 12, 3); c.fillRect(-1, y + 16, 9, 3); } }
      c.fillStyle = '#0d0b08'; c.fillRect(-15, -h, 3, h * 2); c.fillStyle = k > 0.3 ? '#ffd36b' : '#e8483a'; c.fillRect(-15, -h, 3, h * 2 * U.clamp(k, 0, 1)); c.restore();
    }
    if (q.black > 0) { const k = q.black / Q.ABIL.spectre.dur; c.strokeStyle = 'rgba(223,232,234,0.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(P.x, P.y, P.r + 29, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); c.strokeStyle = 'rgba(184,196,200,0.16)'; c.lineWidth = 1.5; c.beginPath(); c.arc(P.x, P.y, Q.N.black.r, 0, TAU); c.stroke(); }
    D.aura(c, P); const e = G.boss; if (e && e.marked && !e.dead && !(e.arrT > 0) && G.vis(e.x, e.y, e.r + 60)) D.scar(c, e);
  };

  // =====================================================================================================
  // D. Commander scars: a burned gash that depends on the saved seed, one tally mark per win and a crimson brand above the hull
  // =====================================================================================================
  D.scar = (c, e) => {
    const m = e.marked, r = e.r, rnd = i => { const x = Math.sin(m.s * 0.013 + i * 12.9898) * 43758.5453; return x - Math.floor(x); }, a0 = rnd(1) * TAU, pts = [];
    for (let i = 0; i <= 5; i++) { const k = i / 5 * 2 - 1; pts.push([Math.cos(a0) * k * r * 0.78 - Math.sin(a0) * (rnd(i + 2) - 0.5) * r * 0.5, Math.sin(a0) * k * r * 0.78 + Math.cos(a0) * (rnd(i + 2) - 0.5) * r * 0.5]); }
    c.save(); c.translate(e.x, e.y); c.rotate(e.ang || 0); c.lineJoin = 'round';
    for (const [w, col] of [[r * 0.13, 'rgba(12,8,6,0.9)'], [r * 0.045, 'rgba(255,96,56,' + (0.7 + 0.25 * Math.sin(G.time * 4)).toFixed(2) + ')']]) { c.strokeStyle = col; c.lineWidth = Math.max(1.5, w); c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); }
    c.fillStyle = '#e8dcc0'; for (let i = 0; i < m.k; i++) c.fillRect(-r * 0.55 + i * 6, r * 0.42, 2.6, r * 0.2);
    c.restore(); c.fillStyle = '#e8483a'; const y = e.y - r - 24; c.beginPath(); c.moveTo(e.x - 9, y); c.lineTo(e.x + 9, y); c.lineTo(e.x, y + 11); c.closePath(); c.fill(); c.fillStyle = '#1a0b09'; c.fillRect(e.x - 1.2, y + 1.6, 2.4, 5);
  };
})(window.LL);

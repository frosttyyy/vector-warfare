// LAST LIGHT v0.3 — glow sprite cache, particles, rings, lightning arcs
(function (LL) {
  const U = LL.U;
  const FX = LL.FX = { parts: [], rings: [], arcs: [], max: 1800 };
  const rgbCache = {};
  FX.rgb = hex => rgbCache[hex] || (rgbCache[hex] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
  FX.rgba = (hex, a) => { const c = FX.rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; };

  // Pre-rendered radial glow sprite (drawn with 'lighter' composite)
  const glowCache = {};
  // Radii are quantized to ~12% geometric steps so the cache stays small; drawGlow rescales.
  FX.glow = (hex, r) => {
    r = Math.max(4, Math.round(4 * Math.pow(1.12, Math.round(Math.log(Math.max(4, r) / 4) / Math.log(1.12)))));
    const key = hex + r;
    if (glowCache[key]) return glowCache[key];
    const c = document.createElement('canvas'); c.width = c.height = r * 2;
    const g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, FX.rgba(hex, 0.95)); gr.addColorStop(0.18, FX.rgba(hex, 0.55));
    gr.addColorStop(0.5, FX.rgba(hex, 0.14)); gr.addColorStop(1, FX.rgba(hex, 0));
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
    return (glowCache[key] = c);
  };
  FX.glowQ = 1; // 1 high, 0.8 medium, 0.55 low (Settings)
  FX.drawGlow = (ctx, hex, x, y, r) => { if (!(r > 0)) return; if (FX.glowQ < 1) { if (FX.glowQ < 0.6 && r < 9) return; r *= FX.glowQ; } const s = FX.glow(hex, r); ctx.drawImage(s, x - r, y - r, r * 2, r * 2); };

  // ---------------- painted sprites (v2.6.1): one small canvas per shape and color, drawn scaled. No round flat discs any more. ----------------
  const sprites = {}, rnd = n => () => (n = n * 16807 % 2147483647) / 2147483647;
  const lift = (hex, k) => { const c = FX.rgb(hex); return '#' + c.map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0')).join(''); };
  FX.lift = lift;
  FX.sprite = (name, hex, w, h, paint) => { const key = name + hex; if (sprites[key]) return sprites[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); paint(g, hex, rnd(name.length * 131 + w)); return (sprites[key] = c); };
  const soft = (g, x, y, r, hex, a) => { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, FX.rgba(hex, a)); k.addColorStop(0.55, FX.rgba(hex, a * 0.45)); k.addColorStop(1, FX.rgba(hex, 0)); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); };
  // a pressure wave: sharp front, thin haze behind it, torn at the edge
  const WAVE = (g, hex, r) => {
    const k = g.createRadialGradient(96, 96, 0, 96, 96, 96); for (const [o, a] of [[0, 0], [0.62, 0], [0.86, 0.06], [0.945, 0.24], [0.968, 1], [0.983, 0.4], [1, 0]]) k.addColorStop(o, FX.rgba(o === 0.968 ? lift(hex, 0.35) : hex, a)); g.fillStyle = k; g.fillRect(0, 0, 192, 192);
    g.globalCompositeOperation = 'destination-out'; g.lineCap = 'butt'; for (let i = 0; i < 70; i++) { const a = r() * U.TAU, q = 58 + r() * 24, l = 14 + r() * 34; g.strokeStyle = 'rgba(0,0,0,' + (0.15 + r() * 0.5) + ')'; g.lineWidth = 1 + r() * 7; g.beginPath(); g.moveTo(96 + Math.cos(a) * q, 96 + Math.sin(a) * q); g.lineTo(96 + Math.cos(a) * (q + l), 96 + Math.sin(a) * (q + l)); g.stroke(); } g.globalCompositeOperation = 'source-over';
  };
  // a blast flash: a hot middle and uneven tongues
  const FLASH = (g, hex, r) => {
    soft(g, 96, 96, 88, hex, 0.3); for (let i = 0; i < 17; i++) { const a = i / 17 * U.TAU + r() * 0.3, l = 38 + r() * 56, w = 4 + r() * 9, c = Math.cos(a), s = Math.sin(a), k = g.createLinearGradient(96, 96, 96 + c * l, 96 + s * l); k.addColorStop(0, FX.rgba(lift(hex, 0.3), 0.5)); k.addColorStop(1, FX.rgba(hex, 0)); g.fillStyle = k; g.beginPath(); g.moveTo(96 - s * w, 96 + c * w); g.lineTo(96 + c * l, 96 + s * l); g.lineTo(96 + s * w, 96 - c * w); g.fill(); }
    soft(g, 96, 96, 22, '#fff6e0', 0.9);
  };
  // smoke or flame: a clump of soft lobes, lit from the top left
  const PUFF = (g, hex, r) => { for (let i = 0; i < 15; i++) { const a = r() * U.TAU, d = r() * 26, q = 14 + r() * 16; soft(g, 48 + Math.cos(a) * d, 48 + Math.sin(a) * d, q, lift(hex, i % 3 ? -0.25 + r() * 0.2 : 0.16), 0.36); } soft(g, 38, 36, 22, lift(hex, 0.35), 0.2); };
  FX.wave = hex => FX.sprite('wave', hex, 192, 192, WAVE);
  FX.flare = hex => FX.sprite('flash', hex, 192, 192, FLASH);
  FX.puff = (hex, n) => FX.sprite(n === 1 ? 'puffa' : n === 2 ? 'puffbb' : 'puf', hex, 96, 96, PUFF);
  // a muzzle blast along +x: the tongue, two side jets and a hot throat
  FX.blast = hex => FX.sprite('muz', hex, 128, 96, g => { const jet = (a, l, w, c, al) => { g.save(); g.translate(18, 48); g.rotate(a); const k = g.createLinearGradient(0, 0, l, 0); k.addColorStop(0, FX.rgba(c, al)); k.addColorStop(0.5, FX.rgba(c, al * 0.7)); k.addColorStop(1, FX.rgba(c, 0)); g.fillStyle = k; g.beginPath(); g.moveTo(-4, -w * 0.4); g.lineTo(l * 0.3, -w); g.lineTo(l * 0.55, -w * 0.45); g.lineTo(l, 0); g.lineTo(l * 0.55, w * 0.45); g.lineTo(l * 0.3, w); g.lineTo(-4, w * 0.4); g.fill(); g.restore(); }; jet(0.95, 46, 7, hex, 0.6); jet(-0.95, 46, 7, hex, 0.6); jet(0, 108, 19, hex, 0.65); jet(0, 78, 10, lift(hex, 0.45), 0.9); jet(0, 46, 5, '#ffffff', 1); soft(g, 20, 48, 20, lift(hex, 0.6), 0.9); });
  const hexOf = c => c.length === 7 && c[0] === '#' ? c : '#ffd8a0';

  FX.add = p => { if (FX.parts.length < FX.max * FX.q) FX.parts.push(p); };
  // v0.3.3 Projectile & VFX intensity (settings.vfx 0.25–1): scales additive opacity and particle density
  FX.dim = 1; // v2.0.6: Combat clarity dims your own effects while hostile warnings are up (report206.js)
  FX.vfx = () => ((LL.Save && LL.Save.data && LL.Save.data.settings.vfx) || 1) * FX.dim;
  FX.q = 1; // adaptive quality (main.js governor): 0.4–1
  const dens = n => Math.max(1, Math.round(n * (0.35 + 0.65 * FX.vfx()) * FX.q));
  // ejected brass casing (drawn as a small tumbling rectangle in the smoke/debris pass)
  FX.casing = (x, y, ang) => { const a = ang + Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1) + U.rand(-0.3, 0.3), s = U.rand(90, 160); FX.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6, max: 0.6, size: 2, color: '#c9a24a', drag: 5, kind: 'casing', rot: Math.random() * 6 }); };
  FX.burst = (x, y, color, n = 8, power = 1, life = 0.45, size = 2.4) => {
    n = dens(n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * U.TAU, s = (60 + Math.random() * 220) * power;
      FX.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.5 + Math.random() * 0.7), max: life, size: size * (0.6 + Math.random() * 0.8), color, drag: 4, kind: 'streak' });
    }
  };
  FX.cone = (x, y, ang, spread, color, n, power = 1) => {
    n = dens(n);
    for (let i = 0; i < n; i++) {
      const a = ang + (Math.random() - 0.5) * spread, s = (120 + Math.random() * 260) * power;
      FX.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.18 + Math.random() * 0.15, max: 0.3, size: 1.8, color, drag: 7, kind: 'streak' });
    }
  };
  FX.smoke = (x, y, n = 4, color = '#3a3632', size = 14) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * U.TAU, s = 20 + Math.random() * 60;
      FX.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6 + Math.random() * 0.6, max: 1.2, size: size * (0.6 + Math.random() * 0.6), color, drag: 2, kind: 'smoke', grow: 18 });
    }
  };
  FX.ring = (x, y, color, r0, r1, life = 0.35, w = 3) => FX.rings.push({ x, y, color, r0, r1, life, max: life, w, k: FX.shapeOf ? FX.shapeOf() : null, s: Math.random() * 6 }); // k: shock shape (shock27.js), null = plain wave
  FX.muzzle = (x, y, ang, color, size) => FX.add({ x, y, vx: 0, vy: 0, life: 0.075, max: 0.075, size, color, drag: 0, kind: 'muzzle', a: ang, f: Math.random() < 0.5 ? 1 : -1 });
  // four-point spark: two crossed streaks that shoot out and die
  FX.spark4 = (x, y, color, r) => { for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; FX.add({ x, y, vx: Math.cos(a) * r * 9, vy: Math.sin(a) * r * 9, life: 0.22, max: 0.22, size: 4, color, drag: 6, kind: 'streak' }); } };
  FX.explosion = (x, y, r, color = '#ff8a3d', big = false) => { // flash, pressure wave, rolling flame that burns out into smoke, sparks and hot scrap
    FX.ring(x, y, color, r * 0.2, r * 1.1, big ? 0.5 : 0.32, big ? 6 : 3);
    let lit = 0; for (const p of FX.parts) if (p.kind === 'flash' && p.size > 40) lit++; // blasts on top of each other share the light, so a barrage does not turn the screen white
    FX.add({ x, y, vx: 0, vy: 0, life: 0.16, max: 0.16, size: r * (big ? 1.2 : 1.05), color: hexOf(color), drag: 0, kind: 'flash', a: Math.random() * 6, s: 1 / (1 + lit * 0.8) });
    for (let i = dens(big ? 8 : 3); i > 0; i--) { const a = Math.random() * U.TAU, d = Math.random() * r * 0.42, v = r * (0.5 + Math.random() * 1.3), l = 0.32 + Math.random() * (big ? 0.5 : 0.26); FX.add({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 12, life: l, max: l, size: Math.min(46, r * (0.26 + Math.random() * 0.22)), color: hexOf(color), drag: 3.4, kind: 'fire', grow: Math.min(30, r * 0.3), v: i % 3 }); }
    FX.burst(x, y, color, big ? 26 : 10, big ? 2.1 : 1.35, 0.55, 3);
    FX.burst(x, y, '#fff0c0', big ? 12 : 5, big ? 1.5 : 0.9, 0.3, 2.2);
    if (r > 34) for (let i = dens(big ? 8 : 2); i > 0; i--) { const a = Math.random() * U.TAU, v = r * (1.6 + Math.random() * 3.4), l = 0.4 + Math.random() * 0.45; FX.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: l, max: l, size: 2 + Math.random() * (big ? 4 : 2.4), color: hexOf(color), drag: 3, kind: 'scrap', a: a * 3, w: 8 + Math.random() * 14 }); }
    FX.smoke(x, y, big ? 5 : 2, '#2f2a26', r * 0.5);
  };
  // jagged lightning between two points
  FX.arc = (x1, y1, x2, y2, color, life = 0.14, segs = 7) => {
    const pts = [[x1, y1]], dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    for (let i = 1; i < segs; i++) { const t = i / segs, o = (Math.random() - 0.5) * Math.min(40, len * 0.25); pts.push([x1 + dx * t + nx * o, y1 + dy * t + ny * o]); }
    pts.push([x2, y2]);
    const fork = []; for (let n = len > 60 ? 2 : 1; n > 0; n--) { const i = 1 + Math.floor(Math.random() * (segs - 1)), p = pts[i], a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 2, l = 8 + Math.random() * Math.min(34, len * 0.22), m = [p[0] + Math.cos(a) * l * 0.5 + nx * 4, p[1] + Math.sin(a) * l * 0.5 + ny * 4]; fork.push([p, m, [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]]); }
    FX.arcs.push({ pts, fork, color, life, max: life });
  };

  FX.update = dt => {
    const P = FX.parts;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt;
      if (p.life <= 0) { if (p.kind === 'casing' && FX.onSettle) FX.onSettle(p); P[i] = P[P.length - 1]; P.pop(); continue; }
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.grow) p.size += p.grow * dt;
    }
    for (let i = FX.rings.length - 1; i >= 0; i--) if ((FX.rings[i].life -= dt) <= 0) FX.rings.splice(i, 1);
    for (let i = FX.arcs.length - 1; i >= 0; i--) if ((FX.arcs[i].life -= dt) <= 0) FX.arcs.splice(i, 1);
    FX.updateNums(dt);
  };

  FX.drawSmoke = ctx => {
    let puffs = 90; // soft smoke fills a lot of pixels: past this many, the rest are skipped for the frame
    for (const p of FX.parts) { if (LL.G.cam && !LL.G.vis(p.x, p.y, 80)) continue;
      if (p.kind === 'casing') { ctx.globalAlpha = Math.min(1, p.life / p.max * 2); ctx.fillStyle = p.color; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot += 0.3); ctx.fillRect(-3, -1, 6, 2.2); ctx.restore(); continue; }
      if (p.kind === 'scrap') { const k = p.life / p.max, z = p.size; ctx.globalAlpha = Math.min(1, k * 2.5); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a + p.life * p.w); ctx.fillStyle = '#0c0a0b'; ctx.beginPath(); ctx.moveTo(-z, -z * 0.7); ctx.lineTo(z * 0.8, -z); ctx.lineTo(z * 1.1, z * 0.3); ctx.lineTo(-z * 0.4, z); ctx.closePath(); ctx.fill(); ctx.fillStyle = k > 0.5 ? p.color : '#5a5048'; ctx.fillRect(-z * 0.7, -z * 0.8, z * 1.4, z * 0.4); ctx.restore(); continue; }
      if (p.kind === 'fire') { const k = p.life / p.max; if (k < 0.62 && p.v !== 1 && puffs-- > 0) { const q = p.size * 1.7; ctx.globalAlpha = Math.min(k * 1.9, (0.62 - k) * 2.6) * 0.62; ctx.drawImage(FX.puff('#2b2523', p.v), p.x - q, p.y - q, q * 2, q * 2); } continue; }
      if (p.kind !== 'smoke') continue;
      if (p.v === undefined) p.v = Math.floor(Math.random() * 3);
      const q = Math.min(60, p.size * 1.4), k = Math.max(0, p.life / p.max); ctx.globalAlpha = Math.min(1, k * 1.15) * 0.62;
      if (p.size < 5 || p.color.length !== 7) { ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size * 0.7, p.y - p.size * 0.7, p.size * 1.4, p.size * 1.4); } else if (puffs-- > 0) ctx.drawImage(FX.puff(p.color, p.v), p.x - q, p.y - q, q * 2, q * 2);
    }
    ctx.globalAlpha = 1;
  };
  FX.drawAdditive = ctx => {
    const V = FX.vfx();
    for (const p of FX.parts) { // flame is painted, not added: hot, then its own color, then the smoke pass takes over
      if (p.kind !== 'fire' || (LL.G.cam && !LL.G.vis(p.x, p.y, 80))) continue; const k = (p.life / p.max - 0.28) / 0.72; if (k <= 0) continue; const q = p.size * 1.45;
      ctx.globalAlpha = Math.min(1, k * 1.7) * 0.72 * V; ctx.drawImage(FX.puff(k > 0.74 ? lift(p.color, 0.55) : k > 0.4 ? p.color : lift(p.color, -0.42), p.v), p.x - q, p.y - q, q * 2, q * 2);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'butt';
    for (const p of FX.parts) { if (LL.G.cam && !LL.G.vis(p.x, p.y, 80)) continue;
      if (p.kind === 'smoke' || p.kind === 'casing') continue;
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'flash') {
        ctx.globalAlpha = Math.min(1, a * 1.2) * (p.s || 0.85) * V; if (p.size < 16) { FX.drawGlow(ctx, p.color, p.x, p.y, p.size * (1.4 - a * 0.4)); continue; }
        const q = p.size * (1.25 - a * 0.35); if (p.a === undefined) p.a = Math.random() * 6; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.drawImage(FX.flare(hexOf(p.color)), -q, -q, q * 2, q * 2); ctx.restore(); continue;
      }
      if (p.kind === 'muzzle') { const z = p.size * (0.75 + 0.35 * a); ctx.globalAlpha = Math.min(1, a * 1.5) * V; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, p.f); ctx.drawImage(FX.blast(hexOf(p.color)), -z * 0.18, -z * 0.5, z * 1.33, z); ctx.restore(); continue; }
      if (p.kind === 'fire') continue;
      if (p.kind === 'scrap' && a < 0.35) continue;
      // sparks: a hot head that thins out behind it
      const v = Math.hypot(p.vx, p.vy) || 1, l = p.kind === 'scrap' ? 0.05 : 0.042, w = p.size * 0.62 * (0.5 + 0.5 * a), nx = -p.vy / v * w, ny = p.vx / v * w;
      ctx.globalAlpha = a * V * (p.kind === 'scrap' ? 0.55 : 1); ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(p.x + nx, p.y + ny); ctx.lineTo(p.x + p.vx / v * w * 1.6, p.y + p.vy / v * w * 1.6); ctx.lineTo(p.x - nx, p.y - ny); ctx.lineTo(p.x - p.vx * l - p.vx / v * 3, p.y - p.vy * l - p.vy / v * 3); ctx.fill();
    }
    for (const r of FX.rings) {
      const t = 1 - r.life / r.max, q = U.lerp(r.r0, r.r1, 1 - Math.pow(1 - t, 3));
      if (r.k) { ctx.globalAlpha = (1 - t) * Math.min(1, 0.5 + r.w * 0.09) * Math.min(1, 0.5 + 70 / Math.max(1, q)) * V; if (LL.K27.shock(ctx, r, q, t)) continue; }
      if (q > 330 || q < 22 || r.color.length !== 7) { ctx.globalAlpha = (1 - t) * 0.9 * V; ctx.strokeStyle = r.color; ctx.lineWidth = r.w * (1 - t) + 0.5; ctx.beginPath(); ctx.arc(r.x, r.y, q, 0, U.TAU); ctx.stroke(); continue; }
      const z = q / 0.968; ctx.globalAlpha = (1 - t) * Math.min(1, 0.5 + r.w * 0.09) * Math.min(1, 0.45 + 60 / q) * V; ctx.drawImage(FX.wave(r.color), r.x - z, r.y - z, z * 2, z * 2);
    }
    ctx.lineJoin = 'miter';
    for (const a of FX.arcs) { // lightning: haze, body, white core, side branches and a burn at the end
      const al = a.life / a.max * (0.75 + Math.random() * 0.25), N = a.pts.length, e = a.pts[N - 1];
      const trunk = () => { ctx.beginPath(); ctx.moveTo(a.pts[0][0], a.pts[0][1]); for (let i = 1; i < N; i++) ctx.lineTo(a.pts[i][0], a.pts[i][1]); };
      for (const [w, col, alpha] of [[10, a.color, 0.16], [4, a.color, 0.6], [1.5, '#ffffff', 1]]) { ctx.globalAlpha = al * alpha * V; ctx.strokeStyle = col; ctx.lineWidth = w; trunk(); if (w < 9 && a.fork) for (const f of a.fork) { ctx.moveTo(f[0][0], f[0][1]); ctx.lineTo(f[1][0], f[1][1]); ctx.lineTo(f[2][0], f[2][1]); } ctx.stroke(); }
      ctx.globalAlpha = al * 0.9 * V; FX.drawGlow(ctx, hexOf(a.color), e[0], e[1], 13);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
  // ---- floating damage numbers (fixed pool, no allocation per hit) ----
  const NUM_N = 96; FX.nums = []; FX.ni = 0;
  for (let i = 0; i < NUM_N; i++) FX.nums.push({ life: 0 });
  FX.NUM_COL = { norm: '#d8d2c0', crit: '#ffd36b', burn: '#ff8a3d', cryo: '#c9ddd2', evo: '#ffb347', bleed: '#d8404a', over: '#ff4a5a' }; // v1.7: Overcrit
  const NUM_RANK = t => t === 'over' ? 2 : t === 'crit' ? 1 : 0;
  FX.num = (x, y, v, type, tgt) => {
    const md = LL.Save.data.settings.dmgNums; if (md === 'off' || (md === 'crits' && type !== 'crit' && type !== 'over')) return;
    if (tgt && LL.Save.data.settings.clarity) { // Combat clarity: one running number per target, restarted every 0.8 s
      if (v < 1) return;
      const t = LL.G.time || 0;
      for (const m of FX.nums) if (m.life > 0 && m.tgt === tgt && t - m.t0 < 0.8 && t >= m.t0) {
        m.v += Math.round(v); m.x = x; m.y = Math.min(m.y, y); m.life = Math.max(m.life, m.max * 0.75);
        const nt = FX.NUM_COL[type] ? type : 'norm';
        if (NUM_RANK(nt) > NUM_RANK(m.type)) m.type = nt;
        if (nt === 'over') m.oc = Math.max(m.oc || 1, FX.ocTier || 1);
        return;
      }
    }
    if (tgt) for (const m of FX.nums) if (m.life > m.max - 0.15 && m.tgt === tgt && m.type === (FX.NUM_COL[type] ? type : 'norm')) { m.v += Math.round(v); m.x = x; if (type === 'over') m.oc = Math.max(m.oc || 1, FX.ocTier || 1); return; }
    if (v < 1) return;
    const n = FX.nums[FX.ni = (FX.ni + 1) % NUM_N]; n.tgt = tgt || null; n.t0 = LL.G.time || 0;
    n.x = x + (Math.random() - 0.5) * 16; n.y = y; n.v = Math.round(v); n.type = FX.NUM_COL[type] ? type : 'norm'; n.oc = type === 'over' ? (FX.ocTier || 1) : 0; // v1.9: Overcrit tier
    const hi = type === 'crit' || type === 'over'; n.max = n.life = type === 'over' ? 0.95 : hi ? 0.8 : 0.55; n.vy = type === 'over' ? -110 : hi ? -90 : -60;
  };
  FX.updateNums = dt => { for (const n of FX.nums) if (n.life > 0) { n.life -= dt; n.y += n.vy * dt; n.vy *= 0.93; } };
  FX.drawNums = ctx => {
    ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    for (const n of FX.nums) {
      if (n.life <= 0) continue;
      const k = n.life / n.max, over = n.type === 'over', crit = over || n.type === 'crit';
      ctx.globalAlpha = Math.min(1, k * 2);
      // v1.6: larger numbers with a short pop on spawn; big hits read bigger
      const age = n.max - n.life, pop = age < 0.09 ? 1 + 0.35 * (1 - age / 0.09) : 1, sz = (over ? 33 + 3 * (n.oc || 1) : crit ? 28 : 20) * pop * (n.v >= 1e4 ? 1.15 : 1);
      ctx.font = (crit ? '900 ' : '700 ') + Math.round(sz) + 'px ' + LL.Render.F_NUM;
      const txt = typeof n.v === 'string' ? n.v : n.v >= 1e4 ? LL.U.fmt(n.v) : n.v; // v2.0.0: shared suffix formatter; text tags (DODGE) pass through
      if (over && n.tag !== false) { // v1.9: OVERCRIT X1 … X5 tag above the number; higher tiers burn hotter
        const oc = n.oc || 1, ts = Math.round(11 + oc), ty = n.y - sz * 0.78;
        ctx.font = '800 ' + (ts + 3) + 'px ' + LL.Render.F_NUM; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,0,4,0.9)';
        const tag = 'OVERCRIT X' + oc; ctx.strokeText(tag, n.x, ty); ctx.fillStyle = oc >= 6 ? '#ffffff' : oc >= 4 ? '#fff1b8' : oc >= 3 ? '#ffd36b' : oc >= 2 ? '#ff8a5e' : '#ff4a5a'; ctx.fillText(tag, n.x, ty);
        ctx.font = (crit ? '900 ' : '700 ') + Math.round(sz) + 'px ' + LL.Render.F_NUM;
      }
      if (over) { ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(40,0,8,0.85)'; } ctx.strokeText(txt, n.x, n.y); if (over) { ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; } ctx.fillStyle = over && n.oc >= 3 ? (n.oc >= 4 ? '#fff1b8' : '#ffd36b') : FX.NUM_COL[n.type]; ctx.fillText(txt, n.x, n.y);
    }
    ctx.globalAlpha = 1;
  };
  FX.clear = () => { for (const n of FX.nums) n.life = 0; FX.parts.length = 0; FX.rings.length = 0; FX.arcs.length = 0; };
})(window.LL);

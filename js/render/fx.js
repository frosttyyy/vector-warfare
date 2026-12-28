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
  FX.ring = (x, y, color, r0, r1, life = 0.35, w = 3) => FX.rings.push({ x, y, color, r0, r1, life, max: life, w });
  // four-point spark: two crossed streaks that shoot out and die
  FX.spark4 = (x, y, color, r) => { for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; FX.add({ x, y, vx: Math.cos(a) * r * 9, vy: Math.sin(a) * r * 9, life: 0.22, max: 0.22, size: 4, color, drag: 6, kind: 'streak' }); } };
  FX.explosion = (x, y, r, color = '#ff8a3d', big = false) => {
    FX.ring(x, y, color, r * 0.2, r * 1.1, big ? 0.5 : 0.32, big ? 6 : 3);
    FX.add({ x, y, vx: 0, vy: 0, life: 0.22, max: 0.22, size: r * 1.6, color: '#fff0c0', drag: 0, kind: 'flash' });
    FX.burst(x, y, color, big ? 40 : 16, big ? 2 : 1.2, 0.6, 3);
    FX.burst(x, y, '#fff0c0', big ? 14 : 6, big ? 1.4 : 0.8, 0.3, 2);
    FX.smoke(x, y, big ? 10 : 4, '#2f2a26', r * 0.5);
  };
  // jagged lightning between two points
  FX.arc = (x1, y1, x2, y2, color, life = 0.14, segs = 7) => {
    const pts = [[x1, y1]], dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    for (let i = 1; i < segs; i++) { const t = i / segs, o = (Math.random() - 0.5) * Math.min(40, len * 0.25); pts.push([x1 + dx * t + nx * o, y1 + dy * t + ny * o]); }
    pts.push([x2, y2]);
    FX.arcs.push({ pts, color, life, max: life });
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
    for (const p of FX.parts) { if (LL.G.cam && !LL.G.vis(p.x, p.y, 80)) continue;
      if (p.kind === 'casing') { ctx.globalAlpha = Math.min(1, p.life / p.max * 2); ctx.fillStyle = p.color; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot += 0.3); ctx.fillRect(-3, -1, 6, 2.2); ctx.restore(); continue; }
      if (p.kind !== 'smoke') continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.45;
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, U.TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  FX.drawAdditive = ctx => {
    ctx.globalCompositeOperation = 'lighter';
    const V = FX.vfx();
    ctx.lineCap = 'round';
    for (const p of FX.parts) { if (LL.G.cam && !LL.G.vis(p.x, p.y, 80)) continue;
      if (p.kind === 'smoke' || p.kind === 'casing') continue;
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'flash') { ctx.globalAlpha = a * V; FX.drawGlow(ctx, p.color, p.x, p.y, p.size * (1.4 - a * 0.4)); continue; }
      ctx.globalAlpha = a * V;
      ctx.strokeStyle = p.color; ctx.lineWidth = p.size;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); ctx.stroke();
    }
    for (const r of FX.rings) {
      const t = 1 - r.life / r.max;
      ctx.globalAlpha = (1 - t) * 0.9 * V; ctx.strokeStyle = r.color; ctx.lineWidth = r.w * (1 - t) + 0.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, U.lerp(r.r0, r.r1, 1 - Math.pow(1 - t, 3)), 0, U.TAU); ctx.stroke();
    }
    for (const a of FX.arcs) {
      const al = a.life / a.max;
      for (const [w, col, alpha] of [[6, a.color, 0.25], [2, '#fffbe8', 0.9]]) {
        ctx.globalAlpha = al * alpha * V; ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(a.pts[0][0], a.pts[0][1]);
        for (let i = 1; i < a.pts.length; i++) ctx.lineTo(a.pts[i][0], a.pts[i][1]);
        ctx.stroke();
      }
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
      if (over) { // v1.9: OVERCRIT X1 … X5 tag above the number; higher tiers burn hotter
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

// VECTOR WARFARE v2.0.2 — world-space draw for Tungsten Rods and the v2.0.2 status overlays (LL.A20). Loads after draw19.js.
(function (LL) {
  const A = LL.A20, G = LL.G, U = LL.U, FX = LL.FX, St = LL.Status;
  // =====================================================================================================
  // H. Draw: rod reticles and falling streaks, status overlays (world space)
  // =====================================================================================================
  const Rn = LL.Render, baseOver = Rn.drawEndgameOver;
  Rn.drawEndgameOver = c => {
    if (baseOver) baseOver(c);
    if (G.rods && G.rods.length) for (const o of G.rods) {
      if (!G.vis(o.x, o.y, o.r + 40)) continue;
      const k = U.clamp(o.t / o.fall, 0, 1);
      if (o.t < 0) continue;
      c.strokeStyle = FX.rgba(o.lance ? '#ffe08a' : '#ffcf6a', 0.35 + 0.5 * k); c.lineWidth = o.lance ? 3 : 2;
      c.beginPath(); c.arc(o.x, o.y, o.r * (1.6 - 0.6 * k), 0, U.TAU); c.stroke();
      c.setLineDash([6, 6]); c.lineDashOffset = -G.time * 40; c.beginPath(); c.arc(o.x, o.y, o.r * A.ROD.shock * (1.15 - 0.15 * k), 0, U.TAU); c.stroke(); c.setLineDash([]);
      const s = o.r * 0.5; c.beginPath(); c.moveTo(o.x - s, o.y); c.lineTo(o.x + s, o.y); c.moveTo(o.x, o.y - s); c.lineTo(o.x, o.y + s); c.stroke();
      if (k > 0.45) { // the rod itself: a hot streak falling at a slight angle
        const f = (k - 0.45) / 0.55, h = 900 * (1 - f), x0 = o.x + h * 0.18, y0 = o.y - h;
        c.strokeStyle = 'rgba(255,240,200,0.95)'; c.lineWidth = o.lance ? 5 : 3; c.beginPath(); c.moveTo(x0 + 0.18 * 120, y0 - 120); c.lineTo(x0, y0); c.stroke();
        FX.drawGlow(c, o.lance ? '#ffe08a' : '#ffb347', x0, y0, o.lance ? 34 : 22);
      }
    }
    for (const e of G.enemies) {
      if (e.dead || !e.fx || !G.vis(e.x, e.y, e.r + 20)) continue;
      const x = e.x, y = e.y, r = e.r;
      if (St.has(e, 'frostburn')) { c.strokeStyle = FX.rgba('#9cc4dc', 0.75); c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const a = G.time * 2 + i * 2.09; c.beginPath(); c.arc(x, y, r + 4, a, a + 0.7); c.stroke(); } }
      if (St.has(e, 'concussed')) { c.fillStyle = FX.rgba('#e0b25a', 0.85); for (let i = 0; i < 3; i++) { const a = G.time * 4 + i * 2.09; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.8, y - r - 6 + Math.sin(a) * 3, 2, 0, U.TAU); c.fill(); } }
      if (St.has(e, 'shredded')) { const n = Math.min(10, e.fx.shredded.n); c.strokeStyle = FX.rgba('#d0703a', 0.8); c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < Math.min(5, Math.ceil(n / 2)); i++) { const px = x - r * 0.6 + i * r * 0.3; c.moveTo(px, y + r * 0.2); c.lineTo(px + r * 0.2, y - r * 0.3); } c.stroke(); }
      if (St.has(e, 'stagger')) { c.strokeStyle = FX.rgba('#f4e27a', 0.6); c.lineWidth = 2; c.setLineDash([4, 5]); c.beginPath(); c.arc(x, y, r + 9, 0, U.TAU); c.stroke(); c.setLineDash([]); }
    }
  };

})(window.LL);

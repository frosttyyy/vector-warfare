// VECTOR WARFARE v1.8 — telegraph rendering (G.tele18), beam sweep / spin-direction markers for every rotating beam,
// and hull detail for MAULWERK / HALBERD / MOTHERLODE. Loads after draw.js; only wraps Render hooks.
(function (LL) {
  const R = LL.Render, U = LL.U, G = LL.G, FX = LL.FX, TAU = U.TAU;
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };
  const glow = (c, col, x, y, r) => { add(c); FX.drawGlow(c, col, x, y, r); src(c); };

  // warning fill grows from the centre / emitter to the full shape as the telegraph matures; the outline is solid from frame 1
  function drawTele(c, t) {
    const k = U.clamp(t.t / t.T, 0, 1), fire = t.fired, col = t.col, safe = t.safe;
    const fa = fire ? Math.max(0, 1 - (t.t - t.T) / t.dur) : 1;
    if (t.k === 'line') {
      const x2 = t.x + Math.cos(t.a) * t.len, y2 = t.y + Math.sin(t.a) * t.len, nx = -Math.sin(t.a) * t.w / 2, ny = Math.cos(t.a) * t.w / 2;
      c.fillStyle = FX.rgba(col, fire ? 0.55 * fa : 0.08 + 0.06 * Math.sin(G.time * 16));
      c.beginPath(); c.moveTo(t.x + nx, t.y + ny); c.lineTo(x2 + nx, y2 + ny); c.lineTo(x2 - nx, y2 - ny); c.lineTo(t.x - nx, t.y - ny); c.closePath(); c.fill();
      if (!fire) {
        c.strokeStyle = FX.rgba(col, 0.7); c.lineWidth = 2; c.stroke();
        const fx = t.x + Math.cos(t.a) * t.len * k, fy = t.y + Math.sin(t.a) * t.len * k;
        c.fillStyle = FX.rgba(col, 0.28); c.beginPath(); c.moveTo(t.x + nx, t.y + ny); c.lineTo(fx + nx, fy + ny); c.lineTo(fx - nx, fy - ny); c.lineTo(t.x - nx, t.y - ny); c.closePath(); c.fill();
        if (t.lockT === undefined && t.owner && t.owner.lance === t && t.owner.lockT > 0.4) { c.setLineDash([10, 8]); c.strokeStyle = FX.rgba('#fff0c0', 0.5); c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }
      } else glow(c, col, t.x + Math.cos(t.a) * 40, t.y + Math.sin(t.a) * 40, 60 * fa);
      return;
    }
    if (t.k === 'circle') {
      if (safe) { // safe cell: green ring + check, fades when the carpet lands
        if (fire) return;
        c.strokeStyle = FX.rgba(col, 0.75); c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.stroke(); c.setLineDash([]);
        c.fillStyle = FX.rgba(col, 0.12); c.fill();
        c.strokeStyle = FX.rgba(col, 0.9); c.lineWidth = 4; c.beginPath(); c.moveTo(t.x - 14, t.y); c.lineTo(t.x - 3, t.y + 11); c.lineTo(t.x + 16, t.y - 12); c.stroke();
        return;
      }
      c.fillStyle = FX.rgba(col, fire ? 0.45 * fa : 0.1); c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.fill();
      if (!fire) {
        c.fillStyle = FX.rgba(col, 0.26); c.beginPath(); c.arc(t.x, t.y, t.r * k, 0, TAU); c.fill();
        c.strokeStyle = FX.rgba(col, 0.8); c.lineWidth = 2.5; c.beginPath(); c.arc(t.x, t.y, t.r, 0, TAU); c.stroke();
        c.strokeStyle = FX.rgba(col, 0.9); c.lineWidth = 4; c.beginPath(); c.arc(t.x, t.y, t.r, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); // countdown sweep
      }
      return;
    }
    if (t.k === 'ring' || t.k === 'cone') {
      c.fillStyle = FX.rgba(col, fire ? 0.4 * fa : 0.1 + 0.15 * k); c.beginPath();
      if (t.k === 'ring') { c.arc(t.x, t.y, t.r1, 0, TAU); c.arc(t.x, t.y, t.r0, 0, TAU, true); }
      else { c.moveTo(t.x, t.y); c.arc(t.x, t.y, t.len, t.a - t.arc / 2, t.a + t.arc / 2); c.closePath(); }
      c.fill(); if (!fire) { c.strokeStyle = FX.rgba(col, 0.75); c.lineWidth = 2; c.stroke(); }
      return;
    }
    if (t.k === 'wave') {
      const gaps = t.gaps || [], r = t.t < t.T ? t.r : t.r;
      const segs = []; // draw the ring minus its gaps
      if (!gaps.length) segs.push([0, TAU]);
      else { const gs = gaps.map(([g, h]) => [((g - h) % TAU + TAU) % TAU, h * 2]).sort((a, b) => a[0] - b[0]);
        for (let i = 0; i < gs.length; i++) { const s = gs[i][0] + gs[i][1], e = i + 1 < gs.length ? gs[i + 1][0] : gs[0][0] + TAU; segs.push([s, e]); } }
      if (t.t < t.T) { // pre-launch: show gaps as bright wedges radiating from the source so you can line up before it moves
        c.strokeStyle = FX.rgba(col, 0.35 + 0.3 * k); c.lineWidth = t.w * 0.5;
        for (const [s, e] of segs) { c.beginPath(); c.arc(t.x, t.y, r + 20, s, e); c.stroke(); }
        for (const [g, h] of gaps) { c.fillStyle = FX.rgba('#9fe06b', 0.1 + 0.08 * Math.sin(G.time * 10)); c.beginPath(); c.moveTo(t.x, t.y); c.arc(t.x, t.y, 1400, g - h, g + h); c.closePath(); c.fill(); }
        return;
      }
      add(c);
      for (const [lw, a] of [[t.w, 0.35], [t.w * 0.4, 0.85]]) { c.strokeStyle = FX.rgba(col, a); c.lineWidth = lw; for (const [s, e] of segs) { c.beginPath(); c.arc(t.x, t.y, t.r, s, e); c.stroke(); } }
      src(c);
      for (const [g, h] of gaps) { c.fillStyle = FX.rgba('#9fe06b', 0.08); c.beginPath(); c.moveTo(t.x, t.y); c.arc(t.x, t.y, t.r + 200, g - h, g + h); c.closePath(); c.fill(); }
      return;
    }
    if (t.k === 'missile') {
      if (t.t < t.T) { glow(c, col, t.x, t.y, 10 + 20 * k); return; }
      c.save(); c.translate(t.x, t.y); c.rotate(t.a);
      c.fillStyle = '#2a1a12'; c.beginPath(); c.moveTo(13, 0); c.lineTo(-8, -6); c.lineTo(-5, 0); c.lineTo(-8, 6); c.closePath(); c.fill();
      c.strokeStyle = col; c.lineWidth = 1.5; c.stroke(); c.restore();
      glow(c, '#ffb04a', t.x - Math.cos(t.a) * 9, t.y - Math.sin(t.a) * 9, 14);
    }
  }

  // every rotating beam (old commanders, affix lasers, Sanctum, HALBERD) shows where it will sweep and which way, while it charges
  function beamSweep(c) {
    for (const bm of G.beams || []) {
      if (!bm.boss || bm.t >= bm.T + 0.4 || !bm.spin) continue;
      const k = U.clamp(bm.t / bm.T, 0, 1), x = bm.boss.x, y = bm.boss.y, dir = Math.sign(bm.spin);
      const span = Math.min(Math.abs(bm.spin) * Math.min(bm.dur, 6), TAU * 0.92), a0 = bm.ang, a1 = bm.ang + dir * span, R0 = Math.min(bm.len, 520);
      c.fillStyle = FX.rgba('#ff4a2a', 0.05 + 0.05 * k); c.beginPath(); c.moveTo(x, y); c.arc(x, y, bm.len, a0, a1, dir < 0); c.closePath(); c.fill();
      // chevrons along an arc show the rotation direction
      c.strokeStyle = FX.rgba('#ffcf6a', 0.55 + 0.35 * k); c.lineWidth = 4;
      const n = Math.max(2, Math.round(span / 0.35));
      for (let i = 0; i < n; i++) {
        const a = a0 + dir * span * ((i + 0.5 + ((G.time * 1.6) % 1)) / n), px = x + Math.cos(a) * R0, py = y + Math.sin(a) * R0, ta = a + dir * Math.PI / 2;
        c.beginPath(); c.moveTo(px - Math.cos(ta - 0.6) * 14, py - Math.sin(ta - 0.6) * 14); c.lineTo(px, py); c.lineTo(px - Math.cos(ta + 0.6) * 14, py - Math.sin(ta + 0.6) * 14); c.stroke();
      }
      c.setLineDash([6, 10]); c.strokeStyle = FX.rgba('#ff4a2a', 0.45); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a1) * bm.len, y + Math.sin(a1) * bm.len); c.stroke(); c.setLineDash([]);
    }
  }

  const baseUnder = R.drawEndgameUnder;
  R.drawEndgameUnder = c => {
    if (baseUnder) baseUnder(c);
    beamSweep(c);
    const L = G.tele18; if (!L || !L.length) return;
    for (const t of L) if (t.k !== 'missile') drawTele(c, t);
  };
  const baseOver = R.drawEndgameOver;
  R.drawEndgameOver = c => {
    if (baseOver) baseOver(c);
    const L = G.tele18; if (!L || !L.length) return;
    // v2.0.6 Combat clarity: floor warnings are drawn again above your own effects
    if (LL.Save.data.settings.clarity) { c.save(); c.globalAlpha = 0.6; for (const t of L) if (t.k !== 'missile') drawTele(c, t); c.restore(); }
    for (const t of L) if (t.k === 'missile') drawTele(c, t);
  };

  // ---------- hulls (drawn in the boss's rotated frame) ----------
  const baseHull = R.drawHull;
  R.drawHull = (c, e, col) => {
    const r = e.r;
    if (e.bossId === 'maulwerk') { // tracked siege crawler: twin treads, hammer boom, reactor hatch
      for (const s of [-1, 1]) {
        c.fillStyle = '#16120c'; c.fillRect(-r * 1.05, s * r * 0.62 - r * 0.2, r * 2.1, r * 0.4);
        c.fillStyle = '#2e261a'; const off = (G.time * (e.state === 'lunge' ? 260 : 40)) % 16;
        for (let x = -r * 1.05 + off; x < r * 1.05; x += 16) c.fillRect(x, s * r * 0.62 - r * 0.2, 6, r * 0.4);
      }
      c.fillStyle = '#2a2016'; c.fillRect(-r * 0.8, -r * 0.45, r * 1.5, r * 0.9);
      c.fillStyle = col; c.fillRect(-r * 0.7, -r * 0.36, r * 1.2, r * 0.72);
      c.fillStyle = '#1c1812'; c.fillRect(r * 0.2, -r * 0.12, r * 1.15, r * 0.24); c.fillRect(r * 1.25, -r * 0.3, r * 0.22, r * 0.6); // hammer boom
      c.fillStyle = LL.PAL.hazard; c.globalAlpha = 0.75; for (let i = 0; i < 6; i++) c.fillRect(-r * 0.62 + i * r * 0.2, r * 0.26, r * 0.1, r * 0.08); c.globalAlpha = 1;
      glow(c, e.phase === 2 ? '#ff5a2a' : '#ffb04a', -r * 0.2, 0, r * (e.state === 'aim' ? 0.9 : 0.5));
      return true;
    }
    if (e.bossId === 'halberd') { // fire-control spire: hex base, long lance, rotating sensor ring
      c.fillStyle = '#1c1414'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75); } c.closePath(); c.fill();
      c.fillStyle = '#2e1a18'; c.fillRect(0, -r * 0.1, r * 1.7, r * 0.2); c.fillStyle = col; c.fillRect(r * 1.5, -r * 0.16, r * 0.3, r * 0.32);
      c.save(); c.rotate(G.time * 1.4); c.strokeStyle = FX.rgba(col, 0.8); c.lineWidth = 3;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, r * 0.55, i * TAU / 3, i * TAU / 3 + 1.2); c.stroke(); } c.restore();
      const charging = e.lockT > 0;
      glow(c, charging ? '#fff0c0' : col, r * 1.65, 0, charging ? 30 + 20 * Math.sin(G.time * 30) : 14);
      glow(c, col, 0, 0, r * 0.6);
      return true;
    }
    if (e.bossId === 'motherlode') { // drone carrier: wide deck, launch bays that light up, rear thrusters
      c.fillStyle = '#1e1810'; c.beginPath(); c.moveTo(r * 1.1, 0); c.lineTo(r * 0.4, -r * 0.85); c.lineTo(-r * 0.9, -r * 0.7); c.lineTo(-r * 0.9, r * 0.7); c.lineTo(r * 0.4, r * 0.85); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(r * 0.95, 0); c.lineTo(r * 0.35, -r * 0.7); c.lineTo(-r * 0.78, -r * 0.58); c.lineTo(-r * 0.78, r * 0.58); c.lineTo(r * 0.35, r * 0.7); c.closePath(); c.fill();
      for (let i = 0; i < 4; i++) { const x = -r * 0.5 + (i % 2) * r * 0.55, y = (i < 2 ? -1 : 1) * r * 0.32; c.fillStyle = '#120e0a'; c.fillRect(x - r * 0.13, y - r * 0.1, r * 0.26, r * 0.2); glow(c, '#ffb04a', x, y, 6 + 4 * Math.sin(G.time * 6 + i)); }
      for (const s of [-1, 1]) glow(c, '#ff8a3d', -r * 0.95, s * r * 0.4, 12 + 4 * Math.sin(G.time * 12 + s));
      glow(c, e.phase === 2 ? '#ff5a2a' : '#f2c14e', r * 0.3, 0, r * 0.45);
      return true;
    }
    return baseHull ? baseHull(c, e, col) : false;
  };
})(window.LL);

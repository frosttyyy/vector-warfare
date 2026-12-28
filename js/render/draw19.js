// VECTOR WARFARE v1.9 Tier 5 — hostile detail layer (LL.D19). Loads after draw18.js; wraps R.drawEndgameOver only.
// A. Volume shading: one cached radial sprite per radius bucket (light from the top-left, occlusion bottom-right), so every
//    chassis reads as a solid body instead of a flat fill. No shadowBlur, no per-frame gradients.
// B. Hit rim: a thin warm rim on the frame an enemy is hit (e.flash), sized to the body.
// C. Deploy-in: a short landing ring + spark the first frame a hostile exists, so spawns read at a glance.
// D. Commander armour: 12 plates ring every boss; plates shear off as Hull drops (debris + cue), exposing hot seams.
//    Below 33% Hull the core vents embers; a radar sweep tracks the Operator; the raid clock under 30 s outlines raid bosses.
(function (LL) {
  const D = LL.D19 = {}, R = LL.Render, G = LL.G, U = LL.U, FX = LL.FX, PAL = LL.PAL, TAU = U.TAU;
  const play = (n, a) => LL.Audio.play(n, a);
  const add = c => { c.globalCompositeOperation = 'lighter'; }, src = c => { c.globalCompositeOperation = 'source-over'; };

  // ---------- A. cached volume sprite ----------
  const vol = {};
  D.volume = r => {
    const q = Math.max(6, Math.round(r / 3) * 3); if (vol[q]) return vol[q];
    const c = document.createElement('canvas'); c.width = c.height = q * 2;
    const g = c.getContext('2d');
    const hi = g.createRadialGradient(q * 0.62, q * 0.55, 0, q * 0.62, q * 0.55, q * 0.95);
    hi.addColorStop(0, 'rgba(255,236,200,0.20)'); hi.addColorStop(0.45, 'rgba(255,236,200,0.05)'); hi.addColorStop(1, 'rgba(255,236,200,0)');
    g.fillStyle = hi; g.beginPath(); g.arc(q, q, q, 0, TAU); g.fill();
    const lo = g.createRadialGradient(q * 1.35, q * 1.4, 0, q * 1.35, q * 1.4, q * 1.05);
    lo.addColorStop(0, 'rgba(6,5,4,0.30)'); lo.addColorStop(0.6, 'rgba(6,5,4,0.10)'); lo.addColorStop(1, 'rgba(6,5,4,0)');
    g.fillStyle = lo; g.beginPath(); g.arc(q, q, q, 0, TAU); g.fill();
    return (vol[q] = c);
  };

  // narrow chassis keep the round volume sprite inside the body
  D.NARROW = { skitterer: 0.6, stalker: 0.6 };

  // ---------- D. commander armour ----------
  D.PLATES = 12;
  let cueT = 0;
  const shed = (e, i) => {
    const a = (i + 0.5) / D.PLATES * TAU, rr = e.r + 6, x = e.x + Math.cos(a) * rr, y = e.y + Math.sin(a) * rr;
    FX.burst(x, y, '#3a2c22', 7, 0.9, 0.6, 3.2); FX.burst(x, y, '#ffb04a', 5, 1.2, 0.35, 2);
    FX.ring(x, y, '#ffcf6a', 4, 26, 0.25, 2);
    if (G.time - cueT > 0.18) { cueT = G.time; play('freqbreak'); }
  };
  const reseat = (e, i) => {
    const a = (i + 0.5) / D.PLATES * TAU, rr = e.r + 6;
    FX.ring(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr, '#8fd0ff', 18, 4, 0.3, 2);
  };
  function armour(c, e) {
    const k = Math.max(0, e.hp / e.max), n = Math.ceil(k * D.PLATES - 1e-6);
    if (e.p19 === undefined) e.p19 = n;
    while (e.p19 > n && e.p19 > 0) { e.p19--; shed(e, e.p19); }
    while (e.p19 < n) reseat(e, e.p19++); // repair: flash each plate that returns
    const rot = 0;
    const r0 = e.r + 2, r1 = e.r + 9, span = TAU / D.PLATES, gap = 0.06;
    c.save(); c.translate(e.x, e.y);
    for (let i = 0; i < D.PLATES; i++) {
      const a0 = rot + i * span + gap, a1 = rot + (i + 1) * span - gap;
      if (i < n) {
        c.fillStyle = e.flash > 0 ? '#f6e6c8' : '#2b2420';
        c.beginPath(); c.arc(0, 0, r1, a0, a1); c.arc(0, 0, r0, a1, a0, true); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(255,230,190,0.10)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, r1 - 0.5, a0, a1); c.stroke();
      } else { // exposed seam: hot line where the plate was
        const am = (a0 + a1) / 2, fl = 0.55 + 0.45 * Math.sin(G.time * 9 + i * 1.7);
        c.strokeStyle = FX.rgba('#ff8a3d', 0.35 + 0.35 * fl); c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, r0 + 1, a0, a1); c.stroke();
        if ((i & 1) === 0) { add(c); FX.drawGlow(c, '#ff7a2a', Math.cos(am) * (r0 + 2), Math.sin(am) * (r0 + 2), 10 + fl * 6); src(c); }
      }
    }
    // radar sweep toward the Operator (thin wedge, boss colour)
    const P = G.player;
    if (P) {
      const a = Math.atan2(P.y - e.y, P.x - e.x) + Math.sin(G.time * 2.2) * 0.35;
      c.fillStyle = FX.rgba(e.color && e.color[0] === '#' && e.color.length === 7 ? e.color : '#f2b33d', 0.07);
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, e.r * 2.6, a - 0.22, a + 0.22); c.closePath(); c.fill();
    }
    // raid clock under 30 s: crimson pressure outline
    if (e.raid && LL.M19 && LL.M19.clock) {
      const left = LL.M19.clock();
      if (left !== null && left <= 30) {
        const p = 0.5 + 0.5 * Math.sin(G.time * (left <= 10 ? 14 : 7));
        c.strokeStyle = FX.rgba('#e2503a', 0.35 + 0.45 * p); c.lineWidth = 3; c.setLineDash([6, 6]); c.lineDashOffset = -G.time * 40;
        c.beginPath(); c.arc(0, 0, r1 + 10, 0, TAU); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
      }
    }
    c.restore();
    // below a third: embers vent from the core (pooled particles, density-scaled)
    if (k < 0.34 && Math.random() < 0.35 * FX.q) {
      const a = Math.random() * TAU, rr = e.r * 0.5;
      FX.add({ x: e.x + Math.cos(a) * rr, y: e.y + Math.sin(a) * rr, vx: U.rand(-20, 20), vy: U.rand(-90, -40), life: 0.7, max: 0.7, size: U.rand(1.5, 3), color: '#ff8a3d', drag: 1.5, kind: 'streak' });
    }
  }

  // ---------- per-frame overlay ----------
  D.on = true;
  const baseOver = R.drawEndgameOver;
  R.drawEndgameOver = c => {
    if (baseOver) baseOver(c);
    if (!D.on || !G.enemies || G.state === 'menu') return;
    const lowQ = FX.glowQ < 0.6;
    for (const e of G.enemies) {
      if (e.dead || e.arrT > 0) continue; // v2.2.0: still on the way down
      if (e.b19 === undefined) { // C. deploy-in, marked once even off screen
        e.b19 = G.time;
        if (!e.boss && G.vis(e.x, e.y, e.r + 40) && e.r > 7) FX.ring(e.x, e.y, '#d9a227', e.r * 0.4, e.r * 1.9, 0.3, 2);
      }
      if (!G.vis(e.x, e.y, e.r + 60)) continue;
      // A. volume (skip tiny swarm units and low quality)
      if (!lowQ && e.r >= 9 && !(e.state === 'phase')) { const s = D.volume(e.r * (D.NARROW[e.type] || 0.92)), h = s.width / 2; c.drawImage(s, e.x - h, e.y - h); }
      // B. hit rim
      if (e.flash > 0 && e.r >= 8) { c.strokeStyle = 'rgba(255,240,208,0.55)'; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.y, e.r + 2.5, 0, TAU); c.stroke(); }
      // D. commander armour (main bosses and raid bosses; not mini-bosses or parts)
      if (e.type === 'boss' && !e.mini && !e.lieutenant && e.max > 0) armour(c, e);
    }
  };
})(window.LL);

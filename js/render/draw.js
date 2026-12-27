// LAST LIGHT v0.3 — Canvas 2D renderer: prerendered industrial floor, silhouettes, additive glow
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G, PAL = LL.PAL;
  const R = LL.Render = {};
  let cv, ctx, dpr = 1, vignette = null;

  R.init = () => {
    cv = document.getElementById('game'); ctx = cv.getContext('2d');
    addEventListener('resize', R.resize); R.resize();
  };
  // v1.2: Base Resolution (Native / Snap to standard / Manual) is decoupled from Render Scale (pixel density only) and UI Scale.
  // The world view stays anchored to a 1080-unit-tall reference, so neither resolution nor render scale changes world zoom.
  R.STD_RES = [[1280, 720], [1920, 1080], [2560, 1440], [2560, 1600], [3840, 2160]];
  R.snapRes = (pw, ph) => { // closest aspect ratio first, then the largest that fits the physical viewport (else the smallest of that ratio)
    const asp = pw / ph, best = Math.min(...R.STD_RES.map(([w, h]) => Math.abs(w / h - asp)));
    const same = R.STD_RES.filter(([w, h]) => Math.abs(w / h - asp) - best < 0.01);
    return same.filter(([w, h]) => w <= pw + 1 && h <= ph + 1).pop() || same[0];
  };
  R.base = () => {
    const st = (LL.Save.data && LL.Save.data.settings) || {}, pr = devicePixelRatio || 1, mode = st.resMode || 'native';
    if (mode === 'snap') return R.snapRes(Math.round(innerWidth * pr), Math.round(innerHeight * pr));
    if (mode === 'custom') return [U.clamp(Math.round(+st.resW || 1920), 640, 7680), U.clamp(Math.round(+st.resH || 1080), 360, 4320)];
    const pw = Math.max(1, Math.round(innerWidth * pr)), ph = Math.max(1, Math.round(innerHeight * pr));
    // v1.3: Native / Auto caps the base buffer at 1080 rows (16:9 → 1920×1080, width ≤ 2560) so 4K / Retina panels stop
    // rendering a 3840×2160 backing store by default. Render Scale (up to 400%) still multiplies density on top.
    if (st.nativeCap !== false) { const k = Math.min(1, R.NATIVE_CAP[1] / ph, R.NATIVE_CAP_W / pw); return [Math.max(1, Math.round(pw * k)), Math.max(1, Math.round(ph * k))]; }
    return [pw, ph];
  };
  R.NATIVE_CAP = [1920, 1080]; R.NATIVE_CAP_W = 2560;
  R.rect = { x: 0, y: 0, w: 1, h: 1 };
  R.resize = () => {
    const st = (LL.Save.data && LL.Save.data.settings) || {}, rs = st.renderScale || 1, ui = st.uiScale || 1, mode = st.resMode || 'native';
    const [bw, bh] = R.base(), vw = innerWidth, vh = innerHeight, asp = bw / bh;
    let dw = vw, dh = vh;
    if (mode !== 'native') { if (vw / vh > asp) { dh = vh; dw = vh * asp; } else { dw = vw; dh = vw / asp; } } // letterbox / pillarbox, never crop
    const dx = Math.round((vw - dw) / 2), dy = Math.round((vh - dh) / 2);
    R.rect = { x: dx, y: dy, w: dw, h: dh };
    Object.assign(cv.style, { left: dx + 'px', top: dy + 'px', width: dw + 'px', height: dh + 'px', right: 'auto', bottom: 'auto' });
    const hud = document.getElementById('hud'); // HUD hugs the game rect; its px are divided by UI Scale because the HUD is zoomed
    if (hud) Object.assign(hud.style, { left: dx / ui + 'px', top: dy / ui + 'px', width: dw / ui + 'px', height: dh / ui + 'px', right: 'auto', bottom: 'auto' });
    document.documentElement.style.setProperty('--ui', ui);
    document.documentElement.style.setProperty('--vh', (vh / ui) + 'px');
    document.body.classList.toggle('letterbox', mode !== 'native');
    G.zoom = dh / 1080; G.viewH = 1080; G.viewW = 1080 * dw / dh;
    dpr = bh * rs / 1080; const maxDim = 8192, over = Math.max(G.viewW * dpr / maxDim, G.viewH * dpr / maxDim, Math.sqrt(G.viewW * G.viewH * dpr * dpr / 33e6), 1);
    dpr /= over; // clamp the backing store to browser canvas limits
    cv.width = Math.max(1, Math.round(G.viewW * dpr)); cv.height = Math.max(1, Math.round(G.viewH * dpr));
    R.baseRes = bw + '×' + bh; R.internal = cv.width + '×' + cv.height;
    vignette = null;
  };

  // Sector-specific prerendered floor (cached per sector id)
  const floors = {};
  const floorFor = sc => {
    if (floors[sc.id]) return floors[sc.id];
    for (const k in floors) { floors[k].width = floors[k].height = 0; delete floors[k]; } // release the previous sector's canvas
    return (floors[sc.id] = buildFloor(sc));
  };
  R.floorCanvas = () => G.sector ? floors[G.sector.id] || null : null; // v2.2.0: battlefield wear is stamped into the cached floor
  R.dropFloor = () => { for (const k in floors) { floors[k].width = floors[k].height = 0; delete floors[k]; } };
  const vfxA = () => FX.vfx(); // Projectile & VFX intensity (25–100%)
  function buildFloor(sc) {
    const F = sc.floor;
    const c = document.createElement('canvas'); c.width = G.W; c.height = G.H;
    const g = c.getContext('2d');
    g.fillStyle = F.base; g.fillRect(0, 0, G.W, G.H);
    const S = 120;
    for (let x = 0; x < G.W; x += S) for (let y = 0; y < G.H; y += S) {
      const v = Math.random() * 10 - 5;
      g.fillStyle = 'rgb(' + (F.plate[0] + v) + ',' + (F.plate[1] + v) + ',' + (F.plate[2] + v) + ')';
      g.fillRect(x + 2, y + 2, S - 4, S - 4);
      g.fillStyle = PAL.bolt;
      for (const [bx, by] of [[8, 8], [S - 10, 8], [8, S - 10], [S - 10, S - 10]]) g.fillRect(x + bx, y + by, 3, 3);
      if (Math.random() < 0.18) { g.strokeStyle = 'rgba(255,255,255,0.025)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + 10 + i * 6, y + 20); g.lineTo(x + 10 + i * 6, y + S - 20); g.stroke(); } }
    }
    // grime
    for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(0,0,0,' + U.rand(0.04, 0.12) + ')'; g.beginPath(); g.arc(Math.random() * G.W, Math.random() * G.H, U.rand(10, 70), 0, U.TAU); g.fill(); }
    // worn painted markings
    g.globalAlpha = 0.55;
    g.strokeStyle = F.mark; g.lineWidth = 6; g.setLineDash([40, 22]);
    g.beginPath(); g.arc(G.W / 2, G.H / 2, 320, 0, U.TAU); g.stroke();
    g.beginPath(); g.arc(G.W / 2, G.H / 2, 700, 0, U.TAU); g.stroke();
    g.setLineDash([]);
    g.lineWidth = 4;
    for (const k of [0.25, 0.75]) { g.beginPath(); g.moveTo(G.W * k, 80); g.lineTo(G.W * k, G.H - 80); g.stroke(); g.beginPath(); g.moveTo(80, G.H * k); g.lineTo(G.W - 80, G.H * k); g.stroke(); }
    g.fillStyle = F.mark; g.font = 'bold 64px Bahnschrift, Arial Narrow, sans-serif'; g.textAlign = 'center';
    const L = { foundry: ['BAY 07', 'BAY 08', 'BAY 11', 'BAY 12', 'LOADING ZONE'], cryo: ['COOLANT A', 'COOLANT B', 'VENT 3', 'VENT 4', 'CRYO STAGING'], reactor: ['CORE 1', 'CORE 2', 'FLUX 3', 'FLUX 4', 'CONTAINMENT'], drydock: ['DOCK 4A', 'DOCK 4B', 'BERTH 9', 'BERTH 10', 'MAG-RAIL DECK'], munitions: ['PRESS 2', 'PRESS 5', 'CAST 7', 'CAST 8', 'SLAG RUN'], blacksite: ['VAULT 0', 'VAULT 6', 'CELL 13', 'CELL 21', 'NO ENTRY'] }[sc.id] || ['SECTOR', 'SECTOR', 'SECTOR', 'SECTOR', sc.name.toUpperCase()];
    [[L[0], G.W * 0.25, G.H * 0.25 - 30], [L[1], G.W * 0.75, G.H * 0.25 - 30], [L[2], G.W * 0.25, G.H * 0.75 - 30], [L[3], G.W * 0.75, G.H * 0.75 - 30], [L[4], G.W / 2, G.H / 2 - 340]].forEach(([t, x, y]) => g.fillText(t, x, y));
    g.globalAlpha = 1;
    if (sc.id === 'foundry') { // steel floor grates
      for (let i = 0; i < 18; i++) { const x = U.rand(120, G.W - 240), y = U.rand(120, G.H - 240); g.fillStyle = '#0e1112'; g.fillRect(x, y, 120, 80); g.strokeStyle = '#2c3335'; g.lineWidth = 2; for (let k = 6; k < 120; k += 9) { g.beginPath(); g.moveTo(x + k, y + 4); g.lineTo(x + k, y + 76); g.stroke(); } }
    } else if (sc.id === 'cryo') { // coolant conduits + frost etching
      for (const k of [0.15, 0.5, 0.85]) { g.fillStyle = '#20282a'; g.fillRect(60, G.H * k - 14, G.W - 120, 28); g.fillStyle = '#3a4648'; g.fillRect(60, G.H * k - 14, G.W - 120, 5); for (let x = 100; x < G.W - 100; x += 160) { g.fillStyle = '#4a5654'; g.fillRect(x, G.H * k - 18, 10, 36); } }
      g.strokeStyle = 'rgba(210,225,220,0.07)'; g.lineWidth = 1;
      for (let i = 0; i < 500; i++) { const x = Math.random() * G.W, y = Math.random() * G.H, a = Math.random() * U.TAU, l = U.rand(10, 40); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    } else if (sc.hazard && LL.Render.floorArt) { LL.Render.floorArt(g, sc); // v1.4 endgame sectors (rail deck / slag channels / anomaly vault)
    } else { // reactor: hot containment grid + rings
      g.strokeStyle = 'rgba(255,106,42,0.10)'; g.lineWidth = 3;
      for (let x = 0; x < G.W; x += 240) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, G.H); g.stroke(); }
      for (let y = 0; y < G.H; y += 240) { g.beginPath(); g.moveTo(0, y); g.lineTo(G.W, y); g.stroke(); }
      for (const r of [180, 420, 900]) { g.strokeStyle = 'rgba(255,106,42,0.16)'; g.lineWidth = 10; g.beginPath(); g.arc(G.W / 2, G.H / 2, r, 0, U.TAU); g.stroke(); }
      const gr = g.createRadialGradient(G.W / 2, G.H / 2, 0, G.W / 2, G.H / 2, 300); gr.addColorStop(0, 'rgba(255,90,40,0.18)'); gr.addColorStop(1, 'rgba(255,90,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, G.W, G.H);
    }
    g.globalAlpha = 1;
    // hazard border band
    const B = 40;
    g.save(); g.beginPath(); g.rect(0, 0, G.W, G.H); g.rect(B, B, G.W - B * 2, G.H - B * 2); g.clip('evenodd');
    g.fillStyle = PAL.hazardDark; g.fillRect(0, 0, G.W, G.H);
    g.strokeStyle = F.accent; g.lineWidth = 16; g.globalAlpha = 0.7;
    for (let i = -G.H; i < G.W + G.H; i += 44) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + G.H, G.H); g.stroke(); }
    g.restore();
    g.strokeStyle = '#000'; g.lineWidth = 3; g.strokeRect(B, B, G.W - B * 2, G.H - B * 2);
    if (R.floorExtra) R.floorExtra(g, sc); // v2.2.0 Hollowline landmarks
    return c;
  }

  function buildVignette() {
    const c = document.createElement('canvas'); c.width = G.viewW; c.height = G.viewH;
    const g = c.getContext('2d'), gr = g.createRadialGradient(G.viewW / 2, G.viewH / 2, Math.min(G.viewW, G.viewH) * 0.35, G.viewW / 2, G.viewH / 2, Math.max(G.viewW, G.viewH) * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = gr; g.fillRect(0, 0, G.viewW, G.viewH); return c;
  }

  // ---------- shapes ----------
  function poly(n, r, rot = 0) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * U.TAU; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }
  function bodyFill(e, base) { return e.flash > 0 ? '#fff6e0' : base; }

  function plate(w, h, col) { ctx.fillStyle = col; ctx.fillRect(-w / 2, -h / 2, w, h); }
  function core(x, y, r, col) { ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, col, x, y, r * 3); FX.drawGlow(ctx, '#fff4d6', x, y, r); ctx.globalCompositeOperation = 'source-over'; }

  function drawEnemy(e) {
    const P = G.player;
    const ph = G.time * (e.type === 'drone' ? 5 : 7) + (e.flank || 0) * 9, hover = e.type === 'drone' || e.bossId === 'carrier' || e.type === 'medic', moving = !(e.frozenT > 0 || e.stunT > 0);
    const bob = moving ? (hover ? Math.sin(ph) * 3 : (e.type === 'hulk' || e.type === 'aegis' || e.type === 'rammer' || e.type === 'sniper') ? Math.abs(Math.sin(ph)) * 1.6 : 0) : 0;
    ctx.save(); ctx.translate(e.x, e.y);
    // ground shadow (shrinks as hover units rise)
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(3, 5, e.r * 1.05 * (hover ? 0.9 - bob * 0.02 : 1), e.r * 0.8 * (hover ? 0.9 - bob * 0.02 : 1), 0, 0, U.TAU); ctx.fill();
    ctx.translate(0, -bob);
    const col = bodyFill(e, e.color), dark = '#1a1412';
    if (R.drawKind && R.drawKind(ctx, e, col, dark, core)) { // v2.2.0: hostile types drawn by later modules
    } else if (e.type === 'skitterer') {
      ctx.rotate(e.ang);
      const leg = Math.sin(G.time * 32 + e.flank * 10) * 4;
      ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (const s of [-1, 1]) { ctx.moveTo(2, s * 5); ctx.lineTo(8 + leg * s, s * 15); ctx.moveTo(-4, s * 5); ctx.lineTo(-10 - leg * s, s * 15); }
      ctx.stroke();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(e.r + 5, 0); ctx.lineTo(-e.r - 2, -e.r); ctx.lineTo(-e.r * 0.4, 0); ctx.lineTo(-e.r - 2, e.r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(e.r + 2, 0); ctx.lineTo(-e.r + 1, -e.r * 0.78); ctx.lineTo(-e.r * 0.35, 0); ctx.lineTo(-e.r + 1, e.r * 0.78); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a2c16'; ctx.fillRect(-e.r * 0.4, -2, e.r * 0.8, 4);
      core(e.r * 0.45, 0, 2.2, '#ffb04a');
    } else if (e.type === 'rammer') {
      ctx.rotate(e.ang);
      const hot = e.state === 'aim' || e.state === 'lunge';
      // v1.0 rear thruster plume (flares on lunge)
      { const L = e.state === 'lunge' ? 34 : 12 + Math.sin(G.time * 30 + e.flank * 9) * 3; ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        for (const [w, c] of [[8, 'rgba(255,122,42,0.35)'], [3, 'rgba(255,240,192,0.8)']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-e.r, 0); ctx.lineTo(-e.r - L, 0); ctx.stroke(); }
        ctx.globalCompositeOperation = 'source-over'; }
      // tracks
      ctx.fillStyle = '#211714'; ctx.fillRect(-e.r, -e.r - 2, e.r * 1.6, 6); ctx.fillRect(-e.r, e.r - 4, e.r * 1.6, 6);
      ctx.fillStyle = '#3a1b16'; ctx.fillRect(-e.r, -e.r * 0.75, e.r * 1.5, e.r * 1.5);
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(e.r * 0.15, -e.r * 0.85); ctx.lineTo(-e.r * 0.85, -e.r * 0.6); ctx.lineTo(-e.r * 0.85, e.r * 0.6); ctx.lineTo(e.r * 0.15, e.r * 0.85); ctx.closePath(); ctx.fill();
      // ram plate
      ctx.fillStyle = hot ? '#ffd0a0' : '#6b2a20'; ctx.beginPath(); ctx.moveTo(e.r + 8, 0); ctx.lineTo(e.r * 0.2, -e.r); ctx.lineTo(e.r * 0.05, -e.r * 0.8); ctx.lineTo(e.r * 0.05, e.r * 0.8); ctx.lineTo(e.r * 0.2, e.r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1c0f0c'; ctx.fillRect(-e.r * 0.6, -3, e.r * 0.5, 6);
      if (hot) { core(-e.r * 0.95, -e.r * 0.45, 3, '#ff8a3d'); core(-e.r * 0.95, e.r * 0.45, 3, '#ff8a3d'); }
      core(-e.r * 0.2, 0, 2.5, hot ? '#ffd07a' : '#d94b3b');
    } else if (e.type === 'hulk') {
      ctx.rotate(e.ang);
      ctx.fillStyle = '#211b10'; ctx.fillRect(-e.r - 4, -e.r - 4, e.r * 2 + 8, e.r * 2 + 8);
      ctx.fillStyle = col; ctx.fillRect(-e.r, -e.r, e.r * 2, e.r * 2);
      // v1.0 animated treads (segment links scroll while moving) + segmented armour seams
      for (const sd of [-1, 1]) { ctx.fillStyle = '#120f09'; ctx.fillRect(-e.r - 2, sd * (e.r + 1) - 4, e.r * 2 + 4, 8); ctx.fillStyle = '#3a3122'; const off = ((e.x + e.y) * 0.25) % 7; for (let x = -e.r - 2 + off; x < e.r; x += 7) ctx.fillRect(x, sd * (e.r + 1) - 3, 3, 6); }
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-e.r * 0.33, -e.r); ctx.lineTo(-e.r * 0.33, e.r); ctx.moveTo(e.r * 0.33, -e.r); ctx.lineTo(e.r * 0.33, e.r); ctx.stroke();
      ctx.fillStyle = '#4a3a20'; ctx.fillRect(-e.r + 5, -e.r + 5, e.r * 2 - 10, e.r * 2 - 10);
      ctx.fillStyle = '#2c2416'; for (const s of [-1, 1]) ctx.fillRect(-e.r + 4, s * (e.r - 6) - 2, e.r * 2 - 8, 4);
      // hazard chevrons
      ctx.fillStyle = PAL.hazard; ctx.globalAlpha = 0.7; for (let i = 0; i < 3; i++) ctx.fillRect(-e.r + 8 + i * 7, -e.r + 2, 3, 5); ctx.globalAlpha = 1;
      // mortar tube on turret
      ctx.fillStyle = '#16120a'; ctx.beginPath(); ctx.arc(0, 0, e.r * 0.5, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#2a2316'; ctx.fillRect(0, -7, e.r + 12, 14); ctx.fillStyle = '#0d0a06'; ctx.fillRect(e.r + 6, -5, 6, 10);
      const ch = Math.max(0, 1 - e.atk / 1.0);
      if (ch > 0) { ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, PAL.shell, e.r + 10, 0, 14 + ch * 22); ctx.globalCompositeOperation = 'source-over'; }
      core(0, 0, 3.5, '#ffb04a');
    } else if (e.type === 'aegis') {
      ctx.rotate(e.ang);
      ctx.fillStyle = '#1f2324'; poly(6, e.r + 4); ctx.fill();
      ctx.fillStyle = col; poly(6, e.r); ctx.fill();
      ctx.strokeStyle = '#3a4140'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; ctx.beginPath(); ctx.moveTo(Math.cos(a) * e.r, Math.sin(a) * e.r); ctx.lineTo(-Math.cos(a) * e.r, -Math.sin(a) * e.r); ctx.stroke(); }
      ctx.fillStyle = '#3c4342'; poly(6, e.r * 0.5); ctx.fill();
      ctx.fillStyle = '#2a2f2f'; ctx.fillRect(e.r * 0.4, -e.r * 0.8, 6, e.r * 1.6); // emitter bar
      core(0, 0, 3.5, e.shield > 0 ? '#f1e7c2' : '#e0883a');
      if (e.shield > 0) {
        const k = e.shield / e.shieldMax;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = FX.rgba(PAL.shield, 0.2 + 0.5 * k + (e.shieldFlash > 0 ? 0.35 : 0)); ctx.lineWidth = 12;
        ctx.beginPath(); ctx.arc(0, 0, e.r + 12, -1.15, 1.15); ctx.stroke();
        ctx.strokeStyle = '#fffbe8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, e.r + 12, -1.15, 1.15); ctx.stroke();
        ctx.lineWidth = 1; ctx.strokeStyle = FX.rgba(PAL.shield, 0.4);
        for (let i = -2; i <= 2; i++) { const a = i * 0.45; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (e.r + 6), Math.sin(a) * (e.r + 6)); ctx.lineTo(Math.cos(a) * (e.r + 18), Math.sin(a) * (e.r + 18)); ctx.stroke(); }
        ctx.globalCompositeOperation = 'source-over';
      } else { ctx.strokeStyle = '#555'; ctx.setLineDash([4, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, e.r + 12, -1.15, 1.15); ctx.stroke(); ctx.setLineDash([]); }
    } else if (e.type === 'sniper') {
      ctx.rotate(e.ang);
      ctx.strokeStyle = '#2a2214'; ctx.lineWidth = 3; // tripod legs
      for (const a of [2.2, -2.2, Math.PI]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (e.r + 6), Math.sin(a) * (e.r + 6)); ctx.stroke(); }
      ctx.fillStyle = '#211b10'; poly(5, e.r + 3); ctx.fill();
      ctx.fillStyle = col; poly(5, e.r); ctx.fill();
      ctx.fillStyle = '#2a2316'; ctx.fillRect(0, -3.5, e.r + 26, 7); ctx.fillStyle = '#0d0a06'; ctx.fillRect(e.r + 20, -2, 8, 4);
      ctx.fillStyle = '#3a2e18'; ctx.fillRect(e.r * 0.2, -7, 10, 4); // scope
      core(e.r * 0.5, -5, 2, e.state === 'aim' ? '#ffcf6a' : '#8a6a2a');
    } else if (e.type === 'hopper') {
      const sq = e.hopT > 0 ? 1.25 : 0.85 + Math.sin(G.time * 10) * 0.05;
      ctx.rotate(e.ang); ctx.scale(sq, 2 - sq);
      ctx.fillStyle = '#2a1410'; ctx.beginPath(); ctx.arc(0, 0, e.r + 3, 0, U.TAU); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, U.TAU); ctx.fill();
      ctx.fillStyle = PAL.hazard; for (let i = 0; i < 4; i++) { const a = i / 4 * U.TAU + G.time * 2; ctx.fillRect(Math.cos(a) * e.r * 0.6 - 2, Math.sin(a) * e.r * 0.6 - 2, 4, 4); }
      core(0, 0, 3 + Math.sin(G.time * 16) * 1, '#ffb04a');
    } else if (e.type === 'medic') {
      ctx.rotate(e.ang);
      ctx.fillStyle = '#1f2220'; poly(4, e.r + 4, Math.PI / 4); ctx.fill();
      ctx.fillStyle = col; poly(4, e.r, Math.PI / 4); ctx.fill();
      ctx.fillStyle = '#3c4038'; ctx.fillRect(-e.r * 0.15, -e.r * 0.6, e.r * 0.3, e.r * 1.2); ctx.fillRect(-e.r * 0.6, -e.r * 0.15, e.r * 1.2, e.r * 0.3);
      ctx.save(); ctx.rotate(G.time * 3); ctx.strokeStyle = '#e8dcae'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, e.r + 7, 0, 1.2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, e.r + 7, Math.PI, Math.PI + 1.2); ctx.stroke(); ctx.restore();
      core(0, 0, 3.5, '#f1e7c2');
    } else if (e.type === 'stalker') { // phase stalker: angular blade chassis, shimmer while phasing
      ctx.rotate(e.ang); if (e.state === 'phase') ctx.globalAlpha = 0.35 + 0.3 * Math.sin(G.time * 40);
      ctx.fillStyle = '#1c1814'; ctx.beginPath(); ctx.moveTo(e.r + 6, 0); ctx.lineTo(-e.r, -e.r); ctx.lineTo(-e.r * 0.4, 0); ctx.lineTo(-e.r, e.r); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(e.r + 2, 0); ctx.lineTo(-e.r * 0.7, -e.r * 0.7); ctx.lineTo(-e.r * 0.2, 0); ctx.lineTo(-e.r * 0.7, e.r * 0.7); ctx.closePath(); ctx.fill();
      core(e.r * 0.2, 0, 3, '#ffcf6a'); ctx.globalAlpha = 1;
    } else if (e.type === 'turret') { // anchored emplacement: octagon base, twin rotating barrels, shield arc
      ctx.fillStyle = '#16130c'; poly(8, e.r + 5, Math.PI / 8); ctx.fill(); ctx.fillStyle = '#3a3628'; poly(8, e.r, Math.PI / 8); ctx.fill();
      ctx.rotate(e.ang); ctx.fillStyle = col; poly(6, e.r * 0.62, 0); ctx.fill();
      ctx.fillStyle = '#2a2414'; for (const s2 of [-1, 1]) ctx.fillRect(e.r * 0.3, s2 * 5 - 2.5, e.r + 8, 5);
      if (e.shield > 0) { ctx.strokeStyle = FX.rgba(PAL.shield, 0.75 + (e.shieldFlash > 0 ? 0.25 : 0)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, e.r + 10, -1.15, 1.15); ctx.stroke(); }
      core(0, 0, 3.5, '#ffb04a');
    } else if (e.type === 'brood') { // brood carrier: round hull with drone pods
      ctx.rotate(e.ang); ctx.fillStyle = '#1c1814'; ctx.beginPath(); ctx.arc(0, 0, e.r + 4, 0, U.TAU); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, e.r, 0, U.TAU); ctx.fill();
      for (let i = 0; i < 6; i++) { const a = i / 6 * U.TAU + G.time * 0.6; ctx.fillStyle = e.released && i % 2 ? '#2a2016' : '#d9c08a'; ctx.beginPath(); ctx.arc(Math.cos(a) * e.r * 0.62, Math.sin(a) * e.r * 0.62, 3.5, 0, U.TAU); ctx.fill(); }
      core(0, 0, 4, '#ffb04a');
    } else if (e.type === 'sapper') { // cryo-sapper: crab chassis with coolant tank
      ctx.rotate(e.ang); ctx.strokeStyle = '#2a302e'; ctx.lineWidth = 3;
      for (const s2 of [-1, 1]) for (let k = 0; k < 2; k++) { const lg = Math.sin(G.time * 12 + k * 2 + s2) * 3; ctx.beginPath(); ctx.moveTo(-4 + k * 8, s2 * e.r * 0.5); ctx.lineTo(-6 + k * 10 + lg, s2 * (e.r + 6)); ctx.stroke(); }
      ctx.fillStyle = '#1e2624'; poly(6, e.r + 2, 0); ctx.fill(); ctx.fillStyle = col; poly(6, e.r * 0.8, 0); ctx.fill();
      ctx.fillStyle = '#8fb8b0'; ctx.fillRect(-e.r * 0.8, -4, e.r * 0.7, 8); core(e.r * 0.4, 0, 3, '#e8fbfb');
    } else if (e.type === 'microdrone') {
      ctx.rotate(e.ang); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(e.r + 3, 0); ctx.lineTo(-e.r, -e.r); ctx.lineTo(-e.r, e.r); ctx.closePath(); ctx.fill();
    } else if (e.type === 'pylon') {
      ctx.fillStyle = '#16130c'; ctx.fillRect(-e.r, -e.r, e.r * 2, e.r * 2);
      ctx.fillStyle = col; ctx.fillRect(-e.r + 3, -e.r + 3, e.r * 2 - 6, e.r * 2 - 6);
      ctx.fillStyle = '#16130c'; for (let i = -1; i <= 1; i++) ctx.fillRect(-e.r + 5, i * 6 - 1, e.r * 2 - 10, 2);
      core(0, 0, 4, '#ffd36b');
    } else if (e.type === 'drone') {
      ctx.rotate(G.time * 6);
      ctx.fillStyle = '#2a2214'; for (let i = 0; i < 3; i++) { const a = i / 3 * U.TAU; ctx.fillRect(Math.cos(a) * e.r - 3, Math.sin(a) * e.r - 3, 6, 6); }
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, e.r * 0.7, 0, U.TAU); ctx.fill();
      core(0, 0, 2.5, '#f1e7c2');
    } else if (LL.Render.drawPart && LL.Render.drawPart(ctx, e, col)) { // v1.4 commander components (batteries, barrier pylons, repair totems, decoys)
    } else if (e.boss) {
      const pulse = 0.5 + 0.5 * Math.sin(G.time * 4), hot = e.state === 'aim' || e.state === 'lunge';
      ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, e.color, 0, 0, e.r * 3.4); ctx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.rotate(G.time * 0.25);
      ctx.fillStyle = '#151110'; poly(8, e.r + 10); ctx.fill();
      ctx.strokeStyle = e.color; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.arc(0, 0, e.r + 16, 0, U.TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      ctx.rotate(hot || e.bossId === 'juggernaut' ? e.ang : Math.atan2(P.y - e.y, P.x - e.x));
      if (e.bossId === 'juggernaut') { ctx.fillStyle = '#1c1610'; ctx.fillRect(-e.r - 6, -e.r - 4, e.r * 1.8, 14); ctx.fillRect(-e.r - 6, e.r - 10, e.r * 1.8, 14); } // treads
      ctx.fillStyle = col; poly(8, e.r); ctx.fill();
      ctx.fillStyle = '#2a1d18'; poly(8, e.r * 0.72, Math.PI / 8); ctx.fill();
      if (e.bossId === 'warden') { // twin foundry ladles
        ctx.fillStyle = '#3a241c'; for (const s of [-1, 1]) { ctx.fillRect(e.r * 0.2, s * e.r * 0.55 - 7, e.r * 0.95, 14); }
        core(e.r * 1.1, -e.r * 0.55, 5, '#ff8a3d'); core(e.r * 1.1, e.r * 0.55, 5, '#ff8a3d');
      } else if (e.bossId === 'juggernaut') { // dual mortar tubes
        ctx.fillStyle = '#2a2016'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(-e.r * 0.2, s * e.r * 0.4, 13, 0, U.TAU); ctx.fill(); ctx.fillRect(-e.r * 0.2, s * e.r * 0.4 - 6, e.r * 0.8, 12); }
        core(-e.r * 0.2, -e.r * 0.4, 4, '#ff8a3d'); core(-e.r * 0.2, e.r * 0.4, 4, '#ff8a3d');
        if (e.guarded) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = FX.rgba('#ffd36b', 0.55); ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, e.r + 22, -1.0, 1.0); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
      } else if (e.bossId === 'carrier') { // hover deck with launch bays and emitters
        ctx.fillStyle = '#2a2416'; ctx.fillRect(-e.r * 0.9, -e.r * 0.25, e.r * 1.8, e.r * 0.5);
        for (const s of [-1, 1]) { ctx.fillStyle = '#16130c'; ctx.fillRect(-e.r * 0.5, s * e.r * 0.62 - 6, e.r, 12); core(e.r * 0.6, s * e.r * 0.62, 3.5, '#ffcf6a'); }
        ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = i / 4 * U.TAU + G.time; FX.drawGlow(ctx, '#ffb04a', Math.cos(a) * e.r * 0.85, Math.sin(a) * e.r * 0.85, 14); } ctx.globalCompositeOperation = 'source-over';
      } else if (e.bossId === 'colossus') { // reactor vents + heat fins
        for (let i = 0; i < 6; i++) { const a = i / 6 * U.TAU; ctx.save(); ctx.rotate(a); ctx.fillStyle = '#2a1410'; ctx.fillRect(e.r * 0.55, -6, e.r * 0.5, 12); ctx.restore(); core(Math.cos(a) * e.r * 0.85, Math.sin(a) * e.r * 0.85, 3, '#ff5a2a'); }
      } else if (e.bossId === 'architect') { // furnace architect: crucible ring, twin emitter arms, vent stacks
        ctx.fillStyle = '#2a1a12'; poly(12, e.r * 0.62); ctx.fill();
        for (const s2 of [-1, 1]) { ctx.fillStyle = '#3a241c'; ctx.fillRect(e.r * 0.15, s2 * e.r * 0.5 - 7, e.r * 1.05, 14); core(e.r * 1.2, s2 * e.r * 0.5, 5, '#ffcf6a'); }
        for (let i = 0; i < 4; i++) { const a = i / 4 * U.TAU + Math.PI / 4; ctx.fillStyle = e.vent > 0 ? '#ff8a3d' : '#1a1412'; ctx.fillRect(Math.cos(a) * e.r * 0.7 - 6, Math.sin(a) * e.r * 0.7 - 6, 12, 12); }
        if (e.vent > 0) { ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#ff8a3d', 0, 0, e.r * 2.4); ctx.globalCompositeOperation = 'source-over'; }
      } else if (e.bossId === 'crucible') { // mobile smelter: rotating crucible drum, pour spouts, furnace mouth
        ctx.save(); ctx.rotate(G.time * 0.6); ctx.fillStyle = '#2a1a12'; poly(12, e.r * 0.6); ctx.fill();
        ctx.strokeStyle = '#5a3a28'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i / 6 * U.TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * e.r * 0.2, Math.sin(a) * e.r * 0.2); ctx.lineTo(Math.cos(a) * e.r * 0.58, Math.sin(a) * e.r * 0.58); ctx.stroke(); }
        ctx.restore();
        ctx.fillStyle = '#3a241c'; for (const s of [-1, 0, 1]) ctx.fillRect(e.r * 0.5, s * e.r * 0.45 - 8, e.r * 0.65, 16);
        for (const s of [-1, 0, 1]) core(e.r * 1.15, s * e.r * 0.45, 5, e.enraged ? '#ff3a1a' : '#ff8a3d');
        ctx.fillStyle = PAL.hazard; ctx.globalAlpha = 0.7; for (let i = 0; i < 6; i++) ctx.fillRect(-e.r * 0.9 + i * 9, -e.r * 0.95, 5, 8); ctx.globalAlpha = 1;
        if (e.guarded) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = FX.rgba('#ffd36b', 0.4 + 0.2 * Math.sin(G.time * 8)); ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, e.r + 26, 0, U.TAU); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
        if (e.enraged) { ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#ff3a1a', 0, 0, e.r * 2.2); ctx.globalCompositeOperation = 'source-over'; }
      } else if (LL.Render.drawHull && LL.Render.drawHull(ctx, e, col)) { // v1.4 VALIANT / VULCAN-IX / NULL ARCHITECT hull detail
      } else { // toll lance
        ctx.fillStyle = '#3a2c1a'; ctx.fillRect(0, -8, e.r * 1.5, 16); ctx.fillStyle = '#16100a'; ctx.fillRect(e.r * 1.3, -5, e.r * 0.4, 10);
        core(e.r * 1.6, 0, 5, '#f0c84a');
      }
      ctx.strokeStyle = e.color; ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) { const a = i / 8 * U.TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * e.r * 0.72, Math.sin(a) * e.r * 0.72); ctx.lineTo(Math.cos(a) * (e.r + 4), Math.sin(a) * (e.r + 4)); ctx.stroke(); }
      core(0, 0, e.r * (0.22 + pulse * 0.08), e.phase === 2 ? '#ffd07a' : e.color);
    }
    ctx.restore();
    // status overlays
    if (e.frozenT > 0) {
      ctx.fillStyle = 'rgba(230,240,235,0.55)'; poly2(e.x, e.y, 6, e.r + 3, 0.3); ctx.fill();
      ctx.strokeStyle = '#f2f7f0'; ctx.lineWidth = 1.5; ctx.stroke();
    } else if (e.chillT > 0) { ctx.strokeStyle = 'rgba(220,232,226,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 3, 0, U.TAU); ctx.stroke(); }
    // damage state: cracks below 40% (sparks are spawned by the enemy update, not here)
    if (e.hp < e.max * 0.4 && e.r > 11) { ctx.strokeStyle = 'rgba(10,8,6,0.85)'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = e.flank * 7 + i * 2.1; ctx.moveTo(e.x + Math.cos(a) * e.r * 0.15, e.y + Math.sin(a) * e.r * 0.15); ctx.lineTo(e.x + Math.cos(a + 0.3) * e.r * 0.55, e.y + Math.sin(a + 0.3) * e.r * 0.55); ctx.lineTo(e.x + Math.cos(a - 0.1) * e.r * 0.9, e.y + Math.sin(a - 0.1) * e.r * 0.9); } ctx.stroke(); }
    if (e.elite) { ctx.strokeStyle = FX.rgba(PAL.rarity.legendary, 0.6 + 0.3 * Math.sin(G.time * 5)); ctx.lineWidth = 2; poly2(e.x, e.y, 6, e.r + 8, G.time); ctx.stroke(); }
    if (e.fx) drawStatus(e);
    if (e.affix) LL.Affix.draw(ctx, e);
    if (e.drT > 0) { ctx.strokeStyle = FX.rgba('#f1e7c2', 0.5); ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 5, 0, U.TAU); ctx.stroke(); ctx.setLineDash([]); }
    if (e.burnT > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; FX.drawGlow(ctx, PAL.burn, e.x, e.y, e.r * 2.2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (e.apex || e.lieutenant) { ctx.strokeStyle = FX.rgba(e.apex ? PAL.rarity.mythic : PAL.rarity.legendary, 0.7 + 0.3 * Math.sin(G.time * 6)); ctx.lineWidth = e.apex ? 4 : 2.5; poly2(e.x, e.y, e.apex ? 8 : 6, e.r + 30, -G.time * 0.5); ctx.stroke(); }
    if (e.mini || e.lieutenant || ((e.elite || e.heavy) && !e.boss && e.hp < e.max)) hpBar20(e); // v2.0.4: clearer floating bars
  }
  // v2.0.4 floating Hull bar: dark backing + outline, damage-trail ghost, 25% ticks; named bosses also show % left
  function hpBar20(e) {
    const big = e.mini || e.lieutenant, k = Math.max(0, Math.min(1, e.hp / e.max)), w = big ? Math.max(84, e.r * 2.6) : Math.max(30, e.r * 2.2), h = big ? 8 : 5;
    const x = e.x - w / 2, y = e.y - e.r - (big ? 24 : 13);
    if (e.hpG === undefined || e.hpG < k) e.hpG = k; else e.hpG = Math.max(k, e.hpG - 0.6 * (1 / 60));
    ctx.fillStyle = 'rgba(8,8,8,0.85)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#2a1512'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#f4e2c0'; ctx.fillRect(x, y, w * e.hpG, h);
    ctx.fillStyle = e.mini ? PAL.rarity.legendary : e.lieutenant ? '#e8603e' : e.elite ? '#e2503a' : '#d8cfb8'; ctx.fillRect(x, y, w * k, h);
    ctx.fillStyle = 'rgba(8,8,8,0.7)'; for (let i = 1; i < 4; i++) ctx.fillRect(x + w * i / 4 - 0.5, y, 1, h);
    if (big) {
      ctx.font = 'bold 11px Bahnschrift, Arial Narrow, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.textAlign = 'left'; ctx.strokeText(e.name, x, y - 5); ctx.fillStyle = '#e8dcc0'; ctx.fillText(e.name, x, y - 5);
      const pc = (k * 100).toFixed(k < 0.1 ? 1 : 0) + '%'; ctx.textAlign = 'right'; ctx.font = 'bold 13px Bahnschrift, Arial Narrow, sans-serif'; ctx.strokeText(pc, x + w, y - 5); ctx.fillStyle = k < 0.25 ? '#ff6a4a' : '#fff0c0'; ctx.fillText(pc, x + w, y - 5);
      ctx.textAlign = 'center';
    }
  }
  // v0.3.4 status overlays: Gravitized (inward spiral), Ruptured (crimson fracture pips), Corroded (lime drip), Bleeding (red streaks), Shocked (arc flicker)
  function drawStatus(e) {
    const St = LL.Status, x = e.x, y = e.y, r = e.r;
    if (St.has(e, 'grav')) { const lv = e.fx.grav.n; ctx.strokeStyle = FX.rgba(lv > 1 ? '#ffb347' : '#d9a227', 0.75); ctx.lineWidth = lv > 1 ? 2.5 : 1.5; for (let i = 0; i < 2 + lv; i++) { const a = -G.time * 3 + i * U.TAU / (2 + lv); ctx.beginPath(); ctx.arc(x, y, r + 6 + (i % 2) * 3, a, a + 1.1); ctx.stroke(); } }
    if (St.has(e, 'rupture')) { const n = e.fx.rupture.n; ctx.fillStyle = '#e8483a'; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.32; ctx.save(); ctx.translate(x + Math.cos(a) * (r + 7), y + Math.sin(a) * (r + 7)); ctx.rotate(a); ctx.fillRect(-1.5, -3, 3, 6); ctx.restore(); } }
    if (St.has(e, 'corrode')) { ctx.fillStyle = FX.rgba('#b9e86a', 0.7); for (let i = 0; i < 3; i++) { const a = e.flank * 5 + i * 2.1, d = ((G.time * 0.8 + i / 3) % 1); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.4 + d * 8, 2.2 * (1 - d * 0.5), 0, U.TAU); ctx.fill(); } }
    if (St.has(e, 'bleed')) { ctx.strokeStyle = FX.rgba('#c8323a', 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < Math.min(4, e.fx.bleed.n); i++) { const a = e.flank * 3 + i * 1.7; ctx.moveTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); ctx.lineTo(x + Math.cos(a) * r * 0.5 + 2, y + Math.sin(a) * r * 0.5 + 6); } ctx.stroke(); }
    if (St.has(e, 'shock') && Math.random() < 0.35) { ctx.strokeStyle = FX.rgba('#8fd6d8', 0.9); ctx.lineWidth = 1.2; ctx.beginPath(); let px = x - r, py = y + U.rand(-r, r) * 0.5; ctx.moveTo(px, py); for (let i = 0; i < 4; i++) { px += r / 2; py = y + U.rand(-r, r) * 0.6; ctx.lineTo(px, py); } ctx.stroke(); }
  }
  function poly2(x, y, n, r, rot) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * U.TAU; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }

  // v0.4 telegraph kit: radial detonation fill, progress sweep ring, dashed perimeter chevrons, dark/bright contrast edge
  function telegraphCircle(x, y, r, k) {
    ctx.fillStyle = FX.rgba(PAL.telegraph, 0.06 + 0.08 * k); ctx.beginPath(); ctx.arc(x, y, r, 0, U.TAU); ctx.fill();
    ctx.fillStyle = FX.rgba(PAL.telegraph, 0.18 + 0.22 * k); ctx.beginPath(); ctx.arc(x, y, r * k, 0, U.TAU); ctx.fill(); // detonation fill grows to the edge
    ctx.strokeStyle = 'rgba(8,8,8,0.7)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r, 0, U.TAU); ctx.stroke();
    ctx.strokeStyle = FX.rgba(PAL.telegraph, 0.9); ctx.lineWidth = 2; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -G.time * 30; ctx.beginPath(); ctx.arc(x, y, r, 0, U.TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ffe2c8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + U.TAU * k); ctx.stroke(); // progress sweep
    ctx.fillStyle = FX.rgba(PAL.telegraph, 0.9);
    for (let i = 0; i < 4; i++) { const a = i / 4 * U.TAU + G.time * 0.8, cx = x + Math.cos(a) * (r + 14), cy = y + Math.sin(a) * (r + 14); ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + Math.PI); ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-3, -5); ctx.lineTo(-1, 0); ctx.lineTo(-3, 5); ctx.closePath(); ctx.fill(); ctx.restore(); } // inward chevrons
  }
  function drawTelegraphs() {
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.type === 'medic' && e.tethers) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = FX.rgba('#f1e7c2', 0.45); ctx.lineWidth = 3; for (const o of e.tethers) { ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(o.x, o.y); ctx.stroke(); } ctx.globalCompositeOperation = 'source-over'; }
      if (e.type === 'drone' && e.parent) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = FX.rgba('#c9a24a', 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.parent.x, e.parent.y); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
      if (e.state !== 'aim') continue;
      if (e.type === 'stalker' && e.state === 'phase' && !e.dead) { const k = 1 - e.t / 0.75; ctx.strokeStyle = FX.rgba('#ffcf6a', 0.4 + 0.5 * k); ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(e.bx, e.by, 34, 0, U.TAU); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(e.bx, e.by, 34, -Math.PI / 2, -Math.PI / 2 + U.TAU * k); ctx.lineWidth = 3; ctx.stroke(); }
      if (e.type === 'sniper') { // amber sightline; solid when locked
        const lock = e.t <= 0.4, x2 = e.x + Math.cos(e.ang) * 1400, y2 = e.y + Math.sin(e.ang) * 1400;
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = FX.rgba('#ffcf6a', lock ? 0.9 : 0.35); ctx.lineWidth = lock ? 3 : 1.5;
        if (!lock) ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); ctx.globalCompositeOperation = 'source-over';
        continue;
      }
      const len = e.boss ? 760 : 460, k = e.boss ? 1 : U.clamp(1 - e.t / 0.8, 0, 1);
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = FX.rgba(PAL.telegraph, 0.08 + 0.12 * k); ctx.fillRect(0, -e.r, len, e.r * 2);
      ctx.strokeStyle = FX.rgba(PAL.telegraph, 0.5 + 0.5 * k); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -e.r); ctx.lineTo(len, -e.r); ctx.moveTo(0, e.r); ctx.lineTo(len, e.r); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * (0.3 + 0.7 * k), 0); ctx.stroke();
      ctx.restore();
    }
    for (const s of G.shells) {
      const k = s.t / s.T;
      ctx.globalCompositeOperation = 'source-over';
      telegraphCircle(s.tx, s.ty, s.r, k);
      // shell in flight (arc)
      if (s.ground) continue; // ground blasts have no shell in flight
      const x = U.lerp(s.sx, s.tx, k), y = U.lerp(s.sy, s.ty, k) - Math.sin(k * Math.PI) * 160;
      ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, PAL.shell, x, y, 26); FX.drawGlow(ctx, '#fff0c0', x, y, 8);
      ctx.globalCompositeOperation = 'source-over';
    }
    for (const m of G.mines) {
      const blink = m.arm > 0 ? 0.3 : (m.trig >= 0 ? (Math.sin(G.time * 60) > 0 ? 1 : 0.2) : 0.6 + 0.4 * Math.sin(G.time * 8));
      const mc = m.frost ? '#c9ddd2' : PAL.telegraph;
      ctx.strokeStyle = FX.rgba(mc, 0.35); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(m.x, m.y, 85, 0, U.TAU); ctx.stroke();
      if (m.frost) { const k = (G.time * 1.5) % 1; ctx.strokeStyle = FX.rgba(mc, 0.4 * (1 - k)); ctx.beginPath(); ctx.arc(m.x, m.y, 85 * k, 0, U.TAU); ctx.stroke(); }
      ctx.fillStyle = m.frost ? '#1e2624' : '#2a2220'; ctx.beginPath(); ctx.arc(m.x, m.y, 10, 0, U.TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = blink; FX.drawGlow(ctx, mc, m.x, m.y, 18); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    for (const l of G.lanes) {
      ctx.globalCompositeOperation = 'lighter';
      if (!l.fired) {
        const k = l.t / l.T;
        ctx.strokeStyle = FX.rgba(PAL.telegraph, 0.1 + 0.12 * k); ctx.lineWidth = l.w * 2; ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
        ctx.strokeStyle = FX.rgba(PAL.telegraph, 0.35 + 0.4 * k); ctx.lineWidth = l.w * 2 * k; ctx.stroke(); // width fill = time to fire
        ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = FX.rgba(PAL.telegraph, 0.9); ctx.lineWidth = 1.5; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -G.time * 40;
        const nx = -(l.y2 - l.y1), ny = l.x2 - l.x1, nl = Math.hypot(nx, ny) || 1, ox = nx / nl * l.w, oy = ny / nl * l.w;
        ctx.beginPath(); ctx.moveTo(l.x1 + ox, l.y1 + oy); ctx.lineTo(l.x2 + ox, l.y2 + oy); ctx.moveTo(l.x1 - ox, l.y1 - oy); ctx.lineTo(l.x2 - ox, l.y2 - oy); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalCompositeOperation = 'lighter';
      } else {
        const k = 1 - (l.t - l.T) / 0.25;
        ctx.strokeStyle = FX.rgba('#ffd07a', k); ctx.lineWidth = l.w * 2 * k; ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
        ctx.strokeStyle = FX.rgba('#fffbe8', k); ctx.lineWidth = 4 * k; ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  function drawPools() {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of G.pools) {
      const a = Math.min(1, p.t / 0.5) * Math.min(1, (p.max - p.t) / 0.15 + 0.2);
      ctx.globalAlpha = 0.55 * a; FX.drawGlow(ctx, p.color, p.x, p.y, p.r * 2.1);
      ctx.globalAlpha = 0.35 * a; FX.drawGlow(ctx, '#ffd07a', p.x, p.y, p.r * 0.9);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // v1.6: tiered XP orbs (value bands), larger and tier-coloured: shard, prism, hex cell, star core, solar core
  const GEM_T = [
    { max: 1.5, s: 4.2, glow: '#9fe06b', fill: '#e4ffc8', rim: '#6fbf3a', n: 4 },
    { max: 4, s: 5.4, glow: '#6fb7ff', fill: '#dcefff', rim: '#3a86d8', n: 4 },
    { max: 12, s: 6.6, glow: '#f2b33d', fill: '#fff1c8', rim: '#c98a1c', n: 6 },
    { max: 40, s: 8, glow: '#e8483a', fill: '#ffd8cc', rim: '#b8301f', n: 6 },
    { max: Infinity, s: 9.6, glow: '#ffd36b', fill: '#fffbe8', rim: '#e8a23a', n: 8 }
  ];
  R.gemTier = v => { for (const t of GEM_T) if (v <= t.max) return t; return GEM_T[4]; };
  R.drawGem = g => {
    const T = R.gemTier(g.v), k = GEM_T.indexOf(T), s = T.s, a = (k < 2 ? Math.PI / 4 : G.time * (0.8 + k * 0.4)) + g.x * 0.01;
    ctx.save(); ctx.translate(g.x, g.y + Math.sin(G.time * 4 + g.y * 0.05) * (g.mag ? 0 : 1.2)); ctx.rotate(a);
    ctx.beginPath();
    for (let i = 0; i < T.n * (k >= 4 ? 2 : 1); i++) { const ang = i / (T.n * (k >= 4 ? 2 : 1)) * Math.PI * 2, r = k >= 4 && i % 2 ? s * 0.55 : s; ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); }
    ctx.closePath(); ctx.fillStyle = T.rim; ctx.fill();
    ctx.scale(0.62, 0.62); ctx.fillStyle = T.fill; ctx.fill();
    ctx.restore();
  };
  function drawPickups() {
    ctx.globalCompositeOperation = 'lighter';
    for (const g of G.gems) { if (!G.vis(g.x, g.y, 30)) continue; const T = R.gemTier(g.v); FX.drawGlow(ctx, T.glow, g.x, g.y, T.s * (4.2 + 0.6 * Math.sin(G.time * 5 + g.x))); } // v1.6 tiered orbs
    for (const d of G.drops) {
      const col = d.type === 'gear' ? PAL.rarity[d.item.rarity] : d.type === 'heal' ? PAL.heal : PAL.scrap;
      FX.drawGlow(ctx, col, d.x, d.y, d.type === 'gear' ? 46 + Math.sin(G.time * 6) * 6 : 20);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const g of G.gems) { if (!G.vis(g.x, g.y, 30)) continue; R.drawGem(g); }
    for (const d of G.drops) {
      if (d.type === 'gear') {
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(G.time * 1.5);
        ctx.fillStyle = '#16120d'; ctx.fillRect(-9, -9, 18, 18); ctx.strokeStyle = PAL.rarity[d.item.rarity]; ctx.lineWidth = 2.5; ctx.strokeRect(-9, -9, 18, 18);
        ctx.restore();
      } else if (d.type === 'heal') { ctx.fillStyle = '#ffd8c8'; ctx.fillRect(d.x - 6, d.y - 2, 12, 4); ctx.fillRect(d.x - 2, d.y - 6, 4, 12); }
      else { ctx.fillStyle = PAL.scrap; ctx.fillRect(d.x - 3, d.y - 3, 6, 6); }
    }
  }

  function drawPlayer() {
    const P = G.player, op = G.op || LL.OPERATORS.deadeye, K = LL.Input.keys;
    const mvx = (K.d ? 1 : 0) - (K.a ? 1 : 0), mvy = (K.s ? 1 : 0) - (K.w ? 1 : 0);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(P.x + 3, P.y + 5, P.r * 1.1, P.r * 0.85, 0, 0, U.TAU); ctx.fill();
    // thruster wash opposite to movement
    if (mvx || mvy || P.dashT > 0) {
      const a = P.dashT > 0 ? Math.atan2(-P.dashDY, -P.dashDX) : Math.atan2(-mvy, -mvx), L = P.dashT > 0 ? 46 : 18 + Math.sin(G.time * 40) * 4;
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (const s of [-0.5, 0.5]) {
        const bx = P.x + Math.cos(a + s) * (P.r + 1), by = P.y + Math.sin(a + s) * (P.r + 1), fl = 0.75 + Math.random() * 0.35;
        for (const [w, c, al, lk] of [[9, '#ff7a2a', 0.35, 1], [5, '#ffb04a', 0.6, 0.75], [2, '#fff0c0', 0.9, 0.45]]) { ctx.strokeStyle = FX.rgba(c, al); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a) * L * lk * fl, by + Math.sin(a) * L * lk * fl); ctx.stroke(); }
        FX.drawGlow(ctx, '#ffb04a', bx, by, P.dashT > 0 ? 22 : 10 + Math.random() * 4);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.save(); ctx.translate(P.x, P.y);
    // diegetic feet gauges: dash (left), primary weapon cycle (right; hidden for cycle-less weapons)
    const dashK = 1 - U.clamp(P.dashCd / G.stats.dashCd, 0, 1), wK = LL.Weapons.primaryRatio(), gr = P.r + 12, B = Math.PI / 2;
    ctx.lineCap = 'butt'; ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.arc(0, 0, gr, B + 0.18, B + 1.35); ctx.stroke();
    ctx.strokeStyle = dashK >= 1 ? PAL.dash : 'rgba(255,216,138,0.45)';
    ctx.beginPath(); ctx.arc(0, 0, gr, B + 0.18, B + 0.18 + 1.17 * dashK); ctx.stroke();
    if (wK !== null) {
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.arc(0, 0, gr, B - 1.35, B - 0.18); ctx.stroke();
      const wcol = (G.weapons[0] && G.weaponDef(G.weapons[0]).color) || PAL.player;
      ctx.strokeStyle = wK >= 1 ? wcol : FX.rgba(wcol, 0.5);
      ctx.beginPath(); ctx.arc(0, 0, gr, B - 0.18, B - 0.18 - 1.17 * wK, true); ctx.stroke();
    }
    if (P.charge > 0) { ctx.strokeStyle = '#f4e27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, gr + 5, -B - P.charge * Math.PI, -B + P.charge * Math.PI); ctx.stroke(); }
    // chassis
    ctx.rotate(P.face);
    const dark = G.q23 && G.q23.black > 0, blink = !dark && P.inv > 0 && Math.floor(G.time * 20) % 2, body = dark ? '#3c4446' : blink ? '#fff' : P.hurtFlash > 0 ? '#ff9a7a' : op.color;
    // v1.1 Operator silhouettes: DEADEYE long-rifle kite, VULCAN twin rotary pods, BULWARK octagon + front plate, SPECTRE slim delta
    const sides = op.id === 'bulwark' ? 8 : op.id === 'spectre' ? 3 : op.id === 'deadeye' ? 5 : 6, rot0 = op.id === 'spectre' ? 0 : Math.PI / sides;
    ctx.fillStyle = '#16130c'; poly(sides, P.r + 4, rot0); ctx.fill();
    if (op.id === 'deadeye') { ctx.fillStyle = '#2a2414'; ctx.fillRect(P.r - 2, -2.5, P.r + 22, 5); ctx.fillStyle = '#e8d9a8'; ctx.fillRect(P.r * 0.2, -6.5, 10, 3); ctx.fillStyle = '#7d9bd6'; ctx.fillRect(P.r * 0.2 + 7, -6.5, 3, 3); ctx.fillStyle = '#3a3020'; ctx.beginPath(); ctx.moveTo(-P.r - 6, -P.r * 0.7); ctx.lineTo(-P.r * 0.3, 0); ctx.lineTo(-P.r - 6, P.r * 0.7); ctx.closePath(); ctx.fill(); }
    else if (op.id === 'vulcan') { ctx.fillStyle = '#3a3020'; for (const sd of [-1, 1]) { ctx.fillRect(-2, sd * (P.r + 1) - 4, P.r + 10, 8); ctx.fillStyle = '#5a4a2a'; for (let i = 0; i < 2; i++) ctx.fillRect(P.r + 2, sd * (P.r + 1) - 3 + i * 4 + Math.sin(G.time * 30 + i) * 0.8, 10, 1.6); ctx.fillStyle = '#3a3020'; }
      if (G.ld && G.ld.od > 0) { ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#f2a33a', 0, 0, P.r * 2.4); ctx.globalCompositeOperation = 'source-over'; } }
    else if (op.id === 'bulwark') { ctx.fillStyle = '#4a3c22'; ctx.fillRect(-P.r * 0.7, -P.r - 6, P.r * 1.3, 8); ctx.fillRect(-P.r * 0.7, P.r - 2, P.r * 1.3, 8); ctx.fillStyle = '#5a4a2a'; ctx.beginPath(); ctx.arc(P.r * 0.4, 0, P.r * 1.05, -0.95, 0.95); ctx.lineTo(P.r * 0.2, 0); ctx.closePath(); ctx.fill();
      if (G.ld && G.ld.kv) { ctx.strokeStyle = FX.rgba('#e8483a', 0.3 + 0.12 * G.ld.kv); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, P.r + 8, -0.9, 0.9); ctx.stroke(); } }
    else if (op.id === 'spectre') { ctx.fillStyle = '#2a2e30'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-P.r * 0.4, sd * P.r * 0.5); ctx.lineTo(-P.r - 8, sd * (P.r + 6)); ctx.lineTo(-P.r * 0.9, sd * P.r * 0.2); ctx.closePath(); ctx.fill(); } }
    ctx.fillStyle = body; poly(sides, P.r, rot0); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; poly(sides, P.r * 0.62, rot0); ctx.fill();
    if (R.drawRig) R.drawRig(ctx, P, op); // v2.3.0: plating, set stripe, Hull damage
    // rotating multi-barrel
    const spin = G.time * 18, kick = -(P.recoil || 0) * 5; // barrel recoil kickback
    if (!(R.drawPrimary && R.drawPrimary(ctx, P, kick))) {
      ctx.fillStyle = '#2a2414'; ctx.fillRect(2 + kick * 0.5, -5, P.r + 12, 10);
      ctx.fillStyle = '#4a3c22'; for (let i = 0; i < 3; i++) { const o = Math.sin(spin + i * 2.1) * 3; ctx.fillRect(P.r - 2 + kick, o - 1, 14, 2); }
    }
    if (P.recoil > 0.3) { ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, (G.weapons[0] && G.weaponDef(G.weapons[0]).color) || '#ffe2a0', P.r + 14 + kick, 0, 10 * P.recoil); ctx.globalCompositeOperation = 'source-over'; }
    ctx.fillStyle = '#5a4a2a'; ctx.fillRect(-P.r + 3, -P.r * 0.55, 5, P.r * 1.1);
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    FX.drawGlow(ctx, op.color, P.x, P.y, 48);
    FX.drawGlow(ctx, PAL.playerCore, P.x, P.y, 12);
    if (P.shield > 0) { ctx.strokeStyle = FX.rgba(PAL.dash, 0.5 + 0.3 * Math.sin(G.time * 6)); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.x, P.y, P.r + 7, 0, U.TAU); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawShots() {
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const A = vfxA(); ctx.globalAlpha = A;
    for (const s of G.shots) {
      if (!G.vis(s.x, s.y, 90)) continue;
      if (s.kind === 'disc') {
        s.spin = (s.spin || 0) + 0.5;
        FX.drawGlow(ctx, s.color, s.x, s.y, 26);
        ctx.globalCompositeOperation = 'source-over';
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin);
        ctx.fillStyle = '#3a3630'; ctx.beginPath(); ctx.arc(0, 0, s.r + 2, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#d8cfbd'; for (let i = 0; i < 6; i++) { const a = i / 6 * U.TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s.r, Math.sin(a) * s.r); ctx.lineTo(Math.cos(a + 0.5) * (s.r + 4), Math.sin(a + 0.5) * (s.r + 4)); ctx.lineTo(Math.cos(a + 0.7) * s.r, Math.sin(a + 0.7) * s.r); ctx.fill(); }
        ctx.fillStyle = '#16130e'; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, U.TAU); ctx.fill();
        ctx.restore(); ctx.globalCompositeOperation = 'lighter';
        continue;
      }
      if (s.kind === 'shard') {
        const a = Math.atan2(s.vy, s.vx);
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a); ctx.fillStyle = '#f2f7f0';
        ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(0, -3); ctx.lineTo(-8, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill(); ctx.restore();
        FX.drawGlow(ctx, '#dfe8e2', s.x, s.y, 14);
        continue;
      }
      if (s.kind === 'crescent') { // Twin-Helix / Valkyrie plasma crescent
        const a = Math.atan2(s.vy, s.vx); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a);
        ctx.strokeStyle = FX.rgba(s.color, 0.35); ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(-8, 0, s.r, -1.1, 1.1); ctx.stroke();
        ctx.strokeStyle = '#f2fbfb'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-8, 0, s.r, -1.0, 1.0); ctx.stroke();
        if (s.ret) { ctx.rotate(G.time * 14); ctx.strokeStyle = FX.rgba(s.color, 0.8); ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(12, 4); ctx.stroke(); } }
        ctx.restore(); FX.drawGlow(ctx, s.color, s.x, s.y, s.r * 1.4); continue;
      }
      if (s.kind === 'flakshell') { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#3a2414'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 1, 0, U.TAU); ctx.fill(); ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.55, 0, U.TAU); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, s.color, s.x, s.y, 26); continue; }
      if (s.siege) { const a = Math.atan2(s.vy, s.vx); ctx.globalCompositeOperation = 'source-over'; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a); ctx.fillStyle = '#3a2c1a'; ctx.fillRect(-12, -5, 20, 10); ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(8, -5); ctx.lineTo(8, 5); ctx.fill(); ctx.fillStyle = '#2a2014'; ctx.fillRect(-14, -8, 5, 16); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#ff7a2a', s.x - Math.cos(a) * 14, s.y - Math.sin(a) * 14, 22 + Math.random() * 6); continue; }
      const tl = s.kind === 'rail' ? 0.06 : s.kind === 'gauss' ? 0.03 : s.kind === 'sabot' ? 0.045 : s.kind === 'slug' || s.kind === 'lance' ? 0.05 : s.kind === 'stream' ? 0.035 : s.kind === 'missile' ? 0.025 : s.kind === 'heavy' ? 0.04 : 0.022;
      const tx = s.x - s.vx * tl, ty = s.y - s.vy * tl;
      ctx.strokeStyle = FX.rgba(s.color, 0.35); ctx.lineWidth = s.r * 3;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(s.x, s.y); ctx.stroke();
      ctx.strokeStyle = s.crit ? '#ffffff' : '#fff6dc'; ctx.lineWidth = Math.max(1.2, s.r * 0.9);
      ctx.beginPath(); ctx.moveTo(U.lerp(tx, s.x, 0.4), U.lerp(ty, s.y, 0.4)); ctx.lineTo(s.x, s.y); ctx.stroke();
      if (s.kind === 'stream') { // helios: twin heat filaments
        const nx = -s.vy / 1500 * 3, ny = s.vx / 1500 * 3, w = Math.sin(G.time * 60 + s.x) * 1;
        ctx.strokeStyle = FX.rgba('#ffb347', 0.6); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(tx + nx * w, ty + ny * w); ctx.lineTo(s.x - nx * w, s.y - ny * w); ctx.stroke();
      }
      if (s.kind === 'rail') { ctx.strokeStyle = FX.rgba('#e8483a', 0.45); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(s.x, s.y); ctx.stroke(); }
      if (s.kind === 'slug' || s.kind === 'lance' || s.kind === 'rail') { ctx.strokeStyle = FX.rgba(s.color, 0.5); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 2.2, 0, U.TAU); ctx.stroke(); }
      FX.drawGlow(ctx, s.color, s.x, s.y, s.r * (s.kind === 'slug' || s.kind === 'lance' || s.kind === 'heavy' ? 9 : 6));
      if (s.evo) { FX.drawGlow(ctx, '#fff0c0', s.x, s.y, s.r * 2.6); ctx.strokeStyle = FX.rgba(s.color, 0.25); ctx.lineWidth = s.r * 5; ctx.beginPath(); ctx.moveTo(s.x - s.vx * tl * 1.8, s.y - s.vy * tl * 1.8); ctx.lineTo(s.x, s.y); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    for (const b of G.eshots) { if (!G.vis(b.x, b.y, 40)) continue; if (b.rail) { ctx.strokeStyle = FX.rgba('#ffcf6a', 0.8); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.04, b.y - b.vy * 0.04); ctx.lineTo(b.x, b.y); ctx.stroke(); } FX.drawGlow(ctx, b.rail ? '#ffcf6a' : PAL.eshot, b.x, b.y, b.r * 5); }
    ctx.globalCompositeOperation = 'source-over';
    for (const b of G.eshots) { if (!G.vis(b.x, b.y, 40)) continue; ctx.fillStyle = '#ffe2c8'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.6, 0, U.TAU); ctx.fill(); }
  }

  // v0.3.3 Singularity / Event Horizon: lensing disc, tilted accretion rings, spiral infall arms, distortion waves, layered glow
  function drawWell(wl, A) {
    if (wl.state === 'fly') {
      const dx = wl.tx - wl.sx, dy = wl.ty - wl.sy, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 4; i >= 0; i--) { ctx.globalAlpha = A * (1 - i / 5) * 0.8; FX.drawGlow(ctx, wl.color, wl.x - ux * i * 12, wl.y - uy * i * 12, (wl.evo ? 30 : 22) - i * 3); }
      ctx.globalAlpha = A; FX.drawGlow(ctx, '#fff0c0', wl.x, wl.y, 9);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#0b0908'; ctx.beginPath(); ctx.arc(wl.x, wl.y, wl.evo ? 7 : 5, 0, U.TAU); ctx.fill();
      ctx.strokeStyle = FX.rgba('#ffd07a', A); ctx.lineWidth = 1.5; ctx.stroke();
      return;
    }
    const k = U.clamp(wl.t / wl.pullT, 0, 1), R = wl.pullR * (1 - k * 0.22), sp = G.time * (wl.evo ? 3.4 : 2.3), x = wl.x, y = wl.y;
    // gravitational lensing: darkened disc with a soft rim
    const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, 'rgba(4,3,2,' + 0.85 * A + ')'); gr.addColorStop(0.45, 'rgba(8,6,5,' + 0.5 * A + ')'); gr.addColorStop(1, 'rgba(8,6,5,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R, 0, U.TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    // distortion waves collapsing inward + one outward ripple
    for (let i = 0; i < (wl.evo ? 5 : 3); i++) {
      const f = 1 - ((G.time * (wl.evo ? 1.3 : 0.9) + i / (wl.evo ? 5 : 3)) % 1);
      ctx.globalAlpha = A * 0.55 * f; ctx.strokeStyle = wl.color; ctx.lineWidth = 1 + 3 * f;
      ctx.beginPath(); ctx.arc(x, y, R * f, 0, U.TAU); ctx.stroke();
    }
    const rip = (G.time * 1.6) % 1; ctx.globalAlpha = A * 0.3 * (1 - rip); ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R * (0.3 + rip * 0.9), 0, U.TAU); ctx.stroke();
    // spiral infall arms
    const arms = wl.evo ? 5 : 3;
    for (let a = 0; a < arms; a++) {
      ctx.beginPath();
      for (let j = 0; j <= 14; j++) { const t = j / 14, rr = R * (1 - t * 0.85), an = sp + a * U.TAU / arms + t * 2.6; ctx[j ? 'lineTo' : 'moveTo'](x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
      ctx.globalAlpha = A * 0.45; ctx.strokeStyle = wl.color; ctx.lineWidth = wl.evo ? 4 : 2.5; ctx.stroke();
      ctx.globalAlpha = A * 0.7; ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 1; ctx.stroke();
    }
    // tilted accretion disk: segmented hot rings (inner white-hot, outer amber)
    ctx.save(); ctx.translate(x, y); ctx.rotate(wl.evo ? 0.5 : -0.4); ctx.scale(1, 0.36);
    const rings = wl.evo ? [[0.22, '#fff6dc', 3], [0.34, '#ffd07a', 4], [0.48, wl.color, 5], [0.62, '#ff8a3d', 3]] : [[0.24, '#fff6dc', 2], [0.38, '#ffd07a', 3], [0.52, wl.color, 3]];
    rings.forEach(([f, c, w], i) => {
      const off = sp * (1.6 - i * 0.3);
      for (let s = 0; s < 6; s++) { ctx.globalAlpha = A * (0.35 + 0.45 * ((s % 2) ? 0.5 : 1)); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, R * f, off + s * U.TAU / 6, off + s * U.TAU / 6 + 0.7); ctx.stroke(); }
    });
    ctx.restore();
    // layered additive glow
    ctx.globalAlpha = A * 0.55; FX.drawGlow(ctx, wl.color, x, y, R * 0.9);
    ctx.globalAlpha = A * 0.8; FX.drawGlow(ctx, '#ffb04a', x, y, R * 0.42);
    ctx.globalAlpha = A; FX.drawGlow(ctx, '#fff0c0', x, y, 14 + k * 22);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    // event horizon core + photon ring
    const cr = (wl.evo ? 15 : 9) * (1 + k * 0.35);
    ctx.fillStyle = '#030202'; ctx.beginPath(); ctx.arc(x, y, cr, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = FX.rgba('#fff0c0', 0.9 * A); ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = FX.rgba(wl.color, 0.6 * A); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, cr + 4, 0, U.TAU); ctx.stroke();
  }
  function drawWellsBoltsSaws() {
    const A = vfxA();
    for (const wl of G.wells) drawWell(wl, A);
    ctx.globalAlpha = A;
    ctx.globalCompositeOperation = 'lighter';
    for (const b of G.bolts) {
      const k = b.t / b.max;
      ctx.strokeStyle = FX.rgba('#fff1a0', k * 0.5); ctx.lineWidth = 22 * k; ctx.beginPath(); ctx.moveTo(b.x, b.y - 900); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = FX.rgba('#fffbe8', k); ctx.lineWidth = 4 * k; ctx.stroke();
      FX.drawGlow(ctx, '#fff1a0', b.x, b.y, b.r * 1.5 * k);
      ctx.strokeStyle = FX.rgba('#fffbe8', 0.7 * k); ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i < 3; i++) { let px = b.x, py = b.y - 200 - i * 190; ctx.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (Math.random() - 0.5) * 60 + (i % 2 ? 22 : -22); py += 34; ctx.lineTo(px, py); } }
      ctx.stroke();
      ctx.strokeStyle = FX.rgba('#fff1a0', 0.5 * k); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1.4 - k * 0.6), 0, U.TAU); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const w of G.weapons) {
      if (w.id !== 'razor' || !w.evo || !w.saws) continue;
      for (const s of w.saws) {
        ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#ff6a2a', s.x, s.y, s.r * 3.6); FX.drawGlow(ctx, '#fff0c0', s.x, s.y, s.r * 1.1);
        const P = G.player, ra = Math.atan2(s.y - P.y, s.x - P.x), rd = Math.hypot(s.x - P.x, s.y - P.y);
        ctx.strokeStyle = FX.rgba('#ff8a3d', 0.4); ctx.lineWidth = s.r * 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(P.x, P.y, rd, ra - 0.55, ra); ctx.stroke();
        ctx.strokeStyle = FX.rgba('#fff0c0', 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.x, P.y, rd, ra - 0.3, ra); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(G.time * 25);
        ctx.fillStyle = '#ffb04a';
        ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * U.TAU, r = i % 2 ? s.r : s.r * 0.78; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.arc(0, 0, s.r * 0.45, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#3a2414'; ctx.beginPath(); ctx.arc(0, 0, s.r * 0.2, 0, U.TAU); ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawOrbs() {
    ctx.globalAlpha = vfxA();
    for (const w of G.weapons) {
      if (w.id !== 'orbit' || !w.orbs || !w.orbs.length) continue;
      const col = G.weaponDef(w).color, P = G.player;
      if (w.evo) {
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = FX.rgba(col, 0.18); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.x, P.y, LL.EVOLVED.tesla.orbitR, 0, U.TAU); ctx.stroke();
        ctx.strokeStyle = FX.rgba('#fffbe0', 0.55); ctx.lineWidth = 1.5; ctx.beginPath(); // jittered lattice linking each orb to the next
        for (let i = 0; i < w.orbs.length; i++) { const a = w.orbs[i], b = w.orbs[(i + 1) % w.orbs.length]; ctx.moveTo(a.x, a.y); for (let j = 1; j < 5; j++) { const t = j / 5; ctx.lineTo(U.lerp(a.x, b.x, t) + (Math.random() - 0.5) * 10, U.lerp(a.y, b.y, t) + (Math.random() - 0.5) * 10); } ctx.lineTo(b.x, b.y); }
        ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
      }
      for (const o of w.orbs) {
        if (!w.evo) { ctx.fillStyle = '#20241a'; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a * 3); ctx.fillRect(-6, -6, 12, 12); ctx.restore(); }
        ctx.globalCompositeOperation = 'lighter';
        FX.drawGlow(ctx, col, o.x, o.y, w.evo ? 42 : 24); FX.drawGlow(ctx, '#fffbe0', o.x, o.y, w.evo ? 12 : 7);
        if (w.evo && Math.random() < 0.15) { const a = Math.random() * U.TAU; FX.arc(o.x, o.y, o.x + Math.cos(a) * 26, o.y + Math.sin(a) * 26, col, 0.06, 3); }
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.globalAlpha = 1;
  }

  // Off-screen directional pointers: boss (large red), Mortar Hulks (sulfur), incoming swarm (chevrons)
  function edgeArrow(wx, wy, col, size) {
    const sx = wx - G.cam.x + G.viewW / 2, sy = wy - G.cam.y + G.viewH / 2;
    if (sx > 0 && sy > 0 && sx < G.viewW && sy < G.viewH) return;
    const a = Math.atan2(sy - G.viewH / 2, sx - G.viewW / 2), m = 30;
    const t = Math.min((G.viewW / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (G.viewH / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
    ctx.save(); ctx.translate(G.viewW / 2 + Math.cos(a) * t, G.viewH / 2 + Math.sin(a) * t); ctx.rotate(a);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * 0.6, -size * 0.65); ctx.lineTo(-size * 0.3, 0); ctx.lineTo(-size * 0.6, size * 0.65); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawPointers() {
    const P = G.player;
    for (const e of G.enemies) if (e.type === 'hulk' && !e.dead && U.dist2(e.x, e.y, P.x, P.y) < 1100 * 1100) edgeArrow(e.x, e.y, FX.rgba(PAL.hazard, 0.85), 10);
    if (G.boss && !G.boss.dead) edgeArrow(G.boss.x, G.boss.y, PAL.boss, 18);
    if (G.swarm && (G.swarm.state === 'warn' || G.swarm.state === 'rush')) {
      const a = G.swarm.ang, blink = Math.sin(G.time * 14) > 0 ? 1 : 0.4;
      ctx.globalAlpha = blink;
      for (let i = 0; i < 3; i++) edgeArrow(P.x + Math.cos(a) * 3000, P.y + Math.sin(a) * 3000 + (i - 1) * 260, '#ff6a3d', 14);
      ctx.globalAlpha = 1;
    }
    if (R.extraPointers) R.extraPointers(edgeArrow); // v2.2.0 objectives
  }


  function drawZones() {
    if (!G.zones || !G.zones.length) return;
    for (const z of G.zones) {
      const gr = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, z.r);
      gr.addColorStop(0, 'rgba(214,228,224,0.22)'); gr.addColorStop(1, 'rgba(214,228,224,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, U.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(214,228,224,0.25)'; ctx.setLineDash([6, 10]); ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
    }
  }
  function drawBeamsIonsAura() {
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const bm of G.beams || []) {
      const x2 = bm.boss.x + Math.cos(bm.ang) * bm.len, y2 = bm.boss.y + Math.sin(bm.ang) * bm.len;
      if (bm.t < bm.T) { // sightline telegraph: dashed track + fill sweeping outward from the emitter
        const k = bm.t / bm.T, fx = bm.boss.x + Math.cos(bm.ang) * bm.len * k, fy = bm.boss.y + Math.sin(bm.ang) * bm.len * k;
        ctx.strokeStyle = FX.rgba(PAL.telegraph, 0.3 + 0.3 * k); ctx.lineWidth = 2; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(bm.boss.x, bm.boss.y); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = FX.rgba('#ffb04a', 0.35 + 0.35 * k); ctx.lineWidth = bm.w * (0.6 + 0.8 * k); ctx.beginPath(); ctx.moveTo(bm.boss.x, bm.boss.y); ctx.lineTo(fx, fy); ctx.stroke();
        FX.drawGlow(ctx, '#ffcf6a', fx, fy, 14 + 10 * k);
        continue;
      }
      for (const [w, c, a] of [[bm.w * 2.6, '#ff8a3d', 0.25], [bm.w, '#ffcf6a', 0.6], [4, '#fffbe8', 0.95]]) { ctx.strokeStyle = FX.rgba(c, a); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(bm.boss.x, bm.boss.y); ctx.lineTo(x2, y2); ctx.stroke(); }
    }
    ctx.globalAlpha = vfxA();
    for (const L of G.lasers || []) { const k = L.t / L.max; for (const [w, c, a] of [[L.w * 3, L.col, 0.25], [L.w, L.col, 0.7], [Math.max(1.5, L.w * 0.35), '#fffbe8', 0.95]]) { ctx.strokeStyle = FX.rgba(c, a * k); ctx.lineWidth = w * (0.6 + 0.4 * k); ctx.beginPath(); ctx.moveTo(L.x1, L.y1); ctx.lineTo(L.x2, L.y2); ctx.stroke(); } FX.drawGlow(ctx, L.col, L.x2, L.y2, 18 * k); }
    if (G.pylons && G.pylons.length) {
      const P = G.player, col = LL.EVOLVED.tesla.color, pts = G.pylons.concat([{ x: P.x, y: P.y }]);
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j]; if (U.dist2(a.x, a.y, b.x, b.y) > 420 * 420) continue;
        ctx.strokeStyle = FX.rgba(col, 0.25); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = FX.rgba('#e8fbfb', 0.8); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a.x, a.y);
        for (let q = 1; q < 6; q++) { const t = q / 6; ctx.lineTo(U.lerp(a.x, b.x, t) + U.rand(-7, 7), U.lerp(a.y, b.y, t) + U.rand(-7, 7)); } ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (const p of G.pylons) { FX.drawGlow(ctx, col, p.x, p.y, 30 + Math.sin(G.time * 10 + p.ph) * 5); FX.drawGlow(ctx, '#e8fbfb', p.x, p.y - 12, 8); }
      ctx.globalCompositeOperation = 'source-over';
      for (const p of G.pylons) { ctx.fillStyle = '#1c2224'; ctx.fillRect(p.x - 7, p.y - 7, 14, 14); ctx.fillStyle = '#3a4a4c'; ctx.fillRect(p.x - 3, p.y - 18, 6, 14); ctx.fillStyle = col; ctx.fillRect(p.x - 5, p.y - 20, 10, 3); }
      ctx.globalCompositeOperation = 'lighter';
    }
    for (const b of G.ions || []) {
      if (b.kind === 'conv' || b.kind === 'sol2') {
        const pts = LL.Weapons.ionPts(b), sol = b.kind === 'sol2', k = sol ? Math.min(1, b.t / b.conv) : Math.min(1, b.t / b.life), col = sol ? '#ffe08a' : '#ffcf6a';
        if (sol && b.t >= b.conv) { const kk = 1 - (b.t - b.conv) / b.strikeT; ctx.strokeStyle = FX.rgba('#ffe08a', 0.4 * kk); ctx.lineWidth = b.r * 1.8; ctx.beginPath(); ctx.moveTo(b.x, b.y - 1200); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = FX.rgba('#fffbe8', 0.9 * kk); ctx.lineWidth = 18 * kk; ctx.stroke(); FX.drawGlow(ctx, '#ffe08a', b.x, b.y, b.r * 2.6 * kk); continue; }
        ctx.strokeStyle = FX.rgba(PAL.telegraph, 0.35 + 0.3 * k); ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(b.x, b.y, 18 + 10 * k, 0, U.TAU); ctx.stroke(); ctx.setLineDash([]);
        for (const [x, y] of pts) {
          const w = (sol ? 30 : 18) * (1 + k);
          ctx.strokeStyle = FX.rgba(col, 0.3); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y - 900); ctx.lineTo(x, y); ctx.stroke();
          ctx.strokeStyle = FX.rgba('#fff6dc', 0.85); ctx.lineWidth = 3 + 3 * k; ctx.stroke();
          FX.drawGlow(ctx, col, x, y, 26 + 30 * k);
          ctx.strokeStyle = FX.rgba(col, 0.4 * k); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(b.x, b.y); ctx.stroke(); // convergence lines
        }
        FX.drawGlow(ctx, '#fff0c0', b.x, b.y, 10 + 40 * k * k);
        continue;
      }
      if (b.kind === 'beam') {
        const k = Math.min(1, b.t / 0.3);
        ctx.strokeStyle = FX.rgba('#ffcf6a', 0.25 * k); ctx.lineWidth = b.r * 1.4; ctx.beginPath(); ctx.moveTo(b.x, b.y - 900); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = FX.rgba('#fff0c0', 0.8 * k); ctx.lineWidth = 5; ctx.stroke();
        FX.drawGlow(ctx, '#ffcf6a', b.x, b.y, b.r * 2.2);
      } else {
        const conv = b.t < b.conv, R = conv ? 240 * (1 - b.t / b.conv) : 0;
        if (conv) {
          ctx.strokeStyle = FX.rgba(PAL.telegraph, 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, U.TAU); ctx.stroke();
          for (let k = 0; k < b.n; k++) { const a = b.rot + k * U.TAU / b.n, x = b.x + Math.cos(a) * R, y = b.y + Math.sin(a) * R; ctx.strokeStyle = FX.rgba('#ffe08a', 0.35); ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(x, y - 900); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = FX.rgba('#fffbe8', 0.8); ctx.lineWidth = 4; ctx.stroke(); FX.drawGlow(ctx, '#ffe08a', x, y, 40); }
        } else {
          const k = 1 - (b.t - b.conv) / b.strikeT;
          ctx.strokeStyle = FX.rgba('#ffe08a', 0.35 * k); ctx.lineWidth = b.r * 1.6; ctx.beginPath(); ctx.moveTo(b.x, b.y - 1200); ctx.lineTo(b.x, b.y); ctx.stroke();
          ctx.strokeStyle = FX.rgba('#fffbe8', 0.9 * k); ctx.lineWidth = 16 * k; ctx.stroke();
          FX.drawGlow(ctx, '#ffe08a', b.x, b.y, b.r * 2.4 * k);
          for (let i = 0; i < 3; i++) { const f = ((b.t - b.conv) / b.strikeT * 1.5 + i / 3) % 1; ctx.strokeStyle = FX.rgba('#ffe08a', 0.5 * (1 - f) * k); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.4 + f * 1.4), 0, U.TAU); ctx.stroke(); }
        }
      }
    }
    for (const w of G.weapons || []) {
      if (w.id !== 'repulsor' || !w.evo || !w.auraR) continue;
      if (w.beatFlash > 0) { w.beatFlash -= 1 / 60; FX.drawGlow(ctx, ['#ffd36b', '#c9ddd2', '#8fd6d8'][w.beat || 0], G.player.x, G.player.y, w.auraR * 1.3); }
      const P = G.player, R = w.auraR;
      FX.drawGlow(ctx, '#ffd36b', P.x, P.y, R * 1.1);
      ctx.strokeStyle = FX.rgba('#ffd36b', 0.35 + 0.15 * Math.sin(G.time * 20)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x, P.y, R, 0, U.TAU); ctx.stroke();
      ctx.strokeStyle = FX.rgba('#fff0c0', 0.25); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(P.x, P.y, R * (0.5 + 0.5 * ((G.time * 3) % 1)), 0, U.TAU); ctx.stroke();
      ctx.strokeStyle = FX.rgba('#ffd36b', 0.3); ctx.lineWidth = 2; ctx.beginPath(); // rotating hex lattice
      for (let i = 0; i <= 6; i++) { const a = G.time * 0.8 + i / 6 * U.TAU; ctx[i ? 'lineTo' : 'moveTo'](P.x + Math.cos(a) * R * 0.82, P.y + Math.sin(a) * R * 0.82); }
      ctx.stroke();
      for (let i = 0; i < 4; i++) { const a = -G.time * 2.2 + i / 4 * U.TAU; ctx.beginPath(); ctx.arc(P.x, P.y, R * 0.65, a, a + 0.6); ctx.strokeStyle = FX.rgba('#fff0c0', 0.45); ctx.lineWidth = 2.5; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  R.draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = PAL.bg; ctx.fillRect(0, 0, G.viewW, G.viewH);
    if (!G.player || G.state === 'menu') { drawMenuBackdrop(); return; }
    const floor = floorFor(G.sector || LL.SECTORS[0]);
    const jx = (Math.random() - 0.5) * G.shakeMag + G.shakeX, jy = (Math.random() - 0.5) * G.shakeMag + G.shakeY;
    const ox = Math.round(G.viewW / 2 - G.cam.x + jx), oy = Math.round(G.viewH / 2 - G.cam.y + jy);
    ctx.save(); ctx.translate(ox, oy);
    const sx = Math.max(0, -ox), sy = Math.max(0, -oy), sw = Math.min(G.W - sx, G.viewW), sh = Math.min(G.H - sy, G.viewH);
    if (sw > 0 && sh > 0) ctx.drawImage(floor, sx, sy, sw, sh, sx, sy, sw, sh);
    drawZones();
    if (R.drawEndgameUnder) R.drawEndgameUnder(ctx); // v1.4 sector hazards + floor telegraphs
    if (G.dg && G.mode === 'dungeon') LL.Dungeon.drawRoom(ctx);
    drawPools();
    if (LL.Weapons.drawUnder) LL.Weapons.drawUnder(ctx); // v1.1 scorch craters
    drawTelegraphs();
    drawPickups();
    FX.drawSmoke(ctx);
    for (const e of G.enemies) if (!e.dead && G.vis(e.x, e.y, e.r + 140)) { if (e.arrT > 0 && R.drawArrive) R.drawArrive(ctx, e, drawEnemy); else drawEnemy(e); }
    if (R.drawWrecks) R.drawWrecks(ctx, drawEnemy); // v2.2.0 commander breakup
    drawWellsBoltsSaws();
    drawBeamsIonsAura();
    drawPlayer();
    drawOrbs();
    drawShots();
    LL.Weapons.drawSGrade(ctx); LL.Loadout.draw(ctx);
    if (R.drawEndgameOver) R.drawEndgameOver(ctx); // v1.4 cutter grids, barrier shells, phase shockwaves
    FX.drawAdditive(ctx);
    if (LL.Save.data.settings.damageNumbers) FX.drawNums(ctx);
    ctx.restore();
    if (!vignette) vignette = buildVignette();
    ctx.drawImage(vignette, 0, 0);
    drawPointers();
    if (G.dg && G.mode === 'dungeon') LL.Dungeon.drawMap(ctx, G.viewW, G.viewH);
    if (R.hullEdge) R.hullEdge(ctx); // v2.3.0: crimson edge instead of the flat tint
    else if (G.player.hp < G.player.maxHp * 0.3) { ctx.fillStyle = FX.rgba('#e2503a', 0.08 + 0.06 * Math.sin(G.time * 6)); ctx.fillRect(0, 0, G.viewW, G.viewH); }
  };

  // animated menu backdrop (floor + drifting embers), keeps menus alive without a run
  const embers = [];
  function drawMenuBackdrop() {
    const floor = floorFor(LL.sector(LL.Save.data.progress.sector));
    const t = performance.now() / 1000;
    // source window clamped inside the floor; scaled up to cover screens wider/taller than the 2400px floor
    const sc = Math.max(1, G.viewW / (G.W - 420), G.viewH / (G.H - 20)), sw = G.viewW / sc, sh = G.viewH / sc;
    const sx = U.clamp(G.W / 2 - sw / 2 + Math.sin(t * 0.05) * 200, 0, G.W - sw), sy = U.clamp(G.H / 2 - sh / 2, 0, G.H - sh);
    ctx.globalAlpha = 0.5; ctx.drawImage(floor, sx, sy, sw, sh, 0, 0, G.viewW, G.viewH); ctx.globalAlpha = 1;
    if (embers.length < 70) embers.push({ x: Math.random() * G.viewW, y: G.viewH + 10, v: U.rand(20, 60), s: U.rand(8, 22) });
    ctx.globalCompositeOperation = 'lighter';
    for (const e of embers) { e.y -= e.v / 60; e.x += Math.sin(t + e.s) * 0.3; if (e.y < -20) { e.y = G.viewH + 10; e.x = Math.random() * G.viewW; } FX.drawGlow(ctx, '#f2b33d', e.x, e.y, e.s); }
    ctx.globalCompositeOperation = 'source-over';
    if (!vignette) vignette = buildVignette();
    ctx.drawImage(vignette, 0, 0);
  }
})(window.LL);

// ================= v1.4 P1 — endgame sector floors, hazards, commander components and hull detail =================
// Floor art is baked once into the cached sector floor; hazards / telegraphs draw per frame (cached FX.drawGlow sprites, no shadowBlur).
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G, PAL = LL.PAL, R = LL.Render;
  const ARC = '#9fc4e8', MOLTEN = '#ff7a2a', CRIM = '#e8483a', GOLD = '#f0c84a';
  const polyAt = (c, x, y, n, r, rot) => { c.beginPath(); for (let i = 0; i < n; i++) { const a = (rot || 0) + i / n * U.TAU; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); };
  const glow = (c, col, x, y, r) => { c.globalCompositeOperation = 'lighter'; FX.drawGlow(c, col, x, y, r); c.globalCompositeOperation = 'source-over'; };
  // ---------- baked floor art ----------
  R.floorArt = (g, sc) => {
    const W = G.W, H = G.H, V = LL.V14;
    if (sc.hazard === 'rail') {
      for (let x = 160; x < W; x += 480) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, 60, 26, H - 120); g.fillStyle = 'rgba(255,255,255,0.025)'; g.fillRect(x, 60, 4, H - 120); } // hull ribs
      for (const f of V.rail.lanes) {
        const y = H * f, h = V.rail.h;
        g.fillStyle = '#0c0f11'; g.fillRect(40, y - h / 2, W - 80, h);
        g.fillStyle = '#20262a'; g.fillRect(40, y - h / 2, W - 80, 6); g.fillRect(40, y + h / 2 - 6, W - 80, 6);
        g.save(); g.beginPath(); g.rect(40, y - h / 2 - 14, W - 80, 10); g.rect(40, y + h / 2 + 4, W - 80, 10); g.clip();
        g.strokeStyle = PAL.hazard; g.globalAlpha = 0.55; g.lineWidth = 6; for (let i = 0; i < W; i += 22) { g.beginPath(); g.moveTo(i, y - h / 2 - 16); g.lineTo(i + 20, y + h / 2 + 16); g.stroke(); }
        g.restore(); g.globalAlpha = 1;
        for (let x = 90; x < W - 60; x += 120) { g.fillStyle = '#2a3236'; g.fillRect(x, y - 4, 26, 8); g.fillStyle = FX.rgba(ARC, 0.18); g.fillRect(x + 8, y - 2, 10, 4); } // coil studs
        g.strokeStyle = FX.rgba(ARC, 0.07); g.lineWidth = 2; for (const k of [-0.28, 0.28]) { g.beginPath(); g.moveTo(40, y + h * k); g.lineTo(W - 40, y + h * k); g.stroke(); }
      }
    } else if (sc.hazard === 'slag') {
      for (const f of V.slag.chans) {
        const x = W * f, w = V.slag.w;
        g.fillStyle = '#0a0706'; g.fillRect(x - w / 2, 40, w, H - 80);
        g.fillStyle = '#3a2416'; g.fillRect(x - w / 2 - 6, 40, 6, H - 80); g.fillRect(x + w / 2, 40, 6, H - 80);
        for (let y = 80; y < H - 60; y += 160) { g.fillStyle = '#21150f'; g.fillRect(x - w / 2, y, w, 8); }
        for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,122,42,' + U.rand(0.03, 0.09) + ')'; g.beginPath(); g.ellipse(x + U.rand(-w * 0.35, w * 0.35), U.rand(60, H - 60), U.rand(6, 18), U.rand(10, 40), 0, 0, U.TAU); g.fill(); }
        g.save(); g.beginPath(); g.rect(x - w / 2 - 22, 40, 12, H - 80); g.rect(x + w / 2 + 10, 40, 12, H - 80); g.clip();
        g.strokeStyle = PAL.hazard; g.globalAlpha = 0.45; g.lineWidth = 5; for (let y = 0; y < H; y += 20) { g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y + 24); g.stroke(); }
        g.restore(); g.globalAlpha = 1;
      }
      for (let i = 0; i < 10; i++) { const x = U.rand(140, W - 260), y = U.rand(140, H - 260); g.strokeStyle = 'rgba(90,58,36,0.35)'; g.lineWidth = 4; g.strokeRect(x, y, 140, 140); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 140, y + 140); g.moveTo(x + 140, y); g.lineTo(x, y + 140); g.stroke(); } // press stamps
    } else if (sc.hazard === 'rift') {
      for (let x = 0; x < W; x += 240) for (let y = 0; y < H; y += 240) { g.strokeStyle = 'rgba(232,72,58,0.05)'; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, 228, 228); }
      for (const [cx, cy, r] of [[W * 0.3, H * 0.3, 210], [W * 0.7, H * 0.7, 260], [W * 0.72, H * 0.28, 150], [W * 0.28, H * 0.72, 170], [W / 2, H / 2, 420]]) {
        g.strokeStyle = 'rgba(232,72,58,0.13)'; g.lineWidth = 8; g.setLineDash([30, 18]); g.beginPath(); g.arc(cx, cy, r, 0, U.TAU); g.stroke(); g.setLineDash([]);
        g.strokeStyle = 'rgba(240,200,74,0.06)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r - 18, 0, U.TAU); g.stroke();
        for (let i = 0; i < 8; i++) { const a = i / 8 * U.TAU; g.fillStyle = 'rgba(232,72,58,0.12)'; g.fillRect(cx + Math.cos(a) * r - 5, cy + Math.sin(a) * r - 5, 10, 10); }
      }
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(0,0,0,' + U.rand(0.25, 0.5) + ')'; g.fillRect(U.rand(60, W - 200), U.rand(60, H - 60), U.rand(40, 160), U.rand(6, 14)); } // redaction bars
    }
  };
  // ---------- per-frame hazards (under actors) ----------
  const viewX0 = () => G.cam.x - G.viewW / 2 - 40, viewX1 = () => G.cam.x + G.viewW / 2 + 40, viewY0 = () => G.cam.y - G.viewH / 2 - 40, viewY1 = () => G.cam.y + G.viewH / 2 + 40;
  function chevrons(c, x0, x1, y, dir, speed, col, a) {
    c.fillStyle = FX.rgba(col, a); const step = 90, off = ((G.time * speed * dir) % step + step) % step;
    for (let x = Math.floor(x0 / step) * step + off; x < x1; x += step) { c.beginPath(); c.moveTo(x + dir * 18, y); c.lineTo(x - dir * 8, y - 22); c.lineTo(x - dir * 2, y); c.lineTo(x - dir * 8, y + 22); c.closePath(); c.fill(); }
  }
  R.drawEndgameUnder = c => {
    const P = G.player;
    if (G.tpFrost) for (const f of G.tpFrost) { const k = Math.min(1, f.t / 0.6), gr = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); gr.addColorStop(0, 'rgba(220,234,228,' + (0.28 * k) + ')'); gr.addColorStop(1, 'rgba(220,234,228,0)'); c.fillStyle = gr; c.beginPath(); c.arc(f.x, f.y, f.r, 0, U.TAU); c.fill(); } // Cryo-Vent frost trail
    for (const hz of [G.hz, G.hz2]) { // v1.9: Sector 10 runs two hazards
    if (hz && hz.kind === 'rail') for (const l of hz.lanes) {
      if (l.st === 'idle') continue;
      const warn = l.st === 'warn', y0 = l.y - l.h / 2, a = warn ? 0.06 + 0.06 * Math.sin(G.time * 18) : 0.12;
      c.fillStyle = FX.rgba(ARC, a); c.fillRect(viewX0(), y0, viewX1() - viewX0(), l.h);
      chevrons(c, viewX0(), viewX1(), l.y, l.dir, warn ? 60 : 520, warn ? PAL.hazard : ARC, warn ? 0.5 : 0.35);
      if (!warn) { c.strokeStyle = FX.rgba(ARC, 0.5); c.lineWidth = 2; for (const k of [-0.5, 0.5]) { c.beginPath(); c.moveTo(viewX0(), l.y + l.h * k); c.lineTo(viewX1(), l.y + l.h * k); c.stroke(); } }
    }
    if (hz && hz.kind === 'slag') for (const ch of hz.chans) {
      if (ch.st === 'idle') continue;
      const x0 = ch.x - ch.w / 2, y0 = viewY0(), hgt = viewY1() - y0;
      if (ch.st === 'warn') {
        const k = 1 - ch.t / LL.V14.slag.warn;
        c.fillStyle = FX.rgba(PAL.telegraph, 0.08 + 0.1 * k + 0.06 * Math.sin(G.time * 16)); c.fillRect(x0, y0, ch.w, hgt);
        c.fillStyle = FX.rgba(MOLTEN, 0.35); c.fillRect(x0, y0, ch.w * k, hgt); // fill sweep shows time to surge
        c.strokeStyle = FX.rgba(PAL.telegraph, 0.9); c.lineWidth = 2; c.setLineDash([12, 8]); c.lineDashOffset = -G.time * 40; c.strokeRect(x0, y0, ch.w, hgt); c.setLineDash([]);
      } else {
        const gr = c.createLinearGradient(x0, 0, x0 + ch.w, 0); gr.addColorStop(0, '#5a1a0c'); gr.addColorStop(0.3, '#ff6a2a'); gr.addColorStop(0.5, '#ffd07a'); gr.addColorStop(0.7, '#ff6a2a'); gr.addColorStop(1, '#5a1a0c');
        c.fillStyle = gr; c.globalAlpha = 0.85; c.fillRect(x0, y0, ch.w, hgt); c.globalAlpha = 1;
        c.strokeStyle = 'rgba(40,10,4,0.55)'; c.lineWidth = 3;
        for (let y = Math.floor(y0 / 70) * 70 + (G.time * 120) % 70; y < y0 + hgt; y += 70) { c.beginPath(); c.moveTo(x0 + 10, y); c.quadraticCurveTo(ch.x, y + 18, x0 + ch.w - 10, y); c.stroke(); }
        c.globalCompositeOperation = 'lighter'; for (let y = Math.floor(y0 / 160) * 160; y < y0 + hgt; y += 160) FX.drawGlow(c, MOLTEN, ch.x, y + 80, ch.w * 1.1); c.globalCompositeOperation = 'source-over';
      }
    }
    if (hz && hz.kind === 'rift') for (const r of hz.rifts) {
      const k = Math.min(1, r.t / r.T), rad = 70 + 50 * k;
      c.fillStyle = FX.rgba(CRIM, 0.08 + 0.12 * k); c.beginPath(); c.arc(r.x, r.y, rad, 0, U.TAU); c.fill();
      c.strokeStyle = FX.rgba(CRIM, 0.9); c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const a0 = G.time * (2 + i) + i * 2.1; c.beginPath(); c.arc(r.x, r.y, rad * (0.45 + i * 0.25), a0, a0 + 2.2); c.stroke(); }
      c.strokeStyle = '#ffe2c8'; c.lineWidth = 3; c.beginPath(); c.arc(r.x, r.y, rad + 8, -Math.PI / 2, -Math.PI / 2 + U.TAU * k); c.stroke();
      if (r.done) glow(c, CRIM, r.x, r.y, rad * 1.6 * Math.max(0, 1 - (r.t - r.T) / 1.2));
      else { c.fillStyle = '#0a0606'; c.beginPath(); c.ellipse(r.x, r.y, 10 + 26 * k, 4 + 6 * k, G.time * 0.6, 0, U.TAU); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 1.5; c.stroke(); }
    }
    }
    // cutter-grid telegraphs
    if (G.cutters) for (const cu of G.cutters) {
      if (cu.t > cu.T) continue;
      const k = cu.t / cu.T; c.strokeStyle = FX.rgba(MOLTEN, 0.35 + 0.4 * k); c.lineWidth = 2; c.setLineDash([16, 10]); c.lineDashOffset = -G.time * 60;
      c.beginPath(); if (cu.ax === 'x') { c.moveTo(cu.p, viewY0()); c.lineTo(cu.p, viewY1()); } else { c.moveTo(viewX0(), cu.p); c.lineTo(viewX1(), cu.p); } c.stroke(); c.setLineDash([]);
      c.fillStyle = FX.rgba(MOLTEN, 0.8); const s = Math.sign(cu.v);
      for (let i = 0; i < 6; i++) { const q = (cu.ax === 'x' ? viewY0() : viewX0()) + (i + 0.5) * ((cu.ax === 'x' ? G.viewH : G.viewW) + 80) / 6; c.save(); if (cu.ax === 'x') { c.translate(cu.p + s * 12, q); c.rotate(s > 0 ? 0 : Math.PI); } else { c.translate(q, cu.p + s * 12); c.rotate(s > 0 ? Math.PI / 2 : -Math.PI / 2); } c.beginPath(); c.moveTo(8, 0); c.lineTo(-4, -6); c.lineTo(-4, 6); c.closePath(); c.fill(); c.restore(); }
    }
    // phase-shift shockwave telegraph
    if (G.shocks) for (const s of G.shocks) {
      const k = s.t / s.T;
      c.fillStyle = FX.rgba(CRIM, 0.05 + 0.1 * k); c.beginPath(); c.arc(s.x, s.y, s.r, 0, U.TAU); c.fill();
      c.strokeStyle = FX.rgba('#fff4d6', 0.8); c.lineWidth = 3; c.setLineDash([14, 10]); c.lineDashOffset = G.time * 50; c.beginPath(); c.arc(s.x, s.y, s.r, 0, U.TAU); c.stroke(); c.setLineDash([]);
      c.strokeStyle = FX.rgba(CRIM, 0.9); c.lineWidth = 4; c.beginPath(); c.arc(s.x, s.y, s.r * k, 0, U.TAU); c.stroke();
    }
    if (G.blinkTel) { const b = G.blinkTel, k = Math.min(1, b.t / b.T); c.strokeStyle = FX.rgba(CRIM, 0.85); c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); c.arc(b.x, b.y, b.r * (1.6 - 0.6 * k), 0, U.TAU); c.stroke(); c.setLineDash([]); polyAt(c, b.x, b.y, 8, b.r * 0.6, G.time); c.strokeStyle = FX.rgba(GOLD, 0.5 * k); c.stroke(); }
    if (G.gflip && G.gflip.boss) {
      const g = G.gflip, b = g.boss, pull = g.t < g.pull, rr = 120 + ((G.time * (pull ? -260 : 260)) % 240 + 240) % 240;
      c.strokeStyle = FX.rgba(pull ? CRIM : GOLD, 0.6); c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, rr, 0, U.TAU); c.stroke();
      c.strokeStyle = FX.rgba(pull ? CRIM : GOLD, 0.25); c.beginPath(); c.arc(b.x, b.y, rr + 120, 0, U.TAU); c.stroke();
      if (P) { c.strokeStyle = FX.rgba(pull ? CRIM : GOLD, 0.45); c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(P.x, P.y); c.stroke(); c.setLineDash([]); }
    }
  };
  // ---------- per-frame overlays (above actors) ----------
  R.drawEndgameOver = c => {
    if (G.cutters) for (const cu of G.cutters) {
      if (cu.t <= cu.T) continue;
      const fade = Math.min(1, (cu.T + cu.dur - cu.t) / 0.3);
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = FX.rgba(MOLTEN, 0.55 * fade); c.lineWidth = cu.w * 2.2;
      c.beginPath(); if (cu.ax === 'x') { c.moveTo(cu.p, viewY0()); c.lineTo(cu.p, viewY1()); } else { c.moveTo(viewX0(), cu.p); c.lineTo(viewX1(), cu.p); } c.stroke();
      c.strokeStyle = FX.rgba('#fff4d6', 0.9 * fade); c.lineWidth = 3; c.stroke();
      const P = G.player; if (P) FX.drawGlow(c, MOLTEN, cu.ax === 'x' ? cu.p : P.x, cu.ax === 'x' ? P.y : cu.p, 60);
      c.globalCompositeOperation = 'source-over';
    }
    const b = G.boss;
    for (const o of G.enemies) {
      if (o.dead || !o.parent || o.parent.dead) continue;
      if (o.type === 'fpylon' || o.type === 'totem') {
        const col = o.type === 'fpylon' ? ARC : MOLTEN;
        c.strokeStyle = FX.rgba(col, 0.35 + 0.25 * Math.sin(G.time * 9 + o.x)); c.lineWidth = o.type === 'totem' ? 3 : 2; c.setLineDash(o.type === 'totem' ? [10, 6] : []); c.lineDashOffset = -G.time * 40;
        c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.parent.x, o.parent.y); c.stroke(); c.setLineDash([]);
      }
    }
    if (b && !b.dead) {
      if (b.freq) {
        const r = b.r + 44; c.globalCompositeOperation = 'lighter';
        c.strokeStyle = FX.rgba(ARC, 0.45 + 0.15 * Math.sin(G.time * 6)); c.lineWidth = 3; polyAt(c, b.x, b.y, 12, r, G.time * 0.4); c.stroke();
        c.strokeStyle = FX.rgba(ARC, 0.2); c.lineWidth = 9; c.beginPath(); c.arc(b.x, b.y, r - 6, 0, U.TAU); c.stroke();
        c.globalCompositeOperation = 'source-over';
      }
      if (b.nullT > G.time) {
        const r = b.r + 60 + 6 * Math.sin(G.time * 10); c.fillStyle = 'rgba(10,4,4,0.35)'; c.beginPath(); c.arc(b.x, b.y, r, 0, U.TAU); c.fill();
        c.strokeStyle = FX.rgba(CRIM, 0.9); c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * U.TAU - G.time * 1.4; c.beginPath(); c.arc(b.x, b.y, r, a, a + 0.25); c.stroke(); }
      }
      if (b.phInv > G.time) { glow(c, '#fff4d6', b.x, b.y, b.r * 2.2); c.strokeStyle = 'rgba(255,244,214,0.8)'; c.lineWidth = 2; polyAt(c, b.x, b.y, 8, b.r + 26, -G.time * 2); c.stroke(); }
      if (b.exposedT > G.time && Math.sin(G.time * 22) > 0) { c.strokeStyle = FX.rgba(GOLD, 0.8); c.lineWidth = 2; polyAt(c, b.x, b.y, 8, b.r + 12, 0); c.stroke(); }
    }
  };
  // ---------- commander components (ctx already translated to the unit) ----------
  R.drawPart = (c, e, col) => {
    if (e.type === 'battery') {
      c.rotate(e.ang); c.fillStyle = '#16130c'; c.fillRect(-e.r, -e.r * 0.8, e.r * 1.6, e.r * 1.6);
      c.fillStyle = col; c.fillRect(-e.r + 3, -e.r * 0.8 + 3, e.r * 1.6 - 6, e.r * 1.6 - 6);
      c.fillStyle = '#2a2016'; for (const s of [-1, 1]) c.fillRect(0, s * 6 - 3, e.r * 1.3, 6);
      glow(c, '#ffb04a', e.r * 1.2, 0, 10); c.fillStyle = PAL.hazard; c.fillRect(-e.r + 4, -e.r * 0.8 + 4, 4, e.r * 1.6 - 8);
      return true;
    }
    if (e.type === 'fpylon') {
      c.rotate(G.time * 2); c.fillStyle = '#10161a'; polyAt(c, 0, 0, 6, e.r + 3, 0); c.fill();
      c.fillStyle = col; polyAt(c, 0, 0, 6, e.r - 1, 0); c.fill(); c.fillStyle = '#10161a'; polyAt(c, 0, 0, 6, e.r * 0.5, Math.PI / 6); c.fill();
      glow(c, ARC, 0, 0, e.r * 1.6); return true;
    }
    if (e.type === 'totem') {
      c.fillStyle = '#1a120c'; c.fillRect(-e.r * 0.7, -e.r * 1.1, e.r * 1.4, e.r * 2.2);
      c.fillStyle = col; c.fillRect(-e.r * 0.55, -e.r * 0.95, e.r * 1.1, e.r * 1.9);
      c.fillStyle = '#1a120c'; for (let i = -1; i <= 1; i++) c.fillRect(-e.r * 0.55, i * e.r * 0.5 - 2, e.r * 1.1, 4);
      glow(c, MOLTEN, 0, -e.r * 0.9, 12 + 4 * Math.sin(G.time * 8));
      if (e.tshield > 0) { c.strokeStyle = FX.rgba('#ffd36b', 0.35 + 0.5 * e.tshield / e.tshieldMax); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, e.r + 12, 0, U.TAU); c.stroke(); }
      return true;
    }
    if (e.type === 'decoy') {
      const fl = 0.55 + 0.25 * Math.sin(G.time * 13 + e.flank * 7);
      c.globalAlpha = fl; c.rotate(e.ang);
      c.fillStyle = '#151110'; polyAt(c, 0, 0, 8, e.r + 8, G.time * 0.25); c.fill();
      c.fillStyle = col; polyAt(c, 0, 0, 8, e.r, 0); c.fill(); c.fillStyle = '#2a1d18'; polyAt(c, 0, 0, 8, e.r * 0.72, Math.PI / 8); c.fill();
      c.strokeStyle = FX.rgba(CRIM, 0.8); c.lineWidth = 2; c.setLineDash([4, 6]); c.beginPath(); c.arc(0, 0, e.r + 14, 0, U.TAU); c.stroke(); c.setLineDash([]);
      c.globalAlpha = 1; glow(c, CRIM, 0, 0, e.r * 0.5); return true;
    }
    return false;
  };
  // ---------- commander hull detail (ctx rotated to the commander's facing; base octagon already drawn) ----------
  R.drawHull = (c, e, col) => {
    if (e.bossId === 'valiant') { // warship hull: long deck, bridge tower, twin main guns
      c.fillStyle = '#1c1812'; c.beginPath(); c.moveTo(e.r * 1.35, 0); c.lineTo(e.r * 0.6, -e.r * 0.62); c.lineTo(-e.r * 1.05, -e.r * 0.56); c.lineTo(-e.r * 1.05, e.r * 0.56); c.lineTo(e.r * 0.6, e.r * 0.62); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(e.r * 1.25, 0); c.lineTo(e.r * 0.55, -e.r * 0.5); c.lineTo(-e.r * 0.95, -e.r * 0.45); c.lineTo(-e.r * 0.95, e.r * 0.45); c.lineTo(e.r * 0.55, e.r * 0.5); c.closePath(); c.fill();
      c.fillStyle = '#2a2016'; c.fillRect(-e.r * 0.35, -e.r * 0.22, e.r * 0.5, e.r * 0.44); // bridge
      for (const x of [e.r * 0.55, e.r * 0.2]) { c.fillStyle = '#16120c'; c.beginPath(); c.arc(x, 0, e.r * 0.16, 0, U.TAU); c.fill(); c.fillRect(x, -4, e.r * 0.45, 8); }
      c.fillStyle = PAL.hazard; c.globalAlpha = 0.7; for (let i = 0; i < 7; i++) c.fillRect(-e.r * 0.9 + i * 10, e.r * 0.36, 5, 7); c.globalAlpha = 1;
      const g = e.guarded ? '#ffd36b' : '#ff5a2a'; glow(c, g, -e.r * 0.1, 0, e.r * (e.guarded ? 0.4 : 0.7)); // reactor bridge: dim while batteries hold
      return true;
    }
    if (e.bossId === 'vulcan9') { // forge overlord: crucible core, twin cutter arms, exhaust stacks
      c.fillStyle = '#2a1a12'; polyAt(c, 0, 0, 10, e.r * 0.6, G.time * 0.5); c.fill();
      for (const s of [-1, 1]) { c.fillStyle = '#3a241c'; c.save(); c.rotate(s * (0.5 + 0.15 * Math.sin(G.time * 3))); c.fillRect(e.r * 0.2, -7, e.r * 1.05, 14); c.restore(); glow(c, MOLTEN, Math.cos(s * 0.5) * e.r * 1.25, Math.sin(s * 0.5) * e.r * 1.25, 14); }
      for (let i = 0; i < 3; i++) { const y = (i - 1) * e.r * 0.4; c.fillStyle = '#16100c'; c.fillRect(-e.r * 1.05, y - 6, e.r * 0.35, 12); glow(c, '#ffb04a', -e.r * 1.05, y, 8 + 3 * Math.sin(G.time * 10 + i)); }
      glow(c, MOLTEN, 0, 0, e.r * 0.8); return true;
    }
    if (e.bossId === 'nullarch') { // null architect: fractured prism core, orbiting blades
      c.fillStyle = '#0c0a0a'; polyAt(c, 0, 0, 3, e.r * 0.8, G.time * 0.7); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#120808'; polyAt(c, 0, 0, 3, e.r * 0.8, G.time * 0.7 + Math.PI); c.fill(); c.strokeStyle = CRIM; c.stroke();
      for (let i = 0; i < 4; i++) { const a = -G.time * 1.6 + i * U.TAU / 4; c.save(); c.rotate(a); c.fillStyle = '#2a1212'; c.fillRect(e.r * 0.85, -3, e.r * 0.45, 6); c.restore(); }
      glow(c, CRIM, 0, 0, e.r * 0.9); return true;
    }
    return false;
  };
})(window.LL);

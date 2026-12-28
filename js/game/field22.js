// VECTOR WARFARE v2.2.0 — living battlefield (LL.F22): cover and breakables, hostile squads, field objectives, commander arrival.
// Loads after lab21.js. Drawing is in js/render/draw22.js, screens in js/ui/ui20.js. Save field: d.f22 (additive, schema stays 20).
// Cover stands in Sector Ops and Swarm Mode. Squads and objectives run in Sector Ops only. Nothing here runs in the Proving Ground.
(function (LL) {
  const F = LL.F22 = {}, G = LL.G, E = LL.Enemies, U = LL.U, FX = LL.FX, St = LL.Status, S = () => LL.Save.data;
  const play = (n, a) => LL.Audio.play(n, a), TAU = U.TAU;
  F.d = () => S().f22;
  F.on = () => !G.lab && !G.rush && !G.dg && (G.mode === 'sector' || G.mode === 'swarm');
  F.ops = () => F.on() && G.mode === 'sector';
  const now = () => G.time || 0;

  // =====================================================================================================
  // A. Cover. Bulkheads stop hostile rounds and ground units, and your own rounds pass over them. Tanks burst after a short
  //    fuse with an effect set by the sector. Crates open when you reach or shoot them. Commanders walk through all of it.
  // =====================================================================================================
  F.TANK = {
    fuel: { name: 'Fuel tank', col: '#ff8a3d', r: 150, hull: 0.35, status: 'burn', txt: 'Burns everything around it.' },
    coolant: { name: 'Coolant tank', col: '#c8e0dc', r: 160, hull: 0.12, status: 'freeze', txt: 'Freezes hostiles for 1.8 s and chills you.' },
    cell: { name: 'Capacitor bank', col: '#8fd6d8', r: 155, hull: 0.2, status: 'shock', txt: 'Stuns hostiles for 1.5 s and jams your weapons.' }
  };
  F.FUSE = 0.8; F.TANK_HP = 5; F.WALL_HP = 45; F.WALL_T = 40;
  F.LAYOUT = {
    foundry: { wall: 8, tank: 6, crate: 6, kind: 'fuel' }, cryo: { wall: 10, tank: 5, crate: 6, kind: 'coolant' }, reactor: { wall: 7, tank: 7, crate: 6, kind: 'cell' },
    drydock: { wall: 8, tank: 5, crate: 8, kind: 'cell' }, munitions: { wall: 8, tank: 9, crate: 6, kind: 'fuel' }, blacksite: { wall: 10, tank: 5, crate: 5, kind: 'cell' },
    shipbreak: { wall: 11, tank: 6, crate: 8, kind: 'fuel' }, deepbore: { wall: 7, tank: 8, crate: 6, kind: 'fuel' }, zeropoint: { wall: 9, tank: 7, crate: 6, kind: 'cell' },
    hollowline: { wall: 8, tank: 9, crate: 10, kind: 'fuel' }
  };
  // Hollowline landmarks (share of the map): painted on the floor by draw22.js, with fixed cover around each. w = [dx, dy, w, h]
  F.MARKS = [
    { n: 'CRAWLER WRECK', x: 0.2, y: 0.22, k: 'crawler', w: [[-150, 0, 40, 170], [150, -40, 40, 150]] },
    { n: 'RELAY MAST', x: 0.8, y: 0.2, k: 'mast', w: [[0, -140, 170, 40], [0, 140, 170, 40]] },
    { n: 'GUN PIT', x: 0.21, y: 0.8, k: 'pit', w: [[-120, -110, 150, 40], [120, -110, 150, 40], [0, 130, 180, 40]] },
    { n: 'SUPPLY YARD', x: 0.8, y: 0.79, k: 'yard', w: [[-160, 0, 40, 190], [40, -130, 190, 40]] }
  ];
  const freeSpot = (gap, fromP) => { // a point away from the border, the Operator and other cover
    const m = 210;
    for (let i = 0; i < 40; i++) {
      const x = U.rand(m, G.W - m), y = U.rand(m, G.H - m), P = G.player;
      if (P && (fromP ? U.dist2(x, y, P.x, P.y) < fromP * fromP : G.vis(x, y, 140))) continue; // fromP 0 = anywhere off screen
      if (U.dist2(x, y, G.W / 2, G.H / 2) < 240 * 240) continue;
      if (G.f22.cover.some(c => !c.gone && U.dist2(x, y, c.x, c.y) < gap * gap)) continue;
      if (G.f22.marks.some(q => U.dist2(x, y, q.x, q.y) < 330 * 330)) continue;
      return [x, y];
    }
    return null;
  };
  const wall = (x, y, w, h) => ({ t: 'wall', x, y, w, h, hp: F.WALL_HP, seed: Math.random() * 9 });
  const addOne = (t, fromP) => {
    const L = F.LAYOUT[G.sector.id] || F.LAYOUT.foundry, p = freeSpot(t === 'wall' ? 280 : 200, fromP); if (!p) return;
    if (t === 'wall') { const long = U.rand(130, 200), v = Math.random() < 0.5; G.f22.cover.push(wall(p[0], p[1], v ? F.WALL_T : long, v ? long : F.WALL_T)); }
    else if (t === 'tank') G.f22.cover.push({ t, k: L.kind, x: p[0], y: p[1], r: 21, hp: F.TANK_HP, fuse: 0, hitT: 0 });
    else G.f22.cover.push({ t, x: p[0], y: p[1], r: 18, hp: 1, a: U.rand(-0.4, 0.4) });
  };
  const buildCover = () => {
    const L = F.LAYOUT[G.sector.id] || F.LAYOUT.foundry;
    if (G.sector.mega) for (const m of F.MARKS) { const x = m.x * G.W, y = m.y * G.H; G.f22.marks.push({ x, y, m }); for (const w of m.w) G.f22.cover.push(wall(x + w[0], y + w[1], w[2], w[3])); }
    for (const t of ['wall', 'tank', 'crate']) for (let i = 0; i < L[t]; i++) addOne(t, 300);
  };
  // after every commander the field is restocked out of sight
  const restock = () => {
    const L = F.LAYOUT[G.sector.id] || F.LAYOUT.foundry, C = G.f22.cover = G.f22.cover.filter(c => !c.gone);
    for (const c of C) if (c.t === 'wall' && !G.vis(c.x, c.y, 160)) c.hp = F.WALL_HP;
    const n = { wall: 0, tank: 0, crate: 0 }; for (const c of C) n[c.t]++;
    for (const t in n) for (let i = n[t]; i < L[t]; i++) addOne(t, 0);
  };
  // moves a circle out of a rectangle along the shortest way; returns 0, 1 (left or right face) or 2 (top or bottom face)
  F.pushOut = (o, r, c) => {
    const hw = c.w / 2 + r, hh = c.h / 2 + r, dx = o.x - c.x, dy = o.y - c.y;
    if (Math.abs(dx) >= hw || Math.abs(dy) >= hh) return 0;
    if (hw - Math.abs(dx) < hh - Math.abs(dy)) { o.x = c.x + (dx < 0 ? -hw : hw); return 1; }
    o.y = c.y + (dy < 0 ? -hh : hh); return 2;
  };
  const breakWall = c => {
    c.gone = true; play('wallbreak'); if (G.vis(c.x, c.y, 200)) G.shake(5);
    for (let i = -1; i <= 1; i++) { const x = c.x + (c.w > c.h ? i * c.w / 3 : 0), y = c.y + (c.h > c.w ? i * c.h / 3 : 0); FX.smoke(x, y, 3, '#3a3632', 16); FX.burst(x, y, '#8a7a5c', 7, 0.8, 0.5, 3); }
    if (LL.D22) LL.D22.stampRubble(c);
  };
  const openCrate = c => {
    if (c.gone) return; c.gone = true; play('crateopen'); FX.burst(c.x, c.y, '#c9b48a', 10, 0.8, 0.45, 3);
    const k = Math.random(), at = () => [c.x + U.rand(-18, 18), c.y + U.rand(-18, 18)];
    if (k < 0.24) { const [x, y] = at(); G.drops.push({ type: 'heal', x, y, v: 25 }); }
    else if (k < 0.62) for (let i = 0; i < 3; i++) { const [x, y] = at(); G.drops.push({ type: 'scrap', x, y, v: Math.ceil(2 + G.wave * 0.35) }); }
    else for (let i = 0; i < 4; i++) { const [x, y] = at(); G.dropGem(x, y, 3 + G.wave * 0.5); }
  };
  const fieldDmg = base => base * (1 + 0.07 * (G.wave - 1)) * (G.diff.dmg || 1) * ((G.sector && G.sector.dmg) || 1);
  const lightFuse = (c, t) => { if (c.gone || c.fuse > 0) return; c.fuse = t || F.FUSE; play('tankfuse'); };
  const detonate = c => {
    const T = F.TANK[c.k], P = G.player; c.gone = true;
    FX.explosion(c.x, c.y, T.r, T.col, true); play(T.status === 'freeze' ? 'shatter' : 'explosion', true); if (T.status === 'shock') play('storm'); G.shake(6);
    for (const e of G.query(c.x, c.y, T.r + 60)) {
      if (e.dead || e.attached || U.dist2(c.x, c.y, e.x, e.y) > (T.r + e.r) ** 2) continue;
      if (!e.boss) { e.hp -= e.max * T.hull * (e.elite ? 0.6 : 1); e.flash = 0.08; } // commanders keep the status, not the Hull loss
      if (T.status === 'burn') St.apply(e, 'burn', 3, 1); else if (T.status === 'freeze') { St.apply(e, 'freeze', 1.8); St.apply(e, 'chill', 4); }
      else { if (!e.boss) e.stunT = Math.max(e.stunT || 0, 1.5); St.apply(e, 'shock', 4); }
      if (e.hp <= 0) G.killEnemy(e);
    }
    for (const o of G.f22.cover) if (!o.gone && o !== c && o.t !== 'wall' && U.dist2(c.x, c.y, o.x, o.y) < (T.r + 20) ** 2) { if (o.t === 'tank') lightFuse(o, 0.22); else openCrate(o); }
    if (U.dist2(c.x, c.y, P.x, P.y) < (T.r * 0.85 + P.r) ** 2) { G.hitBy('tank', T.name); G.damagePlayer(fieldDmg(T.status === 'burn' ? 18 : 9), c.x, c.y, T.status === 'freeze' ? ['chilled', 3] : T.status === 'shock' ? ['jammed', 2.5] : null); }
  };
  LL.R206.KIND.tank = { name: 'Tank blast', how: 'floor' };
  const chip = (c, n) => { if (c.gone) return; if (c.t === 'crate') return openCrate(c); if (c.t !== 'tank' || c.fuse > 0 || now() < c.hitT) return; c.hitT = now() + 0.05; c.hp -= n; FX.burst(c.x, c.y, F.TANK[c.k].col, 3, 0.5, 0.25, 1.8); if (c.hp <= 0) lightFuse(c); };
  const segD2 = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? U.clamp(((px - x1) * dx + (py - y1) * dy) / l, 0, 1) : 0; return U.dist2(px, py, x1 + dx * t, y1 + dy * t); };
  const FLY = { microdrone: 1, drone: 1, pylon: 1 };
  const tmp = [];
  F.solid = () => { // the Operator, twice per frame: after moving and after the hazards
    const P = G.player; if (!G.f22 || !G.f22.cover.length) return;
    for (const c of G.f22.cover) {
      if (c.gone) continue;
      if (c.t === 'wall') { if (F.pushOut(P, P.r, c)) P.wallT = now(); }
      else if (c.t === 'crate') { if (U.dist2(P.x, P.y, c.x, c.y) < (P.r + c.r + 4) ** 2) openCrate(c); }
      else { const dx = P.x - c.x, dy = P.y - c.y, d = Math.hypot(dx, dy) || 1, m = P.r + c.r; if (d < m) { P.x = c.x + dx / d * m; P.y = c.y + dy / d * m; } }
    }
  };
  // Steering: a hostile whose straight line to the Operator crosses a bulkhead starts drifting to the nearer end before it touches it.
  const STEER = 200;
  const crosses = (x0, y0, x1, y1, c, pad) => { // segment against the padded wall rectangle (slab test)
    let lo = 0, hi = 1;
    for (const [p, d, mid, half] of [[x0, x1 - x0, c.x, c.w / 2 + pad], [y0, y1 - y0, c.y, c.h / 2 + pad]]) {
      if (!d) { if (Math.abs(p - mid) >= half) return false; continue; }
      const a = (mid - half - p) / d, b = (mid + half - p) / d; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
    }
    return lo < hi;
  };
  const steer = (e, c, P, dt) => {
    if (e.boss || !(e.spd > 0) || e.state === 'lunge' || (e.sq && e.sq.on) || e.stunT > 0 || e.frozenT > 0) return;
    if (Math.abs(e.x - c.x) > c.w / 2 + STEER || Math.abs(e.y - c.y) > c.h / 2 + STEER || !crosses(e.x, e.y, P.x, P.y, c, e.r * 0.9)) return;
    const sp = e.spd * 0.6 * dt;
    if (c.w >= c.h) e.x += (Math.abs(P.x - c.x) > c.w / 2 ? Math.sign(P.x - c.x) : Math.sign(e.x - c.x) || 1) * sp;
    else e.y += (Math.abs(P.y - c.y) > c.h / 2 ? Math.sign(P.y - c.y) : Math.sign(e.y - c.y) || 1) * sp;
  };
  F.steer = steer;
  const updateCover = dt => {
    const C = G.f22.cover, P = G.player; if (!C.length) return;
    for (const c of C) {
      if (c.gone) continue;
      if (c.t !== 'wall') {
        if (c.fuse > 0) { c.fuse -= dt; if (c.fuse <= 0) detonate(c); continue; }
        if (!G.vis(c.x, c.y, 60)) continue;
        for (const s of G.shots) { if (Math.abs(s.x - c.x) > 90 || Math.abs(s.y - c.y) > 90) continue; if (segD2(c.x, c.y, s.px === undefined ? s.x : s.px, s.py === undefined ? s.y : s.py, s.x, s.y) < (c.r + (s.r || 3)) ** 2) { chip(c, 1); if (c.gone) break; } }
        continue;
      }
      for (const e of G.query(c.x, c.y, Math.max(c.w, c.h) / 2 + STEER, tmp)) {
        if (e.dead || e.attached || FLY[e.type] || e.hopT > 0 || e.arrT > 0) continue;
        if (e.boss) { if (Math.abs(e.x - c.x) < c.w / 2 + e.r * 0.8 && Math.abs(e.y - c.y) < c.h / 2 + e.r * 0.8) { breakWall(c); break; } continue; }
        const f = F.pushOut(e, e.r * 0.9, c); if (!f) { steer(e, c, P, dt); continue; }
        if (e.state === 'lunge' && e.type === 'rammer') { e.state = 'recover'; e.t = 1.6; e.stunT = Math.max(e.stunT || 0, 1.2); c.hp -= 6; FX.burst(e.x, e.y, '#ffcf6a', 8, 0.9); play('wallhit'); }
        else if (!(e.stunT > 0) && !(e.frozenT > 0)) { // walk round the nearer end
          const sp = e.spd * 0.75 * dt;
          if (f === 1) e.y += (Math.abs(P.y - c.y) > c.h / 2 ? Math.sign(P.y - e.y) : Math.sign(e.y - c.y) || 1) * sp; else e.x += (Math.abs(P.x - c.x) > c.w / 2 ? Math.sign(P.x - e.x) : Math.sign(e.x - c.x) || 1) * sp;
        }
        if (c.hp <= 0) { breakWall(c); break; }
      }
    }
    for (let i = G.eshots.length - 1; i >= 0; i--) {
      const b = G.eshots[i];
      for (const c of C) {
        if (c.gone || c.t === 'crate') continue;
        if (c.t === 'wall' ? Math.abs(b.x - c.x) > c.w / 2 + b.r || Math.abs(b.y - c.y) > c.h / 2 + b.r : U.dist2(b.x, b.y, c.x, c.y) > (c.r + b.r) ** 2) continue;
        if (c.t === 'wall') { c.hp -= 1; FX.burst(b.x, b.y, '#ffb04a', 3, 0.4, 0.2, 1.6); play('wallhit'); if (c.hp <= 0) breakWall(c); } else chip(c, 1);
        G.eshots[i] = G.eshots[G.eshots.length - 1]; G.eshots.pop(); break;
      }
    }
    if (C.some(c => c.gone)) G.f22.cover = C.filter(c => !c.gone);
  };
  const baseBlast = G.blast;
  G.blast = (x, y, r, ...a) => { const res = baseBlast(x, y, r, ...a); if (G.f22 && G.state === 'run') for (const c of G.f22.cover) if (c.t !== 'wall' && !c.gone && U.dist2(x, y, c.x, c.y) < (r + c.r) ** 2) chip(c, 2); return res; };
  F.inWall = (x, y, pad) => !!G.f22 && G.f22.cover.some(c => !c.gone && c.t === 'wall' && Math.abs(x - c.x) < c.w / 2 + pad && Math.abs(y - c.y) < c.h / 2 + pad);

  // =====================================================================================================
  // B. Hostile squads: formations with roles. A squad is paid for out of the normal spawn budget, so it adds tactics, not Hull.
  //    units = [type, forward, sideways]; hold = distance where the formation stops closing in
  // =====================================================================================================
  F.SQUADS = {
    wedge: { name: 'Ram wedge', from: 3, spd: 96, hold: 310, units: [['rammer', 46, 0], ['rammer', 0, -46], ['rammer', 0, 46], ['rammer', -46, -92], ['rammer', -46, 92]], txt: 'Five Rammers close in together and charge at the same moment. Put a bulkhead between you.' },
    line: { name: 'Shield line', from: 4, spd: 54, hold: 210, keep: 14, units: [['aegis', 0, -78], ['aegis', 0, -26], ['aegis', 0, 26], ['aegis', 0, 78], ['hulk', -95, -46], ['hulk', -95, 46]], txt: 'Four shields abreast cover two Mortar Hulks. Flank it, or break half of it and it scatters.' },
    hunters: { name: 'Hunter cell', from: 7, spd: 74, hold: 470, units: [['stalker', 30, -40], ['stalker', 30, 40], ['sniper', -40, -180], ['sniper', -40, 180]], txt: 'Phase Stalkers pin you while two Rail-Snipers fire from the wings.' },
    nest: { name: 'Siege nest', from: 9, spd: 52, hold: 430, keep: 18, units: [['turret', 30, 0], ['medic', -60, -44], ['medic', -60, 44], ['sapper', 0, -100], ['sapper', 0, 100]], txt: 'A turret held up by two Medics behind a minefield. Kill the Medics first.' },
    brood: { name: 'Carrier screen', from: 11, spd: 62, hold: 340, units: [['brood', -30, 0], ['skitterer', 40, -60], ['skitterer', 55, -20], ['skitterer', 55, 20], ['skitterer', 40, 60], ['skitterer', 0, -90], ['skitterer', 0, 90]], txt: 'Skitterers screen a Brood Carrier until it is close enough to release.' }
  };
  F.SQ_EVERY = [15, 21];
  const spawnSquad = () => {
    const pool = Object.keys(F.SQUADS).filter(k => G.wave >= F.SQUADS[k].from), P = G.player; if (!pool.length) return false;
    const last = G.f22.sqLast, k = U.pick(pool.length > 1 ? pool.filter(x => x !== last) : pool), Q = F.SQUADS[k], [x, y] = E.edgePos();
    G.f22.sqLast = k;
    const sq = { k, m: [], x, y, ang: Math.atan2(P.y - y, P.x - x), on: true, eng: 0 }, c = Math.cos(sq.ang), s = Math.sin(sq.ang);
    let cost = 0;
    for (const [type, f, w] of Q.units) { const e = E.rollElite(E.spawnAt(type, x + c * f - s * w, y + s * f + c * w)); e.sq = sq; e.sf = f; e.sw = w; sq.m.push(e); cost += LL.ENEMIES[type].hp; }
    sq.n = sq.m.length; G.spawnAcc -= cost / 55; G.f22.squads.push(sq);
    if (!G.f22.seen[k]) { G.f22.seen[k] = 1; LL.UI.toast(Q.name + ' inbound'); } play('squad');
    return true;
  };
  const releaseSquad = sq => { if (!sq.on) return; sq.on = false; for (const e of sq.m) if (!e.dead && e.type === 'rammer' && e.state === 'chase') e.t = 0; };
  const updateSquads = dt => {
    const R = G.f22, P = G.player;
    if (F.ops() && G.wave % 5 !== 0 && G.extractDelay <= 0 && G.swarm.state !== 'rush' && (R.sqT -= dt) <= 0) { R.sqT = U.rand(F.SQ_EVERY[0], F.SQ_EVERY[1]); if (G.enemies.length < 200) spawnSquad(); }
    for (let i = R.squads.length - 1; i >= 0; i--) {
      const sq = R.squads[i], Q = F.SQUADS[sq.k]; let live = 0, last = null; for (const e of sq.m) { if (!e.dead) live++; else last = e; }
      if (!live) { R.squads.splice(i, 1); if (last) { R.sqDone++; F.d().sq++; for (let j = 0; j < 4; j++) G.drops.push({ type: 'scrap', x: last.x + U.rand(-24, 24), y: last.y + U.rand(-24, 24), v: Math.ceil(2 + G.wave * 0.4) }); } continue; }
      if (!sq.on) continue;
      const dx = P.x - sq.x, dy = P.y - sq.y, d = Math.hypot(dx, dy) || 1;
      sq.ang += U.clamp(U.angDiff(sq.ang, Math.atan2(dy, dx)), -0.7 * dt, 0.7 * dt);
      if (d > Q.hold) { sq.x += dx / d * Q.spd * G.diff.spd * dt; sq.y += dy / d * Q.spd * G.diff.spd * dt; } else sq.eng += dt;
      if (live <= sq.n / 2 || sq.eng > (Q.keep || 0)) { releaseSquad(sq); continue; }
      const c = Math.cos(sq.ang), s = Math.sin(sq.ang);
      for (const e of sq.m) {
        if (e.dead || e.frozenT > 0 || e.stunT > 0 || e.hopT > 0 || e.state === 'lunge' || e.state === 'phase' || e.state === 'strike') continue;
        const tx = U.clamp(sq.x + c * e.sf - s * e.sw, G.B.x0 + 50, G.B.x1 - 50), ty = U.clamp(sq.y + s * e.sf + c * e.sw, G.B.y0 + 50, G.B.y1 - 50), mx = tx - e.x, my = ty - e.y, m = Math.hypot(mx, my);
        if (m < 2) continue; const step = Math.min(m, (e.spd + 70) * dt * (e.chillT > 0 ? 0.55 : 1)); e.x += mx / m * step; e.y += my / m * step;
      }
    }
  };

  // =====================================================================================================
  // C. Field objectives: one optional task in every block of five waves (it starts on wave 2, 7, 12 ...). Success drops three
  //    canisters; walking onto one takes it. Failure costs nothing.
  // =====================================================================================================
  F.OBJ = {
    relay: { name: 'Hold the relay', how: 'Stand inside the ring', time: 55, need: 14, r: 150 },
    crawler: { name: 'Escort the crawler', how: 'Stay close to keep it moving', time: 60, near: 260, spd: 64, route: 850 },
    courier: { name: 'Stop the courier', how: 'Destroy it before it leaves', time: 32 }
  };
  LL.ENEMIES.courier = { name: 'Courier', role: 'Objective', hp: 720, spd: 172, r: 15, dmg: 8, xp: 4, color: '#e8c05a', desc: 'Runs intelligence off the field and never fights back. It leaves when its timer ends.' };
  F.REWARDS = {
    scrap: { name: 'Salvage', txt: () => '+' + scrapPay() + ' Scrap', col: '#c9b48a', take: () => { G.run.scrap += scrapPay(); } },
    repair: { name: 'Repair', txt: () => '+50% Hull', col: '#e8603e', take: () => { const P = G.player; G.heal(P.maxHp * 0.5); P.shield = Math.max(P.shield, P.maxHp * 0.2); St.pCleanse(''); } },
    power: { name: 'Overcharge', txt: () => '+25% damage, 30 s', col: '#ffcf6a', take: () => { G.f22.odT = now() + 30; } },
    draft: { name: 'Command uplink', txt: () => '+1 level draft', col: '#8fd6d8', take: () => { G.pendingLevels++; } },
    gear: { name: 'Field gear', txt: () => 'One item, Rare or better', col: '#6b9bd1', take: () => { G.run.gear.push(LL.Gear.make(LL.Gear.rollRarity(G.run.mult, 1))); } }
  };
  const scrapPay = () => Math.round((50 + G.wave * 12) * Math.min(3, G.diff.scrap || 1));
  const near = (d0, d1, pad) => { // an open spot at a distance from the Operator
    const P = G.player; let best = null;
    for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, d = U.rand(d0, d1), x = U.clamp(P.x + Math.cos(a) * d, 260, G.W - 260), y = U.clamp(P.y + Math.sin(a) * d, 260, G.H - 260); if (F.inWall(x, y, pad) || U.dist2(x, y, P.x, P.y) < (d0 * 0.7) ** 2) continue; best = [x, y]; break; }
    return best || [G.W / 2, G.H / 2];
  };
  F.startObj = k => {
    const O = F.OBJ[k], R = G.f22, P = G.player; if (!O || R.obj) return null;
    const o = R.obj = { k, t: O.time, p: 0 };
    if (k === 'relay') { [o.x, o.y] = near(480, 760, O.r * 0.6); }
    else if (k === 'crawler') {
      [o.x, o.y] = near(330, 470, 60); let bx = o.x, by = o.y, bd = 0;
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + Math.random() * 0.3, x = U.clamp(o.x + Math.cos(a) * O.route, 200, G.W - 200), y = U.clamp(o.y + Math.sin(a) * O.route, 200, G.H - 200), d = U.dist2(x, y, o.x, o.y) * (0.75 + Math.random() * 0.25); if (d > bd) { bd = d; bx = x; by = y; } }
      o.x0 = o.x; o.y0 = o.y; o.x1 = bx; o.y1 = by; o.len = Math.hypot(bx - o.x, by - o.y) || 1; o.ang = Math.atan2(by - o.y, bx - o.x); o.hp = 100;
    } else {
      const [x, y] = near(420, 560, 40), e = E.spawnAt('courier', x, y); Object.assign(e, { noLoot: true, courier: true, ang: Math.atan2(y - P.y, x - P.x) }); o.e = e; o.x = e.x; o.y = e.y;
    }
    LL.UI.banner(O.name.toUpperCase(), 1.6); play('objective');
    return o;
  };
  const endObj = ok => {
    const R = G.f22, o = R.obj; if (!o) return; R.obj = null;
    if (o.e && !o.e.dead) { o.e.dead = true; FX.smoke(o.e.x, o.e.y, 6); }
    if (!ok) { LL.UI.toast('Objective lost'); play('deny'); return; }
    R.done++; F.d()[o.k]++; play('objdone'); LL.UI.banner('OBJECTIVE COMPLETE', 1.4); dropCans(o.x, o.y);
  };
  const dropCans = () => {
    const P = G.player, keys = Object.keys(F.REWARDS), pick = []; if (P.hp < P.maxHp * 0.5) pick.push('repair');
    while (pick.length < 3) { const k = U.pick(keys); if (!pick.includes(k)) pick.push(k); }
    const a0 = -Math.PI / 2; G.f22.cans = pick.map((k, i) => { const a = a0 + (i - 1) * TAU / 3, c = { k, x: U.clamp(P.x + Math.cos(a) * 130, 90, G.W - 90), y: U.clamp(P.y + Math.sin(a) * 130, 90, G.H - 90) }; for (const w of G.f22.cover) if (w.t === 'wall') F.pushOut(c, 26, w); return c; });
    G.f22.canT = 14; G.f22.canArm = 0.7;
  };
  const takeCan = c => { const W = F.REWARDS[c.k], t = W.txt(); W.take(); G.f22.cans = []; LL.UI.toast(W.name + ': ' + t); play('canister'); FX.ring(G.player.x, G.player.y, W.col, 12, 90, 0.4, 4); };
  const updateObj = dt => {
    const R = G.f22, P = G.player, o = R.obj;
    if (R.cans.length) { R.canArm -= dt; R.canT -= dt; if (R.canArm <= 0) { const c = R.cans.find(q => U.dist2(P.x, P.y, q.x, q.y) < (P.r + 24) ** 2); if (c) takeCan(c); else if (R.canT <= 0) takeCan(R.cans[0]); } }
    if (R.armT > 0 && F.ops() && !G.boss && (R.armT -= dt) <= 0) { const ks = Object.keys(F.OBJ).filter(k => k !== R.lastObj), k = U.pick(ks); R.lastObj = k; F.startObj(k); return; }
    if (!o) return;
    const O = F.OBJ[o.k]; o.t -= dt;
    if (G.bossWarn > 0 || G.boss) return endObj(false);
    if (o.k === 'relay') {
      o.in = U.dist2(P.x, P.y, o.x, o.y) < O.r * O.r;
      if (o.in) { o.p += dt / O.need; if ((o.tick = (o.tick || 0) - dt) <= 0) { o.tick = 1; play('relay', o.p); } if (o.p >= 1) return endObj(true); }
    } else if (o.k === 'crawler') {
      o.in = U.dist2(P.x, P.y, o.x, o.y) < O.near * O.near; let n = 0; for (const e of G.query(o.x, o.y, 90, tmp)) if (!e.dead && !FLY[e.type] && U.dist2(e.x, e.y, o.x, o.y) < (44 + e.r) ** 2) n++;
      o.hurt = n > 0; o.hp -= Math.min(4, n) * 3 * dt;
      if (o.hp <= 0) { FX.explosion(o.x, o.y, 90, '#ff8a3d', true); play('explosion', true); return endObj(false); }
      if (o.in) { o.x += Math.cos(o.ang) * O.spd * dt; o.y += Math.sin(o.ang) * O.spd * dt; o.p = Math.min(1, Math.hypot(o.x - o.x0, o.y - o.y0) / o.len); for (const c of R.cover) if (!c.gone) { if (c.t === 'wall') { if (Math.abs(o.x - c.x) < c.w / 2 + 34 && Math.abs(o.y - c.y) < c.h / 2 + 34) breakWall(c); } else if (U.dist2(o.x, o.y, c.x, c.y) < 50 * 50) { if (c.t === 'crate') openCrate(c); else c.gone = true; } } }
      if (o.p >= 1) return endObj(true);
    } else {
      const e = o.e; if (e.dead) return endObj(true); // Push Deeper drops the objective before it clears the field
      o.p = 1 - Math.max(0, e.hp / e.max);
      if (!(e.frozenT > 0 || e.stunT > 0)) { // runs from the Operator and turns along the border instead of stopping at it
        const m = 170, dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1; let ax = dx / d, ay = dy / d;
        const ex = e.x < G.B.x0 + m ? 1 : e.x > G.B.x1 - m ? -1 : 0, ey = e.y < G.B.y0 + m ? 1 : e.y > G.B.y1 - m ? -1 : 0; e.turn = e.turn || (Math.random() < 0.5 ? -1 : 1);
        if (ex) { ax = ex * 0.9; ay += e.turn * 1.2; } if (ey) { ay = ey * 0.9; ax += e.turn * 1.2; } if (ex && ey) { ax = ex; ay = ey; }
        const want = Math.atan2(ay, ax) + Math.sin(now() * 2.2) * 0.4; e.ang += U.clamp(U.angDiff(e.ang, want), -5 * dt, 5 * dt);
        const sp = e.spd * (d < 260 ? 1.15 : 0.8) * (e.chillT > 0 ? 0.55 : 1) * St.slowMul(e) * dt; e.x = U.clamp(e.x + Math.cos(e.ang) * sp, G.B.x0 + 50, G.B.x1 - 50); e.y = U.clamp(e.y + Math.sin(e.ang) * sp, G.B.y0 + 50, G.B.y1 - 50);
      }
      o.x = e.x; o.y = e.y;
    }
    if (o.t <= 0) endObj(false);
  };

  // =====================================================================================================
  // D. Commander arrival: one second on the way down (no movement, no attacks), then the landing. e.arrT is read by E.update,
  //    draw.js and draw19.js. The breakup on death is drawn by draw22.js through G.breakup.
  // =====================================================================================================
  F.ARRIVE = 1;
  const arrive = (e, role) => { if (!e || G.lab || e.arrT !== undefined) return; e.arrT = F.ARRIVE; e.landed = false; if (LL.UI.nameplate) LL.UI.nameplate(e.name, role); play('arrive'); };
  const baseBoss = E.spawnBoss; E.spawnBoss = (...a) => { const r = baseBoss(...a), e = G.boss; if (e) arrive(e, (e.apex ? 'Apex commander' : 'Commander') + (G.dg ? ' · Depth ' + G.dg.depth : G.rush ? ' · Boss Rush' : ' · Wave ' + G.wave)); return r; };
  const baseRaid = E.spawnRaidBoss; E.spawnRaidBoss = (...a) => { const r = baseRaid(...a); if (G.boss) arrive(G.boss, 'Raid target · ' + (G.raid && G.raid.tier ? G.raid.tier.name : 'Boss Raid')); return r; };
  const baseLt = E.spawnLieutenant; E.spawnLieutenant = (...a) => { const r = baseLt(...a); arrive(G.lts[G.lts.length - 1], 'Lieutenant'); return r; };
  const updateArrivals = dt => {
    for (const e of G.enemies) {
      if (!(e.arrT > 0)) continue; e.arrT -= dt;
      if (e.arrT <= F.ARRIVE * 0.35 && !e.landed) { e.landed = true; G.shake(12); play('land22'); FX.ring(e.x, e.y, '#ffcf6a', e.r * 0.6, e.r * 4, 0.5, 7); FX.smoke(e.x, e.y, 12, '#3a3632', 26); FX.burst(e.x, e.y, '#ffb04a', 18, 1.6, 0.5, 3); if (LL.D22) LL.D22.stampScorch(e.x, e.y, e.r * 2.2, 0.4); }
    }
  };

  // =====================================================================================================
  // E. Hooks
  // =====================================================================================================
  const baseNew = G.newRun;
  G.newRun = (...a) => {
    G.f22 = { cover: [], marks: [], squads: [], sqT: 9, sqDone: 0, seen: {}, obj: null, cans: [], canT: 0, canArm: 0, armT: 0, done: 0, odT: 0 };
    const r = baseNew(...a);
    if (F.on()) { try { buildCover(); } catch (err) { console.warn('cover', err); G.f22.cover = []; } }
    if (F.ops() && G.wave % 5 === 2) G.f22.armT = 5;
    return r;
  };
  const baseNext = G.nextWave;
  G.nextWave = (...a) => { const r = baseNext(...a), R = G.f22; if (R && F.on()) { if (G.wave % 5 === 1) restock(); if (F.ops() && G.wave % 5 === 2 && !R.obj) R.armT = 4; } return r; };
  const basePush = G.choosePush; G.choosePush = (...a) => { if (G.f22) { G.f22.squads.length = 0; if (G.f22.obj && G.f22.obj.e) G.f22.obj = null; } return basePush(...a); };
  const baseMove = G.updatePlayer; G.updatePlayer = dt => { baseMove(dt); F.solid(); };
  const baseHurt = G.hurtEnemy; G.hurtEnemy = (e, dmg, o) => baseHurt(e, G.f22 && G.f22.odT > now() ? dmg * 1.25 : dmg, o);
  const baseUpd = G.update;
  G.update = dt => {
    const t0 = now(); baseUpd(dt);
    if (!G.f22 || G.state !== 'run' || now() === t0) return; // hitstop frames
    updateArrivals(dt);
    if (F.on()) { updateSquads(dt); updateCover(dt); F.solid(); updateObj(dt); }
    if (LL.D22) LL.D22.update(dt);
  };

  // contracts and milestones
  const L = LL.L21;
  L.TYPES.fieldobj = { slot: 'ops', g: () => 2, t: g => 'Complete ' + g + ' field objectives in Sector Ops', add: () => G.f22 ? G.f22.done : 0 };
  const objN = () => { const d = F.d(); return d.relay + d.crawler + d.courier; };
  L.MILES.push({ id: 'obj12', grp: 'sector', name: 'Off the map', txt: 'Complete 12 field objectives.', val: objN, goal: 12, pay: { keys: 5, solar: 8, voidc: 8 } }, { id: 'sq60', grp: 'sector', name: 'Formation breaker', txt: 'Destroy 60 hostile squads.', val: () => F.d().sq, goal: 60, pay: { keys: 5, solar: 10, voidc: 10 } });

  F.sanitize = d => {
    const o = d.f22 && typeof d.f22 === 'object' ? d.f22 : {}, n = v => Math.max(0, Math.min(1e9, Math.floor(+v || 0)));
    d.f22 = { relay: n(o.relay), crawler: n(o.crawler), courier: n(o.courier), sq: n(o.sq) };
    const v = +d.settings.volMusic; d.settings.volMusic = Number.isFinite(v) && d.settings.volMusic !== null ? U.clamp(v, 0, 1) : 0.5; d.settings.atmos = d.settings.atmos !== false;
  };
})(window.LL);

// VECTOR WARFARE v1.8 Tier 2 — content: Sectors 07–09, per-sector hostile variants, a generic telegraph system for dodgeable
// attacks (G.tele18), three new raid-class bosses with readable patterns (MAULWERK, HALBERD, MOTHERLODE) that also serve as
// Sector 07–09 commanders and rotating Sanctum bosses, Raid Tier V, and the Dungeon overhaul (new rooms, Run Augments,
// Floor Conditions). Loads after v18.js. Rendering lives in js/render/draw18.js.
(function (LL) {
  const U = LL.U, G = LL.G, E = LL.Enemies, FX = LL.FX, M = LL.Meta, D = LL.Dungeon;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);
  const C = LL.C18 = {};
  const TAU = U.TAU;
  // Frost (v1.8): "remove field drones" = the Orbit Drone line (and its Tesla Pylon Grid evolution) leaves drafts and drops.
  // Existing blueprints keep working, like the retired Singularity Projector.
  if (LL.WEAPONS.orbit) LL.WEAPONS.orbit.retired = true;

  // =====================================================================================================
  // A. Sectors 07–09 (rec ≈ 3,800 × hp^0.8, same curve as 04–06). Sector 09 is the top map.
  // =====================================================================================================
  const W8 = o => Object.assign({ skitterer: 1, rammer: 1, hulk: 1, aegis: 1, sniper: 1, hopper: 1, medic: 1, stalker: 1, turret: 1, brood: 1, sapper: 1 }, o);
  LL.SECTORS.push(
    { id: 'shipbreak', name: 'Shipbreaker Gantry', num: '07', tier: 7, rec: 750000, hp: 700, dmg: 2.5, reward: 8, eliteChance: 0.24, unlock: 'blacksite', hazard: 'rail',
      floor: { base: '#101314', plate: [31, 34, 36], mark: '#4a4130', accent: '#e0a030' },
      weights: W8({ skitterer: 0.9, rammer: 1.5, hulk: 1.2, aegis: 1.3, sniper: 1.1, hopper: 0.8, medic: 0.9, stalker: 1, turret: 1.4, brood: 1.1, sapper: 1.2 }),
      bosses: ['maulwerk', 'valiant', 'halberd', 'maulwerk'], loot: { cores: [4, 5], gearMin: 4, mythic: 1, parts: 2 },
      desc: 'Hull-cutting gantries over a scrapped carrier. Cutter crews, plated rams and siege crawlers.', hazardName: 'Gantry Rails',
      hazardTxt: 'Mag-rail lanes still run under the gantry and shove everything on the deck sideways when they pulse.' },
    { id: 'deepbore', name: 'Deep-Bore Magma Tap', num: '08', tier: 8, rec: 1600000, hp: 1800, dmg: 2.9, reward: 10, eliteChance: 0.27, unlock: 'shipbreak', hazard: 'slag',
      floor: { base: '#160f0c', plate: [42, 29, 22], mark: '#6a3a1c', accent: '#ff8a2a' },
      weights: W8({ skitterer: 1.3, rammer: 1.2, hulk: 1.6, aegis: 1, sniper: 0.7, hopper: 1.6, medic: 1.1, stalker: 0.8, turret: 0.9, brood: 1.6, sapper: 1.4 }),
      bosses: ['motherlode', 'vulcan9', 'maulwerk', 'motherlode'], loot: { cores: [5, 6], gearMin: 4, mythic: 1, parts: 3 },
      desc: 'Bore shafts into a live magma pocket. Brood hives, shell presses and slag floods.', hazardName: 'Magma Surges',
      hazardTxt: 'Bore channels flood with magma after a telegraph, burning hostiles and the Operator.' },
    { id: 'zeropoint', name: 'Zero-Point Relay', num: '09', tier: 9, rec: 3400000, hp: 4600, dmg: 3.4, reward: 13, eliteChance: 0.3, unlock: 'deepbore', hazard: 'rift',
      floor: { base: '#0c0c0d', plate: [26, 26, 29], mark: '#56221f', accent: '#ff5a3a' },
      weights: W8({ skitterer: 0.9, rammer: 1, hulk: 1, aegis: 1.2, sniper: 1.4, hopper: 0.9, medic: 1.3, stalker: 2, turret: 1, brood: 1, sapper: 1 }),
      bosses: ['halberd', 'nullarch', 'motherlode', 'halberd'], loot: { cores: [6, 8], gearMin: 4, mythic: 1, parts: 3 },
      desc: 'The relay that feeds the Black-Site. Built for 3M+ SSS builds; the hardest map in the game.', hazardName: 'Relay Rifts',
      hazardTxt: 'Relay tears drop squads of double-affix Elites near you.' }
  );

  // =====================================================================================================
  // B. Hostile variants: one per sector, small tweaks on an existing chassis (stats, colour, a death or movement trait).
  // =====================================================================================================
  LL.VARIANTS = {
    foundry: { base: 'rammer', id: 'furnace_ram', name: 'Furnace Ram', color: '#ff7a3a', hp: 1.2, spd: 1, dmg: 1.1, share: 0.35, trait: 'deathBlast', desc: 'Leaves a telegraphed slag burst where it dies (70px, 0.8s).' },
    cryo: { base: 'hopper', id: 'rime_hopper', name: 'Rime Hopper', color: '#c8e0dc', hp: 1, spd: 1.25, dmg: 1, share: 0.4, trait: 'none', desc: '25% faster hops.' },
    reactor: { base: 'skitterer', id: 'cinder_tick', name: 'Cinder Tick', color: '#ff5a2a', hp: 0.9, spd: 1.1, dmg: 1, share: 0.3, trait: 'deathBlast', desc: 'Pops into a small telegraphed burst (55px, 0.7s) on death.' },
    drydock: { base: 'sniper', id: 'rail_marksman', name: 'Rail Marksman', color: '#f0c84a', hp: 1.3, spd: 1, dmg: 1.4, share: 0.45, trait: 'none', desc: 'Heavier rail round, sturdier frame.' },
    munitions: { base: 'hulk', id: 'shell_press', name: 'Shell Press', color: '#d08a3a', hp: 1.25, spd: 0.9, dmg: 1, share: 0.4, trait: 'deathMines', desc: 'Drops 3 armed mines when destroyed.' },
    blacksite: { base: 'stalker', id: 'null_stalker', name: 'Null Stalker', color: '#e8483a', hp: 1.1, spd: 1, dmg: 1.2, share: 0.45, trait: 'blink', desc: 'Blinks 180px toward you every 4s (marked by a 0.6s flare).' },
    shipbreak: { base: 'aegis', id: 'cutter_crew', name: 'Cutter Crew', color: '#e0a030', hp: 1.3, spd: 1.1, dmg: 1.2, share: 0.45, trait: 'deathLine', desc: 'Its torch fires a telegraphed cutting line toward you when it dies.' },
    deepbore: { base: 'brood', id: 'magma_hive', name: 'Magma Hive', color: '#ff8a2a', hp: 1.3, spd: 1, dmg: 1.1, share: 0.5, trait: 'deathBlast', desc: 'Releases its drones inside a telegraphed magma burst.' },
    zeropoint: { base: 'medic', id: 'relay_warden', name: 'Relay Warden', color: '#ff5a3a', hp: 1.6, spd: 1, dmg: 1.2, share: 0.5, trait: 'blink', desc: 'A field medic that blinks to stay with its squad.' }
  };
  const baseMake = E.make;
  E.make = (type, x, y) => {
    const e = baseMake(type, x, y), v = G.sector && LL.VARIANTS[G.sector.id];
    if (e && v && v.base === type && !e.boss && G.state === 'run' && Math.random() < v.share) {
      e.vr = v.id; e.vrt = v.trait; e.color = v.color; e.hp *= v.hp; e.max *= v.hp; e.spd *= v.spd; e.dmg *= v.dmg; e.vname = v.name; e.blinkT = U.rand(2, 4);
    }
    return e;
  };
  const baseDeath = E.onDeath;
  E.onDeath = e => {
    baseDeath(e);
    if (!e.vrt || G.state !== 'run') return;
    if (e.vrt === 'deathBlast') E.groundBlast(e.x, e.y, e.type === 'skitterer' ? 55 : 70, e.type === 'skitterer' ? 0.7 : 0.8, e.dmg);
    else if (e.vrt === 'deathMines') for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.random(); G.mines.push({ x: e.x + Math.cos(a) * 50, y: e.y + Math.sin(a) * 50, arm: 0.9, life: 7, trig: -1, dmg: e.dmg, src: G.nameOf(e) }); }
    else if (e.vrt === 'deathLine' && G.player) C.tele({ k: 'line', x: e.x, y: e.y, a: Math.atan2(G.player.y - e.y, G.player.x - e.x), len: 700, w: 26, T: 0.9, dmg: e.dmg * 1.2, col: '#e0a030' });
  };
  const baseUpd = E.update;
  E.update = dt => {
    baseUpd(dt);
    const P = G.player; if (!P) return;
    for (const e of G.enemies) {
      if (e.dead || e.vrt !== 'blink') continue;
      if (e.blinkF > 0) { e.blinkF -= dt; if (e.blinkF <= 0) { const a = Math.atan2(P.y - e.y, P.x - e.x); FX.ring(e.x, e.y, e.color, e.r, e.r * 2, 0.25, 3); e.x = U.clamp(e.x + Math.cos(a) * 180, G.B.x0 + 40, G.B.x1 - 40); e.y = U.clamp(e.y + Math.sin(a) * 180, G.B.y0 + 40, G.B.y1 - 40); FX.ring(e.x, e.y, e.color, 4, e.r * 2.4, 0.3, 3); play('blink'); } continue; }
      if ((e.blinkT -= dt) <= 0) { e.blinkT = 4; e.blinkF = 0.6; }
    }
  };

  // =====================================================================================================
  // C. Telegraphs (G.tele18): every new boss attack is one of these, drawn with a warning fill that grows to the edge.
  //   line {x,y,a,len,w} · circle {x,y,r} · ring {x,y,r0,r1} (donut) · cone {x,y,a,arc,len} · wave {x,y,r,spd,w,gaps:[[a,half]]}
  //   · missile {x,y,a,spd,turn,life}. Each fires once after T seconds (wave / missile move and hit on contact).
  // =====================================================================================================
  LL.LIST_CAPS.tele18 = 90;
  C.tele = o => { if (!G.tele18) G.tele18 = []; if (G.tele18.length >= 90) return null; const t = Object.assign({ t: 0, T: 1, dur: 0.18, fired: false, col: '#ff5a3a', src: G.nameOf(o.owner || E.actor) }, o); G.tele18.push(t); if (t.dmg !== 0 && G.state === 'run') play('tele'); return t; };
  const segD2 = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = U.clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1); return U.dist2(px, py, x1 + dx * t, y1 + dy * t); };
  C.inside = (t, P) => {
    const pr = P.r * 0.7;
    if (t.k === 'line') return segD2(P.x, P.y, t.x, t.y, t.x + Math.cos(t.a) * t.len, t.y + Math.sin(t.a) * t.len) < (t.w / 2 + pr) ** 2;
    if (t.k === 'circle') return U.dist2(P.x, P.y, t.x, t.y) < (t.r + pr) ** 2;
    if (t.k === 'ring') { const d = U.dist(P.x, P.y, t.x, t.y); return d > t.r0 - pr && d < t.r1 + pr; }
    if (t.k === 'cone') { const d = U.dist(P.x, P.y, t.x, t.y); return d < t.len + pr && Math.abs(U.angDiff(t.a, Math.atan2(P.y - t.y, P.x - t.x))) < t.arc / 2; }
    if (t.k === 'wave') {
      const d = U.dist(P.x, P.y, t.x, t.y); if (Math.abs(d - t.r) > t.w / 2 + pr) return false;
      const a = Math.atan2(P.y - t.y, P.x - t.x); return !(t.gaps || []).some(([g, h]) => Math.abs(U.angDiff(g, a)) < h);
    }
    if (t.k === 'missile') return U.dist2(P.x, P.y, t.x, t.y) < (14 + pr) ** 2;
    return false;
  };
  C.update = dt => {
    const L = G.tele18; if (!L || !L.length) return;
    const P = G.player;
    for (let i = L.length - 1; i >= 0; i--) {
      const t = L[i]; t.t += dt;
      if (t.owner && t.owner.dead && t.t < t.T) { L.splice(i, 1); continue; } // a dead caster's pending telegraphs are cancelled
      if (t.k === 'wave') {
        if (t.t < t.T) continue;
        t.r += t.spd * dt;
        if (!t.hit && P && C.inside(t, P)) { t.hit = true; G.hitBy('wave', t.src); G.damagePlayer(t.dmg, t.x, t.y, t.deb || null); }
        if (t.r > (t.max || 1500)) L.splice(i, 1);
        continue;
      }
      if (t.k === 'missile') {
        if (t.t < t.T) continue;
        if (P) { const want = Math.atan2(P.y - t.y, P.x - t.x); t.a += U.clamp(U.angDiff(t.a, want), -t.turn * dt, t.turn * dt); }
        t.x += Math.cos(t.a) * t.spd * dt; t.y += Math.sin(t.a) * t.spd * dt; t.life -= dt;
        if (Math.random() < dt * 30) FX.add({ x: t.x, y: t.y, vx: -Math.cos(t.a) * 60, vy: -Math.sin(t.a) * 60, life: 0.35, max: 0.35, size: 3, color: '#ffb04a', drag: 2, kind: 'streak' });
        const out = t.x < G.B.x0 || t.y < G.B.y0 || t.x > G.B.x1 || t.y > G.B.y1;
        if (P && C.inside(t, P)) { G.hitBy('missile', t.src); G.damagePlayer(t.dmg, t.x, t.y, ['corroded', 2]); FX.explosion(t.x, t.y, 50, '#ffb04a'); L.splice(i, 1); continue; }
        if (t.life <= 0 || out) { FX.explosion(t.x, t.y, 40, '#ffb04a'); L.splice(i, 1); }
        continue;
      }
      if (!t.fired && t.t >= t.T) {
        t.fired = true;
        if (P && C.inside(t, P)) { G.hitBy('strike', t.src); G.damagePlayer(t.dmg, t.x, t.y, t.deb || null); }
        if (t.k === 'circle') FX.explosion(t.x, t.y, t.r, t.col, t.r > 110);
        else if (t.k === 'line') { const x2 = t.x + Math.cos(t.a) * t.len, y2 = t.y + Math.sin(t.a) * t.len; for (let k = 0; k <= 6; k++) FX.burst(U.lerp(t.x, x2, k / 6), U.lerp(t.y, y2, k / 6), t.col, 4, 0.8); }
        else FX.ring(t.x, t.y, t.col, t.r0 || 10, t.r1 || t.len || 200, 0.35, 6);
        G.shake(t.big ? 8 : 4); play(t.snd || 'explosion');
      }
      if (t.t >= t.T + t.dur) L.splice(i, 1);
    }
  };
  const baseNew = G.newRun;
  G.newRun = () => { G.tele18 = []; baseNew(); };
  if (D) { const baseEnter = D.enter; D.enter = (...a) => { if (G.tele18) G.tele18.length = 0; return baseEnter(...a); }; }

  // =====================================================================================================
  // D. New bosses (raid-class; also Sector 07–09 commanders and rotating Sanctum bosses). Every attack is a telegraph with
  // a fixed shape and timing you can read before it lands; rotating beams show their sweep wedge and direction.
  // =====================================================================================================
  LL.BOSSES.push(
    { id: 'maulwerk', name: 'SIEGE CRAWLER "MAULWERK"', hp: 12000, r: 96, spd: 28, dmg: 34, color: '#d9a227', raidClass: true,
      desc: 'Tracked siege platform. Hammer slams along marked lanes, quake rings with marked gaps, and a mortar carpet that always leaves three safe cells. Phase II: lane charges.' },
    { id: 'halberd', name: 'ORBITAL LANCE "HALBERD"', hp: 11000, r: 72, spd: 46, dmg: 36, color: '#e8483a', raidClass: true,
      desc: 'Fire-control spire. Lance shots lock their line 0.4s before firing, sweep beams paint their whole arc and direction first, cross strikes centre on you. Phase II: orbital drops along your heading.' },
    { id: 'motherlode', name: 'HIVE TENDER "MOTHERLODE"', hp: 12500, r: 88, spd: 34, dmg: 30, color: '#c9a24a', raidClass: true,
      desc: 'Drone carrier. Brood launches, slow-turning seeker missiles you can outrun or dash through, and a nova that marks its edge. Phase II: bullet walls with one gap.' }
  );
  E.ACTS.maulwerk = []; E.ACTS2.maulwerk = []; E.ACTS.halberd = []; E.ACTS2.halberd = []; E.ACTS.motherlode = []; E.ACTS2.motherlode = []; // custom AI, kept for code that indexes the pools
  const cad = e => (e.phase === 2 ? 0.8 : 1) * (e.cadence || 1) * (e.enraged ? LL.RAID.enrageCadence : 1);
  const phaseCheck = e => {
    if (e.phase === 1 && e.hp <= e.max * 0.5 + 1) {
      e.phase = 2; e.cool = 1.2; e.guardT = Math.max(e.guardT || 0, G.time + 1.2);
      FX.ring(e.x, e.y, e.color, e.r, 320, 0.6, 8); G.shake(10); play('siren');
      if (!e.lieutenant) LL.UI.banner(e.name.split('"')[1] ? e.name.split('"')[1] + ' — PHASE II' : 'PHASE II', 1.4);
      if (G.tele18) G.tele18.length = 0;
    }
  };
  const hold = (e, dt, d, dx, dy, near, far) => {
    const want = d > far ? 1 : d < near ? -0.6 : 0.1;
    e.x = U.clamp(e.x + dx / d * want * e.spd * dt, G.B.x0 + e.r, G.B.x1 - e.r); e.y = U.clamp(e.y + dy / d * want * e.spd * dt, G.B.y0 + e.r, G.B.y1 - e.r);
    e.ang += U.clamp(U.angDiff(e.ang, Math.atan2(dy, dx)), -1.4 * dt, 1.4 * dt);
  };
  const pick = (e, list) => { const pool = list.filter(([k]) => k !== e.lastAct); const k = U.weighted(pool.length ? pool : list); e.lastAct = k; return k; };

  C.AI = {
    maulwerk(e, dt, d, dx, dy) {
      const P = G.player; phaseCheck(e);
      if (e.act === 'charge') { // Phase II lane charge: travels the marked lane only
        e.actT += dt;
        if (e.actT > 1.0 && e.actT < 1.55) { e.state = 'lunge'; e.x = U.clamp(e.x + Math.cos(e.cA) * 900 * dt, G.B.x0 + e.r, G.B.x1 - e.r); e.y = U.clamp(e.y + Math.sin(e.cA) * 900 * dt, G.B.y0 + e.r, G.B.y1 - e.r); if (U.dist2(e.x, e.y, P.x, P.y) < (e.r + P.r) ** 2 && !e.cHit) { e.cHit = true; G.hitBy('charge', e); G.damagePlayer(e.dmg * 1.4, e.x, e.y, ['corroded', 3]); } }
        else if (e.actT >= 1.55) { e.act = null; e.state = 'chase'; e.cool = 1.4 * cad(e); }
        return;
      }
      hold(e, dt, d, dx, dy, 240, 420);
      e.cool -= dt; if (e.cool > 0) return;
      const k = pick(e, [['hammer', 1.2], ['quake', 1], ['carpet', 0.9]].concat(e.phase === 2 ? [['charge', 1]] : []));
      if (k === 'hammer') { // three lane slams aimed where you stand when each lane is drawn
        for (let i = 0; i < 3; i++) setTimeoutGame(i * 0.45, () => { if (e.dead) return; const a = Math.atan2(P.y - e.y, P.x - e.x); C.tele({ k: 'line', x: e.x, y: e.y, a, len: 1100, w: 64, T: 0.95, dmg: e.dmg * 1.1, owner: e, col: '#ffb04a', big: true, deb: ['corroded', 3] }); play('charge'); });
        e.cool = 2.6 * cad(e);
      } else if (k === 'quake') { // two expanding rings, each with two marked 26° gaps
        for (let i = 0; i < 2; i++) { const g0 = Math.random() * TAU; C.tele({ k: 'wave', x: e.x, y: e.y, r: e.r, spd: 360, w: 46, T: 0.8 + i * 0.9, dmg: e.dmg, owner: e, col: '#ffb04a', gaps: [[g0, 0.23], [g0 + Math.PI, 0.23]], max: 1500 }); }
        play('siren'); e.cool = 3.0 * cad(e);
      } else if (k === 'carpet') { // 5×5 grid of 200px cells around you; three marked cells stay safe
        const cells = []; for (let gx = -2; gx <= 2; gx++) for (let gy = -2; gy <= 2; gy++) cells.push([P.x + gx * 200, P.y + gy * 200]);
        const safe = new Set(U.shuffle(cells.map((_, i) => i).filter(i => i !== 12)).slice(0, 3));
        cells.forEach(([x, y], i) => { if (safe.has(i)) C.tele({ k: 'circle', x, y, r: 92, T: 1.5, dmg: 0, owner: e, col: '#9fe06b', safe: true }); else C.tele({ k: 'circle', x, y, r: 104, T: 1.5, dmg: e.dmg * 1.2, owner: e, col: '#ff6a3a' }); });
        play('charge'); LL.UI.banner('MORTAR CARPET — FIND A SAFE CELL', 1.2); e.cool = 3.0 * cad(e);
      } else { // charge: lane telegraph, then a lunge along exactly that lane
        e.act = 'charge'; e.actT = 0; e.cHit = false; e.cA = Math.atan2(P.y - e.y, P.x - e.x); e.state = 'aim';
        C.tele({ k: 'line', x: e.x, y: e.y, a: e.cA, len: 520, w: e.r * 2, T: 1.0, dmg: 0, owner: e, col: '#ffb04a' }); play('charge');
      }
    },
    halberd(e, dt, d, dx, dy) {
      const P = G.player; phaseCheck(e);
      hold(e, dt, d, dx, dy, 320, 520);
      if (e.lockT > 0) { e.lockT -= dt; if (e.lockT > 0.4 && e.lance) e.lance.a = Math.atan2(P.y - e.y, P.x - e.x); if (e.lance) { e.lance.x = e.x; e.lance.y = e.y; } } // tracks you until 0.4s before firing, then locks
      e.cool -= dt; if (e.cool > 0) return;
      const k = pick(e, [['lance', 1.3], ['sweep', 1], ['cross', 1]].concat(e.phase === 2 ? [['orbital', 1.2]] : []));
      if (k === 'lance') {
        e.lance = C.tele({ k: 'line', x: e.x, y: e.y, a: Math.atan2(P.y - e.y, P.x - e.x), len: 1700, w: 54, T: 1.3, dmg: e.dmg * 1.5, owner: e, col: '#ff4d3a', big: true, snd: 'raillance', deb: ['jammed', 2] });
        e.lockT = 1.3; e.cool = 2.0 * cad(e); play('lock');
      } else if (k === 'sweep') { // beam sweeps a 120° wedge; the wedge and direction are painted for 1.2s first
        const dir = Math.random() < 0.5 ? -1 : 1, base = Math.atan2(P.y - e.y, P.x - e.x) - dir * Math.PI / 3, arc = TAU / 3, dur = 2.2;
        G.beams.push({ boss: e, ang: base, spin: dir * arc / dur, len: 1300, w: 20, t: 0, T: 1.2, dur, dmg: e.dmg * 0.9, sweep: arc, dir });
        play('charge'); e.cool = 3.8 * cad(e);
      } else if (k === 'cross') { // + then × centred on you, 0.5s apart
        for (let j = 0; j < 2; j++) setTimeoutGame(j * 0.5, () => { if (e.dead) return; for (let i = 0; i < 4; i++) { const a = (j ? Math.PI / 4 : 0) + i * Math.PI / 2; C.tele({ k: 'line', x: P.x, y: P.y, a, len: 900, w: 46, T: 1.05, dmg: e.dmg, owner: e, col: '#ff4d3a' }); } play('charge'); });
        e.cool = 2.6 * cad(e);
      } else { // orbital drops along your heading
        const hx = P.vx || Math.cos(P.face || 0) * 200, hy = P.vy || Math.sin(P.face || 0) * 200, h = Math.hypot(hx, hy) || 1;
        for (let i = 0; i < 6; i++) C.tele({ k: 'circle', x: U.clamp(P.x + hx / h * i * 150, G.B.x0 + 60, G.B.x1 - 60), y: U.clamp(P.y + hy / h * i * 150, G.B.y0 + 60, G.B.y1 - 60), r: 115, T: 1.1 + i * 0.18, dmg: e.dmg * 1.2, owner: e, col: '#ff4d3a', big: true });
        play('siren'); e.cool = 2.8 * cad(e);
      }
    },
    motherlode(e, dt, d, dx, dy) {
      const P = G.player; phaseCheck(e);
      hold(e, dt, d, dx, dy, 300, 480);
      e.cool -= dt; if (e.cool > 0) return;
      const k = pick(e, [['brood', 0.8], ['missiles', 1.2], ['nova', 1]].concat(e.phase === 2 ? [['walls', 1.2]] : []));
      if (k === 'brood') {
        const n = G.enemies.filter(o => o.type === 'microdrone' && !o.dead).length;
        if (n < 30) { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; const m = E.spawnAt('microdrone', e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r); m.noLoot = true; } for (let i = 0; i < 2; i++) E.spawnAt('rammer', e.x + U.rand(-80, 80), e.y + U.rand(-80, 80)); }
        FX.ring(e.x, e.y, e.color, e.r, e.r * 2.4, 0.4, 4); play('swarm'); e.cool = 2.2 * cad(e);
      } else if (k === 'missiles') { // seekers turn at 1.5 rad/s: a hard turn or a dash shakes them
        const n = e.phase === 2 ? 8 : 6;
        for (let i = 0; i < n; i++) C.tele({ k: 'missile', x: e.x, y: e.y, a: Math.atan2(P.y - e.y, P.x - e.x) + (i - (n - 1) / 2) * 0.35, spd: 250, turn: 1.5, life: 5.5, T: 0.5 + i * 0.12, dmg: e.dmg * 0.9, owner: e, col: '#ffb04a' });
        play('lock'); e.cool = 3.0 * cad(e);
      } else if (k === 'nova') { // full-power nova around the hull; the edge is marked, step outside it
        C.tele({ k: 'circle', x: e.x, y: e.y, r: 430, T: 1.6, dmg: e.dmg * 1.8, owner: e, col: '#c9a24a', big: true, snd: 'collapse' });
        play('charge'); LL.UI.banner('NOVA — CLEAR THE RING', 1.0); e.cool = 2.8 * cad(e);
      } else { // two bullet walls rolling toward you, one 150px gap each
        for (let j = 0; j < 2; j++) setTimeoutGame(j * 0.9, () => {
          if (e.dead) return; const a = Math.atan2(P.y - e.y, P.x - e.x), nx = -Math.sin(a), ny = Math.cos(a), gap = U.rand(-300, 300);
          for (let s = -620; s <= 620; s += 34) { if (Math.abs(s - gap) < 75) continue; E.bullet(e.x + nx * s - Math.cos(a) * 40, e.y + ny * s - Math.sin(a) * 40, a, 230, e.dmg * 0.6, 9); }
          play('shell');
        });
        e.cool = 2.8 * cad(e);
      }
    }
  };
  // tiny game-time scheduler (pauses with the game, cleared each run)
  const timers = [];
  function setTimeoutGame(s, fn) { timers.push({ t: s, fn }); }
  const baseUpd2 = G.update;
  G.update = dt => { baseUpd2(dt); if (G.state !== 'run') return; C.update(dt); for (let i = timers.length - 1; i >= 0; i--) { const q = timers[i]; if ((q.t -= dt) <= 0) { timers.splice(i, 1); q.fn(); } } };
  const baseNew2 = G.newRun; G.newRun = () => { timers.length = 0; baseNew2(); };

  const applyAI = e => { if (e && C.AI[e.bossId]) { e.ai = C.AI[e.bossId]; e.cool = 1.6; e.act = null; e.ang = 0; } };
  const baseBoss = E.spawnBoss;
  E.spawnBoss = () => { baseBoss(); applyAI(G.boss); };
  const baseLt = E.spawnLieutenant;
  E.spawnLieutenant = () => { baseLt(); const e = G.lts[G.lts.length - 1]; if (e && e.lieutenant) applyAI(e); };

  // ---------------- Raid roster + Raid Tier V ----------------
  LL.RAID_TIERS.push({ id: 4, name: 'Tier V — Blackout', hp: 32, dmg: 2.6, enrage: 190, reward: 11, rec: 6500, minRarity: 4 });
  LL.V13.raidAdapt.low.push(0.42); LL.V13.raidAdapt.high.push(0.55); // tier V row for the v1.6 raid adapt table
  C.RAID_ROSTER = ['crucible', 'maulwerk', 'halberd', 'motherlode'];
  C.raidBossFor = () => C.RAID_ROSTER[((LL.Meta.raidTier().id || 0) + (G.v18 ? G.v18.cycle : 0)) % C.RAID_ROSTER.length];
  const baseRaid = E.spawnRaidBoss;
  E.spawnRaidBoss = () => {
    baseRaid();
    const e = G.boss, id = C.raidBossFor(); if (!e || !e.raid || id === 'crucible') return;
    const def = LL.BOSSES.find(b => b.id === id), cru = LL.BOSSES.find(b => b.id === 'crucible'), f = def.hp * 5 / cru.hp; // raid-class bosses: 5× their commander Hull ≈ the Crucible
    Object.assign(e, { bossId: id, name: def.name, r: def.r * 1.15, color: def.color, spd: def.spd, hp: e.hp * f, max: e.max * f });
    applyAI(e);
    LL.UI.banner('RAID — ' + def.name, 2.2);
  };

  // =====================================================================================================
  // E. Dungeon overhaul: new rooms (Requisition Cache, Elite Den, Black Market), Run Augments (roguelike, run-only,
  // stackable), Floor Conditions (one per floor, trade-off), rotating Sanctum bosses (Architect → MAULWERK → HALBERD → MOTHERLODE).
  // =====================================================================================================
  LL.AUGMENTS = {
    hardcell: { name: 'Hardened Cells', tag: 'Hull', max: 3, desc: '+15% Max Hull per stack.', st: (s, n) => { s.maxHp *= 1 + 0.15 * n; } },
    chainfeed: { name: 'Chain Feed', tag: 'Fire rate', max: 3, desc: '+12% fire rate per stack.', st: (s, n) => { s.rate *= 1 + 0.12 * n; } },
    hotload: { name: 'Hot-Loaded Rounds', tag: 'Damage', max: 3, desc: '+15% damage per stack.', st: (s, n) => { s.dmg *= 1 + 0.15 * n; } },
    keeneye: { name: 'Keen-Eye Optics', tag: 'Crit', max: 3, desc: '+6% crit chance and +20% crit damage per stack.', st: (s, n) => { s.crit += 0.06 * n; s.critMul += 0.2 * n; } },
    plating: { name: 'Field Plating', tag: 'Armor', max: 2, desc: '+6% damage reduction per stack.', st: (s, n) => { s.armor = Math.min(0.8, s.armor + 0.06 * n); } },
    breacher: { name: 'Breaching Charge', tag: 'Dash', max: 2, desc: 'Dashing detonates a 160px charge for 250% ATK per stack.', dash: n => { const P = G.player; G.blast(P.x, P.y, 160 * G.stats.area, 2.5 * n * 20 * G.stats.dmg, '#ffb04a', true); } },
    bloodfeed: { name: 'Salvage Drip', tag: 'Sustain', max: 2, desc: 'Every kill restores 0.4% Max Hull per stack.', kill: n => G.heal(G.player.maxHp * 0.004 * n) },
    overpressure: { name: 'Overpressure', tag: 'Area', max: 2, desc: '+15% area and explosion damage per stack.', st: (s, n) => { s.area *= 1 + 0.15 * n; } },
    executioner: { name: 'Finisher Protocol', tag: 'Execute', max: 1, desc: 'Hits on non-commanders below 12% Hull execute them.', hit: (e, n) => !e.boss && e.hp < e.max * 0.12 },
    aegisfield: { name: 'Bulkhead Field', tag: 'Shield', max: 2, desc: 'Entering a room grants a shield worth 15% Max Hull per stack.', room: n => { const P = G.player; P.shield = Math.max(P.shield, P.maxHp * 0.15 * n); } },
    scrapper: { name: 'Scrapper\'s Cut', tag: 'Loot', max: 3, desc: '+20% run Scrap and +10% loot multiplier per stack (applied once).', once: n => { G.run.mult *= 1.1; } },
    overclock: { name: 'Overclocked Servos', tag: 'Speed', max: 2, desc: '+10% move speed, −15% dash cooldown per stack.', st: (s, n) => { s.speed *= 1 + 0.1 * n; s.dashCd *= Math.pow(0.85, n); } }
  };
  C.aug = () => (G.dg && G.dg.aug) || {};
  C.augN = k => C.aug()[k] || 0;
  const baseRecalc = G.recalc;
  G.recalc = initial => {
    baseRecalc(initial);
    if (!G.dg || !G.dg.aug || !G.stats) return;
    const prevMax = G.stats.maxHp;
    for (const [k, n] of Object.entries(G.dg.aug)) { const a = LL.AUGMENTS[k]; if (a && a.st && n) a.st(G.stats, n); }
    if (G.player && G.stats.maxHp !== prevMax) { G.player.maxHp = G.stats.maxHp; G.player.hp = Math.min(G.player.hp, G.player.maxHp); }
  };
  C.addAug = k => {
    const dg = G.dg, a = LL.AUGMENTS[k]; if (!dg || !a) return;
    dg.aug = dg.aug || {}; dg.aug[k] = Math.min(a.max, (dg.aug[k] || 0) + 1);
    if (a.once) a.once(dg.aug[k]);
    const prev = G.player.maxHp; G.recalc(); if (G.player.maxHp > prev) G.player.hp += G.player.maxHp - prev;
    LL.UI.toast('Augment: ' + a.name + (dg.aug[k] > 1 ? ' ×' + dg.aug[k] : '')); play('perk');
  };
  C.augOffer = n => { const ks = Object.keys(LL.AUGMENTS).filter(k => C.augN(k) < LL.AUGMENTS[k].max); return U.shuffle(ks).slice(0, n || 3); };
  const L = LL.Loadout;
  const baseDash = L.onDash; L.onDash = (...a) => { baseDash(...a); const n = C.augN('breacher'); if (n && G.dg) LL.AUGMENTS.breacher.dash(n); };
  const baseKill = L.onKill; L.onKill = (e, ...a) => { baseKill(e, ...a); const n = C.augN('bloodfeed'); if (n && G.dg && G.player) LL.AUGMENTS.bloodfeed.kill(n); };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => { if (G.dg && C.augN('executioner') && e && !e.dead && !e.boss && e.hp - dmg < e.max * 0.12 && e.hp > 0) dmg = Math.max(dmg, e.hp + 1); if (G.dg && C.augN('overpressure') && o.blast) dmg *= 1 + 0.15 * C.augN('overpressure'); return baseHurt(e, dmg, o); };

  // Floor Conditions: one per floor from depth II, each with a cost and a payout
  LL.FLOOR_CONDS = {
    volatile: { name: 'Volatile Atmosphere', desc: 'Hostiles burst on death (telegraphed, 60px). Loot ×1.25.', loot: 1.25 },
    bulkheads: { name: 'Reinforced Bulkheads', desc: 'Hostiles +30% Hull. Every cleared room offers an extra Augment pick.', hp: 1.3 },
    lowlight: { name: 'Emergency Lighting', desc: 'Hostiles +15% speed. Scrap ×1.4.', spd: 1.15, scrap: 1.4 },
    rations: { name: 'Short Rations', desc: 'Healing −40%. Vault and Cache rooms pay double.', heal: 0.6, vault: 2 },
    elitecell: { name: 'Elite Cell', desc: '+15% elite chance. Elites drop Talismans more often.', elite: 0.15 },
    calm: { name: 'Quiet Deck', desc: 'No condition. Breathe.', none: true }
  };
  C.cond = () => (G.dg && G.dg.cond && LL.FLOOR_CONDS[G.dg.cond]) || null;
  if (D) {
    D.TYPES.cache = { n: 'Requisition Cache', c: '#f2c14e', i: 'R' };
    D.TYPES.elite = { n: 'Elite Den', c: '#ff5a3a', i: 'E' };
    D.TYPES.market = { n: 'Black Market', c: '#9fd0a0', i: 'M' };
    const baseBuild = D.build;
    D.build = depth => {
      const rooms = baseBuild(depth), pool = rooms.filter(r => r.type === 'combat');
      U.shuffle(pool);
      const add = ['cache', 'elite'].concat(depth >= 2 ? ['market'] : []).concat(depth >= 3 ? ['cache'] : []);
      for (const t of add) { const r = pool.shift(); if (r) r.type = t; }
      return rooms;
    };
    const baseStart = D.start;
    D.start = depth => {
      const keep = G.dg && G.dg.aug ? G.dg.aug : {};
      baseStart(depth);
      G.dg.aug = keep; // augments carry down the floors
      G.dg.cond = depth >= 2 ? U.pick(Object.keys(LL.FLOOR_CONDS)) : 'calm';
      const c = C.cond();
      if (c && !c.none) { LL.UI.banner('FLOOR CONDITION — ' + c.name.toUpperCase(), 2.0); LL.UI.toast(c.name + ': ' + c.desc); if (c.loot) G.run.mult *= c.loot; }
      G.recalc();
    };
    const baseRescale = D.rescale;
    D.rescale = () => { baseRescale(); const c = C.cond(); if (c && c.hp) G.dg.hpMul *= c.hp; };
    const baseHeal = G.heal;
    G.heal = n => baseHeal(G.dg && C.cond() && C.cond().heal ? n * C.cond().heal : n);
    const baseMake2 = E.make;
    E.make = (type, x, y) => {
      const e = baseMake2(type, x, y), c = G.dg && C.cond();
      if (e && c && !e.boss) { if (c.spd) e.spd *= c.spd; if (c.elite && Math.random() < c.elite && !e.elite) { e.elite = true; e.hp = e.max = e.max * 2.6; e.r *= 1.25; e.dmg *= 1.3; e.heavy = true; } if (c.loot === 1.25) e.vrt = e.vrt || 'deathPop'; }
      return e;
    };
    const baseDeath2 = E.onDeath;
    E.onDeath = e => { baseDeath2(e); if (e.vrt === 'deathPop' && G.dg) E.groundBlast(e.x, e.y, 60, 0.75, e.dmg * 0.8); if (G.dg && e.elite && C.cond() && C.cond().elite && Math.random() < 0.12) G.drops.push({ type: 'gear', x: e.x, y: e.y, item: L.makeCharm(LL.Gear.rollRarity(G.run.mult, 2)), mag: true }); };
    const baseClear = D.clearRoom;
    D.clearRoom = () => {
      const r = D.room(), c = C.cond();
      baseClear();
      const vm = c && c.vault ? c.vault : 1;
      if (c && c.scrap) G.run.scrap += Math.round((10 + G.dg.depth * 6) * G.dg.rew * (c.scrap - 1));
      if (r.type === 'cache') C.openPick('cache', vm);
      else if (r.type === 'elite') { for (let i = 0; i < vm; i++) G.drops.push({ type: 'gear', x: G.player.x, y: G.player.y, mag: true, item: LL.Gear.make(LL.Gear.rollRarity(G.run.mult * 2, 3)) }); C.openPick('elite', 1); }
      else if (r.type === 'market') C.openPick('market', 1);
      else if (c && c.hp && r.type === 'combat') C.openPick('bulkheads', 1);
    };
    // Elite Den: one big wave of forced double-affix elites; Cache / Market rooms are quiet
    const baseEnter2 = D.enter;
    D.enter = (id, from) => {
      const r0 = G.dg.rooms[id], quiet = r0 && !r0.cleared && (r0.type === 'cache' || r0.type === 'market');
      if (quiet) r0.cleared = true; // quiet rooms open without sealing the doors
      baseEnter2(id, from);
      const r = D.room(), n = C.augN('aegisfield');
      if (n) LL.AUGMENTS.aegisfield.room(n);
      if (quiet) { G.dg.cleared++; LL.UI.banner(D.TYPES[r.type].n.toUpperCase(), 1.2); C.openPick(r.type, C.cond() && C.cond().vault ? C.cond().vault : 1); }
      else if (r.type === 'elite' && !r.cleared) { r.eliteDen = true; LL.UI.banner('ELITE DEN — DOUBLE-AFFIX ELITES', 1.6); }
    };
    const baseSpawnAt = E.spawnAt;
    E.spawnAt = (type, x, y) => { const e = baseSpawnAt(type, x, y); const r = G.dg && G.mode === 'dungeon' && D.room(); if (e && r && r.eliteDen && !e.boss && e.dgr === undefined && !e.elite) { e.elite = true; e.hp = e.max = e.max * 2.6 * 1.2; e.r *= 1.25; e.dmg *= 1.3; e.heavy = true; if (LL.Affix) { LL.Affix.roll(e, true); } } return e; };

    // pick modal (reuses the 'shrine' game state so keys 1–3 and Escape work)
    C.openPick = (kind, mult) => {
      const dg = G.dg; if (!dg) return;
      const opts = kind === 'market' ? C.marketOpts() : C.augOffer(3).map(k => ({ aug: k }));
      if (!opts.length) return;
      dg.pick = { kind, opts, left: Math.max(1, mult || 1) };
      G.state = 'shrine'; LL.UI.showAugPick && LL.UI.showAugPick(); play('perk');
    };
    C.marketOpts = () => {
      const sc = G.run.scrap, dg = G.dg, base = Math.round((40 + 25 * dg.depth) * Math.max(1, dg.rew * 0.5));
      return [
        { id: 'repair', name: 'Field Repair', desc: 'Restore 60% Max Hull.', cost: Math.round(base * 0.6) },
        { id: 'aug', name: 'Contraband Augment', desc: 'Pick an Augment from a fresh offer of 3.', cost: base * 2 },
        { id: 'cache', name: 'Sealed Cache', desc: 'One Legendary+ item, 50% chance of a Talisman.', cost: base * 3 }
      ].map(o => Object.assign(o, { ok: sc >= o.cost }));
    };
    const basePick = D.shrinePick, baseLeave = D.shrineLeave;
    D.shrinePick = i => {
      const dg = G.dg, pk = dg && dg.pick; if (!pk) return basePick(i);
      const o = pk.opts[i]; if (!o) return;
      if (pk.kind === 'market') {
        if (!o.ok || G.run.scrap < o.cost) { play('deny'); return; }
        G.run.scrap -= o.cost;
        if (o.id === 'repair') G.player.hp = Math.min(G.player.maxHp, G.player.hp + G.player.maxHp * 0.6);
        else if (o.id === 'cache') { G.drops.push({ type: 'gear', x: G.player.x, y: G.player.y, mag: true, item: LL.Gear.make(LL.Gear.rollRarity(G.run.mult * 2, 3)) }); if (Math.random() < 0.5) G.drops.push({ type: 'gear', x: G.player.x, y: G.player.y, mag: true, item: L.makeCharm(LL.Gear.rollRarity(G.run.mult * 2, 2)) }); }
        else if (o.id === 'aug') { dg.pick = { kind: 'cache', opts: C.augOffer(3).map(k => ({ aug: k })), left: 1 }; play('perk'); LL.UI.showAugPick(); return; }
        play('extract'); pk.opts = C.marketOpts(); LL.UI.showAugPick(); return;
      }
      C.addAug(o.aug);
      pk.left--;
      if (pk.left > 0) { pk.opts = C.augOffer(3).map(k => ({ aug: k })); if (pk.opts.length) { LL.UI.showAugPick(); return; } }
      dg.pick = null; G.state = 'run'; LL.UI.clear();
    };
    D.shrineLeave = () => { if (G.dg && G.dg.pick) { G.dg.pick = null; G.state = 'run'; LL.UI.clear(); return; } baseLeave(); };

    // Sanctum rotation: depth I Architect, then MAULWERK / HALBERD / MOTHERLODE, then repeat
    C.SANCTUM = ['architect', 'maulwerk', 'halberd', 'motherlode'];
    const baseDS = D.spawnBoss;
    D.spawnBoss = () => {
      baseDS();
      const e = G.boss, id = C.SANCTUM[(G.dg.depth - 1) % C.SANCTUM.length]; if (!e || id === 'architect') return;
      const def = LL.BOSSES.find(b => b.id === id);
      Object.assign(e, { bossId: id, name: def.name, color: def.color, r: def.r, spd: def.spd, vent: 0, st: null });
      applyAI(e);
      LL.UI.banner('BOSS SANCTUM — ' + def.name, 2.2);
    };
  }
  // Eclipse Sentence %Max Hull strikes are exempt from the 5% commander per-hit cap (armor gates and the Phase I floor still hold)
  const baseGate = E.bossGate;
  E.bossGate = (e, dmg) => {
    if (!G.sentHit) return baseGate(e, dmg);
    const B = LL.BOSS_V12, c = B.hitCap; B.hitCap = Math.max(c, 0.22);
    try { return baseGate(e, dmg); } finally { B.hitCap = c; }
  };
  C.sanitize = () => {};
})(window.LL);

// LAST LIGHT v0.3 — enemy archetypes, spawning director, bosses, hostile projectiles
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G;
  const E = LL.Enemies = {};
  const play = (n, a) => LL.Audio.play(n, a);
  const nb = [];

  const scaleHp = () => LL.Meta.hpScale(G.wave, G.run.pushes) * G.diff.hp * (1 + (G.diff.grow || 0) * (G.wave - 1)) * (G.dg ? G.dg.hpMul : 1) * (G.sector && G.sector.tier && (G.mode === 'sector' || G.mode === 'swarm') ? G.sector.hp : 1); // v1.3: per-wave growth on Extreme/Cataclysmic · v1.4: Sector 04–06 hulls (Sector Ops / Swarm only)
  const scaleDmg = () => (1 + 0.07 * (G.wave - 1)) * (G.diff.dmg || 1) * (G.dg ? G.dg.dmgMul : 1) * ((G.sector && G.sector.dmg) || 1); // v1.4: endgame sectors hit harder

  // v2.0.6: who is attacking right now (set per unit in E.update and around E.onDeath) and a readable name for any hostile
  E.actor = null;
  G.nameOf = e => { if (!e) return null; if (typeof e === 'string') return e; if (e.attached && e.parent) return G.nameOf(e.parent); const n = e.name || e.vname || (LL.ENEMIES[e.type] || {}).name || 'Hostile'; return e.elite && !e.boss ? 'Elite ' + n : n; };
  const who = () => G.nameOf(E.actor);

  E.make = (type, x, y) => {
    const d = LL.ENEMIES[type], hp = d.hp * scaleHp();
    const e = { type, x, y, r: d.r, hp, max: hp, spd: d.spd * (1 + Math.min(0.35, G.wave * 0.015)) * G.diff.spd * (G.dg && G.dg.pacts.overclock ? 1.2 : 1), chillT: 0, frozenT: 0, stunT: 0, dmg: d.dmg * scaleDmg(), xp: d.xp, color: d.color, heavy: !!d.heavy,
      kbx: 0, kby: 0, flash: 0, dead: false, ang: 0, state: 'chase', t: U.rand(0.3, 1.2), burn: 0, burnT: 0, flank: U.rand(-0.9, 0.9), atk: U.rand(1, 3) };
    if (d.shield) { e.shield = e.shieldMax = d.shield * scaleHp(); e.shieldDown = 0; }
    G.enemies.push(e); return e;
  };
  E.spawnAt = (type, x, y) => E.make(type, U.clamp(x, G.B.x0 + 60, G.B.x1 - 60), U.clamp(y, G.B.y0 + 60, G.B.y1 - 60));
  E.edgePos = () => {
    const P = G.player, a = Math.random() * U.TAU, d = Math.hypot(G.viewW, G.viewH) / 2 + 60;
    return [U.clamp(P.x + Math.cos(a) * d, G.B.x0 + 50, G.B.x1 - 50), U.clamp(P.y + Math.sin(a) * d, G.B.y0 + 50, G.B.y1 - 50)];
  };
  E.spawnRing = (type, n, dist) => { for (let i = 0; i < n; i++) { const a = i / n * U.TAU; E.spawnAt(type, G.player.x + Math.cos(a) * dist, G.player.y + Math.sin(a) * dist); } };
  E.pickType = () => {
    const w = G.wave, sw = G.sector.weights;
    return U.weighted([['skitterer', 70 * sw.skitterer], ['rammer', (12 + w * 2) * sw.rammer], ['hulk', w >= 2 ? (6 + w * 1.5) * sw.hulk : 0], ['aegis', w >= 3 ? (5 + w * 1.5) * sw.aegis : 0],
      ['hopper', w >= 2 ? (6 + w) * sw.hopper : 0], ['sniper', w >= 3 ? (3 + w * 0.8) * sw.sniper : 0], ['medic', w >= 4 ? (2 + w * 0.5) * sw.medic : 0],
      ['stalker', w >= 3 ? (2 + w * 0.5) * sw.stalker : 0], ['turret', w >= 4 ? (1.5 + w * 0.3) * sw.turret : 0], ['brood', w >= 5 ? (1.5 + w * 0.3) * sw.brood : 0], ['sapper', w >= 3 ? (2 + w * 0.4) * sw.sapper : 0]]);
  };
  E.rollElite = e => { if (Math.random() < G.sector.eliteChance + (G.diff.elite || 0) + G.wave * 0.003) { e.elite = true; e.hp = e.max = e.max * 2.6; e.r *= 1.25; e.dmg *= 1.3; e.heavy = true; if (LL.Affix) LL.Affix.roll(e); } return e; };
  E.spawnWaveEnemy = () => {
    const w = G.wave, type = E.pickType();
    const [x, y] = E.edgePos();
    const elite = E.rollElite;
    if (type === 'skitterer') { const n = U.randi(3, 5); for (let i = 0; i < n; i++) elite(E.spawnAt(type, x + U.rand(-30, 30), y + U.rand(-30, 30))); }
    else elite(E.spawnAt(type, x, y));
  };
  // Swarm Mode: full wave placed on a ring around the Operator (clustered arcs), returns count spawned
  E.encircle = n => {
    const P = G.player, groups = Math.max(4, Math.round(n / 9)), base = Math.random() * U.TAU; let c = 0;
    while (c < n) {
      for (let g = 0; g < groups && c < n; g++) {
        const a = base + g / groups * U.TAU + U.rand(-0.12, 0.12), d = U.rand(560, 720), type = E.pickType();
        const k = type === 'skitterer' ? Math.min(n - c, U.randi(3, 5)) : 1;
        for (let i = 0; i < k; i++) { const e = E.rollElite(E.spawnAt(type, P.x + Math.cos(a) * d + U.rand(-40, 40), P.y + Math.sin(a) * d + U.rand(-40, 40))); e.wv = true; c++; }
      }
    }
    FX.ring(P.x, P.y, '#ff6a3d', 640, 560, 0.8, 4);
    return c;
  };
  E.groundBlast = (x, y, r, T, dmg) => { G.shells.push({ sx: x, sy: y, tx: U.clamp(x, G.B.x0 + 40, G.B.x1 - 40), ty: U.clamp(y, G.B.y0 + 40, G.B.y1 - 40), t: 0, T, r, dmg, ground: true, src: who() }); };
  E.makePylons = b => {
    for (const side of [-1, 1]) { const p = E.make('aegis', b.x, b.y); Object.assign(p, { type: 'pylon', parent: b, side, hp: b.max * 0.07, max: b.max * 0.07, r: 17, spd: 0, xp: 0, noLoot: true, attached: true, shield: 0, shieldMax: 0, color: '#d9a227', heavy: true }); }
    b.guarded = true;
  };
  E.broodRelease = (e, n) => { for (let i = 0; i < n; i++) { const a = i / n * U.TAU, m = E.spawnAt('microdrone', e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 30); m.dgr = e.dgr; m.wv = e.wv; } FX.ring(e.x, e.y, '#d9c08a', e.r, e.r * 2.4, 0.3, 3); play('swarm'); };
  E.onDeath = e => {
    if (e.type === 'brood') E.broodRelease(e, 4);
    if (e.affix) LL.Affix.onDeath(e);
    if (e.type === 'hopper') E.groundBlast(e.x, e.y, 85, 0.65, e.dmg);
    if (e.type === 'pylon' && e.parent && !e.parent.dead && !G.enemies.some(o => o !== e && o.type === 'pylon' && !o.dead && o.parent === e.parent)) { e.parent.guarded = false; LL.UI.banner('SHIELD PYLONS DOWN', 1.2); FX.ring(e.parent.x, e.parent.y, '#d9a227', e.parent.r, 260, 0.5, 6); }
  };

  // ---------- bosses ----------
  E.spawnBoss = () => {
    const idx = Math.floor(G.wave / 5) - 1, bid = G.sector.bosses[idx % G.sector.bosses.length], def = LL.BOSSES.find(b => b.id === bid) || LL.BOSSES[0];
    const apex = G.wave % LL.APEX.every === 0;
    const hp = def.hp * (1 + 0.9 * idx) * (1 + 0.3 * G.run.pushes) * G.diff.hp * G.sector.hp * (G.diff.boss || 1) * (apex ? LL.APEX.hpMul : 1) * 1.15; // v1.0: +15% for 6-weapon loadouts
    const P = G.player, a = Math.random() * U.TAU;
    const e = E.spawnAt('aegis', P.x + Math.cos(a) * 420, P.y + Math.sin(a) * 420);
    Object.assign(e, { type: 'boss', bossId: def.id, name: def.name, boss: true, heavy: true, r: def.r, hp, max: hp, spd: def.spd, dmg: def.dmg * scaleDmg(), color: def.color, shield: 0, shieldMax: 0, phase: 1, act: null, actT: 0, cool: 1.6, sub: 0, spin: 0 });
    if (apex) { Object.assign(e, { apex: true, name: 'APEX — ' + def.name, r: def.r * LL.APEX.rMul, cadence: LL.APEX.cadence, dmg: e.dmg * 1.25 }); }
    G.boss = e;
    if (def.id === 'juggernaut') E.makePylons(e);
    FX.ring(e.x, e.y, def.color, 10, 160, 0.7, 6); G.shake(10);
    LL.UI.bossBar(true);
  };
  // ---------- v0.3.3: mini-bosses, raid boss, lieutenants ----------
  const MINI_TYPES = { hulk: { mul: 24, name: 'HEAVY MORTAR HULK' }, aegis: { mul: 18, name: 'BULKHEAD BREAKER' }, rammer: { mul: 40, name: 'RAM-DOZER' } };
  E.spawnMini = () => {
    const type = U.pick(Object.keys(MINI_TYPES)), M = MINI_TYPES[type];
    const [x, y] = E.edgePos(), e = E.spawnAt(type, x, y);
    const hp = LL.ENEMIES[type].hp * scaleHp() * M.mul * (G.diff.boss || 1) * (1 + 0.25 * G.run.pushes);
    Object.assign(e, { mini: true, boss: true, elite: true, heavy: true, name: M.name, hp, max: hp, r: Math.max(26, LL.ENEMIES[type].r * 1.9), dmg: e.dmg * 1.6 * LL.MINI.dmgMul * 1.3,
      bossId: 'mini', phase: 1, act: null, actT: 0, cool: 2.2, sub: 0, spin: 0, spd: LL.ENEMIES[type].spd * 0.8 + 20, acts: LL.MINI.acts.map(a => [a, 1]), xp: 0 });
    if (e.shield) { e.shield = e.shieldMax = e.shieldMax * 6; }
    FX.ring(e.x, e.y, LL.PAL.rarity.legendary, 10, 120, 0.6, 5);
    LL.UI.banner('MINI-BOSS — ' + M.name, 1.6); play('miniCall');
  };
  E.spawnRaidBoss = () => {
    const def = LL.BOSSES.find(b => b.id === 'crucible'), T = LL.Meta.raidTier();
    const hp = def.hp * T.hp * G.diff.hp * G.sector.hp;
    const P = G.player, e = E.spawnAt('aegis', P.x + 520, P.y - 200);
    Object.assign(e, { type: 'boss', bossId: 'crucible', name: def.name, boss: true, raid: true, heavy: true, r: def.r, hp, max: hp, spd: def.spd, dmg: def.dmg * T.dmg * (G.diff.dmg || 1), color: def.color, shield: 0, shieldMax: 0, phase: 1, act: null, actT: 0, cool: 2.5, sub: 0, spin: 0 });
    G.boss = e; G.raid = { tier: T, t: T.enrage, enraged: false, ltNext: 0, ltKills: 0, boss: e, won: false, endT: 0 };
    FX.ring(e.x, e.y, def.color, 10, 260, 0.9, 8); G.shake(14);
    LL.UI.bossBar(true);
  };
  E.spawnLieutenant = () => {
    const b = G.boss, ids = G.sector.bosses, bid = ids[G.raid.ltNext % ids.length], def = LL.BOSSES.find(x => x.id === bid) || LL.BOSSES[0];
    const hp = b.max * LL.RAID.ltHp * (bid === 'colossus' ? 1.2 : 1);
    const a = Math.random() * U.TAU, e = E.spawnAt('aegis', b.x + Math.cos(a) * 260, b.y + Math.sin(a) * 260);
    Object.assign(e, { type: 'boss', bossId: def.id, name: 'LIEUTENANT — ' + def.name, boss: true, lieutenant: true, heavy: true, r: def.r * 0.85, hp, max: hp, spd: def.spd, dmg: def.dmg * G.raid.tier.dmg * (G.diff.dmg || 1) * 0.85, color: def.color, shield: 0, shieldMax: 0, phase: 1, act: null, actT: 0, cool: 1.8, sub: 0, spin: 0 });
    if (def.id === 'juggernaut') E.makePylons(e);
    G.lts.push(e); b.guarded = true; LL.Affix.roll(e, true); // raid lieutenants carry affixes; the Crucible never does
    FX.ring(e.x, e.y, def.color, 10, 200, 0.7, 6); G.shake(8);
    LL.UI.banner('LIEUTENANT DEPLOYED — ' + def.name, 1.8); play('miniCall');
  };
  const ACTS = { warden: [['ring', 1], ['slam', 1], ['charge', 1]], toll: [['lanes', 1.2], ['mines', 0.8], ['fan', 1]],
    juggernaut: [['salvo', 1.4], ['charge', 0.6], ['fan', 0.8]], carrier: [['drones', 0.8], ['laser', 1.3], ['fan', 0.8]], colossus: [['spiralring', 1.2], ['slamzones', 1], ['ring', 0.6]],
    crucible: [['ring', 1], ['salvo', 1], ['laser', 1], ['fan', 0.8], ['summon', 0.6]] };
  const ACTS2 = { warden: [['spiral', 1.3], ['summon', 0.6]], toll: [['frenzy', 1.2]], juggernaut: [['barrage', 1.2], ['repylon', 0.5]], carrier: [['laser4', 1.4]], colossus: [['cross', 1.4]], crucible: [['laser4', 1.2], ['spiralring', 1.1], ['slamzones', 0.9], ['barrage', 0.8]] };
  E.ACTS = ACTS; E.ACTS2 = ACTS2; // v1.4: exposed so later blocks can register commander attack pools

  function bossUpdate(e, dt, d, dx, dy) {
    const P = G.player;
    if (e.phase === 1 && e.hp < e.max * 0.5) {
      e.phase = 2; e.act = null; e.cool = 0.8; e.spd *= 1.2;
      FX.ring(e.x, e.y, e.color, e.r, 260, 0.6, 7);
      if (!e.mini && !e.lieutenant) { LL.UI.banner(e.raid ? 'CRUCIBLE — PHASE II' : 'PHASE II', 1.2); play('phase2'); G.shake(10); if (!e.raid) G.eshots.length = 0; }
    }
    if (!e.act) {
      // reposition between attacks: hold mid range (carrier hovers farther and strafes)
      const far = e.bossId === 'carrier' ? 360 : 300, near = e.bossId === 'carrier' ? 260 : 200;
      const want = d > far ? 1 : d < near ? -0.6 : 0.15, strafe = e.bossId === 'carrier' ? 0.8 : 0;
      if (!e.mini || e.type === 'boss') { e.x += (dx / d * want - dy / d * strafe) * e.spd * dt; e.y += (dy / d * want + dx / d * strafe) * e.spd * dt; }
      else { e.x += dx / d * (d > 160 ? 1 : 0) * e.spd * dt; e.y += dy / d * (d > 160 ? 1 : 0) * e.spd * dt; } // minis press in
      e.ang += U.clamp(U.angDiff(e.ang, Math.atan2(dy, dx)), -1.5 * dt, 1.5 * dt);
      e.cool -= dt * (e.enraged ? 1 / LL.RAID.enrageCadence : 1);
      if (e.cool <= 0) {
        const pool = e.acts || ACTS[e.bossId].concat(e.phase === 2 ? ACTS2[e.bossId] : [], E.segActs ? E.segActs(e) : []); // v1.4: armor-segment escalation
        e.act = U.weighted(pool); e.actT = 0; e.sub = 0; e.spin = Math.random() * U.TAU;
      }
      return;
    }
    e.actT += dt;
    const fast = (e.phase === 2 ? 0.7 : 1) * 0.85 * (e.cadence || 1) * (G.dg && G.dg.pacts.overclock ? 0.83 : 1) * (e.enraged ? LL.RAID.enrageCadence : 1); // steeper aggression; apex/enrage faster
    const done = cd => { e.act = null; e.cool = cd * fast; e.state = 'chase'; };
    switch (e.act) {
      case 'ring': // two staggered bullet rings
        if (e.sub < 3 && e.actT > e.sub * 0.45) { const n = 20; for (let i = 0; i < n; i++) E.bullet(e.x, e.y, (i + e.sub * 0.5) / n * U.TAU, 210, e.dmg * 0.6, 7); e.sub++; play('shell'); FX.ring(e.x, e.y, e.color, e.r, e.r + 40, 0.25, 3); }
        if (e.actT > 1.6) done(1.2); break;
      case 'slam': // telegraphed ground impacts on/near player
        if (e.sub < 3 && e.actT > e.sub * 0.5) { E.shell(e.x, e.y, P.x + U.rand(-50, 50), P.y + U.rand(-50, 50), 1.0, 105, e.dmg); e.sub++; }
        if (e.actT > 2.4) done(1.0); break;
      case 'charge': case 'frenzy': {
        const reps = e.act === 'frenzy' ? 3 : 1, cyc = 1.3, k = Math.floor(e.actT / cyc), lt = e.actT - k * cyc;
        if (k >= reps) { done(1.1); break; }
        if (lt < 0.7) { e.state = 'aim'; if (lt < 0.45) e.ang = Math.atan2(dy, dx); if (e.sub === k) { play('charge'); e.sub++; } }
        else if (lt < 1.05) { e.state = 'lunge'; e.x += Math.cos(e.ang) * 720 * dt; e.y += Math.sin(e.ang) * 720 * dt; if (Math.random() < 0.6) FX.add({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: e.r * 1.4, color: e.color, drag: 0, kind: 'flash' }); }
        else e.state = 'recover';
        break; }
      case 'spiral':
        e.spin += dt * 2.6;
        if (e.actT - e.sub * 0.09 > 0) { e.sub++; for (let i = 0; i < 3; i++) E.bullet(e.x, e.y, e.spin + i * U.TAU / 3, 190, e.dmg * 0.5, 6); }
        if (e.actT > 3) done(1.4); break;
      case 'summon':
        if (e.sub === 0) { e.sub = 1; for (let i = 0; i < 2; i++) E.spawnAt('hulk', e.x + U.rand(-120, 120), e.y + U.rand(-120, 120)); for (let i = 0; i < 6; i++) E.spawnAt('skitterer', e.x + U.rand(-90, 90), e.y + U.rand(-90, 90)); FX.ring(e.x, e.y, e.color, 20, 180, 0.5, 4); }
        if (e.actT > 0.8) done(1.2); break;
      case 'lanes':
        if (e.sub === 0) {
          e.sub = 1; const n = e.phase === 2 ? 5 : 3, base = Math.random() * Math.PI;
          for (let i = 0; i < n; i++) { const a = base + i * Math.PI / n, ox = P.x + U.rand(-40, 40), oy = P.y + U.rand(-40, 40); G.lanes.push({ x1: ox - Math.cos(a) * 1400, y1: oy - Math.sin(a) * 1400, x2: ox + Math.cos(a) * 1400, y2: oy + Math.sin(a) * 1400, w: 26, t: 0, T: 1.1 + i * 0.12, src: who(), dmg: e.dmg * 1.1, fired: false }); }
          play('laserUp');
        }
        if (e.actT > 2.2) done(1.0); break;
      case 'mines':
        if (e.sub === 0) { e.sub = 1; for (let i = 0; i < 7; i++) { const a = i / 7 * U.TAU + Math.random() * 0.4, r = U.rand(130, 280); G.mines.push({ x: U.clamp(P.x + Math.cos(a) * r, 60, G.W - 60), y: U.clamp(P.y + Math.sin(a) * r, 60, G.H - 60), arm: 0.9, life: 9, trig: -1, dmg: e.dmg, src: who() }); } play('minelay'); }
        if (e.actT > 1) done(1.2); break;
      case 'fan':
        if (e.sub < 3 && e.actT > e.sub * 0.35) { const a = Math.atan2(dy, dx); for (let i = -3; i <= 3; i++) E.bullet(e.x, e.y, a + i * 0.13, 300, e.dmg * 0.55, 6); e.sub++; play('shell'); }
        if (e.actT > 1.3) done(1.0); break;
      case 'salvo': // dual mortar salvos tracking the player
        if (e.sub < (e.phase === 2 ? 4 : 3) && e.actT > e.sub * 0.55) { for (let i = 0; i < 4; i++) E.shell(e.x, e.y, P.x + U.rand(-90, 90), P.y + U.rand(-90, 90), 1.1, 80, e.dmg); e.sub++; G.shake(3); }
        if (e.actT > 2.6) done(1.0); break;
      case 'barrage':
        if (e.sub === 0) { e.sub = 1; for (let i = 0; i < 10; i++) { const a = i / 10 * U.TAU; E.shell(e.x, e.y, P.x + Math.cos(a) * 170, P.y + Math.sin(a) * 170, 1.3, 85, e.dmg); } E.shell(e.x, e.y, P.x, P.y, 1.6, 90, e.dmg); }
        if (e.actT > 1.8) done(1.0); break;
      case 'repylon':
        if (e.sub === 0) { e.sub = 1; if (!e.repyloned) { e.repyloned = true; E.makePylons(e); LL.UI.banner('PYLONS REDEPLOYED', 1.2); } }
        if (e.actT > 0.6) done(0.8); break;
      case 'drones':
        if (e.sub === 0) { e.sub = 1; const alive = G.enemies.filter(o => o.type === 'drone' && !o.dead).length; for (let i = alive; i < (e.phase === 2 ? 5 : 3); i++) { const d2 = E.make('skitterer', e.x, e.y); Object.assign(d2, { type: 'drone', parent: e, orb: i * 2.1, hp: e.max * 0.03, max: e.max * 0.03, r: 12, spd: 0, xp: 0, noLoot: true, attached: true, color: '#c9a24a', heavy: true }); } FX.ring(e.x, e.y, e.color, 20, 140, 0.4, 3); }
        if (e.actT > 0.8) done(1.0); break;
      case 'laser': case 'laser4':
        if (e.sub === 0) { e.sub = 1; const n = e.act === 'laser4' ? 4 : 2, base = Math.atan2(dy, dx) + Math.PI / 2, spin = (Math.random() < 0.5 ? -1 : 1) * (e.phase === 2 ? 1.0 : 0.75); for (let i = 0; i < n; i++) G.beams.push({ boss: e, ang: base + i * U.TAU / n, spin, len: 1000, w: 16, t: 0, T: 0.9, dur: 3.4, dmg: e.dmg * 0.9 }); play('laserUp'); }
        if (e.actT > 4.4) done(1.0); break;
      case 'spiralring': case 'cross':
        e.spin += dt * (e.act === 'cross' ? 3.4 : 2.4);
        if (e.actT - e.sub * 0.08 > 0) { e.sub++; for (let i = 0; i < 4; i++) E.bullet(e.x, e.y, e.spin + i * U.TAU / 4, 200, e.dmg * 0.45, 6); if (e.sub % 12 === 0) { for (let i = 0; i < 22; i++) E.bullet(e.x, e.y, i / 22 * U.TAU + e.sub, 160, e.dmg * 0.45, 7); play('shell'); } }
        if (e.act === 'cross' && e.sub === 1) for (let gx = -2; gx <= 2; gx++) for (let gy = -2; gy <= 2; gy++) if ((gx + gy) % 2 === 0) E.groundBlast(P.x + gx * 240, P.y + gy * 240, 120, 1.7, e.dmg);
        if (e.actT > 3.6) done(1.3); break;
      case 'slamzones':
        if (e.sub < 3 && e.actT > e.sub * 0.8) { const off = e.sub % 2 ? 130 : 0; for (let gx = -2; gx <= 2; gx++) for (let gy = -2; gy <= 2; gy++) if (Math.random() < 0.55) E.groundBlast(P.x + gx * 260 + off, P.y + gy * 260 + off, 130, 1.5, e.dmg); e.sub++; play('barrage'); }
        if (e.actT > 3.6) done(1.1); break;
      default: if (!(E.customAct && E.customAct(e, dt, d, dx, dy, done))) done(1); // v1.4: endgame commander acts
    }
  }

  // ---------- hostile projectiles ----------
  E.bullet = (x, y, a, sp, dmg, r) => { if (G.eshots.length >= 500) return null; const b = { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r, dmg, src: who(), life: 5, deb: G.sector.ice ? ['chilled', 2] : null }; G.eshots.push(b); return b; }; // cryo-sector rounds chill
  E.shell = (sx, sy, tx, ty, T, r, dmg) => { G.shells.push({ sx, sy, tx: U.clamp(tx, G.B.x0 + 40, G.B.x1 - 40), ty: U.clamp(ty, G.B.y0 + 40, G.B.y1 - 40), t: 0, T, r, dmg, src: who() }); play('mortarUp'); };

  function segDist2(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    const t = U.clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1);
    return U.dist2(px, py, x1 + dx * t, y1 + dy * t);
  }

  function updateHostiles(dt) {
    const P = G.player;
    for (let i = G.eshots.length - 1; i >= 0; i--) {
      const b = G.eshots[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let dead = b.life <= 0 || b.x < G.B.x0 || b.y < G.B.y0 || b.x > G.B.x1 || b.y > G.B.y1;
      if (!dead && U.dist2(b.x, b.y, P.x, P.y) < (b.r + P.r - 3) ** 2) { G.hitBy('round', b.src); G.damagePlayer(b.dmg, b.x - b.vx, b.y - b.vy, b.deb); dead = true; FX.burst(b.x, b.y, LL.PAL.eshot, 5, 0.5); }
      if (dead) { G.eshots[i] = G.eshots[G.eshots.length - 1]; G.eshots.pop(); }
    }
    for (let i = G.shells.length - 1; i >= 0; i--) {
      const s = G.shells[i]; s.t += dt;
      if (s.t >= s.T) {
        FX.explosion(s.tx, s.ty, s.r, LL.PAL.shell); play('shellHit');
        if (U.dist2(s.tx, s.ty, P.x, P.y) < (s.r + P.r * 0.5) ** 2) { G.hitBy(s.ground ? 'blast' : 'shell', s.src); G.damagePlayer(s.dmg, s.tx, s.ty, ['corroded', s.ground ? 3 : 4]); } // mortar/boss shells corrode
        G.shells.splice(i, 1);
      }
    }
    for (let i = G.mines.length - 1; i >= 0; i--) {
      const m = G.mines[i]; m.arm -= dt; m.life -= dt;
      if (m.trig < 0 && m.arm <= 0 && U.dist2(m.x, m.y, P.x, P.y) < 60 * 60) m.trig = 0.35;
      if (m.trig >= 0) m.trig -= dt;
      if ((m.trig < 0 && m.trig > -1 && m.trig !== -1) || m.life <= 0) {
        FX.explosion(m.x, m.y, 80, LL.PAL.shell); play('mineHit');
        if (U.dist2(m.x, m.y, P.x, P.y) < 85 * 85) { G.hitBy('mine', m.src); G.damagePlayer(m.dmg, m.x, m.y, m.frost ? ['chilled', 3] : ['jammed', 3]); }
        G.mines.splice(i, 1);
      }
    }
    for (let i = G.beams.length - 1; i >= 0; i--) {
      const bm = G.beams[i]; bm.t += dt;
      if (!bm.boss || bm.boss.dead || bm.t > bm.T + bm.dur) { G.beams.splice(i, 1); continue; }
      if (bm.t > bm.T) {
        bm.ang += bm.spin * dt;
        const x2 = bm.boss.x + Math.cos(bm.ang) * bm.len, y2 = bm.boss.y + Math.sin(bm.ang) * bm.len;
        if (segDist2(P.x, P.y, bm.boss.x, bm.boss.y, x2, y2) < (bm.w + P.r) ** 2) { G.hitBy('beam', bm.boss); G.damagePlayer(bm.dmg, bm.boss.x, bm.boss.y, ['jammed', 2.5]); } // EMP beams
      }
    }
    for (let i = G.lanes.length - 1; i >= 0; i--) {
      const l = G.lanes[i]; l.t += dt;
      if (!l.fired && l.t >= l.T) {
        l.fired = true; play('enemyLance'); G.shake(5);
        if (segDist2(P.x, P.y, l.x1, l.y1, l.x2, l.y2) < (l.w + P.r) ** 2) { G.hitBy('lane', l.src); G.damagePlayer(l.dmg, l.x1, l.y1, ['jammed', 3]); }
      }
      if (l.t > l.T + 0.25) G.lanes.splice(i, 1);
    }
  }

  // ---------- per-enemy AI ----------
  const CONTACT_DEB = { aegis: ['jammed', 3], medic: ['jammed', 2.5], pylon: ['jammed', 2], hulk: ['corroded', 3] }; // Aegis/EMP units jam, Hulks corrode
  E.update = dt => {
    const P = G.player, kdec = Math.pow(0.002, dt);
    for (const e of G.enemies) {
      if (e.dead) continue;
      E.actor = e; // v2.0.6: attacks created during this unit's turn carry its name
      if (e.drT > 0) e.drT -= dt;
      if (e.fx) { LL.Status.update(e, dt); if (e.hp <= 0) { G.killEnemy(e); continue; } }
      if (e.boss) e.stunT = 0; // commanders are stun-immune
      if (e.stunT > 0 && Math.random() < dt * 12) FX.arc(e.x - e.r, e.y - e.r * 0.5, e.x + e.r, e.y + U.rand(-e.r, e.r), '#f4e27a', 0.06, 4);
      if (e.hp < e.max * 0.4 && Math.random() < dt * 5) FX.burst(e.x + U.rand(-e.r, e.r) * 0.6, e.y + U.rand(-e.r, e.r) * 0.6, '#ffd07a', 2, 0.5, 0.25, 1.4);
      if (e.burnT > 0) {
        e.burnT -= dt; G.dotHit(e, e.burn * dt, 'burn');
        e.burnAcc = (e.burnAcc || 0) + e.burn * dt; e.burnNumT = (e.burnNumT || 0) - dt;
        if (e.burnNumT <= 0) { e.burnNumT = 0.45; if (LL.Save.data.settings.damageNumbers) FX.num(e.x, e.y - e.r, e.burnAcc, 'burn', e); e.burnAcc = 0; }
        if (Math.random() < dt * 10) FX.add({ x: e.x + U.rand(-e.r, e.r) * 0.6, y: e.y, vx: 0, vy: -50, life: 0.35, max: 0.35, size: 2, color: LL.PAL.burn, drag: 1, kind: 'streak' });
        if (e.hp <= 0) { G.killEnemy(e); continue; }
      }
      e.flash -= dt;
      e.x += e.kbx * dt; e.y += e.kby * dt; e.kbx *= kdec; e.kby *= kdec;
      if (e.stunT > 0) e.stunT -= dt; if (e.frozenT > 0) e.frozenT -= dt; if (e.chillT > 0) e.chillT -= dt;
      const mdt = ((e.frozenT > 0 || e.stunT > 0 || e.arrT > 0) ? 0 : e.chillT > 0 ? dt * (e.boss ? 0.8 : 0.55) : dt) * (e.fx ? LL.Status.slowMul(e) : 1);
      const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
      if (e.affix) LL.Affix.tick(e, mdt, dt);
      if (e.boss) (e.ai ? e.ai(e, mdt, d, dx, dy) : bossUpdate(e, mdt, d, dx, dy));
      else if (e.type === 'skitterer') {
        const off = d > 160 ? e.flank : 0, a = Math.atan2(dy, dx) + off;
        e.x += Math.cos(a) * e.spd * mdt; e.y += Math.sin(a) * e.spd * mdt; e.ang = a;
      } else if (e.type === 'rammer') {
        e.t -= mdt;
        if (e.state === 'chase') {
          e.ang = Math.atan2(dy, dx); e.x += dx / d * e.spd * mdt; e.y += dy / d * e.spd * mdt;
          if (d < 340 && e.t <= 0) { e.state = 'aim'; e.t = 0.8; play('charge'); }
        } else if (e.state === 'aim') {
          if (e.t > 0.3) e.ang = Math.atan2(dy, dx); // lock in for the final 0.3s
          if (e.t <= 0) { e.state = 'lunge'; e.t = 0.45; }
        } else if (e.state === 'lunge') {
          e.x += Math.cos(e.ang) * 640 * mdt; e.y += Math.sin(e.ang) * 640 * mdt;
          if (Math.random() < 0.5) FX.add({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.15, max: 0.15, size: 22, color: e.color, drag: 0, kind: 'flash' });
          if (e.t <= 0) { e.state = 'recover'; e.t = 0.8; }
        } else if (e.t <= 0) { e.state = 'chase'; e.t = U.rand(0.8, 1.6); }
      } else if (e.type === 'hulk') {
        const want = d > 430 ? 1 : d < 290 ? -0.7 : 0;
        e.x += dx / d * e.spd * want * mdt; e.y += dy / d * e.spd * want * mdt; e.ang = Math.atan2(dy, dx);
        e.atk -= mdt;
        if (e.atk <= 0 && d < 700) { e.atk = U.rand(2.8, 3.6); E.shell(e.x, e.y, P.x + U.rand(-30, 30), P.y + U.rand(-30, 30), 1.35, 62, e.dmg); FX.cone(e.x, e.y, e.ang, 0.6, LL.PAL.shell, 6, 0.8); }
      } else if (e.type === 'aegis') {
        const ta = Math.atan2(dy, dx);
        e.ang += U.clamp(U.angDiff(e.ang, ta), -1.5 * mdt, 1.5 * mdt);
        e.x += dx / d * e.spd * mdt; e.y += dy / d * e.spd * mdt;
        e.shieldFlash = (e.shieldFlash || 0) - mdt;
        if (e.shield <= 0) { e.shieldDown -= mdt; if (e.shieldDown <= 0) { e.shield = e.shieldMax; FX.ring(e.x, e.y, LL.PAL.shield, e.r, e.r * 1.8, 0.3, 2); } }
      }
      if (e.type === 'sniper') {
        e.t -= mdt;
        if (e.state === 'aim') {
          if (e.t > 0.4) e.ang = Math.atan2(dy, dx); // locks for the last 0.4s
          if (e.t <= 0) { const b = E.bullet(e.x + Math.cos(e.ang) * e.r, e.y + Math.sin(e.ang) * e.r, e.ang, 980, e.dmg, 5); if (b) b.rail = true; FX.cone(e.x, e.y, e.ang, 0.3, '#ffcf6a', 8, 1.2); play('enemyRail'); e.state = 'move'; e.t = U.rand(2, 3); }
        } else {
          e.ang = Math.atan2(dy, dx);
          const want = d > 620 ? 1 : d < 430 ? -0.8 : 0, side = Math.sin(G.time * 0.7 + e.flank * 5) * 0.6;
          e.x += (dx / d * want - dy / d * side) * e.spd * mdt; e.y += (dy / d * want + dx / d * side) * e.spd * mdt;
          if (e.t <= 0 && d < 820) { e.state = 'aim'; e.t = 1.4; }
        }
      } else if (e.type === 'hopper') {
        e.t -= mdt;
        if (e.hopT > 0) { e.hopT -= mdt; e.x += e.hvx * mdt; e.y += e.hvy * mdt; }
        else if (e.t <= 0) { const a = Math.atan2(dy, dx) + U.rand(-0.8, 0.8); e.hvx = Math.cos(a) * 440; e.hvy = Math.sin(a) * 440; e.hopT = 0.28; e.t = U.rand(0.45, 1.0); e.ang = a; }
      } else if (e.type === 'medic') {
        // trail behind the nearest heavy ally, tether up to 3 allies
        let anchor = null, ad = 1e9; e.tethers = e.tethers || []; e.tethers.length = 0;
        for (const o of G.query(e.x, e.y, 240)) {
          if (o === e || o.dead || o.type === 'medic' || o.boss || o.attached) continue;
          const od = U.dist2(e.x, e.y, o.x, o.y);
          if (od < 220 * 220 && e.tethers.length < 3) { e.tethers.push(o); o.drT = 0.25; o.hp = Math.min(o.max, o.hp + o.max * 0.02 * mdt); }
          if (o.heavy && od < ad) { ad = od; anchor = o; }
        }
        const tx = anchor ? anchor.x - dx / d * 70 : P.x - dx / d * 300, ty = anchor ? anchor.y - dy / d * 70 : P.y - dy / d * 300;
        const mx = tx - e.x, my = ty - e.y, ml = Math.hypot(mx, my) || 1;
        if (ml > 10) { e.x += mx / ml * e.spd * mdt; e.y += my / ml * e.spd * mdt; }
        e.ang = Math.atan2(dy, dx);
      } else if (e.type === 'pylon') {
        const b = e.parent; if (!b || b.dead) { G.killEnemy(e); continue; }
        const a = b.ang + e.side * 0.6; e.x = b.x + Math.cos(a) * (b.r + 30); e.y = b.y + Math.sin(a) * (b.r + 30); e.ang = b.ang;
      } else if (e.type === 'stalker') { // telegraphed blink behind the Operator
        e.t -= mdt;
        if (e.state === 'chase') { e.ang = Math.atan2(dy, dx); e.x += dx / d * e.spd * mdt; e.y += dy / d * e.spd * mdt; if (d < 520 && e.t <= 0) { const a = P.face + Math.PI + U.rand(-0.5, 0.5); e.bx = U.clamp(P.x + Math.cos(a) * 110, G.B.x0 + 60, G.B.x1 - 60); e.by = U.clamp(P.y + Math.sin(a) * 110, G.B.y0 + 60, G.B.y1 - 60); e.state = 'phase'; e.t = 0.75; play('phaseUp'); } }
        else if (e.state === 'phase') { if (e.t <= 0) { FX.burst(e.x, e.y, e.color, 10, 1); e.x = e.bx; e.y = e.by; FX.ring(e.x, e.y, '#ffcf6a', 4, 60, 0.25, 3); e.state = 'strike'; e.t = 0.35; e.ang = Math.atan2(P.y - e.y, P.x - e.x); } }
        else if (e.state === 'strike') { e.x += Math.cos(e.ang) * 520 * mdt; e.y += Math.sin(e.ang) * 520 * mdt; if (e.t <= 0) { e.state = 'chase'; e.t = U.rand(2.8, 4); } }
      } else if (e.type === 'turret') { // anchored emplacement: directional shield + sweeping plasma fan
        const ta = Math.atan2(dy, dx); e.ang += U.clamp(U.angDiff(e.ang, ta), -0.9 * mdt, 0.9 * mdt);
        if (d > 560) { e.x += dx / d * e.spd * mdt; e.y += dy / d * e.spd * mdt; }
        if (e.shield <= 0) { e.shieldDown -= mdt; if (e.shieldDown <= 0) e.shield = e.shieldMax; }
        e.atk -= mdt;
        if (e.atk <= 0 && d < 760) { e.atk = 2.6; e.sweep = 7; e.sweepT = 0; e.sweepA = e.ang - 0.6; play('laserUp'); }
        if (e.sweep > 0) { e.sweepT -= mdt; if (e.sweepT <= 0) { e.sweepT = 0.09; E.bullet(e.x + Math.cos(e.sweepA) * e.r, e.y + Math.sin(e.sweepA) * e.r, e.sweepA, 300, e.dmg, 6); e.sweepA += 0.2; e.sweep--; } }
      } else if (e.type === 'brood') { // carrier: keeps mid range, launches micro-drones at 50% HP and on death
        const want = d > 380 ? 1 : d < 260 ? -0.6 : 0; e.x += dx / d * e.spd * want * mdt; e.y += dy / d * e.spd * want * mdt; e.ang = Math.atan2(dy, dx);
        if (!e.released && e.hp < e.max * 0.5) { e.released = true; E.broodRelease(e, 4); }
      } else if (e.type === 'sapper') { // minelayer: strafes and scatters frost proximity mines
        const side = Math.sin(G.time * 0.9 + e.flank * 4), want = d > 420 ? 1 : d < 300 ? -0.7 : 0;
        e.x += (dx / d * want - dy / d * side * 0.7) * e.spd * mdt; e.y += (dy / d * want + dx / d * side * 0.7) * e.spd * mdt; e.ang = Math.atan2(dy, dx);
        e.atk -= mdt;
        if (e.atk <= 0) { e.atk = U.rand(2.6, 3.4); let n = 0; for (const m of G.mines) if (m.frost) n++; if (n < 24) { G.mines.push({ x: e.x, y: e.y, arm: 0.8, life: 10, trig: -1, dmg: e.dmg, frost: true, src: who() }); play('minelay'); } }
      } else if (e.type === 'microdrone') {
        const a = Math.atan2(dy, dx) + Math.sin(G.time * 6 + e.flank * 9) * 0.5; e.x += Math.cos(a) * e.spd * mdt; e.y += Math.sin(a) * e.spd * mdt; e.ang = a;
      } else if (e.type === 'drone') {
        const b = e.parent; if (!b || b.dead) { G.killEnemy(e); continue; }
        e.orb += mdt * 1.6; e.x = b.x + Math.cos(e.orb) * 110; e.y = b.y + Math.sin(e.orb) * 110;
        if (mdt > 0) b.hp = Math.min(b.max, b.hp + b.max * 0.012 * dt); // frozen/stunned drones stop healing
      }
      // separation (cheap, neighbors only)
      if (!e.boss && !e.attached) {
        let c = 0;
        for (const o of G.query(e.x, e.y, e.r * 2, nb)) {
          if (o === e || o.dead || c > 6) continue;
          const ox = e.x - o.x, oy = e.y - o.y, rr = e.r + o.r, d2 = ox * ox + oy * oy;
          if (d2 < rr * rr && d2 > 0.01) { const dd = Math.sqrt(d2), push = (rr - dd) * 0.5; e.x += ox / dd * push; e.y += oy / dd * push; c++; }
        }
      }
      e.x = U.clamp(e.x, G.B.x0 + 30 + (G.dg ? e.r : 0), G.B.x1 - 30 - (G.dg ? e.r : 0)); e.y = U.clamp(e.y, G.B.y0 + 30 + (G.dg ? e.r : 0), G.B.y1 - 30 - (G.dg ? e.r : 0));
      if (mdt > 0 && U.dist2(e.x, e.y, P.x, P.y) < (e.r + P.r) ** 2) { G.hitBy(e.state === 'lunge' ? 'charge' : 'contact', e); G.damagePlayer(e.state === 'lunge' ? e.dmg * 1.4 : e.dmg, e.x, e.y, CONTACT_DEB[e.type]); }
    }
    E.actor = null;
    updateHostiles(dt);
    if (G.purgeHostiles) { G.purgeHostiles = false; G.eshots.length = 0; G.shells.length = 0; G.mines.length = 0; G.lanes.length = 0; G.beams = G.beams.filter(b => b.affix && !b.boss.dead); } // elite affix lasers survive revive/raid purges
  };
})(window.LL);

// ================= v1.2 P3 — commander durability: base HP, armor, Power-adaptive HP, phase guard =================
// Commander HP = def.hp × (1 + waveGrow·idx) × pushes × diff.hp × sector.hp × diff.boss × apex × 1.15 × hpMul × adapt
//   adapt = clamp((livePower / Threat(wave))^adapt[difficulty], 1, adaptCap)   (Sector/Swarm only; Dungeon already adapts)
// Damage gates: per-hit cap (hitCap × max HP), Phase I cannot be skipped (HP floors at 50% until Phase II triggers),
// Phase II opens with a phaseGuard-second guard window at phaseDR damage reduction.
(function (LL) {
  const G = LL.G, E = LL.Enemies, FX = LL.FX;
  LL.BOSS_V12 = { hpMul: 2.4, dungeonMul: 1.5, waveGrow: 1.25, adapt: { standard: 0.55, veteran: 0.65, overdrive: 0.75, cataclysm: 0.85 }, adaptCap: 14, hitCap: 0.05, phaseGuard: 2.2, phaseDR: 0.8 };
  Object.assign(LL.DIFFICULTIES.standard, { armor: 0.26 }); Object.assign(LL.DIFFICULTIES.veteran, { armor: 0.31 });
  Object.assign(LL.DIFFICULTIES.overdrive, { armor: 0.38 }); Object.assign(LL.DIFFICULTIES.cataclysm, { armor: 0.45, desc: 'Endgame. Elite-dense waves, 45% commander armor.' });
  E.bossAdapt = () => {
    const B = LL.BOSS_V12, k = LL.Meta.power(G.stats) / Math.max(1, LL.Meta.threat(G.wave, G.run.pushes));
    return k > 1 ? Math.min(B.adaptCap, Math.pow(k, B.adapt[LL.Save.data.settings.difficulty] || 0.6)) : 1;
  };
  const baseSpawn = E.spawnBoss;
  E.spawnBoss = () => {
    baseSpawn();
    const e = G.boss, B = LL.BOSS_V12; if (!e || e.raid) return;
    const idx = Math.max(0, Math.floor(G.wave / 5) - 1), grow = (1 + B.waveGrow * idx) / (1 + 0.9 * idx);
    const f = G.mode === 'dungeon' ? B.dungeonMul : grow * B.hpMul * E.bossAdapt();
    e.hp *= f; e.max *= f; e.v12 = true;
    for (const p of G.enemies) if (p.type === 'pylon' && p.parent === e) { p.hp *= f; p.max *= f; }
  };
  // called from G.hurtEnemy for commanders (not mini-bosses, not raid lieutenants)
  E.bossGate = (e, dmg) => {
    const B = LL.BOSS_V12;
    if (e.guardT > G.time) dmg *= 1 - B.phaseDR;
    dmg = Math.min(dmg, e.max * B.hitCap);
    if (e.phase === 1 && e.hp - dmg < e.max * 0.5) { dmg = Math.max(0, e.hp - e.max * 0.5 + 0.01); if (!e.guardT) { e.guardT = G.time + B.phaseGuard; FX.ring(e.x, e.y, '#fff1b8', e.r, e.r * 2.6, 0.5, 6); } }
    return dmg;
  };
})(window.LL);

// ================= v1.3 P2 — endgame scaling: Extreme / Cataclysmic hulls, hostile plating, raid + dungeon depth =================
// Difficulty: Extreme hp 9 (was 3), Cataclysmic hp 36 (was 5.5), plus per-wave Hull growth and flat hostile plating (DR on
// regular hostiles). Effective Hull = hp / (1 − hostArmor). Medium / Hard are unchanged.
// Threat readout is now TTK-calibrated: ThreatV = K · Threat^0.8 (Power grows ~DPS^0.8), see Meta.threatV.
// Commanders on Extreme / Cataclysmic adapt against ThreatV: adapt = clamp((Power/ThreatV)^(1.25·k), 1, cap).
// Raid: tier Hull 1 / 3 / 7 / 15, Power-adaptive Crucible Hull on tiers II–IV (all difficulties) and every tier on Extreme+.
// Dungeon: Extreme / Cataclysmic hp jump enters at ^0.4 (dgComp), per-floor Hull growth 1.28 / 1.28 / 1.40 / 1.50 and Sanctum commanders ×1.5 / 1.5 / 2.2 / 3.0, +15% per floor below I.
(function (LL) {
  const G = LL.G, E = LL.Enemies, D = LL.DIFFICULTIES;
  Object.assign(D.standard, { hostArmor: 0, grow: 0 });
  Object.assign(D.veteran, { hostArmor: 0, grow: 0 });
  Object.assign(D.overdrive, { hp: 9, dmg: 1.6, boss: 4, armor: 0.42, hostArmor: 0.15, grow: 0.04, elite: 0.07, desc: 'For S-Grade loadouts. 15% hostile plating, hulls grow 4% per wave, 46% commander armor.' });
  Object.assign(D.cataclysm, { hp: 36, dmg: 2.2, boss: 8, armor: 0.5, hostArmor: 0.25, grow: 0.06, elite: 0.12, desc: 'Endgame for Mythic / SS builds. 25% hostile plating, hulls grow 6% per wave, 54% commander armor.' });
  LL.DIFF_GATES.overdrive.power = 2000; LL.DIFF_GATES.cataclysm.power = 5500;
  const RT = [[1, 400], [3, 900], [7, 1800], [15, 3400]];
  LL.RAID_TIERS.forEach((t, i) => { if (RT[i]) { t.hp = RT[i][0]; t.rec = RT[i][1]; } });
  LL.V13 = {
    threatK: 11.9, threatExp: 0.8,
    endgame: ['overdrive', 'cataclysm'],
    bossAdapt: { overdrive: 0.85, cataclysm: 1.0 }, bossCap: 24,
    raidAdapt: { low: [0, 0.4, 0.55, 0.7], high: [0.6, 0.75, 0.9, 1.0] }, raidCap: 20, raidCapLow: 8,
    floor: { standard: 1.28, veteran: 1.28, overdrive: 1.4, cataclysm: 1.5 },
    // Dungeon already adapts to live Power, so only part of the Extreme / Cataclysmic hp jump carries in: ×(v1.2 hp / v1.3 hp)^0.6
    dgComp: { standard: 1, veteran: 1, overdrive: Math.pow(3 / 9, 0.6), cataclysm: Math.pow(5.5 / 36, 0.6) },
    sanctum: { standard: 1.5, veteran: 1.5, overdrive: 2.2, cataclysm: 3.0 }, sanctumDepth: 0.15
  };
  const V = LL.V13, dk = () => LL.Save.data.settings.difficulty;
  // hostile plating: flat DR on regular hostiles (commanders, mini-bosses and the raid hull use the commander armor path)
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => baseHurt(e, (!e.boss && G.diff && G.diff.hostArmor) ? dmg * (1 - G.diff.hostArmor) : dmg, o);
  // commander adapt: Medium / Hard keep the v1.2 raw formula; Extreme / Cataclysmic use the calibrated ThreatV
  const baseAdapt = E.bossAdapt;
  E.bossAdapt = () => {
    const d = dk(); if (!V.endgame.includes(d)) return baseAdapt();
    const k = LL.Meta.power(G.stats) / Math.max(1, (LL.Meta.threatVL || LL.Meta.threatV)(G.wave, G.run.pushes)); // v1.5: gameplay keeps the v1.3 threat; the readout is recalibrated
    return k > 1 ? Math.min(V.bossCap, Math.pow(k, 1.25 * V.bossAdapt[d])) : 1;
  };
  const baseBoss = E.spawnBoss;
  E.spawnBoss = () => {
    baseBoss();
    const e = G.boss; if (!e || e.raid || G.mode !== 'dungeon' || !G.dg) return;
    const f = (V.sanctum[dk()] || 1.5) / LL.BOSS_V12.dungeonMul * (1 + V.sanctumDepth * Math.max(0, G.dg.depth - 1));
    e.hp *= f; e.max *= f;
    for (const p of G.enemies) if (p.type === 'pylon' && p.parent === e) { p.hp *= f; p.max *= f; }
  };
  const baseRaid = E.spawnRaidBoss;
  E.spawnRaidBoss = () => {
    baseRaid();
    const e = G.boss; if (!e || !e.raid) return;
    const r = LL.Meta.raidReadout(LL.Meta.power(LL.Meta.preRunStats()));
    e.hp *= r.adapt; e.max *= r.adapt; e.adapt = r.adapt;
  };
})(window.LL);

// VECTOR WARFARE v1.4 P1 — endgame Sectors 04–06 (horizontal progression), sector hazards, three new commanders,
// segmented armor gates (75 / 50 / 25%) with Phase-Shift Shockwaves, and Adaptive Frequency Shields.
// Loads after enemies.js. Everything hooks through wrappers (G.newRun, G.hurtEnemy, G.findTarget, E.update, E.bossGate,
// E.spawnBoss, E.onDeath, G.onBossKilled, Skills.use) plus the E.customAct / E.segActs hooks exposed in enemies.js.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G, E = LL.Enemies;
  const play = (n, a) => LL.Audio.play(n, a);
  const ROMAN = ['', 'I', 'II', 'III', 'IV'];

  // ---------------- data ----------------
  const W8 = o => Object.assign({ skitterer: 1, rammer: 1, hulk: 1, aegis: 1, sniper: 1, hopper: 1, medic: 1, stalker: 1, turret: 1, brood: 1, sapper: 1 }, o);
  // hp calibrated (Node harness) so Medium wave-10 ThreatV ≈ rec: 45k / 115k / 260k Power.
  LL.SECTORS.push(
    { id: 'drydock', name: 'Orbital Drydock', num: '04', tier: 4, rec: 45000, hp: 34, dmg: 1.35, reward: 3.4, eliteChance: 0.16, unlock: 'reactor', hazard: 'rail',
      floor: { base: '#0d0d0c', plate: [33, 33, 32], mark: '#57503f', accent: '#d9a227' },
      weights: W8({ skitterer: 0.8, rammer: 0.9, hulk: 0.8, aegis: 1.2, sniper: 1.6, hopper: 0.7, medic: 0.8, stalker: 1, turret: 1.7, brood: 1.5, sapper: 0.6 }),
      bosses: ['valiant', 'juggernaut', 'valiant', 'carrier'], loot: { cores: [1, 2], gearMin: 3, mythic: 0.15, parts: 1 },
      desc: 'Zero-G hangar deck. Turret nests, marksmen and drone carriers.', hazardName: 'Mag-Rail Currents',
      hazardTxt: 'One of three magnetic lanes pulses a sideways current and carries off hostiles, hostile rounds and your rounds. Your boots hold the deck.' },
    { id: 'munitions', name: 'Munitions & Plasma Foundry', num: '05', tier: 5, rec: 115000, hp: 108, dmg: 1.7, reward: 4.6, eliteChance: 0.18, unlock: 'drydock', hazard: 'slag',
      floor: { base: '#17120f', plate: [38, 30, 25], mark: '#5a3a24', accent: '#ff7a2a' },
      weights: W8({ skitterer: 1.1, rammer: 1.5, hulk: 1.8, aegis: 1.4, sniper: 0.7, hopper: 1.7, medic: 1, stalker: 0.6, turret: 0.8, brood: 0.7, sapper: 1.3 }),
      bosses: ['vulcan9', 'colossus', 'vulcan9', 'valiant'], loot: { cores: [2, 3], gearMin: 3, mythic: 0.3, parts: 1 },
      desc: 'Shell presses and plasma casting lines. Heavy armor, artillery and kamikaze hoppers.', hazardName: 'Slag Surges',
      hazardTxt: 'One marked slag channel at a time floods with molten metal, burning hostiles and the Operator alike.' },
    { id: 'blacksite', name: 'Black-Site Anomaly Vault', num: '06', tier: 6, rec: 260000, hp: 285, dmg: 2.1, reward: 6.2, eliteChance: 0.22, unlock: 'munitions', hazard: 'rift',
      floor: { base: '#0e0d0e', plate: [27, 25, 27], mark: '#4a2422', accent: '#e8483a' },
      weights: W8({ skitterer: 0.9, rammer: 1, hulk: 0.9, aegis: 1.1, sniper: 1.2, hopper: 0.8, medic: 1.3, stalker: 2, turret: 0.9, brood: 1.2, sapper: 0.8 }),
      bosses: ['nullarch', 'vulcan9', 'nullarch', 'valiant'], loot: { cores: [3, 4], gearMin: 4, mythic: 1, parts: 2 },
      desc: 'Sealed anomaly containment. Built for 250k+ SS-Grade builds (Divine III–V, Void II–V).', hazardName: 'Distortion Rifts',
      hazardTxt: 'Reality-distortion rifts tear open near you and drop squads of double-affix Elites.' }
  );
  LL.BOSSES.push(
    { id: 'valiant', name: 'DREADNOUGHT TURRET-RIG "VALIANT"', hp: 9000, r: 90, spd: 30, dmg: 30, color: '#d9a227',
      desc: 'Multi-turret warship hull. Port and starboard batteries cut its damage taken by 75% until destroyed; broadsides, rail lanes and flak. Batteries re-arm at the 50% segment.' },
    { id: 'vulcan9', name: 'FORGE OVERLORD "VULCAN-IX"', hp: 10000, r: 76, spd: 44, dmg: 32, color: '#ff7a2a',
      desc: 'Deploys shielded repair-totems that weld its hull back together and sweeps intersecting plasma-cutter grids across the floor.' },
    { id: 'nullarch', name: 'THE NULL ARCHITECT', hp: 11000, r: 58, spd: 80, dmg: 34, color: '#e8483a',
      desc: 'Teleports behind decoy projections, inverts gravity (pull, then push) and channels a Null Field that only an active skill (1–4) can interrupt.' }
  );
  LL.V14 = {
    gates: [0.75, 0.5, 0.25], phaseInv: 1.2, shockR: 340,
    freq: { first: 7, every: 16, perSeg: 2, aoeCut: 0.6, pylonHp: 0.025, exposed: 3, exposedMul: 1.25 },
    battery: 0.05, totem: 0.03, totemHeal: 0.008, decoyHp: 0.004,
    rail: { lanes: [0.22, 0.5, 0.78], h: 150, idle: 4.4, warn: 1.2, pulse: 2.6, push: 300, shot: 520 },
    slag: { chans: [0.17, 0.39, 0.61, 0.83], w: 120, every: 6.2, warn: 1.6, flood: 2.8, dmg: 14, enemyPct: 0.18 },
    rift: { every: [10, 14], warn: 1.6, cap: 10 }
  };
  const V = LL.V14;
  LL.LIST_CAPS.cutters = 28; LL.LIST_CAPS.shocks = 8;
  const S = LL.Sectors = {};
  S.endgame = () => !!(G.sector && G.sector.tier >= 4);
  S.hazardOn = () => S.endgame() && G.mode !== 'dungeon';

  // ---------------- run init ----------------
  const baseNewRun = G.newRun;
  G.newRun = () => {
    G.cutters = []; G.shocks = []; G.gflip = null; G.blinkTel = null; G.skillWinT = 0; G.inSkill = false;
    G.hz = null;
    baseNewRun();
    if (!S.hazardOn()) return;
    const k = G.sector.hazard;
    if (k === 'rail') G.hz = { kind: k, lanes: V.rail.lanes.map((f, i) => ({ y: G.H * f, h: V.rail.h, st: 'idle', t: 2.5 + i * 1.6, dir: i % 2 ? -1 : 1 })), told: false };
    else if (k === 'slag') G.hz = { kind: k, chans: V.slag.chans.map(f => ({ x: G.W * f, w: V.slag.w, st: 'idle', t: 0 })), t: 4, last: -1, told: false, tick: 0 };
    else if (k === 'rift') G.hz = { kind: k, rifts: [], t: 6, told: false };
  };

  // ---------------- hazards ----------------
  const pDmg = base => base * (1 + 0.07 * (G.wave - 1)) * (G.diff.dmg || 1) * (G.sector.dmg || 1);
  const tellOnce = (hz, txt) => { if (!hz.told) { hz.told = true; LL.UI.banner(txt, 1.6); } };
  function updRail(hz, dt) {
    const R = V.rail;
    for (const l of hz.lanes) {
      l.t -= dt;
      if (l.st === 'idle' && l.t <= 0 && hz.lanes.some(o => o !== l && o.st !== 'idle')) l.t = 1; // one lane at a time
      if (l.st === 'idle' && l.t <= 0) { l.st = 'warn'; l.t = l.T = R.warn * LL.H32.slow(); l.dir = Math.random() < 0.5 ? -1 : 1; play('railhum'); }
      else if (l.st === 'warn' && l.t <= 0) { l.st = 'pulse'; l.t = R.pulse; tellOnce(hz, 'MAG-RAIL CURRENT'); G.shake(3); }
      else if (l.st === 'pulse' && l.t <= 0) { l.st = 'idle'; l.t = (R.idle + U.rand(0, 1.6)) * LL.H32.slow(); }
      if (l.st !== 'pulse') continue;
      const y0 = l.y - l.h / 2, y1 = l.y + l.h / 2, dir = l.dir;
      for (const e of G.enemies) if (!e.dead && !e.boss && !e.attached && e.y > y0 && e.y < y1) e.x = U.clamp(e.x + dir * R.push * dt, G.B.x0 + 40, G.B.x1 - 40);
      for (const b of G.eshots) if (b.y > y0 && b.y < y1) b.vx = U.clamp(b.vx + dir * R.shot * dt, -900, 900);
      for (const s of G.shots) if (s.y > y0 && s.y < y1 && s.vx !== undefined && !s.orb) s.vx += dir * R.shot * 0.6 * dt;
      if (Math.random() < dt * 30) FX.add({ x: U.rand(G.cam.x - G.viewW / 2, G.cam.x + G.viewW / 2), y: U.rand(y0 + 10, y1 - 10), vx: dir * 900, vy: 0, life: 0.3, max: 0.3, size: 2, color: '#9fc4e8', drag: 0, kind: 'streak' });
    }
  }
  function updSlag(hz, dt) {
    const Q = V.slag, P = G.player;
    hz.t -= dt;
    if (hz.t <= 0) {
      hz.t = (Q.every + U.rand(-0.6, 0.8)) * LL.H32.slow();
      const idle = hz.chans.map((c, i) => i).filter(i => hz.chans[i].st === 'idle' && i !== hz.last);
      U.shuffle(idle).slice(0, 1).forEach(i => { const c = hz.chans[i]; c.st = 'warn'; c.t = c.T = Q.warn * LL.H32.slow(); hz.last = i; });
      play('slag');
    }
    hz.tick -= dt; const tick = hz.tick <= 0; if (tick) hz.tick = 0.25;
    for (const c of hz.chans) {
      c.t -= dt;
      if (c.st === 'warn' && c.t <= 0) { c.st = 'flood'; c.t = Q.flood; tellOnce(hz, 'SLAG SURGE'); G.shake(4); play('slagBurst'); }
      else if (c.st === 'flood' && c.t <= 0) { c.st = 'idle'; }
      if (c.st !== 'flood') continue;
      const x0 = c.x - c.w / 2, x1 = c.x + c.w / 2;
      if (tick) for (const e of G.enemies) if (!e.dead && !e.boss && !e.attached && e.x > x0 - e.r * 0.5 && e.x < x1 + e.r * 0.5) {
        e.hp -= e.max * Q.enemyPct * 0.25; e.flash = 0.05; e.burnT = Math.max(e.burnT || 0, 0.3); e.burn = e.burn || 0;
        if (e.hp <= 0) G.killEnemy(e);
      }
      if (P.x > x0 - P.r * 0.4 && P.x < x1 + P.r * 0.4) { G.hitBy('hazard', 'Slag channel'); G.damagePlayer(pDmg(Q.dmg), c.x, P.y, ['corroded', 2]); }
      if (Math.random() < dt * 40) FX.add({ x: U.rand(x0 + 8, x1 - 8), y: U.rand(G.cam.y - G.viewH / 2, G.cam.y + G.viewH / 2), vx: 0, vy: -60, life: 0.5, max: 0.5, size: 3, color: '#ffb04a', drag: 1, kind: 'streak' });
    }
  }
  const RIFT_TYPES = [['stalker', 2], ['aegis', 1.3], ['sniper', 1.2], ['rammer', 1.2], ['hulk', 1], ['medic', 0.6], ['turret', 0.6]];
  S.riftSquad = (x, y) => {
    const n = 3 + (G.wave >= 15 ? 1 : 0) + U.randi(0, 1), keys = Object.keys(LL.Affix.DEF).filter(k => k !== 'laser');
    for (let i = 0; i < n; i++) {
      const a = i / n * U.TAU, e = E.spawnAt(U.weighted(RIFT_TYPES), x + Math.cos(a) * 40, y + Math.sin(a) * 40);
      e.elite = true; e.hp = e.max = e.max * 2.6; e.r *= 1.25; e.dmg *= 1.3; e.heavy = true; e.rift = true; e.wv = G.mode === 'swarm';
      LL.Affix.roll(e, true);
      if (e.affix) while (e.affix.length < 2) { const k = U.pick(keys.filter(q => !e.affix.includes(q))); if (!k) break; e.affix.push(k); }
    }
    FX.ring(x, y, '#e8483a', 10, 220, 0.6, 6); FX.burst(x, y, '#f0c84a', 18, 1.4); G.shake(6); play('rift');
  };
  function updRift(hz, dt) {
    const Q = V.rift, P = G.player;
    hz.t -= dt;
    if (hz.t <= 0 && !G.boss) {
      hz.t = U.rand(Q.every[0], Q.every[1]) * LL.H32.slow();
      let live = 0; for (const e of G.enemies) if (e.rift && !e.dead) live++;
      if (live < Q.cap) {
        const a = Math.random() * U.TAU, d = U.rand(380, 560);
        hz.rifts.push({ x: U.clamp(P.x + Math.cos(a) * d, G.B.x0 + 120, G.B.x1 - 120), y: U.clamp(P.y + Math.sin(a) * d, G.B.y0 + 120, G.B.y1 - 120), t: 0, T: Q.warn * LL.H32.slow(), done: false, life: Q.warn * LL.H32.slow() + 1.2 });
        play('railhum');
      }
    }
    for (let i = hz.rifts.length - 1; i >= 0; i--) {
      const r = hz.rifts[i]; r.t += dt;
      if (!r.done && r.t >= r.T) { r.done = true; tellOnce(hz, 'DISTORTION RIFT — ELITE SQUAD'); S.riftSquad(r.x, r.y); }
      if (r.t >= r.life) hz.rifts.splice(i, 1);
    }
  }

  // ---------------- commander components ----------------
  const comp = (b, type, hpFrac, extra) => {
    const p = E.make('aegis', b.x, b.y);
    Object.assign(p, { type, parent: b, hp: b.max * hpFrac, max: b.max * hpFrac, r: 18, spd: 0, xp: 0, noLoot: true, attached: true, shield: 0, shieldMax: 0, heavy: true, color: b.color, atk: U.rand(0.8, 2) }, extra);
    return p;
  };
  S.guards = b => G.enemies.filter(o => !o.dead && o.parent === b && (o.type === 'battery' || o.type === 'fpylon' || o.type === 'totem'));
  S.armBatteries = b => {
    for (const side of [-1, 1]) comp(b, 'battery', V.battery, { side, r: 22, color: '#c9a24a' });
    b.guarded = true; b.batt = true;
  };
  S.raiseFreq = b => {
    b.freq = true; b.freqA = Math.random() * U.TAU;
    for (let i = 0; i < 2; i++) comp(b, 'fpylon', V.freq.pylonHp, { orb: i * Math.PI, r: 15, color: '#9fc4e8' });
    LL.UI.banner('FREQUENCY BARRIER — AoE FIELDS −60%', 1.6); play('frequp');
    FX.ring(b.x, b.y, '#9fc4e8', b.r, b.r + 90, 0.5, 5);
  };
  S.dropFreq = (b, why) => {
    if (!b.freq) return;
    b.freq = false; b.freqT = Math.max(6, V.freq.every - V.freq.perSeg * (b.seg || 0));
    b.exposedT = G.time + V.freq.exposed;
    for (const o of G.enemies) if (o.type === 'fpylon' && o.parent === b && !o.dead) { o.dead = true; FX.burst(o.x, o.y, '#9fc4e8', 10, 1); }
    FX.ring(b.x, b.y, '#9fc4e8', b.r, b.r * 3.2, 0.5, 7); FX.ring(b.x, b.y, '#fff4d6', b.r, b.r * 2, 0.3, 3);
    LL.UI.banner(why === 'skill' ? 'BARRIER OVERLOADED — SKILL STRIKE' : 'BARRIER PYLONS DOWN — HULL EXPOSED', 1.4); play('freqbreak'); G.shake(6);
  };
  S.phaseShift = b => {
    b.seg = (b.seg || 0) + 1; b.phInv = G.time + V.phaseInv;
    b.burnT = 0; b.burn = 0; b.fx = null; b.chillT = 0; b.frozenT = 0; // lingering DoT stacks are purged
    b.act = null; b.cool = V.phaseInv + 0.3; b.state = 'chase'; b.cadence = (b.cadence || 1) * 0.9;
    G.shocks.push({ x: b.x, y: b.y, t: 0, T: V.phaseInv, r: V.shockR + b.r, dmg: b.dmg * 1.1, boss: b });
    FX.ring(b.x, b.y, '#fff4d6', b.r, b.r * 2.4, 0.4, 8); FX.ring(b.x, b.y, b.color, b.r, V.shockR, V.phaseInv, 4); G.shake(10); G.hitstop = Math.max(G.hitstop, 0.06);
    LL.UI.banner(b.seg >= 3 ? 'FINAL ARMOR SEGMENT — ' + ROMAN[b.seg + 1] : 'ARMOR SEGMENT ' + ROMAN[b.seg] + ' BREACHED — PHASE ' + ROMAN[b.seg + 1], 1.6);
    play('phaseshift');
    if (b.bossId === 'valiant' && b.seg === 2 && !S.guards(b).some(o => o.type === 'battery')) { S.armBatteries(b); LL.UI.banner('BATTERIES RE-ARMED', 1.2); }
  };

  // ---------------- spawn hooks ----------------
  const initCmd = (e, gated) => {
    if (e.bossId === 'valiant') { e.spd = 30; if (gated !== null) S.armBatteries(e); }
    if (e.bossId === 'nullarch') e.spd = 80;
    if (gated) { e.gates = V.gates.slice(); e.seg = 0; e.freqT = V.freq.first; e.endgame = true; }
  };
  // Commander Hull vs sector.hp: Sector 01–03 keep the linear v1.3 term. Sectors 04–06 enter at ^0.6 in Sector Ops / Swarm
  // (armor gates + shields carry the challenge, not raw Hull) and are capped at the Sector 03 value in Dungeon and Raid,
  // which already scale to live Power / raid tier. Without this, a Sector 05 commander carried ×108 Hull everywhere.
  V.bossHpExp = 0.6; V.capHp = 2.8;
  // v1.4 balance (Frost, 2026-12-06: Cataclysmic Sanctum commanders too spongy at ~40k): Sanctum Hull ×2.2 → ×1.6 Extreme, ×3.0 → ×2.0 Cataclysmic
  Object.assign(LL.V13.sanctum, { overdrive: 1.6, cataclysm: 2.0 });
  S.cmdHpFix = () => {
    const sc = G.sector; if (!sc || !sc.tier) return 1;
    return (G.mode === 'sector' || G.mode === 'swarm') ? Math.pow(sc.hp, V.bossHpExp) / sc.hp : V.capHp / sc.hp;
  };
  const scaleCmd = (e, f) => { e.hp *= f; e.max *= f; for (const p of G.enemies) if (p.parent === e && !p.dead) { p.hp *= f; p.max *= f; } };
  const baseSpawn = E.spawnBoss;
  E.spawnBoss = () => { baseSpawn(); const e = G.boss; if (e && !e.raid) { scaleCmd(e, S.cmdHpFix()); initCmd(e, S.endgame()); } };
  const baseRaid = E.spawnRaidBoss;
  E.spawnRaidBoss = () => { baseRaid(); const e = G.boss; if (e && e.raid) scaleCmd(e, S.cmdHpFix()); };
  const baseLt = E.spawnLieutenant;
  E.spawnLieutenant = () => { baseLt(); const e = G.lts[G.lts.length - 1]; if (e) initCmd(e, null); }; // lieutenants: no gates, no batteries
  const baseDeath = E.onDeath;
  E.onDeath = e => {
    baseDeath(e);
    const b = e.parent; if (!b || b.dead) return;
    if (e.type === 'fpylon' && !G.enemies.some(o => o !== e && !o.dead && o.type === 'fpylon' && o.parent === b)) S.dropFreq(b, 'pylons');
    if (e.type === 'battery') {
      FX.explosion(e.x, e.y, 70, '#ffb04a'); G.shake(5);
      if (!G.enemies.some(o => o !== e && !o.dead && o.type === 'battery' && o.parent === b)) { b.guarded = false; LL.UI.banner('BATTERIES DOWN — REACTOR BRIDGE EXPOSED', 1.6); FX.ring(b.x, b.y, '#d9a227', b.r, 300, 0.5, 6); play('freqbreak'); }
    }
    if (e.type === 'totem') { FX.ring(e.x, e.y, '#ff7a2a', 10, 120, 0.4, 4); }
  };

  // ---------------- damage hooks ----------------
  const isAoE = o => !!(o.blast || o.kind === 'burn' || o.silent || o.field);
  const baseGate = E.bossGate;
  E.bossGate = (e, dmg) => {
    dmg = baseGate(e, dmg);
    if (!e.gates) return dmg;
    const thr = e.gates[e.seg || 0];
    if (thr !== undefined && e.hp - dmg <= e.max * thr) { dmg = Math.max(0, e.hp - e.max * thr); S.phaseShift(e); }
    return dmg;
  };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    if (e.phInv > G.time) return 0; // phase-transition invulnerability
    if (e.freq) {
      if (G.inSkill || (G.skillWinT > G.time && o.kind === 'evo')) S.dropFreq(e, 'skill');
      else if (isAoE(o)) dmg *= 1 - V.freq.aoeCut;
    }
    if (e.exposedT > G.time) dmg *= V.freq.exposedMul;
    if (e.nullT > G.time) { if (G.inSkill || (G.skillWinT > G.time && o.kind === 'evo')) S.breakNull(e); else dmg *= 0.15; }
    if (e.type === 'totem' && e.tshield > 0) { const a = Math.min(e.tshield, dmg * (o.blast ? 2 : 1)); e.tshield -= a; dmg -= a / (o.blast ? 2 : 1); e.shieldFlash = 0.1; if (e.tshield <= 0) { FX.ring(e.x, e.y, '#ffd36b', e.r, e.r * 2.4, 0.3, 3); play('block'); } if (dmg <= 0) return 0; }
    if (e.type === 'decoy') { const x = e.x, y = e.y; G.killEnemy(e); FX.ring(x, y, '#e8483a', 6, 60, 0.25, 3); return 0; }
    return baseHurt(e, dmg, o);
  };
  // auto-aim prefers live commander components (batteries, barrier pylons, repair totems) so they can be broken deliberately
  const baseFind = G.findTarget;
  G.findTarget = (x, y, range) => {
    const b = G.boss;
    if (b && !b.dead && (b.batt || b.freq || b.totems)) {
      let best = null, bd = range * range;
      for (const o of G.enemies) if (!o.dead && o.parent === b && (o.type === 'battery' || o.type === 'fpylon' || o.type === 'totem')) { const d = U.dist2(x, y, o.x, o.y); if (d < bd) { bd = d; best = o; } }
      if (best) return best;
    }
    return baseFind(x, y, range);
  };
  // skill strikes: hits during the activation call or within 1.8 s (evolution-damage) count as a skill hit
  const baseUse = LL.Skills.use;
  LL.Skills.use = i => {
    const s = LL.Skills.slots[i], ready = s && s.cd <= 0 && G.state === 'run';
    if (ready) { G.skillWinT = G.time + 1.8; G.inSkill = true; }
    try { baseUse(i); } finally { G.inSkill = false; }
  };

  // ---------------- commander acts ----------------
  const A = E.ACTS, A2 = E.ACTS2;
  A.valiant = [['broadside', 1.3], ['lanes', 1], ['salvo', 0.8]]; A2.valiant = [['flak', 1.1], ['barrage', 0.8]];
  A.vulcan9 = [['totems', 0.9], ['grid', 1.4], ['ring', 0.7]]; A2.vulcan9 = [['grid2', 1.3], ['slamzones', 0.7]];
  A.nullarch = [['blink', 1.3], ['gravflip', 1], ['fan', 0.6]]; A2.nullarch = [['collapse', 1.1], ['decoys', 0.9]];
  const SEG = { valiant: [['broadside2', 1.2]], vulcan9: [['gridstorm', 1.3], ['totems', 0.6]], nullarch: [['lockdown', 1.3], ['blink', 0.6]] };
  E.segActs = e => (e.seg >= 2 && SEG[e.bossId]) ? SEG[e.bossId] : (e.seg >= 3 && e.endgame ? [['ring', 0.6], ['fan', 0.6]] : []);
  const cutter = (ax, p, v, T, dur, dmg) => { if (G.cutters.length < LL.LIST_CAPS.cutters) G.cutters.push({ ax, p, v, t: 0, T, dur, w: 13, dmg }); };
  function grid(e, n, sp) {
    const P = G.player, d = e.dmg * 0.8;
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1, off = 520 + i * 90;
      cutter('x', P.x - s * off, s * sp, 1.0 + i * 0.08, 4.2, d); // vertical line sweeping along x
      cutter('y', P.y - s * off, s * sp, 1.0 + i * 0.08, 4.2, d); // horizontal line sweeping along y
    }
    play('cutter');
  }
  E.customAct = (e, dt, d, dx, dy, done) => {
    const P = G.player;
    switch (e.act) {
      case 'broadside': case 'broadside2': {
        const waves = e.act === 'broadside2' ? 6 : 3;
        if (e.sub < waves && e.actT > e.sub * 0.42) {
          if (e.act === 'broadside2') e.ang += 0.5;
          for (const side of [-1, 1]) for (let k = -3; k <= 3; k++) {
            const bx = e.x + Math.cos(e.ang) * k * e.r * 0.28, by = e.y + Math.sin(e.ang) * k * e.r * 0.28;
            E.bullet(bx, by, e.ang + side * Math.PI / 2 + k * 0.04, 260, e.dmg * 0.5, 7);
          }
          e.sub++; play('shell'); G.shake(2);
        }
        if (e.actT > waves * 0.42 + 0.6) done(1.1); return true; }
      case 'flak':
        if (e.sub < 3 && e.actT > e.sub * 0.5) { for (let i = 0; i < 5; i++) { const a = i / 5 * U.TAU + e.sub; E.shell(e.x, e.y, P.x + Math.cos(a) * 140, P.y + Math.sin(a) * 140, 1.1, 75, e.dmg); } e.sub++; }
        if (e.actT > 2.4) done(1.0); return true;
      case 'totems':
        if (e.sub === 0) {
          e.sub = 1; let live = 0; for (const o of G.enemies) if (o.type === 'totem' && o.parent === e && !o.dead) live++;
          const want = Math.min(3, (e.seg >= 2 ? 3 : 2)) - live;
          for (let i = 0; i < want; i++) { const a = Math.random() * U.TAU, t = comp(e, 'totem', V.totem, { r: 20, color: '#ffb04a' }); t.x = U.clamp(e.x + Math.cos(a) * 230, G.B.x0 + 80, G.B.x1 - 80); t.y = U.clamp(e.y + Math.sin(a) * 230, G.B.y0 + 80, G.B.y1 - 80); t.tshield = t.tshieldMax = t.max * 0.6; t.static = true; FX.ring(t.x, t.y, '#ffb04a', 6, 90, 0.4, 4); }
          e.totems = true; if (want > 0) { LL.UI.banner('REPAIR TOTEMS DEPLOYED', 1.2); play('pylon'); }
        }
        if (e.actT > 0.9) done(0.9); return true;
      case 'grid': if (e.sub === 0) { e.sub = 1; grid(e, 2, 230); } if (e.actT > 2.6) done(1.1); return true;
      case 'grid2': if (e.sub === 0) { e.sub = 1; grid(e, 3, 280); } if (e.actT > 2.8) done(1.0); return true;
      case 'gridstorm':
        if (e.sub < 2 && e.actT > e.sub * 1.6) { e.sub++; grid(e, 2, 320); }
        if (e.actT > 4.4) done(1.2); return true;
      case 'blink':
        if (e.sub === 0) {
          e.sub = 1; const a = Math.atan2(dy, dx) + Math.PI + U.rand(-0.9, 0.9);
          e.bx = U.clamp(P.x + Math.cos(a) * 280, G.B.x0 + 90, G.B.x1 - 90); e.by = U.clamp(P.y + Math.sin(a) * 280, G.B.y0 + 90, G.B.y1 - 90);
          G.blinkTel = { x: e.bx, y: e.by, t: 0, T: 0.7, r: e.r }; play('phaseUp');
        }
        if (e.sub === 1 && e.actT > 0.7) {
          e.sub = 2; const ox = e.x, oy = e.y; S.decoy(e, ox, oy, 6);
          if (e.seg >= 1) S.decoy(e, e.bx + U.rand(-260, 260), e.by + U.rand(-260, 260), 6);
          FX.burst(ox, oy, e.color, 16, 1.2); e.x = e.bx; e.y = e.by; G.blinkTel = null; FX.ring(e.x, e.y, '#fff4d6', 6, 120, 0.3, 5); play('blink');
          for (let i = 0; i < 16; i++) E.bullet(e.x, e.y, i / 16 * U.TAU, 220, e.dmg * 0.5, 7);
        }
        if (e.actT > 1.4) done(0.9); return true;
      case 'decoys':
        if (e.sub === 0) { e.sub = 1; for (let i = 0; i < 3; i++) { const a = i / 3 * U.TAU + Math.random(); S.decoy(e, P.x + Math.cos(a) * 340, P.y + Math.sin(a) * 340, 10); } play('blink'); }
        if (e.actT > 1.0) done(1.0); return true;
      case 'gravflip':
        if (e.sub === 0) { e.sub = 1; G.gflip = { boss: e, t: 0, pull: 1.8, push: 1.4 }; LL.UI.banner('GRAVITY INVERSION', 1.2); play('gravflip'); }
        if (e.sub === 1 && e.actT > 1.8) { e.sub = 2; for (let i = 0; i < 20; i++) E.bullet(e.x, e.y, i / 20 * U.TAU + 0.15, 240, e.dmg * 0.5, 7); play('gravflip'); }
        if (e.actT > 3.4) done(1.1); return true;
      case 'collapse':
        if (e.sub === 0) { e.sub = 1; const R = [230, 150, 70]; R.forEach((r, k) => { for (let i = 0; i < 8; i++) { const a = i / 8 * U.TAU + k * 0.4; E.groundBlast(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r, 85, 1.0 + k * 0.45, e.dmg); } }); play('barrage'); }
        if (e.actT > 2.4) done(1.0); return true;
      case 'lockdown':
        if (e.sub === 0) { e.sub = 1; e.nullT = G.time + 3; LL.UI.banner('NULL FIELD — INTERRUPT WITH A SKILL (1–4)', 1.8); play('frequp'); }
        if (e.sub === 1 && !(e.nullT > G.time)) {
          e.sub = 2;
          if (!e.nullBroken) { for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) E.bullet(e.x, e.y, i / 26 * U.TAU + k * 0.12, 200 + k * 70, e.dmg * 0.6, 8); FX.ring(e.x, e.y, '#e8483a', e.r, 520, 0.6, 8); G.shake(10); play('phaseshift'); }
          e.nullBroken = false;
        }
        if (e.actT > 3.6) done(1.1); return true;
    }
    return false;
  };
  S.breakNull = e => { e.nullT = 0; e.nullBroken = true; e.stunT = 0; e.exposedT = G.time + 4; e.act = null; e.cool = 2; LL.UI.banner('NULL FIELD INTERRUPTED — +25% DAMAGE TAKEN', 1.4); play('freqbreak'); FX.ring(e.x, e.y, '#fff4d6', e.r, e.r * 3, 0.4, 6); };
  S.decoy = (b, x, y, life) => {
    let n = 0; for (const o of G.enemies) if (o.type === 'decoy' && !o.dead) n++; if (n >= 6) return;
    const p = comp(b, 'decoy', V.decoyHp, { r: b.r, color: b.color, life, atk: U.rand(1.2, 2.2), attached: true });
    p.x = U.clamp(x, G.B.x0 + 80, G.B.x1 - 80); p.y = U.clamp(y, G.B.y0 + 80, G.B.y1 - 80); p.ang = 0;
  };

  // ---------------- per-frame (after the hostile update) ----------------
  function updComponents(dt) {
    const P = G.player;
    for (const o of G.enemies) {
      if (o.dead || !o.parent) continue;
      const b = o.parent;
      if (o.type === 'battery' || o.type === 'fpylon' || o.type === 'totem' || o.type === 'decoy') { if (!b || b.dead) { o.dead = true; continue; } }
      else continue;
      if (o.type === 'battery') {
        const a = b.ang + o.side * Math.PI / 2; o.x = b.x + Math.cos(a) * (b.r * 0.78); o.y = b.y + Math.sin(a) * (b.r * 0.78);
        o.ang = Math.atan2(P.y - o.y, P.x - o.x); o.atk -= dt;
        if (o.atk <= 0) { o.atk = b.seg >= 2 ? 1.5 : 2.2; o.burst = 3; o.bt = 0; }
        if (o.burst > 0 && (o.bt -= dt) <= 0) { o.burst--; o.bt = 0.12; E.bullet(o.x, o.y, o.ang + U.rand(-0.05, 0.05), 340, b.dmg * 0.45, 6); play('shell'); }
      } else if (o.type === 'fpylon') {
        b.freqA = (b.freqA || 0) + dt * 0.55; const a = b.freqA + o.orb; o.x = b.x + Math.cos(a) * (b.r + 80); o.y = b.y + Math.sin(a) * (b.r + 80);
      } else if (o.type === 'totem') {
        if (!(b.phInv > G.time)) { const cap = ((b.gates && b.gates[(b.seg || 0) - 1]) || 1) * b.max; b.hp = Math.min(cap, b.hp + b.max * V.totemHeal * dt); }
        if (o.tshield < o.tshieldMax && (o.tsr = (o.tsr || 0) + dt) > 4) { o.tsr = 0; o.tshield = o.tshieldMax; }
      } else if (o.type === 'decoy') {
        o.life -= dt; if (o.life <= 0) { o.dead = true; FX.burst(o.x, o.y, o.color, 8, 0.8); continue; }
        o.ang = Math.atan2(P.y - o.y, P.x - o.x); o.atk -= dt;
        if (o.atk <= 0) { o.atk = U.rand(1.6, 2.4); for (let i = -2; i <= 2; i++) E.bullet(o.x, o.y, o.ang + i * 0.16, 250, b.dmg * 0.35, 6); }
      }
    }
    if (G.boss && G.boss.totems && !G.enemies.some(o => o.type === 'totem' && !o.dead && o.parent === G.boss)) G.boss.totems = false;
  }
  function updCmd(b, dt) {
    if (!b || b.dead || !b.gates) return;
    // DoT ticks bypass the damage gate: snap to the gate and shift
    const thr = b.gates[b.seg || 0];
    if (thr !== undefined && b.hp <= b.max * thr && !(b.phInv > G.time)) { b.hp = b.max * thr; S.phaseShift(b); }
    if (b.phInv > G.time) b.act = null;
    if (!b.freq && !(b.phInv > G.time)) { b.freqT -= dt; if (b.freqT <= 0) S.raiseFreq(b); }
  }
  function updShocks(dt) {
    const P = G.player;
    for (let i = G.shocks.length - 1; i >= 0; i--) {
      const s = G.shocks[i]; s.t += dt;
      if (s.boss && !s.boss.dead) { s.x = s.boss.x; s.y = s.boss.y; }
      if (s.t >= s.T) {
        FX.ring(s.x, s.y, '#fff4d6', 20, s.r, 0.35, 10); FX.ring(s.x, s.y, '#e8483a', 20, s.r * 1.1, 0.5, 5); G.shake(12); play('riftBlast', true);
        if (U.dist2(s.x, s.y, P.x, P.y) < (s.r + P.r) ** 2) { G.hitBy('shock', s.boss); G.damagePlayer(s.dmg, s.x, s.y, ['jammed', 2]); }
        for (const e of G.eshots) if (U.dist2(s.x, s.y, e.x, e.y) < s.r * s.r) e.life = 0;
        G.shocks.splice(i, 1);
      }
    }
  }
  function updCutters(dt) {
    const P = G.player;
    for (let i = G.cutters.length - 1; i >= 0; i--) {
      const c = G.cutters[i]; c.t += dt;
      if (c.t > c.T + c.dur) { G.cutters.splice(i, 1); continue; }
      if (c.t <= c.T) continue;
      c.p += c.v * dt;
      const q = c.ax === 'x' ? P.x : P.y;
      if (Math.abs(q - c.p) < c.w + P.r * 0.7) { G.hitBy('grid', G.boss); G.damagePlayer(c.dmg, c.ax === 'x' ? c.p : P.x, c.ax === 'x' ? P.y : c.p, ['jammed', 2]); }
    }
  }
  function updGrav(dt) {
    const g = G.gflip, P = G.player; if (!g) return;
    g.t += dt; const b = g.boss;
    if (!b || b.dead || g.t > g.pull + g.push) { G.gflip = null; return; }
    if (P.dashT > 0) return;
    const dx = b.x - P.x, dy = b.y - P.y, d = Math.hypot(dx, dy) || 1, k = LL.Loadout.anchored() ? 0.45 : 1;
    const f = (g.t < g.pull ? 250 : -330) * k * (g.t < g.pull ? Math.min(1, d / 140) : 1);
    P.x = U.clamp(P.x + dx / d * f * dt, G.B.x0 + 40 + P.r, G.B.x1 - 40 - P.r); P.y = U.clamp(P.y + dy / d * f * dt, G.B.y0 + 40 + P.r, G.B.y1 - 40 - P.r);
  }
  const baseUpd = E.update;
  E.update = dt => {
    const purge = G.purgeHostiles;
    if (G.boss && G.boss.gates) { const b = G.boss, thr = b.gates[b.seg || 0]; if (thr !== undefined && b.hp <= b.max * thr && !(b.phInv > G.time)) { b.hp = b.max * thr; S.phaseShift(b); } }
    baseUpd(dt);
    if (!G.cutters) return; // menu backdrop / pre-run
    updComponents(dt); updCmd(G.boss, dt); updShocks(dt); updCutters(dt); updGrav(dt);
    if (G.blinkTel) G.blinkTel.t += dt;
    if (G.state === 'run') for (const hz of [G.hz, G.hz2]) { if (!hz) continue; if (hz.kind === 'rail') updRail(hz, dt); else if (hz.kind === 'slag') updSlag(hz, dt); else if (hz.kind === 'rift') updRift(hz, dt); } // v1.9: G.hz2 = second hazard on the Sector 10 mega map
    if (purge) { G.cutters.length = 0; G.shocks.length = 0; G.gflip = null; } // revive / raid-win purge
  };
  const baseChoosePush = G.choosePush;
  G.choosePush = () => { if (G.cutters) { G.cutters.length = 0; G.shocks.length = 0; G.gflip = null; } baseChoosePush(); };

  // ---------------- loot ----------------
  const baseKilled = G.onBossKilled;
  G.onBossKilled = e => {
    G.cutters.length = 0; G.shocks.length = 0; G.gflip = null; G.blinkTel = null;
    for (const o of G.enemies) if (o.parent === e && !o.dead) o.dead = true;
    baseKilled(e);
    const L = S.endgame() && G.sector.loot; if (!L) return;
    const sv = LL.Save.data, n = U.randi(L.cores[0], L.cores[1]), v = U.randi(L.cores[0], L.cores[1]);
    sv.account.solar += n; sv.account.voidc += v;
    const luck = G.run.mult * (1 + G.wave / 12), mi = Math.random() < L.mythic ? 4 : L.gearMin;
    G.drops.push({ type: 'gear', x: e.x - 30, y: e.y + 20, item: LL.Gear.make(LL.Gear.rollRarity(luck, mi)), mag: true });
    if (LL.TechParts) LL.TechParts.dropFromBoss(L.parts);
    LL.UI.toast('Endgame cache: +' + n + ' Divine, +' + v + ' Void Cores');
  };
})(window.LL);


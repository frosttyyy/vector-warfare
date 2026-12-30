// LAST LIGHT v0.3 — run state, player, damage, pickups, waves, run end/banking
(function (LL) {
  const U = LL.U, FX = LL.FX;
  const G = LL.G = { state: 'menu', W: 2400, H: 2400, viewW: 1280, viewH: 720, B: { x0: 0, y0: 0, x1: 2400, y1: 2400 } }; // B = playable bounds (dungeon rooms shrink it)
  const play = (n, a) => LL.Audio.play(n, a);

  G.xpNeed = l => Math.round(4 + l * 3.5 + Math.pow(l, 1.5));

  G.newRun = () => {
    const save = LL.Save.data;
    G.gear = LL.Gear.aggregate(save);
    G.mods = G.gear.mods;
    G.meta = LL.Meta.bonus(); G.diff = LL.Meta.difficulty(); G.op = LL.Meta.operator();
    G.passives = {}; G.syn = new Set();
    G.sector = LL.Meta.sector();
    // Primary weapon blueprint + rarity tier perks
    const pw = G.makeWeapon(LL.Meta.startWeapon()), tier = LL.RARITIES.indexOf(G.gear.weaponRarity);
    if (tier >= 1) pw.rateMul = 1.15;
    if (tier >= 2) pw.lv = 2;
    pw.lv = Math.min(5, pw.lv + LL.Ascend.startLv()); // Core Ascension: Vanguard Start
    if (tier >= 3) pw.extraN = 1;
    if (tier >= 4) { pw.mythic = true; pw.procT = 6; }
    G.weapons = [pw];
    if (G.op.weapon && G.op.weapon !== pw.id) G.weapons.push(G.makeWeapon(G.op.weapon)); // operator signature weapon
    G.player = { x: G.W / 2, y: G.H / 2, r: G.op.r, still: 0, charge: 0, gunShots: 0, vx: 0, vy: 0, hp: 150, maxHp: 150, shield: 0, face: 0, dashT: 0, dashCd: 0, dashDX: 1, dashDY: 0, inv: 0, lvl: 1, xp: 0, shotCount: 0, staticT: 2.5, trailT: 0, hurtFlash: 0 };
    G.enemies = []; G.shots = []; G.eshots = []; G.shells = []; G.pools = []; G.gems = []; G.drops = []; G.mines = []; G.lanes = []; G.wells = []; G.bolts = []; G.beams = []; G.ions = []; G.revived = false; G.loopBudget = 1.5;
    G.zones = []; if (G.sector.ice) for (let i = 0; i < 14; i++) G.zones.push({ x: U.rand(200, G.W - 200), y: U.rand(200, G.H - 200), r: U.rand(90, 170) });
    G.mode = ['raid', 'swarm', 'dungeon'].includes(save.settings.mode) ? save.settings.mode : 'sector';
    G.B = { x0: 0, y0: 0, x1: G.W, y1: G.H }; G.dg = null; if (LL.Dungeon) LL.Dungeon.mapOpen = false; LL.Skills.reset();
    const startWave = G.mode === 'raid' ? 1 : G.mode === 'dungeon' ? LL.Dungeon.waveFor(save.settings.depth || 1) : LL.Meta.portalWave(LL.Meta.power(LL.Meta.preRunStats()));
    G.wave = startWave; G.waveT = 0; G.waveLen = G.mode === 'raid' ? LL.RAID.waveLen : 30; G.spawnAcc = 0; G.boss = null; G.bossWarn = 0; G.time = 0; G.introDone = false;
    G.miniNext = startWave + U.randi(2, 3); G.miniT = -1; G.lts = []; G.raid = null; G.lasers = []; G.pylons = []; G.purgeHostiles = false;
    G.sm = { state: 'dump', t: 1.0, alive: 0, cleared: 0 }; if (G.mode === 'swarm') G.introDone = true; // Swarm Mode: whole wave dumped at once
    G.kills = 0; G.run = { scrap: 0, gear: [], mult: G.diff.luck * G.meta.luck, pushes: 0, bossKills: 0, keys: 0 };
    G.swarm = { state: 'idle', t: 0, left: 0, ang: 0, alive: 0 }; G.dashBuf = 0; G.freeRerolls = G.meta.freeRerolls; G.locked = null;
    G.hitstop = 0; G.shakeX = 0; G.shakeY = 0; G.shakeMag = 0;
    G.lastAim = null; G.extractDelay = 0;
    const portalLv = G.mode === 'raid' || G.mode === 'dungeon' ? 0 : LL.Meta.portalLevels(startWave);
    G.run.portal = startWave; G.player.lvl += portalLv;
    G.pendingLevels = G.meta.startLv + portalLv; G.afterDraft = null; G.rerolls = 0; G.xpChain = 0; G.xpChainT = 0;
    G.cam = { x: G.player.x, y: G.player.y };
    FX.clear();
    LL.Loadout.start(); G.rifts = []; G.pshells = []; G.ovfN = 0;
    G.recalc(true);
    G.player.hp = G.stats.maxHp;
    if (G.mode === 'dungeon') { G.introDone = true; LL.Dungeon.start(save.settings.depth || 1); }
    G.player.deb = {}; G.player.debMax = {}; G.player.recoil = 0; G.player.calm = 0; G.eraCd = 0;
    if (G.mods.has('era')) G.player.shield = G.player.maxHp * LL.ERA_SHIELD; // v0.3.4: ERA Plating carries its own small shield
    // Portal auto-draft: resolve the skipped-wave levels instantly with the build heuristic
    G.briefLeft = G.pendingLevels;
    if (portalLv > 0 && save.settings.autoDraftPortal) { const got = LL.Drafts.autoDraft(portalLv); G.pendingLevels -= portalLv; G.briefLeft = G.pendingLevels; G.recalc(); G.player.hp = G.stats.maxHp; LL.UI.toast('Auto-drafted ' + got.length + ' levels'); }
    G.state = 'run';
    LL.Save.data.stats.runs++;
    LL.UI.showHUD(true);
    if (G.mode === 'dungeon') { /* banner set by Dungeon.start */ }
    else if (G.mode === 'swarm') LL.UI.banner('SWARM MODE — WAVE ' + startWave, 2);
    else if (G.mode === 'raid') { LL.Enemies.spawnRaidBoss(); LL.UI.banner('RAID — ' + LL.Meta.raidTier().name.toUpperCase(), 2.4); LL.Audio.play('raidHorn'); }
    if (G.mode === 'sector') LL.UI.banner(startWave > 1 ? 'PORTAL DROP — WAVE ' + startWave : 'SECTOR ' + G.sector.num + ' — ' + G.sector.name.toUpperCase(), 2);
  };

  G.makeWeapon = id => ({ id, lv: 1, evo: false, rateMul: 1, extraN: 0, proc: 0, cd: 0.25, burstLeft: 0, burstT: 0, burstAng: 0, orbA: 0, arcT: 0, hits: new Map() });
  G.weaponDef = w => w.evo ? LL.EVOLVED[LL.WEAPONS[w.id].evo] : LL.WEAPONS[w.id];

  G.recalc = (initial) => {
    const p = G.passives, g = G.gear, m = G.meta, acc = LL.Save.lvlSum(), L = k => p[k] || 0;
    const prevMax = G.stats ? G.stats.maxHp : LL.BASE_HULL;
    G.stats = {
      dmg: 1 + g.dmg + 0.08 * L('thermite') + 0.01 * (acc - 1) + m.dmg,
      rate: 1 + g.rate + 0.07 * L('coil') + 0.05 * L('capacitor') + m.rate,
      cdr: Math.min(0.5, m.cdr + g.cdr),
      crit: 0.05 + g.crit + 0.05 * L('optics') + 0.04 * L('sensor') + m.crit,
      critMul: 2 + m.critMul + g.critdmg + 0.1 * L('sensor'),
      elite: g.elite + (G.mods.has('executioner') ? 0.4 : 0),
      range: 1 + 0.08 * L('optics') + g.range,
      pickup: 120 * (1 + g.pickup + 0.3 * L('magnet') + m.pickup),
      xpMul: (1 + 0.04 * L('magnet')) * G.diff.xp ** 0.25,
      maxHp: Math.round((LL.BASE_HULL + g.hp + 15 * L('mesh') + m.hp) * m.hpMul), // v1.9: base Hull 150 (LL.BASE_HULL)
      armor: Math.min(0.75, g.armor + 0.02 * L('mesh') + m.armor),
      regen: g.regen,
      move: LL.MOVE * (1 + g.move + 0.09 * L('servo') + m.move),
      dashCd: 1.5 * (1 - Math.min(0.6, g.dashcd + 0.06 * L('servo') + m.dashcd)),
      ignite: 0.08 * L('thermite'),
      area: 1 + 0.1 * L('containment'), dur: 1 + 0.08 * L('containment'),
      zap: 1 + 0.12 * L('capacitor'),
      projSpd: 1 + 0.1 * L('gyro') + g.projspd, bonusPierce: Math.floor(L('gyro') / 2),
      spray: 1 + 0.1 * L('tank'), chill: 1 + 0.1 * L('tank')
    };
    G.stats.dmg *= LL.Ascend.dmgMul() * (G.run && G.run.tithe ? 1.35 : 1) * (m.dmgMul || 1); // Vector Amplification; Blood Tithe; v1.1 class ATK
    if (G.run && G.run.tithe) { G.stats.crit += 0.15; G.stats.maxHp = Math.round(G.stats.maxHp * 0.75); }
    if (G.mode === 'dungeon') { G.stats.move *= 1.6; G.stats.dashCd *= 0.5; } // DUNGEON OVERDRIVE mobility buff
    G.stats.weapons = G.weapons.reduce((a, w) => a + (w.evo ? 8 : w.lv), 0) + 0.3 * Object.values(p).reduce((a, b) => a + b, 0);
    if (!initial && G.stats.maxHp > prevMax) G.player.hp += G.stats.maxHp - prevMax;
    LL.Loadout.applyStats(G.stats);
    G.player.maxHp = G.stats.maxHp;
    G.player.hp = Math.min(G.player.hp, G.player.maxHp);
  };
  G.fireRateMul = () => Math.min(LL.RATE_CAP, (LL.Status.pHas('jammed') ? 0.65 : 1) * G.stats.rate / (1 - G.stats.cdr) * (G.mods.has('redline') && G.player.hp < G.player.maxHp * 0.35 ? 1.35 : 1) * (G.mods.has('overclock') && G.player.still > 0.25 ? 1.25 : 1));
  // per-weapon cooldown tick multiplier: capped so the effective interval never drops below LL.CD_FLOOR
  G.cdTick = (w, cd) => Math.min(G.fireRateMul() * (w.rateMul || 1), LL.RATE_CAP * (G.odMul ? G.odMul() : 1), Math.max(1, cd / LL.CD_FLOOR));
  // ---------- targeting ----------
  G.findTarget = (x, y, range) => {
    const r2 = range * range;
    for (const l of G.lts) if (!l.dead && U.dist2(x, y, l.x, l.y) < r2) return l;
    if (G.boss && !G.boss.dead && U.dist2(x, y, G.boss.x, G.boss.y) < r2) return G.boss;
    let best = null, bd = r2;
    for (const e of G.enemies) { if (e.dead) continue; const d = U.dist2(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
    return best;
  };
  G.mouseWorld = () => { const pd = LL.Input.pad; if (LL.Input.device === 'pad' && pd) { const a = pd.aim === null ? G.player.face || 0 : pd.aim; return { x: G.player.x + Math.cos(a) * 300, y: G.player.y + Math.sin(a) * 300 }; } const r = (LL.Render && LL.Render.rect) || { x: 0, y: 0 }; return { x: (LL.Input.mouse.x - r.x) / (G.zoom || 1) + G.cam.x - G.viewW / 2, y: (LL.Input.mouse.y - r.y) / (G.zoom || 1) + G.cam.y - G.viewH / 2 }; }; // CSS px -> 1080-reference view units
  // Returns aim angle or null (do not fire) according to the selected targeting mode.
  G.aim = range => {
    const P = G.player, mode = LL.Save.data.settings.aimMode;
    if (mode === 'auto') {
      const t = G.findTarget(P.x, P.y, range);
      return t ? Math.atan2(t.y - P.y, t.x - P.x) : null;
    }
    const m = G.mouseWorld(), a = Math.atan2(m.y - P.y, m.x - P.x);
    if (mode === 'autofire') return a;
    return LL.Input.firing() ? a : null;
  };

  // ---------- spatial grid ----------
  // A flat table of 256 x 256 cells around the origin (wider than any arena), one array per cell. Hundreds of shots ask it every step.
  const CELL = 80, W = 256, H = W / 2, grid = new Array(W * W).fill(null), used = [];
  const at = v => { const c = Math.floor(v / CELL) + H; return c < 0 ? 0 : c >= W ? W - 1 : c; };
  let gx0 = 0, gx1 = -1, gy0 = 0, gy1 = -1; // the part of the table that holds hostiles
  G.buildGrid = () => {
    for (const c of used) c.length = 0; used.length = 0; gx0 = gy0 = W; gx1 = gy1 = -1;
    for (const e of G.enemies) {
      if (e.dead) continue;
      const cx = at(e.x), cy = at(e.y), k = cx * W + cy, c = grid[k] || (grid[k] = []); if (!c.length) used.push(c); c.push(e);
      if (cx < gx0) gx0 = cx; if (cx > gx1) gx1 = cx; if (cy < gy0) gy0 = cy; if (cy > gy1) gy1 = cy;
    }
  };
  // view culling helper for the renderer
  G.vis = (x, y, p) => Math.abs(x - G.cam.x) < G.viewW / 2 + (p || 60) && Math.abs(y - G.cam.y) < G.viewH / 2 + (p || 60);
  G.query = (x, y, r, out) => {
    out = out || []; out.length = 0; const R = r + 50;
    const x0 = Math.max(gx0, at(x - R)), x1 = Math.min(gx1, at(x + R)), y0 = Math.max(gy0, at(y - R)), y1 = Math.min(gy1, at(y + R));
    for (let cx = x0; cx <= x1; cx++) for (let k = cx * W + y0, end = cx * W + y1; k <= end; k++) { const c = grid[k]; if (c) for (let i = 0; i < c.length; i++) out.push(c[i]); }
    return out;
  };

  // ---------- feel ----------
  G.shake = (mag, ang) => {
    const s = LL.Save.data.settings.shake; if (!s) return;
    const a = ang === undefined ? Math.random() * U.TAU : ang;
    G.shakeX += Math.cos(a) * mag * s; G.shakeY += Math.sin(a) * mag * s;
    G.shakeMag = Math.min(18, G.shakeMag + mag * 0.4 * s);
  };

  // ---------- damage ----------
  G.rollCrit = () => Math.random() < G.stats.crit;
  G.hurtEnemy = (e, dmg, o = {}) => {
    if (e.dead) return 0;
    dmg *= LL.Status.takenMul(e);
    dmg = LL.Loadout.modHit(e, dmg, o);
    if (o.status) LL.Status.apply(e, o.status[0], o.status[1], o.status[2]);
    if (G.syn.has('frostbite') && (e.chillT > 0 || e.frozenT > 0 || e.stunT > 0)) dmg *= 1.25;
    if (e.boss || e.elite) dmg *= 1 + G.stats.elite;
    if (e.boss) dmg *= (1 - (e.mini ? 0.5 : 1) * ((G.diff.armor !== undefined ? G.diff.armor : LL.BOSS_ARMOR) + 0.04)) * (1 - (e.apex ? LL.APEX.dr : 0)) * (e.guarded ? (e.raid ? LL.RAID.ltGuard : 0.25) : 1);
    if (e.drT > 0) dmg *= 0.55; // Aegis Medic tether
    if (e.vent > 0 && o.crit) dmg *= 1.5; // Furnace Architect heat-vent punish window
    if (G.syn.has('thermalshock') && (o.blast || o.kind === 'burn') && (e.chillT > 0 || e.frozenT > 0)) {
      e.chillT = 0; e.frozenT = 0; dmg += 30 * G.stats.dmg + Math.min(e.max * 0.08, 400);
      FX.ring(e.x, e.y, '#f2f7f0', e.r, e.r * 3, 0.3, 4); FX.burst(e.x, e.y, '#f2f7f0', 10, 1); play('shatter');
    }
    if (e.boss && e.v12 && !e.mini && !e.lieutenant) dmg = LL.Enemies.bossGate(e, dmg); // v1.2 commander durability gates
    const dealt = Math.min(dmg, Math.max(0, e.hp));
    e.hp -= dmg; e.flash = 0.07;
    if (LL.Save.data.settings.damageNumbers) FX.num(e.x, e.y - e.r, dmg, o.overcrit ? 'over' : o.crit ? 'crit' : o.kind || 'norm', e);
    if (o.crit && G.mods.has('siphon') && !LL.Status.pHas('corroded') && G.player.shield < G.player.maxHp * 0.3) G.player.shield = Math.min(G.player.maxHp * 0.3, G.player.shield + 1); // never trims overcharge above the cap
    if (o.kx) { const kb = e.boss ? 0.08 : e.heavy ? 0.45 : 1; e.kbx += o.kx * kb; e.kby += o.ky * kb; }
    if (o.ignite || (o.canIgnite && Math.random() < G.stats.ignite)) { e.burnT = 2.6; e.burn = Math.max(e.burn || 0, (5 + G.wave * 0.8) * G.stats.dmg); }
    if (o.crit) play('crit'); else if (!o.silent) play('hit');
    if (e.hp <= 0) G.killEnemy(e);
    LL.Loadout.afterHit(e, o);
    return dealt;
  };
  G.killEnemy = e => {
    if (e.dead) return;
    e.dead = true; G.kills++; LL.Loadout.onKill(e);
    FX.burst(e.x, e.y, e.color, e.heavy ? 22 : 10, e.heavy ? 1.4 : 1);
    play('kill');
    if (e.heavy) { G.hitstop = Math.max(G.hitstop, 0.045); FX.explosion(e.x, e.y, e.r * 2, e.color); G.shake(4); }
    LL.Weapons.onKill && LL.Weapons.onKill(e);
    if (G.syn.has('cascade') && e.burnT > 0) G.blast(e.x, e.y, 70 + e.r, 28 * G.stats.dmg + G.wave * 3, LL.PAL.burn);
    LL.Enemies.onDeath && LL.Enemies.onDeath(e);
    if (e.boss) { if (e.mini) G.onMiniKilled(e); else if (e.lieutenant) G.onLieutenantKilled(e); else if (e.raid) G.onRaidBossKilled(e); else G.onBossKilled(e); return; }
    if (e.noLoot) return;
    G.dropGem(e.x, e.y, e.xp * (G.wave <= 5 ? 1.6 : 1) * (e.swarm ? 1.5 : 1) * (e.elite ? 3 : 1));
    if (e.elite) for (let i = 0; i < 3; i++) G.drops.push({ type: 'scrap', x: e.x + U.rand(-14, 14), y: e.y + U.rand(-14, 14), v: 2 });
    if (e.swarm) G.swarm.alive--;
    const fs = G.syn.has('fieldsalvage');
    if (Math.random() < (e.heavy ? (fs ? 0.55 : 0.35) : e.swarm ? 0.15 : 0.07)) G.drops.push({ type: 'scrap', x: e.x + U.rand(-8, 8), y: e.y + U.rand(-8, 8), v: Math.ceil((e.heavy ? U.randi(3, 6) : 1) * (fs ? 1.35 : 1)) });
    if (Math.random() < 0.012 && !(G.dg && G.dg.pacts.scarcity)) G.drops.push({ type: 'heal', x: e.x, y: e.y, v: 25 });
    if (e.heavy && Math.random() < 0.006 * G.run.mult) G.drops.push({ type: 'gear', x: e.x, y: e.y, item: LL.Gear.make(LL.Gear.rollRarity(G.run.mult)) });
    if (G.mods.has('scavenger')) G.heal(0.6);
    if (G.mods.has('detonator') && Math.random() < 0.12) G.blast(e.x, e.y, 95, 55 * G.stats.dmg, '#ff8a3d');
    if (G.syn.has('splinter')) LL.Weapons.splinter(e);
  };
  G.blast = (x, y, r, dmg, color, big, status) => {
    FX.explosion(x, y, r, color, big); play('explosion', big);
    const list = G.query(x, y, r);
    for (const e of list) {
      if (e.dead) continue;
      const d = U.dist(x, y, e.x, e.y);
      if (d < r + e.r) { const a = Math.atan2(e.y - y, e.x - x); G.hurtEnemy(e, dmg, { kx: Math.cos(a) * 260, ky: Math.sin(a) * 260, silent: true, blast: true, status }); }
    }
  };
  G.heal = n => {
    const P = G.player, room = P.maxHp - P.hp;
    if (n <= room) { P.hp += n; return; }
    P.hp = P.maxHp;
    LL.Loadout.healOverflow(n - room); // v1.1 Plating Signature
    if (G.mods.has('overcharge') && !LL.Status.pHas('corroded')) P.shield = Math.min(P.maxHp * 0.5, P.shield + (n - room));
  };
  // v2.0.6: every G.damagePlayer caller names its attack first (kind from LL.R206.KIND + the hostile or its stored name); the
  // hit is reported to G.onPlayerHit with the Hull and shield it really removed, before any revive or run end.
  G.hitK = null; G.hitW = null;
  G.hitBy = (k, w) => { G.hitK = k; G.hitW = w || null; };
  // deb = optional [debuffKind, seconds] applied when the hit lands (Chilled / Jammed / Corroded)
  G.damagePlayer = (dmg, fromX, fromY, deb) => {
    const P = G.player;
    if (P.inv > 0 || P.dashT > 0 || G.state !== 'run') return;
    dmg *= (1 - G.stats.armor) * (LL.Status.pHas('corroded') ? 1.2 : 1) * (G.dg && G.dg.pacts.brittle ? 1.25 : 1);
    // v1.0 fairness: no single hostile hit can remove more than a fixed share of max HP (Medium 25% → Cataclysmic 45%)
    dmg *= LL.Loadout.dmgTakenMul(deb);
    dmg = Math.min(dmg, P.maxHp * (LL.hitCap ? LL.hitCap() : (LL.HIT_CAP[LL.Save.data.settings.difficulty] || 0.3)) + (P.shield || 0)); // v1.8: LL.hitCap scales with armor
    const hadShield = P.shield > 0.01; LL.Loadout.onHurt();
    if (deb) LL.Status.pApply(deb[0], deb[1]);
    P.calm = 0;
    const hull0 = P.hp, total = dmg; let absorbed = 0;
    if (P.shield > 0) { const a = absorbed = Math.min(P.shield, dmg); P.shield -= a; dmg -= a; if (P.shield <= 0.01 && G.mods.has('era') && G.eraCd <= 0) { P.shield = 0; G.eraCd = 6; G.blast(P.x, P.y, 170, 70 * G.stats.dmg, LL.PAL.dash, true); } }
    if (hadShield && P.shield <= 0.01) LL.Loadout.onShieldBreak();
    P.hp -= dmg; P.inv = Math.max(P.inv, 0.5); P.hurtFlash = 0.25;
    if (G.onPlayerHit) G.onPlayerHit(G.hitK, G.hitW, total, absorbed, hull0);
    if (P.hp <= 0 && LL.Loadout.onLethal()) return;
    if (P.hp <= 0 && G.mods.has('phoenix') && !G.revived) {
      G.revived = true; P.hp = P.maxHp * 0.5; P.inv = 1.6; G.purgeHostiles = true; // deferred: this can run inside the hostile-projectile loops
      G.blast(P.x, P.y, 950, 400 * G.stats.dmg + G.wave * 40, '#ffb04a', true); FX.ring(P.x, P.y, '#fff0c0', 20, 1100, 0.9, 10);
      G.hitstop = 0.15; LL.UI.banner('DEAD-MAN RESTART — REVIVED', 1.8); play('revive'); return;
    }
    const ang = fromX === undefined ? undefined : Math.atan2(P.y - fromY, P.x - fromX);
    G.shake(9, ang); play('hurt');
    FX.burst(P.x, P.y, '#e8603e', 12, 0.9);
    if (P.hp <= 0) { P.hp = 0; G.endRun('dead'); }
  };

  // ---------- pickups ----------
  G.dropGem = (x, y, v) => {
    if (G.gems.length > 450) { const g = G.gems[Math.floor(Math.random() * G.gems.length)]; g.v += v; return; }
    G.gems.push({ x: x + U.rand(-6, 6), y: y + U.rand(-6, 6), v, mag: false, vx: 0, vy: 0 });
  };
  function pullAndCollect(list, dt, onCollect, radiusMul = 1) {
    const P = G.player, R = G.stats.pickup * radiusMul;
    for (let i = list.length - 1; i >= 0; i--) {
      const g = list[i];
      const dx = P.x - g.x, dy = P.y - g.y, d = Math.hypot(dx, dy) || 1;
      if (!g.mag && d < R) g.mag = true;
      if (g.mag) {
        const sp = 380 + (g.sp = (g.sp || 0) + dt * 1400); // v1.6: faster pull
        g.x += dx / d * sp * dt; g.y += dy / d * sp * dt;
      }
      if (d < P.r + 14) { onCollect(g); list[i] = list[list.length - 1]; list.pop(); }
    }
  }
  G.updatePickups = dt => {
    G.xpChainT -= dt; if (G.xpChainT <= 0) G.xpChain = 0;
    pullAndCollect(G.gems, dt, g => {
      G.player.xp += g.v * G.stats.xpMul;
      G.xpChain++; G.xpChainT = 0.45; play('xp', G.xpChain); LL.Loadout.onGem();
      if (G.syn.has('overloop') && G.loopBudget >= 0.15) { G.loopBudget -= 0.15; for (const w of G.weapons) if (w.cd > 0) w.cd = Math.max(0, w.cd - 0.15); } // never banks negative cooldown (v0.3.3 perf fix)
      while (G.player.xp >= G.xpNeed(G.player.lvl)) { G.player.xp -= G.xpNeed(G.player.lvl); G.player.lvl++; G.pendingLevels++; }
    });
    pullAndCollect(G.drops, dt, d => {
      if (d.type === 'scrap') { G.run.scrap += Math.round(d.v * LL.Loadout.scrapMul()); play('scrap'); }
      else if (d.type === 'heal') { G.heal(d.v); LL.Status.pCleanse('Med-Pack'); play('heal'); FX.ring(G.player.x, G.player.y, LL.PAL.heal, 10, 40, 0.3); }
      else if (d.type === 'gear') { G.run.gear.push(d.item); play('gear'); LL.UI.toast(LL.RARITY_NAME[d.item.rarity] + ' gear secured (unbanked)'); }
    }, 0.8);
  };

  // ---------- player ----------
  G.updatePlayer = dt => {
    const P = G.player, S = G.stats, mv = LL.Input.move();
    const mx = mv.x, my = mv.y, len = Math.hypot(mx, my); // v2.4.0: 0 to 1, a stick can walk slowly
    P.inv -= dt; P.dashCd -= dt; P.hurtFlash -= dt;
    G.dashBuf -= dt;
    if (len) P.still = 0; else P.still += dt;
    if (G.dashBuf > 0 && P.dashCd <= 0) {
      G.dashBuf = 0;
      const dx = len ? mx / len : Math.cos(P.face), dy = len ? my / len : Math.sin(P.face);
      P.dashT = (G.mods.has('afterburner') ? 0.195 : 0.15) * (LL.Status.pHas('chilled') ? 0.75 : 1); LL.Status.pCleanse('dash'); LL.Loadout.onDash(); P.dashDX = dx; P.dashDY = dy; P.dashCd = S.dashCd; P.inv = Math.max(P.inv, 0.3);
      play('dash'); G.shake(3, Math.atan2(dy, dx));
      FX.cone(P.x, P.y, Math.atan2(-dy, -dx), 0.9, LL.PAL.dash, 12, 1);
      if (G.mods.has('voidtread')) { const R = 130 * S.area; G.blast(P.x, P.y, R, 22 * S.dmg + G.wave * 2, '#c9a24a', false, ['rupture', 4, 2]); FX.ring(P.x, P.y, '#c9a24a', P.r, R, 0.3, 4); } // v1.2 Seismic Anchor Tread (no gravity well)
    }
    if (P.dashT > 0) {
      P.dashT -= dt; const ds = Math.max(1050, S.move * 1.5); // a dash is always faster than running
      P.x += P.dashDX * ds * dt; P.y += P.dashDY * ds * dt;
      FX.add({ x: P.x, y: P.y, vx: 0, vy: 0, life: 0.18, max: 0.18, size: 26, color: LL.PAL.dash, drag: 0, kind: 'flash' });
      if (G.syn.has('discharge')) P.charge += dt * 4;
      if (G.mods.has('smelter') || G.mods.has('afterburner')) { P.trailT -= dt; if (P.trailT <= 0 && G.pools.filter(q => q.src === 'trail').length < 40) { P.trailT = 0.035; G.pools.push({ src: 'trail', x: P.x, y: P.y, r: 30, t: 2.2, max: 2.2, dps: 18 * S.dmg + G.wave * 2, tick: 0, color: LL.PAL.burn }); } }
      if (P.dashT <= 0 && (G.mods.has('breach') || G.meta.dashShock)) { G.blast(P.x, P.y, 120, 30 * S.dmg + G.wave * 2, LL.PAL.dash); }
    } else {
      // cryo-vent ice zones: low-traction inertia
      let ice = false; for (const z of G.zones) if (U.dist2(P.x, P.y, z.x, z.y) < z.r * z.r) { ice = true; break; }
      const anch = LL.Loadout.anchored(); // BULWARK: immune to slows and ice drift
      if (ice && !anch) LL.Status.pApply('chilled', 1.2);
      const cm = LL.Status.pHas('chilled') && !anch ? 0.7 : 1;
      const k = ice && !anch ? 1 - Math.pow(0.25, dt) : 1;
      P.vx += (mx * S.move * cm * (ice ? 1.15 : 1) - P.vx) * k; P.vy += (my * S.move * cm * (ice ? 1.15 : 1) - P.vy) * k;
      P.onIce = ice;
      P.x += P.vx * dt; P.y += P.vy * dt;
      if (G.syn.has('discharge') && len) P.charge += dt * 0.6;
    }
    if (P.charge >= 1) { P.charge = 0; G.blast(P.x, P.y, 150 * S.area, 40 * S.dmg * S.zap + G.wave * 3, '#f4e27a'); for (let i = 0; i < 5; i++) { const a = Math.random() * U.TAU; FX.arc(P.x, P.y, P.x + Math.cos(a) * 140, P.y + Math.sin(a) * 140, '#f4e27a'); } }
    P.x = U.clamp(P.x, G.B.x0 + 40 + P.r, G.B.x1 - 40 - P.r); P.y = U.clamp(P.y, G.B.y0 + 40 + P.r, G.B.y1 - 40 - P.r);
    const m = G.mouseWorld();
    if (LL.Save.data.settings.aimMode === 'auto') { if (G.lastAim !== null && G.lastAim !== undefined) P.face = G.lastAim; else if (len) P.face = Math.atan2(my, mx); }
    else P.face = Math.atan2(m.y - P.y, m.x - P.x);
    if (S.regen) G.heal(S.regen * dt);
    LL.Status.pUpdate(dt); P.recoil = Math.max(0, (P.recoil || 0) - dt * 9); P.calm += dt; G.eraCd -= dt;
    if (P.calm > LL.FIELD_RECOVERY.delay && P.hp < P.maxHp && !(G.dg && G.dg.pacts.scarcity)) G.heal(P.maxHp * LL.FIELD_RECOVERY.rate * dt); // baseline out-of-combat recovery (no healing build needed)
    if (G.mods.has('era') && P.calm > 4 && !LL.Status.pHas('corroded') && P.shield < P.maxHp * LL.ERA_SHIELD) P.shield = Math.min(P.maxHp * LL.ERA_SHIELD, P.shield + P.maxHp * 0.03 * dt); // ERA base shield recharges out of combat
    if (G.mods.has('static')) { P.staticT -= dt; if (P.staticT <= 0) { P.staticT = 2.5; const t = G.findTarget(P.x, P.y, 420); if (t) { FX.arc(P.x, P.y, t.x, t.y, '#f4e27a'); play('zap'); G.hurtEnemy(t, 45 * S.dmg, { silent: true }); } } }
  };

  // ---------- pools (burning ground) ----------
  G.updatePools = dt => {
    for (let i = G.pools.length - 1; i >= 0; i--) {
      const p = G.pools[i]; p.t -= dt; p.tick -= dt;
      if (Math.random() < dt * 14) FX.add({ x: p.x + U.rand(-p.r, p.r) * 0.7, y: p.y + U.rand(-p.r, p.r) * 0.7, vx: 0, vy: -40, life: 0.4, max: 0.4, size: 2, color: '#ffb04a', drag: 1, kind: 'streak' });
      if (p.tick <= 0) {
        p.tick = 0.25;
        for (const e of G.query(p.x, p.y, p.r)) if (!e.dead && U.dist2(p.x, p.y, e.x, e.y) < (p.r + e.r) ** 2) G.hurtEnemy(e, p.dps * 0.25, { silent: true, kind: 'burn' });
      }
      if (p.t <= 0) G.pools.splice(i, 1);
    }
  };

  // ---------- waves ----------
  G.nextWave = () => {
    // raid: minion scaling stops at a tier cap so long fights can't outscale the player
    // v1.8: Boss Raid has no limit (the v0.3.3 minion wave cap 12 + 4·tier is gone; raid cycles escalate, see v18.js)
    G.wave++; G.waveT = 0;
    if (G.mode === 'swarm') G.sm = { state: 'dump', t: 1.2, alive: 0, cleared: G.sm ? G.sm.cleared : 0 };
    if (G.mode !== 'raid' && G.wave % 5 === 0) { G.bossWarn = 2.2; LL.UI.banner(G.wave % LL.APEX.every === 0 ? 'WARNING — APEX COMMANDER' : 'WARNING — HOSTILE COMMANDER', 2.2); play('siren'); }
    else {
      LL.UI.banner('WAVE ' + G.wave, 1.4);
      if (G.mode === 'sector' && G.wave >= G.miniNext) { G.miniNext = G.wave + U.randi(2, 3); G.miniT = 7; }
    }
  };
  G.updateWaves = dt => {
    if (G.mode === 'dungeon') { LL.Dungeon.update(dt); return; }
    if (!G.introDone && G.time > 0.4) { G.introDone = true; LL.Enemies.spawnRing('skitterer', 12, 430); LL.Enemies.spawnAt('rammer', G.player.x + 520, G.player.y); }
    if (G.bossWarn > 0) { G.bossWarn -= dt; if (G.bossWarn <= 0) LL.Enemies.spawnBoss(); }
    if (G.mode === 'swarm') { G.updateSwarmMode(dt); return; }
    const bossWave = G.mode !== 'raid' && G.wave % 5 === 0;
    if (G.mode === 'raid') G.updateRaid(dt);
    if (G.miniT > 0 && (G.miniT -= dt) <= 0) LL.Enemies.spawnMini();
    if (!bossWave) { G.waveT += dt; if (G.waveT >= G.waveLen) G.nextWave(); }
    G.updateSwarm(dt, bossWave);
    if (G.extractDelay > 0) return; // quiet field while boss loot flies in
    const ramp = bossWave ? 0.3 : (0.8 + 0.5 * (G.waveT / G.waveLen)) * (G.swarm.state === 'rush' ? 0.3 : 1);
    const rate = (2.0 + G.wave * 0.6 + G.run.pushes * 0.8) * ramp * G.diff.spawn * (G.mode === 'raid' ? LL.RAID.spawnMul : 1);
    G.spawnAcc += rate * dt;
    while (G.spawnAcc >= 1) { G.spawnAcc -= 1; if (G.enemies.length < 240) LL.Enemies.spawnWaveEnemy(); }
  };
  // Swarm Events: mid-wave Skitterer rush from one bearing, warning cue, payout + auto-magnet on clear
  G.updateSwarm = (dt, bossWave) => {
    const W = G.swarm;
    if (W.state === 'idle') {
      if (!bossWave && G.mode !== 'raid' && G.wave >= 2 && G.waveT > 12 && G.waveT < 14 && W.wave !== G.wave) {
        W.wave = G.wave; W.state = 'warn'; W.t = 2; W.ang = Math.random() * U.TAU;
        LL.UI.banner('SWARM INBOUND', 2); LL.Audio.play('swarm');
      }
    } else if (W.state === 'warn') {
      W.t -= dt; if (W.t <= 0) { W.state = 'rush'; W.t = 4; W.left = Math.round((26 + G.wave * 5) * Math.sqrt(G.diff.spawn)); W.alive = 0; W.acc = 0; }
    } else if (W.state === 'rush') {
      W.t -= dt; W.acc += dt * W.left / Math.max(0.2, W.t + dt);
      while (W.acc >= 1 && W.left > 0) {
        W.acc--; W.left--; W.alive++;
        const d = Math.hypot(G.viewW, G.viewH) / 2 + 60, a = W.ang + U.rand(-0.35, 0.35);
        const e = LL.Enemies.spawnAt('skitterer', G.player.x + Math.cos(a) * d, G.player.y + Math.sin(a) * d); e.swarm = true; e.spd *= 1.15; e.flank = U.rand(-0.25, 0.25);
      }
      if (W.left <= 0 && W.t <= 0) W.state = 'fight';
    } else if (W.state === 'fight') {
      if (W.alive <= 0) {
        W.state = 'idle'; G.run.scrap += 10 + G.wave * 2;
        const pr = LL.Save.data.progress; pr.swarms++; if (pr.swarms % 5 === 0) { LL.Save.data.account.keys++; G.run.keys++; LL.UI.toast('Swarm milestone: +1 Requisition Key'); }
        for (const g of G.gems) g.mag = true; for (const d of G.drops) d.mag = true;
        LL.UI.banner('SWARM CLEARED  +' + (10 + G.wave * 2) + ' SCRAP', 1.6); LL.Audio.play('extract');
        FX.ring(G.player.x, G.player.y, LL.PAL.xp, 20, 900, 0.7, 4);
      }
    }
  };

  G.onBossKilled = e => {
    G.boss = null; G.run.bossKills++; LL.Save.data.stats.bossKills++;
    if (!(G.breakup && G.breakup(e, 1))) { // v2.2.0: staged breakup (draw22.js); this single blast is the fallback
    FX.explosion(e.x, e.y, 160, '#ffb04a', true); G.shake(16); G.hitstop = 0.12;
    for (const [r0, r1, life, w, c] of [[20, 420, 0.9, 10, '#fff0c0'], [40, 300, 0.7, 7, e.color], [10, 600, 1.2, 4, '#ff8a3d']]) FX.ring(e.x, e.y, c, r0, r1, life, w);
    for (let i = 0; i < 6; i++) { const a = i / 6 * U.TAU; FX.explosion(e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 90, 60, e.color); }
    play('bossDown');
    }
    const luck = G.run.mult * (1 + G.wave / 12), minIdx = e.apex ? Math.max(LL.APEX.minRarity, G.wave >= 30 ? 4 : 3) : G.wave >= 10 ? 3 : 2;
    for (let i = 0; i < (e.apex ? LL.APEX.gear : 2); i++) G.drops.push({ type: 'gear', x: e.x + U.rand(-40, 40), y: e.y + U.rand(-40, 40), item: LL.Gear.make(LL.Gear.rollRarity(luck, minIdx)) });
    if (Math.random() < 0.3) G.drops.push({ type: 'gear', x: e.x, y: e.y, item: LL.Gear.makeWeapon(LL.Gear.rollRarity(luck, minIdx)) });
    if (Math.random() < (G.dg ? 1 : 0.35)) G.drops.push({ type: 'gear', x: e.x + 30, y: e.y, item: LL.Loadout.makeCharm(LL.Gear.rollRarity(luck, Math.max(1, minIdx - 1))) }); // Talisman/Charm drop
    // Requisition Keys: every commander kill + first-time sector clear bonus
    const sv = LL.Save.data, sp = sv.progress.sectors[G.sector.id] = sv.progress.sectors[G.sector.id] || { best: 0, cleared: false };
    let k = 1 + G.run.pushes + (e.apex ? LL.APEX.keys : 0); if (!sp.firstBoss) { sp.firstBoss = true; k += 5; }
    if (G.dg) { k = Math.max(1, Math.round(k * G.dg.rew * (G.dg.pacts.brittle ? 1.25 : 1))); LL.Dungeon.onBossKilled(); }
    sv.account.keys += k; G.run.keys += k; LL.UI.toast('+' + k + ' Requisition Key' + (k > 1 ? 's' : ''));
    sv.account.designs += Math.round((2 + G.run.pushes + (e.apex ? LL.APEX.designs : 0)) * (G.dg ? G.dg.rew : 1));
    G.swarm.state = 'idle';
    for (let i = 0; i < 12; i++) G.drops.push({ type: 'scrap', x: e.x + U.rand(-70, 70), y: e.y + U.rand(-70, 70), v: 4 + G.wave });
    for (let i = 0; i < 14; i++) G.dropGem(e.x + U.rand(-60, 60), e.y + U.rand(-60, 60), 4 + G.wave);
    // magnetize all loot so nothing is left behind before the choice
    for (const d of G.drops) d.mag = true; for (const g of G.gems) g.mag = true;
    G.extractDelay = 1.6; // let loot fly in, then offer the choice
    LL.UI.banner(e.apex ? 'APEX COMMANDER DOWN' : 'COMMANDER DOWN', 1.6);
  };
  // ---------- v0.3.3: mini-bosses, raid ----------
  G.onMiniKilled = e => {
    FX.explosion(e.x, e.y, 90, e.color, true); FX.ring(e.x, e.y, '#fff0c0', 20, 260, 0.6, 6); G.shake(8); G.hitstop = Math.max(G.hitstop, 0.06); play('miniDown', true);
    const n = Math.round(LL.MINI.scrap * (1 + G.wave / 10));
    for (let i = 0; i < 6; i++) G.drops.push({ type: 'scrap', x: e.x + U.rand(-40, 40), y: e.y + U.rand(-40, 40), v: Math.ceil(n / 6) });
    for (let i = 0; i < 6; i++) G.dropGem(e.x + U.rand(-40, 40), e.y + U.rand(-40, 40), 3 + G.wave * 0.5);
    const d = LL.MINI.designs + Math.floor(G.wave / 10); LL.Save.data.account.designs += d;
    if (Math.random() < 0.25 * G.run.mult) G.drops.push({ type: 'gear', x: e.x, y: e.y, item: LL.Gear.make(LL.Gear.rollRarity(G.run.mult, 1)) });
    LL.UI.toast('Mini-boss down: +' + d + ' Weapon Design' + (d > 1 ? 's' : '')); LL.UI.banner(e.name + ' DESTROYED', 1.2);
  };
  G.onLieutenantKilled = e => {
    G.lts = G.lts.filter(l => l !== e && !l.dead);
    if (!(G.breakup && G.breakup(e, 0.8))) {
    FX.explosion(e.x, e.y, 140, e.color, true); for (const [r0, r1, life, w] of [[20, 380, 0.8, 8], [10, 520, 1.1, 4]]) FX.ring(e.x, e.y, '#fff0c0', r0, r1, life, w);
    G.shake(12); G.hitstop = 0.08; play('bossDown', true);
    }
    G.raid.ltKills++;
    for (let i = 0; i < 10; i++) G.drops.push({ type: 'scrap', x: e.x + U.rand(-60, 60), y: e.y + U.rand(-60, 60), v: 6 + G.wave });
    for (let i = 0; i < 10; i++) G.dropGem(e.x + U.rand(-60, 60), e.y + U.rand(-60, 60), 5 + G.wave);
    if (G.boss && !G.lts.length) { G.boss.guarded = false; FX.ring(G.boss.x, G.boss.y, '#d9a227', G.boss.r, 320, 0.6, 6); LL.UI.banner('LIEUTENANT DOWN — CRUCIBLE EXPOSED', 1.6); }
  };
  G.onRaidBossKilled = e => {
    G.boss = null; G.raid.won = true;
    for (const l of G.lts) l.dead = true; G.lts = [];
    if (!(G.breakup && G.breakup(e, 1.5))) {
    FX.explosion(e.x, e.y, 240, '#ffb04a', true); G.shake(18); G.hitstop = 0.16;
    for (let i = 0; i < 10; i++) { const a = i / 10 * U.TAU; FX.explosion(e.x + Math.cos(a) * 140, e.y + Math.sin(a) * 140, 80, e.color, i % 2 === 0); }
    for (const [r0, r1, life, w] of [[20, 600, 1.1, 12], [40, 420, 0.8, 8], [10, 900, 1.5, 5]]) FX.ring(e.x, e.y, '#fff0c0', r0, r1, life, w);
    play('raidDown', true);
    }
    play('extract');
    for (const d of G.drops) d.mag = true; for (const g of G.gems) g.mag = true;
    G.purgeHostiles = true;
    LL.UI.banner('RAID BOSS DESTROYED', 2.2);
    G.raid.endT = 2.4;
  };
  G.updateRaid = dt => {
    const R = G.raid; if (!R) return;
    if (R.endT > 0) { R.endT -= dt; if (R.endT <= 0) G.endRun('extract'); return; }
    R.t -= dt;
    const b = G.boss; if (!b || b.dead) return;
    if (!R.enraged && R.t <= 0) { R.enraged = true; b.enraged = true; b.dmg *= LL.RAID.enrageDmg; LL.UI.banner('ENRAGE — CRUCIBLE OVERHEATING', 2); play('enrage'); FX.ring(b.x, b.y, '#ff3a1a', b.r, 600, 0.8, 8); G.shake(10); }
    const th = LL.RAID.lieutenants[R.ltNext];
    if (th !== undefined && b.hp <= b.max * th) { R.ltNext++; LL.Enemies.spawnLieutenant(); }
  };

  // ---------- v0.3.4 Swarm Mode: each wave arrives at once as an encirclement; clear it to advance ----------
  G.updateSwarmMode = dt => {
    const M = G.sm;
    if (M.state === 'dump') {
      M.t -= dt; if (M.t > 0) return;
      const boss = G.wave % 5 === 0, mega = LL.M19 && LL.M19.isMega() ? 1 + LL.M19.MEGA.spawn : 1, n = Math.min(Math.round(220 * mega), Math.round((16 + G.wave * 7) * Math.sqrt(G.diff.spawn) * (boss ? 0.45 : 1) * mega)); // v2.0.6: Hollowline's +50% applies here too
      M.alive = LL.Enemies.encircle(n); M.state = 'fight'; M.check = 0.5;
      LL.UI.banner('WAVE ' + G.wave + ' — ' + n + ' HOSTILES INBOUND', 1.6); play('swarm');
    } else if (M.state === 'fight') {
      if ((M.check -= dt) > 0) return; M.check = 0.25;
      let n = 0; for (const e of G.enemies) if (e.wv && !e.dead) n++;
      M.alive = n;
      if (n === 0 && !(G.boss && !G.boss.dead) && G.bossWarn <= 0 && G.extractDelay <= 0 && G.wave % 5 !== 0) {
        M.cleared++; const sc = 8 + G.wave * 3, ds = G.wave % 3 === 0 ? 1 + Math.floor(G.wave / 9) : 0;
        G.run.scrap += sc; if (ds) LL.Save.data.account.designs += ds;
        for (const g of G.gems) g.mag = true; for (const d of G.drops) d.mag = true;
        FX.ring(G.player.x, G.player.y, LL.PAL.xp, 20, 900, 0.7, 4); play('extract');
        LL.UI.banner('WAVE CLEARED  +' + sc + ' SCRAP' + (ds ? '  +' + ds + ' DESIGNS' : ''), 1.6);
        M.state = 'rest'; M.t = 2.6;
      }
    } else if (M.state === 'rest') { if ((M.t -= dt) <= 0) G.nextWave(); }
  };
  G.choosePush = () => {
    G.run.mult *= 1.25; G.run.pushes++;
    if (G.mode === 'dungeon') { LL.Dungeon.nextFloor(); return; }
    for (const e of G.enemies) if (!e.boss) e.dead = true;
    G.swarm.state = 'idle';
    G.eshots.length = 0; G.shells.length = 0; G.mines.length = 0; G.lanes.length = 0;
    G.state = 'run'; G.nextWave();
  };

  // ---------- run end ----------
  G.endRun = kind => {
    const save = LL.Save.data, R = G.run;
    const fullXp = Math.round((G.kills * 1.2 + (G.wave - 1) * 18 + R.bossKills * 150) * G.diff.xp * G.sector.reward);
    R.scrap = Math.round(R.scrap * (LL.V15 ? LL.V15.runScrapMul() : G.diff.scrap * G.sector.reward) * G.meta.scrapMul); // v1.5: compressed top-end Scrap
    const pr = save.progress, sp = pr.sectors[G.sector.id] = pr.sectors[G.sector.id] || { best: 0, cleared: false };
    if (G.mode !== 'raid') sp.best = Math.max(sp.best || 0, G.wave);
    if (G.mode === 'swarm') pr.swarmBest = Math.max(pr.swarmBest || 0, G.wave);
    const raid = G.mode === 'raid' && G.raid ? G.raidPayout() : null;
    if (G.mode !== 'raid' && kind === 'extract' && R.bossKills > 0) { sp.cleared = true; pr.cleared[save.settings.difficulty] = true; }
    pr.bestPower = Math.max(pr.bestPower || 0, LL.Meta.power(G.stats));
    let report;
    if (kind === 'extract') {
      // collect any loot still on the floor
      for (const d of G.drops) { if (d.type === 'gear') R.gear.push(d.item); else if (d.type === 'scrap') R.scrap += Math.round(d.v * (LL.V15 ? LL.V15.runScrapMul() : G.diff.scrap) * G.meta.scrapMul); }
      const bank = LL.Gear.bank(save, R.gear);
      save.account.scrap += R.scrap;
      report = { kind, xp: fullXp, scrap: R.scrap, bank, lost: [] };
      save.stats.extractions++;
      play('extract');
    } else {
      const scrap = Math.round(R.scrap * 0.25), xp = Math.round(fullXp * 0.5);
      save.account.scrap += scrap;
      report = { kind, xp, scrap, bank: { kept: [], salvaged: [], scrap: 0 }, lost: R.gear.slice() };
      play('death');
    }
    const up = LL.Save.addXp(save.account, report.xp), LV = LL.Save.LV; report.levelsGained = up.levels; report.paragon = up.paragon;
    if (up.paragon) { // Paragon supply
      const n = Math.floor(save.account.pg / LV.EVERY) - Math.floor((save.account.pg - up.paragon) / LV.EVERY);
      save.account.keys += 2 * up.paragon; save.account.designs += 10 * up.paragon; if (n) { save.account.solaris = (save.account.solaris || 0) + n; save.ascension.cores += n; } report.pgCores = n;
    }
    save.stats.kills += G.kills;
    save.stats.bestWave = Math.max(save.stats.bestWave, G.wave);
    report.raid = raid; report.portal = R.portal;
    report.wave = G.wave; report.kills = G.kills; report.pushes = R.pushes; report.keys = R.keys; report.sector = G.sector;
    LL.Save.save();
    G.state = 'results';
    LL.UI.showHUD(false);
    LL.UI.showResults(report);
  };

  // Hard caps on player-side object lists (oldest entries culled) so overlapping procs cannot snowball the frame cost.
  G.trimLists = () => {
    if (G.shots.length > LL.SHOT_CAP) { G.shots.sort((a, b) => b.life - a.life); G.shots.length = LL.SHOT_CAP; } // cull the shots closest to expiring, keep long-lived discs/saws
    for (const k in LL.LIST_CAPS) { const a = G[k]; if (a && a.length > LL.LIST_CAPS[k]) a.splice(0, a.length - LL.LIST_CAPS[k]); }
  };
  // Raid payout: scaled by tier and the share of the raid boss's HP removed; secured even on death.
  G.raidPayout = () => {
    const save = LL.Save.data, T = G.raid.tier, b = G.raid.boss, won = !!G.raid.won;
    const frac = won ? 1 : U.clamp(1 - b.hp / b.max, 0, 1);
    const out = { won, frac, tier: T, scrap: Math.round(350 * T.reward * (0.25 + frac) * ((LL.ECON15 && LL.ECON15.raid) || 1)), designs: Math.round(4 * T.reward * frac) + (won ? 4 + 2 * T.id : 0),
      keys: won ? 2 + 2 * T.id : Math.floor(frac * 1.5 * T.reward), items: [] };
    const n = won ? 2 + T.id : Math.floor(frac * 3), minIdx = Math.max(1, T.minRarity - (won ? 0 : 1));
    for (let i = 0; i < n; i++) out.items.push(Math.random() < 0.35 ? LL.Gear.makeWeapon(LL.Gear.rollRarity(T.reward * G.diff.luck, minIdx)) : LL.Gear.make(LL.Gear.rollRarity(T.reward * G.diff.luck, minIdx)));
    save.account.scrap += out.scrap; save.account.designs += out.designs; save.account.keys += out.keys; G.run.keys += out.keys;
    out.bank = LL.Gear.bank(save, out.items);
    const rp = save.progress.raid; rp.best[T.id] = Math.max(rp.best[T.id] || 0, Math.round(frac * 100));
    if (won) { rp.cleared[T.id] = true; save.stats.raidWins++; }
    save.stats.raids++;
    return out;
  };
  // ---------- main update ----------
  G.update = dt => {
    if (LL.Input.consume(' ')) G.dashBuf = 0.15;
    G.loopBudget = Math.min(1.5, (G.loopBudget || 0) + dt * 1.5); // buffered so presses during hitstop are not lost
    if (G.hitstop > 0) { G.hitstop -= dt; return; }
    G.time += dt;
    G.updatePlayer(dt);
    G.buildGrid();
    LL.Weapons.update(dt);
    G.trimLists();
    if (LL.Skills.active()) LL.Skills.update(dt);
    LL.Loadout.update(dt);
    LL.Enemies.update(dt);
    G.updatePools(dt);
    G.updatePickups(dt);
    G.updateWaves(dt);
    FX.update(dt);
    if (G.enemies.some(e => e.dead)) G.enemies = G.enemies.filter(e => !e.dead);
    const k = Math.pow(0.0005, dt);
    G.shakeX *= k; G.shakeY *= k; G.shakeMag *= Math.pow(0.002, dt);
    G.cam.x = U.lerp(G.cam.x, G.player.x, 1 - Math.pow(0.0001, dt));
    G.cam.y = U.lerp(G.cam.y, G.player.y, 1 - Math.pow(0.0001, dt));
    if (G.state !== 'run') return;
    if (G.extractDelay > 0) { G.extractDelay -= dt; if (G.extractDelay <= 0) G.afterDraft = 'extract', G.pendingLevels++; }
    if (G.pendingLevels > 0) { G.pendingLevels--; LL.Drafts.open(G.briefLeft > 0 ? (G.briefLeft--, 'briefing') : G.afterDraft === 'extract' ? 'bonus' : 'level'); }
    else if (G.afterDraft === 'extract') { G.afterDraft = null; G.state = 'extract'; LL.UI.showExtract(); }
  };
})(window.LL);

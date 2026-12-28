// VECTOR WARFARE v1.9 Tier 4 — modes (LL.M19). Loads after build19.js.
// A. Raid clock: every raid boss (each cycle) runs on its own timer; expiry ends the run (death). Raid bosses deal 30% less
//    damage and have 10% less Hull to compensate. Enrage now starts 30s before expiry.
// B. Raid Tiers VI–X.
// C. Boss Rush (settings.mode 'rush'): back-to-back commanders with no minions; every 3rd is an Apex, every 5th a raid boss
//    (raid tier from Deploy). +levels per kill, more XP. Extract / continue after every raid boss.
// D. Sector 10 Hollowline Front (mega map): 3200² field (×1.78 area), 50% more hostiles (cap 360), slag channels AND mag-rail
//    lanes (both hit hostiles and the Operator), loot ×18. Takes two Deploy map slots plus an explainer slot.
(function (LL) {
  const R19 = LL.M19 = {}, G = LL.G, U = LL.U, E = LL.Enemies, M = LL.Meta, FX = LL.FX;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);

  // =====================================================================================================
  // A. Raid clock
  // =====================================================================================================
  R19.CLOCK = { extra: 60, lead: 30, dmg: 0.7, hp: 0.9 };
  const baseRaid = E.spawnRaidBoss;
  E.spawnRaidBoss = () => {
    baseRaid();
    const e = G.boss, R = G.raid, C = R19.CLOCK; if (!e || !e.raid || !R) return;
    e.hp *= C.hp; e.max *= C.hp; e.dmg *= C.dmg;
    R.limit = (R.tier.enrage || 240) + C.extra; R.left = R.limit; R.t = R.limit - C.lead; R.warned = 0;
  };
  const baseUR = G.updateRaid;
  G.updateRaid = dt => {
    baseUR(dt);
    const R = G.raid; if (!R || R.won || !R.limit || !G.boss || G.boss.dead || G.state !== 'run') return;
    R.left -= dt;
    if (R.left <= 30 && R.warned < 1) { R.warned = 1; LL.UI.banner('RAID CLOCK — 30 SECONDS', 1.6); play('clockWarn'); }
    if (R.left <= 10 && R.warned < 2) { R.warned = 2; LL.UI.banner('RAID CLOCK — 10 SECONDS', 1.6); play('clockWarn'); }
    if (R.left <= 0) { R.expired = true; LL.UI.banner('RAID CLOCK EXPIRED', 2); const P = G.player; P.hp = 0; P.shield = 0; FX.ring(P.x, P.y, '#ff3a1a', P.r, 400, 0.6, 8); G.endRun('dead'); }
  };
  R19.clock = () => { const R = G.raid; return R && R.limit && !R.won ? Math.max(0, R.left) : null; };

  // =====================================================================================================
  // B. Raid Tiers VI–X (rec follows Tier V: rec ≈ 406 · hp^0.8)
  // =====================================================================================================
  [['Tier VI — Scorched Earth', 60, 3.0, 180, 17], ['Tier VII — Iron Curtain', 110, 3.4, 170, 26], ['Tier VIII — Zero Hour', 200, 3.8, 160, 40],
    ['Tier IX — Dead Reckoning', 360, 4.2, 150, 60], ['Tier X — Final Protocol', 650, 4.6, 140, 90]].forEach(([name, hp, dmg, enrage, reward]) => {
    LL.RAID_TIERS.push({ id: LL.RAID_TIERS.length, name, hp, dmg, enrage, reward, rec: Math.round(406 * Math.pow(hp, 0.8) / 100) * 100, minRarity: 4 });
    if (LL.V13 && LL.V13.raidAdapt) { LL.V13.raidAdapt.low.push(0.42); LL.V13.raidAdapt.high.push(0.55); }
  });

  // =====================================================================================================
  // D. Sector 10 — mega map
  // =====================================================================================================
  const zp = LL.SECTORS.find(s => s.id === 'zeropoint');
  R19.MEGA = { id: 'hollowline', W: 3200, spawn: 0.5, cap: 360 };
  if (zp) LL.SECTORS.push({
    id: 'hollowline', name: 'Hollowline Front', num: '10', tier: 10, mega: true, rec: 7500000, hp: 9500, dmg: 3.8, reward: 18, eliteChance: 0.32, unlock: 'zeropoint', hazard: 'slag',
    floor: { base: '#100d0b', plate: [36, 30, 24], mark: '#5e2a18', accent: '#ffb04a' },
    weights: Object.assign({}, zp.weights), bosses: ['maulwerk', 'halberd', 'motherlode', 'nullarch', 'vulcan9'], loot: { cores: [8, 10], gearMin: 4, mythic: 2, parts: 4 },
    desc: 'A collapsed front line twice the size of any sector: more room, more hostiles, more loot, and the ground fights everyone.',
    hazardName: 'Slag + Mag-Rail', hazardTxt: 'Slag channels flood and mag-rail lanes pulse at the same time. Both hit hostiles and the Operator.'
  });
  R19.isMega = () => !!(G.sector && G.sector.mega && G.mode !== 'dungeon');
  const megaPick = () => { const sc = LL.sector(S().progress.sector); return !!(sc && sc.mega) && S().settings.mode !== 'dungeon'; };

  // =====================================================================================================
  // C. Boss Rush
  // =====================================================================================================
  R19.RUSH = { start: 11, levels: 6, gap: 2.5, xp: 0.75, xpPer: 0.1 };
  const baseNew = G.newRun;
  G.newRun = (...a) => {
    const st = S().settings, rush = st.mode === 'rush';
    G.W = G.H = megaPick() ? R19.MEGA.W : 2400;
    const pw0 = st.portalWave;
    if (rush) { st.mode = 'sector'; st.portalWave = 1; } // the rush grants its own starting levels
    let r;
    try { r = baseNew(...a); } finally { if (rush) { st.mode = 'rush'; st.portalWave = pw0; } }
    G.rush = null; G.hz2 = null; G.megaAcc = 0;
    if (rush) {
      G.mode = 'rush'; G.introDone = true; G.wave = 0;
      G.rush = { n: 0, state: 'gap', t: R19.RUSH.gap, best: 0 };
      const lv = M.portalLevels(R19.RUSH.start);
      if (lv > 0) { if (st.autoDraftPortal) { LL.Drafts.autoDraft(lv); G.recalc(); G.player.hp = G.stats.maxHp; } else { G.pendingLevels += lv; G.briefLeft = lv; } }
      LL.UI.banner('BOSS RUSH', 2);
    }
    if (R19.isMega() && LL.Sectors && LL.Sectors.hazardOn() && LL.V14) {
      const Rr = LL.V14.rail;
      G.hz2 = { kind: 'rail', lanes: Rr.lanes.map((f, i) => ({ y: G.H * f, h: Rr.h, st: 'idle', t: 4 + i * 1.8, dir: i % 2 ? -1 : 1 })), told: false };
    }
    return r;
  };
  R19.kind = n => n % 5 === 0 ? 'raid' : n % 3 === 0 ? 'apex' : 'cmd';
  R19.spawnNext = () => {
    const Ru = G.rush, n = ++Ru.n, k = R19.kind(n);
    G.raid = null; G.lts = [];
    G.wave = 5 * n; // commander index, Apex cadence (every 15 waves = every 3rd boss) and drop scaling read the wave
    if (k === 'raid') {
      E.spawnRaidBoss();
      const e = G.boss, f = e && Ru.lastMax ? Math.max(1, 1.5 * Ru.lastMax / e.max) : 1; // raid bosses keep pace with the commanders before them
      if (e && f > 1) { e.hp *= f; e.max *= f; }
    } else E.spawnBoss();
    Ru.state = 'fight';
    LL.UI.banner('BOSS ' + n + ' — ' + (k === 'raid' ? 'RAID BOSS' : k === 'apex' ? 'APEX COMMANDER' : 'COMMANDER'), 1.8); play('siren');
  };
  const baseWaves = G.updateWaves;
  G.updateWaves = dt => {
    if (!G.rush) {
      baseWaves(dt);
      // mega map: half again the spawn rate, cap 360 (the base loop stops at 240)
      if (R19.isMega() && (G.mode === 'sector' || G.mode === 'raid') && G.extractDelay <= 0) {
        const bossWave = G.mode !== 'raid' && G.wave % 5 === 0, ramp = bossWave ? 0.3 : 0.8 + 0.5 * (G.waveT / G.waveLen);
        G.megaAcc += (2.0 + G.wave * 0.6 + G.run.pushes * 0.8) * ramp * G.diff.spawn * (G.mode === 'raid' ? LL.RAID.spawnMul : 1) * R19.MEGA.spawn * dt;
        while (G.megaAcc >= 1) { G.megaAcc -= 1; if (G.enemies.length < R19.MEGA.cap) E.spawnWaveEnemy(); }
      }
      return;
    }
    const Ru = G.rush;
    if (Ru.state === 'gap') { if (G.extractDelay <= 0 && G.pendingLevels <= 0 && (Ru.t -= dt) <= 0) R19.spawnNext(); return; }
    if (G.raid && G.boss && G.boss.raid) G.updateRaid(dt);
    else if (G.raid && G.raid.endT > 0) G.updateRaid(dt);
  };
  // commander kill: no extract screen, levels and a short gap, then the next boss
  const baseKill = G.onBossKilled;
  G.onBossKilled = e => {
    baseKill(e);
    if (!G.rush) return;
    G.rush.lastMax = Math.max(G.rush.lastMax || 0, e.apex ? e.max / LL.APEX.hpMul : e.max);
    G.extractDelay = 0.8; G.afterDraft = null;
    G.rush.state = 'gap'; G.rush.t = R19.RUSH.gap; G.pendingLevels += R19.RUSH.levels;
  };
  // raid boss kill: v18 opens the extract / continue choice (after a bonus draft); continue → next boss
  const baseRaidK = G.onRaidBossKilled;
  G.onRaidBossKilled = e => { baseRaidK(e); if (G.rush) { G.run.bossKills++; G.rush.state = 'gap'; G.rush.t = R19.RUSH.gap; G.pendingLevels += R19.RUSH.levels; } };
  const baseExtractDelayGuard = G.update;
  G.update = dt => {
    // in a rush the commander's extractDelay must not open the extract screen
    if (G.rush && G.extractDelay > 0 && G.extractDelay - dt <= 0 && !(G.raid && G.raid.won)) { G.extractDelay = 0; }
    return baseExtractDelayGuard(dt);
  };
  const basePush = G.choosePush;
  G.choosePush = () => {
    if (!G.rush) return basePush();
    G.run.mult *= 1.25; G.run.pushes++;
    for (const e of G.enemies) if (!e.boss) e.dead = true;
    G.eshots.length = 0; if (G.shells) G.shells.length = 0; if (G.mines) G.mines.length = 0; if (G.lanes) G.lanes.length = 0; if (G.beams) G.beams.length = 0;
    G.purgeHostiles = false; G.raid = null; G.state = 'run';
    G.rush.state = 'gap'; G.rush.t = R19.RUSH.gap;
  };
  // run end: Boss Rush keeps sector progress untouched and records its own best
  const baseEnd = G.endRun;
  G.endRun = (...a) => {
    if (!G.rush) return baseEnd(...a);
    const pr = S().progress, sid = G.sector.id, keepS = JSON.stringify(pr.sectors[sid] || null), keepC = JSON.stringify(pr.cleared || {}), keepBW = S().stats.bestWave;
    pr.rushBest = Math.max(pr.rushBest || 0, G.rush.n - (G.boss && !G.boss.dead ? 1 : 0));
    try { return baseEnd(...a); } finally {
      const s0 = JSON.parse(keepS); if (s0) pr.sectors[sid] = s0; else delete pr.sectors[sid];
      pr.cleared = JSON.parse(keepC); S().stats.bestWave = keepBW; LL.Save.save();
    }
  };
  // XP: Boss Rush +75% and +10% per boss down (on top of the v1.9 end-game multiplier)
  if (LL.B19) {
    const baseMul = LL.B19.xpMul;
    LL.B19.xpMul = () => { let m = baseMul(); if (G.rush) m += R19.RUSH.xp + R19.RUSH.xpPer * G.rush.n; return Math.min(6, m); };
    const baseDrops = LL.B19.rollDrops;
    LL.B19.rollDrops = kind => {
      if (!G.rush) return baseDrops(kind);
      const out = { arts: [], frag: 2 * G.rush.n }, luck = (G.diff && G.diff.luck) || 1;
      const raids = Math.floor(G.rush.n / 5), p = kind === 'extract' ? 1 : 0.5;
      for (let i = 0; i < raids; i++) if (Math.random() < 0.5 * p) out.arts.push(LL.B19.rollArt(1, luck));
      if (kind !== 'extract') out.frag = Math.floor(out.frag / 2);
      return out;
    };
  }

  // =====================================================================================================
  // Save: settings.mode 'rush' allowed (save.js list), progress.rushBest
  // =====================================================================================================
  R19.sanitize = d => { d.progress.rushBest = Math.max(0, Math.floor(+d.progress.rushBest || 0)); };
})(window.LL);

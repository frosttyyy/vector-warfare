// VECTOR WARFARE v2.0.0 — numbers, Threat, Overcrit, Command Ranks, SS drops, auto-equip, density, BASELINE, upgrades (LL.V20).
// Loads after modes19.js, before drafts.js.
(function (LL) {
  const V = LL.V20 = {}, G = LL.G, U = LL.U, M = LL.Meta, L = LL.Loadout, Gear = LL.Gear, FX = LL.FX, E = LL.Enemies;
  const S = () => LL.Save.data, RI = r => LL.RARITIES.indexOf(r), play = (n, a) => LL.Audio.play(n, a);
  const opId = () => (M.operator ? M.operator().id : '');

  // =====================================================================================================
  // A. Number format: k / M / B / T / Qa / Qi / Sx / Sp / Oc / No / Dc, then scientific. Three significant digits past 1M.
  // =====================================================================================================
  const SUF = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  U.fmt = n => {
    n = +n || 0; const a = Math.abs(n);
    if (!isFinite(n)) return n > 0 ? '∞' : '−∞';
    if (a < 1e4) return String(Math.round(n));
    const e = Math.floor(Math.log10(a) / 3);
    if (e >= SUF.length) return n.toExponential(2).replace('e+', 'e');
    const v = n / Math.pow(1000, e);
    return (Math.abs(v) >= 100 ? v.toFixed(1) : v.toFixed(2)) + SUF[e];
  };
  V.fmt = U.fmt;

  // =====================================================================================================
  // B. Threat (Frost: "High" compared base Power, not the estimate; Threat Lock pinned at ×100M Hull).
  // Threat Lock caps are raised in v18.js (1e8 → 1e30). In a fight with a commander or raid boss the Threat is measured:
  // the DPS you need = boss Hull left ÷ time left (raid clock, or a 45s commander budget), compared with the boss DPS you
  // actually deal and your defence margin. Pre-run readouts compare the estimated in-run Power (wave-10 projection).
  // =====================================================================================================
  V.CMD_TTK = 45;
  const isBoss = e => e && !e.dead && e.boss && !e.mini && !e.lieutenant && !e.attached;
  V.defMargin = () => { const P = G.player, R = G.v18; if (!P || !R || !P.maxHp) return 1; return U.clamp(P.maxHp * 0.08 / Math.max(R.inc || 0, 1e-6), 0.25, 4); };
  V.bossThreat = () => {
    const b = G.boss, R = G.v20; if (!isBoss(b) || !R || !G.stats) return null;
    if (R.bRef !== b) { R.bRef = b; R.bT0 = G.time; }
    const el = G.time - R.bT0, rc = G.raid && G.raid.limit ? G.raid.left : null;
    const left = rc !== null && rc !== undefined ? Math.max(3, rc) : Math.max(8, V.CMD_TTK - el);
    const need = Math.max(1, b.hp) / left;
    const bd = LL.V19 && LL.V19.bossDps ? LL.V19.bossDps() : 0;
    const dps = el >= 2 && bd > 0 ? bd : Math.max(bd, (G.v18 && G.v18.dps) || 0);
    if (dps <= 0) return null;
    const k = Math.sqrt((dps / need) * V.defMargin());
    return { k, need, dps, left, pw: M.power(G.stats) };
  };
  const baseTV = M.threatV;
  M.threatV = (wave, pushes = 0) => {
    if (G.state && G.state !== 'menu' && G.stats && wave === G.wave) {
      const bt = V.bossThreat();
      if (bt) { G.v20.lastBK = bt.k; return Math.max(1, Math.round(bt.pw / bt.k)); }
    }
    return baseTV(wave, pushes);
  };
  // the in-run number the HUD, Pause and Results show
  V.threatNow = () => {
    if (!G.stats) return { p: 0, t: 1 };
    const p = M.power(G.stats);
    if (G.mode === 'dungeon') return { p, t: Math.max(1, baseTV(G.wave, (G.run && G.run.pushes) || 0)) };
    const raw = Math.max(1, M.threatV(G.wave, (G.run && G.run.pushes) || 0)), R = G.v20;
    if (!R) return { p, t: raw };
    // log-space smoothing (τ 1.5s) so phase guards and burst windows do not flip the label every frame
    const dtT = Math.max(0, (G.time || 0) - (R.tT || 0)); R.tT = G.time || 0;
    R.tS = R.tS ? Math.exp(Math.log(R.tS) + (Math.log(raw) - Math.log(R.tS)) * (1 - Math.exp(-dtT / 1.5))) : raw;
    return { p, t: Math.max(1, Math.round(R.tS)) };
  };
  V.estPower = () => { try { const base = M.preRunStats(); return M.projectPower ? Math.max(M.power(base), M.projectPower(10, base)) : M.power(base); } catch (err) { return M.power(M.preRunStats()); } };
  const baseRR = M.raidReadout;
  M.raidReadout = (pw, t) => {
    const r = baseRR(pw, t);
    if (!G.state || G.state === 'menu') { const est = V.estPower(); return Object.assign({}, r, { p: Math.max(r.p || 0, est), base: r.p }); }
    return r;
  };

  // Raid Lock (Extinction / Cataclysmic): the raid boss adapted once to pre-run (base) Power, so a build that scales 100×
  // inside the run deleted it in seconds. From 6s into each boss, every 4s, the measured boss DPS sets the Hull so the remaining
  // fight lasts ρ × the raid clock (Extinction 0.55, Cataclysmic 0.4). Hull only ever goes up; the share already removed stays.
  V.RAID_RHO = { extinction: 0.55, cataclysm: 0.4 };
  V.raidLock = () => {
    const b = G.boss, R = G.v20, rho = V.RAID_RHO[S().settings.difficulty];
    if (!rho || !isBoss(b) || !b.raid || !R || !G.raid || !G.raid.limit) return;
    const el = G.time - (R.bRef === b ? R.bT0 : G.time);
    if (el < 6 || el < (b.v20L || 0) || el > rho * G.raid.limit * 0.8) return;
    b.v20L = el + 4; // re-check every 4s: run levels keep raising DPS during the fight
    const dps = LL.V19 && LL.V19.bossDps ? LL.V19.bossDps() : 0; if (dps <= 0) return;
    const want = rho * G.raid.limit - el, ttk = b.hp / dps;
    if (want <= 5 || ttk >= want) return;
    const f = Math.min(1e6, want / Math.max(0.5, ttk));
    b.hp *= f; b.max *= f; for (const p of G.enemies) if (p.parent === b && !p.dead) { p.hp *= f; p.max *= f; }
    // most late-game hits sit on the 5%-of-Max-Hull per-hit cap, so the cap share shrinks by the same factor (floor 0.02%)
    b.v20cap = Math.max(0.0002, (b.v20cap || LL.BOSS_V12.hitCap) / f);
    R.raidLockF = (R.raidLockF || 1) * f; if (V.DEBUG) console.log('raidLock', el.toFixed(1), 'want', want.toFixed(1), 'ttk', ttk.toFixed(1), 'f', f.toFixed(2));
  };

  const baseGate = E.bossGate;
  E.bossGate = (e, dmg) => {
    if (!e || !e.v20cap) return baseGate(e, dmg);
    const B = LL.BOSS_V12, c = B.hitCap; B.hitCap = Math.min(c, e.v20cap);
    try { return baseGate(e, dmg); } finally { B.hitCap = c; }
  };

  // =====================================================================================================
  // C. Overcrit: no cap. Up to X5 the excess maps 1:1 to tiers; past X5 it grows as (excess − 5)^0.65 and every tier past
  // the fifth multiplies at 60% of the normal step, so very high crit keeps paying with diminishing returns.
  // =====================================================================================================
  const PK = LL.Perks17;
  if (PK) {
    V.OC = { soft: 5, exp: 0.65, step2: 0.6, hard: 60 };
    PK.OC_MAX = V.OC.hard;
    V.ocTiers = x => x <= V.OC.soft ? x : V.OC.soft + Math.pow(x - V.OC.soft, V.OC.exp);
    PK.ocTierMul = (st, n) => {
      if (n <= 0) return 1;
      const m = PK.ocMul(st), step = 1 + (m - 1) * PK.OC_STEP, s2 = 1 + (m - 1) * PK.OC_STEP * V.OC.step2;
      const a = Math.min(n, V.OC.soft) - 1, b = Math.max(0, n - V.OC.soft);
      return m * Math.pow(step, a) * Math.pow(s2, b);
    };
    PK.ocRoll = st => { const x = Math.min(V.OC.hard, V.ocTiers(PK.ocExcess(st))); let n = Math.floor(x); if (Math.random() < x - n) n++; return n; };
    PK.ocExpect = st => { const x = Math.min(V.OC.hard, V.ocTiers(PK.ocExcess(st))), n = Math.floor(x), f = x - n; return (1 - f) * PK.ocTierMul(st, n) + f * PK.ocTierMul(st, n + 1); };
    PK.ocExpectTier = st => Math.min(V.OC.hard, V.ocTiers(PK.ocExcess(st)));
  }

  // =====================================================================================================
  // D. Command Ranks: every 10 ranks in a track multiplies that track's main stat by ×1.03 (on top of the flat per-rank value).
  // =====================================================================================================
  V.CMD_STEP = 10; V.CMD_MUL = 0.03;
  V.cmdMul = k => { const T = LL.T18; if (!T || !LL.Save.data) return 1; const r = T.ranks()[k] | 0; return Math.pow(1 + V.CMD_MUL, Math.floor(r / V.CMD_STEP)); };
  V.cmdApply = st => {
    st.dmg *= V.cmdMul('fire'); st.rate *= V.cmdMul('cadence'); st.critMul *= V.cmdMul('lethal');
    st.maxHp = Math.round(st.maxHp * V.cmdMul('bulwark')); if (st.move !== undefined) st.move *= 1 + 1.5 * (V.cmdMul('mobility') - 1);
    return st;
  };
  if (LL.T18 && LL.T18.TRACKS) {
    const lbl = { fire: 'damage', cadence: 'fire rate', lethal: 'crit damage', bulwark: 'Max Hull', mobility: 'move speed', fortune: 'Scrap' };
    for (const k in LL.T18.TRACKS) LL.T18.TRACKS[k].mulTxt = (k === 'mobility' ? '+4.5% ' : '×1.03 ') + lbl[k] + ' every 10 ranks';
  }

  // =====================================================================================================
  // E. In-run upgrades (modules) rework: every module level adds a multiplicative factor that grows with run level, so a
  // module still matters at ×60 attack. Factor = 1 + a · level · (1 + run level / 60), run level capped at 300.
  // Level 5 adds a Mastery effect (see V.MASTERY, hooked below).
  // =====================================================================================================
  V.MOD_A = { thermite: ['dmg', 0.05], coil: ['rate', 0.035], optics: ['crit', 0.02], sensor: ['critMul', 0.05], mesh: ['hull', 0.05], servo: ['move', 0.025], containment: ['area', 0.03], capacitor: ['zap', 0.06], gyro: ['projSpd', 0.03], tank: ['spray', 0.04], magnet: ['xpMul', 0.03] };
  V.MASTERY = {
    thermite: 'Mastery: burning hostiles take +20% damage from every source.',
    coil: 'Mastery: every 8th volley of each weapon fires twice.',
    optics: 'Mastery: +25% damage to hostiles beyond 350px.',
    sensor: 'Mastery: crits mark the target for 3s: +15% crit damage against it.',
    mesh: 'Mastery: the first hit every 5s is reduced by 60%.',
    servo: 'Mastery: dashing grants 1.5s of +30% damage and 20% dodge.',
    containment: 'Mastery: status effects last 40% longer and blasts are 15% larger.',
    capacitor: 'Mastery: lightning hits chain once more for 50%.',
    gyro: 'Mastery: projectiles gain +2 pierce and +20% damage after the first hit.',
    tank: 'Mastery: Chill also applies Frostburn (5% of your hit per second for 3s).',
    magnet: 'Mastery: XP shards heal 0.2% Max Hull each.'
  };
  V.lvK = () => 1 + Math.min(300, (G.player && G.player.lvl) || 1) / 60;
  V.modFactor = k => { const a = V.MOD_A[k], l = (G.passives && G.passives[k]) || 0; return a && l ? 1 + a[1] * l * V.lvK() : 1; };
  V.mastered = k => ((G.passives && G.passives[k]) || 0) >= 5;
  const baseRecalc = G.recalc;
  G.recalc = initial => {
    baseRecalc(initial);
    const st = G.stats; if (!st || !G.passives) return;
    const f = V.modFactor, prevMax = G.player ? G.player.maxHp : st.maxHp;
    st.dmg *= f('thermite'); st.rate *= f('coil'); st.crit *= f('optics'); st.critMul *= f('sensor');
    st.maxHp = Math.round(st.maxHp * f('mesh')); st.move *= 1 + 1.5 * (f('servo') - 1); st.dashCd /= f('servo');
    st.area *= f('containment'); st.zap *= f('capacitor'); st.projSpd *= f('gyro'); st.spray *= f('tank'); st.chill *= f('tank'); st.xpMul *= f('magnet');
    if (V.mastered('containment')) { st.dur *= 1.4; st.area *= 1.15; }
    if (V.mastered('gyro')) st.bonusPierce = (st.bonusPierce || 0) + 2;
    V.cmdApply(st);
    if (G.player) { if (!initial && st.maxHp > prevMax) G.player.hp += st.maxHp - prevMax; G.player.maxHp = st.maxHp; G.player.hp = Math.min(G.player.hp, st.maxHp); }
  };
  if (LL.PASSIVES) {
    const D = { thermite: '+8% damage and 8% ignite chance per level, then ×(1 + 5% per level, growing with run level).', coil: '+7% fire rate per level, then ×(1 + 3.5% per level, growing with run level).', optics: '+5% crit chance and +8% range per level; crit chance ×(1 + 2% per level, growing).', sensor: '+4% crit chance and +10% crit damage per level; crit damage ×(1 + 5% per level, growing).', mesh: '+15 Max Hull and +2% damage reduction per level; Max Hull ×(1 + 5% per level, growing).', servo: '+9% move speed and −6% dash cooldown per level; then move ×(1 + 3.8% per level, growing), cooldown ÷(1 + 2.5% per level, growing).', containment: '+10% area and +8% effect duration per level; area ×(1 + 3% per level, growing).', capacitor: '+12% lightning damage and +5% fire rate per level; lightning ×(1 + 6% per level, growing).', gyro: '+10% projectile speed, +1 pierce every 2 levels; speed ×(1 + 3% per level, growing).', tank: '+10% spray range and chill per level; both ×(1 + 4% per level, growing).', magnet: '+30% pickup radius and +4% XP per level; XP ×(1 + 3% per level, growing).' };
    for (const k in D) if (LL.PASSIVES[k]) { LL.PASSIVES[k].desc = D[k]; LL.PASSIVES[k].mastery = V.MASTERY[k]; }
  }

  // =====================================================================================================
  // F. BASELINE rework (Frost: movement and dodge focused). +15% move speed, −20% dash cooldown, 2 dash charges, Evasion:
  // 12% dodge, 30% while moving at speed; a dodge grants Momentum (+5% damage per stack, max 6, 4s) and 0.25s i-frames.
  // Dashing through hostile rounds deletes them. Trade-off: −10% Max Hull.
  // =====================================================================================================
  V.BASE = { move: 0.225, dash: 0.2, hull: 0.1, dodge: 0.12, dodgeMove: 0.3, mom: 0.05, momMax: 6, momT: 4, charges: 2 };
  if (LL.OPERATORS.baseline) Object.assign(LL.OPERATORS.baseline, { rig: 'Pathfinder Rig',
    desc: '+22.5% move speed, −20% dash cooldown, 2 dash charges. −10% Max Hull.',
    trait: 'Evasion: 12% chance to dodge a hit, 30% while moving at full speed. Each dodge builds Momentum (+5% damage per stack, up to 6, 4s). Dashing through hostile rounds deletes them.' });
  const baseBonus = M.bonus;
  M.bonus = () => { const b = baseBonus(); if (b.opId === 'baseline') { b.move = (b.move || 0) + V.BASE.move; b.dashcd = (b.dashcd || 0) + V.BASE.dash; b.hpMul = (b.hpMul || 1) * (1 - V.BASE.hull); } return b; };
  V.isBase = () => G.op && G.op.id === 'baseline';
  V.dodgeChance = () => {
    let c = 0; const P = G.player, R = G.v20; if (!P || !R) return 0;
    if (V.isBase()) { const sp = Math.hypot(P.vx || 0, P.vy || 0), full = G.stats ? G.stats.move * 0.8 : 240; c += sp >= full ? V.BASE.dodgeMove : V.BASE.dodge; }
    if (R.servoT > G.time) c += 0.2;
    if (G.b20 && G.b20.dodge) c += G.b20.dodge;
    return Math.min(0.75, c);
  };
  V.momMul = () => { const R = G.v20; return R && R.momT > G.time ? 1 + V.BASE.mom * R.mom : 1; };

  // =====================================================================================================
  // G. Damage hooks (Mastery, BASELINE, Momentum). Outer wrappers.
  // =====================================================================================================
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    if (e && !e.dead && G.state === 'run' && G.stats && G.v20) {
      const P = G.player;
      dmg *= V.momMul();
      if (V.mastered('thermite') && e.burnT > 0) dmg *= 1.2;
      if (V.mastered('optics') && P && U.dist2(P.x, P.y, e.x, e.y) > 350 * 350) dmg *= 1.25;
      if (V.mastered('sensor')) { if (o.crit && e.snsT > G.time) dmg *= 1.15; if (o.crit) e.snsT = G.time + 3; }
      if (V.mastered('tank') && o.kind === 'cryo' && LL.V20S) LL.V20S.apply(e, 'frostburn', 3, dmg * 0.05);
    }
    return baseHurt(e, dmg, o);
  };
  const baseDmgP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const P = G.player, R = G.v20;
    if (P && R && dmg > 0 && !(P.inv > 0) && !(P.dashT > 0)) {
      if (Math.random() < V.dodgeChance()) {
        P.inv = Math.max(P.inv, 0.25); R.dodges++;
        if (V.isBase()) { R.mom = Math.min(V.BASE.momMax, (R.momT > G.time ? R.mom : 0) + 1); R.momT = G.time + V.BASE.momT; }
        if (G.fxBudget === undefined || G.fxBudget > 0) { FX.ring(P.x, P.y, '#f2c14e', P.r, P.r * 3, 0.25, 2); FX.num && FX.num(P.x, P.y - P.r - 10, 'DODGE', 'dodge', null); }
        play('dodge'); return 0;
      }
      if (V.mastered('mesh') && !(R.meshT > G.time)) { dmg *= 0.4; R.meshT = G.time + 5; }
    }
    return baseDmgP(dmg, fx, fy, deb);
  };
  const baseDash = L.onDash;
  L.onDash = (...a) => {
    const r = baseDash ? baseDash(...a) : undefined, R = G.v20, P = G.player;
    if (R && P) {
      if (V.mastered('servo')) R.servoT = G.time + 1.5;
      if (V.isBase()) {
        // dash charges: the base dash set dashCd to the full cooldown; while a spare charge is banked, the next dash comes after 0.3s
        if (R.dashCh > 0) { R.dashCh--; R.chT = R.chT > 0 ? R.chT : G.stats.dashCd; R.quick = true; }
        R.wipeT = G.time + 0.25;
      }
    }
    return r;
  };
  const baseGem = L.onGem;
  if (baseGem) L.onGem = (...a) => { const r = baseGem(...a); if (V.mastered('magnet') && G.player) G.heal ? G.heal(G.player.maxHp * 0.002) : null; return r; };
  // coil mastery: every 8th volley of each weapon fires twice (cooldown refund)
  const baseVol = L.onVolley;
  L.onVolley = w => { baseVol(w); if (w && V.mastered('coil')) { w.v20n = (w.v20n || 0) + 1; if (w.v20n % 8 === 0) w.cdT = Math.min(w.cdT || 0, 0.05); } };

  // =====================================================================================================
  // H. Enemy density (+50% spawn rate everywhere but Dungeon; field cap 320, mega map 480). Swarm dumps 1.5× larger.
  // =====================================================================================================
  V.DENSITY = { extra: 0.5, cap: 320, capMega: 480, swarm: 1.5 };
  const baseWaves = G.updateWaves;
  G.updateWaves = dt => {
    baseWaves(dt);
    if (G.mode === 'dungeon' || G.mode === 'swarm' || G.rush || G.extractDelay > 0 || G.state !== 'run') return;
    const bossWave = G.mode !== 'raid' && G.wave % 5 === 0, ramp = bossWave ? 0.3 : 0.8 + 0.5 * (G.waveT / G.waveLen);
    const R = G.v20; if (!R) return;
    R.spAcc += (2.0 + G.wave * 0.6 + G.run.pushes * 0.8) * ramp * G.diff.spawn * (G.mode === 'raid' ? LL.RAID.spawnMul : 1) * V.DENSITY.extra * dt;
    const cap = LL.M19 && LL.M19.isMega && LL.M19.isMega() ? V.DENSITY.capMega : V.DENSITY.cap;
    while (R.spAcc >= 1) { R.spAcc -= 1; if (G.enemies.length < cap) E.spawnWaveEnemy(); }
  };

  // =====================================================================================================
  // I. SS drops (Frost): every banked drop in a run rolls a fixed SS chance. Raid and Boss Rush 0.035%, Swarm and max-depth
  // Dungeon 0.015%, everything else 0.005%. The item becomes the SS piece of its slot (weapon → VX-00 / VX-09, gear → its
  // VX pattern, Talisman → SS Talisman). Ultimates and artifacts never convert.
  // =====================================================================================================
  V.SS_RATE = { raid: 0.00035, rush: 0.00035, swarm: 0.00015, deep: 0.00015, other: 0.00005 };
  V.ssRate = () => {
    if (G.rush || (S().settings.mode === 'rush')) return V.SS_RATE.rush;
    if (G.mode === 'raid') return V.SS_RATE.raid;
    if (G.mode === 'swarm') return V.SS_RATE.swarm;
    if (G.mode === 'dungeon' && G.dg && G.dg.depth >= 5) return V.SS_RATE.deep;
    return V.SS_RATE.other;
  };
  V.SS_CHARM = 'Crowned';
  V.makeSS = it => {
    if (!it || it.slot === 'ultimate') return null;
    if (it.slot === 'weapon') { const w = Gear.makeWeapon('mythic', U.pick(LL.SS_WEAPONS)); w.grade = 'ss'; w.ev = w.ev || { e: 0, v: 0 }; return w; }
    if (it.slot === 'charm') { const c = L.makeCharm('mythic', it.charm); c.grade = 'ss'; c.ev = { e: 0, v: 0 }; c.name = V.SS_CHARM + ' ' + LL.CHARMS[c.charm].name; return c; }
    const id = LL.V15 && LL.V15.ssOfSlot(it.slot), g = id && LL.SS_GEAR[id]; if (!g) return null;
    const out = { id: U.uid(), slot: g.slot, rarity: 'mythic', grade: 'ss', ssg: id, name: g.name, lvl: 0, stats: [], mods: [], ev: { e: 0, v: 0 }, cal: [] };
    if (Gear.handcraft) Gear.handcraft(out, true);
    return out;
  };
  const baseBank = Gear.bank;
  Gear.bank = (save, items) => {
    if (G.state && G.state !== 'menu' && G.player && Array.isArray(items) && items.length) {
      const rate = V.ssRate(), ss = [];
      items = items.map(it => { if (it && !LL.Grade.of(it) && Math.random() < rate) { const s = V.makeSS(it); if (s) { ss.push(s); return null; } } return it; }).filter(Boolean);
      if (ss.length) {
        for (const s of ss) save.inventory.push(s);
        G.v20 && (G.v20.ssFound = (G.v20.ssFound || []).concat(ss));
        LL.UI.banner('SS-GRADE ' + (LL.SLOT_NAME[ss[0].slot] || 'TALISMAN').toUpperCase() + ' RECOVERED', 2.4); play('evolve');
        const r = baseBank(save, items); r.kept = ss.concat(r.kept || []); return r;
      }
    }
    return baseBank(save, items);
  };
  // SS Talisman: ×2.5 effect, Void track +15% per rank (same as SS gear)
  const baseCharms = L.charms;
  L.charms = sv => {
    const s = sv || S(), out = baseCharms(sv);
    const items = (s.armory.charms || []).map(id => s.inventory.find(i => i.id === id)).filter(Boolean);
    items.forEach((it, i) => { if (it.grade === 'ss' && out[i]) out[i].v *= 2.5 * (1 + 0.15 * ((it.ev && it.ev.v) | 0)); });
    return out;
  };

  // =====================================================================================================
  // J. Auto-equip best (Frost: "auto equip best everywhere"). Picks the highest-Power item per slot (weapon, five gear slots,
  // Secondary, Talismans, artifact). Locked equipped items stay. settings.autoEquip (default on) runs it after every bank.
  // =====================================================================================================
  const powerNow = () => M.power(M.preRunStats());
  V.equipBest = () => {
    const sv = S(), eq = sv.armory.equipped, inv = sv.inventory, ch = [];
    const tryIn = (cur, cands, set) => {
      let best = cur, bp = -1;
      set(cur); bp = powerNow();
      for (const c of cands) { set(c); const p = powerNow(); if (p > bp * 1.0001) { bp = p; best = c; } }
      set(best); return best;
    };
    for (const slot of LL.GEAR_SLOTS) {
      const cur = eq[slot], curIt = cur && inv.find(i => i.id === cur);
      if (curIt && curIt.lk) continue;
      const cands = inv.filter(i => i.slot === slot && i.id !== cur).map(i => i.id);
      if (!cands.length) continue;
      const got = tryIn(cur, cands, id => { eq[slot] = id; });
      if (got !== cur) ch.push(slot);
    }
    if (LL.A18 && LL.A18.secOk && eq.secondary !== undefined) {
      const cur = eq.secondary, curIt = cur && inv.find(i => i.id === cur);
      if (!(curIt && curIt.lk)) {
        // Secondary weapons fire at a fraction of their rating: rank blueprints by rarity, grade and level
        const sc = it => ({ s: 40, ss: 1000, sss: 2000 }[LL.Grade.of(it)] || 0) + RI(it.rarity) * 100 + (it.lvl || 0) + (it.fz || 0) * 30;
        const pool = inv.filter(i => LL.A18.secOk(i, sv)).sort((a, b) => sc(b) - sc(a));
        if (pool[0] && (!curIt || sc(pool[0]) > sc(curIt))) { eq.secondary = pool[0].id; ch.push('secondary'); }
      }
    }
    // Talismans: greedy fill of every rack slot
    if (L.charmSlots) {
      const n = L.charmSlots(), lockedCh = (sv.armory.charms || []).filter(id => { const it = inv.find(i => i.id === id); return it && it.lk; });
      let rack = lockedCh.slice(); const pool = inv.filter(i => i.slot === 'charm' && !rack.includes(i.id));
      const before = (sv.armory.charms || []).join();
      while (rack.length < n && pool.length) {
        let bi = -1, bp = -1;
        for (let i = 0; i < pool.length; i++) { if (rack.some(id => { const r = inv.find(x => x.id === id); return r && r.charm === pool[i].charm && pool[i].grade !== 'ss'; })) continue; sv.armory.charms = rack.concat(pool[i].id); const p = powerNow() + RI(pool[i].rarity) * 1e-9 + (pool[i].grade === 'ss' ? 1e-6 : 0); if (p > bp) { bp = p; bi = i; } }
        if (bi < 0) { for (let i = 0; i < pool.length; i++) if (bi < 0 || RI(pool[i].rarity) > RI(pool[bi].rarity)) bi = i; }
        rack.push(pool[bi].id); pool.splice(bi, 1);
      }
      sv.armory.charms = rack; if (rack.join() !== before) ch.push('charms');
    }
    // artifact: highest strength
    const B = LL.B19;
    if (B && B.d) {
      const d = B.d(), cur = d.inv.find(a => a.u === d.eq);
      if (!(cur && cur.lk) && d.inv.length) {
        const extra = (d.eq2 || []).filter(Boolean);
        const got = tryIn(d.eq, d.inv.filter(a => a.u !== d.eq && !extra.includes(a.u) && B.ARTS[a.id]).map(a => a.u), u => { d.eq = u; });
        if (got !== (cur && cur.u)) ch.push('artifact');
      }
    }
    LL.Save.save();
    return ch;
  };
  const baseEnd = G.endRun;
  G.endRun = (...a) => {
    const r = baseEnd(...a);
    try { if (S().settings.autoEquip) { const c = V.equipBest(); if (c.length) G.v20.autoEq = c; } } catch (err) { console.warn('auto-equip', err); }
    V.recordRun();
    return r;
  };

  // =====================================================================================================
  // K. Live tier list data: every run records each weapon's damage share and DPS (save d.tl). The Codex tier list blends
  // this with a harness baseline (V.TL_BASE: measured Lv.5 / evolved single-weapon DPS on a fixed dummy field).
  // =====================================================================================================
  V.TL_BASE = {};
  V.recordRun = () => {
    try {
      const log = LL.UI && LL.UI.dmgLog && LL.UI.dmgLog(); if (!log) return;
      const rows = [...log.entries()].filter(([k, m]) => k.startsWith('w:') && m.d > 0), tot = rows.reduce((s, [, m]) => s + m.d, 0);
      if (!tot || (G.time || 0) < 20) return;
      const tl = S().tl || (S().tl = { w: {}, runs: 0 }); tl.runs++;
      const pw = M.power(G.stats) || 1;
      for (const [k, m] of rows) {
        const id = k.slice(2), w = tl.w[id] || (tl.w[id] = { n: 0, share: 0, rel: 0, prim: 0 });
        const isPrim = G.weapons[0] && G.weapons[0].id === id;
        w.n++; w.share += m.d / tot; w.rel += Math.log10(1 + m.d / Math.max(1, G.time) / pw); if (isPrim) w.prim++;
      }
      LL.Save.save();
    } catch (err) { console.warn('tier list', err); }
  };

  // =====================================================================================================
  // L. Run state, BASELINE dash charges, Momentum decay
  // =====================================================================================================
  const baseNew = G.newRun;
  G.newRun = (...a) => {
    G.v20 = { bRef: null, bT0: 0, lastBK: 0, spAcc: 0, mom: 0, momT: 0, dodges: 0, dashCh: V.BASE.charges - 1, chT: 0, wipeT: 0, servoT: 0, meshT: 0, ssFound: [], autoEq: null };
    const r = baseNew(...a);
    if (G.mode === 'swarm' && G.diff) G.diff = Object.assign({}, G.diff, { spawn: G.diff.spawn * V.DENSITY.swarm });
    return r;
  };
  const baseUpd = G.update;
  G.update = dt => {
    baseUpd(dt);
    const R = G.v20, P = G.player; if (!R || G.state !== 'run' || !P) return;
    if (G.boss) { V.bossThreat(); V.raidLock(); }
    if (R.quick) { R.quick = false; P.dashCd = Math.min(P.dashCd, 0.3); } // a banked charge: next dash after 0.3s (the base dash set the full cooldown after onDash)
    if (V.isBase() && R.dashCh < V.BASE.charges - 1) { R.chT -= dt; if (R.chT <= 0) { R.dashCh++; R.chT = R.dashCh < V.BASE.charges - 1 ? G.stats.dashCd : 0; } }
    if (R.wipeT > G.time && G.eshots) { for (const b of G.eshots) if (!b.dead && U.dist2(b.x, b.y, P.x, P.y) < (P.r + 26) ** 2) { b.dead = true; b.life = 0; } }
    if (R.momT && R.momT < G.time) { R.mom = 0; R.momT = 0; }
  };

  // =====================================================================================================
  // M. Save: settings.autoEquip / tips / front, tier list d.tl, progress.frontBest
  // =====================================================================================================
  if (LL.V15 && LL.V15.sanitizeItem) { const baseSI = LL.V15.sanitizeItem; LL.V15.sanitizeItem = it => { if (it && it.slot === 'charm' && it.grade === 'ss') { it.rarity = 'mythic'; const ev = it.ev && typeof it.ev === 'object' ? it.ev : {}; it.ev = { e: U.clamp(Math.floor(+ev.e || 0), 0, 5), v: U.clamp(Math.floor(+ev.v || 0), 0, 5) }; return true; } return baseSI(it); }; }
  V.sanitize = d => {
    const st = d.settings;
    st.autoEquip = st.autoEquip === undefined ? true : !!st.autoEquip;
    st.tips = st.tips === undefined ? true : !!st.tips;
    st.motion = st.motion === undefined ? true : !!st.motion;
    const tl = d.tl && typeof d.tl === 'object' ? d.tl : {}, w = {};
    for (const k in (tl.w || {})) { const x = tl.w[k]; if (!LL.WEAPONS[k] || !x) continue; w[k] = { n: Math.max(0, Math.floor(+x.n || 0)), share: Math.max(0, +x.share || 0), rel: +x.rel || 0, prim: Math.max(0, Math.floor(+x.prim || 0)) }; }
    d.tl = { w, runs: Math.max(0, Math.floor(+tl.runs || 0)) };
    d.progress.frontBest = Math.max(0, Math.floor(+d.progress.frontBest || 0));
    for (const it of d.inventory) if (it && it.slot === 'charm' && it.grade) { if (it.grade !== 'ss') delete it.grade; else { it.rarity = 'mythic'; const ev = it.ev || {}; it.ev = { e: U.clamp(ev.e | 0, 0, 5), v: U.clamp(ev.v | 0, 0, 5) }; if (LL.CHARMS[it.charm]) it.name = V.SS_CHARM + ' ' + LL.CHARMS[it.charm].name; } }
  };
})(window.LL);

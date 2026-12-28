// VECTOR WARFARE v1.6 — game systems: Operator rebalance, SS / E-V buffs, base-weapon Signatures, five new Mythic Uniques,
// Tech-Mod Crate, Divine (ex-Solar) + Solaris Cores, Celestial Forge and the SSS-Grade Mythic Unique "VX-99 Null Meridian".
(function (LL) {
  const G = LL.G, U = LL.U, FX = LL.FX, Wp = LL.Weapons, St = LL.Status, TP = LL.TechParts;
  const S = () => LL.Save.data, TAU = Math.PI * 2;
  const play = (n, a) => LL.Audio.play(n, a);
  const V = LL.V16 = {};
  const op = () => LL.Meta.operator().id;
  const uq = id => !!(G.uniq && G.uniq.has(id));
  // v1.7 Ascendant (Null Meridian): +5% damage and +3% fire rate per stack (was 3% / 2%), max 15 (was 10), 8s window (was 6s)
  V.ASC = { dmg: 0.05, rate: 0.03, max: 15, dur: 8 };

  // =====================================================================================================
  // Operators: BULWARK and SPECTRE brought up to DEADEYE / VULCAN
  // =====================================================================================================
  Object.assign(LL.OPERATORS.bulwark, { desc: '+55% Max Hull, +25% damage reduction, +12% ATK, anchored (immune to slows, ice drift and recoil). −5% Move Speed.',
    trait: 'Hits taken stack Kinetic Vengeance (+12% ATK each, up to +60%). Dashing emits a 160px shockwave that shreds 30% enemy armor. At 5 stacks your hits also stagger non-boss hostiles.' });
  Object.assign(LL.OPERATORS.spectre, { desc: 'No bonus Hull. +22% Move Speed, −20% Dash cooldown, +30% damage, +15% XP and Scrap. Dash phase lasts 0.6s.',
    trait: 'Continuous Hull regeneration at 3.5% per second; at full Hull it charges a shield up to 25% Max Hull. Phase Strike: for 2s after a dash, hits deal +35% damage and crits refund 0.1s of every cooldown.' });
  if (LL.OP_PROFILE) { LL.OP_PROFILE.bulwark = [3, 5, 1, 3]; LL.OP_PROFILE.spectre = [4, 2, 5, 3]; }
  const baseBonus = LL.Meta.bonus;
  LL.Meta.bonus = () => {
    const b = baseBonus();
    if (b.opId === 'bulwark') { b.dmgMul *= 1.12; b.move += 0.05; } // v1.5 gave −10% move; net −5%
    else if (b.opId === 'spectre') b.dmgMul *= 1.3 / 1.18;
    return b;
  };
  const basePow = LL.Loadout.powerMods;
  LL.Loadout.powerMods = (...a) => { const p = basePow(...a), o = op(); if (o === 'bulwark') p.off *= 1.1; else if (o === 'spectre') p.off *= 1.1; return p; };
  const baseDash = LL.Loadout.onDash;
  LL.Loadout.onDash = (...a) => { baseDash(...a); if (op() === 'spectre') G.phaseT = G.time + 2; if (uq('afterimage') && G.weapons[0]) { G.weapons[0].cd = 0; G.uqAfter = true; } };

  // =====================================================================================================
  // Commander Hull (Frost 09:01: "all bosses are bullet sponges" at 530k Power vs 150k Threat, Sector 03 Cataclysmic W5).
  // Cause: Power-adaptive commander Hull, (Power / Threat)^1.25 up to ×24 on Extreme / Cataclysmic (×5.1 there: 90M Hull
  // instead of 18M), so out-powering a wave made its commander spongier. Now out-powering mostly pays off: a mild
  // ((k / 2)^0.35, max ×2) bump only past 2× Threat. Cataclysmic commander Hull ×8 → ×5, armor 54% → 45%;
  // raid Crucible adapt halved and capped at ×4 (×3 Medium / Hard); Sanctum commanders on Cataclysmic ×3.0 → ×2.2.
  // =====================================================================================================
  const E = LL.Enemies;
  E.bossAdapt = () => {
    const k = LL.Meta.power(G.stats) / Math.max(1, (LL.Meta.threatVL || LL.Meta.threatV)(G.wave, G.run.pushes));
    return k > 2 ? Math.min(2, Math.pow(k / 2, 0.35)) : 1;
  };
  Object.assign(LL.DIFFICULTIES.cataclysm, { boss: 5, armor: 0.45 });
  Object.assign(LL.DIFFICULTIES.overdrive, { armor: 0.38 });
  LL.V13.raidAdapt = { low: [0, 0.2, 0.28, 0.35], high: [0.3, 0.38, 0.45, 0.5] }; LL.V13.raidCap = 4; LL.V13.raidCapLow = 3;
  LL.V13.sanctum.cataclysm = 2.2; LL.V13.sanctum.overdrive = 1.8;

  // =====================================================================================================
  // Mythic Uniques: one more per slot (thruster gets its first). Drops pick randomly among the slot's Uniques.
  // =====================================================================================================
  Object.assign(LL.UNIQUES, {
    afterimage: { slot: 'thruster', name: 'KS-9 Afterimage Drive', kit: ['afterburner', 'breach', 'voidtread'], desc: 'Dashing resets your Primary cooldown; that next volley deals +80% damage.' },
    heliostat: { slot: 'core', name: 'HX-3 Heliostat Reactor', kit: ['overcharge', 'redline', 'static'], desc: 'Every 20 kills vents for 3s: +40% fire rate and +20% damage.' },
    lattice: { slot: 'plating', name: 'BW-11 Bastion Lattice', kit: ['spall', 'scavenger', 'phoenix'], desc: 'Above 70% Hull, damage taken −30%. Falling below 40% Hull grants a 50% Max Hull shield (30s cooldown).' },
    headsman: { slot: 'gauntlets', name: 'EX-2 Headsman Rig', kit: ['executioner', 'hollowpoint', 'swarm'], desc: 'Hits on hostiles below 25% Hull deal +60% damage. Elite kills restore 3% Hull.' },
    oracle: { slot: 'optics', name: 'OR-5 Oracle Array', kit: ['rangelaser', 'triangulate', 'ballistic'], desc: '+25% range. Every 6s marks the toughest hostile in range: it takes +35% damage for 4s.' }
  });
  // weighted pick among a slot's Uniques (v1.5 always took the first one)
  V.pickUnique = slot => { const ks = Object.keys(LL.UNIQUES).filter(k => LL.UNIQUES[k].slot === slot); return ks.length ? U.pick(ks) : null; };

  // =====================================================================================================
  // New statuses (Null Meridian): UNMADE (stacking vulnerability + slow), SEVERED (Hull decay)
  // =====================================================================================================
  St.DEF.unmade = { name: 'Unmade', color: '#b0123a', max: 10, take: 0.05 };
  St.DEF.severed = { name: 'Severed', color: '#7a1f5c', desc: 'Loses 1.5% Max Hull per second, 0.15% for commanders.' };
  const baseTaken = St.takenMul;
  St.takenMul = e => baseTaken(e) + (St.has(e, 'unmade') ? 0.05 * e.fx.unmade.n : 0);
  const baseSlow = St.slowMul;
  St.slowMul = e => baseSlow(e) * (St.has(e, 'unmade') ? 1 - 0.03 * e.fx.unmade.n : 1);
  const baseStUpd = St.update;
  St.update = (e, dt) => {
    baseStUpd(e, dt);
    if (St.has(e, 'severed') && !e.dead) { const d = e.max * (e.boss ? 0.0015 : 0.015) * dt; G.dotHit(e, d, 'severed'); e.sevAcc = (e.sevAcc || 0) + d; if ((e.sevT = (e.sevT || 0) - dt) <= 0) { e.sevT = 0.5; if (S().settings.damageNumbers) FX.num(e.x, e.y - e.r, e.sevAcc, 'bleed', e); e.sevAcc = 0; } }
  };

  // =====================================================================================================
  // SS buffs: VX-09 Cataclysm faster and harder-hitting; E/V tracks scale +20% per rank (was +12%) — see arsenal.js
  // =====================================================================================================
  const cat = LL.WEAPONS.cataclysm;
  cat.lv = [null, { dmg: 56, cd: 2.8, n: 1, chain: 6 }, { dmg: 64, cd: 2.6, n: 1, chain: 6 }, { dmg: 72, cd: 2.4, n: 2, chain: 7 }, { dmg: 82, cd: 2.2, n: 2, chain: 7 }, { dmg: 96, cd: 2.0, n: 3, chain: 8 }];
  cat.lvText = ['', '1 plasma sphere.', '+ATK, faster.', '2 spheres, +1 chain.', '+ATK, faster.', '3 spheres, +1 chain.'];
  cat.desc = 'Launches a 100px plasma sphere every 2.8s (280% ATK on impact) that chains 110% ATK lightning across 6 enemies every 0.3s in flight, then collapses into a 210px implosion and a 400% ATK blast.';
  Object.assign(LL.EVOLVED.zerohour, { dmg: 110, cd: 1.9, n: 3, chain: 9, desc: 'Three plasma spheres chain lightning across 9 targets, collapse into 280px implosions and leave a thermobaric fire field.' });
  LL.SS_TRACK_TXT = {
    e: 'Per rank: +20% Divine damage, +5% area. E3: Divine hits apply 2 Rupture stacks. E5 adds a reverse follow-up strike.',
    v: 'Per rank: +20% Void damage, +chain reach. V3: Void hits Shock for 3s. V5 adds one extra Void projectile.'
  };

  // =====================================================================================================
  // Base weapons: +20% ATK and a Lv.5 Signature each (applies at Lv.5 and on the evolved form)
  // =====================================================================================================
  const SIG = {
    pulse: 'Every 6th volley also fires a piercing gauss slug for 300% ATK.',
    scatter: 'Pellets deal +35% damage within 160px.',
    tri: 'Rounds deal +25% damage to Shocked targets.',
    orbit: 'Drone hits add 1 Rupture stack (+6% damage taken, max 5).',
    arcwelder: 'Arcs have a 15% chance to stun non-boss hostiles for 0.4s.',
    razor: 'Disc hits add 1 Bleed stack.',
    cryo: 'Spray deals +25% damage to Chilled targets and has a 10% chance to Freeze for 0.6s.',
    magspike: 'Spikes Corrode targets for 2s (+20% damage taken).',
    ionbeacon: 'Beacon strikes Shock targets for 2s.',
    seeker: 'Missiles deal +30% damage to Elites and Commanders.',
    repulsor: 'Each hostile hit by a pulse restores 0.5% Max Hull as shield (up to 20%).'
  };
  for (const [id, t] of Object.entries(SIG)) {
    const w = LL.WEAPONS[id]; if (!w) continue;
    if (w.lv) for (let i = 1; i < w.lv.length; i++) if (w.lv[i] && w.lv[i].dmg) w.lv[i].dmg = Math.round(w.lv[i].dmg * 1.2 * 10) / 10;
    if (w.evo && LL.EVOLVED[w.evo] && !LL.EVOLVED[w.evo].v16) { LL.EVOLVED[w.evo].v16 = true; if (LL.EVOLVED[w.evo].dmg) LL.EVOLVED[w.evo].dmg = Math.round(LL.EVOLVED[w.evo].dmg * 1.2 * 10) / 10; }
    w.sig = t; w.desc = (w.desc || '') + ' Lv.5 Signature: ' + t;
  }
  const sigOn = w => w && (w.evo || w.lv >= 5) && SIG[w.id];
  const baseVolley = LL.Loadout.onVolley;
  LL.Loadout.onVolley = w => {
    baseVolley(w);
    if (w === G.weapons[0] && G.uqAfter) { G.uqAfter = false; G.afterT = G.time + 0.25; }
    if (sigOn(w) && w.id === 'pulse' && (w.volley || 0) % 6 === 0) {
      const P = G.player, a = G.lastAim != null ? G.lastAim : P.face, s = Wp.mkShot(P.x, P.y, a, 2200 * G.stats.projSpd, 3 * Wp.stats(w).dmg * G.stats.dmg, 0.5, 6, 99, '#ffd36b', 'rail', G.rollCrit());
      s.tp = w; G.shots.push(s); play('raillance');
    }
  };

  // =====================================================================================================
  // Damage hooks: Signatures, Uniques, Spectre Phase Strike, Null Meridian Ascendant stacks
  // =====================================================================================================
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    if (e && !e.dead && G.state === 'run') {
      const w = G.tpCtx;
      if (sigOn(w)) {
        const id = w.id, P = G.player;
        if (id === 'scatter' && U.dist2(P.x, P.y, e.x, e.y) < 160 * 160) dmg *= 1.35;
        else if (id === 'tri' && St.has(e, 'shock')) dmg *= 1.25;
        else if (id === 'orbit') St.apply(e, 'rupture', 3, 1);
        else if (id === 'arcwelder' && !e.boss && Math.random() < 0.15) e.stunT = Math.max(e.stunT || 0, 0.4);
        else if (id === 'razor') St.apply(e, 'bleed', 3, 1);
        else if (id === 'cryo') { if (e.chillT > 0) dmg *= 1.25; if (Math.random() < 0.1) St.apply(e, 'freeze', 0.6); }
        else if (id === 'magspike') St.apply(e, 'corrode', 2);
        else if (id === 'ionbeacon') St.apply(e, 'shock', 2);
        else if (id === 'seeker' && (e.boss || e.elite)) dmg *= 1.3;
        else if (id === 'repulsor') { const cap = P.maxHp * 0.2; if (P.shield < cap) P.shield = Math.min(cap, P.shield + P.maxHp * 0.005); }
      }
      if (G.phaseT > G.time && op() === 'spectre') dmg *= 1.35;
      if (G.afterT > G.time && w && w === G.weapons[0]) dmg *= 1.8;
      if (uq('headsman') && e.hp < e.max * 0.25) dmg *= 1.6;
      if (G.heliT > G.time) dmg *= 1.2;
      if (G.oracleMark === e && G.oracleT > G.time) dmg *= 1.35;
      if (G.nmAsc && G.nmAscT > G.time) dmg *= 1 + V.ASC.dmg * G.nmAsc;
      if (op() === 'bulwark' && G.ld && G.ld.kv >= 5 && !e.boss) e.stunT = Math.max(e.stunT || 0, 0.12);
    }
    const r = baseHurt(e, dmg, o);
    if (o.crit && G.phaseT > G.time && op() === 'spectre' && (G.phaseBudget || 0) >= 0.1) { G.phaseBudget -= 0.1; for (const x of G.weapons) if (x.cd > 0) x.cd = Math.max(0, x.cd - 0.1); }
    return r;
  };
  // Bulwark Kinetic Vengeance: +12% per stack (loadout.js applies +8%; top up the difference)
  const baseKv = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => baseKv(e, G.ld && G.ld.kv && op() === 'bulwark' ? dmg * (1 + 0.12 * G.ld.kv) / (1 + 0.08 * G.ld.kv) : dmg, o);

  const baseKill = LL.Loadout.onKill;
  LL.Loadout.onKill = e => {
    baseKill(e);
    if (uq('heliostat')) { G.heliN = (G.heliN || 0) + 1; if (G.heliN % 20 === 0) { G.heliT = G.time + 3; play('keystone'); FX.ring(G.player.x, G.player.y, '#ffb347', 10, 140, 0.4, 5); } }
    if (uq('headsman') && e.elite) G.heal(G.player.maxHp * 0.03);
    if (G.nm && St.has(e, 'unmade')) { G.nmAsc = Math.min(V.ASC.max, (G.nmAsc || 0) + 1); G.nmAscT = G.time + V.ASC.dur; }
  };
  // subtle polish: kill pop ring and crit spark (scaled by the VFX setting, throttled per frame)
  const baseKill2 = LL.Loadout.onKill;
  LL.Loadout.onKill = e => { baseKill2(e); if (!e.boss && G.fxBudget > 0 && Math.random() < FX.vfx()) { G.fxBudget--; FX.ring(e.x, e.y, e.color || '#f2b33d', e.r * 0.4, e.r * 1.9, 0.22, 2); } };
  const baseHurt3 = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => { const r = baseHurt3(e, dmg, o); if (o.crit && e && G.fxBudget > 0 && Math.random() < 0.35 * FX.vfx()) { G.fxBudget--; FX.burst(e.x, e.y - e.r * 0.3, '#ffd36b', 4, 1.2, 0.18, 1.6); } return r; };
  // Heliostat fire rate, Oracle range + marks, Lattice shield, budgets
  const baseRate = G.fireRateMul;
  G.fireRateMul = () => baseRate() * (G.heliT > G.time ? 1.4 : 1) * (G.nmAsc && G.nmAscT > G.time ? 1 + V.ASC.rate * G.nmAsc : 1);
  const baseRecalc = G.recalc;
  G.recalc = initial => { baseRecalc(initial); if (uq('oracle')) G.stats.range *= 1.25; };
  const baseDmgP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const P = G.player;
    if (uq('lattice') && P.hp > P.maxHp * 0.7) dmg *= 0.7;
    const r = baseDmgP(dmg, fx, fy, deb);
    if (uq('lattice') && P.hp > 0 && P.hp < P.maxHp * 0.4 && !(G.latticeCd > G.time)) { G.latticeCd = G.time + 30; P.shield = Math.max(P.shield, P.maxHp * 0.5); FX.ring(P.x, P.y, '#c9a24a', P.r, 120, 0.5, 6); play('keystone'); }
    return r;
  };
  const basePick = G.updatePickups;
  G.updatePickups = dt => {
    basePick(dt);
    G.phaseBudget = Math.min(1, (G.phaseBudget || 0) + dt);
    G.fxBudget = 6; // per-frame cap for v1.6 polish particles
    if (uq('oracle') && !(G.oracleNext > G.time)) {
      G.oracleNext = G.time + 6; let best = null;
      for (const e of G.query(G.player.x, G.player.y, 700)) if (!e.dead && (!best || e.max > best.max)) best = e;
      if (best) { G.oracleMark = best; G.oracleT = G.time + 4; G.marked = best; best.markT = G.time + 4; }
    }
  };
  const baseNew = G.newRun;
  G.newRun = (...a) => {
    Object.assign(G, { phaseT: 0, phaseBudget: 1, uqAfter: false, afterT: 0, heliN: 0, heliT: 0, oracleNext: 0, oracleMark: null, oracleT: 0, latticeCd: 0, nm: null, nmAsc: 0, nmAscT: 0, nmMarks: [] });
    return baseNew(...a);
  };

  // =====================================================================================================
  // Tech-Mod Crate: Tech-Parts only, 3 per crate, Legendary+ guaranteed within 10 crates
  // =====================================================================================================
  V.TECH_CRATE = { name: 'Tech-Mod Crate', keys: 2, keys10: 18, scrap: 1800, scrap10: 16000, per: 3, w: [52, 33, 12, 3], pity: 10, desc: 'Three Tech-Parts per crate for the Armory weapon sockets. Legendary+ within 10 crates.' };
  V.techPrice = n => { const c = V.TECH_CRATE, a = S().account, keys = n === 10 ? c.keys10 : c.keys * n, scrap = n === 10 ? c.scrap10 : c.scrap * n; return a.keys >= keys ? { keys, scrap: 0, ok: true } : { keys: 0, scrap, ok: a.scrap >= scrap }; };
  V.openTech = n => {
    const p = V.techPrice(n), sv = S(), c = V.TECH_CRATE; if (!p.ok) return null;
    sv.account.keys -= p.keys; sv.account.scrap -= p.scrap;
    const got = [];
    for (let i = 0; i < n; i++) {
      sv.crates.techPity = (sv.crates.techPity || 0) + 1;
      for (let k = 0; k < c.per; k++) {
        const force = k === 0 && sv.crates.techPity >= c.pity, part = TP.roll(force ? [0, 0, 80, 20] : c.w);
        if (LL.TP_RARITIES.indexOf(part.r) >= 2) sv.crates.techPity = 0;
        if (TP.add(part)) got.push(part); else got.push(Object.assign({ salvaged: true }, part));
      }
    }
    sv.crates.opened++; LL.Save.save();
    return got;
  };

  // =====================================================================================================
  // Divine (ex-Solar) + Solaris Cores, Celestial Forge, SSS-Grade Mythic Unique "VX-99 Null Meridian"
  // =====================================================================================================
  V.SSS_COST = { solaris: 24, scrap: 250000 }; // v1.7: 20,000 → 250,000 Scrap (Frost)
  V.isSSS = it => LL.Grade.of(it) === 'sss'; // v1.7: real grade tier
  V.solarisValue = it => {
    if (!it || V.isSSS(it) || LL.Grade.of(it) !== 'ss') return 0;
    const ev = it.ev || { e: 0, v: 0 };
    return it.slot === 'weapon' ? 6 + (ev.e | 0) + (ev.v | 0) : 4 + Math.floor(((ev.e | 0) + (ev.v | 0)) / 2);
  };
  V.salvageSS = id => {
    const sv = S(), it = sv.inventory.find(i => i.id === id), n = V.solarisValue(it);
    if (!n || LL.Gear.isEquipped(sv, id)) return 0;
    sv.inventory = sv.inventory.filter(i => i !== it); sv.account.solaris = (sv.account.solaris || 0) + n; LL.Save.save(); return n;
  };
  V.canForgeSSS = () => { const a = S().account; return (a.solaris || 0) >= V.SSS_COST.solaris && a.scrap >= V.SSS_COST.scrap && S().inventory.length < LL.Gear.INV_CAP; };
  V.forgeSSS = () => {
    if (!V.canForgeSSS()) return null;
    const a = S().account; a.solaris -= V.SSS_COST.solaris; a.scrap -= V.SSS_COST.scrap;
    const it = LL.Gear.makeWeapon('mythic', 'nullmeridian'); it.grade = 'sss'; it.ev = { e: 0, v: 0 };
    S().inventory.push(it); LL.Save.save(); return it;
  };
  // grade plumbing (v1.7): SSS is its own grade in LL.GRADES / LL.Grade (×1.35 on the SS curve lives there now)

  LL.WEAPONS.nullmeridian = { id: 'nullmeridian', name: 'VX-99 Null Meridian', cls: 'Twin Lance / Void Well', short: 'V99', sgrade: true, ss: true, sss: true, grade: 'sss', pair: 'sensor', evo: 'nullcrown',
    color: '#b0123a', color2: '#7a1f5c', speed: 2000, range: 720,
    desc: 'Twin void lances fire alternately (220% ATK, pierce everything, Unmade +1). Every 3.8s a Void Well collapses on the densest target (90% ATK per 0.4s, pulls hostiles). Every 10s Eclipse Sentence marks the toughest hostile: after 0.8s it takes 15% of its Max Hull (Commanders 6%) plus 600% ATK in 240px and everything hit is Severed.',
    lv: [null, { dmg: 60, cd: 0.6, n: 2 }, { dmg: 68, cd: 0.56, n: 2 }, { dmg: 78, cd: 0.52, n: 2 }, { dmg: 90, cd: 0.48, n: 2 }, { dmg: 104, cd: 0.44, n: 2 }],
    lvText: ['', 'Twin lances, Void Well, Eclipse Sentence.', '+ATK, faster.', '+ATK, faster.', '+ATK, faster.', '+ATK, faster.'] };
  LL.EVOLVED.nullcrown = { id: 'nullcrown', name: 'Null Meridian: Absolute', short: 'NMA', base: 'nullmeridian', color: '#e8183a', color2: '#7a1f5c', dmg: 120, cd: 0.4, n: 3, speed: 2200, range: 780,
    desc: 'Three lances per volley, Void Wells every 3s and Eclipse Sentence every 8s.' };
  LL.SSS_TXT = {
    e: 'Per rank: +20% lance damage. E5 adds a third lance.',
    v: 'Per rank: +20% Void Well and Eclipse Sentence damage. V5 cuts the Sentence cooldown to 7s.'
  };
  const ssE = () => (G.ss && G.ss.e) || 0, ssV = () => (G.ss && G.ss.v) || 0;
  const strike = (e, dmg, o) => { const c = G.rollCrit(); return G.hurtEnemy(e, dmg * (c ? G.stats.critMul : 1), Object.assign({ crit: c, silent: !c }, o)); };
  Wp.custom.nullmeridian = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player, A = s.dmg * G.stats.dmg, E = ssE(), Vt = ssV();
    const nm = G.nm || (G.nm = { well: 1.5, sent: 4, side: 1 });
    const ang = Wp.ready(w, dt, s.cd, range);
    if (ang !== null) {
      const n = (w.evo ? 3 : 2) + (E >= 5 ? 1 : 0), face = ang, nx = -Math.sin(face), ny = Math.cos(face);
      for (let i = 0; i < n; i++) {
        nm.side = -nm.side; const off = nm.side * (16 + 8 * i), sp = s.speed * G.stats.projSpd;
        const sh = Wp.mkShot(P.x + nx * off, P.y + ny * off, face + nm.side * 0.02, sp, 2.2 * A * (1 + 0.2 * E), range * 1.2 / sp, 7, 99, i % 2 ? '#7a1f5c' : '#e8183a', 'lance', G.rollCrit());
        sh.evo = true; sh.src = 'nullmeridian'; sh.onHit = (q, e) => St.apply(e, 'unmade', 4, 1); G.shots.push(sh);
      }
      if (LL.A27 && (nm.vol = (nm.vol || 0) + 1) % LL.A27.N.sever.every === 0) LL.A27.sever(w, P.x + Math.cos(face) * 30, P.y + Math.sin(face) * 30, face, range, A * (1 + 0.2 * E)); // v2.6.2
      FX.ring(P.x + Math.cos(face) * 20, P.y + Math.sin(face) * 20, '#e8183a', 3, 34, 0.18, 3); play('voidlance');
    }
    // Void Well on the densest cluster in range
    if ((nm.well -= dt) <= 0) {
      nm.well = w.evo ? 3 : 3.8; let best = null, bc = 0;
      for (const e of G.query(P.x, P.y, range)) { if (e.dead) continue; const c = G.query(e.x, e.y, 160).length; if (c > bc) { bc = c; best = e; } }
      if (best && LL.LIST_CAPS.vortex > G.vortex.length) { G.vortex.push({ x: best.x, y: best.y, r: 180 * G.stats.area, t: 0, T: 2.4, tick: 0, dmg: 0.9 * A * (1 + 0.2 * Vt), evo: false, acc: 0, atk: A, col: '#7a1f5c', rot: Math.random() * TAU, nm: true }); play('implode'); }
    }
    // Eclipse Sentence
    if ((nm.sent -= dt) <= 0) {
      let best = null; for (const e of G.query(P.x, P.y, range * 1.25)) if (!e.dead && (!best || e.max > best.max)) best = e;
      if (best) { nm.sent = ((w.evo ? 8 : 10) - (Vt >= 5 ? 3 : 0)) * (V.sentMul ? V.sentMul() : 1); G.nmMarks.push({ e: best, t: 0, T: 0.8, A: A * (1 + 0.2 * Vt) }); play('lock'); }
      else nm.sent = 0.5;
    }
  };
  V.updateMarks = dt => {
    if (!G.nmMarks || !G.nmMarks.length) return;
    for (let i = G.nmMarks.length - 1; i >= 0; i--) {
      const m = G.nmMarks[i]; m.t += dt; if (m.e && !m.e.dead) { m.x = m.e.x; m.y = m.e.y; }
      if (m.t < m.T) continue;
      G.nmMarks.splice(i, 1); if (m.x === undefined) continue;
      const R = 240 * G.stats.area;
      if (m.e && !m.e.dead) { G.sentHit = true; try { G.hurtEnemy(m.e, m.e.max * (G.mode === 'dungeon' ? (m.e.boss ? 0.21 : 0.4) : (m.e.boss ? 0.06 : 0.15)), { kind: 'evo', crit: false, sentence: true }); } finally { G.sentHit = false; } } // v1.8: Dungeon +25 / +15 points (40% / 21%), and the Sentence ignores the 5% commander hit cap (gates still apply)
      for (const e of G.query(m.x, m.y, R)) if (!e.dead && U.dist2(m.x, m.y, e.x, e.y) < (R + e.r) ** 2) { strike(e, 6 * m.A, { kind: 'evo', blast: true, nmSent: true }); St.apply(e, 'severed', 5); }
      FX.hint = 'rift'; FX.ring(m.x, m.y, '#e8183a', 10, R * 1.3, 0.55, 9); FX.ring(m.x, m.y, '#c02a8a', R * 1.3, 12, 0.45, 7); FX.hint = null; FX.explosion(m.x, m.y, R * 0.8, '#b0123a', true); // v2.6.2: the ground tears
      G.craters.push({ x: m.x, y: m.y, r: R * 0.45, t: 7, max: 7, seed: Math.random() * 99, hex: '#e8183a' }); if (G.craters.length > 40) G.craters.shift();
      G.shake(10); G.hitstop = Math.max(G.hitstop || 0, 0.05); play('collapse');
    }
  };
  const baseWU = Wp.update;
  Wp.update = (...a) => { const r = baseWU(...a); V.updateMarks(a[0]); return r; };

  // =====================================================================================================
  // Save hook (Save.sanitize): Solaris balance, tech crate pity
  // =====================================================================================================
  V.sanitize = d => {
    d.account.solaris = Math.max(0, Math.floor(+d.account.solaris || 0));
    d.crates.techPity = Math.max(0, Math.floor(+d.crates.techPity || 0));
  };
})(window.LL);

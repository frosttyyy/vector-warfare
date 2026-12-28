// VECTOR WARFARE v1.8 — LL.V18 core: Extinction difficulty, live Power-adaptive scaling ("Threat Lock"), endless model,
// wave caps (Sector Ops 30, Swarm 50, Boss Raid unlimited), raid cycles + raid drops, adaptive Threat readout, 5× speed.
// Loads after perks17.js. Everything hooks through wrappers; no core simulation file is regenerated.
(function (LL) {
  const U = LL.U, G = LL.G, M = LL.Meta, E = LL.Enemies, FX = LL.FX;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);
  const V = LL.V18 = {};
  const dk = () => S().settings.difficulty;

  // =====================================================================================================
  // A. Extinction — sixth rung above Cataclysmic. Effective Hull ladder at wave 1: 1 · 3.5 · 7.3 · 13.2 · 23.7.
  // =====================================================================================================
  const D = LL.DIFFICULTIES;
  D.extinction = { name: 'Extinction', hp: 18, spd: 1.24, spawn: 2.0, dmg: 2.3, boss: 6.5, armor: 0.5, hostArmor: 0.24, grow: 0.06, elite: 0.13, scrap: 4, xp: 2.9, luck: 2.6,
    desc: 'Above Cataclysmic. 24× hostile Hull, 24% plating, hulls grow 6% per wave, and Threat Lock: hostiles scale to your live Power and every hit removes at least 9% Max Hull (armor counts at half).' };
  LL.DIFF_GATES.extinction = { clear: 'cataclysm', power: 400000 };
  // v1.8 (Frost: "I die in a few hits but crush the enemies"): the per-hit cap was 45–50% of Max Hull on the top tiers, so two
  // or three hits killed regardless of armor. New caps are lower and armor shrinks them further (DR counts at half).
  Object.assign(LL.HIT_CAP, { standard: 0.2, veteran: 0.22, overdrive: 0.24, cataclysm: 0.26, extinction: 0.28 });
  LL.hitCap = () => { const c = LL.HIT_CAP[LL.Save.data.settings.difficulty] || 0.3, a = (G.stats && G.stats.armor) || 0; return c * (1 - U.clamp(a, 0, 0.9) * 0.5); };
  if (LL.V13) {
    if (!LL.V13.endgame.includes('extinction')) LL.V13.endgame.push('extinction');
    LL.V13.bossAdapt.extinction = 1.1;
    LL.V13.floor.extinction = 1.46;
    LL.V13.dgComp.extinction = Math.pow(5.5 / D.extinction.hp, 0.6);
    LL.V13.sanctum.extinction = 2.6;
  }
  if (LL.BOSS_V12) LL.BOSS_V12.adapt.extinction = 0.75;
  if (LL.Dungeon && LL.Dungeon.ADAPT) LL.Dungeon.ADAPT.extinction = 0.55;

  // =====================================================================================================
  // B. Threat Lock — live Power-adaptive hostile Hull (Frost: "I can stand still in the hardest configuration at wave 5
  // with 4.8M Power"). Power grows ~DPS^0.8 and ThreatV ~Hull^0.8, so a Hull multiplier of (Power ÷ (tgt · ThreatV))^1.25
  // holds the fight at the target Power ÷ Threat ratio. Only ever raises Hull (×1 when you are under the target).
  //   Extinction tgt 0.85 (HIGH edge) · Cataclysmic tgt 1.5 (LOW edge, so out-gearing still pays off) · Endless: every tier,
  //   tgt 1.5 × 0.975^(wave − 1), floor 0.35, so the run eventually outscales any build.
  // Commanders take the multiplier at ^0.9, the raid boss adapts once at spawn (see D). Dungeon floors already adapt.
  // =====================================================================================================
  V.LOCK = { extinction: 0.85, cataclysm: 1.5 };
  V.ENDLESS = { start: 1.5, decay: 0.975, floor: 0.35 }; // seed estimate only; the live loop uses V.rho
  V.CAPS = { sector: 30, swarm: 50 }; // Boss Raid: no limit; Dungeon: floors (unchanged)
  V.cap = () => (G.mode && V.CAPS[G.mode]) || 0;
  V.endless = () => !!S().settings.endless && (G.mode === 'sector' || G.mode === 'swarm');
  V.target = wave => {
    const mode = G.state && G.state !== 'menu' ? G.mode : S().settings.mode;
    if (mode === 'dungeon') return 0;
    const lock = V.LOCK[dk()] || 0, w = wave || G.wave || 1;
    const endless = S().settings.endless && (mode === 'sector' || mode === 'swarm');
    const en = endless ? Math.max(V.ENDLESS.floor, V.ENDLESS.start * Math.pow(V.ENDLESS.decay, w - 1)) : 0;
    return lock && en ? Math.min(lock, en) : lock || en;
  };
  const baseTV = M.threatV; // un-adapted readout threat (v1.5 recalibrated)
  V.want = (pw, wave, pushes) => {
    const tgt = V.target(wave); if (!tgt) return 1;
    const t = Math.max(1, baseTV(wave, pushes || 0));
    return U.clamp(Math.pow(Math.max(1, pw / (tgt * t)), 1.25), 1, 1e30); // v2.0.0: cap 1e7 → 1e30
  };
  // Closed loop on what actually happens, because the Power rating is only a proxy for DPS: every 0.5s compare the damage
  // you deal (each hit counted up to three full Hulls of its target, so overkill shows but a single nuke cannot inflate it)
  // with the base Hull the director spawns per second. Hull multiplier → ρ · DPS ÷ spawn Hull, where ρ is the share of your
  // output the field soaks: Extinction 1.0, Cataclysmic 0.55, Endless 0.5 rising 2.5% per wave (max 1.6).
  // Until 3s of samples exist the Power-based estimate (V.want) seeds it.
  V.RHO = { extinction: 1.0, cataclysm: 0.55 };
  V.rho = wave => {
    const mode = G.mode, base = V.RHO[dk()] || 0, endless = S().settings.endless && (mode === 'sector' || mode === 'swarm');
    const en = endless ? Math.min(1.6, 0.5 * Math.pow(1.025, (wave || 1) - 1)) : 0;
    return Math.max(base, en);
  };
  V.tick = dt => {
    const R = G.v18; if (!R || !G.stats) return;
    R.acc += dt; R.age += dt; if (R.acc < 0.5) return;
    const step = R.acc; R.acc = 0;
    const kk = 1 - Math.exp(-step / 3);
    R.dps += (R.dmgAcc / step - R.dps) * kk; R.own = (R.own || 0) + ((R.ownAcc || 0) / step - (R.own || 0)) * kk; R.ownAcc = 0; R.hull += (R.hullAcc / step - R.hull) * kk; R.dmgAcc = 0; R.hullAcc = 0;
    R.inc = (R.inc || 0) + (((R.incAcc || 0) / step) - (R.inc || 0)) * kk; R.incAcc = 0; // Hull + shield you lose per second (after armor)
    R.pw = M.power(G.stats);
    let want = 1;
    if (G.boss && !G.boss.dead) return; // commander up: few spawns, hold the current lock
    if (G.mode !== 'dungeon' && V.target(G.wave)) {
      want = R.age < 3 || R.hull <= 0 ? V.want(R.pw, G.wave, G.run.pushes) : Math.max(1, V.rho(G.wave) * R.dps / R.hull);
      want = U.clamp(want, 1, 1e30); // v2.0.0: Threat Lock was pinned at ×100M Hull (cap 1e8 → 1e30)
    }
    const k = 1 - Math.exp(-step / 1.5); // ease in log space so a burst of drafts never spikes the next spawn
    R.hpA = Math.exp(Math.log(R.hpA) + (Math.log(want) - Math.log(R.hpA)) * k);
  };
  V.hpA = () => (G.v18 && G.mode !== 'dungeon' ? G.v18.hpA : 1);
  // hit floor: post-mitigation share of Max Hull a hostile hit always removes (armor counts at half against it)
  V.FLOOR = { extinction: 0.09, cataclysm: 0.035 };
  V.IFRAME = { extinction: 0.32, cataclysm: 0.4 }; // base 0.5s
  V.hitFloor = () => {
    if (G.mode === 'dungeon' && dk() !== 'extinction') return 0;
    let f = V.FLOOR[dk()] || 0;
    const cap = V.cap();
    if (V.endless() && cap && G.wave > cap) f = Math.max(f, Math.min(0.12, 0.02 + 0.004 * (G.wave - cap)));
    return f;
  };

  const baseNewRun = G.newRun;
  G.newRun = () => {
    G.v18 = { hpA: 1, acc: 0, age: 0, pw: 0, dps: 0, hull: 0, dmgAcc: 0, hullAcc: 0, complete: false, cycle: 0, raidPays: [], capNote: false };
    baseNewRun();
    if (G.state === 'run' && G.stats) { G.v18.pw = M.power(G.stats); G.v18.hpA = G.mode === 'dungeon' ? 1 : V.want(G.v18.pw, G.wave, 0); }
  };
  const baseUpdate = G.update;
  G.update = dt => { baseUpdate(dt); if (G.state === 'run') V.tick(dt); };

  // regular hostiles (and anything spawned through E.make) take the live multiplier
  const baseMake = E.make;
  E.make = (type, x, y) => {
    const e = baseMake(type, x, y), a = V.hpA();
    if (G.v18 && e) G.v18.hullAcc += e.max + (e.shieldMax || 0); // base (un-locked) Hull the director put on the field
    if (a > 1 && e) { e.hp *= a; e.max *= a; if (e.shieldMax) { e.shield *= a; e.shieldMax *= a; } e.v18a = a; }
    return e;
  };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    if (G.v18 && e && !e.dead && dmg > 0 && !e.boss) { const d = Math.min(dmg, 3 * e.max); G.v18.dmgAcc += d; if (!derived) G.v18.ownAcc = (G.v18.ownAcc || 0) + d; } // overkill counts up to 3 full Hulls
    return baseHurt(e, dmg, o);
  };
  // Effects sized in "seconds of your DPS" (Siege Cores, Detonator, Static, Breach...) read V.dpsRef and deal their hits inside V.fromDps.
  // Those hits are left out of the reference. Otherwise each one raised the DPS the next one was sized from, and Threat Lock raised Hull to
  // match, so both grew without limit (v2.7.0.48: 4.7 quadrillion damage on wave 7 with weapons doing under 0.1% of it).
  let derived = 0;
  V.derived = () => derived > 0;
  V.fromDps = (fn, name) => { const p = G.srcName; if (name) G.srcName = name; derived++; try { return fn(); } finally { derived--; G.srcName = p; } }; // name: shown in the damage report
  V.dpsRef = () => Math.max((G.v18 && G.v18.own) || 0, 40 * (G.stats ? G.stats.dmg : 1) * (1 + G.wave * 0.2));
  // commanders: spawn code overwrites Hull after E.make, so the multiplier is applied once here (^0.9) with attached parts
  const bossScale = e => {
    const a = V.hpA(); if (!e || e.raid || a <= 1 || e.v18b) return;
    const f = Math.pow(a, 0.9); e.hp *= f; e.max *= f; e.v18b = true;
    for (const p of G.enemies) if (p.parent === e && !p.dead) { p.hp *= f; p.max *= f; }
  };
  const baseBoss = E.spawnBoss;
  E.spawnBoss = () => { baseBoss(); bossScale(G.boss); };
  const baseMini = E.spawnMini;
  E.spawnMini = () => { const n = G.enemies.length; baseMini(); const e = G.enemies[n]; if (e && e.mini) bossScale(e); };

  const baseDmgP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const f = V.hitFloor();
    // pre-mitigation value whose post-armor result is f · Max Hull · (1 − armor/2): armor still helps, at half strength
    if (f > 0 && G.player && G.stats && dmg > 0) { const a = U.clamp(G.stats.armor || 0, 0, 0.9); dmg = Math.max(dmg, f * G.player.maxHp * (1 - a * 0.5) / (1 - a)); }
    const P = G.player, inv0 = P ? P.inv : 0, iv = V.IFRAME[dk()];
    const h0 = P ? P.hp + (P.shield || 0) : 0;
    const r = baseDmgP(dmg, fx, fy, deb);
    if (P && G.v18) G.v18.incAcc = (G.v18.incAcc || 0) + Math.max(0, h0 - P.hp - (P.shield || 0));
    // shorter post-hit invulnerability on the top tiers, so a crowd that reaches you keeps hitting (dash i-frames unchanged)
    if (iv && P && G.mode !== 'dungeon' && inv0 < 0.5 && P.inv === 0.5) P.inv = iv;
    return r;
  };

  // =====================================================================================================
  // C. Readouts: the Threat number includes Threat Lock, so Power ÷ Threat is what the fight actually is.
  // =====================================================================================================
  // In a run the current wave's Threat is measured, not estimated: Power × (Hull the field puts out per second ÷ the damage
  // you actually deal per second), so the Power ÷ Threat badge is exactly your kill-rate margin. Until 5s of samples exist
  // (or while a commander holds the field) the formula value × Threat Lock^0.8 is shown.
  V.live = () => {
    const R = G.v18; if (!R || R.age < 5 || R.hull <= 0 || R.dps <= 0) return null;
    // v1.8 (Frost: "threat should focus on damage, DPS and Hull"): two margins, combined as a geometric mean.
    // Offense = your DPS ÷ the Hull the field puts out per second. Defense = 8% of your Max Hull per second ÷ the Hull you are
    // actually losing per second (capped 0.25–4, so taking no damage at most doubles the combined margin).
    const off = R.dps / (R.hull * R.hpA), P = G.player;
    const def = P && P.maxHp ? U.clamp(P.maxHp * 0.08 / Math.max(R.inc || 0, 1e-6), 0.25, 4) : 1;
    R.off = off; R.def = def;
    return Math.sqrt(off * def);
  };
  M.threatV = (wave, pushes = 0) => {
    const t = baseTV(wave, pushes);
    if (G.state && G.state !== 'menu' && G.v18 && G.mode !== 'dungeon' && G.mode !== 'raid') {
      const est = Math.round(t * Math.pow(G.v18.hpA, 0.8)), k = wave === G.wave && !(G.boss && !G.boss.dead) ? V.live() : null;
      if (k) { G.v18.lastK = k; }
      const kk = wave === G.wave ? (k || G.v18.lastK) : null;
      return kk ? Math.max(1, Math.round((G.v18.pw || M.power(G.stats)) / kk)) : est;
    }
    return t;
  };
  const baseReadout = M.readout;
  M.readout = startWave => {
    const r = baseReadout(startWave);
    const lockAt = (p, t, w) => { const tgt = V.target(w); return tgt && p > tgt * t ? Math.round(p / tgt) : t; };
    r.entryT = lockAt(r.entryP, r.entryT, r.w0); r.midT = lockAt(r.midP, r.midT, r.w10);
    r.entry = M.threatLabel(r.entryP, r.entryT); r.mid = M.threatLabel(r.midP, r.midT);
    return r;
  };
  // Raid on Extinction: the raid boss locks to pre-run Power at 0.7× (it should challenge the best obtainable build)
  V.RAID_LOCK = { extinction: 0.7, cataclysm: 1.2 };
  const baseRR = M.raidReadout;
  M.raidReadout = (pw, t) => {
    const r = baseRR(pw, t), lk = V.RAID_LOCK[dk()];
    if (!lk) return r;
    const a = Math.max(r.adapt, Math.pow(Math.max(1, pw / (lk * r.raw)), 1.25));
    return { p: pw, t: Math.round(r.raw * Math.pow(a, 0.8)), raw: r.raw, adapt: a };
  };
  // the base raid spawn multiplies by min(cap, …); swap in the locked value
  const baseRaid = E.spawnRaidBoss;
  E.spawnRaidBoss = () => {
    baseRaid();
    const e = G.boss; if (!e || !e.raid) return;
    // v1.8 bug fix (major): raid bosses never got the v1.2 commander gates (e.v12), so one crit / Overcrit chain could
    // delete the whole Hull in a single hit. They now share the 5% per-hit cap and the Phase I → II guard.
    e.v12 = true;
    const r = M.raidReadout(M.power(M.preRunStats()));
    if (r.adapt > (e.adapt || 1)) { const f = r.adapt / (e.adapt || 1); e.hp *= f; e.max *= f; e.adapt = r.adapt; }
    const c = G.v18 ? G.v18.cycle : 0;
    if (c > 0) { const f = Math.pow(V.RAID_CYCLE.hp, c); e.hp *= f; e.max *= f; e.dmg *= Math.pow(V.RAID_CYCLE.dmg, c); e.name = e.name + ' · CYCLE ' + (c + 1); }
  };

  // =====================================================================================================
  // D. Wave caps + endless. Sector Ops completes on the wave 30 commander, Swarm on wave 50; Endless keeps going.
  // =====================================================================================================
  V.COMPLETE = { keys: 6, designs: 10, scrapMul: 1.5, cores: { overdrive: [1, 1], cataclysm: [2, 2], extinction: [4, 3] } };
  const baseBossKilled = G.onBossKilled;
  G.onBossKilled = e => {
    baseBossKilled(e);
    const cap = V.cap(); if (!cap || !G.v18 || G.mode === 'dungeon') return;
    if (G.wave >= cap && !V.endless()) {
      G.v18.complete = true;
      const sv = S(), c = V.COMPLETE, cr = c.cores[dk()];
      sv.account.keys += c.keys; G.run.keys += c.keys; sv.account.designs += c.designs;
      if (cr) { sv.account.solar = (sv.account.solar || 0) + cr[0]; sv.account.voidc = (sv.account.voidc || 0) + cr[1]; }
      LL.UI.banner('OPERATION COMPLETE — WAVE ' + cap, 2.4); play('evolve');
      LL.UI.toast('Operation bonus: +' + c.keys + ' Keys, +' + c.designs + ' Designs' + (cr ? ', +' + cr[0] + ' Divine, +' + cr[1] + ' Void' : '') + ', Scrap ×' + c.scrapMul);
    } else if (G.wave >= cap && V.endless() && !G.v18.capNote) {
      G.v18.capNote = true; LL.UI.banner('ENDLESS — THREAT LOCK ENGAGED', 2.2);
    }
  };
  // the completed operation skips the Extract / Push choice
  const baseNext = G.nextWave;
  G.nextWave = () => {
    const cap = V.cap();
    if (cap && G.v18 && G.v18.complete) return;
    baseNext();
  };
  const baseEnd = G.endRun;
  G.endRun = kind => {
    const R = G.v18;
    if (R && R.complete && kind === 'extract') G.run.scrap = Math.round(G.run.scrap * V.COMPLETE.scrapMul);
    if (R) R.report = { complete: !!R.complete, cycles: R.cycle, endless: V.endless(), cap: V.cap(), hpA: R.hpA }; // read by the ui9 Results wrapper
    baseEnd(kind);
  };

  // =====================================================================================================
  // E. Boss Raid has no limit: the minion wave cap is gone (game.js) and a destroyed raid boss opens a choice —
  // Extract with everything banked, or start the next Raid Cycle (×1.3 Hull, ×1.1 damage per cycle, next boss in the roster).
  // Every raid boss kill drops loot on the spot: Legendary+ gear, S-Grade blueprint chance, Tech-Parts, Talismans, Cores, Scrap.
  // =====================================================================================================
  V.RAID_CYCLE = { hp: 1.3, dmg: 1.1 };
  V.RAID_DROPS = { sChance: 0.06, sPer: 0.03, parts: [2, 3, 4, 5, 6], charms: [1, 1, 2, 2, 3], scrap: 2.0, cores: [[0, 1], [1, 1], [1, 2], [2, 2], [2, 3]] };
  if (LL.ECON15) LL.ECON15.raid = (LL.ECON15.raid || 0.6) * V.RAID_DROPS.scrap; // v1.5 cut raid Scrap ×0.6; v1.8 doubles it (×1.2)
  V.raidDrops = (e, T) => {
    const R = V.RAID_DROPS, i = Math.min(4, T.id), sv = S(), luck = T.reward * G.diff.luck;
    // S-Grade blueprint (rarity rolled at the tier's floor), counts toward and resets the shared S pity
    if (LL.S_WEAPONS && Math.random() < R.sChance + R.sPer * i) {
      const wid = LL.Crates && LL.Crates.sPick ? LL.Crates.sPick() : U.pick(LL.S_WEAPONS);
      const it = LL.Gear.makeWeapon(LL.Gear.rollRarity(luck, Math.max(2, T.minRarity)), wid);
      if (it) { G.drops.push({ type: 'gear', x: e.x, y: e.y - 30, item: it, mag: true }); sv.crates.pityS = 0; LL.UI.banner('S-GRADE BLUEPRINT RECOVERED', 1.8); play('evolve'); }
    }
    for (let k = 0; k < R.charms[i]; k++) G.drops.push({ type: 'gear', x: e.x + U.rand(-50, 50), y: e.y + U.rand(-50, 50), mag: true, item: LL.Loadout.makeCharm(LL.Gear.rollRarity(luck, Math.max(2, T.minRarity - 1))) });
    if (LL.TechParts) G.run.parts = (G.run.parts || []).concat(LL.TechParts.grant(R.parts[i], LL.TechParts.W_BOSS[Math.min(6, 4 + Math.floor(i / 2))], 'Raid cache'));
    const c = R.cores[i]; sv.account.solar = (sv.account.solar || 0) + c[0]; sv.account.voidc = (sv.account.voidc || 0) + c[1];
    for (let k = 0; k < 18; k++) G.drops.push({ type: 'scrap', x: e.x + U.rand(-90, 90), y: e.y + U.rand(-90, 90), v: 8 + 4 * T.id + G.wave, mag: true });
  };
  const basePay = G.raidPayout;
  V.merge = list => {
    const o = { won: list.some(p => p.won), frac: list[list.length - 1].frac, tier: list[0].tier, scrap: 0, designs: 0, keys: 0, items: [], bank: { kept: [], salvaged: [], scrap: 0 }, cycles: list.filter(p => p.won).length };
    for (const p of list) { o.scrap += p.scrap; o.designs += p.designs; o.keys += p.keys; o.items.push(...p.items); if (p.bank) { o.bank.kept.push(...(p.bank.kept || [])); o.bank.salvaged.push(...(p.bank.salvaged || [])); o.bank.scrap += p.bank.scrap || 0; } }
    return o;
  };
  G.raidPayout = () => {
    const pays = (G.v18 && G.v18.raidPays) || [];
    const cur = G.raid && !G.raid.paid ? basePay() : null; // the boss currently up (partial Hull share)
    if (G.raid && cur) G.raid.paid = true;
    const all = pays.concat(cur ? [cur] : []);
    return all.length ? V.merge(all) : basePay();
  };
  const baseRaidKilled = G.onRaidBossKilled;
  G.onRaidBossKilled = e => {
    baseRaidKilled(e);
    const R = G.raid; if (!R || !G.v18) return;
    R.endT = 0; // no auto-extract: offer the choice instead
    V.raidDrops(e, R.tier);
    G.v18.raidPays.push(basePay()); R.paid = true;
    G.v18.cycle++;
    LL.Save.save();
    G.extractDelay = 2.4;
    LL.UI.banner('RAID BOSS DESTROYED — CYCLE ' + G.v18.cycle + ' SECURED', 2.2);
  };
  const basePush = G.choosePush;
  G.choosePush = () => {
    if (G.mode !== 'raid' || !G.v18) return basePush();
    G.run.mult *= 1.25; G.run.pushes++;
    for (const e of G.enemies) e.dead = true;
    G.eshots.length = 0; G.shells.length = 0; G.mines.length = 0; G.lanes.length = 0; G.beams.length = 0;
    G.purgeHostiles = false; G.state = 'run';
    E.spawnRaidBoss();
    LL.UI.banner('RAID CYCLE ' + (G.v18.cycle + 1) + ' — ' + (G.boss ? G.boss.name : ''), 2.4); play('raidHorn');
  };

  // =====================================================================================================
  // F. Game speed up to 5×
  // =====================================================================================================
  V.SPEEDS = [1, 2, 3, 4, 5];

  // =====================================================================================================
  // G. Save (v18): settings.endless; difficulty id 'extinction' validated by the gate check in sanitize()
  // =====================================================================================================
  V.sanitize = d => {
    d.settings.endless = d.settings.endless === true;
    d.settings.gameSpeed = V.SPEEDS.includes(+d.settings.gameSpeed) ? +d.settings.gameSpeed : 1;
  };
})(window.LL);

// VECTOR WARFARE v1.5 — economy pass (rarer S / SS, less Scrap), readout Threat recalibration, SS-Grade equipment for every
// gear slot, 4 new sets (7 total) + set targeting, Field Calibrations (equipment mods), SAPPER operator + sharper class identities.
// Loads after tree.js. Gameplay hooks wrap LL.Loadout / LL.Gear / LL.Meta; nothing here rewrites a core simulation file.
(function (LL) {
  const U = LL.U, G = LL.G, FX = LL.FX, M = LL.Meta, Gear = LL.Gear, L = LL.Loadout;
  const S = () => LL.Save.data;
  const play = (n, a) => LL.Audio.play(n, a);
  const RI = r => LL.RARITIES.indexOf(r);
  const V = LL.V15 = {};

  // =====================================================================================================
  // A. Economy: Scrap income compressed at the top end, S-Grade rarer, SS-Grade forge costlier
  // =====================================================================================================
  // run Scrap = raw × runScrap × diff.scrap^diffExp × sector.reward^rewardExp × skills/class (was × diff.scrap × sector.reward)
  LL.ECON15 = { runScrap: 0.7, diffExp: 0.8, rewardExp: 0.65, salvage: 0.75, raid: 0.6 };
  V.runScrapMul = () => {
    const E = LL.ECON15, d = G.diff || M.difficulty(), sc = G.sector || M.sector();
    return E.runScrap * Math.pow(d.scrap || 1, E.diffExp) * Math.pow(sc.reward || 1, E.rewardExp);
  };
  const baseSalv = Gear.salvageValue;
  Gear.salvageValue = it => Math.max(1, Math.round(baseSalv(it) * LL.ECON15.salvage));
  LL.SGRADE_CHANCE = { sgrade: 0.06, vault: 0.14 }; // was 0.12 / 0.25
  LL.PITY_S = 90;                                    // was 50
  LL.SS_FORGE = { solar: 20, voidc: 14, scrap: 35000 }; // v1.7: Scrap 12,000 → 35,000 (v1.5 was 14 / 10 / 6000)
  LL.SS_GEAR_FORGE = { solar: 16, voidc: 16, scrap: 35000 }; // v1.7: Scrap 9,000 → 35,000. Plus one unequipped Mythic of the same slot
  Object.assign(LL.CRATES.sgrade, { desc: 'Military-grade. Epic+ within 10, Mythic within 40, S-Grade weapon 6% per pull, guaranteed within 90 (wishlist applies).' });
  Object.assign(LL.CRATES.vault, { desc: 'Epic+ only. Mythic within 12 pulls; S-Grade 14% per pull, shares the 90-pull guarantee.' });
  // Divine / Void Cores: S-Grade salvage yields less; SS gear refunds half its own forge cost
  Gear.coreYield = it => {
    const g = LL.Grade.fam(it), ri = RI(it.rarity), lv = it.lvl || 0; // v1.7: SSS salvages like SS
    if (g === 's') return { solar: 1 + Math.floor(ri * 0.75), voidc: 1 + Math.floor(ri / 3) + Math.floor(lv / 15) };
    if (g === 'ss') { const c = it.ssg ? LL.SS_GEAR_FORGE : LL.SS_FORGE; return { solar: Math.floor(c.solar / 2), voidc: Math.floor(c.voidc / 2) }; }
    return { solar: 0, voidc: 0 };
  };
  // Sector 04–06 commander caches: [1,2] / [2,3] / [3,4] Cores → [1,1] / [1,2] / [2,3]
  const CORES = { drydock: [1, 1], munitions: [1, 2], blacksite: [2, 3] };
  for (const sc of LL.SECTORS) if (sc.loot && CORES[sc.id]) sc.loot.cores = CORES[sc.id];
  // v1.5 readout adds sector damage, so the recommended Power moves to the new Medium wave-10 ThreatV
  const REC = { drydock: 50000, munitions: 140000, blacksite: 350000 };
  for (const sc of LL.SECTORS) if (REC[sc.id]) sc.rec = REC[sc.id];

  // =====================================================================================================
  // B. Threat readout recalibration (readout only; gameplay adapt + portal gates keep the v1.3 formula)
  // =====================================================================================================
  // v1.3/v1.4 readout bugs: (1) Sector 01–03 multiplied Threat by sector.hp (1.7 / 2.8) although only commanders get it,
  // so Sector 02 / 03 read up to 2.3× too hard; (2) Dungeon used the selected sector's Hull (×285 in Sector 06) and ignored
  // the floor's own power-adaptive multiplier; (3) Sector 04–06 damage (sector.dmg) was missing; (4) Boss Raid HUD showed
  // the wave formula instead of the Crucible readout (fixed in ui6.js).
  M.threatLegacy = M.threat;
  M.threatVL = (wave, pushes = 0) => Math.round(LL.V13.threatK * Math.pow(Math.max(1, M.threatLegacy(wave, pushes)), LL.V13.threatExp));
  V.mode = () => (G.state && G.state !== 'menu' && G.mode) ? G.mode : S().settings.mode;
  V.dgHpMul = () => {
    if (G.dg && G.state !== 'menu') return G.dg.hpMul || 1;
    const dk = S().settings.difficulty, D = LL.Dungeon, depth = S().settings.depth || 1;
    const pw = Math.max(100, M.power(M.preRunStats())), adapt = Math.pow(pw / 100, D.ADAPT[dk] || 0.3);
    return Math.pow(LL.V13.floor[dk] || 1.28, depth - 1) * adapt * (LL.V13.dgComp[dk] || 1);
  };
  M.threatR = (wave, pushes = 0) => {
    const d = M.difficulty(), sc = M.sector(), mode = V.mode(), field = mode === 'sector' || mode === 'swarm';
    if (mode === 'dungeon' && !(G.dg && G.state !== 'menu')) wave = LL.Dungeon.waveFor(S().settings.depth || 1);
    const rate = 2.0 + wave * 0.6 + pushes * 0.8, elite = 1 + 1.6 * (sc.eliteChance + (d.elite || 0) + wave * 0.003);
    // hostile Hull exactly as enemies.js spawns it; commanders (~20% of a wave's Hull budget) blend in at ^0.2
    let hpT;
    if (sc.tier) hpT = field ? sc.hp : Math.pow(Math.min(2.8, sc.hp), 0.2);
    else hpT = Math.pow(sc.hp, 0.2);
    if (mode === 'dungeon') hpT *= V.dgHpMul();
    const dmgT = Math.sqrt((d.dmg || 1) * (field || mode === 'raid' ? (sc.dmg || 1) : 1));
    return Math.round(100 * M.effHp(d) * (1 + (d.grow || 0) * (wave - 1)) * hpT * M.hpScale(wave, pushes) * Math.sqrt(d.spawn * rate / 2.6) * dmgT * elite / 1.07);
  };
  M.threatV = (wave, pushes = 0) => Math.round(LL.V13.threatK * Math.pow(Math.max(1, M.threatR(wave, pushes)), LL.V13.threatExp));
  // Deploy readout in a Dungeon: the floor's wave never advances, so "mid" compares projected Power against the same floor
  const baseReadout = M.readout;
  M.readout = startWave => {
    if (V.mode() !== 'dungeon') return baseReadout(startWave);
    const base = M.preRunStats(), w0 = 1, t = M.threatV(1), entryP = M.projectPower(2, base), midP = M.projectPower(10, base);
    return { w0, w10: 10, entryP, entryT: t, entry: M.threatLabel(entryP, t), midP, midT: t, mid: M.threatLabel(midP, t) };
  };

  // =====================================================================================================
  // C. SS-Grade equipment: one forged SS piece per gear slot (Mythic rarity + SS grade, 12.5× curve, Lv.100, E/V tracks)
  // =====================================================================================================
  // E track (Divine): +6% to every base stat per rank. V track (Void): +15% to the piece's SS power per rank.
  LL.SS_GEAR = {
    vx21: { slot: 'core', name: 'VX-21 Furnace Heart', cls: 'Fusion Reactor Core', kit: ['overclock', 'overcharge', 'static'],
      desc: a => 'Every 14s the reactor vents: 4s of Furnace Overdrive (+' + Math.round(35 * a) + '% damage, +25% fire rate) opened by a 260px thermal shock for ' + Math.round(140 * a) + '% ATK that Scorches.' },
    vx32: { slot: 'plating', name: 'VX-32 Bulkhead Monolith', cls: 'Reactive Monoplate', kit: ['spall', 'era', 'phoenix'],
      desc: a => '+12% damage reduction. A hit that removes more than 6% Max Hull refunds ' + Math.round(40 * a) + '% of it as shield and triggers a 300px retaliation ring for ' + Math.round(150 * a) + '% ATK (3s cooldown).' },
    vx43: { slot: 'thruster', name: 'VX-43 Slipstream Drive', cls: 'Plasma Vector Drive', kit: ['afterburner', 'breach', 'voidtread'],
      desc: a => '−30% Dash cooldown. Dashing lays a 2.5s plasma wake that burns hostiles for ' + Math.round(45 * a) + '% ATK every 0.25s and grants +25% move speed for 2s.' },
    vx54: { slot: 'gauntlets', name: 'VX-54 Breaker Fists', cls: 'Hydraulic Breaching Rig', kit: ['hollowpoint', 'executioner', 'detonator'],
      desc: a => '+40% Crit Damage. Crits on commanders and elites stack Fracture (max 12, 5s): +' + (3 * a).toFixed(1) + '% damage taken per stack.' },
    vx65: { slot: 'optics', name: 'VX-65 Overwatch Array', cls: 'Multi-Target Fire Director', kit: ['triangulate', 'ballistic', 'rangelaser'],
      desc: a => '+15% range. Every 3s designates the 3 toughest hostiles within 700px; your next hit on each deals +' + Math.round(200 * a) + '% damage.' }
  };
  V.ssOfSlot = slot => Object.keys(LL.SS_GEAR).find(k => LL.SS_GEAR[k].slot === slot);
  V.amp = it => 1 + 0.15 * ((it && it.ev && it.ev.v) | 0);
  const baseKit = Gear.kitOf;
  Gear.kitOf = it => (it && it.ssg && LL.SS_GEAR[it.ssg] ? LL.SS_GEAR[it.ssg].kit : baseKit(it));
  const baseStatValue = Gear.statValue;
  Gear.statValue = (it, s) => baseStatValue(it, s) * (it.ssg ? 1 + 0.06 * ((it.ev && it.ev.e) | 0) : 1) * V.calStatMul(it, s);
  // forge: consumes an unequipped Mythic (non-SS) of the slot; its level carries over (capped at Lv.70)
  V.gearBases = slot => S().inventory.filter(i => i.slot === slot && i.rarity === 'mythic' && !i.ssg && !Gear.isEquipped(S(), i.id));
  V.canForgeGear = (id, baseId) => {
    const g = LL.SS_GEAR[id], a = S().account, c = LL.SS_GEAR_FORGE; if (!g) return { ok: false, why: 'Unknown pattern' };
    const base = S().inventory.find(i => i.id === baseId);
    if (!base || base.slot !== g.slot || base.rarity !== 'mythic' || base.ssg || Gear.isEquipped(S(), base.id)) return { ok: false, why: 'Needs an unequipped Mythic ' + LL.SLOT_NAME[g.slot] };
    if ((a.solar || 0) < c.solar || (a.voidc || 0) < c.voidc || a.scrap < c.scrap) return { ok: false, why: 'Need ' + c.solar + ' Divine, ' + c.voidc + ' Void, ' + U.fmt(c.scrap) + ' Scrap' };
    return { ok: true, base };
  };
  V.forgeGear = (id, baseId) => {
    const chk = V.canForgeGear(id, baseId); if (!chk.ok) return null;
    const g = LL.SS_GEAR[id], a = S().account, c = LL.SS_GEAR_FORGE, inv = S().inventory;
    a.solar -= c.solar; a.voidc -= c.voidc; a.scrap -= c.scrap;
    inv.splice(inv.indexOf(chk.base), 1);
    const it = { id: U.uid(), slot: g.slot, rarity: 'mythic', grade: 'ss', ssg: id, name: g.name, lvl: Math.min(70, chk.base.lvl || 0), stats: [], mods: [], ev: { e: 0, v: 0 }, cal: (chk.base.cal || []).slice() };
    Gear.handcraft(it, true);
    for (const s of it.stats) s.q = Math.max(s.q, 0.8);
    it.roll = Gear.rollOf(it); V.calFix(it);
    inv.push(it); LL.Save.save();
    return it;
  };

  // =====================================================================================================
  // D. Sets: 4 new five-piece sets (7 total) + set targeting
  // =====================================================================================================
  const mk = (pre, n) => ({ core: pre + ' ' + n[0], plating: pre + ' ' + n[1], thruster: pre + ' ' + n[2], gauntlets: pre + ' ' + n[3], optics: pre + ' ' + n[4] });
  Object.assign(LL.SETS, {
    ironclad: { name: 'Ironclad Bulkhead Rig', color: '#a9b3a6', icon: 'ironclad', pieces: mk('Ironclad', ['Ballast Core', 'Bulkhead Plate', 'Crawler Treads', 'Rivet Fists', 'Periscope']),
      b2: '+25% Max Hull, +8% damage reduction', b4: 'Every 8s gain a 20% Max Hull shield; while any shield holds, +30% damage',
      src: 'Dungeon Expedition drops (3× set weight), plus any Epic+ crate or drop', mode: ['dungeon'],
      kit: { core: ['siphon', 'overcharge', 'static'], plating: ['spall', 'era', 'scavenger'], thruster: ['smelter', 'breach', 'voidtread'], gauntlets: ['detonator', 'executioner', 'hollowpoint'], optics: ['uplink', 'ballistic', 'rangelaser'] } },
    overrun: { name: 'Overrun Assault Rig', color: '#d4583a', icon: 'overrun', pieces: mk('Overrun', ['Hot-Feed Core', 'Assault Vest', 'Sprint Jets', 'Breacher Gloves', 'Snap Sight']),
      b2: '+15% Move Speed, +15% Fire Rate', b4: 'Kills stack Momentum (+3% damage each, max 20, 4s); at 20 stacks your next dash fires a 12-round shrapnel nova',
      src: 'Swarm Mode drops (3× set weight), plus any Epic+ crate or drop', mode: ['swarm'],
      kit: { core: ['redline', 'overclock', 'overcharge'], plating: ['scavenger', 'spall', 'phoenix'], thruster: ['afterburner', 'smelter', 'breach'], gauntlets: ['swarm', 'executioner', 'detonator'], optics: ['ballistic', 'triangulate', 'uplink'] } },
    hivelink: { name: 'Hive-Link Drone Rig', color: '#b9e86a', icon: 'hivelink', pieces: mk('Hive-Link', ['Relay Core', 'Carrier Plating', 'Tender Jets', 'Uplink Gloves', 'Swarm Optic']),
      b2: '+25% damage from non-Primary weapons', b4: 'Two escort drones orbit you and fire 45% ATK rounds at the nearest hostile every 0.6s',
      src: 'Sector Operations drops (3× set weight), plus any Epic+ crate or drop', mode: ['sector'],
      kit: { core: ['static', 'overclock', 'siphon'], plating: ['era', 'scavenger', 'spall'], thruster: ['afterburner', 'voidtread', 'breach'], gauntlets: ['swarm', 'hollowpoint', 'executioner'], optics: ['uplink', 'triangulate', 'ballistic'] } },
    glacier: { name: 'Glacier Containment Rig', color: '#dfe8e2', icon: 'glacier', pieces: mk('Glacier', ['Cryo Core', 'Frost-Lined Plate', 'Coolant Jets', 'Rime Gauntlets', 'Frostline Optic']),
      b2: '+40% Chill duration, +15% damage to Chilled hostiles', b4: 'Hostiles killed while Chilled shatter: 130px burst for 60% ATK that Chills everything it hits',
      src: 'Boss Raid rewards (3× set weight), plus any Epic+ crate or drop', mode: ['raid'],
      kit: { core: ['static', 'siphon', 'overclock'], plating: ['spall', 'phoenix', 'era'], thruster: ['voidtread', 'breach', 'smelter'], gauntlets: ['executioner', 'hollowpoint', 'swarm'], optics: ['rangelaser', 'ballistic', 'triangulate'] } }
  });
  LL.SET_TARGET_SHARE = 0.5; // a targeted set takes half of every set roll; the rest uses the home-mode weights
  L.maybeSet = it => {
    if (!it || it.slot === 'weapon' || it.slot === 'charm' || it.set || it.unique || it.ssg) return it;
    if (it.rarity === 'mythic') { const u = LL.V16 ? LL.V16.pickUnique(it.slot) : Object.keys(LL.UNIQUES).find(k => LL.UNIQUES[k].slot === it.slot); if (u && Math.random() < LL.UNIQUE_CHANCE) { it.unique = u; it.name = LL.UNIQUES[u].name; return it; } }
    if (Math.random() < (LL.SET_CHANCE[it.rarity] || 0)) {
      const ids = Object.keys(LL.SETS), tgt = S() && S().crates.setTarget, mode = G.state !== 'menu' ? G.mode : null;
      const k = tgt && LL.SETS[tgt] && Math.random() < LL.SET_TARGET_SHARE ? tgt : ids[U.weighted(ids.map((s, i) => [i, mode && (LL.SETS[s].mode || []).includes(mode) ? 3 : 1]))];
      it.set = k; it.name = LL.SETS[k].pieces[it.slot];
    }
    return it;
  };
  V.setTarget = id => { S().crates.setTarget = LL.SETS[id] && S().crates.setTarget !== id ? id : null; LL.Save.save(); return S().crates.setTarget; };

  // =====================================================================================================
  // E. Field Calibrations: player-chosen equipment mods (Epic / Legendary 1 socket, Mythic / SS 2)
  // =====================================================================================================
  // Each calibration boosts one base stat key of its slot (reuses Gear.aggregate keys) by base × tier.
  LL.CALIBRATIONS = {
    core: { hotload: { name: 'Hot-Loaded Feed', k: 'dmg', v: 0.07, unit: '%', icon: 'cal_dmg' }, cyclic: { name: 'Cyclic Governor', k: 'rate', v: 0.06, unit: '%', icon: 'cal_rate' }, coolant: { name: 'Coolant Loop', k: 'cdr', v: 0.035, unit: '%', icon: 'cal_cdr' } },
    plating: { bulkhead: { name: 'Bulkhead Inserts', k: 'hp', v: 22, unit: '', icon: 'cal_hp' }, ablative: { name: 'Ablative Lining', k: 'armor', v: 0.03, unit: '%', icon: 'cal_armor' }, nanoweave: { name: 'Patch-Weave', k: 'regen', v: 0.6, unit: '/s', icon: 'cal_regen' } },
    thruster: { lightweight: { name: 'Lightened Frame', k: 'move', v: 0.05, unit: '%', icon: 'cal_move' }, quickcycle: { name: 'Quick-Cycle Valves', k: 'dashcd', v: 0.06, unit: '%-', icon: 'cal_dash' }, tractor: { name: 'Tractor Coil', k: 'pickup', v: 0.18, unit: '%', icon: 'cal_pickup' } },
    gauntlets: { trigger: { name: 'Hair Trigger', k: 'crit', v: 0.03, unit: '%', icon: 'cal_crit' }, heavy: { name: 'Heavy Strikers', k: 'critdmg', v: 0.15, unit: '%', icon: 'cal_critdmg' }, breaker: { name: 'Breaker Studs', k: 'elite', v: 0.09, unit: '%', icon: 'cal_elite' } },
    optics: { longsight: { name: 'Long-Sight Lens', k: 'range', v: 0.07, unit: '%', icon: 'cal_range' }, velocity: { name: 'Muzzle Ballistics', k: 'projspd', v: 0.09, unit: '%', icon: 'cal_speed' }, spotter: { name: 'Spotter Link', k: 'crit', v: 0.025, unit: '%', icon: 'cal_crit' } }
  };
  LL.CAL_STAT_NAME = { dmg: 'Damage', rate: 'Fire Rate', cdr: 'Cooldown Reduction', hp: 'Max Hull', armor: 'Damage Reduction', regen: 'Hull Regen', move: 'Move Speed', dashcd: 'Dash Cooldown', pickup: 'Pickup Radius', crit: 'Crit Chance', critdmg: 'Crit Damage', elite: 'Boss & Elite Damage', range: 'Range', projspd: 'Projectile Speed' };
  V.calSlots = it => !it || !LL.CALIBRATIONS[it.slot] ? 0 : it.ssg ? 2 : ({ epic: 1, legendary: 1, mythic: 2 })[it.rarity] || 0;
  V.calTier = it => it.ssg ? 2.2 : ({ epic: 1, legendary: 1.35, mythic: 1.7 })[it.rarity] || 1;
  V.calValue = (it, id) => { const c = LL.CALIBRATIONS[it.slot] && LL.CALIBRATIONS[it.slot][id]; return c ? c.v * V.calTier(it) * (1 + 0.004 * (it.lvl || 0)) : 0; };
  V.calText = (it, id) => {
    const c = LL.CALIBRATIONS[it.slot][id], v = V.calValue(it, id);
    return (c.unit === '%-' ? '−' + (v * 100).toFixed(1) + '% ' : c.unit === '%' ? '+' + (v * 100).toFixed(1) + '% ' : '+' + (v < 5 ? v.toFixed(1) : Math.round(v)) + (c.unit === '/s' ? '/s ' : ' ')) + LL.CAL_STAT_NAME[c.k];
  };
  V.calCost = (it, idx) => ({ scrap: Math.round((300 + 260 * Math.max(0, RI(it.rarity) - 2)) * (it.ssg ? 2 : 1) * (1 + idx * 0.6)), designs: 2 + Math.max(0, RI(it.rarity) - 2) * 2 + (it.ssg ? 4 : 0) });
  V.calFix = it => { // sanitize: valid ids for the slot, no duplicates, within socket count
    if (!it || !Array.isArray(it.cal)) { if (it) delete it.cal; return; }
    const pool = LL.CALIBRATIONS[it.slot] || {}, n = V.calSlots(it);
    it.cal = it.cal.map(x => (pool[x] ? x : null)).slice(0, n);
    const seen = new Set(); it.cal = it.cal.map(x => (x && !seen.has(x) ? (seen.add(x), x) : null));
    while (it.cal.length && it.cal[it.cal.length - 1] === null) it.cal.pop();
    if (!it.cal.length) delete it.cal;
  };
  V.calibrate = (itemId, idx, calId) => {
    const it = S().inventory.find(i => i.id === itemId), a = S().account;
    if (!it || idx < 0 || idx >= V.calSlots(it) || !(LL.CALIBRATIONS[it.slot] || {})[calId]) return { ok: false, why: 'Invalid calibration' };
    const cur = it.cal || [];
    if (cur[idx] === calId) return { ok: false, why: 'Already fitted' };
    if (cur.some((x, i) => x === calId && i !== idx)) return { ok: false, why: 'Already fitted in the other socket' };
    const c = V.calCost(it, idx);
    if (a.scrap < c.scrap || a.designs < c.designs) return { ok: false, why: 'Need ' + U.fmt(c.scrap) + ' Scrap and ' + c.designs + ' Designs' };
    a.scrap -= c.scrap; a.designs -= c.designs;
    const next = cur.slice(); while (next.length <= idx) next.push(null); next[idx] = calId; it.cal = next; V.calFix(it);
    LL.Save.save(); return { ok: true };
  };
  V.calStatMul = () => 1; // reserved hook (calibrations add flat values in Gear.aggregate)
  const baseAgg = Gear.aggregate;
  Gear.aggregate = save => {
    const b = baseAgg(save);
    for (const slot of LL.GEAR_SLOTS) {
      const it = save.inventory.find(i => i.id === save.armory.equipped[slot]);
      if (!it || !it.cal) continue;
      for (const id of it.cal) { const c = id && LL.CALIBRATIONS[it.slot][id]; if (c) b[c.k] = (b[c.k] || 0) + V.calValue(it, id); }
    }
    return b;
  };

  // =====================================================================================================
  // F. Operators: SAPPER (5th class) + sharper identities with a trade-off per class
  // =====================================================================================================
  LL.OPERATORS.sapper = { id: 'sapper', name: 'SAPPER', rig: 'Demolitions Engineer', color: '#a3b86c', unlockLv: 8, cost: 900, weapon: null, r: 14,
    desc: '+30% explosion damage, +20% area. −10% Fire Rate.', trait: 'Dashing deploys an auto-sentry (max 2, 12s) firing 4 rounds/s at the nearest hostile; sentries detonate for 200% ATK when they expire or are replaced.' };
  Object.assign(LL.OPERATORS.deadeye, { desc: '+15% Crit Rate, 2.25× Crit Damage, +20% Range and Projectile Speed. −8% Fire Rate.' });
  Object.assign(LL.OPERATORS.vulcan, { desc: '+25% ATK, +20% Fire Rate, +1 projectile on every 4th volley. −10% Max Hull.' });
  Object.assign(LL.OPERATORS.bulwark, { desc: '+55% Max Hull, +25% damage reduction, anchored (immune to slows, ice drift and recoil). −10% Move Speed.' });
  Object.assign(LL.OPERATORS.spectre, { desc: 'No bonus Hull. +22% Move Speed, −20% Dash cooldown, +18% damage, +15% XP and Scrap. Dash phase lasts 0.6s (others 0.3s).' });
  // stat profile for menus (0–5 per axis)
  LL.OP_PROFILE = { deadeye: [4, 2, 2, 3], vulcan: [5, 1, 2, 2], bulwark: [2, 5, 1, 3], spectre: [3, 1, 5, 3], sapper: [4, 2, 2, 4] };
  LL.OP_AXES = ['Offense', 'Defense', 'Mobility', 'Utility'];
  const baseBonus = M.bonus;
  M.bonus = () => {
    const b = baseBonus(), op = b.opId;
    if (op === 'deadeye') b.rate -= 0.08;
    else if (op === 'vulcan') b.hpMul *= 0.9;
    else if (op === 'bulwark') b.move -= 0.1;
    else if (op === 'sapper') b.rate -= 0.1;
    return b;
  };
  const opId = () => G.op && G.op.id;

  // =====================================================================================================
  // Runtime: set bonuses, SS gear powers, SAPPER sentries (wrap LL.Loadout hooks)
  // =====================================================================================================
  const ssOn = id => !!(G.ssg && G.ssg[id]);
  const ssA = id => (G.ssg && G.ssg[id]) || 1;
  const setN = k => (G.sets && G.sets[k]) || 0;
  V.ssEquipped = sv => { const m = {}; for (const it of L.equippedItems(sv)) if (it.ssg && LL.SS_GEAR[it.ssg]) m[it.ssg] = V.amp(it); return m; };

  const baseStart = L.start;
  L.start = () => {
    baseStart();
    G.ssg = V.ssEquipped(); G.sentries = []; G.wakes = [];
    Object.assign(G.ld, { furT: 14, furOn: 0, monoCd: 0, slipT: 0, owT: 3, mom: 0, momT: 0, momReady: false, ironT: 8, droneT: 0, droneA: 0, wakeT: 0 });
  };
  const basePM = L.powerMods;
  L.powerMods = sv => {
    const p = basePM(sv), c = L.setCounts(sv), ss = V.ssEquipped(sv);
    if (c.ironclad >= 2) { p.def *= 1.25; p.off *= 1.04; } if (c.ironclad >= 4) p.off *= 1.22;
    if (c.overrun >= 2) p.off *= 1.18; if (c.overrun >= 4) p.off *= 1.25;
    if (c.hivelink >= 2) p.off *= 1.16; if (c.hivelink >= 4) p.off *= 1.25;
    if (c.glacier >= 2) p.off *= 1.16; if (c.glacier >= 4) p.off *= 1.22;
    for (const k in ss) { if (LL.SS_GEAR[k].slot === 'plating') { p.def *= 1.2; p.off *= 1.04; } else p.off *= 1 + 0.1 * ss[k]; }
    const op = LL.Meta.operator().id;
    if (op === 'sapper') p.off *= 1.08;
    return p;
  };
  const baseApply = L.applyStats;
  L.applyStats = st => {
    const op = opId();
    if (op === 'deadeye') { st.range *= 1.2; st.projSpd *= 1.2; }
    if (op === 'sapper') st.area *= 1.2;
    if (setN('ironclad') >= 2) { st.maxHp = Math.round(st.maxHp * 1.25); st.armor = Math.min(0.75, st.armor + 0.08); }
    if (setN('overrun') >= 2) { st.move *= 1.15; st.rate *= 1.15; }
    if (setN('glacier') >= 2) st.chill *= 1.4;
    if (ssOn('vx32')) st.armor = Math.min(0.75, st.armor + 0.12);
    if (ssOn('vx43')) st.dashCd *= 0.7;
    if (ssOn('vx54')) st.critMul += 0.4;
    if (ssOn('vx65')) st.range *= 1.15;
    baseApply(st);
  };
  const baseRateMul = L.rateMul;
  L.rateMul = () => baseRateMul() * (G.ld && G.ld.furOn > 0 ? 1.25 : 1);
  const baseMod = L.modHit;
  L.modHit = (e, dmg, o) => {
    dmg = baseMod(e, dmg, o);
    const ld = G.ld; if (!ld) return dmg;
    if (opId() === 'sapper' && o.blast) dmg *= 1.3;
    if (setN('hivelink') >= 2 && G.tpCtx && G.tpCtx !== G.weapons[0]) dmg *= 1.25;
    if (setN('glacier') >= 2 && (e.chillT > 0 || e.frozenT > 0)) dmg *= 1.15;
    if (setN('ironclad') >= 4 && G.player.shield > 0.5) dmg *= 1.3;
    if (setN('overrun') >= 4 && ld.mom) dmg *= 1 + 0.03 * ld.mom;
    if (ld.furOn > 0) dmg *= 1 + 0.35 * ssA('vx21');
    if (e.frac && e.fracT > G.time) dmg *= 1 + 0.03 * ssA('vx54') * e.frac;
    if (e.owT > G.time && !o.ow) { e.owT = 0; dmg *= 1 + 2 * ssA('vx65'); FX.ring(e.x, e.y, '#fff1b8', e.r, e.r + 26, 0.25, 3); }
    return dmg;
  };
  const baseAfter = L.afterHit;
  L.afterHit = (e, o) => {
    baseAfter(e, o);
    if (o.crit && ssOn('vx54') && (e.boss || e.elite) && !e.dead) { e.frac = Math.min(12, (e.fracT > G.time ? e.frac || 0 : 0) + 1); e.fracT = G.time + 5; }
  };
  const baseKill = L.onKill;
  L.onKill = e => {
    baseKill(e);
    const ld = G.ld; if (!ld) return;
    if (setN('overrun') >= 4) { ld.mom = Math.min(20, ld.mom + 1); ld.momT = 4; if (ld.mom >= 20) ld.momReady = true; }
    if (setN('glacier') >= 4 && (e.chillT > 0 || e.frozenT > 0) && !e.boss) {
      const R = 130 * G.stats.area, x = e.x, y = e.y;
      FX.ring(x, y, '#dfe8e2', e.r, R, 0.3, 4); FX.burst(x, y, '#dfe8e2', 8, 1);
      for (const n of G.query(x, y, R)) if (!n.dead && n !== e && U.dist2(x, y, n.x, n.y) < (R + n.r) ** 2) { n.chillT = Math.max(n.chillT || 0, 2 * G.stats.chill); G.hurtEnemy(n, 40 * G.stats.dmg + G.wave * 3, { silent: true, blast: true }); }
      play('shatter');
    }
  };
  const baseDash = L.onDash;
  L.onDash = () => {
    baseDash();
    const P = G.player, ld = G.ld; if (!ld) return;
    if (opId() === 'spectre') P.inv = Math.max(P.inv, 0.6);
    if (opId() === 'sapper') V.sapDash(P); // v1.9: SAPPER rework replaces V.sapDash / V.sapTick / V.sapDetonate (v19.js)
    if (ssOn('vx43')) { ld.slipT = 2; ld.wakeT = 0; }
    if (setN('overrun') >= 4 && ld.momReady) {
      ld.momReady = false; ld.mom = 0;
      for (let i = 0; i < 12; i++) { const a = i / 12 * U.TAU, s = LL.Weapons.mkShot(P.x, P.y, a, 950, 50 * G.stats.dmg + G.wave * 4, 0.6, 3.4, 2, '#d4583a', 'bolt', G.rollCrit()); s.hits = new Set(); G.shots.push(s); }
      FX.ring(P.x, P.y, '#d4583a', P.r, 160, 0.3, 5); play('hydra');
    }
  };
  V.sapDetonate = s => detonate(s);
  function detonate(s) {
    const R = 150 * G.stats.area; FX.ring(s.x, s.y, '#a3b86c', 8, R, 0.4, 6);
    G.blast(s.x, s.y, R, 90 * G.stats.dmg + G.wave * 6, '#d9a23a', true); G.shake(4);
  }
  // VX-32 Bulkhead Monolith: post-hit buffer + retaliation ring
  const baseDmgP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const P = G.player, before = P.hp + (P.shield || 0);
    baseDmgP(dmg, fx, fy, deb);
    if (!ssOn('vx32') || !G.ld || P.hp <= 0) return;
    const lost = before - (P.hp + (P.shield || 0));
    if (lost > P.maxHp * 0.06) {
      if (!LL.Status.pHas('corroded')) P.shield = Math.min(P.maxHp * 0.5, (P.shield || 0) + lost * 0.4 * ssA('vx32'));
      if (G.ld.monoCd <= 0) {
        G.ld.monoCd = 3; const R = 300 * G.stats.area; FX.ring(P.x, P.y, '#fff1b8', P.r, R, 0.35, 7); G.shake(6);
        for (const e of G.query(P.x, P.y, R)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < (R + e.r) ** 2) G.hurtEnemy(e, (60 * G.stats.dmg + G.wave * 6) * 1.5 * ssA('vx32'), { silent: true, blast: true });
        play('bastionA');
      }
    }
  };
  const baseUpd = L.update;
  L.update = dt => {
    baseUpd(dt);
    const P = G.player, ld = G.ld; if (!ld) return;
    if (ld.monoCd > 0) ld.monoCd -= dt;
    if (ld.momT > 0 && (ld.momT -= dt) <= 0) { ld.mom = 0; ld.momReady = false; }
    if (ld.slipT > 0) { ld.slipT -= dt; G.stats.move *= 1.25; } // base L.update re-derives move from moveBase every frame
    // VX-21 Furnace Heart
    if (ssOn('vx21')) {
      if (ld.furOn > 0) ld.furOn -= dt;
      if ((ld.furT -= dt) <= 0) {
        ld.furT = 14; ld.furOn = 4; const R = 260 * G.stats.area, a = ssA('vx21');
        FX.ring(P.x, P.y, '#ff7a2a', P.r, R, 0.45, 8); G.shake(6); play('thermal');
        G.blast(P.x, P.y, R, (60 * G.stats.dmg + G.wave * 5) * 1.4 * a, '#ff7a2a', true, ['scorch', 3, 1.2]);
      }
    }
    // VX-43 Slipstream wake
    if (ssOn('vx43') && P.dashT > 0 && (ld.wakeT -= dt) <= 0) { ld.wakeT = 0.035; G.wakes.push({ x: P.x, y: P.y, t: 2.5, tick: 0 }); }
    if (G.wakes.length) {
      const R = 46 * G.stats.area, dmg = (30 * G.stats.dmg + G.wave * 3) * 0.45 * ssA('vx43');
      for (let i = G.wakes.length - 1; i >= 0; i--) {
        const w = G.wakes[i]; w.t -= dt; if (w.t <= 0) { G.wakes.splice(i, 1); continue; }
        if ((w.tick -= dt) > 0) continue; w.tick = 0.25;
        for (const e of G.query(w.x, w.y, R)) if (!e.dead && e.wkT !== G.time && U.dist2(w.x, w.y, e.x, e.y) < (R + e.r) ** 2) { e.wkT = G.time; G.hurtEnemy(e, dmg, { silent: true, kind: 'burn' }); }
      }
      if (G.wakes.length > 120) G.wakes.splice(0, G.wakes.length - 120);
    }
    // VX-65 Overwatch designations
    if (ssOn('vx65') && (ld.owT -= dt) <= 0) {
      ld.owT = 3; const list = [];
      for (const e of G.query(P.x, P.y, 700)) if (!e.dead && !e.attached && U.dist2(P.x, P.y, e.x, e.y) < 490000) list.push(e);
      list.sort((a, b) => b.hp - a.hp); for (const e of list.slice(0, 3)) e.owT = G.time + 3;
      if (list.length) play('lock');
    }
    // Ironclad 4-pc: periodic shield
    if (setN('ironclad') >= 4 && (ld.ironT -= dt) <= 0) {
      ld.ironT = 8;
      if (!LL.Status.pHas('corroded')) { P.shield = Math.min(P.maxHp * 0.5, Math.max(P.shield || 0, 0) + P.maxHp * 0.2); FX.ring(P.x, P.y, '#a9b3a6', P.r, P.r + 40, 0.3, 4); }
    }
    // Hive-Link 4-pc escort drones
    if (setN('hivelink') >= 4) {
      ld.droneA += dt * 2.2;
      if ((ld.droneT -= dt) <= 0) {
        ld.droneT = 0.6;
        for (let k = 0; k < 2; k++) {
          const a = ld.droneA + k * Math.PI, x = P.x + Math.cos(a) * 46, y = P.y + Math.sin(a) * 46, t = LL.Weapons.nearest(x, y, 620);
          if (!t) continue; const s = LL.Weapons.mkShot(x, y, Math.atan2(t.y - y, t.x - x), 1150, 32 * G.stats.dmg + G.wave * 2.5, 0.7, 2.6, 0, '#b9e86a', 'bolt', G.rollCrit());
          G.shots.push(s);
        }
      }
    }
    // SAPPER sentries
    if (G.sentries && G.sentries.length) V.sapTick(dt);
  };
  V.sapDash = P => {
    if (G.sentries.length >= 2) V.sapDetonate(G.sentries.shift());
    G.sentries.push({ x: P.x, y: P.y, t: 12, cd: 0.3, a: P.face || 0, born: G.time }); play('sentry');
    FX.ring(P.x, P.y, '#a3b86c', 6, 60, 0.3, 3);
  };
  V.sapTick = dt => {
    for (let i = G.sentries.length - 1; i >= 0; i--) {
      const s = G.sentries[i]; s.t -= dt;
      if (s.t <= 0) { G.sentries.splice(i, 1); V.sapDetonate(s); continue; }
      const t = LL.Weapons.nearest(s.x, s.y, 540); if (t) s.a = Math.atan2(t.y - s.y, t.x - s.x);
      if ((s.cd -= dt) <= 0 && t) {
        s.cd = 0.25; const m = LL.Weapons.mkShot(s.x + Math.cos(s.a) * 16, s.y + Math.sin(s.a) * 16, s.a, 1200, 26 * G.stats.dmg + G.wave * 2.5, 0.6, 2.8, 0, '#d9c27a', 'bolt', G.rollCrit());
        G.shots.push(m); s.kick = 0.08;
      }
      if (s.kick > 0) s.kick -= dt;
    }
  };
  const baseDraw = L.draw;
  L.draw = ctx => {
    baseDraw(ctx);
    const P = G.player, ld = G.ld; if (!ld) return;
    // plasma wake
    if (G.wakes && G.wakes.length) {
      ctx.globalCompositeOperation = 'lighter';
      for (const w of G.wakes) FX.drawGlow(ctx, '#ff7a2a', w.x, w.y, 30 * Math.min(1, w.t / 0.8) * G.stats.area);
      ctx.globalCompositeOperation = 'source-over';
    }
    // furnace overdrive aura
    if (ld.furOn > 0) { ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#ff7a2a', P.x, P.y, P.r * (2.6 + 0.3 * Math.sin(G.time * 18))); ctx.globalCompositeOperation = 'source-over'; }
    // overwatch designations + fracture ticks
    ctx.lineWidth = 2;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.owT > G.time) {
        const r = e.r + 10; ctx.strokeStyle = 'rgba(255,241,184,0.9)';
        ctx.beginPath(); ctx.moveTo(e.x - r, e.y - r + 7); ctx.lineTo(e.x - r, e.y - r); ctx.lineTo(e.x - r + 7, e.y - r); ctx.moveTo(e.x + r - 7, e.y - r); ctx.lineTo(e.x + r, e.y - r); ctx.lineTo(e.x + r, e.y - r + 7);
        ctx.moveTo(e.x - r, e.y + r - 7); ctx.lineTo(e.x - r, e.y + r); ctx.lineTo(e.x - r + 7, e.y + r); ctx.moveTo(e.x + r - 7, e.y + r); ctx.lineTo(e.x + r, e.y + r); ctx.lineTo(e.x + r, e.y + r - 7); ctx.stroke();
      }
      if (e.frac && e.fracT > G.time) {
        ctx.fillStyle = 'rgba(255,77,109,0.9)';
        for (let i = 0; i < e.frac; i++) ctx.fillRect(e.x - e.r + i * (2 * e.r / 12), e.y + e.r + 6, Math.max(1, 2 * e.r / 12 - 1.5), 3);
      }
    }
    // escort drones
    if (setN('hivelink') >= 4) for (let k = 0; k < 2; k++) {
      const a = ld.droneA + k * Math.PI, x = P.x + Math.cos(a) * 46, y = P.y + Math.sin(a) * 46;
      ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#b9e86a', x, y, 14); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#1b1f17'; ctx.strokeStyle = '#b9e86a'; ctx.lineWidth = 1.6; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const b = i / 6 * U.TAU + G.time; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * 6, y + Math.sin(b) * 6); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // momentum ring (Overrun 4-pc)
    if (setN('overrun') >= 4 && ld.mom) {
      ctx.strokeStyle = ld.momReady ? 'rgba(255,170,120,0.95)' : 'rgba(212,88,58,0.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(P.x, P.y, P.r + 14, -Math.PI / 2, -Math.PI / 2 + U.TAU * ld.mom / 20); ctx.stroke();
    }
    // SAPPER sentries
    if (G.sentries) for (const s of G.sentries) {
      const life = Math.max(0, s.t / (s.T || 12)), k = s.kick > 0 ? -3 : 0;
      ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, s.t < 2 && Math.sin(G.time * 20) > 0 ? '#ff4f3a' : '#a3b86c', s.x, s.y, 26); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#1c2019'; ctx.strokeStyle = '#5c6648'; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const b = i / 6 * U.TAU + Math.PI / 6; ctx[i ? 'lineTo' : 'moveTo'](s.x + Math.cos(b) * 15, s.y + Math.sin(b) * 15); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a);
      ctx.fillStyle = '#a3b86c'; ctx.fillRect(4 + k, -2.5, 15, 5); ctx.fillStyle = '#2a3022'; ctx.fillRect(-7, -7, 14, 14); ctx.strokeStyle = '#a3b86c'; ctx.lineWidth = 1.5; ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
      ctx.strokeStyle = 'rgba(163,184,108,0.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(s.x, s.y, 20, -Math.PI / 2, -Math.PI / 2 + U.TAU * life); ctx.stroke();
    }
  };

  // =====================================================================================================
  // Save hooks (called from Save.sanitize): SS gear validation, calibrations, set target
  // =====================================================================================================
  V.sanitizeItem = it => {
    if (it.slot === 'charm' || it.slot === 'weapon') { delete it.ssg; delete it.cal; return; }
    if (it.ssg && LL.SS_GEAR[it.ssg] && LL.SS_GEAR[it.ssg].slot === it.slot) {
      it.grade = 'ss'; it.rarity = 'mythic'; delete it.set; delete it.unique; delete it.uqb; it.name = LL.SS_GEAR[it.ssg].name;
      const ev = it.ev && typeof it.ev === 'object' ? it.ev : {}; it.ev = { e: U.clamp(Math.floor(+ev.e || 0), 0, 5), v: U.clamp(Math.floor(+ev.v || 0), 0, 5) };
      return true;
    }
    delete it.ssg; return false;
  };
  V.sanitize = d => {
    for (const it of d.inventory) { if (it.slot !== 'charm' && it.slot !== 'weapon') V.calFix(it); }
    if (!LL.SETS[d.crates.setTarget]) d.crates.setTarget = null;
  };
})(window.LL);

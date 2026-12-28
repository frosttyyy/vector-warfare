// LAST LIGHT v0.3 — static game data. Names/pairings here are PROTECTED (see AGENTS.md).
(function (LL) {
  LL.VERSION = '0.4';

  LL.BASE_HULL = 150; // v1.9: base Operator Hull (was 100)
  LL.PAL = {
    bg: '#090807', floor: '#14120f', plate: '#221f1b', seam: '#0c0b0a', bolt: '#3a342b',
    mark: '#3b3f33', hazard: '#d9a227', hazardDark: '#16140e', wall: '#2f2b25',
    player: '#f2c14e', playerCore: '#fff4d6', dash: '#ffd88a',
    xp: '#9fe06b', scrap: '#c9b48a', heal: '#e8603e',
    skitterer: '#e07a3f', rammer: '#d94b3b', hulk: '#c08a2e', aegis: '#8d9a96', shield: '#f1e7c2',
    eshot: '#ff6a3d', shell: '#ff8a3d', telegraph: '#ff4654', boss: '#e8483a', burn: '#ff7a2a',
    rarity: { common: '#a8aca6', rare: '#6b9bd1', epic: '#e0883a', legendary: '#f0c84a', mythic: '#ff4f3a' }
  };

  LL.RARITIES = ['common', 'rare', 'epic', 'legendary', 'mythic'];
  LL.RARITY_NAME = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', mythic: 'Mythic' };

  // ---- Base weapons (levels 1..5). Each fires on its own cooldown, all simultaneously. ----
  LL.WEAPONS = {
    pulse: {
      id: 'pulse', name: 'Pulse Rifle', short: 'PLS', pair: 'coil', evo: 'helios', color: '#ffd36b', unlock: 1,
      desc: 'Fast, accurate single bolts.', speed: 1180, range: 640, spread: 0.05, pierce: 0,
      lv: [null, { dmg: 21, cd: .27, n: 1 }, { dmg: 25, cd: .25, n: 1 }, { dmg: 27, cd: .23, n: 2 }, { dmg: 31, cd: .21, n: 2 }, { dmg: 36, cd: .19, n: 3 }],
      lvText: ['', 'Single bolt.', '+Damage, faster cycle.', 'Fires 2 bolts.', '+Damage, faster cycle.', 'Fires 3 bolts.']
    },
    scatter: {
      id: 'scatter', name: 'Doorkicker', short: 'SCT', pair: 'thermite', evo: 'hellfire', color: '#ff9a4a', unlock: 2,
      desc: 'Short-range pellet cone with heavy knockback.', speed: 900, range: 360, spread: 0.55, pierce: 0,
      lv: [null, { dmg: 12, cd: .8, n: 7 }, { dmg: 13, cd: .74, n: 8 }, { dmg: 15, cd: .68, n: 9 }, { dmg: 17, cd: .62, n: 10 }, { dmg: 19, cd: .56, n: 12 }],
      lvText: ['', '6 pellets.', '+1 pellet, +damage.', '+1 pellet, faster.', '+1 pellet, +damage.', '+2 pellets, faster.']
    },
    tri: {
      id: 'tri', name: 'Three Count', short: 'TRI', pair: 'optics', evo: 'raillance', color: '#efe8c8', unlock: 3,
      desc: '3-round piercing bursts.', speed: 1350, range: 740, spread: 0.03, pierce: 1,
      lv: [null, { dmg: 17, cd: .75, n: 3 }, { dmg: 20, cd: .7, n: 3 }, { dmg: 22, cd: .65, n: 4 }, { dmg: 25, cd: .6, n: 4 }, { dmg: 29, cd: .54, n: 5 }],
      lvText: ['', '3-round burst, pierces 1.', '+Damage, faster.', '4-round burst.', '+Damage, faster.', '5-round burst.']
    },
    orbit: {
      id: 'orbit', name: 'Watchdogs', short: 'ORB', pair: 'magnet', evo: 'tesla', color: '#b9e86a', unlock: 4,
      desc: 'Drones circle you and grind anything they touch.', orbitR: 74, spin: 2.8,
      lv: [null, { dmg: 15, n: 2 }, { dmg: 18, n: 2 }, { dmg: 21, n: 3 }, { dmg: 24, n: 3 }, { dmg: 28, n: 4 }],
      lvText: ['', '2 drones.', '+Damage.', '3 drones, +damage.', '+Damage.', '4 drones, +damage.']
    }
  };

  // ---- Evolved weapons ----
  LL.EVOLVED = {
    helios: { id: 'helios', name: 'Helios Gatling', short: 'HEL', base: 'pulse', color: '#fff0b0', desc: 'Continuous hyper-velocity stream of glowing bolts. Pierces 1.', dmg: 13, cd: .055, n: 1, speed: 1550, range: 760, spread: 0.035, pierce: 1 },
    hellfire: { id: 'hellfire', name: 'Hellfire Flak Cannon', short: 'HFC', base: 'scatter', color: '#ff6a2a', desc: 'Wide incendiary shrapnel blasts that leave burning ground pools.', dmg: 12, cd: .72, n: 12, speed: 720, range: 400, spread: 0.85, pierce: 0, pool: { dps: 26, r: 46, t: 2.4 } },
    raillance: { id: 'raillance', name: 'Rail-Lance Array', short: 'RLA', base: 'tri', color: '#f6f4e6', desc: 'Piercing high-caliber rail slugs. Crits chain lightning to 3 targets.', dmg: 44, cd: .6, n: 3, speed: 1900, range: 980, spread: 0.02, pierce: 99, chain: 3, chainMul: .6 },
    tesla: { id: 'tesla', name: 'Tesla Sentinel Ring', short: 'TSR', base: 'orbit', color: '#d4f56a', desc: 'High-speed electric barrier orbs. Zap enemy projectiles and arc to nearby enemies.', dmg: 18, n: 4, orbitR: 100, spin: 4.4, zapR: 58, arcCd: .55, arcDmg: 24, arcR: 210 }
  };

  // ---- Passive Support Modules (levels 1..5) ----
  LL.PASSIVES = {
    coil: { id: 'coil', name: 'Accelerator Coil', short: 'ACL', tag: 'Fire Rate', pairOf: 'pulse', desc: '+7% fire rate per level.' },
    thermite: { id: 'thermite', name: 'Thermite Rounds', short: 'THR', tag: 'Burn/Damage', pairOf: 'scatter', desc: '+8% damage per level. 8% per level chance to ignite.' },
    optics: { id: 'optics', name: 'Targeting Optics', short: 'OPT', tag: 'Crit/Range', pairOf: 'tri', desc: '+5% crit chance, +8% range per level.' },
    magnet: { id: 'magnet', name: 'Magnet Core', short: 'MAG', tag: 'Pickup Radius', pairOf: 'arcwelder', desc: '+30% pickup radius, +4% XP per level.' },
    mesh: { id: 'mesh', name: 'Ablative Mesh', short: 'ABL', tag: 'Durability', pairOf: null, desc: '+15 max HP, +2% damage reduction per level.' },
    servo: { id: 'servo', name: 'Servo Actuators', short: 'SRV', tag: 'Mobility', pairOf: null, desc: '+9% move speed, -6% dash cooldown per level.' }
  };
  LL.MAX_WEAPONS = 5;
  LL.MAX_PASSIVES = 6;
  LL.MAX_LV = 5;

  // ---- Enemies ----
  LL.ENEMIES = {
    skitterer: { name: 'Skitterer', role: 'Swarmer', hp: 16, spd: 160, r: 12, dmg: 7, xp: 1, color: LL.PAL.skitterer, desc: 'Fast, fragile melee flankers that circle in from the sides.' },
    rammer: { name: 'Rammer', role: 'Charger', hp: 46, spd: 78, r: 18, dmg: 18, xp: 3, color: LL.PAL.rammer, heavy: true, desc: 'Locks on with a glowing telegraph line, then lunges. Sidestep the line.' },
    hulk: { name: 'Mortar Hulk', role: 'Artillery', hp: 95, spd: 46, r: 26, dmg: 20, xp: 5, color: LL.PAL.hulk, heavy: true, desc: 'Lobs slow plasma shells into telegraphed impact rings. Keep moving.' },
    aegis: { name: 'Aegis Unit', role: 'Shielded Bruiser', hp: 120, spd: 58, r: 23, dmg: 16, xp: 6, color: LL.PAL.aegis, heavy: true, shield: 90, desc: 'Front-facing energy shield blocks bullets. Flank it, or break the shield.' }
  };

  LL.BOSSES = [
    { id: 'warden', name: 'FOUNDRY WARDEN', hp: 2600, r: 56, spd: 62, dmg: 24, color: '#e8483a', desc: 'Shell rings, ground slams and a molten spiral at half health.' },
    { id: 'toll', name: 'THE TOLLKEEPER', hp: 3400, r: 52, spd: 74, dmg: 26, color: '#f0a03a', desc: 'Rail sweeps along telegraphed lanes, mine fields and a lunging frenzy.' }
  ];

  // ---- Gear ----
  LL.GEAR_SLOTS = ['core', 'plating', 'thruster'];
  LL.SLOT_NAME = { core: 'Core', plating: 'Plating', thruster: 'Thruster' };
  LL.SLOT_NOUN = { core: ['Reactor Core', 'Fire Core', 'Ballistic Core'], plating: ['Ballast Plate', 'Bulkhead Plating', 'Slag Plating'], thruster: ['Vector Thruster', 'Kick Thruster', 'Drift Jets'] };
  LL.MAKERS = ['Kessler', 'Varn', 'Holloway', 'Orrin', 'Brask', 'Teague', 'Mercer', 'Dunmore'];
  LL.MYTHIC_NAMES = { core: ['Last Ember', 'Sunken Furnace'], plating: ['Widow\'s Bulwark', 'Iron Psalm'], thruster: ['Ghostline', 'Ninth Gear'] };
  // stat pools per slot: key, label, base value at Common, unit
  LL.GEAR_STATS = {
    core: [['dmg', 'Damage', 0.06, '%'], ['rate', 'Fire Rate', 0.05, '%'], ['crit', 'Crit Chance', 0.03, '%']],
    plating: [['hp', 'Max HP', 14, ''], ['armor', 'Damage Reduction', 0.03, '%'], ['regen', 'HP Regen /s', 0.4, '']],
    thruster: [['move', 'Move Speed', 0.075, '%'], ['dashcd', 'Dash Cooldown', 0.06, '%-'], ['pickup', 'Pickup Radius', 0.12, '%']]
  };
  LL.RARITY_MUL = { common: 1, rare: 1.45, epic: 1.9, legendary: 2.4, mythic: 3.0 };
  LL.RARITY_STATS = { common: 1, rare: 2, epic: 2, legendary: 3, mythic: 3 };
  LL.RARITY_MODS = { common: [0, 0], rare: [0, 0], epic: [1, 1], legendary: [1, 2], mythic: [2, 2] };
  // Build-defining modifiers (Epic+). min = minimum rarity index.
  LL.MODS = {
    smelter: { name: 'Smelter Trail', min: 2, desc: 'Dashing leaves an incendiary trail.' },
    breach: { name: 'Breach Kick', min: 2, desc: 'Dash ends in a shockwave that damages and repels.' },
    scavenger: { name: 'Scavenger Loop', min: 2, desc: 'Kills restore 0.6 HP.' },
    swarm: { name: 'Swarm Battery', min: 3, desc: 'Every 5th primary shot fires 2 homing micro-missiles.' },
    static: { name: 'Static Lattice', min: 3, desc: 'Every 2.5s, arc lightning hits the nearest enemy.' },
    redline: { name: 'Redline Valve', min: 3, desc: 'Below 35% HP: +35% fire rate.' },
    overcharge: { name: 'Overcharge Lattice', min: 4, desc: 'Excess healing becomes overcharge shield (up to +50% max HP).' },
    detonator: { name: 'Chain Detonator', min: 4, desc: 'Kills have a 12% chance to explode for heavy area damage.' }
  };

  LL.STARTER_UNLOCK_TEXT = lvl => 'Unlocks at Account Lv.' + lvl;

  // ================= v0.3.1 expansion =================
  Object.assign(LL.WEAPONS, {
    singularity: {
      id: 'singularity', name: 'Sinkhole', short: 'SNG', pair: 'containment', evo: 'horizon', color: '#f0a848', unlock: 6,
      desc: 'Lobs a gravity charge that drags enemies inward, then implodes.', speed: 430, range: 440, pullR: 110, pullT: 1.1,
      lv: [null, { dmg: 26, cd: 1.7, n: 1 }, { dmg: 32, cd: 1.6, n: 1 }, { dmg: 36, cd: 1.5, n: 2 }, { dmg: 42, cd: 1.4, n: 2 }, { dmg: 50, cd: 1.25, n: 3 }],
      lvText: ['', '1 gravity well.', '+Damage, faster.', '2 wells.', '+Damage, faster.', '3 wells.']
    },
    arcwelder: {
      id: 'arcwelder', name: 'Stray Current', short: 'ARC', pair: 'magnet', evo: 'storm', color: '#f4e27a', unlock: 7,
      desc: 'Strikes the nearest enemy with lightning that chains onward.', range: 420,
      lv: [null, { dmg: 18, cd: 1.15, n: 3 }, { dmg: 21, cd: 1.05, n: 4 }, { dmg: 24, cd: .95, n: 4 }, { dmg: 28, cd: .88, n: 5 }, { dmg: 33, cd: .78, n: 6 }],
      lvText: ['', 'Chains 3 targets.', '+1 chain, +damage.', 'Faster, +damage.', '+1 chain.', '+1 chain, faster.']
    },
    razor: {
      id: 'razor', name: 'Loose Teeth', short: 'RZR', pair: 'gyro', evo: 'ripper', color: '#d8cfbd', unlock: 8,
      desc: 'Carbide discs ricochet between enemies.', speed: 680, range: 1500, pierce: 3,
      lv: [null, { dmg: 20, cd: 1.35, n: 1, bounces: 3 }, { dmg: 24, cd: 1.25, n: 1, bounces: 4 }, { dmg: 27, cd: 1.15, n: 2, bounces: 4 }, { dmg: 31, cd: 1.05, n: 2, bounces: 5 }, { dmg: 36, cd: .95, n: 3, bounces: 6 }],
      lvText: ['', '1 disc, 3 bounces.', '+1 bounce, +damage.', '2 discs.', '+1 bounce, +damage.', '3 discs, +1 bounce.']
    },
    cryo: {
      id: 'cryo', name: 'Cold Snap', short: 'CRY', pair: 'tank', evo: 'abszero', color: '#dfe8e2', unlock: 9,
      desc: 'Short-range coolant cone that chills and slows.', arc: 0.55,
      lv: [null, { dmg: 7, cd: .14, range: 190 }, { dmg: 8, cd: .13, range: 205 }, { dmg: 10, cd: .13, range: 215 }, { dmg: 11, cd: .12, range: 230 }, { dmg: 13, cd: .11, range: 250 }],
      lvText: ['', 'Chills (-45% speed).', '+Damage, +range.', '+Damage.', '+Range, faster.', '+Damage, +range.']
    }
  });
  Object.assign(LL.EVOLVED, {
    horizon: { id: 'horizon', name: 'No Return', short: 'EHL', base: 'singularity', color: '#ffb347', desc: 'Massive gravity wells pull everything inward, then implode with arc lightning.', dmg: 70, cd: 1.3, n: 2, speed: 430, range: 520, pullR: 200, pullT: 1.8, arcs: 5, arcDmg: 34 },
    storm: { id: 'storm', name: 'Grid Failure', short: 'SGP', base: 'arcwelder', color: '#fff1a0', desc: 'Rapid chain lightning plus sky-to-ground plasma bolts that EMP-stun.', dmg: 28, cd: .42, n: 7, range: 500, boltCd: 1.1, bolts: 3, boltDmg: 60, boltR: 75, stun: .7 },
    ripper: { id: 'ripper', name: 'Sawmill', short: 'RSS', base: 'razor', color: '#ff9a4a', desc: 'Superheated plasma saws orbit in expanding spirals, shredding and igniting.', dmg: 34, n: 4, sawR: 20, r0: 70, r1: 320, period: 3.2, spin: 3.4, hitCd: .2 },
    abszero: { id: 'abszero', name: 'Dead Winter', short: 'AZT', base: 'cryo', color: '#f2f7f0', desc: 'Flash-freezes targets solid; frozen kills shatter into piercing ice shrapnel.', dmg: 14, cd: .09, range: 300, arc: .75, freeze: 1.6, shards: 6, shardDmg: 24 }
  });
  Object.assign(LL.PASSIVES, {
    containment: { id: 'containment', name: 'Containment Core', short: 'CTN', tag: 'Area/Duration', pairOf: 'singularity', desc: '+10% area, +8% effect duration per level.' },
    capacitor: { id: 'capacitor', name: 'High-Voltage Capacitor', short: 'HVC', tag: 'Lightning', pairOf: 'arcwelder', desc: '+12% lightning damage, +5% fire rate per level.' },
    gyro: { id: 'gyro', name: 'Gyro-Stabilizer', short: 'GYR', tag: 'Projectile Speed', pairOf: 'razor', desc: '+10% projectile speed; +1 pierce/bounce every 2 levels.' },
    tank: { id: 'tank', name: 'Pressurized Tank', short: 'PTK', tag: 'Spray/Chill', pairOf: 'cryo', desc: '+10% spray range, +10% chill strength per level.' }
  });

  // 20 Minutes Till Dawn-style one-shot mechanical synergies
  LL.SYNERGIES = {
    splinter: { name: 'Splinter Rounds', desc: 'Kills split into 2 mini-bolts that seek nearby enemies.' },
    discharge: { name: 'Static Discharge', desc: 'Moving and dashing build charge; at full charge release a shock burst.' },
    overpressure: { name: 'Overpressure', desc: 'Every 4th gun shot fires an oversized piercing round.' },
    cascade: { name: 'Thermal Cascade', desc: 'Burning enemies explode on death.' },
    frostbite: { name: 'Brittle Frost', desc: 'Chilled, frozen or stunned enemies take +25% damage.' },
    fieldsalvage: { name: 'Field Salvage', desc: '+35% scrap pickups; heavies drop scrap more often.' }
  };

  LL.OPERATORS = {
    vanguard: { id: 'vanguard', name: 'Vanguard', rig: 'Standard Rig', color: '#f2c14e', unlockLv: 1, cost: 0, weapon: null, r: 14, desc: 'Balanced. +15% fire rate, 25% faster dash recharge.' },
    breacher: { id: 'breacher', name: 'Breacher', rig: 'Heavy Rig', color: '#d9783a', unlockLv: 1, cost: 0, weapon: 'scatter', r: 17, desc: '+30% max HP, +10% damage reduction. Deploys with a bonus Doorkicker beside the primary. Dash ends in a knockback shockwave.' },
    arctech: { id: 'arctech', name: 'Arc-Tech', rig: 'Drone Rig', color: '#b9d86a', unlockLv: 3, cost: 350, weapon: 'orbit', r: 14, desc: 'Deploys with a bonus Watchdogs pack beside the primary. 20% cooldown reduction, +35% pickup radius.' },
    outrider: { id: 'outrider', name: 'Outrider', rig: 'Recon Rig', color: '#e8d9a8', unlockLv: 5, cost: 600, weapon: null, r: 12, desc: '+30% move speed, +8% crit chance, +50% crit damage, +1 free reroll per run.' }
  };

  LL.DIFFICULTIES = {
    standard: { name: 'Standard', hp: 1, spd: 1, spawn: 1, scrap: 1, xp: 1, luck: 1, desc: 'Baseline pressure.' },
    veteran: { name: 'Veteran', hp: 1.45, spd: 1.06, spawn: 1.2, scrap: 1.4, xp: 1.3, luck: 1.25, desc: 'Tougher hulls, denser waves.' },
    overdrive: { name: 'Overdrive', hp: 2.1, spd: 1.12, spawn: 1.45, scrap: 2, xp: 1.7, luck: 1.55, desc: 'For tuned loadouts.' },
    cataclysm: { name: 'Cataclysm', hp: 3.2, spd: 1.2, spawn: 1.75, scrap: 3, xp: 2.3, luck: 2, desc: 'Endgame. Bring Mythics.' }
  };

  // Persistent Foundry Skill Tree — 1 perk point per account level
  LL.SKILLS = [
    { id: 'dmg', name: 'Calibrated Barrels', desc: '+4% damage', max: 5 },
    { id: 'hull', name: 'Reinforced Hull', desc: '+10 max HP', max: 5 },
    { id: 'armor', name: 'Composite Lining', desc: '+2% damage reduction', max: 4 },
    { id: 'crit', name: 'Spotter Training', desc: '+2% crit chance', max: 4 },
    { id: 'dash', name: 'Servo Tuning', desc: '-5% dash cooldown', max: 4 },
    { id: 'magnet', name: 'Field Magnet', desc: '+10% pickup radius', max: 4 },
    { id: 'reroll', name: 'Draft Broker', desc: '-4 reroll cost; rank 3: +1 free reroll', max: 3 },
    { id: 'scrap', name: 'Salvage Rights', desc: '+8% scrap yield', max: 5 },
    { id: 'luck', name: 'Quartermaster Ties', desc: '+6% higher-rarity drop chance', max: 5 },
    { id: 'start', name: 'Field Briefing', desc: 'Start runs +1 level (bonus draft)', max: 3 }
  ];

  Object.assign(LL.MODS, {
    overclock: { name: 'Overclocked Capacitor', min: 2, desc: '+25% fire rate while standing still.' },
    afterburner: { name: 'Afterburner Thrusters', min: 2, desc: 'Dash travels 30% farther and leaves burning plasma puddles.' },
    era: { name: 'Reactive Plating', min: 3, desc: 'When your shield breaks, release a heavy shockwave.' },
    siphon: { name: 'Siphon Core', min: 3, desc: 'Crits restore 1 shield (up to 30% max HP).' }
  });
  LL.SLOT_NOUN.core.push('Overclocked Capacitor', 'Siphon Core');
  LL.SLOT_NOUN.plating.push('Reactive Plating', 'Spall Liner');
  LL.SLOT_NOUN.thruster.push('Afterburner Thrusters', 'Gimbal Pack');
  LL.MYTHIC_NAMES.core.push('Cold Anvil');
  LL.MYTHIC_NAMES.plating.push('Quarry Wall');
  LL.MYTHIC_NAMES.thruster.push('Long Haul');
})(window.LL);

// ================= v0.3.2 expansion (crates, 6-slot loadout, sectors) =================
(function (LL) {
  // Exponential rarity power curve; Mythic rolls up to 3 modifiers
  LL.RARITY_MUL = { common: 1, rare: 1.6, epic: 2.6, legendary: 4.2, mythic: 7.0 };
  LL.RARITY_MODS = { common: [0, 0], rare: [0, 0], epic: [1, 1], legendary: [1, 2], mythic: [2, 3] };
  LL.RARITY_MAXLVL = { common: 10, rare: 20, epic: 30, legendary: 40, mythic: 50 };

  // 6-slot loadout: weapon blueprint + 5 gear slots
  LL.GEAR_SLOTS = ['weapon', 'core', 'plating', 'thruster', 'gauntlets', 'optics'];
  Object.assign(LL.SLOT_NAME, { weapon: 'Primary Weapon', gauntlets: 'Gauntlets', optics: 'Optics' });
  LL.SLOT_NOUN.weapon = ['Field Blueprint'];       // name is overwritten by Gear.makeWeapon; entry prevents U.pick(undefined)
  LL.MYTHIC_NAMES.weapon = ['Field Blueprint'];
  LL.SLOT_NOUN.gauntlets = ['Breach Gauntlets', 'Grip Rig', 'Strike Bracers', 'Executioner Gauntlets'];
  LL.SLOT_NOUN.optics = ['Rangefinder Visor', 'Spotter Lens', 'Ballistic Optic', 'Long-Sight Array'];
  LL.SLOT_NOUN.plating.push('Phoenix Plating');
  LL.SLOT_NOUN.thruster.push('Void-Tread Thrusters');
  LL.MYTHIC_NAMES.gauntlets = ['Hangman\'s Grip', 'Ninth Bell'];
  LL.MYTHIC_NAMES.optics = ['Far Lantern', 'Dead Reckoning'];
  LL.GEAR_STATS.core = [['dmg', 'Damage', 0.06, '%'], ['rate', 'Fire Rate', 0.05, '%'], ['cdr', 'Cooldown Reduction', 0.025, '%']];
  LL.GEAR_STATS.gauntlets = [['crit', 'Crit Chance', 0.03, '%'], ['critdmg', 'Crit Damage', 0.12, '%'], ['elite', 'Boss & Elite Damage', 0.08, '%']];
  LL.GEAR_STATS.optics = [['projspd', 'Projectile Speed', 0.06, '%'], ['range', 'Range', 0.06, '%'], ['pickup', 'Pickup Radius', 0.12, '%']];
  LL.GEAR_STATS.weapon = [['dmg', 'Weapon ATK', 0.16, '%'], ['rate', 'Fire Rate', 0.05, '%'], ['crit', 'Crit Chance', 0.03, '%']];
  // Weapon blueprint rarity perks (applied to the starting weapon in-run)
  LL.WEAPON_TIER_PERKS = {
    common: 'No tier perk.',
    rare: '+15% fire rate on this weapon.',
    epic: 'Rare perk + starts each run at Lv.2.',
    legendary: 'Epic perks + fires 1 extra split projectile.',
    mythic: 'Legendary perks + mini-evolution proc: fires as its evolved form for 2.5s every 9s from Wave 1.'
  };

  Object.assign(LL.MODS, {
    executioner: { name: 'Executioner Protocol', min: 2, desc: '+40% damage to bosses and elites.' },
    voidtread: { name: 'Void-Tread', min: 3, desc: 'Dashing leaves a gravity snare that drags enemies in.' },
    phoenix: { name: 'Phoenix Cycle', min: 4, desc: 'Once per run, revive at 50% HP with a screen-clearing shockwave.' }
  });

  // ---- Supply Crates ----
  LL.CRATES = {
    field: { name: 'Standard Field Crate', scrap: 80, scrap10: 720, keys: 0, odds: { common: 55, rare: 32, epic: 11, legendary: 1.8, mythic: 0.2 }, pity: false, desc: 'Cheap field salvage. Mostly Common/Rare.' },
    sgrade: { name: 'S-Grade Military Crate', scrap: 450, scrap10: 4000, keys: 1, keys10: 9, odds: { common: 0, rare: 50, epic: 35, legendary: 12, mythic: 3 }, pity: true, desc: 'Military-grade. Epic+ guaranteed within 10, Mythic within 40.' }
  };
  LL.PITY_EPIC = 10; LL.PITY_MYTHIC = 40;
  LL.CRATE_WEAPON_CHANCE = 0.35;

  // ---- Expansion weapons ----
  Object.assign(LL.WEAPONS, {
    magspike: {
      id: 'magspike', name: 'Coffin Nails', short: 'MAG', pair: 'sensor', evo: 'needle', color: '#e8d08a', unlock: 1,
      desc: 'Rapid homing tungsten flechettes that seek the highest threat.', speed: 760, range: 560, pierce: 0,
      lv: [null, { dmg: 11, cd: .5, n: 2 }, { dmg: 13, cd: .46, n: 2 }, { dmg: 14, cd: .42, n: 3 }, { dmg: 16, cd: .38, n: 4 }, { dmg: 18, cd: .34, n: 5 }],
      lvText: ['', '2 flechettes.', '+Damage, faster.', '3 flechettes.', '4 flechettes.', '5 flechettes, faster.']
    },
    ionbeacon: {
      id: 'ionbeacon', name: 'Lightning Rod', short: 'ION', pair: 'capacitor', evo: 'solstice', color: '#8fd14f', unlock: 1,
      desc: 'Calls down roaming vertical ion beams that scorch the ground.', range: 520, beamR: 34, life: 3,
      lv: [null, { dmg: 16, cd: 2.6, n: 1 }, { dmg: 19, cd: 2.4, n: 1 }, { dmg: 22, cd: 2.3, n: 2 }, { dmg: 26, cd: 2.1, n: 2 }, { dmg: 30, cd: 1.9, n: 3 }],
      lvText: ['', '1 roaming beam.', '+Damage, faster.', '2 beams.', '+Damage, faster.', '3 beams.']
    },
    seeker: {
      id: 'seeker', name: 'Hornet Nest', short: 'SKR', pair: 'thermite', evo: 'hellstorm', color: '#ff9a4a', unlock: 1,
      desc: 'Heavy homing micro-missiles with splash explosions.', speed: 460, range: 620,
      lv: [null, { dmg: 30, cd: 1.7, n: 1 }, { dmg: 34, cd: 1.6, n: 2 }, { dmg: 38, cd: 1.5, n: 2 }, { dmg: 44, cd: 1.4, n: 3 }, { dmg: 50, cd: 1.25, n: 4 }],
      lvText: ['', '1 missile.', '2 missiles.', '+Damage, faster.', '3 missiles.', '4 missiles.']
    },
    repulsor: {
      id: 'repulsor', name: 'Stand Clear', short: 'RPL', pair: 'containment', evo: 'nova', color: '#f2c14e', unlock: 1,
      desc: 'Rhythmic kinetic pulses knock back swarmers and delete enemy bullets.', pulseR: 140,
      lv: [null, { dmg: 14, cd: 1.5 }, { dmg: 17, cd: 1.4 }, { dmg: 20, cd: 1.3, pulseR: 160 }, { dmg: 24, cd: 1.15, pulseR: 170 }, { dmg: 28, cd: 1.0, pulseR: 190 }],
      lvText: ['', 'Pulse ring.', '+Damage, faster.', '+Radius.', '+Damage, faster.', '+Radius, faster.']
    }
  });
  Object.assign(LL.EVOLVED, {
    needle: { id: 'needle', name: 'Swarm-Needle Array', short: 'SNA', base: 'magspike', color: '#fff0b0', desc: 'Continuous stream of piercing homing needles that split on kill.', dmg: 14, cd: .07, n: 1, speed: 900, range: 640, pierce: 2 },
    solstice: { id: 'solstice', name: 'Solstice Orbital Strike', short: 'SOS', base: 'ionbeacon', color: '#c4f07a', desc: 'Four energy pillars converge into a massive strike column with lingering plasma burn.', dmg: 90, cd: 2.4, n: 4, range: 560, conv: 1.3, strikeR: 120, strikeT: 1.1 },
    hellstorm: { id: 'hellstorm', name: 'Kicked Hive', short: 'HCB', base: 'seeker', color: '#ff6a2a', desc: '6-missile salvos that burst into secondary cluster bomblets.', dmg: 40, cd: 1.4, n: 6, speed: 520, range: 680, bomblets: 4 },
    nova: { id: 'nova', name: 'Aegis Nova Field', short: 'ANF', base: 'repulsor', color: '#ffd36b', desc: 'Permanent high-frequency plasma aura: slows, shocks, melts close threats, deletes bullets.', dmg: 22, auraR: 170, tick: .2 }
  });
  LL.PASSIVES.sensor = { id: 'sensor', name: 'Ballistic Sensor', short: 'BSN', tag: 'Crit/Tracking', pairOf: 'magspike', desc: '+4% crit chance, +10% crit damage per level.' };
  LL.MAX_WEAPONS = 5;

  Object.assign(LL.SYNERGIES, {
    thermalshock: { name: 'Cryo-Thermal Shock', desc: 'Fire or explosions on a chilled/frozen enemy trigger an instant shatter blast.' },
    overloop: { name: 'Overcharge Loop', desc: 'Each XP shard collected cuts all weapon cooldowns by 0.15s (up to 1.5s per second).' }
  });

  // ---- New enemies ----
  Object.assign(LL.ENEMIES, {
    sniper: { name: 'Rail-Sniper', role: 'Marksman', hp: 44, spd: 62, r: 16, dmg: 22, xp: 4, color: '#c9a24a', heavy: true, desc: 'Holds long range and paints an amber sightline before a high-speed piercing shot. Break line of fire.' },
    hopper: { name: 'Volatile Hopper', role: 'Kamikaze', hp: 24, spd: 0, r: 13, dmg: 18, xp: 2, color: '#e8603e', desc: 'Erratic jumper. On death it leaves a telegraphed blast ring — do not stand in it.' },
    medic: { name: 'Aegis Medic', role: 'Support', hp: 80, spd: 70, r: 18, dmg: 10, xp: 6, color: '#b8b08a', heavy: true, desc: 'Tethers up to 3 allies, granting 45% damage reduction and regeneration. Priority target.' }
  });
  // ---- Bosses (steeper; per-sector rotation) ----
  LL.BOSSES.forEach(b => b.hp *= 1.6);
  LL.BOSSES.push(
    { id: 'juggernaut', name: 'SIEGE JUGGERNAUT', hp: 6400, r: 64, spd: 48, dmg: 28, color: '#d9783a', desc: 'Tracks you with dual mortar salvos. Two front shield pylons cut its damage taken by 75% until destroyed.' },
    { id: 'carrier', name: 'OVERSEER CARRIER', hp: 5800, r: 58, spd: 90, dmg: 24, color: '#c9a24a', desc: 'Hovers at range, launches tethered heal-drones and sweeps rotating laser beams.' },
    { id: 'colossus', name: 'REACTOR COLOSSUS', hp: 8000, r: 70, spd: 40, dmg: 30, color: '#ff5a2a', desc: 'Bullet-hell spiral rings and arena-wide telegraphed slam zones.' }
  );
  LL.BOSS_ARMOR = 0.2; // flat damage reduction on all bosses

  // ---- Sectors ----
  LL.SECTORS = [
    { id: 'foundry', name: 'Foundry Bay 07', num: '01', rec: 100, hp: 1, reward: 1, eliteChance: 0.04, unlock: null,
      floor: { base: '#0e0c0a', plate: [34, 31, 27], mark: '#5a4826', accent: '#d9a227' },
      weights: { skitterer: 1, rammer: 1, hulk: 1, aegis: 1, sniper: 0.5, hopper: 0.8, medic: 0.4 }, bosses: ['warden', 'toll', 'juggernaut'],
      desc: 'Smelting deck. Balanced waves.' },
    { id: 'cryo', name: 'Cryo-Refinery', num: '02', rec: 450, hp: 1.7, reward: 1.6, eliteChance: 0.06, unlock: 'foundry',
      floor: { base: '#111110', plate: [42, 42, 41], mark: '#6c6a60', accent: '#c8d4cf' }, ice: true,
      weights: { skitterer: 0.7, rammer: 0.8, hulk: 1.8, aegis: 2, sniper: 1.2, hopper: 0.6, medic: 1.2 }, bosses: ['juggernaut', 'carrier', 'toll'],
      desc: 'Frost-etched slate. Armored units, slippery cryo-vents.' },
    { id: 'reactor', name: 'Reactor Core', num: '03', rec: 1300, hp: 2.8, reward: 2.4, eliteChance: 0.14, unlock: 'cryo',
      floor: { base: '#120c0a', plate: [40, 31, 27], mark: '#66381f', accent: '#ff6a2a' }, heat: true,
      weights: { skitterer: 1.4, rammer: 1.8, hulk: 0.8, aegis: 0.9, sniper: 1, hopper: 1.6, medic: 0.9 }, bosses: ['colossus', 'carrier', 'colossus'],
      desc: 'High-heat containment grid. Dense elite swarms, relentless bosses.' }
  ];
  LL.sector = id => LL.SECTORS.find(s => s.id === id) || LL.SECTORS[0];
  // Difficulty gates: unlocked by clearing the previous tier or reaching a Power threshold
  LL.DIFF_GATES = { standard: null, veteran: null, overdrive: { clear: 'standard', power: 1200 }, cataclysm: { clear: 'veteran', power: 2800 } };
  // Weapons that pair with a given passive (a passive can feed several evolutions)
  LL.pairsOf = pid => Object.values(LL.WEAPONS).filter(w => w.pair === pid).map(w => w.id);
})(window.LL);

// ================= v0.3.3 — rebalance, mini/apex commanders, raid, portal, naming pass =================
(function (LL) {
  // ---- Difficulty rebalance: higher tiers scale enemy HP, damage, density, elite rate, boss HP and boss armor ----
  // dmg = enemy damage mult, boss = commander HP mult, armor = commander flat DR, elite = added elite chance.
  Object.assign(LL.DIFFICULTIES.standard, { dmg: 1, boss: 1, armor: 0.2, elite: 0 });
  Object.assign(LL.DIFFICULTIES.veteran, { hp: 1.6, dmg: 1.15, boss: 1.2, armor: 0.24, elite: 0.02 });
  Object.assign(LL.DIFFICULTIES.overdrive, { hp: 3.0, spd: 1.15, spawn: 1.6, dmg: 1.4, boss: 1.6, armor: 0.3, elite: 0.05, scrap: 2.3, desc: 'For tuned loadouts. Hard-hitting, armored commanders.' });
  Object.assign(LL.DIFFICULTIES.cataclysm, { hp: 5.5, spd: 1.25, spawn: 2.0, dmg: 1.75, boss: 2.2, armor: 0.36, elite: 0.09, scrap: 3.6, xp: 2.6, desc: 'Endgame. Elite-dense waves, 36% commander armor.' });
  LL.DIFF_GATES.cataclysm.power = 3200;

  // ---- Performance guards ----
  LL.GEAR_LVL_STEP = 0.05; // was 0.06: softens the per-level stat snowball (Lv.50 Mythic ×3.5 instead of ×4)
  LL.CD_FLOOR = 0.045;      // no weapon fires more often than ~22×/s
  LL.RATE_CAP = 4;          // effective fire-rate multiplier ceiling (gear × passives × mods × CDR)
  LL.SHOT_CAP = 900;        // player projectiles alive at once (oldest culled)
  LL.LIST_CAPS = { wells: 24, bolts: 60, ions: 30, pools: 90 };

  // ---- Mini-bosses (every 2–3 waves) and Apex Commanders (every 15 waves) ----
  LL.MINI = { dmgMul: 0.75, scrap: 14, designs: 1, acts: ['ring', 'fan', 'slam', 'charge'] };
  LL.APEX = { every: 15, hpMul: 3.2, dr: 0.3, rMul: 1.2, cadence: 0.72, keys: 4, designs: 8, gear: 4, minRarity: 3 };

  // ---- Wave-skip Deployment Portal: start wave unlocked when Power ≥ gate × Threat(start wave) ----
  LL.PORTAL_WAVES = [1, 6, 11, 16, 21, 26];
  LL.PORTAL_GATE = 0.9;      // power / threat required
  LL.PORTAL_LV_PER_WAVE = 1.4; // bonus run levels (drafts) per skipped wave

  // ---- Raid Mode ----
  LL.BOSSES.push({ id: 'crucible', name: 'MOBILE SMELTER "CRUCIBLE"', hp: 60000, r: 92, spd: 34, dmg: 30, color: '#ff7a2a', desc: 'Raid-class foundry platform. Bullet rings, mortar salvos, rotating cutting beams and slam grids. Deploys sector commanders as lieutenants.' });
  LL.RAID_TIERS = [
    { id: 0, name: 'Tier I — Breach', hp: 1, dmg: 1, enrage: 300, reward: 1, rec: 400, minRarity: 2 },
    { id: 1, name: 'Tier II — Assault', hp: 2.4, dmg: 1.3, enrage: 270, reward: 2.2, rec: 1100, minRarity: 2 },
    { id: 2, name: 'Tier III — Siege', hp: 5, dmg: 1.65, enrage: 240, reward: 4, rec: 2600, minRarity: 3 },
    { id: 3, name: 'Tier IV — Meltdown', hp: 10, dmg: 2.1, enrage: 210, reward: 7, rec: 5200, minRarity: 3 }
  ];
  LL.RAID = { segments: 10, lieutenants: [0.75, 0.5, 0.25], ltHp: 0.06, ltGuard: 0.25, waveLen: 28, spawnMul: 0.7, enrageDmg: 1.6, enrageCadence: 0.6 };

  // ---- Grounded naming pass (ids unchanged; stored item names are remapped in Save v6) ----
  Object.assign(LL.MODS.phoenix, { name: 'Dead-Man Restart' });
  Object.assign(LL.MODS.voidtread, { name: 'Grav-Anchor Tread' });
  Object.assign(LL.MODS.executioner, { name: 'Armor-Breach Protocol' });
  Object.assign(LL.MODS.scavenger, { name: 'Salvage Recycler' });
  Object.assign(LL.SYNERGIES.frostbite, { name: 'Cold Embrittlement' });
  LL.MYTHIC_NAMES = {
    weapon: ['Field Blueprint'],
    core: ['Breeder Core', 'Sealed Pile', 'Holloway Coldstart'],
    plating: ['Bulkhead Monoplate', 'Quarry-Grade Slab Armor', 'Mercer Spall Wall'],
    thruster: ['Long-Haul Drive Pack', 'Vector Rig', 'Teague Kickstage'],
    gauntlets: ['Brask Hydraulic Grips', 'Ram-Set Bracers'],
    optics: ['Dunmore Fire-Control Visor', 'Orrin Range-Lock Optic']
  };
  const swap = (arr, from, to) => { const i = arr.indexOf(from); if (i >= 0) arr[i] = to; };
  swap(LL.SLOT_NOUN.core, 'Fire Core', 'Ignition Core');
  swap(LL.SLOT_NOUN.plating, 'Phoenix Plating', 'Restart Plating');
  swap(LL.SLOT_NOUN.thruster, 'Void-Tread Thrusters', 'Grav-Anchor Thrusters');
  swap(LL.SLOT_NOUN.gauntlets, 'Executioner Gauntlets', 'Breaker Gauntlets');
  LL.NAME_REMAP = {
    'Last Ember': 'Breeder Core', 'Sunken Furnace': 'Sealed Pile', 'Cold Anvil': 'Holloway Coldstart',
    "Widow's Bulwark": 'Bulkhead Monoplate', 'Iron Psalm': 'Quarry-Grade Slab Armor', 'Quarry Wall': 'Mercer Spall Wall',
    'Ghostline': 'Long-Haul Drive Pack', 'Ninth Gear': 'Vector Rig', 'Long Haul': 'Teague Kickstage',
    "Hangman's Grip": 'Brask Hydraulic Grips', 'Ninth Bell': 'Ram-Set Bracers', 'Far Lantern': 'Dunmore Fire-Control Visor', 'Dead Reckoning': 'Orrin Range-Lock Optic',
    'KR-9 Breeder Core': 'Breeder Core', 'Type-77 Sealed Pile': 'Sealed Pile', 'Holloway Coldstart Unit': 'Holloway Coldstart', 'Bulkhead-6 Monoplate': 'Bulkhead Monoplate', 'VX-2 Vector Rig': 'Vector Rig' // v2.6.2: no code prefixes
  };
  LL.NAME_PART_REMAP = { 'Fire Core': 'Ignition Core', 'Phoenix Plating': 'Restart Plating', 'Void-Tread Thrusters': 'Grav-Anchor Thrusters', 'Executioner Gauntlets': 'Breaker Gauntlets' };
})(window.LL);

// ================= v0.3.4 — weapon & evolution overhaul, statuses, crates, swarm mode =================
(function (LL) {
  const W = LL.WEAPONS, E = LL.EVOLVED;
  // Per-weapon signature palette (grounded: amber, sulfur, plasma-orange, arc-cyan, corrosive-lime, crimson, cobalt)
  LL.PAL.weapon = { cobalt: '#7d9bd6', crimson: '#e8483a', arc: '#8fd6d8', lime: '#b9e86a', sulfur: '#e8d04a', plasma: '#ff7a2a', frost: '#dfe8e2', steel: '#cfd6dc' };
  // Needlework (id 'pulse' kept for save compatibility)
  Object.assign(W.pulse, { name: 'Needlework', color: '#7d9bd6', speed: 1500, range: 660, spread: 0.035,
    desc: 'Magnetic flechettes; every hit stacks Ruptured (+6% damage taken per stack, max 5).',
    lv: [null, { dmg: 18, cd: .24, n: 1 }, { dmg: 21, cd: .22, n: 1 }, { dmg: 23, cd: .21, n: 2 }, { dmg: 27, cd: .19, n: 2 }, { dmg: 31, cd: .17, n: 3 }],
    lvText: ['', '1 flechette, Ruptures.', '+Damage, faster.', '2 flechettes.', '+Damage, faster.', '3 flechettes.'] });
  Object.assign(E.helios, { name: 'Ragnarok Rail-Storm', color: '#a9c1f0', dmg: 34, cd: .3, n: 2, speed: 2600, range: 860, spread: 0.01, pierce: 99, detonate: 3,
    desc: 'Twin piercing rail lances apply 2 Ruptured stacks; striking a target at 3+ stacks detonates it in a crimson shock blast.' });
  Object.assign(W.scatter, { color: '#ff8a3d', desc: 'Short-range serrated pellet cone. Pellets cause Bleeding (stacks, damage over time).' });
  Object.assign(E.hellfire, { name: 'House Fire', color: '#ff5a1f', cd: .85, n: 2, speed: 760, frags: 14, fragDmg: 16,
    desc: 'Flak shells airburst at range into a 360° ring of incendiary shrapnel that Scorches and leaves burning pools.' });
  Object.assign(W.tri, { color: '#f08ac8', desc: '3-round piercing bursts that leave targets Shocked (+12% damage taken).' });
  Object.assign(E.raillance, { name: 'Full Spectrum', color: '#ff9ad6', dmg: 46, cd: .5, n: 3, range: 900, refract: 3, refractR: 320, spread: 0.5,
    desc: 'Hitscan laser that refracts through its first target into a 3-way prism fan. Shocks everything it touches; crits chain lightning.' });
  Object.assign(W.orbit, { color: '#b9e86a', desc: 'Corrosive-lime drones circle you, grinding and Shocking anything they touch.' });
  Object.assign(E.tesla, { name: 'Live Fence', color: '#8fd6d8', dmg: 22, n: 4, arcCd: 1.1, life: 8, tetherW: 14, tick: .25, zapR: 70, arcDmg: 26, arcR: 210, orbitR: 100,
    desc: 'Plants up to 4 tesla floor pylons; lightning tethers between them shock and stun anything crossing the grid and zap enemy rounds.' });
  Object.assign(W.arcwelder, { color: '#8fd6d8', desc: 'Arc-cyan lightning chains onward and leaves targets Shocked.' });
  Object.assign(E.storm, { color: '#d8f4f6', desc: 'Rapid Shocking chain lightning plus sky-to-ground plasma bolts that EMP-stun, favouring Shocked targets.' });
  Object.assign(W.razor, { color: '#cfd6dc', desc: 'Carbide discs ricochet between enemies, leaving them Bleeding.' });
  Object.assign(E.ripper, { color: '#e8483a', desc: 'Superheated plasma buzzsaws orbit in expanding spirals, Bleeding and igniting.' });
  Object.assign(E.abszero, { waveCd: 2.4, waveR: 280, desc: 'Flash-freezes targets; every 2.4s a cryo-shatter wave freezes Chilled enemies and shatters frozen ones into ice shrapnel.' });
  Object.assign(W.singularity, { desc: 'Lobs a gravity charge that drags enemies inward (Gravitized: slowed, -10% max HP), then implodes.' });
  Object.assign(E.horizon, { n: 1, dmg: 46, cd: 3.4, pullR: 300, pullT: 3.2, force: 540, tick: .5,
    desc: 'One dominant gravity well. Gravitizes everything in reach, then collapses dealing 100% of the damage it dealt during its lifetime and inflicting Gravitized II.' });
  Object.assign(W.magspike, { color: '#c8e06a', name: 'Coffin Nails',
    desc: 'Variable volleys of 4 warheads: Corrosive Spike (Corroded), HE Frag (blast), Thermite Needle (Scorched), Tungsten Sabot (heavy hit).',
    lvText: ['', '2-warhead volley.', '+Damage, faster.', '3-warhead volley.', '4-warhead volley.', '5-warhead volley, faster.'] });
  E.needle = Object.assign(E.needle, { name: 'Pallbearer', color: '#e8d08a', dmg: 30, cd: 1.6, n: 3, speed: 520, range: 680, siegeDmg: 150, siegeR: 150,
    desc: '3 agile micro-missiles plus 1 massive Siege Warhead whose huge blast splits into 2 secondary seekers.' });
  Object.assign(W.ionbeacon, { name: 'Lightning Rod', life: 2.2, convR: 170,
    desc: 'Calls ion beams around a focal point; they converge inward into a growing plasma burst and detonate in a thermal blast.',
    lvText: ['', '2 converging beams.', '+Damage, faster.', '3 beams.', '+Damage, faster.', '4 beams.'] });
  W.ionbeacon.lv = [null, { dmg: 16, cd: 2.6, n: 2 }, { dmg: 19, cd: 2.4, n: 2 }, { dmg: 22, cd: 2.3, n: 3 }, { dmg: 26, cd: 2.1, n: 3 }, { dmg: 30, cd: 1.9, n: 4 }];
  Object.assign(E.solstice, { conv: 1.6, track: 170, strikeR: 130, strikeT: 0.9, dmg: 110,
    desc: 'Four solar pillars track and converge on one target, then a supernova collapse detonates the focal point and scorches the ground.' });
  Object.assign(E.hellstorm, { desc: '6-missile salvos that burst into Scorching cluster bomblets.' });
  Object.assign(W.repulsor, { name: 'Stand Clear', color: '#f2c14e',
    desc: 'Alternates Pulse A (kinetic burst + knockback) and Pulse B (cryo-static: heavy Chill, strips weak enemy rounds).',
    lvText: ['', 'A/B pulse rhythm.', '+Damage, faster.', '+Radius.', '+Damage, faster.', '+Radius, faster.'] });
  Object.assign(E.nova, { name: 'Aegis Bastion Field', color: '#ffd36b', dmg: 26, auraR: 180, beat: .6, arcs: 8,
    desc: 'Permanent field (slow + deletes weak rounds) beating a 3-step harmonic: kinetic burst, cryo-static pulse, then an overload that arcs lightning across every slowed target.' });
  // Mythic name refresh for reworked evolutions stays id-based; protected pairings unchanged.

  // ---- Operator debuffs, ERA ----
  LL.LIST_CAPS.lasers = 80;
  LL.ERA_SHIELD = 0.15; // Reactive Plating base shield (fraction of max HP), recharges after 4s without damage

  // ---- Supply crates: 2 targeted crates ----
  Object.assign(LL.CRATES, {
    ordnance: { name: 'Ordnance & Blueprint Crate', scrap: 260, scrap10: 2300, keys: 0, weaponChance: 0.8, designs: 4, odds: { common: 20, rare: 45, epic: 28, legendary: 6, mythic: 1 }, pity: false, desc: '80% weapon blueprints and +4 Weapon Designs per pull. Built for weapon progression.' },
    vault: { name: 'Apex Tech Vault', scrap: 1600, scrap10: 14500, keys: 3, keys10: 27, designs: 3, odds: { common: 0, rare: 0, epic: 40, legendary: 45, mythic: 15 }, pity: 'vault', desc: 'Epic+ only. Own pity: Mythic guaranteed within 12 pulls.' }
  });
  LL.PITY_VAULT = 12;

  // ---- Power projection (Deploy readout) ----
  // Expected in-run levels by wave and how they convert into weapon levels / support modules.
  LL.PROJ = { lv0: 3, lvPerWave: 2.6, wShare: 0.6, pShare: 0.35, offPerP: 0.05, hpPerP: 0.04, evoWave: 8, wCap: 25 };
})(window.LL);

// ================= v0.4 — Vector Warfare rebrand, difficulty rename =================
(function (LL) {
  LL.TITLE = 'Vector Warfare';
  // ids unchanged (save compatible): standard/veteran/overdrive/cataclysm -> Medium/Hard/Extreme/Cataclysmic
  Object.assign(LL.DIFFICULTIES.standard, { name: 'Medium' });
  Object.assign(LL.DIFFICULTIES.veteran, { name: 'Hard' });
  Object.assign(LL.DIFFICULTIES.overdrive, { name: 'Extreme' });
  Object.assign(LL.DIFFICULTIES.cataclysm, { name: 'Cataclysmic' });
})(window.LL);

// ================= v1.0 fairness + performance constants =================
(function (LL) {
  LL.VERSION = '1.0';
  LL.HIT_CAP = { standard: 0.25, veteran: 0.3, overdrive: 0.38, cataclysm: 0.45 }; // max share of max HP per hostile hit (after shield)
  LL.FIELD_RECOVERY = { delay: 5, rate: 0.02 }; // 2% max HP/s after 5s without taking damage
  LL.LIST_CAPS.beams = 60;
})(window.LL);

// ================= v1.0 P2 — equipment sets, charms, operator classes, S-Grade weapons =================
(function (LL) {
  LL.MAX_WEAPONS = 6;
  // ---- Named equipment sets (5 pieces: core/plating/thruster/gauntlets/optics). Bonuses kept in the +15–35% band. ----
  LL.SETS = {
    aegis: { name: 'Aegis Bastion', color: '#f2c14e', pieces: { core: 'Bastion Core', plating: 'Bastion Bulwark Plate', thruster: 'Bastion Anchor Jets', gauntlets: 'Bastion Ward-Fists', optics: 'Bastion Watch-Visor' },
      b2: '+20% max shield, start with a 12% shield that recharges; −15% damage taken while shielded',
      b4: 'Shield break or a lethal hit triggers a 2.5s invulnerability barrier + kinetic shockwave (35s cooldown)', mythic: 'A Mythic Aegis piece grants 1 Emergency Revival per run at 50% HP' },
    void: { name: 'Void-Strider Recon', color: '#7d9bd6', pieces: { core: 'Void-Strider Core', plating: 'Void-Strider Shell', thruster: 'Void-Strider Blink Pack', gauntlets: 'Void-Strider Grips', optics: 'Void-Strider Eye' },
      b2: '+22.5% move speed, −15% dash cooldown', b4: 'Dashing drops a gravity-snare pylon: pulls enemies for 3s and makes them take +25% crit damage' },
    thermo: { name: 'Thermobaric Siege', color: '#ff7a2a', pieces: { core: 'Thermobaric Core', plating: 'Thermobaric Blast-Plate', thruster: 'Thermobaric Afterburners', gauntlets: 'Thermobaric Breach-Fists', optics: 'Thermobaric Rangefinder' },
      b2: '+20% explosion radius and burn damage', b4: 'Every 8th crit triggers a cluster-bomb detonation; enemies dying while burning spread Scorched to neighbours' },
    arc: { name: 'Arc-Conduit', color: '#8fd6d8', pieces: { core: 'Conduit Core', plating: 'Conduit Grounding Mail', thruster: 'Conduit Ion Jets', gauntlets: 'Conduit Spark-Gloves', optics: 'Conduit Lattice Lens' },
      b2: '+15% cooldown reduction (cap 60%)', b4: 'Hitting an enemy carrying 2+ different statuses triggers a high-voltage chain surge (1s per-target cooldown)' }
  };
  LL.SET_CHANCE = { common: 0, rare: 0, epic: 0.08, legendary: 0.22, mythic: 0.35 };
  // ---- Talisman / Charm relics (rack: 2 slots, 3rd at Account Lv.10 or after an Ascension) ----
  LL.CHARMS = {
    wartag: { name: "Vanguard's War-Tag", desc: v => '+' + Math.round(22 * v) + '% damage to bosses and elites' },
    capacitor: { name: 'Spare Fuse', desc: v => 'XP shards refund ' + (0.08 * v).toFixed(2) + 's of active-skill cooldown and ' + (0.03 * v).toFixed(2) + 's weapon cooldown' },
    siphon: { name: 'Blood Magnet', desc: v => 'Crits restore ' + (2 * v).toFixed(1) + ' shield (up to 25% max HP)' },
    glacial: { name: 'Cold Shoulder', desc: v => 'Enemy debuffs on you last ' + Math.round(40 * Math.min(1.5, v)) + '% shorter' },
    trauma: { name: 'Field Stitches', desc: v => 'Kills restore ' + (0.4 * v).toFixed(2) + '% max HP' },
    salvager: { name: "Salvager's Coin", desc: v => '+' + Math.round(20 * v) + '% scrap from pickups' }
  };
  LL.CHARM_MUL = { common: 0.6, rare: 0.8, epic: 1, legendary: 1.2, mythic: 1.45 };
  // ---- Operator class identities ----
  Object.assign(LL.OPERATORS.vanguard, { trait: 'Kinetic/crit specialist. Dash-Reload: dashing cuts all weapon cooldowns by 40% and grants +20% crit for 1.5s.' });
  Object.assign(LL.OPERATORS.breacher, { trait: 'Close-quarters juggernaut. Hits within 220px Rupture armor; taking a hit releases a reactive shockwave (6s cd).' });
  Object.assign(LL.OPERATORS.arctech, { trait: 'Drone/pylon engineer. +25% summon & field potency (zap, area, duration) and +10% extra cooldown reduction.' });
  Object.assign(LL.OPERATORS.outrider, { trait: 'High-velocity recon sniper. +50% crit damage; crits on targets beyond 380px deal +25%; +1 free reroll.' });
  // ---- S-Grade weapons (equip-only primaries; never offered in drafts) ----
  Object.assign(LL.WEAPONS, {
    voidcore: { id: 'voidcore', name: 'Void-Core Singularity Launcher', short: 'VCS', sgrade: true, pair: 'containment', evo: 'abyssal', color: '#4f93ea', speed: 460, range: 520,
      desc: 'Fires implosion spheres that drag and crush; standing inside a horizon generates a shield bubble.',
      lv: [null, { dmg: 34, cd: 1.5, n: 1, r: 120 }, { dmg: 40, cd: 1.4, n: 1, r: 130 }, { dmg: 46, cd: 1.3, n: 2, r: 135 }, { dmg: 54, cd: 1.2, n: 2, r: 145 }, { dmg: 64, cd: 1.1, n: 3, r: 155 }],
      lvText: ['', '1 sphere.', '+Damage, faster.', '2 spheres.', '+Damage, faster.', '3 spheres.'] },
    glaive: { id: 'glaive', name: 'Twin-Helix Arc Glaive', short: 'THG', sgrade: true, pair: 'gyro', evo: 'valkyrie', color: '#8fd6d8', speed: 620, range: 520,
      desc: 'Wide crescent plasma waves alternating with reverse slashes behind you. Shocks on hit.',
      lv: [null, { dmg: 30, cd: .8, n: 1 }, { dmg: 35, cd: .75, n: 1 }, { dmg: 40, cd: .7, n: 2 }, { dmg: 46, cd: .65, n: 2 }, { dmg: 54, cd: .6, n: 3 }],
      lvText: ['', 'Crescent + reverse slash.', '+Damage, faster.', 'Twin crescents.', '+Damage, faster.', 'Triple crescents.'] },
    chrono: { id: 'chrono', name: 'Chrono-Rift Splitter', short: 'CRS', sgrade: true, pair: 'optics', evo: 'omega', color: '#a9c1f0', speed: 1900, range: 760,
      desc: 'Alternates piercing kinetic lances (Ruptured) with delayed void-shatter blasts (Gravitized).',
      lv: [null, { dmg: 38, cd: .7, n: 1 }, { dmg: 44, cd: .65, n: 1 }, { dmg: 50, cd: .6, n: 2 }, { dmg: 58, cd: .55, n: 2 }, { dmg: 68, cd: .5, n: 2 }],
      lvText: ['', 'Lance / shatter rhythm.', '+Damage, faster.', 'Twin lances.', '+Damage, faster.', 'Bigger shatters.'] },
    mortar: { id: 'mortar', name: 'Dreadnought Siege Mortar', short: 'DSM', sgrade: true, pair: 'thermite', evo: 'orbital', color: '#ff7a2a', speed: 0, range: 720,
      desc: 'Carpet-bombs napalm shells along the target line; impact zones burn.',
      lv: [null, { dmg: 46, cd: 1.6, n: 3 }, { dmg: 54, cd: 1.5, n: 3 }, { dmg: 60, cd: 1.4, n: 4 }, { dmg: 70, cd: 1.3, n: 4 }, { dmg: 82, cd: 1.2, n: 5 }],
      lvText: ['', '3-shell carpet.', '+Damage, faster.', '4 shells.', '+Damage, faster.', '5 shells.'] }
  });
  Object.assign(LL.EVOLVED, {
    abyssal: { id: 'abyssal', name: 'Abyssal Event Horizon', short: 'AEH', base: 'voidcore', color: '#8cc0ff', desc: 'Two crushing horizons that chain-collapse into each other; shield bubble doubled.', dmg: 90, cd: 1.6, n: 2, r: 210, speed: 460, range: 600 },
    valkyrie: { id: 'valkyrie', name: 'Valkyrie Saw-Array', short: 'VSA', base: 'glaive', color: '#d8f4f6', desc: 'Fans of crescent saws that fly out and boomerang back through the horde.', dmg: 52, cd: .55, n: 3, speed: 640, range: 560 },
    omega: { id: 'omega', name: 'Omega Bifurcation Beam', short: 'OBB', base: 'chrono', color: '#c8d6ff', desc: 'Hitscan rift beam that bifurcates through its first target; every 3rd shot leaves a void shatter.', dmg: 70, cd: .42, n: 1, range: 900, refract: 2, refractR: 420, spread: 0.35 },
    orbital: { id: 'orbital', name: 'Cataclysm Orbital Battery', short: 'COB', base: 'mortar', color: '#ff5a1f', desc: 'Walking orbital barrage: 8 strikes march across the enemy line, each leaving a napalm field.', dmg: 110, cd: 1.6, n: 8, range: 820 }
  });
  LL.SGRADE_CHANCE = { sgrade: 0.15, vault: 0.3 }; // share of Epic+ weapon blueprints from these crates that are S-Grade
  LL.CHARM_CRATE_CHANCE = 0.06;
})(window.LL);

(function (LL) { LL.SLOT_NAME.charm = 'Charm'; })(window.LL);

// ================= v1.0 P3 — legacy weapon buffs, mechanical synergies, new enemy archetypes =================
(function (LL) {
  const W = LL.WEAPONS;
  // punchier legacy weapons (+25–30% damage, extra pellets/drones, tracking tri-bursts, harder chills)
  W.scatter.lv.forEach((l, i) => { if (l) { l.dmg = Math.round(l.dmg * 1.3); l.n += 1; } });
  W.tri.lv.forEach(l => { if (l) l.dmg = Math.round(l.dmg * 1.25); }); W.tri.track = true; W.tri.desc = '3-round piercing bursts that curve onto targets and leave them Shocked.';
  W.cryo.lv.forEach(l => { if (l) { l.dmg = Math.round(l.dmg * 1.3 * 10) / 10; } }); W.cryo.chillMul = 1.5; W.cryo.desc = 'Short-range cryo spray: heavy Chill that freezes faster.';
  W.orbit.lv.forEach(l => { if (l) { l.dmg = Math.round(l.dmg * 1.25); l.n += 1; } });
  Object.assign(LL.SYNERGIES, {
    ricochet: { name: 'Chain Ricochet', desc: 'Projectiles that hit bounce once to a nearby enemy for 60% damage.' },
    execute: { name: 'Volatile Execution', desc: 'Non-boss enemies pushed below 15% HP detonate (small blast).' },
    overflow: { name: 'Kinetic Overflow', desc: 'Every 5th gun round fires oversized: ×2.5 damage, +3 pierce.' },
    catalyzer: { name: 'Synergy Catalyzer', desc: '+25% damage to enemies carrying 2+ different status effects.' }
  });
  Object.assign(LL.ENEMIES, {
    stalker: { name: 'Phase Stalker', role: 'Assassin', hp: 52, spd: 120, r: 15, dmg: 16, xp: 4, color: '#a98a6a', heavy: true, desc: 'Telegraphs a blink to a point behind you, then strikes. Watch for the amber landing ring.' },
    turret: { name: 'Suppression Turret', role: 'Emplacement', hp: 140, spd: 26, r: 22, dmg: 12, xp: 7, color: '#a8a28a', heavy: true, shield: 70, desc: 'Anchors in place behind a directional shield and sweeps plasma fans. Flank it.' },
    brood: { name: 'Brood Carrier', role: 'Carrier', hp: 120, spd: 55, r: 22, dmg: 12, xp: 7, color: '#b4935a', heavy: true, desc: 'Releases fast micro-drones at 50% HP and again on death.' },
    sapper: { name: 'Cryo-Sapper', role: 'Minelayer', hp: 60, spd: 85, r: 16, dmg: 14, xp: 5, color: '#c9ddd2', heavy: true, desc: 'Scatters pulsing frost proximity mines that Chill you.' },
    microdrone: { name: 'Micro-Drone', role: 'Swarmer', hp: 8, spd: 230, r: 7, dmg: 5, xp: 0.5, color: '#d9c08a', desc: 'Fast brood drone.' }
  });
  for (const sc of LL.SECTORS) Object.assign(sc.weights, { stalker: sc.id === 'reactor' ? 1.2 : 0.7, turret: sc.id === 'cryo' ? 1 : 0.6, brood: 0.7, sapper: sc.id === 'cryo' ? 1.4 : 0.5 });
})(window.LL);

// ================= v1.1 P1 — rarity/grade progression, portal XP model, S/SS-Grade arsenal =================
(function (LL) {
  LL.VERSION = '1.1';
  // ---- Rarity (colour + stat multiplier + level cap). Grade (S / SS) is a separate classification layered on top. ----
  LL.PAL.rarity = { common: '#8e96a0', rare: '#4f8fe0', epic: '#9a66dc', legendary: '#dcb653', mythic: '#e2495c' };
  LL.RARITY_MUL = { common: 1, rare: 1.65, epic: 2.75, legendary: 4.6, mythic: 7.8 };
  LL.RARITY_MAXLVL = { common: 10, rare: 20, epic: 35, legendary: 50, mythic: 70 };
  LL.RARITY_PERKS = { common: 'No perks.', rare: '1 minor stat roll.', epic: 'Slot-specific Signature Perk.', legendary: 'Signature Perk + 2nd Tactical Perk.', mythic: 'Signature + Tactical + Awakened Perk (Mythic Uniques carry a named unique power).' };
  // S-Grade: elevated curve on any rarity, exclusive weapon mechanics, own crate/wishlist path.
  // SS-Grade: forged endgame family (Mythic rarity), fixed 12.5× curve, Lv.100, E1–E5 / V1–V5 tracks.
  LL.GRADES = {
    s: { name: 'S-Grade', mulBonus: 1.18, lvlBonus: 10, color: '#d9a227' },
    ss: { name: 'SS-Grade', mul: 12.5, maxLvl: 100, color: '#fff1b8', color2: '#ff4d6d' },
    // v1.7: SSS is a real grade tier (Mythic rarity, SS family: E/V tracks, Lv.100, equip-only). ×1.35 on the SS curve.
    sss: { name: 'SSS-Grade', mul: 12.5 * 1.35, maxLvl: 100, color: '#e8183a', color2: '#7a1f5c' }
  };
  LL.SS_TRACK = { max: 5, solarCost: [4, 6, 9, 13, 18], voidCost: [4, 6, 9, 13, 18] };
  LL.MOVE = 300; // Operator move speed in px/s before bonuses (240 until v2.6.2)
  LL.rank = n => ['0', 'I', 'II', 'III', 'IV', 'V'][n | 0] || String(n); // Divine and Void ranks are shown in Roman numerals, never as E1 or V1 (v2.6.2)
  LL.SS_FORGE = { solar: 14, voidc: 10, scrap: 6000 };
  LL.Grade = {
    // v1.7: of() returns 's' | 'ss' | 'sss' | null. fam() folds SSS into the SS family (tracks, forge, salvage, runtime amp).
    of: it => {
      if (!it) return null;
      if (it.grade === 's' || it.grade === 'ss' || it.grade === 'sss') return it.grade;
      const wd = it.slot === 'weapon' && LL.WEAPONS[it.weapon];
      return wd ? (wd.sss ? 'sss' : wd.ss ? 'ss' : wd.sgrade ? 's' : null) : null;
    },
    fam: it => { const g = LL.Grade.of(it); return g === 'sss' ? 'ss' : g; },
    isSS: it => { const g = LL.Grade.of(it); return g === 'ss' || g === 'sss'; },
    isSSS: it => LL.Grade.of(it) === 'sss',
    mul: it => { const g = LL.Grade.of(it); return g === 'ss' || g === 'sss' ? LL.GRADES[g].mul : LL.RARITY_MUL[it.rarity] * (g === 's' ? LL.GRADES.s.mulBonus : 1); },
    maxLvl: it => { const g = LL.Grade.of(it); return g === 'ss' || g === 'sss' ? LL.GRADES[g].maxLvl : LL.RARITY_MAXLVL[it.rarity] + (g === 's' ? LL.GRADES.s.lvlBonus : 0); }
  };

  // ---- Deployment Portal: organic XP model (enemy counts × shard value, swarm rushes, commander bounties) ----
  // waveXP(w) = (n(w)·shard(w) + swarm(w)) · elite · yield · (1 + growth·(w−1)); levels solved against G.xpNeed.
  // Calibrated so a baseline loadout lands ~40 levels at Wave 6 and ~71 at Wave 11; modifiers are compressed into [lo, hi].
  LL.PORTAL_SIM = { len: 30, ramp: 1.05, shard: 2.2, early: 1.6, swarmBase: 26, swarmPer: 5, swarmXp: 1.5, elite: 1.12, bossShards: 14, yield: 1.276, growth: 0.55, lo: 0.93, hi: 1.12 };

  // ---- Weapon roster refinements (ids unchanged for save compatibility) ----
  const W = LL.WEAPONS, E = LL.EVOLVED;
  W.singularity.retired = true; // retired from drafts (still evolves in old in-progress builds; Codex lists it as retired)
  Object.assign(W.pulse, { desc: 'Magnetic flechettes stack Ruptured. Every 4th volley fires a piercing gauss spike for 240% damage.' });
  Object.assign(W.scatter, { desc: 'Choke-pattern pellet cone: a tight high-velocity core plus a wide serrated spread. Pellets cause Bleeding.' });
  W.magspike.lv.forEach(l => { if (l) l.dmg = Math.round(l.dmg * 1.15); });
  Object.assign(W.magspike, { desc: 'Fanned volleys of 4 warhead types: Corrosive Spike (Corroded), HE Frag (blast), Thermite Needle (Scorched), Tungsten Sabot (heavy hit).' });
  W.repulsor.pulseR = 170; W.repulsor.lv[3].pulseR = 200; W.repulsor.lv[4].pulseR = 215; W.repulsor.lv[5].pulseR = 240;
  Object.assign(E.nova, { auraR: 220 });
  Object.assign(W.razor, { desc: 'Heavy carbide discs ricochet between enemies (Bleeding); on the final bounce they shatter into 3 seeking fragments.' });
  Object.assign(E.ripper, { sawR: 28, r1: 360 });

  // ---- S-Grade primaries (equip-only; enter the in-run draft pool only as your equipped Primary). dmg = weapon ATK. ----
  Object.assign(W.voidcore, { name: 'Blackwell', cls: 'Gravity Mortar', color: '#4f93ea', speed: 520, range: 560,
    desc: 'Lobs a gravity shell every 3.2s: 220% ATK in a 130px blast, then a 165px singularity for 2.8s that drags hostiles and ticks 35% ATK every 0.4s. Standing inside makes you immune to hostile projectiles.',
    lv: [null, { dmg: 40, cd: 3.2, n: 1 }, { dmg: 46, cd: 3.0, n: 1 }, { dmg: 52, cd: 2.9, n: 2 }, { dmg: 60, cd: 2.7, n: 2 }, { dmg: 70, cd: 2.5, n: 2, big: 1.2 }],
    lvText: ['', '1 gravity shell.', '+ATK, faster.', '2 shells.', '+ATK, faster.', '+20% blast and vortex radius.'] });
  Object.assign(E.abyssal, { name: 'Long Drop', color: '#8cc0ff', dmg: 84, cd: 3.0, n: 1, r: 260, speed: 520, range: 620,
    desc: 'A 260px vortex that swallows hostile bullets, banks every point of damage it deals, then collapses into a massive implosion paying the bank back out.' });
  Object.assign(W.glaive, { name: 'Maelstrom', cls: 'Arc-Glaive', color: '#8fd6d8', range: 330,
    desc: 'Sweeps a 330px crescent plasma wave every 1.25s for 220% ATK, alternating with reverse-direction backslashes. Shocks on hit.',
    lv: [null, { dmg: 40, cd: 1.25, n: 1 }, { dmg: 46, cd: 1.18, n: 1 }, { dmg: 52, cd: 1.12, n: 1, span: 1.2 }, { dmg: 60, cd: 1.05, n: 2 }, { dmg: 70, cd: 0.98, n: 2, span: 1.3 }],
    lvText: ['', 'Crescent / backslash rhythm.', '+ATK, faster.', 'Wider arc.', 'Twin blades per sweep.', '+ATK, widest arc.'] });
  Object.assign(E.valkyrie, { name: 'Ninth Wave', color: '#d8f4f6', dmg: 76, cd: 1.0, n: 3, range: 360,
    desc: 'Overlapping 360° shockwave sweeps, 3 orbiting saw blades, and every sweep deflects half of the hostile rounds it crosses.' });
  Object.assign(W.chrono, { name: 'Ballista', cls: 'Split-Rail', color: '#a9c1f0', speed: 2100, range: 780,
    desc: 'Alternates piercing cryo-rails (165% ATK, Chill) and concussive blasts (145% ATK, 105px). Hit one target with both within 1.6s to trigger a 250% ATK detonation.',
    lv: [null, { dmg: 40, cd: 0.95, n: 1 }, { dmg: 46, cd: 0.9, n: 1 }, { dmg: 52, cd: 0.85, n: 2 }, { dmg: 60, cd: 0.8, n: 2 }, { dmg: 70, cd: 0.72, n: 2 }],
    lvText: ['', 'Rail / blast rhythm.', '+ATK, faster.', 'Twin rails.', '+ATK, faster.', '+ATK, faster.'] });
  Object.assign(E.omega, { name: 'Split Decision', color: '#c8d6ff', dmg: 82, cd: 0.8, n: 2, range: 900,
    desc: 'Two hitscan beams converge on one target, priming both rail and blast marks at once. Detonations chain into nearby primed targets and double status potency.' });
  Object.assign(W.mortar, { name: 'Hammerfall', cls: 'Siege Battery', color: '#ff7a2a', range: 760,
    desc: 'Fires an artillery round every 3.8s: 230% ATK in a 170px blast that leaves a burning scorch zone (35% ATK every 0.5s).',
    lv: [null, { dmg: 40, cd: 3.8, n: 1 }, { dmg: 46, cd: 3.6, n: 1 }, { dmg: 52, cd: 3.4, n: 2 }, { dmg: 60, cd: 3.2, n: 2 }, { dmg: 70, cd: 3.0, n: 3 }],
    lvText: ['', '1 artillery round.', '+ATK, faster.', '2 rounds.', '+ATK, faster.', '3 rounds.'] });
  Object.assign(E.orbital, { name: 'Falling Sky', color: '#ff5a1f', dmg: 80, cd: 3.4, n: 7, range: 820,
    desc: 'Staggered orbital barrages: 7 strikes walk a ring around the target, each a 170px blast with an overlapping burn zone.' });
  for (const id of ['voidcore', 'glaive', 'chrono', 'mortar']) W[id].grade = 's';

  // ---- SS-Grade (forged only; Mythic rarity, two upgrade tracks) ----
  Object.assign(W, {
    sovereign: { id: 'sovereign', name: 'Sovereign', cls: 'Divine/Void Dual-Blade', short: 'VX0', sgrade: true, ss: true, grade: 'ss', pair: 'sensor', evo: 'meridian', color: '#fff1b8', color2: '#ff4d6d', speed: 1700, range: 560,
      desc: 'Two independent floating blades. The Divine blade sweeps a wide 260px crescent every 1.1s; the Void blade launches a piercing energy lance every 1.8s.',
      lv: [null, { dmg: 48, cd: 1.1, cd2: 1.8, n: 1 }, { dmg: 55, cd: 1.05, cd2: 1.7, n: 1 }, { dmg: 63, cd: 1.0, cd2: 1.6, n: 2 }, { dmg: 72, cd: 0.95, cd2: 1.5, n: 2 }, { dmg: 84, cd: 0.9, cd2: 1.35, n: 3 }],
      lvText: ['', 'Divine crescent + Void lance.', '+ATK, faster.', '2 Void lances.', '+ATK, faster.', '3 Void lances.'] },
    cataclysm: { id: 'cataclysm', name: 'Captive Star', cls: 'Thermobaric/Arc Siege Core', short: 'VX9', sgrade: true, ss: true, grade: 'ss', pair: 'capacitor', evo: 'zerohour', color: '#ff4d6d', color2: '#fff1b8', speed: 300, range: 640,
      desc: 'Launches a 100px plasma sphere every 4.2s (280% ATK on impact) that chains 75% ATK lightning across 5 enemies in flight, then collapses into a 210px implosion and a 300% ATK blast.',
      lv: [null, { dmg: 48, cd: 4.2, n: 1, chain: 5 }, { dmg: 55, cd: 4.0, n: 1, chain: 5 }, { dmg: 63, cd: 3.8, n: 1, chain: 6 }, { dmg: 72, cd: 3.6, n: 2, chain: 6 }, { dmg: 84, cd: 3.4, n: 2, chain: 7 }],
      lvText: ['', '1 plasma sphere.', '+ATK, faster.', '+1 chain target.', '2 spheres.', '+1 chain, faster.'] }
  });
  Object.assign(E, {
    meridian: { id: 'meridian', name: 'Two Crowns', short: 'ZMC', base: 'sovereign', color: '#fff1b8', color2: '#ff4d6d', dmg: 96, cd: 0.9, cd2: 1.3, n: 3, speed: 1900, range: 640,
      desc: 'Both blades converge on one target; a Divine + Void hit within 1s detonates in a 200px combined blast, and every 3rd cycle carves an X-shaped cross-screen slash.' },
    zerohour: { id: 'zerohour', name: 'Last Daylight', short: 'ZHP', base: 'cataclysm', color: '#ff4d6d', color2: '#fff1b8', dmg: 96, cd: 3.4, n: 2, chain: 8, speed: 320, range: 700,
      desc: 'Twin plasma spheres chain lightning across 8 targets, collapse into 280px implosions and leave a thermobaric fire field.' }
  });
  LL.SS_WEAPONS = ['sovereign', 'cataclysm'];
  LL.S_WEAPONS = ['voidcore', 'glaive', 'chrono', 'mortar'];
  LL.WEAPON_TIER_PERKS.mythic = 'Legendary perks + mini-evolution proc: fires as its evolved form for 2.5s every 9s.';
  LL.LIST_CAPS.sweeps = 24; LL.LIST_CAPS.vortex = 12; LL.LIST_CAPS.arty = 40; LL.LIST_CAPS.spheres = 12; LL.LIST_CAPS.lances = 40;
})(window.LL);

// ================= v1.1 P2 — Operator classes, slot perks, D3-style sets, D4-style Mythic Uniques, S-Grade wishlist =================
(function (LL) {
  // ---- 4 Operator classes (old ids migrate in Save v11: vanguard→vulcan, breacher→bulwark, arctech→spectre, outrider→deadeye) ----
  LL.OPERATORS = {
    deadeye: { id: 'deadeye', name: 'DEADEYE', rig: 'Crit Specialist', color: '#e8d9a8', unlockLv: 1, cost: 0, weapon: null, r: 13,
      desc: '+15% Crit Rate, 2.25× Crit Damage.', trait: 'Crits fire 2 ricocheting tungsten splinters at nearby targets and refund 0.12s of every weapon cooldown.' },
    vulcan: { id: 'vulcan', name: 'VULCAN', rig: 'Pure DPS Specialist', color: '#f2a33a', unlockLv: 1, cost: 0, weapon: null, r: 15,
      desc: '+25% ATK, +20% Fire Rate, +1 projectile on every 4th volley.', trait: 'Every 15 kills triggers a Barrage: 3.5s of +50% fire rate and 1.6× projectile size.' },
    bulwark: { id: 'bulwark', name: 'BULWARK', rig: 'Juggernaut Tank', color: '#c9a24a', unlockLv: 3, cost: 350, weapon: null, r: 18,
      desc: '+55% Max Hull, +25% damage reduction, anchored (immune to slows, ice drift and recoil).', trait: 'Hits taken stack Kinetic Vengeance (+8% ATK each, up to +40%). Dashing emits a 160px shockwave that shreds 30% enemy armor.' },
    spectre: { id: 'spectre', name: 'SPECTRE', rig: 'Glass-Cannon All-Rounder', color: '#b8c4c8', unlockLv: 5, cost: 600, weapon: null, r: 12, xpGain: 0.15,
      desc: 'No bonus Hull. +33% Move Speed, −20% Dash cooldown, +18% damage, +15% XP and Scrap.', trait: 'Continuous Hull regeneration at 3.5% per second; at full Hull it charges a shield up to 25% Max Hull.' }
  };
  LL.OPERATOR_REMAP = { vanguard: 'vulcan', breacher: 'bulwark', arctech: 'spectre', outrider: 'deadeye' };

  // ---- Slot perks: Epic = Signature, Legendary = + Tactical, Mythic = Awakened (Signature ×1.5) or a named Mythic Unique ----
  LL.SLOT_PERKS = {
    core: { sig: { name: 'Shard Accelerant', desc: a => 'XP shards stack +' + (4 * a) + '% fire rate (max +' + (40 * a) + '%); stacks bleed off after 3s without a pickup.' },
      tac: { name: 'Double-Fire', desc: () => 'Every 12s, all weapons cycle twice as fast for 3s.' } },
    plating: { sig: { name: 'Ablative Overflow', desc: a => Math.round(25 * a) + '% of overhealing converts into an ablative shield (up to 30% Max Hull).' },
      tac: { name: 'Emergency Defibrillator', desc: () => 'Once per run, a lethal hit restores 40% Hull with 1.5s of invulnerability.' } },
    thruster: { sig: { name: 'Kill-Streak Drive', desc: a => 'Kills within 2s chain a streak: +' + (3 * a) + '% move speed and +' + (2 * a) + '% fire rate per stack (max 15).' },
      tac: { name: 'Breach Dash', desc: () => 'Dashing through hostiles Ruptures them (3 stacks) and shreds 30% armor for 4s.' } },
    gauntlets: { sig: { name: 'Executioner Clamp', desc: a => 'Hits execute non-boss hostiles below ' + Math.round(12 * a) + '% Hull.' },
      tac: { name: 'Fuel-Air Charge', desc: () => 'Every 10th kill triggers a 240px Fuel-Air Detonation.' } },
    optics: { sig: { name: 'Priority Marker', desc: a => 'Every 2s, auto-marks the toughest hostile in range: +' + Math.round(25 * a) + '% damage taken for 4s.' },
      tac: { name: 'Expanded Brief', desc: () => '+1 card in every level-up draft.' } }
  };
  LL.PERK_SLOTS = Object.keys(LL.SLOT_PERKS);

  // ---- 3 five-piece sets (2-pc / 4-pc). Old sets migrate: thermo→harbinger, void→sable, arc→conduit; aegis pieces become standard parts. ----
  LL.SETS = {
    harbinger: { name: 'Harbinger Siege', color: '#ff7a2a', icon: 'thermo', pieces: { core: 'Harbinger Ordnance Core', plating: 'Harbinger Siege Plate', thruster: 'Harbinger Tread-Jets', gauntlets: 'Harbinger Loader Fists', optics: 'Harbinger Fire-Director' },
      b2: '+22% explosion and damage-over-time damage', b4: 'Every 6th Primary volley launches an autonomous seeker cluster-salvo' },
    sable: { name: 'Sable Recon', color: '#7d9bd6', icon: 'void', pieces: { core: 'Sable Recon Core', plating: 'Sable Weave Plating', thruster: 'Sable Ghost-Step Thrusters', gauntlets: 'Sable Trigger Grips', optics: 'Sable Long-Glass Optic' },
      b2: '+18% Crit Damage, −15% Dash cooldown', b4: 'Dashing resets your Primary cooldown and loads 6 piercing shots that always crit' },
    conduit: { name: 'Conduit Lattice', color: '#8fd6d8', icon: 'arc', pieces: { core: 'Conduit Lattice Core', plating: 'Conduit Grounding Mail', thruster: 'Conduit Ion Jets', gauntlets: 'Conduit Spark-Gloves', optics: 'Conduit Lattice Lens' },
      b2: '+15% cooldown reduction, +20% status potency', b4: 'Applying 2+ distinct statuses to a hostile triggers a 5-target chain-lightning surge' }
  };
  LL.SET_REMAP = { thermo: 'harbinger', void: 'sable', arc: 'conduit' };
  LL.SET_CHANCE = { common: 0, rare: 0, epic: 0.1, legendary: 0.24, mythic: 0.3 };

  // ---- Mythic Uniques: Mythic rarity items with a named unique power (no extra rarity tier) ----
  LL.UNIQUES = {
    apex01: { slot: 'optics', name: 'Command Crest "APEX-01"', desc: '+20% damage reduction, +20% cooldown reduction, and every drafted weapon or module starts 1 level higher.' },
    seraphim: { slot: 'plating', name: 'Seraphim Reactive Plate', desc: 'At full Hull or Shield, every Primary volley also fires a piercing golden arc-bolt. +25% debuff and hazard resistance.' },
    starless: { slot: 'core', name: 'Starless Coil Core', desc: 'Each Primary volley without taking damage stacks +2% weapon damage (×, max +50%) and −1% cooldowns (max −25%). Taking damage resets it.' },
    titan: { slot: 'gauntlets', name: 'Titan-Cleaver Module', desc: '+100% Critical Damage and immunity to Jammed.' }
  };
  LL.UNIQUE_CHANCE = 0.3; // share of Mythic drops in a unique-capable slot that roll as the Unique
  LL.PITY_S = 50; // S-Grade weapon guaranteed within 50 pulls of S-Grade / Vault crates
  LL.SGRADE_CHANCE = { sgrade: 0.12, vault: 0.25 }; // per pull, any rarity (S-Grade is a grade, not a rarity)
  LL.WISHLIST_SHARE = 0.5;
  LL.MODS.era.name = 'Reactive Plating';
  Object.assign(LL.CRATES.sgrade, { desc: 'Military-grade. Epic+ within 10, Mythic within 40, S-Grade weapon within 50 (wishlist applies).' });
  Object.assign(LL.CRATES.vault, { desc: 'Epic+ only. Mythic within 12 pulls; shares the 50-pull S-Grade guarantee.' });
})(window.LL);

// ================= v1.1 grounded naming pass (ids unchanged) =================
(function (LL) {
  LL.EVOLVED.helios.name = 'Seamripper';
  LL.EVOLVED.nova.name = 'Safe Distance';
  LL.ENEMIES.aegis.name = 'Bulkhead Unit';
  LL.ENEMIES.medic.name = 'Tether Medic';
  LL.CHARMS.wartag.name = 'Commander’s Tag';
  LL.NAME_REMAP["Vanguard's War-Tag"] = 'Commander’s Tag';
  // stored set-piece names from retired/renamed v1.0 sets
  LL.SET_NAME_REMAP = {
    'Thermobaric Core': 'Harbinger Ordnance Core', 'Thermobaric Blast-Plate': 'Harbinger Siege Plate', 'Thermobaric Afterburners': 'Harbinger Tread-Jets', 'Thermobaric Breach-Fists': 'Harbinger Loader Fists', 'Thermobaric Rangefinder': 'Harbinger Fire-Director',
    'Void-Strider Core': 'Sable Recon Core', 'Void-Strider Shell': 'Sable Weave Plating', 'Void-Strider Blink Pack': 'Sable Ghost-Step Thrusters', 'Void-Strider Grips': 'Sable Trigger Grips', 'Void-Strider Eye': 'Sable Long-Glass Optic',
    'Conduit Core': 'Conduit Lattice Core', 'Conduit Grounding Mail': 'Conduit Grounding Mail', 'Conduit Ion Jets': 'Conduit Ion Jets', 'Conduit Spark-Gloves': 'Conduit Spark-Gloves', 'Conduit Lattice Lens': 'Conduit Lattice Lens'
  };
})(window.LL);

// ================= v1.2 P1 — handcrafted equipment, slot-locked modifier pools, unified naming =================
(function (LL) {
  LL.VERSION = '1.2';
  const M = LL.MODS;
  // ---- new slot-locked modifiers (Optics had none; Plating/Gauntlets get a baseline option) ----
  Object.assign(M, {
    spall: { name: 'Spall Liner', min: 2, desc: '+8% damage reduction.' },
    hollowpoint: { name: 'Hollow-Point Loader', min: 2, desc: '+30% Crit Damage.' },
    rangelaser: { name: 'Laser Rangefinder', min: 2, desc: '+20% damage to hostiles beyond 380px.' },
    ballistic: { name: 'Ballistic Computer', min: 2, desc: '+15% projectile speed, +12% range.' },
    uplink: { name: 'Command Uplink', min: 3, desc: '+1 free draft reroll per run, +10% XP.' },
    triangulate: { name: 'Fire-Control Triangulation', min: 4, desc: '+8% Crit Chance; +25% damage to the Priority-marked hostile.' }
  });
  // Grav-Anchor Tread no longer spawns a gravity well (only Blackwell makes singularities)
  Object.assign(M.voidtread, { name: 'Seismic Anchor Tread', desc: 'Dashing slams a 130px seismic stake blast that Ruptures hostiles (2 stacks).' });
  // ---- slot-locked pools: standard (non-named) gear rolls ONLY from its own slot's pool ----
  LL.SLOT_MODS = {
    core: ['overclock', 'redline', 'overcharge', 'siphon', 'static'],            // power / cooldown / overcharge
    plating: ['spall', 'scavenger', 'era', 'phoenix'],                           // hull / shield / mitigation
    thruster: ['smelter', 'afterburner', 'breach', 'voidtread'],                 // mobility / tempo
    gauntlets: ['executioner', 'hollowpoint', 'swarm', 'detonator'],             // crit / execution / ordnance
    optics: ['rangelaser', 'ballistic', 'uplink', 'triangulate'],                // targeting / range / draft
    weapon: ['overclock', 'redline', 'swarm', 'static', 'detonator']             // fire-control behaviour
  };
  // ---- grounded set names (ids unchanged for saves) ----
  Object.assign(LL.SETS.harbinger, { name: 'Brimstone', pieces: { core: 'Brimstone Furnace', plating: 'Brimstone Blast Plate', thruster: 'Brimstone Tread Jets', gauntlets: 'Brimstone Loader Fists', optics: 'Brimstone Spotter' },
    src: 'Sector Operations drops (3× set weight), plus any Epic+ crate or drop', mode: ['sector'],
    kit: { core: ['overclock', 'redline', 'overcharge'], plating: ['spall', 'era', 'phoenix'], thruster: ['smelter', 'breach', 'afterburner'], gauntlets: ['detonator', 'swarm', 'executioner'], optics: ['rangelaser', 'ballistic', 'triangulate'] } });
  Object.assign(LL.SETS.sable, { name: 'Sable', pieces: { core: 'Sable Heart', plating: 'Sable Weave', thruster: 'Sable Ghost Steps', gauntlets: 'Sable Trigger Grips', optics: 'Sable Long Glass' },
    src: 'Swarm Mode and Dungeon Expedition drops (3× set weight), plus any Epic+ crate or drop', mode: ['swarm', 'dungeon'],
    kit: { core: ['siphon', 'overclock', 'redline'], plating: ['spall', 'scavenger', 'phoenix'], thruster: ['afterburner', 'breach', 'voidtread'], gauntlets: ['hollowpoint', 'executioner', 'swarm'], optics: ['triangulate', 'rangelaser', 'uplink'] } });
  Object.assign(LL.SETS.conduit, { name: 'Live Wire', pieces: { core: 'Live Wire Capacitor', plating: 'Live Wire Grounding Mail', thruster: 'Live Wire Ion Jets', gauntlets: 'Live Wire Spark Gloves', optics: 'Live Wire Lens' },
    src: 'Boss Raid rewards (3× set weight), plus any Epic+ crate or drop', mode: ['raid'],
    kit: { core: ['static', 'overcharge', 'siphon'], plating: ['era', 'spall', 'scavenger'], thruster: ['breach', 'voidtread', 'afterburner'], gauntlets: ['executioner', 'hollowpoint', 'detonator'], optics: ['ballistic', 'uplink', 'triangulate'] } });
  // ---- Mythic Uniques: grounded designations, handcrafted kits, superior stat floor (+15–25% over standard Mythics) ----
  Object.assign(LL.UNIQUES.apex01, { name: 'Commander’s Eye', kit: ['uplink', 'triangulate', 'ballistic'] });
  Object.assign(LL.UNIQUES.seraphim, { name: 'Gilded Cage', kit: ['era', 'phoenix', 'spall'] });
  Object.assign(LL.UNIQUES.starless, { name: 'Blackline', kit: ['overclock', 'siphon', 'static'] });
  Object.assign(LL.UNIQUES.titan, { name: 'Butcher’s Grip', kit: ['hollowpoint', 'executioner', 'detonator'] });
  LL.UNIQUE_STAT = { lo: 0.15, hi: 0.25, qFloor: 0.55 };
  // ---- named standard Mythics carry a fixed handcrafted kit too ----
  LL.MYTHIC_KITS = {
    'Breeder Core': ['overcharge', 'siphon', 'static'], 'Sealed Pile': ['redline', 'overclock', 'overcharge'], 'Holloway Coldstart': ['overclock', 'static', 'siphon'],
    'Bulkhead Monoplate': ['spall', 'era', 'scavenger'], 'Quarry-Grade Slab Armor': ['spall', 'phoenix', 'era'], 'Mercer Spall Wall': ['spall', 'scavenger', 'phoenix'],
    'Long-Haul Drive Pack': ['afterburner', 'breach', 'smelter'], 'Vector Rig': ['breach', 'voidtread', 'afterburner'], 'Teague Kickstage': ['breach', 'smelter', 'voidtread'],
    'Brask Hydraulic Grips': ['executioner', 'hollowpoint', 'detonator'], 'Ram-Set Bracers': ['detonator', 'swarm', 'executioner'],
    'Dunmore Fire-Control Visor': ['triangulate', 'ballistic', 'rangelaser'], 'Orrin Range-Lock Optic': ['rangelaser', 'ballistic', 'uplink']
  };
  // ---- unified weapon roster: stored blueprint names always resync to LL.WEAPONS[id].name in sanitize() ----
  // what each standard weapon is, shown under its name (v2.6.2: names no longer spell it out)
  for (const [id, cls] of Object.entries({ pulse: 'Gauss Carbine', scatter: 'Breaching Shotgun', tri: 'Burst Rifle', orbit: 'Orbiting Drones', singularity: 'Gravity Launcher', arcwelder: 'Arc Projector', razor: 'Disc Launcher', cryo: 'Coolant Sprayer', magspike: 'Warhead Launcher', ionbeacon: 'Orbital Rod Marker', seeker: 'Homing Missiles', repulsor: 'Shockwave Emitter', glaive: 'Arc Glaive', chrono: 'Split Rail', sovereign: 'Twin Blades', cataclysm: 'Plasma Sphere Launcher' })) LL.WEAPONS[id].cls = cls;
  LL.WEAPON_NAME_REMAP = { 'Twin-Helix Arc Glaive': 'Maelstrom', 'Void-Core Singularity Launcher': 'Blackwell', 'Chrono-Rift Splitter': 'Ballista', 'Dreadnought Siege Mortar': 'Hammerfall' };
  LL.WEAPON_ID_REMAP = { singularity: 'repulsor' }; // retired gravity-well launcher: old blueprints become Stand Clear (same Containment pairing)
  Object.assign(LL.WEAPONS.cataclysm, { desc: 'Launches a 100px plasma sphere every 4.2s (280% ATK on impact) that chains 75% ATK lightning across 5 enemies in flight, then detonates in a 210px thermobaric collapse for 300% ATK.' });
  Object.assign(LL.EVOLVED.zerohour, { desc: 'Twin plasma spheres chain lightning across 8 targets, detonate in 280px thermobaric collapses and leave a fire field.' });
  LL.RARITY_TAG = { common: 'COMMON', rare: 'RARE', epic: 'EPIC', legendary: 'LEGENDARY', mythic: 'MYTHIC' };
  LL.STARTER_GRANT = { scrap: 2500, keys: 5 };
  // v1.2 P3: stronger set bonuses so a 2-pc / 4-pc set beats mismatched Mythics
  Object.assign(LL.SETS.harbinger, { b2: '+40% explosion and damage-over-time damage, +15% area', b4: 'Every 4th Primary volley launches an 8-seeker cluster salvo' });
  Object.assign(LL.SETS.sable, { b2: '+40% Crit Damage, +8% Crit Chance, −25% Dash cooldown', b4: 'Dashing resets every weapon cooldown, loads 8 piercing shots that always crit, and grants +30% damage for 3s' });
  Object.assign(LL.SETS.conduit, { b2: '+20% cooldown reduction, +35% status potency, +15% damage to hostiles carrying a status', b4: 'Hitting a hostile carrying any status triggers a 7-target chain-lightning surge (0.6s per-target cooldown)' });
})(window.LL);

// VECTOR WARFARE v2.0.1 — save persistence through LL.Platform.storage (schema 20; v13 was never used, v1.3 shipped on v12) + JSON export/import (vector-warfare-save.json)
(function (LL) {
  const KEY = 'vectorwarfare.save.v20', LEGACY_KEYS = ['vectorwarfare.save.v19', 'vectorwarfare.save.v18', 'vectorwarfare.save.v17', 'vectorwarfare.save.v16', 'vectorwarfare.save.v15', 'vectorwarfare.save.v14', 'vectorwarfare.save.v12', 'vectorwarfare.save.v11', 'lastlight.save.v3']; // v1.4: new key; older keys are read once and left untouched as backups
  const LV = {
    CAP: 100, PER: 2, PG: 3, EVERY: 5, // Perk Points per level and per Paragon level; every 5th Paragon level pays 1 Reset Core and 1 Solaris
    need: l => Math.round(120 * Math.pow(l, 1.35)), pgNeed: p => Math.round(75000 * Math.pow(1 + p * 0.12, 1.6)),
    points: a => a.level * LV.PER + (a.pg || 0) * LV.PG
  };
  const U = LL.U;

  const defaults = () => ({
    v: 20,
    grants: { v12: false, v12Seen: false, v14tree: false, v14Seen: true },
    techparts: { inv: [], sockets: {}, seq: 0 },
    account: { level: 1, xp: 0, scrap: 60, keys: 2, designs: 0, solar: 0, voidc: 0, solaris: 0 }, // v1.6: 'solar' is shown as Divine Cores; Solaris from the Celestial Forge
    armory: { weapon: 'pulse', operator: 'baseline', equipped: { weapon: null, core: null, plating: null, thruster: null, gauntlets: null, optics: null, secondary: null, ultimate: null }, charms: [] },
    crates: { pityEpic: 0, pityMythic: 0, pityVault: 0, pityS: 0, opened: 0, wishlist: null, setTarget: null },
    progress: { sector: 'foundry', sectors: {}, cleared: {}, bestPower: 0, swarms: 0, raid: { cleared: {}, best: {} }, swarmBest: 0, dungeon: { cleared: {}, best: 0 } },
    skills: {},
    unlocks: { operators: ['baseline'] },
    inventory: [],
    settings: {
      aimMode: 'auto', volume: 0.7, volSfx: 1, volUi: 1, volMusic: 0.5, atmos: true, muted: false, fullscreen: false, clarity: false, shake: 1, difficulty: 'standard', damageNumbers: true,
      gpuFx: true, dynRes: true, volAmb: 0.6, volMenu: 0.5, score: 'auto', vfx: 1, gameSpeed: 1, endless: false, mode: 'sector', raidTier: 0, portalWave: 1, autoPickMaxed: true, autoDraftPortal: true, renderScale: 1, resMode: 'native', nativeCap: true, resW: 1920, resH: 1080, uiScale: 1, autoDraft: false, autoSmart: true, autoPri: ['evo', 'wup', 'pair', 'wnew', 'syn', 'misc'], autoOff: {}, prefW: null, prefP: null, glowQ: 'high', dmgNums: 'on', showFps: false, depth: 1, pacts: { brittle: false, overclock: false, scarcity: false },
      autoSalvage: {
        enabled: false,
        rarities: { common: true, rare: true, epic: false, legendary: false, mythic: false },
        keepMods: [], keepNames: '', keepRollAbove: 0
      }
    },
    ascension: { cores: 0, count: 0, nodes: {} },
    stats: { runs: 0, bestWave: 0, kills: 0, extractions: 0, bossKills: 0, raids: 0, raidWins: 0 }
  });

  function validItem(it) {
    return it && typeof it.id === 'string' && (LL.GEAR_SLOTS.includes(it.slot) || (it.slot === 'charm' && LL.CHARMS && LL.CHARMS[it.charm]) || (it.slot === 'ultimate' && LL.ULTIMATES && LL.ULTIMATES[it.ult])) && LL.RARITIES.includes(it.rarity) && Array.isArray(it.stats) && (it.slot !== 'weapon' || !!LL.WEAPONS[it.weapon]);
  }

  function sanitize(raw) {
    const d = U.deepMerge(defaults(), raw && typeof raw === 'object' ? raw : {});
    const fromV = +d.v || 3;
    d.v = 20; // v2.0: schema 20 (settings.autoEquip / tips / motion, tier list d.tl, atlas tree d.atlas, artifact rack arts.eq2, progress.frontBest; LL.V20.sanitize)
    // v1.9: locked gear (it.lk), artifacts (d.arts), Terminus E/V tracks, boss rush / raid timer settings, build stats (LL.V19.sanitize)
    // v1.8: Extinction difficulty, endless toggle, 5× speed, ultimate slot, Overdrive Tech-Mods, auto-fuse settings (LL.V18.sanitize)
    // v1.7: SSS grade tier, twin fusion (it.fz / it.fzx), Tech-Part auto-fit, tree rework (one-time refund grants.v17tree)
    // v1.5: SS gear (it.ssg), Field Calibrations (it.cal), set targeting (crates.setTarget) · v3–v12 saves migrate via deepMerge defaults + the versioned blocks below (v13 skipped)
    if (!Array.isArray(d.inventory)) d.inventory = [];
    d.inventory = d.inventory.filter(validItem).map(it => Object.assign({ lvl: 0, mods: [], roll: 50, name: 'Salvaged Part' }, it, { mods: (it.mods || []).filter(m => LL.MODS[m]) }));
    // v5: stats must belong to the item's slot pool (v4 Cores had Crit -> becomes Cooldown Reduction); level capped by rarity
    for (const it of d.inventory) {
      if (it.slot === 'ultimate') { LL.A18.sanitizeUlt(it); continue; } // v1.8 Ultimate modules
      if (it.slot === 'charm') { it.stats = []; it.lvl = 0; it.name = LL.CHARMS[it.charm].name; continue; } // v9 charms carry no slot stats
      // v12: retired gravity-well launcher blueprints convert; weapon names always resync to the unified roster (Armory = Codex = HUD)
      if (it.slot === 'weapon' && LL.WEAPON_ID_REMAP[it.weapon]) it.weapon = LL.WEAPON_ID_REMAP[it.weapon];
      if (it.slot === 'weapon') it.name = LL.WEAPONS[it.weapon].name;
      // v11: sets rebuilt (thermo→harbinger, void→sable, arc→conduit; Aegis pieces become standard parts); uniques must be Mythic + matching slot
      if (it.set && LL.SET_REMAP[it.set]) it.set = LL.SET_REMAP[it.set];
      if (it.set && !LL.SETS[it.set]) { delete it.set; if (LL.SLOT_NOUN[it.slot]) it.name = LL.MAKERS[(it.id || '').length % LL.MAKERS.length] + ' ' + LL.SLOT_NOUN[it.slot][0]; }
      if (it.set && LL.SETS[it.set].pieces[it.slot]) it.name = LL.SETS[it.set].pieces[it.slot];
      if (it.unique && !(LL.UNIQUES[it.unique] && LL.UNIQUES[it.unique].slot === it.slot && it.rarity === 'mythic')) delete it.unique;
      if (it.unique) { delete it.set; it.name = LL.UNIQUES[it.unique].name; }
      if (it.ssg && LL.SS_GEAR[it.ssg]) it.name = LL.SS_GEAR[it.ssg].name;
      it.stats = it.stats.filter(st => st && typeof st.k === 'string').map(st => ({ k: it.slot === 'core' && st.k === 'crit' ? 'cdr' : st.k, q: U.clamp(+st.q || 0, 0, 1) }))
        .filter(st => LL.GEAR_STATS[it.slot].some(g => g[0] === st.k));
      if (!it.stats.length) it.stats = [{ k: LL.GEAR_STATS[it.slot][0][0], q: 0.5 }];
      // v11: Equipment Grade is separate from Rarity. S-Grade = S weapon blueprints (any rarity); SS-Grade = forged, always Mythic, E/V tracks.
      const wd = it.slot === 'weapon' && LL.WEAPONS[it.weapon];
      if (wd && wd.ss) { it.grade = wd.sss ? 'sss' : 'ss'; it.rarity = 'mythic'; const ev = it.ev && typeof it.ev === 'object' ? it.ev : {}; it.ev = { e: U.clamp(Math.floor(+ev.e || 0), 0, 5), v: U.clamp(Math.floor(+ev.v || 0), 0, 5) }; }
      else if (wd && wd.sgrade) { it.grade = 's'; delete it.ev; }
      else if (!(LL.V15 && LL.V15.sanitizeItem(it))) { delete it.grade; delete it.ev; } // v1.5: SS-Grade equipment keeps its grade + tracks
      it.lvl = U.clamp(Math.floor(+it.lvl || 0), 0, LL.Grade.maxLvl(it));
    }
    // v5: weapon blueprints. Old saves get a Common blueprint of their previously chosen weapon; everyone keeps a Common Pulse Rifle.
    if (!d.inventory.some(i => i.slot === 'weapon')) {
      const want = fromV < 5 && LL.WEAPONS[raw && raw.armory && raw.armory.weapon] ? raw.armory.weapon : 'pulse';
      for (const wid of new Set(['pulse', want])) { const it = LL.Gear.makeWeapon('common', wid); d.inventory.unshift(it); if (wid === want) d.armory.equipped.weapon = it.id; }
    }
    const ids = new Set(d.inventory.map(i => i.id));
    for (const s of LL.GEAR_SLOTS) if (d.armory.equipped[s] && !ids.has(d.armory.equipped[s])) d.armory.equipped[s] = null;
    if (!LL.WEAPONS[d.armory.weapon]) d.armory.weapon = 'pulse';
    for (const sl of LL.GEAR_SLOTS) { const it = d.inventory.find(i => i.id === d.armory.equipped[sl]); if (it && it.slot !== sl) d.armory.equipped[sl] = null; }
    if (!d.armory.equipped.weapon) d.armory.equipped.weapon = d.inventory.find(i => i.slot === 'weapon').id;
    d.account.keys = Math.max(0, Math.floor(+d.account.keys || 0)); d.account.designs = Math.max(0, Math.floor(+d.account.designs || 0));
    for (const k of ['pityEpic', 'pityMythic', 'pityVault', 'pityS', 'opened']) d.crates[k] = Math.max(0, Math.floor(+d.crates[k] || 0));
    if (!LL.S_WEAPONS.includes(d.crates.wishlist)) d.crates.wishlist = null;
    for (const k of ['solar', 'voidc']) d.account[k] = Math.max(0, Math.floor(+d.account[k] || 0));
    if (!LL.SECTORS.some(x => x.id === d.progress.sector)) d.progress.sector = 'foundry';
    if (typeof d.progress.sectors !== 'object' || !d.progress.sectors) d.progress.sectors = {};
    if (typeof d.progress.cleared !== 'object' || !d.progress.cleared) d.progress.cleared = {};
    // v11: classes rebuilt — old ids map onto the new archetypes
    if (LL.OPERATOR_REMAP[d.armory.operator]) d.armory.operator = LL.OPERATOR_REMAP[d.armory.operator];
    if (!LL.OPERATORS[d.armory.operator]) d.armory.operator = 'deadeye';
    if (!LL.DIFFICULTIES[d.settings.difficulty]) d.settings.difficulty = 'standard';
    d.settings.damageNumbers = d.settings.damageNumbers !== false;
    // v10: render scale (25–400% in 25% steps), glow quality, damage-number mode, FPS counter
    d.settings.renderScale = U.clamp(Math.round((+d.settings.renderScale || 1) * 4) / 4, 0.25, 4);
    if (!['low', 'medium', 'high'].includes(d.settings.glowQ)) d.settings.glowQ = 'high';
    if (!['on', 'crits', 'off'].includes(d.settings.dmgNums)) d.settings.dmgNums = d.settings.damageNumbers ? 'on' : 'off';
    if (d.settings.damageNumbers === false && d.settings.dmgNums === 'on') d.settings.dmgNums = 'off'; // pre-v10 'off' toggle survives the default fill
    d.settings.damageNumbers = d.settings.dmgNums !== 'off'; d.settings.showFps = d.settings.showFps === true;
    if (!d.unlocks || !Array.isArray(d.unlocks.operators)) d.unlocks = { operators: [] };
    d.unlocks.operators = [...new Set(d.unlocks.operators.map(o => LL.OPERATOR_REMAP[o] || o))].filter(o => LL.OPERATORS[o]);
    if (LL.OPS33) LL.OPS33.sanitize(d, raw); // v3.0.0: Operators open by level; saves from before keep the ones they had
    if (LL.Tree) LL.Tree.raw = d.skills; // v1.4: lets the v14 migration tell whether the old tree had points to refund
    const sk = {}; let spent = 0;
    if (d.skills && typeof d.skills === 'object') for (const n of LL.SKILLS) { const r = U.clamp(Math.floor(+d.skills[n.id] || 0), 0, n.max); if (r) { sk[n.id] = r; spent += r; } }
    d.skills = sk;
    if (!['auto', 'autofire', 'manual'].includes(d.settings.aimMode)) d.settings.aimMode = 'auto';
    const as = d.settings.autoSalvage;
    if (!Array.isArray(as.keepMods)) as.keepMods = [];
    as.keepMods = as.keepMods.filter(m => LL.MODS[m]);
    if (typeof as.keepNames !== 'string') as.keepNames = '';
    as.keepRollAbove = U.clamp(+as.keepRollAbove || 0, 0, 100);
    d.account.level = Math.max(1, Math.floor(+d.account.level || 1));
    d.account.xp = Math.max(0, +d.account.xp || 0);
    d.account.pg = Math.max(0, Math.floor(+d.account.pg || 0));
    if (d.account.level > LV.CAP) { // v2.7.0: levels past 100 are Paragon levels now, with the Reset Cores they would have paid
      const up = d.account.level - LV.CAP; d.account.pg += up; d.account.level = LV.CAP; d.account.xp = 0; if (d.ascension && typeof d.ascension === 'object') d.ascension.cores = (+d.ascension.cores || 0) + Math.floor(up / LV.EVERY);
    }
    d.account.scrap = Math.max(0, Math.floor(+d.account.scrap || 0));
    if (spent > LV.points(d.account)) d.skills = {}; // corrupted/over-spent tree -> full refund
    d.settings.volume = U.clamp(+d.settings.volume, 0, 1);
    d.settings.shake = U.clamp(+d.settings.shake, 0, 1);
    // v6: VFX intensity, game speed, mode/raid/portal selections, raid progress, grounded name remap
    for (const k of ['gpuFx', 'dynRes']) d.settings[k] = d.settings[k] !== false; // v2.7.0
    { const v = d.settings.volAmb; d.settings.volAmb = typeof v === 'number' && Number.isFinite(v) ? U.clamp(v, 0, 1) : 0.6;
      const old = raw && raw.settings, m = old && old.volMenu === undefined ? +old.volMusic : d.settings.volMenu; d.settings.volMenu = typeof m === 'number' && Number.isFinite(m) ? U.clamp(m, 0, 1) : 0.5; // an older save starts at its music volume
      if (!['auto', 'march', 'siege', 'choir', 'pulse'].includes(d.settings.score)) d.settings.score = 'auto'; }
    for (const k of ['volSfx', 'volUi']) { const v = +d.settings[k]; d.settings[k] = Number.isFinite(v) ? U.clamp(v, 0, 1) : 1; } // v2.0.6 volume buses
    d.settings.clarity = d.settings.clarity === true;
    d.settings.fullscreen = d.settings.fullscreen === true; // v2.0.7 desktop app only
    d.settings.vfx = U.clamp(+d.settings.vfx || 1, 0.25, 1);
    d.settings.gameSpeed = [1, 2, 3, 4, 5].includes(+d.settings.gameSpeed) ? +d.settings.gameSpeed : 1;
    if (!['sector', 'raid', 'swarm', 'dungeon', 'rush'].includes(d.settings.mode)) d.settings.mode = 'sector';
    // v8: Dungeon Expedition progress + depth selection (depth n unlocks after clearing n-1)
    if (!d.progress.dungeon || typeof d.progress.dungeon !== 'object') d.progress.dungeon = { cleared: {}, best: 0 };
    if (!d.progress.dungeon.cleared || typeof d.progress.dungeon.cleared !== 'object') d.progress.dungeon.cleared = {};
    // v9: charm rack — only owned charm items, no duplicates, max 3
    if (!Array.isArray(d.armory.charms)) d.armory.charms = [];
    d.armory.charms = [...new Set(d.armory.charms)].filter(id => d.inventory.some(i => i.id === id && i.slot === 'charm')).slice(0, 3);
    if (!d.ascension || typeof d.ascension !== 'object') d.ascension = { cores: 0, count: 0, nodes: {} };
    d.ascension.cores = Math.max(0, Math.floor(+d.ascension.cores || 0)); d.ascension.count = Math.max(0, Math.floor(+d.ascension.count || 0));
    if (!d.ascension.nodes || typeof d.ascension.nodes !== 'object') d.ascension.nodes = {};
    for (const k of Object.keys(d.ascension.nodes)) if (!LL.Ascend.NODES[k]) delete d.ascension.nodes[k]; else d.ascension.nodes[k] = Math.max(0, Math.min(LL.Ascend.NODES[k].max, Math.floor(+d.ascension.nodes[k] || 0)));
    if (Object.entries(d.ascension.nodes).reduce((a, [k, b]) => a + b * (LL.Ascend.cost ? LL.Ascend.cost(k) : 1), 0) > d.ascension.cores) d.ascension.nodes = {}; // over-spent -> refund (v1.7: cost-weighted, the capstone costs 3)
    d.progress.dungeon.best = Math.max(0, Math.floor(+d.progress.dungeon.best || 0)); // infinite floors
    d.settings.depth = U.clamp(Math.floor(+d.settings.depth || 1), 1, 5);
    if (d.settings.depth > 1 && !d.progress.dungeon.cleared[d.settings.depth - 1]) d.settings.depth = 1;
    for (const k of ['brittle', 'overclock', 'scarcity']) d.settings.pacts[k] = d.settings.pacts[k] === true;
    // v7: draft QoL toggles, swarm-mode record
    d.settings.autoPickMaxed = d.settings.autoPickMaxed !== false; d.settings.autoDraftPortal = d.settings.autoDraftPortal !== false;
    d.progress.swarmBest = Math.max(0, Math.floor(+d.progress.swarmBest || 0));
    d.settings.raidTier = U.clamp(Math.floor(+d.settings.raidTier || 0), 0, LL.RAID_TIERS.length - 1);
    d.settings.portalWave = LL.PORTAL_WAVES.includes(+d.settings.portalWave) ? +d.settings.portalWave : 1;
    if (!d.progress.raid || typeof d.progress.raid !== 'object') d.progress.raid = { cleared: {}, best: {} };
    for (const k of ['cleared', 'best']) if (!d.progress.raid[k] || typeof d.progress.raid[k] !== 'object') d.progress.raid[k] = {};
    d.progress.bestPower = Math.max(0, +d.progress.bestPower || 0);
    for (const it of d.inventory) {
      if (LL.NAME_REMAP[it.name]) it.name = LL.NAME_REMAP[it.name];
      for (const [a, b] of Object.entries(LL.NAME_PART_REMAP)) if (it.name.includes(a)) it.name = it.name.replace(a, b);
    }
    // v12: decoupled Base Resolution / Render Scale / UI Scale; universal auto-draft priorities
    const st = d.settings;
    if (!['native', 'snap', 'custom'].includes(st.resMode)) st.resMode = 'native';
    st.resW = U.clamp(Math.round(+st.resW || 1920), 640, 7680); st.resH = U.clamp(Math.round(+st.resH || 1080), 360, 4320);
    st.nativeCap = st.nativeCap !== false; // v1.3: 1080p native buffer cap (on unless the player turned it off)
    st.uiScale = U.clamp(Math.round((+st.uiScale || 1) * 20) / 20, 0.75, 1.5);
    st.autoDraft = st.autoDraft === true; st.autoSmart = st.autoSmart !== false;
    const RULES = ['evo', 'wup', 'pair', 'wnew', 'syn', 'misc'];
    st.autoPri = Array.isArray(st.autoPri) ? [...new Set(st.autoPri.filter(r => RULES.includes(r)))] : [];
    for (const r of RULES) if (!st.autoPri.includes(r)) st.autoPri.push(r);
    const off = {}; if (st.autoOff && typeof st.autoOff === 'object') for (const r of RULES) if (st.autoOff[r] === true) off[r] = true; st.autoOff = off;
    if (!(LL.WEAPONS[st.prefW] && !LL.WEAPONS[st.prefW].sgrade && !LL.WEAPONS[st.prefW].retired)) st.prefW = null;
    if (!LL.PASSIVES[st.prefP]) st.prefP = null;
    // v12: handcrafted named gear (fixed kits, Unique stat floor) + slot-locked modifier pools for standard gear. Idempotent.
    for (const it of d.inventory) if (it.slot !== 'charm' && it.slot !== 'ultimate') { LL.Gear.handcraft(it, false); it.roll = LL.Gear.rollOf(it); }
    // v12: one-time Starter Supply Grant so the roulette crates can be tested immediately
    if (!d.grants || typeof d.grants !== 'object') d.grants = { v12: false, v12Seen: false };
    if (d.grants.v12 !== true) { d.grants.v12 = true; d.grants.v12Seen = false; d.account.scrap += LL.STARTER_GRANT.scrap; d.account.keys += LL.STARTER_GRANT.keys; }
    d.grants.v12Seen = d.grants.v12Seen === true;
    // v14: Tech-Part inventory + weapon-class sockets
    if (LL.TechParts) LL.TechParts.sanitize(d);
    if (LL.Tree) LL.Tree.migrate(d);
    if (LL.V15) LL.V15.sanitize(d); // v1.5: calibrations + set target
    if (LL.V16) LL.V16.sanitize(d); // v1.6: Solaris, Tech-Mod crate pity
    if (LL.V17) LL.V17.sanitize(d); // v1.7: twin fusion, auto-fit setting, tree refund, field crate removal
    if (LL.V18) LL.V18.sanitize(d);
    if (LL.A18) LL.A18.sanitize(d); // v1.8 Tier 3: secondary / ultimate slots, Overdrive designs, auto-fuse, sort
    if (LL.T18) LL.T18.sanitize(d); // v1.8 Tier 4: Command Ranks (account.cmd)
    if (LL.V19) LL.V19.sanitize(d); // v1.9: locks, artifacts, Terminus tracks, new modes
    if (LL.M19) LL.M19.sanitize(d); // v1.9 Tier 4: Boss Rush best
    if (LL.B19) LL.B19.sanitize(d); // v1.9 Tier 3: artifacts, Operator Specializations, Slot Mastery, build presets
    if (LL.V20) LL.V20.sanitize(d); // v2.0: auto-equip, tips, tier list, SS Talismans, front best
    if (LL.T20) LL.T20.sanitize(d); // v2.0.3: Foundry Atlas + Reactor Core trees
    if (LL.A20) LL.A20.sanitize(d); // v2.0.2: artifact rack
    if (LL.F22) LL.F22.sanitize(d); // v2.2.0: objective and squad totals, music volume, battlefield detail
    if (LL.Q23) LL.Q23.sanitize(d); // v2.3.0: Marked Commanders
    if (LL.Input) LL.Input.sanitize(d); // v2.4.0: key bindings, controller settings
    if (LL.K24) LL.K24.sanitize(d); // v2.4.0: suspended run, Weekly Operation
    if (LL.C25) LL.C25.sanitize(d); // v2.5.0: talents, Deployment Terms, Draft Favor
    if (LL.L21) LL.L21.sanitize(d); // v2.1.0: contracts, milestones, run history, Proving Ground results
    // a difficulty that is no longer unlocked (stricter gates, imported save) falls back to the highest unlocked tier
    const gateOk = k => { const g = LL.DIFF_GATES[k]; return !g || !!d.progress.cleared[g.clear] || d.progress.bestPower >= g.power; };
    if (!gateOk(d.settings.difficulty)) d.settings.difficulty = Object.keys(LL.DIFFICULTIES).filter(gateOk).pop() || 'standard';
    if (d.settings.raidTier > 0 && !d.progress.raid.cleared[d.settings.raidTier - 1]) d.settings.raidTier = 0;
    return d;
  }

  // v2.7.0 test mode (ui/test28.js): while `main` holds the real save, everything is read from and written to a second slot
  const TEST_KEY = 'vectorwarfare.test.v20'; let main = null;
  const Save = LL.Save = {
    data: null,
    // v2.0.1: storage goes through LL.Platform.storage (localStorage in the browser). load() is synchronous when the backend
    // offers getSync; loadAsync() works with any backend and is what main.js waits on before the first frame.
    readRaw(get) {
      let raw = null;
      try { raw = JSON.parse(get(KEY) || 'null'); } catch (e) { raw = null; }
      if (!raw) for (const k of LEGACY_KEYS) { try { raw = JSON.parse(get(k) || 'null'); } catch (e) { raw = null; } if (raw) break; } // migrate LAST LIGHT / v1.0 saves
      return raw;
    },
    load() {
      const st = LL.Platform.storage;
      this.data = sanitize(st.getSync ? this.readRaw(st.getSync) : null);
      return this.data;
    },
    loadAsync() {
      const st = LL.Platform.storage;
      if (st.getSync) return Promise.resolve(this.load());
      // v2.0.7: a save that exists but cannot be read rejects (main.js then calls fresh()), so it is never mistaken for a new player
      return Promise.all([KEY].concat(LEGACY_KEYS).map(k => st.get(k))).then(vals => {
        const m = {}; [KEY].concat(LEGACY_KEYS).forEach((k, i) => { m[k] = vals[i]; });
        const raw = this.readRaw(k => m[k]); this.isNew = !raw;
        this.data = sanitize(raw); return this.data;
      });
    },
    fresh() { this.blocked = true; this.data = sanitize(null); return this.data; }, // storage failed to load: play on a fresh profile without overwriting what is stored
    save() {
      if (!this.data || this.blocked) return;
      LL.Platform.storage.set(main ? TEST_KEY : KEY, JSON.stringify(this.data)).catch(e => { console.warn('save failed', e); if (this.onError) this.onError(e); });
    },
    exportJSON() { return LL.Platform.saveFile('vector-warfare-save.json', JSON.stringify(this.data, null, 2)); },
    importJSON(text) {
      const parsed = JSON.parse(text); // throws on bad JSON -> caller reports
      if (!parsed || typeof parsed !== 'object' || !parsed.account) throw new Error('Not a Vector Warfare save');
      this.data = sanitize(parsed);
      this.blocked = false; this.save(); // v2.0.7: an import is a deliberate choice, so it also ends the "stored save left untouched" state
    },
    clean: raw => sanitize(raw),
    openTest() {
      if (main) return Promise.resolve();
      return Promise.resolve(LL.Platform.storage.get(TEST_KEY)).catch(() => null).then(text => {
        if (main) return;
        let raw = null; try { raw = JSON.parse(text || 'null'); } catch (e) { raw = null; }
        this.save(); main = { data: this.data, blocked: this.blocked }; this.blocked = false;
        if (raw && raw.account) this.data = sanitize(raw); else this.copyToTest();
        this.save();
      });
    },
    copyToTest() { if (main) this.data = sanitize(JSON.parse(JSON.stringify(main.data))); },
    closeTest() { if (!main) return; this.save(); this.data = main.data; this.blocked = main.blocked; main = null; },
    reset() { this.data = sanitize(null); this.blocked = false; this.save(); },
    // Account levels end at LV.CAP. After that XP fills Paragon levels (account.pg), which cost far more and stay through a Core Ascension.
    acctXpNeed: LV.need, LV,
    xpNeed(a) { return a.level < LV.CAP ? LV.need(a.level) : LV.pgNeed(a.pg || 0); },
    xpTotal(a) { let t = a.xp || 0; for (let l = 1; l < (a.level || 1); l++) t += LV.need(l); for (let p = 0; p < (a.pg || 0); p++) t += LV.pgNeed(p); return t; },
    // pays XP into the account; returns { levels, paragon } gained
    addXp(a, xp) {
      const r = { levels: 0, paragon: 0 }; a.xp += Math.max(0, xp || 0);
      for (let n = this.xpNeed(a); a.xp >= n; n = this.xpNeed(a)) { a.xp -= n; if (a.level < LV.CAP) { a.level++; r.levels++; } else { a.pg = (a.pg || 0) + 1; r.paragon++; } }
      if (LL.OPS33) LL.OPS33.open(this.data, a);
      return r;
    },
    lvlSum(a) { a = a || this.data.account; return a.level + (a.pg || 0); }, // for everything that counts both
    // Perk Points come from the levels, minus ranks spent
    perkTotal() { return LV.points(this.data.account); },
    perkSpent() { return Object.values(this.data.skills).reduce((a, b) => a + b, 0); },
    rank(id) { return this.data.skills[id] || 0; },
    sectorUnlocked(id) { const sc = LL.sector(id); return !sc.unlock || !!(this.data.progress.sectors[sc.unlock] && this.data.progress.sectors[sc.unlock].cleared); },
    depthUnlocked(n) { return n === 1 || !!this.data.progress.dungeon.cleared[n - 1]; },
    raidUnlocked(t) { return t === 0 || !!this.data.progress.raid.cleared[t - 1]; },
    diffUnlocked(id, power) { const g = LL.DIFF_GATES[id]; return !g || !!this.data.progress.cleared[g.clear] || Math.max(power || 0, this.data.progress.bestPower) >= g.power; },
    opUnlocked(id) { const o = LL.OPERATORS[id]; return this.data.unlocks.operators.includes(id) || this.data.account.level >= o.unlockLv; }
  };
})(window.LL);

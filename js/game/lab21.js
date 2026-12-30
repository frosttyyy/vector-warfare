// VECTOR WARFARE v2.1.0 — build lab and goals (LL.L21): Proving Ground, contracts, milestones, run history, Power breakdown and
// the next goal. Loads after report206.js. Screens are in js/ui/ui19.js. Save field: d.l21 (additive, schema stays 20).
(function (LL) {
  const L = LL.L21 = {}, G = LL.G, U = LL.U, M = LL.Meta, B = LL.B19, E = LL.Enemies, R206 = LL.R206;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const count = (o, f) => Object.values(o || {}).filter(f || Boolean).length;
  L.d = () => S().l21;

  // =====================================================================================================
  // A. Run facts: what contracts, milestones and the run history read when a run ends
  // =====================================================================================================
  const freshFacts = () => ({ minHull: 1, hull: 0, bossHull: 0, bossRef: null, clean: 0, raids: [], sanctums: 0, raidMin: 1, ended: false });
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.l21 = freshFacts(); const r = baseNew(...a); return r; };
  const baseHitP = G.onPlayerHit;
  G.onPlayerHit = (k, w, total, shield, hull0) => { baseHitP(k, w, total, shield, hull0); const f = G.l21; if (f) f.hull += Math.max(0, total - shield); };
  const baseUpd = G.update;
  G.update = dt => {
    baseUpd(dt);
    const f = G.l21, P = G.player; if (!f || !P || G.state !== 'run') return;
    const k = P.hp / Math.max(1, P.maxHp); if (k < f.minHull) f.minHull = k; if (k < f.raidMin) f.raidMin = k;
    if (G.boss && !G.boss.dead && f.bossRef !== G.boss) { f.bossRef = G.boss; f.bossHull = f.hull; f.raidMin = k; }
  };
  const baseBossK = G.onBossKilled;
  G.onBossKilled = e => { const r = baseBossK(e), f = G.l21; if (f) { if (f.bossRef === e && f.hull <= f.bossHull) f.clean++; if (G.dg) f.sanctums++; } return r; };
  const baseRaidK = G.onRaidBossKilled;
  G.onRaidBossKilled = e => { const f = G.l21; if (f && !G.rush && G.raid && G.raid.tier) f.raids.push({ t: G.raid.tier.id, min: f.bossRef === e ? f.raidMin : f.minHull }); return baseRaidK(e); };

  const facts = kind => {
    const f = G.l21, P = G.player;
    return {
      kind, ok: kind === 'extract', mode: G.rush ? 'rush' : G.mode, wave: G.wave || 1, start: (G.run && G.run.portal) || 1, kills: G.kills || 0, cmd: (G.run && G.run.bossKills) || 0, pushes: (G.run && G.run.pushes) || 0,
      op: M.operator().id, evo: (G.weapons || []).filter(w => w.evo).length, clean: f.clean, raids: f.raids, sanctums: f.sanctums, depth: G.dg ? G.dg.depth : 0,
      rush: G.rush ? Math.max(0, G.rush.n - (G.boss && !G.boss.dead ? 1 : 0)) : 0, minHull: P && P.hp > 0 ? f.minHull : 0
    };
  };

  // =====================================================================================================
  // B. Contracts: three slots (Field, Operations, Command). They progress in every normal run, pay on completion and refill at
  // once. Each slot can be swapped once per day. Goals follow your own progress, so they never ask for a locked mode.
  // =====================================================================================================
  L.SLOTS = ['field', 'ops', 'command'];
  L.SLOT_NAME = { field: 'Field', ops: 'Operations', command: 'Command' };
  L.PAY = { field: { scrap: 1, keys: 2, solar: 1, voidc: 1 }, ops: { scrap: 2, keys: 4, solar: 3, voidc: 3 }, command: { scrap: 4, keys: 6, solar: 6, voidc: 6, solaris: 1 } };
  const lvl = () => LL.Save.lvlSum() || 1;
  const bestRaid = () => { const c = S().progress.raid.cleared; let n = -1; for (let i = 0; i < LL.RAID_TIERS.length; i++) if (c[i]) n = i; return n; };
  const opName = id => (LL.OPERATORS[id] || {}).name || id;
  // t = text(goal, x), g = goal(), x = optional parameter, add(f, x) = progress a run adds, single = must happen inside one run
  L.TYPES = {
    kills: { slot: 'field', g: () => Math.round(Math.min(6000, 500 + lvl() * 40) / 50) * 50, t: g => 'Destroy ' + U.fmt(g) + ' hostiles', add: f => f.kills },
    waves: { slot: 'field', g: () => 20, t: g => 'Clear ' + g + ' waves in Sector Ops or Swarm Mode', add: f => f.mode === 'sector' || f.mode === 'swarm' ? Math.max(0, f.wave - f.start) : 0 },
    extract: { slot: 'field', g: () => 2, t: g => 'Extract from ' + g + ' runs', add: f => f.ok ? 1 : 0 },
    evolve: { slot: 'field', g: () => 3, single: 1, t: g => 'Evolve ' + g + ' weapons in one run', add: f => f.evo },
    cmd: { slot: 'ops', g: () => 4, t: g => 'Destroy ' + g + ' commanders', add: f => f.mode === 'raid' ? 0 : f.cmd },
    push: { slot: 'ops', g: () => 2, single: 1, t: g => 'Push Deeper ' + g + ' times in one run, then extract', add: f => f.ok ? f.pushes : 0 },
    swarm: { slot: 'ops', g: () => 10, t: g => 'Clear ' + g + ' waves in Swarm Mode', add: f => f.mode === 'swarm' ? Math.max(0, f.wave - f.start) : 0 },
    sanctum: { slot: 'ops', g: () => 1, t: () => 'Clear a Boss Sanctum in a Dungeon Expedition', add: f => f.sanctums },
    classrun: { slot: 'ops', g: () => 10, single: 1, x: () => { const o = Object.keys(LL.OPERATORS).filter(id => LL.Save.opUnlocked(id) && id !== S().armory.operator); return U.pick(o.length ? o : [S().armory.operator]); },
      t: (g, x) => 'Reach wave ' + g + ' as ' + opName(x), add: (f, x) => f.op === x && f.mode !== 'rush' && f.mode !== 'dungeon' ? f.wave : 0 },
    raid: { slot: 'command', on: () => bestRaid() >= 0, g: () => 1, x: () => bestRaid(), t: (g, x) => 'Clear Raid Tier ' + ROMAN[x] + ' or higher', add: (f, x) => f.raids.filter(r => r.t >= x).length },
    raidclean: { slot: 'command', on: () => bestRaid() >= 1, g: () => 1, x: () => Math.max(0, bestRaid() - 1), t: (g, x) => 'Clear Raid Tier ' + ROMAN[x] + ' or higher without falling below 50% Hull', add: (f, x) => f.raids.filter(r => r.t >= x && r.min >= 0.5).length },
    clean: { slot: 'command', g: () => 2, t: g => 'Destroy ' + g + ' commanders without losing Hull in the fight', add: f => f.clean },
    deep: { slot: 'command', g: () => U.clamp(Math.floor((S().stats.bestWave || 0) * 0.8 / 5) * 5, 10, 60), single: 1, t: g => 'Reach wave ' + g + ' in Sector Ops', add: f => f.mode === 'sector' ? f.wave : 0 },
    rush: { slot: 'command', on: () => (S().progress.rushBest || 0) >= 1, g: () => U.clamp(S().progress.rushBest || 0, 3, 12), single: 1, t: g => 'Destroy ' + g + ' bosses in one Boss Rush', add: f => f.rush }
  };
  L.today = () => { const t = new Date(); return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate(); };
  L.roll = (slot, not) => {
    const pool = Object.keys(L.TYPES).filter(k => L.TYPES[k].slot === slot && k !== not && (!L.TYPES[k].on || L.TYPES[k].on())), k = U.pick(pool), T = L.TYPES[k];
    const c = { k, g: T.g(), p: 0 }; if (T.x) c.x = T.x(); return c;
  };
  L.contracts = () => { const d = L.d(), out = d.c; for (const s of L.SLOTS) if (!out[s] || !L.TYPES[out[s].k]) out[s] = L.roll(s); return out; };
  L.text = c => { const T = L.TYPES[c.k]; return T.t(c.g, c.x); };
  L.canSwap = slot => L.d().sw[slot] !== L.today();
  L.swap = slot => { if (!L.canSwap(slot)) return false; const d = L.d(); d.c[slot] = L.roll(slot, d.c[slot] && d.c[slot].k); d.sw[slot] = L.today(); LL.Save.save(); return true; };
  // reward bundle: scrap is given in units of what a level is worth, so it stays useful without passing raid income
  L.payOf = p => Object.assign({}, p, p.scrap ? { scrap: Math.round(p.scrap * (400 + lvl() * 60) / 50) * 50 } : {});
  L.give = pay => { const a = S().account; for (const k in pay) a[k] = (a[k] || 0) + pay[k]; };
  const settleContracts = f => {
    const cs = L.contracts(), done = [];
    for (const s of L.SLOTS) {
      const c = cs[s], T = L.TYPES[c.k], v = T.add(f, c.x) || 0;
      c.p = Math.min(c.g, T.single ? Math.max(c.p, v) : c.p + v);
      if (c.p < c.g) continue;
      const pay = L.payOf(L.PAY[s]); L.give(pay); done.push({ slot: s, text: L.text(c), pay }); L.d().cn++;
      cs[s] = L.roll(s, c.k);
    }
    return done;
  };

  // =====================================================================================================
  // C. Milestones: permanent, paid once. Most read progress the save already has, so older saves are credited on first load.
  // The Solaris in this list adds up to one SSS forge, which makes the first one a matter of steps instead of luck.
  // =====================================================================================================
  const pr = () => S().progress, rec = () => L.d().r;
  const ssN = () => S().inventory.filter(i => LL.Grade.isSS && LL.Grade.isSS(i)).length;
  const track = () => S().inventory.reduce((a, i) => Math.max(a, i.ev ? Math.max(i.ev.e | 0, i.ev.v | 0) : 0), 0);
  const DN = k => (LL.DIFFICULTIES[k] || {}).name || k;
  L.GROUPS = { sector: 'Sector Ops', swarm: 'Swarm Mode', dungeon: 'Dungeon Expedition', raid: 'Boss Raid', rush: 'Boss Rush', build: 'Build' };
  const ms = (id, grp, name, txt, val, goal, pay) => ({ id, grp, name, txt, val, goal, pay });
  L.MILES = [
    ms('ext1', 'sector', 'First extraction', 'Extract from a run with your loot.', () => S().stats.extractions || 0, 1, { keys: 3, solar: 2, voidc: 2 }),
    ms('sec3', 'sector', 'Line secured', 'Clear 3 sectors.', () => count(pr().sectors, s => s && s.cleared), 3, { keys: 5, solar: 4, voidc: 4 }),
    ms('sec6', 'sector', 'Deep line', 'Clear 6 sectors.', () => count(pr().sectors, s => s && s.cleared), 6, { solar: 8, voidc: 8, solaris: 2 }),
    ms('sec9', 'sector', 'Whole front', 'Clear 9 sectors.', () => count(pr().sectors, s => s && s.cleared), 9, { solar: 15, voidc: 15, solaris: 4 }),
    ms('dOver', 'sector', DN('overdrive') + ' cleared', 'Extract after a commander kill on ' + DN('overdrive') + '.', () => pr().cleared.overdrive ? 1 : 0, 1, { keys: 6, solar: 6, voidc: 6 }),
    ms('dCata', 'sector', DN('cataclysm') + ' cleared', 'Extract after a commander kill on ' + DN('cataclysm') + '.', () => pr().cleared.cataclysm ? 1 : 0, 1, { solar: 12, voidc: 12, solaris: 3 }),
    ms('dExt', 'sector', DN('extinction') + ' cleared', 'Extract after a commander kill on ' + DN('extinction') + '.', () => pr().cleared.extinction ? 1 : 0, 1, { solar: 20, voidc: 20, solaris: 5 }),
    ms('front15', 'sector', 'Hollowline held', 'Reach wave 15 on the Hollowline.', () => pr().frontBest || 0, 15, { solar: 8, voidc: 8, solaris: 2 }),
    ms('front30', 'sector', 'Hollowline broken', 'Reach wave 30 on the Hollowline.', () => pr().frontBest || 0, 30, { solar: 15, voidc: 15, solaris: 4 }),
    ms('sw15', 'swarm', 'Crowd control', 'Reach wave 15 in Swarm Mode.', () => pr().swarmBest || 0, 15, { keys: 5, solar: 5, voidc: 5 }),
    ms('sw30', 'swarm', 'Encirclement broken', 'Reach wave 30 in Swarm Mode.', () => pr().swarmBest || 0, 30, { solar: 10, voidc: 10, solaris: 2 }),
    ms('sw50', 'swarm', 'Last one standing', 'Reach wave 50 in Swarm Mode.', () => pr().swarmBest || 0, 50, { solar: 15, voidc: 15, solaris: 4 }),
    ms('dg3', 'dungeon', 'Below the foundry', 'Clear Depth III.', () => pr().dungeon.best || 0, 3, { keys: 6, solar: 6, voidc: 6 }),
    ms('dg5', 'dungeon', 'Bedrock', 'Clear Depth V.', () => pr().dungeon.best || 0, 5, { solar: 12, voidc: 12, solaris: 3 }),
    ms('rd1', 'raid', 'Crucible cooled', 'Clear Raid Tier I.', () => pr().raid.cleared[0] ? 1 : 0, 1, { keys: 5, solar: 4, voidc: 4 }),
    ms('rd4', 'raid', 'Raid captain', 'Clear Raid Tier IV.', () => pr().raid.cleared[3] ? 1 : 0, 1, { solar: 10, voidc: 10, solaris: 2 }),
    ms('rd6', 'raid', 'Heavy breach', 'Clear Raid Tier VI.', () => pr().raid.cleared[5] ? 1 : 0, 1, { solar: 14, voidc: 14, solaris: 3 }),
    ms('rd6c', 'raid', 'Not a scratch below half', 'Clear Raid Tier VI or higher without falling below 50% Hull.', () => rec().raidClean >= 6 ? 1 : 0, 1, { solar: 16, voidc: 16, solaris: 4 }),
    ms('rd10', 'raid', 'Final tier', 'Clear Raid Tier X.', () => pr().raid.cleared[9] ? 1 : 0, 1, { solar: 25, voidc: 25, solaris: 6 }),
    ms('rs5', 'rush', 'Five down', 'Destroy 5 bosses in one Boss Rush.', () => pr().rushBest || 0, 5, { keys: 5, solar: 6, voidc: 6 }),
    ms('rs12', 'rush', 'Production line', 'Destroy 12 bosses in one Boss Rush.', () => pr().rushBest || 0, 12, { solar: 14, voidc: 14, solaris: 3 }),
    ms('evo6', 'build', 'Full rack', 'Evolve 6 weapons in one run.', () => rec().evo, 6, { solar: 6, voidc: 6 }),
    ms('ops6', 'build', 'Cross-trained', 'Extract with every Operator class.', () => count(rec().ops), Object.keys(LL.OPERATORS).length, { solar: 10, voidc: 10, solaris: 3 }),
    ms('ss1', 'build', 'First SS', 'Own an SS-Grade item.', ssN, 1, { keys: 8, solar: 6, voidc: 6 }),
    ms('tr5', 'build', 'Track complete', 'Bring a Divine or Void track to rank 5.', track, 5, { solar: 12, voidc: 12, solaris: 3 }),
    ms('ct25', 'build', 'Reliable', 'Complete 25 contracts.', () => L.d().cn, 25, { solar: 12, voidc: 12, solaris: 3 })
  ];
  L.checkMiles = () => {
    const d = L.d(), out = [];
    for (const m of L.MILES) { if (d.ms[m.id] || m.val() < m.goal) continue; d.ms[m.id] = 1; L.give(m.pay); out.push(m); }
    return out;
  };

  // =====================================================================================================
  // D. Run end: history entry (last 20), records, contracts, milestones. Results reads G.l21.report.
  // =====================================================================================================
  L.HIST = 20;
  const causeOf = kind => {
    if (kind === 'extract') return G.raid && G.raid.won ? 'Raid cleared' : 'Extracted';
    const c = R206.recap();
    return c.cause === 'clock' ? 'Raid clock expired' : c.cause === 'abandon' ? 'Abandoned' : c.last.w || R206.KIND[c.last.k].name;
  };
  const baseEnd = G.endRun;
  G.endRun = (...a) => {
    if (G.lab) return L.finishLab(true);
    const f = G.l21; if (!f || f.ended) return baseEnd(...a);
    f.ended = true;
    let F = null, h = null;
    try {
      const kind = a[0]; F = facts(kind);
      const pts = R206.curve(), T = Math.max(1, G.time || 1);
      h = { t: Date.now(), m: F.mode, s: G.sector ? G.sector.id : '', d: S().settings.difficulty, op: F.op, w: G.weapons && G.weapons[0] ? G.weapons[0].id : 'pulse', wv: F.mode === 'rush' ? F.rush : F.mode === 'dungeon' ? F.depth : F.mode === 'raid' ? S().settings.raidTier + 1 : F.wave,
        ok: F.ok ? 1 : 0, k: F.kills, dps: LL.UI.dmgTotal ? LL.UI.dmgTotal() / T : 0, pk: pts.length ? Math.max(...pts) : 0, pw: M.power(G.stats), sec: Math.round(T), c: causeOf(kind), b: G.b21 || B.snapshot() };
    } catch (err) { console.warn('run history', err); }
    const r = baseEnd(...a);
    try {
      const d = L.d();
      if (h) { d.h.unshift(h); d.h.length = Math.min(d.h.length, L.HIST); }
      if (F) {
        for (const x of F.raids) if (x.min >= 0.5) d.r.raidClean = Math.max(d.r.raidClean, x.t + 1);
        d.r.evo = Math.max(d.r.evo, F.evo); if (F.ok) d.r.ops[F.op] = 1;
        f.report = { contracts: settleContracts(F), miles: L.checkMiles() };
        LL.Save.save();
        if (LL.UI.onRunSettled) LL.UI.onRunSettled(f.report);
      }
    } catch (err) { console.warn('contracts', err); }
    return r;
  };
  const baseNew2 = G.newRun; // the build as it was deployed: auto-equip may change it before the history entry is read
  G.newRun = (...a) => { G.b21 = B.snapshot(); return baseNew2(...a); };

  // =====================================================================================================
  // E. Proving Ground: 20 seconds of real combat against a fixed target. It runs on a copy of the save, so nothing is earned,
  // spent or lost. Drafts use a fixed seed, targets carry base Hull (Threat Lock off), and hostiles cannot hurt you.
  // =====================================================================================================
  L.LAB = { time: 20, keep: 16, pack: ['skitterer', 'skitterer', 'skitterer', 'skitterer', 'rammer', 'hopper', 'skitterer', 'hulk'], packN: 24 };
  L.TARGETS = { single: ['Single target', 'One stationary hull with no armor.'], pack: ['Pack', '24 mixed hostiles. Losses are replaced at once.'], commander: ['Commander', 'A commander with its real armor and hit limits.'] };
  L.STAGES = { drop: ['At drop', 0, 5], w10: ['Wave 10 build', 10, 10], w20: ['Wave 20 build', 20, 20] };
  const seeded = (seed, fn) => { const R = Math.random; let s = seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; try { return fn(); } finally { Math.random = R; } };
  const sigOf = b => { const inv = S().inventory, s = JSON.stringify([b.op, Object.values(b.eq).map(id => { const i = inv.find(x => x.id === id); return i ? [id, i.lvl, i.ev || 0] : 0; }), b.ch, b.art, b.art2]); let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const OWN = { mode: 'sector', portalWave: 1, aimMode: 'auto', autoDraft: false, endless: false }; // settings the test overrides
  // build: 'current' or a preset index
  L.startLab = (build, target, stage) => {
    if (G.lab || !L.TARGETS[target] || !L.STAGES[stage]) return false;
    const orig = S(), copy = JSON.parse(JSON.stringify(orig)), st = L.STAGES[stage];
    if (build !== 'current' && !B.bd()[build]) return false;
    LL.Save.data = copy; G.lab = { orig, copy, build, target, stage, tgt: null, mul: 1 };
    try {
      if (build !== 'current') B.loadPreset(build);
      Object.assign(copy.settings, OWN); copy.progress.sector = LL.SECTORS[0].id;
      const snap = B.snapshot(); G.lab.name = snap.n; G.lab.sig = sigOf(snap); G.lab.st0 = JSON.stringify(copy.settings);
      G.newRun();
      G.introDone = true; G.pendingLevels = 0; G.briefLeft = 0; G.wave = st[2]; G.waveT = 0;
      if (st[1]) seeded(2100 + st[1], () => LL.Drafts.autoDraft(M.portalLevels(st[1])));
      G.pendingLevels = 0; G.recalc(); G.player.hp = G.stats.maxHp; if (G.v18) G.v18.hpA = 1;
      G.lab.pw = M.power(G.stats);
      LL.UI.banner('PROVING GROUND', 1.4);
    } catch (err) { console.error('proving ground', err); restore(); G.state = 'menu'; return false; }
    return true;
  };
  const restore = () => {
    const X = G.lab; G.lab = null; if (!X || S() !== X.copy) return; // a save imported during the test stays
    const now = X.copy.settings, was = JSON.parse(X.st0 || JSON.stringify(now)); // settings changed from the pause menu carry over
    for (const k in now) if (!(k in OWN) && JSON.stringify(now[k]) !== JSON.stringify(was[k])) X.orig.settings[k] = now[k];
    LL.Save.data = X.orig;
  };
  const near = (r, i, n) => { const a = (i / n) * U.TAU; return [U.clamp(G.player.x + Math.cos(a) * r, 80, G.W - 80), U.clamp(G.player.y + Math.sin(a) * r, 80, G.H - 80)]; };
  // Targets that die faster than they can be measured get four times the Hull, so the test reads damage dealt and not overkill
  const tough = (e, k) => { e.hp *= k; e.max *= k; if (e.shieldMax) { e.shield *= k; e.shieldMax *= k; } return e; };
  const labField = () => {
    const X = G.lab;
    G.extractDelay = 0; G.afterDraft = null; G.pendingLevels = 0; G.gems.length = 0; G.drops.length = 0; if (G.v18) G.v18.hpA = 1;
    if (X.target === 'pack') {
      if (G.time - (X.kt || 0) >= 0.4) { if (G.kills - (X.kn || 0) > L.LAB.packN * 0.4) X.mul *= 4; X.kt = G.time; X.kn = G.kills; }
      let n = 0; for (const e of G.enemies) if (!e.dead) n++;
      for (; n < L.LAB.packN; n++) { X.i = (X.i || 0) + 1; const [x, y] = near(300 + (X.i % 3) * 60, X.i * 7 % 24, 24); tough(E.spawnAt(L.LAB.pack[X.i % L.LAB.pack.length], x, y), X.mul); }
      return;
    }
    if (X.tgt && !X.tgt.dead) { X.tgt.hp = X.tgt.max; if (X.target === 'single') { X.tgt.x = X.sx; X.tgt.y = X.sy; X.tgt.kbx = X.tgt.kby = 0; } return; }
    if (X.tgt) X.mul *= 4;
    if (X.target === 'commander') { G.boss = null; E.spawnBoss(); X.tgt = tough(G.boss, X.mul); return; }
    const def = LL.BOSSES.find(b => b.id === G.sector.bosses[0]) || LL.BOSSES[0], [x, y] = near(260, 0, 1), e = E.spawnAt('hulk', x, y);
    const hp = def.hp * (1 + 0.9 * (Math.floor(G.wave / 5) - 1)) * G.diff.hp * (G.diff.boss || 1) * 1.15 * X.mul;
    Object.assign(e, { hp, max: hp, spd: 0, noLoot: true, heavy: false, shield: 0, shieldMax: 0 }); X.tgt = e; X.sx = x; X.sy = y;
  };
  const baseWaves = G.updateWaves;
  G.updateWaves = dt => { if (!G.lab) return baseWaves(dt); labField(); };
  const baseGem = G.dropGem; G.dropGem = (...a) => G.lab ? undefined : baseGem(...a);
  const baseDmgP = G.damagePlayer; G.damagePlayer = (...a) => G.lab ? undefined : baseDmgP(...a);
  const baseSave = LL.Save.save; LL.Save.save = function (...a) { if (G.lab && this.data === G.lab.copy) return; return baseSave.apply(this, a); };
  const baseUpd2 = G.update;
  G.update = dt => { if (G.lab) G.hitstop = 0; baseUpd2(dt); if (G.lab && G.state === 'run' && G.time >= L.LAB.time) L.finishLab(false); };
  L.finishLab = aborted => {
    const X = G.lab; if (!X) return null;
    const T = Math.max(0.5, G.time || 0), tot = LL.UI.dmgTotal(), pts = R206.curve(), log = [...LL.UI.dmgLog().values()], hits = log.reduce((a, m) => a + m.n, 0);
    const res = { n: X.name, sig: X.sig, tg: X.target, st: X.stage, df: S().settings.difficulty, dps: tot / T, pk: pts.length ? Math.max(...pts) : tot / T, cr: hits ? log.reduce((a, m) => a + m.crit, 0) / hits : 0, k: G.kills, pw: X.pw, t: Date.now() };
    restore(); G.enemies.length = 0; G.boss = null;
    LL.UI.showHUD(false); LL.UI.bossBar(false);
    if (aborted) { G.state = 'menu'; if (LL.UI.showRange) LL.UI.showRange(); return null; }
    const d = L.d(); d.b = d.b.filter(x => !(x.sig === res.sig && x.tg === res.tg && x.st === res.st && x.df === res.df)); d.b.unshift(res); d.b.length = Math.min(d.b.length, L.LAB.keep);
    LL.Save.save(); G.state = 'results'; play('extract');
    if (LL.UI.showLabResult) LL.UI.showLabResult(res);
    return res;
  };

  // =====================================================================================================
  // F. Power breakdown: the rating with each source taken away. Sources multiply, so the shares do not add up to 100%.
  // =====================================================================================================
  const withSave = (mut, fn) => { const keep = LL.Save.data; LL.Save.data = JSON.parse(JSON.stringify(keep)); try { mut(LL.Save.data); return fn(); } finally { LL.Save.data = keep; } };
  L.SOURCES = [
    ['weapon', 'Primary weapon', 'Rarity, Grade, level and tracks of the blueprint', d => { const w = d.inventory.find(i => i.id === d.armory.equipped.weapon); if (w) { w.rarity = 'common'; w.lvl = 0; w.stats = []; w.mods = []; delete w.ev; delete w.grade; delete w.fz; delete w.fzx; if (LL.WEAPONS[w.weapon].sgrade || LL.WEAPONS[w.weapon].ss || LL.WEAPONS[w.weapon].sss) w.weapon = 'pulse'; } }],
    ['side', 'Secondary and Siege Core', 'Second blueprint and Siege Core module', d => { d.armory.equipped.secondary = null; d.armory.equipped.ultimate = null; }],
    ['gear', 'Equipment', 'Core, Plating, Thruster, Gauntlets, Optics, sets and slot perks', d => { for (const s of ['core', 'plating', 'thruster', 'gauntlets', 'optics']) d.armory.equipped[s] = null; }],
    ['charms', 'Talismans', 'The Talisman rack', d => { d.armory.charms = []; }],
    ['arts', 'Artifacts', 'Primary, supports and their Links', d => { if (d.arts) { d.arts.eq = null; d.arts.eq2 = [null, null]; } }],
    ['tech', 'Tech-Parts', 'Socketed weapon mods', d => { if (d.techparts) { d.techparts.sockets = {}; } }],
    ['tree', 'Foundry tree', 'Perk Points in the Skill Tree', d => { d.skills = {}; }],
    ['atlas', 'Crossfire', 'Perk Points in the Crossfire web', d => { if (d.atlas) d.atlas.n = {}; }],
    ['cores', 'Reactor Core', 'Ascension Cores spent', d => { d.ascension.nodes = {}; }],
    ['cmd', 'Command Ranks', 'Permanent ranks from run XP', d => { if (d.account.cmd) d.account.cmd.ranks = {}; }],
    ['spec', 'Specialization', 'Points in this Operator class tree', d => { if (d.spec && d.spec.n) d.spec.n = {}; }],
    ['mast', 'Slot Mastery', 'Levels from salvage and fusion', d => { d.smast = {}; }],
    ['level', 'Account level', '+1% damage per level and Paragon level', d => { d.account.level = 1; d.account.pg = 0; }]
  ];
  L.power = () => {
    const P = () => M.power(M.preRunStats()), full = P();
    const rows = L.SOURCES.map(([k, n, txt, mut]) => { const w = withSave(mut, P); return { k, n, txt, without: w, share: full > 0 ? U.clamp(1 - w / full, 0, 1) : 0 }; });
    return { full, rows: rows.sort((a, b) => b.share - a.share) };
  };

  // =====================================================================================================
  // G. Next goal: the closest upgrade and where to earn what is missing
  // =====================================================================================================
  const short = (have, need) => Math.max(0, need - (have || 0));
  L.goals = () => {
    const a = S().account, out = [], pw = M.power(M.preRunStats());
    const costs = (name, cost, act, where, tab) => {
      const parts = Object.entries(cost).map(([k, n]) => ({ k, n, have: a[k] || 0, f: Math.min(1, (a[k] || 0) / n) })), low = parts.reduce((x, y) => y.f < x.f ? y : x);
      const ready = low.f >= 1, U1 = { solar: 'Divine Cores', voidc: 'Void Cores', scrap: 'Scrap', solaris: 'Solaris', keys: 'Keys', designs: 'Weapon Designs' };
      out.push({ name, f: parts.reduce((x, y) => x + y.f, 0) / parts.length, ready, left: ready ? 'Ready to forge' : U.fmt(short(low.have, low.n)) + ' more ' + U1[low.k], where: ready ? '' : where[low.k] || where.any, act, tab });
    };
    const nextSolaris = () => { const m = L.MILES.filter(x => x.pay.solaris && !L.d().ms[x.id]).map(x => ({ x, f: Math.min(1, x.val() / x.goal) })).sort((p, q) => q.f - p.f)[0]; return m ? 'Milestone "' + m.x.name + '" pays ' + m.x.pay.solaris + '. SS-Grade gear also dissolves into Solaris.' : 'Command contracts, or dissolve SS-Grade gear.'; };
    const coreSrc = LL.Save.sectorUnlocked('foundry') && S().progress.raid.cleared[1] ? 'Raids, Sector 04+ commanders and contracts' : 'Contracts, milestones and S-Grade salvage';
    const src = { solar: coreSrc, voidc: coreSrc, scrap: 'Any extraction. Raids pay the most.', any: 'Contracts' };
    if (!S().inventory.some(i => i.slot === 'weapon' && LL.Grade.isSS && LL.Grade.isSS(i))) costs('SS-Grade weapon', { solar: LL.SS_FORGE.solar, voidc: LL.SS_FORGE.voidc, scrap: LL.SS_FORGE.scrap }, 'armTab', src, 'forge');
    else if (LL.V16 && !S().inventory.some(i => LL.Grade.of(i) === 'sss')) costs('SSS-Grade weapon', { solaris: LL.V16.SSS_COST.solaris, scrap: LL.V16.SSS_COST.scrap }, 'armTab', Object.assign({}, src, { solaris: nextSolaris() }), 'forge');
    const lock = Object.values(LL.OPERATORS).filter(o => !LL.Save.opUnlocked(o.id)).sort((x, y) => x.cost - y.cost)[0];
    if (lock) { const f = Math.min(1, a.scrap / lock.cost); out.push({ name: 'Operator ' + lock.name, f, ready: f >= 1, left: f >= 1 ? 'Ready to unlock' : U.fmt(short(a.scrap, lock.cost)) + ' more Scrap', where: f >= 1 ? '' : 'Any extraction, or reach Account Lv.' + lock.unlockLv, act: 'goalOps' }); }
    const dk = Object.keys(LL.DIFFICULTIES).find(k => !LL.Save.diffUnlocked(k, pw)), gt = dk && LL.DIFF_GATES[dk];
    if (gt) out.push({ name: DN(dk) + ' difficulty', f: Math.min(0.99, pw / gt.power), left: U.fmt(short(pw, gt.power)) + ' more Power', where: 'or clear ' + DN(gt.clear), act: 'armory' });
    const rt = LL.RAID_TIERS.find(t => LL.Save.raidUnlocked(t.id) && !S().progress.raid.cleared[t.id]);
    if (rt && (S().progress.raid.best[rt.id] || 0) > 0) { const b = Math.min(99, S().progress.raid.best[rt.id]); out.push({ name: 'Raid Tier ' + ROMAN[rt.id], f: b / 100, left: (100 - b) + '% of its Hull left on your best attempt', where: 'Rewards ×' + rt.reward, act: 'goalRaid' }); }
    const m = L.MILES.filter(x => !L.d().ms[x.id] && x.goal > 1).map(x => ({ x, v: x.val() })).filter(q => q.v > 0).sort((p, q) => q.v / q.x.goal - p.v / p.x.goal)[0];
    if (m) out.push({ name: 'Milestone: ' + m.x.name, f: Math.min(0.99, m.v / m.x.goal), left: Math.min(m.v, m.x.goal) + ' of ' + m.x.goal, where: m.x.txt, act: 'record' });
    const cs = L.contracts();
    for (const s of L.SLOTS) { const c = cs[s]; if (c.p > 0) out.push({ name: L.SLOT_NAME[s] + ' contract', f: Math.min(0.99, c.p / c.g), left: U.fmt(c.p) + ' of ' + U.fmt(c.g), where: L.text(c), act: 'record' }); }
    return out.sort((x, y) => (y.ready ? 2 : y.f) - (x.ready ? 2 : x.f));
  };

  // =====================================================================================================
  // Save: d.l21 = { c: contracts by slot, sw: swap day by slot, cn: contracts done, ms: milestones paid, r: records, h: history, b: range results }
  // =====================================================================================================
  const num = (v, lo, hi) => U.clamp(Number.isFinite(+v) ? +v : lo, lo, hi === undefined ? 1e300 : hi), str = (v, n) => String(v === undefined || v === null ? '' : v).slice(0, n || 60);
  L.sanitize = d => {
    const o = d.l21 && typeof d.l21 === 'object' && !Array.isArray(d.l21) ? d.l21 : {}, c = {}, sw = {}, m = {}, r = o.r && typeof o.r === 'object' ? o.r : {};
    for (const s of L.SLOTS) {
      const x = o.c && o.c[s], T = x && L.TYPES[x.k];
      if (T && T.slot === s && +x.g > 0 && !(T.x && x.x === undefined) && !(x.k === 'classrun' && !LL.OPERATORS[x.x]) && !(/^raid/.test(x.k) && !(x.x >= 0 && x.x < 10))) { c[s] = { k: x.k, g: Math.floor(num(x.g, 1, 1e6)), p: num(x.p, 0, 1e6) }; if (T.x) c[s].x = x.x; }
      if (o.sw && o.sw[s]) sw[s] = Math.floor(num(o.sw[s], 0, 1e9));
    }
    for (const x of L.MILES) if (o.ms && o.ms[x.id]) m[x.id] = 1;
    const ops = {}; for (const k in LL.OPERATORS) if (r.ops && r.ops[k]) ops[k] = 1;
    const h = (Array.isArray(o.h) ? o.h : []).filter(x => x && LL.OPERATORS[x.op] && LL.WEAPONS[x.w]).slice(0, L.HIST).map(x => ({ t: num(x.t, 0), m: str(x.m, 10), s: str(x.s, 20), d: LL.DIFFICULTIES[x.d] ? x.d : 'standard', op: x.op, w: x.w, wv: Math.floor(num(x.wv, 0, 1e6)), ok: x.ok ? 1 : 0, k: num(x.k, 0), dps: num(x.dps, 0), pk: num(x.pk, 0), pw: num(x.pw, 0), sec: num(x.sec, 0), c: str(x.c), b: B.cleanBuild(x.b) }));
    const b = (Array.isArray(o.b) ? o.b : []).filter(x => x && L.TARGETS[x.tg] && L.STAGES[x.st]).slice(0, L.LAB.keep).map(x => ({ n: str(x.n), sig: str(x.sig, 12), tg: x.tg, st: x.st, df: LL.DIFFICULTIES[x.df] ? x.df : 'standard', dps: num(x.dps, 0), pk: num(x.pk, 0), cr: num(x.cr, 0, 1), k: num(x.k, 0), pw: num(x.pw, 0), t: num(x.t, 0) }));
    d.l21 = { c, sw, cn: Math.floor(num(o.cn, 0, 1e9)), ms: m, r: { raidClean: Math.floor(num(r.raidClean, 0, 10)), evo: Math.floor(num(r.evo, 0, 20)), ops }, h, b };
  };
})(window.LL);

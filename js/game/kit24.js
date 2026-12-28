// VECTOR WARFARE v2.4.0 — field kit (LL.K24): suspend and resume, and the Weekly Operation. Loads after class23.js.
// Screens are in js/ui/ui22.js. Save fields: d.sus (one suspended run or null) and d.wk (additive, schema stays 20).
(function (LL) {
  const K = LL.K24 = {}, G = LL.G, U = LL.U, M = LL.Meta, B = LL.B19, E = LL.Enemies, L = LL.L21;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);
  const num = (v, a, b, d) => { const n = +v; return Number.isFinite(n) ? U.clamp(n, a, b) : d || 0; }, int = (v, a, b, d) => Math.floor(num(v, a, b, d));
  const plain = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  // numbers and switches of a state object: enough to carry a counter across, without live references to units
  const flat = o => { const out = {}; for (const k in plain(o)) if ((typeof o[k] === 'number' && Number.isFinite(o[k])) || typeof o[k] === 'boolean') out[k] = o[k]; return out; };
  const pour = (to, from) => { if (to) for (const k in plain(from)) if (typeof to[k] === typeof from[k]) to[k] = from[k]; };

  // =====================================================================================================
  // A. Suspend and resume (Sector Ops and Swarm Mode). The run is written to the save and leaves the field; resuming starts the
  //    current wave again with the same Hull, weapons, modules, synergies and loot. One run at a time, used up when resumed.
  // =====================================================================================================
  K.susModes = ['sector', 'swarm'];
  // Why a run cannot be suspended right now, or null
  K.susBlock = () => {
    if (!G.run || !G.player || G.player.hp <= 0) return 'No run in progress';
    if (G.lab) return 'Not in the Proving Ground';
    if (G.wk) return 'Weekly Operation runs are played in one sitting';
    if (G.rush || !K.susModes.includes(G.mode)) return 'Sector Ops and Swarm Mode only';
    if (G.extractDelay > 0 || G.afterDraft === 'extract' || (G.v18 && G.v18.complete)) return 'Finish the extraction choice first';
    return null;
  };
  K.pack = () => {
    const P = G.player, st = S().settings, gear = G.run.gear.slice(); let scrap = G.run.scrap;
    for (const d of G.drops) { if (d.type === 'gear') gear.push(d.item); else if (d.type === 'scrap') scrap += d.v || 0; } // loot on the floor comes along
    let xp = 0; for (const g of G.gems) xp += (g.v || 0) * G.stats.xpMul;
    return JSON.parse(JSON.stringify({
      v: 1, at: Date.now(), mode: G.mode, sector: G.sector.id, diff: st.difficulty, endless: !!st.endless, wave: G.wave, time: G.time, kills: G.kills,
      run: Object.assign({}, G.run, { gear, scrap }), w: G.weapons.map(w => ({ id: w.id, lv: w.lv, evo: !!w.evo, sec: w.secondary ? w.secMul || 1 : 0 })), p: G.passives, syn: [...G.syn],
      hp: P.hp / Math.max(1, P.maxHp), shield: P.shield, lvl: P.lvl, xp: P.xp + xp, revived: !!G.revived, free: G.freeRerolls, rr: G.rerolls, lock: G.locked, pend: G.pendingLevels, mini: G.miniNext,
      build: G.b21 || B.snapshot(), cleared: G.sm ? G.sm.cleared : 0, dmg: [...LL.UI.dmgLog()].map(([k, m]) => [k, m.d, m.n, m.crit]),
      l21: Object.assign(flat(G.l21), { raids: [] }), v18: flat(G.v18), f22: { sqDone: G.f22 ? G.f22.sqDone : 0, done: G.f22 ? G.f22.done : 0 }
    }));
  };
  K.suspend = () => {
    if (K.susBlock()) return false;
    S().sus = K.pack(); LL.Save.save(); G.boss = null; G.enemies.length = 0; G.state = 'menu'; return true;
  };
  K.drop = () => { S().sus = null; LL.Save.save(); };
  K.resume = () => {
    const d = S(), s = d.sus; if (!s || G.lab) return false;
    const st = d.settings, pw0 = st.portalWave, ap0 = st.autoDraftPortal, built = B.applyBuild(s.build);
    st.mode = s.mode; st.difficulty = s.diff; st.endless = s.endless; d.progress.sector = s.sector; st.portalWave = 1; st.autoDraftPortal = false;
    try { G.newRun(); } finally { st.portalWave = pw0; st.autoDraftPortal = ap0; }
    d.stats.runs = Math.max(0, d.stats.runs - 1); // the same run, not a new one
    const own = G.weapons.slice(), P = G.player;
    G.weapons = s.w.map((x, i) => { // slot 0 stays the equipped Primary with its rarity bonuses; its level and Evolution come from the run
      const w = i === 0 ? own[0] : own.find((o, j) => j > 0 && o.id === x.id) || G.makeWeapon(x.id);
      w.lv = x.lv; w.evo = x.evo; if (x.evo) w.mythic = false; if (x.sec && !w.secondary) { w.secondary = true; w.secMul = x.sec; } return w;
    }).filter((w, i, a) => a.findIndex(o => o.id === w.id) === i);
    G.passives = Object.assign({}, s.p); G.syn = new Set(s.syn);
    G.run = Object.assign(G.run, JSON.parse(JSON.stringify(s.run)));
    G.kills = s.kills; G.time = s.time; G.wave = s.wave; G.waveT = 0; G.introDone = true; G.miniNext = Math.max(s.mini, s.wave + 1); G.miniT = -1;
    G.revived = s.revived; G.freeRerolls = s.free; G.rerolls = s.rr; G.locked = s.lock; G.briefLeft = 0; G.pendingLevels = s.pend; G.afterDraft = null;
    if (G.mode === 'swarm') G.sm = { state: 'dump', t: 2, alive: 0, cleared: s.cleared };
    pour(G.l21, s.l21); pour(G.v18, s.v18); pour(G.f22, s.f22);
    P.lvl = s.lvl; P.xp = s.xp; G.recalc(); P.hp = Math.max(1, P.maxHp * s.hp); P.shield = s.shield; P.inv = 2; if (G.l21) { G.l21.minHull = Math.min(G.l21.minHull, s.hp); G.l21.ended = false; }
    for (const [k, dm, n, c] of s.dmg) { LL.UI.dmgAdd(k, dm, n); const m = LL.UI.dmgLog().get(k); if (m) m.crit = c; }
    d.sus = null; LL.Save.save();
    if (G.wave % 5 === 0) { G.bossWarn = 2.2; play('siren'); LL.UI.banner(G.wave % LL.APEX.every === 0 ? 'RUN RESUMED — APEX COMMANDER' : 'RUN RESUMED — HOSTILE COMMANDER', 2.2); }
    else { play('resume24'); LL.UI.banner('RUN RESUMED — WAVE ' + G.wave, 2); }
    if (built.missing) LL.UI.toast(built.missing + ' piece' + (built.missing > 1 ? 's' : '') + ' of that build no longer owned');
    return true;
  };

  // =====================================================================================================
  // B. Weekly Operation. The week number (local time, Monday to Sunday) seeds one sector, one difficulty and three modifiers, so
  //    it needs no server. Always open: hostiles are scaled down when your Power is below what the sector asks for.
  // =====================================================================================================
  const hostile = 1, help = 0;
  K.MODS = {
    plated: { side: hostile, name: 'Hardened plating', txt: 'Hostiles have 50% more Hull.' },
    quick: { side: hostile, name: 'Forced march', txt: 'Hostiles move 25% faster.' },
    crowd: { side: hostile, name: 'Packed front', txt: '40% more hostiles arrive.' },
    officers: { side: hostile, name: 'Officer corps', txt: '12% more hostiles are Elites.' },
    command: { side: hostile, name: 'Iron officers', txt: 'Commanders have 60% more Hull and deal 15% more damage.' },
    volatile: { side: hostile, name: 'Volatile cores', txt: 'One in five hostiles leaves a charge that detonates after 0.8 seconds.' },
    ration: { side: hostile, name: 'Field rationing', txt: 'All healing is halved.' },
    glass: { side: help, name: 'Stripped armor', txt: 'You deal 50% more damage and have 35% less Hull.' },
    tempo: { side: help, name: 'Hot bus', txt: 'Your class ability recharges twice as fast.' },
    supply: { side: help, name: 'Supply windfall', txt: 'The run pays double Scrap.' },
    barrels: { side: help, name: 'Hot barrels', txt: 'You fire 25% faster.' },
    light: { side: help, name: 'Light frame', txt: 'You move 22.5% faster and dash 25% more often.' },
    study: { side: help, name: 'Combat study', txt: 'You gain 40% more XP during the run.' }
  };
  K.NAMES = ['Iron Ledger', 'Cold Harbor', 'Short Fuse', 'Broken Anvil', 'Long Watch', 'Grey Convoy', 'Paper Shield', 'Dead Reckon', 'Low Ceiling', 'Red Clay', 'Hard Winter', 'Second Shift', 'Salt Road', 'Blind Corner', 'Last Rivet', 'Heavy Weather', 'Split Rail', 'Night Freight', 'Burnt Bridge', 'Quiet Furnace', 'Loose Gravel', 'High Tension', 'Rust Season', 'Open Hatch'];
  K.DIFFS = ['veteran', 'overdrive', 'cataclysm'];
  K.GOAL = 10; K.PAY = { keys: 5, designs: 10, solar: 2, voidc: 2 }; K.KEEP = 8;
  K.now = () => Date.now(); // replaced by the test harness
  const day = t => { const d = new Date(t); return Math.floor((t - d.getTimezoneOffset() * 60000) / 864e5); };
  K.week = t => Math.floor((day(t === undefined ? K.now() : t) + 3) / 7); // 1 January 1970 was a Thursday
  K.left = () => { const d = new Date(K.now()), dow = (d.getDay() + 6) % 7; return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 - dow).getTime() - d.getTime(); };
  const rng = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  K.op = w => {
    if (w === undefined) w = K.week();
    const r = rng(w), take = a => a.splice(Math.floor(r() * a.length), 1)[0], secs = LL.SECTORS.filter(s => !s.mega), bad = Object.keys(K.MODS).filter(k => K.MODS[k].side), good = Object.keys(K.MODS).filter(k => !K.MODS[k].side);
    const sector = secs[Math.floor(r() * secs.length)].id, diff = K.DIFFS[Math.floor(r() * K.DIFFS.length)];
    return { w, name: K.NAMES[w % K.NAMES.length], sector, diff, mods: [take(bad), take(bad), take(good)] };
  };
  K.d = () => S().wk;
  // this week's entry; the old one moves into the history when a new week starts
  K.cur = () => {
    const d = K.d(), w = K.week();
    if (!d.cur || d.cur.w !== w) { if (d.cur && d.cur.n) { d.h.unshift(d.cur); d.h.length = Math.min(d.h.length, K.KEEP); } d.cur = { w, n: 0, best: 0, wave: 0, k: 0, c: 0, op: null, paid: false }; }
    return d.cur;
  };
  K.scoreParts = () => { const f = G.f22 || {}; return [['Waves', G.wave || 1, 100], ['Hostiles', G.kills || 0, 1], ['Commanders', (G.run && G.run.bossKills) || 0, 500], ['Objectives', f.done || 0, 200]]; };
  K.score = () => K.scoreParts().reduce((a, [, n, v]) => a + n * v, 0);

  const HOLD = ['mode', 'difficulty', 'endless', 'portalWave'];
  K.restore = d => { // gives Deploy its own settings back; also runs in sanitize when the game was closed during an operation
    d = d || S(); const k = d.wk && d.wk.keep; if (!k) return;
    for (const f of HOLD) if (k[f] !== undefined) d.settings[f] = k[f];
    if (k.sector) d.progress.sector = k.sector;
    if (k.pr) { // sector and difficulty that were still locked stay locked
      const now = d.progress.sectors[k.pr.id]; if (k.pr.s) d.progress.sectors[k.pr.id] = Object.assign({}, k.pr.s, now && now.firstBoss ? { firstBoss: true } : {}); else if (now) d.progress.sectors[k.pr.id] = { best: 0, cleared: false, firstBoss: !!now.firstBoss };
      if (!k.pr.c) delete d.progress.cleared[k.pr.d];
    }
    d.wk.keep = null;
  };
  let armed = null;
  K.launch = () => {
    if (G.lab) return false;
    const d = S(), st = d.settings, op = K.op(), pw = M.power(M.preRunStats()); K.cur(); K.restore(d);
    const open = LL.Save.sectorUnlocked(op.sector) && LL.Save.diffUnlocked(op.diff, pw), sc = d.progress.sectors[op.sector];
    d.wk.keep = { mode: st.mode, difficulty: st.difficulty, endless: st.endless, portalWave: st.portalWave, sector: d.progress.sector, pr: open ? null : { id: op.sector, s: sc ? Object.assign({}, sc) : null, d: op.diff, c: !!d.progress.cleared[op.diff] } };
    st.mode = 'sector'; st.difficulty = op.diff; st.endless = true; st.portalWave = 1; d.progress.sector = op.sector;
    const k = Math.min(1, pw / Math.max(1, M.threatV(1))); // below 1 the sector is out of reach: Hull and damage come down to you
    armed = { op, k, hull: Math.max(1e-6, Math.pow(k, 1.25)), dmg: Math.max(0.12, Math.sqrt(k)), has: Object.fromEntries(op.mods.map(m => [m, true])) };
    try { G.newRun(); } finally { armed = null; }
    LL.Save.save(); LL.UI.banner('OPERATION ' + op.name.toUpperCase(), 2.4); play('weekly24'); return true;
  };
  const baseNew = G.newRun;
  G.newRun = (...a) => {
    G.wk = armed; const r = baseNew(...a), W = G.wk; if (!W) return r;
    const h = W.has, o = {};
    if (h.quick) o.spd = G.diff.spd * 1.25;
    if (h.crowd) o.spawn = G.diff.spawn * 1.4;
    if (h.officers) o.elite = (G.diff.elite || 0) + 0.12;
    G.diff = Object.assign({}, G.diff, o); return r;
  };
  const baseRecalc = G.recalc;
  G.recalc = initial => {
    const max0 = G.player ? G.player.maxHp : 0; baseRecalc(initial); const h = G.wk && G.wk.has, st = G.stats, P = G.player; if (!h || !st) return;
    if (h.glass) { st.dmg *= 1.5; st.maxHp = Math.max(1, Math.round(st.maxHp * 0.65)); if (P) { if (!initial && st.maxHp > max0) P.hp = Math.min(st.maxHp, P.hp); P.maxHp = st.maxHp; P.hp = Math.min(P.hp, st.maxHp); } }
    if (h.barrels) st.rate *= 1.25;
    if (h.light) { st.move *= 1.225; st.dashCd *= 0.75; }
    if (h.study) st.xpMul *= 1.4;
  };
  const baseHeal = G.heal; G.heal = n => baseHeal(G.wk && G.wk.has.ration ? n * 0.5 : n);
  const scale = (e, hp, dmg) => { e.hp *= hp; e.max *= hp; if (e.shieldMax) { e.shield *= hp; e.shieldMax *= hp; } e.dmg *= dmg; };
  const hullK = W => W.hull * (W.has.plated ? 1.5 : 1);
  const baseMake = E.make; E.make = (type, x, y) => { const e = baseMake(type, x, y), W = G.wk; if (W && e) scale(e, hullK(W), W.dmg); return e; };
  // spawn code writes a commander's Hull (and damage) over the values from E.make, so both are applied again here
  const baseBoss = E.spawnBoss;
  E.spawnBoss = (...a) => {
    const r = baseBoss(...a), W = G.wk, e = G.boss; if (!W || !e || e.wk24) return r; e.wk24 = true;
    const f = hullK(W) * (W.has.command ? 1.6 : 1); e.hp *= f; e.max *= f; e.dmg *= W.dmg * (W.has.command ? 1.15 : 1);
    for (const p of G.enemies) if (p.parent === e && !p.dead) { p.hp *= f; p.max *= f; } return r;
  };
  const baseMini = E.spawnMini; E.spawnMini = (...a) => { const n = G.enemies.length, r = baseMini(...a), W = G.wk; if (W) for (let i = n; i < G.enemies.length; i++) { const e = G.enemies[i]; if (e.mini) { const f = hullK(W); e.hp *= f; e.max *= f; } } return r; };
  const baseDeath = E.onDeath;
  E.onDeath = e => {
    baseDeath(e); const W = G.wk; if (!W || !W.has.volatile || e.boss || e.attached || G.state !== 'run' || G.shells.length > 40 || Math.random() >= 0.2) return;
    E.groundBlast(e.x, e.y, 75, 0.8, e.dmg * 0.8); G.shells[G.shells.length - 1].src = 'Volatile core';
  };
  const baseUpd = G.update;
  G.update = dt => { const t0 = G.time; baseUpd(dt); const R = G.q23; if (G.wk && G.wk.has.tempo && R && R.cd > 0.05 && G.time !== t0 && G.state === 'run') R.cd = Math.max(0.02, R.cd - dt); };
  const baseEnd = G.endRun;
  G.endRun = (...a) => {
    const W = G.wk; if (!W || W.done) return baseEnd(...a);
    W.done = true; const c = K.cur(), same = c.w === W.op.w, s = K.score(), rep = W.rep = { s, parts: K.scoreParts(), old: same ? c.best : 0, pay: null, late: !same };
    if (W.has.supply) G.run.scrap *= 2;
    if (same) { // a run that crosses Monday midnight belongs to no week
      c.n++; if (s > c.best) Object.assign(c, { best: s, wave: G.wave, k: G.kills, c: G.run.bossKills, op: M.operator().id }); rep.best = s > rep.old;
      if (!c.paid && G.wave >= K.GOAL) { c.paid = true; rep.pay = K.PAY; L.give(K.PAY); }
    }
    let r; try { r = baseEnd(...a); } finally { K.restore(); LL.Save.save(); }
    return r;
  };

  // =====================================================================================================
  // C. Controller vibration: Hull damage and commander kills
  // =====================================================================================================
  const buzz = (s, w, ms) => { const I = LL.Input; if (I.device === 'pad' && I.pad.on && S().settings.rumble) LL.Platform.rumble(I.pad.index, s, w, ms); };
  const baseHitP = G.onPlayerHit; G.onPlayerHit = (k, w, total, shield, hull0) => { if (baseHitP) baseHitP(k, w, total, shield, hull0); const f = U.clamp(total / Math.max(1, G.player.maxHp) * 3, 0.15, 1); buzz(f, f * 0.6, 90 + f * 130); };
  const baseKill = G.onBossKilled; G.onBossKilled = e => { const r = baseKill(e); buzz(0.9, 0.9, 420); return r; };

  // =====================================================================================================
  // D. Save
  // =====================================================================================================
  const okSus = (d, s) => {
    if (!s || typeof s !== 'object' || s.v !== 1 || !K.susModes.includes(s.mode) || !LL.SECTORS.some(x => x.id === s.sector) || !LL.DIFFICULTIES[s.diff] || !Array.isArray(s.w) || !s.w.length || !s.run || !Array.isArray(s.run.gear)) return null;
    const w = s.w.filter(x => x && LL.WEAPONS[x.id]).slice(0, LL.MAX_WEAPONS || 6).map(x => ({ id: x.id, lv: int(x.lv, 1, 5, 1), evo: x.evo === true && !!LL.EVOLVED[LL.WEAPONS[x.id].evo], sec: num(x.sec, 0, 10) })); if (!w.length) return null;
    const p = {}; for (const k in plain(s.p)) if (LL.PASSIVES[k]) p[k] = int(s.p[k], 1, LL.MAX_LV || 5, 1);
    const run = plain(s.run), R = flat(run);
    return {
      v: 1, at: num(s.at, 0, 1e15), mode: s.mode, sector: s.sector, diff: s.diff, endless: s.endless === true, wave: int(s.wave, 1, 1e5, 1), time: num(s.time, 0, 1e7), kills: int(s.kills, 0, 1e9),
      run: Object.assign(R, { gear: run.gear.filter(i => i && typeof i === 'object' && i.slot && i.id), scrap: num(run.scrap, 0, 1e15), mult: num(run.mult, 0.1, 1e6, 1), pushes: int(run.pushes, 0, 1e4), bossKills: int(run.bossKills, 0, 1e4), keys: int(run.keys, 0, 1e6), portal: int(run.portal, 1, 1e4, 1), parts: Array.isArray(run.parts) ? run.parts : [] }),
      w, p, syn: (Array.isArray(s.syn) ? s.syn : []).filter(k => LL.SYNERGIES[k]), hp: num(s.hp, 0.01, 1, 1), shield: num(s.shield, 0, 1e12), lvl: int(s.lvl, 1, 1e5, 1), xp: num(s.xp, 0, 1e12), revived: s.revived === true,
      free: int(s.free, 0, 99), rr: int(s.rr, 0, 1e4), lock: s.lock && typeof s.lock === 'object' ? s.lock : null, pend: int(s.pend, 0, 200), mini: int(s.mini, 0, 1e5), build: plain(s.build), cleared: int(s.cleared, 0, 1e5),
      dmg: (Array.isArray(s.dmg) ? s.dmg : []).filter(x => Array.isArray(x) && typeof x[0] === 'string').slice(0, 40).map(x => [x[0], num(x[1], 0, 1e300), int(x[2], 0, 1e12), int(x[3], 0, 1e12)]), l21: Object.assign(flat(s.l21), { raids: [] }), v18: flat(s.v18), f22: flat(s.f22), c25: LL.C25 ? LL.C25.cleanSus(s.c25) : null, c26: LL.C26 ? LL.C26.cleanSus(s.c26) : null, t27: LL.T27 ? LL.T27.cleanSus(s.t27) : null
    };
  };
  const okWeek = x => x && typeof x === 'object' && x.w > 0 ? { w: int(x.w, 1, 1e6), n: int(x.n, 0, 1e6), best: int(x.best, 0, 1e12), wave: int(x.wave, 0, 1e5), k: int(x.k, 0, 1e9), c: int(x.c, 0, 1e5), op: LL.OPERATORS[x.op] ? x.op : null, paid: x.paid === true } : null;
  K.sanitize = d => {
    d.sus = okSus(d, d.sus);
    const o = plain(d.wk); d.wk = { cur: okWeek(o.cur), h: (Array.isArray(o.h) ? o.h : []).map(okWeek).filter(Boolean).slice(0, K.KEEP), keep: o.keep && typeof o.keep === 'object' ? o.keep : null };
    try { K.restore(d); } catch (e) { d.wk.keep = null; }
    if (!LL.SECTORS.some(x => x.id === d.progress.sector)) d.progress.sector = 'foundry';
    if (!LL.DIFFICULTIES[d.settings.difficulty]) d.settings.difficulty = 'standard';
    if (!['sector', 'raid', 'swarm', 'dungeon', 'rush'].includes(d.settings.mode)) d.settings.mode = 'sector';
    if (!LL.PORTAL_WAVES.includes(d.settings.portalWave)) d.settings.portalWave = 1;
    d.settings.endless = d.settings.endless === true;
  };
})(window.LL);

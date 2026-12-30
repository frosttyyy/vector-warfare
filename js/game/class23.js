// VECTOR WARFARE v2.3.0 — class identity (LL.Q23): one field ability per Operator class on Q, and Marked Commanders.
// Loads after field22.js. Drawing is in js/render/draw23.js, screens in js/ui/ui21.js. Save field: d.q23 (additive, schema stays 20).
(function (LL) {
  const Q = LL.Q23 = {}, G = LL.G, E = LL.Enemies, U = LL.U, FX = LL.FX, St = LL.Status, V = LL.V19, C = LL.C18, S = () => LL.Save.data, TAU = U.TAU;
  const play = (n, a) => LL.Audio.play(n, a), now = () => G.time || 0;
  Q.d = () => S().q23;

  // =====================================================================================================
  // A. Class abilities. Damage is counted in Primary hits (LL.V19.hitRef), so an ability keeps pace with the build and never
  //    feeds on its own damage. Everything goes through G.hurtEnemy / G.blast, so commander gates and caps still apply.
  // =====================================================================================================
  Q.ABIL = {
    baseline: { name: 'Forward Post', cd: 22, dur: 8, txt: 'Plants a post for 8 seconds. Inside its ring you deal 20% more damage and repair 2.5% Hull per second.' },
    deadeye: { name: 'Kill Lane', cd: 18, dur: 6, txt: 'Marks a lane in your aim direction for 6 seconds. Every hostile in it takes an opening critical shot worth 10 Primary hits, then 35% more damage while it stays inside.' },
    vulcan: { name: 'Barrage Vent', cd: 16, dur: 3, txt: 'Empties your Heat into 3 seconds of extra fire: 60 rounds at half a Primary hit each, up to double at full Heat.' },
    bulwark: { name: 'Field Barrier', cd: 18, dur: 8, txt: 'Plants a barrier in front of you for 8 seconds. It stops up to 60 hostile rounds and holds ground units back, then bursts for 8 Primary hits. Commanders push through it.' },
    spectre: { name: 'Blackout', cd: 18, dur: 2.5, txt: 'For 2.5 seconds nothing can hit you and you move 60% faster. When it ends you land 8 strikes on hostiles nearby for 10 Primary hits each, at most 4 on one target.' },
    sapper: { name: 'Charge Line', cd: 14, dur: 1.4, txt: 'Lays six shaped charges in your aim direction. They go off in sequence for 7 Primary hits each and Rupture what they hit.' }
  };
  Q.N = { post: { r: 185, dmg: 0.2, heal: 0.025 }, lane: { len: 900, w: 150, dmg: 0.35, hits: 10 }, vent: { n: 60, hit: 0.5, arc: 0.32 }, bar: { len: 210, off: 74, hp: 60, r: 210, hits: 8 }, black: { move: 0.6, r: 430, n: 8, max: 4, hits: 10 }, line: { n: 6, gap: 95, r: 110, hits: 7, fuse: 0.4, step: 0.13 } };
  Q.key = () => (G.op && Q.ABIL[G.op.id] ? G.op.id : null);
  const hit = n => V.hitRef() * n, inLane = (L, e) => { const dx = e.x - L.x, dy = e.y - L.y, c = Math.cos(L.a), s = Math.sin(L.a), f = dx * c + dy * s; return f > -e.r && f < Q.N.lane.len + e.r && Math.abs(dy * c - dx * s) < Q.N.lane.w / 2 + e.r; };
  const fresh = () => ({ cd: 0, on: 0, rdy: false, post: null, lane: null, vent: null, bar: null, black: 0, line: [], used: 0, mark: null, mCd: 0, stage: 0 });

  const USE = {
    baseline(P) { G.q23.post = { x: P.x, y: P.y, t: Q.ABIL.baseline.dur }; FX.ring(P.x, P.y, '#cfd6dc', 10, Q.N.post.r, 0.4, 5); play('post23'); },
    deadeye(P) {
      const L = G.q23.lane = { x: P.x, y: P.y, a: P.face, t: Q.ABIL.deadeye.dur }; play('lane23'); G.shake(6, P.face + Math.PI);
      for (const e of G.enemies.slice()) if (!e.dead && !(e.arrT > 0) && inLane(L, e)) { FX.burst(e.x, e.y, '#ffe2a0', 6, 1.1); G.hurtEnemy(e, hit(Q.N.lane.hits), { crit: true, kx: Math.cos(L.a) * 200, ky: Math.sin(L.a) * 200 }); }
    },
    vulcan() { const R = G.v19, h = R ? R.heat / 100 : 0; if (R) { R.heat = 0; R.hot = 0; } G.q23.vent = { t: Q.ABIL.vulcan.dur, acc: 0, k: 1 + h, i: 0 }; play('vent23'); },
    bulwark(P) { const B = Q.N.bar; if (G.q23.bar) burstBar(); const a = P.face; G.q23.bar = { x: P.x + Math.cos(a) * B.off, y: P.y + Math.sin(a) * B.off, a, hp: B.hp, t: Q.ABIL.bulwark.dur, hitT: 0 }; FX.ring(P.x, P.y, '#c9a24a', P.r, 120, 0.3, 5); G.shake(5); play('barrier23'); },
    spectre(P) { G.q23.black = Q.ABIL.spectre.dur; P.inv = Math.max(P.inv, Q.ABIL.spectre.dur); St.pCleanse(''); FX.ring(P.x, P.y, '#b8c4c8', P.r, 130, 0.35, 4); FX.smoke(P.x, P.y, 6, '#4a5254', 18); play('black23'); },
    sapper(P) {
      const N = Q.N.line, L = G.q23.line; L.length = 0;
      for (let i = 0; i < N.n; i++) { const d = 80 + i * N.gap, x = P.x + Math.cos(P.face) * d, y = P.y + Math.sin(P.face) * d; if (x < G.B.x0 + 30 || y < G.B.y0 + 30 || x > G.B.x1 - 30 || y > G.B.y1 - 30) break; L.push({ x, y, t: N.fuse + i * N.step }); }
      if (!L.length) L.push({ x: P.x, y: P.y, t: N.fuse }); play('charge23');
    }
  };
  Q.use = () => {
    const R = G.q23, k = Q.key(); if (!R || !k || G.state !== 'run' || !G.player || G.player.hp <= 0) return false;
    if (R.cd > 0) { play('deny'); return false; }
    R.cd = Q.ABIL[k].cd; R.on = Q.ABIL[k].dur; R.rdy = false; R.used++; USE[k](G.player); return true;
  };
  const burstBar = () => { const b = G.q23.bar; if (!b) return; G.q23.bar = null; G.blast(b.x, b.y, Q.N.bar.r * G.stats.area, hit(Q.N.bar.hits), '#c9a24a', true); };
  const FLY = { microdrone: 1, drone: 1, pylon: 1 };
  Q.barSide = (b, x, y) => { const c = Math.cos(b.a), s = Math.sin(b.a), dx = x - b.x, dy = y - b.y; return [dx * c + dy * s, dy * c - dx * s]; }; // [in front, along]
  const tickBar = dt => {
    const b = G.q23.bar, h = Q.N.bar.len / 2; b.t -= dt; b.hitT -= dt;
    for (let i = G.eshots.length - 1; i >= 0; i--) {
      const s = G.eshots[i], [f, l] = Q.barSide(b, s.x, s.y); if (Math.abs(f) > 12 + s.r || Math.abs(l) > h + s.r) continue;
      b.hp--; FX.burst(s.x, s.y, '#ffcf6a', 3, 0.5, 0.2, 1.8); if (b.hitT <= 0) { b.hitT = 0.06; play('wallhit'); }
      G.eshots[i] = G.eshots[G.eshots.length - 1]; G.eshots.pop();
    }
    const c = Math.cos(b.a), s = Math.sin(b.a);
    for (const e of G.query(b.x, b.y, h + 60)) {
      if (e.dead || e.boss || e.attached || FLY[e.type] || e.hopT > 0) continue;
      const [f, l] = Q.barSide(b, e.x, e.y), m = 10 + e.r; if (Math.abs(f) >= m || Math.abs(l) >= h + e.r * 0.5) continue;
      const push = (f >= 0 ? m : -m) - f; e.x += c * push; e.y += s * push; // held on the side it came from
      if (e.state === 'lunge' && e.type === 'rammer') { e.state = 'recover'; e.t = 1.6; e.stunT = Math.max(e.stunT || 0, 1.2); b.hp -= 6; }
    }
    if (b.t <= 0 || b.hp <= 0) burstBar();
  };
  const tick = dt => {
    const R = G.q23, P = G.player, N = Q.N; if (!Q.key()) return;
    R.on = Math.max(0, R.on - dt);
    if (R.cd > 0) { R.cd = Math.max(0, R.cd - dt); if (!R.cd) play('ready23'); }
    if (R.post) { R.post.t -= dt; R.post.in = U.dist2(P.x, P.y, R.post.x, R.post.y) < N.post.r * N.post.r; if (R.post.in && P.hp > 0 && P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * N.post.heal * dt); if (R.post.t <= 0) R.post = null; }
    if (R.lane && (R.lane.t -= dt) <= 0) R.lane = null;
    if (R.vent) {
      const v = R.vent, rate = N.vent.n / Q.ABIL.vulcan.dur; v.t -= dt; v.acc += dt * rate;
      while (v.acc >= 1 && v.i < N.vent.n) {
        v.acc--; const sd = v.i++ % 2 ? 1 : -1, a = P.face + U.rand(-N.vent.arc, N.vent.arc), nx = -Math.sin(P.face) * sd * (P.r + 1), ny = Math.cos(P.face) * sd * (P.r + 1);
        if (G.shots.length < 900) G.shots.push(LL.Weapons.mkShot(P.x + nx + Math.cos(P.face) * 20, P.y + ny + Math.sin(P.face) * 20, a, 1150, hit(N.vent.hit) * v.k, 0.6, 4.5, 1, v.k > 1.5 ? '#ffd36b' : '#ff9a4a', 'heavy', G.rollCrit()));
        if (v.i % 4 === 0) play('vshot23');
      }
      P.recoil = Math.max(P.recoil || 0, 0.7); if (v.t <= 0) R.vent = null;
    }
    if (R.bar) tickBar(dt);
    if (R.black > 0) {
      R.black -= dt; P.inv = Math.max(P.inv, Math.min(0.12, Math.max(0, R.black)));
      if (R.black <= 0) {
        R.black = 0; const L = G.query(P.x, P.y, N.black.r).filter(e => !e.dead && !(e.arrT > 0)).sort((a, b) => U.dist2(P.x, P.y, a.x, a.y) - U.dist2(P.x, P.y, b.x, b.y)).slice(0, N.black.n);
        for (let i = 0; i < Math.min(N.black.n, L.length * N.black.max); i++) { const e = L[i % L.length]; if (e.dead) continue; FX.arc(P.x, P.y, e.x, e.y, '#dfe8ea', 0.22, 3); FX.burst(e.x, e.y, '#dfe8ea', 7, 1.1); G.hurtEnemy(e, hit(N.black.hits), { crit: G.rollCrit() }); }
        P.inv = Math.max(P.inv, 0.35); FX.ring(P.x, P.y, '#dfe8ea', P.r, 190, 0.35, 5); G.shake(L.length ? 7 : 2); play('strike23');
      }
    }
    for (let i = R.line.length - 1; i >= 0; i--) { const c = R.line[i]; if ((c.t -= dt) > 0) continue; R.line.splice(i, 1); G.blast(c.x, c.y, N.line.r * G.stats.area, hit(N.line.hits), '#d9a23a', i % 2 === 0, ['rupture', 4, 2]); G.shake(4); }
  };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => { const R = G.q23; if (R && e) { if (R.post && R.post.in) dmg *= 1 + Q.N.post.dmg; if (R.lane && inLane(R.lane, e)) dmg *= 1 + Q.N.lane.dmg; } return baseHurt(e, dmg, o); };
  const baseMove = G.updatePlayer;
  G.updatePlayer = dt => { // Blackout: extra ground covered on top of the normal step, before the border and cover push it back
    const R = G.q23, P = G.player; if (R && R.black > 0 && P.dashT <= 0) { P.x += (P.vx || 0) * Q.N.black.move * dt; P.y += (P.vy || 0) * Q.N.black.move * dt; } baseMove(dt);
  };
  Q.clearField = () => { const R = G.q23; if (R) { R.post = R.lane = R.vent = R.bar = null; R.line.length = 0; R.on = 0; } };

  // =====================================================================================================
  // B. Marked Commanders. A commander that destroys you takes a callsign, a scar and one extra attack. It comes back in a later
  //    run, tougher for every time it has won, and pays a bounty when it falls. At most Q.MAX are kept; the oldest one goes.
  // =====================================================================================================
  Q.MAX = 5; Q.CALLS = ['SEXTON', 'IRONJAW', 'HANGMAN', 'CINDER', 'STONEWALL', 'SCRAPPER', 'FOREMAN', 'DEADBOLT', 'RATCHET', 'QUARRY', 'TALLOW', 'GRINDSTONE', 'UNDERTAKER', 'LONGSHOT', 'BREAKWATER', 'COLDIRON'];
  Q.EXTRA = {
    bracket: { name: 'Bracket fire', txt: 'Shells land on four sides of you, then in the middle.' },
    lances: { name: 'Pinning lances', txt: 'Three beams fan out from it with you in the centre.' },
    hounds: { name: 'Seeker pack', txt: 'Four slow-turning missiles. A hard turn or a dash shakes them.' }
  };
  Q.markOn = () => !G.lab && !G.rush && (G.mode === 'sector' || G.mode === 'swarm' || G.mode === 'dungeon');
  const defOf = id => LL.BOSSES.find(b => b.id === id) || (id === 'architect' ? { id, name: 'THE FURNACE ARCHITECT', hp: 5000 } : null);
  Q.bossName = id => (defOf(id) || { name: id }).name;
  Q.bounty = m => ({ scrap: Math.round(400 * (1 + 0.5 * (m.k - 1)) * Math.min(4, Math.max(1, (LL.DIFFICULTIES[S().settings.difficulty] || {}).scrap || 1))), keys: 2 + m.k, designs: 4 + 2 * m.k, solar: m.k, voidc: m.k });
  const dress = e => { // turn a freshly spawned commander into its marked self, if it has one
    const R = G.q23; if (!R || !e || e.raid || e.marked || R.mark || !Q.markOn()) return;
    const m = Q.d().m.find(x => x.b === e.bossId); if (!m) return;
    R.mark = m; R.mCd = 7; e.marked = m; const f = 1.1 + 0.1 * m.k; e.hp *= f; e.max *= f; for (const p of G.enemies) if (p.parent === e && !p.dead) { p.hp *= f; p.max *= f; }
    e.name = m.n + ' — ' + Q.bossName(m.b); if (LL.UI.nameplate) LL.UI.nameplate(e.name, 'Marked commander · Beat you ' + (m.k === 1 ? 'once' : m.k + ' times')); play('marked23');
  };
  const baseBoss = E.spawnBoss;
  E.spawnBoss = (...a) => {
    const R = G.q23; let sc = null, keep = null;
    if (R && !R.mark && !R.swap && Q.markOn() && !G.dg && Q.d().m.length) { // no natural match this time: sometimes it hunts you down anyway
      const list = G.sector.bosses, id = list[Math.max(0, Math.floor(G.wave / 5) - 1) % list.length], cur = defOf(id);
      if (!Q.d().m.some(m => m.b === id) && (Math.random() < 0.35 || R.missed)) {
        const m = Q.d().m.find(x => { const d = defOf(x.b); return d && x.b !== 'architect' && (list.includes(x.b) || (!d.raidClass && d.hp <= cur.hp * 1.5)); });
        if (m) { sc = G.sector; keep = list; sc.bosses = [m.b]; R.swap = true; }
      }
      R.missed = true;
    }
    let r; try { r = baseBoss(...a); } finally { if (sc) sc.bosses = keep; }
    if (!G.dg) dress(G.boss); return r;
  };
  const D = LL.Dungeon;
  if (D && D.spawnBoss) { const baseDS = D.spawnBoss; D.spawnBoss = (...a) => { const r = baseDS(...a), e = G.boss; if (e) { if (LL.UI.nameplate) LL.UI.nameplate(e.name, 'Sanctum commander · Depth ' + G.dg.depth); dress(e); } return r; }; } // the plate used the name from before the Sanctum swap
  if (D && D.enter) { const baseEnter = D.enter; D.enter = (...a) => { Q.clearField(); return baseEnter(...a); }; }
  const basePush = G.choosePush; G.choosePush = (...a) => { Q.clearField(); return basePush(...a); };

  const tickMark = dt => {
    const e = G.boss, R = G.q23, P = G.player; if (!e || e.dead || !e.marked || e.arrT > 0 || e.phInv > G.time) return;
    if ((R.mCd -= dt) > 0) return; R.mCd = e.phase === 2 ? 6 : 8;
    const k = e.marked.x, dmg = e.dmg * 0.8, base = { owner: e, col: '#ff4d3a' };
    if (k === 'bracket') { for (let i = 0; i < 5; i++) { const a = i / 4 * TAU + Math.PI / 4, d = i < 4 ? 165 : 0; C.tele(Object.assign({ k: 'circle', x: U.clamp(P.x + Math.cos(a) * d, G.B.x0 + 60, G.B.x1 - 60), y: U.clamp(P.y + Math.sin(a) * d, G.B.y0 + 60, G.B.y1 - 60), r: 82, T: i < 4 ? 1.15 : 1.75, dmg }, base)); } play('barrage'); }
    else if (k === 'lances') { const a0 = Math.atan2(P.y - e.y, P.x - e.x); for (let i = -1; i <= 1; i++) C.tele(Object.assign({ k: 'line', x: e.x, y: e.y, a: a0 + i * 0.3, len: 1300, w: 44, T: 1.2, dmg, snd: 'raillance' }, base)); play('lock'); }
    else { const a0 = Math.atan2(P.y - e.y, P.x - e.x); for (let i = 0; i < 4; i++) C.tele(Object.assign({ k: 'missile', x: e.x, y: e.y, a: a0 + (i - 1.5) * 0.5, spd: 240, turn: 1.4, life: 5, T: 0.6 + i * 0.15, dmg: dmg * 0.9 }, base)); play('lock'); }
  };

  const baseKilled = G.onBossKilled;
  G.onBossKilled = e => {
    const r = baseKilled(e), m = e && e.marked; if (!m) return r;
    const d = Q.d(), i = d.m.indexOf(m); if (i < 0) return r; d.m.splice(i, 1); d.won++;
    const p = Q.bounty(m), ac = S().account; G.run.scrap += p.scrap; ac.keys += p.keys; G.run.keys += p.keys; ac.designs += p.designs; ac.solar = (ac.solar || 0) + p.solar; ac.voidc = (ac.voidc || 0) + p.voidc;
    G.q23.paid = { n: m.n, p }; LL.UI.banner(m.n + ' — BOUNTY PAID', 2); LL.UI.toast('Bounty: +' + p.scrap + ' Scrap, +' + p.keys + ' Keys, +' + p.designs + ' Designs, +' + p.solar + ' Divine, +' + p.voidc + ' Void'); play('bounty23'); LL.Save.save();
    return r;
  };
  // the commander that landed the last hit, or most of the damage in the last five seconds
  Q.killer = () => {
    const e = G.boss; if (!e || e.dead || e.raid || !Q.markOn()) return null;
    const c = LL.R206.recap(); if (c.cause !== 'hit') return null; const n = G.nameOf(e), by = c.rows.filter(x => x.w === n).reduce((a, x) => a + x.d, 0);
    return c.last.w === n || by > c.total * 0.5 ? e : null;
  };
  const baseEnd = G.endRun;
  G.endRun = (kind, ...a) => {
    let rec = null;
    try {
      const e = kind === 'dead' ? Q.killer() : null, d = Q.d();
      if (e && defOf(e.bossId)) {
        let m = e.marked && d.m.includes(e.marked) ? e.marked : d.m.find(x => x.b === e.bossId);
        if (m) m.k = Math.min(5, m.k + 1);
        else { const used = d.m.map(x => x.n), free = Q.CALLS.filter(n => !used.includes(n)); m = { b: e.bossId, n: U.pick(free), x: U.pick(Object.keys(Q.EXTRA)), k: 1, s: Math.floor(Math.random() * 1e6), w: G.dg ? G.dg.depth : G.wave, md: G.mode, t: Date.now() }; d.m.push(m); while (d.m.length > Q.MAX) d.m.shift(); }
        rec = m;
      }
    } catch (err) { console.warn('marked commander', err); }
    if (G.q23) G.q23.took = rec; return baseEnd(kind, ...a);
  };

  // =====================================================================================================
  // C. Hull damage stages: 0 sound, 1 below 70%, 2 below 45%, 3 below 25%. draw23.js draws them; a new stage throws a plate.
  // =====================================================================================================
  Q.STAGE = [0.7, 0.45, 0.25];
  const tickHull = dt => {
    const R = G.q23, P = G.player, h = P.hp / Math.max(1, P.maxHp); let s = 0; while (s < 3 && h < Q.STAGE[s]) s++;
    if (s < R.stage && h < Q.STAGE[s] + 0.05) s = R.stage; // 5% of slack so regeneration at the edge does not flicker
    if (s > R.stage) { FX.burst(P.x, P.y, '#ffb04a', 8 + s * 4, 1.2, 0.5, 3); FX.smoke(P.x, P.y, 2 + s * 2, '#2e2a27', 14); play('plate23'); }
    R.stage = s; if (!s || P.hp <= 0) return;
    if (Math.random() < dt * [0, 1.5, 5, 10][s]) { const a = Math.random() * TAU, v = U.rand(60, 190); FX.add({ x: P.x + Math.cos(a) * P.r * 0.7, y: P.y + Math.sin(a) * P.r * 0.7, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.3, max: 0.3, size: 1.8, color: s > 2 ? '#ff6a3a' : '#ffd08a', drag: 3, kind: 'streak' }); }
    if (s > 1 && Math.random() < dt * (s > 2 ? 7 : 3)) FX.smoke(P.x - Math.cos(P.face) * P.r * 0.6, P.y - Math.sin(P.face) * P.r * 0.6, 1, '#2b2724', s > 2 ? 13 : 9);
  };

  // =====================================================================================================
  // D. Hooks, milestone, save
  // =====================================================================================================
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.q23 = fresh(); const r = baseNew(...a); if (LL.D23) LL.D23.readGear(); return r; };
  const baseUpd = G.update;
  G.update = dt => { const t0 = now(); baseUpd(dt); if (!G.q23 || G.state !== 'run' || now() === t0) return; tick(dt); if (G.state !== 'run') return; tickMark(dt); tickHull(dt); };
  LL.L21.MILES.push({ id: 'mark5', grp: 'sector', name: 'Settled scores', txt: 'Destroy 5 Marked Commanders.', val: () => Q.d().won, goal: 5, pay: { keys: 5, solar: 8, voidc: 8 } });

  Q.sanitize = d => {
    const o = d.q23 && typeof d.q23 === 'object' ? d.q23 : {}, n = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v || 0))), seen = {};
    const m = (Array.isArray(o.m) ? o.m : []).filter(x => x && typeof x === 'object' && defOf(x.b) && x.b !== 'crucible' && !seen[x.b] && (seen[x.b] = 1)).slice(-Q.MAX)
      .map(x => ({ b: x.b, n: Q.CALLS.includes(x.n) ? x.n : Q.CALLS[0], x: Q.EXTRA[x.x] ? x.x : 'bracket', k: n(x.k, 1, 5), s: n(x.s, 0, 1e6), w: n(x.w, 1, 1e6), md: ['sector', 'swarm', 'dungeon'].includes(x.md) ? x.md : 'sector', t: n(x.t, 0, 1e14) }));
    d.q23 = { m, won: n(o.won, 0, 1e9) };
  };
})(window.LL);

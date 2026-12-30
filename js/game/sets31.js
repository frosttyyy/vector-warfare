// VECTOR WARFARE v2.7.0 — tactical sets with the newer equipment: a signature weapon and a signature artifact count as pieces six and seven.
// They join once two gear pieces of the set are worn, so nobody gets a 2-piece bonus from a weapon alone. Bonuses at 2 and 4 stay as they were; 6 and 7 are new.
// The weapon counts as Primary or Secondary, the artifact as Primary or support. Loads after move27.js.
(function (LL) {
  const { G, U, FX } = LL, L = LL.Loadout, B = LL.B19, A20 = LL.A20, A18 = LL.A18, St = LL.Status, Wp = LL.Weapons;
  const S = () => LL.Save.data, play = (...a) => LL.Audio.play(...a);
  const N = LL.SET31 = {
    join: 2, wep: 1.6, off6: 1.3, off7: 1.3,
    fire: { cd: 12, n: 10, r: 160, dmg: 1.2, gap: 0.16, fall: 0.55 }, mark: { cd: 4, n: 5, r: 900, dmg: 3 }, live: { cd: 8, r: 500, n: 24, dmg: 1.8, links: 3 },
    quake: { r: 320, dmg: 2, hull: 0.4, stun: 1 }, rush: { max: 35, n: 24 }, hive: { drones: 4, cd: 10, each: 4 }, front: { cd: 12, r: 520, freeze: 1.5, dmg: 1.5 }
  };
  const def = { // weapon, artifact, the text of the two new bonuses
    harbinger: ['mortar', 'demo', '+25% damage. Hammerfall deals +60% damage.', 'Firestorm: every 12s, 10 shells fall on the hostiles around you. Each burns a 160px area for 120% ATK.'],
    sable: ['chrono', 'gunsight', '+15% crit chance and +25% crit damage. Ballista deals +60% damage.', 'Kill Order: a dash marks the 5 toughest hostiles within 900px. Each takes a certain crit for 300% ATK (4s cooldown).'],
    conduit: ['arcwelder', 'breaker', '+25% damage to hostiles carrying a status. ' + LL.WEAPONS.arcwelder.name + ' deals +60% damage.', 'Grid Strike: every 8s, lightning hits every hostile within 500px that carries a status for 180% ATK and Shocks it.'],
    ironclad: ['repulsor', 'bulkhead', '+20% Max Hull and +6% damage reduction. Stand Clear deals +60% damage.', 'Hull Quake: each time the 8s shield renews, a 320px shockwave deals 200% ATK plus 40% of your Max Hull and stuns for 1s.'],
    overrun: ['scatter', 'cyclic', '+15% fire rate. Momentum stacks up to 35. Doorkicker deals +60% damage.', 'Full Send: the Momentum nova fires 24 more rounds and gives the Dash straight back.'],
    hivelink: ['seeker', 'governor', '+25% damage from non-Primary weapons. Four escort drones instead of two. Hornet Nest deals +60% damage.', 'Swarm Call: every 10s, each escort drone launches 4 homing missiles.'],
    glacier: ['cryo', 'ablative', '+20% damage to Chilled hostiles. Shatter bursts reach 190px. Cold Snap deals +60% damage.', 'Cold Front: every 12s, a 520px wave freezes hostiles for 1.5s and deals 150% ATK. Commanders are Chilled instead.']
  };
  for (const [k, [wep, art, b6, b7]] of Object.entries(def)) Object.assign(LL.SETS[k], { wep, art, b6, b7, max: 7 });
  L.setTiers = d => [[2, d.b2], [4, d.b4], [6, d.b6], [7, d.b7]].filter(x => x[1]);

  // which pieces of a set are worn: { gear, weapon, art, n }
  const items = sv => { sv = sv || S(); const w = sv.inventory.find(i => i.id === sv.armory.equipped.weapon), s = A18.secItem(sv), main = sv === S(); return { w: [w, s].filter(Boolean).map(i => i.weapon), a: main ? A20.allArts().map(a => a.id) : [] }; };
  const base = L.setCounts;
  L.setParts = (k, sv) => { const d = LL.SETS[k], gear = base(sv)[k] || 0, e = items(sv), weapon = e.w.includes(d.wep), art = e.a.includes(d.art); return { gear, weapon, art, n: gear + (gear >= N.join ? weapon + art : 0) }; };
  L.setCounts = sv => { const c = base(sv), e = items(sv); for (const k in c) if (c[k] >= N.join) c[k] += e.w.includes(LL.SETS[k].wep) + e.a.includes(LL.SETS[k].art); return c; };

  const basePM = L.powerMods; L.powerMods = sv => { const p = basePM(sv), c = L.setCounts(sv); for (const k in c) { if (c[k] >= 6) { if (k === 'ironclad') { p.def *= 1.2; p.off *= 1.15; } else p.off *= N.off6; } if (c[k] >= 7) p.off *= N.off7; } return p; };
  // ---------------- in a run ----------------
  const n = k => (G.sets && G.sets[k]) || 0, six = k => n(k) >= 6, sev = k => n(k) >= 7;
  const near = (x, y, r) => G.query(x, y, r).filter(e => !e.dead && !e.attached && U.dist2(x, y, e.x, e.y) < (r + e.r) ** 2), atk = m => (60 * G.stats.dmg + G.wave * 5) * m;
  const baseStart = L.start; L.start = () => { baseStart(); G.s31 = { t: {}, shells: [], lines: [], waves: [], w: {} }; for (const k in def) if (six(k)) G.s31.w[def[k][0]] = 1; };
  const ready = (k, cd, dt) => { const t = G.s31.t; if (t[k] === undefined) t[k] = cd * 0.5; return (t[k] -= dt) <= 0; };
  const baseApply = L.applyStats; L.applyStats = st => {
    if (six('sable')) { st.crit += 0.15; st.critMul += 0.25; } if (six('ironclad')) { st.maxHp = Math.round(st.maxHp * 1.2); st.armor = Math.min(0.75, st.armor + 0.06); } if (six('overrun')) st.rate *= 1.15; baseApply(st);
  };
  const baseMod = L.modHit; L.modHit = (e, dmg, o) => {
    dmg = baseMod(e, dmg, o); if (!G.s31) return dmg; const w = G.tpCtx; if (w && G.s31.w[w.id]) dmg *= N.wep;
    if (six('harbinger')) dmg *= 1.25; if (six('conduit') && L.statusCount(e) >= 1) dmg *= 1.25; if (six('hivelink') && w && w !== G.weapons[0]) dmg *= 1.25; if (six('glacier') && (e.chillT > 0 || e.frozenT > 0)) dmg *= 1.2; return dmg;
  };
  let deep = 0; // a shattered hostile can shatter its neighbours, four steps at most
  const baseKill = L.onKill; L.onKill = e => {
    const ld = G.ld, m = ld && ld.mom; baseKill(e); if (!G.s31 || !ld) return;
    if (six('overrun') && m >= 20) ld.mom = Math.min(N.rush.max, m + 1);
    if (six('glacier') && (e.chillT > 0 || e.frozenT > 0) && !e.boss && deep < 4) { deep++; try { for (const q of near(e.x, e.y, 190 * G.stats.area)) if (q !== e && U.dist2(e.x, e.y, q.x, q.y) >= (130 * G.stats.area + q.r) ** 2) { q.chillT = Math.max(q.chillT || 0, 2 * G.stats.chill); G.hurtEnemy(q, 40 * G.stats.dmg + G.wave * 3, { silent: true, blast: true }); } } finally { deep--; } }
  };
  const baseDash = L.onDash; L.onDash = () => {
    const nova = G.ld && G.ld.momReady; baseDash(); const P = G.player, R = G.s31; if (!R) return;
    if (sev('overrun') && nova) { for (let i = 0; i < N.rush.n; i++) { const s = Wp.mkShot(P.x, P.y, (i + 0.5) / N.rush.n * U.TAU, 1050, 50 * G.stats.dmg + G.wave * 4, 0.75, 3.4, 3, '#ff8a5a', 'bolt', G.rollCrit()); s.hits = new Set(); G.shots.push(s); } R.again = 1; FX.ring(P.x, P.y, '#ff8a5a', P.r, 240, 0.35, 4); }
    if (sev('sable') && !(R.markT > G.time)) { const M = N.mark, l = near(P.x, P.y, M.r).sort((a, b) => b.hp - a.hp).slice(0, M.n); if (l.length) { R.markT = G.time + M.cd; l.forEach((e, i) => R.lines.push({ e, t: 0.18 + i * 0.07, T: 0.18 + i * 0.07, x: P.x, y: P.y })); play('lock'); } }
  };
  const quake = () => { const P = G.player, Q = N.quake, r = Q.r * G.stats.area; G.s31.waves.push({ k: 0, x: P.x, y: P.y, r, t: 0.55, T: 0.55, a: Math.random() * 6 }); G.shake(5); for (const e of near(P.x, P.y, r)) { const a = Math.atan2(e.y - P.y, e.x - P.x); G.hurtEnemy(e, atk(Q.dmg) + P.maxHp * Q.hull, { silent: true, blast: true, kx: Math.cos(a) * 240, ky: Math.sin(a) * 240 }); if (!e.dead && !e.boss) e.stunT = Math.max(e.stunT || 0, Q.stun); } play('bastionB'); };
  const baseUpd = L.update; L.update = dt => {
    const ld = G.ld, iron = ld && ld.ironT; baseUpd(dt); const P = G.player, R = G.s31; if (!R || !P || !ld) return;
    if (R.again && !(P.dashT > 0)) { R.again = 0; P.dashCd = 0; }
    if (sev('ironclad') && ld.ironT > iron) quake();
    if (sev('harbinger') && ready('fire', N.fire.cd, dt)) { const F = N.fire, l = near(P.x, P.y, 720); if (l.length) { R.t.fire = F.cd; for (let i = 0; i < F.n; i++) { const e = l[Math.random() * l.length | 0], a = Math.random() * U.TAU, d = Math.random() * 50; R.shells.push({ x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, w: i * F.gap, t: F.fall }); } play('battery'); } }
    if (sev('conduit') && ready('live', N.live.cd, dt)) { const V = N.live, l = near(P.x, P.y, V.r).filter(e => L.statusCount(e) >= 1).slice(0, V.n); if (l.length) { R.t.live = V.cd; let q = P; l.forEach((e, i) => { FX.arc(i % V.links ? q.x : P.x, i % V.links ? q.y : P.y, e.x, e.y, '#bdf4f6', 0.26); FX.arc(e.x, e.y - 260, e.x, e.y, '#8fd6d8', 0.2); G.hurtEnemy(e, atk(V.dmg) * G.stats.zap, { silent: true, kind: 'arc' }); St.apply(e, 'shock', 3); q = e; }); play('tesla'); } }
    if (six('hivelink')) { const at = k => { const a = ld.droneA + k * U.TAU / 4; return [P.x + Math.cos(a) * 46, P.y + Math.sin(a) * 46]; }; R.dt = (R.dt || 0) - dt; if (R.dt <= 0) { R.dt = 0.6; for (const k of [1, 3]) { const [x, y] = at(k), t = Wp.nearest(x, y, 620); if (t) G.shots.push(Wp.mkShot(x, y, Math.atan2(t.y - y, t.x - x), 1150, 32 * G.stats.dmg + G.wave * 2.5, 0.7, 2.6, 0, '#b9e86a', 'bolt', G.rollCrit())); } }
      if (sev('hivelink') && ready('hive', N.hive.cd, dt) && Wp.nearest(P.x, P.y, 800)) { R.t.hive = N.hive.cd; for (let k = 0; k < N.hive.drones; k++) { const [x, y] = at(k), a0 = Math.atan2(y - P.y, x - P.x); for (let j = 0; j < N.hive.each; j++) { const m = Wp.mkShot(x, y, a0 + (j - 1.5) * 0.35, 360, 45 * G.stats.dmg + G.wave * 4, 2.4, 3.2, 0, '#b9e86a', 'missile', G.rollCrit()); m.blastR = 60 * G.stats.area; m.boomCol = '#b9e86a'; G.shots.push(m); } } play('hydra'); } }
    if (sev('glacier') && ready('front', N.front.cd, dt)) { const F = N.front, r = F.r * G.stats.area, l = near(P.x, P.y, r); if (l.length) { R.t.front = F.cd; R.waves.push({ k: 1, x: P.x, y: P.y, r, t: 0.9, T: 0.9, a: Math.random() * 6 }); for (const e of l) { G.hurtEnemy(e, atk(F.dmg), { silent: true, blast: true }); St.apply(e, 'chill', 3 * G.stats.chill); if (!e.dead) { St.apply(e, 'freeze', F.freeze); if (l.length < 40) FX.burst(e.x, e.y, '#dfeef4', 3, 0.7); } } play('whiteout'); } }
    for (let i = R.waves.length - 1; i >= 0; i--) if ((R.waves[i].t -= dt) <= 0) R.waves.splice(i, 1);
    for (let i = R.shells.length - 1; i >= 0; i--) { const s = R.shells[i]; if (s.w > 0) { s.w -= dt; continue; } if ((s.t -= dt) > 0) continue; R.shells.splice(i, 1); G.blast(s.x, s.y, N.fire.r * G.stats.area, atk(N.fire.dmg), '#ff7a2a', false, ['scorch', 3, 1.2]); }
    for (let i = R.lines.length - 1; i >= 0; i--) { const s = R.lines[i]; if ((s.t -= dt) > -0.16) { if (s.t <= 0 && !s.hit) { s.hit = 1; s.ex = s.e.x; s.ey = s.e.y; if (!s.e.dead) { G.hurtEnemy(s.e, atk(N.mark.dmg) * G.stats.critMul, { crit: true }); FX.burst(s.ex, s.ey, '#c8dcff', 10, 1.2); } play('slug'); } continue; } R.lines.splice(i, 1); }
  };
  const baseDraw = L.draw; L.draw = c => {
    baseDraw(c); const R = G.s31, P = G.player, ld = G.ld; if (!R || !ld) return;
    for (const v of R.waves) { // Cold Front: a crest of ice blades racing outward. Hull Quake: buckled deck plates thrown up in two rows
      const u = 1 - v.t / v.T, e = 1 - (1 - u) ** 3, al = Math.min(1, (1 - u) * 1.8), nn = v.k ? 54 : 26; c.save(); c.translate(v.x, v.y);
      for (let row = 0; row < 2; row++) for (let i = 0; i < nn; i++) {
        const h = Math.abs(Math.sin(i * 12.9898 + row * 78.233 + v.a)), a = v.a + (i + row * 0.5) * U.TAU / nn, d = P.r + (v.r - P.r) * e * (row ? 0.74 : 0.94) + h * 14, ca = Math.cos(a), sa = Math.sin(a), len = v.k ? 26 + h * 46 : 20 + h * 16, wd = v.k ? 5 + h * 6 : 15 + h * 7; c.globalAlpha = al * (row ? 0.55 : 1);
        const x = ca * d, y = sa * d; c.beginPath();
        if (v.k) { c.moveTo(x - sa * wd, y + ca * wd); c.lineTo(x + ca * len, y + sa * len); c.lineTo(x + sa * wd, y - ca * wd); c.lineTo(x - ca * len * 0.35, y - sa * len * 0.35); c.closePath(); c.fillStyle = i % 3 ? '#bfe3f0' : '#eef9fd'; c.fill(); c.beginPath(); c.moveTo(x + ca * len, y + sa * len); c.lineTo(x + sa * wd, y - ca * wd); c.lineTo(x - ca * len * 0.35, y - sa * len * 0.35); c.closePath(); c.fillStyle = '#6fa6c0'; c.fill(); }
        else { const q = len * 0.5; c.moveTo(x - sa * wd - ca * q, y + ca * wd - sa * q); c.lineTo(x - sa * wd * 0.8 + ca * q, y + ca * wd * 0.8 + sa * q); c.lineTo(x + sa * wd * 0.8 + ca * q, y - ca * wd * 0.8 + sa * q); c.lineTo(x + sa * wd - ca * q, y - ca * wd - sa * q); c.closePath(); c.fillStyle = i % 2 ? '#59615a' : '#434a45'; c.fill(); c.strokeStyle = '#c8d2c4'; c.lineWidth = 1.4; c.stroke(); }
      }
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.6; FX.drawGlow(c, v.k ? '#9fd0e4' : '#ffb870', 0, 0, v.r * e); c.restore();
    }
    if (R.shells.length || R.lines.length || six('hivelink')) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const s of R.shells) if (s.w <= 0) { const k = 1 - s.t / N.fire.fall, y = s.y - (1 - k) * 420, x = s.x + (1 - k) * 90; const g = c.createLinearGradient(x + 26, y - 120, x, y); g.addColorStop(0, 'rgba(255,110,30,0)'); g.addColorStop(1, 'rgba(255,196,110,.95)'); c.strokeStyle = g; c.lineWidth = 6; c.beginPath(); c.moveTo(x + 26, y - 120); c.lineTo(x, y); c.stroke(); FX.drawGlow(c, '#ff9a4a', x, y, 20); c.strokeStyle = 'rgba(255,122,42,' + 0.6 * k + ')'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * U.TAU / 8, r = 70 * (1.5 - k * 0.5); c[i ? 'lineTo' : 'moveTo'](s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); } c.stroke(); }
      for (const s of R.lines) { const e = s.hit ? { x: s.ex, y: s.ey } : s.e; if (s.hit) { const a = 1 + s.t / 0.16; c.strokeStyle = 'rgba(200,220,255,' + a + ')'; c.lineWidth = 5 * a + 1; } else { c.strokeStyle = 'rgba(125,155,214,.35)'; c.lineWidth = 1; const r = e.r + 8 + 40 * s.t / s.T; c.strokeRect(e.x - r, e.y - r, r * 2, r * 2); } c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(e.x, e.y); c.stroke(); }
      if (six('hivelink')) for (const k of [1, 3]) { const a = ld.droneA + k * U.TAU / 4, x = P.x + Math.cos(a) * 46, y = P.y + Math.sin(a) * 46; FX.drawGlow(c, '#b9e86a', x, y, 14); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#1b1f17'; c.strokeStyle = '#b9e86a'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 6; i++) { const b = i / 6 * U.TAU + G.time; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * 6, y + Math.sin(b) * 6); } c.closePath(); c.fill(); c.stroke(); c.globalCompositeOperation = 'lighter'; }
      c.restore();
    }
  };
})(window.LL);

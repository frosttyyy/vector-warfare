// VECTOR WARFARE v2.7.0 — what the Crossfire web does in a match (LL.W28). Loads after arms27.js and before move27.js.
// Node data and plain stats are in tree20.js; this file holds every node with a mechanic. G.meta.t20.w = { node id: rank }.
// Damage over time of the web is a pool per hostile (e.w28.p, spent over e.w28.t seconds). It is filled from the damage a hit really dealt,
// so armour and commander rules are paid once. Extra hits (proc) never start other extra hits.
(function (LL) {
  const W = LL.W28 = {}, G = LL.G, U = LL.U, L = LL.Loadout, St = LL.Status, FX = LL.FX, Wp = LL.Weapons;
  const N = W.N = {
    pilot: 0.2, wound: 0.8, woundP: 0.08, dotT: 3, tick: 0.5, kindle: 0.04, fever: 2, term: 0.6, termAt: 0.35, incR: 260, incN: 3,
    follow: 0.02, followN: 3, followT: 2, eyes: 0.4, eightK: 2, eight: 8, mist: 0.02, mistMax: 15, mistT: 5,
    ricP: 0.08, ricK: 0.4, ricR: 240, crowd: 0.02, crowdN: 6, crowdR: 140, afterT: 0.4, afterK: 0.35, domK: 0.3, domR: 120,
    shK: 0.06, shR: 110, shCd: 0.12, conK: 0.06, conR: 110, conN: 4, sick: 0.2,
    trailK: 0.6, trailR: 34, trailT: 1.8, gap: 26, leech: 0.005, leechCap: 0.25,
    momK: 0.05, momCap: 0.12, momSh: 0.04, still: 1, stillTake: 0.25,
    shield: 0.08, shieldWait: 4, glass: 6, glassR: 320, glassCd: 3, wind: 0.25, windT: 3, windCd: 25, windAt: 0.35, moveDr: 0.15, procs: 14
  };
  const w = () => G.meta && G.meta.t20 && G.state === 'run' ? G.meta.t20.w : null, stat = k => (G.meta && G.meta.t20 && G.meta.t20.o[k]) || 0;
  const fresh = () => ({ hits: 0, mist: 0, mistT: 0, sh: 0, after: [], trail: [], tx: 1e9, ty: 1e9, tk: 0, dot: 0, leech: 0, still: 0, glass: 0, wind: 0, windCd: 0, n: N.procs, moving: false });
  const R = () => G.w28 || (G.w28 = fresh());
  const atk = () => { const p = G.weapons && G.weapons[0]; return (p ? Wp.stats(p).dmg : 20) * G.stats.dmg; };
  const near = (x, y, r, f) => { for (const e of G.query(x, y, r)) if (!e.dead && U.dist2(x, y, e.x, e.y) < (r + e.r) ** 2) f(e); };

  St.DEF.sear = { name: 'Smouldering', color: '#ff9a3c', desc: 'Takes damage over time from Crossfire.' };
  St.DEF.sick = { name: 'Infected', color: '#a9d14a', take: N.sick, desc: 'Takes 20% more damage. From Epidemic.' };
  St.DEF.cinder = { name: 'On burning ground', color: '#e0702a', desc: 'Slowed by 30%. From Walking Fire.' };
  if (LL.A20 && LL.A20.STATUS) LL.A20.STATUS.push(['sear', 'Smouldering', '#ff9a3c', 'Takes damage over time, taken from the hits that caused it. From the Slow Burn path of Crossfire.'], ['sick', 'Infected', '#a9d14a', 'Takes 20% more damage. From Epidemic in Crossfire.']);
  const baseTk = St.takenMul; St.takenMul = e => baseTk(e) + (St.has(e, 'sick') ? N.sick : 0);
  const baseSl = St.slowMul; St.slowMul = e => baseSl(e) * (St.has(e, 'cinder') ? (e.boss ? 0.85 : 0.7) : 1);

  // ---------------- damage over time ----------------
  let depth = 0;
  // every source of damage over time passes here (burn, bleed, Frostburn and the pool below). Severed is a share of Max Hull and stays as it is.
  const baseDot = G.dotHit;
  G.dotHit = (e, d, kind) => {
    const t = w(); if (t && kind !== 'severed') {
      let m = 1 + stat('burn'); if (t.rea_d) m *= 1 + N.kindle * t.rea_d * L.statusCount(e); if (t.rea_z && e.hp < e.max * N.termAt) m *= 1 + N.term;
      d *= m; R().dot += d;
    }
    return baseDot(e, d, kind);
  };
  const feed = (e, d) => { if (!(d > 0) || e.dead) return; const o = e.w28 || (e.w28 = { p: 0, t: 0, n: Math.random() * N.tick, f: 0, ft: 0 }), T = N.dotT * Math.min(2, (G.stats.dur || 1)); o.p += d; o.t = T; o.key = LL.UI.dmgKey ? LL.UI.dmgKey() : o.key; St.apply(e, 'sear', T); };
  function tick(e, t) {
    const o = e.w28, k = Math.min(1, N.tick / Math.max(N.tick, o.t)); let d = o.p * k; o.p -= d; o.t -= N.tick; if (o.t <= 0.01) { o.p = 0; o.t = 0; }
    const crit = t.rea_x && G.rollCrit(); if (crit) d *= N.fever;
    const deal = (x, v, c) => { if (x.boss && x.v12 && !x.mini && !x.lieutenant) v = LL.Enemies.bossGate(x, v); const h0 = x.hp; if (o.key) (x.dotBy || (x.dotBy = {})).sear = o.key; G.dotHit(x, v, 'sear'); const real = h0 - x.hp; if (LL.Save.data.settings.damageNumbers) FX.num(x.x, x.y - x.r, real, c ? 'crit' : 'burn', x); if (x.hp <= 0 && !x.dead) G.killEnemy(x); return real; };
    const x = e.x, y = e.y, real = deal(e, d, crit);
    if (t.br_ord && R().n > 0) { // Contagion
      R().n--; const far = t.co_ord ? 2 : 1; let n = 0; FX.ring(x, y, '#a9d14a', 10, N.conR * far * 0.8, 0.28, 2);
      near(x, y, N.conR * far, q => { if (q === e || n >= N.conN) return; n++; if (t.co_ord) St.apply(q, 'sick', 1.5); deal(q, d * N.conK * t.br_ord, false); }); if (t.co_ord && !e.dead) St.apply(e, 'sick', 1.5);
    }
    if (real > 0 && Math.random() < 0.5) FX.burst(e.x, e.y, '#ff9a3c', 2, 0.5, 0.3, 1.6);
  }

  // ---------------- hits ----------------
  const baseHurt = G.hurtEnemy;
  const proc = (e, d, o) => { depth++; try { return baseHurt(e, d, Object.assign({ silent: true, w28: true }, o)); } finally { depth--; } };
  const burst = (x, y, r, d, skip, col) => { const S = R(); if (S.n <= 0) return; S.n--; FX.explosion(x, y, r * 0.8, col); near(x, y, r, e => { if (e !== skip) proc(e, d, { blast: true }); }); };
  G.hurtEnemy = (e, dmg, o) => {
    o = o || {}; const t = w(); if (!t || depth || !e || e.dead) return baseHurt(e, dmg, o);
    const S = R(), field = o.kind === 'burn' || o.field, P = G.player; let m = 1;
    if (t.br_arm) { let b = 0; if (S.moving) b = Math.min(N.momCap * t.br_arm, N.momK * t.br_arm * Math.hypot(P.vx || 0, P.vy || 0) / LL.MOVE) * (t.co_arm ? 2 : 1); if (P.shield > 0.5) b += N.momSh * t.br_arm; m *= 1 + b; }
    if (t.gun_x && o.crit && e.hp > e.max * 0.8) m *= 1 + N.eyes;
    if (t.ord_d) { const c = e.w28c && e.w28c.t > G.time ? e.w28c : (e.w28c = { t: G.time + 0.3, n: 0 }); if (!c.set || c.set !== c.t) { c.set = c.t; let n = 0; near(e.x, e.y, N.crowdR, () => n++); c.n = Math.min(N.crowdN, Math.max(0, n - 1)); } m *= 1 + N.crowd * t.ord_d * c.n; }
    if (!field) {
      if (t.gun_d) { const f = e.w28f && e.w28f.t > G.time ? e.w28f : (e.w28f = { n: 0, t: 0 }); m *= 1 + N.follow * t.gun_d * f.n; f.n = Math.min(N.followN, f.n + 1); f.t = G.time + N.followT; }
      if (t.gun_y && ++S.hits % N.eight === 0) { m *= N.eightK; FX.burst(e.x, e.y, '#ffd0d4', 7, 1.2, 0.25, 2.4); }
    }
    const d = dmg * m, x = e.x, y = e.y, real = baseHurt(e, d, o);
    if (field) return real;
    if (t.rea_s) feed(e, real * N.pilot);
    if (t.rea_c && Math.random() < N.woundP * t.rea_c) { feed(e, real * N.wound); if (!e.dead) FX.burst(x, y, '#c8323a', 5, 0.8, 0.3, 2); }
    if (t.br_gun && o.crit && S.sh <= G.time) { S.sh = G.time + N.shCd; burst(x, y, N.shR * (t.co_gun ? 1.6 : 1), d * N.shK * t.br_gun * (t.co_gun ? 1.5 : 1), t.co_gun ? null : e, '#ffd9a0'); }
    if (t.ord_c && S.n > 0 && Math.random() < N.ricP * t.ord_c) { let b = null, bd = N.ricR ** 2; for (const q of G.query(x, y, N.ricR)) { if (q === e || q.dead) continue; const q2 = U.dist2(x, y, q.x, q.y); if (q2 < bd) { bd = q2; b = q; } } if (b) { S.n--; FX.arc(x, y, b.x, b.y, '#ffc27a', 0.12, 5); proc(b, d * N.ricK); } }
    if (t.ord_y && e.dead && !e.boss) burst(x, y, N.domR, d * N.domK, null, '#ff9a3c');
    return real;
  };
  const baseBlast = G.blast;
  G.blast = (x, y, r, dmg, color, big, status) => { const t = w(), res = baseBlast(x, y, r, dmg, color, big, status), S = R(); if (t && t.ord_x && dmg > 0 && !depth && S.after.length < 24) S.after.push({ x, y, r, d: dmg * N.afterK, c: color, t: N.afterT, w: G.tpCtx, der: LL.V18.derived() }); return res; };
  const baseKill = G.killEnemy;
  G.killEnemy = (e, ...a) => {
    const t = w(), was = e.dead, res = baseKill(e, ...a); if (!t || was || !e.dead) return res;
    if (t.gun_z) { const S = R(); S.mist = Math.min(N.mistMax, (S.mistT > G.time ? S.mist : 0) + 1); S.mistT = G.time + N.mistT; }
    if (t.rea_y && e.w28 && e.w28.p > 0) { const l = []; near(e.x, e.y, N.incR, q => l.push(q)); l.sort((p, q) => U.dist2(e.x, e.y, p.x, p.y) - U.dist2(e.x, e.y, q.x, q.y)); const g = l.slice(0, N.incN); for (const q of g) { feed(q, e.w28.p / g.length); FX.arc(e.x, e.y, q.x, q.y, '#ff9a3c', 0.16, 4); } e.w28.p = 0; }
    return res;
  };
  const baseRate = G.fireRateMul; G.fireRateMul = () => { const S = G.w28, t = S && S.mist && S.mistT > G.time && w(); return t && t.gun_z ? Math.min(Math.max(LL.RATE_CAP, baseRate()), baseRate() * (1 + N.mist * S.mist)) : baseRate(); };

  // ---------------- the Operator ----------------
  const baseDP = G.damagePlayer;
  G.damagePlayer = (dmg, ...a) => {
    const t = w(), S = R(); if (t) { if (t.arm_z && S.moving) dmg *= 1 - N.moveDr; if (t.co_arm && S.still > N.still) dmg *= 1 + N.stillTake; }
    const h0 = G.player ? G.player.hp : 0, res = baseDP(dmg, ...a), P = G.player;
    if (t && t.arm_y && P && P.hp > 0 && P.hp < h0 && P.hp < P.maxHp * N.windAt && S.windCd <= G.time) { S.windCd = G.time + N.windCd; S.wind = N.windT; FX.ring(P.x, P.y, '#8fb4e0', P.r, 120, 0.4, 5); LL.Audio.play('evolve'); }
    return res;
  };
  const baseBreak = L.onShieldBreak;
  L.onShieldBreak = (...a) => { if (baseBreak) baseBreak(...a); const t = w(), S = R(), P = G.player; if (!t || !t.arm_x || !P || S.glass > G.time) return; S.glass = G.time + N.glassCd; const r = N.glassR * G.stats.area; FX.ring(P.x, P.y, '#bcd6ff', P.r, r, 0.4, 7); FX.burst(P.x, P.y, '#dbe9ff', 26, 2, 0.5, 3); G.shake(8); LL.Audio.play('shatter'); near(P.x, P.y, r, e => { const q = Math.atan2(e.y - P.y, e.x - P.x); proc(e, atk() * N.glass, { blast: true, kx: Math.cos(q) * 300, ky: Math.sin(q) * 300 }); }); };

  const baseNew = G.newRun; G.newRun = (...a) => { G.w28 = fresh(); return baseNew(...a); };
  const baseUpd = G.update;
  G.update = dt => {
    baseUpd(dt); const t = w(), P = G.player; if (!t || !P) return; const S = R(); S.n = Math.min(N.procs, S.n + dt * 150);
    const sp = Math.hypot(P.vx || 0, P.vy || 0); S.moving = sp > 60 || P.dashT > 0; S.still = S.moving ? 0 : S.still + dt;
    for (let i = S.after.length - 1; i >= 0; i--) { const q = S.after[i]; if ((q.t -= dt) > 0) continue; S.after.splice(i, 1); const c = G.tpCtx; G.tpCtx = q.w; FX.explosion(q.x, q.y, q.r * 0.75, q.c); const go = () => near(q.x, q.y, q.r, e => proc(e, q.d, { blast: true })); if (q.der) LL.V18.fromDps(go); else go(); G.tpCtx = c; }
    if (t.rea_s || t.rea_c) for (const e of G.enemies) { const o = e.w28; if (e.dead || !o || o.p <= 0) continue; if ((o.n -= dt) <= 0) { o.n += N.tick; tick(e, t); } }
    if (t.br_rea) {
      const wide = t.co_rea ? 1.6 : 1, r = N.trailR * wide, last = N.trailT * (t.co_rea ? 2 : 1);
      if (S.moving && U.dist2(P.x, P.y, S.tx, S.ty) > (N.gap * wide) ** 2) { S.tx = P.x; S.ty = P.y; S.trail.push({ x: P.x, y: P.y, r, t: last, T: last, s: Math.random() * 6 }); if (S.trail.length > 90) S.trail.shift(); }
      for (let i = S.trail.length - 1; i >= 0; i--) if ((S.trail[i].t -= dt) <= 0) S.trail.splice(i, 1);
      if ((S.tk -= dt) <= 0 && S.trail.length) { S.tk = 0.25; const hit = new Set(), d = atk() * N.trailK * t.br_rea * 0.25; for (const q of S.trail) near(q.x, q.y, q.r, e => hit.add(e)); for (const e of hit) { if (t.co_rea) St.apply(e, 'cinder', 0.5); const r0 = proc(e, d * (1 + stat('burn')), { kind: 'burn' }); S.dot += r0 || 0; } }
      if (S.dot > 0 && !St.pHas('corroded')) { const cap = P.maxHp * N.leechCap; if (P.shield < cap) P.shield = Math.min(cap, P.shield + P.maxHp * N.leech * t.br_rea * dt * 1); S.leech += dt; if (S.leech > 0.5) { S.leech = 0; S.dot = 0; } }
    }
    if (t.arm_c && P.calm > N.shieldWait && !St.pHas('corroded')) { const cap = P.maxHp * N.shield * t.arm_c; if (P.shield < cap) P.shield = Math.min(cap, P.shield + cap * dt / 2); }
    if (S.wind > 0) { S.wind -= dt; G.heal(P.maxHp * N.wind / N.windT * dt); }
  };

  // ---------------- burning ground ----------------
  const EMBER = () => FX.sprite('ember28', '#ff8a3c', 96, 96, g => {
    const k = g.createRadialGradient(48, 48, 4, 48, 48, 46); k.addColorStop(0, 'rgba(255,150,60,0.55)'); k.addColorStop(0.45, 'rgba(190,60,16,0.34)'); k.addColorStop(1, 'rgba(60,12,4,0)'); g.fillStyle = k; g.fillRect(0, 0, 96, 96);
    g.strokeStyle = 'rgba(255,190,96,0.85)'; g.lineWidth = 2.2; for (let i = 0; i < 6; i++) { let a = i * 1.05 + 0.3, x = 48, y = 48; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 3; j++) { a += Math.sin(i * 5 + j * 2) * 0.6; x += Math.cos(a) * 12; y += Math.sin(a) * 12; g.lineTo(x, y); } g.stroke(); g.lineWidth = 1.3; }
  });
  const baseUnder = Wp.drawUnder;
  Wp.drawUnder = c => {
    baseUnder(c); const S = G.w28; if (!S || !S.trail.length) return; const im = EMBER(), V = 0.5 + 0.5 * FX.vfx();
    c.globalCompositeOperation = 'lighter'; for (const q of S.trail) if (G.vis(q.x, q.y, q.r)) { const k = Math.min(1, q.t / q.T * 1.6), r = q.r * 1.35; c.globalAlpha = V * k * (0.55 + 0.15 * Math.sin(G.time * 9 + q.s)); c.drawImage(im, q.x - r, q.y - r, r * 2, r * 2); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  };
})(window.LL);

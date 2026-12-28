// VECTOR WARFARE v2.6.2 — VX-12 Escapement (SSS time weapon), Temporal Energy, and SS / SSS weapons in both weapon slots (LL.T27).
// Loads after chain26.js. Looks: js/render/clock27.js. Mode panel on the left of the HUD: js/ui/ui27.js.
//
// The weapon has two modes. Stasis Field drops clock dials that freeze, slow and mark hostiles "Lost in Time". Clock Hands swings a
// second, a minute and an hour hand around the Operator, each with its own speed, damage and effect. The mode never changes by
// itself: kills, the kill chain and commander Hull build Temporal Energy, which slows every hostile a little more as it grows, and
// a full charge can be spent on switching, which stuns the whole field.
(function (LL) {
  const T = LL.T27 = {}, G = LL.G, U = LL.U, FX = LL.FX, Wp = LL.Weapons, St = LL.Status, K = LL.K24, A18 = LL.A18, V16 = LL.V16, V17 = LL.V17, TAU = U.TAU;
  const play = (n, a) => LL.Audio.play(n, a), S = () => LL.Save.data, ID = T.ID = 'escapement';

  // =====================================================================================================
  // A. Definitions
  // =====================================================================================================
  LL.WEAPONS[ID] = { id: ID, name: 'VX-12 Escapement', cls: 'Temporal Regulator', short: 'V12', sgrade: true, ss: true, sss: true, grade: 'sss', pair: 'gyro', evo: 'midnight',
    color: '#ffd84a', color2: '#e08a1e', speed: 0, range: 620,
    desc: 'Two modes, switched by hand once Temporal Energy is full. Stasis Field: every 1.6s a temporal blast (500% ATK) freezes hostiles and leaves a clock dial that slows, burns down and strikes twelve for 400% ATK. Clock Hands: a second hand (90% ATK per pass), a minute hand (450% ATK) and an hour hand (1,600% ATK) swing around you.',
    lv: [null, { dmg: 60, cd: 1.6, n: 1 }, { dmg: 68, cd: 1.5, n: 1 }, { dmg: 78, cd: 1.4, n: 1 }, { dmg: 90, cd: 1.3, n: 1 }, { dmg: 104, cd: 1.2, n: 1 }],
    lvText: ['', 'Stasis Field, Clock Hands, Temporal Energy.', '+ATK, faster.', '+ATK, faster.', '+ATK, faster.', '+ATK, faster.'] };
  LL.EVOLVED.midnight = { id: 'midnight', name: 'Escapement: Midnight', short: 'MID', base: ID, color: '#ffe27a', color2: '#e08a1e', dmg: 120, cd: 1.1, n: 2, speed: 0, range: 700,
    desc: 'Stasis Field drops two larger dials at once. In Clock Hands, midnight strikes every 12s: all three hands swing a full turn together for 1,200% ATK.' };
  LL.WEAPON_FAM[ID] = ['gravity', 'field', 'plasma'];
  T.TXT = { e: 'Per rank: +20% Clock Hands damage. E5 adds a second second hand.', v: 'Per rank: +20% Stasis Field damage. V5 dials stay 2 seconds longer.' };
  LL.sssTxt = it => it && it.weapon === ID ? T.TXT : LL.SSS_TXT; // track texts per SSS weapon
  const OD = (name, major, desc, fx) => ({ w: ID, name, major, desc, fx });
  Object.assign(LL.OVERDRIVE, {
    od_esc1: OD('Overwound Mainspring', true, 'Every 4th hit releases a 200px burst for 160% of the hit and Shocks.', { every: [4, 1.6, 200], status: ['shock', 2, 1] }),
    od_esc2: OD('Dead-Beat Pallet', true, 'Non-commanders below 12% Hull stop for good; +25% damage to commanders.', { exec: 0.12, boss: 1.25 }),
    od_esc3: OD('High-Beat Movement', false, '+25% fire rate, +20% damage, +30% crit damage.', { rate: 1.25, dmg: 1.2, crit: 1.3 })
  });
  if (LL.A20 && LL.A20.STATUS) LL.A20.STATUS.push(['lost', 'Lost in Time', '#ffd84a', 'Moves at 40% speed (commanders 80%) and takes 20% more damage. From the VX-12 Escapement.']);

  T.MODES = [
    { id: 'stasis', name: 'Stasis Field', role: 'Support', txt: 'Clock dials freeze, slow and mark hostiles' },
    { id: 'hands', name: 'Clock Hands', role: 'Damage', txt: 'Second, minute and hour hand swing around you' }
  ];
  T.N = {
    kill: 1 / 150, elite: 1 / 28, boss: 0.3, chain: 0.3, hull: 1.5, press: 1 / 45, rate: 1 / 16, // energy: per kill (+30% per chain stage), per full commander Hull, per second of hitting one; most gained per second
    slow: [0.05, 0.28], slowBoss: 0.5, stun: 2, hold: 0.9,                                     // global slow from empty to full; the release
    r: 190, life: 4, wind: 0.24, blast: 5, burn: 0.6, noon: 4, freeze: 0.6,                      // Stasis Field
    sec: { R: 265, turn: 0.95, dmg: 0.9 }, min: { R: 330, cd: 1.1, T: 0.3, span: 2.3, dmg: 4.5 }, hr: { R: 400, cd: 2.9, wind: 0.34, w: 44, dmg: 16, tip: 6, tr: 150 }, mid: { cd: 12, T: 0.7, R: 430, dmg: 12 }
  };

  // =====================================================================================================
  // B. Lost in Time, and the global slow
  // =====================================================================================================
  St.DEF.lost = { name: 'Lost in Time', color: '#ffd84a', take: 0.2, desc: 'Moves at 40% speed and takes 20% more damage.' };
  T.weapon = () => G.t27 && G.weapons ? G.weapons.find(w => w.id === ID) || null : null;
  T.slow = () => { const R = G.t27; return R && R.e > 0.03 ? T.N.slow[0] + (T.N.slow[1] - T.N.slow[0]) * R.e : 0; };
  const baseTaken = St.takenMul; St.takenMul = e => baseTaken(e) + (St.has(e, 'lost') ? St.DEF.lost.take : 0);
  const baseSlow = St.slowMul;
  St.slowMul = e => { let m = baseSlow(e); if (St.has(e, 'lost')) m *= e.boss ? 0.8 : 0.4; const R = G.t27; if (R && R.slow) m *= 1 - R.slow * (e.boss ? T.N.slowBoss : 1); return m; };

  // =====================================================================================================
  // C. Temporal Energy and the manual switch
  // =====================================================================================================
  const fresh = () => ({ m: 0, e: 0, budget: T.N.rate, slow: 0, press: 0, hold: 0, inside: false, dials: [], waves: [], sw: 9, used: 0, h: { sec: -Math.PI / 2, step: 0, beat: 0, min: -Math.PI / 2, mv: null, side: 1, hour: -Math.PI / 2, hcd: 1, slam: null, mid: 6, full: null } });
  T.charge = v => {
    const R = G.t27; if (!R || R.e >= 1 || !T.weapon()) return;
    v = Math.min(v, R.budget); if (!(v > 0)) return; R.budget -= v; R.e += v; if (R.e > 0.9999) { R.e = 1; play('timefull'); }
  };
  T.ready = () => !!T.weapon() && G.t27.e >= 1;
  T.use = () => {
    const R = G.t27; if (!R || G.state !== 'run' || !T.weapon()) return false;
    if (R.e < 1) { play('deny'); return false; }
    const P = G.player; R.e = 0; R.slow = 0; R.m ^= 1; R.sw = 0; R.used++; R.hold = T.N.hold; R.h.mv = R.h.slam = R.h.full = null; R.h.hcd = 0.5; R.h.mid = 6;
    const w = T.weapon(); w.cd = 0.25;
    for (const e of G.enemies) if (!e.dead) { LL.V20S.apply(e, 'stun', T.N.stun); if (e.boss) St.apply(e, 'lost', T.N.stun * 1.5); }
    R.waves.push({ x: P.x, y: P.y, t: 0, T: 0.8, R: 1250, big: true }); G.shake(9); G.hitstop = Math.max(G.hitstop || 0, 0.06); play('timebreak');
    LL.UI.banner(T.MODES[R.m].name.toUpperCase(), 1.1); return true;
  };
  const baseKill = G.killEnemy;
  G.killEnemy = (e, ...a) => { const k0 = G.kills, r = baseKill(e, ...a); if (G.kills !== k0 && G.t27) T.charge((e.boss ? T.N.boss : e.elite ? T.N.elite : T.N.kill) * (1 + T.N.chain * (G.c26 ? G.c26.stage : 0))); return r; };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => { const h0 = e.hp, r = baseHurt(e, dmg, o), R = G.t27; if (R && e.boss && h0 > 0) { const d = h0 - Math.max(0, e.hp); if (d > 0) { R.press = 0.6; T.charge(d / e.max * T.N.hull); } } return r; };
  const baseRate = G.fireRateMul; G.fireRateMul = () => baseRate() * (G.t27 && G.t27.inside ? 1.15 : 1);

  // =====================================================================================================
  // D. The weapon
  // =====================================================================================================
  const lv = (w, k) => (w.ssev && w.ssev[k]) || 0;
  const strike = (e, dmg, o) => { const c = G.rollCrit(); return G.hurtEnemy(e, dmg * (c ? G.stats.critMul : 1), Object.assign({ crit: c, silent: !c, kind: 'evo' }, o)); };
  const each = (x, y, r, f) => { for (const e of G.query(x, y, r + 40)) if (!e.dead && U.dist2(x, y, e.x, e.y) < (r + e.r) ** 2) f(e); };

  // ---- Stasis Field ----
  function place(P, range, r) { // the densest spot that no dial covers yet; a commander always counts for a crowd
    const L = G.query(P.x, P.y, range), step = Math.max(1, Math.floor(L.length / 26)); let best = null, bs = 0;
    for (let i = 0; i < L.length; i += step) { const e = L[i]; if (e.dead) continue; let s = G.query(e.x, e.y, r * 0.75).length + (e.boss ? 14 : e.elite ? 3 : 0); for (const d of G.t27.dials) if (U.dist2(d.x, d.y, e.x, e.y) < (d.r * 0.8) ** 2) s *= 0.35; if (s > bs) { bs = s; best = e; } }
    return best;
  }
  function stasis(w, dt, s) {
    const P = G.player, range = s.range * G.stats.range, r = T.N.r * (w.evo ? 1.18 : 1) * G.stats.area;
    if (Wp.ready(w, dt, s.cd, range) === null) return;
    for (let i = 0; i < s.n; i++) {
      const t = place(P, range, r); if (!t) break;
      const on = G.t27.dials.find(d => !d.re && U.dist2(d.x, d.y, t.x, t.y) < (r * 1.45) ** 2); // dials never pile up: a covered crowd gets the blast from the dial it already stands on
      if (on) { on.re = T.N.wind + i * 0.18; continue; }
      G.t27.dials.push({ x: t.x, y: t.y, r, t: -T.N.wind - i * 0.18, T: (T.N.life + (lv(w, 'v') >= 5 ? 2 : 0)) * Math.min(1.5, G.stats.dur || 1), tick: 0.5, A: s.dmg * G.stats.dmg * (1 + 0.2 * lv(w, 'v')), tp: w, evo: w.evo, hot: 0 });
    }
    if (G.t27.dials.length > 7) G.t27.dials.splice(0, G.t27.dials.length - 7);
    play('timecast');
  }
  function updateDials(dt) {
    const R = G.t27, P = G.player; R.inside = false;
    for (let i = R.dials.length - 1; i >= 0; i--) {
      const d = R.dials[i], t0 = d.t; d.t += dt; G.tpCtx = d.tp; d.hot = Math.max(0, d.hot - dt * 2.5);
      if (d.t < 0) continue;
      if (t0 < 0 || (d.re > 0 && (d.re -= dt) <= 0)) { d.re = 0; // the blast
        each(d.x, d.y, d.r, e => { strike(e, T.N.blast * d.A, { blast: true }); if (e.dead) return; St.apply(e, 'lost', 3); if (!e.boss) St.apply(e, 'freeze', T.N.freeze); });
        R.waves.push({ x: d.x, y: d.y, t: 0, T: 0.42, R: d.r * 1.15 }); d.hot = 1; G.shake(3); play('timeblast');
      }
      if (U.dist2(P.x, P.y, d.x, d.y) < d.r * d.r) R.inside = true;
      if ((d.tick -= dt) <= 0) { d.tick += 0.5; each(d.x, d.y, d.r, e => { strike(e, T.N.burn * d.A, { field: true, silent: true }); if (!e.dead) St.apply(e, 'lost', 1.2); }); play('timetick'); }
      if (d.t >= d.T) { // strikes twelve
        R.dials.splice(i, 1); each(d.x, d.y, d.r * 1.1, e => { strike(e, T.N.noon * d.A, { blast: true }); if (!e.dead) { St.apply(e, 'lost', 2); if (!e.boss) St.apply(e, 'freeze', T.N.freeze); } });
        R.waves.push({ x: d.x, y: d.y, t: 0, T: 0.6, R: d.r * 1.4, noon: true }); G.shake(5); play('timenoon');
      }
    }
    G.tpCtx = null;
  }

  // ---- Clock Hands ----
  const wrap = a => ((a % TAU) + TAU) % TAU, near = (a, b) => { const d = wrap(b - a); return d > Math.PI ? d - TAU : d; };
  const ease = k => 1 - (1 - k) ** 2.6;
  // everything between two angles, once per swing (hit = a Set) or once per pass
  const between = (P, a0, da, R, hit, f) => { for (const e of G.query(P.x, P.y, R + 40)) { if (e.dead || (hit && hit.has(e))) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > R + e.r) continue; const pad = d > e.r ? Math.min(0.5, e.r / d) * 0.5 : TAU, q = da >= 0 ? wrap(Math.atan2(dy, dx) - a0 + pad) : wrap(a0 - Math.atan2(dy, dx) + pad); if (q > Math.abs(da) + pad) continue; if (hit) hit.add(e); f(e, dx / (d || 1), dy / (d || 1)); } };
  function hands(w, dt, s) {
    const P = G.player, R = G.t27, h = R.h, N = T.N, ar = G.stats.area, A = s.dmg * G.stats.dmg * (1 + 0.2 * lv(w, 'e')), rate = dt * G.cdTick(w, s.cd) * (LL.WEAPONS[ID].lv[1].cd / s.cd);
    // second hand: always turning, one tick at a time
    const beat = N.sec.turn / 12; h.beat += Math.min(rate, beat * 0.95); const a0 = h.sec;
    if (h.beat >= beat) { h.beat -= beat; h.step = (h.step + 1) % 12; if (h.step % 3 === 0) play('timetick'); }
    const a1 = -Math.PI / 2 + (h.step + ease(Math.min(1, h.beat / (beat * 0.75)))) * TAU / 12, da = wrap(a1 - a0); h.sec = a1;
    if (da > 0 && da < 2) for (let i = 0; i < (lv(w, 'e') >= 5 ? 2 : 1); i++) between(P, a0 + i * Math.PI, da, N.sec.R * ar, null, (e, ux, uy) => { if ((e.t27s || 0) > G.time) return; e.t27s = G.time + 0.12; strike(e, N.sec.dmg * A, { kx: ux * 60, ky: uy * 60, status: ['rupture', 3, 1] }); FX.burst(e.x, e.y, '#fff0b0', 2, 0.6, 0.16, 1.5); });
    // midnight (evolved)
    if (h.full) {
      const f = h.full, k0 = ease(f.t / N.mid.T); f.t += dt; const k1 = ease(Math.min(1, f.t / N.mid.T)); h.min = h.hour = f.a + k1 * TAU;
      between(P, f.a + k0 * TAU, (k1 - k0) * TAU, N.mid.R * ar, f.hit, (e, ux, uy) => { strike(e, N.mid.dmg * A, { kx: ux * 380, ky: uy * 380, blast: true }); if (!e.dead) { St.apply(e, 'lost', 4); LL.V20S.apply(e, 'concussed', 3); } });
      if (f.t >= N.mid.T) { h.full = null; R.waves.push({ x: P.x, y: P.y, t: 0, T: 0.6, R: N.mid.R * ar * 1.15, noon: true }); G.shake(10); play('timenoon'); }
      return;
    }
    const aim = Wp.ready(w, dt, N.min.cd * s.cd / LL.WEAPONS[ID].lv[1].cd, N.hr.R * ar * G.stats.range), tgt = aim !== null ? aim : G.lastAim;
    if (w.evo && (h.mid -= dt) <= 0 && aim !== null) { h.mid = N.mid.cd; h.full = { t: 0, a: aim, hit: new Set() }; h.mv = h.slam = null; play('timebreak'); return; }
    // minute hand: wide cuts from alternating sides
    if (aim !== null) { h.side = -h.side; h.mv = { t: 0, a0: aim - h.side * N.min.span / 2, da: h.side * N.min.span, hit: new Set() }; play('timemin'); G.shake(2, aim); }
    if (h.mv) {
      const m = h.mv, k0 = ease(m.t / N.min.T); m.t += dt; const k1 = ease(Math.min(1, m.t / N.min.T)); h.min = m.a0 + m.da * k1;
      between(P, m.a0 + m.da * k0, m.da * (k1 - k0), N.min.R * ar, m.hit, (e, ux, uy) => { strike(e, N.min.dmg * A, { kx: ux * 220, ky: uy * 220 }); if (!e.dead) St.apply(e, 'lost', 2.5); FX.burst(e.x, e.y, '#ffd84a', 4, 0.9, 0.22, 2); });
      if (m.t >= N.min.T) h.mv = null;
    } else if (tgt !== null && tgt !== undefined) h.min += near(h.min, tgt - h.side * 1.15) * Math.min(1, dt * 7);
    // hour hand: raised, then brought down along a line
    if (h.slam) {
      const q = h.slam; q.t += dt; h.hour = q.a;
      if (!q.done && q.t >= N.hr.wind) {
        q.done = true; const L = N.hr.R * ar, ux = Math.cos(q.a), uy = Math.sin(q.a), W = N.hr.w * Math.sqrt(ar), tx = P.x + ux * L, ty = P.y + uy * L; q.x = P.x; q.y = P.y; q.L = L;
        for (const e of G.query(P.x + ux * L / 2, P.y + uy * L / 2, L / 2 + W + 40)) { if (e.dead) continue; const dx = e.x - P.x, dy = e.y - P.y, u = dx * ux + dy * uy, v = Math.abs(dy * ux - dx * uy); if (u < -e.r || u > L + e.r || v > W + e.r) continue; strike(e, N.hr.dmg * A, { blast: true }); if (!e.dead) LL.V20S.apply(e, 'stun', 0.9); }
        const tr = N.hr.tr * ar; each(tx, ty, tr, e => { strike(e, N.hr.tip * A, { blast: true }); if (!e.dead) St.apply(e, 'lost', 3); });
        R.waves.push({ x: tx, y: ty, t: 0, T: 0.5, R: tr * 1.2, crack: q.a }); G.shake(9, q.a); G.hitstop = Math.max(G.hitstop || 0, 0.035); play('timehour');
      }
      if (q.t >= N.hr.wind + 0.32) h.slam = null;
    } else {
      h.hcd -= rate; if (tgt !== null && tgt !== undefined) h.hour += near(h.hour, tgt) * Math.min(1, dt * 5);
      if (h.hcd <= 0 && G.findTarget(P.x, P.y, N.hr.R * ar)) { const t = G.findTarget(P.x, P.y, N.hr.R * ar); h.hcd = N.hr.cd; h.slam = { t: 0, a: Math.atan2(t.y - P.y, t.x - P.x) }; }
    }
  }
  Wp.custom[ID] = (w, dt) => { const s = Wp.stats(w); if (!G.t27) return; (G.t27.m ? hands : stasis)(w, dt, s); };

  const baseWU = Wp.update; Wp.update = (...a) => { const r = baseWU(...a); if (G.t27 && G.t27.dials.length) updateDials(a[0]); else if (G.t27) G.t27.inside = false; return r; };
  const baseUpdate = G.update;
  G.update = dt => {
    const R = G.t27; if (R && T.weapon()) R.slow = T.slow(); else if (R) R.slow = 0;
    baseUpdate(dt); if (!R || G.t27 !== R || G.state !== 'run') return;
    R.budget = Math.min(T.N.rate * 1.5, R.budget + dt * T.N.rate); R.sw += dt; R.hold = Math.max(0, R.hold - dt);
    if (R.press > 0) { R.press -= dt; T.charge(T.N.press * dt); }
    for (let i = R.waves.length - 1; i >= 0; i--) if ((R.waves[i].t += dt) >= R.waves[i].T) R.waves.splice(i, 1);
    // hostile rounds: held by the release, slowed inside a dial and by the global slow
    if (R.slow || R.hold || R.dials.length) for (const b of G.eshots) {
      let k = R.hold > 0 ? 1 : R.slow; if (k < 0.6) for (const d of R.dials) if (d.t > 0 && U.dist2(b.x, b.y, d.x, d.y) < d.r * d.r) { k = 0.6; break; }
      b.x -= b.vx * dt * k; b.y -= b.vy * dt * k;
    }
  };

  // =====================================================================================================
  // E. SS and SSS weapons in both slots. Each weapon reads the Divine / Void ranks of its own blueprint: G.ss follows G.tpCtx, the
  //    weapon whose attack is running. One SSS weapon in either slot is the weapon piece of the Meridian Triad.
  // =====================================================================================================
  let ss0 = { e: 0, v: 0 };
  Object.defineProperty(G, 'ss', { configurable: true, get: () => (G.tpCtx && G.tpCtx.ssev) || ss0, set: v => { ss0 = v || { e: 0, v: 0 }; } });
  const prim = sv => { const id = sv.armory.equipped.weapon; return id && sv.inventory.find(i => i.id === id); };
  A18.secOk = (it, sv) => { sv = sv || S(); if (!it || it.slot !== 'weapon' || !LL.WEAPONS[it.weapon]) return false; const p = prim(sv); return it.id !== sv.armory.equipped.weapon && (!p || p.weapon !== it.weapon); };
  const baseSecMul = A18.secMul; A18.secMul = it => LL.Grade.isSS(it) ? Math.min(1, 0.8 + 0.002 * (it.lvl || 0)) : baseSecMul(it);
  const ranks = it => ({ e: U.clamp((it && it.ev && it.ev.e) | 0, 0, 5), v: U.clamp((it && it.ev && it.ev.v) | 0, 0, 5) });
  const bindRanks = () => { if (!S()) return; const p = prim(S()), s = A18.secItem(); for (const w of G.weapons) { const d = LL.WEAPONS[w.id]; if (d && d.ss) w.ssev = ranks(s && s.weapon === w.id && w.secondary ? s : p && p.weapon === w.id ? p : null); } };
  const basePieces = V17.triadPieces; V17.triadPieces = sv => { sv = sv || S(); const t = basePieces(sv), p = prim(sv), s = A18.secItem(sv); t.weapon = [p, s].some(i => i && LL.Grade.of(i) === 'sss'); return t; };
  const baseCounts = V17.cmdCounts; V17.cmdCounts = sv => { const c = baseCounts(sv), t = V17.triadPieces(sv); c.triad = ['weapon', 'gauntlets', 'optics', 'ultimate'].filter(k => t[k]).length; return c; };
  { const d = LL.CMD_SETS.triad; d.src = 'Any SSS weapon (Primary or Secondary), VX-54 Breaker Fists (gauntlets), VX-65 Overwatch Array (optics), VX-100 Terminus Array (Siege Core).'; d.pieces[0][1] = 'Any SSS weapon'; }

  // forge by weapon; the cost is shared
  V16.forgeSSS = (id = 'nullmeridian') => { if (!V16.canForgeSSS()) return null; const a = S().account; a.solaris -= V16.SSS_COST.solaris; a.scrap -= V16.SSS_COST.scrap; const it = LL.Gear.makeWeapon('mythic', id); it.grade = 'sss'; it.ev = { e: 0, v: 0 }; S().inventory.push(it); LL.Save.save(); return it; };

  // =====================================================================================================
  // F. Run start, suspend and resume
  // =====================================================================================================
  const baseNew = G.newRun; G.newRun = (...a) => { G.t27 = fresh(); const r = baseNew(...a); bindRanks(); return r; };
  const basePack = K.pack; K.pack = () => { const s = basePack(); if (G.t27) s.t27 = { m: G.t27.m, e: +G.t27.e.toFixed(3) }; return s; };
  const baseResume = K.resume; K.resume = () => { const s = S().sus, c = s && T.cleanSus(s.t27), ok = baseResume(); if (ok) { if (c && G.t27) { G.t27.m = c.m; G.t27.e = c.e; } bindRanks(); } return ok; };
  T.cleanSus = c => c && typeof c === 'object' ? { m: c.m === 1 ? 1 : 0, e: Math.min(1, Math.max(0, Number.isFinite(+c.e) ? +c.e : 0)) } : null;
  if (LL.Q23) { const baseClear = LL.Q23.clearField; LL.Q23.clearField = () => { baseClear(); if (G.t27) { G.t27.dials.length = 0; G.t27.waves.length = 0; } }; } // Push Deeper and Dungeon rooms
})(window.LL);

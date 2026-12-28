// VECTOR WARFARE v2.0.2 — weapon reworks, status effects, artifact rack and link synergies (LL.A20 + LL.V20S).
// Loads after v20.js. Wraps Status (apply/takenMul/slowMul/update), Weapons.custom (ionbeacon, cryo), G.hurtEnemy,
// G.damagePlayer, Loadout.onKill, B19.apply/artMag/dismantle/equipArt, V20.equipBest and R.drawEndgameOver.
(function (LL) {
  const A = LL.A20 = {}, G = LL.G, U = LL.U, FX = LL.FX, St = LL.Status, Wp = LL.Weapons, B = LL.B19, L = LL.Loadout;
  const S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);

  // =====================================================================================================
  // A. Status effects: Frostburn, Stun (Stagger on commanders), Concussed, Shredded
  // =====================================================================================================
  Object.assign(St.DEF, {
    frostburn: { name: 'Frostburn', color: '#9cc4dc', desc: 'Cold damage over time. Burns 50% harder on Chilled or Frozen targets.' },
    stagger: { name: 'Staggered', color: '#f4e27a', desc: 'Commanders cannot be stunned. They are Staggered instead: +15% damage taken.' },
    concussed: { name: 'Concussed', color: '#e0b25a', desc: '-25% move speed, +10% damage taken.' },
    shredded: { name: 'Shredded', color: '#d0703a', max: 10, take: 0.03, desc: '+3% damage taken per stack, up to 10 stacks.' }
  });
  // Codex list (v2.0.4 adds the page). Existing statuses are listed with their current rules.
  A.STATUS = [
    ['scorch', 'Scorched', '#ff8a3d', 'Fire damage over time.'],
    ['chill', 'Chilled', '#c9ddd2', '-45% move speed (-20% on commanders).'],
    ['freeze', 'Frozen', '#f2f7f0', 'Cannot move. Commanders are immune.'],
    ['stun', 'Stunned', '#f4e27a', 'Cannot move or attack. Commanders are Staggered instead.'],
    ['frostburn', 'Frostburn', '#9cc4dc', St.DEF.frostburn.desc],
    ['concussed', 'Concussed', '#e0b25a', St.DEF.concussed.desc],
    ['shredded', 'Shredded', '#d0703a', St.DEF.shredded.desc],
    ['stagger', 'Staggered', '#f4e27a', St.DEF.stagger.desc],
    ['grav', 'Gravitized', '#d9a227', 'Slowed and loses Max Hull (level I and II).'],
    ['rupture', 'Ruptured', '#e8483a', '+6% damage taken per stack, up to 5 stacks.'],
    ['corrode', 'Corroded', '#b9e86a', '+20% damage taken.'],
    ['bleed', 'Bleeding', '#c8323a', 'Physical damage over time, stacks up to 8.'],
    ['shock', 'Shocked', '#8fd6d8', '+12% damage taken.']
  ];
  const V20S = LL.V20S = {};
  // apply(e, kind, dur, val): val = damage per second for Frostburn, stacks for Shredded
  V20S.apply = (e, kind, dur, val) => {
    if (!e || e.dead) return;
    if (kind === 'stun') {
      if (e.boss) { St.apply(e, 'stagger', dur * 0.6); return; }
      if (!(e.stunT > 0)) play('stun');
      e.stunT = Math.max(e.stunT || 0, dur); return;
    }
    if (kind === 'frostburn') {
      const on = St.has(e, 'frostburn');
      St.apply(e, 'frostburn', dur);
      e.fbDps = Math.max(on ? e.fbDps || 0 : 0, val || 0);
      if (!on) play('frostburn');
      return;
    }
    St.apply(e, kind, dur, val || 1);
  };
  const baseTaken = St.takenMul;
  St.takenMul = e => {
    let m = baseTaken(e);
    if (!e.fx) return m;
    if (St.has(e, 'concussed')) m += 0.1;
    if (St.has(e, 'shredded')) m += St.DEF.shredded.take * e.fx.shredded.n;
    if (St.has(e, 'stagger')) m += 0.15;
    return m;
  };
  const baseSlow = St.slowMul;
  St.slowMul = e => baseSlow(e) * (St.has(e, 'concussed') ? 0.75 : 1);
  const baseUpd = St.update;
  St.update = (e, dt) => {
    baseUpd(e, dt);
    if (!St.has(e, 'frostburn') || !(e.fbDps > 0)) return;
    let dps = e.fbDps * ((e.chillT > 0 || e.frozenT > 0) ? 1.5 : 1);
    if (e.boss) dps = Math.min(dps, e.max * 0.01); // commanders: at most 1% Max Hull per second
    const d = dps * dt; G.dotHit(e, d, 'frostburn'); e.fbAcc = (e.fbAcc || 0) + d; e.fbNumT = (e.fbNumT || 0) - dt;
    if (e.fbNumT <= 0) { e.fbNumT = 0.5; if (S().settings.damageNumbers) FX.num(e.x, e.y - e.r, e.fbAcc, 'cryo', e); e.fbAcc = 0; }
  };

  // =====================================================================================================
  // B. Ion Beacon → Tungsten Rods. A reticle marks the ground, a rod falls from orbit 0.55 s later.
  //    Impact: explosion + a stunning shockwave that Concusses. Solstice walks a rod salvo onto the target,
  //    then drops one heavy Kinetic Lance.
  // =====================================================================================================
  A.ROD = { fall: 0.55, r: 72, shock: 1.9, k: 4.2, stun: 0.8, evoK: 0.8, lanceK: 0.85, lanceR: 150 };
  Object.assign(LL.WEAPONS.ionbeacon, {
    desc: 'Marks the ground and drops tungsten rods from orbit. Each impact explodes and sends out a stunning shockwave.',
    lvText: ['', '1 rod.', '+Damage, faster.', '2 rods.', '+Damage, faster.', '3 rods.']
  });
  Object.assign(LL.EVOLVED.solstice, {
    name: 'Solstice Kinetic Barrage', desc: 'Walks a salvo of tungsten rods onto the target, then drops one heavy Kinetic Lance. Every impact stuns and Concusses.'
  });
  G.rods = [];
  const rodAt = (w, x, y, delay, dmg, r, lance) => G.rods.push({ x, y, t: -delay, fall: A.ROD.fall, dmg, r, tp: w, lance: !!lance, evo: !!w.evo, snd: false });
  Wp.custom.ionbeacon = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    const t = G.findTarget(P.x, P.y, range), tx = t ? t.x : P.x + Math.cos(ang) * 240, ty = t ? t.y : P.y + Math.sin(ang) * 240;
    const base = s.dmg * G.stats.dmg * G.stats.zap, area = G.stats.area || 1, n = Math.max(1, s.n | 0);
    if (!w.evo) {
      const near = G.query(tx, ty, 260).filter(e => !e.dead && e !== t);
      for (let i = 0; i < n; i++) {
        const o = i === 0 ? t : near[(Math.random() * near.length) | 0];
        const x = o ? o.x : tx + U.rand(-90, 90), y = o ? o.y : ty + U.rand(-90, 90);
        rodAt(w, x, y, i * 0.09, base * A.ROD.k, A.ROD.r * area);
      }
    } else {
      const dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, step = Math.min(110, d / (n + 1));
      for (let i = 0; i < n; i++) { const k = d - step * (n - i); rodAt(w, P.x + ux * Math.max(60, k) + U.rand(-24, 24), P.y + uy * Math.max(60, k) + U.rand(-24, 24), i * 0.1, base * A.ROD.evoK, A.ROD.r * area); }
      rodAt(w, tx, ty, n * 0.1 + 0.15, base * A.ROD.lanceK * n * 0.5, A.ROD.lanceR * area, true);
    }
    play('rodfall');
  };
  // v2.0.6: Focal Supernova (the Solstice active skill) drops a ring of rods onto the target, then one Kinetic Lance.
  // Impacts count as skill hits, so they still break frequency shields.
  A.SUPERNOVA = { rods: 4, rodK: 0.5, lanceK: 1.6, ring: 95 };
  A.supernova = (x, y) => {
    const N = A.SUPERNOVA, w = G.weapons.find(o => o.id === 'ionbeacon') || { evo: true }, area = G.stats.area || 1, dmg = 160 * G.stats.dmg * G.stats.zap, a0 = Math.random() * U.TAU;
    const drop = (px, py, delay, k, r, lance) => { rodAt(w, px, py, delay, dmg * k, r, lance); G.rods[G.rods.length - 1].skill = true; };
    for (let i = 0; i < N.rods; i++) { const a = a0 + i / N.rods * U.TAU; drop(x + Math.cos(a) * N.ring * area, y + Math.sin(a) * N.ring * area, i * 0.07, N.rodK, A.ROD.r * area, false); }
    drop(x, y, N.rods * 0.07 + 0.12, N.lanceK, A.ROD.lanceR * area, true);
    play('rodfall');
  };
  function rodImpact(o) {
    G.blast(o.x, o.y, o.r, o.dmg, o.lance ? '#ffe08a' : '#ffcf6a', true);
    const R = o.r * A.ROD.shock, sd = A.ROD.stun * (G.stats.dur || 1) * (o.lance ? 1.4 : 1);
    for (const e of G.query(o.x, o.y, R)) {
      if (e.dead || U.dist2(o.x, o.y, e.x, e.y) > (R + e.r) ** 2) continue;
      if (U.dist2(o.x, o.y, e.x, e.y) > (o.r + e.r) ** 2) G.hurtEnemy(e, o.dmg * 0.3, { silent: true, blast: true });
      V20S.apply(e, 'stun', sd); V20S.apply(e, 'concussed', 3);
    }
    FX.ring(o.x, o.y, '#fff0c0', o.r * 0.4, R, 0.42, o.lance ? 6 : 4);
    FX.ring(o.x, o.y, '#ffb347', o.r * 0.2, o.r * 1.1, 0.25, 3);
    if (G.fxBudget === undefined || G.fxBudget > 0) { FX.burst(o.x, o.y, '#d8cfbd', o.lance ? 26 : 14, 1.6, 0.6, 2.6); FX.smoke(o.x, o.y, o.lance ? 6 : 3, '#4a423a', 20); }
    if (LL.A27) LL.A27.plant(o); // v2.6.2: the rod stays standing
    G.shake(o.lance ? 9 : 5); play('rod');
  }
  const baseWU = Wp.update;
  Wp.update = dt => {
    baseWU(dt);
    for (let i = G.rods.length - 1; i >= 0; i--) {
      const o = G.rods[i]; o.t += dt;
      if (o.t < o.fall) continue;
      const sk = G.inSkill; G.tpCtx = o.tp; if (o.skill) G.inSkill = true;
      try { rodImpact(o); } finally { G.tpCtx = null; G.inSkill = sk; }
      G.rods.splice(i, 1);
    }
  };

  // =====================================================================================================
  // C. Cryo-Chem Sprayer: constant wide spray (1.8× range, 1.6× arc), Chill builds Frost to Freeze, small Stun chance.
  //    Absolute-Zero Torrent also inflicts Frostburn.
  // =====================================================================================================
  A.CRYO = { range: 1.8, arc: 1.6, dmg: 0.9, dmgEvo: 0.6, frost: 0.09, frostEvo: 0.16, freeze: 1.0, stun: 0.02, fbK: 0.4 };
  Object.assign(LL.WEAPONS.cryo, {
    desc: 'Wide, constant coolant spray. Chill builds up until targets Freeze, with a small chance to Stun.',
    lvText: ['', 'Chills (-45% speed) and builds Frost.', '+Damage, +range.', '+Damage.', '+Range, faster.', '+Damage, +range.']
  });
  Object.assign(LL.EVOLVED.abszero, { desc: 'Flash-freezing torrent that inflicts Frostburn. Frozen kills shatter into piercing ice shrapnel.' });
  Wp.custom.cryo = (w, dt) => {
    const s = Wp.stats(w), range = s.range * G.stats.spray * A.CRYO.range, P = G.player;
    const ang = Wp.ready(w, dt, s.cd, range); if (ang === null) return;
    w.ang = ang; w.sprayT = 0.15;
    const arc = Math.min(2.4, s.arc * A.CRYO.arc * (0.9 + 0.1 * G.stats.spray)), dmg = s.dmg * G.stats.dmg * (w.evo ? A.CRYO.dmgEvo : A.CRYO.dmg);
    const fz = (w.evo ? s.freeze : A.CRYO.freeze) * G.stats.dur, gain = (w.evo ? A.CRYO.frostEvo : A.CRYO.frost) * G.stats.chill;
    for (const e of G.query(P.x, P.y, range)) {
      if (e.dead) continue;
      const d = U.dist(P.x, P.y, e.x, e.y);
      if (d > range + e.r || Math.abs(U.angDiff(ang, Math.atan2(e.y - P.y, e.x - P.x))) > arc / 2 + e.r / Math.max(d, 1)) continue;
      G.hurtEnemy(e, dmg, { silent: true, kind: 'cryo' });
      if (e.dead) continue;
      e.chillT = Math.max(e.chillT || 0, 2.2 * G.stats.chill);
      if (w.evo) V20S.apply(e, 'frostburn', 3, dmg / s.cd * A.CRYO.fbK);
      if (!e.boss && !(e.frozenT > 0)) {
        e.frost = (e.frost || 0) + gain;
        if (e.frost >= 1) { e.frost = 0; e.frozenT = fz; FX.ring(e.x, e.y, '#f2f7f0', e.r, e.r * 2.2, 0.3, 3); play('freeze'); }
        else if (Math.random() < A.CRYO.stun) V20S.apply(e, 'stun', 0.5);
      }
    }
    const mx = P.x + Math.cos(ang) * 18, my = P.y + Math.sin(ang) * 18;
    FX.cone(mx, my, ang, arc, s.color, w.evo ? 8 : 6, range / 260);
    for (let i = 0; i < 2; i++) { const a = ang + U.rand(-arc, arc) / 2; FX.add({ x: mx, y: my, vx: Math.cos(a) * range * 1.6, vy: Math.sin(a) * range * 1.6, life: 0.5, max: 0.5, size: w.evo ? 12 : 9, color: '#9aa8a2', drag: 3, kind: 'smoke', grow: 50 }); }
    play('cryo');
  };

  // =====================================================================================================
  // D. Weak-weapon damage pass (bench: Lv.5 / evolved on a fixed dummy field) and on-hit statuses
  // =====================================================================================================
  A.BUFF = { repulsor: 3.2, nova: 3.0, arcwelder: 2.6, tri: 1.3, raillance: 2.4, ripper: 1.65, seeker: 1.7, hellstorm: 1.6, magspike: 1.5, needle: 1.5 };
  const wKey = w => (w && w.id && LL.WEAPONS[w.id] && w.lv !== undefined) ? Wp.key(w) : null;
  A.weaponMul = w => A.BUFF[wKey(w)] || 1;

  // =====================================================================================================
  // E. Artifacts: ×2 strength, a 3-slot rack (1 primary + 2 support at 70%), and kind-pair Links
  // =====================================================================================================
  A.MAG = 2; A.SUPPORT = 0.7;
  A.LINKS = {
    'crit+critdmg': { name: 'Relay Fire', txt: '+8% Overcrit chance, +20% Overcrit damage.' },
    'atk+rate': { name: 'Cyclic Surge', txt: 'Kills grant +12% damage for 2s.' },
    'atk+dr': { name: 'Iron Juggernaut', txt: 'Gain damage equal to 40% of your damage reduction.' },
    'crit+rate': { name: 'Suppression Net', txt: 'Crits Concuss non-commanders for 2s.' },
    'critdmg+dr': { name: 'Counter-Battery', txt: 'After you take a hit, crits deal +40% damage for 2s.' },
    'crit+dr': { name: 'Steady Aim', txt: 'Gain crit chance equal to 25% of your damage reduction.' },
    'atk+critdmg': { name: 'Breach Charge', txt: 'Crits Shred (+3% damage taken per stack, up to 10).' },
    'atk+crit': { name: 'Marksman Feed', txt: '+3% crit chance, +15% damage against targets above 70% Hull.' },
    'critdmg+rate': { name: 'Hot Barrels', txt: 'Gain crit damage equal to your fire rate bonus (up to +60%).' },
    'dr+rate': { name: 'Rolling Fortress', txt: '+12% move speed, -12% dash cooldown.' },
    same: { name: 'Doubled Down', txt: 'Two artifacts of the same kind: both +25% strength.' },
    spectrum: { name: 'Full Spectrum', txt: 'Three different kinds: +6% damage, +6% damage reduction.' }
  };
  const baseMag = B.artMag;
  B.artMag = (a, live) => baseMag(a, live) * A.MAG;
  A.rack = () => { const d = B.d(); if (!Array.isArray(d.eq2)) d.eq2 = [null, null]; return d.eq2; };
  A.rackArts = () => A.rack().map(u => u && B.d().inv.find(a => a.u === u && B.ARTS[a.id])).filter(Boolean);
  A.allArts = () => { const p = B.eqArt(); return (p ? [p] : []).concat(A.rackArts()); };
  A.links = () => {
    const arts = A.allArts(), kinds = arts.map(a => B.ARTS[a.id].kind), out = new Set();
    for (let i = 0; i < kinds.length; i++) for (let j = i + 1; j < kinds.length; j++) {
      if (kinds[i] === kinds[j]) out.add('same'); else out.add([kinds[i], kinds[j]].sort().join('+'));
    }
    if (new Set(kinds).size >= 3) out.add('spectrum');
    return out;
  };
  const kindMul = (a, links) => links.has('same') && A.allArts().filter(x => B.ARTS[x.id].kind === B.ARTS[a.id].kind).length >= 2 ? 1.25 : 1;
  A.rackSet = (slot, u) => {
    const r = A.rack(), d = B.d(); if (slot < 0 || slot > 1) return false;
    if (u && !d.inv.some(a => a.u === u)) return false;
    if (u) { if (d.eq === u) d.eq = null; for (let i = 0; i < 2; i++) if (r[i] === u) r[i] = null; }
    r[slot] = u || null; LL.Save.save(); return true;
  };
  A.rackToggle = u => {
    const r = A.rack(), i = r.indexOf(u);
    if (i >= 0) return A.rackSet(i, null);
    const free = r.indexOf(null); return A.rackSet(free >= 0 ? free : 1, u);
  };
  const baseEqArt = B.equipArt;
  B.equipArt = u => { const r = A.rack(), i = r.indexOf(u); if (i >= 0) r[i] = null; return baseEqArt(u); };
  const baseDis = B.dismantle;
  B.dismantle = u => A.rack().includes(u) ? 0 : baseDis(u);

  const baseApply = B.apply;
  B.apply = (st, K, live) => {
    baseApply(st, K, live);
    const links = A.links(), lv = live ? (G.player ? G.player.lvl : 1) : 1;
    const p = B.eqArt(); if (p && links.has('same')) { const m = kindMul(p, links); if (m > 1) B.ARTS[p.id].apply(st, B.artMag(p, live) * (m - 1), lv); }
    for (const a of A.rackArts()) B.ARTS[a.id].apply(st, B.artMag(a, live) * A.SUPPORT * kindMul(a, links), lv);
    if (links.has('crit+critdmg')) { st.ocChance = (st.ocChance || 0) + 0.08; st.ocDmg = (st.ocDmg || 0) + 0.2; }
    if (links.has('atk+dr')) st.dmg *= 1 + 0.4 * Math.max(0, st.armor || 0);
    if (links.has('crit+dr')) st.crit += 0.25 * Math.max(0, st.armor || 0);
    if (links.has('atk+crit')) st.crit += 0.03;
    if (links.has('critdmg+rate')) st.critMul += Math.min(0.6, Math.max(0, (st.rate || 1) - 1));
    if (links.has('dr+rate')) { if (st.move !== undefined) st.move *= 1.12; if (st.dashCd !== undefined) st.dashCd *= 0.88; }
    if (links.has('spectrum')) { st.dmg *= 1.06; st.armor = Math.min(0.85, 1 - (1 - st.armor) * 0.94); }
    return st;
  };
  // power estimate: give the combat-only Links a flat weight so auto-equip and Threat see them
  const M = LL.Meta, basePM = L.powerMods;
  if (basePM) L.powerMods = sv => {
    const p = basePM(sv), k = A.links();
    if (k.has('atk+rate')) p.off *= 1.06; if (k.has('crit+rate')) p.off *= 1.04; if (k.has('critdmg+dr')) p.off *= 1.05;
    if (k.has('atk+critdmg')) p.off *= 1.08; if (k.has('atk+crit')) p.off *= 1.05;
    for (const a of A.rackArts()) { if (a.id === 'cyclic') p.off *= 1 + 0.04 * B.artMag(a); if (a.id === 'hammer') p.off *= 1 + 0.007 * B.artMag(a); if (a.id === 'demo') p.off *= 1 + 0.01 * B.artMag(a); if (a.id === 'ablative') p.def *= 1 + 0.014 * B.artMag(a); }
    return p;
  };

  // =====================================================================================================
  // F. Combat hooks: weapon buffs, weapon statuses, support-slot artifact effects, Links
  // =====================================================================================================
  const R = () => G.a20 || (G.a20 = { feed: 0, feedT: 0, odT: 0, cbT: 0 });
  const rackHas = id => A.rackArts().find(a => a.id === id) || null;
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    o = o || {};
    if (!e || e.dead || G.state !== 'run') return baseHurt(e, dmg, o);
    const w = G.tpCtx, key = wKey(w), r = R();
    let m = A.BUFF[key] || 1;
    if (key === 'repulsor' || key === 'nova') V20S.apply(e, 'concussed', 2.5);
    else if (key === 'raillance') V20S.apply(e, 'shredded', 4, 1);
    let a;
    if ((a = rackHas('hammer')) && e.boss) m *= 1 + 0.05 * B.artMag(a, true) * A.SUPPORT;
    if ((a = rackHas('demo')) && o.blast) m *= 1 + 0.04 * B.artMag(a, true) * A.SUPPORT;
    if ((a = rackHas('cyclic')) && r.feed) m *= 1 + 0.004 * B.artMag(a, true) * A.SUPPORT * r.feed;
    const links = G.a20links;
    if (links) {
      if (links.has('atk+rate') && r.odT > G.time) m *= 1.12;
      if (links.has('atk+crit') && e.hp > e.max * 0.7) m *= 1.15;
      if (links.has('critdmg+dr') && o.crit && r.cbT > G.time) m *= 1.4;
    }
    const res = baseHurt(e, dmg * m, o);
    if (links && o.crit && !e.dead) {
      if (links.has('crit+rate') && !e.boss) V20S.apply(e, 'concussed', 2);
      if (links.has('atk+critdmg')) V20S.apply(e, 'shredded', 4, 1);
    }
    return res;
  };
  const baseKill = L.onKill;
  L.onKill = (e, ...rest) => {
    const res = baseKill(e, ...rest), r = R();
    if (rackHas('cyclic')) { r.feed = Math.min(30, (r.feed || 0) + 1); r.feedT = G.time; }
    if (G.a20links && G.a20links.has('atk+rate')) r.odT = G.time + 2;
    return res;
  };
  const baseDP = G.damagePlayer;
  G.damagePlayer = (dmg, fx, fy, deb) => {
    const P = G.player;
    if (P && G.state === 'run' && dmg > 0 && !(P.inv > 0 || P.dashT > 0)) {
      const a = rackHas('ablative');
      if (a) dmg *= 1 - Math.min(0.4, 0.05 * B.artMag(a, true) * A.SUPPORT) * (1 - P.hp / Math.max(1, P.maxHp));
      if (G.a20links && G.a20links.has('critdmg+dr')) R().cbT = G.time + 2;
    }
    return baseDP(dmg, fx, fy, deb);
  };
  const baseNew = G.newRun;
  G.newRun = (...a) => { const res = baseNew(...a); G.rods = []; G.a20 = { feed: 0, feedT: 0, odT: 0, cbT: 0 }; G.a20links = A.links(); return res; };
  const baseUpdate = G.update;
  G.update = dt => {
    baseUpdate(dt);
    const r = G.a20; if (r && r.feed && G.time - r.feedT > 2) r.feed = Math.max(0, r.feed - dt * 10);
  };

  // =====================================================================================================
  // G. Auto-equip fills the two support slots by measured Power (Links count)
  // =====================================================================================================
  const V = LL.V20;
  if (V && V.equipBest) {
    const baseEB = V.equipBest;
    V.equipBest = () => {
      const ch = baseEB(), d = B.d(), r = A.rack();
      const lockedIn = u => { const a = u && d.inv.find(x => x.u === u); return !!(a && a.lk); };
      const pw = () => LL.Meta.power(LL.Meta.preRunStats());
      const before = r.join();
      for (let i = 0; i < 2; i++) {
        if (lockedIn(r[i])) continue;
        let best = r[i], bp = (r[i] = best, pw());
        for (const a of d.inv) {
          if (!B.ARTS[a.id] || a.u === d.eq || r.includes(a.u)) continue;
          r[i] = a.u; const p = pw(); if (p > bp * 1.0001) { bp = p; best = a.u; }
        }
        r[i] = best;
      }
      if (r.join() !== before) { ch.push('rack'); LL.Save.save(); }
      return ch;
    };
  }

  // =====================================================================================================
  // I. Save: rack slots must point at owned artifacts
  // =====================================================================================================
  A.sanitize = d => {
    const ar = d.arts; if (!ar || typeof ar !== 'object' || !Array.isArray(ar.inv)) return;
    const ok = new Set(ar.inv.map(a => a && a.u));
    let r = Array.isArray(ar.eq2) ? ar.eq2.slice(0, 2) : [null, null];
    while (r.length < 2) r.push(null);
    r = r.map(u => (typeof u === 'string' && ok.has(u) && u !== ar.eq) ? u : null);
    if (r[0] && r[0] === r[1]) r[1] = null;
    ar.eq2 = r;
  };
})(window.LL);

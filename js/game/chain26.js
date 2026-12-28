// VECTOR WARFARE v2.6.0 — kill chain and Overdrive (LL.C26), and the per-wave numbers behind the Pause and extraction screens.
// Loads after class25.js. The HUD part is js/ui/hud26.js. Nothing here is saved outside a suspended run (d.sus.c26).
//
// Kill chain: every kill within WINDOW seconds of the last one adds to the count. The count alone is a readout. The four chain
// upgrades are one-time draft cards, offered in order, and each works only while the chain is at or above its stage.
// Overdrive: kills made on a chain charge it, and so does Hull taken from a commander, so raids can use it. Spending a full
// charge raises the fire rate slowly to +60% and lets it fall back over the same six seconds.
(function (LL) {
  const C = LL.C26 = {}, G = LL.G, U = LL.U, L = LL.Loadout, K = LL.K24, D = LL.Drafts, In = LL.Input, play = (n, a) => LL.Audio.play(n, a);

  C.WINDOW = 2;                       // seconds of game time without a kill before the chain drops
  C.OD = { time: 6, peak: 0.6, kill: 1 / 90, elite: 1 / 30, boss: 0.2, hull: 2, rate: 1 / 22 }; // rate: most charge gained per second; hull: charges per full commander Hull
  C.STAGES = [
    { at: 10, id: 'chain10', color: '#e6d6a4' }, { at: 25, id: 'chain25', color: '#f0a83c' },
    { at: 50, id: 'chain50', color: '#ee6a34' }, { at: 100, id: 'chain100', color: '#e8404f' }
  ];
  Object.assign(LL.SYNERGIES, {
    chain10: { name: 'Chain Magnet', chain: 0, desc: 'While your kill chain is ×10 or higher: +10% pickup radius.' },
    chain25: { name: 'Chain Optics', chain: 1, desc: 'While your kill chain is ×25 or higher: +8% crit damage.' },
    chain50: { name: 'Chain Servos', chain: 2, desc: 'While your kill chain is ×50 or higher: +12% move speed.' },
    chain100: { name: 'Chain Payload', chain: 3, desc: 'While your kill chain is ×100 or higher: +10% damage.' }
  });
  // Only the next upgrade is ever in the draft pool
  C.offer = id => { const s = LL.SYNERGIES[id]; return !s || s.chain === undefined || !s.chain || G.syn.has(C.STAGES[s.chain - 1].id); };
  C.stageOf = n => { let s = 0; while (s < 4 && n >= C.STAGES[s].at) s++; return s; };
  C.active = i => !!G.c26 && G.c26.stage > i && G.syn.has(C.STAGES[i].id);
  C.next = n => (C.STAGES.find(s => n < s.at) || {}).at || 0;

  const fresh = () => ({ n: 0, t: 0, stage: 0, best: 0, bestAt: 0, kick: 0, lost: 0, lostT: 0, od: 0, budget: C.OD.rate, on: 0, uses: 0, hit: 0, hitBy: '', healed: 0, taken: 0, w0: 0, waves: [], snap: {}, last: 0, picks: 0 });

  // ---------------- chain ----------------
  const setStage = R => { const s = C.stageOf(R.n); if (s === R.stage) return; const up = s > R.stage; R.stage = s; if (C.STAGES.some(x => G.syn.has(x.id))) G.recalc(); if (up) { play('chain26', s); R.kick = 1; } };
  const charge = (R, v) => {
    if (R.on > 0 || R.od >= 1) return;
    v = Math.min(v, R.budget); R.budget -= v; R.od = Math.min(1, R.od + v);
    if (R.od > 0.9999) { R.od = 1; play('odready26'); }
  };
  C.drop = () => { const R = G.c26; if (!R || !R.n) return; if (R.n >= 10) { R.lost = R.n; R.lostT = 1.2; } R.n = 0; R.t = 0; setStage(R); };
  const baseKill = G.killEnemy;
  G.killEnemy = (e, ...a) => {
    const k0 = G.kills, r = baseKill(e, ...a), R = G.c26; if (!R || G.kills === k0) return r;
    R.n++; R.t = C.WINDOW; R.kick = Math.max(R.kick, 0.45); if (R.n > R.best) { R.best = R.n; R.bestAt = G.wave; } setStage(R);
    if (R.n > 1) charge(R, e.boss ? C.OD.boss : e.elite ? C.OD.elite : C.OD.kill);
    return r;
  };

  // ---------------- Overdrive ----------------
  // k: 0 to 1 over the burst. Climbs for the first 60% of it, then eases back to nothing.
  C.curve = p => { const s = x => x * x * (3 - 2 * x); return p <= 0 || p >= 1 ? 0 : p < 0.6 ? s(p / 0.6) : s((1 - p) / 0.4); };
  G.odMul = () => { const R = G.c26; return R && R.on > 0 ? 1 + C.OD.peak * C.curve(1 - R.on / C.OD.time) : 1; };
  C.ready = () => !!G.c26 && G.c26.od >= 1 && G.c26.on <= 0;
  C.use = () => {
    const R = G.c26, P = G.player; if (!R || G.state !== 'run') return false;
    if (!C.ready()) { if (R.on <= 0) play('deny'); return false; }
    R.on = C.OD.time; R.od = 0; R.uses++; play('od26'); LL.FX.ring(P.x, P.y, '#ff5a4a', P.r, 260, 0.5, 6); LL.FX.burst(P.x, P.y, '#ffd9a0', 26, 1.8, 0.5, 3); G.shake(4); return true;
  };
  const baseRate = G.fireRateMul; G.fireRateMul = () => baseRate() * G.odMul(); // on top of the ceiling, or a finished build would get nothing from it

  // ---------------- buffs ----------------
  const baseRecalc = G.recalc;
  G.recalc = initial => { baseRecalc(initial); const s = G.stats; if (!s || !G.c26) return; if (C.active(0)) s.pickup *= 1.1; if (C.active(1)) s.critMul *= 1.08; if (C.active(2)) s.move *= 1.12; if (C.active(3)) s.dmg *= 1.1; };

  // ---------------- run numbers: biggest hit, damage taken, Hull repaired, damage per wave ----------------
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    const h0 = e.hp, r = baseHurt(e, dmg, o), R = G.c26; if (!R || !(h0 > 0)) return r;
    const d = h0 - Math.max(0, e.hp); if (d > R.hit && Number.isFinite(d)) { R.hit = d; R.hitBy = LL.UI.dmgKey ? LL.UI.dmgKey(o) : ''; }
    if (e.boss && d > 0 && e.max > 0) charge(R, d / e.max * C.OD.hull);
    return r;
  };
  const baseHitP = G.onPlayerHit; G.onPlayerHit = (...a) => { if (baseHitP) baseHitP(...a); if (G.c26) G.c26.taken += a[2] || 0; };
  const baseHeal = G.heal; G.heal = n => { const P = G.player, h0 = P ? P.hp : 0, r = baseHeal(n); if (G.c26 && P && P.hp > h0) G.c26.healed += P.hp - h0; return r; };
  C.MAXW = 240;
  // Close the wave on show and return its row: total and damage per source since the last close
  const cut = (R, w) => {
    const by = {}, snap = {}; let d = 0;
    for (const [k, m] of LL.UI.dmgLog()) { const v = m.d - (R.snap[k] || 0); snap[k] = m.d; if (v > 0) { by[k] = v; d += v; } }
    return { row: { w, d, by }, snap };
  };
  C.closeWave = () => { const R = G.c26; if (!R) return; const c = cut(R, R.w0); R.snap = c.snap; R.waves.push(c.row); if (R.waves.length > C.MAXW) R.waves.shift(); R.w0 = G.wave; };
  C.waves = () => { const R = G.c26; if (!R) return []; const c = cut(R, R.w0).row; return c.d > 0 ? R.waves.concat([c]) : R.waves.slice(); };

  const baseUpdate = G.update;
  G.update = dt => {
    baseUpdate(dt); const R = G.c26; if (!R || G.state !== 'run') return;
    R.budget = Math.min(C.OD.rate * 1.5, R.budget + dt * C.OD.rate); R.kick = Math.max(0, R.kick - dt * 4); R.lostT = Math.max(0, R.lostT - dt);
    if (R.n > 0 && (R.t -= dt) <= 0) C.drop();
    if (R.on > 0 && (R.on -= dt) <= 0) { R.on = 0; play('odend26'); }
    if (G.wave !== R.w0) C.closeWave();
  };
  const baseApply = D.apply; D.apply = o => { if (G.c26) G.c26.picks++; return baseApply(o); }; // cards taken, for the recap
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.c26 = fresh(); const r = baseNew(...a); G.c26.w0 = G.wave; G.c26.snap = {}; return r; };

  // ---------------- suspend and resume ----------------
  const r3 = v => v > 0 ? +v.toPrecision(4) : 0;
  const basePack = K.pack;
  K.pack = () => { const s = basePack(), R = G.c26; s.c26 = { picks: R.picks, best: R.best, bestAt: R.bestAt, od: R.od, uses: R.uses, hit: r3(R.hit), hitBy: R.hitBy, healed: r3(R.healed), taken: r3(R.taken), waves: C.waves().slice(-120).map(x => [x.w, r3(x.d), Object.fromEntries(Object.entries(x.by).map(([k, v]) => [k, r3(v)]))]) }; return s; };
  const baseResume = K.resume;
  K.resume = () => {
    const s = LL.Save.data.sus, c = s && s.c26, ok = baseResume(), R = G.c26; if (!ok || !R) return ok;
    if (c) { Object.assign(R, { picks: c.picks || 0, best: c.best, bestAt: c.bestAt, od: c.od, uses: c.uses, hit: c.hit, hitBy: c.hitBy, healed: c.healed, taken: c.taken }); R.waves = c.waves.map(x => ({ w: x[0], d: x[1], by: x[2] })); }
    R.w0 = G.wave; for (const [k, m] of LL.UI.dmgLog()) R.snap[k] = m.d; return ok;
  };
  C.cleanSus = c => {
    if (!c || typeof c !== 'object') return null; const n = (v, hi) => Math.min(hi, Math.max(0, Number.isFinite(+v) ? +v : 0));
    return { picks: Math.floor(n(c.picks, 1e6)), best: Math.floor(n(c.best, 1e9)), bestAt: Math.floor(n(c.bestAt, 1e5)), od: n(c.od, 1), uses: Math.floor(n(c.uses, 1e6)), hit: n(c.hit, 1e300), hitBy: typeof c.hitBy === 'string' ? c.hitBy.slice(0, 40) : '', healed: n(c.healed, 1e300), taken: n(c.taken, 1e300),
      waves: (Array.isArray(c.waves) ? c.waves : []).filter(x => Array.isArray(x)).slice(-120).map(x => [Math.floor(n(x[0], 1e5)), n(x[1], 1e300), Object.fromEntries(Object.entries(x[2] && typeof x[2] === 'object' ? x[2] : {}).slice(0, 20).map(([k, v]) => [String(k).slice(0, 40), n(v, 1e300)]))]) };
  };
})(window.LL);

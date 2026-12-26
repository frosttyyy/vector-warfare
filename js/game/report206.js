// VECTOR WARFARE v2.0.6 — run report (LL.R206): what hit you in the last five seconds, damage dealt over time, damage-over-time
// credit and the Combat clarity dimmer. Loads after front20.js; the Results screen (ui17.js) reads recap() and curve().
(function (LL) {
  const R = LL.R206 = {}, G = LL.G, E = LL.Enemies, St = LL.Status, FX = LL.FX, U = LL.U, S = () => LL.Save.data;

  // =====================================================================================================
  // A. Hits taken. Every G.damagePlayer caller names its attack through G.hitBy(kind, hostile or name).
  //    how: contact = body contact · floor = marked on the floor first · shot = travelling round
  // =====================================================================================================
  R.WINDOW = 5;
  R.KIND = {
    round: { name: 'Hostile round', how: 'shot' }, missile: { name: 'Homing missile', how: 'shot' }, wave: { name: 'Shockwave', how: 'shot' },
    contact: { name: 'Body contact', how: 'contact' }, charge: { name: 'Charge', how: 'floor' },
    shell: { name: 'Artillery shell', how: 'floor' }, blast: { name: 'Ground blast', how: 'floor' }, mine: { name: 'Mine', how: 'floor' },
    beam: { name: 'Beam', how: 'floor' }, lane: { name: 'Lane laser', how: 'floor' }, strike: { name: 'Marked strike', how: 'floor' },
    shock: { name: 'Phase shockwave', how: 'floor' }, grid: { name: 'Plasma cutter grid', how: 'floor' }, purge: { name: 'Sanctum purge', how: 'floor' },
    hazard: { name: 'Sector hazard', how: 'floor' }
  };
  const fresh = () => ({ hits: [], width: 1, pts: [], acc: 0, last: 0 });
  let run = fresh();
  G.onPlayerHit = (k, w, total, shield, hull0) => {
    const P = G.player, t = G.time || 0, H = run.hits, a = U.clamp((G.stats && G.stats.armor) || 0, 0, 0.95), floor = LL.V18 && LL.V18.hitFloor ? LL.V18.hitFloor() : 0;
    const cap = P.maxHp * (LL.hitCap ? LL.hitCap() : 0.3);
    H.push({
      t, k: R.KIND[k] ? k : 'round', w: G.nameOf(w), total, shield, hull: Math.min(Math.max(0, hull0), total - shield), over: Math.max(0, total - shield - Math.max(0, hull0)), hull0: Math.max(0, hull0), armor: a, corr: St.pHas('corroded'),
      share: total - shield >= cap * 0.98 || (floor > 0 && total <= floor * P.maxHp * (1 - a * 0.5) * 1.05) // sized as a share of Max Hull: more Hull does not help
    });
    while (H.length && H[0].t < t - R.WINDOW) H.shift();
  };
  // cause: 'hit' | 'clock' (raid clock ran out) | 'abandon'
  R.recap = () => {
    const P = G.player, H = run.hits, last = H[H.length - 1];
    if (G.raid && G.raid.expired) return { cause: 'clock' };
    if (!P || P.hp > 0 || !last) return { cause: 'abandon' };
    const L = H.filter(h => h.t >= last.t - R.WINDOW), by = new Map();
    let total = 0, share = 0; const how = { contact: 0, floor: 0, shot: 0 };
    for (const h of L) {
      const d = h.hull + h.shield, id = h.k + '|' + (h.w || ''), m = by.get(id) || by.set(id, { k: h.k, w: h.w, d: 0, n: 0 }).get(id);
      m.d += d; m.n++; total += d; how[R.KIND[h.k].how] += d; if (h.share) share += d;
    }
    const rows = [...by.values()].sort((a, b) => b.d - a.d);
    return { cause: 'hit', last, rows, total, n: L.length, span: Math.max(0, last.t - L[0].t), how, maxHp: P.maxHp, need: R.need(last, L, total, share), hint: R.hint(how, total) };
  };
  // What it would have taken to live through the final hit: extra Hull (or shield), or damage reduction across the window.
  // Hits sized as a share of Max Hull ignore both, so those deaths say so instead.
  R.need = (last, L, total, share) => {
    if (share > total * 0.5) return { capped: true };
    const over = last.over, sum = total + over; if (!(over > 0) || !(sum > 0)) return null;
    const a = last.armor, a2 = 1 - (1 - a) * (1 - over / sum);
    return { hull: Math.ceil(over), dr: Math.max(1, Math.ceil((a2 - a) * 100)), from: Math.round(a * 100) };
  };
  R.hint = (how, total) => {
    const top = Object.keys(how).sort((a, b) => how[b] - how[a])[0];
    return how[top] < total * 0.5 ? 'mixed' : top;
  };

  // attacks a unit leaves behind when it dies carry its name
  const baseDeath = E.onDeath;
  E.onDeath = e => { const p = E.actor; E.actor = e; try { return baseDeath(e); } finally { E.actor = p; } };

  // =====================================================================================================
  // B. Damage over time: remember who applied it, then credit every tick to the damage log and boss damage
  // =====================================================================================================
  const DOT = { burn: 'burn', scorch: 'burn', bleed: 'bleed', frostburn: 'frostburn', severed: 'severed' };
  const stamp = (e, k) => { const key = LL.UI && LL.UI.dmgKey && LL.UI.dmgKey(); if (key && key !== 'other') (e.dotBy || (e.dotBy = {}))[k] = key; };
  const baseApply = St.apply;
  St.apply = (e, kind, ...a) => { const r = baseApply(e, kind, ...a); if (e && !e.dead && DOT[kind]) stamp(e, DOT[kind]); return r; };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => { const b0 = e.burnT || 0, r = baseHurt(e, dmg, o); if (!e.dead && (e.burnT || 0) > b0) stamp(e, 'burn'); return r; }; // ignite procs write burnT directly
  G.onDot = (e, d, key) => {
    if (G.state !== 'run') return;
    const UI = LL.UI; if (UI.dmgAdd) UI.dmgAdd(key, d, 0); if (UI.dpsAdd) UI.dpsAdd(d);
    if (LL.V19) LL.V19.bossHit(e, d);
  };

  // =====================================================================================================
  // C. Damage curve: at most 120 samples; when full, pairs merge and the sample width doubles
  // =====================================================================================================
  R.MAXPTS = 120;
  R.sample = dt => {
    run.acc += dt; if (run.acc < run.width) return;
    const tot = LL.UI.dmgTotal ? LL.UI.dmgTotal() : 0;
    run.pts.push({ d: tot - run.last, s: run.acc }); run.last = tot; run.acc = 0;
    if (run.pts.length < R.MAXPTS) return;
    const q = []; for (let i = 0; i + 1 < run.pts.length; i += 2) q.push({ d: run.pts[i].d + run.pts[i + 1].d, s: run.pts[i].s + run.pts[i + 1].s });
    run.pts = q; run.width *= 2;
  };
  R.curve = () => run.pts.map(p => p.d / Math.max(0.01, p.s)); // DPS per sample

  // =====================================================================================================
  // D. Combat clarity: your own effects drop to 35% while hostile warnings are up (75% otherwise), eased
  // =====================================================================================================
  R.DIM = { warn: 0.35, idle: 0.75, ease: 8 };
  R.warned = () => {
    const near = (x, y) => G.vis ? G.vis(x, y, 200) : true;
    if ((G.tele18 || []).some(t => !t.fired && t.dmg !== 0 && near(t.x, t.y))) return true;
    if (G.shells.some(s => near(s.tx, s.ty)) || G.beams.some(b => !b.affix) || G.lanes.length) return true;
    return !!((G.shocks && G.shocks.length) || (G.cutters && G.cutters.length) || (G.dg && G.dg.ring));
  };
  const baseUpdate = G.update;
  G.update = dt => {
    baseUpdate(dt);
    if (G.state !== 'run') return;
    R.sample(dt);
    const to = S().settings.clarity ? (R.warned() ? R.DIM.warn : R.DIM.idle) : 1;
    FX.dim += (to - FX.dim) * Math.min(1, dt * R.DIM.ease); if (Math.abs(to - FX.dim) < 0.005) FX.dim = to;
  };
  const baseNew = G.newRun;
  G.newRun = (...a) => { run = fresh(); FX.dim = 1; E.actor = null; return baseNew(...a); };
})(window.LL);

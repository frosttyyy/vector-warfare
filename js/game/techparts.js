// VECTOR WARFARE v1.4 P2 — Weapon Mod Sockets ("Tech-Parts"). Every weapon class has 3 sockets (Barrel | Chamber | Capacitor).
// Parts are behaviour-altering, drop at Rare–Mythic (no new rarity), merge 3-to-1, and live in save.techparts (separate from gear).
// Runtime attribution: G.tpCtx = the weapon instance whose update / shot / spawned object is dealing damage (weapons*.js, arsenal.js).
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G;
  const play = (n, a) => LL.Audio.play(n, a);
  const S = () => LL.Save.data;

  LL.TP_SOCKETS = ['barrel', 'chamber', 'capacitor'];
  LL.TP_SOCKET_NAME = { barrel: 'Barrel', chamber: 'Chamber', capacitor: 'Capacitor' };
  LL.TP_RARITIES = ['rare', 'epic', 'legendary', 'mythic'];
  // weapon families (base weapon id → tags). Evolutions keep their base id.
  LL.WEAPON_FAM = {
    pulse: ['gauss'], scatter: ['burst'], tri: ['burst', 'rail'], orbit: ['drone'], singularity: ['gravity'], arcwelder: ['field'], razor: ['glaive'], cryo: ['field'],
    magspike: ['gauss'], ionbeacon: ['plasma'], seeker: ['ordnance'], repulsor: ['field', 'plasma'], voidcore: ['gravity', 'plasma'], glaive: ['glaive'], chrono: ['rail'],
    mortar: ['mortar', 'artillery', 'ordnance'], sovereign: ['rail', 'plasma'], cataclysm: ['ordnance', 'plasma', 'artillery']
  };
  LL.FAM_NAME = { gauss: 'Gauss', burst: 'Burst', rail: 'Rail', drone: 'Drone', gravity: 'Gravity', field: 'Field', glaive: 'Glaive', plasma: 'Plasma', ordnance: 'Ordnance', mortar: 'Mortar', artillery: 'Artillery' };
  const pc = x => Math.round(x * 100) + '%';
  // m = rarity magnitude (Rare .55 · Epic .70 · Legendary .85 · Mythic 1.00); headline numbers are the Mythic values
  LL.TECH_PARTS = {
    fork: { name: 'Arc-Forking Coupler', socket: 'barrel', fam: ['rail', 'gauss', 'burst'], icon: 'tp_fork',
      text: m => 'Critical hits fork 2 jagged chain-lightning arcs into nearby hostiles for ' + pc(0.45 * m) + ' of the hit.' },
    cluster: { name: 'Cluster Sub-Munition Rack', socket: 'barrel', fam: ['ordnance', 'mortar'], icon: 'tp_cluster',
      text: m => 'Explosions spawn 3 micro-bomblets that seek nearby Elites and commanders for ' + pc(0.35 * m) + ' blast damage each.' },
    echo: { name: 'Echo-Cycle Breech', socket: 'barrel', fam: 'any', icon: 'tp_echo',
      text: m => 'Every ' + Math.round(8 - 3 * (m - 0.55) / 0.45) + 'th volley re-cycles the breech instantly: a free double-tap.' },
    lens: { name: 'Focused Containment Lens', socket: 'chamber', fam: ['gravity', 'plasma'], icon: 'tp_lens',
      text: m => 'Singularity / plasma radius −25% (less clutter); this weapon deals +' + pc(0.65 * m) + ' damage and ignores ' + pc(0.3 * m) + ' of commander armor.' },
    breach: { name: 'Breaching Charge Chamber', socket: 'chamber', fam: 'any', icon: 'tp_breach',
      text: m => 'Hits on hostiles above 80% Hull deal +' + pc(0.4 * m) + ' damage: opens armored targets fast.' },
    cryo: { name: 'Cryo-Vent Shroud', socket: 'capacitor', fam: ['artillery', 'mortar', 'glaive'], icon: 'tp_cryo',
      text: m => 'Every 3rd volley vents a frost trail (Chilled, −45% move). Kills on chilled or frozen hostiles cut this weapon\'s cooldown by ' + (0.15 * m).toFixed(2) + 's.' },
    harmonic: { name: 'Harmonic Over-Resonator', socket: 'capacitor', fam: ['field', 'drone'], icon: 'tp_harmonic',
      text: m => 'Pulse / cycle frequency +' + pc(0.25 * m) + '. Each hostile that dies inside the field (220 radius) restores ' + (2 * m).toFixed(1) + ' Shield.' },
    surge: { name: 'Surge-Dump Capacitor', socket: 'capacitor', fam: 'any', icon: 'tp_surge',
      text: m => 'Every 8th volley dumps the capacitor: a 200-radius arc nova for ' + Math.round(60 * m) + '× damage scale, Shocking everything it touches.' }
  };
  const TP = LL.TechParts = {};
  TP.MAG = { rare: 0.55, epic: 0.7, legendary: 0.85, mythic: 1 };
  TP.POWER = { rare: 0.03, epic: 0.05, legendary: 0.08, mythic: 0.12 };
  TP.SALVAGE = { rare: 40, epic: 120, legendary: 350, mythic: 900 };
  TP.CAP = 120;
  TP.fits = (pid, wid) => { const d = LL.TECH_PARTS[pid], f = LL.WEAPON_FAM[wid] || []; return !!d && (d.fam === 'any' || d.fam.some(t => f.includes(t))); };
  TP.data = () => S().techparts;
  TP.find = u => TP.data().inv.find(p => p.u === u);
  TP.sockets = wid => TP.data().sockets[wid] || { barrel: null, chamber: null, capacitor: null };
  TP.where = u => { const so = TP.data().sockets; for (const w in so) for (const k of LL.TP_SOCKETS) if (so[w][k] === u) return [w, k]; return null; };
  TP.make = (id, r) => { const d = TP.data(); d.seq = (d.seq || 0) + 1; return { u: 'tp' + Date.now().toString(36) + d.seq.toString(36), id, r }; };
  // resolved effect map for a weapon class: { fork: m, lens: m, ... }
  TP.effects = wid => {
    const so = TP.sockets(wid), out = {}; let any = false;
    for (const k of LL.TP_SOCKETS) { const p = so[k] && TP.find(so[k]); if (p && LL.TECH_PARTS[p.id] && TP.fits(p.id, wid)) { out[p.id] = TP.MAG[p.r]; any = true; } }
    return any ? out : null;
  };
  TP.powerMul = sv => {
    sv = sv || S(); if (!sv.techparts) return 1;
    const wi = sv.inventory.find(i => i.id === sv.armory.equipped.weapon), wid = wi && wi.weapon; if (!wid) return 1;
    const so = sv.techparts.sockets[wid]; if (!so) return 1;
    let m = 1; for (const k of LL.TP_SOCKETS) { const p = so[k] && sv.techparts.inv.find(q => q.u === so[k]); if (p && TP.fits(p.id, wid)) m += TP.POWER[p.r] || 0; }
    return m;
  };

  // ---------- inventory actions (all save on success) ----------
  TP.equip = (u, wid) => {
    const p = TP.find(u); if (!p || !LL.WEAPONS[wid] || !TP.fits(p.id, wid)) return false;
    const d = TP.data(), at = TP.where(u); if (at) d.sockets[at[0]][at[1]] = null;
    const so = d.sockets[wid] = d.sockets[wid] || { barrel: null, chamber: null, capacitor: null };
    so[LL.TECH_PARTS[p.id].socket] = u; LL.Save.save(); return true;
  };
  TP.unequip = (wid, sock) => { const so = TP.data().sockets[wid]; if (!so || !so[sock]) return false; so[sock] = null; LL.Save.save(); return true; };
  TP.mergeable = (id, r) => r !== 'mythic' && TP.data().inv.filter(p => p.id === id && p.r === r && !TP.where(p.u)).length >= 3;
  TP.merge = (id, r) => {
    if (!TP.mergeable(id, r)) return null;
    const d = TP.data(), use = d.inv.filter(p => p.id === id && p.r === r && !TP.where(p.u)).slice(0, 3);
    d.inv = d.inv.filter(p => !use.includes(p));
    const out = TP.make(id, LL.TP_RARITIES[LL.TP_RARITIES.indexOf(r) + 1]); d.inv.push(out); LL.Save.save(); return out;
  };
  TP.salvage = u => {
    const d = TP.data(), p = TP.find(u); if (!p || TP.where(u)) return 0;
    d.inv = d.inv.filter(q => q !== p); const v = TP.SALVAGE[p.r] || 0; S().account.scrap += v; LL.Save.save(); return v;
  };
  // ---------- drops ----------
  TP.W_BOSS = { 4: [50, 35, 13, 2], 5: [30, 40, 24, 6], 6: [10, 35, 40, 15] };
  TP.W_DUNGEON = d => [Math.max(10, 50 - 8 * d), 35, 12 + 5 * d, 3 + 3 * d];
  TP.W_CRATE = { field: [[0.03, [80, 18, 2, 0]]], sgrade: [[0.08, [45, 38, 14, 3]]], ordnance: [[0.12, [40, 40, 16, 4]]], vault: [[0.25, [0, 45, 40, 15]]] };
  TP.roll = w => { const r = LL.TP_RARITIES[U.weighted(w.map((x, i) => [i, x]))]; return TP.make(U.pick(Object.keys(LL.TECH_PARTS)), r); };
  TP.add = p => {
    const d = TP.data();
    if (d.inv.length >= TP.CAP) { S().account.scrap += TP.SALVAGE[p.r]; return false; }
    d.inv.push(p); return true;
  };
  TP.grant = (n, w, from) => {
    const got = [];
    for (let i = 0; i < n; i++) { const p = TP.roll(w); if (TP.add(p)) got.push(p); }
    if (got.length && LL.UI && LL.UI.toast) LL.UI.toast((from ? from + ': ' : '') + got.map(p => LL.RARITY_NAME[p.r] + ' ' + LL.TECH_PARTS[p.id].name).join(', '));
    if (got.length) LL.Save.save();
    return got;
  };
  TP.dropFromBoss = n => { if (G.run) { G.run.parts = (G.run.parts || []).concat(TP.grant(n, TP.W_BOSS[Math.min(6, Math.max(4, G.sector.tier || 4))], 'Tech-Part')); } };
  // ---------- save schema (called from Save.sanitize) ----------
  TP.sanitize = d => {
    const raw = d.techparts && typeof d.techparts === 'object' ? d.techparts : {};
    const seen = new Set(), inv = [];
    for (const p of Array.isArray(raw.inv) ? raw.inv : []) {
      if (!p || typeof p.u !== 'string' || seen.has(p.u) || !LL.TECH_PARTS[p.id] || !LL.TP_RARITIES.includes(p.r)) continue;
      seen.add(p.u); inv.push({ u: p.u, id: p.id, r: p.r });
    }
    const sockets = {}, used = new Set(), rs = raw.sockets && typeof raw.sockets === 'object' ? raw.sockets : {};
    for (const wid of Object.keys(rs)) {
      if (!LL.WEAPONS[wid] || !rs[wid] || typeof rs[wid] !== 'object') continue;
      const so = { barrel: null, chamber: null, capacitor: null };
      for (const k of LL.TP_SOCKETS) { const u = rs[wid][k], p = inv.find(q => q.u === u); if (p && !used.has(u) && LL.TECH_PARTS[p.id].socket === k && TP.fits(p.id, wid)) { so[k] = u; used.add(u); } }
      if (so.barrel || so.chamber || so.capacitor) sockets[wid] = so;
    }
    d.techparts = { inv: inv.slice(0, TP.CAP), sockets, seq: Math.max(0, Math.floor(+raw.seq || 0)) };
  };

  // ---------- runtime ----------
  const baseMake = G.makeWeapon;
  G.makeWeapon = id => { const w = baseMake(id); w.tpFx = TP.effects(id); return w; };
  // Focused Containment Lens: the socketed weapon creates its wells / spheres / beams with a 25% tighter area
  for (const id of Object.keys(LL.Weapons.custom)) {
    const f = LL.Weapons.custom[id];
    LL.Weapons.custom[id] = (w, dt) => {
      if (!(w.tpFx && w.tpFx.lens) || !G.stats) return f(w, dt);
      const a = G.stats.area; G.stats.area = a * 0.75;
      try { return f(w, dt); } finally { G.stats.area = a; }
    };
  }
  // objects pushed while a weapon owns the context inherit it (wells, ions, spheres, mortar shells, sweeps, rifts…)
  const LISTS = ['wells', 'ions', 'arty', 'vortex', 'sweeps', 'm84q', 'spheres', 'rifts', 'pshells', 'pools'];
  const tagList = arr => {
    if (!arr || arr.__tp) return;
    Object.defineProperty(arr, '__tp', { value: true });
    const push = arr.push;
    arr.push = function (...xs) { const c = G.tpCtx; if (c) for (const x of xs) if (x && typeof x === 'object' && x.tp === undefined) x.tp = c; return push.apply(this, xs); };
  };
  const baseUpd = LL.Weapons.update;
  LL.Weapons.update = dt => {
    for (const k of LISTS) tagList(G[k]);
    for (const w of G.weapons) {
      if (w.tpFx === undefined) w.tpFx = TP.effects(w.id);
      if (w.tpFx && w.tpFx.harmonic && !w.tpRate) { w.tpRate = true; w.rateMul = (w.rateMul || 1) * (1 + 0.25 * w.tpFx.harmonic); }
    }
    G.tpCtx = null;
    baseUpd(dt);
    G.tpCtx = null;
    updFrost(dt);
    G.tpBudget = Math.min(1.5, (G.tpBudget || 0) + dt * 1.5);
  };
  // damage hooks: Lens, Breaching Charge, Arc-Forking
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o = {}) => {
    const w = G.tpCtx, fx = w && w.tpFx;
    if (fx && !o.fork) {
      if (fx.lens) {
        dmg *= 1 + 0.65 * fx.lens;
        if (e.boss) { const a = ((G.diff && G.diff.armor !== undefined ? G.diff.armor : LL.BOSS_ARMOR) + 0.04) * (e.mini ? 0.5 : 1); if (a > 0 && a < 1) dmg *= (1 - a * (1 - 0.3 * fx.lens)) / (1 - a); }
      }
      if (fx.breach && e.hp > e.max * 0.8) dmg *= 1 + 0.4 * fx.breach;
    }
    const dealt = baseHurt(e, dmg, o);
    if (fx && fx.fork && o.crit && !o.fork && dealt > 0 && G.time - (w.forkT || -9) > 0.05) {
      w.forkT = G.time; const hit = new Set([e]); let from = e;
      for (let k = 0; k < 2; k++) {
        const n = LL.Weapons.nearest(from.x, from.y, 240, hit); if (!n) break; hit.add(n);
        FX.arc(from.x, from.y, n.x, n.y, '#9fc4e8', 0.16, 8); G.tpCtx = null;
        try { G.hurtEnemy(n, dmg * 0.45 * fx.fork, { silent: true, fork: true, status: ['shock', 1.5] }); } finally { G.tpCtx = w; }
        from = n;
      }
      play('fork');
    }
    return dealt;
  };
  // Cluster Sub-Munition Rack
  const baseBlast = G.blast;
  G.blast = (x, y, r, dmg, color, big, status) => {
    baseBlast(x, y, r, dmg, color, big, status);
    const w = G.tpCtx, fx = w && w.tpFx; if (!fx || !fx.cluster || G.time - (w.clT || -9) < 0.15) return;
    let live = 0; for (const s of G.shots) if (s.bomblet) live++; if (live > 45) return;
    w.clT = G.time;
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * U.TAU, s = LL.Weapons.mkShot(x, y, a, 380, dmg * 0.35 * fx.cluster / 0.6, 1.6, 3, 0, '#ffb04a', 'missile', false);
      s.blastR = 38; s.bomblet = true; s.tp = null; s.boomCol = '#ffb04a';
      let best = null, bd = 420 * 420; for (const e of G.query(x, y, 420)) if (!e.dead && (e.elite || e.boss)) { const d = U.dist2(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
      if (best) { s.tgt = best; s.rt = 0.8; }
      G.shots.push(s);
    }
    play('bomblet');
  };
  // per-volley parts: Echo-Cycle Breech, Surge-Dump Capacitor, Cryo-Vent Shroud
  const baseVolley = LL.Loadout.onVolley;
  LL.Loadout.onVolley = w => {
    baseVolley(w);
    const fx = w.tpFx; if (!fx) return;
    w.tpVol = (w.tpVol || 0) + 1;
    if (fx.echo && w.tpVol % Math.round(8 - 3 * (fx.echo - 0.55) / 0.45) === 0) w.cd = Math.min(w.cd, 0.05);
    if (fx.surge && w.tpVol % 8 === 0) {
      const P = G.player, R = 200 * G.stats.area, d = (60 * fx.surge) * G.stats.dmg * G.stats.zap + G.wave * 4;
      FX.ring(P.x, P.y, '#9fc4e8', P.r, R, 0.35, 6);
      for (let i = 0; i < 6; i++) { const a = Math.random() * U.TAU; FX.arc(P.x, P.y, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, '#9fc4e8', 0.14, 7); }
      for (const e of G.query(P.x, P.y, R)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < (R + e.r) ** 2) G.hurtEnemy(e, d, { silent: true, field: true, status: ['shock', 2] });
      play('zap');
    }
    if (fx.cryo && w.tpVol % 3 === 0) {
      const P = G.player, a = G.lastAim !== null && G.lastAim !== undefined ? G.lastAim : P.face;
      for (let i = 1; i <= 5; i++) if (G.tpFrost.length < 40) G.tpFrost.push({ x: P.x + Math.cos(a) * i * 70, y: P.y + Math.sin(a) * i * 70, r: 55 * G.stats.area, t: 4, max: 4, w });
      play('cryo');
    }
  };
  function updFrost(dt) {
    if (!G.tpFrost) return;
    for (let i = G.tpFrost.length - 1; i >= 0; i--) {
      const f = G.tpFrost[i]; f.t -= dt; if (f.t <= 0) { G.tpFrost.splice(i, 1); continue; }
      for (const e of G.query(f.x, f.y, f.r)) if (!e.dead && U.dist2(f.x, f.y, e.x, e.y) < (f.r + e.r) ** 2) e.chillT = Math.max(e.chillT || 0, 0.4);
    }
  }
  // per-kill parts: Cryo-Vent cooldown refund, Harmonic Shield restore
  const baseKill = LL.Loadout.onKill;
  LL.Loadout.onKill = e => {
    baseKill(e);
    if (!G.weapons) return;
    const P = G.player, frozen = e.chillT > 0 || e.frozenT > 0;
    for (const w of G.weapons) {
      const fx = w.tpFx; if (!fx) continue;
      if (fx.cryo && frozen && G.tpBudget >= 0.15 * fx.cryo && w.cd > 0) { G.tpBudget -= 0.15 * fx.cryo; w.cd = Math.max(0, w.cd - 0.15 * fx.cryo); }
      if (fx.harmonic && P && !LL.Status.pHas('corroded') && U.dist2(P.x, P.y, e.x, e.y) < (220 * G.stats.area) ** 2) {
        const cap = P.maxHp * 0.3; if (P.shield < cap) P.shield = Math.min(cap, (P.shield || 0) + 2 * fx.harmonic);
      }
    }
  };
  const baseNew = G.newRun;
  G.newRun = () => { G.tpFrost = []; G.tpBudget = 1.5; G.tpCtx = null; baseNew(); };
  // Power: parts socketed on the equipped Primary's weapon class raise the offense term
  const basePM = LL.Loadout.powerMods;
  LL.Loadout.powerMods = sv => { const p = basePM(sv); p.off *= TP.powerMul(sv); return p; };
  // Drops: every Dungeon Sanctum commander, Supply Crates (bonus roll on top of the normal pull; odds and pity untouched)
  const baseKilled = G.onBossKilled;
  G.onBossKilled = e => { baseKilled(e); if (G.dg) G.run.parts = (G.run.parts || []).concat(TP.grant(1, TP.W_DUNGEON(G.dg.depth || 1), 'Sanctum Tech-Part')); };
  const baseOpen = LL.Crates.open;
  LL.Crates.open = (type, n) => {
    const res = baseOpen(type, n); if (!res) return res;
    const t = TP.W_CRATE[type]; res.parts = [];
    if (t) for (let i = 0; i < n; i++) for (const [ch, w] of t) if (Math.random() < ch) { const p = TP.roll(w); if (TP.add(p)) res.parts.push(p); }
    if (res.parts.length) { LL.Save.save(); setTimeout(() => LL.UI && LL.UI.toast('Tech-Part recovered: ' + res.parts.map(p => LL.RARITY_NAME[p.r] + ' ' + LL.TECH_PARTS[p.id].name).join(', ')), 600); }
    return res;
  };
})(window.LL);

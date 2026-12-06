// VECTOR WARFARE v0.4 — Evolution Active Skills (Dungeon-only). Each evolved weapon unlocks 1 skill (max 4, keys 1–4).
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G;
  const K = LL.Skills = { slots: [] };
  const play = n => LL.Audio.play(n);
  const tgtPt = r => { const P = G.player, t = G.findTarget(P.x, P.y, r || 650); if (t) return [t.x, t.y, t]; const a = G.lastAim != null ? G.lastAim : P.face; return [P.x + Math.cos(a) * 300, P.y + Math.sin(a) * 300, null]; };
  const ang = () => { const [x, y] = tgtPt(); return Math.atan2(y - G.player.y, x - G.player.x); };
  const hurtIn = (x, y, r, dmg, o) => { for (const e of G.query(x, y, r)) if (!e.dead && U.dist2(x, y, e.x, e.y) < (r + e.r) ** 2) G.hurtEnemy(e, dmg, o); };
  const D = () => G.stats.dmg;
  // keyed by evolution id
  K.DEF = {
    helios: { name: 'Piercing Rail Shot', cd: 16, use: () => { const P = G.player, a = ang(), s = LL.Weapons.mkShot(P.x, P.y, a, 3200, 260 * D(), 0.5, 9, 999, '#a9c1f0', 'rail', true); s.src = 'helios'; s.evo = true; G.shots.push(s); FX.ring(P.x, P.y, '#e8483a', 6, 80, 0.3, 5); G.shake(6, a + Math.PI); play('railstorm'); } },
    hellfire: { name: 'Airburst Barrage', cd: 18, use: () => { const P = G.player, a = ang(); for (let i = -2; i <= 2; i++) { const s = LL.Weapons.mkShot(P.x, P.y, a + i * 0.25, 700, 40 * D(), 0.5, 6, 0, '#ff5a1f', 'flakshell', true); s.src = 'hellfire'; s.onEnd = LL.Weapons.airburst; G.shots.push(s); } play('hellfire'); } },
    raillance: { name: 'Prism Overcharge', cd: 17, use: () => { const P = G.player, st = Object.assign({}, LL.EVOLVED.raillance, { dmg: LL.EVOLVED.raillance.dmg * 1.6 }); for (let i = 0; i < 8; i++) LL.Weapons.prism(st, i / 8 * U.TAU, 700, P.x, P.y); play('prism'); } },
    tesla: { name: 'Pylon Surge', cd: 16, use: () => { const P = G.player, pts = G.pylons.length ? G.pylons : [{ x: P.x, y: P.y }]; for (const p of pts) { FX.ring(p.x, p.y, '#8fd6d8', 10, 200, 0.4, 6); hurtIn(p.x, p.y, 200, 70 * D() * G.stats.zap, { kind: 'evo', status: ['shock', 3] }); for (const e of G.query(p.x, p.y, 200)) if (!e.boss) e.stunT = Math.max(e.stunT || 0, 1.2); } play('storm'); } },
    horizon: { name: 'Micro-Collapse Vortex', cd: 18, use: () => { const [x, y] = tgtPt(); G.wells.push({ x, y, sx: x, sy: y, tx: x, ty: y, t: 0, fly: 0, state: 'pull', pullR: 170 * G.stats.area, pullT: 1.2, dmg: 140 * D(), evo: true, arcs: 4, arcDmg: 40 * D(), color: '#ffb347', crit: true, tick: 0 }); play('gravitize'); } },
    storm: { name: 'Chain-Lightning Surge', cd: 15, use: () => { const P = G.player, hit = new Set(); let cur = P, e = G.findTarget(P.x, P.y, 600); for (let k = 0; k < 14 && e; k++) { FX.arc(cur.x, cur.y, e.x, e.y, '#d8f4f6', 0.25, 9); hit.add(e); G.hurtEnemy(e, 90 * D() * G.stats.zap, { kind: 'evo', status: ['shock', 3] }); cur = e; e = LL.Weapons.nearest(cur.x, cur.y, 260, hit); } play('storm'); G.shake(5); } },
    ripper: { name: 'Saw Volley', cd: 16, use: () => { const P = G.player; for (let i = 0; i < 8; i++) { const s = LL.Weapons.mkShot(P.x, P.y, i / 8 * U.TAU, 700, 60 * D(), 1.6, 10, 6, '#e8483a', 'disc', false); G.shots.push(s); } play('saw'); } },
    abszero: { name: 'Flash-Freeze Wave', cd: 17, use: () => { const P = G.player, R = 340 * G.stats.area; FX.ring(P.x, P.y, '#f2f7f0', P.r, R, 0.5, 8); for (const e of G.query(P.x, P.y, R)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < (R + e.r) ** 2) { G.hurtEnemy(e, 40 * D(), { kind: 'cryo' }); LL.Status.apply(e, e.boss ? 'chill' : 'freeze', 2.5); } play('freeze'); } },
    needle: { name: 'Micro-Missile Salvo', cd: 15, use: () => { const P = G.player, a = ang(); for (let i = 0; i < 10; i++) { const m = LL.Weapons.mkShot(P.x, P.y, a + (i - 4.5) * 0.18, 520, 45 * D(), 2, 3.5, 0, '#e8d08a', 'missile', G.rollCrit()); m.blastR = 55; m.evo = true; G.shots.push(m); } play('hydra'); } },
    solstice: { name: 'Focal Supernova', cd: 20, use: () => { const [x, y, t] = tgtPt(); G.ions.push({ kind: 'sol2', x, y, tgt: t, n: 4, R0: 180, t: 0, conv: 0.6, strikeT: 0.6, r: 150 * G.stats.area, dmg: 160 * D() * G.stats.zap, tick: 0, rot: 0, struck: false }); play('solstice'); } },
    hellstorm: { name: 'Carpet Bombing', cd: 18, use: () => { const P = G.player, a = ang(); for (let i = 0; i < 12; i++) { const d = 80 + i * 45; G.blast(P.x + Math.cos(a) * d + U.rand(-30, 30), P.y + Math.sin(a) * d + U.rand(-30, 30), 60, 50 * D(), '#ff6a2a', false, ['scorch', 3, 1]); } G.shake(8); } },
    nova: { name: 'Bastion Shock Ring', cd: 20, use: () => { const P = G.player, R = 420; G.eshots.length = 0; FX.ring(P.x, P.y, '#ffd36b', P.r, R, 0.5, 8); for (const e of G.query(P.x, P.y, R)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < (R + e.r) ** 2) { const a = Math.atan2(e.y - P.y, e.x - P.x); G.hurtEnemy(e, 50 * D(), { kx: Math.cos(a) * 700, ky: Math.sin(a) * 700, status: ['shock', 2] }); } P.shield = Math.max(P.shield, P.maxHp * 0.25); play('bastionA'); } }
  };
  // rebuild slot list from evolved weapons (order of evolution), dungeon only
  K.sync = () => {
    if (!K.active()) { K.slots = []; return; }
    for (const w of G.weapons) { const ev = LL.WEAPONS[w.id].evo; if (w.evo && !w.mythic && K.DEF[ev] && !K.slots.some(s => s.ev === ev) && K.slots.length < 4) K.slots.push({ ev, wid: w.id, cd: 0 }); }
  };
  // v1.4: active skills run in Dungeons and in the endgame Sectors 04–06 (frequency shields, Null Architect lockdown)
  K.active = () => G.mode === 'dungeon' || !!(G.sector && G.sector.tier >= 4);
  K.reset = () => { K.slots = []; };
  K.update = dt => { K.sync(); for (const s of K.slots) s.cd = Math.max(0, s.cd - dt); };
  K.use = i => {
    const s = K.slots[i]; if (!s || G.state !== 'run') return;
    if (s.cd > 0) { play('deny'); return; }
    K.DEF[s.ev].use(); s.cd = K.DEF[s.ev].cd;
  };
})(window.LL);

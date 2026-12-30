// VECTOR WARFARE v2.7.0 — run pace (LL.Pace). Hull and commander curves for Sector Ops and Swarm Mode. Loads after web28.js and before move27.js.
// Damage in a run multiplies with every draft, but hostile Hull only grew by a fixed step per wave, so from about wave 8 everything fell on
// contact, even on a new save. The curve below multiplies per wave as well. Threat reads the same numbers through Meta.hpScale.
(function (LL) {
  const P = LL.Pace = {}, G = LL.G, M = LL.Meta, E = LL.Enemies;
  P.N = { a: 1.22, aTo: 12, b: 1.12, bTo: 30, late: 1.05, boss: 3, bossGrow: 1.06, spd: 1.08, xpFrom: 8, xpStep: 0.03, xpMax: 1.5 };
  const mode = () => G.state && G.state !== 'menu' ? G.mode : LL.Save.data.settings.mode;
  P.on = () => { const m = mode(); return (m === 'sector' || m === 'swarm') && !G.lab; };
  P.hull = w => { const n = P.N, s = (lo, hi) => Math.max(0, Math.min(w, hi) - lo); return Math.pow(n.a, s(1, n.aTo)) * Math.pow(n.b, s(n.aTo, n.bTo)) * Math.pow(n.late, s(n.bTo, 1e9)); };
  const baseHp = M.hpScale; M.hpScale = (w, pushes) => baseHp(w, pushes) * (P.on() ? P.hull(w) : 1);
  // A first run used to reach level 118 and every upgrade in the draft pool long before it ended. Levels past 8 cost up to 2.5 times as much.
  const baseNeed = G.xpNeed; G.xpNeed = l => { const v = baseNeed(l); return P.on() ? Math.round(v * (1 + Math.min(P.N.xpMax, Math.max(0, l - P.N.xpFrom) * P.N.xpStep))) : v; };
  const baseBoss = E.spawnBoss;
  E.spawnBoss = (...a) => {
    const r = baseBoss(...a), e = G.boss; if (!e || e.pace || e.raid || !P.on()) return r; e.pace = true;
    const f = P.N.boss * Math.pow(P.N.bossGrow, Math.max(0, G.wave - 5)); e.hp *= f; e.max *= f; for (const q of G.enemies) if (q.parent === e && !q.dead) { q.hp *= f; q.max *= f; } return r;
  };
  const baseMake = E.make; E.make = (...a) => { const e = baseMake(...a); if (e && P.on() && !e.attached) e.spd *= P.N.spd; return e; };
})(window.LL);

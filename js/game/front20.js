// VECTOR WARFARE v2.0.5 — Hollowline Front (Sector 10) as an endless scaling front (LL.F20). Loads after tree20.js.
// Sector Ops on Hollowline never completes: hostiles lock to your live damage (Threat Lock) and the share of your output the
// field soaks grows 3.5% per wave with no ceiling, the hit floor rises past wave 10, and the best wave is saved.
// Medium and Hard are not offered on Hollowline; runs started there are raised to Extreme.
(function (LL) {
  const F = LL.F20 = {}, G = LL.G, V = LL.V18, S = () => LL.Save.data, play = (n, a) => LL.Audio.play(n, a);
  F.ID = 'hollowline';
  F.RHO = { base: 0.6, grow: 1.035, max: 1e4 };
  F.FLOOR = { from: 10, base: 0.01, per: 0.003, max: 0.15 };
  F.NO_DIFF = ['standard', 'veteran'];
  F.picked = () => S().progress.sector === F.ID && S().settings.mode === 'sector';
  F.isFront = () => G.mode === 'sector' && !!G.sector && G.sector.id === F.ID;
  F.rho = w => Math.min(F.RHO.max, F.RHO.base * Math.pow(F.RHO.grow, Math.max(0, (w || 1) - 1)));
  F.best = () => S().progress.frontBest || 0;

  const baseEndless = V.endless;
  V.endless = () => baseEndless() || F.isFront();
  const baseRho = V.rho;
  V.rho = w => F.isFront() ? Math.max(baseRho(w), F.rho(w)) : baseRho(w);
  const baseTarget = V.target;
  V.target = w => { const t = baseTarget(w); return F.isFront() ? Math.max(t || 0, F.rho(w || G.wave || 1)) : t; };
  const baseFloor = V.hitFloor;
  V.hitFloor = () => { const f = baseFloor(); if (!F.isFront() || (G.wave || 1) <= F.FLOOR.from) return f; return Math.max(f, Math.min(F.FLOOR.max, F.FLOOR.base + F.FLOOR.per * (G.wave - F.FLOOR.from))); };

  // Medium / Hard are removed on Hollowline: the run starts on Extreme instead
  const baseNew = G.newRun;
  G.newRun = (...a) => {
    const st = S().settings;
    if (F.picked() && F.NO_DIFF.includes(st.difficulty)) { st.difficulty = 'overdrive'; LL.Save.save(); }
    const r = baseNew(...a);
    G.f20 = F.isFront() ? { lastBanner: 0 } : null;
    return r;
  };
  const baseNext = G.nextWave;
  G.nextWave = (...a) => {
    const r = baseNext(...a), R = G.f20;
    if (R && G.wave % 10 === 0 && G.wave !== R.lastBanner) { R.lastBanner = G.wave; LL.UI.banner('HOLLOWLINE · WAVE ' + G.wave + ' · FIELD ×' + F.rho(G.wave).toFixed(2), 2); play('tierup'); }
    if (R && G.wave > F.best()) { S().progress.frontBest = G.wave; R.newBest = true; }
    return r;
  };
  const baseEnd = G.endRun;
  G.endRun = (...a) => { if (G.f20 && (G.wave || 0) > F.best()) S().progress.frontBest = G.wave; return baseEnd(...a); };
})(window.LL);

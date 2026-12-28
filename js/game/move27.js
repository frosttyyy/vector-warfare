/* v2.6.2: Operator move speed. The match loop rebuilds the live speed from stats.moveBase every frame, but moveBase was stored in the
   middle of the stat chain, so every bonus added after it (servo growth, Command Ranks, chain, weekly rules, terms, tree) was lost.
   This is the last recalc wrapper: keep this file after every other file that wraps G.recalc. Base speed is LL.MOVE. */
(() => {
  const G = LL.G, base = G.recalc;
  G.recalc = initial => { base(initial); if (G.stats) G.stats.moveBase = G.stats.move; };
})();

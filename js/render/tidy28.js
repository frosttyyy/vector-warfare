// VECTOR WARFARE v2.7.0 — less on screen, same information (LL.Tidy). Damage numbers, pickups and shock fronts. Loads after gl28.js.
(function (LL) {
  const T = LL.Tidy = { N: { near: 74, small: 0.1, live: 40, tag: 190, cell: 46, every: 0.4, fronts: 26 } }, FX = LL.FX, G = LL.G, N = T.N;
  const RANK = { over: 2, crit: 1 };

  // ---------------- damage numbers ----------------
  // A hit under a tenth of a number already standing next to it is not written, and OVERCRIT is written once per area instead of over every hit.
  const base = FX.num;
  FX.num = (x, y, v, type, tgt) => {
    if (typeof v !== 'number') return base(x, y, v, type, tgt);
    let live = 0; const r = RANK[type] || 0;
    for (const n of FX.nums) { if (n.life <= 0) continue; live++; if (typeof n.v === 'number' && n.v * N.small > v && (RANK[n.type] || 0) >= r && n.life > n.max * 0.3 && Math.abs(n.x - x) < N.near && Math.abs(n.y - y) < N.near) return; }
    if (live >= N.live && r < 2) return;
    // two big numbers on the same spot are unreadable: the larger one stays
    if (r) for (const n of FX.nums) if (n.life > n.max * 0.45 && typeof n.v === 'number' && RANK[n.type] && Math.abs(n.x - x) < N.near * 1.9 && Math.abs(n.y - y) < N.near * 0.75) { if (n.v >= v) return; n.life = 0; }
    const i = FX.ni; base(x, y, v, type, tgt); if (FX.ni === i) return; const n = FX.nums[FX.ni]; n.tag = true;
    if (n.type === 'over') for (const m of FX.nums) if (m !== n && m.life > 0 && m.type === 'over' && m.tag && m.oc >= n.oc && Math.abs(m.x - n.x) < N.tag && Math.abs(m.y - n.y) < N.tag) { n.tag = false; break; }
  };

  // ---------------- pickups ----------------
  // Scrap and shards lying together become one piece worth the same. Shards only join once there are many, because every shard you collect
  // also counts for Overcharge Loop.
  const join = (l, ok, size) => {
    const m = new Map(); let gone = 0;
    for (const d of l) { if (d.mag || !ok(d)) continue; const k = Math.floor(d.x / size) * 8192 + Math.floor(d.y / size), a = m.get(k); if (a) { a.v += d.v; d.gone = true; gone++; } else m.set(k, d); }
    if (gone) { let j = 0; for (const d of l) if (!d.gone) l[j++] = d; l.length = j; } return gone;
  };
  T.merge = () => join(G.drops, d => d.type === 'scrap', N.cell) + (G.gems.length > 90 ? join(G.gems, () => true, 38) : 0);
  let t = 0; const upd = G.update; G.update = dt => { upd(dt); if (G.state === 'run' && (t += dt) > N.every) { t = 0; T.merge(); } };

  // ---------------- shock fronts ----------------
  // Fast weapons threw a new front for every hit on the same spot. One front per spot at a time, and a limit for the whole screen.
  const ring = FX.ring;
  FX.ring = (x, y, color, r0, r1, life, w) => {
    let n = 0; for (const r of FX.rings) { if (!r.k) continue; n++; if (r.color === color && r.life > r.max * 0.45 && r.r1 >= r1 * 0.8 && Math.abs(r.x - x) < 60 && Math.abs(r.y - y) < 60) return; }
    if (n >= N.fronts && r1 < 200) return; return ring(x, y, color, r0, r1, life, w);
  };
})(window.LL);

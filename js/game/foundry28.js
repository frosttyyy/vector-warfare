// VECTOR WARFARE v2.7.0 — the Foundry, second version (LL.Tree). Same nodes and effects, new rules around them. AGENTS.md §35.
//   Links     a node opens from the nodes beside it on its line, not from the whole step before.
//   Doctrine  the chosen one changes how the keystone of its path works (FORM), and it can be swapped at any time for free.
//   Ranks     can be taken back one at a time, and a click on a locked node buys the way to it.
// Loads after tree20.js and before move27.js.
(function (LL) {
  const G = LL.G, T = LL.Tree, M = LL.Meta, L = LL.Loadout, St = LL.Status, S = () => LL.Save.data;
  const node = T.node, on = id => !!(G.meta && G.meta.fd28 && G.meta.fd28[id]);
  LL.TREE_BRANCHES.forEach((b, i) => Object.assign(b, [{ sub: 'Guns and critical hits', col: '#e8703a' }, { sub: 'Status and cooldowns', col: '#e0a83c' }, { sub: 'Hull, shield and salvage', col: '#9db4c8' }][i]));
  node('salvage').name = 'Salvage Protocol';
  for (const n of LL.SKILLS) n.name = n.name.replace(/^Doctrine: /, '');

  // ---------------- links ----------------
  const LINE = [['velo', 'shred', 'b_cal', 'lethal', 'multi', 'b_range', 'd_sustain', 'b_hard', 'd_heavy', 'b_pen', 'apex', 'b_over'],
    ['cool', 'radius', 'r_cap', 'potency', 'drone', 'r_amp', 'd_over', 'r_coil', 'd_prec', 'r_casc', 'zpf', 'r_link'],
    ['plate', 'regen', 'h_frame', 'vector', 'magnet', 'h_kin', 'd_fort', 'h_med', 'd_intc', 'h_refl', 'salvage', 'h_adr']];
  for (const [a, b, c, d, e, f, g, h, i, j, k, l] of LINE) {
    const set = (id, ...r) => { node(id).req = r; };
    set(d, a, b); set(e, a, b, c); set(f, b, c); set(g, d, e); set(h, d, e, f); set(i, e, f); set(j, g, h); set(k, g, i); set(l, h, i);
  }
  // [doctrine]: [its keystone, what the keystone does differently]
  T.FORM = {
    d_sustain: ['apex', 'The salvo comes every 7th volley.'], d_heavy: ['apex', 'Salvo hits deal +75% damage.'],
    d_over: ['zpf', 'Hostiles with two or more statuses take 10% more damage.'], d_prec: ['zpf', 'Each refund is 0.1 s.'],
    d_fort: ['salvage', 'The overcharge shield holds up to 40% of Max Hull.'], d_intc: ['salvage', 'Each dash charges the shield by 4% of Max Hull.']
  };

  // ---------------- buying, taking back, swapping ----------------
  const free = () => LL.Save.perkTotal() - LL.Save.perkSpent();
  T.other = n => n.excl && LL.SKILLS.find(o => o !== n && o.excl === n.excl);
  // the cheapest set of nodes that opens this one; null when a Doctrine has to be chosen first
  T.way = (id, got = new Set()) => {
    const n = node(id); if (T.reqMet(n) || got.has(id)) return [];
    const one = q => { if (LL.Save.rank(q) > 0) return []; if (node(q).excl) return null; const w = T.way(q); return w && [...w, q]; }, price = w => w.reduce((a, q) => a + T.cost(node(q)), 0);
    if (n.reqAll) { const all = []; for (const q of n.req) { const w = one(q); if (!w) return null; for (const x of w) if (!all.includes(x)) all.push(x); } return all; }
    return n.req.map(one).filter(Boolean).sort((a, b) => price(a) - price(b))[0] || null;
  };
  T.wayCost = (id, w) => w.reduce((a, q) => a + T.cost(node(q)), T.cost(node(id)));
  T.take = id => {
    const n = node(id); if (!n || LL.Save.rank(id) >= n.max) return false;
    const o = T.other(n), sk = S().skills;
    const w = T.way(id);
    if (o && LL.Save.rank(o.id)) { // swap: the other Doctrine costs the same, only missing nodes on the way are paid
      if (!w || T.wayCost(id, w) - T.cost(n) > free()) return false;
      const s2 = Object.assign({}, sk); delete s2[o.id]; for (const q of w) s2[q] = 1; s2[id] = 1; S().skills = T.prune(s2); LL.Save.save(); return true;
    }
    if (!w || T.wayCost(id, w) > free()) return false;
    for (const q of w) sk[q] = 1; return M.rankUp(id);
  };
  T.canBack = id => { const r = LL.Save.rank(id); if (!r) return false; const s2 = Object.assign({}, S().skills); if (r > 1) s2[id] = r - 1; else delete s2[id]; return T.valid(s2); };
  T.back = id => { if (!T.canBack(id)) return false; const sk = S().skills; if (sk[id] > 1) sk[id]--; else delete sk[id]; LL.Save.save(); return true; };
  // drops only the nodes that lost their link, so older saves keep everything else
  T.prune = sk => { let again = true; while (again) { again = false; for (const id of Object.keys(sk)) { const n = node(id); if (!n || (sk[id] > 0 && !T.reqMet(n, sk))) { delete sk[id]; again = true; } } } return sk; };
  const baseMig = T.migrate; T.migrate = d => { if (d.skills && typeof d.skills === 'object') T.prune(d.skills); baseMig(d); };

  // ---------------- keystone forms ----------------
  const baseBonus = M.bonus;
  M.bonus = () => { const b = baseBonus(), f = b.fd28 = {}; for (const d in T.FORM) f[d] = LL.Save.rank(d) > 0 && LL.Save.rank(T.FORM[d][0]) > 0; return b; };
  const baseVolley = L.onVolley;
  L.onVolley = w => { // three volleys are skipped in the count to ten
    if (on('d_sustain') && !(G.apexT > 0)) { if (w === G.weapons[0]) { if ((G.apexN || 0) % 10 === 6) G.apexN += 3; } else if ((G.apexN2 || 0) % 10 === 6) G.apexN2 += 3; }
    baseVolley(w);
  };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    if (e && !e.dead && G.meta && G.meta.fd28) { if (G.apexT > 0 && on('d_heavy')) dmg *= 1.25; if (on('d_over') && L.statusCount(e) > 1) dmg *= 1.1; } // 1.4 x 1.25 = 1.75
    return baseHurt(e, dmg, o);
  };
  const baseApply = St.apply;
  St.apply = (e, kind, dur, n) => {
    const b0 = G.zpfBudget; baseApply(e, kind, dur, n);
    if (G.zpfBudget < b0 && on('d_prec')) { for (const w of G.weapons) if (w.cd > 0) w.cd = Math.max(0, w.cd - 0.04); for (const s of LL.Skills.slots) if (s.cd > 0) s.cd = Math.max(0, s.cd - 0.04); }
  };
  const basePick = G.updatePickups;
  G.updatePickups = dt => {
    const P = G.player, f = on('d_fort'), xp0 = P && P.xp, l0 = P && P.lvl, s0 = P && P.shield; basePick(dt);
    if (!f || !P || s0 < P.maxHp * 0.25 || St.pHas('corroded')) return; // below that the keystone itself fills it
    let gain = P.xp - xp0; for (let l = l0; l < P.lvl; l++) gain += G.xpNeed(l);
    const cap = P.maxHp * 0.4; if (gain > 0 && P.shield < cap) P.shield = Math.min(cap, P.shield + 0.25 * gain);
  };
  const baseDash = L.onDash;
  L.onDash = (...a) => { const r = baseDash ? baseDash(...a) : undefined, P = G.player; if (P && G.state === 'run' && on('d_intc')) { const cap = P.maxHp * 0.25; if (P.shield < cap) P.shield = Math.min(cap, P.shield + P.maxHp * 0.04); } return r; };
})(window.LL);

// VECTOR WARFARE v2.7.0 — Operator Specializations, second version (LL.B19). Same nodes, costs and gates, with the rules of the Foundry:
//   Method    a node of step III strengthens the capstone behind it (B.FORM), as long as both are held.
//   Capstone  can be swapped for the other one at any time for free.
//   Ranks     can be taken back one at a time.
// The extra keys (killX, adaptX, slagX, retX, siegeX, ghostX, echoX) are read in build19.js. Loads after foundry28.js. AGENTS.md §35.
(function (LL) {
  const B = LL.B19, node = B.node, rank = B.rank;
  // [method]: [its capstone, extra keys while both are held, what changes]
  B.FORM = {
    b7: ['b_std', { dmg: 0.05, rate: 0.05 }, 'Another +5% damage and +5% fire rate.'], b8: ['b_adapt', { adaptX: 0.02 }, 'Each weapon in the run gives +6% damage.'],
    d7: ['d_rico', { rico: 0.15 }, 'Ricochets deal 50% of the hit.'], d8: ['d_kill', { killX: 0.1 }, 'Executes hostiles under 40% Hull.'],
    v7: ['v_sus', { heatFloor: 15 }, 'Heat never cools below 75.'], v8: ['v_slag', { slagX: 0.3 }, 'The slag blast reaches 30% further.'],
    w7: ['w_ret', { retX: 0.04 }, 'Each Retort gives +16% damage.'], w8: ['w_siege', { siegeX: 0.03 }, 'Each Vengeance stack gives +9% damage to commanders.'],
    s7: ['s_echo', { echoX: 2 }, 'Every dash fires 8 lances.'], s8: ['s_ghost', { ghostX: 0.2 }, 'Kills cut dash cooldown by 0.5s.'],
    p7: ['p_grid', { sap: 0.2 }, 'Sentry rounds deal another +20% damage.'], p8: ['p_shape', { sapDet: 0.25 }, 'Detonations and Cascades deal another +25% damage.']
  };
  B.formOf = cap => Object.keys(B.FORM).find(k => B.FORM[k][0] === cap);
  B.formOn = (op, m) => rank(op, m) > 0 && rank(op, B.FORM[m][0]) > 0;
  const baseKeys = B.keys;
  B.keys = (sv, op, wid) => {
    const K = baseKeys(sv, op, wid); op = op || LL.Meta.operator().id;
    for (const n of B.nodes(op)) if (B.FORM[n.id] && B.formOn(op, n.id)) { const x = B.FORM[n.id][1]; for (const k in x) K[k] = (K[k] || 0) + x[k]; }
    return K;
  };

  B.rival = (op, id) => { const n = node(op, id); return n && n.row === 4 ? B.nodes(op).find(o => o.row === 4 && o.id !== id && rank(op, o.id)) : null; };
  const baseCan = B.canRank, baseUp = B.rankUp;
  B.canRank = (op, id) => B.rival(op, id) ? { ok: true, swap: true } : baseCan(op, id); // the gate is met, both cost the same
  B.rankUp = (op, id) => { const o = B.rival(op, id); if (!o) return baseUp(op, id); const m = B.sd().n[op]; delete m[o.id]; m[id] = 1; LL.Save.save(); return true; };
  // every step that is in use still needs its points in the steps before it
  B.canBack = (op, id) => {
    const n = node(op, id); if (!n || !rank(op, id)) return false;
    const r = o => rank(op, o.id) - (o.id === id ? 1 : 0), L = B.nodes(op);
    return [2, 3, 4].every(w => !L.some(o => o.row === w && r(o) > 0) || L.reduce((a, o) => a + (o.row < w ? r(o) * B.ROW[o.row].cost : 0), 0) >= B.ROW[w].req);
  };
  B.back = (op, id) => { if (!B.canBack(op, id)) return false; const m = B.sd().n[op]; if (m[id] > 1) m[id]--; else delete m[id]; LL.Save.save(); return true; };
})(window.LL);

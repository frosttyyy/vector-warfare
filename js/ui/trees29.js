// VECTOR WARFARE v2.7.0 — the Foundry's look for the other trees: Operator Specializations (Armory, Build) and the paths of Crossfire.
// Machines: Pic kinds spec:<class> and path:<path>, a drawing first, one more part in steel per step. Rules: js/game/spec28.js, tree20.js.
(function (LL) {
  const { UI, U, FX, Pic } = LL, B = LL.B19, X = LL.T20, A = UI.A, F = UI.F29, { mix, path, vert } = LL.Vit.kit, { box, ngon, two, mir, PARTS } = F, esc = U.esc, fmt = U.fmt;
  const play = k => LL.Audio.play(k), qa = (s, h) => [...(h || document).querySelectorAll(s)], H8 = Math.PI / 8;

  // ---------------- machines: parts [step, outline, shade], lights [step, x, y, radius, colour, how] ----------------
  // how: 'on' steady, 'blink', 'fire' a flame below, 'shot' a muzzle flash that kicks the machine back
  Object.assign(PARTS, {
    // service rifle
    baseline: [[1, box(30, 52, 62, 15, 4), 1], [1, box(92, 56, 30, 6), 1.25], [1, [[62, 67], [73, 67], [68, 88], [57, 88]], 0.6], [2, [[30, 53], [8, 50], [6, 76], [14, 78], [30, 66]], 0.85], [2, [[78, 67], [93, 67], [97, 92], [83, 92]], 0.9], [2, box(36, 57, 18, 5, 1), 0.4],
      [3, box(40, 44, 48, 6, 1), 0.8], [3, box(48, 32, 26, 12, 3), 1.1], [3, box(94, 65, 22, 6, 2), 0.7], [4, box(122, 52, 13, 14, 2), 1.3], [4, box(96, 73, 18, 9, 2), 0.95], [4, [[8, 44], [24, 46], [24, 50], [8, 49]], 1.2]],
    // long rifle on a bipod
    deadeye: [[1, box(40, 58, 34, 13, 3), 1], [1, box(74, 60, 54, 5), 1.3], [1, [[46, 71], [55, 71], [50, 90], [41, 90]], 0.6], [2, [[40, 59], [10, 62], [6, 82], [14, 84], [22, 74], [40, 70]], 0.85], [2, [[92, 65], [96, 65], [88, 98], [84, 98]], 0.8], [2, [[98, 65], [102, 65], [112, 98], [108, 98]], 0.6],
      [3, box(36, 38, 44, 11, 3), 1.15], [3, box(32, 36, 8, 15, 2), 0.9], [3, box(76, 35, 8, 17, 2), 1], [3, box(46, 49, 5, 9), 0.6], [3, box(66, 49, 5, 9), 0.6], [4, box(126, 55, 12, 15, 3), 1.35], [4, box(78, 54, 34, 4, 1), 0.9], [4, box(56, 71, 14, 14, 2), 0.75]],
    // rotary cannon: the Ballistics machine, sorted into four steps
    vulcan: PARTS.gun.map(([s, p, k]) => [[0, 1, 1, 2, 3, 3, 4][s], p, k]),
    // tower shield with a ram
    bulwark: [[1, [[46, 20], [94, 20], [102, 34], [98, 92], [70, 110], [42, 92], [38, 34]], 0.7], [2, box(50, 30, 40, 16, 3), 1.1], [2, [[48, 72], [92, 72], [88, 88], [70, 98], [52, 88]], 0.95], [2, box(47, 50, 46, 18, 3), 0.9], ...two(3, [[36, 30], [24, 38], [24, 82], [38, 94], [42, 88], [34, 60]], 1.15), [3, box(56, 55, 28, 8, 2), 0.3],
      [4, [[58, 8], [82, 8], [90, 20], [50, 20]], 1.3], [4, [[62, 40], [78, 40], [84, 58], [70, 84], [56, 58]], 1.35], ...two(4, box(14, 46, 10, 26, 2), 0.8)],
    // phase blade on its gauntlet
    spectre: [[1, [[14, 72], [44, 62], [52, 70], [50, 84], [22, 96], [12, 88]], 0.85], [1, [[44, 62], [58, 56], [64, 66], [52, 74]], 1.1], [2, [[58, 57], [126, 18], [134, 18], [66, 68]], 1.3], [2, [[20, 76], [40, 69], [42, 74], [23, 82]], 0.4], [3, [[62, 70], [104, 48], [98, 56], [66, 76]], 0.95], [3, [[24, 68], [8, 50], [14, 48], [34, 63]], 0.9], [3, [[34, 64], [24, 40], [30, 40], [42, 60]], 1.05],
      [4, [[48, 58], [44, 26], [50, 28], [58, 54]], 1.25], [4, [[54, 84], [92, 82], [98, 86], [56, 92]], 1], [4, [[16, 94], [30, 92], [34, 106], [20, 108]], 0.7]],
    // Breach Sentry on its tripod
    sapper: [[1, [[64, 78], [76, 78], [80, 88], [60, 88]], 0.9], ...two(1, [[60, 86], [66, 90], [34, 114], [26, 114]], 0.8), [1, box(67, 88, 6, 26, 1), 0.6], [2, box(44, 48, 46, 30, 5), 1.05], [2, box(90, 56, 34, 6), 1.3], [2, box(90, 66, 30, 5), 0.9], [3, box(50, 54, 20, 10, 2), 0.35], [3, box(22, 50, 22, 24, 3), 0.8], [3, box(122, 53, 9, 21, 2), 1.15],
      ...[0, 1, 2].map(i => [4, box(46 + i * 15, 30, 11, 18, 2), 1.2 - i * 0.15]), [4, box(44, 24, 45, 5, 1), 0.85], [4, box(18, 100, 14, 12, 2), 1]],
    // Firing Line: twin autocannon
    p_gun: [[1, [[40, 82], [92, 82], [104, 106], [28, 106]], 0.7], [1, ngon(8, 66, 80, 13, H8), 0.95], [2, box(22, 44, 50, 14, 3), 1.1], [2, box(22, 62, 50, 14, 3), 0.85], [3, box(72, 48, 50, 6), 1.35], [3, box(72, 66, 50, 6), 1.1], [3, box(30, 58, 20, 4), 0.4], [4, box(36, 28, 30, 12, 3), 1.15], [4, box(44, 40, 14, 4), 0.6], [4, box(8, 48, 14, 24, 3), 0.8], [5, box(120, 44, 13, 14, 2), 1.3], [5, box(120, 62, 13, 14, 2), 1.1], [5, box(80, 44, 8, 32, 2), 0.95]],
    // Blast Radius: siege mortar
    p_ord: [[1, [[18, 98], [122, 98], [130, 110], [10, 110]], 0.75], [2, [[52, 98], [64, 60], [76, 60], [88, 98]], 0.9], [2, ngon(8, 70, 76, 12, H8), 1.15], [3, [[42, 88], [84, 20], [108, 34], [62, 98]], 1.05], [3, [[52, 78], [60, 65], [82, 78], [74, 91]], 0.7], [4, [[80, 24], [87, 13], [115, 29], [108, 41]], 1.35], [4, box(14, 80, 20, 18, 3), 0.8], ...[0, 1].map(i => [5, [[104 + i * 13, 98], [104 + i * 13, 80], [109 + i * 13, 70], [114 + i * 13, 80], [114 + i * 13, 98]], 1.2 - i * 0.2]), [5, box(18, 72, 12, 8, 2), 1.1]],
    // Slow Burn: incinerator with its fuel tanks
    p_rea: [[1, box(28, 42, 24, 58, 6), 1], [2, box(54, 48, 20, 52, 5), 0.8], [2, box(24, 100, 56, 8, 2), 0.7], [3, box(26, 56, 50, 5, 1), 1.25], [3, box(26, 84, 50, 5, 1), 1.1], [3, [[74, 62], [92, 62], [92, 70], [74, 70]], 0.6], [4, box(90, 54, 22, 22, 4), 1.1], [4, box(110, 60, 16, 10, 2), 1.3], [4, box(96, 76, 8, 16, 2), 0.6], [5, box(34, 30, 12, 12, 2), 1.2], [5, box(58, 36, 12, 12, 2), 0.95], [5, [[124, 56], [134, 52], [134, 78], [124, 74]], 0.9]],
    // Staying Power: jump pack
    p_arm: [[1, box(52, 26, 36, 58, 6), 0.9], ...two(2, box(24, 34, 24, 48, 7), 1.1), ...two(3, [[26, 84], [46, 84], [50, 100], [22, 100]], 0.8), [3, box(58, 34, 24, 14, 3), 1.2], ...two(4, [[24, 40], [6, 28], [4, 40], [24, 58]], 1.2), [4, ngon(6, 70, 66, 11, Math.PI / 6), 0.4], ...two(5, box(29, 22, 14, 11, 3), 1.3), [5, box(58, 14, 24, 11, 3), 1.15]]
  });
  const LIGHT = {
    baseline: [[3, 74, 38, 9, '#ff4a3a', 'on'], [2, 130, 59, 0, 0, 'shot']], deadeye: [[3, 84, 43, 14, '#ffb45a', 'on'], [2, 138, 62, 0, 0, 'shot']], vulcan: [[1, 128, 62, 0, 0, 'shot'], [3, 62, 35, 9, '#ff4a3a', 'on']],
    bulwark: [[3, 70, 59, 22, '#ffd98a', 'on'], [4, 70, 60, 26, '#ffb45a', 'on']], spectre: [[2, 98, 40, 34, '#dce8ff', 'on'], [3, 20, 58, 12, '#a9c4ea', 'blink'], [4, 76, 86, 18, '#dce8ff', 'on']], sapper: [[3, 60, 59, 13, '#ff4a3a', 'blink'], [2, 130, 60, 0, 0, 'shot'], [4, 25, 98, 10, '#ffb45a', 'blink']],
    p_gun: [[4, 66, 34, 10, '#ff4a3a', 'on'], [3, 134, 51, 0, 0, 'shot']], p_ord: [[4, 100, 20, 0, 0, 'shot'], [2, 70, 76, 12, '#ffb45a', 'blink']], p_rea: [[1, 40, 70, 16, '#d8ef8a', 'on'], [4, 134, 65, 0, 0, 'jet']], p_arm: [[4, 70, 66, 24, '#cfe4ff', 'on'], [3, 36, 100, 0, 0, 'fire'], [3, 104, 100, 0, 0, 'fire']]
  };
  function machine(c, w, h, id, t, o, mask, u, col, right) {
    const q = o.still, has = i => mask >> i & 1, z = Math.min(w / (right ? 150 : 146), h / 124), W = w / z, H = h / z, L = LIGHT[id], f = q ? 0.9 : 0.86 + 0.14 * Math.sin(t * 6.1 + id.length);
    const glow = (x, y, r, a, k) => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); FX.drawGlow(c, k || col, x, y, r); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
    c.save(); c.scale(z, z); c.fillStyle = vert(c, 0, H, mix('#121016', col, 0.1 + 0.16 * u), '#0a090c', '#060507'); c.fillRect(0, 0, W, H);
    c.strokeStyle = FX.rgba(col, 0.09); c.lineWidth = 0.6; c.beginPath(); for (let x = (W / 2) % 12; x < W; x += 12) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = (H / 2) % 12; y < H; y += 12) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    c.translate(right ? W - 146 : W / 2 - 70, right ? H / 2 - 62 : Math.max(-10, H * 0.4 - 62)); if (mask) glow(70, 62, 78, 0.2 + 0.3 * u);
    const shot = L.find(l => l[5] === 'shot' && has(l[0])), kick = shot && mask & 6 && !q ? Math.max(0, 1 - (t * (id === 'deadeye' || id === 'p_ord' ? 0.45 : 1 + u * 1.6) % 1) * (id === 'deadeye' || id === 'p_ord' ? 7 : 5)) : 0, up = id === 'p_ord';
    c.save(); c.translate(-kick * 2, up ? kick * 3 : 0); const im = F.shell(id, mask, Math.max(1, Math.round(o.s * z * 2) / 2), col); if (im) c.drawImage(im, 0, 0, 140, 120);
    if (id === 'spectre' && has(2)) { path(c, [[60, 60], [127, 20], [133, 19], [66, 65]]); c.fillStyle = 'rgba(226,238,255,' + (0.35 + 0.4 * u * f).toFixed(3) + ')'; c.fill(); }
    for (const [s, x, y, r, k, how] of L) { if (!has(s)) continue; if (how === 'on') glow(x, y, r, 0.6 + 0.4 * f, k); else if (how === 'blink') glow(x, y, r, q || t % 1.4 < 0.7 ? 0.95 : 0.25, k); }
    c.restore();
    for (const [s, x, y, , , how] of L) if (has(s) && (how === 'fire' || how === 'jet')) { // flames
      const l = (12 + 16 * u) * (q ? 1 : 0.85 + 0.15 * Math.sin(t * 23 + x)), j = how === 'jet'; path(c, j ? [[x, y - 5], [x + l * 0.8, y], [x, y + 5]] : [[x - 7, y], [x, y + l], [x + 7, y]]); c.fillStyle = FX.rgba('#ff8a2a', 0.8); c.fill(); path(c, j ? [[x, y - 2.5], [x + l * 0.45, y], [x, y + 2.5]] : [[x - 3.5, y], [x, y + l * 0.55], [x + 3.5, y]]); c.fillStyle = '#fff1c8'; c.fill(); glow(x + (j ? 6 : 0), y + (j ? 0 : 6), 20, f, '#ffb45a'); }
    if (kick > 0) { const [, x, y] = shot; glow(x, y, 10 + 22 * kick, kick, '#ffb45a'); path(c, up ? [[x - 6, y - 4], [x + 6 + 5 * kick, y - 6 - 14 * kick], [x + 8, y + 5]] : [[x, y - 5], [x + 4 + 12 * kick, y], [x, y + 5]]); c.fillStyle = '#fff1c8'; c.fill(); }
    if (!q && mask) for (let i = 0; i < 6; i++) { const v = (t * (0.18 + i * 0.03) + i * 0.29) % 1; c.fillStyle = FX.rgba(mix(col, '#ffffff', 0.5), Math.sin(v * Math.PI) * 0.7); c.fillRect(10 + (i * 41) % 124 + Math.sin(t + i) * 3, 116 - v * 96, 1.4, 1.4); }
    c.restore();
  }
  const FULL = Object.values(B.ROW).reduce((a, r, i) => a + r.max * r.cost * [3, 3, 2, 1][i], 0), KSTEP = { start: 1, node: 2, cap: 4, edge: 5 };
  Pic.kinds.spec = (c, w, h, id, t, o) => { const full = id.endsWith('+'); if (full) id = id.slice(0, -1); let m = 0; for (const n of B.nodes(id)) if (full || B.rank(id, n.id)) m |= 1 << n.row; machine(c, w, h, id, t, o, m, full ? 0.7 : Math.min(1, B.spent(id) / 39), mix(LL.OPERATORS[id].color, '#c9a45c', 0.35)); };
  Pic.kinds.path = (c, w, h, id, t, o) => { let m = 0, u = 0; for (const n of Object.values(X.NODES)) if (n.sect === id) { const r = X.rank(n.id); u += r; if (r) m |= 1 << (/_[cd]$/.test(n.id) ? 3 : KSTEP[n.kind]); } machine(c, w, h, 'p_' + id, t, o, m, Math.min(1, u / 21), X.SECT.find(s => s.k === id).col, true); };

  // ---------------- one detail panel for every tree ----------------
  const nb = x => x.replace(/(\d) (s\b)/g, '$1\u00a0$2').replace(/([^.!?])$/, '$1.');
  const line = (t, x, c) => x ? '<div class="fx29' + (c ? ' ' + c : '') + '"><span>' + t + '</span><p>' + esc(nb(x)) + '</p></div>' : '';
  UI.F29.panel = p => '<div class="fh29"><span class="fi29">' + UI.glyph(p.gl) + '</span><div><b>' + esc(p.name) + '</b><small style="color:' + p.col + '">' + esc(p.kind) + '</small></div><em class="num">' + p.r + '/' + p.max + '</em></div><div class="fl0">' +
    line('Now', p.now) + line(p.r ? 'Next rank' : 'Effect', p.next, p.r ? 'nx' : '') + (p.more || []).map(m => line(m[0], m[1], m[2])).join('') + '</div>' +
    '<div class="fb29"><button class="btn small' + (p.ok ? ' primary' : '') + '" data-act="' + p.act + '" data-id="' + p.id + '"' + (p.ok ? '' : ' disabled') + '>' + esc(p.why) + '</button>' + (p.r ? '<button class="btn small" data-act="' + p.backAct + '" data-id="' + p.id + '"' + (p.back ? '' : ' disabled title="Other nodes depend on it"') + '>Take back</button>' : '') + '</div>';

  // ---------------- Operator Specializations ----------------
  const GL = { b1: 'dmg', b2: 'multi', b3: 'plate', b4: 'b_cal', b5: 'h_frame', b6: 'a_boss', b7: 'm_bal', b8: 'vector', b_std: 'b_myth', b_adapt: 'r_link', d1: 'b_cal', d2: 'lethal', d3: 'a_boss', d4: 'potency', d5: 'b_hard', d6: 'b_range', d7: 'r_link', d8: 'b_pen', d_kill: 'b_exec', d_rico: 'b_over',
    v1: 'multi', v2: 'b_hard', v3: 'ignite', v4: 'radius', v5: 'lethal', v6: 'r_coil', v7: 'velo', v8: 'd_over', v_sus: 'r_myth', v_slag: 'r_casc', w1: 'h_frame', w2: 'plate', w3: 'd_heavy', w4: 'h_kin', w5: 'd_fort', w6: 'a_boss', w7: 'm_hul', w8: 'b_over', w_ret: 'h_refl', w_siege: 'h_myth',
    s1: 'vector', s2: 'd_intc', s3: 'b_pen', s4: 'shred', s5: 'regen', s6: 'lethal', s7: 'velo', s8: 'h_adr', s_ghost: 'zpf', s_echo: 'r_casc', p1: 'd_heavy', p2: 'radius', p3: 'multi', p4: 'drone', p5: 'r_coil', p6: 'ignite', p7: 'start', p8: 'b_hard', p_grid: 'r_link', p_shape: 'b_over' };
  const STEP = ['Drills', 'Courses', 'Method', 'Capstone'], T = ['common', 'rare', 'legendary', 'mythic'], glyph = n => GL[n.id] || 'velo';
  const times = (d, r) => d.replace(/(\d+(?:\.\d+)?)(%|s\b)/g, (m, v, u) => Math.round(v * r * 100) / 100 + u), left = (op, w) => B.ROW[w].req - B.spent(op);
  const colm = op => { const N = B.nodes(op), m = N.filter(n => n.row === 3); return [1, 2, 3, 4].map(w => w === 4 ? m.map(n => B.node(op, B.FORM[n.id][0])) : N.filter(n => n.row === w)); }; // a capstone stands beside its method
  const state = (op, n) => { const R = B.ROW[n.row], r = B.rank(op, n.id), c = B.canRank(op, n.id), gate = !r && !c.swap && left(op, n.row) > 0; return { R, r, c, gate, mx: r >= R.max, why: r >= R.max ? 'Full' : c.swap ? 'Swap, free' : gate ? F.pts(left(op, n.row)) + ' more in this tree' : c.ok ? 'Add rank, ' + F.pts(R.cost) : c.why }; };
  function tile(op, n, i, k) {
    const s = state(op, n), kind = 'fn29 t-' + T[n.row - 1] + (n.row === 3 ? ' doc' : '') + (s.r ? ' in' : '') + (s.mx ? ' full' : '') + (s.c.ok && !s.c.swap ? ' can' : '') + (s.gate ? ' shut' : '') + (UI.spSel === op + ':' + n.id ? ' sel' : ''), sp = 12 / k;
    return '<button class="' + kind + '" style="grid-area:' + (i * sp + 1) + '/' + n.row + '/span ' + sp + '" data-act="specRank" data-id="' + op + ':' + n.id + '" data-sp="' + op + ':' + n.id + '" aria-label="' + esc(n.n + ', ' + STEP[n.row - 1] + ', rank ' + s.r + ' of ' + s.R.max + '. ' + n.d + '. ' + s.why) + '"><span class="fi29">' + UI.glyph(glyph(n)) + '</span><span class="ft29"><b>' + esc(n.n) + '</b><span class="fr29">' + F.pips(s.r, s.R.max) + '<em>' + (s.mx ? 'Full' : s.c.swap ? 'Swap' : s.R.cost + (s.R.cost > 1 ? ' pts' : ' pt')) + '</em></span></span></button>';
  }
  // every step ends in a gate: a bar that lights up once enough points are in the tree
  function links(op, C) {
    let dim = '', lit = ''; const put = (c, d) => { const p = '<path class="' + c + '" d="' + d + '"/>'; if (c === 'lit') lit += p; else dim += p; }, Y = (i, k) => 180 * (i + 0.5) / k;
    for (let c = 0; c < 3; c++) {
      const x = (c + 1) * 100, open = left(op, c + 2) <= 0, a = C[c], b = C[c + 1], ys = [...a.map((n, i) => Y(i, a.length)), ...b.map((n, i) => Y(i, b.length))];
      put(open ? 'lit' : '', 'M' + x + ' ' + Math.min(...ys) + 'V' + Math.max(...ys));
      a.forEach((n, i) => { if (c < 2 || !B.formOn(op, n.id)) put(B.rank(op, n.id) ? open ? 'lit' : 'open' : '', 'M' + (x - 6) + ' ' + Y(i, a.length) + 'H' + x); });
      b.forEach((n, i) => put(B.rank(op, n.id) ? 'lit' : open ? 'open' : '', 'M' + x + ' ' + Y(i, b.length) + 'H' + (x + 9)));
      if (c === 2) a.forEach((n, i) => { if (B.formOn(op, n.id)) put('lit', 'M' + (x - 14) + ' ' + Y(i, 2) + 'H' + (x + 9)); });
    }
    return '<svg class="fl29" viewBox="0 0 400 180" preserveAspectRatio="none" aria-hidden="true">' + dim + lit + '</svg>';
  }
  function insp(key) {
    const [op, id] = (key || '').split(':'), n = op && B.node(op, id); if (!n) return '<p>Click a node to add a rank. Right click takes one back.</p><p>A Method strengthens the capstone beside it. You run one capstone at a time, and swapping is free.</p>';
    const s = state(op, n), f = B.FORM[id], by = n.row === 4 ? B.formOf(id) : null, at = r => s.R.max > 1 ? times(n.d, r) : n.d;
    return F.panel({ id: key, gl: glyph(n), name: n.n, kind: STEP[n.row - 1], col: 'color-mix(in srgb,var(--lc) 70%,#fff)', r: s.r, max: s.R.max, now: s.r ? at(s.r) : '', next: s.mx ? '' : at(s.r + 1), ok: s.c.ok, why: s.why, act: 'specRank', backAct: 'spBack', back: B.canBack(op, id),
      more: f ? [['Changes ' + B.node(op, f[0]).n, f[2], 'fm' + (B.formOn(op, id) ? '' : ' off')]] : by ? [['With ' + B.node(op, by).n, B.FORM[by][2], 'fm' + (B.rank(op, by) ? '' : ' off')]] : [] });
  }
  UI.specHTML = () => {
    const cur = LL.Meta.operator().id, op = LL.OPERATORS[UI.specOp] ? UI.specOp : cur, tree = B.SPEC[op], pg = B.opProg(op), free = B.free(op), spent = B.spent(op), C = colm(op), o = LL.OPERATORS[op]; if (UI.spSel && !UI.spSel.startsWith(op + ':')) UI.spSel = null;
    const chips = Object.values(LL.OPERATORS).map(x => '<button class="chipb opc19' + (x.id === op ? ' on' : '') + '" data-act="specOp" data-id="' + x.id + '" style="--oc:' + x.color + '">' + UI.opIcon(x.id) + '<span>' + esc(x.name) + '</span><i>' + B.opLevel(x.id) + '</i></button>').join('');
    return '<section class="bcol19 spec19 sp29" style="--oc:' + o.color + ';--lc:color-mix(in srgb,' + o.color + ' 72%,#e0a83c)"><div class="opchips19">' + chips + '</div>' +
      '<div class="sph29"><label class="cap">Operator Specialization</label><span><b class="num">' + free + '</b> of ' + B.points(op) + ' points free</span><button class="btn small" data-act="specRespec" data-id="' + op + '"' + (spent ? '' : ' disabled') + '>Respec</button></div>' +
      '<div class="spt29"><div class="lh29">' + Pic.html('spec:' + op, 'lp29') + '<div><b>' + esc(tree.name) + '</b><small>Lv.' + pg.l + ', ' + (pg.need ? fmt(pg.x) + ' of ' + fmt(pg.need) + ' XP' : 'top level') + '</small><span class="lb29"><i style="width:' + (pg.need ? pg.x / pg.need * 100 : 100).toFixed(1) + '%"></i></span></div></div><div id="spinsp" class="insp29">' + insp(UI.spSel) + '</div></div>' +
      '<div class="fs29 four">' + STEP.map((s, i) => { const l = left(op, i + 1); return '<span' + (l > 0 ? ' class="shut"' : '') + '><em>' + ['I', 'II', 'III', 'IV'][i] + '</em>' + s + (l > 0 ? '<small>' + l + ' more pt' + (l > 1 ? 's' : '') + '</small>' : '') + '</span>'; }).join('') + '</div>' +
      '<div class="lt29 four">' + links(op, C) + C.map(l => l.map((n, i) => tile(op, n, i, l.length)).join('')).join('') + '</div>' +
      '<p class="note">Operator XP = account XP earned while deploying that Operator. End-game runs pay more (raid tier and cycles, Swarm past wave 15, Dungeon depth, pushes; up to ×6).</p></section>';
  };
  const re = f => { const had = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.sp; f(); if (had) { const e = document.querySelector('[data-sp="' + had + '"]'); if (e) e.focus({ preventScroll: true }); } };
  A.specRank = el => {
    const key = el.dataset.id, [op, id] = key.split(':'), n = B.node(op, id); if (!n) return; UI.spSel = key; const s = state(op, n);
    if (s.mx) play('ui'); else if (B.rankUp(op, id)) { play(n.row === 4 ? 'keystone' : n.row === 3 ? 'tierup' : 'node'); if (n.row === 4) UI.banner(n.n.toUpperCase(), 1.2); } else { play('deny'); UI.toast(s.why); }
    re(() => UI.showArmory());
  };
  A.spBack = el => { const key = el.dataset.id || el.dataset.sp, [op, id] = key.split(':'); UI.spSel = key; if (B.back(op, id)) play('ui'); else { play('deny'); if (B.rank(op, id)) UI.toast('Later steps need these points'); } re(() => UI.showArmory()); };
  if (typeof document !== 'undefined' && document.addEventListener) {
    const see = k => { const b = document.getElementById('spinsp'); if (b && b.dataset.id !== (k || '')) { b.dataset.id = k || ''; b.innerHTML = insp(k); } }, near = e => e.target && e.target.closest && e.target.closest('[data-sp]');
    document.addEventListener('mouseover', e => { const n = near(e); if (n) see(n.dataset.sp); });
    document.addEventListener('mouseout', e => { if (near(e) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-sp],#spinsp'))) see(UI.spSel); });
    document.addEventListener('focusin', e => { const n = near(e); if (n && n.matches(':focus-visible')) see(n.dataset.sp); });
    document.addEventListener('contextmenu', e => { const n = near(e); if (n) { e.preventDefault(); A.spBack(n); } });
    document.addEventListener('keydown', e => { const n = near(e), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!n || !d) return; e.preventDefault(); F.step(n, d, qa('[data-sp]')); });
  }
})(window.LL);

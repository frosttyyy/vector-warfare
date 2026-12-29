// VECTOR WARFARE v2.7.0 — the Foundry screen: three production lines, read from left to right, each building one machine.
// Rules live in js/game/foundry28.js. The machines are Pic.kinds.forge: a drawing first, then one more part in steel per step.
(function (LL) {
  const { G, UI, U, FX, Pic } = LL, T = LL.Tree, K = LL.Vit.kit, { mix, canvas, seeded, path, vert } = K, A = UI.A, S = () => LL.Save.data;
  const $ = id => document.getElementById(id), qa = (s, h) => [...(h || document).querySelectorAll(s)], esc = UI.esc || (s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
  const play = k => LL.Audio.play(k), TIER = LL.TREE_TIERS, rk = id => LL.Save.rank(id), free = () => LL.Save.perkTotal() - LL.Save.perkSpent();
  const pts = n => n + ' point' + (n === 1 ? '' : 's'), COL = b => (LL.TREE_BRANCHES[b] || { col: '#c9a45c' }).col, KEYS = ['gun', 'reactor', 'hull'];
  const STEPS = ['Groundwork', 'Upgrades', 'Doctrine', 'Keystone', 'Mastery', 'Capstone'];
  const of = b => LL.SKILLS.filter(n => n.b === b), spent = b => of(b).reduce((a, n) => a + rk(n.id) * T.cost(n), 0), full = b => of(b).reduce((a, n) => a + n.max * T.cost(n), 0);
  const kindOf = n => n.b === 'core' ? 'Start' : n.b === 'log' ? 'Field Logistics' : n.key ? 'Keystone' : n.doc ? 'Doctrine' : n.myth || n.tier === 'mythic' ? 'Capstone' : TIER[n.tier].name;

  // ---------------- text ----------------
  // "+5% damage, +6% projectile speed" times a rank
  const times = (d, r) => d.replace(/([+\-−]?)(\d+(?:\.\d+)?)(%?)/g, (m, s, v, p, at) => (at && !s ? m : s + Math.round(v * r * 100) / 100 + p));
  const at = (n, r) => n.per && r && !/;|Below|below|while/.test(n.desc) ? times(n.desc, r) : n.desc;
  const state = n => {
    const r = rk(n.id), mx = r >= n.max, open = T.reqMet(n), o = T.other(n), swap = !mx && !!o && rk(o.id) > 0, way = mx || open ? [] : T.way(n.id), cost = way ? T.wayCost(n.id, way) - (swap ? T.cost(n) : 0) : 0, ok = !mx && !!way && cost <= free();
    const why = mx ? 'Full' : swap && !cost ? 'Swap to this Doctrine, free' : !way ? 'Choose a Doctrine first' : cost > free() ? 'Needs ' + pts(cost) : swap ? 'Swap, ' + pts(cost) + ' for the way' : way.length ? 'Take the way, ' + pts(cost) : 'Add rank, ' + pts(cost);
    return { r, mx, open, swap, way, cost, ok, why };
  };

  // ---------------- one node ----------------
  const pips = (r, m) => '<span class="fp29">' + Array.from({ length: m }, (_, i) => '<i' + (i < r ? ' class="on"' : '') + '></i>').join('') + '</span>';
  function tile(n, cls) {
    const s = state(n), k = 'fn29 t-' + n.tier + (n.doc ? ' doc' : '') + (n.key ? ' key' : '') + (s.r ? ' in' : '') + (s.mx ? ' full' : '') + (s.ok && s.open ? ' can' : '') + (!s.r && !s.open ? ' shut' : '') + (UI.fdSel === n.id ? ' sel' : '') + (cls || '');
    return '<button class="' + k + '" data-act="rank" data-id="' + n.id + '" data-fd="' + n.id + '" aria-label="' + esc(n.name + ', ' + kindOf(n) + ', rank ' + s.r + ' of ' + n.max + '. ' + s.why) + '"><span class="fi29">' + UI.glyph(n.id) + '</span><span class="ft29"><b>' + esc(n.name) + '</b><span class="fr29">' + pips(s.r, n.max) + '<em>' + (s.mx ? 'Full' : s.swap ? 'Swap' : T.cost(n) + ' pt' + (T.cost(n) > 1 ? 's' : '')) + '</em></span></span></button>';
  }
  // links run in the gaps between the steps: out of a node, along the gap, into the next one
  const CW = 100, IN = 11, Y = r => 30 + r * 60;
  function links(b) {
    let dim = '', lit = '';
    for (const r of [0, 1, 2]) { const on = of(b).some(n => n.row === 1 && n.c === r && rk(n.id)); (on ? (lit += '<path class="lit" d="M0 90H4V' + Y(r) + 'H' + IN + '"/>') : (dim += '<path' + (rk('ignite') ? ' class="open"' : '') + ' d="M0 90H4V' + Y(r) + 'H' + IN + '"/>')); }
    for (const n of of(b)) if (n.row > 1) for (const q of n.req) {
      const p = T.node(q), x2 = (n.row - 1) * CW + IN, x1 = p.row * CW - 1, m = (n.row - 1) * CW + 4, a = rk(q) > 0, z = a && rk(n.id) > 0, d = '<path class="' + (z ? 'lit' : a ? 'open' : '') + '" d="M' + x1 + ' ' + Y(p.c) + 'H' + m + 'V' + Y(n.c) + 'H' + x2 + '"/>'; if (z) lit += d; else dim += d;
    }
    return '<svg class="fl29" viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">' + dim + lit + '</svg>';
  }
  const lane = (b, i) => { const s = spent(i), m = full(i);
    return '<section class="ln29' + (s ? ' on' : '') + '" style="--lc:' + b.col + '"><div class="lh29">' + Pic.html('forge:' + KEYS[i], 'lp29') + '<div><b>' + b.name + '</b><small>' + esc(b.sub) + '</small><span class="lb29"><i style="width:' + (s / m * 100).toFixed(1) + '%"></i></span><em class="num">' + s + ' of ' + m + '</em></div></div>' +
      '<div class="lt29">' + links(i) + of(i).map(n => tile(n).replace('<button ', '<button style="grid-area:' + (n.c + 1) + '/' + n.row + '" ')).join('') + '</div></section>'; };

  // ---------------- inspector ----------------
  function insp(id) {
    const n = T.node(id); if (!n) return '<p>Every line builds a machine, step by step from the left.</p><p>Click a node to add a rank. Click a locked one to buy the way to it. Right click takes a rank back.</p><p>Each line has two Doctrines. You run one at a time, it changes the keystone behind it, and swapping is free.</p>';
    const s = state(n), forms = Object.keys(T.FORM).filter(d => T.FORM[d][0] === id), mine = T.FORM[id], back = s.r && T.canBack(id);
    const nb = x => x.replace(/(\d) (s\b)/g, '$1\u00a0$2'), line = (t, x, c) => '<div class="fx29' + (c ? ' ' + c : '') + '"><span>' + t + '</span><p>' + esc(nb(x)) + '</p></div>';
    return '<div class="fh29"><span class="fi29">' + UI.glyph(id) + '</span><div><b>' + esc(n.name) + '</b><small style="color:' + mix(TIER[n.tier].col, '#ffffff', 0.25) + '">' + kindOf(n) + '</small></div><em class="num">' + s.r + '/' + n.max + '</em></div>' +
      (s.r ? line('Now', at(n, s.r)) : '') + (s.mx ? '' : line(s.r ? 'Next rank' : 'Effect', at(n, s.r + 1), s.r ? 'nx' : '')) +
      (mine ? line('Changes ' + T.node(mine[0]).name, mine[1], 'fm') : '') + forms.map(d => line('With ' + T.node(d).name, T.FORM[d][1], rk(d) ? 'fm' : 'fm off')).join('') +
      (!s.open && !s.r ? line('Opens from', n.req.map(q => T.node(q).name).join(n.reqAll ? ' and ' : ' or '), 'nx') : '') +
      '<div class="fb29"><button class="btn small' + (s.ok ? ' primary' : '') + '" data-act="rank" data-id="' + id + '"' + (s.ok ? '' : ' disabled') + '>' + s.why + '</button>' + (s.r ? '<button class="btn small" data-act="fdBack" data-id="' + id + '"' + (back ? '' : ' disabled title="Other nodes depend on it"') + '>Take back</button>' : '') + '</div>';
  }
  const inEffect = () => { const l = LL.SKILLS.filter(n => (n.doc || n.key || n.tier === 'mythic' || (n.tier === 'legendary')) && rk(n.id)); return l.length ? l.map(n => '<span style="--lc:' + COL(n.b) + '">' + UI.glyph(n.id) + esc(n.name) + '</span>').join('') : '<p class="note">Doctrines, keystones and other single-rank nodes you own are listed here.</p>'; };

  UI.foundryHTML = () => '<div class="fdy29"><div class="fs29"><i></i>' + STEPS.map((s, i) => '<span><em>' + ['I', 'II', 'III', 'IV', 'V', 'VI'][i] + '</em>' + s + '</span>').join('') + '</div>' +
    '<div class="ig29' + (rk('ignite') ? ' on' : '') + '">' + tile(T.node('ignite'), ' ig') + '</div><div class="ll29">' + LL.TREE_BRANCHES.map(lane).join('') + '</div>' +
    '<div class="lg29"><div class="lgh29"><b>Field Logistics</b><small>Draft, loot and XP</small></div>' + LL.SKILLS.filter(n => n.b === 'log').map(n => tile(n)).join('') + '</div>' +
    '<aside class="sd29"><div id="fdinsp">' + insp(UI.fdSel) + '</div><div class="ef29"><label class="cap">Running now</label><div>' + inEffect() + '</div></div></aside></div>';

  const baseSkills = UI.showSkills;
  UI.showSkills = () => {
    const had = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.fd; baseSkills(); if (UI.skView !== 'foundry') return;
    const f = document.querySelector('#screens .sk7'), b = f && f.querySelector('.sk7body'); if (!b) return;
    b.insertAdjacentHTML('beforebegin', UI.foundryHTML()); b.remove(); const l = f.querySelector('.tlegend'); if (l) l.remove();
    if (had) { const e = f.querySelector('[data-fd="' + had + '"]'); if (e) e.focus({ preventScroll: true }); }
  };

  // ---------------- input ----------------
  // moves the focus to the nearest node in a direction
  const step = (n, d, all) => {
    const c = r => [r.x + r.width / 2, r.y + r.height / 2], [x, y] = c(n.getBoundingClientRect()); let b = null, bs = 1e9;
    for (const o of all) { if (o === n) continue; const [ox, oy] = c(o.getBoundingClientRect()), a = (ox - x) * d[0] + (oy - y) * d[1], s = Math.abs((ox - x) * d[1]) + Math.abs((oy - y) * d[0]); if (a > 8 && a + s * 2 < bs) { bs = a + s * 2; b = o; } } if (b) b.focus({ preventScroll: true });
  };
  A.rank = el => {
    const id = el.dataset.id, n = T.node(id); if (!n) return; UI.fdSel = id; const s = state(n);
    if (s.mx) play('ui'); else if (T.take(id)) { play(n.key || n.tier === 'mythic' ? 'keystone' : n.doc ? 'tierup' : 'node'); if (n.key || n.tier === 'mythic') UI.banner(n.name.toUpperCase(), 1.2); } else { play('deny'); UI.toast(s.why); }
    UI.showSkills();
  };
  A.fdBack = el => { const id = el.dataset.id; UI.fdSel = id; if (T.back(id)) play('ui'); else { play('deny'); if (rk(id)) UI.toast('Other nodes depend on ' + T.node(id).name); } UI.showSkills(); };
  if (typeof document !== 'undefined' && document.addEventListener) {
    const see = id => { const box = $('fdinsp'); if (!box) return; if (box.dataset.id !== (id || '')) { box.dataset.id = id || ''; box.innerHTML = insp(id); } const w = id && !rk(id) ? T.way(id) || [] : []; for (const e of qa('.fdy29 .fn29')) e.classList.toggle('way', w.includes(e.dataset.fd) || (w.length > 0 && e.dataset.fd === id)); };
    const near = e => e.target && e.target.closest && e.target.closest('[data-fd]');
    document.addEventListener('mouseover', e => { const n = near(e); if (n) see(n.dataset.fd); });
    document.addEventListener('mouseout', e => { if (near(e) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-fd],.sd29'))) see(UI.fdSel); });
    document.addEventListener('focusin', e => { const n = near(e); if (n && n.matches(':focus-visible')) see(n.dataset.fd); });
    document.addEventListener('contextmenu', e => { const n = near(e); if (n) { e.preventDefault(); A.fdBack(n); } });
    document.addEventListener('keydown', e => { // arrows walk the lines
      const n = near(e), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!n || !d) return; e.preventDefault(); step(n, d, qa('.fdy29 [data-fd]'));
    });
  }

  // ---------------- the three machines ----------------
  // Every part: [step it belongs to, outline, shade 0..1.4]. A part is a chalk drawing until its step holds a rank.
  const box = (x, y, w, h, c = 0) => c ? [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]] : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const ngon = (n, x, y, r, a = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(a + i * U.TAU / n) * r, y + Math.sin(a + i * U.TAU / n) * r]), mir = p => p.map(([x, y]) => [140 - x, y]);
  const two = (s, p, k) => [[s, p, k], [s, mir(p).reverse(), k * 0.72]];
  const PARTS = {
    gun: [[6, [[6, 58], [24, 54], [24, 78], [12, 88], [6, 84]], 0.7], [6, box(24, 86, 34, 6, 2), 0.6], [6, [[34, 92], [48, 92], [54, 112], [28, 112]], 0.5],
      [1, box(66, 50, 58, 6), 1.1], [1, box(66, 59, 60, 7), 1.35], [1, box(66, 69, 58, 6), 0.8], [2, box(20, 46, 48, 34, 5), 1], [2, box(27, 52, 26, 9, 1), 0.45], [2, box(27, 66, 18, 6, 1), 0.55],
      [3, ngon(8, 44, 90, 17, Math.PI / 8), 0.85], [3, ngon(8, 44, 90, 7, Math.PI / 8), 0.4], [4, box(26, 30, 34, 11, 3), 1.05], [4, box(32, 41, 5, 6), 0.6], [4, box(48, 41, 5, 6), 0.6], [4, box(60, 32, 5, 7), 0.4], [5, box(84, 46, 9, 33, 2), 1], [5, box(106, 47, 6, 31, 2), 0.9], [5, box(120, 44, 13, 37, 3), 1.2]],
    reactor: [[1, [[34, 100], [106, 100], [116, 114], [24, 114]], 0.8], [1, box(40, 92, 60, 9, 2), 1.1], [2, box(46, 34, 6, 59), 1.2], [2, box(88, 34, 6, 59), 0.7], [2, box(50, 48, 40, 3), 0.9], [2, box(50, 74, 40, 3), 0.9],
      ...[0, 1, 2, 3].flatMap(i => two(3, box(24, 40 + i * 13, 18, 9, 2), 1.1 - i * 0.1)), [4, [[40, 34], [48, 20], [92, 20], [100, 34]], 1.15], [4, box(56, 11, 28, 9, 2), 0.8], ...two(5, [[12, 36], [18, 30], [40, 24], [42, 29], [20, 36], [18, 96], [28, 102], [22, 106], [12, 98]], 0.9), ...two(6, box(6, 104, 14, 10, 2), 1), [6, box(64, 4, 12, 7, 1), 1.3]],
    hull: [[1, [[54, 78], [86, 78], [94, 94], [82, 114], [58, 114], [46, 94]], 0.6], [1, box(60, 84, 20, 5, 1), 0.9], ...two(2, [[70, 46], [44, 46], [38, 62], [50, 80], [70, 86]], 1.15), ...two(3, [[42, 40], [22, 42], [10, 56], [14, 74], [32, 72], [40, 58]], 1), ...two(3, box(15, 76, 17, 22, 3), 0.75), ...two(4, [[56, 38], [44, 40], [50, 46], [66, 46]], 1.2), [4, ngon(6, 70, 62, 9, Math.PI / 6), 0.35],
      ...two(5, [[70, 12], [58, 15], [54, 26], [59, 38], [70, 42]], 1.1), [5, [[58, 25], [82, 25], [79, 30], [61, 30]], 0.2], ...two(6, [[24, 34], [40, 32], [42, 38], [22, 41], [8, 54], [7, 48]], 1.35), ...two(6, box(13, 100, 21, 13, 3), 1)]
  };
  const memo = {};
  const shell = (id, mask, s, tint) => { const k = id + mask + '@' + s; if (memo[k]) return memo[k]; const [cv, g] = canvas(140, 120, s); if (!g) return null; const r = seeded(31 + id.length), col = tint || LL.TREE_BRANCHES[KEYS.indexOf(id)].col, base = mix('#4a4852', col, 0.16);
    for (const [st, p, sh] of PARTS[id]) {
      path(g, p);
      if (!(mask >> st & 1)) { g.setLineDash([2.4, 2.2]); g.strokeStyle = FX.rgba(mix(col, '#ffffff', 0.3), 0.62); g.lineWidth = 0.8; g.stroke(); g.setLineDash([]); continue; }
      const ys = p.map(q => q[1]), xs = p.map(q => q[0]), y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs), m = sh > 1 ? mix(base, '#ffffff', (sh - 1) * 0.8) : mix('#08070a', base, sh);
      g.fillStyle = vert(g, y0, y1, mix(m, '#ffffff', 0.34), m, mix(m, '#000000', 0.66)); g.fill(); g.save(); g.clip();
      g.strokeStyle = 'rgba(240,226,190,0.2)'; g.lineWidth = 0.5; g.beginPath(); for (let i = 0; i < (x1 - x0) * (y1 - y0) / 45; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); g.moveTo(x, y); g.lineTo(x + 1.5 + r() * 5, y - r() * 1.6); } g.stroke(); // wear
      if (x1 - x0 > 15 && y1 - y0 > 15) for (const [x, y] of [[x0 + 5, y0 + 5], [x1 - 6.6, y0 + 5], [x0 + 5, y1 - 7], [x1 - 6.6, y1 - 7]]) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y, 1.8, 1.8); g.fillStyle = 'rgba(255,240,210,0.5)'; g.fillRect(x, y, 1.8, 0.6); } // bolts
      g.restore(); path(g, p); g.strokeStyle = '#050406'; g.lineWidth = 1.2; g.stroke(); g.strokeStyle = 'rgba(255,244,214,0.4)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x0 + 2, y0 + 0.9); g.lineTo(x1 - 2, y0 + 0.9); if (y1 - y0 > 4 && x1 - x0 > 12 && p.length !== 8 && p.length > 4) g.beginPath(); g.stroke();
    }
    return (memo[k] = cv);
  };
  Pic.kinds.forge = (c, w, h, id, t, o) => {
    const b = KEYS.indexOf(id), col = LL.TREE_BRANCHES[b].col, q = o.still, u = spent(b) / full(b); let mask = 0; for (const n of of(b)) if (rk(n.id)) mask |= 1 << n.row; const has = i => mask >> i & 1;
    const z = Math.min(w / 146, h / 124), W = w / z, H = h / z, glow = (x, y, r, a, k) => { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); FX.drawGlow(c, k || col, x, y, r); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }, f = q ? 0.9 : 0.85 + 0.1 * Math.sin(t * 6.1 + b) + 0.05 * Math.sin(t * 15 + b * 2);
    c.save(); c.scale(z, z); c.fillStyle = vert(c, 0, H, mix('#121016', col, 0.1 + 0.16 * u), '#0a090c', '#060507'); c.fillRect(0, 0, W, H);
    c.strokeStyle = FX.rgba(col, 0.09); c.lineWidth = 0.6; c.beginPath(); for (let x = (W / 2) % 12; x < W; x += 12) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = (H / 2) % 12; y < H; y += 12) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); // drawing board
    c.translate(W / 2 - 70, Math.max(-14, H * 0.42 - 62)); if (mask) glow(70, 62, 78, 0.22 + 0.3 * u);
    if (id === 'reactor' && has(2)) { const k = (0.35 + 0.65 * u) * f, g = c.createLinearGradient(52, 0, 88, 0); g.addColorStop(0, FX.rgba('#3a1604', 0.9)); g.addColorStop(0.5, FX.rgba(mix('#c8641e', '#fff3cf', u), 0.95)); g.addColorStop(1, FX.rgba('#3a1604', 0.9)); c.fillStyle = g; c.fillRect(52, 34, 36, 58); c.fillStyle = 'rgba(255,246,214,' + (0.5 * k).toFixed(3) + ')'; for (let i = 0; i < 5; i++) { const y = 34 + (q ? i * 12 : (i * 12 + t * 26) % 58); c.fillRect(66 + Math.sin(y * 0.3 + (q ? 0 : t * 5)) * 5, y, 5, 5); } glow(70, 62, 40, k); }
    const kick = id === 'gun' && has(1) && has(2) && !q ? Math.max(0, 1 - (t * (1 + u * 2.2) % 1) * 5) : 0; c.save(); c.translate(-kick * 2, 0);
    const im = shell(id, mask, Math.max(1, Math.round(o.s * z * 2) / 2)); if (im) c.drawImage(im, 0, 0, 140, 120);
    if (id === 'gun' && has(1)) { c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(74, 0, 126, 0); g.addColorStop(0, FX.rgba('#ff5a1a', 0)); g.addColorStop(1, FX.rgba('#ff6a22', (0.15 + 0.6 * u) * f)); c.fillStyle = g; c.fillRect(70, 50, 56, 26); c.globalCompositeOperation = 'source-over'; if (has(4)) glow(62.5, 35.5, 9, f, '#ff4a3a'); }
    c.restore(); if (kick > 0) { const m = has(5) ? 134 : 126; glow(m, 62, 10 + 20 * kick, kick, '#ffb45a'); path(c, [[m, 56], [m + 4 + 12 * kick, 62], [m, 68]]); c.fillStyle = '#fff1c8'; c.fill(); }
    if (id === 'hull') { const e = q ? 1 : (t * 0.31) % 1 > 0.975 ? 0.3 : 1; if (has(4)) { path(c, ngon(6, 70, 62, 5.5, Math.PI / 6)); c.fillStyle = mix(col, '#ffffff', 0.45); c.fill(); glow(70, 62, 24, (0.5 + 0.5 * u) * f, '#cfe4ff'); } if (has(5)) { c.globalAlpha = e; c.fillStyle = '#ffd98a'; c.fillRect(61, 26.5, 18, 2); c.globalAlpha = 1; glow(70, 27.5, 16, 0.9 * e, '#ffb45a'); } }
    if (id === 'reactor' && has(3) && !q) { const i = (t * (2 + 4 * u) | 0) % 4; for (const x of [33, 107]) glow(x, 44.5 + (3 - i) * 13, 13, 0.8); }
    if (!q && mask) for (let i = 0; i < 7; i++) { const v = (t * (0.18 + i * 0.03) + i * 0.29) % 1; c.fillStyle = FX.rgba(mix(col, '#ffffff', 0.5), Math.sin(v * Math.PI) * 0.75); c.fillRect(10 + (i * 41) % 124 + Math.sin(t + i) * 3, 116 - v * 96, 1.4, 1.4); } // embers
    c.restore();
  };
  UI.F29 = { step, pips, pts, PARTS, shell, box, ngon, mir, two }; // for the other trees, see trees29.js
})(window.LL);

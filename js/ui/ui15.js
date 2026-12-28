// VECTOR WARFARE v2.0.3 — Skills screen: view switch (Crossfire · Foundry · Command · Cores), the Crossfire web (v2.7.0; Cores and Command Ranks are in ui28.js) with
// drag-to-pan, wheel zoom and path planning. Loads after ui14.js.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, I = LL.Icons, A = UI.A, T = LL.T20, Asc = LL.Ascend;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = (n, a) => LL.Audio.play(n, a);
  const $ = id => document.getElementById(id), root = () => $('screens');
  const q = sel => { const r = root(); return r && r.querySelector ? r.querySelector(sel) : null; };
  const VIEWS = [['atlas', 'Crossfire'], ['foundry', 'Foundry'], ['command', 'Command'], ['cores', 'Cores']];
  UI.skView = UI.skView || 'atlas';
  const FIT = 1; // the whole web in view
  UI.atlV = UI.atlV || { x: 0, y: 0, k: FIT };
  const glyphFor = n => n.gl || 'velo';
  const svgGlyph = (k, x, y, s) => UI.glyph(k).replace('<svg class="ic"', '<svg class="ic" x="' + (x - s / 2).toFixed(1) + '" y="' + (y - s / 2).toFixed(1) + '" width="' + s + '" height="' + s + '" style="width:' + s + 'px;height:' + s + 'px"');

  // ---------------- Crossfire map ----------------
  const R_OF = { start: 25, node: 21, edge: 21, cap: 28, bridge: 30, corner: 31, hub: 30 };
  const KIND = { start: 'Start', node: 'Node', edge: 'Outer node', cap: 'Capstone', bridge: 'Bridge', corner: 'Corner', hub: 'Centre' };
  const VW = 1120, VH = 880, sect = k => T.SECT.find(s => s.k === k);
  const sectCol = n => n.sect ? sect(n.sect).col : n.pair ? 'color-mix(in srgb,' + sect(n.pair[0]).col + ',' + sect(n.pair[1]).col + ')' : '#e0a83c';
  const place = n => n.sect ? sect(n.sect).name : n.pair ? n.pair.map(k => sect(k).name).join(' and ') : 'Crossfire';
  const pts = n => n + ' point' + (n === 1 ? '' : 's');
  // v2.0.6 keyboard: one node is in the tab order (roving), arrow keys walk the links, Enter / Space acts like a click
  const focusId = () => T.NODES[UI.atlFocus] ? UI.atlFocus : 'hub';
  const nodeLabel = n => n.kind === 'hub' ? n.name + ', centre' : n.name + ', ' + KIND[n.kind].toLowerCase() + ', rank ' + T.rank(n.id) + ' of ' + n.max + '. ' + T.desc(n, Math.max(1, T.rank(n.id)));
  const shape = (x, r) => { // squares for nodes, hexagons for starts and capstones, diamonds for bridges and corners
    const n = x.kind === 'node' || x.kind === 'edge' ? 4 : x.kind === 'bridge' || x.kind === 'corner' ? 4 : 6, off = x.kind === 'node' || x.kind === 'edge' ? Math.PI / 4 : n === 6 ? Math.PI / 6 : 0, q = x.kind === 'node' || x.kind === 'edge' ? r * 1.2 : r;
    return Array.from({ length: n }, (_, i) => { const a = off + i * Math.PI * 2 / n; return (x.x + Math.cos(a) * q).toFixed(1) + ',' + (x.y + Math.sin(a) * q).toFixed(1); }).join(' ');
  };
  const ARROW = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  // best linked node in that direction; with no link that way, the nearest node there
  UI.atlStep = (id, dir) => {
    const n = T.NODES[id], [ux, uy] = dir; let best = null, bs = 0;
    const scan = (ids, min) => { for (const o of ids) { if (o === id) continue; const p = T.NODES[o], dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy) || 1, c = (dx * ux + dy * uy) / d; if (c < min) continue; const s = c / d; if (s > bs) { bs = s; best = o; } } };
    scan(n.adj, 0.5); if (!best) scan(Object.keys(T.NODES), 0.7);
    return best;
  };
  function atlasSVG() {
    const hov = UI.atlHov && T.NODES[UI.atlHov], plan = new Set(hov && !T.has(hov.id) ? T.path(hov.id).map(p => p[0]) : []);
    let e = '', n = '', lab = '';
    for (const s of T.SECT) { // path names
      const y = s.a === -90 ? -404 : s.a === 90 ? 424 : 0, x = s.a === 0 ? 478 : s.a === 180 ? -478 : 0, w = s.name.split(' ');
      lab += '<text class="as20" style="--sc:' + s.col + '" x="' + x + '" y="' + (x ? -6 : y) + '">' + (x ? '<tspan x="' + x + '">' + esc(w[0]) + '</tspan><tspan x="' + x + '" dy="30">' + esc(w[1]) + '</tspan>' : esc(s.name)) + '</text>';
    }
    for (const [a, b] of T.EDGES) {
      const p = T.NODES[a], o = T.NODES[b], ta = T.has(a), tb = T.has(b), cls = ta && tb ? 'lit' : (plan.has(a) || ta) && (plan.has(b) || tb) && (plan.has(a) || plan.has(b)) ? 'plan' : ta || tb ? 'open' : '';
      e += '<line class="' + cls + '" style="--sc:' + sectCol(o.pair ? o : p.sect ? p : o) + '" x1="' + p.x.toFixed(1) + '" y1="' + p.y.toFixed(1) + '" x2="' + o.x.toFixed(1) + '" y2="' + o.y.toFixed(1) + '"/>';
    }
    for (const x of Object.values(T.NODES)) {
      const r = R_OF[x.kind], k = x.kind === 'hub' ? 0 : T.rank(x.id), on = k > 0 || x.kind === 'hub', reach = !on && T.reach(x.id);
      const cls = 'an20 k-' + x.kind + (on ? ' on' : '') + (k >= x.max ? ' full' : '') + (T.canTake(x.id) ? ' can' : reach ? ' reach' : '') + (plan.has(x.id) ? ' plan' : '') + (UI.atlSel === x.id ? ' sel' : '');
      const w = 9, gap = 4, x0 = x.x - (x.max * w + (x.max - 1) * gap) / 2, py = x.y + r + 5; let pip = '';
      if (x.max > 1) for (let i = 0; i < x.max; i++) pip += '<rect class="pip28' + (i < k ? ' on' : '') + '" x="' + (x0 + i * (w + gap)).toFixed(1) + '" y="' + py.toFixed(1) + '" width="' + w + '" height="6"/>';
      if (x.kind === 'cap' || x.kind === 'bridge' || x.kind === 'corner') lab += '<text class="an28' + (on ? ' on' : '') + '" x="' + x.x.toFixed(1) + '" y="' + (x.sect === 'gun' ? x.y - r - 8 : x.y + r + (x.max > 1 ? 28 : 18)).toFixed(1) + '">' + esc(x.name) + '</text>';
      n += '<g class="' + cls + '" style="--sc:' + sectCol(x) + '" data-act="atlNode" data-id="' + x.id + '" data-atl="' + x.id + '" tabindex="' + (x.id === focusId() ? 0 : -1) + '" role="button" aria-pressed="' + on + '" aria-label="' + esc(nodeLabel(x)) + '"><polygon class="nd20" points="' + shape(x, r) + '"/>' +
        (x.kind === 'corner' ? '<polygon class="in28" points="' + shape(x, r - 6) + '"/>' : '') + svgGlyph(glyphFor(x), x.x, x.y, x.kind === 'node' || x.kind === 'edge' ? 27 : 32) + pip + '</g>';
    }
    const v = UI.atlV;
    return '<svg class="atl20svg" viewBox="' + [-VW / 2, -VH / 2, VW, VH].join(' ') + '" preserveAspectRatio="xMidYMid meet"><g class="atlcam" transform="translate(' + v.x.toFixed(1) + ' ' + v.y.toFixed(1) + ') scale(' + v.k.toFixed(3) + ')">' + '<g class="ae20">' + e + '</g>' + n + lab + '</g></svg>';
  }
  function atlInsp(id) {
    const n = T.NODES[id];
    if (!n || n.kind === 'hub') return '<p class="note">Four paths start at the centre. Click a node to add a rank, or a locked node to buy the way to it. Right click takes a rank back.</p><p class="note">A bridge opens from either path beside it. The corner behind a bridge needs the full bridge and 6 points in both paths.</p>';
    const k = T.rank(n.id), path = k ? [] : T.path(n.id), cost = k ? 1 : T.pathCost(path), free = T.free(), miss = T.missing(n.id), max = k >= n.max;
    const now = k ? '<p>' + esc(T.desc(n, k)) + '.</p>' : '', next = max ? '' : (k ? '<div class="nx28"><span>Next rank</span>' : '') + '<p>' + esc(T.desc(n, k + 1)) + '.</p>' + (k ? '</div>' : '');
    const why = max ? 'Full' : miss.length ? 'Needs 6 points in ' + miss.join(' and ') : cost > free ? 'Needs ' + pts(cost) : k || cost === 1 ? 'Add rank' : 'Take path, ' + pts(cost), ok = !max && !miss.length && cost <= free;
    return '<div class="sinsp ai20" style="--sc:' + sectCol(n) + '"><div class="sih"><span class="sn-ic">' + UI.glyph(glyphFor(n)) + '</span><div><b>' + esc(n.name) + '</b><span class="stier" style="--tc:' + sectCol(n) + '">' + KIND[n.kind] + ', ' + esc(place(n)) + '</span></div><span class="srank num">' + k + '/' + n.max + '</span></div>' +
      '<div class="tx28">' + now + next + '</div>' + (!k && path.length > 1 ? '<div class="sirow"><span>Path</span><b class="num">' + path.length + ' nodes, ' + pts(cost) + '</b></div>' : '') +
      '<div class="bt28"><button class="btn small' + (ok ? ' primary' : '') + '" data-act="atlNode" data-id="' + n.id + '"' + (ok ? '' : ' disabled') + '>' + why + '</button>' +
      (k ? '<button class="btn small" data-act="atlRefund" data-id="' + n.id + '"' + (T.canRefund(n.id) ? '' : ' disabled title="Other nodes depend on it"') + '>Take back</button>' : '') + '</div></div>';
  }
  function atlTotals() {
    const o = {}, m = []; for (const id of Object.keys(T.d().n)) { const n = T.NODES[id]; if (!n) continue; for (const k in n.fx) o[k] = (o[k] || 0) + n.fx[k] * T.rank(id); if (n.kind === 'cap' || n.kind === 'corner' || n.kind === 'bridge') m.push('<span class="at20 key" style="--sc:' + sectCol(n) + '">' + esc(n.name) + (n.max > 1 ? ' ' + LL.rank(T.rank(id)) : '') + '</span>'); }
    const keys = Object.keys(o).filter(k => Math.abs(o[k]) > 1e-6);
    return keys.length || m.length ? m.join('') + keys.map(k => '<span class="at20">' + esc(T.fxText({ [k]: o[k] })) + '</span>').join('') : '<span class="at20 off">Nothing taken yet</span>';
  }
  const branches = () => '<div class="abh26"><label class="cap">Perk Points</label><b class="num">' + T.free() + ' free, ' + T.spent() + ' here</b></div>' + T.SECT.map(s => '<button class="ab26" style="--sc:' + s.col + '" data-act="atlSee" data-id="' + s.k + '_s">' + UI.glyph(T.NODES[s.k + '_s'].gl) + '<span><b>' + esc(s.name) + '</b><small>' + esc(s.sub) + '</small></span><em class="num">' + T.inSect(s.k) + '</em></button>').join('') +
    '<div class="abr28"><label class="cap">Bridges</label>' + T.SECT.map(s => { const n = T.NODES['br_' + s.k], k = T.rank(n.id); return '<button data-act="atlSee" data-id="' + n.id + '" style="--sc:' + sectCol(n) + '"' + (k ? ' class="on"' : '') + '><b>' + esc(n.name) + '</b><em class="num">' + k + '/3</em></button>'; }).join('') + '</div>';
  A.atlSee = el => { UI.atlSel = el.dataset.id; play('ui'); UI.showSkills(); };
  UI.atlasHTML = () => {
    const g = S().grants; if (g && g.v27webNote) { UI.atlNote = true; delete g.v27webNote; LL.Save.save(); } // shown for this session only
    return '<div class="atlw20"><div class="atbr26">' + branches() + '</div><div class="atlmap20" id="atlmap"><div class="atlbar20"><button class="btn small" data-act="atlZoom" data-id="1.25" aria-label="Zoom in">+</button><button class="btn small" data-act="atlZoom" data-id="0.8" aria-label="Zoom out">−</button><button class="btn small" data-act="atlCenter">Center</button></div>' + atlasSVG() + '</div>' +
      '<aside class="sk7side atlside20">' + (UI.atlNote ? '<p class="nt28">Crossfire replaces the old Atlas. Every point you spent there is free again.</p>' : '') + '<div id="atinsp">' + atlInsp(UI.atlSel || UI.atlHov) + '</div>' +
      '<label class="cap" style="margin-top:14px">In effect</label><div class="att20">' + atlTotals() + '</div>' +
      '<button class="btn small danger" data-act="atlRespec"' + (T.count() ? '' : ' disabled') + ' style="margin-top:14px">' + (UI.atlArm ? 'Confirm: refund ' + pts(T.spent()) : 'Reset Crossfire') + '</button></aside></div>';
  };

  // pan / zoom / hover: map listeners are bound per render on the new element; the window drag listeners once
  let drag = null;
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('pointermove', e => {
      if (!drag) return; if (!drag.m.isConnected) { drag = null; return; }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) { const u = drag.unit(), v = UI.atlV; v.x = drag.vx + dx * u; v.y = drag.vy + dy * u; drag.apply(); drag.m.classList.add('drag'); }
    });
    window.addEventListener('pointerup', () => { if (drag && drag.moved) { UI.atlDragT = performance.now(); drag.m.classList.remove('drag'); } drag = null; });
  }
  function bindMap() {
    const m = $('atlmap'); if (!m || !m.addEventListener) return;
    const svg = m.querySelector('svg'), cam = m.querySelector('.atlcam'), v = UI.atlV;
    const apply = () => cam && cam.setAttribute('transform', 'translate(' + v.x.toFixed(1) + ' ' + v.y.toFixed(1) + ') scale(' + v.k.toFixed(3) + ')');
    const unit = () => { const r = svg.getBoundingClientRect(); return Math.max(VW / Math.max(1, r.width), VH / Math.max(1, r.height)); };
    m.addEventListener('pointerdown', e => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, moved: false, m, apply, unit }; });
    m.addEventListener('wheel', e => {
      e.preventDefault();
      const r = svg.getBoundingClientRect(), u = unit(), px = (e.clientX - r.left - r.width / 2) * u, py = (e.clientY - r.top - r.height / 2) * u;
      const k2 = U.clamp(v.k * (e.deltaY < 0 ? 1.12 : 0.89), 0.7, 2.6), f = k2 / v.k;
      v.x = px - (px - v.x) * f; v.y = py - (py - v.y) * f; v.k = k2; apply();
    }, { passive: false });
    const preview = (id, force) => { // inspector + path preview without a full re-render
      UI.atlHov = id;
      const box = $('atinsp'); if (box) box.innerHTML = atlInsp(id);
      const plan = new Set(T.has(id) ? [] : T.path(id).map(p => p[0]));
      for (const el of m.querySelectorAll('.an20')) el.classList.toggle('plan', plan.has(el.dataset.atl));
    };
    m.addEventListener('mouseover', e => {
      const g = e.target.closest && e.target.closest('[data-atl]'); const id = g ? g.dataset.atl : null;
      if (id === UI.atlHov || !id) return; preview(id);
    });
    const nodeEl = id => m.querySelector('[data-atl="' + id + '"]');
    m.addEventListener('focusin', e => {
      const g = e.target.closest && e.target.closest('[data-atl]'); if (!g) return;
      const id = g.dataset.atl, old = nodeEl(focusId()); if (old) old.setAttribute('tabindex', '-1');
      g.setAttribute('tabindex', '0'); UI.atlFocus = id;
      if (g.matches && g.matches(':focus-visible')) preview(id, true);
    });
    m.addEventListener('keydown', e => {
      const g = e.target.closest && e.target.closest('[data-atl]'); if (!g) return;
      const dir = ARROW[e.key];
      if (dir) {
        e.preventDefault(); const to = UI.atlStep(g.dataset.atl, dir), el = to && nodeEl(to); if (!el) return;
        const p = T.NODES[to], sx = v.x + p.x * v.k, sy = v.y + p.y * v.k; // keep the focused node in view
        v.x += U.clamp(sx, -500, 500) - sx; v.y += U.clamp(sy, -390, 390) - sy; apply();
        el.focus({ preventScroll: true });
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); UI.atlDragT = 0;
        g.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        const nm = $('atlmap'), el = nm && nm.querySelector('[data-atl="' + focusId() + '"]'); if (el && el !== g) el.focus({ preventScroll: true }); // the click re-rendered the map
      }
    });
    m.addEventListener('mouseleave', () => { UI.atlHov = null; for (const el of m.querySelectorAll('.an20.plan')) el.classList.remove('plan'); const box = $('atinsp'); if (box) box.innerHTML = atlInsp(UI.atlSel); });
    m.addEventListener('contextmenu', e => { const g = e.target.closest && e.target.closest('[data-atl]'); e.preventDefault(); if (g && g.dataset.atl !== 'hub') A.atlRefund(g); });
  }
  const dragged = () => UI.atlDragT && performance.now() - UI.atlDragT < 120;
  A.atlNode = el => {
    if (dragged()) return;
    const id = el.dataset.id, n = T.NODES[id]; if (!n || id === 'hub') return;
    UI.atlSel = id; UI.atlArm = false;
    const had = T.rank(id), miss = T.missing(id);
    if (had >= n.max) { play('ui'); UI.showSkills(); return; }
    if (miss.length || !(had ? T.take(id) : T.takePath(id))) { play('deny'); UI.toast(miss.length ? 'Needs 6 points in ' + miss.join(' and ') : 'Needs ' + pts(had ? 1 : T.pathCost(T.path(id)))); UI.showSkills(); return; }
    const big = n.kind === 'cap' || n.kind === 'corner'; play(big ? 'keystone' : n.kind === 'bridge' ? 'tierup' : 'node'); if (big) UI.banner(n.name.toUpperCase(), 1.2);
    UI.showSkills();
  };
  A.atlRefund = el => { const id = el.dataset.id; UI.atlSel = id; UI.atlArm = false; if (T.refund(id)) play('ui'); else { play('deny'); if (T.has(id)) UI.toast('Other nodes depend on ' + T.NODES[id].name); } UI.showSkills(); };
  A.atlRespec = () => { if (!UI.atlArm) { UI.atlArm = true; play('ui'); UI.showSkills(); return; } UI.atlArm = false; const n = T.respec(); play(n ? 'fuse' : 'deny'); if (n) UI.toast('Crossfire reset, ' + pts(n) + ' refunded'); UI.showSkills(); };
  A.atlZoom = el => { const v = UI.atlV, f = +el.dataset.id || 1, k2 = U.clamp(v.k * f, 0.7, 2.6); v.x *= k2 / v.k; v.y *= k2 / v.k; v.k = k2; play('ui'); UI.showSkills(); };
  A.atlCenter = () => { UI.atlV = { x: 0, y: 0, k: FIT }; play('ui'); UI.showSkills(); };

  // ---------------- Skills screen: view switch ----------------
  const baseSkills = UI.showSkills;
  UI.showSkills = () => {
    if (UI.skFocus && UI.skFocus.startsWith('asc:')) UI.skFocus = null;
    baseSkills();
    const fr = q('.sk7'); if (!fr || !fr.insertAdjacentHTML) return;
    const v = UI.skView, head = fr.querySelector('.dhead');
    fr.classList.add('skv-' + v);
    const seg = '<div class="skseg20" role="tablist">' + VIEWS.map(([k, l]) => '<button class="' + (k === v ? 'on' : '') + '" role="tab" aria-selected="' + (k === v) + '" data-act="skView" data-id="' + k + '">' + l +
      (k === 'atlas' ? '<small class="num">' + T.spent() + '</small>' : k === 'cores' && Asc.free() > 0 ? '<i class="adot"></i>' : '') + '</button>').join('') + '</div>';
    if (head) head.insertAdjacentHTML('afterend', seg);
    if (v === 'atlas') { const sg = fr.querySelector('.skseg20'); if (sg) sg.insertAdjacentHTML('afterend', UI.atlasHTML()); bindMap(); }
  };
  A.skView = el => { const k = el.dataset.id; if (UI.skView === k) return; UI.skView = k; UI.atlSel = null; play('navswipe'); UI.showSkills(); };
})(window.LL);

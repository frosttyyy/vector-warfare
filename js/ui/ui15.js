// VECTOR WARFARE v2.0.3 — Skills screen: view switch (Atlas · Foundry · Command · Cores), Foundry Atlas map with
// drag-to-pan, wheel zoom and path planning, Reactor Core tree. Loads after ui14.js.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, I = LL.Icons, A = UI.A, T = LL.T20, Asc = LL.Ascend;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = (n, a) => LL.Audio.play(n, a);
  const $ = id => document.getElementById(id), root = () => $('screens');
  const q = sel => { const r = root(); return r && r.querySelector ? r.querySelector(sel) : null; };
  const VIEWS = [['atlas', 'Atlas'], ['foundry', 'Foundry'], ['command', 'Command'], ['cores', 'Cores']];
  UI.skView = UI.skView || 'atlas';
  const FIT = 0.43; // the whole web in view
  UI.atlV = UI.atlV || { x: 0, y: 0, k: FIT };
  const GLY = { dmg: 'velo', crit: 'b_cal', critMul: 'lethal', rate: 'multi', hull: 'plate', dr: 'h_kin', move: 'vector', dash: 'd_intc', dodge: 'vector', area: 'radius', dur: 'potency', cdr: 'cool',
    blast: 'd_heavy', burn: 'potency', stHit: 'r_amp', boss: 'shred', far: 'b_range', oc: 'lethal', ocd: 'lethal', regen: 'regen', xp: 'magnet', scrap: 'scrap', luck: 'luck', pickup: 'magnet' };
  const KEYGLY = { gun: 'b_myth', ord: 'd_heavy', mob: 'd_intc', arm: 'h_myth', rea: 'r_myth', log: 'salvage' };
  const glyphFor = n => n.kind === 'key' ? KEYGLY[n.sect] : n.kind === 'hub' ? 'ignite' : GLY[Object.keys(n.fx || {})[0]] || 'velo';
  const svgGlyph = (k, x, y, s) => UI.glyph(k).replace('<svg class="ic"', '<svg class="ic" x="' + (x - s / 2).toFixed(1) + '" y="' + (y - s / 2).toFixed(1) + '" width="' + s + '" height="' + s + '" style="width:' + s + 'px;height:' + s + 'px"');

  // ---------------- Atlas map ----------------
  const R_OF = { small: 15, notable: 25, key: 35, hub: 38 };
  const sectCol = n => n.sect ? T.SECT.find(s => s.k === n.sect).col : '#f2b33d';
  // v2.0.6 keyboard: one node is in the tab order (roving), arrow keys walk the links, Enter / Space acts like a click
  const focusId = () => T.NODES[UI.atlFocus] ? UI.atlFocus : 'hub';
  const nodeLabel = (n, on) => n.kind === 'hub' ? n.name + ', start' : n.name + (n.kind === 'small' ? '' : ', ' + (n.kind === 'key' ? 'keystone' : 'notable')) + '. ' + T.desc(n) + '. ' + (on ? 'Taken' : 'Cost ' + n.cost);
  const ARROW = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
  // best linked node in that direction; with no link that way, the nearest node there
  UI.atlStep = (id, dir) => {
    const n = T.NODES[id], [ux, uy] = dir; let best = null, bs = 0;
    const scan = (ids, min) => { for (const o of ids) { if (o === id) continue; const p = T.NODES[o], dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy) || 1, c = (dx * ux + dy * uy) / d; if (c < min) continue; const s = c / d; if (s > bs) { bs = s; best = o; } } };
    scan(n.adj, 0.5); if (!best) scan(Object.keys(T.NODES), 0.7);
    return best;
  };
  function atlasSVG() {
    const hov = UI.atlHov && T.NODES[UI.atlHov], plan = new Set(hov && !T.has(hov.id) ? T.path(hov.id) : []);
    let e = '', n = '', lab = '';
    for (const [a, b] of T.EDGES) {
      const p = T.NODES[a], o = T.NODES[b], ta = T.has(a), tb = T.has(b);
      const cls = ta && tb ? 'lit' : (plan.has(a) || ta) && (plan.has(b) || tb) && (plan.has(a) || plan.has(b)) ? 'plan' : ta || tb ? 'open' : '';
      const es = p.sect && p.sect === o.sect ? p : p.sect && !o.sect ? p : o.sect && !p.sect ? o : null;
      e += '<line class="' + cls + '"' + (es ? ' style="--sc:' + sectCol(es) + '"' : '') + ' x1="' + p.x.toFixed(1) + '" y1="' + p.y.toFixed(1) + '" x2="' + o.x.toFixed(1) + '" y2="' + o.y.toFixed(1) + '"/>';
    }
    for (const x of Object.values(T.NODES)) {
      const r = R_OF[x.kind], on = T.has(x.id), can = !on && T.canTake(x.id), reach = !on && T.reach(x.id), pl = plan.has(x.id);
      const cls = 'an20 k-' + x.kind + (on ? ' on' : '') + (can ? ' can' : reach ? ' reach' : '') + (pl ? ' plan' : '') + (UI.atlSel === x.id ? ' sel' : '');
      const shape = '<polygon class="nd20" points="' + (x.kind === 'small' ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5]).map(i => { const a = x.kind === 'small' ? i * Math.PI / 2 : Math.PI / 6 + i * Math.PI / 3; return (x.x + Math.cos(a) * r).toFixed(1) + ',' + (x.y + Math.sin(a) * r).toFixed(1); }).join(' ') + '"/>'; // v2.6.1: diamonds and hexes, no circles
      n += '<g class="' + cls + '" style="--sc:' + sectCol(x) + '" data-act="atlNode" data-id="' + x.id + '" data-atl="' + x.id + '" tabindex="' + (x.id === focusId() ? 0 : -1) + '" role="button" aria-pressed="' + (on || x.kind === 'hub') + '" aria-label="' + esc(nodeLabel(x, on)) + '">' + shape + (x.kind === 'small' ? '' : svgGlyph(glyphFor(x), x.x, x.y, x.kind === 'notable' ? 28 : 38)) + '</g>';
    }
    for (const s of T.SECT) { const k = Object.values(T.NODES).find(x => x.kind === 'key' && x.sect === s.k); if (k) lab += '<text class="as20" x="' + k.x.toFixed(1) + '" y="' + (k.y + (k.y < 0 ? -54 : 78)).toFixed(1) + '" style="--sc:' + s.col + '">' + esc(s.name) + '</text>'; }
    // v2.6.0: one faint wedge per branch, brighter once it holds nodes
    let wed = ''; for (const s of T.SECT) { const k = Object.values(T.NODES).find(x => x.kind === 'key' && x.sect === s.k); if (!k) continue; const a = Math.atan2(k.y, k.x), R = 372, h = Math.PI / 6 - 0.025, p = d => (Math.cos(a + d) * R).toFixed(1) + ' ' + (Math.sin(a + d) * R).toFixed(1); wed += '<path class="wed26' + (T.inSect(s.k) ? ' has' : '') + '" style="--sc:' + s.col + '" d="M0 0L' + p(-h) + 'A' + R + ' ' + R + ' 0 0 1 ' + p(h) + 'Z"/>'; }
    const v = UI.atlV;
    return '<svg class="atl20svg" viewBox="-500 -400 1000 800" overflow="visible" preserveAspectRatio="xMidYMid meet"><g class="atlcam" transform="translate(' + v.x.toFixed(1) + ' ' + v.y.toFixed(1) + ') scale(' + v.k.toFixed(3) + ')"><g class="ae20">' + e + '</g>' + lab + n + '</g></svg>';
  }
  function atlInsp(id) {
    const n = T.NODES[id];
    if (!n) return '<p class="note">Hover a node to see what it does and what the path costs. Click to take the whole path. Click a taken node to select it, then refund it if nothing depends on it. On a keyboard, tab to the map, move with the arrow keys and press Enter.</p>';
    const on = T.has(n.id), path = on ? [] : T.path(n.id), cost = path.reduce((a, x) => a + T.NODES[x].cost, 0), free = T.free();
    const kind = n.kind === 'key' ? 'KEYSTONE' : n.kind === 'notable' ? 'NOTABLE' : n.kind === 'hub' ? 'START' : 'NODE';
    const sect = n.sect ? T.SECT.find(s => s.k === n.sect).name : 'Atlas';
    const btn = n.kind === 'hub' ? '' : on
      ? '<button class="btn small" data-act="atlRefund" data-id="' + n.id + '"' + (T.canRefund(n.id) ? '' : ' disabled') + '>' + (T.canRefund(n.id) ? 'Refund · +' + n.cost + ' pt' + (n.cost > 1 ? 's' : '') : 'Other nodes depend on it') + '</button>'
      : '<button class="btn small' + (cost <= free ? ' primary' : '') + '" data-act="atlNode" data-id="' + n.id + '"' + (cost <= free ? '' : ' disabled') + '>' + (cost <= free ? 'Take path · ' + cost + ' pt' + (cost > 1 ? 's' : '') : 'Needs ' + cost + ' free points') + '</button>';
    return '<div class="sinsp ai20" style="--sc:' + sectCol(n) + '"><div class="sih"><span class="sn-ic">' + UI.glyph(glyphFor(n)) + '</span><div><b>' + esc(n.name) + '</b><span class="stier" style="--tc:' + sectCol(n) + '">' + kind + ' · ' + esc(sect.toUpperCase()) + '</span></div></div>' +
      '<p>' + esc(n.kind === 'hub' ? n.desc : T.desc(n)) + '.</p>' +
      (n.kind === 'hub' ? '' : '<div class="sirow"><span>Cost</span><b class="num">' + n.cost + ' pt' + (n.cost > 1 ? 's' : '') + '</b></div>') +
      (!on && path.length > 1 ? '<div class="sirow"><span>Path</span><b class="num">' + path.length + ' nodes · ' + cost + ' pts</b></div>' : '') + btn + '</div>';
  }
  function atlTotals() {
    const o = {}; for (const id of Object.keys(T.d().n)) { const n = T.NODES[id]; if (n) for (const k in n.fx) o[k] = (o[k] || 0) + n.fx[k]; }
    const keys = Object.keys(o).filter(k => o[k]);
    const flags = Object.keys(T.d().n).map(id => T.NODES[id]).filter(n => n && (n.kind === 'key' || n.flag)).map(n => '<span class="at20 key">' + esc(n.name) + '</span>');
    return keys.length || flags.length ? flags.join('') + keys.map(k => '<span class="at20">' + esc(T.fxText({ [k]: o[k] })) + '</span>').join('') : '<span class="at20 off">Nothing taken yet</span>';
  }
  // v2.6.0: the six branches with their keystone and the nodes held; a click selects the keystone
  const branches = () => '<div class="abh26"><label class="cap">Foundry Atlas</label><b class="num">' + T.spent() + ' spent, ' + T.free() + ' free</b></div>' + T.SECT.map(s => { const k = Object.values(T.NODES).find(x => x.kind === 'key' && x.sect === s.k); return '<button class="ab26" style="--sc:' + s.col + '" data-act="atlSee" data-id="' + k.id + '">' + UI.glyph(glyphFor(k)) + '<span><b>' + esc(s.name) + '</b><small title="Keystone">' + esc(k.name) + '</small></span><em class="num">' + T.inSect(s.k) + '</em></button>'; }).join('');
  UI.A.atlSee = el => { UI.atlSel = el.dataset.id; LL.Audio.play('ui'); UI.showSkills ? UI.showSkills() : UI.A.skills(); };
  UI.atlasHTML = () =>  '<div class="atlw20"><div class="atbr26">' + branches() + '</div><div class="atlmap20" id="atlmap"><div class="atlbar20"><button class="btn small" data-act="atlZoom" data-id="1.25" aria-label="Zoom in">+</button><button class="btn small" data-act="atlZoom" data-id="0.8" aria-label="Zoom out">−</button><button class="btn small" data-act="atlCenter">Center</button></div>' + atlasSVG() + '</div>' +
    '<aside class="sk7side atlside20"><div class="row spread"><label class="cap">Foundry Atlas</label><small class="num note">' + T.count() + ' / ' + (Object.keys(T.NODES).length - 1) + ' nodes</small></div><div id="atinsp">' + atlInsp(UI.atlSel || UI.atlHov) + '</div>' +
    '<label class="cap" style="margin-top:12px">Atlas totals</label><div class="att20">' + atlTotals() + '</div>' +
    '<button class="btn small danger" data-act="atlRespec"' + (T.count() ? '' : ' disabled') + ' style="margin-top:12px">' + (UI.atlArm ? 'Confirm: refund ' + T.spent() + ' points' : 'Reset Atlas') + '</button></aside></div>';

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
    const unit = () => { const r = svg.getBoundingClientRect(); return Math.max(1000 / Math.max(1, r.width), 800 / Math.max(1, r.height)); };
    m.addEventListener('pointerdown', e => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, moved: false, m, apply, unit }; });
    m.addEventListener('wheel', e => {
      e.preventDefault();
      const r = svg.getBoundingClientRect(), u = unit(), px = (e.clientX - r.left - r.width / 2) * u, py = (e.clientY - r.top - r.height / 2) * u;
      const k2 = U.clamp(v.k * (e.deltaY < 0 ? 1.12 : 0.89), 0.35, 1.8), f = k2 / v.k;
      v.x = px - (px - v.x) * f; v.y = py - (py - v.y) * f; v.k = k2; apply();
    }, { passive: false });
    const preview = (id, force) => { // inspector + path preview without a full re-render
      UI.atlHov = id;
      const box = $('atinsp'); if (box && (force || !UI.atlSel)) box.innerHTML = atlInsp(id);
      const plan = new Set(T.has(id) ? [] : T.path(id));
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
        v.x += U.clamp(sx, -420, 420) - sx; v.y += U.clamp(sy, -330, 330) - sy; apply();
        el.focus({ preventScroll: true });
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); UI.atlDragT = 0;
        g.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        const nm = $('atlmap'), el = nm && nm.querySelector('[data-atl="' + focusId() + '"]'); if (el && el !== g) el.focus({ preventScroll: true }); // the click re-rendered the map
      }
    });
    m.addEventListener('mouseleave', () => { UI.atlHov = null; for (const el of m.querySelectorAll('.an20.plan')) el.classList.remove('plan'); const box = $('atinsp'); if (box && !UI.atlSel) box.innerHTML = atlInsp(null); });
  }
  const dragged = () => UI.atlDragT && performance.now() - UI.atlDragT < 120;
  A.atlNode = el => {
    if (dragged()) return;
    const id = el.dataset.id, n = T.NODES[id]; if (!n || id === 'hub') return;
    if (T.has(id)) { UI.atlSel = UI.atlSel === id ? null : id; play('ui'); UI.showSkills(); return; }
    const path = T.path(id), cost = path.reduce((a, x) => a + T.NODES[x].cost, 0);
    if (!path.length || cost > T.free()) { play('deny'); UI.toast(path.length ? 'Needs ' + cost + ' free points for this path' : 'No path to this node'); return; }
    for (const x of path) T.take(x);
    UI.atlSel = null; UI.atlArm = false;
    play(n.kind === 'key' ? 'keystone' : n.kind === 'notable' ? 'tierup' : 'node');
    if (n.kind === 'key') UI.banner('KEYSTONE · ' + n.name.toUpperCase(), 1.2);
    UI.showSkills();
  };
  A.atlRefund = el => { if (T.refund(el.dataset.id)) { play('ui'); UI.atlSel = null; } else play('deny'); UI.showSkills(); };
  A.atlRespec = () => { if (!UI.atlArm) { UI.atlArm = true; play('ui'); UI.showSkills(); return; } UI.atlArm = false; const n = T.respec(); play(n ? 'fuse' : 'deny'); if (n) UI.toast('Atlas reset · ' + n + ' nodes refunded'); UI.showSkills(); };
  A.atlZoom = el => { const v = UI.atlV, f = +el.dataset.id || 1, k2 = U.clamp(v.k * f, 0.35, 1.8); v.x *= k2 / v.k; v.y *= k2 / v.k; v.k = k2; play('ui'); UI.showSkills(); };
  A.atlCenter = () => { UI.atlV = { x: 0, y: 0, k: FIT }; play('ui'); UI.showSkills(); };

  // ---------------- Reactor Core tree ----------------
  const CGLY = { c_amp: 'amp', c_hull: 'a_hull', c_salv: 'a_scrap', c_crit: 'a_crit', c_boss: 'a_boss', c_dodge: 'vector', c_regen: 'regen', c_relic: 'relic', c_start: 'start', c_k_over: 'apex', c_k_bast: 'salvage', c_k_harv: 'a_luck', c_mast: 'a_core' };
  const cTier = k => { const n = Asc.NODES[k]; return n.key ? 'mythic' : k === 'c_mast' ? 'legendary' : n.row === 0 ? 'legendary' : 'rare'; };
  const CPOS = k => { const n = Asc.NODES[k]; return [((n.col + 0.5) / 3) * 100, 14 + n.row * 118]; };
  const pips = (r, max) => max > 10 ? '<span class="sn-pips num">' + r + '/' + max + '</span>' : '<span class="sn-pips">' + Array.from({ length: max }, (_, i) => '<i class="' + (i < r ? 'on' : '') + '"></i>').join('') + '</span>';
  function coreInsp(k) {
    const n = Asc.NODES[k]; if (!n) return '<p class="note">Hover a node to inspect it. Click to invest a Core.</p>';
    const r = Asc.rank(k), mx = r >= n.max, open = Asc.reqMet(k), can = Asc.canBuy(k), c = Asc.cost(k);
    const why = mx ? 'Maxed' : !open ? 'Locked' : can ? 'Invest · ' + c + ' Core' + (c > 1 ? 's' : '') : 'Needs ' + c + ' free Core' + (c > 1 ? 's' : '');
    const t = LL.TREE_TIERS[cTier(k)];
    return '<div class="sinsp asc t-' + cTier(k) + '"><div class="sih"><span class="sn-ic">' + UI.glyph(CGLY[k]) + '</span><div><b>' + esc(n.name) + '</b><span class="stier" style="--tc:' + t.col + '">' + (n.key ? 'CAPSTONE · PICK ONE' : t.name.toUpperCase()) + ' · ' + n.max + ' RANK' + (n.max > 1 ? 'S' : '') + '</span></div><span class="srank num">' + r + '/' + n.max + '</span></div>' +
      '<p>' + esc(n.desc) + '.</p><div class="sirow"><span>Cost</span><b class="num">' + c + ' Core' + (c > 1 ? 's' : '') + ' per rank</b></div>' + (Asc.reqText(k) ? '<div class="sirow"><span>Needs</span><b>' + esc(Asc.reqText(k)) + '</b></div>' : '') +
      '<button class="btn small' + (can ? ' primary' : '') + '" data-act="ascNode" data-id="' + k + '"' + (can ? '' : ' disabled') + '>' + esc(why) + '</button></div>';
  }
  UI.ascDash = () => {
    const un = Asc.unlocked(), y = Asc.yieldCores(), d = Asc.data(), sv = S(), stat = UI.h4.stat, H = 14 + 3 * 118 + 98 + 14;
    const prog = Math.max(Math.min(1, (sv.progress.dungeon.best || 0) / 3), Math.min(1, sv.account.level / 15));
    let links = '';
    for (const [k, n] of Object.entries(Asc.NODES)) {
      const ps = n.req === 'cap' ? Object.keys(Asc.NODES).filter(x => Asc.NODES[x].excl === 'cap') : n.req ? [n.req] : n.excl === 'cap' ? T.CORE_T2.filter(x => Math.abs(Asc.NODES[x].col - n.col) < 0.3) : [];
      const [x2, y2] = CPOS(k);
      for (const p of ps) { const [x1, y1] = CPOS(p), lit = Asc.rank(p) > 0 && Asc.rank(k) > 0, op = Asc.rank(p) > 0; links += '<path class="' + (lit ? 'lit my' : op ? 'open' : '') + '" d="M' + (x1 * 10).toFixed(1) + ' ' + (y1 + 98) + 'V' + (y2 - 12) + 'H' + (x2 * 10).toFixed(1) + 'V' + y2 + '"/>'; }
    }
    const tiles = Object.keys(Asc.NODES).map(k => {
      const n = Asc.NODES[k], r = Asc.rank(k), mx = r >= n.max, open = Asc.reqMet(k), can = Asc.canBuy(k), [x, yy] = CPOS(k);
      return '<button class="snode7 asc t-' + cTier(k) + (n.key ? ' key' : '') + (mx ? ' max' : r ? ' part' : '') + (open ? '' : ' lock') + (can ? ' can' : '') + (UI.coreSel === k ? ' sel' : '') + '" style="left:' + x + '%;top:' + yy + 'px" data-act="ascNode" data-id="' + k + '" data-core="' + k + '"' + (can ? '' : ' aria-disabled="true"') + '>' +
        '<span class="sn-ic">' + UI.glyph(CGLY[k]) + '</span>' + pips(r, n.max) + '<b class="sn-name">' + esc(n.name) + '</b></button>';
    }).join('');
    const note = sv.grants.v20coresNote ? '<div class="tnote"><b>Core tree rebuilt.</b> Every Core you had invested was refunded. Spend them on the new Reactor Core tree.<button class="btn small" data-act="coreNoteOk">Got it</button></div>' : '';
    return '<section class="ascdash asc17 core20"><div class="asch"><span class="ascore">' + UI.glyph('core') + '</span><div><h3>Reactor Core</h3><small>' + (un ? 'Core Ascension resets Account Level, Scrap, the Foundry tree and the Atlas for Cores. Crates, Keys, Designs, progress, locked items and Legendary or Mythic gear are kept.' : 'Unlocks after clearing Dungeon Depth III or reaching Account Lv.15.') + '</small></div>' +
      '<div class="ascstats">' + stat('Free Cores', Asc.free(), 'my') + stat('Total', d.cores) + stat('Ascensions', d.count) + stat('Yield', '+' + y, y ? 'ok' : '') + '</div></div>' + note +
      (un ? '' : '<div class="ascprog"><label class="cap">Unlock progress</label><div class="mtr my"><i style="width:' + Math.round(prog * 100) + '%"></i></div><small class="note">Depth ' + (sv.progress.dungeon.best || 0) + ' / III · Account Lv.' + sv.account.level + ' / 15</small></div>') +
      '<div class="sk7body"><div class="tscroll"><div class="ttree7 atree7" style="height:' + H + 'px"><svg class="tlinks" viewBox="0 0 1000 ' + H + '" preserveAspectRatio="none" aria-hidden="true">' + links + '</svg>' + tiles + '</div></div>' +
      '<aside class="sk7side"><label class="cap">Core Inspector</label><div id="coreinsp">' + coreInsp(UI.coreSel) + '</div></aside></div>' +
      '<div class="ascfoot"><small class="note">1 Core per 5 account levels when you ascend. Reset Cores refunds every Core for free. Only one capstone can be active.</small><button class="btn small" data-act="ascRespec"' + (Asc.spent() ? '' : ' disabled') + '>Reset Cores</button><button class="btn danger" data-act="ascend"' + (un && y > 0 ? '' : ' disabled') + '>' + (UI.ascArm ? 'Confirm Ascension · +' + y + ' Cores' : 'Ascend · +' + y + ' Cores') + '</button></div></section>';
  };
  A.ascNode = el => { const k = el.dataset.id; UI.coreSel = k; UI.skFocus = null; if (Asc.buy(k)) play(Asc.NODES[k].key ? 'keystone' : 'perk'); else play('deny'); UI.showSkills(); };
  A.coreNoteOk = () => { S().grants.v20coresNote = false; LL.Save.save(); play('ui'); UI.showSkills(); };
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('mouseover', e => {
    const el = e.target && e.target.closest && e.target.closest('[data-core]'); if (!el || UI.tab !== 'skills') return;
    const box = $('coreinsp'); if (box && UI.coreHov !== el.dataset.core) { UI.coreHov = el.dataset.core; box.innerHTML = coreInsp(el.dataset.core); }
  });

  // ---------------- Skills screen: view switch ----------------
  const baseSkills = UI.showSkills;
  UI.showSkills = () => {
    if (UI.skFocus && UI.skFocus.startsWith('asc:')) UI.skFocus = null;
    baseSkills();
    const fr = q('.sk7'); if (!fr || !fr.insertAdjacentHTML) return;
    const v = UI.skView, head = fr.querySelector('.dhead');
    fr.classList.add('skv-' + v);
    const seg = '<div class="skseg20" role="tablist">' + VIEWS.map(([k, l]) => '<button class="' + (k === v ? 'on' : '') + '" role="tab" aria-selected="' + (k === v) + '" data-act="skView" data-id="' + k + '">' + l +
      (k === 'atlas' ? '<small class="num">' + T.count() + '</small>' : k === 'cores' && Asc.free() > 0 ? '<i class="adot"></i>' : '') + '</button>').join('') + '</div>';
    if (head) head.insertAdjacentHTML('afterend', seg);
    if (v === 'atlas') { const sg = fr.querySelector('.skseg20'); if (sg) sg.insertAdjacentHTML('afterend', UI.atlasHTML()); bindMap(); }
  };
  A.skView = el => { const k = el.dataset.id; if (UI.skView === k) return; UI.skView = k; UI.atlSel = null; play('navswipe'); UI.showSkills(); };
})(window.LL);

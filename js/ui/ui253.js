// VECTOR WARFARE v2.5.3 — screens that fit. Loads after icons251.js (last UI file).
// Every menu and sheet is laid out for a 1600x900 view (draw.js scales the whole UI to the window), so screens do not scroll:
//   1. arrange()  splits a tall screen into named tabs, or moves blocks into the space beside them
//      the Armory's item grid is the exception, it scrolls (inv())
//   2. flow()     turns a list that is still too long into pages; the wheel, Page Up / Page Down and the arrows turn them
//   3. squeeze    a small leftover is scaled away; only below 74 percent (a very large UI scale) does the screen scroll again
// It runs on a MutationObserver over #screens, before the frame is painted, so screens keep rendering with plain innerHTML.
(function (LL) {
  const UI = LL.UI, A = UI.A, G = LL.G, T20 = LL.T20;
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined' || !document.getElementById('screens') || !document.getElementById('screens').querySelectorAll) return;
  const root = document.getElementById('screens'), q = (s, e) => (e || root).querySelector(s), qa = (s, e) => [...(e || root).querySelectorAll(s)];
  const play = n => LL.Audio.play(n), rc = e => e.getBoundingClientRect(), shown = e => !e.hidden && e.offsetParent !== null;
  const mk = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
  const TAB = UI.tab253 = {}, PG = UI.page253 = {};

  // ---------------- 1. named tabs inside a screen ----------------
  // groups: [[id, label, [elements]]]. The bar goes into `host`; the choice is remembered per key
  const split = (key, host, where, groups) => {
    groups = groups.map(g => [g[0], g[1], g[2].filter(Boolean)]).filter(g => g[2].length); if (groups.length < 2) return;
    const cur = groups.some(g => g[0] === TAB[key]) ? TAB[key] : groups[0][0];
    const bar = mk('div', 'sub253', groups.map(g => '<button class="' + (g[0] === cur ? 'on' : '') + '" role="tab" aria-selected="' + (g[0] === cur) + '" data-act="tab253" data-key="' + key + '" data-id="' + g[0] + '">' + g[1] + '</button>').join('')); bar.setAttribute('role', 'tablist');
    host.insertAdjacentElement(where, bar); for (const g of groups) for (const e of g[2]) { e.classList.add('g253'); e.dataset.g = g[0]; e.classList.toggle('off253', g[0] !== cur); }
  };
  A.tab253 = el => {
    const { key, id } = el.dataset; if (TAB[key] === id) return; TAB[key] = id; play('navswipe'); const f = el.closest('.frame');
    for (const b of el.parentElement.children) { b.classList.toggle('on', b === el); b.setAttribute('aria-selected', b === el); }
    for (const e of qa('.g253', f)) e.classList.toggle('off253', e.dataset.g !== id); fit();
  };
  const label = (e, s) => { const c = e && e.querySelector('.cap'); return c ? c.firstChild.textContent.trim() || s : s; };

  // Command Ranks and the Codex status cards each get their own glyph instead of a plain label or one shared clock
  const CMDI = { fire: 'cal_dmg', cadence: 'cal_rate', lethal: 'cal_crit', bulwark: 'cal_armor', mobility: 'cal_move', fortune: 'hud_scrap' };
  const STATI = { Gravitized: 'S:singularity', Ruptured: 'G:shred', Corroded: 'S:tp_cluster', Bleeding: 'S:cal_regen', Shocked: 'G:r_amp', Scorched: 'G:ignite', Burning: 'G:ignite', Chilled: 'G:cool', 'Chilled / Frozen': 'S:tp_cryo', Frozen: 'S:tp_cryo', Stunned: 'S:hud_power', Staggered: 'G:d_heavy', Concussed: 'S:cal_range', Frostburn: 'G:cool', Shredded: 'G:shred', Jammed: 'S:cal_cdr', Unmade: 'S:singularity', 'Lost in Time': 'S:escapement', Severed: 'G:b_exec' };
  const statIcon = n => { const v = STATI[n]; return !v ? null : v[0] === 'S' ? LL.Icons.svg(v.slice(2)) : UI.glyph(v.slice(2)); };

  function arrange(scr, f) {
    if (f.dataset.a253) return; f.dataset.a253 = 1; const is = c => f.classList.contains(c);
    if (scr.classList.contains('docked')) for (const b of qa('.frame>.row>.btn', scr)) if (b.parentElement.children.length === 1 && b.textContent.trim() === 'Back') b.parentElement.classList.add('off253'); // the dock is the way back; Esc and the controller still use the button
    if (is('dep3')) { // Deploy: Mission (mode, difficulty, sector) and Operator; the readout and Launch stay beside both
      const main = q('.dmain', f), side = q('.dside', f), head = q('.dhead', f), kids = main ? [...main.children] : []; if (!main || !side || !head) return;
      const cut = kids.findIndex(e => e.matches('.cap') && kids.indexOf(e) > 0 && !e.classList.contains('big20')), mis = cut < 0 ? kids : kids.slice(0, cut), sec = cut < 0 ? [] : kids.slice(cut);
      const modes = q('.dmodes', f), goal = q('.goal21', f), wk = q('.wk24', f), ops = q('.dops', f), ocap = ops && ops.previousElementSibling; if (modes) main.prepend(modes); if (goal) side.prepend(goal); for (const e of [ocap, ops, wk]) if (e) main.append(e);
      for (const c of qa('.dcard', side)) { const n = qa('.note', c).find(x => /^Projection/.test(x.textContent)); if (n) { c.title = n.textContent; n.remove(); } }
      if (ocap) ocap.remove();
      if (modes) for (const b of modes.children) { const d = q('small', b); if (d) b.title = d.textContent; } // the explanation is one hover away, so the row stays quiet
      if (wk && modes) { // the Weekly Operation is one more way to play: its card opens the briefing on the Record screen
        const n = q('.wkh24 b', wk), e = qa('.susn24 b', wk).pop(), c = mk('button', 'dmode wk254', '<span class="dmic">' + (q('.dmode .dmic', f) ? LL.Icons.svg('raid') : '') + '</span><span class="dmt"><b>Weekly Operation</b><em>' + (e ? 'Ends in ' + e.textContent : '') + '</em></span>');
        c.dataset.act = 'recTab'; c.dataset.id = 'weekly'; c.title = (n ? n.textContent + '. ' : '') + 'A fixed sector and modifiers with your own best score. Opens the briefing.'; modes.append(c);
      }
      const grid = sec.find(e => e.matches('.dsectors')); let line = null;
      if (grid) { // ten small plates; the line below them describes the one under the pointer, else the chosen one
        const mega = q('.dsx19', grid); if (mega) { const m = q('.mega19', grid); const d = m && q('.dsbody>small', m); if (d) d.textContent += ' ' + qa('li', mega).map(l => q('b', l).textContent + ': ' + q('span', l).textContent).join(' '); mega.remove(); }
        line = mk('div', 'dsl254'); const cards = qa('.dsect', grid), tell = c => { const t = (s, k) => { const x = q(s, c); return x ? (k || '') + x.textContent.trim() : ''; }, st = qa('.dsk span', c).map(x => x.innerHTML).join('<i></i>'); line.innerHTML = '<b>' + t('.dshead b') + '</b><span>' + (t('.lockmsg') || t('.dsbody>small')) + '</span><em>' + st + '</em>'; };
        const base = () => { const c = cards.find(x => x.classList.contains('on')) || cards[0]; if (c) tell(c); }; for (const c of cards) { c.addEventListener('mouseenter', () => tell(c)); c.addEventListener('focus', () => tell(c)); } grid.addEventListener('mouseleave', base); base(); grid.after(line);
      }
      const dc = mis.find(e => e.matches('.cap')) || mis[0]; if (grid && dc) for (const e of [sec[0], grid, line]) if (e) dc.before(e); // mode, sector, difficulty, then the extras
      for (const c of qa('.ddiff', main)) { const s = qa('.ddk span', c); if (s[2]) { c.title += ' ' + s[2].textContent.replace('Cmdr DR', 'Commander damage reduction '); s[2].remove(); } }
      for (const c of qa('.rtier', main)) { c.title = qa('.ddk span', c).map(x => x.textContent.replace(/^(Best|Enrage|Loot)/, '$1 ')).join(', '); const k = q('.ddk', c); if (k) k.remove(); }
      const ph = q('.dpanel .dph', main), pn = ph && q('small', ph); if (pn) { ph.title = pn.textContent; pn.remove(); }
      if (modes) main.prepend(modes);
      split('dep', q('h2', head), 'afterend', [['mission', 'Mission', [modes, ...mis, ...sec, line]], ['op', 'Operator', [ops]]]);
      if (ops) { // operators: a row of badges, one dossier below
        const cards = qa('.dop', ops), on = Math.max(0, cards.findIndex(c => c.classList.contains('on'))), box = mk('div', 'opd253');
        cards.forEach((c, i) => { const d = mk('div', 'ops253'); d.append(mk('h3', '', q('.doph b, .doph h3', c) ? q('.doph b, .doph h3', c).innerHTML : ''), ...qa('.perk', c)); d.hidden = i !== on; box.append(d); const see = () => { [...box.children].forEach((x, j) => { x.hidden = j !== i; }); cards.forEach((x, j) => x.classList.toggle('see', j === i)); }; c.addEventListener('mouseenter', see); c.addEventListener('focusin', see); });
        ops.addEventListener('mouseleave', () => { [...box.children].forEach((x, j) => { x.hidden = j !== on; }); cards.forEach(x => x.classList.remove('see')); }); ops.append(box);
      }
    } else if (is('armory')) {
      const doll = q('.a3-l>.paperdoll', f), sec2 = q('.a3-l>.x18row', f); if (doll && sec2) doll.after(sec2);
      const b = q('.bld19', f); if (b) { const sum = q('.bsum19', b); const m = q('.mast25', b), cols = q('.bcols19', b), chips = q('.opchips19', b); if (m && cols) cols.prepend(m); if (chips && cols) cols.prepend(chips); split('build', sum || b, sum ? 'afterend' : 'afterbegin', [['class', 'Class', [chips, m, q('.spec19', b)]], ['gear', 'Artifacts and slots', [q('.art19', b), q('.side19', b)]]]); const sy = q('.syn19', b), bar = q('.sub253', b); if (sy && bar) { const w = sy.parentElement; w.classList.add('syn254'); bar.append(w); } for (const n of qa('.spec19>.note,.mtt25>.note', b)) { n.parentElement.title = n.textContent; n.remove(); } }
      const st = q('.stab', f), cg = q('.cmdgrid', f); if (st && cg) { const cap = cg.previousElementSibling; st.classList.add('one253'); split('sets', q('.atabs', f), 'afterend', [['tac', 'Tactical Sets', [st.children[0]]], ['uq', 'Uniques and Command Sets', [cap && cap.matches('.cap') ? cap : null, cg, st.children[1]]]]); }
    } else if (is('sk7')) {
      const h = q('.dhead h2', f), seg = q('.skseg20', f), side = q('.sk7body .sk7side', f), lg = q('.tlegend', f), logs = q('.tlogs7', f); if (h && seg) h.after(seg);
      for (const c of qa('.cmd18', f)) if (!q('.ci253', c)) c.prepend(mk('span', 'ci253', LL.Icons.svg(CMDI[c.dataset.id] || 'cal_dmg')));
      if (side && logs) { const cap = logs.previousElementSibling; side.append(cap, logs); if (lg) side.append(lg); }
    } else if (is('codex3')) {
      for (const c of qa('.ccard .cch', f)) { const b = q('b', c), i = q('.ccic', c), g = b && i && statIcon(b.textContent.trim()); if (g) i.innerHTML = g; }
      for (const c of qa('.st20', f)) { const i = q('.stdot20', c), g = statIcon(q('b', c).textContent.trim()); if (i && g) { i.style.color = i.style.backgroundColor; i.innerHTML = g; } }
    } else if (is('rec21')) { /* milestones run on over pages, see FLOW */ }
  }

  // ---------------- 2. pages ----------------
  const isGrid = e => /grid|flex/.test(getComputedStyle(e).display) && e.children.length > 1, CAP = '.cap,.cxsec,h3,.sthead0';
  const FLOW = [ // [list, column it stands in (space below the list is kept free), children that stay on every page]
    ['.cxbody', null, '.sort20'], ['.a3-l'], ['.a3-m'], ['.tpclist', '.tpl'], ['.tpgrid', '.tpr'], ['.tpm:not(.t31)'], ['.ftab>.fcol:first-child', null, '.fview'], ['.ftab>.fcol.side'], ['.scards', '.one253>div'], ['.ucards', '.one253>div'], ['.art19 .agrid19'],
    ['.mlg21'], ['.lgrid'], ['.dsectors'], ['.wcards0'], ['.spanels'], ['.hist21'], ['.rgr21'], ['.ddlist'], ['.srows'], ['.cbanners']
  ];
  const last = e => { const k = [...e.children].filter(x => shown(x) && getComputedStyle(x).position !== 'absolute'); return k.length ? k[k.length - 1] : null; };
  function flow(list, col, pin, key, lim, z) {
    const R = rc(list); if (!R.height) return false;
    const tail = col && col !== list && last(col) ? Math.max(0, rc(last(col)).bottom - R.bottom) : 0, box = list.closest('.cap26'), end = Math.min(lim - tail, box ? rc(box).bottom - parseFloat(getComputedStyle(box).paddingBottom) * z : 1e9); if (R.bottom <= end + 2) return false;
    const it = []; const put = (el, host) => { const r = rc(el); if (r.height) it.push({ el, host, top: r.top, bottom: r.bottom, cap: !host && el.matches(CAP) || el.matches('.mlh21') }); };
    if (isGrid(list) && getComputedStyle(list).flexDirection !== 'column' || list.matches('.grid,.tpclist,.lgrid,.dsectors')) for (const c of list.children) put(c, null);
    else for (const c of list.children) {
      if (!shown(c) || pin && c.matches(pin)) continue; const tb = c.tagName === 'TABLE' ? [...c.rows].slice(1) : null;
      if (tb && tb.length > 3) tb.forEach(r => put(r, c)); else if ((c.matches('.slist') || !c.matches('.row,.settrk,.sscard,.fmatrix') && getComputedStyle(c).display === 'grid') && c.children.length > 1 && rc(c.lastElementChild).top > rc(c.firstElementChild).bottom - 2) for (const g of c.children) put(g, c); else put(c, null);
    }
    const rows = []; for (const i of it) { const r = rows[rows.length - 1]; if (r && r.host === i.host && i.top < r.bottom - 2) { r.els.push(i.el); r.bottom = Math.max(r.bottom, i.bottom); } else rows.push({ els: [i.el], host: i.host, top: i.top, bottom: i.bottom, cap: i.cap }); }
    if (rows.length < 2) return false;
    if (list.matches('.a3,.fcol') && rows[rows.length - 1].bottom <= end - 10 * z) return false; // the column is only as tall as its neighbour, its own content fits
    const room = end - rows[0].top - (list.matches('.a3,.fcol') ? 56 : 46) * z, pages = []; let cur = [], start = rows[0].top;
    for (const r of rows) { if (cur.some(x => !x.cap) && r.bottom - start > room) { const keep = []; while (cur.length > 1 && cur[cur.length - 1].cap) keep.unshift(cur.pop()); pages.push(cur); cur = keep; start = (keep[0] || r).top; } cur.push(r); } pages.push(cur); if (pages.length < 2) return false;
    const p = PG[key] = Math.min(PG[key] || 0, pages.length - 1), on = new Set(pages[p].flatMap(r => r.els)), hosts = new Set(pages[p].map(r => r.host));
    for (const r of rows) { for (const e of r.els) e.classList.toggle('pg253', !on.has(e)); if (r.host) r.host.classList.toggle('pg253', !hosts.has(r.host)); }
    const own = list.matches('.a3,.fcol'); // a whole column keeps the bar at its own foot
    list.style.minHeight = Math.max(0, (end - R.top - (own ? 0 : 46 * z)) / z) + 'px'; list.dataset.p253 = key;
    const bar = mk('div', 'pgr253', '<button aria-label="Previous page"' + (p ? '' : ' disabled') + ' data-act="page253" data-k="' + key + '" data-id="-1"><svg viewBox="0 0 12 12"><path d="M8 1.500 3.500 6 8 10.500"/></svg></button>' + (pages.length < 10 ? '<span class="pd253">' + pages.map((_, i) => '<i class="' + (i === p ? 'on' : '') + '"></i>').join('') + '</span>' : '') + '<b class="num">' + (p + 1) + ' / ' + pages.length + '</b><button aria-label="Next page"' + (p < pages.length - 1 ? '' : ' disabled') + ' data-act="page253" data-k="' + key + '" data-id="1"><svg viewBox="0 0 12 12"><path d="M4 1.500 8.500 6 4 10.500"/></svg></button>');
    bar.dataset.n = pages.length; if (own) bar.classList.add('own'); list.insertAdjacentElement(own ? 'beforeend' : 'afterend', bar); return true;
  }
  const turn = (key, d) => { const b = qa('.pgr253').find(x => q('[data-k]', x).dataset.k === key); if (!b) return; const n = (PG[key] || 0) + d; if (n < 0 || n >= +b.dataset.n) return; PG[key] = n; play('ui'); fit(); const nb = q('[data-k="' + key + '"][data-id="' + d + '"]'); if (nb && document.activeElement === document.body) nb.focus({ preventScroll: true }); };
  A.page253 = el => turn(el.dataset.k, +el.dataset.id);
  let wheelT = 0;
  root.addEventListener('wheel', e => { const t = e.target; if (!t.closest || t.closest('#atlmap,.xs-list,.xsl,.arm20 .a3-r')) return; const all = qa('[data-p253]'), l = t.closest('[data-p253]') || (all.length === 1 ? all[0] : all.find(x => x.parentElement.contains(t))); if (!l) return; const now = performance.now(); if (now - wheelT < 140 || Math.abs(e.deltaY) < 4) return; wheelT = now; turn(l.dataset.p253, e.deltaY > 0 ? 1 : -1); }, { passive: true });
  document.addEventListener('keydown', e => { const d = e.key === 'PageDown' ? 1 : e.key === 'PageUp' ? -1 : 0; if (!d || /INPUT|TEXTAREA/.test((e.target || {}).tagName) || e.target.closest && e.target.closest('.arm20 .a3-r')) return; const l = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-p253]') || q('[data-p253]'); if (l) { e.preventDefault(); turn(l.dataset.p253, d); } });

  // the two trees use the height that is there: rows move closer, links stretch with them
  function tree(t, end, z) {
    const h = t.dataset.h || (t.dataset.h = parseFloat(t.style.height)), room = (end - rc(t).top) / z, k = Math.min(1, Math.max(0.5, room / h)); t.style.height = h * k + 'px'; t.classList.toggle('tight253', k < 0.95);
    for (const n of qa('.snode7', t)) { if (!n.dataset.t) n.dataset.t = parseFloat(n.style.top); n.style.top = n.dataset.t * k + 'px'; }
  }

  // the inventory is the one list that scrolls: its items only, down to the foot of the column. The place is kept across renders
  let invTop = 0, invKey = '';
  function inv(f, lim, z) {
    const g = q('.arm20 .a3-r .grid', f); if (!g || !shown(g)) return; const col = g.closest('.a3'), cs = getComputedStyle(col), pad = (parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth)) * z, key = qa('.a3-r .chipb.on', f).map(e => e.dataset.id || e.textContent).join() + (q('.a3-r input', f) || {}).value;
    if (key !== invKey) { invKey = key; invTop = 0; } g.classList.add('inv30'); g.style.height = Math.max(160, (lim - pad - rc(g).top) / z) + 'px'; g.scrollTop = invTop; g.onscroll = () => { invTop = g.scrollTop; };
  }

  // ---------------- 3. fit ----------------
  let obs = null, busy = false;
  function fit() {
    const scr = root.firstElementChild, f = scr && scr.classList.contains('screen') && q('.frame', scr); if (!f || busy) return; busy = true;
    try {
      scr.style.overflowY = 'hidden'; // a scroll bar during the measuring would make the page narrower and change the number of columns
      f.style.zoom = f.style.maxWidth = f.style.width = f.style.minHeight = ''; for (const b of qa('.pgr253')) b.remove(); for (const e of qa('.pg253')) e.classList.remove('pg253'); for (const e of qa('[data-p253]')) { delete e.dataset.p253; e.style.minHeight = ''; } for (const e of qa('.inv30')) e.style.height = '160px';
      const first = !f.dataset.a253; arrange(scr, f); if (first && UI.arr26) UI.arr26(scr, f); scr.classList.add('fit253'); const anim = scr.getAnimations ? [scr, f].flatMap(e => e.getAnimations()) : [], z = parseFloat(getComputedStyle(root).zoom) || 1; for (const a of anim) try { a.finish(); } catch (e) { /* endless */ }
      const cs = getComputedStyle(scr), fs = getComputedStyle(f), S = rc(scr); scr.scrollTop = 0;
      const pad = (parseFloat(fs.paddingBottom) + parseFloat(fs.borderBottomWidth)) * z, free = () => { const F = rc(f); return S.bottom - parseFloat(cs.paddingBottom) * z - pad - (scr.classList.contains('docked') ? 0 : Math.max(0, F.top - S.top - parseFloat(cs.paddingTop) * z)); };
      // a sheet over a run is centred, so its lower limit is measured from the top it will have when full
      const lim = scr.classList.contains('docked') ? free() : rc(f).top + S.height - (parseFloat(cs.paddingBottom) + parseFloat(cs.paddingTop)) * z - pad - (rc(f).top - Math.max(rc(f).top, S.top + parseFloat(cs.paddingTop) * z));
      const top = q('.on', q('.atabs', f) || f), base = (UI.cur || '') + (top ? top.textContent.trim().slice(0, 16) : '');
      for (const t of qa('.ttree7', f)) if (shown(t)) { const foot = q('.ascfoot', f); tree(t, lim - (foot && shown(foot) ? rc(foot).height + 14 * z : 0), z); }
      const map = q('.atlmap20', f); if (map && shown(map)) map.style.height = Math.max(360, (lim - rc(map).top) / z) + 'px';
      FLOW.forEach(([s, c, pin], n) => qa(s, f).forEach((l, i) => { if (!shown(l) || q('.pgr253', l) || l.closest('[data-p253]')) return; const col = c ? l.closest(c) : [...f.children].find(x => x === l) ? f : null; flow(l, col, pin, base + n + '.' + i + (l.dataset.g || ''), lim, z); }));
      inv(f, lim, z);
      const roomH = S.height - (parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) * z, w = rc(f).width / z; let k = 1; // a scaled frame gets wider inside, so its text needs fewer lines: settle in up to three steps
      for (let i = 0; i < 3; i++) { const over = rc(f).height / roomH; if (over <= 1.003 && (k === 1 || over > 0.985)) break; const n = Math.min(1, Math.max(0.74, k / over - 0.003)); if (i === 2 && over <= 1.003) break; k = n; f.style.zoom = k; f.style.width = f.style.maxWidth = w / k + 'px'; if (scr.classList.contains('docked')) f.style.minHeight = 700 + 'px'; }
      if (k < 1) f.style.minHeight = scr.classList.contains('docked') ? 738 / k + 'px' : '';
      // a page with a lot of empty space below it gets larger instead, header and tabs excepted
      for (const e of qa('[data-up29]', f)) { e.style.zoom = ''; delete e.dataset.up29; }
      if (k === 1 && scr.classList.contains('docked') && !q('.pgr253', f) && !f.matches('.sk7,.dep3')) {
        const kids = [...f.children].slice(1).filter(e => shown(e) && !e.matches('.sub253,.atabs,.arm3') && getComputedStyle(e).position !== 'absolute'), low = () => Math.max(...kids.map(e => rc(e).bottom)), room = S.bottom - parseFloat(cs.paddingBottom) * z - 4;
        if (kids.length) for (const u of [1.3, 1.24, 1.18, 1.12, 1.06]) { for (const e of kids) { e.style.zoom = u; e.dataset.up29 = u; } if (low() <= room && !kids.some(e => e.scrollWidth > e.clientWidth + 2)) break; for (const e of kids) { e.style.zoom = ''; delete e.dataset.up29; } }
      }
      scr.classList.toggle('fits', rc(f).height <= S.height + 2);
    } finally { scr.style.overflowY = ''; busy = false; if (obs) obs.takeRecords(); }
  }
  UI.fit = fit;
  obs = new MutationObserver(rs => { if (rs.some(r => [...r.addedNodes].some(n => n.nodeType === 1 && !(r.target.closest && r.target.closest('#atinsp,#skinsp,#fdinsp,#spinsp,#coreinsp,.roul,.reveal'))))) fit(); });
  obs.observe(root, { childList: true, subtree: true });
  let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(fit); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})(window.LL);

// VECTOR WARFARE v2.4.0 — UI: menu navigation with a gamepad, key names and the Controls settings tab, suspend and resume, and the
// Weekly Operation (Deploy, Pause, Results, Record, Codex). Loads after ui21.js; reads LL.Input and LL.K24.
(function (LL) {
  const UI = LL.UI, A = UI.A, G = LL.G, K = LL.K24, U = LL.U, In = LL.Input, I = LL.Icons, S = () => LL.Save.data, $ = id => document.getElementById(id), esc = U.esc, fmt = U.fmt;
  const { show } = UI.h, { stat, tgl } = UI.h4, play = (n, a) => LL.Audio.play(n, a), q = (s, r) => { const h = r || document; return h && h.querySelector ? h.querySelector(s) : null; }, qa = (s, r) => { const h = r || $('screens'); return h && h.querySelectorAll ? [...h.querySelectorAll(s)] : []; };

  // =====================================================================================================
  // A. Key names: every label in the game asks here, so rebinding or picking up a controller changes all of them
  // =====================================================================================================
  const NAME = { ' ': 'Space', tab: 'Tab', control: 'Ctrl', shift: 'Shift', alt: 'Alt', capslock: 'Caps', backspace: 'Backspace', delete: 'Del', insert: 'Ins', home: 'Home', end: 'End', pageup: 'PgUp', pagedown: 'PgDn' };
  UI.keyText = k => NAME[k] || String(k).toUpperCase();
  UI.keyName = a => In.device === 'pad' && In.pad.label(a) ? In.pad.label(a) : UI.keyText(In.binds()[a] || '');
  UI.hint = () => {
    const n = UI.keyName, el = $('hud-hint'), b = In.binds(), pad = In.device === 'pad', move = ['up', 'left', 'down', 'right'].map(a => UI.keyText(b[a])), m = move.join('').length === 4 ? move.join('') : move.join(' ');
    if (el) el.textContent = (pad ? ['Left stick move', 'Right stick aim'] : [m + ' move']).concat([n('dash') + ' dash', n('ability') + ' ability', n('overdrive') + ' Overdrive'].concat(LL.T27 && LL.T27.weapon() ? [n('mode') + ' weapon mode'] : [], [ n('speed') + ' speed', n('draft') + ' auto-draft', n('pause') + ' pause', n('codex') + ' codex']), pad ? ['D-pad skills'] : ['1–6 draft', n('sk1') + '–' + n('sk4') + ' skills (Dungeon, Sectors 04–06)']).join(' · ');
    const sp = $('hud-speed'), au = $('hud-auto'); if (sp) sp.title = 'Game speed (' + n('speed') + ')'; if (au) au.title = 'Auto-Draft (' + n('draft') + ')';
  };
  UI.pickHint = n => In.device === 'pad' ? In.pad.label('confirm') + ' to pick' : '1–' + n + ' to pick';
  LL.onDevice = d => {
    if (document.body && document.body.classList) document.body.classList.toggle('padmode', d === 'pad');
    UI.skSig = ''; UI.hint(); for (const el of qa('.pickhint24')) el.textContent = UI.pickHint(+el.dataset.n); if (d !== 'pad') { if (pad.closeKeys) pad.closeKeys(); pad.clear(); }
  };

  // =====================================================================================================
  // B. Menu navigation: the D-pad or left stick moves a highlight to the nearest control in that direction
  // =====================================================================================================
  const pad = UI.pad = { host: null, sig: '', rect: null, scr: '' };
  const SEL = 'button:not([disabled]),[data-act]:not([disabled]),[data-atl],label input:not([disabled]),input[type=range]:not([disabled])';
  const rectOf = el => { const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null; return r && r.width > 2 && r.height > 2 ? r : null; };
  const hostOf = el => el.tagName === 'INPUT' && el.type !== 'range' && el.closest ? el.closest('label') || el : el; // switches and pills are hidden inputs inside a label
  const sigOf = el => { const d = el.dataset || {}; return [d.act || d.atl || d.set || el.className, d.id || '', el.type === 'radio' || el.type === 'checkbox' ? el.value : ''].join('|'); };
  pad.list = () => {
    const kb = keys(); if (kb) return qa('button', kb).map(el => ({ el, host: el, r: rectOf(el) })).filter(x => x.r);
    const open = q('.xsl.show'); if (open) return qa('.xso', open).map(el => ({ el, host: el, r: rectOf(el) })).filter(x => x.r); // an open dropdown takes the focus
    const roots = [$('screens')]; if (G.state === 'menu') roots.push($('topbar'), $('dock'));
    const out = [], seen = new Set();
    for (const r of roots) for (const el of qa(SEL, r)) { if (el.tagName === 'INPUT' && el.type === 'file') continue; const host = hostOf(el), b = rectOf(host); if (!b || seen.has(host)) continue; seen.add(host); out.push({ el, host, r: b }); }
    return out;
  };
  // On-screen keys for text and number fields. The field is written once, on Done, because some screens redraw on every change.
  let kbd = null;
  const keys = () => kbd && kbd.isConnected !== false ? kbd : null;
  const closeKeys = () => { if (kbd) kbd.remove(); kbd = null; pad.host = null; };
  const LETTERS = '1234567890QWERTYUIOPASDFGHJKLZXCVBNM-,';
  pad.closeKeys = () => { if (kbd) closeKeys(); };
  pad.type = input => {
    const num = input.type === 'number', find = input.dataset && input.dataset.set ? '#screens [data-set="' + input.dataset.set + '"]' : input.id ? '#' + input.id : null;
    let val = String(input.value || '');
    const k = (id, label) => '<button type="button" class="btn small" data-k="' + id + '">' + label + '</button>';
    closeKeys(); kbd = document.createElement('div'); kbd.id = 'kbd24';
    kbd.innerHTML = '<div class="kbox24"><output></output><div class="kgrid24' + (num ? ' num24' : '') + '">' + Array.from(num ? '1234567890' : LETTERS).map(c => k(c, c)).join('') +
      '</div><div class="kfoot24">' + (num ? '' : k('space', 'Space')) + k('del', 'Delete') + k('clear', 'Clear') + k('done', 'Done') + '</div></div>';
    document.body.appendChild(kbd);
    const show = () => { const o = kbd.querySelector('output'); if (o) o.textContent = val || ' '; };
    kbd.addEventListener('click', ev => {
      const b = ev.target.closest && ev.target.closest('[data-k]'); if (!b) return; ev.stopPropagation(); const id = b.dataset.k;
      if (id === 'done') {
        const to = input.isConnected ? input : find && document.querySelector(find); closeKeys(); if (!to) return;
        to.value = val; to.dispatchEvent(new Event('input', { bubbles: true })); to.dispatchEvent(new Event('change', { bubbles: true })); return;
      }
      if (id === 'del') val = val.slice(0, -1); else if (id === 'clear') val = ''; else if (val.length < 60) val += id === 'space' ? ' ' : num ? id : id.toLowerCase();
      show();
    });
    show(); pad.host = null; pad.scr = ''; pad.tick();
  };
  const mid = r => ({ x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 });
  pad.set = it => {
    if (!it) return; if (pad.host && pad.host.classList) pad.host.classList.remove('padf');
    pad.host = it.host; pad.sig = sigOf(it.el); pad.el = it.el; it.host.classList.add('padf');
    const f = it.el.focus ? it.el : null; if (f) { if (!/^(BUTTON|INPUT)$/.test(f.tagName) && f.getAttribute && f.getAttribute('tabindex') === null) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    if (!(it.host.closest && it.host.closest('#atlmap')) && it.host.scrollIntoView) it.host.scrollIntoView({ block: 'nearest', inline: 'nearest' }); pad.rect = rectOf(it.host);
  };
  pad.clear = () => { if (pad.host && pad.host.classList) pad.host.classList.remove('padf'); pad.host = null; };
  // nearest control in a direction: distance along the direction, plus twice the sideways gap between the two boxes
  pad.pick = (from, dir, list) => {
    const h = dir === 'left' || dir === 'right', s = dir === 'right' || dir === 'down' ? 1 : -1, c = mid(from); let best = null, bs = 1e9;
    for (const it of list) {
      const m = mid(it.r), along = (h ? m.x - c.x : m.y - c.y) * s; if (along < 4) continue;
      const gap = h ? Math.max(0, it.r.top - from.bottom, from.top - it.r.bottom) : Math.max(0, it.r.left - from.right, from.left - it.r.right), side = h ? Math.abs(m.y - c.y) : Math.abs(m.x - c.x), score = along + gap * 2 + side * 0.35;
      if (score < bs) { bs = score; best = it; }
    }
    return best;
  };
  const START = ['.card', '.launch', '.btn.primary', '.xc.safe', '.atab.on', 'button'];
  pad.home = list => { for (const s of START) { const it = list.find(x => x.host.matches && x.host.matches(s)); if (it) return it; } return list[0]; };
  pad.tick = () => {
    const list = pad.host && pad.host.isConnected && rectOf(pad.host) && !(q('.xsl.show') && !pad.host.matches('.xso')) && !(keys() && !keys().contains(pad.host)) ? null : pad.list(); if (!list) return;
    if (!list.length) { pad.host = null; return; }
    const same = pad.scr === UI.cur, old = pad.sig && list.find(x => sigOf(x.el) === pad.sig); let to = old && same ? old : null; // the screen was drawn again
    if (!to && same && pad.rect) { const c = mid(pad.rect); to = list.reduce((a, x) => { const m = mid(x.r), d = Math.hypot(m.x - c.x, m.y - c.y); return !a || d < a.d ? { x, d } : a; }, null).x; }
    pad.scr = UI.cur; pad.set(to || pad.home(list));
  };
  const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  pad.move = dir => {
    if (In.capture) return; pad.tick(); const el = pad.el; if (!pad.host) return;
    if (el.type === 'range' && (dir === 'left' || dir === 'right')) { const v = +el.value, st = Math.max(+el.step || 1, (el.max - el.min) / 50); el.value = v + (dir === 'right' ? st : -st); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return; }
    if (el.dataset && el.dataset.atl) { key(el, { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[dir]); const f = document.activeElement; if (f && f !== el && f.dataset && f.dataset.atl) { pad.set({ el: f, host: f }); return; } } // the Foundry Atlas walks its own links
    const from = rectOf(pad.host), to = from && pad.pick(from, dir, pad.list().filter(x => x.host !== pad.host)); if (to) { pad.set(to); play('tick'); }
  };
  pad.confirm = () => { if (In.capture) return; pad.tick(); const el = pad.el; if (!pad.host || el.type === 'range') return; if (el.tagName === 'INPUT' && /^(text|number)$/.test(el.type)) return pad.type(el); if (el.click && el.tagName !== 'g') el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); };
  pad.back = () => {
    if (In.capture) return In.capture('escape');
    if (keys()) return closeKeys();
    if (q('.xsl.show')) { document.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
    for (const a of ['shrineLeave', 'back', 'sheetBack']) { const b = q('#screens [data-act="' + a + '"]'); if (b) { b.click(); return; } }
    if (G.state === 'paused') { const b = q('#screens [data-act="resume"]'); if (b) b.click(); return; }
    if (G.state === 'menu' && UI.tab !== 'deploy' && $('dock') && !$('dock').classList.contains('hidden')) { play('ui'); A.deploy({ dataset: {} }); }
  };
  const cycle = (list, d) => { if (keys()) return; if (list.length < 2) return; const i = list.findIndex(x => x.classList.contains('on')); list[(i + d + list.length) % list.length].click(); };
  pad.tab = d => { if (In.capture) return; const dk = G.state === 'menu' ? qa('.dk', $('dock')).filter(rectOf) : []; cycle(dk.length ? dk : qa('.atab'), d); };
  pad.sub = d => { if (!In.capture) cycle(qa('.atab').filter(rectOf), d); };
  pad.scroll = dy => { let el = pad.host || q('#screens .screen'); while (el && el !== document.body) { if (el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY)) break; el = el.parentElement; } if (!el || el === document.body) el = q('#screens .screen'); if (el) el.scrollTop += dy; };

  // =====================================================================================================
  // C. Settings: Controls
  // =====================================================================================================
  const GROUPS = [['Movement', ['up', 'left', 'down', 'right', 'dash']], ['Combat', ['ability', 'overdrive', 'mode', 'sk1', 'sk2', 'sk3', 'sk4']], ['Run', ['pause', 'codex', 'map', 'speed', 'draft']]];
  const PADROWS = [['Left stick', 'Move'], ['Right stick', 'Aim'], ['RT', 'Fire (Full Manual)'], ['A or RB', 'Dash'], ['X or LB', 'Class ability'], ['B or LT', 'Overdrive'], ['D-pad', 'Skills 1 to 4: up, right, down, left'], ['Start', 'Pause'], ['Back', 'Codex'], ['Y', 'Dungeon map, weapon mode at full Temporal Energy'], ['L3', 'Game speed'], ['R3', 'Auto-draft']];
  const PADMENU = [['D-pad, stick', 'Move the highlight, change sliders'], ['A', 'Select'], ['B', 'Back'], ['LB and RB', 'Main tabs'], ['LT and RT', 'Tabs inside a screen'], ['Right stick', 'Scroll']];
  const rows = l => l.map(([k, t]) => '<div class="pr24"><kbd>' + esc(k) + '</kbd><span>' + esc(t) + '</span></div>').join('');
  UI.binding = null;
  UI.controlsHTML = st => {
    const b = In.binds(), changed = Object.keys(In.ACTIONS).some(a => b[a] !== In.ACTIONS[a][1]);
    return '<section class="spanel"><div class="sph"><b>Keyboard</b><small>Select a key, press the new one. Used keys swap.</small></div><div class="kb24">' +
      GROUPS.map(([n, l]) => '<div><h4>' + n + '</h4>' + l.map(a => '<div class="kr24"><span>' + esc(In.ACTIONS[a][2]) + '</span><button class="kc24' + (b[a] !== In.ACTIONS[a][1] ? ' own' : '') + (UI.binding === a ? ' live' : '') + '" data-act="bindKey" data-id="' + a + '">' + (UI.binding === a ? 'Press a key' : esc(UI.keyText(b[a]))) + '</button></div>').join('') + '</div>').join('') +
      '</div><div class="row spread" style="margin-top:12px"><span class="note">The arrow keys always move, Esc always opens the pause menu, and 1 to 6 always pick draft cards.</span><button class="btn small" data-act="bindReset"' + (changed ? '' : ' disabled') + '>Reset keys</button></div></section>' +
      '<section class="spanel"><div class="sph"><b>Controller</b><small>' + (In.pad.on ? 'Connected' : 'Not connected. Plug one in and press any button.') + '</small></div><div class="pt24"><div><h4>In a run</h4>' + rows(PADROWS.slice(0, 6)) + '</div><div><h4>&nbsp;</h4>' + rows(PADROWS.slice(6)) + '</div><div><h4>In menus</h4>' + rows(PADMENU) + '</div></div>' +
      '<div class="srow2"><div class="srl"><b>Stick dead zone</b><small>Raise it if you drift while the stick is at rest.</small></div><input type="range" min="5" max="50" step="1" data-set="deadzone" value="' + Math.round(st.deadzone * 100) + '"><b class="num sval">' + Math.round(st.deadzone * 100) + '%</b></div>' +
      tgl('rumble', st.rumble, 'Vibration', 'Short pulses when you lose Hull and when a commander falls.') + '</section>';
  };
  const stopBind = redraw => { In.capture = null; const a = UI.binding; UI.binding = null; if (!a) return; if (redraw) UI.showSettings(); else { const el = q('[data-act="bindKey"][data-id="' + a + '"]'); if (el) { el.classList.remove('live'); el.textContent = UI.keyText(In.binds()[a]); } } };
  A.bindKey = el => {
    const a = el.dataset.id; if (UI.binding === a) return stopBind(true);
    UI.binding = a; UI.showSettings();
    In.capture = k => {
      if (k === 'escape') return stopBind(true);
      if (In.reserved(k)) { play('deny'); UI.toast(UI.keyText(k) + ' cannot be reassigned'); return; }
      const r = In.bind(a, k); UI.binding = null; In.capture = null; UI.hint(); UI.skSig = ''; play('bind24'); if (r && r.swapped) UI.toast('Swapped with ' + In.ACTIONS[r.swapped][2]); UI.showSettings();
    };
  };
  A.bindReset = () => { In.resetBinds(); UI.hint(); UI.skSig = ''; UI.showSettings(); };
  if (document.addEventListener) document.addEventListener('mousedown', e => { if (UI.binding && !(e.target.closest && e.target.closest('.kc24.live'))) stopBind(false); }, true);
  LL.Platform.onBlur(() => { if (UI.binding) stopBind(false); });
  const baseSet2 = UI.onSetting2;
  UI.onSetting2 = (k, el, st) => {
    if (k === 'rumble') { st.rumble = !!el.checked; return true; }
    if (k === 'deadzone') { st.deadzone = U.clamp(el.value / 100, 0.05, 0.5); return true; }
    return baseSet2 ? baseSet2(k, el, st) : false;
  };

  // =====================================================================================================
  // D. Suspend and resume
  // =====================================================================================================
  const secName = id => { const s = LL.sector(id); return 'Sector ' + s.num + ' · ' + s.name; }, dName = k => (LL.DIFFICULTIES[k] || {}).name || k, clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + (m < 2160 ? ' day ago' : ' days ago'); };
  UI.susHTML = () => {
    const s = S().sus; if (!s) return ''; const op = LL.OPERATORS[s.build.op] || {};
    return '<section class="sus24"><div class="sush24"><label class="cap">Run on hold</label><b>Wave ' + s.wave + (s.mode === 'swarm' ? ' · Swarm Mode' : '') + '</b><small>' + esc(secName(s.sector)) + ' · ' + esc(dName(s.diff)) + ' · ' + esc(op.name || '') + ' · suspended ' + ago(s.at) + '</small></div>' +
      '<div class="susw24">' + s.w.map(w => '<span title="' + esc(LL.WEAPONS[w.id].name) + '">' + I.weapon(w.evo ? LL.WEAPONS[w.id].evo : w.id, w.evo) + '</span>').join('') + '</div>' +
      '<div class="susn24"><span><small>Hull</small><b class="num">' + Math.round(s.hp * 100) + '%</b></span><span><small>Kills</small><b class="num">' + fmt(s.kills) + '</b></span><span><small>Scrap</small><b class="num">' + fmt(Math.round(s.run.scrap)) + '</b></span><span><small>Gear</small><b class="num">' + s.run.gear.length + '</b></span></div>' +
      '<div class="row"><button class="btn primary" data-act="susGo">Resume run</button><button class="btn danger" data-act="susDrop">' + (UI.dropArm ? 'Discard its loot?' : 'Discard') + '</button></div></section>';
  };
  A.susGo = () => { UI.clear(); if (!K.resume()) { play('deny'); UI.showMenu(); } else UI.hint(); };
  A.susDrop = () => { if (!UI.dropArm) { UI.dropArm = true; UI.showMenu(); return; } UI.dropArm = false; K.drop(); UI.toast('Suspended run discarded'); UI.showMenu(); };
  A.susRun = () => {
    if (K.susBlock()) return play('deny');
    if (S().sus && !UI.susArm) { UI.susArm = true; UI.showPause(); return; }
    UI.susArm = false; const w = G.wave; if (K.suspend()) { UI.dropArm = false; UI.showMenu(); play('suspend24'); UI.toast('Run suspended at wave ' + w); }
  };
  const basePause = UI.showPause;
  UI.showPause = (...a) => {
    const r = basePause(...a), list = q('#screens .menu-list'), ab = list && q('[data-act="abandon"]', list), why = K.susBlock();
    if (ab && ab.insertAdjacentHTML && !G.lab) ab.insertAdjacentHTML('beforebegin', '<button class="btn" data-act="susRun"' + (why ? ' disabled' : '') + '>' + (UI.susArm ? 'Replace the run on hold?' : 'Suspend Run') + '<small>' + esc(why || (UI.susArm ? 'Its loot is lost. Select again to confirm.' : 'Continue later from Deploy. Wave ' + G.wave + ' starts over.')) + '</small></button>');
    const grid = q('#screens .pgrid'); if (G.wk && grid && grid.insertAdjacentHTML) grid.insertAdjacentHTML('beforebegin', '<div class="wkp24"><b>Operation ' + esc(G.wk.op.name) + '</b><span class="num">Score ' + fmt(K.score()) + '</span>' + modList(G.wk.op.mods) + '</div>');
    return r;
  };
  for (const n of ['resume', 'abandon']) { const f = A[n]; A[n] = el => { UI.susArm = false; return f(el); }; }

  // =====================================================================================================
  // E. Weekly Operation
  // =====================================================================================================
  const modList = l => '<ul class="wkm24">' + l.map(k => { const m = K.MODS[k]; return '<li class="' + (m.side ? 'bad' : 'good') + '"><b>' + esc(m.name) + '</b><small>' + esc(m.txt) + '</small></li>'; }).join('') + '</ul>';
  const left = ms => { const h = Math.floor(ms / 36e5), d = Math.floor(h / 24); return d ? d + ' d ' + (h % 24) + ' h' : h ? h + ' h ' + Math.floor(ms / 6e4) % 60 + ' min' : Math.max(1, Math.floor(ms / 6e4)) + ' min'; };
  const reward = c => c.paid ? '<span class="wkpaid24">Weekly reward collected</span>' : '<span class="wkpay24">Reach wave ' + K.GOAL + ' this week: ' + UI.payHTML(K.PAY) + '</span>';
  UI.weekHTML = () => {
    const o = K.op(), c = K.cur();
    return '<section class="wk24"><div class="wkh24"><div><label class="cap">Weekly Operation</label><b>' + esc(o.name) + '</b><small>' + esc(secName(o.sector)) + ' · ' + esc(dName(o.diff)) + ' · Endless</small></div>' +
      '<div class="susn24"><span><small>Best score</small><b class="num">' + (c.best ? fmt(c.best) : 'None') + '</b></span><span><small>Best wave</small><b class="num">' + (c.wave || 'None') + '</b></span><span><small>Ends in</small><b class="num">' + left(K.left()) + '</b></span></div>' +
      '<button class="btn primary" data-act="wkGo">Start operation</button></div>' + modList(o.mods) + '<div class="wkf24">' + reward(c) + '<small>Open to everyone: hostiles come down to your Power if the sector is out of reach.</small></div></section>';
  };
  A.wkGo = () => { UI.clear(); if (!K.launch()) UI.showMenu(); else UI.hint(); };
  const baseMenu = UI.showMenu;
  UI.showMenu = UI.showPrep = (...a) => {
    if (S().wk && S().wk.keep) { K.restore(); LL.Save.save(); }
    const r = baseMenu(...a), fr = q('#screens .dep3'); if (!fr) return r;
    const head = q('.dhead', fr), modes = q('.dmodes', fr); if (head && head.insertAdjacentHTML) head.insertAdjacentHTML('afterend', UI.susHTML()); if (modes && modes.insertAdjacentHTML) modes.insertAdjacentHTML('beforebegin', UI.weekHTML());
    return r;
  };
  for (const n of ['launch', 'setMode', 'setSector', 'setDiff', 'setOp']) if (A[n]) { const f = A[n]; A[n] = el => { UI.dropArm = false; const r = f(el); if (n === 'launch') UI.hint(); return r; }; }
  const baseRes = UI.showResults;
  UI.showResults = (...a) => {
    const out = baseRes(...a), R = G.wk && G.wk.rep, head = R && q('#screens .res3 .mhead'); if (!head || !head.insertAdjacentHTML) return out;
    head.insertAdjacentHTML('afterend', '<div class="wkr24' + (R.best ? ' best' : '') + '"><div><small>Operation ' + esc(G.wk.op.name) + '</small><b class="num">' + fmt(R.s) + '</b><small>' + (R.late ? 'The week ended during this run, so it is not ranked.' : R.best ? (R.old ? 'New best. The old one was ' + fmt(R.old) + '.' : 'First score this week') : 'Best this week: ' + fmt(R.old)) + '</small></div>' +
      '<div class="wks24">' + R.parts.map(([n, v, k]) => '<span><small>' + n + '</small><b class="num">' + fmt(v) + (k > 1 ? ' × ' + k : '') + '</b></span>').join('') + '</div>' + (R.pay ? '<div class="wkpay24">Weekly reward ' + UI.payHTML(R.pay) + '</div>' : '') + '</div>');
    if (R.best) play('weekly24'); return out;
  };
  if (UI.recPages) {
    const row = (c, live) => { const o = K.op(c.w); return '<div class="wkrow24' + (live ? ' live' : '') + '"><div><b>' + esc(o.name) + '</b><small>' + esc(secName(o.sector)) + ' · ' + esc(dName(o.diff)) + '</small></div><div><small>' + (live ? 'This week' : (K.week() - c.w === 1 ? 'Last week' : K.week() - c.w + ' weeks ago')) + '</small><b>' + (live ? 'Ends in ' + left(K.left()) : c.n + (c.n === 1 ? ' run' : ' runs')) + '</b></div>' +
      '<div><small>Wave</small><b class="num">' + (c.wave || 'None') + '</b></div><div><small>Commanders</small><b class="num">' + c.c + '</b></div><div><small>Class</small><b>' + esc((LL.OPERATORS[c.op] || { name: 'None' }).name) + '</b></div><div class="wkb24"><small>Best score</small><b class="num">' + (c.best ? fmt(c.best) : 'None') + '</b></div></div>'; };
    UI.recPages.weekly = () => { const c = K.cur(); return '<p class="note">A new operation starts every Monday. Score: 100 per wave, 1 per hostile, 500 per commander and 200 per objective. Only your best run of the week counts.</p>' + UI.weekHTML() + '<div class="wkl24">' + row(c, true) + K.d().h.map(x => row(x)).join('') + '</div>'; };
    UI.recTabs.push(['weekly', 'Weekly Operation']);
  }
  const CP = UI.codexPages, cx = UI.cx;
  if (CP && cx && CP.field22) { const base = CP.field22; CP.field22 = () => base() + cx.sec('Weekly Operation modifiers', 'Each week draws two that help the hostiles and one that helps you.') + modList(Object.keys(K.MODS)); }
  UI.hint();
})(window.LL);

// LAST LIGHT v0.3 — keyboard/mouse state. v2.4.0: key bindings and the gamepad layer (LL.Input.pad).
// The game reads canonical names only ('w', ' ', 'q', 'sk1' …). A binding maps the physical key to its canonical name here, so no
// other file needs to know which key was pressed. Digits, arrows and Escape always arrive under their own name as well.
(function (LL) {
  const I = LL.Input = { keys: {}, mouse: { x: 0, y: 0, down: false }, pressed: {}, device: 'kb', axis: { x: 0, y: 0 }, capture: null };
  // action → [canonical name, default key, label]
  const ACT = I.ACTIONS = {
    up: ['w', 'w', 'Move up'], down: ['s', 's', 'Move down'], left: ['a', 'a', 'Move left'], right: ['d', 'd', 'Move right'],
    dash: [' ', ' ', 'Dash'], ability: ['q', 'q', 'Class ability'], overdrive: ['e', 'e', 'Overdrive'], mode: ['mode27', 'c', 'Weapon mode'],
    sk1: ['sk1', '1', 'Skill 1'], sk2: ['sk2', '2', 'Skill 2'], sk3: ['sk3', '3', 'Skill 3'], sk4: ['sk4', '4', 'Skill 4'],
    pause: ['p', 'p', 'Pause'], codex: ['tab', 'tab', 'Codex'], map: ['m', 'm', 'Dungeon map'], speed: ['f', 'f', 'Game speed'], draft: ['g', 'g', 'Auto-draft']
  };
  const CANON = new Set(Object.values(ACT).map(a => a[0]));
  // Kept for the system, for menus or for the second set of movement keys
  I.reserved = k => !k || k === 'escape' || k === 'enter' || k === 'meta' || k === 'dead' || k === 'process' || k === 'unidentified' || k.startsWith('arrow') || /^f\d+$/.test(k);
  let map = {};
  I.binds = () => { const own = (LL.Save && LL.Save.data && LL.Save.data.settings.keys) || {}, out = {}; for (const a in ACT) out[a] = own[a] || ACT[a][1]; return out; };
  I.refresh = () => { const b = I.binds(); map = {}; for (const a in b) map[b[a]] = ACT[a][0]; I.keys = {}; I.pressed = {}; if (LL.UI && LL.UI.hint && LL.UI.A) { LL.UI.skSig = ''; LL.UI.hint(); } }; // every key label follows
  // Binding a key that is already in use swaps the two actions, so no action is ever left without a key.
  I.bind = (action, key) => {
    if (!ACT[action] || I.reserved(key)) return null;
    const b = I.binds(), other = Object.keys(b).find(a => a !== action && b[a] === key) || null;
    if (other) b[other] = b[action]; b[action] = key;
    const own = {}; for (const a in b) if (b[a] !== ACT[a][1]) own[a] = b[a];
    LL.Save.data.settings.keys = own; LL.Save.save(); I.refresh(); return { swapped: other };
  };
  I.resetBinds = () => { LL.Save.data.settings.keys = {}; LL.Save.save(); I.refresh(); };
  I.sanitize = d => {
    const st = d.settings, raw = st.keys && typeof st.keys === 'object' ? st.keys : {}, b = {}, seen = new Set(), own = {};
    for (const a in ACT) b[a] = typeof raw[a] === 'string' && raw[a].length < 16 && !I.reserved(raw[a]) ? raw[a] : ACT[a][1];
    let ok = true; for (const a in b) { if (seen.has(b[a])) ok = false; seen.add(b[a]); }
    if (ok) for (const a in b) if (b[a] !== ACT[a][1]) own[a] = b[a];
    st.keys = own; // two actions on one key: back to the defaults
    st.rumble = st.rumble !== false; st.deadzone = Math.min(0.5, Math.max(0.05, +st.deadzone || 0.18));
    setTimeout(I.refresh, 0); // Save.data is assigned after sanitize returns
  };

  const phys = e => /^Digit\d$/.test(e.code || '') ? e.code[5] : String(e.key || '').toLowerCase();
  const typing = e => !!(e.target && (e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && !/^(range|checkbox|radio|button|file)$/.test(e.target.type || 'text'))));
  const names = k => { const out = []; if (map[k]) out.push(map[k]); if (!CANON.has(k)) out.push(k); return out; };
  const block = new Set([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab']);
  I.setDevice = d => { if (I.device === d) return; I.device = d; if (d === 'kb') { I.axis.x = I.axis.y = 0; if (I.pad) I.pad.fire = false; } if (LL.onDevice) LL.onDevice(d); };
  addEventListener('keydown', e => {
    if (e.isTrusted === false) return; // menu navigation sends its own key events to controls
    const k = phys(e);
    if (I.capture) { e.preventDefault(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); if (!e.repeat) I.capture(k); return; }
    if (typing(e) && k !== 'escape') return;
    I.setDevice('kb');
    const inMenu = !LL.G || !LL.G.state || LL.G.state === 'menu';
    if ((block.has(k) && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) || (!inMenu && map[k] && !e.ctrlKey && !e.metaKey && k.length > 1)) e.preventDefault();
    for (const n of names(k)) { if (!I.keys[n]) I.pressed[n] = true; I.keys[n] = true; }
  });
  addEventListener('keyup', e => { for (const n of names(phys(e))) I.keys[n] = false; });
  LL.Platform.onBlur(() => { I.keys = {}; I.mouse.down = false; if (LL.onBlur) LL.onBlur(); }); // v2.0.1: focus loss (window blur, hidden tab) arrives once through LL.Platform
  addEventListener('mousemove', e => { if (Math.abs(e.clientX - I.mouse.x) + Math.abs(e.clientY - I.mouse.y) > 3) I.setDevice('kb'); I.mouse.x = e.clientX; I.mouse.y = e.clientY; });
  addEventListener('mousedown', e => { I.setDevice('kb'); if (e.button === 0 && e.target.tagName === 'CANVAS') I.mouse.down = true; });
  addEventListener('mouseup', e => { if (e.button === 0) I.mouse.down = false; });
  addEventListener('contextmenu', e => { if (e.target.tagName === 'CANVAS') e.preventDefault(); });
  I.consume = k => { const v = !!I.pressed[k]; I.pressed[k] = false; return v; };
  I.endFrame = () => { I.pressed = {}; };
  // Movement for this frame: keys first, then the left stick (0 to 1, so a half-pushed stick walks)
  I.move = () => {
    const K = I.keys; let x = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), y = (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0);
    if (!x && !y) { x = I.axis.x; y = I.axis.y; }
    const n = Math.hypot(x, y); return n > 1 ? { x: x / n, y: y / n } : { x, y };
  };
  I.firing = () => I.mouse.down || !!(I.device === 'pad' && I.pad && I.pad.fire);

  // ---------------- gamepad (standard mapping), polled once per frame by main.js ----------------
  const pad = I.pad = { on: false, id: '', index: -1, fire: false, aim: null, scroll: 0, prev: [], hold: null, holdT: 0, since: 0, state: '' };
  const RUN = { 0: ' ', 5: ' ', 2: 'q', 4: 'q', 1: 'e', 6: 'e', 3: 'm', 8: 'tab', 9: 'p', 10: 'f', 11: 'g' }, DPAD = { 12: 'sk1', 15: 'sk2', 13: 'sk3', 14: 'sk4' };
  pad.LABEL = { dash: ['A', '✕'], ability: ['X', '□'], overdrive: ['B', '○'], sk1: ['↑'], sk2: ['→'], sk3: ['↓'], sk4: ['←'], map: ['Y', '△'], mode: ['Y', '△'], codex: ['Back', 'Create'], pause: ['Start', 'Options'], speed: ['L3'], draft: ['R3'], confirm: ['A', '✕'], cancel: ['B', '○'] };
  pad.label = a => { const l = pad.LABEL[a]; return l ? l[/054c|dualsense|dualshock|playstation|^wireless controller/i.test(pad.id) && l[1] ? 1 : 0] : ''; };
  const stick = (x, y) => { const dz = LL.Save.data.settings.deadzone || 0.18, n = Math.hypot(x || 0, y || 0); if (n < dz) return { x: 0, y: 0, n: 0 }; const k = Math.min(1, (n - dz) / (0.95 - dz)); return { x: x / n * k, y: y / n * k, n: k }; };
  pad.poll = dt => {
    const G = LL.G, list = LL.Platform.gamepads(); let gp = null;
    for (const p of list) if (p && p.connected !== false && (p.index === pad.index || !gp) && p.buttons && p.buttons.length >= 10) { gp = p; if (p.index === pad.index) break; }
    // several pads: the one that is touched takes over
    for (const p of list) if (p && gp && p.index !== gp.index && p.buttons && p.buttons.some(b => b.pressed) && !gp.buttons.some(b => b.pressed)) { gp = p; pad.prev = []; break; }
    if (!gp) {
      if (pad.on) { pad.on = false; pad.index = -1; pad.prev = []; const used = I.device === 'pad'; I.setDevice('kb'); if (used && G.state === 'run') LL.UI.togglePause(); if (used) LL.UI.toast('Controller disconnected'); }
      return;
    }
    if (!pad.on) { pad.on = true; if (gp.id !== pad.id) LL.UI.toast('Controller connected'); }
    pad.index = gp.index; pad.id = gp.id || '';
    const down = i => { const b = gp.buttons[i]; return !!(b && (b.pressed || b.value > 0.5)); }, L = stick(gp.axes[0], gp.axes[1]), R = stick(gp.axes[2], gp.axes[3]), hit = [];
    for (let i = 0; i < 16; i++) { const d = down(i); if (d && !pad.prev[i]) hit.push(i); pad.prev[i] = d; }
    if (hit.length || L.n > 0.3 || R.n > 0.3) I.setDevice('pad');
    if (I.device !== 'pad') { I.axis.x = I.axis.y = 0; return; }
    if (G.state !== pad.state) { pad.state = G.state; pad.since = 0; pad.hold = null; } else pad.since += dt;
    const dir = down(12) ? 'up' : down(13) ? 'down' : down(14) ? 'left' : down(15) ? 'right' : L.n > 0.5 ? (Math.abs(L.x) > Math.abs(L.y) ? (L.x > 0 ? 'right' : 'left') : (L.y > 0 ? 'down' : 'up')) : null;
    if (G.state === 'run') {
      const sk = LL.Skills.active() && LL.Skills.slots.length > 0; // the D-pad fires skills where they exist and walks elsewhere
      I.axis.x = L.x; I.axis.y = L.y;
      if (!L.n && !sk && (down(12) || down(13) || down(14) || down(15))) { I.axis.x = (down(15) ? 1 : 0) - (down(14) ? 1 : 0); I.axis.y = (down(13) ? 1 : 0) - (down(12) ? 1 : 0); }
      pad.fire = down(7);
      if (R.n > 0.2) pad.aim = Math.atan2(R.y, R.x); else if (L.n > 0.2 && !pad.fire) pad.aim = Math.atan2(L.y, L.x); // no right stick: aim where you walk
      for (const i of hit) { if (+i === 3 && LL.T27 && LL.T27.ready()) I.pressed.mode27 = true; else if (RUN[i]) I.pressed[RUN[i]] = true; if (DPAD[i] && sk) I.pressed[DPAD[i]] = true; }
      return;
    }
    I.axis.x = I.axis.y = 0; pad.fire = false;
    const ui = LL.UI.pad; if (!ui) return;
    for (const i of hit) {
      if ((i === 9 || i === 3) && G.state === 'paused' && ui.closeKeys) ui.closeKeys();
      if (i === 9 && G.state === 'paused') I.pressed.p = true;
      else if (i === 3 && G.dg && G.state === 'paused') I.pressed.m = true;
      else if (i === 11) I.pressed.g = true;
      else if (pad.since < 0.35 && G.state !== 'menu') continue; // a dash press must not pick a draft card that has just appeared
      else if (i === 0) ui.confirm(); else if (i === 1) ui.back(); else if (i === 4 || i === 5) ui.tab(i === 5 ? 1 : -1); else if (i === 6 || i === 7) ui.sub(i === 7 ? 1 : -1);
    }
    if (dir !== pad.hold) { pad.hold = dir; pad.holdT = 0.38; if (dir) ui.move(dir); } else if (dir && (pad.holdT -= dt) <= 0) { pad.holdT = 0.1; ui.move(dir); }
    if (R.n) ui.scroll(R.y * 1100 * dt);
    ui.tick();
  };
  I.refresh();
})(window.LL);

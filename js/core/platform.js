// VECTOR WARFARE v2.0.7 — platform layer (LL.Platform). Loads right after util.js, before save.js.
// Every call that touches the host (persistent storage, file export / import, fullscreen, window close, focus loss,
// first-gesture audio unlock) goes through this module. The browser backend comes first; the desktop backend at the end
// replaces the parts that differ when the game runs inside the Windows app (src-tauri/). Nothing here uses the network.
(function (LL) {
  const P = LL.Platform = {};
  const W = typeof window !== 'undefined' ? window : {};

  // ---------------- storage: async-capable key/value of strings ----------------
  // Contract: get(key) → Promise<string|null>, set(key, value) → Promise<void>, remove(key) → Promise<void>.
  // getSync is optional; the browser backend has it, a file backend may not (Save.load then waits for Save.loadAsync).
  const local = {
    name: 'browser-localStorage',
    getSync: k => { try { return W.localStorage ? W.localStorage.getItem(k) : null; } catch (e) { return null; } },
    get: k => Promise.resolve(local.getSync(k)),
    set: (k, v) => { try { if (W.localStorage) W.localStorage.setItem(k, v); } catch (e) { /* storage unavailable or full: keep in memory */ } return Promise.resolve(); },
    remove: k => { try { if (W.localStorage) W.localStorage.removeItem(k); } catch (e) { /* ignore */ } return Promise.resolve(); }
  };
  P.storage = local;
  P.useStorage = backend => { if (backend && typeof backend.get === 'function' && typeof backend.set === 'function') P.storage = backend; return P.storage; };

  // ---------------- files: export a text file, read a picked file ----------------
  P.saveFile = (name, text, mime) => {
    if (!W.document || !W.Blob || !W.URL) return Promise.resolve(false);
    const blob = new W.Blob([text], { type: mime || 'application/json' }), a = W.document.createElement('a');
    a.href = W.URL.createObjectURL(blob); a.download = name;
    W.document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => W.URL.revokeObjectURL(a.href), 2000);
    return Promise.resolve(true);
  };
  P.readFile = file => new Promise((res, rej) => {
    if (!file) return rej(new Error('No file'));
    const rd = new W.FileReader(); rd.onload = () => res(String(rd.result)); rd.onerror = () => rej(new Error('Could not read the file')); rd.readAsText(file);
  });

  // ---------------- window ----------------
  P.isFullscreen = () => !!(W.document && W.document.fullscreenElement);
  P.setFullscreen = on => {
    const d = W.document; if (!d) return Promise.resolve(false);
    try { if (on && !d.fullscreenElement && d.documentElement.requestFullscreen) return d.documentElement.requestFullscreen().then(() => true, () => false); if (!on && d.fullscreenElement && d.exitFullscreen) return d.exitFullscreen().then(() => true, () => false); } catch (e) { /* not allowed */ }
    return Promise.resolve(false);
  };
  P.canQuit = () => false; // a browser tab cannot close itself; a desktop backend returns true
  P.quit = () => { try { W.close && W.close(); } catch (e) { /* ignore */ } };

  // ---------------- lifecycle: focus loss and first user gesture ----------------
  const blurFns = [], gestureFns = []; let gestured = false;
  P.onBlur = fn => { blurFns.push(fn); };
  P.blur = () => { for (const f of blurFns) { try { f(); } catch (e) { console.warn('blur handler', e); } } };
  P.onFirstGesture = fn => { if (gestured) fn(); else gestureFns.push(fn); };
  const gesture = () => { if (gestured) return; gestured = true; for (const f of gestureFns) { try { f(); } catch (e) { console.warn('gesture handler', e); } } gestureFns.length = 0; };
  if (W.addEventListener) {
    W.addEventListener('pointerdown', gesture); W.addEventListener('keydown', gesture);
    W.addEventListener('blur', () => P.blur());
    W.addEventListener('visibilitychange', () => { if (W.document && W.document.hidden) P.blur(); });
  }
  // v2.4.0 gamepads: a snapshot array, polled by input.js, and one short vibration
  P.gamepads = () => { try { const n = W.navigator; return n && n.getGamepads ? Array.from(n.getGamepads()) : []; } catch (e) { return []; } };
  P.rumble = (index, strong, weak, ms) => { try { const g = P.gamepads()[index], v = g && g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); } catch (e) { /* not supported */ } };
  P.backend = 'browser';
  P.version = () => Promise.resolve(null); // app version, desktop only

  // ---------------- desktop backend (v2.0.7, Tauri v2) ----------------
  // Saves are JSON files written by src-tauri/src/saves.rs. withGlobalTauri provides window.__TAURI__, so no bundler is needed.
  const T = W.__TAURI__;
  if (!T) return;
  const win = T.window.getCurrentWindow(), call = T.core.invoke;
  P.backend = 'desktop';

  // One write at a time, newest value per key wins: a burst of Save.save() calls becomes one or two file writes.
  const pending = new Map(); let running = null;
  const drain = async () => {
    let failed = null;
    while (pending.size) {
      const [key, value] = pending.entries().next().value; pending.delete(key);
      try { await (value === null ? call('save_remove', { key }) : call('save_write', { key, value })); } catch (e) { failed = new Error(String(e)); }
    }
    running = null; if (failed) throw failed;
  };
  const queue = (key, value) => { pending.set(key, value); return running || (running = drain()); };
  P.useStorage({ name: 'desktop-file', get: key => call('save_read', { key }), set: queue, remove: key => queue(key, null) });

  P.saveFile = (name, text) => call('export_file', { name, text });

  let full = false;
  P.isFullscreen = () => full;
  P.setFullscreen = on => win.setFullscreen(!!on).then(() => { full = !!on; return true; }, () => false);
  P.canQuit = () => true;
  P.quit = () => win.close();
  P.version = () => T.app.getVersion();
  // Closing waits for the last save, but never longer than 3 seconds.
  win.onCloseRequested(() => Promise.race([Promise.resolve(running).catch(() => {}), new Promise(r => setTimeout(r, 3000))]));
  W.addEventListener('contextmenu', e => { if (!(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) e.preventDefault(); }); // no browser menu (Reload would end the run)
})(window.LL);

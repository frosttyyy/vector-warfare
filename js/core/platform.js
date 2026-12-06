// VECTOR WARFARE v2.0.1 — platform layer (LL.Platform). Loads right after util.js, before save.js.
// Every call that touches the host (persistent storage, file export / import, fullscreen, window close, focus loss,
// first-gesture audio unlock) goes through this module, so a desktop shell (Tauri) can replace one backend object
// instead of editing game code. The browser backend below is the only one shipped; nothing here makes network requests.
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
  P.backend = 'browser';
})(window.LL);

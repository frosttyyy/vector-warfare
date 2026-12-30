// VECTOR WARFARE v2.0.7 — UI for the Windows app: first-launch save import, save warnings, fullscreen and quit.
// Loads after ui17.js. In a browser only the fullscreen switch is added.
(function (LL) {
  const UI = LL.UI, P = LL.Platform, A = UI.A, { show } = UI.h, tgl = UI.h4.tgl;
  const S = () => LL.Save.data, q = s => document.querySelector(s);
  const desktop = P.backend === 'desktop';

  // ---------------- fullscreen ----------------
  const setFull = on => P.setFullscreen(on).then(ok => {
    if (ok && desktop) { S().settings.fullscreen = on; LL.Save.save(); }
    const box = q('input[data-set="fullscreen"]'); if (box) box.checked = P.isFullscreen();
  });
  const baseSet2 = UI.onSetting2;
  UI.onSetting2 = (k, el, st) => {
    if (k === 'fullscreen') { setFull(!!el.checked); return true; }
    return baseSet2 ? baseSet2(k, el, st) : false;
  };
  const baseSettings = UI.showSettings;
  UI.showSettings = (...a) => {
    const r = baseSettings(...a), host = q('.spanels'), tab = UI.setTab || 'play';
    if (!host || !host.insertAdjacentHTML) return r;
    if (tab === 'display') host.insertAdjacentHTML('afterbegin', '<section class="spanel"><div class="sph"><b>Window</b></div>' + tgl('fullscreen', P.isFullscreen(), 'Fullscreen', desktop ? 'F11 switches it at any time. The choice is remembered.' : 'Press Esc to leave.') + '</section>');
    if (desktop && tab === 'data') {
      const note = host.querySelector('.note');
      if (note) note.textContent = 'Saves automatically on this PC, separately from any browser version. To bring a save over, choose Export JSON in the browser version, then Import JSON here.';
      host.insertAdjacentHTML('beforeend', '<section class="spanel"><div class="sph"><b>App</b><small>Version ' + LL.FULL_VERSION + '</small></div><div class="row"><button class="btn small" data-act="quitApp">Quit game</button></div></section>');
    }
    return r;
  };
  if (!desktop) return;

  A.quitApp = () => P.quit();
  window.addEventListener('keydown', e => { if (e.key === 'F11' && !e.repeat) { e.preventDefault(); setFull(!P.isFullscreen()); } });

  // ---------------- saves ----------------
  let warned = 0;
  LL.Save.onError = () => { if (performance.now() - warned > 15000 || !warned) { warned = performance.now(); UI.toast('Could not write the save file'); } };

  // The first menu of a launch: offer the browser save to a new install, or say that the stored save could not be read.
  const FIRST = {
    fresh: ['Bring your save over', 'This app keeps its own save, so progress from the browser version is not here yet. In the browser version, open Settings, Save Data and choose Export JSON. Then import that file here.', 'Start new', 'Begin from zero. You can still import later in Settings, Save Data.'],
    blocked: ['Save file unreadable', 'The save on this PC is damaged and its backup could not be read either. The file has been left untouched. Import a backup to carry on from it.', 'Play without saving', 'Nothing from this session is kept.']
  };
  const screen = kind => {
    const [title, text, alt, altSub] = FIRST[kind];
    UI.afterImport = ok => { if (ok) leave(); else screen(kind); };
    show('<div class="frame mid"><div class="fh33"><b>VECTOR WARFARE</b><span>' + LL.FULL_VERSION + '</span></div><div class="fb33"><h2>' + title + '</h2><p class="lead18">' + text + '</p><div class="xchoice"><button class="xc safe" data-act="import">' + UI.curIcon('designs') + '<b>Import save</b><small>Pick the file named vector-warfare-save.json.</small></button>' +
      '<button class="xc" data-act="firstSkip">' + UI.curIcon('level') + '<b>' + alt + '</b><small>' + altSub + '</small></button></div><input type="file" id="importFile" accept=".json,application/json" class="hidden"></div></div>', 'first33');
    q('#screens .screen').classList.remove('docked'); // the menu bars are hidden here, so the page takes the whole window
    for (const id of ['topbar', 'dock']) document.getElementById(id).classList.add('hidden');
  };
  const leave = () => { UI.afterImport = null; UI.showMenu(); };
  A.firstSkip = () => { leave(); LL.Save.save(); };

  const baseMenu = UI.showMenu; let first = true;
  UI.showMenu = UI.showPrep = (...a) => {
    if (!first) return baseMenu(...a);
    first = false;
    if (S().settings.fullscreen) P.setFullscreen(true);
    if (LL.Save.blocked) return screen('blocked');
    if (LL.Save.isNew) return screen('fresh');
    LL.Save.save(); // an older save is stored in the current format straight away
    return baseMenu(...a);
  };
})(window.LL);

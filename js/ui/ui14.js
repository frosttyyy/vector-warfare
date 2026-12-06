// VECTOR WARFARE v1.10 — UI for the v1.10 systems. Loads after ui13.js.
// v1.10.0: Equip Best button, auto-equip / popup / motion settings, Results tiles (SS found, auto-equip, Raid Lock, dodges).
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, M = LL.Meta, I = LL.Icons, A = UI.A, V = LL.V110;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = (n, a) => LL.Audio.play(n, a);
  const $ = id => document.getElementById(id), root = () => $('screens');
  const q = sel => { const r = root(); return r && r.querySelector ? r.querySelector(sel) : null; };
  UI.h14 = {};

  // ---------------- Equip Best ----------------
  const SLOTN = { weapon: 'Primary', core: 'Core', plating: 'Plating', thruster: 'Thruster', gauntlets: 'Gauntlets', optics: 'Optics', secondary: 'Secondary', charms: 'Talismans', artifact: 'Artifact' };
  A.equipBest = () => {
    const before = M.power(M.preRunStats()), ch = V.equipBest(), after = M.power(M.preRunStats());
    play(ch.length ? 'equip' : 'deny');
    UI.toast(ch.length ? 'Equipped best: ' + ch.map(k => SLOTN[k] || k).join(', ') + ' · Power ' + fmt(before) + ' → ' + fmt(after) : 'Already wearing the best Power loadout');
    UI.showArmory();
  };
  UI.equipBestBtn = () => '<button class="btn small eqbest" data-act="equipBest" title="Equips the highest-Power item in every slot: Primary, gear, Secondary, Talismans and artifact. Locked equipped items stay.">' + I.svg('up') + 'Equip Best</button>';
  const baseArm = UI.showArmory;
  UI.showArmory = (...a) => {
    const r = baseArm(...a);
    const fa = q('[data-act="fuseAll"]'); if (fa && fa.insertAdjacentHTML && !q('.eqbest')) fa.insertAdjacentHTML('beforebegin', UI.equipBestBtn());
    return r;
  };

  // ---------------- Settings: Gameplay additions ----------------
  const tgl = UI.h4 && UI.h4.tgl;
  const baseSettings = UI.showSettings;
  UI.showSettings = (...a) => {
    const r = baseSettings(...a), st = S().settings, host = q('.spanels');
    if (host && host.insertAdjacentHTML && tgl && (UI.setTab || 'play') === 'play') {
      host.insertAdjacentHTML('beforeend', '<section class="spanel"><div class="sph"><b>Interface</b></div>' +
        tgl('autoeq', st.autoEquip, 'Auto-equip best after every run', 'Banks the run, then puts the highest-Power item in each slot. Locked equipped items are never swapped.') +
        tgl('tips', st.tips, 'Hover pop-ups', 'Detail card that follows the cursor over items, nodes, stats and badges.') +
        tgl('motion', st.motion, 'Screen and action animations', 'Tab slides, unlock and selection animations. Off keeps every screen static.') + '</section>');
    }
    return r;
  };
  const baseSet2 = UI.onSetting2;
  UI.onSetting2 = (k, el, st) => {
    if (k === 'autoeq') { st.autoEquip = !!el.checked; return true; }
    if (k === 'tips') { st.tips = !!el.checked; if (!st.tips && UI.tipHide) UI.tipHide(); return true; }
    if (k === 'motion') { st.motion = !!el.checked; document.body && document.body.classList && document.body.classList.toggle('nomotion', !st.motion); return true; }
    return baseSet2 ? baseSet2(k, el, st) : false;
  };

  // ---------------- Results: v1.10.0 tiles ----------------
  const tile = UI.h4.stat;
  const baseRes = UI.showResults;
  UI.showResults = (...a) => {
    const r = baseRes(...a), R = G.v110, grid = q('.stiles');
    if (R && grid && grid.insertAdjacentHTML) {
      const add = [];
      if (R.ssFound && R.ssFound.length) add.push(tile('SS recovered', R.ssFound.map(i => esc(i.name)).join(', '), 'ss'));
      if (R.raidLockF > 1.01) add.push(tile('Raid Lock', '×' + fmt(R.raidLockF) + ' Hull'));
      if (R.dodges) add.push(tile('Dodges', fmt(R.dodges)));
      if (R.autoEq && R.autoEq.length) add.push(tile('Auto-equipped', R.autoEq.map(k => SLOTN[k] || k).join(', '), 'gold'));
      if (add.length) grid.insertAdjacentHTML('beforeend', add.join(''));
    }
    return r;
  };
  if (document.body && document.body.classList && LL.Save.data) document.body.classList.toggle('nomotion', S().settings.motion === false);
})(window.LL);

// VECTOR WARFARE v2.0 — UI for the v2.0 systems. Loads after ui13.js.
// v2.0.0: Equip Best button, auto-equip / popup / motion settings, Results tiles (SS found, auto-equip, Raid Lock, dodges).
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, M = LL.Meta, I = LL.Icons, A = UI.A, V = LL.V20;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = (n, a) => LL.Audio.play(n, a);
  const $ = id => document.getElementById(id), root = () => $('screens');
  const q = sel => { const r = root(); return r && r.querySelector ? r.querySelector(sel) : null; };
  UI.h14 = {};

  // ---------------- Equip Best ----------------
  const SLOTN = { weapon: 'Primary', core: 'Core', plating: 'Plating', thruster: 'Thruster', gauntlets: 'Gauntlets', optics: 'Optics', secondary: 'Secondary', charms: 'Talismans', artifact: 'Artifact', rack: 'Support artifacts' };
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

  // ---------------- Results: v2.0.0 tiles ----------------
  const tile = UI.h4.stat;
  const baseRes = UI.showResults;
  UI.showResults = (...a) => {
    const r = baseRes(...a), R = G.v20, grid = q('.stiles');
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
  // ---------------- v2.0.2: artifact rack (1 primary + 2 support) and Links ----------------
  const A20 = LL.A20, B = LL.B19;
  I.add('plus20', '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');
  const plate = a => { const d = B.ARTS[a.id]; return '<span class="art19-pl r-' + a.r + '" style="--ac:' + d.col + '">' + I.svg(d.icon) + '</span>'; };
  UI.rackHTML = () => {
    const p = B.eqArt(), r = A20.rack(), inv = B.d().inv, links = A20.links();
    const slot = (a, lab, i) => '<button class="rk20' + (a ? ' on' : '') + (i < 0 ? ' pri' : '') + '" data-act="' + (a ? 'artSel' : 'rackHint') + '" data-id="' + (a ? a.u : '') + '">' +
      (a ? plate(a) : '<span class="rk20-e">' + I.svg('plus20') + '</span>') + '<span><small>' + lab + '</small><b>' + (a ? esc(B.ARTS[a.id].name) : 'Empty') + '</b>' +
      (a ? '<i>' + B.KIND[B.ARTS[a.id].kind] + (i < 0 ? '' : ' · 70%') + '</i>' : '') + '</span></button>';
    const sup = [0, 1].map(i => { const u = r[i], a = u && inv.find(x => x.u === u); return slot(a, 'Support ' + (i + 1), i); }).join('');
    const ln = [...links].map(k => A20.LINKS[k]).filter(Boolean).map(l => '<span class="ln20"><b>' + esc(l.name) + '</b>' + esc(l.txt) + '</span>').join('');
    return '<div class="rack20">' + slot(p, 'Primary', -1) + sup + '</div><div class="links20">' + (ln || '<span class="ln20 off">Pair two artifact kinds to open a Link. Crit with Crit Damage, Fire Rate with Attack, Damage Reduction with anything.</span>') + '</div>';
  };
  if (UI.buildTabHTML) {
    const baseBT = UI.buildTabHTML;
    UI.buildTabHTML = (...a) => {
      let h = baseBT(...a);
      h = h.replace('<label class="cap">Artifact · 1 equipped</label>', '<label class="cap">Artifact rack · 3 slots</label>');
      const i = h.indexOf('<div class="ains19'); if (i >= 0) h = h.slice(0, i) + UI.rackHTML() + h.slice(i);
      const m = h.match(/data-act="artEquip" data-id="([^"]+)"/);
      if (m) {
        const u = m[1], on = A20.rack().includes(u);
        h = h.replace(/(<button class="btn small[^"]*" data-act="artLv")/, '<button class="btn small' + (on ? ' on' : '') + '" data-act="rackToggle" data-id="' + esc(u) + '">' + (on ? 'Remove support' : 'Equip as support') + '</button>$1');
        if (on) h = h.replace('<span class="aeq19">EQUIPPED</span>', '').replace(/(<span class="akind19">[^<]*<\/span>)/, '$1<span class="aeq19">SUPPORT</span>').replace(/(data-act="artDis" data-id="[^"]+")/, '$1 disabled');
      }
      return h;
    };
  }
  A.rackToggle = el => { if (A20.rackToggle(el.dataset.id)) play('equip'); else play('deny'); UI.showArmory(); };
  A.rackHint = () => { play('ui'); UI.toast('Pick an artifact below, then choose Equip or Equip as support'); };

  if (document.body && document.body.classList && LL.Save.data) document.body.classList.toggle('nomotion', S().settings.motion === false);
})(window.LL);

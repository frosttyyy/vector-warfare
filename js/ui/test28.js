// VECTOR WARFARE v2.7.0 — Test mode (LL.Test). Settings > Save Data takes a code that changes with every build. The game holds only its
// SHA-256 (LL.TEST_LOCK in version.js, written by scripts/build-number.mjs); the code itself is never committed. Test mode plays on its own
// save slot, so nothing done here can reach the real save. Loads last of the UI files, before main.js.
(function (LL) {
  const G = LL.G, UI = LL.UI, A = UI.A, Save = LL.Save, Gear = LL.Gear, { show, esc } = UI.h, { tgl, segRadio } = UI.h4;
  const S = () => Save.data, q = s => document.querySelector(s);
  const T = LL.Test = { open: false, on: false, god: false, full: false };

  // ---------------- code check ----------------
  const primes = (() => { const p = []; for (let n = 2; p.length < 64; n++) if (p.every(x => n % x)) p.push(n); return p; })();
  const frac = x => ((x - Math.floor(x)) * 4294967296) >>> 0, KK = primes.map(p => frac(Math.cbrt(p))), H0 = primes.slice(0, 8).map(p => frac(Math.sqrt(p)));
  T.sha = text => { // ASCII input
    const len = text.length, W = new Uint32Array(((len + 8 >> 6) + 1) * 16), w = new Uint32Array(64), h = Uint32Array.from(H0), r = (x, n) => x >>> n | x << 32 - n;
    for (let i = 0; i < len; i++) W[i >> 2] |= (text.charCodeAt(i) & 255) << 24 - i % 4 * 8;
    W[len >> 2] |= 128 << 24 - len % 4 * 8; W[W.length - 1] = len * 8;
    for (let o = 0; o < W.length; o += 16) {
      let [a, b, c, d, e, f, g, k] = h;
      for (let i = 0; i < 64; i++) {
        if (i < 16) w[i] = W[o + i]; else { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (r(x, 7) ^ r(x, 18) ^ x >>> 3) + w[i - 7] + (r(y, 17) ^ r(y, 19) ^ y >>> 10); }
        const t1 = k + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + (e & f ^ ~e & g) + KK[i] + w[i] | 0, t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
        k = g; g = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
      }
      [a, b, c, d, e, f, g, k].forEach((v, i) => { h[i] += v; });
    }
    return Array.from(h, v => v.toString(16).padStart(8, '0')).join('');
  };
  T.check = code => T.sha(LL.FULL_VERSION + '|' + String(code).toUpperCase().replace(/[^A-Z0-9]/g, '')) === LL.TEST_LOCK;

  // ---------------- test save slot ----------------
  const inRun = () => !!G.player && UI.back === 'pause';
  T.enter = () => Save.openTest().then(() => { T.on = true; UI.setTab = 'test'; });
  T.leave = () => { if (!T.on) return; Save.closeTest(); T.on = T.god = T.full = false; UI.setTab = 'data'; };

  // ---------------- what the buttons do ----------------
  T.supplies = () => { const a = S().account; Object.assign(a, { scrap: 1e9, keys: 9999, designs: 99999, solar: 9999, voidc: 9999, solaris: 9999 }); a.cmd.xp = 1e9; LL.B19.d().frag = 9999; };
  T.unlock = () => {
    const d = S(), p = d.progress;
    for (const s of LL.SECTORS) p.sectors[s.id] = Object.assign({ best: 30 }, p.sectors[s.id], { cleared: true, firstBoss: true });
    for (const k in LL.DIFFICULTIES) p.cleared[k] = true;
    LL.RAID_TIERS.forEach((t, i) => { p.raid.cleared[i] = true; });
    for (let i = 1; i <= 5; i++) p.dungeon.cleared[i] = true;
    p.dungeon.best = Math.max(p.dungeon.best, 5); d.unlocks.operators = Object.keys(LL.OPERATORS); d.account.level = Math.max(d.account.level, 60);
  };
  T.weapon = id => {
    const w = LL.WEAPONS[id], it = Gear.makeWeapon('mythic', id); if (w.ss) { it.grade = w.sss ? 'sss' : 'ss'; it.ev = { e: 0, v: 0 }; }
    it.lvl = Gear.maxLvl(it); S().inventory.unshift(it); return it;
  };
  T.weapons = () => Object.keys(LL.WEAPONS).filter(k => !LL.WEAPONS[k].retired);
  T.addGear = kind => {
    const inv = S().inventory, n = inv.length;
    if (kind === 'top') for (const k of T.weapons()) { if (LL.WEAPONS[k].ss && !inv.some(i => i.weapon === k)) T.weapon(k); }
    if (kind === 'gear') for (const id in LL.SS_GEAR) {
      const g = LL.SS_GEAR[id], it = { id: LL.U.uid(), slot: g.slot, rarity: 'mythic', grade: 'ss', ssg: id, name: g.name, lvl: 0, stats: [], mods: [], ev: { e: 0, v: 0 }, cal: [] };
      Gear.handcraft(it, true); it.lvl = Gear.maxLvl(it); it.roll = Gear.rollOf(it); inv.unshift(it);
    }
    if (kind === 'ult') for (const id in LL.ULTIMATES) if (!inv.some(i => i.ult === id)) inv.unshift(LL.A18.makeUlt('mythic', id));
    if (kind === 'charm') for (const id in LL.CHARMS) if (!inv.some(i => i.charm === id && i.rarity === 'mythic')) inv.unshift(LL.Loadout.makeCharm('mythic', id));
    return inv.length - n;
  };
  const waves = () => G.mode === 'sector' || G.mode === 'swarm';
  T.run = {
    levels: () => { G.player.lvl += 5; G.pendingLevels += 5; return '5 drafts waiting'; },
    commander: () => { if (!waves() || G.boss) return 'Not available now'; G.wave = Math.floor(G.wave / 5) * 5 + 4; G.nextWave(); return 'Wave ' + G.wave + ', commander inbound'; },
    waves: () => { if (!waves() || G.boss) return 'Not available now'; G.wave = Math.floor((G.wave + 10) / 5) * 5; G.nextWave(); return 'Now on wave ' + G.wave; },
    clear: () => { let n = 0; for (const e of G.enemies.slice()) if (!e.dead && !e.boss) { e.hp = 0; G.killEnemy(e); n++; } return n + ' hostiles destroyed'; },
    boss: () => { const e = G.boss; if (!e || e.dead) return 'No commander on the field'; e.hp = Math.min(e.hp, e.max * 0.1); return 'Commander at 10% Hull'; }
  };

  // ---------------- cheats that last for the session ----------------
  const baseDP = G.damagePlayer; G.damagePlayer = (...a) => T.god ? undefined : baseDP(...a);
  const baseUpd = G.update;
  G.update = dt => {
    baseUpd(dt); if (!T.on || G.state !== 'run' || !G.player) return;
    if (T.god && G.player.hp > 0) G.player.hp = G.player.maxHp;
    if (T.full) { if (G.c26 && G.c26.on <= 0) G.c26.od = 1; if (G.t27) G.t27.e = 1; }
  };
  const baseOpen = LL.Meta.portalOpen; LL.Meta.portalOpen = (...a) => T.on || baseOpen(...a);

  // ---------------- screens ----------------
  const btn = (act, id, name, off) => '<button class="btn small" data-act="' + act + '" data-id="' + id + '"' + (off ? ' disabled' : '') + '>' + name + '</button>';
  const panel = (title, note, body) => '<section class="spanel"><div class="sph"><b>' + title + '</b></div>' + (note ? '<p class="note">' + note + '</p>' : '') + body + '</section>';
  const row = b => '<div class="row">' + b + '</div>';
  T.lockHTML = () => panel('Test mode', T.on ? 'On. You are playing on the test save.' : T.open ? 'Unlocked for this build. It uses its own save, so your progress is not touched.' : 'Enter the code for build ' + LL.FULL_VERSION + '.',
    T.on ? row(btn('test28', 'tab', 'Open test tools')) : T.open ? row(btn('test28', 'enter', 'Start test mode', inRun())) :
      '<div class="tcode28"><input type="text" id="testcode" maxlength="40" autocomplete="off" spellcheck="false" aria-label="Test mode code"><button class="btn small" data-act="test28" data-id="unlock">Unlock</button></div>' + (T.bad ? '<p class="note bad28">That code does not match this build.</p>' : ''));
  T.html = () => {
    const run = inRun(), grade = w => w.sss ? 'SSS' : w.ss ? 'SS' : w.sgrade ? 'S' : '', rank = { SSS: 0, SS: 1, S: 2, '': 3 }, a = S().account;
    const list = T.weapons().sort((x, y) => rank[grade(LL.WEAPONS[x])] - rank[grade(LL.WEAPONS[y])] || LL.WEAPONS[x].name.localeCompare(LL.WEAPONS[y].name));
    return panel('Progress', 'Everything here changes the test save only.', row(btn('test28', 'unlockAll', 'Unlock everything', run) + btn('test28', 'supplies', 'Fill supplies', run)) +
        '<div class="srow2"><div class="srl"><b>Account Level</b><small>Skill points follow it</small></div>' + segRadio('tlv', 'testlv', [[25, '25'], [60, '60'], [100, '100'], [125, 'Paragon 25'], [200, 'Paragon 100'], [600, 'Paragon 500']], a.level + (a.pg || 0)) + '</div>' +
        '<div class="srow2"><div class="srl"><b>Reactor Cores</b></div>' + segRadio('tco', 'testco', [[0, '0'], [30, '30'], [70, '70'], [200, '200']], S().ascension.cores) + '</div>') +
      panel('In a run', run ? 'Applies as soon as you resume.' : 'Pause a run and open Settings to use the buttons.', tgl('testgod', T.god, 'Invincible', 'Hostiles cannot take Hull or shield.') + tgl('testfull', T.full, 'Charges always full', 'Overdrive and Temporal Energy refill at once.') +
        row(btn('testRun', 'levels', '+5 levels', !run) + btn('testRun', 'commander', 'Call commander', !run) + btn('testRun', 'waves', 'Skip 10 waves', !run) + btn('testRun', 'clear', 'Clear the field', !run) + btn('testRun', 'boss', 'Commander to 10%', !run))) +
      panel('Gear', 'Added pieces are Mythic and at top level. Equip them in the Armory.', row(btn('testGear', 'top', 'All SS and SSS weapons', run) + btn('testGear', 'gear', 'All SS gear', run) + btn('testGear', 'ult', 'All Siege Cores', run) + btn('testGear', 'charm', 'All charms', run)) +
        '<label class="cap">Add one weapon</label><div class="tweap28">' + list.map(k => { const w = LL.WEAPONS[k], g = grade(w); return '<button class="btn small" data-act="testGear" data-id="w:' + k + '"' + (run ? ' disabled' : '') + '>' + esc(w.name) + (g ? '<small>' + g + '</small>' : '') + '</button>'; }).join('') + '</div>') +
      panel('Test save', 'Your real save stays as it was when you started. Restarting the game also leaves test mode.', row(btn('test28', 'copy', 'Restart from my real save', run) + btn('test28', 'leave', 'Leave test mode', run)));
  };
  const redraw = () => { Save.save(); if (!inRun()) UI.chrome(true); UI.showSettings(); };
  A.test28 = el => {
    const id = el.dataset.id;
    if (id === 'unlock') { const f = q('#testcode'); T.open = T.check(f ? f.value : ''); T.bad = !T.open; if (T.open) UI.toast('Test mode unlocked'); return UI.showSettings(); }
    if (!T.open) return;
    if (id === 'tab') { UI.setTab = 'test'; return UI.showSettings(); }
    if (inRun()) return;
    if (id === 'enter') return T.enter().then(redraw);
    if (id === 'leave') { T.leave(); UI.toast('Back on your real save'); return redraw(); }
    if (!T.on) return;
    if (id === 'copy') { Save.copyToTest(); UI.toast('Test save restarted'); }
    if (id === 'supplies') { T.supplies(); UI.toast('Supplies filled'); }
    if (id === 'unlockAll') { T.unlock(); UI.toast('Everything unlocked'); }
    redraw();
  };
  A.testGear = el => { if (!T.on || inRun()) return; const id = el.dataset.id; if (id.startsWith('w:')) UI.toast(T.weapon(id.slice(2)).name + ' added'); else { const n = T.addGear(id); UI.toast(n ? n + ' pieces added' : 'You already have them all'); } redraw(); };
  A.testRun = el => { const f = T.run[el.dataset.id]; if (T.on && inRun() && f) UI.toast(f()); };
  const baseSet2 = UI.onSetting2;
  UI.onSetting2 = (k, el, st) => {
    if (!/^test/.test(k)) return baseSet2 ? baseSet2(k, el, st) : false;
    if (!T.on) return true;
    if (k === 'testgod') T.god = !!el.checked; if (k === 'testfull') T.full = !!el.checked;
    if (k === 'testlv' && !inRun()) { S().account.level = Math.min(100, +el.value); S().account.pg = Math.max(0, +el.value - 100); S().account.xp = 0; S().skills = {}; S().atlas = { n: {} }; Save.data = Save.clean(S()); }
    if (k === 'testco' && !inRun()) { S().ascension.cores = +el.value; Save.data = Save.clean(S()); }
    return true;
  };
  const baseSettings = UI.showSettings;
  UI.showSettings = (...a) => {
    const r = baseSettings(...a), host = q('.set3 .spanels'), tabs = q('.set3 .atabs'); if (!host || !host.insertAdjacentHTML) return r;
    if (UI.setTab === 'data') host.insertAdjacentHTML('beforeend', T.lockHTML());
    if (T.on && tabs) {
      const on = UI.setTab === 'test'; tabs.insertAdjacentHTML('beforeend', '<button class="atab' + (on ? ' on' : '') + '" data-act="setTab" data-id="test">Test mode</button>');
      if (on) { tabs.querySelectorAll('.atab').forEach(b => b.classList.toggle('on', b.dataset.id === 'test')); host.innerHTML = T.html(); }
    }
    return r;
  };
  // the version line says when the test save is in use
  if (typeof MutationObserver === 'function' && q('#topbar')) new MutationObserver(() => { const v = q('#topbar .ver'); if (v && T.on && !v.dataset.t28) { v.dataset.t28 = 1; v.textContent = LL.FULL_VERSION + ' · Test save'; } }).observe(q('#topbar'), { childList: true, subtree: true });
})(window.LL);

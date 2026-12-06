// VECTOR WARFARE v1.9 Tier 4 — UI for Boss Rush, the raid clock, Raid Tiers VI–X and the Sector 10 mega map. Loads after ui12.js.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, I = LL.Icons, R19 = LL.M19;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = (n, a) => LL.Audio.play(n, a);
  const $ = id => document.getElementById(id), $q = s => document.querySelector && document.querySelector(s);
  const st = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const fl = d => '<path d="' + d + '" fill="currentColor"/>';
  I.add('rush19', fl('M4 6l5 3-5 3zM10 6l5 3-5 3z') + st('M16 5v14', 2.2) + fl('M4 15h14v4H4z'));
  I.add('clock19', st('M12 4.5a8 8 0 1 0 .01 0z', 1.8) + st('M12 8v4.5l3 2', 2) + st('M9 2.5h6', 1.8));
  I.add('mega19', st('M3 5h18v14H3z', 1.6) + st('M12 5v14M3 12h18', 1.1) + fl('M6 8h3v2H6zM15 14h3v2h-3z'));

  const clk = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  UI.A.setMode = el => { const k = el.dataset.id; S().settings.mode = ['raid', 'swarm', 'dungeon', 'rush'].includes(k) ? k : 'sector'; LL.Save.save(); play('ui'); UI.showMenu(); };

  // ---------------- Deploy ----------------
  const RUSH_TXT = 'Commanders back to back, no minions. Every 3rd is an Apex, every 5th a raid boss from the tier below. +' + Math.round(R19.RUSH.xp * 100) + '% XP, +' + Math.round(R19.RUSH.xpPer * 100) + '% per boss.';
  const baseMenu = UI.showMenu;
  UI.showMenu = UI.showPrep = (...a) => {
    const sv = S(), rush = sv.settings.mode === 'rush';
    if (rush) sv.settings.mode = 'raid'; // the rush uses the raid tier panel and readout
    try { baseMenu(...a); } finally { if (rush) sv.settings.mode = 'rush'; }
    const modes = $q('#screens .dep3 .dmodes');
    if (modes && modes.insertAdjacentHTML) {
      if (rush) for (const b of modes.querySelectorAll('.dmode.on')) b.classList.remove('on');
      modes.insertAdjacentHTML('beforeend', '<button class="dmode rush19' + (rush ? ' on' : '') + '" data-act="setMode" data-id="rush"><span class="dmic">' + I.svg('rush19') + '</span><span class="dmt"><b>Boss Rush</b><small>Back-to-back commanders, no minions. Apex every 3rd, raid boss every 5th.</small><em>Best run <b class="num">' + (sv.progress.rushBest || 0) + ' bosses</b></em></span></button>');
    }
    if (rush) {
      const panel = $q('#screens .dep3 .dpanel');
      if (panel && panel.insertAdjacentHTML) panel.insertAdjacentHTML('afterbegin', '<div class="rushx19"><span class="rxi">' + I.svg('rush19') + '</span><div><b>Boss Rush</b><small>' + esc(RUSH_TXT) + ' +' + R19.RUSH.levels + ' levels after each kill. Extract or continue after every raid boss.</small></div></div>');
      const go = $q('#screens .dep3 .launch'); if (go && go.firstChild && go.firstChild.nodeType === 3) go.firstChild.textContent = 'Launch Boss Rush';
    }
    // Sector 10 takes two map slots plus an explainer slot
    const mega = $q('#screens .dep3 .dsect[data-id="' + R19.MEGA.id + '"]');
    if (mega && mega.classList) {
      mega.classList.add('mega19');
      const sc = LL.sector(R19.MEGA.id), un = LL.Save.sectorUnlocked(sc.id);
      mega.insertAdjacentHTML('afterend', '<div class="dsx19' + (un ? '' : ' locked') + '"><div class="dsxh">' + I.svg('mega19') + '<b>Mega map rules</b></div><ul>' +
        '<li><b>Twice the ground</b><span>' + R19.MEGA.W + '² field, ' + Math.round((R19.MEGA.W / 2400) ** 2 * 100) / 100 + '× the area of any sector.</span></li>' +
        '<li><b>More hostiles</b><span>+' + Math.round(R19.MEGA.spawn * 100) + '% spawn rate, cap ' + R19.MEGA.cap + ' (240 elsewhere).</span></li>' +
        '<li><b>More loot</b><span>×' + sc.reward + ' loot, 2 Mythics per commander cache, Cores ' + sc.loot.cores.join('–') + '.</span></li>' +
        '<li><b>Hostile ground</b><span>Slag channels and mag-rail lanes run together. Both burn or shove hostiles as well as you.</span></li></ul>' +
        (un ? '' : '<small class="note">Clear Sector 09 to open it.</small>') + '</div>');
    }
  };

  // ---------------- HUD: raid clock, Boss Rush chip, wave label ----------------
  const last = {};
  const put = (id, v) => { if (last[id] === v) return; const el = $(id); if (!el) return; last[id] = v; el.textContent = v; };
  let f = 0;
  const baseHUD = UI.updateHUD;
  UI.updateHUD = () => {
    baseHUD();
    if (G.state === 'menu' || !G.player) return;
    if (f++ % 6) return;
    const bb = $('bossbar'), t = R19.clock();
    if (bb && bb.querySelector && !$('raid-clock')) { const head = bb.querySelector('.bbhead'); if (head && head.insertAdjacentHTML) head.insertAdjacentHTML('beforeend', '<span id="raid-clock" class="hidden">' + I.svg('clock19') + '<b></b></span>'); }
    const rc = $('raid-clock');
    if (rc && rc.classList) {
      rc.classList.toggle('hidden', t === null);
      if (t !== null) { const b = rc.querySelector('b'); const v = clk(Math.ceil(t)); if (b && last.rc !== v) { last.rc = v; b.textContent = v; } rc.classList.toggle('warn', t <= 30); rc.classList.toggle('crit', t <= 10); }
    }
    if (G.rush) put('hud-wcap', 'BOSS ' + Math.max(1, G.rush.n));
  };
  const baseBuffs = UI.extraBuffs;
  UI.extraBuffs = (out, chip) => {
    if (baseBuffs) baseBuffs(out, chip);
    const Ru = G.rush; if (!Ru) return;
    const nx = R19.kind(Ru.n + 1), down = Ru.state === 'gap' ? Ru.n : Ru.n - 1;
    out.push(chip('#e2503a', I.svg('rush19'), 'BOSS RUSH', down + ' down · next ' + (nx === 'raid' ? 'RAID' : nx === 'apex' ? 'APEX' : 'CMDR'), (down % 5) / 5, nx === 'raid'));
  };

  // ---------------- Results ----------------
  const baseRes = UI.showResults;
  UI.showResults = r => {
    baseRes(r);
    const box = $q('#screens .res3 .stiles'); if (!box || !box.insertAdjacentHTML) return;
    const add = [];
    if (G.rush) add.push('<div class="stile red"><label>Bosses down</label><b class="num">' + G.run.bossKills + '</b></div>');
    if (G.raid && G.raid.expired) add.push('<div class="stile red"><label>Raid clock</label><b class="num">EXPIRED</b></div>');
    if (add.length) box.insertAdjacentHTML('afterbegin', add.join(''));
  };
})(window.LL);

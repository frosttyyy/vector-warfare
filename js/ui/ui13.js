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
        '<li><b>Hostile ground</b><span>Shells creep across the front in two marked rows. They hit hostiles as hard as you, so lead the crowd under them.</span></li></ul>' +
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
    out.push(chip('#e2503a', I.svg('rush19'), 'RUSH', down + ' down · next ' + (nx === 'raid' ? 'RAID' : nx === 'apex' ? 'APEX' : 'CMDR'), (down % 5) / 5, nx === 'raid'));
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

// =====================================================================================================
// v1.9 Tier 5 — Codex: Build Crafting tab (artifacts, specializations, mastery, presets, end-game XP) and
// Boss Rush / raid clock / Raid Tiers VI–X / Hollowline Front on Sectors & Bosses. Cards + key tables only.
// =====================================================================================================
(function (LL) {
  const UI = LL.UI, I = LL.Icons, U = LL.U, B = LL.B19, R19 = LL.M19, CP = UI.codexPages, cx = UI.cx;
  if (!CP || !cx || !B) return;
  const esc = U.esc, fmt = n => U.fmt(Math.round(n)), pc = x => Math.round(x * 100) + '%';
  const card = (col, icon, name, cls, txt, rows) => '<div class="ccard sm" style="--bc:' + col + '"><div class="cch"><span class="ccic" style="color:' + col + '">' + icon + '</span><div><b>' + esc(name) + '</b>' + (cls ? '<small class="cls">' + esc(cls) + '</small>' : '') + '</div></div><p>' + esc(txt) + '</p>' + (rows ? cx.kt(rows) : '') + '</div>';
  const OPN = id => ((LL.OPERATORS[id] || {}).name || id).toUpperCase();
  const WN = id => (LL.WEAPONS[id] || {}).name || id;
  const RN = r => LL.RARITY_NAME[r] || r;

  CP.build = () => {
    const arts = Object.entries(B.ARTS).map(([id, a]) => card(a.col, I.svg(a.icon), a.name, 'Artifact · ' + (a.minR === 2 ? 'Legendary+' : 'Rare+'), a.txt(1) + '.',
      [['Class', OPN(a.cls) + ': ' + a.clsT], ['Weapon', WN(a.wep) + ': ' + a.wepT]])).join('');
    const ranks = Object.entries(B.ART_RM).map(([r, m]) => [RN(r), '×' + m + ' · Lv.' + B.ART_MAX[r]]);
    const rowT = [1, 2, 3, 4].map(n => { const w = B.ROW[n]; return [['', 'Drills', 'Courses', 'Method', 'Capstone'][n], w.max + ' rank' + (w.max > 1 ? 's' : '') + ' × ' + w.cost + ' pt' + (w.req ? ' · ' + w.req + ' pts in tree' : '')]; });
    const specs = Object.entries(B.SPEC).map(([op, sp]) => {
      const o = LL.OPERATORS[op] || {}, col = o.color || 'var(--amber)', caps = sp.nodes.filter(n => n.row === 4);
      return '<div class="ccard sm" style="--bc:' + col + '"><div class="cch"><span class="ccic" style="color:' + col + '">' + (UI.opIcon ? UI.opIcon(op) : '') + '</span><div><b>' + esc(sp.name) + '</b><small class="cls">' + esc(OPN(op)) + ' · Specialization</small></div></div>' +
        cx.kt(caps.map(n => [n.n, n.d + '. With ' + B.node(op, B.formOf(n.id)).n + ': ' + B.FORM[B.formOf(n.id)][2]])) + '</div>';
    }).join('');
    const mile = Object.entries(B.SM_MILE).map(([sl, m]) => card('var(--line2)', I.slot ? I.slot(sl) : '', (LL.SLOT_NAME[sl] || sl), 'Slot Mastery', 'Milestones add ' + m[2] + ' at Lv.10 and Lv.20.'));
    return cx.sec('Artifacts', 'One equipped. Each has a scaling passive plus one class and one weapon synergy (LIVE when you deploy that class or Primary). Level with Fragments and Scrap; dismantle or Assemble from Fragments.') +
      '<div class="cgrid sm">' + card('var(--amber)', I.svg('frag19'), 'Artifact strength', 'Rarity · level · Resonance', 'Strength = rarity factor × (1 + 8% per level) × Resonance (+0.5% per Specialization level of the deployed operator, max +50%). Rarities run Rare to Mythic; no new rarity.', ranks) +
      card('var(--amber)', I.svg('frag19'), 'Fragments and drops', 'End-game runs', 'Raid cycles, Dungeon depth III+, Swarm wave 25+ and Extreme+ commanders can drop artifacts. Every end-game run pays Fragments; deaths pay half.', [['Assemble', B.ASSEMBLE + ' Fragments']]) + '</div>' +
      '<div class="cgrid sm">' + arts + '</div>' +
      cx.sec('Operator Specializations', 'One tree per class, fed by Operator XP (the account XP you earn while that class is deployed). Level ' + B.OP_MAX + ' max, one point per level, so a full tree is out of reach and builds choose. A Method (step III) strengthens the capstone beside it. One capstone at a time, and swapping is free.') +
      '<div class="cgrid sm">' + card('var(--amber)', UI.glyph('status'), 'Tree layout', 'All classes', 'Rows unlock by points spent in that tree.', rowT) + '</div>' +
      '<div class="cgrid sm">' + specs + '</div>' +
      cx.sec('Slot Mastery', 'Salvaging, auto-salvage and fusion inputs feed the slot they came from. Each level adds 1.5% to the stat values of every item in that slot (max Lv.' + (B.SM_MAX || 25) + ').') +
      '<div class="cgrid sm4">' + mile.join('') + '</div>' +
      cx.sec('Presets and End-game XP') + '<div class="cgrid sm">' +
      card('var(--amber)', UI.glyph('status'), 'Build presets', '3 slots · Armory Build tab', 'Saves operator, every equipped slot, Talismans and the artifact. Loading reports pieces you no longer own.') +
      card('var(--amber)', UI.glyph('status'), 'End-game XP', 'Up to ×6', 'Account, Command and Operator XP scale with what you clear.', [['Boss Raid', '+0.5 per tier, +0.25 per cycle'], ['Swarm', '+0.04 per wave past 15'], ['Dungeon', '+0.3 per depth past I'], ['Boss Rush', '+' + R19.RUSH.xp + ', +' + R19.RUSH.xpPer + ' per boss'], ['Push', '+0.1 each']]) + '</div>';
  };
  if (!UI.codexTabs.some(t => t[0] === 'build')) UI.codexTabs.splice(3, 0, ['build', 'Build Crafting']);

  if (CP.hostiles) { const base = CP.hostiles; CP.hostiles = () => {
    const C = R19.CLOCK, Ru = R19.RUSH, tiers = LL.RAID_TIERS.slice(5);
    const mega = LL.SECTORS.find(s => s.mega);
    return cx.sec('Boss Rush', 'Fifth mode. Bosses back to back with no minions; every kill grants levels and a short breather.') + '<div class="cgrid sm">' +
      card('var(--red)', I.svg('rush19'), 'Rotation', 'Boss Rush', 'Every 3rd boss is an Apex commander, every 5th a raid boss from your Deploy raid tier. Raid bosses grow with the commanders before them. After each raid boss: Extract or keep going.', [['Start', 'Run level ' + Ru.start], ['Per kill', '+' + Ru.levels + ' levels, ' + Ru.gap + 's gap'], ['XP', '+' + Ru.xp + ' end-game mul, +' + Ru.xpPer + ' per boss']]) +
      card('var(--red)', I.svg('clock19'), 'Raid clock', 'Boss Raid · per cycle', 'Every raid boss runs on its own clock. When it hits zero the run ends as a death. Raid bosses hit softer and carry less Hull to make the clock fair. Enrage starts ' + C.lead + 's before expiry.', [['Clock', 'Enrage time + ' + C.extra + 's'], ['Boss damage', pc(C.dmg)], ['Boss Hull', pc(C.hp)], ['Warnings', '30s · 10s']]) + '</div>' +
      cx.sec('Raid Tiers VI–X') + '<table class="ytab"><tr><th>Tier</th><th>Hull</th><th>Damage</th><th>Clock</th><th>Reward</th><th>Rec. Power</th></tr>' +
      tiers.map(t => '<tr><td><b>' + esc(t.name) + '</b></td><td class="num">×' + t.hp + '</td><td class="num">×' + t.dmg + '</td><td class="num">' + (t.enrage + C.extra) + 's</td><td class="num">×' + t.reward + '</td><td class="num">' + fmt(t.rec) + '</td></tr>').join('') + '</table>' +
      (mega ? cx.sec('Sector ' + mega.num + ' — ' + mega.name, 'Mega map: takes two Deploy slots.') + '<div class="cgrid sm">' +
        card('var(--hazard)', I.svg('mega19'), mega.name, 'Mega map · Tier ' + mega.tier, mega.desc, [['Field', R19.MEGA.W + ' × ' + R19.MEGA.W], ['Hostiles', '+' + pc(R19.MEGA.spawn) + ' spawns, cap ' + R19.MEGA.cap], ['Loot', '×' + mega.reward], ['Rec. Power', fmt(mega.rec)]]) +
        card('var(--hazard)', UI.glyph('status'), mega.hazardName, 'Hazard', mega.hazardTxt) +
        card('var(--amber)', UI.glyph('boss'), 'Commander armour', 'Every commander', 'Twelve armour plates ring each commander and shear off as its Hull drops. Exposed seams glow; below a third the core vents embers.') + '</div>' : '') +
      base();
  }; }
})(window.LL);

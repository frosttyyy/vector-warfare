// VECTOR WARFARE v1.3 — menu unification: Deploy, Skills / Ascension, Codex, Settings and the in-run modals
// (Pause, Extract / Push Deeper, Run Results) rebuilt on the Armory / Crates chamfered card language.
// Presentation only: every button reuses the existing UI.A actions and data-set handlers, so no game logic moves.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, I = LL.Icons, H = UI.h, A = UI.A, M = LL.Meta;
  const { show, esc, rc } = H;
  const S = () => LL.Save.data;
  const fmt = n => U.fmt(Math.round(n));
  const pct = x => Math.round(x * 100) + '%';
  const clock = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };

  // ---------- shared pieces ----------
  // Threat badge + two-bar comparison (your power vs the hostile threat, both scaled to the larger value)
  UI.tLabel = (p, t) => M.threatLabel(p, Math.max(1, t));
  UI.tBadge = (p, t) => { const [l, c] = UI.tLabel(p, t); return '<span class="tbadge" style="--tc:' + c + '">' + l + '</span>'; };
  UI.tBars = (p, t, lp, lt) => {
    const mx = Math.max(p, t, 1), [, c] = UI.tLabel(p, t);
    return '<div class="tbars"><div class="tbr"><label>' + (lp || 'You') + '</label><div class="tb"><i class="you" style="width:' + Math.max(2, p / mx * 100) + '%"></i></div><b class="num">' + fmt(p) + '</b></div>' +
      '<div class="tbr"><label>' + (lt || 'Threat') + '</label><div class="tb"><i style="width:' + Math.max(2, t / mx * 100) + '%;background:' + c + '"></i></div><b class="num">' + fmt(t) + '</b></div></div>';
  };
  const stat = (label, val, cls) => '<div class="stile' + (cls ? ' ' + cls : '') + '"><label>' + label + '</label><b class="num">' + val + '</b></div>';
  const seg = (r, max, cls) => '<div class="segbar ' + (cls || '') + '">' + Array.from({ length: max }, (_, i) => '<i class="' + (i < r ? 'on' : '') + '"></i>').join('') + '</div>';
  const tgl = (set, on, label, sub) => '<label class="tgl"><input type="checkbox" data-set="' + set + '"' + (on ? ' checked' : '') + '><span class="sw"></span><span class="tl"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span></label>';
  // v1.6: buttons (data-act segSet) instead of hidden radios; the lit segment is rendered from the saved value
  const segRadio = (name, set, opts, cur) => '<div class="segsel" role="radiogroup">' + opts.map(([v, n]) => '<button type="button" role="radio" aria-checked="' + (String(cur) === String(v)) + '" class="' + (String(cur) === String(v) ? 'on' : '') + '" data-act="segSet" data-set="' + set + '" data-v="' + v + '">' + n + '</button>').join('') + '</div>';
  A.segSet = el => UI.onSetting({ dataset: { set: el.dataset.set }, value: el.dataset.v, checked: true });
  UI.h4 = { stat, seg, tgl, segRadio };

  // Operator class glyphs (24×24, stroke-based like the slot icons)
  const OPG = {
    deadeye: '<circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5" stroke="currentColor" stroke-width="1.8"/>',
    vulcan: '<path d="M3 8h13l3 2v4l-3 2H3z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M5 10.3h10M5 13.7h10" stroke="currentColor" stroke-width="1.3"/><path d="M19.5 9.5l3-1.5M19.5 12h3M19.5 14.5l3 1.5" stroke="currentColor" stroke-width="1.5"/><path d="M7 16v4h4" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    bulwark: '<path d="M12 2l8 3v6.5c0 5-3.6 8.6-8 10.5-4.4-1.9-8-5.5-8-10.5V5z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 9h8M8 12.5h8M10 16h4" stroke="currentColor" stroke-width="1.6"/>',
    spectre: '<path d="M3 13L12 3l9 10-9 8z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 3v18M7.5 8.5L12 13l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.4"/>'
  };
  UI.opIcon = id => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (OPG[id] || OPG.deadeye) + '</svg>';
  // Skill-tree and hostile glyphs
  const GL = {
    dmg: '<path d="M4 12h12M12 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19 5v14" stroke="currentColor" stroke-width="2"/>',
    hull: '<path d="M12 2l8 3v7c0 4.6-3.4 8-8 10-4.6-2-8-5.4-8-10V5z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.8"/>',
    armor: '<path d="M4 5h16v6c0 5-4 8-8 10-4-2-8-5-8-10z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 10h16" stroke="currentColor" stroke-width="1.4"/>',
    crit: '<path d="M12 2l2.6 7.4H22l-6 4.6 2.3 7.5L12 17l-6.3 4.5L8 14 2 9.4h7.4z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    dash: '<path d="M3 7h8M2 12h11M3 17h8" stroke="currentColor" stroke-width="1.8"/><path d="M13 5l8 7-8 7z" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    magnet: '<path d="M6 3v8a6 6 0 0012 0V3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M4 3h4M16 3h4" stroke="currentColor" stroke-width="2.2"/>',
    reroll: '<path d="M19 8A8 8 0 005 9M5 16a8 8 0 0014-1" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M19 3v5h-5M5 21v-5h5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    scrap: '<path d="M4 8l8-5 8 5v8l-8 5-8-5z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 8l8 5 8-5M12 13v8" fill="none" stroke="currentColor" stroke-width="1.4"/>',
    luck: '<path d="M12 3l9 9-9 9-9-9z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8l4 4-4 4-4-4z" fill="currentColor"/>',
    start: '<path d="M4 20V4h11l-2 4 2 4H4" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    amp: '<path d="M12 2v20M4 7l8-5 8 5M4 17l8 5 8-5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    relic: '<path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    core: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3" stroke="currentColor" stroke-width="1.6"/>',
    hostile: '<path d="M12 3l9 16H3z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 9v5M12 16.5v1.5" stroke="currentColor" stroke-width="2"/>',
    boss: '<path d="M3 7l4 4 5-7 5 7 4-4-2 12H5z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 19h14" stroke="currentColor" stroke-width="2"/>',
    status: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 6v7l4 3" fill="none" stroke="currentColor" stroke-width="1.8"/>'
  };
  UI.glyph = k => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (GL[k] || GL.core) + '</svg>';
  // hostile silhouettes keyed by enemy id (fallback triangle)
  const EG = {
    skitterer: '<path d="M12 4l6 8-6 8-6-8z" fill="currentColor"/><path d="M4 8l4 3M20 8l-4 3M4 16l4-3M20 16l-4-3" stroke="currentColor" stroke-width="1.5"/>',
    rammer: '<path d="M3 12l7-7h8v14h-8z" fill="currentColor"/><path d="M18 9h3v6h-3" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    hulk: '<rect x="4" y="6" width="16" height="13" fill="currentColor"/><circle cx="12" cy="6" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    aegis: '<path d="M6 4h9l4 8-4 8H6z" fill="currentColor"/><path d="M19 3c3 5 3 13 0 18" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    sniper: '<path d="M2 12h14" stroke="currentColor" stroke-width="2.4"/><circle cx="18" cy="12" r="3.5" fill="currentColor"/><path d="M6 8v8" stroke="currentColor" stroke-width="1.6"/>',
    hopper: '<circle cx="12" cy="13" r="6" fill="currentColor"/><path d="M8 7l-2-4M16 7l2-4" stroke="currentColor" stroke-width="1.8"/>',
    medic: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v10M7 12h10" stroke="currentColor" stroke-width="2.6"/>',
    stalker: '<path d="M12 3l7 18-7-5-7 5z" fill="currentColor"/>',
    turret: '<rect x="5" y="11" width="14" height="9" fill="currentColor"/><path d="M12 11V4M9 4h6" stroke="currentColor" stroke-width="2"/>',
    brood: '<circle cx="12" cy="12" r="6" fill="currentColor"/><circle cx="4" cy="5" r="2" fill="currentColor"/><circle cx="20" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="21" r="2" fill="currentColor"/>',
    sapper: '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="currentColor" stroke-width="1.8"/>',
    microdrone: '<path d="M12 6l5 6-5 6-5-6z" fill="currentColor"/>'
  };
  const enemyIcon = id => (UI.enemyGlyph && UI.enemyGlyph(id)) || '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (EG[id] || GL.hostile) + '</svg>';

  // evaluate a readout as if a different sector were selected (synchronous swap, restored immediately)
  const withSector = (id, fn) => { const pr = S().progress, keep = pr.sector; pr.sector = id; try { return fn(); } finally { pr.sector = keep; } };
  const withDiff = (k, fn) => { const st = S().settings, keep = st.difficulty; st.difficulty = k; try { return fn(); } finally { st.difficulty = keep; } };

  // ======================= DEPLOY =======================
  const MODES = [
    ['sector', 'Sector Ops', 'portal', 'Wave-based survival with commanders every 5 waves.'],
    ['swarm', 'Swarm Mode', 'swarm', 'Every wave lands at once as a full encirclement.'],
    ['dungeon', 'Dungeon Expedition', 'dungeon', 'Sealed rooms, shrines and a Boss Sanctum per floor.'],
    ['raid', 'Boss Raid', 'raid', 'One raid-class hull, lieutenants and an enrage clock.']
  ];
  function modeStat(k, sv) {
    if (k === 'sector') return 'Best wave <b class="num">' + ((sv.stats && sv.stats.bestWave) || 0) + '</b>';
    if (k === 'swarm') return 'Best wave <b class="num">' + (sv.progress.swarmBest || 0) + '</b>';
    if (k === 'dungeon') return 'Deepest <b class="num">' + (sv.progress.dungeon.best ? 'Depth ' + LL.Dungeon.ROMAN[Math.min(5, sv.progress.dungeon.best)] : '—') + '</b>';
    const n = Object.keys(sv.progress.raid.cleared || {}).length; return 'Tiers cleared <b class="num">' + n + ' / ' + LL.RAID_TIERS.length + '</b>';
  }
  function readoutHTML(pw, raid) {
    if (raid) {
      const t = M.raidTier(), rr = M.raidReadout ? M.raidReadout(pw) : { p: pw, t: Math.round(t.rec * M.difficulty().hp) };
      return '<div class="rdo"><div class="rdo-h"><label>Raid Threat</label>' + UI.tBadge(rr.p, rr.t) + '</div>' + UI.tBars(rr.p, rr.t, 'Power', 'Hull') +
        '<div class="rdo-k"><span>Enrage <b class="num">' + clock(t.enrage) + '</b></span><span>Rewards <b class="num">×' + t.reward + '</b></span></div></div>';
    }
    const r = M.readout(M.portalWave(pw));
    return '<div class="rdo"><div class="rdo-h"><label>Wave ' + r.w0 + ' Entry</label>' + UI.tBadge(r.entryP, r.entryT) + '</div>' + UI.tBars(r.entryP, r.entryT) +
      '<div class="rdo-h" style="margin-top:12px"><label>Projected Wave ' + r.w10 + '</label>' + UI.tBadge(r.midP, r.midT) + '</div>' + UI.tBars(r.midP, r.midT) +
      '<p class="note">Projection: ~' + LL.PROJ.lvPerWave + ' level-ups per wave, evolutions from wave ' + LL.PROJ.evoWave + ', gear procs ×' + M.gearAmp().toFixed(2) + '.</p></div>';
  }
  function sectorCard(sc, sv, pw) {
    const un = LL.Save.sectorUnlocked(sc.id), on = sv.progress.sector === sc.id, pr = sv.progress.sectors[sc.id] || {};
    const r = withSector(sc.id, () => M.readout(1));
    return '<button class="dsect' + (on ? ' on' : '') + (un ? '' : ' locked') + '" data-act="setSector" data-id="' + sc.id + '"' + (un ? '' : ' disabled') + ' style="--sa:' + sc.floor.accent + ';--sb:' + sc.floor.base + '">' +
      '<div class="dsart"><span class="dsnum">' + sc.num + '</span><i></i>' + (pr.cleared ? '<em class="okc">CLEARED</em>' : '') +
      (sc.hazardName ? '<span class="dshz" title="' + esc(sc.hazardTxt || '') + '">' + esc(sc.hazardName) + '</span>' : '') + '</div>' +
      '<div class="dsbody"><div class="dshead"><b>' + esc(sc.name) + '</b>' + (un ? UI.tBadge(r.midP, r.midT) : '<span class="tbadge lk">LOCKED</span>') + '</div><small>' + esc(sc.desc) + '</small>' +
      (un ? UI.tBars(r.midP, r.midT, 'W' + r.w10 + ' You', 'W' + r.w10 + ' Threat') + '<div class="dsk"><span>Best wave <b class="num">' + (pr.best || 0) + '</b></span><span>Loot <b class="num">×' + sc.reward + '</b></span>' + (sc.tier ? '<span>Rec <b class="num">' + fmt(sc.rec) + (sc.tier >= 6 ? '+' : '') + '</b></span>' : '') + '</div>'
        : '<div class="lockmsg">Clear Sector ' + LL.sector(sc.unlock).num + ' (extract after a commander kill)</div>') + '</div></button>';
  }
  function diffCard(k, v, sv, pw) {
    const un = LL.Save.diffUnlocked(k, pw), g = LL.DIFF_GATES[k], on = sv.settings.difficulty === k;
    const r = un ? withDiff(k, () => M.readout(M.portalWave(pw))) : null;
    const eff = M.effHp ? M.effHp(v) : v.hp;
    return '<button class="ddiff' + (on ? ' on' : '') + (un ? '' : ' locked') + '" data-act="setDiff" data-id="' + k + '"' + (un ? '' : ' disabled') + ' title="' + esc(v.desc) + '">' +
      '<div class="ddh"><b>' + esc(v.name) + '</b>' + (r ? UI.tBadge(r.midP, r.midT) : '<span class="tbadge lk">LOCKED</span>') + '</div>' +
      '<div class="ddk"><span><i>Hull</i>×' + (+eff).toFixed(1) + '</span><span><i>Dmg</i>×' + (v.dmg || 1).toFixed(2) + '</span><span><i>Cmdr DR</i>' + pct((v.armor || LL.BOSS_ARMOR) + 0.04) + '</span><span><i>Loot</i>×' + v.scrap + '</span></div>' +
      (un ? '' : '<small class="ddlock">Clear ' + LL.DIFFICULTIES[g.clear].name + ' or Power ' + fmt(g.power) + '</small>') + '</button>';
  }
  function nodeTrack(items) { return '<div class="ntrack">' + items.map((n, i) => (i ? '<i class="nlink' + (n.lit ? ' on' : '') + '"></i>' : '') + n.html).join('') + '</div>'; }
  function modePanel(sv, pw) {
    const m = sv.settings.mode;
    if (m === 'dungeon') {
      const nodes = [1, 2, 3, 4, 5].map(n => {
        const un = LL.Save.depthUnlocked(n), on = (sv.settings.depth || 1) === n, cl = sv.progress.dungeon.cleared[n];
        return { lit: un, html: '<button class="nnode' + (on ? ' on' : '') + (un ? '' : ' locked') + (cl ? ' done' : '') + '" data-act="setDepth" data-id="' + n + '"' + (un ? '' : ' disabled') + '><b>' + LL.Dungeon.ROMAN[n] + '</b><small>' + (un ? (cl ? 'CLEARED' : (7 + n) + '–' + Math.min(12, 8 + n) + ' rooms') : 'LOCKED') + '</small></button>' };
      });
      return '<div class="dpanel"><div class="dph">' + I.svg('dungeon') + '<div><b>Expedition Depth</b><small>Hostiles scale with your live Power (×Power^' + LL.Dungeon.ADAPT[sv.settings.difficulty] + ') and each floor below. Push Deeper after the Sanctum boss to descend.</small></div></div>' + nodeTrack(nodes) +
        (UI.pactsHTML ? '<div class="dpacts">' + UI.pactsHTML() + '</div>' : '') + '</div>';
    }
    if (m === 'raid') {
      const tiers = LL.RAID_TIERS.map(t => {
        const un = LL.Save.raidUnlocked(t.id), on = sv.settings.raidTier === t.id, best = sv.progress.raid.best[t.id] || 0;
        const rr = M.raidReadout ? M.raidReadout(pw, t) : { p: pw, t: Math.round(t.rec * M.difficulty().hp) };
        return '<button class="rtier' + (on ? ' on' : '') + (un ? '' : ' locked') + '" data-act="setRaid" data-id="' + t.id + '"' + (un ? '' : ' disabled') + '>' +
          '<div class="ddh"><b>' + esc(t.name.split(' — ')[0]) + '</b>' + (un ? UI.tBadge(rr.p, rr.t) : '<span class="tbadge lk">LOCKED</span>') + '</div><small class="rtn">' + esc(t.name.split(' — ')[1] || '') + '</small>' +
          '<div class="mtr"><i style="width:' + best + '%"></i></div><div class="ddk"><span><i>Best</i>' + best + '%</span><span><i>Enrage</i>' + clock(t.enrage) + '</span><span><i>Loot</i>×' + t.reward + '</span>' + (sv.progress.raid.cleared[t.id] ? '<span class="okc">CLEARED</span>' : '') + '</div></button>';
      }).join('');
      return '<div class="dpanel"><div class="dph">' + I.svg('raid') + '<div><b>Raid Tier</b><small>' + LL.RAID.segments + '-segment hull. Lieutenants deploy at 75 / 50 / 25% and cut the Crucible\'s damage taken by 75% while alive. Rewards are secured even if you fall.</small></div></div><div class="rtiers">' + tiers + '</div></div>';
    }
    const nodes = LL.PORTAL_WAVES.map(w => {
      const open = M.portalOpen(w, pw), on = M.portalWave(pw) === w, need = Math.ceil(LL.PORTAL_GATE * M.threat(w));
      return { lit: open, html: '<button class="nnode' + (on ? ' on' : '') + (open ? '' : ' locked') + '" data-act="setPortal" data-id="' + w + '"' + (open ? '' : ' disabled') + '><b class="num">W' + w + '</b><small>' + (w === 1 ? 'STANDARD' : open ? '+' + M.portalLevels(w) + ' LV' : fmt(need) + ' PWR') + '</small></button>' };
    });
    return '<div class="dpanel"><div class="dph">' + I.svg('portal') + '<div><b>Insertion wave</b><small>' + (m === 'swarm' ? 'Swarm best: wave ' + (sv.progress.swarmBest || 0) + '. ' : '') + 'Drop into later waves at Power ≥ ' + pct(LL.PORTAL_GATE) + ' of that wave\'s Threat; skipped waves pay out as level-ups.</small></div></div>' + nodeTrack(nodes) +
      '<button class="tgl btnlike' + (sv.settings.autoDraftPortal ? ' on' : '') + '" data-act="toggleAutoDraft"><span class="sw"></span><span class="tl"><b>Auto-Draft Starting Levels</b><small>Resolve portal levels instantly</small></span></button></div>';
  }
  function opCard(o, sv) {
    const un = LL.Save.opUnlocked(o.id), on = sv.armory.operator === o.id;
    return '<div class="dop' + (on ? ' on' : '') + (un ? '' : ' locked') + '" style="--oc:' + o.color + '"><div class="doph"><span class="dopic">' + UI.opIcon(o.id) + '</span><div><b>' + esc(o.name) + '</b><small>' + esc(o.rig) + '</small></div>' + (on ? '<span class="tbadge" style="--tc:' + o.color + '">ACTIVE</span>' : '') + '</div>' + (UI.opProfile ? UI.opProfile(o) : '') +
      '<div class="perk sig"><span class="ptier">BASE</span><b>Class bonus</b><small>' + esc(o.desc) + '</small></div>' +
      (o.trait ? '<div class="perk tac" style="border-left-color:' + o.color + '"><span class="ptier">TRAIT</span><b>Active Trait</b><small>' + esc(o.trait) + '</small></div>' : '') + (UI.abilHTML ? UI.abilHTML(o) : '') +
      (un ? '<button class="btn small' + (on ? ' primary' : '') + '" data-act="setOp" data-id="' + o.id + '"' + (on ? ' disabled' : '') + '>' + (on ? 'Deployed' : 'Select') + '</button>'
        : '<button class="btn small" data-act="buyOp" data-id="' + o.id + '"' + (sv.account.scrap < o.cost ? ' disabled' : '') + '>Unlock · ' + fmt(o.cost) + ' Scrap</button><small class="note">or Account Lv.' + o.unlockLv + '</small>') + '</div>';
  }
  UI.showMenu = UI.showPrep = () => {
    G.state = 'menu'; UI.showHUD(false); UI.tab = 'deploy';
    const sv = S(), pw = UI.livePower();
    if (!LL.Save.diffUnlocked(sv.settings.difficulty, pw)) { sv.settings.difficulty = Object.keys(LL.DIFFICULTIES).filter(k => LL.Save.diffUnlocked(k, pw)).pop() || 'standard'; LL.Save.save(); }
    const raid = sv.settings.mode === 'raid', m = sv.settings.mode;
    const ok = LL.Save.diffUnlocked(sv.settings.difficulty, pw) && LL.Save.sectorUnlocked(sv.progress.sector) && (!raid || LL.Save.raidUnlocked(sv.settings.raidTier));
    const modes = MODES.map(([k, n, ic, d]) => '<button class="dmode' + (m === k ? ' on' : '') + '" data-act="setMode" data-id="' + k + '"><span class="dmic">' + I.svg(ic) + '</span><span class="dmt"><b>' + n + '</b><small>' + d + '</small><em>' + modeStat(k, sv) + '</em></span></button>').join('');
    const wi = LL.Meta.weaponItem ? LL.Meta.weaponItem() : null, wid = M.startWeapon();
    const prim = '<div class="dprim"><span class="g">' + (wi ? I.item(wi) : I.weapon(wid)) + '</span><div><label class="cap">Primary</label><b>' + esc(LL.WEAPONS[wid].name) + '</b>' + (wi ? UI.badges(wi, true) : '') + '<small class="note">Targeting: ' + ({ auto: 'Full Auto', autofire: 'Auto-Fire / Manual Aim', manual: 'Full Manual' })[sv.settings.aimMode] + '</small></div></div>';
    const launchTxt = raid ? 'Launch Raid' : m === 'dungeon' ? 'Launch Expedition' : m === 'swarm' ? 'Launch Swarm' : 'Launch Run';
    show('<div class="frame wide dep3"><div class="dhead"><h2>Deploy</h2><div class="dpow"><label>Loadout Power</label><b class="num">' + fmt(pw) + '</b></div></div>' +
      '<div class="dmodes">' + modes + '</div>' +
      '<div class="dgrid"><div class="dmain">' +
      '<label class="cap">Sector</label><div class="dsectors">' + LL.SECTORS.map(sc => sectorCard(sc, sv, pw)).join('') + '</div>' +
      '<label class="cap">Difficulty</label><div class="ddiffs">' + Object.entries(LL.DIFFICULTIES).map(([k, v]) => diffCard(k, v, sv, pw)).join('') + '</div>' +
      modePanel(sv, pw) + '</div>' +
      '<aside class="dside"><div class="dcard"><label class="cap">Readout</label>' + readoutHTML(pw, raid) + '</div><div class="dcard">' + prim + '</div>' +
      '<button class="btn primary launch" data-act="launch"' + (ok ? '' : ' disabled') + '>' + launchTxt + '<small>' + esc(LL.sector(sv.progress.sector).name) + ' · ' + esc(M.difficulty().name) + '</small></button></aside></div>' +
      '<label class="cap" style="margin-top:18px">Operator</label><div class="dops">' + Object.values(LL.OPERATORS).map(o => opCard(o, sv)).join('') + '</div></div>', '', true);
    const g = sv.grants; // v1.2 one-time Starter Supply Grant notice (kept from ui3)
    if (g && g.v12 && !g.v12Seen) { g.v12Seen = true; LL.Save.save(); UI.toast('Starter Supply Grant: +' + U.fmt(LL.STARTER_GRANT.scrap) + ' Scrap, +' + LL.STARTER_GRANT.keys + ' Keys'); LL.Audio.play('perk'); }
  };

  // ======================= SKILLS + CORE ASCENSION =======================
  const BRANCHES = [['Offense', ['dmg', 'crit']], ['Survival', ['hull', 'armor']], ['Mobility', ['dash', 'magnet']], ['Logistics', ['reroll', 'scrap', 'luck', 'start']]];
  const totalTxt = (n, r) => { const m = /^([+\-])?(\d+(?:\.\d+)?)(%?)\s*(.*)$/.exec(n.desc); return m && r ? (m[1] || '+') + (Math.round(+m[2] * r * 10) / 10) + m[3] + ' ' + m[4] : r ? 'Rank ' + r : 'Not invested'; };
  function skillNode(n) {
    const r = LL.Save.rank(n.id), can = M.canRank(n.id), mx = r >= n.max;
    return '<div class="snode' + (mx ? ' max' : r ? ' part' : '') + '"><div class="snh"><span class="sic">' + UI.glyph(n.id) + '</span><div><b>' + esc(n.name) + '</b><small>' + esc(n.desc) + ' per rank</small></div><span class="srank num">' + r + '<small>/' + n.max + '</small></span></div>' +
      seg(r, n.max) + '<div class="stot"><label>Current</label><span>' + esc(totalTxt(n, r)) + '</span></div>' +
      '<button class="btn small' + (can ? ' primary' : '') + '" data-act="rank" data-id="' + n.id + '"' + (can ? '' : ' disabled') + '>' + (mx ? 'Maxed' : 'Invest 1 point') + '</button></div>';
  }
  function ascDash() {
    const Asc = LL.Ascend, un = Asc.unlocked(), y = Asc.yieldCores(), d = Asc.data(), sv = S();
    const prog = Math.max(Math.min(1, (sv.progress.dungeon.best || 0) / 3), Math.min(1, sv.account.level / 15));
    const nodes = Object.entries(Asc.NODES).map(([k, n]) => { const r = Asc.rank(k), mx = r >= n.max;
      return '<div class="snode asc' + (mx ? ' max' : r ? ' part' : '') + '"><div class="snh"><span class="sic">' + UI.glyph(k) + '</span><div><b>' + esc(n.name) + '</b><small>' + esc(n.desc) + '</small></div><span class="srank num">' + r + '<small>/' + n.max + '</small></span></div>' + seg(r, n.max, 'my') +
        '<button class="btn small' + (r < n.max && Asc.free() > 0 ? ' primary' : '') + '" data-act="ascNode" data-id="' + k + '"' + (r < n.max && Asc.free() > 0 ? '' : ' disabled') + '>' + (mx ? 'Maxed' : 'Invest 1 Core') + '</button></div>'; }).join('');
    return '<section class="ascdash"><div class="asch"><span class="ascore">' + UI.glyph('core') + '</span><div><h3>Core Ascension</h3><small>' + (un ? 'Prestige: reset Account Level, Scrap and the Skill Tree for Ascension Cores. Crates, Keys, Designs, progress and Legendary/Mythic gear are kept.' : 'Unlocks after clearing Dungeon Depth III or reaching Account Lv.15.') + '</small></div></div>' +
      '<div class="ascstats">' + stat('Free Cores', Asc.free(), 'my') + stat('Total Cores', d.cores) + stat('Ascensions', d.count) + stat('Ascend Yield', '+' + y, y ? 'ok' : '') + '</div>' +
      (un ? '' : '<div class="ascprog"><label class="cap">Unlock progress</label><div class="mtr my"><i style="width:' + Math.round(prog * 100) + '%"></i></div><small class="note">Depth ' + (sv.progress.dungeon.best || 0) + ' / III · Account Lv.' + sv.account.level + ' / 15</small></div>') +
      '<div class="snodes three">' + nodes + '</div>' +
      '<div class="ascfoot"><small class="note">1 Core per 5 account levels above 10.</small><button class="btn danger" data-act="ascend"' + (un && y > 0 ? '' : ' disabled') + '>' + (UI.ascArm ? 'Click again to ascend (irreversible)' : 'Ascend · +' + y + ' Core' + (y === 1 ? '' : 's')) + '</button></div></section>';
  }
  UI.ascDash = ascDash; // v1.4: reused by the Foundry Skill Tree screen in ui5.js
  UI.showSkills = () => {
    G.state = 'menu'; UI.tab = 'skills';
    const tot = LL.Save.perkTotal(), spent = LL.Save.perkSpent(), free = tot - spent;
    const known = new Set(BRANCHES.flatMap(b => b[1]));
    const branches = BRANCHES.map(([n, ids]) => [n, ids.map(id => LL.SKILLS.find(s => s.id === id)).filter(Boolean)]);
    const extra = LL.SKILLS.filter(s => !known.has(s.id)); if (extra.length) branches.push(['Field', extra]);
    const cols = branches.map(([n, list]) => { const inv = list.reduce((a, s) => a + LL.Save.rank(s.id), 0), mx = list.reduce((a, s) => a + s.max, 0);
      return '<div class="sbranch"><div class="sbh"><b>' + n + '</b><span class="num">' + inv + ' / ' + mx + '</span></div>' + list.map((s, i) => (i ? '<i class="slink' + (LL.Save.rank(list[i - 1].id) ? ' on' : '') + '"></i>' : '') + skillNode(s)).join('') + '</div>'; }).join('');
    show('<div class="frame wide sk3"><div class="dhead"><h2>Foundry Skill Tree</h2><div class="skpts"><div class="dpow"><label>Perk Points</label><b class="num" style="color:var(--green)">' + free + '<small> / ' + tot + '</small></b></div>' +
      '<div class="skmeter"><div class="mtr"><i style="width:' + (tot ? spent / tot * 100 : 0) + '%"></i></div><small class="note">' + spent + ' invested · 1 point per account level</small></div>' +
      '<button class="btn small danger" data-act="respec"' + (spent ? '' : ' disabled') + '>Refund all</button></div></div>' +
      '<div class="sbranches">' + cols + '</div>' + ascDash() + '<div class="row" style="margin-top:16px"><button class="btn" data-act="menu">Back</button></div></div>', '', true);
  };

  // ======================= CODEX =======================
  UI.codexTabs = [['weapons', 'Weapons & Evolutions'], ['gear', 'Sets & Uniques'], ['hostiles', 'Enemies & Bosses'], ['mech', 'Statuses & Mechanics']];
  const LEGACY_TAB = { evo: 'weapons', syn: 'weapons', rarity: 'gear', sets: 'gear', uniques: 'gear', mods: 'gear', enemies: 'hostiles', bosses: 'hostiles', status: 'mech', classes: 'mech' };
  const sec = (t, sub) => '<div class="cxsec"><h3>' + t + '</h3>' + (sub ? '<small class="note">' + sub + '</small>' : '') + '</div>';
  const kt = rows => '<table class="ktab">' + rows.map(([k, v]) => '<tr><th>' + k + '</th><td class="num">' + v + '</td></tr>').join('') + '</table>';
  function weaponCard(w) {
    const g = w.sss ? 'sss' : w.ss ? 'ss' : w.sgrade ? 's' : null, l1 = (w.lv || [])[1], l5 = (w.lv || [])[5], e = LL.EVOLVED[w.evo];
    const rows = []; if (l1 && l1.dmg) rows.push(['Damage', l1.dmg + (l5 && l5.dmg ? ' → ' + l5.dmg : '')]); if (l1 && l1.cd) rows.push(['Cycle', l1.cd + 's' + (l5 && l5.cd ? ' → ' + l5.cd + 's' : '')]);
    if (l1 && l1.n) rows.push(['Volley', l1.n + (l5 && l5.n ? ' → ' + l5.n : '')]); if (w.range) rows.push(['Range', w.range]);
    // v1.7: large grade plate + rarity ("SSS-GRADE | MYTHIC UNIQUE"), SSS card gets the crimson / violet tint
    const pl = g ? (UI.gradePlate ? UI.gradePlate({ slot: 'weapon', weapon: w.id, grade: g, rarity: g === 's' ? null : 'mythic' }) : UI.gradeTag({ grade: g })) : '<span class="rtag mini rt-common">STANDARD</span>';
    return '<div class="ccard' + (g === 'sss' ? ' sss' : g === 'ss' ? ' ssc' : '') + '" style="--bc:' + (w.color || 'var(--line2)') + '"><div class="cch"><span class="ccic">' + I.weapon(w.id) + '</span><div><b' + (g === 'sss' ? ' class="r-sss"' : '') + '>' + esc(w.name) + '</b><div class="badges">' + pl + (g === 'ss' || g === 'sss' ? '<span class="hcraft">HANDCRAFTED</span>' : '') + (w.retired ? '<span class="rtag mini">RETIRED</span>' : '') + '</div>' + (w.cls ? '<small class="cls">' + esc(w.cls) + '</small>' : '') + '</div></div>' +
      '<p>' + esc(w.desc || '') + '</p>' + (rows.length ? kt(rows) : '') +
      (e ? '<div class="ccevo"><label class="cap">Evolution</label>' + LL.Drafts.recipeHTML(w.id) + '<small>' + esc(e.desc || '') + '</small></div>' : '') + '</div>';
  }
  function setCard(d) {
    return '<div class="ccard" style="--bc:' + d.color + '"><div class="cch"><span class="ccic" style="color:' + d.color + '">' + I.svg('set_' + d.icon + '_core') + '</span><div><b style="color:' + d.color + '">' + esc(d.name) + '</b><div class="badges mini"><span class="rtag mini rt-epic">EPIC+</span><span class="settag" style="--sc:' + d.color + '">SET</span></div></div></div>' +
      '<div class="cx-pieces">' + Object.entries(d.pieces).map(([sl, n]) => '<span class="piece">' + I.slot(sl) + esc(n) + '</span>').join('') + '<span class="piece">' + I.slot('weapon') + esc(LL.WEAPONS[d.wep].name) + '</span><span class="piece">' + I.svg(LL.B19.ARTS[d.art].icon) + esc(LL.B19.ARTS[d.art].name) + '</span>' + '</div>' +
      LL.Loadout.setTiers(d).map(([k2, t]) => '<div class="stb on"><span class="pc">' + k2 + '-PC</span>' + esc(t) + '</div>').join('') + '</div>';
  }
  function uniqueCard(u) {
    return '<div class="ccard uq" style="--bc:var(--mythic)"><div class="cch"><span class="ccic" style="color:var(--mythic)">' + I.slot(u.slot) + '</span><div><b class="r-mythic">' + esc(u.name) + '</b><div class="badges mini"><span class="rtag uq">MYTHIC UNIQUE</span></div></div></div>' +
      '<p>' + esc(u.desc) + '</p>' + kt([['Slot', LL.SLOT_NAME[u.slot]], ['Stat floor', '+' + Math.round(LL.UNIQUE_STAT.lo * 100) + '–' + Math.round(LL.UNIQUE_STAT.hi * 100) + '%']]) +
      '<div class="mchips">' + (u.kit || []).map(UI.modChip).join('') + '</div></div>';
  }
  function enemyCard(id, e) {
    return '<div class="ccard" style="--bc:' + e.color + '"><div class="cch"><span class="ccic" style="color:' + e.color + '">' + enemyIcon(id) + '</span><div><b>' + esc(e.name) + '</b><small class="cls">' + esc(e.role) + '</small></div></div>' +
      '<p>' + esc(e.desc) + '</p>' + kt([['Hull', e.hp + (e.shield ? ' + ' + e.shield + ' shield' : '')], ['Speed', e.spd], ['Damage', e.dmg], ['XP', e.xp]]) + '</div>';
  }
  function bossCard(b, kind) {
    return '<div class="ccard boss" style="--bc:' + b.color + '"><div class="cch"><span class="ccic" style="color:' + b.color + '">' + UI.glyph('boss') + '</span><div><b>' + esc(b.name) + '</b><small class="cls">' + kind + '</small></div></div>' +
      '<p>' + esc(b.desc) + '</p>' + kt([['Base Hull', fmt(b.hp)], ['Damage', b.dmg], ['Speed', b.spd]]) + '</div>';
  }
  const STATUS_TXT = { grav: 'Level I: ×0.7 move and −10% max Hull. Level II: ×0.5 move and −25% max Hull (bosses take 40% of the Hull cut).', rupture: '+6% damage taken per stack, up to 5 stacks.', corrode: '+20% damage taken.', bleed: 'Damage over time that scales with wave, stacks up to 8.', shock: '+12% damage taken while active.' };
  const stCard = (name, color, txt, tag) => '<div class="ccard sm" style="--bc:' + color + '"><div class="cch"><span class="ccic" style="color:' + color + '">' + UI.glyph('status') + '</span><div><b>' + esc(name) + '</b><small class="cls">' + tag + '</small></div></div><p>' + esc(txt) + '</p></div>';
  const PAGES = {
    weapons: () => sec('Arsenal', 'Max a weapon to Lv.5 while holding its paired Support Module; the next draft offers the evolution. S and SS weapons evolve only as your equipped Primary.') +
      '<div class="cgrid">' + Object.values(LL.WEAPONS).filter(w => !w.retired).map(weaponCard).join('') + '</div>' +
      sec('Synergies', 'One-time mechanical draft cards that change how a build plays.') + '<div class="cgrid sm">' + Object.values(LL.SYNERGIES).map(s => '<div class="ccard sm" style="--bc:var(--amber)"><div class="cch"><span class="ccic" style="color:var(--amber)">' + I.svg('servo') + '</span><div><b>' + esc(s.name) + '</b><small class="cls">Synergy</small></div></div><p>' + esc(s.desc) + '</p></div>').join('') + '</div>' +
      sec('Unpaired Support Modules') + '<div class="recipe cx-chips">' + Object.values(LL.PASSIVES).filter(p => !LL.pairsOf(p.id).length).map(p => '<span class="rb p">' + I.passive(p.id) + '<b>' + esc(p.name) + '</b><i>' + esc(p.tag) + '</i></span>').join('') + '</div>' +
      (Object.values(LL.WEAPONS).some(w => w.retired) ? sec('Retired', 'No longer offered in drafts or drops; existing blueprints still work.') + '<div class="cgrid">' + Object.values(LL.WEAPONS).filter(w => w.retired).map(weaponCard).join('') + '</div>' : ''), // v1.9: retired weapons carry the RETIRED tag
    gear: () => sec('Rarity & Equipment Grade', 'Rarity sets the stat curve and level cap. Grade is a separate classification on top.') +
      '<table class="ytab rtab"><tr><th>Tier</th><th>Stats</th><th>Max Lv</th><th>Perks</th></tr>' + LL.RARITIES.map(r => '<tr><td><span class="rtag mini rt-' + r + '">' + LL.RARITY_TAG[r] + '</span> <b class="' + rc(r) + '">' + LL.RARITY_NAME[r] + '</b></td><td class="num">×' + LL.RARITY_MUL[r].toFixed(2) + '</td><td class="num">' + LL.RARITY_MAXLVL[r] + '</td><td>' + esc(LL.RARITY_PERKS[r]) + '</td></tr>').join('') +
      '<tr><td><span class="gtag s">S-GRADE</span></td><td class="num">×' + LL.GRADES.s.mulBonus + '</td><td class="num">+' + LL.GRADES.s.lvlBonus + '</td><td>Any rarity. S-Grade and Apex Vault crates, 50-pull guarantee, wishlist.</td></tr>' +
      '<tr><td><span class="gtag ss">SS-GRADE</span></td><td class="num">×' + LL.GRADES.ss.mul + '</td><td class="num">' + LL.GRADES.ss.maxLvl + '</td><td>Forge only: weapons (' + LL.SS_FORGE.solar + ' Divine, ' + LL.SS_FORGE.voidc + ' Void, ' + U.fmt(LL.SS_FORGE.scrap) + ' Scrap) and one piece per gear slot (' + (LL.SS_GEAR_FORGE ? LL.SS_GEAR_FORGE.solar + ' Divine, ' + LL.SS_GEAR_FORGE.voidc + ' Void, ' + U.fmt(LL.SS_GEAR_FORGE.scrap) + ' Scrap + a Mythic of the slot' : '') + '). Always Mythic. Divine and Void ranks I–V.</td></tr></table>' +
      sec('Set Bonuses', 'Sets roll on Epic+ gear. Bonuses count the five gear pieces. The signature weapon and artifact join once you wear two of them.') + '<div class="cgrid">' + Object.values(LL.SETS).map(setCard).join('') + '</div>' +
      sec('Mythic Uniques', Math.round(LL.UNIQUE_CHANCE * 100) + '% of Mythic drops in a matching slot roll as the Unique. They replace the Awakened perk.') + '<div class="cgrid">' + Object.values(LL.UNIQUES).map(uniqueCard).join('') + '</div>' +
      sec('Gear Modifiers') + (UI.codexBody.mods ? UI.codexBody.mods() : ''),
    hostiles: () => sec('Hostiles', 'Base values at Medium, wave 1. Hull and damage grow every wave and with difficulty.') + '<div class="cgrid sm4">' + Object.entries(LL.ENEMIES).map(([id, e]) => enemyCard(id, e)).join('') + '</div>' +
      sec('Commanders', 'Every 5 waves. Guaranteed Epic+ gear (Legendary+ from wave 10). After the kill: Extract, or Push Deeper for +25% higher-rarity weighting.') + '<div class="cgrid">' + LL.BOSSES.filter(b => b.id !== 'crucible').map(b => bossCard(b, 'Commander')).join('') + '</div>' +
      sec('Raid & Apex') + '<div class="cgrid">' + LL.BOSSES.filter(b => b.id === 'crucible').map(b => bossCard(b, 'Raid Boss')).join('') +
      '<div class="ccard boss" style="--bc:var(--mythic)"><div class="cch"><span class="ccic" style="color:var(--mythic)">' + UI.glyph('boss') + '</span><div><b>APEX COMMANDER</b><small class="cls">Every ' + LL.APEX.every + ' waves</small></div></div><p>The scheduled commander returns as an Apex.</p>' +
      kt([['Hull', '×' + LL.APEX.hpMul], ['Extra DR', '+' + pct(LL.APEX.dr)], ['Cadence', pct(1 - LL.APEX.cadence) + ' faster'], ['Reward', '+' + LL.APEX.keys + ' Keys, +' + LL.APEX.designs + ' Designs, ' + LL.APEX.gear + ' Legendary+']]) + '</div>' +
      '<div class="ccard boss" style="--bc:var(--legendary)"><div class="cch"><span class="ccic" style="color:var(--legendary)">' + UI.glyph('boss') + '</span><div><b>MINI-BOSSES</b><small class="cls">Every 2–3 waves</small></div></div><p>Heavy Mortar Hulk, Bulkhead Breaker and Ram-Dozer: high-Hull elites with telegraphed rings, fans, slams and charges. Guaranteed Scrap and Weapon Designs.</p></div></div>' +
      (UI.durabilityHTML ? UI.durabilityHTML() : ''),
    mech: () => sec('Hostile Statuses') + '<div class="cgrid sm4">' + Object.entries(LL.Status.DEF).map(([k, d]) => stCard(d.name, d.color, STATUS_TXT[k] || d.desc || (d.take ? '+' + pct(d.take) + ' damage taken' + (d.max ? ' per stack, up to ' + d.max + ' stacks.' : '.') : ''), 'Status')).join('') +
      stCard('Scorched', '#ff7a2a', 'Burn damage over time; scales with wave and your damage.', 'Status') + stCard('Chilled / Frozen', '#c9ddd2', 'Chilled slows movement. Frozen stops non-boss hostiles entirely.', 'Status') + '</div>' +
      sec('Operator Debuffs', 'Cleansed by dashing or a Med-Pack.') + '<div class="cgrid sm4">' + Object.values(LL.Status.PDEF).map(d => stCard(d.name, d.color, d.desc, 'Debuff')).join('') + '</div>' +
      sec('Operator Classes') + '<div class="cgrid">' + Object.values(LL.OPERATORS).map(o => '<div class="ccard" style="--bc:' + o.color + '"><div class="cch"><span class="ccic" style="color:' + o.color + '">' + UI.opIcon(o.id) + '</span><div><b>' + esc(o.name) + '</b><small class="cls">' + esc(o.rig) + '</small></div></div><p>' + esc(o.desc) + '</p>' + (o.trait ? '<div class="perk tac" style="border-left-color:' + o.color + '"><span class="ptier">TRAIT</span><b>Active Trait</b><small>' + esc(o.trait) + '</small></div>' : '') + (UI.abilHTML ? UI.abilHTML(o) : '') + kt([['Unlock', o.unlockLv > 1 ? 'Lv.' + o.unlockLv + ' or ' + o.cost + ' Scrap' : 'Available']]) + '</div>').join('') + '</div>' +
      sec('Difficulty Scaling', 'Effective Hull includes hostile plating (flat damage reduction on regular hostiles).') +
      '<table class="ytab"><tr><th>Tier</th><th>Eff. Hull</th><th>Hostile DR</th><th>Damage</th><th>Density</th><th>Cmdr Hull</th><th>Cmdr DR</th><th>Loot</th></tr>' + Object.values(LL.DIFFICULTIES).map(d => '<tr><td><b>' + esc(d.name) + '</b></td><td class="num">×' + (M.effHp ? M.effHp(d) : d.hp).toFixed(1) + '</td><td class="num">' + pct(d.hostArmor || 0) + '</td><td class="num">×' + (d.dmg || 1).toFixed(2) + '</td><td class="num">×' + d.spawn + '</td><td class="num">×' + (d.boss || 1) + '</td><td class="num">' + pct((d.armor || LL.BOSS_ARMOR) + 0.04) + '</td><td class="num">×' + d.scrap + '</td></tr>').join('') + '</table>' +
      sec('Threat Readout', 'Threat badges compare your projected Power with the effective Hull, density and damage of the wave. LOW: Power ≥ 1.25× Threat · EVEN: 0.8–1.25× · HIGH: 0.5–0.8× · EXTREME: below 0.5×.')
  };
  UI.codexPages = PAGES; UI.cx = { sec, kt }; // v1.4: ui5.js adds the Tech-Part Mods page and the Sectors section
  UI.showCodex = back => {
    if (back) UI.back = back;
    if (G.state === 'menu') UI.tab = 'codex';
    let t = LEGACY_TAB[UI.codexTab] || UI.codexTab; if (!PAGES[t]) t = 'weapons'; UI.codexTab = t;
    const tabs = UI.codexTabs.map(([k, n]) => '<button class="atab' + (t === k ? ' on' : '') + '" data-act="codexTab" data-id="' + k + '">' + n + '</button>').join('');
    show('<div class="frame wide codex3"><div class="atabs"><h2>Codex</h2>' + tabs + '</div><div class="cxbody">' + PAGES[t]() + '</div><div class="row" style="margin-top:16px"><button class="btn" data-act="back">Back</button></div></div>', '', true);
  };

  // ======================= SETTINGS =======================
  const STABS = [['play', 'Gameplay'], ['controls', 'Controls'], ['display', 'Display'], ['audio', 'Audio'], ['drafts', 'Drafts'], ['salvage', 'Auto-Salvage'], ['data', 'Save Data']];
  UI.setTab = UI.setTab || 'play';
  A.setTab = el => { UI.setTab = el.dataset.id; UI.showSettings(); };
  const panel = (title, body, sub) => '<section class="spanel"><div class="sph"><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>' + body + '</section>';
  const slider = (label, set, min, max, step, val, id, unit, hint) => '<div class="srow2"><div class="srl"><b>' + label + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</div><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" data-set="' + set + '" value="' + val + '"><b class="num sval"' + (id ? ' id="' + id + '"' : '') + '>' + val + (unit || '') + '</b></div>';
  const STAB_BODY = {
    play: st => {
      const aim = [['auto', 'Full Auto', 'Weapons aim and fire at the highest threat: bosses in range, then the closest enemy.'], ['autofire', 'Auto-Fire / Manual Aim', 'Weapons fire on cooldown toward the mouse cursor.'], ['manual', 'Full Manual', 'Aim with the mouse, hold Left-Click to fire.']];
      return panel('Targeting Mode', '<div class="rmodes">' + aim.map(([k, n, d]) => '<label class="rmode' + (st.aimMode === k ? ' on' : '') + '"><input type="radio" name="aim" data-set="aim" value="' + k + '"' + (st.aimMode === k ? ' checked' : '') + '><b>' + n + '</b><small>' + d + '</small></label>').join('') + '</div>') +
        panel('Feel', slider('Screen shake', 'shake', 0, 100, 1, Math.round(st.shake * 100), null, '%') +
          slider('Projectile & VFX intensity', 'vfx', 25, 100, 5, Math.round((st.vfx || 1) * 100), 'vfxv', '%', 'Dims your projectiles, glows and particles. Hostile shots and telegraphs stay at full strength.') +
          '<div class="srow2"><div class="srl"><b>Game speed</b><small>' + UI.keyName('speed') + ' during a run</small></div>' + segRadio('spd', 'speed', [[1, '1×'], [2, '2×'], [3, '3×'], [4, '4×'], [5, '5×']], st.gameSpeed || 1) + '</div>');
    },
    controls: st => UI.controlsHTML(st), // v2.4.0, ui22.js
    display: st => panel('Resolution', (UI.displayHTML ? UI.displayHTML(st) : ''), 'Native / Auto caps the buffer at 1080p by default') +
      panel('Effects', '<div class="srow2"><div class="srl"><b>Glow & lighting</b></div>' + segRadio('glq', 'glowq', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], st.glowQ) + '</div>' +
        '<div class="srow2"><div class="srl"><b>Damage numbers</b></div>' + segRadio('dmn', 'dmgnums', [['on', 'On'], ['crits', 'Crits only'], ['off', 'Off']], st.dmgNums) + '</div>' +
        tgl('clarity', st.clarity, 'Combat clarity', 'One running damage number per target, and your own effects dim while hostile warnings are on the field.') + tgl('atmos', st.atmos, 'Battlefield detail', 'Wrecks, scorch marks and casings stay on the floor, and each sector has its own air and light.') + tgl('fps', st.showFps, 'Live FPS counter', 'Shows FPS, internal buffer and auto-quality')) +
      panel('Performance', tgl('gpufx', st.gpuFx !== false, 'GPU effects', 'Draws sparks, flames, smoke and pickups on the graphics card. Turn off if effects look wrong.') + tgl('dynres', st.dynRes !== false, 'Automatic sharpness', 'Lowers sharpness for a while when frames run late.')),
    audio: st => {
      const vol = (name, k, v, bus, note) => slider(name, k, 0, 100, 1, Math.round(v * 100), k === 'vol' ? 'volv' : null, '%', note).replace(/<\/div>$/, '') + '<i class="vu28" data-bus="' + bus + '"><b></b></i></div>', T = LL.Snd ? LL.Snd.TRACK : {}, cur = T[st.score] ? st.score : 'auto';
      return panel('Volume', vol('Master', 'vol', st.volume, 'master') + vol('Sound effects', 'volsfx', st.volSfx, 'sfx') + vol('Music', 'volmusic', st.volMusic, 'music') + vol('Menu music', 'volmenu', st.volMenu, 'menu') + vol('UI', 'volui', st.volUi, 'ui') + vol('Ambience', 'volamb', st.volAmb, 'amb') +
          tgl('mute', st.muted, 'Mute all', 'Silences everything without losing the volume levels')) +
        panel('Soundtrack', '<div class="rmodes score28">' + [['auto', 'Auto', 'Picks a track for each kind of fight.']].concat(Object.keys(T).filter(k => T[k].name).map(k => [k, T[k].name, T[k].note])).map(([k, n, d]) => '<label class="rmode' + (cur === k ? ' on' : '') + '"><input type="radio" name="score" data-set="score" value="' + k + '"' + (cur === k ? ' checked' : '') + '><b>' + n + '</b><small>' + d + '</small></label>').join('') + '</div>', 'A chosen track plays in every fight');
    },
    drafts: st => panel('Auto-Draft', (UI.autoDraftHTML ? UI.autoDraftHTML(st) : '')) +
      panel('Automation', tgl('autopick', st.autoPickMaxed, 'Auto-pick when build is maxed', 'Once only Field Repair / Scrap Cache remain, one is taken with a toast instead of pausing.') + tgl('autodraft', st.autoDraftPortal, 'Auto-draft Insertion wave levels', 'Resolve portal starting levels instantly at deploy.')),
    salvage: st => {
      const as = st.autoSalvage, sv = S();
      const wouldGo = sv.inventory.filter(i => !LL.Gear.isEquipped(sv, i.id) && LL.Gear.shouldAutoSalvage(i, st)).length;
      return panel('Smart Auto-Salvage', tgl('asOn', as.enabled, 'Enable auto-salvage on extraction', 'Equipped items are never touched.') +
        '<label class="cap">Salvage these rarities</label><div class="chips rchips">' + LL.RARITIES.map(r => '<label class="' + (as.rarities[r] ? 'on ' : '') + 'rt-' + r + '"><input type="checkbox" data-set="asr" value="' + r + '"' + (as.rarities[r] ? ' checked' : '') + '>' + LL.RARITY_NAME[r] + '</label>').join('') + '</div>' +
        '<label class="cap">Always keep items with these modifiers</label><div class="chips">' + Object.keys(LL.MODS).map(m => '<label class="' + (as.keepMods.includes(m) ? 'on' : '') + '"><input type="checkbox" data-set="askm" value="' + m + '"' + (as.keepMods.includes(m) ? ' checked' : '') + '>' + esc(LL.MODS[m].name) + '</label>').join('') + '</div>' +
        '<div class="grid2"><div><label class="cap">Keep names containing</label><input type="text" data-set="askn" placeholder="e.g. Last Ember, Kessler" value="' + esc(as.keepNames) + '"></div><div><label class="cap">Keep stat roll ≥ % (0 = off)</label><input type="number" min="0" max="100" data-set="askr" value="' + as.keepRollAbove + '"></div></div>' +
        '<div class="row" style="margin-top:12px"><button class="btn small" data-act="applySalvage"' + (wouldGo ? '' : ' disabled') + '>Apply rules to inventory now (' + wouldGo + ')</button></div>');
    },
    data: () => panel('Save Data', '<p class="note">Saves automatically on this device. Export a JSON backup before clearing browser data or moving to another computer.</p><div class="row"><button class="btn small" data-act="export">Export JSON</button><button class="btn small" data-act="import">Import JSON</button><input type="file" id="importFile" accept=".json,application/json" class="hidden">' +
      '<button class="btn small danger" data-act="resetSave">' + (UI.resetArm ? 'Click again to wipe' : 'Reset save') + '</button></div>')
  };
  UI.showSettings = back => {
    if (back) UI.back = back;
    const st = S().settings, t = STAB_BODY[UI.setTab] ? UI.setTab : 'play';
    const tabs = STABS.map(([k, n]) => '<button class="atab' + (t === k ? ' on' : '') + '" data-act="setTab" data-id="' + k + '">' + n + '</button>').join('');
    show('<div class="frame wide set3"><div class="atabs"><h2>Settings</h2>' + tabs + '</div><div class="spanels">' + STAB_BODY[t](st) + '</div><div class="row" style="margin-top:16px"><button class="btn" data-act="back">Back</button></div></div>', '', true); UI.meter28();
  };
  // live level under each volume control, only while the Audio tab is open
  let vu = 0; const taps = {};
  const meter = () => {
    const A = LL.Audio, l = document.querySelectorAll('.vu28'); vu = l.length ? requestAnimationFrame(meter) : 0; if (!A.ctx) return;
    for (const el of l) {
      const k = el.dataset.bus; let t = taps[k]; if (!t) { t = taps[k] = { a: A.ctx.createAnalyser(), v: 0 }; t.a.fftSize = 1024; t.d = new Float32Array(1024); (k === 'master' ? A.master : A.bus[k]).connect(t.a); }
      t.a.getFloatTimeDomainData(t.d); let p = 0; for (const x of t.d) p = Math.max(p, Math.abs(x)); t.v = Math.max(U.clamp((20 * Math.log10(p + 1e-5) + 54) / 54, 0, 1), t.v - 0.02); el.firstChild.style.transform = 'scaleX(' + t.v.toFixed(3) + ')';
    }
    if (!vu) for (const k in taps) { try { (k === 'master' ? A.master : A.bus[k]).disconnect(taps[k].a); } catch (err) { /* already gone */ } delete taps[k]; }
  };
  UI.meter28 = () => { if (!vu && document.querySelector('.vu28')) vu = requestAnimationFrame(meter); };
  // 1080p native cap toggle + live readout inside the v1.2 display block
  const baseDisplay = UI.displayHTML;
  UI.displayHTML = st => {
    const pr = devicePixelRatio || 1, phys = Math.round(innerWidth * pr) + '×' + Math.round(innerHeight * pr);
    return baseDisplay(st).replace('Matches this window exactly: ' + phys, (st.nativeCap !== false ? '1080p cap of ' : 'Uncapped: ') + phys + ' → ' + LL.Render.base().join('×')) +
      tgl('nativecap', st.nativeCap !== false, 'Cap Native / Auto at 1080p', 'Recommended on 4K / Retina displays. Render Scale still goes to 400% for extra sharpness.');
  };
  const baseSet2 = UI.onSetting2;
  UI.onSetting2 = (k, el, st) => {
    if (k === 'volsfx' || k === 'volui') { st[k === 'volsfx' ? 'volSfx' : 'volUi'] = U.clamp(el.value / 100, 0, 1); LL.Audio.applyVolume(); return true; }
    if (k === 'volmusic') { st.volMusic = U.clamp(el.value / 100, 0, 1); LL.Audio.applyVolume(); return true; }
    if (k === 'volmenu') { st.volMenu = U.clamp(el.value / 100, 0, 1); LL.Audio.applyVolume(); return true; }
    if (k === 'volamb') { st.volAmb = U.clamp(el.value / 100, 0, 1); LL.Audio.applyVolume(); return true; }
    if (k === 'score') { st.score = el.value; return true; }
    if (k === 'gpufx') { st.gpuFx = !!el.checked; return true; }
    if (k === 'dynres') { st.dynRes = !!el.checked; return true; }
    if (k === 'atmos') { st.atmos = !!el.checked; return true; }
    if (k === 'clarity') { st.clarity = !!el.checked; return true; }
    if (k === 'nativecap') { st.nativeCap = el.checked; LL.Render.resize(); return true; }
    if (k === 'vol') { const v = document.getElementById('volv'); if (v) v.textContent = el.value + '%'; }
    return baseSet2 ? baseSet2(k, el, st) : false;
  };

  // Codex: commander / raid / dungeon durability (v1.2 gates + v1.3 endgame scaling)
  UI.durabilityHTML = () => {
    const B = LL.BOSS_V12, V = LL.V13, D = LL.DIFFICULTIES;
    const row = (k, d) => '<tr><td><b>' + esc(d.name) + '</b></td><td class="num">×' + (d.boss || 1) + '</td><td class="num">' + pct((d.armor || LL.BOSS_ARMOR) + 0.04) + '</td><td>' + (V && V.endgame.includes(k) ? '(Power ÷ ThreatV)^' + (1.25 * V.bossAdapt[k]).toFixed(2) + ', cap ×' + V.bossCap : '(Power ÷ Threat)^' + B.adapt[k] + ', cap ×' + B.adaptCap) + '</td><td class="num">×' + (V ? V.floor[k] : 1.28) + '</td><td class="num">×' + (V ? V.sanctum[k] : B.dungeonMul) + '</td></tr>';
    return sec('Commander & Raid Durability', 'No single hit removes more than ' + pct(B.hitCap) + ' of a commander\'s Hull. Phase I holds at 50% until Phase II, which opens with a ' + B.phaseGuard + 's guard at ' + pct(B.phaseDR) + ' damage reduction.') +
      '<table class="ytab"><tr><th>Tier</th><th>Cmdr Hull</th><th>Cmdr DR</th><th>Power-adaptive Hull</th><th>Dungeon floor</th><th>Sanctum Hull</th></tr>' + Object.entries(D).map(([k, d]) => row(k, d)).join('') + '</table>' +
      '<table class="ytab"><tr><th>Raid Tier</th><th>Crucible Hull</th><th>Rec. Power</th><th>Adaptive (Medium / Hard)</th><th>Adaptive (Extreme+)</th><th>Enrage</th></tr>' + LL.RAID_TIERS.map((t, i) => '<tr><td><b>' + esc(t.name) + '</b></td><td class="num">×' + t.hp + '</td><td class="num">' + fmt(t.rec) + '</td><td class="num">' + (V && V.raidAdapt.low[i] ? '^' + (1.25 * V.raidAdapt.low[i]).toFixed(2) : 'off') + '</td><td class="num">' + (V ? '^' + (1.25 * V.raidAdapt.high[i]).toFixed(2) : 'off') + '</td><td class="num">' + clock(t.enrage) + '</td></tr>').join('') + '</table>';
  };

  // ======================= IN-RUN MODALS =======================
  const lootTile = (i, extra) => '<div class="ltile b-' + i.rarity + UI.borderClass(i) + '" title="' + esc(i.name) + '"><span class="g">' + I.item(i) + '</span><div class="lt"><b class="' + UI.rarityClass(i) + '">' + esc(i.name) + '</b>' + UI.badges(i, true) +
    (i.mods && i.mods.length ? '<small class="mod">' + i.mods.map(m => LL.MODS[m] ? esc(LL.MODS[m].name) : '').join(', ') + '</small>' : '') + (extra ? '<small class="note">' + extra + '</small>' : '') + '</div></div>';
  const lootGrid = (arr, extra) => arr.length ? '<div class="lgrid">' + arr.map(i => lootTile(i, extra && extra(i))).join('') + '</div>' : '<div class="note lnone">None</div>';
  const buildStrip = () => '<div class="bstrip">' + (G.weapons || []).map(w => { const ev = w.evo && LL.EVOLVED[w.evo]; return '<span class="bw' + (ev ? ' evo' : '') + '" title="' + esc(ev ? ev.name : (LL.WEAPONS[w.id] || {}).name || '') + '">' + I.weapon(ev ? w.evo : w.id, !!ev) + '<b class="num">' + (ev ? 'EVO' : 'Lv.' + w.lv) + '</b></span>'; }).join('') +
    Object.entries(G.passives || {}).map(([id, lv]) => '<span class="bw p" title="' + esc((LL.PASSIVES[id] || {}).name || '') + '">' + I.passive(id) + '<b class="num">Lv.' + lv + '</b></span>').join('') + '</div>';
  UI.showPause = () => {
    const tn = LL.V20 && G.stats ? LL.V20.threatNow() : null, p = tn ? tn.p : G.stats ? M.power(G.stats) : 0, t = tn ? tn.t : M.threatV(G.wave || 1, (G.run && G.run.pushes) || 0); // v2.0.0
    show('<div class="frame mid modal3"><div class="mhead"><h2>Paused</h2><span class="note">' + esc(M.operator().name) + ' · ' + esc(M.difficulty().name) + (G.sector ? ' · ' + esc(G.sector.name) : '') + '</span></div>' +
      '<div class="stiles">' + stat('Wave', G.wave || 1) + stat('Time', clock(G.time || 0)) + stat('Kills', fmt(G.kills || 0)) + stat('Run Scrap', fmt((G.run && G.run.scrap) || 0)) + stat('Loot ×', ((G.run && G.run.mult) || 1).toFixed(2), 'gold') + '</div>' +
      '<div class="pgrid"><div><label class="cap">Live Threat</label><div class="rdo-h">' + UI.tBadge(p, t) + '</div>' + UI.tBars(p, t, 'Power', 'Wave ' + (G.wave || 1)) + '<label class="cap" style="margin-top:12px">Build</label>' + buildStrip() + (G.syn && G.syn.size ? '<p class="sy28"><b>Synergies</b> ' + [...G.syn].map(id => U.esc(LL.SYNERGIES[id].name)).join(' · ') + '</p>' : '') + '</div>' +
      '<div class="menu-list wide"><button class="btn primary" data-act="resume">Resume</button><button class="btn" data-act="codexP">Codex</button><button class="btn" data-act="settingsP">Settings</button><button class="btn danger" data-act="abandon">Abandon Run<small>Counts as a death</small></button></div></div></div>', 'soft');
  };
  UI.showExtract = () => {
    const R = G.run, xp = Math.round(G.kills * 1.2 + (G.wave - 1) * 18 + R.bossKills * 150);
    show('<div class="frame mid modal3"><div class="mhead"><h2>' + (G.dg ? 'Sanctum Cleared' : 'Commander Destroyed') + '</h2><span class="note">Wave ' + G.wave + (G.dg ? ' · Floor ' + LL.Dungeon.roman(G.dg.depth) : '') + '</span></div>' +
      '<div class="stiles">' + stat('Run Scrap', fmt(R.scrap)) + stat('Account XP', '~' + fmt(xp)) + stat('Gear', R.gear.length) + stat('Loot ×', R.mult.toFixed(2), 'gold') + stat('Pushes', R.pushes) + '</div>' +
      '<label class="cap">Unbanked loot</label>' + lootGrid(R.gear) +
      '<div class="xchoice"><button class="xc safe" data-act="extract"><b>Extract Now</b><small>Bank 100% of gear, scrap and account XP.</small></button>' +
      '<button class="xc risk" data-act="push"><b>' + (G.dg ? 'Descend — Floor ' + LL.Dungeon.roman(G.dg.depth + 1) : 'Push Deeper') + '</b><small>Harder waves, loot ×' + (R.mult * 1.25).toFixed(2) + ' (+25%). Die and you lose all unbanked gear and 75% of scrap.</small></button></div></div>');
  };
  UI.showResults = r => {
    const ok = r.kind === 'extract', title = r.raid ? (r.raid.won ? 'Raid Cleared' : 'Raid Failed') : ok ? 'Extraction Complete' : 'Signal Lost', good = r.raid ? r.raid.won : ok;
    show('<div class="frame mid modal3 res3 ' + (good ? 'win' : 'loss') + '"><div class="mhead"><h2>' + title + '</h2><span class="note">' + esc(M.operator().name) + ' · ' + esc(M.difficulty().name) + (r.sector ? ' · Sector ' + r.sector.num : '') + (G.mode === 'swarm' ? ' · Swarm best ' + (S().progress.swarmBest || 0) : '') + (r.portal > 1 ? ' · Portal W' + r.portal : '') + '</span></div>' +
      '<div class="stiles">' + stat('Wave', r.wave) + stat('Kills', fmt(r.kills)) + stat('Pushes', r.pushes) + stat('Account XP', '+' + fmt(r.xp), r.levelsGained ? 'ok' : '') + stat('Scrap', '+' + fmt(r.scrap + r.bank.scrap)) + stat('Keys', '+' + (r.keys || 0), 'gold') + '</div>' +
      (r.levelsGained ? '<div class="grant">' + UI.lvIcon(S().account) + '<b>Account Level Up</b><span>+' + r.levelsGained + ' level' + (r.levelsGained > 1 ? 's' : '') + ', +' + r.levelsGained * LL.Save.LV.PER + ' Perk Points</span></div>' : '') + (r.paragon ? '<div class="grant pg30">' + UI.curIcon('paragon') + '<b>Paragon ' + S().account.pg + '</b><span>+' + r.paragon * LL.Save.LV.PG + ' Perk Points, +' + r.paragon * 2 + ' Keys, +' + r.paragon * 10 + ' Designs' + (r.pgCores ? ', +' + r.pgCores + ' Reset Core and Solaris' : '') + '</span></div>' : '') +
      (ok ? '' : '<p class="note">Death keeps 25% of scrap and 50% of XP.</p>') +
      (r.raid ? '<div class="raidres2"><div class="rdo-h"><label>' + esc(r.raid.tier.name) + '</label><span class="tbadge" style="--tc:' + (r.raid.won ? 'var(--green)' : 'var(--amber)') + '">' + Math.round(r.raid.frac * 100) + '% HULL</span></div><div class="mtr"><i style="width:' + Math.round(r.raid.frac * 100) + '%"></i></div>' +
        '<div class="stiles">' + stat('Raid Scrap', '+' + fmt(r.raid.scrap)) + stat('Designs', '+' + r.raid.designs) + stat('Keys', '+' + r.raid.keys, 'gold') + '</div>' + lootGrid(r.raid.bank.kept) + '</div>' : '') +
      (ok ? '<label class="cap">Banked gear</label>' + lootGrid(r.bank.kept) + (r.bank.salvaged.length ? '<label class="cap">Auto-salvaged</label>' + lootGrid(r.bank.salvaged, i => '+' + LL.Gear.salvageValue(i) + ' Scrap') : '')
        : '<label class="cap">Lost gear</label>' + lootGrid(r.lost)) +
      '<div class="row" style="margin-top:16px"><button class="btn primary" data-act="deploy">Redeploy</button><button class="btn" data-act="armory">Armory</button><button class="btn" data-act="menu">Main Menu</button></div></div>');
  };
  // live value readout for every Settings slider (onSetting skips re-render while dragging)
  const scr = document.getElementById('screens');
  if (scr) scr.addEventListener('input', e => { const t = e.target; if (t.type !== 'range') return; const v = t.parentNode && t.parentNode.querySelector('.sval'); if (v) v.textContent = t.value + '%'; });
})(window.LL);

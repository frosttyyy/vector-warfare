// LAST LIGHT v0.3 — DOM UI: HUD, menu, Armory, Codex, Settings, draft/extract/results/pause
(function (LL) {
  const U = LL.U, G = LL.G, esc = U.esc;
  const shortName = n => { const s = n.replace(/^[A-Z]{1,3}-?\d+ /, ''); return s.length <= 12 ? s : s.split(/[ :]/)[0]; }; // HUD weapon tiles
  const UI = LL.UI = { armSel: null, armFilter: 'all', armMode: 'gear', fuseSel: [], codexTab: 'evo', back: 'menu', resetArm: false, cur: '' };
  const $ = id => document.getElementById(id);
  const root = () => $('screens');
  const S = () => LL.Save.data;
  const rc = r => 'r-' + r;

  // keepScroll: re-rendering the same screen preserves its scroll position
  UI.scrolls = {};
  function show(html, cls = '', keepScroll) {
    const prev = root().firstChild, id = (html.match(/<h2[^>]*>(.*?)<\/h2>/) || [])[1] || ''; // screen title identifies the screen
    if (prev && UI.cur) UI.scrolls[UI.cur] = prev.scrollTop;
    const top = keepScroll && UI.cur === id ? UI.scrolls[id] || 0 : 0;
    const menu = G.state === 'menu'; UI.chrome(menu);
    root().innerHTML = '<div class="screen ' + cls + (menu ? ' docked' : '') + (UI.cur === id && root().firstChild ? ' same' : '') + '">' + html + '</div>'; // v1.6: same-screen re-render skips the entrance animation
    const scr = root().firstChild;
    if (scr && top) { scr.scrollTop = top; requestAnimationFrame(() => { if (root().firstChild === scr) scr.scrollTop = top; }); }
    if (scr) scr.addEventListener('scroll', () => { UI.scrolls[id] = scr.scrollTop; }, { passive: true });
    UI.cur = id;
  }
  UI.clear = () => { root().innerHTML = ''; };

  // ---------- transient ----------
  let bannerT = null, toastT = null;
  UI.banner = (text, dur = 1.4) => { const b = $('banner'); b.textContent = text; b.classList.add('show'); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), dur * 1000); };
  // an empty list says what will be here and where to get it: icon, title, one sentence, optional button
  UI.empty = (icon, title, text, more, cls) => '<div class="mt29' + (cls ? ' ' + cls : '') + '">' + LL.Icons.svg(icon) + '<b>' + title + '</b><p>' + text + '</p>' + (more || '') + '</div>';
  UI.toast = text => { const t = $('toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800); };
  UI.showHUD = on => { $('hud').classList.toggle('hidden', !on); if (!on) UI.bossBar(false); };
  UI.bossBar = on => $('bossbar').classList.toggle('hidden', !on);

  // ---------- HUD ----------
  let hudSig = '', frame = 0;
  UI.updateHUD = () => {
    if (!G.player || G.state === 'menu' || G.state === 'results') return;
    const P = G.player;
    $('hp-fill').style.width = (P.hp / P.maxHp * 100) + '%';
    $('sh-fill').style.width = Math.min(100, P.shield / P.maxHp * 100) + '%';
    $('hp-text').textContent = Math.ceil(P.hp) + ' / ' + P.maxHp + (P.shield > 0 ? '  +' + Math.ceil(P.shield) : '');
    $('xp-fill').style.width = (P.xp / G.xpNeed(P.lvl) * 100) + '%';
    if (G.boss) {
      $('boss-fill').style.width = Math.max(0, G.boss.hp / G.boss.max * 100) + '%'; $('boss-name').textContent = G.boss.name;
      $('bossbar').classList.toggle('raid', !!G.boss.raid); $('bossbar').classList.toggle('apex', !!G.boss.apex);
      if (G.boss.raid && G.raid) {
        const t = Math.max(0, Math.ceil(G.raid.t)), mm = Math.floor(t / 60), ss = ('0' + t % 60).slice(-2);
        $('boss-phase').textContent = (G.raid.enraged ? 'ENRAGED' : 'ENRAGE ' + mm + ':' + ss) + (G.lts.length ? ' · LIEUTENANT ACTIVE — 75% DR' : '') + ' · ' + Math.ceil(G.boss.hp / G.boss.max * LL.RAID.segments) + '/' + LL.RAID.segments;
      } else $('boss-phase').textContent = 'Phase ' + (G.boss.phase === 2 ? 'II' : 'I');
    }
    else UI.bossBar(false);
    if (G.boss) UI.bossBar(true);
    // operator debuffs: badges with countdown rings + edge cue (every frame for smooth rings)
    const deb = P.deb || {}, active = Object.keys(LL.Status.PDEF).filter(k => deb[k] > 0);
    const dsig = active.join();
    if (dsig !== UI.debSig) { UI.debSig = dsig; $('hud-deb').innerHTML = active.map(k => '<div class="debb" data-k="' + k + '" title="' + LL.Status.PDEF[k].desc + ' — dash or Med-Pack to cleanse" style="--dc:' + LL.Status.PDEF[k].color + '"><i></i><span>' + LL.Status.PDEF[k].name + '</span></div>').join(''); $('debedge').className = active.map(k => 'e-' + k).join(' '); }
    for (const el of $('hud-deb').children) { const k = el.dataset.k; el.style.setProperty('--dp', Math.round(deb[k] / Math.max(0.01, (P.debMax || {})[k] || deb[k]) * 100) + '%'); }
    // dungeon active-skill bar (1–4) with cooldown sweep
    const sk = LL.Skills.slots, ssig = sk.map(s => s.ev).join() + (UI.keyName ? UI.keyName('sk1') + UI.keyName('sk2') + UI.keyName('sk3') + UI.keyName('sk4') : '');
    if (ssig !== UI.skSig) { UI.skSig = ssig; $('skillbar').innerHTML = sk.map((s, i) => '<div class="sk" style="color:' + LL.EVOLVED[s.ev].color + '" title="' + LL.Skills.DEF[s.ev].name + ' (' + LL.Skills.DEF[s.ev].cd + 's)"><b>' + LL.U.esc(UI.keyName('sk' + (i + 1))) + '</b>' + LL.Icons.weapon(s.wid, true) + '<i></i><span>' + LL.Skills.DEF[s.ev].name + '</span></div>').join(''); }
    sk.forEach((s, i) => { const el = $('skillbar').children[i]; if (el) { el.style.setProperty('--cd', (s.cd / LL.Skills.DEF[s.ev].cd * 100) + '%'); el.classList.toggle('ready', s.cd <= 0); } });
    if (frame++ % 6) return;
    $('hud-lvl').textContent = 'LV ' + P.lvl;
    $('hud-wave').textContent = G.wave;
    if (G.dg) { $('hud-wave').textContent = 'D-' + LL.Dungeon.ROMAN[G.dg.depth]; $('hud-dg').innerHTML = '<span class="dgb">DUNGEON SURGE</span><small>+60% move · −50% dash cd</small>'; } else if ($('hud-dg').innerHTML) $('hud-dg').innerHTML = '';
    $('hud-timer').textContent = G.dg ? (G.dg.state === 'sealed' ? 'SEALED' : 'CLEAR') : G.mode === 'swarm' ? (G.sm.state === 'fight' ? G.sm.alive + ' left' : 'NEXT') : G.mode === 'raid' ? 'RAID' : G.wave % 5 === 0 ? (G.wave % LL.APEX.every === 0 ? 'APEX' : 'BOSS') : Math.max(0, Math.ceil(G.waveLen - G.waveT)) + 's';
    $('hud-speed').innerHTML = LL.Icons.svg('speed') + '<b>' + (S().settings.gameSpeed || 1) + '×</b>';
    $('hud-kills').textContent = U.fmt(G.kills);
    $('hud-scrap').textContent = U.fmt(G.run.scrap);
    $('hud-gear').textContent = G.run.gear.length;
    $('hud-mult').textContent = G.run.mult.toFixed(2);
    const pw = LL.Meta.power(G.stats), [tl, tc] = LL.Meta.threatLabel(pw, LL.Meta.threatV(G.wave, G.run.pushes)); // v1.3 calibrated
    $('hud-power').textContent = U.fmt(pw); $('hud-threat').textContent = tl; $('hud-threat').style.color = tc;
    const sig = G.weapons.map(w => w.id + w.lv + w.evo + LL.Drafts.evoReady(w)).join() + JSON.stringify(G.passives) + [...G.syn].join();
    if (sig !== hudSig) {
      hudSig = sig;
      $('hud-weapons').innerHTML = G.weapons.map(w => {
        const d = G.weaponDef(w), ready = LL.Drafts.evoReady(w);
        const wd = LL.WEAPONS[w.id], gr = wd.sss ? 'sss' : wd.ss ? 'ss' : wd.sgrade ? 's' : ''; // v1.2: grade crest + primary marker + evolution state
        return '<div class="hslot' + (w.evo ? ' evo' : '') + (ready ? ' ready' : '') + (gr ? ' g-' + gr : '') + (w === G.weapons[0] ? ' prim' : '') + '" title="' + esc(d.name) + (w.evo ? ' (evolved)' : '') + '" style="color:' + d.color + '">' + LL.Icons.weapon(w.id, w.evo) + '<span class="hn26">' + esc(shortName(d.name)) + '</span><em>' + (w.evo ? 'EVO' : ready ? 'READY' : 'Lv.' + w.lv) + '</em>' + (gr ? '<i class="hgr ' + gr + '">' + gr.toUpperCase() + '</i>' : '') + '<div class="pips">' + [1, 2, 3, 4, 5].map(i => '<i class="' + (w.evo || i <= w.lv ? 'on' : '') + '"></i>').join('') + '</div></div>';
      }).join('');
      $('hud-passives').innerHTML = Object.keys(G.passives).map(id => '<div class="hslot" title="' + esc(LL.PASSIVES[id].name) + '" style="color:#c8c6bc">' + LL.Icons.passive(id) + '<em>Lv.' + G.passives[id] + '</em><div class="pips">' + [1, 2, 3, 4, 5].map(i => '<i class="' + (i <= G.passives[id] ? 'on' : '') + '"></i>').join('') + '</div></div>').join('');
      const sy = [...G.syn]; $('hud-syn').innerHTML = sy.length ? '<span title="' + esc(sy.map(id => LL.SYNERGIES[id].name).join(', ')) + '"><b class="num">' + sy.length + '</b> ' + (sy.length === 1 ? 'synergy' : 'synergies') + ', newest: ' + LL.SYNERGIES[sy[sy.length - 1]].name + '</span>' : ''; // the full list is on Pause
    }
  };

  // ---------- Menu chrome: persistent top resource bar + bottom dock ----------
  UI.cycleSpeed = () => { const st = S().settings; st.gameSpeed = st.gameSpeed >= 5 ? 1 : st.gameSpeed + 1; LL.Save.save(); UI.toast('Game speed ' + st.gameSpeed + '×'); hudSig = ''; frame = 0; };
  const aimName = m => ({ auto: 'Full Auto', autofire: 'Auto-Fire / Manual Aim', manual: 'Full Manual' })[m];
  UI.tab = 'deploy';
  UI.livePower = () => LL.Meta.power(LL.Meta.preRunStats());
  UI.chrome = on => {
    $('topbar').classList.toggle('hidden', !on); $('dock').classList.toggle('hidden', !on);
    if (!on) return;
    const a = S().account, need = LL.Save.acctXpNeed(a.level);
    $('topbar').innerHTML = '<div class="brand"><span>VECTOR</span><b>WARFARE</b><i class="ver">' + LL.FULL_VERSION + '</i></div><div class="tb-item"><label>Account</label><b>Lv.' + a.level + '</b><i class="tb-xp"><i style="width:' + (a.xp / need * 100) + '%"></i></i></div>' +
      '<div class="tb-item"><label>Power</label><b style="color:var(--amber2)">' + U.fmt(UI.livePower()) + '</b></div>' +
      '<div class="tb-item"><label>Scrap</label><b title="' + a.scrap + '">' + U.fmt(a.scrap) + '</b></div>' +
      '<div class="tb-item"><label>Keys</label><b style="color:var(--legendary)">' + a.keys + '</b></div>' +
      '<div class="tb-item"><label>Designs</label><b style="color:var(--rare)">' + a.designs + '</b></div>' +
      '<div class="tb-item"><label>Divine</label><b style="color:var(--ss1)">' + (a.solar || 0) + '</b></div>' +
      '<div class="tb-item"><label>Void</label><b style="color:var(--ss2)">' + (a.voidc || 0) + '</b></div>' +
      '<div class="tb-item tb-solaris" title="Solaris Cores — dissolve SS-Grade gear in the Celestial Forge; spent on the SSS-Grade Null Meridian"><label>Solaris</label><b>' + (a.solaris || 0) + '</b></div>' + // v1.7
      '<button class="tb-gear" data-act="settings" title="Settings">⚙</button>';
    const free = LL.Save.perkTotal() - LL.Save.perkSpent();
    $('dock').innerHTML = [['deploy', 'Deploy'], ['armory', 'Armory'], ['crates', 'Crates'], ['skills', 'Skills' + (free ? '<i class="nd26"></i>' : '')], ['codex', 'Codex']]
      .map(([k, n]) => '<button class="dk' + (UI.tab === k ? ' on' : '') + '" data-act="' + k + '">' + n + '</button>').join('');
  };

  // ---------- Deploy (home): sector map cards, operator, difficulty ----------
  // v0.3.4: entry vs projected mid-run (accounts for expected in-run weapon/module scaling, see Meta.projectStats)
  function ratingHTML(pw) {
    const r = LL.Meta.readout(LL.Meta.portalWave(pw)), [l1, c1] = r.entry, [l2, c2] = r.mid;
    return '<div class="rating"><div><label>Your Power</label><b>' + pw + '</b><small>loadout</small></div>' +
      '<div><label>Wave ' + r.w0 + ' Entry</label><b style="color:' + c1 + '">' + l1 + '</b><small>' + U.fmt(r.entryP) + ' vs ' + U.fmt(r.entryT) + '</small></div>' +
      '<div><label>Projected Wave ' + r.w10 + '</label><b style="color:' + c2 + '">' + l2 + '</b><small>' + U.fmt(r.midP) + ' vs ' + U.fmt(r.midT) + '</small></div></div>' +
      '<p class="note" style="margin:4px 0 0">Projection models ~' + LL.PROJ.lvPerWave + ' level-ups per wave across 6 weapons and support modules, evolutions from wave ' + LL.PROJ.evoWave + ' (one every ' + LL.PROJ.evoEvery + ' waves) and in-run gear procs (×' + LL.Meta.gearAmp().toFixed(2) + ' for your loadout).</p>';
  }
  function raidRatingHTML(pw) {
    const t = LL.Meta.raidTier(), rec = Math.round(t.rec * LL.Meta.difficulty().hp), [l, c] = LL.Meta.threatLabel(pw, rec);
    return '<div class="rating"><div><label>Your Power</label><b>' + pw + '</b></div><div><label>Raid Threat</label><b style="color:' + c + '">' + l + '</b><small>' + rec + '</small></div><div><label>Enrage</label><b>' + Math.floor(t.enrage / 60) + ':' + ('0' + t.enrage % 60).slice(-2) + '</b><small>' + t.name.split(' — ')[0] + '</small></div></div>';
  }
  UI.showMenu = UI.showPrep = () => {
    G.state = 'menu'; UI.showHUD(false); UI.tab = 'deploy';
    const sv = S(), pw = UI.livePower();
    if (!LL.Save.diffUnlocked(sv.settings.difficulty, pw)) { sv.settings.difficulty = Object.keys(LL.DIFFICULTIES).filter(k => LL.Save.diffUnlocked(k, pw)).pop() || 'standard'; LL.Save.save(); } // clamp a locked tier
    const d = sv.settings.difficulty, raid = sv.settings.mode === 'raid';
    const sectors = LL.SECTORS.map(sc => {
      const un = LL.Save.sectorUnlocked(sc.id), on = sv.progress.sector === sc.id, pr = sv.progress.sectors[sc.id] || {};
      const rec = Math.round(sc.rec * LL.Meta.difficulty().hp), pc = pw >= rec ? 'var(--green)' : pw >= rec * 0.6 ? 'var(--amber)' : 'var(--red)';
      return '<button class="sector' + (on ? ' on' : '') + (un ? '' : ' locked') + '" data-act="setSector" data-id="' + sc.id + '"' + (un ? '' : ' disabled') + ' style="--sa:' + sc.floor.accent + ';--sb:' + sc.floor.base + '">' +
        '<div class="sec-art"><span>SECTOR ' + sc.num + '</span></div><div class="sec-body"><b>' + sc.name + '</b><small>' + sc.desc + '</small>' +
        '<div class="sec-stats"><span>Rec. Power <b style="color:' + pc + '">' + rec + '</b></span><span>Best wave <b>' + (pr.best || 0) + '</b></span>' + (pr.cleared ? '<span class="ok">CLEARED</span>' : '') + '</div>' +
        (un ? '' : '<div class="lockmsg">Clear Sector ' + LL.sector(sc.unlock).num + ' (extract after a commander kill)</div>') + '</div></button>';
    }).join('');
    const ops = Object.values(LL.OPERATORS).map(o => {
      const un = LL.Save.opUnlocked(o.id), on = sv.armory.operator === o.id;
      return '<div class="opcard' + (on ? ' on' : '') + (un ? '' : ' locked') + '" style="--oc:' + o.color + '"><div class="kind">' + o.rig + '</div><div class="name">' + o.name + '</div><div class="desc">' + o.desc + '</div>' + (o.trait ? '<div class="trait"><label>Active Trait</label>' + o.trait + '</div>' : '') +
        (un ? '<button class="btn small' + (on ? ' primary' : '') + '" data-act="setOp" data-id="' + o.id + '">' + (on ? 'Selected' : 'Select') + '</button>'
          : '<button class="btn small" data-act="buyOp" data-id="' + o.id + '"' + (sv.account.scrap < o.cost ? ' disabled' : '') + '>Unlock · ' + o.cost + ' scrap</button><div class="note">or Account Lv.' + o.unlockLv + '</div>') + '</div>';
    }).join('');
    const diffs = Object.entries(LL.DIFFICULTIES).map(([k, v]) => {
      const un = LL.Save.diffUnlocked(k, pw), g = LL.DIFF_GATES[k];
      return '<button class="pill' + (d === k ? ' on' : '') + (un ? '' : ' locked') + '" data-act="setDiff" data-id="' + k + '"' + (un ? '' : ' disabled') + ' title="' + v.desc + ' HP ×' + v.hp + ', Scrap ×' + v.scrap + ', Rarity ×' + v.luck + '"><b>' + v.name + '</b><small>' + (un ? 'Rewards ×' + v.scrap : 'Clear ' + LL.DIFFICULTIES[g.clear].name + ' or Power ' + g.power) + '</small></button>';
    }).join('');
    const ok = LL.Save.diffUnlocked(d, pw) && LL.Save.sectorUnlocked(sv.progress.sector) && (!raid || LL.Save.raidUnlocked(sv.settings.raidTier));
    const curMode = sv.settings.mode;
    const modes = [['sector', 'Sector Operations', 'portal'], ['swarm', 'Swarm Mode', 'swarm'], ['dungeon', 'Dungeon Expedition', 'dungeon'], ['raid', 'Boss Raid', 'raid']].map(([k, n, ic]) => '<button class="mode' + (curMode === k ? ' on' : '') + '" data-act="setMode" data-id="' + k + '">' + LL.Icons.svg(ic) + '<b>' + n + '</b></button>').join('');
    let extra;
    if (curMode === 'dungeon') {
      const deps = [1, 2, 3, 4, 5].map(n => { const un = LL.Save.depthUnlocked(n), on = (sv.settings.depth || 1) === n, cl = sv.progress.dungeon.cleared[n];
        return '<button class="pill' + (on ? ' on' : '') + (un ? '' : ' locked') + '" data-act="setDepth" data-id="' + n + '"' + (un ? '' : ' disabled') + '><b>Depth ' + LL.Dungeon.ROMAN[n] + '</b><small>' + (un ? (cl ? '<span class="ok">CLEARED</span> · ' : '') + (7 + n) + '–' + Math.min(12, 8 + n) + ' rooms' : 'Clear Depth ' + LL.Dungeon.ROMAN[n - 1]) + '</small></button>'; }).join('');
      extra = '<h3>' + LL.Icons.svg('dungeon', 'inl') + ' Dungeon Expedition</h3><p class="note">Branching floors of sealed rooms: blast doors lock until a room is cleared, then pickups magnet in and the mini-map reveals adjacent rooms. Armory Vaults, Trap Gauntlets, Shrines and a Boss Sanctum on every floor. <b>DUNGEON SURGE</b>: +60% move speed, −50% dash cooldown. Hostiles scale against your live Power (' + LL.Meta.difficulty().name + ': ×Power^' + LL.Dungeon.ADAPT[sv.settings.difficulty] + ') and rewards scale with them. Push Deeper after the boss descends a depth.</p><div class="pills">' + deps + '</div>' + (LL.UI.pactsHTML ? LL.UI.pactsHTML() : '');
    } else if (raid) {
      const tiers = LL.RAID_TIERS.map(t => {
        const un = LL.Save.raidUnlocked(t.id), on = sv.settings.raidTier === t.id, best = sv.progress.raid.best[t.id] || 0, rec = Math.round(t.rec * LL.Meta.difficulty().hp), pc = pw >= rec ? 'var(--green)' : pw >= rec * 0.6 ? 'var(--amber)' : 'var(--red)';
        return '<button class="pill tier' + (on ? ' on' : '') + (un ? '' : ' locked') + '" data-act="setRaid" data-id="' + t.id + '"' + (un ? '' : ' disabled') + '><b>' + t.name + '</b><small>Rec. Power <span style="color:' + pc + '">' + rec + '</span> · Enrage ' + Math.floor(t.enrage / 60) + ':' + ('0' + t.enrage % 60).slice(-2) + '</small><small>' + (un ? 'Best ' + best + '%' + (sv.progress.raid.cleared[t.id] ? ' · <span class="ok">CLEARED</span>' : '') + ' · Rewards ×' + t.reward : 'Clear the previous tier') + '</small></button>';
      }).join('');
      extra = '<h3>Raid Tier</h3><p class="note">One raid boss with a ' + LL.RAID.segments + '-segment hull. It summons minion waves and deploys this sector\'s commanders as lieutenants at 75/50/25% (the Crucible takes 75% less damage while one lives). Rewards scale with tier and the share of its hull you destroy, and are secured even if you fall.</p><div class="pills">' + tiers + '</div>';
    } else {
      const pwOpen = LL.PORTAL_WAVES.map(w => {
        const open = LL.Meta.portalOpen(w, pw), on = LL.Meta.portalWave(pw) === w, need = Math.ceil(LL.PORTAL_GATE * LL.Meta.threat(w));
        return '<button class="pill' + (on ? ' on' : '') + (open ? '' : ' locked') + '" data-act="setPortal" data-id="' + w + '"' + (open ? '' : ' disabled') + '><b>' + (w === 1 ? 'Wave 1' : 'Wave ' + w) + '</b><small>' + (w === 1 ? 'Standard insertion' : open ? '+' + LL.Meta.portalLevels(w) + ' run levels' : 'Need Power ' + need) + '</small></button>';
      }).join('');
      extra = (curMode === 'swarm' ? '<h3>' + LL.Icons.svg('swarm', 'inl') + ' Swarm Mode</h3><p class="note">No trickle spawns: every wave lands at once as a full encirclement. Clear it to advance — pickups auto-magnet and you are paid Scrap (plus Weapon Designs every 3rd wave). Commanders still arrive every 5 waves. Best: wave <b>' + (sv.progress.swarmBest || 0) + '</b>.</p>' : '') +
        '<h3>' + LL.Icons.svg('portal', 'inl') + ' Insertion wave</h3><p class="note">Strong loadouts can drop straight into later waves. Unlocks at Power ≥ ' + Math.round(LL.PORTAL_GATE * 100) + '% of that wave\'s Threat; skipped waves are paid out as bonus level-ups at deploy.</p><div class="pills">' + pwOpen +
        '<button class="pill' + (sv.settings.autoDraftPortal ? ' on' : '') + '" data-act="toggleAutoDraft"><b>' + (sv.settings.autoDraftPortal ? '■' : '□') + ' Auto-Draft Starting Levels</b><small>Resolve portal levels instantly</small></button></div>';
    }
    show('<div class="frame wide"><h2>Deploy</h2><div class="modes">' + modes + '</div><div class="sectors">' + sectors + '</div>' +
      '<h3>Difficulty</h3><div class="pills">' + diffs + '</div>' + extra +
      '<div class="grid2" style="margin-top:4px"><div><h3>Readout</h3>' + (raid ? raidRatingHTML(pw) : ratingHTML(pw)) + '<p class="note">Primary: <b>' + LL.WEAPONS[LL.Meta.startWeapon()].name + '</b> (' + LL.RARITY_NAME[(LL.Meta.weaponItem() || {}).rarity || 'common'] + ') · Targeting: ' + aimName(sv.settings.aimMode) + '</p></div>' +
      '<div style="display:flex;align-items:flex-end;justify-content:flex-end"><button class="btn primary launch" data-act="launch"' + (ok ? '' : ' disabled') + '>' + (raid ? 'Launch Raid' : curMode === 'dungeon' ? 'Launch Expedition' : curMode === 'swarm' ? 'Launch Swarm' : 'Launch Run') + '</button></div></div>' +
      '<h3>Operator</h3><div class="ops">' + ops + '</div></div>', '', true);
  };

  // ---------- Armory: 6-slot paper-doll + icon grid + compare + fusion ----------
  const GLYPH = { weapon: 'Weapon', core: 'Core', plating: 'Plating', thruster: 'Thruster', gauntlets: 'Gauntlets', optics: 'Optics', charm: 'Charms' };
  const isSG = it => !!LL.Grade.of(it);
  // v1.1: Equipment Grade crest (S / SS) is separate from rarity colour; Mythic Uniques get a MYTHIC crest
  UI.gradeCrest = it => { const g = LL.Grade.of(it); return g === 'ss' ? '<span class="gcrest ss" title="SS-Grade">SS</span>' : g === 's' ? '<span class="gcrest s" title="S-Grade">S</span>' : it && it.unique ? '<span class="gcrest my" title="Mythic Unique">MYTHIC</span>' : ''; };
  UI.rarityClass = it => LL.Grade.of(it) === 'ss' ? 'r-ss' : rc(it.rarity);
  UI.borderClass = it => ' r-b-' + it.rarity + (LL.Grade.of(it) === 'ss' ? ' r-b-ss' : '');
  // v1.2: universal rarity tag + grade crest on every item card, Inspector header and crate reveal
  UI.rarityTag = (it, mini) => { if (!it || !LL.RARITY_TAG[it.rarity]) return ''; const u = it.unique && LL.UNIQUES[it.unique]; return '<span class="rtag rt-' + it.rarity + (u ? ' uq' : '') + (mini ? ' mini' : '') + '">' + (u ? 'MYTHIC UNIQUE' : LL.RARITY_TAG[it.rarity]) + '</span>'; };
  UI.gradeTag = it => { const g = LL.Grade.of(it); return g ? '<span class="gtag ' + g + '">' + (g === 'ss' ? 'SS-GRADE' : 'S-GRADE') + '</span>' : ''; };
  UI.setTag = it => it && it.set && LL.SETS[it.set] ? '<span class="settag" style="--sc:' + LL.SETS[it.set].color + '">' + esc(LL.SETS[it.set].name) + '</span>' : '';
  UI.badges = (it, mini) => '<span class="badges' + (mini ? ' mini' : '') + '">' + UI.rarityTag(it, mini) + UI.gradeTag(it) + (mini ? '' : UI.setTag(it)) + '</span>';
  const TRIB = { common: 'COMMON', rare: 'RARE', epic: 'EPIC', legendary: 'LEGEND', mythic: 'MYTHIC' };
  const crest = it => UI.gradeCrest(it) + (it && it.set && LL.SETS[it.set] ? '<span class="setpip" style="background:' + LL.SETS[it.set].color + '" title="' + LL.SETS[it.set].name + ' set"></span>' : '');
  const eqItem = slot => S().inventory.find(i => i.id === S().armory.equipped[slot]);
  function slotHTML(slot) {
    const it = eqItem(slot);
    return '<button class="eqslot' + (it ? UI.borderClass(it) : '') + '" data-act="' + (it ? 'armSel' : 'armFilter') + '" data-id="' + (it ? it.id : slot) + '"><span class="g" title="' + GLYPH[slot] + '">' + (it ? LL.Icons.item(it) : LL.Icons.slot(slot)) + '</span>' +
      (it ? '<span class="lvb">+' + it.lvl + '</span><span class="eqtxt"><b class="' + UI.rarityClass(it) + '" title="' + esc(it.name) + '">' + esc(it.name) + '</b>' + UI.badges(it, true) + '</span>' : '<b class="note">' + LL.SLOT_NAME[slot] + '</b>') + '</button>';
  }
  function tileHTML(it) {
    const eq = LL.Gear.isEquipped(S(), it.id), sel = UI.armMode === 'fuse' ? UI.fuseSel.includes(it.id) : UI.armSel === it.id;
    return '<button class="tile' + UI.borderClass(it) + (sel ? ' sel' : '') + '" data-act="' + (UI.armMode === 'fuse' ? 'fuseToggle' : 'armSel') + '" data-id="' + it.id + '" title="' + esc(it.name) + '"><span class="g">' + LL.Icons.item(it) + '</span>' +
      '<span class="lvb">' + (it.slot === 'charm' ? '' : '+' + it.lvl) + '</span>' + crest(it) + '<span class="tribbon rt-' + it.rarity + (it.unique || LL.Grade.isSSS(it) ? ' uq' : '') + (LL.Grade.isSSS(it) ? ' sss' : '') + '">' + (it.unique || LL.Grade.isSSS(it) ? 'UNIQUE' : TRIB[it.rarity]) + '</span>' + (eq ? '<span class="eqb">E</span>' : '') + (it.lk ? '<span class="lkb" title="Locked">' + LL.Icons.svg('lock19') + '</span>' : '') + (it.fz ? '<span class="tzb">T' + it.fz + '</span>' : '') + (it.mods.length ? '<span class="modb">' + '◆'.repeat(it.mods.length) + '</span>' : '') + '</button>';
  }
  function compareHTML(it) {
    const cur = eqItem(it.slot);
    return it.stats.map(s => {
      const v = LL.Gear.statValue(it, s), cs = cur && cur.id !== it.id && cur.stats.find(x => x.k === s.k), cv = cs ? LL.Gear.statValue(cur, cs) : (cur && cur.id !== it.id ? 0 : null);
      let cmp = '';
      if (cv !== null) { const d = v - cv, pct = LL.Gear.statDef(it.slot, s.k)[3] !== ''; cmp = d >= 0 ? ' <span class="up">▲ +' + (pct ? (d * 100).toFixed(1) + '%' : d.toFixed(1)) + '</span>' : ' <span class="down">▼ ' + (pct ? (d * 100).toFixed(1) + '%' : d.toFixed(1)) + '</span>'; }
      return '<li>' + LL.Gear.statText(it, s) + cmp + '</li>';
    }).join('');
  }
  // v1.0: Talisman / Charm rack + active set bonuses
  function rackHTML(noSets) {
    const sv = S(), n = LL.Loadout.charmSlots(), ch = sv.armory.charms || [];
    const slots = [0, 1, 2].map(i => {
      if (i >= n) return '<div class="rslot locked" title="Unlocks at Account Lv.10 or after a Core Ascension">' + LL.Icons.svg('charm_wartag') + '<small>Lv.10</small></div>';
      const it = sv.inventory.find(x => x.id === ch[i]);
      return '<button class="rslot' + (it ? ' r-b-' + it.rarity : '') + '" data-act="' + (it ? 'armSel' : 'armFilter') + '" data-id="' + (it ? it.id : 'charm') + '" title="' + (it ? esc(it.name) : 'Empty charm slot') + '">' + (it ? LL.Icons.item(it) : '<span class="plus">+</span>') + '</button>';
    }).join('');
    const c = LL.Loadout.setCounts(sv);
    const sets = Object.entries(c).map(([k, n2]) => { const d = LL.SETS[k]; return '<div class="setrow" style="--sc:' + d.color + '"><b>' + d.name + ' ' + n2 + '/7</b>' + LL.Loadout.setTiers(d).map(([k2, t]) => '<div class="' + (n2 >= k2 ? 'on' : '') + '">' + k2 + '-Pc: ' + t + '</div>').join('') + (d.mythic ? '<div class="note">' + d.mythic + '</div>' : '') + '</div>'; }).join('');
    return '<div class="rack"><label>Talisman Rack</label><div class="rslots">' + slots + '</div></div>' + (sets && !noSets ? '<div class="sets">' + sets + '</div>' : '');
  }
  function detailHTML(it) {
    if (it && it.slot === 'charm') {
      const eq = LL.Gear.isEquipped(S(), it.id), v = LL.CHARM_MUL[it.rarity];
      return '<div class="detail"><div class="big ' + rc(it.rarity) + '">' + esc(it.name) + '</div>' + UI.badges(it) + '<div class="note">' + LL.RARITY_NAME[it.rarity] + ' Talisman / Charm' + (eq ? ' · <b style="color:var(--green)">EQUIPPED</b>' : '') + '</div>' +
        '<ul><li>' + LL.CHARMS[it.charm].desc(v) + '</li></ul><div class="row" style="margin-top:10px">' + (eq ? '<button class="btn small" data-act="unequip" data-id="' + it.id + '">Unequip</button>' : '<button class="btn small primary" data-act="equip" data-id="' + it.id + '">Equip to rack</button>') +
        '<button class="btn small lockb' + (it.lk ? ' on' : '') + '" data-act="lockItem" data-id="' + it.id + '" title="Locked items never fuse or salvage">' + LL.Icons.svg('lock19') + (it.lk ? 'Locked' : 'Lock') + '</button>' +
        '<button class="btn small danger" data-act="salvage" data-id="' + it.id + '"' + (eq ? ' disabled title="Unequip first"' : it.lk ? ' disabled title="Locked"' : '') + '>Salvage +' + LL.Gear.salvageValue(it) + '</button></div></div>';
    }
    if (!it) return '<div class="detail note">Select a piece to inspect. ▲/▼ compares against what is equipped in that slot.</div>';
    const eq = LL.Gear.isEquipped(S(), it.id), acc = S().account, cost = LL.Gear.upgradeCost(it), dc = LL.Gear.designCost(it), maxed = it.lvl >= LL.Gear.maxLvl(it);
    const setInfo = it.set ? (() => { const d = LL.SETS[it.set], n2 = LL.Loadout.setCounts()[it.set] || 0; return '<div class="setrow" style="--sc:' + d.color + '"><b>' + d.name + ' set · ' + n2 + ' of 7 equipped</b>' + LL.Loadout.setTiers(d).map(([k2, t]) => '<div class="' + (n2 >= k2 ? 'on' : '') + '">' + k2 + ' pieces: ' + t + '</div>').join('') + '</div>'; })() : '';
    const g = LL.Grade.of(it), wd = it.slot === 'weapon' && LL.WEAPONS[it.weapon];
    return '<div class="detail"><div class="big ' + UI.rarityClass(it) + '">' + esc(it.name) + ' <span class="note">+' + it.lvl + ' / ' + LL.Gear.maxLvl(it) + '</span></div>' + UI.badges(it) + setInfo + // v1.7: HANDCRAFTED sits inside the badge row
      '<div class="note">' + (g ? '' : '<span class="' + rc(it.rarity) + '">' + LL.RARITY_NAME[it.rarity] + '</span> ') + LL.SLOT_NAME[it.slot] + (it.fz ? ' · <b class="twinb">TWIN ' + ['', 'I', 'II', 'III'][it.fz] + '</b>' : '') + ' · ×' + LL.Grade.mul(it).toFixed(2) + ' stats · roll ' + it.roll + '%' + (eq ? ' · <b style="color:var(--green)">EQUIPPED</b>' : '') + '</div>' +
      (wd ? '<div class="note" style="margin-top:4px">' + (wd.cls ? '<b style="color:var(--legendary)">' + wd.cls + (g ? '. Equip-only: enters in-run drafts only as your Primary Weapon.' : '') + '</b><br>' : '') + wd.desc + '<br><span class="mod">Tier perk:</span> ' + LL.WEAPON_TIER_PERKS[it.rarity] +
        (LL.Grade.isSS(it) ? '<br><span class="mod">Tracks:</span> Divine ' + LL.rank(it.ev && it.ev.e) + ' of V · Void ' + LL.rank(it.ev && it.ev.v) + ' of V' : '') + '</div>' + LL.Drafts.recipeHTML(it.weapon) : '') +
      '<ul>' + compareHTML(it) + '</ul>' +
      it.mods.map(m => '<div class="mod">◆ ' + LL.MODS[m].name + ' — <span style="color:#c8c6bc">' + LL.MODS[m].desc + '</span></div>').join('') +
      '<div class="row" style="margin-top:10px">' +
      (eq ? (it.slot === 'weapon' ? '' : '<button class="btn small" data-act="unequip" data-id="' + it.id + '">Unequip</button>') : '<button class="btn small primary" data-act="equip" data-id="' + it.id + '">Equip</button>') +
      '<button class="btn small" data-act="upgrade" data-id="' + it.id + '"' + (LL.Gear.canUpgrade(it, acc) ? '' : ' disabled') + '>' + (maxed ? 'Max level' : 'Upgrade · ' + cost + ' Scrap' + (dc ? ' + ' + dc + ' Design' + (dc > 1 ? 's' : '') : '')) + '</button>' +
      '<button class="btn small" data-act="toFuse" data-id="' + it.id + '"' + (it.lk ? ' disabled title="Unlock it first"' : '') + '>Fuse…</button>' +
      '<button class="btn small lockb' + (it.lk ? ' on' : '') + '" data-act="lockItem" data-id="' + it.id + '" title="Locked items never fuse, salvage or feed the Forge">' + LL.Icons.svg('lock19') + (it.lk ? 'Locked' : 'Lock') + '</button>' +
      '<button class="btn small danger" data-act="salvage" data-id="' + it.id + '"' + (eq ? ' disabled title="Unequip first"' : it.lk ? ' disabled title="Locked"' : '') + '>Salvage +' + LL.Gear.salvageValue(it) + '</button></div></div>';
  }
  function fusionHTML() {
    // v1.7: 2 of a kind → Twin Fusion (same item, +stats, added modifier); 3 of a rarity → classic 3-to-1 upgrade
    const items = UI.fuseSel.map(id => S().inventory.find(i => i.id === id)).filter(Boolean), twin = items.length === 2 && LL.V17;
    const c = twin ? LL.V17.twinCheck(UI.fuseSel) : LL.Meta.fuseCheck(UI.fuseSel), touches = LL.Meta.fuseTouchesEquipped(UI.fuseSel);
    const next = !twin && c.ok ? LL.RARITIES[LL.RARITIES.indexOf(c.rarity) + 1] : null;
    const need = twin ? 2 : 3, sock = i => i ? '<button class="fz30 b-' + i.rarity + '" data-act="fuseToggle" data-id="' + i.id + '" title="Take out"><span>' + LL.Icons.item(i) + '</span><b class="' + rc(i.rarity) + '">' + esc(i.name) + '</b><small>' + (LL.Gear.isEquipped(S(), i.id) ? 'Equipped' : LL.RARITY_NAME[i.rarity]) + (i.fz ? ', Twin ' + ['', 'I', 'II', 'III'][i.fz] : '') + '</small></button>' : '<span class="fz30 none"><span></span><small>Pick an item</small></span>';
    const list = '<div class="fb30" style="grid-template-columns:repeat(' + need + ',minmax(0,1fr))">' + Array.from({ length: need }, (_, i) => sock(items[i])).join('') + '</div>';
    const result = twin ? (c.ok ? '<div class="twinres"><span class="g">' + LL.Icons.item(c.base) + '</span><div><b class="' + UI.rarityClass(c.base) + '">' + esc(c.base.name) + '</b><small>Twin ' + ['', 'I', 'II', 'III'][c.fz] + ' · +' + Math.round(c.fz * LL.V17.TWIN_STAT * 100) + '% base stats · best rolls of both +10% quality · +1 modifier</small></div><em class="num">' + U.fmt(c.cost) + ' Scrap</em></div>' : '<p class="note">' + esc(c.why) + '</p>')
      : (c.ok ? '<div class="twinres"><span class="g">' + LL.Icons.plate('slot_core', { rarity: next }) + '</span><div><b class="' + rc(next) + '">' + LL.RARITY_NAME[next] + ' item</b><small>Most common slot of the three. May inherit a modifier.</small></div><em class="num">' + U.fmt(c.cost) + ' Scrap</em></div>' : '<p class="note">' + esc(c.why) + '</p>');
    return '<div class="detail fusion2"><div class="fmodes"><span class="' + (twin ? 'on' : '') + '"><b>Twin Fusion</b><small>2 of a kind</small></span><span class="' + (items.length === 3 || (!twin && items.length !== 2) ? 'on' : '') + '"><b>3-to-1 Fusion</b><small>3 of a rarity</small></span></div>' +
      '<div class="note">' + (twin ? 'Two copies of the same piece (same weapon or the same set / Unique / SS pattern, same rarity and grade) merge into the better one. Up to Twin III.' : 'Pick 2 of a kind for Twin Fusion, or 3 of the same rarity for the next tier (majority slot; weapons keep the majority type; may inherit a modifier).') + '</div>' +
      list + result +
      (touches && c.ok ? '<p style="color:var(--red)">' + (twin ? 'Includes equipped gear: the equipped piece is kept and upgraded.' : 'Includes equipped gear. It will be consumed.') + '</p>' : '') +
      '<div class="row"><button class="btn small ' + (touches && !twin ? 'danger' : 'primary') + '" data-act="fuse"' + (c.ok ? '' : ' disabled') + '>' + (touches && !twin ? (UI.fuseConfirm ? 'Click again to confirm' : 'Fuse (equipped!)') : twin ? 'Twin Fuse' : 'Fuse') + '</button><button class="btn small" data-act="fuseClear">Clear</button><button class="btn small" data-act="armMode" data-id="gear">Done</button></div></div>';
  }
  UI.showArmory = () => {
    G.state = 'menu'; UI.showHUD(false); UI.tab = 'armory';
    const sv = S(), g = LL.Gear.aggregate(sv), st = LL.Meta.preRunStats(), b = LL.Meta.bonus(), op = LL.Meta.operator();
    const atk = Math.round(100 * st.dmg * st.rate / (1 - st.cdr)), spd = Math.round(LL.MOVE * (1 + g.move + b.move));
    const inv = sv.inventory.slice().sort((a, b2) => LL.RARITIES.indexOf(b2.rarity) - LL.RARITIES.indexOf(a.rarity) || (b2.lvl - a.lvl) || b2.roll - a.roll);
    const list = inv.filter(i => UI.armFilter === 'all' || i.slot === UI.armFilter);
    const sel = sv.inventory.find(i => i.id === UI.armSel);
    const filt = ['all'].concat(LL.GEAR_SLOTS, ['charm']).map(f => '<button class="chipb' + (UI.armFilter === f ? ' on' : '') + '" data-act="armFilter" data-id="' + f + '" title="' + (f === 'all' ? 'All' : GLYPH[f]) + '">' + (f === 'all' ? 'All' : f === 'charm' ? LL.Icons.svg('charm_wartag') : LL.Icons.slot(f)) + '</button>').join('');
    const fusable = ['common', 'rare'].reduce((n, r) => n + sv.inventory.filter(i => i.rarity === r && !LL.Gear.isEquipped(sv, i.id)).length, 0);
    const doll = '<svg viewBox="-60 -70 120 140" class="dollsvg"><ellipse cx="4" cy="58" rx="40" ry="9" fill="#0008"/><polygon points="0,-46 40,-23 40,23 0,46 -40,23 -40,-23" fill="#16130c"/><polygon points="0,-40 34,-20 34,20 0,40 -34,20 -34,-20" fill="' + op.color + '"/><polygon points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12" fill="#0004"/><rect x="10" y="-6" width="44" height="12" fill="#2a2414"/><circle r="7" fill="#fff4d6"/></svg>';
    show('<div class="frame wide"><div class="arm">' +
      '<div class="arm-left"><div class="paperdoll"><div class="col">' + ['weapon', 'core', 'plating'].map(slotHTML).join('') + '</div><div class="doll">' + doll + '<div class="opname">' + op.name + '<small>' + op.rig + '</small></div></div><div class="col">' + ['thruster', 'gauntlets', 'optics'].map(slotHTML).join('') + '</div></div>' + rackHTML() +
      '<div class="totals"><div><label>ATK</label><b>' + atk + '</b></div><div><label>HP</label><b>' + st.maxHp + '</b></div><div><label>SPD</label><b>' + spd + '</b></div><div><label>CRIT</label><b>' + Math.round(st.crit * 100) + '%</b></div><div><label>POWER</label><b style="color:var(--amber2)">' + LL.Meta.power(st) + '</b></div></div>' +
      (UI.armMode === 'fuse' ? fusionHTML() : detailHTML(sel)) + '</div>' +
      '<div class="arm-right"><div class="row spread"><div class="row" style="gap:4px">' + filt + '</div><div class="row" style="gap:6px"><button class="btn small' + (UI.armMode === 'fuse' ? ' primary' : '') + '" data-act="armMode" data-id="' + (UI.armMode === 'fuse' ? 'gear' : 'fuse') + '">Fusion</button><button class="btn small" data-act="fuseAll"' + (fusable >= 3 ? '' : ' disabled') + ' title="Fuses unequipped Common and Rare items in triples; equipped gear is never used">Fuse All Common/Rare</button></div></div>' +
      '<div class="note" style="margin:6px 0">' + sv.inventory.length + ' items · Designs ' + sv.account.designs + ' (upgrade weapons)</div>' +
      '<div class="grid">' + (list.length ? list.map(tileHTML).join('') : '<div class="note">Nothing here. Open Supply Crates or extract with loot.</div>') + '</div></div>' +
      '</div></div>', '', true);
  };

  // ---------- Supply Crates (gacha) ----------
  UI.showCrates = () => {
    G.state = 'menu'; UI.showHUD(false); UI.tab = 'crates';
    const cr = S().crates;
    const card = type => {
      const d = LL.CRATES[type], p1 = LL.Crates.price(type, 1), p10 = LL.Crates.price(type, 10);
      const price = p => p.keys ? p.keys + ' key' + (p.keys > 1 ? 's' : '') : p.scrap + ' scrap';
      return '<div class="crate ' + type + '"><div class="crate-art"><i></i><span>' + ({ field: 'F', sgrade: 'S', ordnance: 'O', vault: 'A' })[type] + '</span></div><div class="crate-body"><b>' + d.name + '</b><small>' + d.desc + '</small>' +
        '<div class="odds">' + LL.RARITIES.filter(r => d.odds[r]).map(r => '<span class="' + rc(r) + '">' + LL.RARITY_NAME[r] + ' ' + d.odds[r] + '%</span>').join('') + '</div>' +
        (d.pity === 'vault' ? '<div class="pity"><label>Mythic guarantee</label><div class="pbar m"><i style="width:' + ((cr.pityVault || 0) / LL.PITY_VAULT * 100) + '%"></i></div><small>' + (cr.pityVault || 0) + '/' + LL.PITY_VAULT + '</small></div>' : '') +
        (d.weaponChance ? '<div class="note">' + Math.round(d.weaponChance * 100) + '% weapon blueprints · +' + d.designs + ' Designs per pull</div>' : '') +
        (d.pity === true ? '<div class="pity"><label>Epic+ guarantee</label><div class="pbar"><i style="width:' + (cr.pityEpic / LL.PITY_EPIC * 100) + '%"></i></div><small>' + cr.pityEpic + '/' + LL.PITY_EPIC + '</small></div><div class="pity"><label>Mythic guarantee</label><div class="pbar m"><i style="width:' + (cr.pityMythic / LL.PITY_MYTHIC * 100) + '%"></i></div><small>' + cr.pityMythic + '/' + LL.PITY_MYTHIC + '</small></div>' : '') +
        '<div class="row" style="margin-top:10px"><button class="btn primary" data-act="openCrate" data-id="' + type + ':1"' + (p1.ok ? '' : ' disabled') + '>Open ×1 · ' + price(p1) + '</button><button class="btn" data-act="openCrate" data-id="' + type + ':10"' + (p10.ok ? '' : ' disabled') + '>Open ×10 · ' + price(p10) + '</button></div></div></div>';
    };
    show('<div class="frame wide"><h2>Supply Crates</h2><p class="note">' + Math.round(LL.CRATE_WEAPON_CHANCE * 100) + '% of Field/S-Grade/Vault pulls are weapon blueprints (Ordnance: 80%); the rest is gear across the 5 gear slots. Every crate also yields Weapon Designs. Keys come from commander kills, first-time sector clears and every 5th swarm cleared.</p><div class="crates four">' + card('field') + card('sgrade') + card('ordnance') + card('vault') + '</div></div>', '', true);
  };
  UI.showReveal = res => {
    const best = Math.max(...res.items.map(i => LL.RARITIES.indexOf(i.rarity)));
    const cards = res.items.map((it, i) => '<div class="rcard r-b-' + it.rarity + (LL.RARITIES.indexOf(it.rarity) >= 3 ? ' hot' : '') + '" style="animation-delay:' + (i * 0.12) + 's"><div class="rface"><span class="g">' + LL.Icons.item(it) + '</span><b class="' + rc(it.rarity) + '">' + LL.RARITY_NAME[it.rarity] + '</b><small>' + esc(it.name) + '</small><small class="note">' + LL.SLOT_NAME[it.slot] + (it.mods.length ? ' · ' + it.mods.map(m => LL.MODS[m].name).join(', ') : '') + (it.autoSalvaged ? ' · inventory full: salvaged' : '') + '</small></div></div>').join('');
    show('<div class="frame wide"><h2>Requisition Received</h2><div class="reveal' + (res.items.length > 1 ? ' ten' : '') + '">' + cards + '</div><p class="note">+' + res.designs + ' Weapon Designs</p><div class="row"><button class="btn primary" data-act="crates">Collect</button><button class="btn" data-act="armory">Go to Armory</button></div></div>', '', false);
    LL.Audio.play('crate');
    setTimeout(() => LL.Audio.play('reveal', best), 120 * Math.min(res.items.length, 10) + 150);
  };

  // ---------- Codex ----------
  UI.showCodex = back => {
    if (back) UI.back = back;
    if (G.state === 'menu') UI.tab = 'codex';
    const t = UI.codexTab;
    const tabs = (UI.codexTabs || [['evo', 'Evolution Chart'], ['syn', 'Synergies'], ['enemies', 'Hostiles'], ['mods', 'Gear Modifiers']]).map(([k, n]) => '<button class="btn' + (t === k ? ' on' : '') + '" data-act="codexTab" data-id="' + k + '">' + n + '</button>').join('');
    let body = '';
    if (UI.codexBody && UI.codexBody[t]) body = UI.codexBody[t]();
    else if (t === 'evo') {
      body = '<p class="note">Max a weapon to <b>Lv.5</b> while holding its paired Support Module (any level). Your next level-up draft will offer the evolution.</p>' +
        Object.values(LL.WEAPONS).map(w => { const p = LL.PASSIVES[w.pair], e = LL.EVOLVED[w.evo], g = w.ss ? 'ss' : w.sgrade ? 's' : null; return '<div class="evo-row"><div class="cell" style="border-left:3px solid ' + w.color + '"><b>' + (g ? UI.gradeCrest({ grade: g }) + ' ' : '') + w.name + ' Lv.5</b><small>' + (w.retired ? 'Retired from drafts. ' : '') + w.desc + '</small></div><div class="op">+</div><div class="cell"><b>' + p.name + '</b><small>' + p.tag + ': ' + p.desc + '</small></div><div class="op">' + LL.Icons.svg('arrow') + '</div><div class="cell res"><b>' + e.name + '</b><small>' + e.desc + '</small></div></div>'; }).join('') +
        '<h3>Unpaired Support Modules</h3>' + Object.values(LL.PASSIVES).filter(p => !LL.pairsOf(p.id).length).map(p => '<div class="note">◆ <b style="color:var(--text)">' + p.name + '</b> (' + p.tag + ') — ' + p.desc + '</div>').join('') +
        '<p class="note">Loadout limits per run: ' + LL.MAX_WEAPONS + ' weapons, ' + LL.MAX_PASSIVES + ' support modules. All equipped weapons fire simultaneously.</p>';
    } else if (t === 'syn') {
      body = '<p class="note">One-time mechanical draft cards. They change how your build plays, not just its numbers.</p>' +
        Object.values(LL.SYNERGIES).map(m => '<div class="evo-row" style="grid-template-columns:200px 1fr"><div class="cell"><b class="mod">' + m.name + '</b><small>Synergy</small></div><div class="cell"><small>' + m.desc + '</small></div></div>').join('');
    } else if (t === 'enemies') {
      body = Object.values(LL.ENEMIES).map(e => '<div class="evo-row" style="grid-template-columns:200px 1fr"><div class="cell" style="border-left:3px solid ' + e.color + '"><b>' + e.name + '</b><small>' + e.role + '</small></div><div class="cell"><small>' + e.desc + '</small></div></div>').join('') +
        '<h3>Mini-Bosses (every 2–3 waves)</h3><div class="note">Heavy Mortar Hulk, Bulkhead Breaker and Ram-Dozer variants: high-HP elites with telegraphed rings, fans, slams and charges. Guaranteed Scrap + Weapon Designs.</div>' +
        '<h3>Apex Commander (every ' + LL.APEX.every + ' waves)</h3><div class="note">The scheduled commander returns as an Apex: ×' + LL.APEX.hpMul + ' HP, +' + Math.round(LL.APEX.dr * 100) + '% damage reduction, ' + Math.round((1 - LL.APEX.cadence) * 100) + '% faster attack cycles. Pays +' + LL.APEX.keys + ' Keys, +' + LL.APEX.designs + ' Designs and ' + LL.APEX.gear + ' Legendary+ drops.</div>' +
        '<h3>Commanders (every 5 waves)</h3>' + LL.BOSSES.filter(b => b.id !== 'crucible').map(b => '<div class="evo-row" style="grid-template-columns:200px 1fr"><div class="cell res"><b>' + b.name + '</b><small>Boss</small></div><div class="cell"><small>' + b.desc + ' Guaranteed Epic+ gear (Legendary+ from wave 10). After the kill: Extract Now or Push Deeper (+25% higher-rarity multiplier, stacking).</small></div></div>').join('') +
        '<h3>Raid Boss</h3>' + LL.BOSSES.filter(b => b.id === 'crucible').map(b => '<div class="evo-row" style="grid-template-columns:200px 1fr"><div class="cell res"><b>' + b.name + '</b><small>Raid</small></div><div class="cell"><small>' + b.desc + '</small></div></div>').join('');
    } else {
      body = '<p class="note">Epic gear rolls 1 modifier, Legendary 1–2, Mythic 2. Modifiers only appear at or above their minimum rarity.</p>' +
        Object.values(LL.MODS).map(m => '<div class="evo-row" style="grid-template-columns:200px 1fr"><div class="cell"><b class="mod">' + m.name + '</b><small class="' + rc(LL.RARITIES[m.min]) + '">' + LL.RARITY_NAME[LL.RARITIES[m.min]] + '+</small></div><div class="cell"><small>' + m.desc + '</small></div></div>').join('');
    }
    show('<div class="frame ' + (UI.codexTabs ? 'wide codex' : 'mid') + '"><h2>Codex</h2><div class="tabs">' + tabs + '</div>' + body + '<div class="row" style="margin-top:14px"><button class="btn" data-act="back">Back</button></div></div>');
  };

  // ---------- Settings ----------
  UI.showSettings = back => {
    if (back) UI.back = back;
    const st = S().settings, as = st.autoSalvage;
    const aim = [['auto', 'Full Auto', 'Weapons aim and fire at the highest threat: bosses in range, then the closest enemy.'], ['autofire', 'Auto-Fire / Manual Aim', 'Weapons fire on cooldown toward the mouse cursor.'], ['manual', 'Full Manual', 'Aim with the mouse, hold Left-Click to fire.']]
      .map(([k, n, d]) => '<label class="opt"><input type="radio" name="aim" data-set="aim" value="' + k + '"' + (st.aimMode === k ? ' checked' : '') + '> <b>' + n + '</b></label><div class="note" style="margin:-4px 0 6px 24px">' + d + '</div>').join('');
    const rar = LL.RARITIES.map(r => '<label class="' + rc(r) + '"><input type="checkbox" data-set="asr" value="' + r + '"' + (as.rarities[r] ? ' checked' : '') + '>' + LL.RARITY_NAME[r] + '</label>').join('');
    const mods = Object.keys(LL.MODS).map(m => '<label><input type="checkbox" data-set="askm" value="' + m + '"' + (as.keepMods.includes(m) ? ' checked' : '') + '>' + LL.MODS[m].name + '</label>').join('');
    const wouldGo = S().inventory.filter(i => !LL.GEAR_SLOTS.some(s => S().armory.equipped[s] === i.id) && LL.Gear.shouldAutoSalvage(i, st)).length;
    show('<div class="frame"><h2>Settings</h2><div class="grid2"><div>' +
      '<h3>Targeting Mode</h3>' + aim +
      '<h3>Audio</h3><div class="opt">Volume <input type="range" min="0" max="100" data-set="vol" value="' + Math.round(st.volume * 100) + '"></div>' +
      '<label class="opt"><input type="checkbox" data-set="mute"' + (st.muted ? ' checked' : '') + '> Mute all</label>' +
      '<h3>Display</h3>' + (UI.displayHTML ? UI.displayHTML(st) : '') +
      '<div class="opt">Glow & lighting ' + ['low', 'medium', 'high'].map(q => '<label style="margin-left:8px"><input type="radio" name="glq" data-set="glowq" value="' + q + '"' + (st.glowQ === q ? ' checked' : '') + '> ' + q[0].toUpperCase() + q.slice(1) + '</label>').join('') + '</div>' +
      '<div class="opt">Damage numbers ' + [['on', 'On'], ['crits', 'Crits only'], ['off', 'Off']].map(([v, n]) => '<label style="margin-left:8px"><input type="radio" name="dmn" data-set="dmgnums" value="' + v + '"' + (st.dmgNums === v ? ' checked' : '') + '> ' + n + '</label>').join('') + '</div>' +
      '<label class="opt"><input type="checkbox" data-set="fps"' + (st.showFps ? ' checked' : '') + '> Live FPS counter</label>' +
      '<h3>Drafts</h3>' + (UI.autoDraftHTML ? UI.autoDraftHTML(st) : '') + '<label class="opt"><input type="checkbox" data-set="autopick"' + (st.autoPickMaxed ? ' checked' : '') + '> Auto-pick when build maxed</label><div class="note" style="margin:-4px 0 6px 24px">Once only Field Repair / Scrap Cache remain, one is taken at random with a toast instead of pausing.</div>' +
      '<label class="opt"><input type="checkbox" data-set="autodraft"' + (st.autoDraftPortal ? ' checked' : '') + '> Auto-draft insertion wave starting levels</label>' +
      '<h3>Feel</h3><div class="opt">Screen shake <input type="range" min="0" max="100" data-set="shake" value="' + Math.round(st.shake * 100) + '"></div>' +
      '<div class="opt">Projectile &amp; VFX intensity <input type="range" min="25" max="100" step="5" data-set="vfx" value="' + Math.round((st.vfx || 1) * 100) + '"> <b id="vfxv">' + Math.round((st.vfx || 1) * 100) + '%</b></div>' +
      '<div class="note" style="margin:-4px 0 8px">Dims your projectiles, glows and particles (hostile shots and telegraphs stay at full strength).</div>' +
      '<div class="opt">Game speed ' + [1, 2, 3].map(n => '<label style="margin-left:8px"><input type="radio" name="spd" data-set="speed" value="' + n + '"' + ((st.gameSpeed || 1) === n ? ' checked' : '') + '> ' + n + '×</label>').join('') + ' <span class="note">(F in-run)</span></div>' +
      '<h3>Save Data</h3><div class="row"><button class="btn small" data-act="export">Export JSON</button><button class="btn small" data-act="import">Import JSON</button><input type="file" id="importFile" accept=".json,application/json" class="hidden">' +
      '<button class="btn small danger" data-act="resetSave">' + (UI.resetArm ? 'Click again to wipe' : 'Reset save') + '</button></div>' +
      '<p class="note">Saves automatically on this device.</p></div><div>' +
      '<h3>Smart Auto-Salvage</h3><label class="opt"><input type="checkbox" data-set="asOn"' + (as.enabled ? ' checked' : '') + '> <b>Enable auto-salvage on extraction</b></label>' +
      '<div class="note">Salvage these rarities:</div><div class="chips" style="margin:6px 0 10px">' + rar + '</div>' +
      '<div class="note"><b style="color:var(--amber2)">Exceptions — always KEEP items that…</b></div>' +
      '<div class="note" style="margin-top:6px">…have any of these modifiers:</div><div class="chips" style="margin:6px 0">' + mods + '</div>' +
      '<div class="note">…have a name containing (comma-separated):</div><input type="text" data-set="askn" placeholder="e.g. Last Ember, Kessler" value="' + esc(as.keepNames) + '">' +
      '<div class="note" style="margin-top:6px">…have a stat roll ≥ this % (0 = off):</div><input type="number" min="0" max="100" data-set="askr" value="' + as.keepRollAbove + '" style="width:100px">' +
      '<p class="note">Example: tick Legendary + keep "Swarm Battery" → every Legendary is scrapped except Swarm Battery rolls. Equipped items are never touched.</p>' +
      '<div class="row"><button class="btn small" data-act="applySalvage"' + (wouldGo ? '' : ' disabled') + '>Apply rules to inventory now (' + wouldGo + ')</button></div>' +
      '</div></div><div class="row" style="margin-top:16px"><button class="btn" data-act="back">Back</button></div></div>', '', true);
  };

  UI.onSetting = el => onSetting(el); // v1.6: segmented buttons call this directly
  function onSetting(el) {
    const st = S().settings, as = st.autoSalvage, k = el.dataset.set;
    if (k === 'aim') st.aimMode = el.value;
    else if (k === 'vol') { st.volume = el.value / 100; LL.Audio.applyVolume(); }
    else if (k === 'mute') { st.muted = el.checked; LL.Audio.applyVolume(); }
    else if (k === 'shake') st.shake = el.value / 100;
    else if (k === 'vfx') { st.vfx = U.clamp(el.value / 100, 0.25, 1); const v = $('vfxv'); if (v) v.textContent = Math.round(st.vfx * 100) + '%'; }
    else if (k === 'speed') st.gameSpeed = U.clamp(+el.value || 1, 1, 5);
    else if (k === 'dmgnum') st.damageNumbers = el.checked;
    else if (k === 'rscale') { st.renderScale = U.clamp(Math.round(el.value / 25) * 25 / 100, 0.25, 4); LL.Render.resize(); const v = $('rsv'), i = $('rsi'); if (v) v.textContent = Math.round(st.renderScale * 100) + '%'; if (i) i.textContent = 'internal ' + LL.Render.internal; }
    else if (UI.onSetting2 && UI.onSetting2(k, el, st)) { /* v1.2 display / auto-draft settings */ }
    else if (k === 'glowq') { st.glowQ = el.value; UI.applyGfx(); }
    else if (k === 'dmgnums') { st.dmgNums = el.value; st.damageNumbers = el.value !== 'off'; }
    else if (k === 'fps') { st.showFps = el.checked; $('fps').classList.toggle('hidden', !st.showFps); }
    else if (k === 'autopick') st.autoPickMaxed = el.checked;
    else if (k === 'autodraft') st.autoDraftPortal = el.checked;
    else if (k === 'asOn') as.enabled = el.checked;
    else if (k === 'asr') as.rarities[el.value] = el.checked;
    else if (k === 'askm') { as.keepMods = as.keepMods.filter(m => m !== el.value); if (el.checked) as.keepMods.push(el.value); }
    else if (k === 'askn') as.keepNames = el.value;
    else if (k === 'askr') as.keepRollAbove = U.clamp(+el.value || 0, 0, 100);
    LL.Save.save();
    // re-render for live counters except while typing / dragging
    if (!['askn', 'askr', 'vol', 'volsfx', 'volui', 'volmusic', 'volmenu', 'volamb', 'shake', 'vfx', 'rscale', 'resw', 'resh'].includes(k)) UI.showSettings();
  }

  // ---------- Foundry Skill Tree ----------
  function ascHTML() {
    const A = LL.Ascend, un = A.unlocked(), y = A.yieldCores();
    const nodes = Object.entries(A.NODES).map(([k, n]) => { const r = A.rank(k); return '<div class="node' + (r >= n.max ? ' max' : '') + '"><div class="row spread"><b>' + n.name + '</b><span class="lv">' + r + '/' + n.max + '</span></div><div class="note">' + n.desc + '</div><div class="pips2">' + Array.from({ length: n.max }, (_, i) => '<i class="' + (i < r ? 'on' : '') + '"></i>').join('') + '</div><button class="btn small" data-act="ascNode" data-id="' + k + '"' + (r < n.max && A.free() > 0 ? '' : ' disabled') + '>' + (r >= n.max ? 'Maxed' : 'Invest 1 core') + '</button></div>'; }).join('');
    return '<div class="ascend"><div class="row spread"><h3 style="margin:0">Core Ascension</h3><div class="acct">Ascension Cores <b style="color:var(--mythic)">' + A.free() + '</b> / ' + A.data().cores + ' · Ascensions ' + A.data().count + '</div></div>' +
      '<p class="note">' + (un ? 'Reset Account Level, Scrap and the Skill Tree for <b>' + y + '</b> Ascension Core' + (y === 1 ? '' : 's') + ' (1 per 5 account levels above 10). Crates, Keys, Designs, Codex progress and Legendary/Mythic gear are kept; lower-rarity gear is scrapped.' : 'Unlocks after clearing Dungeon Depth III or reaching Account Lv.15.') + '</p>' +
      '<div class="nodes">' + nodes + '</div><div class="row" style="margin-top:10px"><button class="btn danger" data-act="ascend"' + (un && y > 0 ? '' : ' disabled') + '>' + (UI.ascArm ? 'Click again to ascend (irreversible)' : 'Ascend · +' + y + ' cores') + '</button></div></div>';
  }
  UI.showSkills = () => {
    G.state = 'menu'; UI.tab = 'skills';
    const free = LL.Save.perkTotal() - LL.Save.perkSpent();
    const nodes = LL.SKILLS.map(n => {
      const r = LL.Save.rank(n.id), can = LL.Meta.canRank(n.id);
      return '<div class="node' + (r >= n.max ? ' max' : '') + '"><div class="row spread"><b>' + n.name + '</b><span class="lv">' + r + '/' + n.max + '</span></div><div class="note">' + n.desc + ' per rank</div>' +
        '<div class="pips2">' + Array.from({ length: n.max }, (_, i) => '<i class="' + (i < r ? 'on' : '') + '"></i>').join('') + '</div>' +
        '<button class="btn small" data-act="rank" data-id="' + n.id + '"' + (can ? '' : ' disabled') + '>' + (r >= n.max ? 'Maxed' : 'Invest 1 point') + '</button></div>';
    }).join('');
    show('<div class="frame"><div class="row spread"><h2>Foundry Skill Tree</h2><div class="acct">Perk points <b style="color:var(--green)">' + free + '</b> / ' + LL.Save.perkTotal() + ' <span class="note">(1 per account level)</span></div></div>' +
      '<div class="nodes">' + nodes + '</div><div class="row" style="margin-top:16px"><button class="btn" data-act="menu">Back</button><button class="btn danger small" data-act="respec"' + (LL.Save.perkSpent() ? '' : ' disabled') + '>Refund all points</button></div>' + ascHTML() + '</div>', '', true);
  };

  // ---------- Draft ----------
  const draftIcon = o => o.kind === 'evo' ? LL.Icons.weapon(o.id, true) : (o.kind === 'wup' || o.kind === 'wnew') ? LL.Icons.weapon(o.id) : (o.kind === 'pup' || o.kind === 'pnew') ? LL.Icons.passive(o.id)
    : o.kind === 'syn' ? LL.Icons.svg('servo') : o.kind === 'heal' ? LL.Icons.slot('plating') : LL.Icons.slot('core');
  UI.showDraft = opts => {
    const cards = opts.map((o, i) => {
      const d = LL.Drafts.describe(o);
      const lockable = o.kind !== 'heal' && o.kind !== 'scrap';
      return '<button class="card' + (d.evo ? ' evo' : '') + (o.locked ? ' locked' : '') + '" data-act="pick" data-id="' + i + '">' + (lockable ? '<span class="lockbtn" data-act="lock" data-id="' + i + '" title="Lock: keep this card in the next draft">' + (o.locked ? '■ LOCKED' : '□ LOCK') + '</span>' : '') + '<div class="kind">' + (i + 1) + ' · ' + d.kind + '</div><div class="cardic">' + draftIcon(o) + '</div><div class="name">' + d.name + '</div><div class="lv">' + d.lv + '</div><div class="desc">' + d.desc + '</div>' + d.pair + '</button>';
    }).join('');
    const cost = LL.Drafts.rerollCost(), scrap = S().account.scrap;
    show('<div class="frame wide"><div class="row spread"><h2>' + ({ briefing: 'Field Briefing', bonus: 'Commander Bonus Draft' }[LL.Drafts.reason] || 'Level ' + G.player.lvl) + '</h2><div class="acct">Run scrap <b>' + G.run.scrap + '</b> · Banked <b>' + U.fmt(scrap) + '</b>' + (G.freeRerolls ? ' · Free rerolls <b style="color:var(--green)">' + G.freeRerolls + '</b>' : '') + '</div></div><div class="cards ' + (opts.length >= 6 ? 'six' : 'five') + '">' + cards + '</div>' +
      '<div class="row spread" style="margin-top:14px"><span class="note"><span class="pickhint24" data-n="' + opts.length + '">' + UI.pickHint(opts.length) + '</span> · Lock a card to carry it into the next draft · Rerolls spend run scrap first.</span><button class="btn small' + (S().settings.autoDraft ? ' primary' : '') + '" data-act="autoDraftToggle" title="' + UI.keyName('draft') + '">Auto-Draft: ' + (S().settings.autoDraft ? 'ON' : 'OFF') + '</button><button class="btn small" data-act="reroll"' + (LL.Drafts.canReroll() ? '' : ' disabled') + '>' + (cost ? 'Reroll (' + cost + ' scrap)' : 'Reroll (free)') + '</button></div></div>', 'soft');
  };
  UI.closeDraft = () => UI.clear();
  // ---------- Dungeon shrine: Cursed Foundry Altar ----------
  UI.showShrine = () => {
    const cards = LL.Dungeon.shrineOptions().map((o, i) => '<button class="card' + (o.ok ? '' : ' locked') + '" data-act="shrinePick" data-id="' + i + '"' + (o.ok ? '' : ' disabled') + '><div class="kind">' + (i + 1) + ' · Altar Offer</div><div class="name">' + o.name + '</div><div class="desc">' + o.desc + '</div></button>').join('');
    show('<div class="frame wide"><h2>Cursed Foundry Altar</h2><p class="note">The terminal hums with stolen furnace heat. Choose one offer, or step away.</p><div class="cards shrine3">' + cards + '</div><div class="row" style="margin-top:12px"><button class="btn" data-act="shrineLeave">Step away (Esc)</button></div></div>', 'soft');
  };
  UI.pactsHTML = () => {
    const p = S().settings.pacts;
    return '<h3>Torment Pacts</h3><div class="pills">' + Object.entries(LL.Dungeon.PACTS).map(([k, d]) => '<button class="pill' + (p[k] ? ' on' : '') + '" data-act="togglePact" data-id="' + k + '"><b>' + (p[k] ? '■ ' : '□ ') + d.name + '</b><small>' + d.curse + ' → ' + d.boon + '</small></button>').join('') + '</div>';
  };

  // ---------- Extract / Push ----------
  UI.showExtract = () => {
    const R = G.run, xp = Math.round(G.kills * 1.2 + (G.wave - 1) * 18 + R.bossKills * 150);
    const gear = R.gear.length ? R.gear.map(i => '<div class="b-' + i.rarity + '"><span class="' + rc(i.rarity) + '">' + LL.RARITY_NAME[i.rarity] + '</span> ' + esc(i.name) + (i.mods.length ? ' · <span class="mod">' + i.mods.map(m => LL.MODS[m].name).join(', ') + '</span>' : '') + '</div>').join('') : '<div>No gear yet.</div>';
    show('<div class="frame mid"><h2>Commander Destroyed</h2><p class="note">Unbanked run loot:</p><div class="loot-list">' + gear + '</div>' +
      '<p>Scrap <b>' + R.scrap + '</b> · Account XP <b>~' + xp + '</b> · Current loot multiplier <b style="color:var(--legendary)">×' + R.mult.toFixed(2) + '</b></p>' +
      '<div class="grid2"><button class="btn primary" style="padding:18px" data-act="extract">Extract Now<br><small style="font-weight:400;text-transform:none">Safely bank 100% of gear, scrap and account XP.</small></button>' +
      '<button class="btn danger" style="padding:18px" data-act="push">' + (G.dg ? 'Descend Deeper — Floor ' + LL.Dungeon.roman(G.dg.depth + 1) : 'Push Deeper') + '<br><small style="font-weight:400;text-transform:none;color:#e6e2d6">Harder waves, ×' + (R.mult * 1.25).toFixed(2) + ' higher-rarity drop multiplier (+25%). Die and you lose all unbanked gear and 75% of scrap.</small></button></div></div>');
  };

  // ---------- Results ----------
  UI.showResults = r => {
    const lst = (arr, extra) => arr.length ? arr.map(i => '<div class="b-' + i.rarity + '"><span class="' + rc(i.rarity) + '">' + LL.RARITY_NAME[i.rarity] + ' ' + LL.SLOT_NAME[i.slot] + '</span> ' + esc(i.name) + (i.mods.length ? ' · <span class="mod">' + i.mods.map(m => LL.MODS[m].name).join(', ') + '</span>' : '') + (extra ? ' <span class="note">' + extra(i) + '</span>' : '') + '</div>').join('') : '<div class="note">None</div>';
    const ok = r.kind === 'extract';
    show('<div class="frame mid"><h2 style="color:' + (ok ? 'var(--green)' : 'var(--red)') + '">' + (r.raid ? (r.raid.won ? 'Raid Cleared' : 'Raid Failed') : ok ? 'Extraction Complete' : 'Signal Lost') + '</h2>' + (G.mode === 'swarm' ? '<p class="note">Swarm Mode · best wave ' + (S().progress.swarmBest || 0) + '</p>' : '') +
      '<p>' + LL.Meta.operator().name + ' · ' + LL.Meta.difficulty().name + ' · Wave <b>' + r.wave + '</b> · Kills <b>' + r.kills + '</b> · Pushes <b>' + r.pushes + '</b></p>' +
      (r.raid ? '<div class="raidres"><b>' + r.raid.tier.name + '</b> · Hull destroyed <b style="color:var(--amber2)">' + Math.round(r.raid.frac * 100) + '%</b>' + (r.raid.won ? ' · <span class="ok">RAID CLEARED</span>' : '') + '<br>Raid payout (secured): Scrap <b>+' + r.raid.scrap + '</b> · Designs <b>+' + r.raid.designs + '</b> · Keys <b>+' + r.raid.keys + '</b><div class="loot-list">' + lst(r.raid.bank.kept) + '</div></div>' : '') +
      (r.portal > 1 ? '<p class="note">Portal drop at wave ' + r.portal + '</p>' : '') +
      '<p>' + (r.sector ? 'Sector ' + r.sector.num + ' · ' : '') + 'Requisition Keys <b style="color:var(--legendary)">+' + (r.keys || 0) + '</b></p>' +
      '<p>Account XP <b>+' + r.xp + '</b>' + (r.levelsGained ? ' · <b style="color:var(--green)">Account level up ×' + r.levelsGained + '</b>' : '') + ' · Scrap <b>+' + (r.scrap + r.bank.scrap) + '</b>' + (ok ? '' : ' <span class="note">(death keeps 25% scrap, 50% XP)</span>') + '</p>' +
      (ok ? '<h3>Banked gear</h3><div class="loot-list">' + lst(r.bank.kept) + '</div><h3>Auto-salvaged</h3><div class="loot-list">' + lst(r.bank.salvaged, i => '+' + LL.Gear.salvageValue(i)) + '</div>'
        : '<h3>Lost gear</h3><div class="loot-list">' + lst(r.lost) + '</div>') +
      '<div class="row" style="margin-top:14px"><button class="btn primary" data-act="deploy">Redeploy</button><button class="btn" data-act="armory">Armory</button><button class="btn" data-act="menu">Main Menu</button></div></div>');
  };

  // ---------- Pause ----------
  UI.showPause = () => {
    show('<div class="frame narrow"><h2>Paused</h2><div class="menu-list"><button class="btn primary" data-act="resume">Resume</button><button class="btn" data-act="codexP">Evolution Codex</button><button class="btn" data-act="settingsP">Settings</button><button class="btn danger" data-act="abandon">Abandon Run (counts as death)</button></div></div>', 'soft');
  };
  UI.togglePause = () => {
    if (G.state === 'run') { G.state = 'paused'; UI.back = 'pause'; UI.showPause(); }
    else if (G.state === 'paused') { G.state = 'run'; UI.clear(); }
  };

  // ---------- actions ----------
  const goBack = () => { if (UI.back === 'pause') UI.showPause(); else UI.showMenu(); };
  const A = {
    deploy: () => { G.state = 'menu'; UI.showHUD(false); UI.showPrep(); },
    launch: () => { UI.clear(); G.newRun(); },
    setOp: el => { S().armory.operator = el.dataset.id; LL.Save.save(); UI.showPrep(); },
    buyOp: el => { if (LL.Meta.buyOperator(el.dataset.id)) { S().armory.operator = el.dataset.id; LL.Save.save(); LL.Audio.play('perk'); } else LL.Audio.play('deny'); UI.showPrep(); },
    setDiff: el => { S().settings.difficulty = el.dataset.id; LL.Save.save(); UI.showPrep(); },
    skills: () => UI.showSkills(),
    rank: el => { if (LL.Meta.rankUp(el.dataset.id)) LL.Audio.play('perk'); UI.showSkills(); },
    respec: () => { LL.Meta.respec(); UI.showSkills(); },
    armMode: el => { UI.armMode = el.dataset.id; UI.fuseSel = []; UI.showArmory(); },
    fuseToggle: el => { const id = el.dataset.id, i = UI.fuseSel.indexOf(id); if (i >= 0) UI.fuseSel.splice(i, 1); else if (UI.fuseSel.length < 3) UI.fuseSel.push(id); UI.showArmory(); },
    fuseClear: () => { UI.fuseSel = []; UI.showArmory(); },
    fuse: () => { const it = LL.Meta.fuse(UI.fuseSel); UI.fuseSel = []; if (it) { LL.Audio.play('fuse'); UI.toast('Fused: ' + LL.RARITY_NAME[it.rarity] + ' ' + it.name); UI.armMode = 'gear'; UI.armSel = it.id; } UI.showArmory(); },
    lock: el => LL.Drafts.toggleLock(+el.dataset.id),
    armory: () => { G.state = 'menu'; UI.showHUD(false); UI.showArmory(); },
    codex: () => UI.showCodex('menu'),
    settings: () => { UI.resetArm = false; UI.showSettings('menu'); },
    codexP: () => UI.showCodex('pause'),
    settingsP: () => { UI.resetArm = false; UI.showSettings('pause'); },
    menu: () => UI.showMenu(),
    back: goBack,
    codexTab: el => { UI.codexTab = el.dataset.id; UI.showCodex(); },
    armSel: el => { UI.armSel = el.dataset.id; UI.showArmory(); },
    armFilter: el => { UI.armFilter = el.dataset.id; UI.showArmory(); },
    equip: el => { const it = S().inventory.find(i => i.id === el.dataset.id); if (it) { S().armory.equipped[it.slot] = it.id; LL.Save.save(); } UI.showArmory(); },
    unequip: el => { const it = S().inventory.find(i => i.id === el.dataset.id); if (it) { S().armory.equipped[it.slot] = null; LL.Save.save(); } UI.showArmory(); },
    upgrade: el => { const it = S().inventory.find(i => i.id === el.dataset.id), c = it && LL.Gear.upgradeCost(it); if (it && it.lvl < LL.Gear.MAX_LVL && S().account.scrap >= c) { S().account.scrap -= c; it.lvl++; LL.Save.save(); LL.Audio.play('levelup'); } else LL.Audio.play('deny'); UI.showArmory(); },
    salvage: el => { const v = LL.Gear.salvage(S(), el.dataset.id); UI.armSel = null; LL.Save.save(); UI.toast('Salvaged for ' + v + ' scrap'); UI.showArmory(); },
    applySalvage: () => { let v = 0, n = 0; for (const i of S().inventory.slice()) if (!LL.GEAR_SLOTS.some(s => S().armory.equipped[s] === i.id) && LL.Gear.shouldAutoSalvage(i, S().settings)) { v += LL.Gear.salvage(S(), i.id); n++; } LL.Save.save(); UI.toast(n + ' items salvaged for ' + v + ' scrap'); UI.showSettings(); },
    export: () => LL.Save.exportJSON().then(ok => { if (ok && LL.Platform.backend === 'desktop') UI.toast('Save exported'); }, e => UI.toast('Export failed: ' + (e.message || e))),
    import: () => $('importFile').click(),
    resetSave: () => { if (!UI.resetArm) { UI.resetArm = true; UI.showSettings(); return; } UI.resetArm = false; LL.Save.reset(); LL.Audio.applyVolume(); UI.toast('Save wiped'); UI.showSettings(); },
    pick: el => LL.Drafts.choose(+el.dataset.id),
    reroll: () => LL.Drafts.reroll(),
    extract: () => G.endRun('extract'),
    push: () => { UI.clear(); G.choosePush(); },
    resume: () => UI.togglePause(),
    abandon: () => { G.state = 'run'; G.endRun('dead'); }
  };
  Object.assign(A, {
    deploy: () => UI.showMenu(),
    menu: () => UI.showMenu(),
    armory: () => UI.showArmory(),
    crates: () => UI.showCrates(),
    settings: () => { UI.resetArm = false; UI.tab = ''; UI.showSettings('menu'); },
    setSector: el => { if (LL.Save.sectorUnlocked(el.dataset.id)) { S().progress.sector = el.dataset.id; LL.Save.save(); } UI.showMenu(); },
    setOp: el => { S().armory.operator = el.dataset.id; LL.Save.save(); UI.showMenu(); },
    buyOp: el => { if (LL.Meta.buyOperator(el.dataset.id)) { S().armory.operator = el.dataset.id; LL.Save.save(); LL.Audio.play('perk'); } else LL.Audio.play('deny'); UI.showMenu(); },
    setDiff: el => { if (LL.Save.diffUnlocked(el.dataset.id, UI.livePower())) { S().settings.difficulty = el.dataset.id; LL.Save.save(); } UI.showMenu(); },
    launch: () => {
      const d = S().settings.difficulty;
      if (!LL.Save.diffUnlocked(d, UI.livePower()) || !LL.Save.sectorUnlocked(S().progress.sector) || (S().settings.mode === 'raid' && !LL.Save.raidUnlocked(S().settings.raidTier))) { LL.Audio.play('deny'); UI.toast('That sector/difficulty is locked'); return; }
      UI.chrome(false); UI.clear(); G.newRun();
    },
    armFilter: el => { UI.armFilter = el.dataset.id; UI.armMode = UI.armMode === 'fuse' ? 'fuse' : 'gear'; UI.showArmory(); },
    equip: el => {
      const sv = S(), it = sv.inventory.find(i => i.id === el.dataset.id); if (!it) return UI.showArmory();
      if (it.slot === 'charm') { const r = sv.armory.charms = (sv.armory.charms || []).filter(id => id !== it.id), n = LL.Loadout.charmSlots(); if (r.length >= n) r.splice(n - 1, 1); r.push(it.id); }
      else sv.armory.equipped[it.slot] = it.id;
      LL.Save.save(); LL.Audio.play('pickup'); UI.showArmory();
    },
    unequip: el => {
      const sv = S(), it = sv.inventory.find(i => i.id === el.dataset.id);
      if (it && it.slot === 'charm') sv.armory.charms = (sv.armory.charms || []).filter(id => id !== it.id);
      else if (it && it.slot !== 'weapon') sv.armory.equipped[it.slot] = null;
      LL.Save.save(); UI.showArmory();
    },
    upgrade: el => { const it = S().inventory.find(i => i.id === el.dataset.id); if (it && LL.Gear.upgrade(it, S().account)) { LL.Save.save(); LL.Audio.play('levelup'); } else LL.Audio.play('deny'); UI.showArmory(); },
    salvage: el => {
      if (LL.Gear.isEquipped(S(), el.dataset.id)) { UI.toast('Unequip it first'); return; }
      const v = LL.Gear.salvage(S(), el.dataset.id);
      if (!v) { UI.toast('You must keep at least one weapon'); return; }
      UI.armSel = null; LL.Save.save(); UI.toast('Salvaged for ' + v + ' scrap'); UI.showArmory();
    },
    toFuse: el => { UI.armMode = 'fuse'; UI.fuseConfirm = false; UI.fuseSel = [el.dataset.id]; UI.showArmory(); },
    armMode: el => { UI.armMode = el.dataset.id; UI.fuseSel = []; UI.fuseConfirm = false; UI.showArmory(); },
    fuseToggle: el => { const id = el.dataset.id, i = UI.fuseSel.indexOf(id); UI.fuseConfirm = false; if (i >= 0) UI.fuseSel.splice(i, 1); else if (UI.fuseSel.length < 3) UI.fuseSel.push(id); UI.showArmory(); },
    fuse: () => {
      if (UI.fuseSel.length === 2 && LL.V17) { // v1.7 Twin Fusion keeps the equipped piece, so no confirmation step
        const r = LL.V17.twinFuse(UI.fuseSel); UI.fuseSel = []; UI.fuseConfirm = false;
        if (r) { LL.Audio.play('fuse'); UI.toast('Twin-forged: ' + r.it.name + (r.mod ? ' · +' + LL.MODS[r.mod].name : '')); UI.armMode = 'gear'; UI.armSel = r.it.id; } else LL.Audio.play('deny');
        return UI.showArmory();
      }
      if (LL.Meta.fuseTouchesEquipped(UI.fuseSel) && !UI.fuseConfirm) { UI.fuseConfirm = true; UI.showArmory(); return; } // confirmation guard
      UI.fuseConfirm = false;
      const it = LL.Meta.fuse(UI.fuseSel); UI.fuseSel = [];
      if (it) { LL.Audio.play('fuse'); UI.toast('Fused: ' + LL.RARITY_NAME[it.rarity] + ' ' + it.name); UI.armMode = 'gear'; UI.armSel = it.id; }
      UI.showArmory();
    },
    fuseAll: () => { const n = LL.Meta.fuseAll(); LL.Audio.play(n ? 'fuse' : 'deny'); UI.toast(n ? n + ' fusions completed' : 'Nothing to fuse (or not enough scrap)'); UI.showArmory(); },
    shrinePick: el => LL.Dungeon.shrinePick(+el.dataset.id),
    shrineLeave: () => LL.Dungeon.shrineLeave(),
    togglePact: el => { const p = S().settings.pacts, k = el.dataset.id; p[k] = !p[k]; LL.Save.save(); UI.showMenu(); },
    ascNode: el => { if (LL.Ascend.buy(el.dataset.id)) LL.Audio.play('perk'); else LL.Audio.play('deny'); UI.showSkills(); },
    ascend: () => { if (!UI.ascArm) { UI.ascArm = true; UI.showSkills(); return; } UI.ascArm = false; const n = LL.Ascend.ascend(); if (n) { LL.Audio.play('evolve'); UI.toast('Core Ascension: +' + n + ' Ascension Core' + (n > 1 ? 's' : '')); } else LL.Audio.play('deny'); UI.showSkills(); },
    setDepth: el => { const n = +el.dataset.id; if (LL.Save.depthUnlocked(n)) { S().settings.depth = n; LL.Save.save(); } UI.showMenu(); },
    setMode: el => { S().settings.mode = ['raid', 'swarm', 'dungeon'].includes(el.dataset.id) ? el.dataset.id : 'sector'; LL.Save.save(); UI.showMenu(); },
    toggleAutoDraft: () => { S().settings.autoDraftPortal = !S().settings.autoDraftPortal; LL.Save.save(); UI.showMenu(); },
    setPortal: el => { if (LL.Meta.portalOpen(+el.dataset.id, UI.livePower())) { S().settings.portalWave = +el.dataset.id; LL.Save.save(); } UI.showMenu(); },
    setRaid: el => { const t = +el.dataset.id; if (LL.Save.raidUnlocked(t)) { S().settings.raidTier = t; LL.Save.save(); } UI.showMenu(); },
    speed: () => UI.cycleSpeed(),
    openCrate: el => { const [t, n] = el.dataset.id.split(':'); const res = LL.Crates.open(t, +n); if (res) UI.showReveal(res); else { LL.Audio.play('deny'); UI.showCrates(); } }
  });
  // v1.1: expose renderer helpers + action table so js/ui/ui2.js can extend screens without forking this file
  UI.A = A;
  UI.h = { show, esc, rc, slotHTML, tileHTML, compareHTML, rackHTML, detailHTML, fusionHTML, GLYPH, eqItem };
  UI.init = () => {
    const r = root();
    const onClick = e => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      e.stopPropagation();
      LL.Audio.init(); LL.Audio.play('ui');
      if (el.dataset.act !== 'resetSave') UI.resetArm = false;
      if (el.dataset.act !== 'fuse') UI.fuseConfirm = false;
      A[el.dataset.act] && A[el.dataset.act](el);
    };
    for (const n of [r, $('topbar'), $('dock'), $('hud')]) n.addEventListener('click', onClick);
    r.addEventListener('change', e => { if (e.target.id === 'importFile') return importFile(e.target); if (e.target.dataset.set) onSetting(e.target); });
    r.addEventListener('input', e => { const k = e.target.dataset.set; if (k === 'vol' || k === 'volsfx' || k === 'volui' || k === 'volmusic' || k === 'volmenu' || k === 'volamb' || k === 'shake' || k === 'vfx' || k === 'askn' || k === 'askr') onSetting(e.target); else if (k === 'uiscale') { const v = $('uisv'); if (v) v.textContent = e.target.value + '%'; } else if (k === 'rscale') { const v = $('rsv'); if (v) v.textContent = e.target.value + '%'; } });
    UI.applyGfx = () => { LL.FX.glowQ = { low: 0.55, medium: 0.8, high: 1 }[S().settings.glowQ] || 1; $('fps').classList.toggle('hidden', !S().settings.showFps); };
    UI.applyGfx();
  };
  function importFile(input) {
    const f = input.files && input.files[0]; if (!f) return;
    LL.Platform.readFile(f).then(text => { LL.Save.importJSON(text); LL.Audio.applyVolume(); UI.toast('Save imported'); return true; }) // v2.0.1: file access through LL.Platform
      .catch(err => { UI.toast('Import failed: ' + err.message); return false; }).then(ok => { if (UI.afterImport) UI.afterImport(ok); else UI.showSettings(); }); // v2.0.7: the first-launch screen returns elsewhere
  }
})(window.LL);

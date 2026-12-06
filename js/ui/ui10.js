// VECTOR WARFARE v1.8 Tier 3 UI — Secondary + Ultimate slots on the paperdoll, Inspector actions, inventory sort and
// fusion automation strip, crate Auto-Open, Overdrive socket (Tech-Parts tab), SSS Ultimate forge card, HUD Ultimate chip.
(function (LL) {
  const UI = LL.UI, A = LL.A18, G = LL.G, I = LL.Icons, U = LL.U, S = () => LL.Save.data;
  const esc = UI.h.esc, fmt = U.fmt, play = n => LL.Audio.play(n);
  const $q = sel => (typeof document !== 'undefined' && document.querySelector) ? document.querySelector(sel) : null;

  // ---------- glyphs ----------
  I.add('slot_ultimate', '<path d="M12 2l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 15.6 6.6 18.5l1.2-6L3.3 8.3l6.1-.7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="10.8" r="2.4" fill="currentColor"/>', '2.3 1 19.4 18.5');
  I.add('slot_secondary', '<path d="M3 14h11l2-3h5v3h-3l-2 3H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 10h8M8 7h4" stroke="currentColor" stroke-width="1.8"/>', '2 6 20 12');
  const ULT_GLYPH = {
    arc7: '<path d="M13 2L5 13h6l-2 9 9-12h-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    hx3: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 12h8M12 8v8" stroke="currentColor" stroke-width="1.8"/>',
    tk5: '<rect x="4" y="4" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="4 2"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
    mr9: '<path d="M5 20l3-9M12 20V8M19 20l-3-9" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="7" r="2" fill="currentColor"/><circle cx="12" cy="4" r="2" fill="currentColor"/><circle cx="16" cy="7" r="2" fill="currentColor"/>',
    ov2: '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 13l5-5M7 5l-2-2M17 5l2-2" stroke="currentColor" stroke-width="1.8"/>',
    vx100: '<path d="M12 1v9M12 14v9" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 12h4M16 12h4M6 6l2.5 2.5M18 18l-2.5-2.5M18 6l-2.5 2.5M6 18l2.5-2.5" stroke="currentColor" stroke-width="1.5"/>'
  };
  for (const [k, g] of Object.entries(ULT_GLYPH)) I.add('ult_' + k, g, '1 1 22 22');
  const baseKey = I.itemKey;
  I.itemKey = it => it && it.slot === 'ultimate' && I.has('ult_' + it.ult) ? 'ult_' + it.ult : baseKey(it);
  if (LL.SLOT_NAME) LL.SLOT_NAME.ultimate = 'Ultimate';

  // ---------- Armory: Secondary + Ultimate slots, Inspector actions, sort + automation strip ----------
  const extraSlot = (kind, it, label) => '<button class="eqslot x18 ' + kind + (it ? UI.borderClass(it) : '') + '" data-act="' + (it ? 'armSel' : 'armFilter') + '" data-id="' + (it ? it.id : kind === 'sec' ? 'weapon' : 'ultimate') + '">' +
    '<span class="g">' + (it ? I.item(it) : I.svg(kind === 'sec' ? 'slot_secondary' : 'slot_ultimate')) + '</span>' +
    (it ? '<span class="lvb">+' + it.lvl + '</span><span class="eqtxt"><small class="x18k">' + label + (kind === 'sec' ? ' · ' + Math.round(A.secMul(it) * 100) + '% dmg' : '') + '</small><b class="' + UI.rarityClass(it) + '">' + esc(it.name) + '</b></span>'
      : '<span class="eqtxt"><small class="x18k">' + label + '</small><b class="note">' + (kind === 'sec' ? 'Select a blueprint' : 'Raid / Sanctum drops') + '</b></span>') + '</button>';
  const autoStrip = () => {
    const af = S().settings.autoFuse, so = S().settings.invSort;
    const sorts = Object.entries(A.SORTS).map(([k, n]) => '<button class="chipb' + (so === k ? ' on' : '') + '" data-act="invSort" data-id="' + k + '">' + n + '</button>').join('');
    const tg = (k, n, on) => '<button class="chipb tg18' + (on ? ' on' : '') + '" data-act="afToggle" data-id="' + k + '" aria-pressed="' + !!on + '">' + n + '</button>';
    const gear = ['off', 'common', 'rare', 'epic', 'legendary'], gi = gear.indexOf(af.gear);
    return '<div class="inv18"><div class="row"><label class="cap">Sort</label><div class="chips18">' + sorts + '</div></div>' +
      '<div class="row"><label class="cap">Auto-Fuse</label><div class="chips18"><button class="chipb tg18' + (gi > 0 ? ' on' : '') + '" data-act="afGear" title="Cycles the highest rarity fused 3-to-1 (protected: equipped, graded, set, Unique, Twin and handcrafted items)">Gear ≤ ' + ({ off: 'Off', common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' })[af.gear] + '</button>' +
      tg('charms', 'Charms', af.charms) + tg('parts', 'Tech-Parts', af.parts) + tg('twin', 'Twin', af.twin) + tg('onBank', 'After runs', af.onBank) +
      '<button class="btn small primary" data-act="afRun" title="Runs every fusion now (gear uses Rare if the gear rule is off)">Fuse now</button></div></div></div>';
  };
  const baseArm = UI.showArmory;
  UI.showArmory = (...a) => {
    const r = baseArm(...a);
    if ((UI.armTab || 'gear') !== 'gear') return r;
    const doll = $q('#screens .a3-l .paperdoll');
    if (doll && doll.insertAdjacentHTML) doll.insertAdjacentHTML('afterend', '<div class="x18row">' + extraSlot('sec', A.secItem(), 'SECONDARY') + extraSlot('ult', A.ultItem(), 'ULTIMATE') + '</div>');
    const filt = $q('#screens .a3-r .filt');
    if (filt && filt.insertAdjacentHTML) { filt.insertAdjacentHTML('beforeend', '<button class="chipb' + (UI.armFilter === 'ultimate' ? ' on' : '') + '" data-act="armFilter" data-id="ultimate" title="Ultimate modules">' + I.svg('slot_ultimate') + '</button>'); filt.insertAdjacentHTML('afterend', autoStrip()); }
    return r;
  };
  const baseExtra = UI.h.extraInspector;
  UI.h.extraInspector = it => {
    let h = baseExtra ? baseExtra(it) : '';
    if (!it) return h;
    const sv = S();
    if (it.slot === 'weapon') {
      const isSec = sv.armory.equipped.secondary === it.id && A.secItem();
      if (isSec) h += '<div class="x18box"><b>Secondary weapon</b><p class="note">Fires alongside your Primary at ' + Math.round(A.secMul(it) * 100) + '% damage and adds 40% of its stats. Hostile density +30% while equipped.</p><button class="btn small" data-act="secClear">Remove Secondary</button></div>';
      else if (A.secOk(it, sv)) h += '<div class="x18box"><b>Secondary weapon</b><p class="note">Run this blueprint beside your Primary at ' + Math.round(A.secMul(it) * 100) + '% damage (+40% of its stats). Hostiles come 30% denser to compensate.</p><button class="btn small primary" data-act="secSet" data-id="' + it.id + '">Equip as Secondary</button></div>';
      else if (LL.Grade.isSS(it)) h += '<p class="note x18n">SS / SSS weapons are Primary-only.</p>';
    }
    if (it.slot === 'ultimate') {
      const def = LL.ULTIMATES[it.ult];
      h += '<div class="x18box ult"><b>' + esc(def.cls) + (it.usss ? ' · SSS' : '') + '</b><p>' + esc(def.desc(A.ultMag(it))) + '</p><small class="note">Strength ×' + A.ultMag(it).toFixed(2) + ' (rarity × level). Cooldown ' + def.cd + 's.</small></div>';
    }
    return h;
  };
  Object.assign(UI.A, {
    secSet: el => { if (A.setSecondary(el.dataset.id)) { play('pickup'); UI.toast('Secondary equipped'); } else play('deny'); UI.showArmory(); },
    secClear: () => { A.clearSecondary(); play('ui'); UI.showArmory(); },
    invSort: el => { S().settings.invSort = el.dataset.id; LL.Save.save(); play('ui'); UI.showArmory(); },
    afToggle: el => { const af = S().settings.autoFuse; af[el.dataset.id] = !af[el.dataset.id]; LL.Save.save(); play('ui'); UI.showArmory(); },
    afGear: () => { const af = S().settings.autoFuse, L2 = ['off', 'common', 'rare', 'epic', 'legendary']; af.gear = L2[(L2.indexOf(af.gear) + 1) % L2.length]; LL.Save.save(); play('ui'); UI.showArmory(); },
    afRun: () => { const r = A.runAllNow(); play(r.total ? 'fuse' : 'deny'); UI.toast(r.total ? 'Fused: ' + r.gear + ' gear · ' + r.charms + ' charms · ' + r.parts + ' parts · ' + r.twin + ' Twin' : 'Nothing to fuse'); UI.showArmory(); }
  });
  const baseUneq = UI.A.unequip;
  UI.A.unequip = el => { const sv = S(); if (sv.armory.equipped.secondary === el.dataset.id) { A.clearSecondary(); return UI.showArmory(); } return baseUneq(el); };

  // ---------- Crates: Auto-Open ----------
  const baseCrates = UI.showCrates;
  UI.showCrates = (...a) => {
    const r = baseCrates(...a);
    if (typeof document === 'undefined' || !document.querySelectorAll) return r;
    const stop = S().settings.autoOpenStop;
    for (const b of document.querySelectorAll('#screens [data-act="openCrate"]')) {
      const [t, n] = (b.dataset.id || '').split(':'); if (n !== '10' || !LL.CRATES[t]) continue;
      b.insertAdjacentHTML('afterend', '<button class="btn auto18" data-act="autoOpen" data-id="' + t + '" title="Opens ×10 batches until you run out, a stop rule hits, or 25 batches. Auto-salvage rules apply.">Auto-Open<small>stop: ' + ({ none: 'never', mythic: 'Mythic / S', s: 'S-Grade' })[stop] + '</small></button>');
    }
    const host = document.querySelector('#screens .cbanners');
    if (host) host.insertAdjacentHTML('beforebegin', '<div class="ao18"><label class="cap">Auto-Open stops on</label><div class="chips18">' + [['s', 'S-Grade'], ['mythic', 'Mythic or S'], ['none', 'Never']].map(([k, n]) => '<button class="chipb' + (stop === k ? ' on' : '') + '" data-act="aoStop" data-id="' + k + '">' + n + '</button>').join('') + '</div></div>');
    return r;
  };
  Object.assign(UI.A, {
    aoStop: el => { S().settings.autoOpenStop = el.dataset.id; LL.Save.save(); play('ui'); UI.showCrates(); },
    autoOpen: el => {
      const res = A.autoOpen(el.dataset.id, S().settings.autoOpenStop);
      if (!res.batches) { play('deny'); UI.toast('Not enough Keys or Scrap'); return UI.showCrates(); }
      UI.toast(res.batches + ' batch' + (res.batches > 1 ? 'es' : '') + ' · ' + res.all.length + ' items · ' + res.salvaged + ' auto-salvaged' + (res.stopHit ? ' · stopped on ' + res.stopHit.name : ''));
      if (UI.showRevealGrid && res.items.length) { const best = res.stopHit || res.items[0]; UI.showRevealGrid({ items: res.items.slice(-60), designs: res.designs, type: res.type }, best); } else UI.showCrates();
    }
  });

  // ---------- Tech-Parts: Overdrive socket ----------
  const baseTech = UI.techTabHTML;
  if (baseTech) UI.techTabHTML = () => {
    const h = baseTech(), wid = UI.tpW || (LL.V17 && LL.V17.primaryWid && LL.V17.primaryWid()); if (!wid || !LL.WEAPONS[wid]) return h;
    const d = A.odData(), act = A.odActive(wid), list = A.odFor(wid);
    const cards = list.map(id => {
      const o = LL.OVERDRIVE[id], rk = d.own[id] || 0, on = act && act.id === id;
      return '<div class="od18' + (on ? ' on' : '') + (rk ? '' : ' lock') + (o.major ? ' major' : '') + '"><div class="odh"><b>' + esc(o.name) + '</b><span class="odk">' + (o.major ? 'MAJOR' : 'MINOR') + '</span></div><p>' + esc(o.desc) + '</p>' +
        '<div class="odr">' + [1, 2, 3].map(k => '<i class="' + (k <= rk ? 'on' : '') + '"></i>').join('') + '<small>' + (rk ? 'Rank ' + ['', 'I', 'II', 'III'][rk] + ' · +' + 25 * (rk - 1) + '% effect' : 'Not found yet') + '</small></div>' +
        (rk ? '<button class="btn small' + (on ? '' : ' primary') + '" data-act="odSet" data-w="' + wid + '" data-id="' + (on ? '' : id) + '">' + (on ? 'Remove' : 'Install') + '</button>' : '') + '</div>';
    }).join('');
    const sec = '<div class="odsec"><div class="row spread"><label class="cap">Overdrive socket · ' + esc(LL.WEAPONS[wid].name) + '</label><small class="note">' + list.length + ' design' + (list.length === 1 ? '' : 's') + ' for this weapon · drops from raid bosses, Sector 07–09 commanders and deep Sanctums</small></div>' +
      (list.length ? '<div class="odgrid">' + cards + '</div>' : '<p class="note">No Overdrive designs exist for this weapon.</p>') + '</div>';
    return h.replace('<div class="tpsocks">', sec + '<div class="tpsocks">');
  };
  UI.A.odSet = el => { if (A.odSet(el.dataset.w, el.dataset.id || null)) play('socket'); else play('deny'); UI.showArmory(); };

  // ---------- Forge: SSS Ultimate ----------
  const baseForge = UI.forgeTabHTML;
  if (baseForge) UI.forgeTabHTML = () => {
    const h = baseForge(), c = A.SSS_ULT_COST, a = S().account, f = A.sssUltFodder(), ok = A.canForgeUlt(), has = S().inventory.some(i => i.usss);
    const card = '<div class="ult18' + (ok ? ' ready' : '') + '"><span class="g">' + I.plate('ult_vx100', { rarity: 'mythic', grade: 'sss' }) + '</span><div><b>VX-100 Terminus Array</b><small class="sssk">SSS ULTIMATE</small><p>' + esc(LL.ULTIMATES.vx100.desc(2.2)) + '</p>' +
      '<div class="ucost"><span class="' + ((a.solaris || 0) >= c.solaris ? 'ok' : 'no') + '">' + (a.solaris || 0) + ' / ' + c.solaris + ' Solaris</span><span class="' + (a.scrap >= c.scrap ? 'ok' : 'no') + '">' + fmt(a.scrap) + ' / ' + fmt(c.scrap) + ' Scrap</span><span class="' + (f ? 'ok' : 'no') + '">' + (f ? 'Sacrifice: ' + esc(f.name) + ' +' + f.lvl : 'Needs an unequipped Mythic Ultimate') + '</span></div>' +
      '<button class="btn primary" data-act="forgeUlt"' + (ok ? '' : ' disabled') + '>' + (has ? 'Forge another' : 'Forge VX-100') + '</button></div></div>';
    return h + card;
  };
  UI.A.forgeUlt = () => { const it = A.forgeUlt(); if (it) { play('forge'); UI.toast('Forged: ' + it.name); UI.armSel = it.id; UI.armTab = 'gear'; } else play('deny'); UI.showArmory(); };

  // ---------- HUD: Ultimate chip ----------
  const baseBuffs = UI.extraBuffs;
  UI.extraBuffs = (out, chip) => {
    if (baseBuffs) baseBuffs(out, chip);
    const u = A.ultItem(), R = G.ult; if (!u || !R) return;
    const def = LL.ULTIMATES[u.ult];
    if (u.ult === 'hx3') { out.push(chip(def.col, I.svg('ult_hx3'), R.hxT > 0 ? 'HARDLINE' : 'HARDLINE', R.hxT > 0 ? R.hxT.toFixed(1) + 's' : R.hxCd > 0 ? Math.ceil(R.hxCd) + 's' : 'READY', R.hxT > 0 ? R.hxT / 5 : 1 - Math.max(0, R.hxCd) / 40, R.hxT > 0)); return; }
    const t = Math.max(0, R.t), on = R.ovT > 0 || (R.beacon && R.beacon.t > 0);
    out.push(chip(def.col, I.svg('ult_' + u.ult), def.name.split(' ')[0], on ? 'ACTIVE' : t < 0.3 ? 'READY' : Math.ceil(t) + 's', 1 - t / def.cd, on || t < 0.3));
  };

  // ---------- Skill tree v1.8: glyphs for the row-4 Legendary nodes, Command Ranks panel ----------
  const sg = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const GL18 = {
    b_pen: sg('M3 12h12', 2.2) + sg('M13 7l7 5-7 5z', 1.7) + sg('M6 8v8', 1.4),
    b_over: sg('M3 17l5-5 4 3 8-9', 1.9) + sg('M15 6h5v5', 1.7) + '<circle cx="5" cy="19" r="1.6" fill="currentColor"/>',
    r_casc: '<circle cx="7" cy="7" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="17" cy="7" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="16" r="3" fill="currentColor"/>' + sg('M9 9l2 4M15 9l-2 4', 1.4),
    r_link: sg('M4 10h8l2-3h6M4 16h8l2-3h6', 1.7) + sg('M8 10v6', 1.4),
    h_refl: sg('M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z', 1.6) + sg('M8 13l3-4 2 3 3-4', 1.8),
    h_adr: sg('M3 12h4l2-5 3 10 2-6 2 3h5', 1.9)
  };
  const baseGlyph = UI.glyph;
  UI.glyph = k => GL18[k] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + GL18[k] + '</svg>' : baseGlyph(k);
  const T18 = LL.T18;
  const cmdHTML = () => {
    const d = T18.data(), rk = T18.ranks(), c = T18.cost(), tot = T18.total(), pct = Math.min(100, d.xp / c * 100);
    const cards = Object.keys(T18.TRACKS).map(k => { const t = T18.TRACKS[k], ok = d.xp >= c;
      return '<button class="cmd18' + (ok ? ' can' : '') + '" style="--cc:' + t.col + '" data-act="cmdBuy" data-id="' + k + '"' + (ok ? '' : ' aria-disabled="true"') + ' title="' + esc(t.desc) + ' per rank"><span class="ck">' + esc(t.name) + '</span><b class="num">' + rk[k] + '</b><small>' + esc(t.desc) + '</small></button>'; }).join('');
    return '<section class="cmdr18"><div class="cmh"><div><h3>Command Ranks</h3><small class="note">Uncapped. Every point of account XP from runs also fills Command XP; each rank costs 9% more than the last.</small></div>' +
      '<div class="cmx"><label>Next rank</label><b class="num">' + fmt(Math.floor(d.xp)) + '<small> / ' + fmt(c) + '</small></b><div class="mtr"><i style="width:' + pct.toFixed(1) + '%"></i></div><small class="note">' + tot + ' ranks owned</small></div>' +
      '<button class="btn small danger" data-act="cmdRespec"' + (tot ? '' : ' disabled') + ' title="Refunds every Command XP spent">Reset ranks</button></div><div class="cmgrid">' + cards + '</div></section>';
  };
  UI.cmdRanksHTML = cmdHTML;
  const baseSkills = UI.showSkills;
  UI.showSkills = () => { baseSkills(); const host = $q('.sk7 .ascdash'); if (host && host.insertAdjacentHTML) host.insertAdjacentHTML('beforebegin', cmdHTML()); };
  UI.A.cmdBuy = el => { if (T18.buy(el.dataset.id)) play('cmdrank'); else play('deny'); UI.showSkills(); };
  UI.A.cmdRespec = () => { const n = T18.respec(); if (n) { play('ui'); UI.toast('Command Ranks reset: ' + fmt(n) + ' XP refunded'); } UI.showSkills(); };

  // ---------- Codex: v1.8 systems (no raw markdown; cards + key tables) ----------
  const CP = UI.codexPages, cx = UI.cx;
  if (CP && cx) {
    const card = (col, icon, name, cls, txt, rows) => '<div class="ccard sm" style="--bc:' + col + '"><div class="cch"><span class="ccic" style="color:' + col + '">' + icon + '</span><div><b>' + esc(name) + '</b>' + (cls ? '<small class="cls">' + esc(cls) + '</small>' : '') + '</div></div><p>' + esc(txt) + '</p>' + (rows ? cx.kt(rows) : '') + '</div>';
    const pc = x => Math.round(x * 100) + '%';
    const SEC_NAMES = LL.SECTORS.reduce((o, sc) => (o[sc.id] = sc.name, o), {});
    if (CP.hostiles) { const base = CP.hostiles; CP.hostiles = () => base() +
      cx.sec('Sector Variants', 'Each sector fields one variant chassis. Death effects are always telegraphed before they hit.') + '<div class="cgrid sm4">' +
      Object.entries(LL.VARIANTS).map(([sid, v]) => card(v.color, UI.glyph('boss'), v.name, (SEC_NAMES[sid] || sid) + ' · ' + ((LL.ENEMIES[v.base] || {}).name || v.base), v.desc, [['Hull', '×' + v.hp], ['Damage', '×' + v.dmg], ['Share', pc(v.share)]])).join('') + '</div>' +
      cx.sec('Reading telegraphs', 'Every v1.8 commander attack is drawn before it lands. The fill grows until the strike; circles show a countdown arc.') + '<div class="cgrid sm">' +
      [['Line / lane', 'A painted strip. Step sideways out of it.'], ['Circle / safe cell', 'Red circles hit inside. Mortar carpets mark the safe cells instead: stand in one.'], ['Ring / wave', 'Expanding rings hit at their edge. Marked gaps let you pass through.'], ['Sweep beam', 'The wedge shows the whole arc it will sweep; chevrons show the direction.'], ['Seeker missile', 'Slow turning: outrun it, break line, or dash through.']]
        .map(([n, t]) => card('#ff5a3a', UI.glyph('boss'), n, 'Telegraph', t)).join('') + '</div>'; }
    if (CP.gear) { const base = CP.gear; CP.gear = () => base() +
      cx.sec('Secondary weapon', 'Equip any standard or S-Grade blueprint beside the Primary. SS / SSS weapons stay Primary-only.') + '<div class="cgrid sm">' +
      card('var(--amber)', I.svg('slot_secondary'), 'Secondary slot', 'Armory · Loadout', 'Fires alongside the Primary from wave 1 and adds 40% of its blueprint stats. Hostile density +30% while equipped.', [['Damage', 'Common 55% → Mythic 90%'], ['S-Grade', '+15%'], ['Per level', '+0.2%']]) + '</div>' +
      cx.sec('Ultimate modules', 'One Ultimate slot. Damage is measured in seconds of your live DPS, so it keeps pace with your build.') + '<div class="cgrid sm">' +
      Object.entries(LL.ULTIMATES).map(([k, d]) => card(d.col, I.svg('ult_' + k), d.name, d.cls + (k === 'vx100' ? ' · SSS' : '') + ' · ' + d.cd + 's', d.desc(k === 'vx100' ? 2.2 : 1))).join('') + '</div>' +
      cx.sec('Ascendant perks', 'A fifth perk tier on SS and SSS weapons and equipment.') + '<div class="cgrid sm">' +
      Object.entries(LL.SS_PERKS).map(([sl, d]) => card('var(--ss1)', I.slot(sl), d.name, (LL.SLOT_NAME[sl] || sl) + ' · Ascendant', d.desc)).join('') + '</div>'; }
    if (CP.tech) { const base = CP.tech; CP.tech = () => base() +
      cx.sec('Overdrive socket', 'A fourth socket per weapon. Each design is made for one weapon (standard 1, S / SS 2, SSS 3). Duplicates rank it to III (+25% effect each).') + '<div class="cgrid sm">' +
      Object.values(LL.OVERDRIVE).map(o => card(o.major ? 'var(--hazard)' : 'var(--line2)', I.weapon ? I.weapon(o.w) : '', o.name, ((LL.WEAPONS[o.w] || {}).name || o.w) + ' · ' + (o.major ? 'Major' : 'Minor'), o.desc)).join('') + '</div>'; }
    if (CP.mech) { const base = CP.mech; CP.mech = () => {
      const V = LL.V18, ex = LL.DIFFICULTIES.extinction;
      return base() + cx.sec('Endgame rules', 'Extinction, Threat Lock, operation length and raid cycles.') + '<div class="cgrid sm">' +
        card('var(--red)', UI.glyph('boss'), 'Extinction', 'Difficulty · above Cataclysmic', 'Hostile Hull matches your measured damage output, every hit removes a minimum share of Max Hull, and post-hit invulnerability is short. Movement is survival.', [['Damage', '×' + ex.dmg], ['Density', '×' + ex.spawn], ['Hit floor', pc(V.FLOOR.extinction || 0.09) + ' Max Hull'], ['Gate', 'Clear Cataclysmic or ' + fmt(LL.DIFF_GATES.extinction.power) + ' Power']]) +
        card('var(--amber)', UI.glyph('status'), 'Threat Lock', 'Cataclysmic, Extinction, Endless', 'Hostile Hull eases toward your live DPS so fights stay meaningful. Threat reads Power against your measured damage dealt and damage taken.') +
        card('var(--amber)', UI.glyph('status'), 'Operation length', 'Wave caps', 'Sector Ops completes on the wave ' + V.CAPS.sector + ' commander, Swarm on wave ' + V.CAPS.swarm + '. Completion pays Keys, Designs, Cores and ×1.5 Scrap. Endless removes the cap; hostiles keep scaling.') +
        card('var(--red)', UI.glyph('boss'), 'Raid cycles', 'Boss Raid · unlimited', 'Each raid boss kill banks its payout and drops loot. Extract, or start the next cycle: ×1.3 Hull, ×1.1 damage and ×1.25 loot per cycle.') + '</div>' +
        cx.sec('Dungeon Expedition', 'Run Augments carry down every floor. Floor Conditions start at Depth II.') + '<div class="cgrid sm4">' +
        Object.values(LL.AUGMENTS).map(a => card('var(--amber)', UI.glyph('status'), a.name, 'Augment · max ' + a.max, a.desc)).join('') +
        Object.values(LL.FLOOR_CONDS).map(c => card('var(--hazard)', UI.glyph('status'), c.name, 'Floor Condition', c.desc)).join('') + '</div>' +
        cx.sec('Command Ranks', 'Uncapped account progression on the Skills screen. Account XP from runs also fills Command XP.') + '<div class="cgrid sm4">' +
        Object.values(LL.T18.TRACKS).map(t => card(t.col, UI.glyph('status'), t.name, 'Per rank', t.desc)).join('') + '</div>';
    }; }
  }
})(window.LL);

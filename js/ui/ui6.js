// VECTOR WARFARE v1.5 — UI: new glyphs (SS equipment, Calibrations, 4 new sets, SAPPER, HUD), Armory Field Calibrations +
// SS equipment forge + set targeting, operator profiles, HUD revision (icon strip, Power/Threat gauge, DPS, class + set readouts).
(function (LL) {
  const UI = LL.UI, I = LL.Icons, U = LL.U, G = LL.G, V = LL.V15, A = UI.A, L = LL.Loadout;
  const esc = U.esc, S = () => LL.Save.data, RI = r => LL.RARITIES.indexOf(r), fmt = U.fmt;
  const st = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const fl = d => '<path d="' + d + '" fill="currentColor"/>';
  const ci = (x, y, r, f) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + (f ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8"') + '/>';
  const cut = (d, w) => '<path d="' + d + '" fill="none" stroke="#0c0d0d" stroke-width="' + (w || 1.5) + '" stroke-linecap="round" stroke-linejoin="round"/>';

  // =============================== glyphs ===============================
  const GLY = {
    // SS-Grade equipment
    ssg_vx21: st('M12 1.8l8.8 5.1v10.2L12 22.2l-8.8-5.1V6.9z', 1.6) + fl('M12 6c.9 2.8 4.3 4.5 4.3 8.2a4.3 4.3 0 0 1-8.6 0c0-2 1.1-3.3 2.1-4.1 0 1.4.8 2.4 1.7 2.4C12.7 10.3 11 8.2 12 6z') + st('M1.5 12h1.7M20.8 12h1.7', 1.4),
    ssg_vx32: fl('M4.5 2.5h15v10c0 4.7-3.3 7.9-7.5 9-4.2-1.1-7.5-4.3-7.5-9z') + cut('M8 6.5h8M8 10h8M12 12.5v6', 1.7) + cut('M4.5 2.5h15', 1),
    ssg_vx43: fl('M8.6 2h6.8v5.2l2.8 6.8H5.8l2.8-6.8z') + cut('M9 9.5h6', 1.3) + st('M7.5 17l-2.3 5M12 17v5.5M16.5 17l2.3 5', 1.7),
    ssg_vx54: fl('M4.5 7.6h3.3v3.2H4.5zM8.6 6h3.3v4.8H8.6zM12.7 6H16v4.8h-3.3zM16.8 7.6h2.9v3.2h-2.9z') + fl('M4.5 11.6h15.2v4.8c0 2.9-2.3 5.2-5.2 5.2h-4.8c-2.9 0-5.2-2.3-5.2-5.2z') + cut('M13.2 12.6l-2.2 3.1h2.7l-2.2 3.6', 1.6),
    ssg_vx65: ci(12, 12, 8.6) + ci(12, 12, 1.8, 1) + fl('M12 2.2l1.8 3.3h-3.6zM3.5 16.9l3.7-.4-1.8 3.1zM20.5 16.9l-3.7-.4 1.8 3.1z') + st('M12 7.2v2.2M8 14.4l1.9-1.1M16 14.4l-1.9-1.1', 1.4),
    // Field Calibrations
    cal_dmg: fl('M10.2 3h3.6l1.2 3.5v11H9V6.5z') + fl('M8.5 18.5h7v2.5h-7z'),
    cal_rate: st('M4 6l6 6-6 6M11 6l6 6-6 6', 2) + st('M19.5 6v12', 1.6),
    cal_cdr: ci(12, 12, 8.5) + st('M12 6.5V12l3.8 2.4', 1.9) + st('M12 1.5v2M22.5 12h-2', 1.4),
    cal_hp: fl('M12 2l8.5 3.2v6.4c0 5-3.6 8.6-8.5 10.4C7.1 20.2 3.5 16.6 3.5 11.6V5.2z') + cut('M12 7.5v8M8 11.5h8', 2),
    cal_armor: fl('M3.5 4h17v6H3.5zM3.5 11.5h17v6H3.5z') + cut('M7 7h2M15 7h2M7 14.5h2M15 14.5h2', 1.4) + st('M6 20.5h12', 1.6),
    cal_regen: st('M2 12h4.5l2-4 3 8 2.5-6 1.5 2H22', 1.8),
    cal_move: fl('M3 10.5h11V6l7 6-7 6v-4.5H3z'),
    cal_dash: fl('M11 6l8 6-8 6z') + st('M2.5 8h6M4 12h5M2.5 16h6', 1.7),
    cal_pickup: st('M6 3.5v8a6 6 0 0 0 12 0v-8', 3) + fl('M4.3 2.5h3.4v3H4.3zM16.3 2.5h3.4v3h-3.4z'),
    cal_crit: ci(12, 12, 7) + st('M12 2v5M12 17v5M2 12h5M17 12h5', 1.8) + ci(12, 12, 1.4, 1),
    cal_critdmg: fl('M12 2l2.4 6.2L21 9l-5 4.4 1.6 6.6L12 16.6 6.4 20 8 13.4 3 9l6.6-.8z'),
    cal_elite: fl('M3 8l4.5 3.5L12 4l4.5 7.5L21 8l-2 10H5z') + fl('M5 19.5h14V21H5z'),
    cal_range: st('M3 19L19 3', 1.8) + st('M3 15v4h4M15 3h4v4', 1.8) + st('M7.5 12.5l1.6 1.6M10.5 9.5l1.6 1.6M13.5 6.5l1.6 1.6', 1.4),
    cal_speed: fl('M9 8.5h9l3.5 3.5L18 15.5H9z') + st('M2.5 9h4M1.5 12h5M2.5 15h4', 1.7),
    // HUD strip
    hud_wave: st('M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0', 1.7),
    hud_kills: st('M5 5l14 14M19 5L5 19', 2.2) + ci(12, 12, 9.5),
    hud_scrap: fl('M10.4 2h3.2l.5 2.6 2.1.9 2.2-1.5 2.3 2.3-1.5 2.2.9 2.1 2.6.5v3.2l-2.6.5-.9 2.1 1.5 2.2-2.3 2.3-2.2-1.5-2.1.9-.5 2.6h-3.2l-.5-2.6-2.1-.9-2.2 1.5-2.3-2.3 1.5-2.2-.9-2.1-2.6-.5v-3.2l2.6-.5.9-2.1-1.5-2.2 2.3-2.3 2.2 1.5 2.1-.9z') + '<circle cx="12" cy="12" r="3.4" fill="#0c0d0d"/>',
    hud_gear: fl('M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z') + cut('M3 7.5l9 4.5 9-4.5M12 12v9', 1.5),
    hud_power: fl('M13.6 1.5L4.8 13.4h5.9l-2 9.1 9.5-12.6h-6.1z'),
    hud_loot: fl('M12 2.5l8 7-8 12-8-12z') + cut('M4 9.5h16M9 9.5l3 12 3-12M8.5 2.8L9 9.5M15.5 2.8L15 9.5', 1.2),
    hud_dps: st('M3.5 17a8.5 8.5 0 1 1 17 0', 1.9) + st('M12 17l4.5-6.5', 2.2) + ci(12, 17, 1.8, 1) + st('M6.4 11.4l1 .9M12 8.5v1.4M17.6 11.4l-1 .9', 1.4)
  };
  for (const k in GLY) I.add(k, GLY[k], '0 0 24 24');
  // new set glyphs: the slot silhouette with a set emblem stamped in the lower-right corner
  const EMB = {
    ironclad: '<path d="M17.6 12.4l4.5 2.6v5.2l-4.5 2.6-4.5-2.6V15z" fill="currentColor" stroke="#0c0d0d" stroke-width="1.4" paint-order="stroke"/><circle cx="17.6" cy="17.6" r="1.6" fill="#0c0d0d"/>',
    overrun: '<path d="M12.6 12.6l3.6 3.5-3.6 3.5h2.8l3.6-3.5-3.6-3.5zM16.8 12.6l3.6 3.5-3.6 3.5h2.8l3.6-3.5-3.6-3.5z" fill="currentColor" stroke="#0c0d0d" stroke-width="1.3" paint-order="stroke"/>',
    hivelink: '<path d="M15 13l2.2 1.3v2.5L15 18l-2.2-1.2v-2.5zM20 13l2.2 1.3v2.5L20 18l-2.2-1.2v-2.5zM17.5 17.3l2.2 1.3v2.5l-2.2 1.2-2.2-1.2v-2.5z" fill="currentColor" stroke="#0c0d0d" stroke-width="1.2" paint-order="stroke"/>',
    glacier: '<path d="M17.6 11.6l4.4 6.1-4.4 6.1-4.4-6.1z" fill="currentColor" stroke="#0c0d0d" stroke-width="1.4" paint-order="stroke"/><path d="M17.6 13.6v8.2M15.2 17.7h4.8" stroke="#0c0d0d" stroke-width="1.1"/>'
  };
  for (const set in EMB) for (const slot of ['core', 'plating', 'thruster', 'gauntlets', 'optics'])
    I.add('set_' + set + '_' + slot, '<g transform="translate(0.4 0.4) scale(0.76)">' + I.raw('slot_' + slot) + '</g>' + EMB[set], '0 0 24 24');
  const baseKey = I.itemKey;
  I.itemKey = it => (it && it.ssg && I.has('ssg_' + it.ssg) ? 'ssg_' + it.ssg : baseKey(it));

  // operator glyphs (refined set + SAPPER)
  const OPG = {
    deadeye: ci(12, 12, 7.5) + ci(12, 12, 3.6) + ci(12, 12, 1.2, 1) + st('M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5', 1.7),
    vulcan: st('M3 8h12.5l3 2v4l-3 2H3z', 1.7) + st('M5 10.3h9.5M5 13.7h9.5', 1.3) + st('M19.5 9.4l3-1.6M19.5 12h3M19.5 14.6l3 1.6', 1.5) + fl('M6.5 16.5h3.2l-1 4.5H5.5z'),
    bulwark: fl('M12 2l8 3v6.5c0 5-3.6 8.6-8 10.5-4.4-1.9-8-5.5-8-10.5V5z') + cut('M8 8.5h8M8 12h8M10 15.5h4', 1.7),
    spectre: st('M3 13L12 3l9 10-9 8z', 1.7) + st('M12 3v18M7.5 8.5L12 13l4.5-4.5', 1.4),
    sapper: ci(12, 14, 6.3) + ci(12, 14, 2.1, 1) + st('M12 2.5v4.6M9.4 3.6h5.2M3.8 14h1.9M18.3 14h1.9M6.2 8.2l1.4 1.4M17.8 8.2l-1.4 1.4M6.2 19.8l1.4-1.4M17.8 19.8l-1.4-1.4', 1.7)
  };
  UI.opIcon = id => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (OPG[id] || OPG.deadeye) + '</svg>';
  UI.opProfile = o => {
    const p = LL.OP_PROFILE[o.id]; if (!p) return '';
    return '<div class="oprof">' + LL.OP_AXES.map((ax, i) => '<div class="opax"><label>' + ax + '</label><span class="opseg">' + [0, 1, 2, 3, 4].map(j => '<i class="' + (j < p[i] ? 'on' : '') + '"></i>').join('') + '</span></div>').join('') + '</div>';
  };

  // =============================== Armory: SS power line, Field Calibrations ===============================
  const basePerks = L.itemPerks;
  L.itemPerks = it => {
    const out = basePerks(it);
    if (it && it.ssg && LL.SS_GEAR[it.ssg]) out.unshift({ tier: 'SS-Grade', name: LL.SS_GEAR[it.ssg].name, desc: LL.SS_GEAR[it.ssg].desc(V.amp(it)) });
    return out;
  };
  const calChip = (it, id) => { const c = LL.CALIBRATIONS[it.slot][id]; return '<span class="calchip"><i>' + I.svg(c.icon) + '</i><b>' + esc(c.name) + '</b><small>' + esc(V.calText(it, id)) + '</small></span>'; };
  UI.calChips = it => (it && it.cal ? it.cal.filter(Boolean).map(id => calChip(it, id)).join('') : '');
  UI.h.extraInspector = it => {
    if (!it || it.slot === 'weapon' || it.slot === 'charm') return '';
    const n = V.calSlots(it), pool = LL.CALIBRATIONS[it.slot] || {}, a = S().account;
    if (!n) return '<div class="calp lock"><label class="cap">Field Calibration</label><div class="note">Epic and Legendary gear take 1 calibration, Mythic and SS-Grade take 2. Calibrations are permanent stat mods you choose and can swap.</div></div>';
    const sel = UI.calSock || 0, cur = it.cal || [];
    const socks = Array.from({ length: n }, (_, i) => {
      const id = cur[i], c = id && pool[id];
      return '<button class="csock' + (i === sel ? ' on' : '') + (c ? ' fit' : '') + '" data-act="calSock" data-id="' + i + '"><span class="csn">S' + (i + 1) + '</span>' + (c ? '<i>' + I.svg(c.icon) + '</i><b>' + esc(c.name) + '</b><small>' + esc(V.calText(it, id)) + '</small>' : '<i class="empty"></i><b>Empty socket</b><small>Pick a calibration below</small>') + '</button>';
    }).join('');
    const cost = V.calCost(it, sel), afford = a.scrap >= cost.scrap && a.designs >= cost.designs;
    const opts = Object.keys(pool).map(id => {
      const c = pool[id], fitted = cur[sel] === id, other = cur.some((x, i) => x === id && i !== sel);
      return '<button class="copt' + (fitted ? ' on' : '') + '" data-act="calFit" data-id="' + it.id + ':' + sel + ':' + id + '"' + (fitted || other || !afford ? ' disabled' : '') + ' title="' + esc(c.name) + '"><i>' + I.svg(c.icon) + '</i><b>' + esc(c.name) + '</b><small>' + esc(V.calText(it, id)) + '</small>' + (other ? '<em>IN S' + (cur.indexOf(id) + 1) + '</em>' : fitted ? '<em>FITTED</em>' : '') + '</button>';
    }).join('');
    return '<div class="calp"><div class="calh"><label class="cap">Field Calibration</label><span class="calcost">Socket S' + (sel + 1) + ' · <b class="' + (a.scrap >= cost.scrap ? 'okc' : 'noc') + '">' + fmt(cost.scrap) + '</b> Scrap · <b class="' + (a.designs >= cost.designs ? 'okc' : 'noc') + '">' + cost.designs + '</b> Designs</span></div>' +
      '<div class="csocks">' + socks + '</div><div class="copts">' + opts + '</div><small class="note">Values scale with rarity (SS ×2.2) and +0.4% per item level. Re-fitting a socket costs the same again.</small></div>';
  };

  // =============================== Relic Forge tab: SS weapons + SS equipment ===============================
  const meter = (have, need, cls) => '<div class="mtr ' + (cls || '') + '"><i style="width:' + Math.min(100, have / Math.max(1, need) * 100) + '%"></i></div>';
  const TRACK_TXT = {
    weapon: { e: 'Per rank: +12% Divine damage, +5% area. Rank V adds a reverse follow-up strike.', v: 'Per rank: +12% Void damage, +chain reach. Rank V adds one extra Void projectile.' },
    gear: { e: 'Per rank: +6% to every base stat of this piece.', v: 'Per rank: +15% to this piece\'s SS power.' }
  };
  const nodeRow = (it, k) => {
    const ev = it.ev || { e: 0, v: 0 }, r = ev[k] | 0, costs = k === 'e' ? LL.SS_TRACK.solarCost : LL.SS_TRACK.voidCost, can = LL.Forge.canTrack(it, k);
    const nodes = costs.map((c, i) => {
      const done = i < r, next = i === r, cls = done ? ' done' : next ? (can ? ' next ok' : ' next') : '';
      return '<button class="anode' + cls + '"' + (next && can ? ' data-act="ssTrack" data-id="' + it.id + ':' + k + '"' : ' disabled') + ' title="' + (done ? 'Installed' : c + (k === 'e' ? ' Divine' : ' Void') + ' Cores') + '"><b>' + LL.rank(i + 1) + '</b><small>' + (done ? 'ONLINE' : c + (k === 'e' ? ' SOL' : ' VOID')) + '</small></button>' + (i < 4 ? '<i class="alink' + (done ? ' on' : '') + '"></i>' : '');
    }).join('');
    return '<div class="atrack ' + (k === 'e' ? 'sol' : 'vd') + '"><div class="atrack-h"><b>' + (k === 'e' ? 'Divine Track' : 'Void Track') + '</b><span>' + LL.rank(r) + ' / V</span></div><div class="anodes">' + nodes + '</div><small class="note">' + (LL.Grade.isSSS && LL.Grade.isSSS(it) ? LL.sssTxt(it) : it.slot === 'weapon' ? (LL.SS_TRACK_TXT || TRACK_TXT.weapon) : TRACK_TXT.gear)[k] + '</small></div>';
  };
  UI.ssgBase = UI.ssgBase || {};
  UI.trackText = it => LL.Grade.isSSS && LL.Grade.isSSS(it) ? LL.sssTxt(it) : it.slot === 'weapon' ? (LL.SS_TRACK_TXT || TRACK_TXT.weapon) : TRACK_TXT.gear;
  UI.forgeTabHTML = () => {
    const sv = S(), a = sv.account, c = LL.SS_FORGE, cg = LL.SS_GEAR_FORGE, ok = LL.Forge.canForge(), fv = UI.forgeView || 'weapon';
    const ing = (label, cls, have, need, note) => '<div class="ingr ' + cls + '"><span class="ingr-ic"></span><div><label>' + label + '</label><b class="' + (have >= need ? 'okc' : 'noc') + '">' + fmt(have) + '<small> / ' + fmt(need) + '</small></b>' + meter(have, need, cls) + '<small class="note">' + note + '</small></div></div>';
    const cc = fv === 'gear' ? cg : c;
    const matrix = '<div class="fmatrix">' + ing('Divine Cores', 'sol', a.solar || 0, cc.solar, 'S-Grade salvage, Sector 04–06 caches') + '<span class="fop">+</span>' + ing('Void Cores', 'vd', a.voidc || 0, cc.voidc, 'S-Grade salvage, Sector 04–06 caches') + '<span class="fop">+</span>' + ing('Scrap', 'scr', a.scrap, cc.scrap, fv === 'gear' ? 'Plus one unequipped Mythic of the slot' : 'Runs, salvage, Scrap Caches') + '<span class="fop">' + I.svg('arrow') + '</span>' +
      '<div class="ingr out' + (fv === 'gear' ? '' : ok ? ' ready' : '') + '"><span class="gtag ss">SS-GRADE</span><b>' + (fv === 'gear' ? 'Mythic Equipment' : 'Mythic Weapon') + '</b><small class="note">12.5× curve · Lv.100 · Divine and Void I–V</small></div></div>';
    const view = '<div class="fview"><button class="chipb' + (fv === 'weapon' ? ' on' : '') + '" data-act="forgeView" data-id="weapon">' + I.slot('weapon') + ' Weapons</button><button class="chipb' + (fv === 'gear' ? ' on' : '') + '" data-act="forgeView" data-id="gear">' + I.slot('plating') + ' Equipment <span class="newtag">NEW</span></button></div>';
    let cards;
    if (fv === 'gear') {
      cards = Object.entries(LL.SS_GEAR).map(([id, g]) => {
        const bases = V.gearBases(g.slot).sort((x, y) => (y.lvl || 0) - (x.lvl || 0)), pick = bases.find(b => b.id === UI.ssgBase[id]) || bases[0];
        const chk = pick ? V.canForgeGear(id, pick.id) : { ok: false, why: 'Needs an unequipped Mythic ' + LL.SLOT_NAME[g.slot] };
        const owned = sv.inventory.some(i => i.ssg === id);
        const baseRow = pick ? '<div class="fbase"><span class="g">' + I.item(pick) + '</span><div><small>Sacrifice</small><b class="r-mythic">' + esc(pick.name) + ' +' + (pick.lvl || 0) + '</b><small class="note">Level carries over (max Lv.70)</small></div>' + (bases.length > 1 ? '<button class="btn small" data-act="ssgBase" data-id="' + id + '">Next · ' + bases.length + '</button>' : '') + '</div>'
          : '<div class="fbase none"><span class="g">' + I.slot(g.slot) + '</span><div><small>Sacrifice</small><b>No unequipped Mythic ' + LL.SLOT_NAME[g.slot] + '</b></div></div>';
        return '<div class="fcard ssg" style="--bc:#fff1b8"><span class="g">' + I.item({ slot: g.slot, rarity: 'mythic', grade: 'ss', ssg: id }) + '</span><div class="fcard-b"><div class="badges">' + UI.gradePlate({ grade: 'ss', rarity: 'mythic' }) + '<span class="slt">' + LL.SLOT_NAME[g.slot] + '</span>' + (owned ? '<span class="slt own">OWNED</span>' : '') + '</div><b>' + esc(g.name) + '</b><small class="cls">' + esc(g.cls) + '</small><p>' + esc(g.desc(1)) + '</p><div class="mchips">' + g.kit.map(m => UI.modChip(m)).join('') + '</div>' + baseRow + '</div>' +
          '<button class="btn primary" data-act="ssgForge" data-id="' + id + ':' + (pick ? pick.id : '') + '"' + (chk.ok ? '' : ' disabled') + ' title="' + esc(chk.ok ? 'Forge ' + g.name : chk.why) + '">Forge</button></div>';
      }).join('');
    } else {
      cards = LL.SS_WEAPONS.map(id => { const wd = LL.WEAPONS[id], ev = LL.EVOLVED[wd.evo]; return '<div class="fcard" style="--bc:' + wd.color + '"><span class="g">' + I.weapon(id) + '</span><div class="fcard-b"><div class="badges">' + UI.gradePlate({ grade: 'ss', rarity: 'mythic' }) + '</div><b>' + esc(wd.name) + '</b><small class="cls">' + esc(wd.cls || '') + '</small><p>' + esc(wd.desc) + '</p><small class="note">Evolves with ' + esc(LL.PASSIVES[wd.pair].name) + ' into ' + esc(ev.name) + '.</small></div><button class="btn primary" data-act="ssForge" data-id="' + id + '"' + (ok ? '' : ' disabled') + '>Forge</button></div>'; }).join('');
    }
    const yrow = r => { const y = LL.Gear.coreYield({ slot: 'weapon', grade: 's', rarity: r, lvl: 0 }); return '<tr><td><span class="rtag mini rt-' + r + '">' + LL.RARITY_TAG[r] + '</span></td><td class="num sol">+' + y.solar + '</td><td class="num vd">+' + y.voidc + '</td></tr>'; };
    const salv = sv.inventory.filter(it => LL.Grade.of(it) === 's' && !LL.Gear.isEquipped(sv, it.id)).sort((x, y) => RI(x.rarity) - RI(y.rarity));
    const pc = k => Math.round(LL.SGRADE_CHANCE[k] * 100) + '%';
    const salvList = salv.length ? salv.map(it => { const y = LL.Gear.coreYield(it); return '<div class="srow"><span class="g">' + I.item(it) + '</span><div><b class="' + UI.rarityClass(it) + '">' + esc(it.name) + ' +' + it.lvl + '</b>' + UI.badges(it, true) + '</div><span class="num sol">+' + y.solar + '</span><span class="num vd">+' + y.voidc + '</span><button class="btn small danger" data-act="forgeSalvage" data-id="' + it.id + '">Salvage</button></div>'; }).join('')
      : '<div class="note">No unequipped S-Grade blueprints. S-Grade crates (' + pc('sgrade') + ' per pull) and the Apex Vault (' + pc('vault') + ') drop them, with a ' + LL.PITY_S + '-pull guarantee.</div>';
    const ss = sv.inventory.filter(it => LL.Grade.isSS(it) && it.slot !== 'ultimate' && (fv === 'gear' ? it.slot !== 'weapon' : it.slot === 'weapon'));
    const ssList = ss.length ? ss.map(it => '<div class="sscard"><div class="sshead"><span class="g">' + I.item(it) + '</span><div><b class="r-ss">' + esc(it.name) + '</b>' + UI.badges(it, true) + '<small class="note">' + LL.SLOT_NAME[it.slot] + ' · Lv.' + it.lvl + ' / ' + LL.Gear.maxLvl(it) + (LL.Gear.isEquipped(sv, it.id) ? ' · EQUIPPED' : '') + '</small></div>' + (UI.astralBtn ? UI.astralBtn(it) : '') + '</div>' + nodeRow(it, 'e') + nodeRow(it, 'v') + '</div>').join('')
      : '<div class="note">Forge an SS-Grade ' + (fv === 'gear' ? 'equipment piece' : 'weapon') + ' to unlock its Astral Upgrade Nodes.</div>';
    return '<div class="ftab"><div class="fcol">' + view + '<label class="cap">Forge Recipe</label>' + matrix + '<div class="fcards">' + cards + '</div>' +
      '<label class="cap">Astral Upgrade Nodes</label>' + ssList + '</div>' +
      '<div class="fcol side"><label class="cap">Core Supply</label><p class="note">Divine and Void Cores come from salvaging S-Grade weapon blueprints and from Sector 04–06 commander caches. Salvaging any SS-Grade piece refunds half its forge cost.</p>' +
      '<table class="ytab"><thead><tr><th>S-Grade blueprint</th><th>Divine</th><th>Void</th></tr></thead><tbody>' + LL.RARITIES.map(yrow).join('') + '</tbody></table>' +
      '<label class="cap">Salvage for Cores</label><div class="slist">' + salvList + '</div></div></div>';
  };

  // =============================== Sets tab: 7 sets + set targeting ===============================
  UI.setsTabHTML = () => {
    const sv = S(), eq = LL.Loadout.equippedItems(), counts = LL.Loadout.setCounts(), tgt = sv.crates.setTarget;
    const owned = (k, sl) => sv.inventory.filter(it => it.set === k && it.slot === sl);
    const sets = Object.entries(LL.SETS).map(([k, d]) => {
      const n = counts[k] || 0, isT = tgt === k, have = Object.keys(d.pieces).filter(sl => owned(k, sl).length).length;
      const rows = Object.entries(d.pieces).map(([sl, name]) => {
        const on = eq.some(it => it.slot === sl && it.set === k), own = owned(k, sl), best = own.sort((x, y) => RI(y.rarity) - RI(x.rarity))[0];
        const state = on ? '<span class="pst on">EQUIPPED</span>' : best ? '<button class="pst own" data-act="setEquip" data-id="' + best.id + '">OWNED · EQUIP</button>' : '<span class="pst">MISSING</span>';
        return '<div class="prow' + (on ? ' on' : '') + '"><span class="pchk">' + (on ? '&#10003;' : '') + '</span><span class="g">' + I.svg('set_' + d.icon + '_' + sl) + '</span><div class="pname"><b>' + esc(name) + '</b><div class="mchips">' + ((d.kit && d.kit[sl]) || []).map(m => UI.modChip(m)).join('') + '</div></div>' + state + '</div>';
      }).join('');
      return '<div class="scard' + (n ? ' live' : '') + (isT ? ' tgt' : '') + '" style="--sc:' + d.color + '"><div class="schead"><span class="stic">' + I.svg('set_' + d.icon + '_core') + '</span><div><b>' + esc(d.name) + '</b><small>' + have + '/5 pieces owned · ' + ((d.mode || []).map(m => ({ sector: 'Sector Ops', swarm: 'Swarm', dungeon: 'Dungeon', raid: 'Boss Raid' })[m]).join(' / ') || 'Any mode') + '</small></div><span class="scount">' + n + '<small>/5</small></span></div>' +
        '<div class="spieces">' + rows + '</div><div class="sbon"><div class="stb' + (n >= 2 ? ' on' : '') + '"><span class="pc">2-PC</span>' + esc(d.b2) + '</div><div class="stb' + (n >= 4 ? ' on' : '') + '"><span class="pc">4-PC</span>' + esc(d.b4) + '</div></div>' +
        '<div class="ssrc"><label>Drops</label>' + esc(d.src || 'Any Epic+ drop') + '</div>' +
        '<button class="stgt' + (isT ? ' on' : '') + '" data-act="setTarget" data-id="' + k + '"><i>' + I.svg('cal_crit') + '</i>' + (isT ? 'TARGETED · ' + Math.round(LL.SET_TARGET_SHARE * 100) + '% of set rolls' : 'Target this set') + '</button></div>';
    }).join('');
    const uniq = Object.entries(LL.UNIQUES).map(([k, u]) => {
      const own = sv.inventory.filter(it => it.unique === k), on = eq.some(it => it.unique === k);
      return '<div class="ucard' + (on ? ' on' : '') + '"><div class="uhead"><span class="g">' + I.slot(u.slot) + '</span><div><span class="rtag uq">MYTHIC UNIQUE</span><b class="r-mythic">' + esc(u.name) + '</b><small class="note">' + LL.SLOT_NAME[u.slot] + ' · stat floor +' + Math.round(LL.UNIQUE_STAT.lo * 100) + '–' + Math.round(LL.UNIQUE_STAT.hi * 100) + '%</small></div>' +
        (on ? '<span class="pst on">EQUIPPED</span>' : own.length ? '<button class="pst own" data-act="setEquip" data-id="' + own[0].id + '">OWNED · EQUIP</button>' : '<span class="pst">NOT FOUND</span>') + '</div><p>' + esc(u.desc) + '</p><div class="mchips">' + (u.kit || []).map(m => UI.modChip(m)).join('') + '</div></div>';
    }).join('');
    const rates = Object.entries(LL.SET_CHANCE).filter(e => e[1] > 0).map(([r, v]) => LL.RARITY_NAME[r] + ' ' + Math.round(v * 100) + '%').join(' · ');
    const banner = '<div class="tgtbar' + (tgt ? ' on' : '') + '"' + (tgt ? ' style="--sc:' + LL.SETS[tgt].color + '"' : '') + '><i>' + I.svg(tgt ? 'set_' + LL.SETS[tgt].icon + '_core' : 'cal_crit') + '</i><div><b>' + (tgt ? 'Targeting: ' + esc(LL.SETS[tgt].name) : 'No set targeted') + '</b><small>' + (tgt ? 'Every set roll (runs, crates, raids) has a ' + Math.round(LL.SET_TARGET_SHARE * 100) + '% chance to land on this set; the rest follow home-mode weights.' : 'Target a set to steer half of all set rolls onto it. Free, change any time.') + ' Set roll chance: ' + rates + '.</small></div>' + (tgt ? '<button class="btn small" data-act="setTarget" data-id="' + tgt + '">Clear</button>' : '') + '</div>';
    return '<div class="stab"><div><label class="cap">Tactical Sets · ' + Object.keys(LL.SETS).length + '</label>' + banner + '<div class="scards">' + sets + '</div></div>' +
      '<div><label class="cap">Mythic Uniques</label><p class="note">' + Math.round(LL.UNIQUE_CHANCE * 100) + '% of Mythic drops in a matching slot roll as the Unique. They replace the Awakened perk.</p><div class="ucards">' + uniq + '</div></div></div>';
  };

  // =============================== actions ===============================
  Object.assign(A, {
    calSock: el => { UI.calSock = +el.dataset.id || 0; LL.Audio.play('ui'); UI.showArmory(); },
    calFit: el => {
      const [id, idx, cal] = el.dataset.id.split(':'), r = V.calibrate(id, +idx, cal);
      if (r.ok) { LL.Audio.play('calib'); UI.toast('Calibrated: ' + LL.CALIBRATIONS[S().inventory.find(i => i.id === id).slot][cal].name); } else { LL.Audio.play('deny'); UI.toast(r.why); }
      UI.showArmory();
    },
    forgeView: el => { UI.forgeView = el.dataset.id; LL.Audio.play('ui'); UI.showArmory(); },
    ssgBase: el => {
      const id = el.dataset.id, g = LL.SS_GEAR[id], bases = V.gearBases(g.slot).sort((x, y) => (y.lvl || 0) - (x.lvl || 0));
      const i = bases.findIndex(b => b.id === UI.ssgBase[id]); UI.ssgBase[id] = bases[(Math.max(0, i) + 1) % bases.length].id; LL.Audio.play('ui'); UI.showArmory();
    },
    ssgForge: el => {
      const [id, base] = el.dataset.id.split(':'), it = V.forgeGear(id, base);
      if (it) { LL.Audio.play('forge'); UI.toast('Forged: ' + it.name); UI.armSel = it.id; delete UI.ssgBase[id]; } else { LL.Audio.play('deny'); UI.toast(V.canForgeGear(id, base).why || 'Cannot forge'); }
      UI.showArmory();
    },
    setTarget: el => { const t = V.setTarget(el.dataset.id); LL.Audio.play(t ? 'target' : 'ui'); UI.toast(t ? 'Set targeted: ' + LL.SETS[t].name : 'Set target cleared'); UI.showArmory(); }
  });
  const baseArm = UI.showArmory;
  UI.showArmory = () => { if (UI.calItem !== UI.armSel) { UI.calItem = UI.armSel; UI.calSock = 0; } baseArm(); };

  // =============================== HUD revision ===============================
  // DPS telemetry: Hull actually removed (after armor / plating), 0.25s buckets over a rolling 3s window
  const T = { acc: 0, b: [], t: 0 };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    const h0 = e.hp, r = baseHurt(e, dmg, o);
    if (G.state === 'run' && h0 > 0) { const d = h0 - Math.max(0, e.hp); if (d > 0 && Number.isFinite(d)) T.acc += d; }
    return r;
  };
  UI.dpsAdd = d => { T.acc += d; }; // v2.0.6: damage-over-time ticks
  UI.dps = () => {
    if (G.time < T.t - 1) { T.t = G.time; T.b.length = 0; T.acc = 0; }
    while (G.time - T.t >= 0.25) { T.b.push(T.acc); T.acc = 0; T.t += 0.25; if (T.b.length > 12) T.b.shift(); }
    return T.b.length ? T.b.reduce((a, b) => a + b, 0) / (T.b.length * 0.25) : 0;
  };
  const fmtK = n => LL.U.fmt(n); // v2.0.0: shared suffix formatter (T, Qa, Qi …)
  const $ = id => document.getElementById(id);
  let built = false, frame = 0, raidT = null, lastKills = 0;
  function build() {
    const tr = $('hud-tr'); if (!tr || !tr.querySelector) return;
    built = true;
    const icon = { 'hud-wave': 'hud_wave', 'hud-kills': 'hud_kills', 'hud-scrap': 'hud_scrap', 'hud-gear': 'hud_gear', 'hud-power': 'hud_power', 'hud-mult': 'hud_loot' };
    for (const id in icon) { const b = $(id), p = b && b.parentNode; if (p && p.insertAdjacentHTML && !p.querySelector('.hico')) p.insertAdjacentHTML('afterbegin', '<i class="hico">' + I.svg(icon[id]) + '</i>'); }
    const kw = $('hud-kills') && $('hud-kills').parentNode;
    if (kw && kw.insertAdjacentHTML && !$('hud-dps')) kw.insertAdjacentHTML('afterend', '<div class="stat" id="hud-dps-wrap"><i class="hico">' + I.svg('hud_dps') + '</i><label>DPS</label><b id="hud-dps">0</b></div>');
    const pw = $('hud-power') && $('hud-power').parentNode;
    if (pw && pw.insertAdjacentHTML && !$('hud-ptbar')) { pw.id = 'hud-pt'; pw.insertAdjacentHTML('beforeend', '<i class="ptbar" id="hud-ptbar"><i></i><em></em></i>'); }
    const wv = $('hud-wave') && $('hud-wave').parentNode;
    if (wv && wv.insertAdjacentHTML && !$('hud-wbar')) wv.insertAdjacentHTML('beforeend', '<i class="wbar" id="hud-wbar"><i></i></i>');
    const hp = document.querySelector('#hud-tl .hpwrap');
    if (hp && hp.insertAdjacentHTML && !$('hud-buffs')) hp.insertAdjacentHTML('afterend', '<div id="hud-buffs"></div>');
  }
  const chip = (col, ic, label, val, frac, hot) => '<div class="bchip' + (hot ? ' hot' : '') + '" style="--c:' + col + '"><i class="bic">' + ic + '</i><b>' + label + '</b><span>' + val + '</span>' + (frac !== null && frac !== undefined ? '<em><i style="width:' + Math.round(U.clamp(frac, 0, 1) * 100) + '%"></i></em>' : '') + '</div>';
  function buffs() {
    const ld = G.ld, P = G.player, op = G.op; if (!ld || !op) return '';
    const oc = op.color, oi = UI.opIcon(op.id), out = [];
    if (op.id === 'vulcan') out.push(ld.od > 0 ? chip(oc, oi, 'BARRAGE', ld.od.toFixed(1) + 's', ld.od / 3.5, true) : chip(oc, oi, 'VULCAN', (15 - ld.kills % 15) + ' kills', (ld.kills % 15) / 15));
    else if (op.id === 'bulwark') out.push(chip(oc, oi, 'VENGEANCE', '+' + (12 * (ld.kv || 0)) + '% ATK', (ld.kv || 0) / 5, ld.kv >= 5));
    else if (op.id === 'deadeye') out.push(chip(oc, oi, 'DEADEYE', Math.round(G.stats.crit * 100) + '% crit', Math.min(1, G.stats.crit)));
    else if (op.id === 'spectre') { const sh = P.maxHp * 0.25; out.push(P.hp < P.maxHp - 0.5 ? chip(oc, oi, 'REGEN', '3.5%/s', P.hp / P.maxHp) : chip(oc, oi, 'SHIELD', Math.round((P.shield || 0) / sh * 100) + '%', (P.shield || 0) / sh, (P.shield || 0) >= sh - 0.5)); }
    else if (op.id === 'sapper') { const s = G.sentries || []; out.push(chip(oc, oi, 'SENTRIES', s.length + '/2', s.length ? Math.min(...s.map(x => x.t)) / 12 : 0, s.length === 2)); }
    const sets = G.sets || {};
    if (sets.overrun >= 4) out.push(chip('#d4583a', I.svg('set_overrun_core'), 'MOMENTUM', (ld.mom || 0) + (sets.overrun >= 6 ? '/35' : '/20'), (ld.mom || 0) / 20, ld.momReady));
    if (sets.ironclad >= 4) out.push(chip('#a9b3a6', I.svg('set_ironclad_core'), 'BULKHEAD', P.shield > 0.5 ? '+30% DMG' : Math.ceil(ld.ironT) + 's', P.shield > 0.5 ? 1 : 1 - ld.ironT / 8, P.shield > 0.5));
    if (sets.sable >= 4 && ld.sableT > G.time) out.push(chip('#7d9bd6', I.svg('set_void_core'), 'SABLE', '+30% DMG', (ld.sableT - G.time) / 3, true));
    if (G.ssg && G.ssg.vx21) out.push(ld.furOn > 0 ? chip('#ff7a2a', I.svg('ssg_vx21'), 'FURNACE', ld.furOn.toFixed(1) + 's', ld.furOn / 4, true) : chip('#ff7a2a', I.svg('ssg_vx21'), 'FURNACE', 'vent ' + Math.ceil(ld.furT) + 's', 1 - ld.furT / 14));
    if (G.ssg && G.ssg.vx32) out.push(chip('#fff1b8', I.svg('ssg_vx32'), 'MONOLITH', ld.monoCd > 0 ? ld.monoCd.toFixed(1) + 's' : 'READY', ld.monoCd > 0 ? 1 - ld.monoCd / 3 : 1, !(ld.monoCd > 0)));
    if (ld.df > 0) out.push(chip('#f2c14e', I.svg('slot_core'), 'DOUBLE-FIRE', ld.df.toFixed(1) + 's', ld.df / 3, true));
    if (ld.streak) out.push(chip('#e8d9a8', I.svg('slot_thruster'), 'STREAK', '×' + ld.streak, ld.streak / 15, ld.streak >= 15));
    if (UI.extraBuffs) UI.extraBuffs(out, chip); // v1.7: Ascendant, Phase Strike, set procs
    return out.join('');
  }
  const baseHUD = UI.updateHUD;
  UI.updateHUD = () => {
    baseHUD();
    if (G.state === 'menu' || !G.player || !G.stats) return;
    if (!built) build();
    const P = G.player, hp = document.querySelector('#hud-tl .hpwrap');
    if (hp && hp.classList) hp.classList.toggle('low', P.hp < P.maxHp * 0.3);
    const dps = UI.dps();
    if (frame++ % 6) return;
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('hud-dps', fmtK(dps));
    // Power vs Threat gauge (Raid reads the Crucible's adapted Hull instead of the wave formula)
    const pw = LL.Meta.power(G.stats);
    let t;
    if (G.mode === 'raid') { if (!raidT || raidT.run !== G.run) raidT = { run: G.run, t: LL.Meta.raidReadout(LL.Meta.power(LL.Meta.preRunStats())).t }; t = raidT.t; }
    else t = LL.Meta.threatV(G.wave, G.run.pushes);
    const [tl, tc] = LL.Meta.threatLabel(pw, t), th = $('hud-threat');
    set('hud-power', fmtK(pw)); if (th) { th.textContent = tl; th.style.color = tc; th.title = 'Threat ' + fmt(t); }
    const bar = $('hud-ptbar');
    if (bar && bar.firstChild) { const k = pw / Math.max(1, t); bar.firstChild.style.width = Math.round(U.clamp(k / 2, 0, 1) * 100) + '%'; bar.firstChild.style.background = tc; bar.title = 'Power ' + fmt(pw) + ' vs Threat ' + fmt(t) + ' (' + k.toFixed(2) + '×)'; }
    // wave progress
    const wb = $('hud-wbar');
    if (wb && wb.firstChild) {
      const f = G.dg ? G.dg.cleared / Math.max(1, G.dg.rooms.length - 1) : G.mode === 'swarm' ? (G.sm.state === 'fight' && G.sm.total ? 1 - G.sm.alive / G.sm.total : 1) : G.mode === 'raid' && G.boss ? 1 - G.boss.hp / G.boss.max : G.wave % 5 === 0 && G.boss ? 1 - G.boss.hp / G.boss.max : G.waveT / Math.max(1, G.waveLen);
      wb.firstChild.style.width = Math.round(U.clamp(f, 0, 1) * 100) + '%';
    }
    if (G.mode === 'swarm' && G.sm && G.sm.state === 'fight' && !G.sm.total) G.sm.total = Math.max(1, G.sm.alive); else if (G.sm && G.sm.state !== 'fight') G.sm.total = 0;
    // kill milestone bump
    const kb = $('hud-kills') && $('hud-kills').parentNode;
    if (kb && kb.classList && Math.floor(G.kills / 100) > Math.floor(lastKills / 100)) { kb.classList.remove('bump'); void kb.offsetWidth; kb.classList.add('bump'); }
    lastKills = G.kills;
    const bf = $('hud-buffs'); if (bf) { const h = buffs(); if (UI.lastBuffs !== h) { UI.lastBuffs = h; bf.innerHTML = h; } }
  };
})(window.LL);

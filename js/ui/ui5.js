// VECTOR WARFARE v1.4 — UI: segmented commander HUD (P1), Tech-Parts Armory tab (P2), Foundry Skill Tree + Codex / Deploy upgrades (P3).
// ================= v1.4 P1 HUD: segmented commander bar =================
(function (LL) {
  const G = LL.G, UI = LL.UI;
  const ROMAN = ['I', 'II', 'III', 'IV'];
  const base = UI.updateHUD;
  UI.updateHUD = () => {
    base();
    const b = G.boss, el = document.getElementById('bossbar'); if (!el || !el.classList) return;
    // v1.4 P3: damage-trail ghost, % readout, hit flash and low-Hull pulse on every boss bar
    if (b) {
      const f = Math.max(0, Math.min(1, b.hp / b.max)), gh = document.getElementById('boss-ghost'), pc = document.getElementById('boss-pct');
      if (UI.bbLast === undefined || UI.bbBoss !== b) { UI.bbBoss = b; UI.bbGhost = f; UI.bbLast = f; UI.bbHold = 0; }
      if (f < UI.bbLast - 0.0005) { UI.bbHold = 0.45; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
      UI.bbLast = f; UI.bbHold = Math.max(0, UI.bbHold - 1 / 60);
      if (UI.bbHold <= 0) UI.bbGhost = Math.max(f, UI.bbGhost - 0.012); if (UI.bbGhost < f) UI.bbGhost = f;
      if (gh) gh.style.width = UI.bbGhost * 100 + '%';
      if (pc) pc.textContent = (f * 100).toFixed(f < 0.1 ? 1 : 0) + '%';
      el.classList.toggle('low', f < 0.25);
    }
    const seg = !!(b && b.gates && G.state !== 'menu');
    el.classList.toggle('segd', seg);
    if (!seg) return;
    const parts = ['SEGMENT ' + ROMAN[Math.min(3, b.seg || 0)] + ' / IV'];
    if (b.phInv > G.time) parts.push('PHASE SHIFT');
    if (b.batt && b.guarded) parts.push('BATTERIES ONLINE — 75% DR');
    if (b.freq) parts.push('FREQ BARRIER — AoE −60%');
    if (b.nullT > G.time) parts.push('NULL FIELD');
    if (b.exposedT > G.time) parts.push('EXPOSED +25%');
    document.getElementById('boss-phase').textContent = parts.join(' · ');
  };
})(window.LL);

// ================= v1.4 P2 — Tech-Part glyphs + Armory "Tech-Parts" tab (3 sockets per weapon class) =================
(function (LL) {
  const UI = LL.UI, I = LL.Icons, TP = LL.TechParts, U = LL.U, A = UI.A;
  const esc = U.esc, S = () => LL.Save.data;
  const st = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const fl = d => '<path d="' + d + '" fill="currentColor"/>';
  const ci = (x, y, r, f) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + (f ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8"') + '/>';
  const GLY = {
    tp_fork: fl('M2 10.5h9v3H2z') + st('M11 12l3-3.5 2 3 3-5M11 12l3 3.5 2-2.5 4 4', 1.7) + ci(21, 6.5, 1.3, 1) + ci(21, 16.5, 1.3, 1),
    tp_cluster: fl('M3 10h10l3 2-3 2H3z') + ci(17.5, 5.5, 2, 1) + ci(20.5, 12, 2, 1) + ci(17.5, 18.5, 2, 1) + st('M14.5 9.5l1.5-2M16.5 12h2M14.5 14.5l1.5 2', 1.3),
    tp_echo: fl('M2 10.5h7v3H2z') + st('M10 7.5h4l3 4.5-3 4.5h-4', 1.8) + st('M17 7.5h2.5l3 4.5-3 4.5H17', 1.4),
    tp_lens: ci(12, 12, 8.5) + ci(12, 12, 4.6) + ci(12, 12, 1.8, 1) + st('M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3', 1.5),
    tp_breach: fl('M4 6h10v12H4z') + '<path d="M6 9h6M6 12h6M6 15h6" stroke="#0c0d0d" stroke-width="1.4"/>' + st('M15 12h3M18 8.5l3.5 3.5-3.5 3.5', 1.9),
    tp_cryo: st('M12 2.5v19M4 7l16 10M4 17L20 7', 1.6) + st('M9.8 4.2L12 6.4l2.2-2.2M9.8 19.8L12 17.6l2.2 2.2', 1.3) + fl('M10 10h4v4h-4z'),
    tp_harmonic: ci(12, 12, 2.4, 1) + st('M8 8.2a5.4 5.4 0 0 0 0 7.6M16 8.2a5.4 5.4 0 0 1 0 7.6M5 5.2a9.6 9.6 0 0 0 0 13.6M19 5.2a9.6 9.6 0 0 1 0 13.6', 1.6),
    tp_surge: st('M4 5.5h16v13H4z', 1.6) + fl('M13.6 6.8L8.6 13h3.4l-1.4 4.4 5-6.4h-3.4z') + st('M7 2.5v3M17 2.5v3', 1.6),
    sock_barrel: st('M2 9.5h14l2.5 2.5-2.5 2.5H2z', 1.7) + st('M19.5 12H22M6 9.5v5M10 9.5v5', 1.4),
    sock_chamber: st('M5 4h14v16H5z', 1.7) + ci(12, 12, 3.8) + st('M5 8h2M5 16h2M17 8h2M17 16h2', 1.4),
    sock_capacitor: st('M3 12h6M15 12h6M9 6v12M15 6v12', 2)
  };
  for (const k in GLY) I.add(k, GLY[k], '0 0 24 24');

  const RCOL = { rare: '#3b82f6', epic: '#a855f7', legendary: '#eab308', mythic: '#ef4444' };
  const fmtN = n => U.fmt(Math.round(n));
  const owned = () => { const sv = S(), ids = new Set(sv.inventory.filter(i => i.slot === 'weapon').map(i => i.weapon)); return ids; };
  const primary = () => (LL.Meta.weaponItem() || { weapon: 'pulse' }).weapon;
  const classes = () => Object.keys(LL.WEAPON_FAM).filter(w => LL.WEAPONS[w] && !LL.WEAPONS[w].retired);
  const famBadges = wid => (LL.WEAPON_FAM[wid] || []).map(f => '<span class="tpfam">' + LL.FAM_NAME[f] + '</span>').join('');
  const partPlate = p => I.plate(LL.TECH_PARTS[p.id].icon, { rarity: p.r });
  const fitsTxt = d => d.fam === 'any' ? 'Any weapon' : d.fam.map(f => LL.FAM_NAME[f]).join(' · ');
  UI.techDot = () => { const d = S().techparts; if (!d) return false; return LL.TP_RARITIES.some(r => Object.keys(LL.TECH_PARTS).some(id => TP.mergeable(id, r))); };

  function socketCard(wid, k) {
    const so = TP.sockets(wid), p = so[k] && TP.find(so[k]), d = p && LL.TECH_PARTS[p.id];
    if (!p) return '<div class="tpsock empty"><div class="tpsh">' + I.svg('sock_' + k) + '<b>' + LL.TP_SOCKET_NAME[k] + '</b><span class="tpst">EMPTY</span></div><p class="note">Select a ' + LL.TP_SOCKET_NAME[k] + ' part that fits this weapon and press Socket.</p></div>';
    return '<div class="tpsock" style="--rc:' + RCOL[p.r] + '"><div class="tpsh">' + I.svg('sock_' + k) + '<b>' + LL.TP_SOCKET_NAME[k] + '</b>' + UI.rarityTag({ rarity: p.r }, true) + '</div>' +
      '<div class="tpsb"><span class="g">' + partPlate(p) + '</span><div><b class="r-' + p.r + '">' + esc(d.name) + '</b><p>' + esc(d.text(TP.MAG[p.r])) + '</p></div></div>' +
      '<button class="btn small" data-act="tpOut" data-w="' + wid + '" data-k="' + k + '">Unsocket</button></div>';
  }
  function classRow(wid, sel, own) {
    const so = TP.sockets(wid), n = LL.TP_SOCKETS.filter(k => so[k]).length;
    return '<button class="tpcls' + (sel ? ' on' : '') + (own ? '' : ' dim') + '" data-act="tpW" data-id="' + wid + '"><span class="g">' + I.weapon(wid) + '</span><span class="tpcn"><b>' + esc(LL.WEAPONS[wid].name) + '</b><small>' + (LL.WEAPON_FAM[wid] || []).map(f => LL.FAM_NAME[f]).join(' · ') + (wid === primary() ? ' · PRIMARY' : '') + '</small></span>' +
      '<span class="tppips">' + LL.TP_SOCKETS.map(k => { const p = so[k] && TP.find(so[k]); return '<i style="' + (p ? 'background:' + RCOL[p.r] : '') + '"></i>'; }).join('') + '</span>' + (n ? '' : '') + '</button>';
  }
  UI.techTabHTML = () => {
    const sv = S(), own = owned(), list = classes().sort((a, b) => (b === primary()) - (a === primary()) || own.has(b) - own.has(a));
    if (!UI.tpW || !LL.WEAPONS[UI.tpW]) UI.tpW = primary();
    const wid = UI.tpW, f = UI.tpFilt || 'fits', d = sv.techparts;
    const inv = d.inv.slice().sort((a, b) => LL.TP_RARITIES.indexOf(b.r) - LL.TP_RARITIES.indexOf(a.r) || a.id.localeCompare(b.id));
    const shown = inv.filter(p => f === 'all' || (f === 'fits' ? TP.fits(p.id, wid) : LL.TECH_PARTS[p.id].socket === f));
    const sel = UI.tpSel && TP.find(UI.tpSel);
    const chip = (id, inner) => '<button class="chipb' + (f === id ? ' on' : '') + '" data-act="tpFilt" data-id="' + id + '">' + inner + '</button>';
    const pm = TP.powerMul(sv);
    const colL = '<div class="a3 tpl"><label class="cap">Weapon Classes</label><div class="tpclist">' + list.map(w => classRow(w, w === wid, own.has(w))).join('') + '</div></div>';
    const colM = '<div class="a3 tpm"><div class="tphero"><span class="g">' + I.weapon(wid) + '</span><div><label class="cap">Mod Sockets</label><h3>' + esc(LL.WEAPONS[wid].name) + '</h3><div class="tpfams">' + famBadges(wid) + '</div></div>' +
      (wid === primary() ? '<div class="tppow"><label>Power</label><b class="num">×' + pm.toFixed(2) + '</b><small>Primary sockets feed Loadout Power</small></div>' : '<div class="tppow off"><label>Drafted</label><small>Active whenever this weapon is in your run</small></div>') + '</div>' +
      '<div class="tpsocks">' + LL.TP_SOCKETS.map(k => socketCard(wid, k)).join('') + '</div></div>';
    let insp = '<p class="note">Select a part to inspect it.</p>';
    if (sel) {
      const pd = LL.TECH_PARTS[sel.id], at = TP.where(sel.u), fit = TP.fits(sel.id, wid), next = LL.TP_RARITIES[LL.TP_RARITIES.indexOf(sel.r) + 1];
      const cnt = d.inv.filter(p => p.id === sel.id && p.r === sel.r && !TP.where(p.u)).length;
      insp = '<div class="tpinsp" style="--rc:' + RCOL[sel.r] + '"><div class="tpsb"><span class="g">' + partPlate(sel) + '</span><div><b class="r-' + sel.r + '">' + esc(pd.name) + '</b><div class="row" style="gap:6px;margin:4px 0">' + UI.rarityTag({ rarity: sel.r }, true) + '<span class="tpfam">' + LL.TP_SOCKET_NAME[pd.socket] + '</span></div><p>' + esc(pd.text(TP.MAG[sel.r])) + '</p><small class="note">Fits: ' + fitsTxt(pd) + (at ? ' · Socketed in ' + esc(LL.WEAPONS[at[0]].name) : '') + '</small></div></div>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">' +
        '<button class="btn small primary" data-act="tpIn" data-id="' + sel.u + '"' + (fit && !(at && at[0] === wid) ? '' : ' disabled') + ' title="' + (fit ? '' : 'Does not fit ' + esc(LL.WEAPONS[wid].name)) + '">Socket into ' + esc(LL.WEAPONS[wid].short || 'weapon') + '</button>' +
        '<button class="btn small" data-act="tpMerge" data-id="' + sel.id + '" data-r="' + sel.r + '"' + (TP.mergeable(sel.id, sel.r) ? '' : ' disabled') + '>' + (next ? 'Merge 3 → ' + LL.RARITY_NAME[next] + ' (' + cnt + '/3)' : 'Top tier') + '</button>' +
        '<button class="btn small" data-act="tpSalv" data-id="' + sel.u + '"' + (at ? ' disabled' : '') + '>Salvage · ' + TP.SALVAGE[sel.r] + ' Scrap</button></div></div>';
    }
    const colR = '<div class="a3 tpr"><div class="row spread"><label class="cap">Parts</label><span class="note num">' + d.inv.length + '/' + TP.CAP + '</span></div>' +
      '<div class="row filt">' + chip('fits', 'Fits') + chip('all', 'All') + LL.TP_SOCKETS.map(k => chip(k, I.svg('sock_' + k))).join('') + '</div>' +
      '<div class="tpgrid">' + (shown.length ? shown.map(p => '<button class="tptile' + (sel && sel.u === p.u ? ' on' : '') + (TP.where(p.u) ? ' eq' : '') + (TP.fits(p.id, wid) ? '' : ' nofit') + '" data-act="tpSel" data-id="' + p.u + '" title="' + esc(LL.TECH_PARTS[p.id].name) + '">' + partPlate(p) + (TP.where(p.u) ? '<em>IN</em>' : '') + '</button>').join('')
        : '<p class="note">No parts here. Tech-Parts drop from Sector 04–06 commanders, Dungeon Sanctums and Supply Crates (bonus roll).</p>') + '</div>' +
      '<label class="cap" style="margin-top:14px">Inspector</label>' + insp + '</div>';
    return '<div class="arm3 tp3">' + colL + colM + colR + '</div>';
  };
  const re = () => UI.showArmory();
  Object.assign(A, {
    tpW: el => { UI.tpW = el.dataset.id; LL.Audio.play('ui'); re(); },
    tpFilt: el => { UI.tpFilt = el.dataset.id; LL.Audio.play('ui'); re(); },
    tpSel: el => { UI.tpSel = el.dataset.id; LL.Audio.play('ui'); re(); },
    tpIn: el => { if (TP.equip(el.dataset.id, UI.tpW)) { LL.Audio.play('socket'); UI.toast('Socketed into ' + LL.WEAPONS[UI.tpW].name); } else LL.Audio.play('deny'); re(); },
    tpOut: el => { if (TP.unequip(el.dataset.w, el.dataset.k)) LL.Audio.play('socket'); re(); },
    tpMerge: el => { const o = TP.merge(el.dataset.id, el.dataset.r); if (o) { UI.tpSel = o.u; LL.Audio.play('fuse'); UI.toast('Merged: ' + LL.RARITY_NAME[o.r] + ' ' + LL.TECH_PARTS[o.id].name); } else LL.Audio.play('deny'); re(); },
    tpSalv: el => { const v = TP.salvage(el.dataset.id); if (v) { UI.tpSel = null; LL.Audio.play('pickup'); UI.toast('+' + v + ' Scrap'); } else LL.Audio.play('deny'); re(); }
  });
})(window.LL);

// ================= v1.4 P3 — Foundry Skill Tree screen (SVG connectors, keystones, Field Logistics, Core Ascension) =================
(function (LL) {
  const UI = LL.UI, G = LL.G, M = LL.Meta, T = LL.Tree, H = UI.h, { show, esc } = H, seg = UI.h4.seg;
  const st = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const fl = d => '<path d="' + d + '" fill="currentColor"/>';
  const TG = {
    ignite: st('M12 2.5c3.5 4 5.5 6.8 5.5 10a5.5 5.5 0 0 1-11 0c0-2 .9-3.6 2.4-5.2.3 2 1.2 3 2.3 3.4-.4-3 .1-5.5.8-8.2z') + fl('M12 14.5c1.3 1.1 2 2 2 3a2 2 0 0 1-4 0c0-1 .7-1.9 2-3z'),
    velo: st('M3 12h11M10 7.5l5 4.5-5 4.5') + st('M17 7v10M20.5 9v6', 1.6),
    shred: st('M4 5h11l5 5v9H4z', 1.6) + st('M8 4l3 8-3 8M13 9l2 3-2 3', 1.6),
    lethal: st('M12 3v5M12 16v5M3 12h5M16 12h5', 1.8) + '<circle cx="12" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/>' + fl('M12 10l2 2-2 2-2-2z'),
    multi: st('M3 7h9M3 12h12M3 17h9', 1.8) + fl('M13 5.5l4 1.5-4 1.5zM16 10.5l4 1.5-4 1.5zM13 15.5l4 1.5-4 1.5z'),
    apex: st('M12 2.5l8.5 5v9L12 21.5l-8.5-5v-9z', 1.6) + st('M12 7v10M7 12h10', 1.6) + '<circle cx="12" cy="12" r="2.6" fill="currentColor"/>',
    cool: '<circle cx="12" cy="13" r="7.5" fill="none" stroke="currentColor" stroke-width="1.7"/>' + st('M12 9v4l3 2M10 3h4M12 3v2.5', 1.7),
    radius: '<circle cx="12" cy="12" r="2.4" fill="currentColor"/>' + st('M12 4.5a7.5 7.5 0 1 1-7.5 7.5', 1.6) + st('M4.5 8.5V12h3.5', 1.6) + st('M12 1.5v2M22.5 12h-2', 1.4),
    potency: st('M9 3h6M10 3v6l-5 9.5A1.7 1.7 0 0 0 6.5 21h11a1.7 1.7 0 0 0 1.5-2.5L14 9V3', 1.6) + fl('M7.5 16h9l1.3 3H6.2z'),
    drone: st('M8 8h8v8H8z', 1.6) + st('M8 8L4 4M16 8l4-4M8 16l-4 4M16 16l4 4', 1.6) + '<circle cx="12" cy="12" r="1.8" fill="currentColor"/>',
    zpf: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.5"/>' + st('M12 3.5a8.5 8.5 0 0 1 8 5.6M12 20.5a8.5 8.5 0 0 1-8-5.6', 2.4) + fl('M13 6.5L9 12.6h2.6l-1.3 4.9 4.3-6.4H12z'),
    plate: st('M3 6h18v4H3zM3 14h18v4H3z', 1.6) + st('M7 6v4M12 14v4M17 6v4', 1.4),
    regen: st('M12 2.5l8 3v6.5c0 4.6-3.4 8.2-8 10-4.6-1.8-8-5.4-8-10V5.5z', 1.6) + st('M8 13a4 4 0 0 1 7-2.6M16 11a4 4 0 0 1-7 2.6', 1.5) + fl('M15.6 7.8v3.3h-3.3zM8.4 16.2v-3.3h3.3z'),
    vector: st('M12 3l6 15-6-3.5L6 18z', 1.6) + st('M8 21h8', 1.6),
    magnet: st('M6 3.5v8a6 6 0 0 0 12 0v-8', 2.2) + st('M4 3.5h4M16 3.5h4', 2.2),
    salvage: st('M4 8l8-5 8 5v8l-8 5-8-5z', 1.6) + st('M8 12.5l3 3 5-6', 2)
  };
  const baseGlyph = UI.glyph;
  UI.glyph = k => TG[k] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + TG[k] + '</svg>' : baseGlyph(k);
  // layout in a 1000 × 640 coordinate box: 6 columns (2 per branch), rows 0..3
  const POS = n => n.b === 'core' ? [500, 52] : [((n.b * 2 + n.c + 0.5) / 6) * 1000, (LL.TREE_ROWS || [52, 190, 345, 510])[n.row]];
  const TH = () => (LL.TREE_ROWS || [0, 0, 0, 510]).slice(-1)[0] + 130; // v1.6: tree height follows the row table
  const curTxt = (n, r) => { if (!r) return 'Not invested'; if (!n.per) return 'Online'; const m = /^([+\-])?(\d+(?:\.\d+)?)(%?)\s*(.*)$/.exec(n.desc); if (!m) return 'Rank ' + r; let rest = m[4];
    const m2 = /^(.*?),\s*([+\-])(\d+(?:\.\d+)?)(%?)\s*(.*)$/.exec(rest); if (m2) rest = m2[1] + ', ' + m2[2] + (Math.round(+m2[3] * r * 10) / 10) + m2[4] + ' ' + m2[5];
    return (m[1] || '+') + (Math.round(+m[2] * r * 10) / 10) + m[3] + ' ' + rest; };
  function card(n) {
    const r = LL.Save.rank(n.id), can = M.canRank(n.id), mx = r >= n.max, open = T.reqMet(n), [x, y] = POS(n);
    const ex = T.exclTaken && T.exclTaken(n);
    const cls = 'tnode' + (n.key ? ' key' : '') + (n.doc ? ' doc' : '') + (ex ? ' excl' : '') + (n.b === 'core' ? ' core' : '') + (mx ? ' max' : r ? ' part' : '') + (open ? '' : ' lock') + (can ? ' can' : '');
    const why = mx ? (n.doc ? 'Doctrine active' : 'Maxed') : ex ? 'Other Doctrine chosen · Full Respec to swap' : !open ? T.reqText(n) : can ? 'Invest · ' + T.cost(n) + ' pt' + (T.cost(n) > 1 ? 's' : '') : 'Needs ' + T.cost(n) + ' free point' + (T.cost(n) > 1 ? 's' : '');
    return '<button class="' + cls + '" style="left:' + (x / 10) + '%;top:' + y + 'px" data-act="rank" data-id="' + n.id + '"' + (can ? '' : ' aria-disabled="true"') + ' title="' + esc(n.name + ' — ' + n.desc + (n.per ? ' per rank' : '') + '. ' + why) + '">' +
      '<span class="tnh"><span class="sic">' + UI.glyph(n.id) + '</span><b>' + esc(n.name) + '</b><span class="srank num">' + r + '<small>/' + n.max + '</small></span></span>' +
      (n.key || n.doc ? '<span class="tkd">' + esc(n.desc) + '</span>' : '<span class="tkd">' + esc(curTxt(n, r)) + (n.per && !mx ? '<em> · ' + esc(n.desc.split(',')[0]) + '/rank</em>' : '') + '</span>') +
      (n.max > 1 ? seg(r, n.max) : '') + '<span class="tcost">' + esc(why) + '</span></button>';
  }
  function links() {
    let out = '';
    for (const n of LL.SKILLS) {
      if (n.b === 'log' || !n.req) continue;
      const [x2, y2] = POS(n), on = LL.Save.rank(n.id) > 0;
      for (const pid of n.req) {
        const p = T.node(pid), [x1, y1] = POS(p), pon = LL.Save.rank(pid) > 0, my = y2 - 14;
        const cls = on && pon ? 'lit' : pon ? 'open' : '';
        out += '<path class="' + cls + '" d="M' + x1 + ' ' + (y1 + 40) + 'V' + my + 'H' + x2 + 'V' + (y2 - 4) + '"/>';
      }
    }
    return '<svg class="tlinks" viewBox="0 0 1000 ' + TH() + '" preserveAspectRatio="none" aria-hidden="true">' + out + '</svg>';
  }
  UI.showSkills = () => {
    G.state = 'menu'; UI.tab = 'skills';
    const sv = LL.Save.data, tot = LL.Save.perkTotal(), spent = LL.Save.perkSpent(), free = tot - spent;
    const tree = LL.SKILLS.filter(n => n.b !== 'log'), log = LL.SKILLS.filter(n => n.b === 'log');
    const heads = LL.TREE_BRANCHES.map((b, i) => { const ids = LL.SKILLS.filter(n => n.b === i), inv = ids.reduce((a, n) => a + LL.Save.rank(n.id) * T.cost(n), 0), mx = ids.reduce((a, n) => a + n.max * T.cost(n), 0), k = LL.Save.rank(b.key) > 0;
      return '<div class="tbh' + (k ? ' on' : '') + '" style="left:' + (i * 100 / 3) + '%"><span class="num">' + b.num + '</span><b>' + b.name + '</b><small class="num">' + inv + ' / ' + mx + '</small></div>'; }).join('');
    const logs = log.map(n => { const r = LL.Save.rank(n.id), can = M.canRank(n.id), mx = r >= n.max;
      return '<button class="tlog' + (mx ? ' max' : r ? ' part' : '') + (T.reqMet(n) ? '' : ' lock') + '" data-act="rank" data-id="' + n.id + '"' + (can ? '' : ' aria-disabled="true"') + ' title="' + esc(n.desc + ' per rank') + '"><span class="sic">' + UI.glyph(n.id) + '</span><span class="tln"><b>' + esc(n.name) + '</b><small>' + esc(n.desc) + ' per rank</small><em>' + esc(r ? 'Now: ' + curTxt(n, r) : 'Not invested') + '</em></span><span class="srank num">' + r + '<small>/' + n.max + '</small></span></button>'; }).join('');
    const note = sv.grants.v14treeNote ? '<div class="tnote"><b>Foundry Skill Tree rebuilt.</b> Every point you had invested was refunded. Spend them on the new branches.<button class="btn small" data-act="treeNoteOk">Got it</button></div>' : '';
    show('<div class="frame wide sk3 sk4"><div class="dhead"><h2>Foundry Skill Tree</h2><div class="skpts"><div class="dpow"><label>Perk Points</label><b class="num" style="color:var(--green)">' + free + '<small> / ' + tot + '</small></b></div>' +
      '<div class="skmeter"><div class="mtr"><i style="width:' + (tot ? Math.min(100, spent / tot * 100) : 0) + '%"></i></div><small class="note">' + spent + ' invested · 1 point per account level · tier II and Doctrines cost 2 (one Doctrine per branch), keystones 4, Mastery 1</small></div>' +
      '<button class="btn small danger" data-act="respec"' + (spent ? '' : ' disabled') + '>Full Respec</button></div></div>' + note +
      '<div class="tscroll"><div class="ttree" style="height:' + TH() + 'px">' + heads + links() + tree.map(card).join('') + '</div></div>' +
      '<label class="cap" style="margin-top:14px">Field Logistics <small class="note">· requires Central Ignition</small></label><div class="tlogs">' + logs + '</div>' +
      UI.ascDash() + '<div class="row" style="margin-top:16px"><button class="btn" data-act="menu">Back</button></div></div>', '', true);
  };
  Object.assign(UI.A, {
    rank: el => { const id = el.dataset.id; if (M.rankUp(id)) { if (!T.node(id).key) LL.Audio.play('perk'); } else LL.Audio.play('deny'); UI.showSkills(); },
    treeNoteOk: () => { LL.Save.data.grants.v14treeNote = false; LL.Save.save(); LL.Audio.play('ui'); UI.showSkills(); }
  });
})(window.LL);

// ================= v1.4 P3 — styled dropdowns (replace the browser-default white <select> menus) =================
// The native <select> stays in the DOM (hidden) and keeps its data-set handler: picking an option sets its value and fires 'change'.
(function (LL) {
  const UI = LL.UI;
  if (typeof document === 'undefined' || !document.createElement) return;
  let open = null;
  // v1.6: the open list is moved to <body> (clip-path on panels clips even fixed children) and returned on close
  const close = () => { if (open) { const l = open._list; l.classList.remove('show', 'up'); open.appendChild(l); open.classList.remove('open'); open.querySelector('.xsb').setAttribute('aria-expanded', 'false'); open = null; } };
  function build(sel) {
    if (sel.dataset.xs) return; sel.dataset.xs = '1'; sel.classList.add('xs-native'); sel.tabIndex = -1;
    const box = document.createElement('div'); box.className = 'xsel';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'xsb'; btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    const list = document.createElement('div'); list.className = 'xsl'; list.setAttribute('role', 'listbox'); box._list = list;
    const label = () => { const o = sel.options[sel.selectedIndex]; btn.innerHTML = '<span>' + LL.U.esc(o ? o.text : '') + '</span><i></i>'; };
    const pick = i => {
      if (i < 0 || i >= sel.options.length) return;
      if (sel.selectedIndex !== i) { sel.selectedIndex = i; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      label(); [...list.children].forEach((c, k) => c.classList.toggle('on', k === i)); LL.Audio.play('ui');
    };
    [...sel.options].forEach((o, i) => {
      const it = document.createElement('div'); it.className = 'xso' + (i === sel.selectedIndex ? ' on' : ''); it.setAttribute('role', 'option'); it.textContent = o.text;
      it.addEventListener('click', e => { e.stopPropagation(); pick(i); close(); btn.focus(); });
      list.appendChild(it);
    });
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (open === box) return close();
      close(); open = box; box.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
      // v1.6: the list is position:fixed at the button so chamfered (clip-path) panels can't cut it off
      const r = btn.getBoundingClientRect(), up = r.bottom + 260 > window.innerHeight && r.top > 260;
      Object.assign(list.style, { left: r.left + 'px', width: Math.max(r.width, 180) + 'px', top: up ? '' : (r.bottom + 3) + 'px', bottom: up ? (window.innerHeight - r.top + 3) + 'px' : '' });
      box.classList.toggle('up', up); list.classList.toggle('up', up); document.body.appendChild(list); list.classList.add('show');
      const cur = list.children[sel.selectedIndex]; if (cur) list.scrollTop = cur.offsetTop - 60;
      LL.Audio.play('ui');
    });
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick(sel.selectedIndex + (e.key === 'ArrowDown' ? 1 : -1)); }
      else if (e.key === 'Escape') close();
    });
    label(); box.appendChild(btn); box.appendChild(list); sel.after(box);
  }
  UI.enhanceSelects = rootEl => { if (rootEl && rootEl.querySelectorAll) rootEl.querySelectorAll('select:not([data-xs])').forEach(build); };
  document.addEventListener('click', close);
  document.addEventListener('scroll', e => { if (open && !open._list.contains(e.target)) close(); }, true);
  window.addEventListener('resize', close);
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { close(); e.stopPropagation(); } }, true);
  const scr = document.getElementById('screens');
  if (scr && typeof MutationObserver !== 'undefined') new MutationObserver(() => { if (open && !scr.contains(open)) { open._list.remove(); open = null; } UI.enhanceSelects(scr); }).observe(scr, { childList: true, subtree: true });
})(window.LL);

// ================= v1.4 P3 — Codex: Tech-Part Mods tab, Sectors & Bosses tab =================
(function (LL) {
  const UI = LL.UI, I = LL.Icons, TP = LL.TechParts, P = UI.codexPages, { sec, kt } = UI.cx, esc = LL.U.esc, fmt = n => LL.U.fmt(Math.round(n));
  const RCOL = { rare: 'var(--rare)', epic: 'var(--epic)', legendary: 'var(--legendary)', mythic: 'var(--mythic)' };
  UI.codexTabs = [['weapons', 'Weapons & Evolutions'], ['tech', 'Tech-Part Mods'], ['gear', 'Sets & Uniques'], ['hostiles', 'Sectors & Bosses'], ['mech', 'Statuses & Mechanics']];
  const partCard = (id, d) => '<div class="ccard" style="--bc:var(--amber)"><div class="cch"><span class="ccic">' + I.svg(d.icon) + '</span><div><b>' + esc(d.name) + '</b><small class="cls">' + LL.TP_SOCKET_NAME[d.socket] + ' socket</small></div></div>' +
    '<p>' + esc(d.text(TP.MAG.rare)) + '</p>' + kt([['Fits', d.fam === 'any' ? 'Any weapon' : d.fam.map(f => LL.FAM_NAME[f]).join(', ')]].concat(LL.TP_RARITIES.slice(1).map(r => [LL.RARITY_NAME[r], '×' + (TP.MAG[r] / TP.MAG.rare).toFixed(2) + ' effect']))) + '</div>';
  P.tech = () => sec('Tech-Part Mods', 'Socket parts into a weapon class from the Armory, Tech-Parts tab. Each weapon class has 3 sockets: Barrel, Chamber and Capacitor. Parts work in every run where that weapon is drafted; your Primary\'s parts also raise Loadout Power.') +
    '<div class="cgrid">' + Object.entries(LL.TECH_PARTS).map(([id, d]) => partCard(id, d)).join('') + '</div>' +
    sec('Rarity, Merging and Salvage') + '<table class="ytab"><tr><th>Rarity</th><th>Effect</th><th>Merge</th><th>Salvage</th></tr>' + LL.TP_RARITIES.map((r, i) => '<tr><td><span class="rtag mini rt-' + r + '">' + LL.RARITY_TAG[r] + '</span> <b style="color:' + RCOL[r] + '">' + LL.RARITY_NAME[r] + '</b></td><td class="num">×' + (TP.MAG[r] / TP.MAG.rare).toFixed(2) + '</td><td>' + (LL.TP_RARITIES[i + 1] ? '3 identical → ' + LL.RARITY_NAME[LL.TP_RARITIES[i + 1]] : 'Top tier') + '</td><td class="num">' + TP.SALVAGE[r] + ' Scrap</td></tr>').join('') + '</table>' +
    sec('Sources') + '<div class="cgrid">' + [['Sector 04–06 Commanders', 'Every commander kill in the endgame Sectors drops parts; higher Sectors weight toward Epic and Legendary.'], ['Dungeon Expedition', 'Every Dungeon boss kill drops a part; deeper Depths weight toward Legendary and Mythic.'], ['Supply Crates', 'Each crate opened has a chance to add a bonus part: 3% Field up to 25% Vault.']]
      .map(([n, t]) => '<div class="ccard" style="--bc:var(--line2)"><div class="cch"><span class="ccic">' + UI.glyph('relic') + '</span><div><b>' + n + '</b></div></div><p>' + t + '</p></div>').join('') + '</div>';
  const baseHost = P.hostiles;
  const sectorCard = sc => '<div class="ccard" style="--bc:' + sc.floor.accent + '"><div class="cch"><span class="ccic num" style="color:' + sc.floor.accent + ';font:800 15px/1 var(--mono)">' + sc.num + '</span><div><b>' + esc(sc.name) + '</b><small class="cls">' + (sc.tier ? 'Endgame · ' + esc(sc.hazardName) : 'Standard') + '</small></div></div>' +
    '<p>' + esc(sc.desc) + (sc.hazardTxt ? ' ' + esc(sc.hazardTxt) : '') + '</p>' +
    kt([['Recommended', fmt(sc.rec) + (sc.tier === 9 ? '+' : '')], ['Hostile Hull', '×' + sc.hp], ['Loot', '×' + sc.reward], ['Commanders', [...new Set(sc.bosses || [])].map(id => { const b = LL.BOSSES.find(x => x.id === id); return b ? esc(b.name.replace(/^.*"(.*)"$/, '$1')) : id; }).join(', ')]]) + '</div>';
  P.hostiles = () => sec('Sectors', 'Sectors 04–06 run segmented commanders (armor gates at 75 / 50 / 25%), Adaptive Frequency Shields and active skills 1–4.') + '<div class="cgrid">' + LL.SECTORS.map(sectorCard).join('') + '</div>' +
    sec('Endgame Mechanics') + '<div class="cgrid">' +
    [['Segmented Armor Gates', 'Damage stops at each 25% gate. The commander Phase-Shifts for 1.2 s: invulnerable, clears every status on it, and escalates its attack pattern.'],
     ['Adaptive Frequency Shields', 'Two orbiting pylons cut AoE and field damage by 60%. Destroy both pylons, or land a 1–4 skill hit, to drop it. A skill break also exposes the commander (+25% damage taken).'],
     ['Null Field', 'The Null Architect locks its hull down and takes 85% less damage. A 1–4 skill hit breaks the field and exposes it (+25% damage taken).']]
      .map(([n, t]) => '<div class="ccard boss" style="--bc:var(--red)"><div class="cch"><span class="ccic" style="color:var(--red)">' + UI.glyph('boss') + '</span><div><b>' + n + '</b></div></div><p>' + t + '</p></div>').join('') + '</div>' + baseHost();
})(window.LL);


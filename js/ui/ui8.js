// VECTOR WARFARE v1.7 — UI: grade | rarity plates, Handcrafted / Twin badges, tiered Skill Tree + Core Ascension screens
// (shared tile look, inspector panel, no free-floating text), command-set tracker, Tech-Part auto-fit, Astral respec,
// HUD buff chips, Codex additions.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, esc = U.esc, I = LL.Icons, V = LL.V17, A = UI.A;
  const S = () => LL.Save.data;
  const RN = ['', 'I', 'II', 'III'];

  // =============================== Tags: "SSS-GRADE | MYTHIC UNIQUE", HANDCRAFTED, TWIN ===============================
  const GNAME = { s: 'S-GRADE', ss: 'SS-GRADE', sss: 'SSS-GRADE' };
  const rarLabel = it => !it || !it.rarity ? '' : (LL.Grade.isSSS(it) || (it.unique && LL.UNIQUES[it.unique])) ? 'MYTHIC UNIQUE' : LL.RARITY_TAG[it.rarity];
  UI.gradePlate = (it, mini) => {
    const g = LL.Grade.of(it); if (!g) return '';
    const r = rarLabel(it), uq = r === 'MYTHIC UNIQUE';
    return '<span class="gplate gp-' + g + (mini ? ' mini' : '') + '"><b>' + GNAME[g] + '</b>' + (r ? '<i></i><span class="gpr rt-' + it.rarity + (uq ? ' uq' : '') + '">' + r + '</span>' : '') + '</span>';
  };
  const baseRT = UI.rarityTag;
  UI.rarityTag = (it, mini) => it && LL.Grade.isSSS(it) ? '<span class="rtag uq' + (mini ? ' mini' : '') + '">MYTHIC UNIQUE</span>' : baseRT(it, mini);
  UI.gradeTag = it => { const g = LL.Grade.of(it); return g ? '<span class="gtag ' + g + '">' + GNAME[g] + '</span>' : ''; };
  UI.gradeCrest = it => { const g = LL.Grade.of(it); return g ? '<span class="gcrest ' + g + '" title="' + LL.GRADES[g].name + '">' + g.toUpperCase() + '</span>' : it && it.unique ? '<span class="gcrest my" title="Mythic Unique">MYTHIC</span>' : ''; };
  UI.rarityClass = it => { const g = LL.Grade.of(it); return g === 'sss' ? 'r-sss' : g === 'ss' ? 'r-ss' : 'r-' + it.rarity; };
  UI.borderClass = it => { const g = LL.Grade.of(it); return ' r-b-' + it.rarity + (g === 'ss' || g === 'sss' ? ' r-b-ss' : '') + (g === 'sss' ? ' r-b-sss' : ''); };
  UI.hcraftTag = it => V.handcrafted(it) ? '<span class="hcraft">HANDCRAFTED</span>' : '';
  UI.twinTag = it => it && it.fz ? '<span class="twinb">TWIN ' + RN[it.fz] + '</span>' : '';
  UI.badges = (it, mini) => '<span class="badges' + (mini ? ' mini' : '') + '">' + (LL.Grade.of(it) ? UI.gradePlate(it, mini) : UI.rarityTag(it, mini)) + (mini ? '' : UI.setTag(it) + UI.hcraftTag(it) + UI.twinTag(it)) + '</span>';

  // =============================== Glyphs for the v1.7 tree nodes ===============================
  const st = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const fl = d => '<path d="' + d + '" fill="currentColor"/>';
  const ci = (x, y, r, f) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (f ? ' fill="currentColor"' : ' fill="none" stroke="currentColor" stroke-width="1.6"') + '/>';
  const GL7 = {
    b_cal: ci(12, 12, 8) + st('M12 2v5M12 17v5M2 12h5M17 12h5', 1.6) + ci(12, 12, 1.8, 1),
    b_range: st('M2 12h15', 2) + st('M14 8l5 4-5 4', 1.8) + st('M20 6v12', 1.4),
    b_hard: st('M4 9h11l5 3-5 3H4z', 1.7) + st('M8 9v6', 2.2),
    b_exec: st('M5 19L19 5', 2) + st('M14 5h5v5', 1.8) + st('M4 14l6 6', 1.6),
    b_myth: st('M12 2l3 6 6 1-4.5 4.4 1 6.6L12 17l-5.5 3 1-6.6L3 9l6-1z', 1.6) + ci(12, 12, 2.2, 1),
    r_cap: st('M7 4h10v16H7z', 1.6) + st('M10 2v2M14 2v2', 1.6) + fl('M9 9h6v3H9zM9 14h6v3H9z'),
    r_amp: st('M4 18l4-8 4 5 3-9 5 12', 1.8),
    r_coil: st('M4 6c4 0 4 4 8 4s4-4 8-4M4 12c4 0 4 4 8 4s4-4 8-4M4 18c4 0 4 4 8 4', 1.6),
    r_feed: st('M20 12a8 8 0 1 1-3-6.2', 1.8) + fl('M20 3v6h-6z'),
    r_myth: ci(12, 12, 9) + ci(12, 12, 5) + ci(12, 12, 2, 1) + st('M12 1v3M12 20v3M1 12h3M20 12h3', 1.4),
    h_frame: st('M4 4h16v16H4z', 1.6) + st('M4 4l16 16M20 4L4 20', 1.2),
    h_kin: st('M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z', 1.6) + st('M8 12h8', 2),
    h_med: st('M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z', 1.6) + st('M12 8v8M8 12h8', 2),
    h_last: st('M12 3v10', 2.2) + ci(12, 18, 1.8, 1) + st('M4 21h16', 1.4),
    h_myth: st('M3 8l9-5 9 5v8l-9 5-9-5z', 1.7) + st('M12 3v18M3 8l9 5 9-5', 1.3)
  };
  const baseOpIcon = UI.opIcon; // BASELINE: plain chevron plate
  UI.opIcon = id => id === 'baseline' ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + st('M4 5h16v14H4z', 1.6) + st('M8 14l4-4 4 4', 2) + '</svg>' : baseOpIcon(id);
  const baseGlyph7 = UI.glyph;
  UI.glyph = k => GL7[k] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + GL7[k] + '</svg>' : baseGlyph7(k);

  // =============================== Skill Tree (tiered tiles + inspector) ===============================
  const T = LL.Tree, M = LL.Meta, Asc = LL.Ascend, seg = UI.h4.seg;
  const TIER = LL.TREE_TIERS;
  const curTxt = (desc, r) => { const m = /^([+\-−])?(\d+(?:\.\d+)?)(%?)\s*(.*)$/.exec(desc || ''); if (!m || !r) return ''; let rest = m[4];
    const m2 = /^(.*?),\s*([+\-−])(\d+(?:\.\d+)?)(%?)\s*(.*)$/.exec(rest); if (m2) rest = m2[1] + ', ' + m2[2] + (Math.round(+m2[3] * r * 100) / 100) + m2[4] + ' ' + m2[5];
    return (m[1] || '+') + (Math.round(+m[2] * r * 100) / 100) + m[3] + ' ' + rest; };
  const COLW = 1000 / 9, ROWH = 118, TILE = 98;
  const pos = n => n.b === 'core' ? [500, 14] : [((n.b * 3 + n.c + 0.5) / 9) * 1000, 14 + n.row * ROWH];
  const treeH = () => 14 + 6 * ROWH + TILE + 14;
  const pips = (r, max) => '<span class="sn-pips">' + Array.from({ length: max }, (_, i) => '<i class="' + (i < r ? 'on' : '') + '"></i>').join('') + '</span>';
  const skState = n => {
    const r = LL.Save.rank(n.id), can = M.canRank(n.id), mx = r >= n.max, open = T.reqMet(n), ex = T.exclTaken && T.exclTaken(n);
    const why = mx ? (n.doc ? 'Doctrine active' : 'Maxed') : ex ? 'Other Doctrine chosen · respec to swap' : !open ? T.reqText(n) : can ? 'Invest · ' + T.cost(n) + ' pt' + (T.cost(n) > 1 ? 's' : '') : 'Needs ' + T.cost(n) + ' free point' + (T.cost(n) > 1 ? 's' : '');
    return { r, can, mx, open, ex, why };
  };
  function skTile(n) {
    const s = skState(n), [x, y] = pos(n), tier = n.tier || 'common';
    const cls = 'snode7 t-' + tier + (n.key ? ' key' : '') + (n.doc ? ' doc' : '') + (s.ex ? ' excl' : '') + (s.mx ? ' max' : s.r ? ' part' : '') + (s.open ? '' : ' lock') + (s.can ? ' can' : '') + (UI.skSel === n.id ? ' sel' : '');
    return '<button class="' + cls + '" style="left:' + (x / 10) + '%;top:' + y + 'px" data-act="rank" data-id="' + n.id + '" data-node="sk:' + n.id + '"' + (s.can ? '' : ' aria-disabled="true"') + '>' +
      '<span class="sn-ic">' + UI.glyph(n.id) + '</span>' + pips(s.r, n.max) + '<b class="sn-name">' + esc(n.name.replace(/^Doctrine: /, '')) + '</b>' + (n.doc ? '<em class="sn-doc">DOCTRINE</em>' : '') + '</button>';
  }
  function skLinks() {
    let out = '';
    for (const n of LL.SKILLS) {
      if (n.b === 'log' || !n.req) continue;
      const [x2, y2] = pos(n), on = LL.Save.rank(n.id) > 0;
      for (const pid of n.req) {
        const p = T.node(pid); if (!p) continue;
        const [x1, y1] = pos(p), pon = LL.Save.rank(pid) > 0, my = y2 - 12;
        out += '<path class="' + (on && pon ? 'lit' : pon ? 'open' : '') + '" d="M' + x1.toFixed(1) + ' ' + (y1 + TILE) + 'V' + my + 'H' + x2.toFixed(1) + 'V' + y2 + '"/>';
      }
    }
    return '<svg class="tlinks" viewBox="0 0 1000 ' + treeH() + '" preserveAspectRatio="none" aria-hidden="true">' + out + '</svg>';
  }
  // inspector (hover / focus a tile; click invests)
  function inspSkill(id) {
    const n = T.node(id); if (!n) return '<p class="note">Hover a node to inspect it. Click to invest.</p>';
    const s = skState(n), tier = n.tier || 'common', t = TIER[tier] || TIER.common;
    const now = n.per ? (s.r ? curTxt(n.desc, s.r) : 'Not invested') : s.r ? 'Online' : 'Not invested';
    return '<div class="sinsp t-' + tier + '"><div class="sih"><span class="sn-ic">' + UI.glyph(n.id) + '</span><div><b>' + esc(n.name) + '</b><span class="stier" style="--tc:' + t.col + '">' + (n.key ? 'KEYSTONE' : n.doc ? 'DOCTRINE' : t.name.toUpperCase()) + ' · ' + n.max + ' RANK' + (n.max > 1 ? 'S' : '') + '</span></div><span class="srank num">' + s.r + '<small>/' + n.max + '</small></span></div>' +
      '<p>' + esc(n.desc) + (n.per ? ' <em>per rank</em>' : '') + '</p>' + (n.max > 1 ? seg(s.r, n.max) : '') +
      '<div class="sirow"><span>Now</span><b>' + esc(now) + '</b></div>' + (n.per && !s.mx ? '<div class="sirow"><span>Next</span><b>' + esc(curTxt(n.desc, s.r + 1)) + '</b></div>' : '') +
      '<div class="sirow"><span>Cost</span><b class="num">' + T.cost(n) + ' pt' + (T.cost(n) > 1 ? 's' : '') + ' per rank</b></div>' + (n.req ? '<div class="sirow"><span>Needs</span><b>' + esc(T.reqText(n).replace(/^Requires /, '')) + '</b></div>' : '') +
      '<button class="btn small' + (s.can ? ' primary' : '') + '" data-act="rank" data-id="' + n.id + '"' + (s.can ? '' : ' disabled') + '>' + esc(s.why) + '</button></div>';
  }
  function inspAsc(k) {
    const n = Asc.NODES[k]; if (!n) return '<p class="note">Hover a node to inspect it.</p>';
    const r = Asc.rank(k), mx = r >= n.max, open = Asc.reqMet(k), can = Asc.canBuy(k), c = Asc.cost(k), tier = ascTier(k), t = TIER[tier];
    const req = n.req ? Asc.NODES[n.req].name + ' rank ' + (n.reqN || 1) : k === 'a_core' ? 'Any three second-tier upgrades at rank 3 (Drop-Pod Arsenal at 2)' : '';
    const why = mx ? 'Maxed' : !open ? 'Locked' : can ? 'Invest · ' + c + ' Core' + (c > 1 ? 's' : '') : 'Needs ' + c + ' free Core' + (c > 1 ? 's' : '');
    return '<div class="sinsp asc t-' + tier + '"><div class="sih"><span class="sn-ic">' + UI.glyph(k) + '</span><div><b>' + esc(n.name) + '</b><span class="stier" style="--tc:' + t.col + '">' + (n.key ? 'CAPSTONE' : t.name.toUpperCase()) + ' · ' + n.max + ' RANK' + (n.max > 1 ? 'S' : '') + '</span></div><span class="srank num">' + r + '<small>/' + n.max + '</small></span></div>' +
      '<p>' + esc(n.desc) + '</p>' + (n.max > 1 ? seg(r, n.max, 'my') : '') + '<div class="sirow"><span>Cost</span><b class="num">' + c + ' Core' + (c > 1 ? 's' : '') + ' per rank</b></div>' + (req ? '<div class="sirow"><span>Needs</span><b>' + esc(req) + '</b></div>' : '') +
      '<button class="btn small' + (can ? ' primary' : '') + '" data-act="ascNode" data-id="' + k + '"' + (can ? '' : ' disabled') + '>' + esc(why) + '</button></div>';
  }
  const inspector = () => UI.skFocus && UI.skFocus.startsWith('asc:') ? inspAsc(UI.skFocus.slice(4)) : inspSkill(UI.skFocus && UI.skFocus.startsWith('sk:') ? UI.skFocus.slice(3) : null);

  // ---- Core Ascension tree: same tiles on a 6-column grid ----
  const APOS = { amp: [1, 0], relic: [3, 0], start: [5, 0], a_crit: [0.5, 1], a_boss: [1.5, 1], a_luck: [2.5, 1], a_scrap: [3.5, 1], a_reroll: [4.5, 1], a_hull: [5.5, 1], a_core: [3, 2] };
  const ascTier = k => k === 'a_core' ? 'mythic' : ['amp', 'relic', 'start'].includes(k) ? 'legendary' : 'rare';
  const aPos = k => { const p = APOS[k] || [3, 1]; return [p[0] / 6 * 1000, 14 + p[1] * ROWH]; };
  const ascH = 14 + 2 * ROWH + TILE + 14;
  function ascTile(k) {
    const n = Asc.NODES[k], r = Asc.rank(k), mx = r >= n.max, open = Asc.reqMet(k), can = Asc.canBuy(k), [x, y] = aPos(k);
    return '<button class="snode7 asc t-' + ascTier(k) + (n.key ? ' key' : '') + (mx ? ' max' : r ? ' part' : '') + (open ? '' : ' lock') + (can ? ' can' : '') + '" style="left:' + (x / 10) + '%;top:' + y + 'px" data-act="ascNode" data-id="' + k + '" data-node="asc:' + k + '"' + (can ? '' : ' aria-disabled="true"') + '>' +
      '<span class="sn-ic">' + UI.glyph(k) + '</span>' + pips(r, n.max) + '<b class="sn-name">' + esc(n.name) + '</b></button>';
  }
  function ascLinks() {
    let out = '';
    for (const [k, n] of Object.entries(Asc.NODES)) {
      const ps = n.req ? [n.req] : k === 'a_core' ? ['a_crit', 'a_boss', 'a_luck', 'a_scrap', 'a_reroll', 'a_hull'] : [];
      const [x2, y2] = aPos(k);
      for (const p of ps) { const [x1, y1] = aPos(p), lit = Asc.rank(p) > 0 && Asc.rank(k) > 0, op = Asc.rank(p) > 0;
        out += '<path class="' + (lit ? 'lit my' : op ? 'open' : '') + '" d="M' + x1.toFixed(1) + ' ' + (y1 + TILE) + 'V' + (y2 - 12) + 'H' + x2.toFixed(1) + 'V' + y2 + '"/>'; }
    }
    return '<svg class="tlinks" viewBox="0 0 1000 ' + ascH + '" preserveAspectRatio="none" aria-hidden="true">' + out + '</svg>';
  }
  const stat = UI.h4.stat;
  UI.ascDash = () => {
    const un = Asc.unlocked(), y = Asc.yieldCores(), d = Asc.data(), sv = S();
    const prog = Math.max(Math.min(1, (sv.progress.dungeon.best || 0) / 3), Math.min(1, sv.account.level / 15));
    return '<section class="ascdash asc17"><div class="asch"><span class="ascore">' + UI.glyph('core') + '</span><div><h3>Core Ascension</h3><small>' + (un ? 'Prestige: reset Account Level, Scrap and the Skill Tree for Ascension Cores. Crates, Keys, Designs, progress and Legendary / Mythic gear are kept.' : 'Unlocks after clearing Dungeon Depth III or reaching Account Lv.15.') + '</small></div>' +
      '<div class="ascstats">' + stat('Free Cores', Asc.free(), 'my') + stat('Total', d.cores) + stat('Ascensions', d.count) + stat('Yield', '+' + y, y ? 'ok' : '') + '</div></div>' +
      (un ? '' : '<div class="ascprog"><label class="cap">Unlock progress</label><div class="mtr my"><i style="width:' + Math.round(prog * 100) + '%"></i></div><small class="note">Depth ' + (sv.progress.dungeon.best || 0) + ' / III · Account Lv.' + sv.account.level + ' / 15</small></div>') +
      '<div class="tscroll"><div class="ttree7 atree7" style="height:' + ascH + 'px">' + ascLinks() + Object.keys(Asc.NODES).map(ascTile).join('') + '</div></div>' +
      '<div class="ascfoot"><small class="note">1 Core per 5 account levels above 10. Reset Cores refunds every Core for free.</small><button class="btn small" data-act="ascRespec"' + (Asc.spent() ? '' : ' disabled') + '>Reset Cores</button><button class="btn danger" data-act="ascend"' + (un && y > 0 ? '' : ' disabled') + '>' + (UI.ascArm ? 'Click again to ascend (irreversible)' : 'Ascend · +' + y + ' Core' + (y === 1 ? '' : 's')) + '</button></div></section>';
  };

  UI.showSkills = () => {
    G.state = 'menu'; UI.tab = 'skills';
    const sv = S(), tot = LL.Save.perkTotal(), spent = LL.Save.perkSpent(), free = tot - spent;
    const tree = LL.SKILLS.filter(n => n.b !== 'log'), log = LL.SKILLS.filter(n => n.b === 'log');
    const heads = LL.TREE_BRANCHES.map((b, i) => { const ids = LL.SKILLS.filter(n => n.b === i), inv = ids.reduce((a, n) => a + LL.Save.rank(n.id) * T.cost(n), 0), mx = ids.reduce((a, n) => a + n.max * T.cost(n), 0), k = LL.Save.rank(b.key) > 0;
      return '<div class="tbh7' + (k ? ' on' : '') + '"><span class="num">' + b.num + '</span><b>' + b.name + '</b><div class="mtr"><i style="width:' + (mx ? inv / mx * 100 : 0) + '%"></i></div><small class="num">' + inv + ' / ' + mx + '</small></div>'; }).join('');
    const logs = log.map(n => { const s = skState(n);
      return '<button class="snode7 flat t-common' + (s.mx ? ' max' : s.r ? ' part' : '') + (s.open ? '' : ' lock') + (s.can ? ' can' : '') + '" data-act="rank" data-id="' + n.id + '" data-node="sk:' + n.id + '"' + (s.can ? '' : ' aria-disabled="true"') + '><span class="sn-ic">' + UI.glyph(n.id) + '</span><span class="sn-txt"><b class="sn-name">' + esc(n.name) + '</b><small>' + esc(s.r ? curTxt(n.desc, s.r) || n.desc : n.desc + ' per rank') + '</small></span>' + pips(s.r, n.max) + '</button>'; }).join('');
    const legend = ['common', 'rare', 'legendary', 'mythic'].map(t => '<span class="tleg t-' + t + '"><i></i>' + TIER[t].name + ' <small>' + ({ common: '3 ranks · 1 pt', rare: '2 ranks · 2 pts', legendary: '1 rank · 3–4 pts', mythic: '1 rank · 6 pts' })[t] + '</small></span>').join('');
    const note = (sv.grants.v17treeNote || sv.grants.v14treeNote) ? '<div class="tnote"><b>Foundry Skill Tree rebuilt.</b> Nodes now have Common (3 ranks), Rare (2) and Legendary / Mythic (1) tiers. Every invested point was refunded.<button class="btn small" data-act="treeNoteOk">Got it</button></div>' : '';
    UI.h.show('<div class="frame wide sk7"><div class="dhead"><h2>Foundry Skill Tree</h2><div class="skpts"><div class="dpow"><label>Perk Points</label><b class="num" style="color:var(--green)">' + free + '<small> / ' + tot + '</small></b></div>' +
      '<div class="skmeter"><div class="mtr"><i style="width:' + (tot ? Math.min(100, spent / tot * 100) : 0) + '%"></i></div><small class="note">' + spent + ' invested · ' + LL.Save.LV.PER + ' points per level, ' + LL.Save.LV.PG + ' per Paragon level' + ((UI.skView || 'atlas') === 'foundry' ? ' · one Doctrine per line' : '') + '</small></div>' +
      '<button class="btn small danger" data-act="respec"' + (spent ? '' : ' disabled') + '>Full Respec</button></div></div>' + note +
      '<div class="tlegend">' + legend + '</div>' +
      '<div class="sk7body"><div class="sk7main"><div class="tscroll"><div class="tbhrow">' + heads + '</div><div class="ttree7" style="height:' + treeH() + 'px">' + skLinks() + tree.map(skTile).join('') + '</div></div>' +
      '<label class="cap" style="margin-top:14px">Field Logistics <small class="note">· requires Central Ignition</small></label><div class="tlogs7">' + logs + '</div></div>' +
      '<aside class="sk7side"><label class="cap">Node Inspector</label><div id="skinsp">' + inspector() + '</div></aside></div>' +
      UI.ascDash() + '<div class="row" style="margin-top:16px"><button class="btn" data-act="menu">Back</button></div></div>', '', true);
  };
  A.treeNoteOk = () => { const g = S().grants; g.v14treeNote = false; g.v17treeNote = false; LL.Save.save(); LL.Audio.play('ui'); UI.showSkills(); };
  const baseRank = A.rank;
  A.rank = el => { UI.skFocus = 'sk:' + el.dataset.id; baseRank(el); };
  const baseAscNode = A.ascNode;
  A.ascNode = el => { UI.skFocus = 'asc:' + el.dataset.id; baseAscNode(el); };
  if (typeof document !== 'undefined' && document.addEventListener) {
    const focus = e => {
      const el = e.target && e.target.closest && e.target.closest('[data-node]'); if (!el || UI.tab !== 'skills') return;
      if (UI.skFocus === el.dataset.node) return; UI.skFocus = el.dataset.node;
      const box = document.getElementById('skinsp'); if (box) box.innerHTML = inspector();
    };
    document.addEventListener('mouseover', focus); document.addEventListener('focusin', focus);
  }

  // =============================== Command sets: Armory tracker, Sets tab, Codex ===============================
  const cmdRow = (k, n, compact) => {
    const d = LL.CMD_SETS[k];
    const tiers = d.tiers.map(t => '<div class="stb' + (n >= t ? ' on' : '') + '"><span class="pc">' + t + '-PC</span>' + esc(d.b[t]) + '</div>').join('');
    let pieces = '';
    if (k === 'triad') { const tp = V.triadPieces(); pieces = '<div class="stpips">' + d.pieces.map(([sl, nm]) => '<span class="stpip' + (tp[sl] ? ' on' : '') + '" title="' + esc(nm) + '">' + (sl === 'ultimate' ? I.svg('ult_vx100') : I.slot(sl)) + '</span>').join('') + '</div>'; }
    else { const eq = LL.Loadout.equippedItems(); pieces = '<div class="stpips">' + ['weapon', 'core', 'plating', 'thruster', 'gauntlets', 'optics'].map(sl => { const it = eq.find(i => i.slot === sl); return '<span class="stpip' + (it && (sl === 'weapon' ? V.vxcmdWeapon(it) : V.vxcmdPiece(it)) ? ' on' : '') + '" title="' + (sl === 'weapon' ? 'SS Primary: Sovereign or Captive Star' : LL.SLOT_NAME[sl]) + '">' + I.slot(sl) + '</span>'; }).join('') + '</div>'; }
    return '<div class="strow cmd' + (n ? ' live' : '') + '" style="--sc:' + d.color + '"><div class="sthead"><span class="stic">' + I.svg(k === 'triad' ? 'nullmeridian' : 'ssg_vx32') + '</span><b>' + esc(d.name) + '</b><span class="stn">' + n + '/' + d.max + '</span></div>' + pieces + (compact ? '' : '<small class="note">' + esc(d.src) + '</small>') + tiers + '</div>';
  };
  UI.cmdTrackerHTML = () => { const c = V.cmdCounts(); const rows = Object.keys(LL.CMD_SETS).filter(k => c[k]).map(k => cmdRow(k, c[k], true)).join(''); return rows ? '<div class="settrk cmdtrk"><label class="cap">Command Sets</label>' + rows + '</div>' : ''; };
  const cmdSection = () => { const c = V.cmdCounts(); return '<label class="cap" style="margin-top:14px">Command Sets <small class="note">· counted from equipped SS-Grade gear and Mythic Uniques</small></label><div class="cmdgrid">' + Object.keys(LL.CMD_SETS).map(k => cmdRow(k, c[k], false)).join('') + '</div>'; };
  const baseSets = UI.setsTabHTML;
  if (baseSets) UI.setsTabHTML = () => cmdSection() + baseSets();
  // Codex: Overcrit and the 4 perk tiers per gear slot
  const perkCodex = () => {
    if (!LL.Perks17) return '';
    const tiers = [['Minor', 'Rare', 'var(--rare)'], ['Signature', 'Epic', 'var(--epic)'], ['Tactical', 'Legendary', 'var(--legendary)'], ['Apex', 'Mythic', 'var(--mythic)']];
    const card = k => { const P = LL.SLOT_PERKS[k], get = [P.minor, P.sig, P.tac, P.apex];
      return '<div class="ccard pk17" style="--bc:var(--amber)"><div class="cch"><span class="ccic" style="color:var(--amber)">' + I.svg('slot_' + k) + '</span><div><b>' + esc((LL.SLOT_NAME && LL.SLOT_NAME[k]) || k) + '</b><small class="cls">slot perks</small></div></div>' +
        tiers.map((t, i) => get[i] ? '<div class="pkrow" style="--pc:' + t[2] + '"><span class="ptier">' + t[1] + '</span><b>' + esc(get[i].name) + '</b><small>' + esc(i === 0 ? get[i].desc(1) + ' Scales ×1.25 / ×1.5 / ×2 at Epic / Legendary / Mythic.' : i === 1 ? get[i].desc(1) + ' Mythic non-Unique: Awakened ×1.5.' : get[i].desc()) + '</small></div>' : '').join('') + '</div>'; };
    return UI.cx.sec('Overcrit', 'Crit chance above 100% is not wasted.') +
      '<div class="cgrid sm"><div class="ccard sm" style="--bc:#ff4a5a"><div class="cch"><span class="ccic" style="color:#ff4a5a">' + I.svg('sensor') + '</span><div><b>Overcrit</b><small class="cls">second crit roll</small></div></div><p>Every crit rolls again for Overcrit. Chance = crit chance above 100% (×1.5 with Overwatch Lattice) + flat Overcrit chance (DEADEYE +10%, Breaker Overcrit +15%). An Overcrit multiplies the crit again by Crit Damage × (1 + Overcrit damage). Shown as large crimson numbers with a sharper tick.</p></div></div>' +
      UI.cx.sec('Slot Perks', 'Every gear slot carries 4 perk tiers, unlocked by rarity. Existing items gain them automatically.') + '<div class="cgrid">' + LL.PERK_SLOTS.map(card).join('') + '</div>';
  };
  const P = UI.codexPages;
  if (P && P.gear) {
    const baseGear = P.gear;
    P.gear = () => {
      let h = baseGear();
      // SSS row after the SS row of the grade table; stale 50-pull text
      h = h.replace(/(<tr><td><span class="gtag ss">SS-GRADE<\/span>[\s\S]*?<\/tr>)/, '$1<tr class="sssrow"><td>' + UI.gradePlate({ grade: 'sss', rarity: 'mythic', slot: 'weapon', weapon: 'nullmeridian' }) + '</td><td class="num">×' + LL.GRADES.sss.mul.toFixed(2) + '</td><td class="num">' + LL.GRADES.sss.maxLvl + '</td><td>Celestial Forge only: Null Meridian (' + LL.V16.SSS_COST.solaris + ' Solaris Cores, ' + U.fmt(LL.V16.SSS_COST.scrap) + ' Scrap). Mythic Unique, Handcrafted, Divine and Void ranks I–V.</td></tr>');
      h = h.replace('50-pull guarantee', LL.PITY_S + '-pull guarantee');
      return h + UI.cx.sec('Command Sets', 'Bonuses count equipped SS-Grade gear and Mythic Uniques instead of set-tagged drops.') + '<div class="cgrid">' + Object.keys(LL.CMD_SETS).map(k => '<div class="ccard" style="--bc:' + LL.CMD_SETS[k].color + '">' + cmdRow(k, V.cmdCounts()[k], false) + '</div>').join('') + '</div>' +
        UI.cx.sec('Handcrafted & Twin Fusion', 'Mythic Uniques, set pieces, named kits and SS / SSS items are Handcrafted: fixed kits and quality floors.') +
        '<div class="cgrid sm"><div class="ccard sm" style="--bc:var(--amber)"><div class="cch"><span class="ccic" style="color:var(--amber)">' + I.svg('servo') + '</span><div><b>Twin Fusion</b><small class="cls">2 of a kind</small></div></div><p>Fuse two copies of the same piece (same weapon, or the same set / Unique / SS pattern, same rarity and grade). The better copy keeps the best roll of each stat +10% quality, gains +' + Math.round(V.TWIN_STAT * 100) + '% base stats and one extra modifier per Twin rank, up to Twin ' + RN[V.TWIN_MAX] + '. An equipped copy is always the one kept.</p></div>' +
        '<div class="ccard sm" style="--bc:var(--ss1)"><div class="cch"><span class="ccic" style="color:var(--ss1)">' + I.svg('arrow') + '</span><div><b>Astral respec</b><small class="cls">per item</small></div></div><p>Every SS / SSS piece can reset its Divine and Void tracks in the Forge. All Cores spent on that piece are refunded.</p></div></div>' + perkCodex();
    };
  }

  // =============================== Tech-Parts: Auto-Fit ===============================
  const baseTech = UI.techTabHTML;
  if (baseTech) UI.techTabHTML = () => {
    const h = baseTech(), on = S().settings.tpAuto;
    const bar = '<div class="tpauto"><button class="btn small primary" data-act="tpAutoFit" title="Fills every socket of the selected weapon with the best fitting free part (higher rarity replaces lower)">Auto-Fit Sockets</button>' +
      '<button class="tgl btnlike' + (on ? ' on' : '') + '" data-act="tpAutoToggle"><span class="sw"></span><span class="tl"><b>Auto-fit new parts</b><small>New parts go straight into your Primary</small></span></button></div>';
    return h.replace('<div class="tpsocks">', bar + '<div class="tpsocks">');
  };
  A.tpAutoFit = () => { const n = V.autoFit(UI.tpW || V.primaryWid()); LL.Audio.play(n ? 'socket' : 'deny'); UI.toast(n ? n + ' part' + (n > 1 ? 's' : '') + ' socketed' : 'Sockets already hold the best fitting parts'); UI.showArmory(); };
  A.tpAutoToggle = () => { const st = S().settings; st.tpAuto = !st.tpAuto; LL.Save.save(); LL.Audio.play('ui'); if (st.tpAuto) { const w = V.primaryWid(); if (w) V.autoFit(w); } UI.showArmory(); };

  // =============================== Astral respec (Forge) ===============================
  UI.astralBtn = it => {
    const r = V.astralRefund(it), any = r.solar || r.voidc, arm = UI.astArm === it.id;
    return '<button class="btn small astr' + (arm ? ' danger' : '') + '" data-act="astralRespec" data-id="' + it.id + '"' + (any ? '' : ' disabled') + ' title="Resets this piece to E0 / V0 and refunds ' + r.solar + ' Divine and ' + r.voidc + ' Void Cores">' + (arm ? 'Confirm respec' : 'Respec · +' + r.solar + ' / +' + r.voidc) + '</button>';
  };
  A.astralRespec = el => {
    const id = el.dataset.id; if (UI.astArm !== id) { UI.astArm = id; LL.Audio.play('ui'); return UI.showArmory(); }
    UI.astArm = null; const r = V.astralRespec(id);
    if (r) { LL.Audio.play('implode'); UI.toast('Astral tracks reset · +' + r.solar + ' Divine, +' + r.voidc + ' Void'); } else LL.Audio.play('deny');
    UI.showArmory();
  };

  // =============================== HUD: extra buff chips ===============================
  UI.extraBuffs = (out, chip) => {
    const ASC = LL.V16 && LL.V16.ASC;
    if (G.nmAsc && G.nmAscT > G.time && ASC) out.push(chip('#e8183a', I.svg('nullmeridian'), 'ASCENDANT', '×' + G.nmAsc + ' · +' + Math.round(G.nmAsc * ASC.dmg * 100) + '%', G.nmAsc / ASC.max, G.nmAsc >= ASC.max));
    if (G.op && G.op.id === 'spectre' && G.phaseT > G.time) out.push(chip(G.op.color, UI.opIcon('spectre'), 'PHASE STRIKE', '+35%', (G.phaseT - G.time) / 2, true));
    if (G.cmd && G.cmd.vxcmd >= 4) { const six = G.cmd.vxcmd >= 6; out.push(G.cmdUpT > G.time ? chip('#ff4d6d', I.svg('ssg_vx32'), 'UPLINK', six ? '+45% rate' : '+30% rate', (G.cmdUpT - G.time) / (six ? 4 : 3), true) : chip('#ff4d6d', I.svg('ssg_vx32'), 'UPLINK', Math.ceil(G.cmdUpN || 0) + 's', 1 - (G.cmdUpN || 0) / (six ? 7 : 10))); }
    const pm = G.perks || {}, ld = G.ld || {};
    if (pm.plating && pm.plating.apex) out.push(ld.latUntil > G.time ? chip('#c9a24a', I.svg('slot_plating'), 'LATTICE', '−20% dmg', (ld.latUntil - G.time) / 2, true) : chip('#c9a24a', I.svg('slot_plating'), 'LATTICE', ld.latReady > G.time ? Math.ceil(ld.latReady - G.time) + 's' : 'READY', ld.latReady > G.time ? 1 - (ld.latReady - G.time) / 6 : 1, false));
    if (pm.thruster && pm.thruster.apex && ld.wakeT > G.time) out.push(chip('#7fb2d8', I.svg('slot_thruster'), 'AFTERBURN', '+25%', (ld.wakeT - G.time) / 2, true));
    if (G.stats && LL.Perks17 && LL.Perks17.ocChance(G.stats) > 0) { const x = Math.min(LL.Perks17.OC_MAX || 1, LL.Perks17.ocExcess ? LL.Perks17.ocExcess(G.stats) : LL.Perks17.ocChance(G.stats)); out.push(chip('#ff4a5a', I.svg('sensor'), 'OVERCRIT', (x >= 1 ? 'X' + x.toFixed(2) : Math.round(x * 100) + '%') + ' · ×' + LL.Perks17.ocMul(G.stats).toFixed(1), Math.min(1, x / (LL.Perks17.OC_MAX || 1)), x >= 1)); }
    if (G.cmd && G.cmd.triad) out.push(chip('#e8183a', I.svg('nullmeridian'), 'TRIAD', G.cmd.triad + '/4', G.cmd.triad / 4, G.cmd.triad >= 3));
  };

})(window.LL);

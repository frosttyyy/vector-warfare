// VECTOR WARFARE v1.9 Tier 3 — Build tab (Armory): build summary, Artifacts, Operator Specializations, Slot Mastery,
// build presets; Results tiles for artifact drops, Operator XP and the end-game XP multiplier. Loads after ui11.js.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, I = LL.Icons, B = LL.B19, M = LL.Meta;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = (n, a) => LL.Audio.play(n, a);
  const st = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const fl = d => '<path d="' + d + '" fill="currentColor"/>';
  // ---- artifact glyphs (24-unit grid) ----
  I.add('art_gunsight', st('M12 3v4M12 17v4M3 12h4M17 12h4', 2) + st('M12 6.5a5.5 5.5 0 1 0 .01 0z', 1.6) + fl('M12 10.4a1.6 1.6 0 1 0 .01 0z'));
  I.add('art_breaker', fl('M4 20l5-9 3 3 3-7 5 13z') + st('M12 3l1.5 3', 1.6));
  I.add('art_governor', st('M12 4a8 8 0 1 0 8 8', 1.8) + st('M12 12l5-5', 2.2) + fl('M17 3l4 4-3 1-2-2z'));
  I.add('art_cyclic', st('M5 12a7 7 0 0 1 12-5', 1.8) + st('M19 12a7 7 0 0 1-12 5', 1.8) + fl('M17 3v5h-5zM7 21v-5h5z'));
  I.add('art_tungsten', fl('M10 3h4l1 5h-6zM8.5 9h7l-.8 12h-5.4z') + st('M9 13h6', 1.4));
  I.add('art_hammer', fl('M4 6h10v5H4zM8 11h2v10H8z') + st('M14 7.5h5l1 2', 1.8));
  I.add('art_bulkhead', fl('M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z') + '<path d="M8 9h8M8 13h8" stroke="#0c0d0d" stroke-width="1.6"/>');
  I.add('art_ablative', st('M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', 1.8) + fl('M7 12h10v2c0 2.5-2.2 4.4-5 5.1-2.8-.7-5-2.6-5-5.1z'));
  I.add('art_demo', fl('M10 8h7a4 4 0 0 1 0 8h-7a4 4 0 0 1 0-8z') + st('M10 12H5M5 12l-2-2M5 12l-2 2', 1.6));
  I.add('art_lattice', st('M12 3l8 4.5v9L12 21l-8-4.5v-9z', 1.6) + st('M12 3v18M4 7.5l16 9M20 7.5l-16 9', 1.1) + fl('M12 9.5l2.2 2.5-2.2 2.5-2.2-2.5z'));
  I.add('frag19', fl('M12 3l3 6-3 3-3-3zM7 11l3 3-2 7-4-6zM17 11l3 4-4 6-2-7z'));

  const rCls = r => 'r-' + r;
  const artPlate = (a, big) => { const d = B.ARTS[a.id]; return '<span class="art19-pl ' + rCls(a.r) + (big ? ' big' : '') + '" style="--ac:' + d.col + '">' + I.svg(d.icon) + '</span>'; };
  const rTag = r => '<span class="rtag ' + rCls(r) + '">' + LL.RARITY_NAME[r] + '</span>';
  const pct = v => (Math.round(v * 1000) / 10) + '%';

  // ---------------- summary ----------------
  function summaryHTML() {
    const s = M.preRunStats(), PK = LL.Perks17, pw = M.power(s), op = M.operator(), wit = M.weaponItem();
    const oc = PK ? PK.ocExcess(s) : 0, ocT = PK ? Math.min(PK.OC_MAX, oc) : 0, syn = B.synergy(op.id, wit && wit.weapon);
    const t = (l, v, c, tip) => '<div class="bs19' + (c ? ' ' + c : '') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><label>' + l + '</label><b class="num">' + v + '</b></div>';
    const a = B.eqArt(), d = a && B.ARTS[a.id];
    return '<div class="bsum19"><div class="bs19 pw"><label>Power</label><b class="num">' + fmt(pw) + '</b><small>' + esc(op.name) + ' · ' + esc(wit ? wit.name : 'No Primary') + '</small></div>' +
      t('Attack', '×' + s.dmg.toFixed(2)) + t('Fire rate', '×' + s.rate.toFixed(2)) + t('Crit', pct(s.crit), s.crit > 1 ? 'hot' : '') + t('Crit dmg', '×' + s.critMul.toFixed(2)) +
      t('Overcrit', oc > 0 ? 'X' + ocT.toFixed(2) : '—', oc >= 1 ? 'hot' : '', 'Expected Overcrit tier: each whole step past 100% crit is a guaranteed tier') + t('DR', pct(s.armor)) + t('Hull', fmt(s.maxHp)) +
      '<div class="bsyn19">' + (d ? '<span class="syn19' + (syn.cls ? ' on' : '') + '">' + UI.opIcon(d.cls) + (syn.cls ? 'Class synergy live' : 'Class synergy: ' + esc(LL.OPERATORS[d.cls].name)) + '</span><span class="syn19' + (syn.wep ? ' on' : '') + '">' + I.svg(d.wep) + (syn.wep ? 'Weapon synergy live' : 'Weapon synergy: ' + esc(LL.WEAPONS[d.wep].name)) + '</span>' : '<span class="syn19">No artifact equipped</span>') + '</div></div>';
  }

  // ---------------- artifacts ----------------
  function artHTML() {
    const ad = B.d(), sel = ad.inv.find(a => a.u === UI.artSel) || B.eqArt() || ad.inv[0], op = M.operator().id, wit = M.weaponItem(), wid = wit && wit.weapon;
    let insp = '<div class="note">No artifacts yet. Raid boss kills, deep Dungeon floors, Swarm wave 25+ and Extreme+ commanders drop them; Fragments assemble one.</div>';
    if (sel) {
      const d = B.ARTS[sel.id], m = B.artMag(sel), max = B.ART_MAX[sel.r], eq = ad.eq === sel.u, c = B.lvCost(sel), can = B.canLv(sel), arm = UI.artDisArm === sel.u;
      const syn = (on, ic, who, txt) => '<div class="asyn19' + (on ? ' on' : '') + '">' + ic + '<span><b>' + esc(who) + '</b><small>' + esc(txt) + '</small></span><i>' + (on ? 'LIVE' : 'OFF') + '</i></div>';
      insp = '<div class="ains19' + (eq ? ' eq' : '') + '"><div class="ah19">' + artPlate(sel, true) + '<div><div class="badges">' + rTag(sel.r) + '<span class="akind19">' + B.KIND[d.kind] + '</span>' + (eq ? '<span class="aeq19">EQUIPPED</span>' : '') + '</div><b class="aname19">' + esc(d.name) + '</b><small class="note">Lv.' + sel.lv + ' / ' + max + ' · strength ×' + m.toFixed(2) + '</small><div class="mtr sx"><i style="width:' + (sel.lv / max * 100) + '%"></i></div></div></div>' +
        '<p class="apas19">' + esc(d.txt(m)) + '.</p>' + (sel.lv < max ? '<p class="note anext19">Next level: ' + esc(d.txt(B.artMag({ r: sel.r, lv: sel.lv + 1 }))) + '</p>' : '') +
        '<p class="note">Resonance in a run: +0.5% strength per Specialization level of the operator you deploy (max +50%).</p>' +
        syn(d.cls === op, UI.opIcon(d.cls), LL.OPERATORS[d.cls].name, d.clsT) + syn(d.wep === wid, I.svg(d.wep), LL.WEAPONS[d.wep].name + ' Primary', d.wepT) +
        '<div class="row abtn19"><button class="btn small' + (eq ? '' : ' primary') + '" data-act="artEquip" data-id="' + sel.u + '">' + (eq ? 'Unequip' : 'Equip') + '</button>' +
        '<button class="btn small" data-act="artLv" data-id="' + sel.u + '"' + (can ? '' : ' disabled') + '>' + (sel.lv >= max ? 'Max level' : 'Level up · ' + c.frag + ' Frag · ' + fmt(c.scrap) + ' Scrap') + '</button>' +
        '<button class="btn small lockb' + (sel.lk ? ' on' : '') + '" data-act="artLock" data-id="' + sel.u + '" aria-pressed="' + !!sel.lk + '">' + I.svg('lock19') + (sel.lk ? 'Locked' : 'Lock') + '</button>' +
        '<button class="btn small' + (arm ? ' danger' : '') + '" data-act="artDis" data-id="' + sel.u + '"' + (sel.lk || eq ? ' disabled' : '') + '>' + (arm ? 'Confirm · +' + B.disYield(sel) + ' Frag' : 'Dismantle') + '</button></div></div>';
    }
    const order = ad.inv.slice().sort((a, b) => (b.u === ad.eq) - (a.u === ad.eq) || B.ART_R.indexOf(b.r) - B.ART_R.indexOf(a.r) || b.lv - a.lv);
    const tiles = order.map(a => '<button class="atile19 ' + rCls(a.r) + (sel && a.u === sel.u ? ' sel' : '') + (a.u === ad.eq ? ' eq' : '') + '" data-act="artSel" data-id="' + a.u + '" title="' + esc(B.ARTS[a.id].name) + '">' + artPlate(a) + '<small>Lv.' + a.lv + '</small>' + (a.lk ? '<i class="lkb">' + I.svg('lock19') + '</i>' : '') + '</button>').join('');
    return '<section class="bcol19 art19"><div class="row spread"><label class="cap">Artifact · 1 equipped</label><span class="frag19" title="Fragments: from end-game runs and dismantling">' + I.svg('frag19') + fmt(ad.frag) + '</span></div>' + insp +
      '<div class="agrid19">' + tiles + '</div><button class="btn small asm19" data-act="artAsm"' + (ad.frag >= B.ASSEMBLE ? '' : ' disabled') + '>Assemble artifact · ' + B.ASSEMBLE + ' Fragments</button></section>';
  }

  // ---------------- Operator Specialization ----------------
  function specHTML() {
    const cur = M.operator().id, op = LL.OPERATORS[UI.specOp] ? UI.specOp : cur, tree = B.SPEC[op] || B.SPEC.baseline, pg = B.opProg(op), free = B.free(op), spent = B.spent(op);
    const chips = Object.values(LL.OPERATORS).map(o => '<button class="chipb opc19' + (o.id === op ? ' on' : '') + '" data-act="specOp" data-id="' + o.id + '" style="--oc:' + o.color + '">' + UI.opIcon(o.id) + '<span>' + esc(o.name) + '</span><i>' + B.opLevel(o.id) + '</i></button>').join('');
    const TIER = { 1: 'I', 2: 'II', 3: 'III', 4: 'CAPSTONE' };
    const rows = [1, 2, 3, 4].map(rw => {
      const R = B.ROW[rw], open = spent >= R.req;
      const cells = tree.nodes.filter(n => n.row === rw).map(n => {
        const r = B.rank(op, n.id), c = B.canRank(op, n.id), lit = r > 0, pips = R.max > 1 ? '<span class="pips19">' + Array.from({ length: R.max }, (_, i) => '<i' + (i < r ? ' class="on"' : '') + '></i>').join('') + '</span>' : '';
        return '<button class="sn19 t' + rw + (lit ? ' lit' : '') + (c.ok ? ' can' : '') + (r >= R.max ? ' max' : '') + '" data-act="specRank" data-id="' + op + ':' + n.id + '"' + (c.ok ? '' : ' aria-disabled="true"') + ' title="' + esc(c.ok ? 'Rank up · ' + R.cost + ' pt' : c.why) + '"><b>' + esc(n.n) + '</b><small>' + esc(n.d) + (R.max > 1 ? ' per rank' : '') + '</small>' + pips + '<i class="sc19">' + R.cost + '</i></button>';
      }).join('');
      return '<div class="srow19' + (open ? '' : ' shut') + '"><div class="sr19h"><b>' + TIER[rw] + '</b><small>' + (R.req ? R.req + ' pts' : 'open') + '</small></div><div class="srn19 n' + tree.nodes.filter(n => n.row === rw).length + '">' + cells + '</div></div>';
    }).join('');
    return '<section class="bcol19 spec19" style="--oc:' + LL.OPERATORS[op].color + '"><label class="cap">Operator Specialization</label><div class="opchips19">' + chips + '</div>' +
      '<div class="sh19">' + UI.opIcon(op) + '<div><b>' + esc(LL.OPERATORS[op].name) + ' · ' + esc(tree.name) + '</b><small class="note">Lv.' + pg.l + ' / ' + B.OP_MAX + (pg.need ? ' · ' + fmt(pg.x) + ' / ' + fmt(pg.need) + ' XP' : ' · max') + (op === cur ? ' · deployed' : '') + '</small><div class="mtr sx"><i style="width:' + (pg.need ? pg.x / pg.need * 100 : 100) + '%"></i></div></div>' +
      '<div class="spts19"><b class="num">' + free + '</b><small>points</small></div><button class="btn small" data-act="specRespec" data-id="' + op + '"' + (spent ? '' : ' disabled') + ' title="Free: refunds every point in this tree">Respec</button></div>' +
      '<div class="stree19">' + rows + '</div><p class="note">Operator XP = account XP earned while deploying that operator. End-game runs pay more (raid tier and cycles, Swarm past wave 15, Dungeon depth, pushes; up to ×6).</p></section>';
  }

  // ---------------- Slot Mastery + presets ----------------
  function sideHTML() {
    const rows = Object.keys(B.SM_MILE).map(sl => {
      const p = B.smProg(sl), m = B.SM_MILE[sl], ms = (l, o) => '<i class="' + (p.l >= l ? 'on' : '') + '" title="Lv.' + l + ': ' + esc(Object.entries(o).map(([k, v]) => '+' + Math.round(v * 100) + '% ' + k).join(', ')) + '">' + l + '</i>';
      return '<div class="sm19"><span class="smi19">' + I.slot(sl) + '</span><div><div class="row spread"><b>' + LL.SLOT_NAME[sl] + '</b><span class="num">Lv.' + p.l + '</span></div><div class="mtr sx"><i style="width:' + (p.need ? p.x / p.need * 100 : 100) + '%"></i></div><small class="note">+' + (1.5 * (p.l - 1)).toFixed(1) + '% item stats · ' + m[2] + '</small></div><span class="smm19">' + ms(10, m[0]) + ms(20, m[1]) + '</span></div>';
    }).join('');
    const pre = B.bd().map((p, i) => '<div class="pre19' + (p ? ' set' : '') + '"><b>' + (i + 1) + '</b><span>' + (p ? esc(p.n) : '<small class="note">Empty slot</small>') + '</span><button class="btn small" data-act="presetSave" data-id="' + i + '">' + (p ? 'Overwrite' : 'Save') + '</button>' + (p ? '<button class="btn small primary" data-act="presetLoad" data-id="' + i + '">Load</button><button class="btn small" data-act="presetClear" data-id="' + i + '" aria-label="Clear preset">×</button>' : '') + '</div>').join('');
    return '<section class="bcol19 side19"><label class="cap">Slot Mastery</label><p class="note">Salvaged and fused gear trains its slot: +1.5% stats per level for every item in it, milestones at Lv.10 and 20.</p>' + rows +
      '<label class="cap">Build presets</label><p class="note">Saves operator, every equipped slot, Talismans and the artifact.</p>' + pre + '</section>';
  }
  UI.buildTabHTML = () => '<div class="bld19">' + summaryHTML() + '<div class="bcols19">' + artHTML() + specHTML() + sideHTML() + '</div></div>';

  // ---------------- Armory: Build tab ----------------
  const baseArm = UI.showArmory;
  UI.showArmory = (...a) => {
    const build = UI.armTab === 'build';
    if (build) UI.armTab = 'sets';
    let r;
    try { r = baseArm(...a); } finally { if (build) UI.armTab = 'build'; }
    const fr = document.querySelector && document.querySelector('#screens .frame.armory'), tabs = fr && fr.querySelector('.atabs');
    if (!tabs || !tabs.insertAdjacentHTML) return r;
    const dot = (B.free(M.operator().id) > 0 || B.d().frag >= B.ASSEMBLE) ? '<i class="adot"></i>' : '';
    tabs.insertAdjacentHTML('beforeend', '<button class="atab' + (build ? ' on' : '') + '" data-act="armTab" data-id="build">Build' + dot + '</button>');
    if (build) {
      for (const b of tabs.querySelectorAll('.atab.on')) if (b.dataset.id !== 'build') b.classList.remove('on');
      while (tabs.nextSibling) fr.removeChild(tabs.nextSibling);
      tabs.insertAdjacentHTML('afterend', UI.buildTabHTML());
    }
    return r;
  };
  const re = () => UI.showArmory();
  Object.assign(UI.A, {
    artSel: el => { UI.artSel = el.dataset.id; UI.artDisArm = null; play('ui'); re(); },
    artEquip: el => { B.equipArt(el.dataset.id); play('perk'); re(); },
    artLv: el => { if (B.levelArt(el.dataset.id)) play('levelup'); else play('deny'); re(); },
    artLock: el => { B.toggleArtLock(el.dataset.id); play('lock'); re(); },
    artDis: el => { const u = el.dataset.id; if (UI.artDisArm !== u) { UI.artDisArm = u; play('ui'); re(); return; } const y = B.dismantle(u); UI.artDisArm = null; if (y) { play('fuse'); UI.toast('+' + y + ' Fragments'); } else play('deny'); re(); },
    artAsm: () => { const a = B.assemble(); if (a) { UI.artSel = a.u; play('forge'); UI.toast('Assembled: ' + LL.RARITY_NAME[a.r] + ' ' + B.ARTS[a.id].name); } else play('deny'); re(); },
    specOp: el => { UI.specOp = el.dataset.id; play('ui'); re(); },
    specRank: el => { const [op, id] = el.dataset.id.split(':'); if (B.rankUp(op, id)) play(B.node(op, id).row >= 3 ? 'keystone' : 'upgrade'); else { play('deny'); const c = B.canRank(op, id); if (c.why) UI.toast(c.why); } re(); },
    specRespec: el => { B.respec(el.dataset.id); play('fuse'); re(); },
    presetSave: el => { B.savePreset(+el.dataset.id); play('perk'); UI.toast('Build saved to slot ' + (+el.dataset.id + 1)); re(); },
    presetLoad: el => { const r = B.loadPreset(+el.dataset.id); play(r.ok ? 'equip' : 'deny'); if (r.ok) UI.toast(r.missing ? 'Build loaded · ' + r.missing + ' piece' + (r.missing > 1 ? 's' : '') + ' no longer owned' : 'Build loaded'); re(); },
    presetClear: el => { B.clearPreset(+el.dataset.id); play('ui'); re(); }
  });

  // ---------------- Results tiles ----------------
  const tile = (l, v, c) => '<div class="stile' + (c ? ' ' + c : '') + '"><label>' + l + '</label><b class="num">' + v + '</b></div>';
  const baseRes = UI.showResults;
  UI.showResults = r => {
    baseRes(r);
    const box = document.querySelector && document.querySelector('#screens .res3 .stiles'), e = G.b19end;
    if (!box || !box.insertAdjacentHTML || !e) return;
    const add = [];
    if (r && r.xp) add.push(tile(esc((LL.OPERATORS[e.op] || {}).name || 'Operator') + ' XP', '+' + fmt(r.xp)));
    if (e.mul > 1.001) add.push(tile('End-game XP', '×' + e.mul.toFixed(2), 'gold'));
    if (e.drops && e.drops.frag) add.push(tile('Fragments', '+' + e.drops.frag));
    if (e.drops) for (const a of e.drops.arts) add.push('<div class="stile art ' + rCls(a.r) + '"><label>Artifact</label>' + artPlate(a) + '<b>' + esc(B.ARTS[a.id].name) + '</b></div>');
    if (add.length) box.insertAdjacentHTML('beforeend', add.join(''));
  };
})(window.LL);

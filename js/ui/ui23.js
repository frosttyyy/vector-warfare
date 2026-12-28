// VECTOR WARFARE v2.5.0 — UI for the command doctrine (LL.C25): Class Mastery panel on the Build tab, Deployment Terms and Draft Favor
// screens, routes on the Extract screen, signature trait and road in the HUD, notes on Pause, Results and in the Codex. Loads after ui22.js.
(function (LL) {
  const UI = LL.UI, A = UI.A, G = LL.G, C = LL.C25, B = LL.B19, M = LL.Meta, I = LL.Icons, U = LL.U, S = () => LL.Save.data, esc = U.esc, fmt = U.fmt;
  const { show } = UI.h, play = (n, a) => LL.Audio.play(n, a), R5 = ['—', 'I', 'II', 'III', 'IV', 'V'];
  const q = (s, r) => { const h = r || document.getElementById('screens'); return h && h.querySelector ? h.querySelector(s) : null; };
  const qa = (s, r) => { const h = r || document.getElementById('screens'); return h && h.querySelectorAll ? [...h.querySelectorAll(s)] : []; };
  const pct = v => Math.round(v * 100) + '%', put = (el, pos, h) => { if (el && el.insertAdjacentHTML) el.insertAdjacentHTML(pos, h); };

  // ---------------- term and route glyphs ----------------
  const TG = {
    cards: 'M4 6h9v13H4zM15 6.5l5 1.6-3.4 11-2.6-.8', life: 'M12 20C6 16 3 12.500 3 9a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3.500-3 7-9 11zM12 9v6M9 12h6', dmg: 'M12 2v6M12 16v6M2 12h6M16 12h6M8.500 8.500l7 7M15.500 8.500l-7 7',
    hull: 'M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6z', abil: 'M13 2L5 13h6l-1 9 9-12h-6z', level: 'M5 12l7-7 7 7M5 19l7-7 7 7', scrap: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 9v6M9 10.500l6 3M15 10.500l-6 3', gear: 'M4 9h16v11H4zM8 9V5h8v4M4 14h16M11 13h2v3h-2z',
    reroll: 'M19 8A8 8 0 0 0 5 9M5 4v5h5M5 16a8 8 0 0 0 14-1M19 20v-5h-5', boss: 'M4 9l4 3 4-7 4 7 4-3-2 10H6z', heal: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5zM4 20L20 4', crack: 'M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6zM13 5l-3 6 4 2-3 6', fast: 'M4 6l6 6-6 6M12 6l6 6-6 6',
    crowd: 'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20v-3a4 4 0 0 1 4-4h2a4 4 0 0 1 3 1.400 4 4 0 0 1 3-1.400h2a4 4 0 0 1 4 4v3', elite: 'M12 3l2.700 5.700 6.300.900-4.500 4.400 1 6.200L12 17.200 6.500 20.200l1-6.200L3 9.600l6.300-.900z', dash: 'M3 8h9M3 12h6M3 16h9M14 6l6 6-6 6', seal: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5zM12 14v3', off: 'M12 3v8M6.500 6.500a8 8 0 1 0 11 0'
  };
  const tg = k => (UI.smallGlyph && UI.smallGlyph('t_' + k)) || '<svg class="ic tg25" viewBox="0 0 24 24" aria-hidden="true"><path d="' + TG[k] + '" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/></svg>';
  UI.termIcon = tg;
  const RG = { main: 'M7 21L10 3M17 21L14 3M12 6v3M12 12v3M12 18v3', salvage: TG.scrap, officers: TG.elite, depot: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z', flank: 'M4 20c0-9 4-12 14-12M13 3l6 5-6 5', column: 'M3 16h18v3H3zM5 16v-5h9v5M14 12h7M7 11V8h5v3', vault: 'M4 4h16v16H4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 4v4M12 16v4M4 12h4M16 12h4' };
  const rg = k => (UI.smallGlyph && UI.smallGlyph('r_' + k)) || '<svg class="ic tg25" viewBox="0 0 24 24" aria-hidden="true"><path d="' + RG[k] + '" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/></svg>';

  // =====================================================================================================
  // A. Class Mastery on Armory → Build
  // =====================================================================================================
  UI.masteryHTML = op => {
    const X = C.MAST[op], T = C.TAL[op], Sg = C.SIGN[op], o = LL.OPERATORS[op]; if (!X) return '';
    const r = C.rank(op), l = B.opLevel(op), next = C.RANKS[r], cap = C.sigMax(op);
    const track = C.RANKS.map((n, i) => '<li class="' + (r > i ? 'on' : r === i ? 'next' : '') + '"><b>' + R5[i + 1] + '</b><small>' + (r > i ? 'Reached' : 'Lv.' + n) + '</small></li>').join('');
    const perk = (at, p) => '<div class="mp25' + (r >= at ? ' on' : '') + '"><i>' + R5[at] + '</i><div><b>' + esc(p[0]) + '</b><small>' + esc(p[1]) + '</small></div></div>';
    const tiers = T.map((pair, i) => { const open = C.tierOpen(op, i), cur = C.pick(op, i); return '<div class="mt25' + (open ? '' : ' shut') + (open && !cur ? ' free' : '') + '"><span class="mth25"><b>' + R5[i + 1] + '</b><small>' + (open ? cur ? 'Chosen' : 'Pick one' : 'Rank ' + R5[C.TIER_AT[i]]) + '</small></span>' +
      pair.map((t, j) => '<button class="mtp25' + (cur === j + 1 ? ' on' : '') + '" data-act="talent25" data-id="' + op + ':' + i + ':' + (j + 1) + '"' + (open ? '' : ' disabled') + ' aria-pressed="' + (cur === j + 1) + '"><b>' + esc(t.n) + '</b><small>' + esc(t.txt) + '</small></button>').join('') + '</div>'; }).join('');
    return '<section class="bcol19 mast25" style="--oc:' + o.color + '"><div class="mh25"><span class="mhi25">' + UI.opIcon(op) + '</span><div><label class="cap">Class Mastery</label><b>' + esc(o.name) + '</b><small class="note">' + (next ? 'Rank ' + R5[r + 1] + ' at Operator Lv.' + next + ' (now ' + l + ')' : 'All five ranks reached') + '</small></div><ol class="mr25">' + track + '</ol></div>' +
      '<div class="mb25"><div class="ms25"><label class="cap">Signature trait</label><b>' + esc(Sg[0]) + '</b><p>' + esc(Sg[1]) + '</p><span class="mcap25">Up to <b class="num">+' + pct(cap) + '</b> damage</span></div>' +
      '<div class="mg25"><label class="cap">Every rank</label><p>' + esc(X.upT) + '</p><p>' + esc(X.softT) + '</p><p>Signature trait +2 points</p>' + perk(3, X.p3) + perk(5, X.p5) + '</div>' +
      '<div class="mtt25"><label class="cap">Talents</label>' + tiers + '<small class="note">One of two per tier. Change them between runs for free.</small></div></div></section>';
  };
  const baseBuild = UI.buildTabHTML;
  UI.buildTabHTML = () => { const op = LL.OPERATORS[UI.specOp] ? UI.specOp : M.operator().id, h = baseBuild(); return h.replace('<div class="bcols19">', UI.masteryHTML(op) + '<div class="bcols19">'); };
  const baseArm = UI.showArmory;
  UI.showArmory = (...a) => {
    const r = baseArm(...a), m = q('.mast25'), ch = q('.spec19 .opchips19'); if (m && ch && m.parentNode && m.parentNode.insertBefore) m.parentNode.insertBefore(ch, m); // the class picker drives both panels
    const b = q('.atab[data-id="build"]'); if (b && C.unpicked(M.operator().id) && !q('.adot', b)) put(b, 'beforeend', '<i class="adot"></i>'); return r;
  };
  A.talent25 = el => { const [op, i, p] = el.dataset.id.split(':'); play(C.setTalent(op, +i, +p) ? 'stamp25' : 'deny'); UI.showArmory(); };
  const baseAbil = UI.abilHTML;
  UI.abilHTML = o => { const s = C.SIGN[o.id]; return (s ? '<div class="perk tac sg25" style="border-left-color:' + o.color + '"><span class="ptier">SIGNATURE</span><b>' + esc(s[0]) + '</b><em class="num">+' + pct(C.sigMax(o.id)) + '</em><small>' + esc(s[1]) + '</small></div>' : '') + baseAbil(o); };

  // =====================================================================================================
  // B. Deployment Terms and Draft Favor: summary on Deploy, one screen each
  // =====================================================================================================
  const TY = { boon: ['Boons', 'Cost points. Three at most.'], draw: ['Drawbacks', 'Earn points. Three at most.'], trade: ['Trade', 'Carries its own price. One at most.'] };
  const favName = id => (LL.WEAPONS[id] || LL.PASSIVES[id]).name, FL = { 1: 'Favored', 2: 'Strongly favored', '-1': 'Avoided', 0: 'Normal odds' };
  const chip = k => '<span class="tc25 ' + C.TERMS[k].t + '" title="' + esc(C.TERMS[k].n + '\n' + C.TERMS[k].txt) + '">' + tg(C.TERMS[k].ic) + esc(C.TERMS[k].n) + '</span>';
  const favChip = (id, v) => '<span class="tc25 f' + (v < 0 ? 'x' : v) + '" title="' + esc(FL[v]) + '">' + (LL.WEAPONS[id] ? I.weapon(id) : I.passive(id)) + esc(favName(id)) + '</span>';
  UI.termsBar = () => {
    const d = C.d(), f = Object.entries(d.fav), left = C.FAV.points - C.favSpent();
    return '<section class="terms25"><button class="tb25" data-act="terms25"><span class="tbt25"><b>Deployment terms</b><small>' + (d.terms.length ? C.balance(d.terms) + ' points left' : 'Take drawbacks to pay for boons') + '</small></span><span class="tbl25">' + (d.terms.map(chip).join('') || '<em>None set</em>') + '</span></button>' +
      '<button class="tb25" data-act="favor25"><span class="tbt25"><b>Supply priority</b><small>' + (left ? left + ' of ' + C.FAV.points + ' points free' : 'All points placed') + '</small></span><span class="tbl25">' + (f.map(([k, v]) => favChip(k, v)).join('') || '<em>Even odds</em>') + '</span></button></section>';
  };
  const baseMenu = UI.showMenu;
  UI.showMenu = UI.showPrep = (...a) => { const r = baseMenu(...a), main = q('.dep3 .dmain'), caps = main ? qa(':scope > .dpanel, :scope > .ddiffs', main) : [], at = caps[caps.length - 1]; if (at) put(at, 'afterend', UI.termsBar()); return r; };
  const head = (t, on) => '<div class="atabs"><h2>' + t + '</h2>' + [['terms25', 'Deployment terms'], ['favor25', 'Supply priority']].map(([k, n]) => '<button class="atab' + (on === k ? ' on' : '') + '" data-act="' + k + '">' + n + '</button>').join('') + '</div>';
  const foot = (clear, off) => '<div class="row tf25"><button class="btn primary" data-act="sheetBack">Back to Deploy</button><button class="btn" data-act="' + clear + '"' + (off ? ' disabled' : '') + '>Clear all</button></div>';
  UI.showTerms = () => {
    const l = C.d().terms, bal = C.balance(l);
    const card = k => { const x = C.TERMS[k], on = l.includes(k), why = C.termBlock(k); return '<button class="tm25 ' + x.t + (on ? ' on' : '') + (why ? ' no' : '') + '" data-act="term25" data-id="' + k + '" aria-pressed="' + on + '"' + (why ? ' aria-disabled="true"' : '') + '><span class="tmi25">' + tg(x.ic) + '</span><span class="tmt25"><b>' + esc(x.n) + '</b><small>' + esc(x.txt) + '</small>' + (why ? '<em>' + esc(why) + '</em>' : '') + '</span>' + (x.p ? '<i class="num">' + (x.t === 'draw' ? '+' : '−') + x.p + '</i>' : '') + '</button>'; };
    const col = t => '<section class="tcol25 ' + t + '"><div class="tch25"><b>' + TY[t][0] + '</b><small>' + TY[t][1] + '</small><span class="num">' + C.count(l, t) + ' / ' + C.MAX[t] + '</span></div>' + Object.keys(C.TERMS).filter(k => C.TERMS[k].t === t).map(card).join('') + '</section>';
    show('<div class="frame wide doc25">' + head('Orders', 'terms25') + '<div class="tbal25"><b class="num">' + bal + '</b><span><strong>' + (bal === 1 ? 'point' : 'points') + ' to spend</strong><small>Terms hold for every run until you change them. The Weekly Operation and the Proving Ground ignore them.</small></span></div>' +
      '<div class="tcols25">' + col('draw') + col('boon') + col('trade') + '</div>' + foot('termsClear25', !l.length) + '</div>', '', true);
  };
  UI.showFavor = () => {
    const f = C.d().fav, left = C.FAV.points - C.favSpent(), ids = C.favIds();
    const card = id => { const v = f[id] || 0; return '<button class="fv25 v' + (v < 0 ? 'x' : v) + '" data-act="favCycle25" data-id="' + id + '"><span class="fvi25">' + (LL.WEAPONS[id] ? I.weapon(id) : I.passive(id)) + '</span><span><b>' + esc(favName(id)) + '</b><small>' + FL[v] + (v ? ' · ' + C.FAV.cost[v] + (C.FAV.cost[v] > 1 ? ' points' : ' point') : '') + '</small></span></button>'; };
    const sec = (n, list) => '<label class="cap">' + n + '</label><div class="fvs25">' + list.map(card).join('') + '</div>';
    show('<div class="frame wide doc25">' + head('Orders', 'favor25') + '<div class="tbal25"><b class="num">' + left + '</b><span><strong>of ' + C.FAV.points + ' points free</strong><small>Select an entry to step through its odds: favored (twice as likely), strongly favored (3.5 times), avoided (a quarter), normal. Evolutions and Synergies keep their own odds.</small></span></div>' +
      sec('Weapons', ids.filter(k => LL.WEAPONS[k])) + sec('Modules', ids.filter(k => !LL.WEAPONS[k])) + foot('favClear25', !Object.keys(f).length) + '</div>', '', true);
  };
  A.terms25 = () => { play('ui'); UI.showTerms(); }; A.favor25 = () => { play('ui'); UI.showFavor(); };
  A.term25 = el => { const k = el.dataset.id, why = C.termBlock(k), n = C.d().terms.length; if (C.toggleTerm(k)) { play('stamp25'); if (C.d().terms.length < n - 1) UI.toast('Boons without points were removed'); } else { play('deny'); if (why) UI.toast(why); } UI.showTerms(); };
  A.termsClear25 = () => { C.d().terms = []; LL.Save.save(); play('fuse'); UI.showTerms(); };
  A.favCycle25 = el => { if (C.cycleFav(el.dataset.id)) play('stamp25'); else { play('deny'); UI.toast('No points left'); } UI.showFavor(); };
  A.favClear25 = () => { C.d().fav = {}; LL.Save.save(); play('fuse'); UI.showFavor(); };

  // ---------------- drafts: mark favored cards ----------------
  const baseDraft = UI.showDraft;
  UI.showDraft = opts => {
    const r = baseDraft(opts); if (G.lab || G.wk) return r; const f = C.d().fav;
    qa('.cards .card').forEach((el, i) => { const o = opts[i], v = o && o.kind !== 'syn' && f[o.id]; if (v > 0) { el.classList.add('fav25'); put(q('.kind', el), 'beforeend', '<em class="fm25">' + FL[1] + '</em>'); } });
    const cs = q('.cards'); if (cs && opts.length > 6) cs.classList.add('seven'); return r;
  };

  // =====================================================================================================
  // C. Routes on the Extract screen
  // =====================================================================================================
  const baseEx = UI.showExtract;
  UI.showExtract = (...a) => {
    const r = baseEx(...a), xc = q('.xchoice'), l = C.offer(); if (!xc || !l) return r; const p = q('[data-act="push"]', xc); if (!p) return r;
    p.parentNode.removeChild(p); xc.classList.add('routed25');
    put(xc, 'afterend', '<label class="cap">Or push on. If you fall, you lose all unbanked gear and 75% of Scrap.</label><div class="rts25">' + l.map(k => { const x = C.ROUTES[k]; return '<button class="rt25 k' + x.risk + '" data-act="route25" data-id="' + k + '"><span class="rti25">' + rg(k) + '</span><b>' + esc(x.n) + '</b><small>' + esc(x.txt) + '</small><em>Loot <strong class="num">×' + (G.run.mult * x.loot).toFixed(2) + '</strong></em></button>'; }).join('') + '</div>');
    return r;
  };
  A.route25 = el => { if (G.state !== 'extract') return; UI.clear(); if (!C.take(el.dataset.id)) UI.showExtract(); };

  // =====================================================================================================
  // D. HUD, Pause, Results
  // =====================================================================================================
  const baseX = UI.extraBuffs;
  UI.extraBuffs = (out, chip2) => {
    if (baseX) baseX(out, chip2); const R = G.c25, op = G.op; if (!R || !op) return;
    if (C.SIGN[op.id]) out.splice(1, 0, chip2(op.color, UI.opIcon(op.id), C.SIGN[op.id][0].toUpperCase(), '+' + pct(C.sigNow()) + ' DMG', R.sig, R.sig >= 0.98));
    if (R.route && R.route !== 'main') out.push(chip2('#d9a441', rg(R.route), C.ROUTES[R.route].n.toUpperCase(), 'W' + (Math.floor(G.wave / 5) * 5 + (G.wave % 5 ? 5 : 0)), 1, false));
    if (C.has('b_life') && !R.life) out.push(chip2('#d9a441', tg('life'), 'SPARE FRAME', 'READY', 1, false));
  };
  const orders = () => { const R = G.c25; if (!R) return ''; const l = C.live() ? R.terms : [], rt = C.ROUTES[R.route]; return l.length || rt ? '<div class="po25">' + (rt ? '<div class="por25">' + rg(R.route) + '<div><b>' + esc(rt.n) + '</b><small>' + esc(rt.txt) + '</small></div></div>' : '') + (l.length ? '<span class="tbl25">' + l.map(chip).join('') + '</span>' : '') + '</div>' : ''; };
  const basePause = UI.showPause; UI.showPause = (...a) => { const r = basePause(...a); put(q('.pgrid'), 'beforebegin', orders()); return r; };
  const baseRes = UI.showResults;
  UI.showResults = (...a) => {
    const r = baseRes(...a), R = G.c25; if (!R || !R.op) return r; const n = C.rank(R.op);
    if (n > R.rank0) { play('cmdrank'); put(q('.modal3 .stiles'), 'afterend', '<div class="grant m25"><b>' + esc(LL.OPERATORS[R.op].name) + ' Mastery ' + R5[n] + '</b><span>' + (C.unpicked(R.op) ? 'A talent is ready to pick in Armory, Build' : 'Class bonuses are stronger') + '</span></div>'); } return r;
  };

  // ---------------- liveries: a stop in the run and a raid result wear hazard ----------------
  const hazard = () => { const f = q('.frame'); if (f) f.classList.add('hz25'); };
  for (const n of ['showPause', 'showExtract']) { const f = UI[n]; UI[n] = (...a) => { const r = f(...a); hazard(); return r; }; }

  // =====================================================================================================
  // E. Codex: Orders
  // =====================================================================================================
  const cx = UI.cx, CP = UI.codexPages; if (!cx || !CP) return;
  const cell = (ic, n, t, cls) => '<div class="ccard sm ox25 ' + (cls || '') + '"><div class="cch"><span class="ccic">' + ic + '</span><div><b>' + esc(n) + '</b></div></div><p>' + esc(t) + '</p></div>';
  CP.orders25 = () => cx.sec('Class Mastery', 'Five ranks per class, at Operator levels ' + C.RANKS.join(', ') + '. Each rank strengthens the class, wins back a fifth of its drawback and lifts the signature trait. Talents and rank perks are on Armory, Build.') +
    '<div class="cgrid sm4">' + Object.keys(C.SIGN).map(k => cell(UI.opIcon(k), LL.OPERATORS[k].name + ': ' + C.SIGN[k][0], C.SIGN[k][1])).join('') + '</div>' +
    cx.sec('Routes', 'After a commander falls in Sector Ops or Swarm Mode you choose the road to the next one. Main Road is always open; two others are drawn.') + '<div class="cgrid sm4">' + Object.keys(C.ROUTES).map(k => cell(rg(k), C.ROUTES[k].n, C.ROUTES[k].txt + ' Loot ×' + C.ROUTES[k].loot + '.')).join('') + '</div>' +
    cx.sec('Deployment Terms', 'Set on Deploy. Drawbacks earn the points that boons cost.') + '<div class="cgrid sm4">' + Object.keys(C.TERMS).map(k => { const x = C.TERMS[k]; return cell(tg(x.ic), x.n + (x.p ? ' (' + (x.t === 'draw' ? '+' : '−') + x.p + ')' : ''), x.txt, x.t); }).join('') + '</div>' +
    cx.sec('Supply priority', 'Six points on Deploy tilt what drafts offer. Favored entries appear twice as often for one point, strongly favored 3.5 times as often for two, avoided ones a quarter as often for one. Weapon locks, Evolutions and Synergies are unaffected.');
  UI.codexTabs.splice(Math.max(1, UI.codexTabs.findIndex(t => t[0] === 'field22')), 0, ['orders25', 'Orders']);
})(window.LL);

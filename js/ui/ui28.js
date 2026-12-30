// VECTOR WARFARE v2.7.0 — the Reactor Core and Command Rank screens, and where the live pictures of pic28.js go. Loads after pic28.js.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, A = UI.A, T = LL.T20, T18 = LL.T18, Asc = LL.Ascend, Pic = LL.Pic, S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = n => LL.Audio.play(n);
  const $ = id => document.getElementById(id), qa = (s, r) => { r = r || $('screens'); return r && r.querySelectorAll ? [...r.querySelectorAll(s)] : []; };
  const cores = n => n + ' Core' + (n === 1 ? '' : 's');

  // ---------------- Reactor Core ----------------
  const RCOL = { k_out: '#ff8a3a', k_foc: '#dc4a52', k_bre: '#d6b864', k_rec: '#8fbf4a', k_pur: '#6fb7b0', k_cas: '#8fb4e0', k_burn: '#ffb45a' };
  const RGL = { k_out: 'amp', k_foc: 'b_cal', k_bre: 'a_boss', k_rec: 'a_scrap', k_pur: 'regen', k_cas: 'a_hull', k_burn: 'ignite' };
  const rod = k => {
    const n = Asc.NODES[k], r = Asc.rank(k), can = Asc.canBuy(k), full = r >= n.max, open = Asc.reqMet(k);
    return '<button class="rod28' + (r ? ' on' : '') + (can ? ' can' : '') + (open ? '' : ' lock') + '" style="--rc:' + RCOL[k] + '" data-act="ascNode" data-id="' + k + '"' + (can ? '' : ' aria-disabled="true"') + '><span class="rg28">' + UI.glyph(RGL[k]) + '</span><span class="rt28"><b>' + esc(n.name) + '</b><small>' + esc(r ? n.desc(r) : n.desc(1) + ' per rank') + '</small></span><em class="num">' + (full ? 'Full' : r + '/' + n.max) + '</em>' +
      '<i class="rb28"><u style="width:' + r / n.max * 100 + '%"></u></i>' + (open ? '' : '<span class="rl28">' + esc(Asc.reqText(k)) + '</span>') + '</button>';
  };
  const cell = k => {
    const n = Asc.NODES[k], on = Asc.rank(k) > 0, can = Asc.canBuy(k);
    return '<button class="cel28' + (on ? ' on' : '') + (can ? ' can' : '') + '" style="--rc:' + n.col + '" data-act="ascNode" data-id="' + k + '" aria-pressed="' + on + '"' + (on || can ? '' : ' aria-disabled="true"') + '><span class="ch28">' + UI.glyph(n.gl) + '<b>' + esc(n.name) + '</b><em>' + (on ? 'Take out' : can ? cores(n.cost) : Asc.reqText(k) || 'Needs ' + cores(n.cost)) + '</em></span><small>' + esc(n.desc) + '</small></button>';
  };
  UI.ascDash = () => {
    const un = Asc.unlocked(), y = Asc.yieldCores(), d = Asc.data(), sv = S(), st = T.coreStage(), f = T.coreFuel(), nx = T.STAGES[st];
    const note = sv.grants.v20coresNote ? '<div class="tnote"><b>The Core tree is now a reactor.</b> Every Core you had spent is free again.<button class="btn small" data-act="coreNoteOk">Got it</button></div>' : '';
    const stages = '<div class="stg28">' + T.STAGES.map((s, i) => '<span class="' + (i < st ? 'on' : i === st ? 'next' : '') + '"><b>' + LL.rank(i + 1) + '</b><small>' + (i < st ? (s.slot ? 'Cell port open' : 'Bonus active') : s.at + ' fuel') + '</small></span>').join('') + '</div>';
    return '<section class="ascdash core28">' + note + '<div class="cg28"><div class="cl28"><label class="cap">Rods</label>' + ['k_out', 'k_cas', 'k_foc', 'k_bre', 'k_pur', 'k_rec', 'k_burn'].map(rod).join('') + '</div>' +
      '<div class="cm28">' + Pic.html('reactor', 'pr28') + '<div class="cs28"><b>' + (st ? 'Stage ' + LL.rank(st) : 'Cold') + '</b><small>' + (nx ? f + ' of ' + nx.at + ' fuel. ' : f + ' fuel. ') + 'Each stage: ×1.1 damage, +5% Max Hull' + '</small></div>' + stages + '</div>' +
      '<div class="cr28"><div class="cap28"><label class="cap">Cells</label><small class="num">' + T.cellsIn().length + ' of ' + T.cellSlots() + ' ports used</small></div>' + Object.keys(T.CELL).map(cell).join('') + '</div></div>' +
      '<div class="cf28"><div class="cn28"><span><b class="num">' + Asc.free() + '</b> free</span><span><b class="num">' + d.cores + '</b> total</span><span><b class="num">' + d.count + '</b> ascension' + (d.count === 1 ? '' : 's') + '</span></div><small class="note">' + (un ? 'Ascending trades your Account Level, Scrap, Foundry tree and Crossfire points for 1 Core per 5 levels. Paragon levels, Keys, Designs, progress, locked items and Legendary or Mythic gear stay.' : 'Ascending opens after Dungeon Depth III or at Account Lv.15. You are at Lv.' + sv.account.level + '.') + '</small>' +
      '<button class="btn small" data-act="ascRespec"' + (Asc.spent() ? '' : ' disabled') + '>Reset Cores</button><button class="btn danger" data-act="ascend"' + (un && y > 0 ? '' : ' disabled') + '>' + (UI.ascArm ? 'Confirm: ascend for ' + cores(y) : 'Ascend for ' + cores(y)) + '</button></div></section>';
  };
  A.ascNode = el => {
    const k = el.dataset.id, n = Asc.NODES[k], s0 = T.coreStage(); UI.skFocus = null; if (!n) return;
    if (n.cell && Asc.rank(k)) { Asc.pull(k); play('ui'); } else if (Asc.buy(k)) { const up = T.coreStage() > s0; play(up || n.cell ? 'keystone' : 'perk'); if (up) UI.banner('REACTOR STAGE ' + LL.rank(T.coreStage()), 1.2); }
    else { play('deny'); UI.toast(Asc.rank(k) >= n.max ? n.name + ' is full' : Asc.reqText(k) || 'Needs ' + cores(Asc.cost(k))); }
    UI.showSkills();
  };
  A.coreNoteOk = () => { S().grants.v20coresNote = false; LL.Save.save(); play('ui'); UI.showSkills(); };

  // ---------------- Command Ranks ----------------
  const ranks = () => {
    const d = T18.data(), rk = T18.ranks(), c = T18.cost(), tot = T18.total(), ok = d.xp >= c, N = T18.STEP;
    const cards = Object.keys(T18.TRACKS).map(k => { const t = T18.TRACKS[k], r = rk[k], m = Math.floor(r / N), in10 = r % N;
      return '<div class="rk28' + (ok ? ' can' : '') + '" style="--rc:' + t.col + '">' + Pic.html('rank:' + k, 'pk28') + '<div class="ri28"><div class="rh28"><b>' + esc(t.name) + '</b><em class="num">' + r + '</em></div><p>' + esc(r ? t.now(r, m) : 'No ranks yet') + '</p><small>' + esc(t.desc) + ' per rank</small>' +
        '<div class="rm28"><span class="pip10">' + Array.from({ length: N }, (_, i) => '<i class="' + (i < in10 ? 'on' : '') + '"></i>').join('') + '</span><small>Rank ' + (m + 1) * N + ': ' + esc(t.mile) + '</small></div>' +
        '<div class="rbt28"><button class="btn small' + (ok ? ' primary' : '') + '" data-act="cmdBuy" data-id="' + k + '"' + (ok ? '' : ' disabled') + '>Rank up</button><button class="btn small" data-act="cmdBuyTo" data-id="' + k + '"' + (ok ? '' : ' disabled') + '>To rank ' + (m + 1) * N + '</button></div></div></div>'; }).join('');
    return '<section class="cmdr18 cmd28"><div class="cmh"><div><h3>Command Ranks</h3><small class="note">Paid with the account XP you earn in runs. Each rank costs 9% more than the last, and every 10th rank in a track pays extra.</small></div>' +
      '<div class="cmx"><label>Next rank</label><b class="num">' + fmt(Math.floor(d.xp)) + '<small> / ' + fmt(c) + '</small></b><div class="mtr"><i style="width:' + Math.min(100, d.xp / c * 100).toFixed(1) + '%"></i></div><small class="note">' + tot + ' ranks owned</small></div>' +
      '<button class="btn small danger" data-act="cmdRespec"' + (tot ? '' : ' disabled') + ' title="Refunds every Command XP spent">Reset ranks</button></div><div class="cmg28">' + cards + '</div></section>';
  };
  UI.cmdRanksHTML = ranks;
  A.cmdBuyTo = el => { const n = T18.buyTo(el.dataset.id); if (n) { play('cmdrank'); UI.toast(T18.TRACKS[el.dataset.id].name + ': +' + n + ' rank' + (n > 1 ? 's' : '')); } else play('deny'); UI.showSkills(); };

  // ---------------- pictures on the other screens ----------------
  const put = (el, html) => { if (el) el.innerHTML = html; };
  Pic.dress = () => {
    for (const d of qa('.dep3 .dop')) { const b = d.querySelector('[data-act="setOp"]') || d.querySelector('[data-id]'), id = (b && b.dataset.id) || d.dataset.op, ic = d.querySelector('.dopic'); if (ic && !ic.querySelector('.pic28')) { const op = LL.OPERATORS[id] ? id : Object.keys(LL.OPERATORS).find(k => { const h = d.querySelector('.doph b'); return h && h.textContent.trim().toLowerCase() === LL.OPERATORS[k].name.toLowerCase(); }); if (op) { put(ic, Pic.html('op:' + op, 'po28')); d.classList.add('pic'); } } }
    for (const b of qa('.dep3 .dsect')) if (!b.querySelector('.pic28')) b.insertAdjacentHTML('afterbegin', Pic.html('sector:' + b.dataset.id, 'ps28'));
    for (const b of qa('.crates2 .cbanner')) { const c = b.querySelector('.cart'), k = ['ordnance', 'sgrade', 'vault', 'techc'].find(x => b.classList.contains(x)); if (c && k && !c.querySelector('.pic28')) put(c, Pic.html('crate:' + k, 'pc28')); }
    for (const v of qa('.dollsvg')) { const w = document.createElement('div'); w.className = 'doll28'; w.innerHTML = Pic.html('op:' + S().armory.operator, 'pd28'); if (v.parentNode && v.parentNode.replaceChild) v.parentNode.replaceChild(w, v); }
    for (const h of qa('.res26 .mhead')) if (!h.querySelector('.pic28') && G.op) h.insertAdjacentHTML('afterbegin', Pic.html('op:' + G.op.id, 'pe28', /lost/i.test(h.textContent) ? ' data-hurt="1"' : ''));
  };
  if (typeof MutationObserver !== 'undefined' && $('screens') && $('screens').nodeType) { let due = false; new MutationObserver(() => { if (due) return; due = true; Promise.resolve().then(() => { due = false; Pic.dress(); }); }).observe($('screens'), { childList: true, subtree: true }); }
  const bb = $('bossbar'); if (bb && bb.insertAdjacentHTML) bb.insertAdjacentHTML('afterbegin', '<canvas id="bossface" aria-hidden="true"></canvas>');
})(window.LL);

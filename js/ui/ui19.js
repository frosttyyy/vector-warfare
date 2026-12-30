// VECTOR WARFARE v2.1.0 — UI: Record tab (contracts, milestones, run history), Proving Ground, Power breakdown, next goal strip and
// Armory search. Loads after ui18.js; reads LL.L21.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, M = LL.Meta, I = LL.Icons, A = UI.A, L = LL.L21, B = LL.B19;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = (n, a) => LL.Audio.play(n, a);
  const $ = id => document.getElementById(id), q = sel => { const r = $('screens'); return r && r.querySelector ? r.querySelector(sel) : null; };
  const { stat, segRadio } = UI.h4, show = UI.h.show, pct = x => Math.round(x * 100) + '%';
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'], roman = n => ROMAN[n] || String(n);

  I.add('lab21', '<path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2" fill="currentColor"/>');

  // =====================================================================================================
  // A. Rewards, contracts, milestones
  // =====================================================================================================
  const PAYN = { scrap: ['Scrap', ''], keys: ['Keys', 'key'], designs: ['Designs', ''], solar: ['Divine', 'dv'], voidc: ['Void', 'vd'], solaris: ['Solaris', 'sl'] };
  UI.payHTML = pay => '<span class="pay21">' + Object.keys(PAYN).filter(k => pay[k]).map(k => '<i class="' + PAYN[k][1] + '">' + (UI.curIcon ? UI.curIcon(PAYN[k][0].toLowerCase().split(' ')[0]) : '') + '<b class="num">+' + fmt(pay[k]) + '</b> ' + PAYN[k][0] + '</i>').join('') + '</span>';
  const bar = (k, cls) => '<div class="mtr' + (cls ? ' ' + cls : '') + '"><i style="width:' + (U.clamp(k, 0, 1) * 100).toFixed(1) + '%"></i></div>';
  const contractRow = s => {
    const c = L.contracts()[s], can = L.canSwap(s);
    return '<div class="ct21 s-' + s + '"><span class="ctk21">' + L.SLOT_NAME[s] + '</span><div class="ctb21"><b>' + esc(L.text(c)) + '</b>' + bar(c.p / c.g) + '<small class="num">' + fmt(c.p) + ' / ' + fmt(c.g) + (L.TYPES[c.k].single ? ' · best single run' : '') + '</small></div>' +
      UI.payHTML(L.payOf(L.PAY[s])) + '<button class="btn small" data-act="ctSwap" data-id="' + s + '"' + (can ? '' : ' disabled') + ' title="' + (can ? 'Replace this contract. Once per day for each slot.' : 'Already swapped today') + '">Swap</button></div>';
  };
  const mileRow = m => {
    const done = !!L.d().ms[m.id], v = done ? m.goal : Math.min(m.goal, m.val());
    return '<div class="ml21' + (done ? ' done' : '') + '"><div class="ctb21"><b>' + esc(m.name) + '</b><small>' + esc(m.txt) + '</small>' + (done ? '' : m.goal > 1 ? bar(v / m.goal) + '<small class="num">' + fmt(v) + ' / ' + fmt(m.goal) + '</small>' : '') + '</div>' + (done ? '<span class="okc mld21">Paid</span>' : UI.payHTML(m.pay)) + '</div>';
  };
  const PAGE = {
    contracts: () => '<p class="note">Contracts progress in every run and pay the moment the run ends. A finished contract is replaced at once. The Proving Ground does not count.</p><div class="cts21">' + L.SLOTS.map(contractRow).join('') + '</div>' +
      '<div class="stiles">' + stat('Contracts done', fmt(L.d().cn)) + stat('Milestones', Object.keys(L.d().ms).length + ' / ' + L.MILES.length) + stat('Runs', fmt(S().stats.runs)) + stat('Extractions', fmt(S().stats.extractions)) + stat('Hostiles destroyed', fmt(S().stats.kills)) + stat('Commanders', fmt(S().stats.bossKills)) + stat('Raids won', fmt(S().stats.raidWins)) + '</div>',
    miles: () => {
      const left = L.MILES.filter(m => !L.d().ms[m.id]).reduce((a, m) => a + (m.pay.solaris || 0), 0);
      return '<p class="note">Each milestone pays once. ' + (left ? 'The ones you have left hold ' + left + ' Solaris. An SSS-Grade forge costs ' + LL.V16.SSS_COST.solaris + '.' : 'You have collected all of them.') + '</p>' +
        '<div class="mlg21">' + Object.entries(L.GROUPS).map(([g, n]) => { const list = L.MILES.filter(m => m.grp === g); return '<section><div class="mlh21"><label class="cap">' + n + '</label><span class="num">' + list.filter(m => L.d().ms[m.id]).length + ' / ' + list.length + '</span></div>' + list.map(mileRow).join('') + '</section>'; }).join('') + '</div>';
    },
    runs: () => {
      const H = L.d().h; if (!H.length) return UI.empty('r_main', 'No runs yet', 'Your last ' + L.HIST + ' runs are kept here with the build you used, so you can compare them.', '<button class="btn primary" data-act="deploy">Go to Deploy</button>');
      return '<p class="note">Your last ' + L.HIST + ' runs. Load build equips the gear, Talismans, artifacts and Operator you deployed with.</p><div class="hs21">' + H.map((h, i) => {
        const w = LL.WEAPONS[h.w], where = h.m === 'raid' ? 'Boss Raid' : h.m === 'dungeon' ? 'Dungeon Expedition' : h.m === 'swarm' ? 'Swarm Mode' : h.m === 'rush' ? 'Boss Rush' : (LL.SECTORS.find(s => s.id === h.s) || { name: 'Sector Ops' }).name;
        const got = h.m === 'raid' ? 'Tier ' + roman(h.wv) : h.m === 'dungeon' ? 'Depth ' + roman(h.wv) : h.m === 'rush' ? h.wv + (h.wv === 1 ? ' boss' : ' bosses') : 'Wave ' + h.wv;
        return '<div class="hr21' + (h.ok ? ' ok' : '') + '"><span class="hri21">' + I.weapon(h.w) + '</span><div class="hrm21"><b>' + esc(where) + ' · ' + got + '</b><small>' + esc((LL.OPERATORS[h.op] || {}).name || '') + ' · ' + esc(w.name) + ' · ' + esc((LL.DIFFICULTIES[h.d] || {}).name || '') + '</small></div>' +
          '<div class="hrs21"><span><small>DPS</small><b class="num">' + fmt(h.dps) + '</b></span><span><small>Peak</small><b class="num">' + fmt(h.pk) + '</b></span><span><small>Power</small><b class="num">' + fmt(h.pw) + '</b></span><span><small>Time</small><b class="num">' + clock(h.sec) + '</b></span></div>' +
          '<div class="hrc21"><small>' + (h.ok ? 'Result' : 'Cause of death') + '</small><b>' + esc(h.c) + '</b></div><button class="btn small" data-act="histLoad" data-id="' + i + '"' + (h.b ? '' : ' disabled') + '>Load build</button></div>';
      }).join('') + '</div>';
    }
  };
  UI.recTab = 'contracts'; UI.recPages = PAGE;
  UI.recTabs = [['contracts', 'Contracts'], ['miles', 'Milestones'], ['runs', 'Run history']];
  UI.showRecord = () => {
    G.state = 'menu'; UI.showHUD(false); UI.tab = 'record';
    const t = PAGE[UI.recTab] ? UI.recTab : 'contracts';
    show('<div class="frame wide rec21"><div class="atabs"><h2>Service Record</h2>' + UI.recTabs.map(([k, n]) => '<button class="atab' + (t === k ? ' on' : '') + '" data-act="recTab" data-id="' + k + '">' + n + '</button>').join('') + '</div>' + PAGE[t]() + '</div>', '', true);
  };
  A.record = () => UI.showRecord(); UI.tabFX('record');
  A.recTab = el => { UI.recTab = el.dataset.id; UI.showRecord(); };
  A.ctSwap = el => { play(L.swap(el.dataset.id) ? 'perk' : 'deny'); UI.showRecord(); };
  A.histLoad = el => {
    const h = L.d().h[+el.dataset.id], r = B.applyBuild(h && h.b); play(r.ok ? 'equip' : 'deny');
    if (r.ok) UI.toast(r.missing ? 'Build loaded · ' + r.missing + ' piece' + (r.missing > 1 ? 's' : '') + ' no longer owned' : 'Build loaded');
    UI.showRecord();
  };
  const baseChrome = UI.chrome;
  UI.chrome = on => {
    baseChrome(on); if (!on) return;
    const d = $('dock'), t = $('topbar');
    if (d && d.insertAdjacentHTML) d.insertAdjacentHTML('beforeend', '<button class="dk' + (UI.tab === 'record' ? ' on' : '') + '" data-act="record">Record</button>');
    const p = t && t.querySelectorAll && t.querySelectorAll('.tb-item')[1]; if (p && p.setAttribute) powerLink(p);
  };

  // =====================================================================================================
  // B. Power breakdown: the Power figure in the top bar, on Deploy and in the Armory opens it
  // =====================================================================================================
  const powerLink = el => { el.dataset.act = 'powerSheet'; el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('title', 'See where your Power comes from'); el.classList.add('pwl21'); };
  UI.powerHTML = () => {
    const P = L.power(), rows = P.rows.filter(r => r.share >= 0.001), none = P.rows.filter(r => r.share < 0.001), top = rows.length ? rows[0].share : 1;
    return '<div class="stiles">' + stat('Loadout Power', fmt(P.full), 'gold') + stat('At wave 10', fmt(LL.V20.estPower())) + '</div>' +
      '<p class="note">Each row shows how much Power you would lose without that source. Sources multiply each other, so the shares add up to more than 100%.</p>' +
      '<div class="dmrep">' + rows.map((r, i) => '<div class="dmr pw21' + (i ? '' : ' top') + '" style="--w:' + (r.share / top * 100).toFixed(1) + '%"><span class="dmn"><b>' + esc(r.n) + '</b><small>' + esc(r.txt) + '</small></span><b class="num dmv">−' + (r.share < 0.1 ? (r.share * 100).toFixed(1) + '%' : pct(r.share)) + '<small>' + fmt(r.without) + ' without</small></b><i class="dmb"></i></div>').join('') + '</div>' +
      (none.length ? '<p class="note">Adding nothing right now: ' + none.map(r => esc(r.n)).join(', ') + '.</p>' : '');
  };
  A.powerSheet = () => { show('<div class="frame mid modal3"><div class="mhead"><h2>Power Breakdown</h2><span class="note">' + esc(M.operator().name) + '</span></div>' + UI.powerHTML() + '<div class="row" style="margin-top:16px"><button class="btn primary" data-act="sheetBack">Back</button></div></div>', '', true); };
  A.sheetBack = () => (A[UI.tab] || A.deploy)();
  if (document.addEventListener) document.addEventListener('keydown', e => { const el = e.target; if ((e.key === 'Enter' || e.key === ' ') && el && el.classList && el.classList.contains('pwl21')) { e.preventDefault(); el.click(); } });

  // =====================================================================================================
  // C. Deploy: the next goal in one line
  // =====================================================================================================
  UI.goalHTML = () => {
    const g = L.goals()[0]; if (!g) return '';
    return '<button class="goal21' + (g.ready ? ' ready' : '') + '" data-act="goalGo" data-id="' + g.act + '"' + (g.tab ? ' data-tab="' + g.tab + '"' : '') + '><span class="gk21">Next goal</span><b>' + esc(g.name) + '</b><span class="gl21">' + esc(g.left) + (g.where ? '<small>' + esc(g.where) + '</small>' : '') + '</span><i class="gm21"><i style="width:' + (g.f * 100).toFixed(1) + '%"></i></i></button>';
  };
  A.goalGo = el => {
    const k = el.dataset.id;
    if (k === 'armTab') { UI.armTab = el.dataset.tab; return A.armory(el); }
    if (k === 'goalRaid') return A.setMode({ dataset: { id: 'raid' } });
    if (k === 'goalOps') { const d = q('.dops'); if (d && d.scrollIntoView) d.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (k === 'record') { UI.recTab = /Milestone/.test(el.textContent) ? 'miles' : 'contracts'; return A.record(el); }
    if (A[k]) A[k](el);
  };
  const credit = () => { // saves from before v2.1 already meet some milestones: pay them once, with one notice
    if (!L.d() || UI.credited) return; UI.credited = true;
    const got = L.checkMiles(); if (!got.length) return;
    LL.Save.save(); const sol = got.reduce((a, m) => a + (m.pay.solaris || 0), 0);
    UI.toast(got.length + ' milestone' + (got.length > 1 ? 's' : '') + ' credited from your progress' + (sol ? ' · +' + sol + ' Solaris' : '') + ' · see Record');
  };
  const baseMenu = UI.showMenu;
  UI.showMenu = UI.showPrep = (...a) => {
    credit();
    const r = baseMenu(...a), head = q('.dep3 .dhead');
    if (head && head.insertAdjacentHTML) { head.insertAdjacentHTML('afterend', UI.goalHTML()); const p = head.querySelector('.dpow'); if (p) powerLink(p); }
    return r;
  };

  // =====================================================================================================
  // D. Armory: search beside the filters, and the Proving Ground tab
  // =====================================================================================================
  UI.armQ = '';
  const hay = new Map(), STAT = {};
  for (const sl in LL.GEAR_STATS) for (const s of LL.GEAR_STATS[sl]) STAT[s[0]] = s[1];
  UI.itemText = it => {
    const key = it.id + ':' + it.lvl + ':' + it.rarity + ':' + (it.grade || ''); if (hay.has(key)) return hay.get(key);
    const p = [it.name, LL.RARITY_NAME[it.rarity], LL.SLOT_NAME[it.slot]], gr = LL.Grade.of(it);
    if (gr) p.push(gr + '-grade'); if (it.set && LL.SETS[it.set]) p.push(LL.SETS[it.set].name, 'set'); if (it.unique) p.push('unique');
    for (const s of it.stats || []) p.push(STAT[s.k] || s.k); for (const m of it.mods || []) if (LL.MODS[m]) p.push(LL.MODS[m].name);
    if (LL.Loadout.itemPerks) for (const x of LL.Loadout.itemPerks(it)) p.push(x.name, x.tier);
    if (it.slot === 'weapon' && LL.WEAPONS[it.weapon]) p.push(LL.WEAPONS[it.weapon].cls || ''); if (it.slot === 'charm' && LL.CHARMS[it.charm]) p.push(LL.CHARMS[it.charm].desc || '');
    const t = p.join(' ').toLowerCase(); if (hay.size > 2000) hay.clear(); hay.set(key, t); return t;
  };
  UI.itemMatch = (it, query) => { const t = UI.itemText(it); return String(query).toLowerCase().split(/\s+/).filter(Boolean).every(w => t.includes(w)); };
  const applyQ = () => {
    const g = q('.a3-r .grid'), out = q('.srn21'); if (!g || !g.querySelectorAll) return;
    const inv = new Map(S().inventory.map(i => [i.id, i])); let n = 0, all = 0;
    for (const el of g.querySelectorAll('.tile')) { const it = inv.get(el.dataset.id), ok = !UI.armQ || (it && UI.itemMatch(it, UI.armQ)); all++; if (ok) n++; el.classList.toggle('hidden', !ok); }
    if (out) out.textContent = UI.armQ ? n + ' of ' + all : '';
    const none = q('.srx21'); if (none) none.classList.toggle('hidden', !(UI.armQ && all && !n));
  };
  if ($('screens') && $('screens').addEventListener) $('screens').addEventListener('input', e => { if (e.target && e.target.id === 'armq21') { UI.armQ = e.target.value.trim(); applyQ(); } });
  A.armQClear = () => { UI.armQ = ''; const i = $('armq21'); if (i) { i.value = ''; i.focus(); } applyQ(); };

  UI.rangeOpt = { build: 'current', target: 'single', stage: 'w10' };
  const benchRows = (tg, st, hot) => {
    const df = S().settings.difficulty, list = L.d().b.filter(x => x.tg === tg && x.st === st && x.df === df).sort((a, b) => b.dps - a.dps); if (!list.length) return '';
    const top = list[0].dps || 1, cur = hot && list.find(x => x.sig === hot);
    return '<div class="dmrep">' + list.slice(0, 8).map((x, i) => '<div class="dmr pw21' + (i ? '' : ' top') + (x.sig === hot ? ' hot21' : '') + '" style="--w:' + (x.dps / top * 100).toFixed(1) + '%"><span class="dmn"><b>' + esc(x.n) + (x.sig === hot ? ' <em class="now21">This test</em>' : '') + '</b><small class="num">Peak ' + fmt(x.pk) + ' · ' + pct(x.cr) + ' crit · Power ' + fmt(x.pw) + '</small></span><b class="num dmv">' + fmt(x.dps) + '<small>' + (cur && x !== cur && x.dps > 0 ? (cur.dps >= x.dps ? '+' : '−') + (cur.dps / x.dps > 10 ? '×' + (cur.dps / x.dps).toFixed(1) : Math.abs(Math.round((cur.dps / x.dps - 1) * 100)) + '%') + ' vs this' : 'DPS') + '</small></b><i class="dmb"></i></div>').join('') + '</div>';
  };
  UI.rangeHTML = () => {
    const o = UI.rangeOpt, pre = B.bd(); if (o.build !== 'current' && !pre[o.build]) o.build = 'current';
    const opt = (k, v, on, n, d) => '<button class="rg21' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="rgSet" data-k="' + k + '" data-id="' + v + '"><b>' + n + '</b><small>' + d + '</small></button>';
    const now = B.snapshot(), rows = benchRows(o.target, o.stage);
    return '<div class="range21"><div class="rgl21"><p class="note">Fires a build at a fixed target for ' + L.LAB.time + ' seconds and records the real DPS. Nothing is earned or lost, and hostiles cannot hurt you.</p>' +
      '<label class="cap">Build</label><div class="rgs21" role="radiogroup" aria-label="Build">' + opt('build', 'current', o.build === 'current', 'Equipped now', esc(now.n)) + pre.map((p, i) => p ? opt('build', i, o.build === i, 'Preset ' + (i + 1), esc(p.n)) : '').join('') + '</div>' +
      '<label class="cap">Target</label><div class="rgs21" role="radiogroup" aria-label="Target">' + Object.entries(L.TARGETS).map(([k, t]) => opt('target', k, o.target === k, t[0], t[1])).join('') + '</div>' +
      '<label class="cap">Stage of the run</label><div class="rgs21" role="radiogroup" aria-label="Stage of the run">' + opt('stage', 'drop', o.stage === 'drop', 'At drop', 'Your Primary and starting gear only.') + opt('stage', 'w10', o.stage === 'w10', 'Wave 10 build', 'Auto-drafted, same offers every test.') + opt('stage', 'w20', o.stage === 'w20', 'Wave 20 build', 'Auto-drafted, same offers every test.') + '</div>' +
      '<button class="btn primary launch" data-act="rgGo">Start test<small>' + esc(M.difficulty().name) + ' · ' + L.TARGETS[o.target][0] + '</small></button></div>' +
      '<div class="rgr21"><label class="cap">Saved results · ' + L.TARGETS[o.target][0] + ' · ' + L.STAGES[o.stage][0] + '</label>' + (rows || UI.empty('hud_dps', 'No results yet', 'Run this test on ' + esc(M.difficulty().name) + ' and the result lands here. Builds saved as presets in the Build tab can be compared side by side.')) + '</div></div>';
  };
  A.rgSet = el => { const k = el.dataset.k, v = el.dataset.id; UI.rangeOpt[k] = k === 'build' && v !== 'current' ? +v : v; UI.showArmory(); };
  A.rgGo = () => { const o = UI.rangeOpt; if (!L.startLab(o.build, o.target, o.stage)) { play('deny'); UI.toast('This build cannot be tested'); } };
  UI.showRange = () => { UI.armTab = 'range'; UI.showArmory(); };
  A.showRange = () => UI.showRange();
  UI.showLabResult = r => {
    UI.rangeOpt.target = r.tg; UI.rangeOpt.stage = r.st;
    show('<div class="frame mid modal3 res3 win"><div class="mhead"><h2>Test Complete</h2><span class="note">' + esc(r.n) + ' · ' + L.TARGETS[r.tg][0] + ' · ' + L.STAGES[r.st][0] + ' · ' + esc((LL.DIFFICULTIES[r.df] || {}).name || '') + '</span></div>' +
      '<div class="stiles">' + stat('Average DPS', fmt(r.dps), 'gold') + stat('Peak DPS', fmt(r.pk)) + stat('Crit hits', pct(r.cr)) + stat('Power', fmt(r.pw)) + (r.tg === 'pack' ? stat('Destroyed', fmt(r.k)) : '') + '</div>' +
      '<label class="cap">Compared with your other builds</label>' + benchRows(r.tg, r.st, r.sig) + '<label class="cap">Damage Report</label>' + UI.dpsCurveHTML(LL.R206.curve()) + UI.dmgReportHTML() +
      '<div class="row" style="margin-top:16px"><button class="btn primary" data-act="rgGo">Test again</button><button class="btn" data-act="showRange">Back to Proving Ground</button></div></div>');
  };
  const baseArm = UI.showArmory;
  UI.showArmory = (...a) => {
    const rng = UI.armTab === 'range'; if (rng) UI.armTab = 'sets';
    let r; try { r = baseArm(...a); } finally { if (rng) UI.armTab = 'range'; }
    const fr = q('.frame.armory'), tabs = fr && fr.querySelector('.atabs'); if (!tabs || !tabs.insertAdjacentHTML) return r;
    tabs.insertAdjacentHTML('beforeend', '<button class="atab' + (rng ? ' on' : '') + '" data-act="armTab" data-id="range">Proving Ground</button>');
    if (rng) {
      for (const b of tabs.querySelectorAll('.atab.on')) if (b.dataset.id !== 'range') b.classList.remove('on');
      while (tabs.nextSibling) fr.removeChild(tabs.nextSibling);
      tabs.insertAdjacentHTML('afterend', UI.rangeHTML()); return r;
    }
    const pw = fr.querySelector('.totals .pw'); if (pw) powerLink(pw);
    const filt = fr.querySelector('.a3-r .filt');
    if (filt) {
      filt.insertAdjacentHTML('beforebegin', '<div class="sr21"><input type="text" id="armq21" value="' + esc(UI.armQ) + '" placeholder="Search name, set, perk or stat" aria-label="Search inventory" spellcheck="false" autocomplete="off"><span class="srn21 num"></span><button class="btn small" data-act="armQClear">Clear</button></div>');
      const g = fr.querySelector('.a3-r .grid'); if (g) g.insertAdjacentHTML('afterend', '<p class="note srx21 hidden">No item matches this search with the current filter.</p>');
      applyQ();
    }
    return r;
  };

  // =====================================================================================================
  // E. In the test: timer and live DPS. Results: contracts and milestones paid by the run
  // =====================================================================================================
  const baseHUD = UI.updateHUD; let last = '';
  UI.updateHUD = () => {
    baseHUD();
    let el = $('lab21'); const X = G.lab, on = !!X && G.state !== 'menu';
    if (!on) { if (last) { last = ''; if (el) el.classList.add('hidden'); } return; }
    if (!last && el === null) { const h = $('hud'); if (h && h.insertAdjacentHTML) h.insertAdjacentHTML('beforeend', '<div id="lab21"></div>'); el = $('lab21'); }
    if (!el) return;
    const T = Math.max(0.2, G.time || 0), left = Math.max(0, L.LAB.time - T), v = left.toFixed(1) + '|' + fmt(UI.dmgTotal() / T);
    const tm = $('hud-timer'); if (tm) tm.textContent = 'TEST';
    if (v !== last) { last = v; const [a, b] = v.split('|'); el.classList.remove('hidden'); el.innerHTML = '<label>Proving Ground</label><b class="num">' + a + 's</b><span class="num">' + b + ' DPS</span><i style="width:' + (left / L.LAB.time * 100).toFixed(1) + '%"></i>'; }
  };
  const settledHTML = rep => {
    if (!rep || !(rep.contracts.length + rep.miles.length)) return '';
    return '<div class="set21"><label class="cap">Paid by this run</label>' + rep.contracts.map(c => '<div><span class="ctk21">' + L.SLOT_NAME[c.slot] + ' contract</span><b>' + esc(c.text) + '</b>' + UI.payHTML(c.pay) + '</div>').join('') +
      rep.miles.map(m => '<div class="ms"><span class="ctk21">Milestone</span><b>' + esc(m.name) + '</b>' + UI.payHTML(m.pay) + '</div>').join('') + '</div>';
  };
  UI.settledHTML = settledHTML;
  UI.onRunSettled = rep => {
    const g = q('.res3 .stiles'), h = settledHTML(rep); if (!h) return;
    if (g && g.insertAdjacentHTML) g.insertAdjacentHTML('afterend', h);
    play(rep.miles.length ? 'tierup' : 'levelup');
  };
})(window.LL);

// VECTOR WARFARE v2.0.4 — UI pass: Hull readouts (HUD % + lifetime, boss TTK, out-of-match Hull card), cursor pop-ups,
// Deploy layout (prominent difficulty and tiers, front-line sectors, Primary + Secondary + readout above a big Launch button),
// tab transitions, action animations (Extinction), Codex tier list, status page and sorting. Loads after ui15.js.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, M = LL.Meta, I = LL.Icons, A = UI.A;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = (n, a) => LL.Audio.play(n, a);
  const $ = id => document.getElementById(id), root = () => $('screens');
  const q = sel => { const r = root(); return r && r.querySelector ? r.querySelector(sel) : null; };
  const motion = () => S().settings.motion !== false;
  const dur = s => s < 1 ? s.toFixed(1) + 's' : s < 90 ? Math.round(s) + 's' : s < 5400 ? Math.round(s / 60) + 'm' : '>90m';

  // =====================================================================================================
  // A. Incoming-fire record per front (for the out-of-match lifetime estimate)
  // =====================================================================================================
  const frontKey = sv => { const st = sv.settings; return st.mode === 'raid' ? 'raid:' + st.raidTier + ':' + st.difficulty : st.mode + ':' + (st.mode === 'dungeon' ? st.depth : sv.progress.sector) + ':' + st.difficulty; };
  UI.frontName = sv => { const st = sv.settings, d = LL.DIFFICULTIES[st.difficulty]; return (st.mode === 'raid' ? 'Raid' : st.mode === 'dungeon' ? 'Depth ' + st.depth : st.mode === 'swarm' ? 'Swarm' : LL.sector(sv.progress.sector).name) + (d ? ' · ' + d.name : ''); };
  const baseNew = G.newRun;
  G.newRun = (...a) => { const r = baseNew(...a); G.v24 = { incSum: 0, incT: 0, key: frontKey(S()) }; return r; };
  const baseUpd = G.update;
  G.update = dt => {
    baseUpd(dt);
    const R = G.v24, v = G.v18; if (!R || G.state !== 'run' || !v || (G.time || 0) < 8) return;
    R.incSum += (v.inc || 0) * dt; R.incT += dt;
  };
  const baseEnd = G.endRun;
  G.endRun = (...a) => {
    const R = G.v24;
    if (R && R.incT > 20) { const tl = S().tl || (S().tl = { w: {}, runs: 0 }), inc = tl.inc || (tl.inc = {}), avg = R.incSum / R.incT; inc[R.key] = inc[R.key] ? inc[R.key] * 0.5 + avg * 0.5 : avg; }
    return baseEnd(...a);
  };

  // No record for this exact front: borrow the nearest recorded one in the same mode, scaled by difficulty damage.
  UI.incoming = sv => {
    const inc = (sv.tl && sv.tl.inc) || {}, key = frontKey(sv);
    if (inc[key] > 0) return { v: inc[key], exact: true };
    const [mode, place, diff] = key.split(':'), at = p => { const i = LL.SECTORS.findIndex(s => s.id === p); return i < 0 ? +p || 0 : i; };
    const dmg = k => (LL.DIFFICULTIES[k] && LL.DIFFICULTIES[k].dmg) || 1;
    let best = null, score = 1e9;
    for (const k in inc) {
      const [m, p, d] = k.split(':'); if (m !== mode || !(inc[k] > 0) || !LL.DIFFICULTIES[d]) continue;
      const s = Math.abs(at(p) - at(place)) * 10 + Math.abs(Math.log(dmg(diff) / dmg(d)));
      if (s < score) { score = s; best = { v: inc[k] * dmg(diff) / dmg(d), exact: false }; }
    }
    return best;
  };

  // =====================================================================================================
  // B. Hull readouts
  // =====================================================================================================
  // out of match: same language as the HUD bar (Hull, % shield cap, DR, effective Hull, lifetime on the selected front)
  UI.hullCard = () => {
    const sv = S(), st = M.preRunStats(), hp = st.maxHp, ehp = hp / Math.max(0.05, 1 - (st.armor || 0)), got = UI.incoming(sv), inc = got && got.v;
    const life = inc > 0 ? ehp * (1 - (st.armor || 0)) / inc : null;
    const lifeTxt = life === null ? 'No combat data on this front yet' : '~' + dur(life) + (got.exact ? ' under the incoming fire of your runs here' : ', estimated from your runs on nearby fronts');
    const cls = life === null ? '' : life < 8 ? ' crit' : life < 20 ? ' warn' : ' ok';
    return '<div class="hull20' + cls + '"><div class="h20h"><label>Hull</label><b class="num">' + fmt(hp) + '</b><span class="h20l num">' + (life === null ? '—' : dur(life)) + '<small>lifetime</small></span></div>' +
      '<div class="h20bar"><i style="width:100%"></i><em>100%</em></div>' +
      '<div class="h20s"><span><small>DR</small><b class="num">' + Math.round((st.armor || 0) * 1000) / 10 + '%</b></span><span><small>Effective Hull</small><b class="num">' + fmt(ehp) + '</b></span></div>' +
      '<small class="note h20n" title="Lifetime = Hull ÷ average Hull lost per second in your recent runs on ' + esc(UI.frontName(sv)) + '">' + esc(lifeTxt) + '</small></div>';
  };
  // HUD: big % left and lifetime under the current incoming fire; boss TTK
  let f = 0; const last = {};
  const put = (id, v, cls) => { const el = $(id); if (!el) return; if (last[id] !== v) { last[id] = v; el.textContent = v; } if (cls !== undefined && last[id + 'c'] !== cls) { last[id + 'c'] = cls; el.className = cls; } };
  const baseHUD = UI.updateHUD;
  UI.updateHUD = () => {
    baseHUD();
    if (G.state === 'menu' || !G.player) return;
    if (f++ % 5) return;
    const P = G.player, hw = document.querySelector && document.querySelector('#hud .hpwrap');
    if (hw && hw.insertAdjacentHTML && !$('hp-pct')) { hw.insertAdjacentHTML('beforeend', '<b id="hp-pct"></b>'); hw.insertAdjacentHTML('afterend', '<div id="hp-sub"><span id="hp-ttd"></span></div>'); }
    const k = Math.max(0, P.hp / Math.max(1, P.maxHp));
    put('hp-pct', (k * 100).toFixed(k < 0.1 ? 1 : 0) + '%', k < 0.25 ? 'crit' : k < 0.5 ? 'warn' : '');
    const inc = G.v18 ? G.v18.inc || 0 : 0, pool = P.hp + (P.shield || 0);
    const ttd = inc > P.maxHp * 0.004 ? pool / inc : null;
    put('hp-ttd', ttd === null ? 'Lifetime · stable' : 'Lifetime · ' + dur(ttd), ttd === null ? 'ok' : ttd < 4 ? 'crit' : ttd < 10 ? 'warn' : '');
    const t = $('hp-text'); if (t && P.maxHp >= 1e4) { const v = fmt(Math.ceil(P.hp)) + ' / ' + fmt(P.maxHp) + (P.shield > 0 ? '  +' + fmt(Math.ceil(P.shield)) : ''); if (t.textContent !== v) t.textContent = v; }
    const b = G.boss, bb = $('bossbar');
    if (bb && bb.querySelector && !$('boss-ttk')) { const head = bb.querySelector('.bbhead'); if (head && head.insertAdjacentHTML) head.insertAdjacentHTML('beforeend', '<span id="boss-ttk"></span>'); }
    if (b && LL.V19 && LL.V19.bossDps) { const d = LL.V19.bossDps(); put('boss-ttk', d > 0 ? 'TTK ' + dur(Math.max(0, b.hp) / d) : 'TTK —'); }
  };

  // =====================================================================================================
  // C. Cursor pop-up (settings.tips): every title / data-tip becomes a card that follows the cursor
  // =====================================================================================================
  let tipEl = null, tipOn = null;
  const tip = () => { if (!tipEl && document.createElement && document.body && document.body.appendChild) { tipEl = document.createElement('div'); tipEl.id = 'tip20'; document.body.appendChild(tipEl); } return tipEl; };
  const tipHTML = txt => {
    const parts = String(txt).split(/\n| · (?=[A-Z])/).filter(Boolean);
    const head = parts.length > 1 ? parts.shift() : null;
    return (head ? '<b>' + esc(head) + '</b>' : '') + parts.map(p => '<span>' + esc(p) + '</span>').join('');
  };
  UI.tipHide = () => { const t = tipEl; if (t) t.classList.remove('show'); tipOn = null; };
  const place = e => {
    const t = tipEl; if (!t) return;
    const w = t.offsetWidth || 240, h = t.offsetHeight || 60, vw = window.innerWidth || 1920, vh = window.innerHeight || 1080;
    let x = e.clientX + 16, y = e.clientY + 20; if (x + w > vw - 8) x = e.clientX - w - 12; if (y + h > vh - 8) y = e.clientY - h - 12;
    t.style.transform = 'translate(' + Math.max(6, x) + 'px,' + Math.max(6, y) + 'px)';
  };
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('mouseover', e => {
      const el = e.target && e.target.closest && e.target.closest('[title],[data-tip]');
      if (!el) { if (tipOn) UI.tipHide(); return; }
      const on = S().settings.tips !== false;
      if (!on) { if (!el.getAttribute('title') && el.dataset && el.dataset.tip) el.setAttribute('title', el.dataset.tip); UI.tipHide(); return; }
      const t0 = el.getAttribute('title'); if (t0) { el.dataset.tip = t0; el.removeAttribute('title'); }
      const txt = el.dataset && el.dataset.tip; if (!txt) return;
      if (tipOn !== el) { const t = tip(); if (!t) return; tipOn = el; t.innerHTML = tipHTML(txt); t.classList.add('show'); }
      place(e);
    });
    document.addEventListener('mousemove', e => { if (tipOn) { if (!tipOn.isConnected) UI.tipHide(); else place(e); } });
    document.addEventListener('mouseout', e => { if (tipOn && (!e.relatedTarget || !tipOn.contains(e.relatedTarget))) UI.tipHide(); });
    document.addEventListener('pointerdown', () => UI.tipHide());
  }

  // =====================================================================================================
  // D. Tab transitions: the current screen drops away, the new one pushes up. Fast (180 ms).
  // =====================================================================================================
  UI.tabFX = k => { // v2.1: later files add their tabs with this
    const base = A[k]; if (!base) return;
    A[k] = el => {
      const r = root(), old = r && r.firstChild;
      if (!motion() || !old || !old.cloneNode || UI.tab === k) return base(el);
      const st = old.scrollTop, clone = old.cloneNode(true);
      base(el);
      const nu = r.firstChild; if (!nu || nu === old) return;
      UI.tipHide(); play('navswipe');
      clone.classList.add('out20'); clone.setAttribute('aria-hidden', 'true'); r.appendChild(clone); clone.scrollTop = st;
      nu.classList.add('in20');
      setTimeout(() => { if (clone.parentNode) clone.parentNode.removeChild(clone); if (nu.classList) nu.classList.remove('in20'); }, 200);
    };
  };
  for (const k of ['deploy', 'armory', 'crates', 'skills', 'codex', 'settings']) UI.tabFX(k);

  // =====================================================================================================
  // E. Action feedback: every control gets a press pulse; selections get their own animation
  // =====================================================================================================
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('pointerdown', e => {
    const el = e.target && e.target.closest && e.target.closest('[data-act]'); if (!el || !el.classList || !motion()) return;
    el.classList.remove('pr20'); void el.offsetWidth; el.classList.add('pr20'); setTimeout(() => el.classList && el.classList.remove('pr20'), 260);
  }, true);
  const flashSel = sel => { if (!motion()) return; const el = q(sel); if (el && el.classList) { el.classList.add('pick20'); setTimeout(() => el.classList.remove('pick20'), 520); } };
  UI.extinctionFX = () => {
    play('extinction');
    if (!motion() || !document.body || !document.createElement) return;
    const old = $('ext20'); if (old) old.parentNode.removeChild(old);
    const d = document.createElement('div'); d.id = 'ext20'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i class="x-sky"></i><i class="x-rock"></i><i class="x-flash"></i><i class="x-ring"></i><i class="x-ring r2"></i><i class="x-ash"></i><b>EXTINCTION</b>';
    document.body.appendChild(d); setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 1700);
  };
  const DIFF_FX = { extinction: () => UI.extinctionFX(), cataclysm: () => { play('tierup'); flashSel('.ddiff.on'); } };
  const baseDiff = A.setDiff;
  if (baseDiff) A.setDiff = el => {
    const k = el.dataset.id, prev = S().settings.difficulty; baseDiff(el);
    if (S().settings.difficulty !== k || prev === k) return;
    flashSel('.ddiff.on'); (DIFF_FX[k] || (() => play('click')))();
  };
  for (const [act, sel] of [['setMode', '.dmode.on'], ['setOp', '.dop31.on'], ['setSector', '.dsect.on'], ['raidTier', '.ntrack .on']]) {
    const base = A[act]; if (!base) continue;
    A[act] = el => { base(el); flashSel(sel); };
  }
  const baseLaunch = A.launch;
  if (baseLaunch) A.launch = el => { if (motion() && document.body && document.body.classList) { document.body.classList.add('launch20'); setTimeout(() => document.body.classList.remove('launch20'), 450); } return baseLaunch(el); };

  // =====================================================================================================
  // F. Deploy layout: difficulty and tiers first, sectors as a front line, readout + Primary + Secondary + Hull above Launch
  // =====================================================================================================
  const baseMenu = UI.showMenu;
  UI.showMenu = UI.showPrep = (...a) => {
    const F = LL.F20, sv0 = S();
    if (F && F.picked() && F.NO_DIFF.includes(sv0.settings.difficulty) && LL.Save.diffUnlocked('overdrive', UI.livePower())) { sv0.settings.difficulty = 'overdrive'; LL.Save.save(); }
    const r = baseMenu(...a), dep = q('.dep3'); if (!dep || !dep.querySelector) return r;
    dep.classList.add('dep20');
    if (F && F.picked()) { // Hollowline Front: no Medium / Hard, no Endless toggle (always endless), best wave
      for (const k of F.NO_DIFF) { const c = dep.querySelector('.ddiff[data-id="' + k + '"]'); if (c && c.parentNode) c.parentNode.removeChild(c); }
      const en = dep.querySelector('.dpanel .endl'); if (en && en.parentNode) en.parentNode.removeChild(en);
      const pn = dep.querySelector('.dpanel');
      if (pn && pn.insertAdjacentHTML) pn.insertAdjacentHTML('beforeend', '<div class="endl on front20n"><div class="capnote"><span class="capw num">' + (F.best() || '—') + '</span><small>Endless front. Your best wave on the Hollowline. The field grows 3.5% stronger each wave until it breaks you.</small></div></div>');
    }
    const main = dep.querySelector('.dmain'), side = dep.querySelector('.dside');
    if (main) {
      const caps = [...main.querySelectorAll(':scope > label.cap')], diffs = main.querySelector('.ddiffs'), secs = main.querySelector('.dsectors'), panel = main.querySelector('.dpanel');
      const dCap = caps.find(c => c.nextElementSibling === diffs), sCap = caps.find(c => c.nextElementSibling === secs);
      if (dCap && diffs) { main.insertBefore(diffs, main.firstChild); main.insertBefore(dCap, diffs); dCap.classList.add('big20'); }
      if (panel && diffs) diffs.after(panel);
      if (sCap && secs) { main.appendChild(sCap); main.appendChild(secs); secs.classList.add('front20'); }
    }
    if (side && side.insertAdjacentHTML) {
      const sv = S(), sec = LL.A18 && LL.A18.secItem ? LL.A18.secItem(sv) : null, prim = side.querySelector('.dprim');
      if (prim && prim.insertAdjacentHTML) prim.insertAdjacentHTML('afterend', '<div class="dprim sec20">' + (sec ? '<span class="g">' + I.item(sec) + '</span><div><label class="cap">Secondary</label><b>' + esc(sec.name) + '</b>' + UI.badges(sec, true) + '</div>' : '<span class="g empty"></span><div><label class="cap">Secondary</label><b class="note">None equipped</b><small class="note">Equip one in the Armory.</small></div>') + '</div>');
      const launch = side.querySelector('.launch');
      if (launch && launch.insertAdjacentHTML) { launch.insertAdjacentHTML('beforebegin', UI.hullCard()); launch.classList.add('launch20b'); }
    }
    if (S().settings.difficulty === 'extinction') dep.classList.add('ext');
    return r;
  };
  // Armory: the same Hull card under the paperdoll
  const baseArm = UI.showArmory;
  UI.showArmory = (...a) => {
    const r = baseArm(...a), dl = q('.a3-l .paperdoll');
    if (dl && dl.insertAdjacentHTML && !q('.a3-l .hull20')) dl.insertAdjacentHTML('afterend', UI.hullCard());
    const arm = q('.arm3'); if (arm && arm.classList) arm.classList.add('arm20');
    return r;
  };

  // =====================================================================================================
  // G. Codex: live tier list, status effects, sorting
  // =====================================================================================================
  const V = LL.V20, CP = UI.codexPages, cx = UI.cx;
  V.TL_BASE = { pulse: [4343, 4309], scatter: [1679, 3673], tri: [1999, 2479], arcwelder: [1892, 3046], razor: [2247, 3238], cryo: [2977, 3293], magspike: [2558, 3034], ionbeacon: [3356, 4744], seeker: [1678, 3237], repulsor: [2170, 2826],
    voidcore: [24086, 88679], glaive: [5182, 9512], chrono: [3123, 10052], mortar: [5507, 9630], sovereign: [2678, 11992], cataclysm: [11626, 19258] };
  // Null Meridian deals % Max Hull damage, so the dummy bench cannot rank it; it uses your runs only
  const GRADE = id => { const w = LL.WEAPONS[id]; return !!(w && (w.sgrade || w.ss || w.sss || w.ult)) || ['voidcore', 'glaive', 'chrono', 'mortar', 'sovereign', 'cataclysm', 'nullmeridian', 'escapement'].includes(id); };
  UI.tierRows = grade => {
    const tl = S().tl || { w: {}, runs: 0 }, ids = Object.keys(LL.WEAPONS).filter(k => !LL.WEAPONS[k].retired && GRADE(k) === !!grade);
    const benchMax = Math.max(1, ...ids.filter(k => V.TL_BASE[k]).map(k => V.TL_BASE[k][1]));
    const relOf = id => { const w = tl.w[id]; return w && w.n ? w.rel / w.n : 0; };
    const relMax = Math.max(1e-6, ...ids.map(relOf));
    const rows = ids.map(id => {
      const b = V.TL_BASE[id], w = tl.w[id] || { n: 0, share: 0, rel: 0, prim: 0 };
      const bench = b ? (b[0] + b[1]) / 2 / benchMax : null, you = w.n ? relOf(id) / relMax : null, wt = w.n / (w.n + 5);
      const score = bench === null ? (you === null ? null : you) : you === null ? bench : bench * (1 - wt) + you * wt;
      return { id, name: LL.WEAPONS[id].name, b, n: w.n, share: w.n ? w.share / w.n : 0, prim: w.prim, score };
    });
    const ranked = rows.filter(r => r.score !== null).sort((a, b) => b.score - a.score);
    ranked.forEach((r, i) => { const p = i / Math.max(1, ranked.length - 1); r.tier = p < 0.12 ? 'S' : p < 0.35 ? 'A' : p < 0.65 ? 'B' : p < 0.88 ? 'C' : 'D'; });
    for (const r of rows) if (r.score === null) r.tier = '—';
    return { rows, runs: tl.runs || 0 };
  };
  const SORTS = { tier: (a, b) => (b.score || -1) - (a.score || -1), name: (a, b) => a.name.localeCompare(b.name), dps: (a, b) => ((b.b ? b.b[1] : 0) - (a.b ? a.b[1] : 0)), runs: (a, b) => b.n - a.n || (b.score || 0) - (a.score || 0) };
  const sortBar = (key, opts) => '<div class="sort20" role="group" aria-label="Sort">' + opts.map(([k, l]) => '<button class="' + (UI.cxSort === k || (!UI.cxSort && k === opts[0][0]) ? 'on' : '') + '" data-act="cxSort" data-id="' + k + '">' + l + '</button>').join('') + '</div>';
  A.cxSort = el => { UI.cxSort = el.dataset.id; play('ui'); UI.showCodex(); };
  CP.tier = () => {
    const T1 = UI.tierRows(false), T2 = UI.tierRows(true), runs = T1.runs, s = SORTS[UI.cxSort] ? UI.cxSort : 'tier';
    T1.rows.sort(SORTS[s]); T2.rows.sort(SORTS[s]);
    const table = rows => '<table class="ytab tl20t"><tr><th>Tier</th><th>Weapon</th><th>DPS Lv.5 / evolved</th><th>Runs</th><th>Avg damage share</th><th>As Primary</th></tr>' + rows.map(tr).join('') + '</table>';
    const tr = r => '<tr class="tl20 t-' + r.tier.replace('—', 'x') + '"><td><span class="tlt20">' + r.tier + '</span></td><td><span class="tlw20">' + I.weapon(r.id) + '<b>' + esc(r.name) + '</b></span></td>' +
      '<td class="num">' + (r.b ? fmt(r.b[0]) + ' / ' + fmt(r.b[1]) : '—') + '</td><td class="num">' + (r.n || '—') + '</td><td class="num">' + (r.n ? Math.round(r.share * 100) + '%' : '—') + '</td><td class="num">' + (r.prim || '—') + '</td></tr>';
    return cx.sec('Weapon Tier List', 'Updates after every run. It starts from measured damage (Lv.5 and evolved, fixed target field) and shifts toward your own results as you log runs with each weapon. ' + runs + ' run' + (runs === 1 ? '' : 's') + ' logged.') +
      sortBar('tier', [['tier', 'Tier'], ['dps', 'Measured DPS'], ['runs', 'Your runs'], ['name', 'Name']]) + table(T1.rows) +
      cx.sec('S, SS and SSS Primaries', 'Ranked among themselves. Null Meridian deals damage as a share of Max Hull, so it is ranked from your runs only.') + table(T2.rows);
  };
  CP.status20 = () => {
    const list = (LL.A20 && LL.A20.STATUS || []).slice(), s = UI.cxSort === 'name' ? 'name' : 'type';
    const NEW = new Set(['frostburn', 'concussed', 'shredded', 'stagger', 'stun']);
    if (s === 'name') list.sort((a, b) => a[1].localeCompare(b[1]));
    return cx.sec('Status Effects', 'Effects that weapons, Tech-Parts, artifacts and Crossfire apply to hostiles. Commanders resist control: they are Staggered instead of Stunned and cannot be Frozen.') +
      sortBar('type', [['type', 'Default'], ['name', 'Name']]) +
      '<div class="cgrid sm4">' + list.map(([k, n, col, d]) => '<div class="ccard sm st20" style="--bc:' + col + '"><div class="cch"><span class="stdot20" style="background:' + col + '"></span><div><b>' + esc(n) + '</b>' + (NEW.has(k) ? '<span class="tbadge" style="--tc:var(--amber)">NEW</span>' : '') + '</div></div><p>' + esc(d) + '</p></div>').join('') + '</div>';
  };
  if (!UI.codexTabs.some(t => t[0] === 'tier')) UI.codexTabs.splice(1, 0, ['tier', 'Tier List']);
  if (!UI.codexTabs.some(t => t[0] === 'status20')) UI.codexTabs.push(['status20', 'Status Effects']);
  // Weapons page: sortable (reorders the weapon table for one render)
  const baseWep = CP.weapons;
  CP.weapons = () => {
    const s = UI.cxSort, W = LL.WEAPONS;
    if (!s || s === 'default') return sortBar('default', [['default', 'Default'], ['name', 'Name'], ['tier', 'Tier'], ['unlock', 'Unlock']]) + baseWep();
    const tiers = {}; for (const r of UI.tierRows(false).rows.concat(UI.tierRows(true).rows)) tiers[r.id] = (r.score || 0) + (GRADE(r.id) ? 1 : 0);
    const keys = Object.keys(W).sort(s === 'name' ? (a, b) => W[a].name.localeCompare(W[b].name) : s === 'tier' ? (a, b) => tiers[b] - tiers[a] : (a, b) => (W[a].unlock || 0) - (W[b].unlock || 0));
    const sorted = {}; for (const k of keys) sorted[k] = W[k];
    LL.WEAPONS = sorted;
    try { return sortBar('default', [['default', 'Default'], ['name', 'Name'], ['tier', 'Tier'], ['unlock', 'Unlock']]) + baseWep(); } finally { LL.WEAPONS = W; }
  };
  const baseTab = A.codexTab;
  A.codexTab = el => { if (UI.codexTab !== el.dataset.id) UI.cxSort = null; baseTab(el); };
})(window.LL);

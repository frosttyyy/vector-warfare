// VECTOR WARFARE v2.6.0 — Level up, Pause, the extraction choice and the results in the Blackout layout. Loads after hud26.js.
// The screens are still built by their owners and every later wrapper; this file runs once per render (UI.arr26), moves the finished
// blocks into place and adds the recap and the two damage graphs. A block it does not know stays in the "rest" row, so nothing is lost.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, C = LL.C26, I = LL.Icons, esc = U.esc;
  if (!UI.arr26 || typeof document === 'undefined') return;
  const q = (s, e) => e.querySelector(s), qa = (s, e) => [...e.querySelectorAll(s)], fmt = n => U.fmt(Math.round(n)), clock = s => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const mk = (cls, html, tag) => { const e = document.createElement(tag || 'div'); e.className = cls; if (html) e.innerHTML = html; return e; };
  const exact = n => n < 1e12 ? Math.round(n).toLocaleString('en-US') : U.fmt(n);
  const panel = (title, right, body, cls) => mk('pn26 ' + (cls || ''), '<div class="pnh26"><h3>' + title + '</h3>' + (right ? '<b class="num">' + right + '</b>' : '') + '</div>' + (body || ''), 'section');

  // ---------------- colours and names of damage sources ----------------
  const FIX = { skill: ['Active skills', '#b49ae0', 'amp'], sentry: ['Sentries', '#8fd6d8', 'drone'], dot: ['Damage over time', '#dc942e', 'status'] };
  const src = k => {
    if (FIX[k]) return { n: FIX[k][0], c: FIX[k][1], i: UI.glyph(FIX[k][2]) }; if (k.startsWith('x:')) return { n: k.slice(2), c: '#e0705a', i: UI.glyph('amp') }; if (!k.startsWith('w:')) return { n: 'Other effects', c: '#8b8593', i: UI.glyph('status') };
    const id = k.slice(2), w = (G.weapons || []).find(x => x.id === id), d = (w ? G.weaponDef(w) : LL.WEAPONS[id]) || {}; return { n: d.name || id, c: d.color || '#c9a45c', i: I.weapon(id, w && w.evo) };
  };
  const rows = () => [...UI.dmgLog().entries()].filter(([, m]) => m.d > 0).sort((a, b) => b[1].d - a[1].d);
  const bars = () => {
    const l = rows(), tot = l.reduce((a, [, m]) => a + m.d, 0), t = Math.max(1, G.time || 1); if (!l.length) return '<p class="note">No damage dealt yet.</p>';
    return '<div class="dl26' + (l.length > 5 ? ' two' : '') + '">' + l.slice(0, 10).map(([k, m]) => { const s = src(k), p = m.d / tot * 100; return '<div class="dr26" style="--c:' + s.c + ';--w:' + (m.d / l[0][1].d * 100).toFixed(1) + '%" title="' + fmt(m.d / t) + ' DPS, ' + exact(m.n) + ' hits, ' + Math.round(m.crit / Math.max(1, m.n) * 100) + '% crit"><span class="di26">' + s.i + '</span><b>' + esc(s.n) + '</b><small class="num">' + fmt(m.d / t) + ' DPS</small><b class="num dv26">' + exact(m.d) + '</b><em class="num">' + (p < 1 ? '<1' : Math.round(p)) + '%</em><i></i></div>'; }).join('') + '</div>';
  };

  // ---------------- graphs: drawn at the size they are shown, so text and lines never stretch ----------------
  const nice = v => { const e = Math.pow(10, Math.floor(Math.log10(v))), k = v / e; return (k <= 1 ? 1 : k <= 2 ? 2 : k <= 2.5 ? 2.5 : k <= 5 ? 5 : 10) * e; };
  const bossWave = w => G.mode !== 'raid' && !G.rush && w > 0 && w % 5 === 0;
  // points: one per wave, or the DPS samples of the run while it has not left its first wave (raids, short runs)
  function series() {
    const W = C.waves(); if (W.length > 1) return { x: W.map(r => r.w), tot: W.map(r => r.d), by: W.map(r => r.by), wave: true };
    const c = LL.R206.curve(); return c && c.length > 3 ? { x: c.map((_, i) => i / (c.length - 1) * (G.time || 0)), tot: c, by: null, wave: false } : null;
  }
  UI.graph26 = (w, h, o) => {
    const S = series(); if (!S) return '<p class="note gn26">The graph starts once the first wave is behind you.</p>';
    const n = S.tot.length, top = Math.max(...S.tot); if (!(top > 0)) return ''; const L = o.area ? 6 : 74, R = o.area ? 6 : 26, T = 26, B = 26, sorted = S.tot.filter(v => v > 0).sort((a, b) => a - b), log = top / sorted[sorted.length >> 1] > 60, lo = Math.max(1, sorted[0] / 2);
    const st = nice(top / 3.2), max = log ? top : Math.max(top, st * Math.ceil(top / st)), X = i => L + (n < 2 ? 0 : i / (n - 1)) * (w - L - R), Y = v => h - B - (log ? (v <= lo ? 0 : Math.log(v / lo) / Math.log(max / lo)) : v / max) * (h - T - B);
    const line = a => a.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' '), pk = S.tot.indexOf(top), txt = (x, y, s, c, a) => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="' + (c || '') + '" text-anchor="' + (a || 'middle') + '">' + s + '</text>', name = i => S.wave ? 'Wave ' + S.x[i] : clock(S.x[i]);
    let g = ''; const marks = log ? [0, 1, 2, 3].map(k => lo * Math.pow(max / lo, k / 3)) : Array.from({ length: Math.round(max / st) + 1 }, (_, k) => k * st);
    if (!o.area) g += marks.map(v => '<line class="gl" x1="' + L + '" x2="' + (w - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/>' + txt(L - 12, Y(v) + 4, v ? U.fmt(v) : '0', 'ax', 'end')).join('');
    const leg = [];
    if (!o.area && S.by) { const sum = {}; for (const b of S.by) for (const k in b) sum[k] = (sum[k] || 0) + b[k]; for (const k of Object.keys(sum).sort((a, b) => sum[b] - sum[a]).slice(0, 5).reverse()) { const s = src(k); leg.unshift([s.n, s.c]); g += '<polyline points="' + line(S.by.map(b => b[k] || 0)) + '" style="stroke:' + s.c + '" stroke-width="2.200"/>' + (n <= 12 ? S.by.map((b, i) => '<rect x="' + (X(i) - 2.90).toFixed(1) + '" y="' + (Y(b[k] || 0) - 2.90).toFixed(1) + '" width="5.8" height="5.8" style="stroke:' + s.c + '"/>').join('') : ''); } }
    const col = o.area ? '#dc942e' : '#ff5a6e'; leg.unshift([S.wave ? 'Total' : 'DPS', col]);
    g += (o.area ? '<defs><linearGradient id="ga26" x2="0" y2="1"><stop stop-color="' + col + '" stop-opacity=".34"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs><polygon points="' + X(0) + ',' + (h - B) + ' ' + line(S.tot) + ' ' + X(n - 1) + ',' + (h - B) + '" fill="url(#ga26)"/>' : '') + '<polyline points="' + line(S.tot) + '" style="stroke:' + col + '" stroke-width="' + (o.area ? 2.4 : 3) + '"/>';
    if (!o.area && n <= 12) g += S.tot.map((v, i) => '<rect x="' + (X(i) - 4.05).toFixed(1) + '" y="' + (Y(v) - 4.05).toFixed(1) + '" width="8.1" height="8.1" style="stroke:' + col + '"/>').join('');
    const lab = !o.area && n <= 9 ? S.tot.map((_, i) => i) : [pk]; if (!o.area) g += lab.map(i => txt(U.clamp(X(i), L + 24, w - R - 16), Y(S.tot[i]) - 12, U.fmt(S.tot[i]), 'pv')).join('');
    const every = Math.max(1, Math.ceil(n / (o.area ? 12 : 10))), used = []; const tick = (i, c) => { const x = X(i), at = i === 0 ? x + 30 : i === n - 1 ? x - 42 : x; if (used.some(u => Math.abs(u - at) < 96)) return; used.push(at); g += txt(x, h - 6, name(i) + (c === 'bs' ? ' boss' : ''), c || 'ax', i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'); };
    if (S.wave) S.x.forEach((v, i) => { if (bossWave(v)) { g += '<rect class="bd" x="' + (X(i) - 4.05).toFixed(1) + '" y="' + (Y(S.tot[i]) - 4.05).toFixed(1) + '" width="8.1" height="8.1"/>'; } });
    if (S.wave && o.area) { const bs = S.x.map((v, i) => i).filter(i => bossWave(S.x[i])), sk = Math.ceil(bs.length / 6); bs.reverse().forEach((i, k) => { if (k % sk === 0) tick(i, 'bs'); }); } tick(0); tick(n - 1); for (let i = every; i < n - 1; i += every) tick(i);
    return '<div class="gr26"><div class="lg26">' + (o.area ? '<span>Peak: ' + (S.wave ? 'wave ' + S.x[pk] + ', ' + exact(top) : fmt(top) + ' DPS at ' + clock(S.x[pk])) + '</span>' : leg.map(([a, c]) => '<span style="--c:' + c + '">' + esc(a) + '</span>').join('')) + (log ? '<span class="ls26">Logarithmic scale</span>' : '') + '</div><svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + (S.wave ? 'Damage by wave' : 'DPS over time') + ', peak ' + fmt(top) + ' at ' + name(pk).toLowerCase() + '">' + g + '</svg></div>';
  };
  const who = s => s.replace(/^[A-Z]{3,}\b/, w => w[0] + w.slice(1).toLowerCase()); // class names are stored in capitals
  const gTitle = () => C.waves().length > 1 ? 'Damage by wave' : 'DPS over time';

  // ---------------- Pause ----------------
  const kv = (l, v, c) => '<div><span>' + l + '</span><b class="num' + (c ? ' ' + c : '') + '">' + v + '</b></div>';
  const recap = () => { const R = G.c26 || {}, w = C.waves().reduce((a, r) => Math.max(a, r.d), 0), run = G.run || {}; return '<div class="rc26">' + kv('Kills', exact(G.kills || 0)) + kv('Biggest hit', fmt(R.hit || 0)) + kv('Damage taken', fmt(R.taken || 0)) + kv('Hull repaired', fmt(R.healed || 0)) + kv('Best wave damage', fmt(w)) + kv('Highest kill chain', '×' + (R.best || 0)) + kv('Upgrades taken', R.picks || 0) + kv(G.rush || G.mode === 'raid' ? 'Bosses down' : 'Commanders down', run.bossKills || 0) + kv('Run Scrap', fmt(run.scrap || 0)) + kv('Loot', '×' + (run.mult || 1).toFixed(2)) + '</div>'; };
  function pause(f) {
    const list = q('.menu-list', f), grid = q('.pgrid', f), s = G.stats, P = G.player; if (!list || !grid || !s) return; f.classList.add('full26', 'pause26');
    const cap = LL.V18.cap(), kids = [...f.children], head = q('.mhead', f), tiles = q('.stiles', f);
    const bits = [G.sector && G.sector.name, 'Wave ' + (G.wave || 1) + (cap && G.mode !== 'raid' && !G.rush ? ' of ' + cap : ''), 'Run time ' + clock(G.time)]; q('.note', head).textContent = who(q('.note', head).textContent).split(' · ').slice(0, 2).join(', ') + '. ' + bits.filter(Boolean).join('. ');
    q('[data-act="resume"]', list).classList.add('main26'); const set = q('[data-act="settingsP"]', list), cdx = q('[data-act="codexP"]', list); if (set && cdx) cdx.before(set);
    const thr = grid.firstElementChild, load = panel('Loadout', '', '<div class="kv26">' + kv('Hull', fmt(P.hp) + ' / ' + fmt(s.maxHp)) + kv('Damage reduction', Math.round((s.armor || 0) * 100) + '%') + kv('Crit chance', Math.round(s.crit * 100) + '%') + kv('Crit damage', '×' + s.critMul.toFixed(1)) + kv('Fire rate', '×' + s.rate.toFixed(2)) + kv('Move speed', Math.round(s.move || s.speed || P.speed || 0)) + kv('Power', fmt(LL.V20 ? LL.V20.threatNow().p : LL.Meta.power(s))) + '</div>');
    const mid = mk('pmid26'), left = mk('pl26'), right = mk('pr26'), foot = mk('pf26'); left.append(list, load);
    mid.append(panel('Damage this run', exact(UI.dmgTotal()), bars(), 'cap26'), panel('Recap', '', recap())); right.append(mid, panel(gTitle(), '', UI.graph26(1190, 240, {}), 'gp26'));
    // live threat and build, then orders and the weekly briefing: whatever else the screen carried
    const caps = qa('.cap', thr), th = mk('pt26'), bd = mk('pb26'); let to = th; for (const e of [...thr.childNodes]) { if (e === caps[1]) to = bd; to.append(e); } foot.append(th, bd);
    const old = kids.filter(e => e !== head && e !== tiles && e !== grid && !e.matches('.cap,.dmrep,p.note')); const rest = mk('px26'); rest.append(...old.filter(e => e.childNodes.length)); if (rest.childNodes.length) foot.append(rest);
    for (const e of kids) if (e !== head) e.remove(); const body = mk('pbody26'); body.append(left, right); right.append(foot); f.append(body);
  }

  // ---------------- Results ----------------
  const MAIN = ['Wave', 'Kills', 'Scrap', 'Keys', 'Account XP', 'Boss Damage'], TONE = { Keys: 'gold', 'Account XP': 'ok', 'Boss Damage': 'red' };
  const tileName = t => { const l = q('label', t); return l ? l.textContent.trim() : ''; };
  function results(f) {
    const head = q('.mhead', f), tiles = q('.stiles', f), btns = q(':scope>.row:last-child', f); if (!head || !tiles || !btns) return; f.classList.add('full26', 'res26');
    const nt = q('.note', head); nt.textContent = who(nt.textContent).split(' · ').join('. ') + '. Run time ' + clock(G.time);
    const all = [...tiles.children], big = MAIN.map(n => all.find(t => tileName(t) === n)).filter(Boolean), small = all.filter(t => !big.includes(t)); for (const t of big) { const c = TONE[tileName(t)]; t.className = 'stile' + (c ? ' ' + c : ''); }
    tiles.replaceChildren(...big); tiles.classList.add('sb26'); const more = mk('stiles sm26'); more.append(...small);
    const kids = [...f.children], drop = kids.filter(e => e.matches('.crv17,.dmrep') || e.matches('.cap') && /^Damage Report/.test(e.textContent)), gearAt = kids.findIndex(e => e.matches('.cap') && /gear/i.test(e.textContent)), gear = [];
    for (let i = gearAt; i >= 0 && i < kids.length && !drop.includes(kids[i]) && kids[i] !== btns; i++) gear.push(kids[i]);
    const recapS = q(':scope>.rcp17', f), raid = q(':scope>.raidres2', f);
    const none = () => gear.length && gear[1] && gear[1].matches('.lnone'); if (none()) { if (raid) { drop.push(...gear); gear.length = 0; } else { gear[0].append(mk('', ': none', 'span')); drop.push(...gear.splice(1, 1)); } }
    const notes = kids.filter(e => ![head, tiles, btns, recapS, raid, ...drop, ...gear].includes(e)); const paid = q(':scope>.set21', f), pr = paid ? qa(':scope>div', paid) : []; if (pr.length > 2) paid.classList.add('two'); if (pr.length > 6) { pr.slice(6).forEach(e => e.remove()); q('.cap', paid).append(mk('', '. ' + (pr.length - 6) + ' more in Record.', 'span')); }
    const left = mk('pn26 cap26 gear26', '', 'section'); if (recapS) left.append(recapS); if (raid) left.append(raid); left.append(...gear); const lg = q('.lgrid', left); if (lg && lg.children.length > 8) lg.classList.add('l326');
    const right = panel('Damage report', exact(UI.dmgTotal()), bars(), 'cap26'), body = mk('rb26'); body.append(left, right);
    for (const e of drop) e.remove(); if (small.length) tiles.after(more); const nw = mk('rn26'); nw.append(...notes); if (notes.length) (small.length ? more : tiles).after(nw);
    btns.before(body); if (series()) btns.before(panel(gTitle(), '', UI.graph26(1440, notes.length ? 116 : 160, { area: true }), 'gp26')); else f.classList.add('nog26'); btns.classList.add('rbt26'); q('.btn', btns).classList.add('main26'); if (!notes.length) f.classList.add('tall26');
  }

  // ---------------- the choice after a commander ----------------
  function extract(f) {
    f.classList.add('full26', 'ext26'); const t = q('.stiles', f); if (t) t.classList.add('sb26'); const g = q(':scope>.lgrid', f), c = g && g.previousElementSibling; if (g) { const p = mk('pn26 cap26 gear26', '', 'section'); g.before(p); if (c && c.matches('.cap')) p.append(c); p.append(g); }
    const n = q('.mhead .note', f); if (n) n.textContent = n.textContent.split(' · ').join('. '); const x = q('.xc.safe', f); if (x) x.classList.add('main26');
  }

  // ---------------- Level up ----------------
  const MOD = { coil: '#f0a848', thermite: '#ff7a2a', optics: '#5fa2f0', magnet: '#8fd14f', mesh: '#d8d4c8', servo: '#dc5f94', containment: '#9a78d8', capacitor: '#ffd35a', gyro: '#8fd6d8', tank: '#7fc4e8', sensor: '#e8404f' };
  const tone = o => o.kind === 'evo' ? (LL.EVOLVED[LL.WEAPONS[o.id].evo] || {}).color : o.kind[0] === 'w' ? LL.WEAPONS[o.id].color : o.kind[0] === 'p' ? MOD[o.id] : o.kind === 'syn' ? (LL.SYNERGIES[o.id].chain !== undefined ? C.STAGES[LL.SYNERGIES[o.id].chain].color : '#b49ae0') : o.kind === 'heal' ? '#e8404f' : '#c9a45c';
  let opts = null; const baseDraft = UI.showDraft; UI.showDraft = o => { opts = o; return baseDraft(o); };
  function draft(f) {
    f.classList.add('full26', 'lvl26'); const h = q(':scope>.row.spread', f), ac = q('.acct', h), foot = q(':scope>.row.spread:last-child', f); h.append(mk('ch26', 'Choose one'));
    qa('.cards .card', f).forEach((c, i) => {
      const k = q('.kind', c), lv = q('.lv', c), o = opts && opts[i]; if (o) c.style.setProperty('--cc', tone(o) || '#c9a45c'); const ic = q('.cardic', c); if (ic) c.prepend(ic);
      if (k) { const t = k.firstChild; if (t && t.nodeType === 3) t.data = t.data.replace(/^\d+ · /, '').replace(/ · /g, ', '); if (lv) { lv.textContent = lv.textContent.replace('NEW · Lv.1', 'New').replace(/Lv\.(\d+) → Lv\.(\d+)/, 'Level $1 to $2').replace('ONE-TIME', 'One time').replace('EVOLVE', 'Evolution'); } }
      const nm = q('.name', c); if (nm && k) nm.after(k); if (!q('.key26', c)) c.append(mk('key26', String(i + 1)));
    });
    if (foot) { foot.className = 'row lf26'; const rr = q('[data-act="reroll"]', foot), hint = q('.note', foot); if (rr) { const b = mk('kc26b', 'R', 'span'); if (LL.Input.device !== 'pad') rr.prepend(b); rr.classList.add('rr26'); } if (hint) { foot.after(hint); hint.classList.add('lh26'); } if (ac) hint.before(ac); }
  }

  // ---------------- Codex: the chain and Overdrive open the Battlefield page ----------------
  const CP = UI.codexPages, cx = UI.cx;
  if (CP && cx && CP.field22) {
    const page = CP.field22, O = C.OD, card = (col, ic, n, cls, txt) => '<div class="ccard sm" style="--bc:' + col + '"><div class="cch"><span class="ccic" style="color:' + col + '">' + ic + '</span><div><b>' + n + '</b><small class="cls">' + cls + '</small></div></div><p>' + txt + '</p></div>';
    CP.field22 = () => cx.sec('Kill chain', 'Each kill within ' + C.WINDOW + ' seconds of the last one adds to the chain. The count does nothing alone. Its four upgrades appear in drafts, in order, once per run, and each works only while the chain is long enough.') + '<div class="cgrid sm">' +
      C.STAGES.map(s => card(s.color, UI.glyph('amp'), LL.SYNERGIES[s.id].name, 'Chain ×' + s.at, LL.SYNERGIES[s.id].desc)).join('') + '</div>' +
      cx.sec('Overdrive', 'Key ' + esc(UI.keyName('overdrive')) + '. A burst of attack speed that builds up and eases off.') + '<div class="cgrid sm">' +
      card('#dc942e', UI.glyph('amp'), 'Charging', 'Kills and commanders', 'Kills made on a chain fill it, elites more. Hull taken from a commander fills it too, so it also charges in raids. It takes at least ' + Math.round(1 / O.rate) + ' seconds.') +
      card('#e8404f', UI.glyph('ignite'), 'Burst', O.time + ' seconds', 'Attack speed climbs to +' + Math.round(O.peak * 100) + '%, then eases back. It counts on top of the fire rate limit.') + '</div>' + page();
  }

  const base = UI.arr26;
  UI.arr26 = (scr, f) => {
    base(scr, f); const is = c => f.classList.contains(c);
    if (scr.classList.contains('docked')) return; const acts = a => q('[data-act="' + a + '"]', f);
    if (is('res3')) results(f); else if (is('modal3') && acts('resume')) pause(f); else if (is('modal3') && acts('extract')) extract(f); else if (acts('autoDraftToggle') && acts('pick')) draft(f);
    if (is('full26')) scr.classList.add('sc26'); if (is('res26') && is('win')) scr.classList.add('embers26');
  };
})(window.LL);

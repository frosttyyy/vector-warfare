// VECTOR WARFARE v2.7.0 — the seven things an account holds, drawn once as cut facets: Power, Scrap, Keys, Designs, Divine, Void and Solaris.
// UI.curIcon(kind) gives an SVG for text and buttons, Pic.cur(c, kind, x, y, size) paints the same shape into a live picture.
(function (LL) {
  const { UI, Pic } = LL, TAU = Math.PI * 2;
  const n = (k, r, a = 0, x = 24, y = 24) => Array.from({ length: k }, (_, i) => [x + Math.cos(a + i * TAU / k) * r, y + Math.sin(a + i * TAU / k) * r]);
  const turn = (p, a) => p.map(([x, y]) => [24 + (x - 24) * Math.cos(a) - (y - 24) * Math.sin(a), 24 + (x - 24) * Math.sin(a) + (y - 24) * Math.cos(a)]);
  const fan = (k, r0, r1, a0, col) => Array.from({ length: k }, (_, i) => { const a = a0 + i * TAU / k, b = a + TAU / k, at = (r, q) => [24 + Math.cos(q) * r, 24 + Math.sin(q) * r]; return [[at(r0, a), at(r1, a), at(r1, b), at(r0, b)], col[Math.round((1 + Math.cos((a + b) / 2 + 2.2)) / 2 * (col.length - 1))]]; });
  const STEEL = ['#3f424c', '#6b707c', '#9aa0ab', '#c9ced6'], GOLD = ['#6e4a16', '#a87622', '#e0b04a', '#ffe9a8'], SUN = ['#8a1420', '#d8362a', '#ff7a30', '#ffc26a'];
  // every shape: [outline, colour] from back to front, light from the top left, 48 x 48
  const SHAPE = {
    power: [[n(8, 22, TAU / 16), '#17120c'], ...fan(8, 17, 22, TAU / 16, GOLD), [[[29, 5], [12, 26], [23, 26]], '#ffe9a8'], [[[29, 5], [23, 26], [25, 20]], '#f0a62e'], [[[25, 20], [36, 20], [23, 26]], '#ffcf5e'], [[[36, 20], [18, 43], [23, 26]], '#c8701c'], [[[12, 26], [23, 26], [18, 43]], '#ffb63e'], [[[29, 5], [36, 20], [25, 20]], '#a8541a']],
    scrap: [[[[3, 19], [21, 7], [33, 13], [15, 26]], '#8b909b'], [[[15, 26], [33, 13], [33, 19], [15, 32]], '#3f424c'], [[[3, 19], [15, 26], [15, 32], [3, 25]], '#5b5f6a'],
      ...Array.from({ length: 8 }, (_, i) => { const a = i * TAU / 8 + 0.2, q = (d, r) => [31 + Math.cos(a + d) * r, 28 + Math.sin(a + d) * r]; return [[q(-0.24, 9), q(-0.17, 16), q(0.17, 16), q(0.24, 9)], STEEL[Math.round((1 + Math.cos(a + 2.2)) * 1.5)]]; }), [n(8, 12, 0.6, 31, 28), '#a9aeb8'], [n(8, 9, 0.6, 31, 28), '#7b808b'], [n(6, 5, 0, 31, 28), '#141318'],
      [[[3, 35], [22, 28], [30, 33], [11, 41]], '#d08444'], [[[11, 41], [30, 33], [30, 38], [11, 46]], '#6a3a1a'], [[[3, 35], [11, 41], [11, 46], [3, 40]], '#94552a'], [[[12, 35], [15, 34], [18, 36], [15, 37.5]], '#2a1508']],
    keys: [[[[20, 24], [25, 19], [45, 39], [45, 44], [40, 44]], '#a87622'], [[[25, 19], [45, 39], [43, 41], [22.500, 21.500]], '#ffe08a'], [[[36, 40], [31, 45], [27, 41], [32, 36]], '#7a5218'], [[[29, 33], [24, 38], [21, 35], [26, 30]], '#94661e'], ...fan(6, 7, 14, TAU / 12, GOLD).map(([p, c]) => [p.map(([x, y]) => [x - 9, y - 9]), c]), [n(6, 7, TAU / 12, 15, 15), '#1a1208'], [n(4, 3.400, 0, 15, 15), '#ff9a3a']],
    designs: [[[[9, 3], [33, 3], [42, 12], [42, 45], [9, 45]], '#1f4f94'], [[[9, 3], [33, 3], [42, 12], [9, 34]], '#2f6cba'], [[[33, 3], [42, 12], [33, 12]], '#bcd8f8'], [[[5, 7], [9, 3], [9, 45], [5, 41]], '#12305e'],
      [[[14, 22], [31, 22], [31, 20], [36, 20], [36, 26], [31, 26], [27, 26], [25, 34], [19, 34], [21, 26], [14, 26]], '#dcecff'], [[[17, 23.500], [29, 23.500], [29, 24.700], [17, 24.700]], '#2f6cba'], [[[14, 14], [28, 14], [28, 15.600], [14, 15.600]], '#8fbdf0'], [[[14, 38], [36, 38], [36, 39.600], [14, 39.600]], '#8fbdf0']],
    divine: [[[[9, 15], [15, 9], [17, 14], [14, 19], [14, 29], [17, 34], [15, 39], [9, 33]], '#a87622'], [[[39, 15], [33, 9], [31, 14], [34, 19], [34, 29], [31, 34], [33, 39], [39, 33]], '#5e3e12'], [[[24, 1], [13, 20], [21, 22]], '#fffdf0'], [[[24, 1], [21, 22], [27, 22]], '#fff3c2'], [[[24, 1], [27, 22], [35, 20]], '#f0c65a'], [[[13, 20], [21, 22], [24, 47]], '#ffe08a'], [[[21, 22], [27, 22], [24, 47]], '#e8b440'], [[[27, 22], [35, 20], [24, 47]], '#94661e'], [[[21, 22], [24, 15], [27, 22], [24, 29]], '#ffffff']],
    void: [[[[24, 2], [8, 20], [16, 21]], '#ff7a92'], [[[24, 2], [16, 21], [24, 13]], '#8a1c38'], [[[24, 2], [24, 13], [32, 21]], '#5e1028'], [[[24, 2], [32, 21], [40, 20]], '#c22a4c'], [[[8, 20], [16, 21], [16, 27], [8, 28]], '#c22a4c'], [[[40, 20], [32, 21], [32, 27], [40, 28]], '#6e1430'], [[[8, 28], [16, 27], [24, 46]], '#7a1834'], [[[40, 28], [32, 27], [24, 46]], '#3a0a1a'], [[[16, 27], [24, 35], [24, 46]], '#e23a5c'], [[[32, 27], [24, 35], [24, 46]], '#5e1028'], [[[24, 13], [32, 21], [32, 27], [24, 35], [16, 27], [16, 21]], '#050306'], [[[24, 17], [27, 24], [24, 31], [21, 24]], '#ffb8c6']],
    solaris: [...Array.from({ length: 8 }, (_, i) => { const a = i * TAU / 8 - TAU / 4, L = i % 2 ? 17.500 : 23, q = (d, r) => [24 + Math.cos(a + d) * r, 24 + Math.sin(a + d) * r]; return [[[q(-0.32, 12), q(0, L), q(0, 11)], '#ffb04a'], [[q(0, 11), q(0, L), q(0.32, 12)], '#b8242a']]; }).flat(), [n(8, 14, TAU / 16), '#2a0608'], ...fan(8, 6, 12.500, TAU / 16, SUN), [n(8, 7, TAU / 16), '#fff3cf'], [turn([[24, 19], [27, 24], [24, 29], [21, 24]], 0), '#ff7a30']]
  };
  // service plate with chevrons for the account level (one more at 25, 50 and 75), winged star for Paragon
  const plate = [[[[5, 6], [24, 2], [43, 6], [43, 28], [24, 47], [5, 28]], '#15120f'], [[[7, 8], [24, 4], [24, 44], [7, 27]], '#9aa0ab'], [[[24, 4], [41, 8], [41, 27], [24, 44]], '#565b66'], [[[10, 10.500], [24, 7.500], [24, 40], [10, 26]], '#2c2a33'], [[[24, 7.500], [38, 10.500], [38, 26], [24, 40]], '#1a181f']];
  const chev = (y, h) => [[[[12, y + 6], [24, y], [24, y + h], [12, y + 6 + h]], '#ffe08a'], [[[24, y], [36, y + 6], [36, y + 6 + h], [24, y + h]], '#b87f24']];
  for (let i = 1; i < 5; i++) { const h = [0, 7, 6, 4.500, 3.600][i], s = [0, 0, 9, 7, 5.600][i], y = 20 - (i - 1) * s / 2 - h / 2; SHAPE['level' + i] = [...plate, ...Array.from({ length: i }, (_, j) => chev(y + j * s - 1, h)).flat()]; }
  SHAPE.level = SHAPE.level2;
  const wing = m => [[[[m(24), 20], [m(2), 6], [m(5), 16], [m(24), 28]], '#ffe08a'], [[[m(24), 26], [m(5), 18], [m(9), 27], [m(24), 34]], '#e0b04a'], [[[m(24), 32], [m(10), 29], [m(15), 37], [m(24), 40]], '#94661e']];
  SHAPE.paragon = [...wing(x => x), ...wing(x => 48 - x).map(([p, c]) => [p, { '#ffe08a': '#d09a34', '#e0b04a': '#94661e', '#94661e': '#5e3e12' }[c]]), [[[24, 1], [36, 22], [24, 47], [12, 22]], '#1a0a0c'], [[[24, 4], [24, 23], [14, 22]], '#ff8a78'], [[[24, 4], [34, 22], [24, 23]], '#d23a50'], [[[14, 22], [24, 23], [24, 44]], '#b8242a'], [[[34, 22], [24, 23], [24, 44]], '#5e1028'], [[[24, 14], [26.500, 20.500], [32, 22.500], [26.500, 25], [24, 32], [21.500, 25], [16, 22.500], [21.500, 20.500]], '#fff3cf']];
  UI.lvIcon = (a, cls) => UI.curIcon((a.level >= LL.Save.LV.CAP) ? 'paragon' : 'level' + Math.min(4, 1 + Math.floor(a.level / 25)), cls);
  const NAME = { power: 'Power', scrap: 'Scrap', keys: 'Keys', designs: 'Designs', divine: 'Divine Cores', void: 'Void Cores', solaris: 'Solaris Cores' }, COL = { power: '#f0b03a', scrap: '#c9ced6', keys: '#e0b04a', designs: '#5a9ae8', divine: '#ffe08a', void: '#ff4d6d', solaris: '#ff6a30' };
  const SVG = {}; for (const k in SHAPE) SVG[k] = SHAPE[k].map(([p, c]) => '<path d="M' + p.map(q => q.map(v => +v.toFixed(1)).join(' ')).join('L') + 'Z" fill="' + c + '"/>').join('');
  UI.curIcon = (k, cls) => SVG[k] ? '<svg class="cur30' + (cls ? ' ' + cls : '') + '" viewBox="0 0 48 48" aria-hidden="true"><g stroke="#0a080c" stroke-width=".7" stroke-linejoin="round">' + SVG[k] + '</g></svg>' : '';
  UI.CUR30 = { NAME, COL }; Pic.cur = (c, k, x, y, size) => { c.save(); c.translate(x, y); c.scale(size / 48, size / 48); c.translate(-24, -24); c.lineJoin = 'round'; c.lineWidth = 0.7; c.strokeStyle = '#0a080c'; for (const [p, col] of SHAPE[k]) { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); c.fillStyle = col; c.fill(); c.stroke(); } c.restore(); };
  if (typeof document === 'undefined' || !document.getElementById('screens') || !document.getElementById('screens').querySelectorAll) return;

  // ---------------- the top bar ----------------
  const ROW = [null, 'power', 'scrap', 'keys', 'designs', 'divine', 'void', 'solaris'], base = UI.chrome;
  UI.chrome = on => {
    base(on); const t = document.getElementById('topbar'); if (!on || !t) return;
    t.querySelectorAll('.tb-item').forEach((el, i) => { const k = ROW[i]; if (!k) return; const old = el.querySelector(':scope>.ic'); if (old) old.remove(); el.classList.add('ti30'); el.title = NAME[k]; el.insertAdjacentHTML('afterbegin', UI.curIcon(k)); });
    const el = t.querySelector('.tb-item'), a = LL.Save.data.account, LV = LL.Save.LV; if (!el) return; const pg = a.pg | 0, full = a.level >= LV.CAP;
    el.classList.toggle('pg30', full); el.title = (full ? 'Paragon ' + pg : 'Account level ' + a.level) + '. ' + LL.U.fmt(Math.floor(a.xp)) + ' of ' + LL.U.fmt(LL.Save.xpNeed(a)) + ' XP. ' + (full ? LV.PG + ' Perk Points, 2 Keys and 10 Designs per Paragon level, a Reset Core and a Solaris Core every ' + LV.EVERY + '.' : LV.PER + ' Perk Points per level. Paragon levels start at ' + LV.CAP + '.');
    el.classList.add('ti30', 'lv33'); el.insertAdjacentHTML('afterbegin', UI.lvIcon(a));
    if (full) { el.querySelector('label').textContent = 'Paragon'; el.querySelector('b').textContent = pg; } const x = el.querySelector('.tb-xp i'); if (x) x.style.width = Math.min(100, a.xp / LL.Save.xpNeed(a) * 100) + '%';
  };

  // ---------------- prices and rewards: the icon in front of the number ----------------
  const RX = /((?:\+|×)?\d[\d.,]*[kMBT]?(?: \/ \d[\d.,]*[kMBT]?)?)\s+(Scrap|Designs?|Keys?|Divine|Void|Solaris)\b/gi, KIND = w => { w = w.toLowerCase(); return w === 'key' ? 'keys' : w === 'design' ? 'designs' : w; };
  const mark = root => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) { RX.lastIndex = 0; if (RX.test(w.currentNode.data)) l.push(w.currentNode); }
    for (const t of l) { if (t.parentElement.closest('.p30')) continue; const s = document.createElement('span'); s.className = 'p30'; const esc = x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;'); let at = 0, h = '', m; RX.lastIndex = 0; while ((m = RX.exec(t.data))) { h += esc(t.data.slice(at, m.index)) + '<span class="pr30">' + UI.curIcon(KIND(m[2])) + esc(m[0]) + '</span>'; at = m.index + m[0].length; } s.innerHTML = h + esc(t.data.slice(at)); t.replaceWith(s); }
  };
  UI.price30 = (el, sel) => { for (const e of el.querySelectorAll(sel || '.btn,.grant,.twinres em')) mark(e); };
  const arr = UI.arr26; UI.arr26 = (scr, f) => { if (arr) arr(scr, f); UI.price30(f); };
})(window.LL);

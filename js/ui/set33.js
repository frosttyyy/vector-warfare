// VECTOR WARFARE v3.0.0 — Settings as a control desk. The bar under the top bar (title, tabs, choice inside the tab) keeps its size and place on every tab;
// the panels below carry the look of the top bar, stand in two columns that end on one line, and are the only part that is ever scaled. AGENTS.md §36.
(function (LL) {
  const UI = LL.UI; if (typeof document === 'undefined' || !document.getElementById('screens') || !document.getElementById('screens').querySelectorAll) return;
  const q = (s, e) => e.querySelector(s), qa = (s, e) => [...e.querySelectorAll(s)], rc = e => e.getBoundingClientRect(), mk = c => { const e = document.createElement('div'); e.className = c; return e; };

  const arr = UI.arr26;
  UI.arr26 = (scr, f) => {
    arr(scr, f); if (!f.matches('.set3')) return;
    const bar = q('.atabs', f), sub = q('.sub253', f); f.classList.add('set33'); if (sub) bar.append(sub);
    const box = q('.spanels', f), l = [...box.children], a = mk('scol33'), b = mk('scol33'); l.forEach((p, i) => { p.dataset.o = i; }); box.replaceChildren(a, b); b.append(...l); if (l.length < 2) { a.remove(); }
  };
  // one size for every tab where it fits, smaller only for a tab that needs it
  const SIZE = [1.2, 1.16, 1.12, 1.08, 1.04, 1, 0.96, 0.92, 0.88, 0.84, 0.8, 0.76, 0.72];
  UI.fit33 = (scr, f, z, foot) => {
    const box = q('.spanels', f), cols = qa('.scol33', box), l = qa('.scol33>*', box).sort((x, y) => x.dataset.o - y.dataset.o), back = q(':scope>.row:last-child', f), low = foot - (back && !back.classList.contains('off253') ? rc(back).height + 16 * z : 0);
    if (scr.classList.contains('docked')) f.style.minHeight = ''; else f.style.minHeight = (foot - rc(f).top) / z + 'px';
    for (const u of SIZE) {
      box.style.zoom = u; box.classList.add('raw33');
      if (cols.length > 1) { // the split that keeps both columns shortest; the first panel stays top left
        const h = l.map(p => rc(p).height), sum = h.reduce((x, y) => x + y, 0); let best = 1, d = 1e9; for (let m = 1; m < (1 << l.length) - 1; m += 2) { const s = h.reduce((x, y, i) => x + (m >> i & 1 ? y : 0), 0), t = Math.max(s, sum - s); if (t < d - 1) { d = t; best = m; } } l.forEach((p, i) => cols[best >> i & 1 ? 0 : 1].append(p));
      }
      box.classList.remove('raw33'); if (rc(box).bottom <= low + 1 && box.scrollWidth <= box.clientWidth + 2) break;
    }
  };
})(window.LL);

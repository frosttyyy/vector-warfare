// VECTOR WARFARE v2.6.0 — Blackout: menu arrangement on top of ui253.js. AGENTS.md §32.
// Screens still render with plain innerHTML; UI.arr26(scr, f) runs once per render, right after arrange(), before pages and squeeze.
(function (LL) {
  const UI = LL.UI, A = UI.A;
  if (typeof document === 'undefined' || !document.getElementById('screens') || !document.getElementById('screens').querySelectorAll) return;
  const q = (s, e) => e.querySelector(s), qa = (s, e) => [...e.querySelectorAll(s)], play = n => LL.Audio.play(n);
  const mk = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };

  // ---------------- three tabs at most: related tabs share one, with a second row for the choice inside it ----------------
  const LAST = UI.last26 = {};
  function group(key, bar, sel, defs) {
    const all = qa(sel, bar), by = id => all.find(b => b.dataset.id === id); if (!all.length) return;
    const seen = new Set(defs.flatMap(d => d[1])); for (const b of all) if (!seen.has(b.dataset.id)) defs.push([b.textContent, [b.dataset.id]]); // a tab added later still shows
    let sub = null; const at = mk('i', ''); all[0].before(at);
    for (const [name, ids] of defs) {
      const m = ids.map(by).filter(Boolean); if (!m.length) continue; const cur = m.find(b => b.classList.contains('on')); if (cur) LAST[key + name] = cur.dataset.id;
      const go = by(LAST[key + name]) || m[0], t = go.cloneNode(false); t.classList.toggle('on', !!cur); t.textContent = name; if (m.some(b => q('.adot', b))) t.append(mk('i', 'adot')); at.before(t);
      if (cur && m.length > 1) { sub = mk('div', 'sub253 sub26'); for (const b of m) { b.classList.remove('atab'); b.setAttribute('role', 'tab'); sub.append(b); } } else for (const b of m) b.remove();
    }
    at.remove(); if (sub) { let h = bar; while (h.parentElement && !h.parentElement.classList.contains('frame')) h = h.parentElement; h.after(sub); }
  }

  // ---------------- Deploy ----------------
  const DC = { medium: 1, hard: 2, extreme: 3, cataclysm: 4, extinction: 5 };
  const TRI = n => '<span class="tri26">' + '<svg viewBox="0 0 12 10"><path d="M6 0l6 10H0z"/></svg>'.repeat(n) + '</span>';
  A.week26 = () => { if (!UI.wk26) { UI.wk26 = true; play('modeswitch'); UI.showMenu(); } };
  if (A.setMode) { const f = A.setMode; A.setMode = el => { UI.wk26 = false; return f(el); }; }
  function deploy(f) {
    const main = q('.dmain', f), side = q('.dside', f), pow = q('.dhead .dpow', f); if (!main || !side) return;
    qa('.ddiff', main).forEach((c, i) => { const h = q('.ddh', c); if (h) h.append(mk('i', 'trw26', TRI(DC[c.dataset.id] || i + 1))); });
    const cards = qa('.dcard', side), load = cards.find(c => q('.dprim', c));
    if (load) { const h = mk('div', 'ldh26', '<label class="cap">Loadout</label>'); if (pow) { h.append(pow); const l = q('label', pow); if (l) l.remove(); } load.prepend(h); }
    const go = q('.launch', side); if (go) go.classList.toggle('long26', go.firstChild.textContent.trim().length > 11);
    for (const c of qa('.ddiff .ddk', main)) { const p = c.closest('.ddiff'), t = qa('span', c).slice(0, -1).map(x => x.textContent.trim()).join(', '); if (t) p.title += ' Hostiles: ' + t.replace('Dmg', 'damage ') + '.'; }
    const tb = q('.terms25', main); if (tb && side) { qa('.tb25', tb).forEach(b => { const s = q('.tbt25 small', b), l = q('.tbl25', b); b.title = (s ? s.textContent : '') + (l && l.textContent ? '. ' + qa('.tc25', l).map(x => x.textContent.trim()).join(', ') : ''); const n = qa('.tc25', b).length; q('.tbt25 b', b).textContent += n ? ' (' + n + ')' : ''; }); const goal = q('.goal21', side); (load || side.lastElementChild).after(tb); if (goal) tb.after(goal); }
    const ph = q('.dpanel .dph', main), pn = ph && q('b', ph); if (pn && /portal/i.test(pn.textContent)) pn.textContent = 'Insertion wave';
    const wk = q('.wk24', main), wc = q('.wk254', main), modes = q('.dmodes', main);
    if (wk && wc) {
      wc.dataset.act = 'week26'; delete wc.dataset.id; const on = !!UI.wk26; f.classList.toggle('wkon26', on);
      if (on) {
        for (const m of modes.children) m.classList.toggle('on', m === wc);
        const go = q('[data-act="wkGo"]', wk), la = q('.launch', side); if (go && la) { la.dataset.act = 'wkGo'; la.innerHTML = 'Launch Run<small>Weekly Operation</small>'; go.remove(); }
      }
    }
  }

  // ---------------- one pass per render ----------------
  UI.arr26 = (scr, f) => {
    const is = c => f.classList.contains(c), bar = q('.atabs', f);
    if (is('dep3')) deploy(f);
    else if (is('rec21') && bar) group('rec', bar, '.atab', [['Contracts', ['contracts']], ['Milestones', ['miles']], ['History', ['runs', 'marked', 'weekly']]]);
    else if (is('codex3') && bar) group('cdx', bar, '.atab', [['Arsenal', ['weapons', 'tier', 'tech', 'gear', 'build']], ['Field', ['hostiles', 'orders25', 'field22']], ['Reference', ['mech', 'status20']]]);
    else if (is('set3') && bar) group('set', bar, '.atab', [['Gameplay', ['play', 'drafts', 'salvage']], ['Display and audio', ['display', 'audio']], ['Controls and data', ['controls', 'data']]]);
    if (is('sk7') && q('.skseg20', f)) group('sk', q('.skseg20', f), 'button', [['Crossfire', ['atlas']], ['Foundry', ['foundry']], ['Ranks and cores', ['command', 'cores']]]);
    const h2 = q('h2', f); if (h2 && scr.classList.contains('docked')) { const T = { 'Service Record': 'Record', 'Foundry Skill Tree': 'Skills', 'Supply Crates': 'Crates' }; if (T[h2.textContent]) h2.textContent = T[h2.textContent]; }
  };
})(window.LL);

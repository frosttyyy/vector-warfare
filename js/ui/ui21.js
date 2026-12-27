// VECTOR WARFARE v2.3.0 — UI: class ability chip (Q), ability text on class cards, Marked Commanders in the Record tab and on the
// Results screen. Loads after ui20.js; reads LL.Q23.
(function (LL) {
  const UI = LL.UI, G = LL.G, Q = LL.Q23, U = LL.U, I = LL.Icons, S = () => LL.Save.data, $ = id => document.getElementById(id), esc = U.esc;

  // ability icons, one per class (24 px box, currentColor)
  const P = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>', F = d => '<path d="' + d + '" fill="currentColor"/>';
  const ART = {
    baseline: F('M6 11h12v9H6z') + P('M16 11l3-8M12 13.2v4.6M9.7 15.5h4.6', 1.6) + P('M3 7a12 12 0 0 1 9-4', 1.4),
    deadeye: P('M3 6h18M3 18h18') + F('M4 11h12l4 1-4 1H4z') + P('M8 6v3M13 6v3M8 18v-3M13 18v-3', 1.4),
    vulcan: F('M3 9h7v6H3z') + P('M12 12h9M12 9l8-4M12 15l8 4', 2) + P('M5 6v-2M8 6v-3', 1.5),
    bulwark: F('M9 3h6v18H9z') + P('M5 6v12M2 9v6', 1.6) + P('M18 8l3-2M18 12h3.5M18 16l3 2', 1.5),
    spectre: P('M12 3a9 9 0 1 0 9 9', 1.8) + F('M12 7l1.6 3.6L17 12l-3.4 1.4L12 17l-1.6-3.6L7 12l3.4-1.4z') + P('M17 4l1 2M20 7l1.5.6', 1.5),
    sapper: '<circle cx="4.5" cy="17" r="2.4" fill="currentColor"/><circle cx="12" cy="17" r="2.4" fill="currentColor"/><circle cx="19.5" cy="17" r="2.4" fill="currentColor"/>' + P('M4.5 11V8M12 11V5M19.5 11V8M1.5 11l1.2 1M22.5 11l-1.2 1', 1.6)
  };
  UI.abilIcon = id => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (ART[id] || ART.baseline) + '</svg>';

  // ---------------- HUD chip: sits left of the 1–4 skill bar and stays centred with it ----------------
  let sig = '', pc = -1;
  const chip = () => { let el = $('q23'); if (!el || !el.dataset || !el.dataset.on) { const b = $('skillbar'); if (b && b.insertAdjacentHTML) b.insertAdjacentHTML('beforebegin', '<div id="q23" data-on="1" class="sk hidden"></div>'); el = $('q23'); } return el; };
  const baseHUD = UI.updateHUD;
  UI.updateHUD = () => {
    baseHUD(); const el = chip(), R = G.q23, k = Q.key && Q.key(), on = !!(R && k && G.state !== 'menu' && G.state !== 'results'), n = LL.Skills.slots.length, key = UI.keyName ? UI.keyName('ability') : 'Q', s = on + '|' + k + '|' + n + '|' + key; if (!el || !el.classList) return;
    if (s !== sig) {
      sig = s; pc = -1; el.classList.toggle('hidden', !on); const bar = $('skillbar'); if (bar) bar.classList.toggle('withq', on && n > 0); el.style.setProperty('--n', n);
      if (on) { const A = Q.ABIL[k]; el.style.color = G.op.color; el.innerHTML = '<b>' + esc(key) + '</b>' + UI.abilIcon(k) + '<i></i><em></em><span>' + esc(A.name) + '</span>'; }
    }
    if (!on) return; const A = Q.ABIL[k], p = Math.ceil(R.cd * 10) + (R.on > 0 ? 1e4 : 0); if (p === pc) return; pc = p;
    el.style.setProperty('--cd', (R.cd / A.cd * 100).toFixed(1) + '%'); el.classList.toggle('ready', R.cd <= 0); el.classList.toggle('live', R.on > 0); const em = el.querySelector('em'); if (em) em.textContent = R.cd > 0 ? Math.ceil(R.cd) : '';
  };

  // ability panel for the class cards (Deploy and Codex)
  UI.abilHTML = o => { const A = Q.ABIL[o.id]; return A ? '<div class="perk tac ab23" style="border-left-color:' + o.color + '"><span class="ptier">' + esc(UI.keyName ? UI.keyName('ability') : 'Q') + '</span><b>' + esc(A.name) + '</b><em class="num">' + A.cd + ' s</em><small>' + esc(A.txt) + '</small></div>' : ''; };

  // ---------------- Record: Marked Commanders ----------------
  const MODE = { sector: 'Sector Ops, wave ', swarm: 'Swarm Mode, wave ', dungeon: 'Dungeon, depth ' };
  const pay = m => { const p = Q.bounty(m); return UI.payHTML ? UI.payHTML({ scrap: Math.round(p.scrap), keys: p.keys, designs: p.designs, solar: p.solar, voidc: p.voidc }) : ''; };
  const row = m => { const X = Q.EXTRA[m.x], c = (LL.BOSSES.find(b => b.id === m.b) || { color: '#e8483a' }).color;
    return '<div class="mk23" style="--bc:' + c + '"><span class="mki23">' + UI.glyph('boss') + '</span><div><b>' + esc(m.n) + '</b><small>' + esc(Q.bossName(m.b)) + '</small></div><div><small>First beat you</small><b>' + MODE[m.md] + m.w + '</b></div><div><small>Wins · Hull</small><b class="num">' + m.k + ' · +' + (10 + 10 * m.k) + '%</b></div><div class="mkx23"><small>Extra attack</small><b>' + esc(X.name) + '</b><small>' + esc(X.txt) + '</small></div>' + pay(m) + '</div>'; };
  if (UI.recPages) {
    UI.recPages.marked = () => { const d = Q.d(); return '<p class="note">A commander that destroys you takes a callsign and one extra attack. It can return in any later Sector Ops, Swarm or Dungeon run, and it pays a bounty when it falls. At most ' + Q.MAX + ' are kept. ' + (d.won ? 'You have collected ' + d.won + (d.won === 1 ? ' bounty.' : ' bounties.') : '') + '</p>' + (d.m.length ? '<div class="mks23">' + d.m.slice().reverse().map(row).join('') + '</div>' : '<p class="empty23">No commander holds a win over you.</p>'); };
    UI.recTabs.push(['marked', 'Marked Commanders']);
  }

  // ---------------- Results: who took a mark, or which bounty was paid ----------------
  const baseRes = UI.showResults;
  UI.showResults = (...a) => {
    const out = baseRes(...a), R = G.q23, scr = $('screens'), fr = scr && scr.querySelector && scr.querySelector('.res3'), head = fr && fr.querySelector && fr.querySelector('.mhead'); if (!R || !head || !head.insertAdjacentHTML) return out;
    const m = R.took; let h = '';
    if (R.paid) h += '<div class="mkr23 won"><b>' + esc(R.paid.n) + ' is down</b><span>Bounty paid</span>' + (UI.payHTML ? UI.payHTML(R.paid.p) : '') + '</div>';
    if (m) h += '<div class="mkr23"><b>' + esc(m.n) + '</b><span>' + (m.k > 1 ? 'The ' + esc(Q.bossName(m.b)) + ' has now beaten you ' + m.k + ' times. Its bounty has grown.' : 'The ' + esc(Q.bossName(m.b)) + ' has taken a mark from this fight. It will come back with ' + esc(Q.EXTRA[m.x].name.toLowerCase()) + '.') + '</span></div>';
    if (h) head.insertAdjacentHTML('afterend', h); return out;
  };

  // ---------------- Codex: section at the end of Battlefield ----------------
  const CP = UI.codexPages, cx = UI.cx; if (!CP || !cx || !CP.field22) return; const basePage = CP.field22;
  CP.field22 = () => basePage() + cx.sec('Marked Commanders', 'A commander that destroys you comes back in a later run with one of these attacks on top of its own. It gains 10% Hull, plus 10% for every win.') + '<div class="cgrid sm">' +
    Object.values(Q.EXTRA).map(x => '<div class="ccard sm" style="--bc:#e8483a"><div class="cch"><span class="ccic" style="color:#e8483a">' + UI.glyph('boss') + '</span><div><b>' + esc(x.name) + '</b><small class="cls">Extra attack</small></div></div><p>' + esc(x.txt) + '</p></div>').join('') + '</div>';
})(window.LL);

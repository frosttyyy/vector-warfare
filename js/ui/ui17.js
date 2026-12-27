// VECTOR WARFARE v2.0.6 — UI: death recap and damage report on the Results screen. Loads after ui16.js; reads LL.R206.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, R = LL.R206, esc = U.esc, fmt = n => U.fmt(Math.round(n));
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  const HINT = {
    contact: 'Most of it was body contact. More move speed, a faster dash recharge, or weapons that push and slow hostiles keep the crowd off you.',
    floor: 'Most of it was marked on the floor before it landed. Dash charges and move speed get you out of the marker in time.',
    shot: 'Most of it came from shots in flight. Dodge chance and a shield absorb what you cannot sidestep.',
    mixed: 'It came from several directions at once. A shield or a faster dash recharge buys time to break away.'
  };
  function needText(n) {
    if (!n) return '';
    if (n.capped) return 'Most hits were sized as a share of your Max Hull, so more Hull would not have saved you. Taking fewer hits would.';
    const dr = n.from + n.dr <= 90 ? ', or about ' + n.dr + ' more points of Damage reduction (you had ' + n.from + '%)' : '';
    return 'Living through the last hit needed ' + fmt(n.hull) + ' more Hull or shield' + dr + '.';
  }
  UI.recapHTML = c => {
    if (c.cause === 'clock') return '<section class="rcp17"><div class="rcph"><label class="cap">Cause of death</label><b>Raid clock expired</b><small>The clock kills you at zero, whatever Hull you have left. This boss needed more damage per second.</small></div></section>';
    if (c.cause === 'abandon') return '<section class="rcp17"><div class="rcph"><label class="cap">Cause of death</label><b>Run abandoned</b><small>You ended the run from the pause menu. It counts as a death.</small></div></section>';
    const l = c.last, K = R.KIND, dealt = l.hull + l.shield + l.over, top = c.rows[0].d;
    const rows = c.rows.slice(0, 5).map((r, i) => '<div class="dmr' + (i ? '' : ' top') + '" style="--w:' + (r.d / top * 100).toFixed(1) + '%"><span class="dmn"><b>' + esc(r.w || K[r.k].name) + '</b><small class="num">' + (r.w ? K[r.k].name + ' · ' : '') + r.n + (r.n === 1 ? ' hit' : ' hits') + '</small></span><b class="num dmv">' + fmt(r.d) + '<small>' + Math.round(r.d / Math.max(1, c.total) * 100) + '%</small></b><i class="dmb"></i></div>').join('');
    const more = c.rows.length - 5;
    return '<section class="rcp17"><div class="rcph"><label class="cap">Killed by</label><b>' + esc(l.w || K[l.k].name) + '</b>' +
      '<small>' + (l.w ? K[l.k].name + ' · ' : '') + '<span class="num">' + fmt(dealt) + '</span> damage with <span class="num">' + fmt(l.hull0 + l.shield) + '</span> Hull and shield left' + (l.corr ? ' · Corroded (+20% damage taken)' : '') + '</small>' +
      '<p><b>What would have helped</b>' + esc(HINT[c.hint]) + ' ' + esc(needText(c.need)) + '</p></div>' +
      '<div class="rcpl"><label class="cap">Last ' + R.WINDOW + ' seconds · ' + fmt(c.total) + ' damage taken</label><div class="dmrep">' + rows + '</div>' + (more > 0 ? '<small class="note">+' + more + ' smaller source' + (more > 1 ? 's' : '') + '</small>' : '') + '</div></section>';
  };

  // DPS over the run. Late-run damage can be thousands of times the start, so the scale turns logarithmic when it has to.
  UI.dpsCurveHTML = pts => {
    if (!pts || pts.length < 4) return '';
    const W = 600, H = 96, max = Math.max(...pts); if (!(max > 0)) return '';
    const pos = pts.filter(p => p > 0).sort((a, b) => a - b), mid = pos[pos.length >> 1], log = max / mid > 20, lo = Math.max(1, pos[0]);
    const y = v => { const k = log ? (v <= lo ? 0 : Math.log(v / lo) / Math.max(1e-9, Math.log(max / lo))) : v / max; return H - 4 - k * (H - 10); };
    const xy = pts.map((v, i) => (i / (pts.length - 1) * W).toFixed(1) + ',' + y(v).toFixed(1));
    const pi = pts.indexOf(max), at = pi / (pts.length - 1), T = G.time || 0;
    return '<figure class="crv17"><figcaption><label class="cap">DPS over time</label><span class="num">Peak <b>' + fmt(max) + '</b> at ' + clock(at * T) + '</span></figcaption>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Damage per second over the run, peak ' + fmt(max) + ' at ' + clock(at * T) + '"><polygon points="0,' + H + ' ' + xy.join(' ') + ' ' + W + ',' + H + '"/><polyline points="' + xy.join(' ') + '"/><line x1="' + (at * W).toFixed(1) + '" x2="' + (at * W).toFixed(1) + '" y1="0" y2="' + H + '"/></svg>' +
      '<div class="crvx num"><span>0:00</span>' + (log ? '<span>Logarithmic scale</span>' : '') + '<span>' + clock(T) + '</span></div></figure>';
  };

  const baseRes = UI.showResults;
  UI.showResults = (...a) => {
    const out = baseRes(...a), r = a[0] || {}, scr = document.getElementById('screens'), fr = scr && scr.querySelector && scr.querySelector('.res3');
    if (!fr || !fr.insertAdjacentHTML) return out;
    const head = fr.querySelector('.mhead'), btns = fr.querySelector(':scope > .row:last-child');
    if (r.kind !== 'extract' && head) head.insertAdjacentHTML('afterend', UI.recapHTML(R.recap()));
    if (btns && UI.dmgTotal() > 0) btns.insertAdjacentHTML('beforebegin', '<label class="cap">Damage Report</label>' + UI.dpsCurveHTML(R.curve()) + UI.dmgReportHTML());
    return out;
  };
})(window.LL);

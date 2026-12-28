// VECTOR WARFARE v2.6.0 — in-match HUD in fixed zones (Blackout). Loads after ui26.js, so every older HUD part already exists.
// The parts keep their ids and their writers; this file only moves them into the zones, and adds the three new readouts:
// Overdrive (#od26), kill chain (#kc26) and the numbered objective rows (#ob26). Styles: css/hud26.css.
//   top left Hull · top middle commander · top right run numbers and objectives · bottom left weapons · bottom middle ability,
//   skills and Overdrive · bottom right kill chain
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, C = LL.C26, esc = U.esc, fmt = U.fmt, $ = id => document.getElementById(id);
  const CRACK = ['M292 0l-9 12 8 7-10 13', 'M262 32l5-13-9-8 6-11', 'M232 0l7 11-10 6 5 15', 'M196 32l-6-12 9-7-3-13', 'M158 0l6 10-9 8 8 14', 'M118 32l7-14-10-6 5-12', 'M78 0l-7 12 11 6-6 14', 'M40 32l4-11-9-9 7-12'];
  const last = {};
  const txt = (id, v) => { if (last[id] === v) return; const el = $(id); if (!el) return; last[id] = v; el.textContent = v; };
  const cls = (el, k, on) => { const key = (el && el.id) + '.' + k; if (!el || !el.classList || last[key] === on) return; last[key] = on; el.classList.toggle(k, on); };
  let built = false;

  function build() {
    const hud = $('hud'), tl = $('hud-tl'), tr = $('hud-tr'), hp = tl && tl.querySelector && tl.querySelector('.hpwrap');
    if (!hud || !hud.insertAdjacentHTML || !hp || !hp.insertAdjacentHTML || !$('hp-sub') || !$('hud-buffs') || !$('q23')) return;
    built = true; hud.classList.add('b26');
    // ---- top left
    const head = $('hud-hphead'); head.insertAdjacentHTML('beforeend', '<span id="hud-lv26"></span><span id="hud-sh26"></span>');
    hp.insertAdjacentHTML('beforeend', '<svg class="hpcr" viewBox="0 0 320 32" preserveAspectRatio="none" aria-hidden="true">' + CRACK.map(d => '<path d="' + d + '"/>').join('') + '</svg>');
    hp.appendChild($('hud-hpnum'));
    hp.insertAdjacentHTML('afterend', '<div class="shw26"></div>'); tl.querySelector('.shw26').appendChild($('sh-fill'));
    const box = document.createElement('div'); box.id = 'hp26'; tl.insertBefore(box, tl.firstChild); for (const e of [head, hp, tl.querySelector('.shw26'), $('hp-sub')]) box.appendChild(e);
    for (const id of ['hud-dg', 'hud-deb']) $('hud-buffs').insertAdjacentElement('afterend', $(id));
    // ---- top right: run numbers on one line, everything you can press or that rarely changes on the second
    tr.insertAdjacentHTML('beforeend', '<div class="tr26a"></div><div class="tr26b"></div>');
    const a = tr.querySelector('.tr26a'), b = tr.querySelector('.tr26b'), cell = id => { const e = $(id); return e && (e.classList.contains('stat') ? e : e.closest('.stat')); };
    for (const id of ['hud-wave', 'hud-kills', 'hud-dps', 'hud-scrap', 'hud-gear']) { const e = cell(id); if (e) a.appendChild(e); }
    for (const id of ['hud-power', 'hud-mult', 'hud-speed', 'hud-auto']) { const e = cell(id); if (e) b.appendChild(e); }
    hud.insertAdjacentHTML('beforeend', '<div id="ob26" role="status"></div><div id="hud-bl"></div><div id="hud-bm"></div>' +
      '<div id="kc26" class="none"><b id="kc-n"></b><span id="kc-t"></span><div class="kcp">' + C.STAGES.map(s => '<i style="--c:' + s.color + '"><em></em></i>').join('') + '</div><i class="kct"></i></div>');
    // ---- bottom left
    for (const id of ['hud-syn', 'hud-passives', 'hud-weapons']) $('hud-bl').appendChild($(id));
    // ---- bottom middle
    const bm = $('hud-bm'); bm.appendChild($('q23')); bm.appendChild($('skillbar'));
    bm.insertAdjacentHTML('beforeend', '<button id="od26" data-act="overdrive26" tabindex="-1"><span id="od-l">Overdrive</span><b id="od-v"></b><i class="odb"><i></i></i></button>');
  }
  if (UI.A) UI.A.overdrive26 = () => C.use();

  // ---------------- objective rows: the same numbers as the markers on the field (js/render/draw26.js reads UI.objs26) ----------------
  // [{ n, name, how, left (s), p (0 to 1), x, y, col, hurt }]
  const metres = d => Math.max(1, Math.round(d / 20)) + ' m';
  UI.objs26 = () => {
    const R = G.f22, P = G.player, F = LL.F22; if (!R || !P || G.state === 'menu') return [];
    const o = R.obj, out = [];
    if (o) {
      const O = F.OBJ[o.k], t = UI.objText() || [O.name, O.how, o.t, o.p], T = O.time || 60;
      out.push({ n: 1, name: O.name, how: t[1].replace(/ · \d+ m$/, ''), left: Math.max(0, o.t), p: o.in || o.p > 0 ? o.p : 0, time: U.clamp(o.t / T, 0, 1), x: o.e ? o.e.x : o.x, y: o.e ? o.e.y : o.y, hurt: !!o.hurt, k: o.k });
    }
    if (!o) R.cans.forEach((k, i) => out.push({ n: i + 1, name: F.REWARDS[k.k].name, how: F.REWARDS[k.k].txt(), left: Math.max(0, R.canT), p: 0, time: U.clamp(R.canT / 14, 0, 1), x: k.x, y: k.y, can: true }));
    return out;
  };
  let obSig = '', n = 0;
  function objectives() {
    const l = UI.objs26(), P = G.player, el = $('ob26'); if (!el) return;
    const s = l.map(o => o.n + o.name + o.how + Math.ceil(o.left) + o.hurt + Math.round((o.p || o.time) * 50) + metres(Math.hypot(o.x - P.x, o.y - P.y))).join('|'); if (s === obSig) return;
    obSig = s; el.innerHTML = l.map(o => '<div class="or26' + (o.hurt ? ' hurt' : '') + (o.left <= 10 ? ' low' : '') + '"><i class="on26">' + o.n + '</i><b>' + esc(o.name) + '</b><em class="num">' + Math.ceil(o.left) + ' s</em><span>' + esc(o.how) + ' · ' + metres(Math.hypot(o.x - P.x, o.y - P.y)) + '</span><u><i style="width:' + Math.round((o.p || (o.can ? o.time : 0)) * 100) + '%"></i></u></div>').join('');
  }

  const base = UI.updateHUD;
  UI.updateHUD = () => {
    base(); if (G.state === 'menu' || !G.player || !G.stats) return; if (!built) { build(); if (!built) return; }
    const P = G.player, R = G.c26; if (!R) return;
    // Hull: cracks spread from the empty end; a crimson flash when you lose Hull
    const k = U.clamp(P.hp / Math.max(1, P.maxHp), 0, 1), cr = Math.min(8, Math.floor((1 - k) * 9)), box = $('hp26');
    if (last.cr !== cr) { last.cr = cr; box.querySelectorAll('.hpcr path').forEach((p, i) => p.classList.toggle('on', i < cr)); }
    if (last.hull !== undefined && P.hp < last.hull - P.maxHp * 0.004 && box.animate) { if (!last.fl || performance.now() - last.fl > 160) { last.fl = performance.now(); box.animate([{ backgroundColor: '#e8404f88' }, { backgroundColor: '#e8404f00' }], 120); } }
    last.hull = P.hp;
    // kill chain
    const kc = $('kc26'); cls(kc, 'none', R.n < 2); txt('kc-n', '×' + (R.n < 1e4 ? R.n : fmt(R.n)));
    if (last.stage !== R.stage) { last.stage = R.stage; kc.dataset.s = R.stage; }
    const kcs = kc.style; const kk = R.kick.toFixed(2); if (last.kk !== kk) { last.kk = kk; kcs.setProperty('--k', kk); } const kt = Math.round(R.t / C.WINDOW * 40) / 40; if (last.kt !== kt) { last.kt = kt; kcs.setProperty('--t', kt); }
    // Overdrive
    const od = $('od26'), burst = R.on > 0, ready = !burst && R.od >= 1, f = burst ? R.on / C.OD.time : R.od, key = UI.keyName ? UI.keyName('overdrive') : 'E';
    cls(od, 'ready', ready); cls(od, 'burst', burst); txt('od-v', burst ? '+' + Math.round((G.odMul() - 1) * 100) + '% fire rate' : ready ? 'Ready. Press ' + key : Math.floor(R.od * 100) + '%');
    const fw = Math.round(f * 200) / 2 + '%'; if (last.fw !== fw) { last.fw = fw; od.querySelector('.odb i').style.width = fw; }
    if (n++ % 6) return;
    const next = C.next(R.n), own = C.STAGES.map(s => G.syn.has(s.id)), sig = own.join() + R.stage;
    txt('kc-t', next ? 'Kill chain. Next ×' + next : 'Kill chain. Best ×' + (R.best < 1e4 ? R.best : fmt(R.best)));
    if (last.pips !== sig) { last.pips = sig; kc.querySelectorAll('.kcp>i').forEach((e, i) => { e.classList.toggle('on', R.stage > i); e.classList.toggle('own', own[i]); e.title = '×' + C.STAGES[i].at + (own[i] ? ': ' + LL.SYNERGIES[C.STAGES[i].id].desc.split(': ')[1] : ': no upgrade yet'); }); }
    txt('hud-oplbl', G.op ? G.op.name.charAt(0) + G.op.name.slice(1).toLowerCase() : ''); txt('hud-lv26', 'Level ' + P.lvl); txt('hud-sh26', P.shield > 0.5 ? 'Shield +' + fmt(P.shield) : ''); txt('hud-hpnum', fmt(Math.max(0, P.hp)) + ' / ' + fmt(P.maxHp));
    const nw = G.weapons.length; if (last.nw !== nw) { last.nw = nw; $('hud-weapons').dataset.n = nw > 3 ? 'many' : 'few'; }
    objectives();
  };
  UI.hud26reset = () => { for (const k in last) if (k !== 'nw') delete last[k]; obSig = ''; };
  const baseNew = G.newRun; G.newRun = (...a) => { UI.hud26reset(); return baseNew(...a); };
})(window.LL);

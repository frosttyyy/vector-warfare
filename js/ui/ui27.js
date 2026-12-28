// VECTOR WARFARE v2.6.2 — weapon mode panel of the VX-12 Escapement: mode, Temporal Energy and the switch key. Loads last.
// It sits on the left, above the weapon slots, and exists only while the weapon is carried. Styles: css/hud26.css (#tm27).
(function (LL) {
  const UI = LL.UI, G = LL.G, T = LL.T27, U = LL.U, TAU = Math.PI * 2, $ = id => document.getElementById(id);
  let last = {}, f = 0;
  const txt = (id, v) => { if (last[id] === v) return; last[id] = v; $(id).textContent = v; };
  if (UI.A) UI.A.mode27 = () => T.use();
  function build() {
    const bl = $('hud-bl'); if (!bl || !bl.insertAdjacentHTML) return false; if ($('tm27')) return true;
    bl.insertAdjacentHTML('afterbegin', '<button id="tm27" data-act="mode27" tabindex="-1"><canvas id="tm-c" width="144" height="144" aria-hidden="true"></canvas><span id="tm-r"></span><b id="tm-n"></b><span id="tm-t"></span><kbd id="tm-k"></kbd><i class="tmb"><i></i></i></button>'); return !!$('tm27');
  }
  // a pocket watch: the rim fills with Temporal Energy, the hands show the mode (closed on twelve, or spread out)
  function watch(R) {
    const el = $('tm-c'), c = el && el.getContext && el.getContext('2d'); if (!c) return; const e = R.e, full = e >= 1, t = performance.now() / 1000, still = LL.Save.data.settings.motion === false;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 144, 144); c.translate(72, 72); c.lineCap = 'butt';
    c.strokeStyle = '#2b2415'; c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.stroke();
    c.strokeStyle = full ? '#fff0b0' : '#ffd84a'; c.beginPath(); c.arc(0, 0, 60, -Math.PI / 2, -Math.PI / 2 + TAU * e); c.stroke();
    c.fillStyle = '#c8a24a'; for (let i = 0; i < 12; i++) { c.save(); c.rotate(i / 12 * TAU); c.fillRect(-(i % 3 ? 1.5 : 3), -48, i % 3 ? 3 : 6, i % 3 ? 7 : 13); c.restore(); }
    const hand = (a, L, w, col) => { c.save(); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(-w, 6); c.lineTo(-w * 0.7, -L * 0.7); c.lineTo(0, -L); c.lineTo(w * 0.7, -L * 0.7); c.lineTo(w, 6); c.closePath(); c.fill(); c.restore(); }, run = still ? 0 : t;
    if (R.m) { hand(-0.9, 26, 5, '#e0a63a'); hand(0.75, 36, 4, '#ffe08a'); hand(Math.floor(run * 6) / 6 * TAU / 2, 44, 1.6, '#ff6a5a'); } else { hand(0.06, 26, 5, '#e0a63a'); hand(-0.06 + Math.sin(run * 2) * 0.03, 40, 4, '#ffe08a'); }
    c.fillStyle = '#fff6d0'; c.fillRect(-3, -3, 6, 6);
  }
  const base = UI.updateHUD;
  UI.updateHUD = () => {
    base(); const R = G.t27; if (G.state === 'menu' || !R || !G.player) return; const has = !!T.weapon();
    if (!has && !last.built) return; if (!last.built) { if (!build()) return; last.built = 1; }
    const el = $('tm27'); if (last.has !== has) { last.has = has; el.classList.toggle('hidden', !has); if (UI.hint) UI.hint(); } if (!has) return;
    const M = T.MODES[R.m], N = T.MODES[R.m ^ 1], full = R.e >= 1, key = UI.keyName ? UI.keyName('mode') : 'C';
    if (last.full !== full) { last.full = full; el.classList.toggle('ready', full); } const flash = R.sw < 0.5; if (last.flash !== flash) { last.flash = flash; el.classList.toggle('sw', flash); }
    txt('tm-r', M.role + ' mode'); txt('tm-n', M.name); txt('tm-k', key); txt('tm-t', full ? 'Switch to ' + N.name : 'Temporal Energy ' + Math.floor(R.e * 100) + '%');
    const w = Math.round(R.e * 200) / 2 + '%'; if (last.w !== w) { last.w = w; el.querySelector('.tmb i').style.width = w; }
    const tip = M.txt + '. Hostiles are slowed by ' + Math.round(T.slow() * 100) + '%. A full charge switches to ' + N.name + ' and stuns the field.'; if (last.tip !== tip) { last.tip = tip; el.title = tip; }
    if (f++ % 3 === 0) watch(R);
  };
  const baseReset = UI.hud26reset; UI.hud26reset = () => { baseReset(); last = { built: last.built }; };
})(window.LL);

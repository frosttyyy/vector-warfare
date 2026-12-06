// LAST LIGHT v0.3 — shared namespace + math helpers
window.LL = window.LL || {};
(function (LL) {
  const U = LL.U = {};
  U.TAU = Math.PI * 2;
  U.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.rand = (a, b) => a + Math.random() * (b - a);
  U.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  U.pick = a => a[Math.floor(Math.random() * a.length)];
  U.dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
  U.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  U.angDiff = (a, b) => { let d = (b - a) % U.TAU; if (d > Math.PI) d -= U.TAU; if (d < -Math.PI) d += U.TAU; return d; };
  U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  U.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // v1.8: compact k / M / B / T so large values (1M+ Power, Scrap, Hull) never widen HUD and card readouts
  U.fmt = n => { n = +n || 0; const a = Math.abs(n); return a >= 1e12 ? (n / 1e12).toFixed(2) + 'T' : a >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : a >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(Math.round(n)); };
  U.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // entries: [[value, weight], ...]
  U.weighted = entries => {
    let t = 0; for (const e of entries) t += e[1];
    let r = Math.random() * t;
    for (const e of entries) { r -= e[1]; if (r <= 0) return e[0]; }
    return entries[entries.length - 1][0];
  };
  U.deepMerge = (base, over) => {
    if (typeof over !== 'object' || over === null || Array.isArray(base)) return over === undefined ? base : over;
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    for (const k of Object.keys(over)) {
      out[k] = (base && typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k])) ? U.deepMerge(base[k], over[k]) : over[k];
    }
    return out;
  };
})(window.LL);

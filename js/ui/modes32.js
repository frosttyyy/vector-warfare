// VECTOR WARFARE v3.0.0 — match strips for Swarm Mode (wave progress, par time) and Boss Rush (the next commanders). Element #md32,
// the same place and look as the objective rows (css/hud26.css .or26). Loads after codex31.js.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, esc = U.esc, $ = id => document.getElementById(id), S32 = LL.SW32 = {};
  // Clean sweep: clear a wave within its par time for half of the wave's Scrap again
  S32.par = n => Math.round(18 + n * 0.16);
  const base = G.updateSwarmMode;
  G.updateSwarmMode = dt => {
    const M = G.sm, was = M.state; base(dt); const N = G.sm;
    if (was === 'dump' && N.state === 'fight') { N.n32 = N.alive; N.ft = 0; N.par = S32.par(N.alive); }
    else if (N === M && was === 'fight') {
      N.ft += dt;
      if (N.state === 'rest' && N.ft <= N.par) { const v = Math.ceil((8 + G.wave * 3) / 2); G.run.scrap += v; G.run.sweeps = (G.run.sweeps || 0) + 1; UI.toast('Clean sweep: +' + v + ' Scrap'); }
    }
  };
  const next = k => { const L = LL.M19.kind(k); if (L === 'raid') return ['crucible', 'Raid boss', '#ff7a3a']; const l = G.sector.bosses || []; return [l.length ? l[(k - 1) % l.length] : 'mini', L === 'apex' ? 'Apex' : 'Commander', L === 'apex' ? '#ffd23f' : '#d8cfb4']; };
  S32.next = next;
  let el = null, sig = '', f = 0;
  const strip = () => {
    if (G.mode === 'swarm' && G.sm && G.wave % 5 !== 0) {
      const M = G.sm, n = M.n32 || 0; if (M.state === 'dump') return ['dump' + Math.ceil(M.t * 2), '<div class="or26 md32 low"><b>Wave ' + G.wave + ' inbound</b><em class="num">' + M.t.toFixed(1) + ' s</em><span>It lands around you, so pick a gap before it does.</span></div>'];
      if (M.state === 'fight') { const left = M.par - M.ft, ok = left > 0; return ['f' + M.alive + Math.ceil(left), '<div class="or26 md32' + (ok && left < 6 ? ' low' : '') + '"><b>' + M.alive + ' of ' + n + ' left</b><em class="num">' + (ok ? 'Clean sweep ' + Math.ceil(left) + ' s' : 'Par time missed') + '</em><u><i style="width:' + Math.round(100 - 100 * M.alive / Math.max(1, n)) + '%"></i></u></div>']; }
      return ['rest', '<div class="or26 md32 done"><b>Wave ' + G.wave + ' cleared</b><em class="num">' + (M.ft <= M.par ? 'Clean sweep' : '') + '</em><span>Loot is on its way to you.</span></div>'];
    }
    if (G.rush) { const b = G.rush.n + (G.boss && !G.boss.dead ? 0 : 0); return ['r' + b, '<div class="md32 rush"><b>Next</b>' + [1, 2, 3].map(i => { const [id, t, c] = next(b + i), B = LL.BOSSES.find(x => x.id === id), nm = B ? B.name.replace(/^.*?"(.+)"$/, '$1') : 'Commander'; return '<div style="--c:' + c + '"><canvas width="96" height="96" data-pic="boss:' + id + '"></canvas><p><i>' + t + ' ' + (b + i) + '</i><span>' + esc(nm.charAt(0) + nm.slice(1).toLowerCase()) + '</span></p></div>'; }).join('') + '</div>']; }
    return ['', ''];
  };
  const hud = UI.updateHUD;
  UI.updateHUD = () => {
    hud(); if (G.state === 'menu' || !G.player || f++ % 6) return;
    if (!el) { const ob = $('ob26'); if (!ob || !ob.insertAdjacentHTML) return; ob.insertAdjacentHTML('beforebegin', '<div id="md32"></div>'); el = $('md32'); if (!el) return; }
    const [s, h] = strip(); if (s === sig) return; sig = s; el.innerHTML = h; el.classList.toggle('rush32', !!G.rush); el.classList.toggle('hidden', !h);
    if (LL.Pic && LL.Pic.draw) el.querySelectorAll('canvas').forEach(c => LL.Pic.draw(c, 0));
  };
  // ---------------- Codex: the hazards of all ten sectors on the Battlefield page, each with a moving picture ----------------
  const CP = UI.codexPages, cx = UI.cx;
  if (CP && cx && CP.field22) {
    const page = CP.field22;
    CP.field22 = () => page() + cx.sec('Sector hazards', 'One event at a time, two on the Hollowline Front. They never block or push you, they hurt hostiles more than you, and their warnings last longer at higher game speeds.') + '<div class="cgrid sm">' +
      LL.SECTORS.map(s => '<div class="ccard sm" style="--bc:#dc942e"><div class="cch"><span class="ccic" style="color:#dc942e">' + UI.glyph('status') + '</span><div><b>' + esc(s.hazardName) + '</b><small class="cls">' + esc(s.name) + '</small></div></div><p>' + esc(s.hazardTxt) + '</p></div>').join('') + '</div>';
  }
  if (LL.Pic && LL.Pic.kinds) LL.Pic.kinds.haz = (c, w, h, k, t, o) => {
    const d = LL.H32.DEF[k], D = LL.D32; if (!d) return; const z = Math.min(w, h) / (k === 'cutter' || k === 'arc' ? 640 : k === 'ladle' ? 420 : 520), T = o && o.still ? d.warn * 0.8 : t % (d.warn + 0.4 + ({ ladle: 2.6, vent: 0.7, arc: 0.45, cutter: 2.2, well: 0.4 }[k] || d.n * d.step)), t0 = G.time;
    c.save(); c.fillStyle = '#131115'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,240,214,.035)'; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) if ((i * 7 + j * 5) % 3) c.fillRect(i * 64 * z * 1.6, j * 64 * z * 1.6, 61 * z * 1.6, 61 * z * 1.6); c.translate(w / 2, h / 2 + (k === 'ladle' ? h * 0.16 : 0)); c.scale(z, z);
    const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)), e = { k, x: 0, y: 0, a: 0.35, v: false, dir: 1, t: T, T: d.warn, done: 0, life: 0, x1: -264, y1: -96, x2: 264, y2: 96 }, after = T - d.warn;
    if (k === 'vent') e.pts = row(3, i => [(i - 1) * 190, 0]); if (k === 'geyser') e.pts = row(d.n, i => [(i - 2.5) * 100, (i % 2 ? 24 : -24)]); if (k === 'barrage') e.pts = row(d.n, i => [(Math.floor(i / 2) - 1.5) * 165 + (i % 2) * 50, i % 2 ? 95 : -95]);
    if (after >= 0) { if (e.pts && k !== 'vent') e.done = Math.min(e.pts.length, Math.floor(after / d.step) + 1); else { const L = { ladle: d.pool, vent: 0.7, arc: 0.45, cutter: d.run, well: 0.4 }[k]; e.done = 1; e.life = L - after; } }
    G.time = t; try { if (!(e.done === 1 && !e.pts && e.life <= 0) && !(k === 'vent' && e.done && e.life <= 0)) { D.kinds[k](c, e, d, Math.min(1, T / d.warn)); if (D.over[k]) D.over[k](c, e, d, Math.min(1, T / d.warn)); } if (e.pts && e.done && k !== 'vent') for (let i = 0; i < e.done; i++) { const u = after - i * d.step; if (u < 0.4) D.kit.glow(c, d.col, e.pts[i][0], e.pts[i][1], d.r * (1 + u * 2), 1 - u / 0.4); } } finally { G.time = t0; c.restore(); }
  };

  const nr = G.newRun; G.newRun = (...a) => { sig = ''; if (el) el.innerHTML = ''; return nr(...a); };
})(window.LL);

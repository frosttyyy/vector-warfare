// VECTOR WARFARE v2.2.0 — UI: objective strip in the HUD, commander nameplate, Codex Battlefield tab. Loads after ui19.js.
(function (LL) {
  const UI = LL.UI, G = LL.G, F = LL.F22, U = LL.U, I = LL.Icons, $ = id => document.getElementById(id), esc = U.esc;

  // ---------------- objective strip ----------------
  // Sits under the top strip. Text changes only when it differs, so the browser lays it out at most a few times per second.
  let shown = '', n = 0, pct = -1;
  const strip = () => { let el = $('obj22'); if (!el || !el.dataset || !el.dataset.on) { const h = $('hud'); if (h && h.insertAdjacentHTML) h.insertAdjacentHTML('beforeend', '<div id="obj22" data-on="1" class="hidden" role="status"><b></b><span></span><em></em><i></i></div>'); el = $('obj22'); } return el; };
  const meters = d => Math.max(1, Math.round(d / 20)) + ' m';
  UI.objText = () => { // [title, what to do now, seconds, progress] or null
    const R = G.f22, P = G.player; if (!R || !P || G.state === 'menu') return null;
    if (R.cans.length) return ['Pick a reward', 'Walk onto one canister', Math.ceil(R.canT), Math.max(0, R.canT / 14)];
    const o = R.obj; if (!o) return null; const O = F.OBJ[o.k], d = Math.hypot(P.x - o.x, P.y - o.y);
    const how = o.k === 'relay' ? (o.in ? Math.floor(o.p * 100) + '% held' : O.how + ' · ' + meters(d)) : o.k === 'crawler' ? (o.hurt ? 'Under attack · ' + Math.max(0, Math.ceil(o.hp)) + '% intact' : o.in ? Math.floor(o.p * 100) + '% of the route' : O.how + ' · ' + meters(d)) : O.how + ' · ' + meters(d);
    return [O.name, how, Math.max(0, Math.ceil(o.t)), o.p];
  };
  const baseHUD = UI.updateHUD;
  UI.updateHUD = () => {
    baseHUD(); if (n++ % 6) return;
    const t = UI.objText(), key = t ? t.slice(0, 3).join('|') : '', p = t ? Math.round(t[3] * 100) : 0; if (key === shown && p === pct) return;
    const el = strip(); if (!el || !el.querySelector) return; shown = key; pct = p; el.classList.toggle('hidden', !t); if (!t) return;
    const q = s => el.querySelector(s), b = q('b'); if (!b) return; b.textContent = t[0]; q('span').textContent = t[1]; q('em').textContent = t[2] + ' s'; q('em').className = t[2] <= 10 ? 'low' : ''; q('i').style.width = p + '%';
    el.classList.toggle('hurt', !!(G.f22.obj && G.f22.obj.hurt));
  };

  // ---------------- commander nameplate: stencilled, on screen for the arrival and gone before the first attack lands ----------------
  let plateT = 0;
  UI.nameplate = (name, role) => {
    const h = $('hud'); if (!h || !h.insertAdjacentHTML) return; let el = $('plate22');
    if (!el || !el.dataset || !el.dataset.on) { h.insertAdjacentHTML('beforeend', '<div id="plate22" data-on="1"><small></small><b></b></div>'); el = $('plate22'); }
    if (!el || !el.querySelector || !el.querySelector('b')) return;
    el.querySelector('small').textContent = role; el.querySelector('b').textContent = String(name).replace(/^(APEX|LIEUTENANT) — /, ''); el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(plateT); plateT = setTimeout(() => el.classList.remove('show'), 2300);
  };

  // ---------------- Codex: Battlefield ----------------
  const CP = UI.codexPages, cx = UI.cx; if (!CP || !cx) return;
  const card = (col, icon, name, cls, txt, rows) => '<div class="ccard sm" style="--bc:' + col + '"><div class="cch"><span class="ccic" style="color:' + col + '">' + icon + '</span><div><b>' + esc(name) + '</b>' + (cls ? '<small class="cls">' + esc(cls) + '</small>' : '') + '</div></div><p>' + txt + '</p>' + (rows ? cx.kt(rows) : '') + '</div>';
  CP.field22 = () => {
    const secs = k => LL.SECTORS.filter(s => (F.LAYOUT[s.id] || {}).kind === k).map(s => s.num).join(', ');
    return cx.sec('Cover', 'Stands in Sector Ops and Swarm Mode. The field is restocked after every commander.') + '<div class="cgrid sm">' +
      card('#8e9a9c', UI.glyph('status'), 'Blast screen', 'Cover', 'A taut mesh on two posts that stops hostile rounds. You, hostiles and your own rounds pass through it.', [['Strength', F.WALL_HP + ' hits'], ['Rammers', 'A charge into the frame stuns the Rammer for 1.2 s'], ['Per map', '3, or 6 on the Hollowline Front']]) +
      card('#c9b48a', UI.glyph('status'), 'Supply crate', 'Breakable', 'Opens when you touch or shoot it.', [['Holds', 'Scrap, XP shards or a Med-Pack']]) +
      Object.entries(F.TANK).map(([k, T]) => card(T.col, UI.glyph('status'), T.name, 'Breakable · Sectors ' + secs(k), T.txt, [['Fuse', F.FUSE + ' s after ' + F.TANK_HP + ' hits'], ['Hull taken', Math.round(T.hull * 100) + '% of a hostile, ' + Math.round(T.hull * 60) + '% of an Elite'], ['Commanders', 'Take the status only']])).join('') + '</div>' +
      cx.sec('Hostile squads', 'From wave 3 in Sector Ops, some hostiles arrive in formation. A squad is paid for out of the normal spawns, so it does not add Hull to the wave.') + '<div class="cgrid sm">' +
      Object.values(F.SQUADS).map(q => card('#ff6a3d', UI.glyph('boss'), q.name, 'From wave ' + q.from, q.txt)).join('') + '</div>' +
      cx.sec('Field objectives', 'One optional task on waves 2, 7, 12 and so on in Sector Ops. Success drops three canisters; walk onto one to take it. Failure costs nothing.') + '<div class="cgrid sm">' +
      Object.values(F.OBJ).map(o => card('#ffcf6a', UI.glyph('status'), o.name, o.time + ' s', o.how + '.')).join('') +
      card('#9fe06b', UI.glyph('status'), 'Canister rewards', 'Three of five are offered', 'After 14 seconds the first canister is taken for you.', [['Salvage', 'Scrap that grows with the wave'], ['Repair', '50% Hull, a 20% shield and a cleanse'], ['Overcharge', '+25% damage for 30 s'], ['Command uplink', 'One extra level draft'], ['Field gear', 'One item, Rare or better']]) + '</div>';
  };
  if (!UI.codexTabs.some(t => t[0] === 'field22')) UI.codexTabs.splice(Math.max(1, UI.codexTabs.findIndex(t => t[0] === 'hostiles') + 1), 0, ['field22', 'Battlefield']);
})(window.LL);

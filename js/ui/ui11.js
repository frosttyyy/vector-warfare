// VECTOR WARFARE v1.9 — UI for Tier 1 / Tier 2: HUD lanes (boss bar / minimap never overlap the HUD), boss damage readout,
// locked gear, Fuse All breakdown, Results tiles (Command XP, boss damage), SSS forge choice, Terminus tracks, class chips.
// Loads after ui10.js.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, I = LL.Icons, V = LL.V19, A18 = LL.A18;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt, play = (n, a) => LL.Audio.play(n, a);
  const $ = id => document.getElementById(id);
  const st = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const fl = d => '<path d="' + d + '" fill="currentColor"/>';
  I.add('lock19', st('M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5', 2) + fl('M5 10.5h14v10H5z') + '<rect x="11" y="13.5" width="2" height="4" fill="#0c0d0d"/>');
  I.add('heat19', fl('M12 2c1.2 3.6 5.5 5.6 5.5 10.6a5.5 5.5 0 0 1-11 0c0-2.6 1.4-4.3 2.6-5.4.1 1.8 1 3 2.3 3C11.4 8.6 10.6 5.2 12 2z') + st('M4 21h16', 1.6));
  I.add('cord19', st('M3 17c3 0 3-3 6-3s3 3 6 3 3-3 6-3', 1.8) + fl('M16.5 4.5l3 3-6 6-3-3z') + st('M14 6l-2-2', 1.6));

  // ---------------- HUD lanes ----------------
  // The boss bar sat at a fixed 92px and ran under the stat strip / Hull block, and the dungeon minimap was painted at a fixed
  // 100px under the two-row stat strip. Every 10 frames we measure the HUD blocks and place the boss bar in the free band
  // below the stat strip (between the Hull block and the minimap), and push the minimap below the strip.
  const rectOf = el => el && el.getBoundingClientRect && !(el.classList && el.classList.contains('hidden')) ? el.getBoundingClientRect() : null;
  const lane = { f: 0, top: null, left: null, w: null };
  V.mapY = 100;
  function lanes() {
    const hud = $('hud'); if (!hud || !hud.getBoundingClientRect || hud.classList.contains('hidden')) return;
    const hr = hud.getBoundingClientRect(), z = parseFloat((getComputedStyle(hud) || {}).zoom) || 1;
    const tr = rectOf($('hud-tr')), tl = rectOf($('hud-tl')), bb = $('bossbar'), Rr = LL.Render && LL.Render.rect;
    if (!tr || !hr.width) return;
    // minimap: view units (canvas) below the stat strip
    if (Rr && Rr.h) V.mapY = Math.max(100, Math.round((tr.bottom - Rr.y) * G.viewH / Rr.h + 12));
    if (!bb || !bb.style || bb.classList.contains('hidden')) return;
    const zz = Math.max(1, z / 1.2), top = tr.bottom + 10 * zz - hr.top; // v3.0.0: the bar grows with the screen above 1080p
    let lo = 14, hi = hr.width - 14;
    if (tl && tl.bottom > tr.bottom + 4) lo = Math.max(lo, tl.right - hr.left + 14);
    if (G.dg && G.mode === 'dungeon' && Rr && Rr.w) hi = Math.min(hi, (G.viewW - 266) * Rr.w / G.viewW + Rr.x - hr.left - 12);
    const ob = rectOf($('ob26')); if (ob && ob.height > 4) hi = Math.min(hi, ob.left - hr.left - 14); const md = rectOf($('md32')); if (md && md.height > 4 && !G.rush) hi = Math.min(hi, md.left - hr.left - 14); // v2.6.0: objective rows under the run numbers
    const cx = hr.width / 2, half = Math.min(400 * zz, cx - lo, hi - cx);
    let left, w;
    if (half * 2 >= 420) { left = cx; w = half * 2; } else { w = Math.min(880 * zz, hi - lo); left = lo + w / 2; }
    const T = Math.round(top / z), Lf = Math.round(left / z), W = Math.round(w / z);
    if (lane.top !== T) { lane.top = T; bb.style.top = T + 'px'; }
    if (lane.left !== Lf) { lane.left = Lf; bb.style.left = Lf + 'px'; }
    if (lane.w !== W) { lane.w = W; bb.style.width = W + 'px'; }
  }
  if (LL.Dungeon && LL.Dungeon.drawMap) {
    const baseMap = LL.Dungeon.drawMap;
    LL.Dungeon.drawMap = (ctx, vw, vh) => { const dy = Math.max(0, V.mapY - 100); if (!dy) return baseMap(ctx, vw, vh); ctx.save(); ctx.translate(0, dy); try { return baseMap(ctx, vw, vh - dy); } finally { ctx.restore(); } };
  }

  // ---------------- HUD: boss damage, class chips ----------------
  const last = {};
  const put = (id, v) => { if (last[id] === v) return; const el = $(id); if (!el) return; last[id] = v; el.textContent = v; };
  const baseHUD = UI.updateHUD;
  UI.updateHUD = () => {
    baseHUD();
    if (G.state === 'menu' || !G.player) return;
    const bar = $('bossbar'), up = !!(bar && bar.classList && !bar.classList.contains('hidden')); if (up !== lane.up) { lane.up = up; lane.f = 0; } // measured the moment the bar appears
    if (lane.f++ % 10 === 0) { try { lanes(); } catch (err) { /* layout probe only */ } }
    const bb = $('bossbar'), b = G.boss, R = G.v19;
    if (bb && bb.querySelector && !$('boss-dmg')) { const head = bb.querySelector('.bbhead'); if (head && head.insertAdjacentHTML) head.insertAdjacentHTML('afterend', '<div id="boss-dmg"><span><i>DMG</i><b id="bd-tot">0</b></span><span><i>DPS</i><b id="bd-dps">0</b></span><span><i>HULL</i><b id="bd-hull"></b></span></div>'); }
    if (b && R && lane.f % 3 === 0) {
      put('bd-tot', fmt(R.bRef === b ? R.bd : 0)); put('bd-dps', fmt(V.bossDps()) + '/s'); put('bd-hull', fmt(Math.max(0, b.hp)) + ' / ' + fmt(b.max));
    }
  };
  const baseBuffs = UI.extraBuffs;
  UI.extraBuffs = (out, chip) => {
    if (baseBuffs) baseBuffs(out, chip);
    const R = G.v19; if (!R || !G.op) return;
    if (G.op.id === 'vulcan') out.push(V.vent() ? chip('#ffd36b', I.svg('heat19'), 'VENT', 'ALL CRIT', (R.ventT - G.time) / 3.5, true) : chip('#f2a33a', I.svg('heat19'), 'HEAT', Math.round(R.heat) + '%', R.heat / 100, R.heat >= 99));
    if (G.op.id === 'sapper') out.push(chip('#a3b86c', I.svg('cord19'), R.cord >= 100 ? 'CASCADE' : 'DET-CORD', R.cord >= 100 ? 'DASH' : Math.round(R.cord) + '% · ' + (G.sentries ? G.sentries.length : 0) + '/' + V.sapMax(), R.cord / 100, R.cord >= 100));
  };

  // ---------------- Armory: lock, Fuse All, Terminus tracks ----------------
  Object.assign(UI.A, {
    lockItem: el => { const r = V.toggleLock(el.dataset.id); play(r ? 'lock' : 'ui'); UI.toast(r ? 'Locked: never fused, salvaged or spent' : 'Unlocked'); UI.showArmory(); },
    fuseAll: () => {
      const r = LL.Meta.fuseAll(); play(r.total ? 'fuse' : 'deny');
      UI.toast(r.total ? 'Fuse All: ' + [r.gear && r.gear + ' gear', r.charms && r.charms + ' Talisman', r.parts && r.parts + ' Tech-Part', r.twin && r.twin + ' Twin'].filter(Boolean).join(' · ') : 'Nothing to fuse (or not enough Scrap)');
      UI.showArmory();
    },
    sssPick: el => { UI.sssPick = el.dataset.id; play('ui'); UI.showArmory(); },
    sssForge: () => {
      if (UI.sssPick === 'ta') { const it = A18.forgeUlt(); if (it) { play('keystone'); UI.toast('Terminus forged'); UI.armSel = it.id; UI.armTab = 'gear'; } else play('deny'); }
      else { const id = UI.sssPick === 'es' ? 'escapement' : 'nullmeridian', it = LL.V16.forgeSSS(id); if (it) { play('keystone'); UI.toast(LL.WEAPONS[id].name + ' forged'); UI.armSel = it.id; } else play('deny'); }
      UI.showArmory();
    }
  });
  const pips = n => '<span class="evp">' + [0, 1, 2, 3, 4].map(i => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</span>';
  const baseExtra = UI.h.extraInspector;
  UI.h.extraInspector = it => {
    let h = baseExtra ? baseExtra(it) : '';
    if (it && it.usss) {
      const ev = it.ev || { e: 0, v: 0 };
      const row = (k, nm, cls) => { const cost = LL.Forge.trackCost(it, k), can = LL.Forge.canTrack(it, k), r = ev[k] | 0; return '<div class="trk ' + cls + '"><div class="trk-h"><b>' + nm + ' ' + LL.rank(r) + '</b>' + pips(r) + '</div><small>' + esc(LL.TA_TXT[k]) + '</small><button class="btn small" data-act="ssTrack" data-id="' + it.id + ':' + k + '"' + (can ? '' : ' disabled') + '>' + (cost ? 'Advance · ' + (cost.solar || cost.voidc) + (k === 'e' ? ' Divine' : ' Void') : 'Track complete') + '</button></div>'; };
      h += '<div class="x18box ta19"><b>Terminus Tracks</b><small class="note">Lance every ' + V.taCd(it).toFixed(1) + 's · ' + (V.TA.dps * A18.ultMag(it)).toFixed(1) + 's of DPS per strike</small><div class="tracks">' + row('e', 'Divine', 'sol') + row('v', 'Void', 'vd') + '</div></div>';
    }
    return h;
  };

  // ---------------- Forge: SSS choice (Null Meridian | Terminus); the bottom "Forge VX-100" card is gone ----------------
  const baseForge = UI.forgeTabHTML;
  if (baseForge) UI.forgeTabHTML = () => {
    let h = baseForge().replace(/<div class="ult18[\s\S]*$/, '');
    if (UI.forgeView !== 'celestial') return h;
    const head = (h.match(/<div class="fview">[\s\S]*?<\/div>/) || [''])[0], side = (h.match(/<div class="fcol side">[\s\S]*$/) || ['</div>'])[0];
    const a = S().account, pick = ['ta', 'es'].includes(UI.sssPick) ? UI.sssPick : 'nm', PICK = { nm: ['Null Meridian', 'Null Meridian'], es: ['Borrowed Time', 'Borrowed Time'], ta: ['Terminus', 'Terminus'] }[pick];
    const NM = LL.V16.SSS_COST, TA = A18.SSS_ULT_COST, wd = LL.WEAPONS.nullmeridian, ud = LL.ULTIMATES.vx100;
    const card = (id, plate, name, cls, desc, c, owned, slot) => '<button class="ssspick' + (pick === id ? ' on' : '') + '" data-act="sssPick" data-id="' + id + '"><span class="g">' + plate + '</span><span class="sp-b"><span class="badges">' + UI.gradePlate({ slot: slot, weapon: 'nullmeridian', usss: id === 'ta', ult: 'vx100', rarity: 'mythic', grade: 'sss' }) + '</span><b>' + esc(name) + '</b><small class="cls">' + esc(cls) + '</small><p>' + esc(desc) + '</p>' +
      '<span class="sp-cost"><i>' + c.solaris + ' Solaris</i><i>' + fmt(c.scrap) + ' Scrap</i>' + (owned ? '<i class="own">OWNED ×' + owned + '</i>' : '') + '</span></span><span class="sp-sel">' + (pick === id ? 'SELECTED' : 'SELECT') + '</span></button>';
    const inv = S().inventory, nOwn = inv.filter(i => i.slot === 'weapon' && i.weapon === 'nullmeridian').length, eOwn = inv.filter(i => i.slot === 'weapon' && i.weapon === 'escapement').length, tOwn = inv.filter(i => i.usss).length, ed = LL.WEAPONS.escapement;
    const C = pick === 'ta' ? TA : NM, ok = pick === 'ta' ? A18.canForgeUlt() : LL.V16.canForgeSSS();
    const meter = (lbl, v, need, cls) => '<div class="ingr' + (cls ? ' ' + cls : '') + '"><span class="ingr-ic"></span><div><label>' + lbl + '</label><b class="' + (v >= need ? 'okc' : 'noc') + '">' + fmt(v) + '<small> / ' + fmt(need) + '</small></b><div class="mtr sx"><i style="width:' + Math.min(100, v / need * 100) + '%"></i></div></div></div>';
    const body = '<div class="sssgrid">' +
      card('nm', I.item({ slot: 'weapon', weapon: 'nullmeridian', rarity: 'mythic', grade: 'sss' }), wd.name, 'SSS weapon · ' + (wd.cls || ''), 'Twin void lances, Void Wells and Eclipse Sentence. Fits either weapon slot. Meridian Triad weapon piece.', NM, nOwn, 'weapon') +
      card('es', I.item({ slot: 'weapon', weapon: 'escapement', rarity: 'mythic', grade: 'sss' }), ed.name, 'SSS weapon · ' + ed.cls, 'Two modes: clock dials that freeze and slow, or three swinging clock hands. Fits either weapon slot. Meridian Triad weapon piece.', NM, eOwn, 'weapon') +
      card('ta', I.plate('ult_vx100', { rarity: 'mythic', grade: 'sss' }), ud.name, 'SSS Siege Core · ' + ud.cls, ud.desc(2.2), TA, tOwn, 'ultimate') + '</div>' +
      '<div class="fmatrix">' + meter('Solaris Cores', a.solaris || 0, C.solaris, 'solx') + '<span class="fop">+</span>' + meter('Scrap', a.scrap, C.scrap) + '<span class="fop">=</span>' +
      '<div class="ingr out' + (ok ? ' ready' : '') + '"><span class="gtag sss">SSS-GRADE</span><b>' + PICK[1] + '</b><small class="note">Lv.100 · Divine and Void ranks I–V</small></div></div>' +
      '<button class="btn primary celgo" data-act="sssForge"' + (ok ? '' : ' disabled') + '>Forge ' + PICK[0] + '</button>';
    return '<div class="ftab cel"><div class="fcol">' + head + '<label class="cap">Choose an SSS forge</label>' + body + '</div>' + side;
  };

  // ---------------- Results: Command XP + boss damage tiles ----------------
  const tile = (l, v, c) => '<div class="stile' + (c ? ' ' + c : '') + '"><label>' + l + '</label><b class="num">' + v + '</b></div>';
  const baseRes = UI.showResults;
  UI.showResults = r => {
    baseRes(r);
    const box = document.querySelector && document.querySelector('#screens .res3 .stiles');
    if (!box || !box.insertAdjacentHTML) return;
    const add = [];
    if (r && r.xp) add.push(tile('Command XP', '+' + fmt(r.cmdXp !== undefined ? r.cmdXp : r.xp), 'gold'));
    if (G.v19 && G.v19.bdTot > 0) add.push(tile('Boss Damage', fmt(G.v19.bdTot)));
    if (G.ocTop > 1) add.push(tile('Top Overcrit', 'X' + G.ocTop, 'red'));
    if (add.length) box.insertAdjacentHTML('beforeend', add.join(''));
  };
})(window.LL);

// VECTOR WARFARE v1.6 — UI: Armory Loadout sheet, pause-menu damage report, skill-tree tooltips, Core Ascension tree, menu polish.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, esc = U.esc;
  const pct = x => (x >= 0 ? '+' : '') + Math.round(x * 100) + '%';
  // ---------- Armory: Loadout sheet (fills the Inspector below the selected item) ----------
  UI.loadoutSheet = (st, g, b) => {
    const op = LL.Meta.operator(), row = (k, v, cls) => '<div class="lsr' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b class="num">' + v + '</b></div>';
    const off = st.offMul || 1, def = st.defMul || 1, wep = st.wepMul || 1;
    return '<section class="lsheet"><div class="lsh"><label class="cap">Loadout Sheet</label><small>' + esc(op.name) + ' · ' + esc(op.rig) + '</small></div>' +
      '<div class="lsg"><div class="lscol"><h4>Offense</h4>' + row('Damage', '×' + st.dmg.toFixed(2)) + row('Fire rate', '×' + st.rate.toFixed(2)) + row('Crit chance', Math.round(st.crit * 100) + '%') + row('Crit damage', '×' + st.critMul.toFixed(2)) + (LL.Perks17 ? row('Overcrit', Math.round(LL.Perks17.ocChance(st) * 100) + '% · ×' + LL.Perks17.ocMul(st).toFixed(2), 'oc') : '') + row('Cooldown recovery', pct(st.cdr)) + '</div>' +
      '<div class="lscol"><h4>Defense</h4>' + row('Max Hull', st.maxHp) + row('Damage reduction', Math.round(st.armor * 100) + '%') + row('Regen', (g.regen || 0).toFixed(1) + '/s') + row('Move', pct(g.move + b.move)) + row('Pickup radius', pct(g.pickup + b.pickup)) + '</div></div>' +
      '<div class="lsmods"><span>Power multipliers</span><i class="num">OFF ×' + off.toFixed(2) + '</i><i class="num">DEF ×' + def.toFixed(2) + '</i><i class="num">WPN ×' + wep.toFixed(2) + '</i></div></section>';
  };
})(window.LL);

// ---------- Pause menu: damage report per source (Hull actually removed) ----------
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, esc = U.esc, I = LL.Icons;
  const log = new Map(); let total = 0;
  const key = o => G.inSkill ? 'skill' : G.tpCtx ? 'w:' + G.tpCtx.id : (o && o.kind === 'evo' && G.skillWinT > G.time) ? 'skill' : (o && o.src === 'sentry') || G.sentryCtx ? 'sentry' : 'other';
  UI.dmgKey = key; UI.dmgTotal = () => total;
  // n = hits to count (0 for damage-over-time ticks). v2.0.6: any finite Hull counts (single hits above 1e15 used to be dropped)
  UI.dmgAdd = (k, d, n, crit) => { if (!(d > 0) || !Number.isFinite(d)) return; const m = log.get(k) || log.set(k, { d: 0, n: 0, crit: 0 }).get(k); m.d += d; m.n += n; if (crit) m.crit++; total += d; };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => {
    const h0 = e.hp, r = baseHurt(e, dmg, o);
    if (G.state === 'run' && h0 > 0) UI.dmgAdd(key(o), h0 - Math.max(0, e.hp), 1, o && o.crit);
    return r;
  };
  const baseNew = G.newRun;
  G.newRun = (...a) => { log.clear(); total = 0; return baseNew(...a); };
  UI.dmgLog = () => log;
  const fmtK = n => LL.U.fmt(n); // v2.0.0: shared suffix formatter (T, Qa, Qi …)
  UI.dmgReportHTML = () => {
    const rows = [...log.entries()].filter(([, m]) => m.d > 0).sort((a, b) => b[1].d - a[1].d);
    if (!rows.length) return '<p class="note">No damage dealt yet.</p>';
    const tot = rows.reduce((a, [, m]) => a + m.d, 0), top = rows[0][1].d, t = Math.max(1, G.time || 1);
    return '<div class="dmrep">' + rows.slice(0, 10).map(([k, m], i) => {
      let name = 'Other sources', ic = UI.glyph('status');
      if (k === 'skill') { name = 'Active skills 1–4'; ic = UI.glyph('amp'); }
      else if (k === 'sentry') { name = 'Sentries'; ic = UI.glyph('drone'); }
      else if (k === 'dot') { name = 'Damage over time'; ic = UI.glyph('status'); }
      else if (k.startsWith('w:')) { const id = k.slice(2), w = G.weapons.find(x => x.id === id), d = w ? G.weaponDef(w) : LL.WEAPONS[id]; name = d ? d.name : id; ic = I.weapon(id, w && w.evo); }
      return '<div class="dmr' + (i === 0 ? ' top' : '') + '" style="--w:' + (m.d / top * 100).toFixed(1) + '%"><span class="dmi">' + ic + '</span><span class="dmn"><b>' + esc(name) + '</b><small class="num">' + fmtK(m.d / t) + ' DPS · ' + m.n + ' hits · ' + Math.round(m.crit / Math.max(1, m.n) * 100) + '% crit</small></span><b class="num dmv">' + fmtK(m.d) + '<small>' + Math.round(m.d / tot * 100) + '%</small></b><i class="dmb"></i></div>';
    }).join('') + '<div class="dmtot"><span>Total</span><b class="num">' + fmtK(tot) + '</b><span class="num">' + fmtK(tot / t) + ' avg DPS</span></div></div>';
  };
  const basePause = UI.showPause;
  UI.showPause = () => {
    basePause();
    const scr = document.getElementById('screens'), grid = scr && scr.querySelector && scr.querySelector('.modal3 .pgrid');
    if (grid && grid.insertAdjacentHTML) grid.insertAdjacentHTML('afterend', '<label class="cap" style="margin-top:14px">Damage Report</label>' + UI.dmgReportHTML());
  };
})(window.LL);

// ---------- Boss bar: jagged frame, cracks that spread as Hull drops, ember VFX ----------
(function (LL) {
  const UI = LL.UI, G = LL.G;
  const CRACKS = ['M120 0l-6 7 5 6-8 7', 'M260 20l7-6-4-6 6-8', 'M410 0l5 8-7 5 4 7', 'M560 20l-5-7 7-5-3-8', 'M700 0l-7 6 6 6-6 8', 'M820 20l6-8-5-5 4-7', 'M60 20l4-7-6-6 3-7', 'M480 0l-4 9 6 4-5 7'];
  let built = false;
  const base = UI.updateHUD;
  UI.updateHUD = () => {
    base();
    const el = document.getElementById('bossbar'); if (!el || !el.querySelector) return;
    const tr = el.querySelector('.track'); if (!tr || !tr.insertAdjacentHTML) return;
    if (!built) {
      built = true;
      tr.insertAdjacentHTML('beforeend', '<svg class="bbcracks" viewBox="0 0 880 20" preserveAspectRatio="none" aria-hidden="true">' + CRACKS.map((d, i) => '<path data-i="' + i + '" d="' + d + '"/>').join('') + '</svg><i class="bbembers"></i>');
      el.insertAdjacentHTML('afterbegin', '<i class="bbfang l"></i><i class="bbfang r"></i>');
    }
    const b = G.boss; if (!b) return;
    const miss = 1 - Math.max(0, Math.min(1, b.hp / b.max)), n = Math.floor(miss * CRACKS.length + 0.001);
    if (UI.bbCracks !== n) { UI.bbCracks = n; tr.querySelectorAll('.bbcracks path').forEach((p, i) => p.classList.toggle('on', i < n)); }
  };
})(window.LL);

// ---------- Styled tooltips: every title= in menus and the HUD becomes a themed tip (no browser default box) ----------
(function (LL) {
  if (typeof document === 'undefined' || !document.createElement || !document.body) return;
  const tip = document.createElement('div'); tip.id = 'vtip'; document.body.appendChild(tip);
  let cur = null;
  const place = e => { const w = tip.offsetWidth, h = tip.offsetHeight; let x = e.clientX + 14, y = e.clientY + 18; if (x + w > innerWidth - 8) x = e.clientX - w - 14; if (y + h > innerHeight - 8) y = e.clientY - h - 12; tip.style.transform = 'translate(' + x + 'px,' + y + 'px)'; };
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest('[title],[data-tip]');
    if (!el || !(el.closest('#screens') || el.closest('#hud') || el.closest('#topbar') || el.closest('#dock'))) return;
    if (el.hasAttribute('title')) { el.dataset.tip = el.getAttribute('title'); el.removeAttribute('title'); }
    if (!el.dataset.tip) return;
    cur = el; const [head, ...rest] = el.dataset.tip.split(' — ');
    tip.innerHTML = rest.length ? '<b>' + LL.U.esc(head) + '</b><span>' + LL.U.esc(rest.join(' — ')) + '</span>' : '<span>' + LL.U.esc(head) + '</span>';
    tip.classList.add('show'); place(e);
  });
  document.addEventListener('mousemove', e => { if (cur) place(e); });
  document.addEventListener('mouseout', e => { if (cur && (!e.relatedTarget || !cur.contains(e.relatedTarget))) { cur = null; tip.classList.remove('show'); } });
  document.addEventListener('mousedown', () => { cur = null; tip.classList.remove('show'); });
})(window.LL);

// ---------- Core Ascension tree (replaces the flat 3-card dashboard) + glyphs for v1.6 nodes ----------
(function (LL) {
  const UI = LL.UI, A = LL.Ascend, esc = LL.U.esc, { stat, seg } = UI.h4;
  const st = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const GL = {
    d_sustain: st('M4 6h12M4 12h14M4 18h12', 1.8) + st('M18 4l3 2-3 2M20 10l3 2-3 2M18 16l3 2-3 2', 1.4),
    d_heavy: st('M3 9h12l4 3-4 3H3z', 2) + st('M7 9v6M11 9v6', 1.4) + '<circle cx="21" cy="12" r="1.6" fill="currentColor"/>',
    d_over: '<circle cx="12" cy="12" r="3" fill="currentColor"/>' + st('M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3', 1.5),
    d_prec: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.5"/>' + st('M12 4v5M12 15v5M4 12h5M15 12h5', 1.5) + '<circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
    d_fort: st('M4 20V8l4-3 4 3 4-3 4 3v12z', 1.6) + st('M10 20v-5h4v5', 1.5),
    d_intc: st('M2 14l9-9 2 5 9 2-9 2-2 5z', 1.6),
    m_bal: st('M6 18l6-5 6 5M6 13l6-5 6 5M6 8l6-5 6 5', 1.7), m_rea: st('M6 18l6-5 6 5M6 13l6-5 6 5M6 8l6-5 6 5', 1.7), m_hul: st('M6 18l6-5 6 5M6 13l6-5 6 5M6 8l6-5 6 5', 1.7)
  };
  const ALIAS = { a_crit: 'crit', a_boss: 'boss', a_luck: 'luck', a_scrap: 'scrap', a_reroll: 'reroll', a_hull: 'hull', a_core: 'core' };
  const baseGlyph = UI.glyph;
  UI.glyph = k => GL[k] ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + GL[k] + '</svg>' : baseGlyph(ALIAS[k] || k);
  const ROWS = [44, 200, 356], H = 470, POS = n => [(n.col + 0.5) / 3 * 1000, ROWS[n.row]];
  function card(k, n) {
    const r = A.rank(k), mx = r >= n.max, open = A.reqMet(k), can = A.canBuy(k), [x, y] = POS(n), c = A.cost(k);
    const req = n.req ? 'Requires ' + A.NODES[n.req].name + ' ' + (n.reqN || 1) : k === 'a_core' ? 'Requires three second-tier upgrades at rank 3' : '';
    const why = mx ? 'Maxed' : !open ? req : can ? 'Invest · ' + c + ' Core' + (c > 1 ? 's' : '') : 'Needs ' + c + ' free Core' + (c > 1 ? 's' : '');
    return '<button class="tnode asc' + (n.row === 0 ? ' root' : '') + (n.key ? ' key' : '') + (mx ? ' max' : r ? ' part' : '') + (open ? '' : ' lock') + (can ? ' can' : '') + '" style="left:' + x / 10 + '%;top:' + y + 'px" data-act="ascNode" data-id="' + k + '"' + (can ? '' : ' aria-disabled="true"') + '>' +
      '<span class="tnh"><span class="sic">' + UI.glyph(k) + '</span><b>' + esc(n.name) + '</b><span class="srank num">' + r + '<small>/' + n.max + '</small></span></span><span class="tkd">' + esc(n.desc) + '</span>' + (n.max > 1 ? seg(r, n.max, 'my') : '') + '<span class="tcost">' + esc(why) + '</span></button>';
  }
  function links() {
    let out = '';
    for (const [k, n] of Object.entries(A.NODES)) {
      const ps = n.req ? [n.req] : k === 'a_core' ? ['a_crit', 'a_boss', 'a_luck', 'a_scrap', 'a_reroll', 'a_hull'] : [];
      const [x2, y2] = POS(n);
      for (const p of ps) { const pn = A.NODES[p], [x1, y1] = POS(pn), lit = A.rank(p) > 0 && A.rank(k) > 0, op = A.rank(p) > 0;
        out += '<path class="' + (lit ? 'lit my' : op ? 'open' : '') + '" d="M' + x1 + ' ' + (y1 + 40) + 'V' + (y2 - 14) + 'H' + x2 + 'V' + (y2 - 4) + '"/>'; }
    }
    return '<svg class="tlinks" viewBox="0 0 1000 ' + H + '" preserveAspectRatio="none" aria-hidden="true">' + out + '</svg>';
  }
  UI.ascDash = () => {
    const un = A.unlocked(), y = A.yieldCores(), d = A.data(), sv = LL.Save.data;
    const prog = Math.max(Math.min(1, (sv.progress.dungeon.best || 0) / 3), Math.min(1, sv.account.level / 15));
    return '<section class="ascdash asc16"><div class="asch"><span class="ascore">' + UI.glyph('core') + '</span><div><h3>Core Ascension</h3><small>' + (un ? 'Prestige: reset Account Level, Scrap and the Skill Tree for Ascension Cores. Crates, Keys, Designs, progress and Legendary/Mythic gear are kept.' : 'Unlocks after clearing Dungeon Depth III or reaching Account Lv.15.') + '</small></div></div>' +
      '<div class="ascstats">' + stat('Free Cores', A.free(), 'my') + stat('Total Cores', d.cores) + stat('Ascensions', d.count) + stat('Ascend Yield', '+' + y, y ? 'ok' : '') + '</div>' +
      (un ? '' : '<div class="ascprog"><label class="cap">Unlock progress</label><div class="mtr my"><i style="width:' + Math.round(prog * 100) + '%"></i></div><small class="note">Depth ' + (sv.progress.dungeon.best || 0) + ' / III · Account Lv.' + sv.account.level + ' / 15</small></div>') +
      '<div class="tscroll"><div class="ttree atree" style="height:' + H + 'px">' + links() + Object.entries(A.NODES).map(([k, n]) => card(k, n)).join('') + '</div></div>' +
      '<div class="ascfoot"><small class="note">1 Core per 5 account levels above 10. Resetting refunds every Core for free.</small><button class="btn small" data-act="ascRespec"' + (A.spent() ? '' : ' disabled') + '>Reset Cores</button><button class="btn danger" data-act="ascend"' + (un && y > 0 ? '' : ' disabled') + '>' + (UI.ascArm ? 'Click again to ascend (irreversible)' : 'Ascend · +' + y + ' Core' + (y === 1 ? '' : 's')) + '</button></div></section>';
  };
  UI.A.ascNode = el => { if (A.buy(el.dataset.id)) LL.Audio.play(A.NODES[el.dataset.id].key ? 'keystone' : 'perk'); else LL.Audio.play('deny'); UI.showSkills(); };
  UI.A.ascRespec = () => { A.respec(); LL.Audio.play('ui'); UI.showSkills(); };
})(window.LL);

// ---------- v1.6: Tech-Mod Crate, Celestial Forge, SSS visuals, Null Meridian rendering ----------
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, esc = U.esc, I = LL.Icons, V = LL.V16, TP = LL.TechParts;
  const fmt = n => U.fmt(Math.round(n));
  // glyph for the SSS weapon (crossed lances through a void ring)
  I.add('nullmeridian', '<circle cx="12" cy="12" r="5.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M3 21L21 3M3 3l18 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M19 1.5l3.5 1-1 3.5M5 1.5L1.5 2.5l1 3.5" fill="none" stroke="currentColor" stroke-width="1.4"/>', '0 0 24 24');
  // SSS crest + rarity class (dark crimson / violet)
  const baseCrest = UI.gradeCrest, baseRC = UI.rarityClass, baseBC = UI.borderClass;
  UI.gradeCrest = it => V.isSSS(it) ? '<span class="gcrest sss" title="SSS-Grade Mythic Unique">SSS</span>' : baseCrest(it);
  UI.rarityClass = it => V.isSSS(it) ? 'r-sss' : baseRC(it);
  UI.borderClass = it => V.isSSS(it) ? ' r-b-mythic r-b-sss' : baseBC(it);
  const baseGT = UI.gradeTag;
  UI.gradeTag = it => V.isSSS(it) ? '<span class="gtag sss">SSS-GRADE</span>' : baseGT(it);

  // ---- Tech-Mod Crate banner on the Supply Crates screen ----
  const baseCrates = UI.showCrates;
  UI.showCrates = () => {
    baseCrates();
    const host = document.querySelector && document.querySelector('#screens .cbanners'); if (!host || !host.insertAdjacentHTML) return;
    const c = V.TECH_CRATE, p1 = V.techPrice(1), p10 = V.techPrice(10), pr = p => p.keys ? p.keys + ' Keys' : U.fmt(p.scrap) + ' Scrap', cr = LL.Save.data.crates;
    const tot = c.w.reduce((a, b) => a + b, 0), max = Math.max(...c.w);
    const table = LL.TP_RARITIES.map((r, i) => '<div class="odr"><span class="rtag mini rt-' + r + '">' + LL.RARITY_TAG[r] + '</span><div class="odb"><i class="ob-' + r + '" style="width:' + Math.max(2, c.w[i] / max * 100) + '%"></i></div><b>' + Math.round(c.w[i] / tot * 1000) / 10 + '%</b></div>').join('');
    host.insertAdjacentHTML('beforeend', '<div class="cbanner techc" style="--cg:var(--legendary)"><div class="cart"><i></i><span>' + LL.Icons.svg('nav_crates') + '</span></div><div class="cbody"><div class="chead"><b>' + esc(c.name) + '</b><span class="rtag mini rt-mythic">TOP MYTHIC</span></div><small class="cdesc">' + esc(c.desc) + '</small>' +
      '<div class="odds2">' + table + '</div><div class="cx">' + c.per + ' parts per crate · Barrel, Chamber and Capacitor mods</div>' +
      '<div class="pity"><label>Legendary+ guarantee</label><div class="mtr"><i style="width:' + Math.min(100, (cr.techPity || 0) / c.pity * 100) + '%"></i></div><small>' + (cr.techPity || 0) + ' / ' + c.pity + '</small></div>' +
      '<div class="cbtns"><button class="btn primary" data-act="openTech" data-id="1"' + (p1.ok ? '' : ' disabled') + '>Open ×1<small>' + pr(p1) + '</small></button><button class="btn" data-act="openTech" data-id="10"' + (p10.ok ? '' : ' disabled') + '>Open ×10<small>' + pr(p10) + '</small></button></div></div></div>');
  };
  UI.A.openTech = el => {
    const got = V.openTech(+el.dataset.id || 1); if (!got) { LL.Audio.play('deny'); return UI.showCrates(); }
    const best = got.reduce((b, p) => LL.TP_RARITIES.indexOf(p.r) > LL.TP_RARITIES.indexOf(b.r) ? p : b, got[0]);
    LL.Audio.play(LL.TP_RARITIES.indexOf(best.r) >= 2 ? 'evolve' : 'socket');
    UI.h.show('<div class="frame mid modal3 techrev"><div class="mhead"><h2>Tech-Mod Crate</h2><span class="note">' + got.length + ' parts</span></div><div class="trgrid">' +
      got.map((p, i) => '<div class="trp r-' + p.r + (p.salvaged ? ' salv' : '') + '" style="animation-delay:' + (i * 0.04).toFixed(2) + 's">' + I.plate(LL.TECH_PARTS[p.id].icon, { rarity: p.r }) + '<b>' + esc(LL.TECH_PARTS[p.id].name) + '</b><small>' + LL.RARITY_NAME[p.r] + ' · ' + LL.TP_SOCKET_NAME[LL.TECH_PARTS[p.id].socket] + (p.salvaged ? ' · inventory full, salvaged' : '') + '</small></div>').join('') +
      '</div><div class="row" style="margin-top:14px"><button class="btn primary" data-act="crates">Back to Crates</button><button class="btn" data-act="techTab">Open Tech-Parts</button></div></div>');
  };
  UI.A.techTab = () => { UI.armTab = 'tech'; UI.showArmory(); };

  // ---- Celestial Forge (Relic Forge view): SS gear → Solaris Cores → SSS Null Meridian ----
  const baseForge = UI.forgeTabHTML;
  UI.forgeTabHTML = () => {
    const chip = '<button class="chipb celc' + (UI.forgeView === 'celestial' ? ' on' : '') + '" data-act="forgeView" data-id="celestial">' + I.svg('nullmeridian') + ' Celestial Forge</button>';
    if (UI.forgeView !== 'celestial') return baseForge().replace(/(<div class="fview">[\s\S]*?)(<\/div>)/, '$1' + chip + '$2');
    UI.forgeView = 'weapon'; const head = baseForge().match(/<div class="fview">[\s\S]*?<\/div>/); UI.forgeView = 'celestial';
    const sv = LL.Save.data, a = sv.account, C = V.SSS_COST, ok = V.canForgeSSS(), owned = sv.inventory.some(V.isSSS);
    const ss = sv.inventory.filter(it => V.solarisValue(it) > 0).sort((x, y) => V.solarisValue(y) - V.solarisValue(x));
    const list = ss.length ? ss.map(it => { const eq = LL.Gear.isEquipped(sv, it.id); return '<div class="srow"><span class="g">' + I.item(it) + '</span><div><b class="r-ss">' + esc(it.name) + '</b>' + UI.badges(it, true) + '<small class="note">' + LL.SLOT_NAME[it.slot] + ' · Lv.' + (it.lvl || 0) + ' · E' + ((it.ev || {}).e | 0) + ' / V' + ((it.ev || {}).v | 0) + '</small></div><button class="btn small" data-act="celSalv" data-id="' + it.id + '"' + (eq ? ' disabled title="Unequip it first"' : '') + '>' + (UI.celArm === it.id ? 'Confirm' : 'Dissolve') + ' · +' + V.solarisValue(it) + '</button></div>'; }).join('')
      : '<div class="note">No SS-Grade weapons or equipment to dissolve. Forge them in the Weapons and Equipment views.</div>';
    const wd = LL.WEAPONS.nullmeridian;
    return '<div class="ftab cel"><div class="fcol">' + (head ? head[0].replace(/(<\/div>)$/, chip + '$1') : '') +
      '<div class="celhero"><span class="g">' + I.item({ slot: 'weapon', weapon: 'nullmeridian', rarity: 'mythic', grade: 'sss' }) + '</span><div><div class="badges">' + UI.gradePlate({ slot: 'weapon', weapon: 'nullmeridian', rarity: 'mythic', grade: 'sss' }) + '<span class="hcraft">HANDCRAFTED</span></div><h3>' + esc(wd.name) + '</h3><small class="cls">' + esc(wd.cls) + '</small><p>' + esc(wd.desc) + '</p>' +
      '<ul class="celst"><li><b>Unmade</b> +5% damage taken and −3% move per stack (max 10, 15 with two Meridian Triad pieces).</li><li><b>Severed</b> Hull decays 1.5% Max Hull per second (Commanders 0.15%).</li><li><b>Ascendant</b> each Unmade kill: +5% damage and +3% fire rate for 8s (max 15, 20 with the full Meridian Triad).</li></ul></div></div>' +
      '<div class="fmatrix"><div class="ingr solx"><span class="ingr-ic"></span><div><label>Solaris Cores</label><b class="' + ((a.solaris || 0) >= C.solaris ? 'okc' : 'noc') + '">' + (a.solaris || 0) + '<small> / ' + C.solaris + '</small></b><div class="mtr sx"><i style="width:' + Math.min(100, (a.solaris || 0) / C.solaris * 100) + '%"></i></div><small class="note">Dissolve SS-Grade gear</small></div></div><span class="fop">+</span>' +
      '<div class="ingr"><span class="ingr-ic"></span><div><label>Scrap</label><b class="' + (a.scrap >= C.scrap ? 'okc' : 'noc') + '">' + fmt(a.scrap) + '<small> / ' + fmt(C.scrap) + '</small></b></div></div><span class="fop">=</span>' +
      '<div class="ingr out' + (ok ? ' ready' : '') + '"><span class="gtag sss">SSS-GRADE</span><b>Null Meridian</b><small class="note">×' + LL.GRADES.sss.mul.toFixed(2) + ' stat curve · Lv.100 · E1–E5 / V1–V5</small></div></div>' +
      '<button class="btn primary celgo" data-act="celForge"' + (ok ? '' : ' disabled') + '>' + (owned ? 'Forge another Null Meridian' : 'Forge Null Meridian') + '</button></div>' +
      '<div class="fcol side"><label class="cap">Dissolve for Solaris</label><p class="note">SS weapons give 6 Solaris + 1 per E/V rank. SS equipment gives 4 + 1 per two E/V ranks. Dissolving is permanent.</p><div class="slist">' + list + '</div></div></div>';
  };
  UI.A.celSalv = el => { const id = el.dataset.id; if (UI.celArm !== id) { UI.celArm = id; return UI.showArmory(); } UI.celArm = null; const n = V.salvageSS(id); LL.Audio.play(n ? 'implode' : 'deny'); if (n) UI.toast('+' + n + ' Solaris Cores'); UI.showArmory(); };
  UI.A.celForge = () => { const it = V.forgeSSS(); if (it) { LL.Audio.play('keystone'); UI.toast('VX-99 Null Meridian forged'); UI.armSel = it.id; } else LL.Audio.play('deny'); UI.showArmory(); };

  // ---- Null Meridian world rendering: Eclipse Sentence reticles + Ascendant aura ----
  const R = LL.Render, baseOver = R.drawEndgameOver;
  R.drawEndgameOver = c => {
    baseOver(c);
    const FX = LL.FX;
    if (G.nmMarks) for (const m of G.nmMarks) {
      if (m.x === undefined) continue; const k = m.t / m.T, r = (m.e ? m.e.r : 30) + 60 * (1 - k) + 10;
      c.save(); c.translate(m.x, m.y); c.rotate(G.time * 3);
      c.strokeStyle = 'rgba(232,24,58,' + (0.5 + 0.5 * k) + ')'; c.lineWidth = 3;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, r, i * Math.PI / 2, i * Math.PI / 2 + 0.9); c.stroke(); }
      c.strokeStyle = 'rgba(122,31,92,0.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r - 14, 0); c.lineTo(-r + 6, 0); c.moveTo(r - 6, 0); c.lineTo(r + 14, 0); c.moveTo(0, -r - 14); c.lineTo(0, -r + 6); c.moveTo(0, r - 6); c.lineTo(0, r + 14); c.stroke();
      c.restore();
      c.globalCompositeOperation = 'lighter'; FX.drawGlow(c, '#b0123a', m.x, m.y, r * (1 + k)); c.globalCompositeOperation = 'source-over';
    }
    if (G.nmAsc && G.nmAscT > G.time && G.player) { const P = G.player; c.globalCompositeOperation = 'lighter'; FX.drawGlow(c, '#7a1f5c', P.x, P.y, P.r * (2.4 + 0.12 * G.nmAsc) * (1 + 0.06 * Math.sin(G.time * 8))); c.globalCompositeOperation = 'source-over'; }
  };
})(window.LL);

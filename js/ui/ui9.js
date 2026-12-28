// VECTOR WARFARE v1.8 — UI: HUD rebuild (no clipping at 1M+ values, larger Hull bar and buff chips, Power / Threat block with
// measured Threat, wave-cap readout), Deploy endless toggle + wave caps, Extinction styling, raid cycle choice, operation
// complete results. Loads after ui8.js; wraps UI.updateHUD / showMenu / showExtract / showResults.
(function (LL) {
  const UI = LL.UI, U = LL.U, G = LL.G, M = LL.Meta, I = LL.Icons, V = LL.V18;
  const S = () => LL.Save.data, esc = U.esc, fmt = U.fmt;
  const $ = id => document.getElementById(id);

  // ---------------- HUD ----------------
  // One writer per value: the base (ui.js) and v1.5 (ui6.js) updaters ran on separate 6-frame counters and wrote the Power
  // value in two formats (raw 7-digit integer vs "4.81M"), so at 1M+ the readout flickered between widths and the strip
  // re-flowed and clipped. ui.js now formats through U.fmt; this layer owns the final text and only writes on change.
  const last = {};
  const put = (id, v, prop) => { if (last[id] === v) return; const el = $(id); if (!el) return; last[id] = v; if (prop === 'html') el.innerHTML = v; else el.textContent = v; };
  let built = false;
  function build() {
    const hud = $('hud'); if (!hud || !hud.classList) return; built = true;
    hud.classList.add('v18');
    const tl = $('hud-tl'), hp = tl && tl.querySelector && tl.querySelector('.hpwrap');
    if (hp && hp.insertAdjacentHTML && !$('hud-hphead')) hp.insertAdjacentHTML('beforebegin', '<div id="hud-hphead"><b id="hud-oplbl"></b><span id="hud-hpnum"></span></div>');
    const pt = $('hud-pt') || ($('hud-power') && $('hud-power').parentNode);
    if (pt && pt.insertAdjacentHTML && !$('hud-tnum')) $('hud-threat').insertAdjacentHTML('afterend', '<em id="hud-tnum"></em>');
    const wv = $('hud-wave') && $('hud-wave').parentNode;
    if (wv && wv.insertAdjacentHTML && !$('hud-wcap')) { wv.id = 'hud-wv'; $('hud-wave').insertAdjacentHTML('afterend', '<i id="hud-wcap"></i>'); }
  }
  const baseHUD = UI.updateHUD;
  let fr = 0;
  UI.updateHUD = () => {
    baseHUD();
    if (G.state === 'menu' || !G.player || !G.stats) return;
    if (!built) build();
    const P = G.player;
    if (!LL.C26) put('hud-hpnum', fmt(Math.max(0, P.hp)) + ' / ' + fmt(P.maxHp)); // v2.6.0: hud26.js writes it
    if (fr++ % 6) return;
    if (!LL.C26) put('hud-oplbl', (G.op ? G.op.name : '') + '  LV ' + P.lvl);
    // wave + cap
    const cap = V.cap(), endless = V.endless();
    put('hud-wcap', G.dg ? '' : G.mode === 'raid' ? 'CYCLE ' + ((G.v18 ? G.v18.cycle : 0) + 1) : cap ? (endless ? (G.wave > cap ? 'ENDLESS' : '/ ' + cap + ' ∞') : '/ ' + cap) : '');
    // Power / Threat: same numbers the badge compares
    const tn = LL.V20 ? LL.V20.threatNow() : null; // v2.0.0: measured against the fight (boss clock / field Hull), never pre-run Power
    const pw = tn ? tn.p : M.power(G.stats);
    const t = tn ? tn.t : G.mode === 'raid' ? M.raidReadout(M.power(M.preRunStats())).t : M.threatV(G.wave, G.run.pushes);
    const [tl, tc] = M.threatLabel(pw, t);
    put('hud-power', fmt(pw)); put('hud-threat', tl); put('hud-tnum', fmt(t));
    const th = $('hud-threat'); if (th && th.style && last.tc !== tc) { last.tc = tc; th.style.color = tc; }
    const pt = $('hud-pt'); if (pt && pt.setAttribute) pt.setAttribute('title', 'Power ' + fmt(pw) + ' vs Threat ' + fmt(t) + ' (' + (pw / Math.max(1, t)).toFixed(2) + '×). ' + (V.live() ? 'Threat is measured: Hull the field puts out per second against the damage you deal.' : 'Threat estimate (wave formula' + (G.v18 && G.v18.hpA > 1.01 ? ' × Threat Lock' : '') + ').'));
    const lock = G.v18 && G.v18.hpA > 1.05;
    const hud = $('hud'); if (hud && hud.classList) { hud.classList.toggle('locked', !!lock); hud.classList.toggle('ext', S().settings.difficulty === 'extinction'); }
  };
  // Threat Lock chip (shown with the class / set chips)
  const baseBuffs = UI.extraBuffs;
  UI.extraBuffs = (out, chip) => {
    if (baseBuffs) baseBuffs(out, chip);
    const R = G.v18; if (!R) return;
    if (R.hpA > 1.05) out.push(chip('#e8483a', I.svg('hud_power'), 'THREAT LOCK', '×' + fmt(R.hpA) + ' Hull', Math.min(1, Math.log10(R.hpA) / 4), S().settings.difficulty === 'extinction'));
    if (V.endless() && V.cap() && G.wave > V.cap()) out.push(chip('#f2c14e', I.svg('hud_wave'), 'ENDLESS', 'W+' + (G.wave - V.cap()), Math.min(1, (G.wave - V.cap()) / 30), true));
  };

  // ---------------- Deploy: endless toggle + caps ----------------
  const capTxt = m => m === 'sector' ? 'Ends on the wave 30 commander. +6 Keys, +10 Designs, Scrap ×1.5.' : m === 'swarm' ? 'Ends on the wave 50 commander.' : '';
  const baseMenu = UI.showMenu;
  UI.showMenu = UI.showPrep = (...a) => {
    baseMenu(...a);
    const sv = S(), m = sv.settings.mode, panel = document.querySelector && document.querySelector('#screens .dep3 .dpanel');
    if (!panel || !panel.insertAdjacentHTML) return;
    if (m === 'sector' || m === 'swarm') {
      panel.insertAdjacentHTML('beforeend', '<div class="endl' + (sv.settings.endless ? ' on' : '') + '"><button class="tgl btnlike' + (sv.settings.endless ? ' on' : '') + '" data-act="toggleEndless"><span class="sw"></span><span class="tl"><b>Endless</b><small>Waves keep coming and scale to your damage output.</small></span></button>' +
        '<div class="capnote"><span class="capw num">' + (sv.settings.endless ? '∞' : m === 'sector' ? '30' : '50') + '</span><small>' + (sv.settings.endless ? 'Loot multiplier climbs with each push.' : capTxt(m)) + '</small></div></div>');
    } else if (m === 'raid') {
      panel.insertAdjacentHTML('beforeend', '<div class="endl on"><div class="capnote"><span class="capw num">∞</span><small>Raid Cycles: bank each boss, then extract or fight the next one.</small></div></div>');
    }
    if (sv.settings.difficulty === 'extinction') { const d = document.querySelector('#screens .dep3'); if (d && d.classList) d.classList.add('ext'); }
  };
  Object.assign(UI.A, {
    toggleEndless: () => { const st = S().settings; st.endless = !st.endless; LL.Save.save(); LL.Audio.play('click'); UI.showMenu(); }
  });

  // ---------------- Extract: completed operation, raid cycles ----------------
  const stat = (l, v, c) => '<div class="stile' + (c ? ' ' + c : '') + '"><label>' + l + '</label><b class="num">' + v + '</b></div>';
  // v2.0.6: Boss Rush has its own wording for the choice after each boss
  const NEXT_KIND = { raid: 'raid boss', apex: 'apex commander', cmd: 'commander' };
  const rushExtract = () => {
    const R = G.run, n = Math.max(1, G.rush.n), nx = NEXT_KIND[LL.M19.kind(n + 1)];
    UI.h.show('<div class="frame mid modal3 raidx"><div class="mhead"><h2>Boss ' + n + ' Destroyed</h2><span class="note">Boss Rush · next: ' + nx + '</span></div>' +
      '<div class="stiles">' + stat('Bosses down', R.bossKills, 'gold') + stat('Run Scrap', fmt(R.scrap)) + stat('Gear', R.gear.length) + stat('Loot ×', R.mult.toFixed(2), 'gold') + '</div>' +
      '<div class="xchoice"><button class="xc safe" data-act="extract"><b>Extract</b><small>End the rush and bank all gear, scrap and account XP.</small></button>' +
      '<button class="xc risk" data-act="push"><b>Next Boss</b><small>Boss ' + (n + 1) + ' is ' + (nx[0] === 'a' ? 'an ' : 'a ') + nx + '. Loot ×' + (R.mult * 1.25).toFixed(2) + '. If you die, you lose all unbanked gear and 75% of scrap.</small></button></div></div>', 'soft');
  };
  const baseExtract = UI.showExtract;
  UI.showExtract = () => {
    if (G.v18 && G.v18.complete) { G.endRun('extract'); return; }
    if (G.rush) return rushExtract();
    if (G.mode !== 'raid' || !G.v18) return baseExtract();
    const R = G.run, n = G.v18.cycle, pays = G.v18.raidPays;
    const sum = V.merge(pays.length ? pays : [{ won: false, frac: 0, tier: G.raid.tier, scrap: 0, designs: 0, keys: 0, items: [], bank: { kept: [], salvaged: [], scrap: 0 } }]);
    UI.h.show('<div class="frame mid modal3 raidx"><div class="mhead"><h2>Raid Boss Destroyed</h2><span class="note">' + esc(G.raid.tier.name) + ' · Cycle ' + n + ' secured</span></div>' +
      '<div class="stiles">' + stat('Cycles', n, 'gold') + stat('Raid Scrap', '+' + fmt(sum.scrap)) + stat('Designs', '+' + sum.designs) + stat('Keys', '+' + sum.keys, 'gold') + stat('Loot ×', R.mult.toFixed(2), 'gold') + '</div>' +
      '<label class="cap">Banked this raid</label><div class="note">' + sum.bank.kept.length + ' items kept' + (sum.bank.salvaged.length ? ', ' + sum.bank.salvaged.length + ' auto-salvaged' : '') + ((R.parts || []).length ? ', ' + R.parts.length + ' Tech-Parts' : '') + '. Everything above is already in your Armory.</div>' +
      '<div class="xchoice"><button class="xc safe" data-act="extract"><b>Extract</b><small>Leave with every cycle banked.</small></button>' +
      '<button class="xc risk" data-act="push"><b>Next Raid Cycle</b><small>Next boss in the roster at ×' + Math.pow(V.RAID_CYCLE.hp, n).toFixed(2) + ' Hull, ×' + Math.pow(V.RAID_CYCLE.dmg, n).toFixed(2) + ' damage. Loot ×' + (R.mult * 1.25).toFixed(2) + '. Falling keeps every banked cycle; only the current boss\'s share is partial.</small></button></div></div>', 'soft');
  };
  const baseResults = UI.showResults;
  UI.showResults = r => {
    const x = G.v18 && G.v18.report; if (x) Object.assign(r, x);
    baseResults(r);
    const h = document.querySelector && document.querySelector('#screens .res3 .mhead h2');
    if (!h) return;
    if (r.complete) { h.textContent = 'Operation Complete'; const f = h.closest && h.closest('.res3'); if (f && f.classList) { f.classList.add('win', 'opdone'); f.classList.remove('loss'); } }
    else if (r.raid && r.raid.cycles > 0) h.textContent = 'Raid Extracted · ' + r.raid.cycles + ' Cycle' + (r.raid.cycles > 1 ? 's' : '');
    else if (r.endless && r.cap && r.wave > r.cap) h.textContent = (r.kind === 'extract' ? 'Endless Extraction' : 'Endless Run Ended') + ' · Wave ' + r.wave;
  };

  // ---------- v1.8 Tier 2: Dungeon pick modal (Requisition Cache, Elite Den, Black Market, Reinforced Bulkheads) ----------
  UI.showAugPick = () => {
    const G = LL.G, dg = G.dg, pk = dg && dg.pick; if (!pk) return;
    const esc = UI.h.esc, aug = dg.aug || {};
    const TITLE = { cache: 'Requisition Cache', elite: 'Elite Den Spoils', market: 'Black Market', bulkheads: 'Bulkhead Requisition' };
    const cards = pk.opts.map((o, i) => {
      if (pk.kind === 'market') return '<button class="card aug18' + (o.ok ? '' : ' locked') + '" data-act="shrinePick" data-id="' + i + '"' + (o.ok ? '' : ' disabled') + '><div class="kind">' + (i + 1) + ' · Contraband</div><div class="name">' + esc(o.name) + '</div><div class="desc">' + esc(o.desc) + '</div><div class="acost' + (o.ok ? '' : ' short') + '">' + o.cost + ' run Scrap</div></button>';
      const a = LL.AUGMENTS[o.aug], n = aug[o.aug] || 0;
      const pips = Array.from({ length: a.max }, (_, k) => '<i class="' + (k < n ? 'on' : k === n ? 'nx' : '') + '"></i>').join('');
      return '<button class="card aug18" data-act="shrinePick" data-id="' + i + '"><div class="kind">' + (i + 1) + ' · ' + esc(a.tag) + '</div><div class="name">' + esc(a.name) + '</div><div class="desc">' + esc(a.desc) + '</div><div class="apips">' + pips + '</div></button>';
    }).join('');
    const held = Object.entries(aug).filter(([, n]) => n).map(([k, n]) => '<span class="achip">' + esc(LL.AUGMENTS[k].name) + (n > 1 ? ' <b>×' + n + '</b>' : '') + '</span>').join('');
    const cond = LL.C18.cond();
    UI.h.show('<div class="frame wide aug18f"><div class="row spread"><h2>' + TITLE[pk.kind] + '</h2><div class="acct">Run scrap <b>' + G.run.scrap + '</b>' + (pk.left > 1 ? ' · Picks left <b>' + pk.left + '</b>' : '') + '</div></div>' +
      (cond && !cond.none ? '<p class="note"><b class="fcond">' + esc(cond.name) + '</b> ' + esc(cond.desc) + '</p>' : '<p class="note">Run Augments last until the expedition ends and stack up to their cap.</p>') +
      '<div class="cards shrine3">' + cards + '</div>' + (held ? '<div class="aheld">' + held + '</div>' : '') +
      '<div class="row" style="margin-top:12px"><button class="btn" data-act="shrineLeave">' + (pk.kind === 'market' ? 'Leave the market (Esc)' : 'Skip (Esc)') + '</button></div></div>');
  };
})(window.LL);

// LAST LIGHT v0.3 — level-up drafts (3 cards, scrap reroll) + Survivor.io-style evolution gating
(function (LL) {
  const U = LL.U, G = LL.G;
  const D = LL.Drafts = { current: [] };

  const ownedW = id => G.weapons.find(w => w.id === id);
  D.CHOICES = 5;
  D.choices = () => D.CHOICES + (LL.Loadout.perk('optics', 'tac') ? 1 : 0) + (D.extraCards ? D.extraCards() : 0); // Optics Tactical: Expanded Brief
  D.rerollCost = () => G.freeRerolls > 0 ? 0 : Math.max(5, 15 + 10 * G.rerolls - G.meta.rerollDisc);
  D.key = o => o.kind + ':' + (o.id || '');
  // Is an option still applicable to the current build? (used to keep locked cards honest)
  D.valid = o => {
    const w = o.id && ownedW(o.id);
    switch (o.kind) {
      case 'evo': return !!(w && D.evoReady(w));
      case 'wup': return !!(w && !w.evo && w.lv < LL.MAX_LV);
      case 'wnew': return !w && G.weapons.length < LL.MAX_WEAPONS;
      case 'pup': return (G.passives[o.id] || 0) > 0 && G.passives[o.id] < LL.MAX_LV;
      case 'pnew': return !G.passives[o.id] && Object.keys(G.passives).length < LL.MAX_PASSIVES;
      case 'syn': return !G.syn.has(o.id);
      default: return true;
    }
  };

  // Evolution is offered when weapon is Lv.5 AND its paired passive is held (any level).
  D.evoReady = w => (!w.evo || w.proc > 0) && w.lv >= LL.MAX_LV && (G.passives[LL.WEAPONS[w.id].pair] || 0) >= 1;

  D.options = () => {
    const evos = G.weapons.filter(D.evoReady).map(w => ({ kind: 'evo', id: w.id }));
    const pool = [];
    for (const id in LL.WEAPONS) {
      const w = ownedW(id);
      if (w) { if (!w.evo && w.lv < LL.MAX_LV) pool.push([{ kind: 'wup', id }, 3]); }
      else if (G.weapons.length < LL.MAX_WEAPONS && !LL.WEAPONS[id].sgrade && !LL.WEAPONS[id].retired) pool.push([{ kind: 'wnew', id }, 2]); // S/SS-Grade: equip-only; retired weapons never drafted
    }
    const pCount = Object.keys(G.passives).length;
    for (const id in LL.PASSIVES) {
      const lv = G.passives[id] || 0, pairOwned = LL.pairsOf(id).some(ownedW);
      if (lv >= LL.MAX_LV) continue;
      if (lv > 0) pool.push([{ kind: 'pup', id }, pairOwned ? 3.5 : 2.5]);
      else if (pCount < LL.MAX_PASSIVES) pool.push([{ kind: 'pnew', id }, pairOwned ? 3 : 2]);
    }
    for (const id in LL.SYNERGIES) if (!G.syn.has(id) && (!LL.C26 || LL.C26.offer(id))) pool.push([{ kind: 'syn', id }, 1.6]);
    if (D.weight) for (const p of pool) p[1] = D.weight(p[0], p[1]); // v2.5.0 Draft Favor
    const out = [];
    if (G.locked && D.valid(G.locked)) out.push(Object.assign({ locked: true }, G.locked));
    else if (G.locked) { const d = D.describe(G.locked); LL.UI.toast('Locked card dropped: ' + d.name + (G.locked.kind === 'wnew' ? ' (weapon slots full)' : ' (no longer valid)')); G.locked = null; }
    const N = D.choices();
    for (const e of evos) if (out.length < N && !out.some(o => D.key(o) === D.key(e))) out.push(e);
    for (let i = pool.length - 1; i >= 0; i--) if (out.some(o => D.key(o) === D.key(pool[i][0]))) pool.splice(i, 1);
    while (out.length < N && pool.length) {
      const pick = U.weighted(pool);
      out.push(pick);
      pool.splice(pool.findIndex(p => p[0] === pick), 1);
    }
    const fillers = [{ kind: 'heal' }, { kind: 'scrap' }];
    while (out.length < N && fillers.length) out.push(fillers.shift());
    return out;
  };

  // reason: 'briefing' (start-of-run / portal levels), 'level', 'bonus' (post-commander)
  D.open = reason => {
    D.reason = reason || 'level';
    const opts = D.options();
    // Endgame QoL: build maxed (only Heal/Scrap left) -> auto-pick one at random without pausing
    // v1.1: portal/briefing levels past a fully maxed build are absorbed silently (no free Scrap Caches from skipped waves)
    if (D.reason === 'briefing' && opts.every(o => o.kind === 'heal' || o.kind === 'scrap')) return;
    if (LL.Save.data.settings.autoPickMaxed && opts.every(o => o.kind === 'heal' || o.kind === 'scrap')) {
      const o = opts[Math.random() < 0.5 ? 0 : opts.length - 1]; D.current = [o];
      const d = D.describe(o); D.apply(o); LL.UI.toast('Auto-pick: ' + d.name + (o.kind === 'scrap' ? ' +' + D.scrapValue() : '')); LL.Audio.play('pickup');
      return;
    }
    if (LL.Save.data.settings.autoDraft && D.autoPick(opts)) return; // v1.2: universal auto-draft (all modes)
    G.state = 'draft';
    D.current = opts;
    LL.Audio.play('levelup');
    LL.UI.showDraft(D.current);
  };
  // Scaling Scrap card: wave, push depth, Field Salvage; difficulty/sector/Salvage Rights apply when banked
  D.scrapValue = () => Math.round(25 * (1 + 0.15 * (G.wave - 1)) * (1 + 0.25 * G.run.pushes) * (G.syn.has('fieldsalvage') ? 1.35 : 1));
  D.scrapBanked = () => Math.round(D.scrapValue() * (LL.V15 ? LL.V15.runScrapMul() : G.diff.scrap * G.sector.reward) * G.meta.scrapMul);
  // v1.2 Universal Auto-Draft: configurable priority rules (settings.autoPri order, settings.autoOff disables a rule)
  D.RULES = {
    evo: 'Weapon Evolutions',
    wup: 'Level up equipped weapons (toward Lv.5)',
    pair: 'Paired evolution support modules',
    wnew: 'New weapons (up to 6 slots)',
    syn: 'Mechanical synergy perks',
    misc: 'Stat modules, Scrap and Field Repair'
  };
  D.ruleOf = o => o.kind === 'evo' ? 'evo' : o.kind === 'wup' ? 'wup' : o.kind === 'wnew' ? 'wnew' : o.kind === 'syn' ? 'syn'
    : (o.kind === 'pup' || o.kind === 'pnew') && LL.pairsOf(o.id).some(id => ownedW(id)) ? 'pair' : 'misc';
  D.autoScore = o => {
    const st = LL.Save.data.settings, pri = st.autoPri || Object.keys(D.RULES), r = D.ruleOf(o);
    if (st.autoOff && st.autoOff[r]) return -1;
    const rank = pri.indexOf(r); if (rank < 0) return -1;
    if (st.autoSmart !== false && D.smart) return D.smart(o, pri.length - rank); // v3.0.0: smart picks (draft33.js), the order breaks close calls
    let sc = (pri.length - rank) * 100;
    if (o.kind === 'wup') sc += 5 - (ownedW(o.id).lv || 0); // push the lowest weapon toward Lv.5
    if (o.kind === 'pup' || o.kind === 'pnew') sc += o.kind === 'pup' ? 4 : 2;
    if (o.kind === 'heal') sc += G.player && G.player.hp < G.player.maxHp * 0.5 ? 8 : 0;
    if (o.kind === 'scrap') sc += 1;
    if (st.prefW && o.id === st.prefW && (o.kind === 'wnew' || o.kind === 'wup')) sc += 60; // preferred weapon tag
    if (st.prefP && o.id === st.prefP && (o.kind === 'pnew' || o.kind === 'pup')) sc += 60; // preferred module tag
    return sc;
  };
  D.autoIndex = opts => { let bi = -1, bs = -1; opts.forEach((o, i) => { const s2 = D.autoScore(o); if (s2 > bs) { bs = s2; bi = i; } }); return bi; };
  D.autoDraft = n => { const got = []; for (let i = 0; i < n; i++) { const opts = D.options(); if (opts.every(o => o.kind === 'heal' || o.kind === 'scrap')) break; const bi = D.autoIndex(opts); if (bi < 0) break; const o = opts[bi]; got.push(D.describe(o).name); D.apply(o); } return got; }; // stops once the build is maxed

  D.autoPick = opts => {
    const bi = D.autoIndex(opts); if (bi < 0) return false; // every offered card belongs to a disabled rule: hand the pick to the player
    const o = opts[bi], d = D.describe(o); D.current = [o]; D.apply(o);
    LL.UI.toast('Auto-draft: ' + d.name + (o.kind === 'scrap' ? ' +' + D.scrapValue() : '')); if (o.kind !== 'evo') LL.Audio.play('pickup');
    return true;
  };
  // HUD / draft-screen toggle; turning it on mid-draft resolves the open draft immediately
  D.toggleAuto = () => {
    const st = LL.Save.data.settings; st.autoDraft = !st.autoDraft; LL.Save.save();
    LL.UI.toast('Auto-draft ' + (st.autoDraft ? 'ON' : 'OFF')); LL.Audio.play('ui');
    if (st.autoDraft && G.state === 'draft' && D.current.length && D.autoPick(D.current)) { G.state = 'run'; LL.UI.closeDraft(); }
    if (LL.UI.hudAuto) LL.UI.hudAuto();
  };
  D.reroll = () => {
    const cost = D.rerollCost(), acc = LL.Save.data.account;
    if (G.freeRerolls > 0) G.freeRerolls--;
    else if (G.run.scrap >= cost) { G.run.scrap -= cost; G.rerolls++; } // unbanked run scrap first
    else if (G.run.scrap + acc.scrap >= cost) { acc.scrap -= cost - G.run.scrap; G.run.scrap = 0; G.rerolls++; LL.Save.save(); }
    else { LL.Audio.play('deny'); return false; }
    D.current = D.options();
    LL.Audio.play('ui');
    LL.UI.showDraft(D.current);
    return true;
  };

  D.canReroll = () => G.freeRerolls > 0 || G.run.scrap + LL.Save.data.account.scrap >= D.rerollCost();
  D.toggleLock = i => {
    const o = D.current[i]; if (!o || o.kind === 'heal' || o.kind === 'scrap') return;
    G.locked = G.locked && D.key(G.locked) === D.key(o) ? null : { kind: o.kind, id: o.id };
    D.current.forEach(c => c.locked = !!(G.locked && D.key(c) === D.key(G.locked)));
    LL.UI.showDraft(D.current);
  };
  D.choose = i => {
    const o = D.current[i]; if (!o) return;
    D.apply(o);
    G.state = 'run';
    LL.UI.closeDraft();
  };
  D.apply = o => {
    if (G.locked && D.key(G.locked) === D.key(o)) G.locked = null;
    const P = G.player;
    if (o.kind === 'evo') {
      const w = ownedW(o.id); w.evo = true; w.proc = 0; w.mythic = false; w.cd = 0; w.burstLeft = 0;
      const ev = LL.EVOLVED[LL.WEAPONS[o.id].evo];
      LL.Audio.play('evolve'); LL.UI.banner('EVOLVED — ' + ev.name.toUpperCase(), 2);
      LL.FX.ring(P.x, P.y, ev.color, 10, 320, 0.8, 8); LL.FX.burst(P.x, P.y, ev.color, 50, 2.2, 0.8, 3); G.shake(8);
    } else if (o.kind === 'wup') ownedW(o.id).lv++;
    else if (o.kind === 'wnew') { const nw = G.makeWeapon(o.id); if (LL.Loadout.unique('apex01')) nw.lv = 2; G.weapons.push(nw); } // APEX-01: +1 starting level
    else if (o.kind === 'pup') G.passives[o.id] = Math.min(LL.MAX_LV, (G.passives[o.id] || 0) + 1);
    else if (o.kind === 'pnew') G.passives[o.id] = LL.Loadout.unique('apex01') ? 2 : 1;
    else if (o.kind === 'syn') { G.syn.add(o.id); LL.Audio.play('perk'); }
    else if (o.kind === 'heal') { G.heal(P.maxHp * 0.4); LL.Status.pCleanse(); }
    else if (o.kind === 'scrap') G.run.scrap += D.scrapValue();
    G.recalc();
  };

  // Pairing line: [Weapon Lv.5] + [Passive] = [Evolved], with live status marks
  // v1.1: pairing rendered as styled badges with vector icons: [weapon] + [module] -> [evolved]. No raw brackets/markdown.
  D.pairHTML = wid => {
    const wd = LL.WEAPONS[wid], pd = LL.PASSIVES[wd.pair], ev = LL.EVOLVED[wd.evo];
    const w = G.weapons ? ownedW(wid) : null, plv = (G.passives && G.passives[wd.pair]) || 0;
    return D.recipeHTML(wid, { wOk: !!(w && (w.lv >= 5 || w.evo)), pOk: plv > 0, live: !!G.weapons });
  };
  D.recipeHTML = (wid, o = {}) => {
    const wd = LL.WEAPONS[wid], pd = LL.PASSIVES[wd.pair], ev = LL.EVOLVED[wd.evo], I = LL.Icons, esc = LL.U.esc;
    const st = k => o.live ? (k ? ' ok' : ' no') : '';
    return '<div class="recipe"><span class="rb w' + st(o.wOk) + '" style="--bc:' + wd.color + '">' + I.weapon(wid) + '<b>' + esc(wd.name) + '</b><i>Lv.5</i></span><span class="rop">+</span>' +
      '<span class="rb p' + st(o.pOk) + '">' + I.passive(pd.id) + '<b>' + esc(pd.name) + '</b></span><span class="rop">' + I.svg('arrow') + '</span>' +
      '<span class="rb e" style="--bc:' + ev.color + '">' + I.weapon(wid, true) + '<b>' + esc(ev.name) + '</b></span></div>';
  };

  D.describe = o => {
    if (o.kind === 'evo') {
      const wd = LL.WEAPONS[o.id], ev = LL.EVOLVED[wd.evo];
      return { evo: true, kind: 'Weapon Evolution', name: ev.name, lv: 'EVOLVE', desc: ev.desc, pair: D.pairHTML(o.id) };
    }
    if (o.kind === 'wup' || o.kind === 'wnew') {
      const wd = LL.WEAPONS[o.id], w = ownedW(o.id), nl = w ? w.lv + 1 : 1;
      return { kind: wd.cls || 'Weapon', name: wd.name, lv: o.kind === 'wnew' ? 'NEW · Lv.1' : 'Lv.' + (nl - 1) + ' → Lv.' + nl, desc: (o.kind === 'wnew' ? wd.desc + ' ' : '') + wd.lvText[nl] + ' Fires alongside your other weapons.', pair: D.pairHTML(o.id) };
    }
    if (o.kind === 'pup' || o.kind === 'pnew') {
      const pd = LL.PASSIVES[o.id], lv = (G.passives[o.id] || 0) + 1;
      return { kind: 'Support Module · ' + pd.tag, name: pd.name, lv: o.kind === 'pnew' ? 'NEW · Lv.1' : 'Lv.' + (lv - 1) + ' → Lv.' + lv, desc: pd.desc, pair: LL.pairsOf(o.id).filter(id => !LL.WEAPONS[id].sgrade || (G.weapons && ownedW(id))).filter(id => !LL.WEAPONS[id].retired || (G.weapons && ownedW(id))).map(D.pairHTML).join('') || '<div class="recipe none">No evolution pairing: general support.</div>' };
    }
    if (o.kind === 'syn') return { kind: LL.SYNERGIES[o.id].chain !== undefined ? 'Kill chain upgrade' : 'Synergy · Mechanic', name: LL.SYNERGIES[o.id].name, lv: 'ONE-TIME', desc: LL.SYNERGIES[o.id].desc, pair: '' };
    if (o.kind === 'heal') return { kind: 'Supply', name: 'Field Repair', lv: '', desc: 'Restore 40% max HP and clear all debuffs.', pair: '' };
    return { kind: 'Supply', name: 'Scrap Cache', lv: '', desc: '+' + D.scrapValue() + ' Scrap (≈' + D.scrapBanked() + ' once banked with difficulty and sector multipliers). Scales with wave and push depth.', pair: '' };
  };
})(window.LL);

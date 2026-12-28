// VECTOR WARFARE v1.7 — game systems (LL.V17): BASELINE class, SAPPER buff, linear difficulty ladder, crate lineup without the
// Standard Field Crate, weapon buffs, Handcrafted rules, two command sets (VX Command Protocol, Meridian Triad), 2-of-a-kind
// Twin Fusion, per-item Astral respec, Tech-Part auto-fit. SSS grade data lives in defs.js (LL.GRADES.sss / LL.Grade).
(function (LL) {
  const G = LL.G, U = LL.U, FX = LL.FX, St = LL.Status, L = LL.Loadout, M = LL.Meta, TP = LL.TechParts, Gear = LL.Gear;
  const S = () => LL.Save.data;
  const play = (n, a) => LL.Audio.play(n, a);
  const RI = r => LL.RARITIES.indexOf(r);
  const V = LL.V17 = {};

  // =====================================================================================================
  // Operators: BASELINE (placeholder, ±0% everything) and SAPPER +15% damage multiplier
  // =====================================================================================================
  const ops = {};
  ops.baseline = { id: 'baseline', name: 'RIFLEMAN', rig: 'Standard Issue', color: '#9aa0a6', unlockLv: 1, cost: 0, weapon: null, r: 14,
    desc: 'Standard-issue rig. No bonuses and no trade-offs: ±0% to every stat.', trait: 'None. A clean reference loadout for testing gear and builds.' };
  for (const [k, o] of Object.entries(LL.OPERATORS)) ops[k] = o; // BASELINE first in menus, save ids unchanged
  LL.OPERATORS = ops;
  if (LL.OP_PROFILE) LL.OP_PROFILE.baseline = [2, 2, 2, 2];
  LL.OPERATORS.sapper.desc = '+15% damage, +30% explosion damage, +20% area. −10% Fire Rate.';
  const baseBonus = M.bonus;
  M.bonus = () => { const b = baseBonus(); if (b.opId === 'sapper') b.dmgMul *= 1.15; return b; };
  const basePow = L.powerMods;
  L.powerMods = (...a) => { const p = basePow(...a); if (M.operator().id === 'sapper') p.off *= 1.15; return p; };

  // =====================================================================================================
  // Difficulty ladder (Frost: Hard felt like Medium, then a huge jump to Extreme and a big jump to Cataclysmic).
  // Effective hostile Hull at wave 1 (hp / (1 − plating)): 1 · 3.5 · 7.3 · 13.2 (was 1 · 1.6 · 10.6 · 48).
  // Per-wave growth 0 · 1.5% · 3% · 4.5% (was 0 · 0 · 4% · 6%). Damage 1 · 1.3 · 1.6 · 1.9. Commander Hull ×1 · 1.8 · 3 · 4.5.
  // =====================================================================================================
  const D = LL.DIFFICULTIES;
  Object.assign(D.standard, { hp: 1, spd: 1, spawn: 1, dmg: 1, boss: 1, armor: 0.26, hostArmor: 0, grow: 0, elite: 0, scrap: 1, xp: 1, luck: 1, desc: 'Baseline pressure.' });
  Object.assign(D.veteran, { hp: 3.3, spd: 1.06, spawn: 1.25, dmg: 1.3, boss: 1.8, armor: 0.32, hostArmor: 0.05, grow: 0.015, elite: 0.03, scrap: 1.6, xp: 1.45, luck: 1.3, desc: '3.5× hostile Hull, 5% plating, hulls grow 1.5% per wave.' });
  Object.assign(D.overdrive, { hp: 6.4, spd: 1.12, spawn: 1.5, dmg: 1.6, boss: 3, armor: 0.38, hostArmor: 0.12, grow: 0.03, elite: 0.06, scrap: 2.3, xp: 1.9, luck: 1.6, desc: 'For S-Grade loadouts. 7× hostile Hull, 12% plating, hulls grow 3% per wave.' });
  Object.assign(D.cataclysm, { hp: 10.8, spd: 1.18, spawn: 1.75, dmg: 1.9, boss: 4.5, armor: 0.44, hostArmor: 0.18, grow: 0.045, elite: 0.09, scrap: 3, xp: 2.4, luck: 2, desc: 'Endgame for Mythic / SS builds. 13× hostile Hull, 18% plating, hulls grow 4.5% per wave.' });
  if (LL.V13) {
    LL.V13.dgComp = { standard: 1, veteran: 1, overdrive: Math.pow(3 / D.overdrive.hp, 0.6), cataclysm: Math.pow(5.5 / D.cataclysm.hp, 0.6) };
    LL.V13.floor = { standard: 1.28, veteran: 1.3, overdrive: 1.34, cataclysm: 1.4 };
    LL.V13.sanctum = { standard: 1.5, veteran: 1.7, overdrive: 1.9, cataclysm: 2.2 };
  }
  if (LL.BOSS_V12) LL.BOSS_V12.adapt = { standard: 0.55, veteran: 0.6, overdrive: 0.65, cataclysm: 0.7 };

  // =====================================================================================================
  // Supply crates: Standard Field Crate removed; Ordnance becomes the entry crate, odds rebalanced
  // =====================================================================================================
  delete LL.CRATES.field;
  Object.assign(LL.CRATES.ordnance, { name: 'Ordnance Supply Crate', scrap: 240, scrap10: 2150, weaponChance: 0.75, designs: 3,
    odds: { common: 22, rare: 44, epic: 26, legendary: 6.5, mythic: 1.5 }, desc: 'Entry requisition. 75% weapon blueprints and +3 Weapon Designs per pull.' });
  Object.assign(LL.CRATES.sgrade, { name: 'S-Grade Military Crate', odds: { common: 0, rare: 46, epic: 37, legendary: 13.5, mythic: 3.5 } });
  Object.assign(LL.CRATES.vault, { name: 'Apex Vault', odds: { common: 0, rare: 0, epic: 36, legendary: 47, mythic: 17 } });
  V.CRATE_ORDER = ['ordnance', 'sgrade', 'vault'];

  // =====================================================================================================
  // Weapons: older base weapons +25% damage, newer S / SS weapons +10% (levels and evolutions). Null Meridian unchanged.
  // =====================================================================================================
  const buff = (id, k) => {
    const w = LL.WEAPONS[id]; if (!w || w.v17) return; w.v17 = true;
    if (w.lv) for (let i = 1; i < w.lv.length; i++) if (w.lv[i] && w.lv[i].dmg) w.lv[i].dmg = Math.round(w.lv[i].dmg * k * 10) / 10;
    const e = w.evo && LL.EVOLVED[w.evo]; if (e && !e.v17 && e.dmg) { e.v17 = true; e.dmg = Math.round(e.dmg * k * 10) / 10; }
  };
  V.OLD = ['pulse', 'scatter', 'tri', 'orbit', 'arcwelder', 'razor', 'cryo', 'magspike', 'ionbeacon', 'seeker', 'repulsor'];
  V.NEW = ['voidcore', 'glaive', 'chrono', 'mortar', 'sovereign', 'cataclysm'];
  V.OLD.forEach(id => buff(id, 1.25)); V.NEW.forEach(id => buff(id, 1.1));
  LL.WEAPON_FAM.nullmeridian = ['rail', 'gravity', 'plasma']; // bug fix: Null Meridian had no family, so only "any" Tech-Parts fit

  // =====================================================================================================
  // Handcrafted: Mythic Uniques, set pieces, named kits, SS / SSS items. SS / SSS weapon stat rolls get the SS quality floor.
  // =====================================================================================================
  V.handcrafted = it => !!it && it.slot !== 'charm' && (Gear.isNamed(it) || !!it.unique || !!it.set || LL.Grade.isSS(it));
  const baseHand = Gear.handcraft;
  Gear.handcraft = (it, fresh) => {
    baseHand(it, fresh);
    if (!it || it.slot === 'charm') return it;
    if (it.slot === 'weapon' && LL.Grade.isSS(it)) for (const s of it.stats || []) s.q = Math.max(s.q, 0.8);
    if (Array.isArray(it.fzx) && it.fzx.length) it.mods = [...new Set([...(it.mods || []), ...it.fzx.filter(m => LL.MODS[m])])];
    return it;
  };

  // =====================================================================================================
  // Command sets (counted from equipped items, not item.set, so SS gear / Uniques never lose their identity)
  //   VX Command Protocol: SS-Grade equipment or Mythic Uniques (Core, Plating, Thruster, Gauntlets, Optics) → 2 / 4 pieces
  //   Meridian Triad: VX-99 Null Meridian + VX-54 Breaker Fists + VX-65 Overwatch Array → 1 / 2 / 3 pieces
  // =====================================================================================================
  LL.CMD_SETS = {
    // v1.9 (Frost): the SS weapons VX-00 Sovereign / VX-09 Cataclysm join VX Command Protocol (6 pieces, bonuses at 4 | 6);
    // VX-100 Terminus Array (SSS Ultimate) joins the Meridian Triad as its 4th piece.
    vxcmd: { name: 'VX Command Protocol', color: '#ff4d6d', icon: 'vxcmd', max: 6, tiers: [4, 6], src: 'SS-Grade equipment or Mythic Uniques (Core, Plating, Thruster, Gauntlets, Optics) and an SS-Grade Primary: VX-00 Sovereign or VX-09 Cataclysm.',
      b: { 4: '+12% damage, +10% Max Hull, +25% crit damage, +6% damage reduction. Every 10s Command Uplink: +30% fire rate for 3s.', 6: '+20% damage, +10% crit chance. Uplink every 7s for 4s at +45% fire rate, and your SS Primary fires an Uplink salvo of 6 seekers (40% ATK each) when it starts.' } },
    triad: { name: 'Meridian Triad', color: '#e8183a', icon: 'triad', max: 4, tiers: [1, 2, 3, 4], src: 'VX-99 Null Meridian (weapon), VX-54 Breaker Fists (gauntlets), VX-65 Overwatch Array (optics), VX-100 Terminus Array (Siege Core).',
      pieces: [['weapon', 'VX-99 Null Meridian'], ['gauntlets', 'VX-54 Breaker Fists'], ['optics', 'VX-65 Overwatch Array'], ['ultimate', 'VX-100 Terminus Array']],
      b: { 1: '+8% damage, +10% crit damage.', 2: 'Crits apply 1 Unmade stack. Unmade caps at 15 stacks (was 10).', 3: 'Eclipse Sentence cooldown −30%; Sentence blasts add 6 Fracture stacks. Ascendant caps at 20 stacks.', 4: 'Terminus lances apply 5 Unmade and Severed, Terminus cooldown −25%, +15% damage. Ascendant caps at 25 stacks.' } }
  };
  const eqAll = sv => { sv = sv || S(); const w = sv.inventory.find(i => i.id === sv.armory.equipped.weapon); return { w, gear: L.equippedItems(sv).filter(i => i.slot !== 'weapon') }; };
  V.vxcmdPiece = it => !!it && it.slot !== 'weapon' && it.slot !== 'charm' && ((LL.Grade.isSS(it) && it.ssg) || (it.unique && LL.UNIQUES[it.unique]));
  const ultEq = sv => { sv = sv || S(); const id = sv.armory.equipped.ultimate; return id ? sv.inventory.find(i => i.id === id) : null; };
  V.vxcmdWeapon = w => !!(w && (w.weapon === 'sovereign' || w.weapon === 'cataclysm')); // v1.9: the non-Triad SS weapons
  V.triadPieces = sv => { const { w, gear } = eqAll(sv), u = ultEq(sv); return { weapon: !!(w && w.weapon === 'nullmeridian'), gauntlets: gear.some(i => i.ssg === 'vx54'), optics: gear.some(i => i.ssg === 'vx65'), ultimate: !!(u && u.ult === 'vx100') }; };
  V.cmdCounts = sv => { const { w, gear } = eqAll(sv), t = V.triadPieces(sv); return { vxcmd: gear.filter(V.vxcmdPiece).length + (V.vxcmdWeapon(w) ? 1 : 0), triad: (t.weapon ? 1 : 0) + (t.gauntlets ? 1 : 0) + (t.optics ? 1 : 0) + (t.ultimate ? 1 : 0) }; };
  const cs = () => (G.state === 'run' && G.cmd) ? G.cmd : V.cmdCounts();

  const basePow2 = L.powerMods;
  L.powerMods = sv => {
    const p = basePow2(sv), c = V.cmdCounts(sv);
    if (c.vxcmd >= 4) { p.off *= 1.12 * 1.18; p.def *= 1.1 * 1.06; } if (c.vxcmd >= 6) { p.off *= 1.3; }
    if (c.triad >= 1) p.off *= 1.1; if (c.triad >= 2) p.off *= 1.1; if (c.triad >= 3) p.off *= 1.15; if (c.triad >= 4) p.off *= 1.2;
    return p;
  };
  const baseApply = L.applyStats;
  L.applyStats = st => {
    const c = cs();
    if (c.vxcmd >= 4) { st.maxHp = Math.round(st.maxHp * 1.1); st.critMul += 0.25; st.armor = Math.min(0.75, st.armor + 0.06); }
    if (c.vxcmd >= 6) st.crit += 0.1;
    if (c.triad >= 1) st.critMul += 0.1;
    baseApply(st);
  };
  const baseMod = L.modHit;
  L.modHit = (e, dmg, o) => {
    dmg = baseMod(e, dmg, o);
    const c = G.cmd; if (!c) return dmg;
    if (c.vxcmd >= 4) dmg *= 1.12;
    if (c.vxcmd >= 6) dmg *= 1.2;
    if (c.triad >= 1) dmg *= 1.08;
    if (c.triad >= 4) dmg *= 1.15;
    return dmg;
  };
  const baseAfter = L.afterHit;
  L.afterHit = (e, o) => {
    baseAfter(e, o);
    if (G.cmd && G.cmd.triad >= 2 && o && o.crit && e && !e.dead) St.apply(e, 'unmade', 4, 1);
    if (G.cmd && G.cmd.triad >= 3 && o && o.nmSent && e && !e.dead) { e.frac = Math.min(12, (e.fracT > G.time ? e.frac || 0 : 0) + 6); e.fracT = G.time + 5; }
  };
  const baseRate = L.rateMul;
  L.rateMul = () => baseRate() * (G.cmdUpT > G.time ? (G.cmd && G.cmd.vxcmd >= 6 ? 1.45 : 1.3) : 1);
  const baseStart = L.start;
  L.start = () => {
    baseStart();
    G.cmd = V.cmdCounts(); G.cmdUpT = 0; G.cmdUpN = 10;
    St.DEF.unmade.max = G.cmd.triad >= 2 ? 15 : 10;
    if (LL.V16 && LL.V16.ASC) LL.V16.ASC.max = G.cmd.triad >= 4 ? 25 : G.cmd.triad >= 3 ? 20 : 15;
  };
  const baseUpd = L.update;
  L.update = dt => {
    baseUpd(dt);
    const six = G.cmd && G.cmd.vxcmd >= 6;
    if (G.cmd && G.cmd.vxcmd >= 4 && (G.cmdUpN -= dt) <= 0) { G.cmdUpN = six ? 7 : 10; G.cmdUpT = G.time + (six ? 4 : 3); if (six && LL.V19 && LL.V19.uplinkSalvo) LL.V19.uplinkSalvo(); const P = G.player; FX.ring(P.x, P.y, '#ff4d6d', P.r, 120, 0.35, 4); play('keystone'); }
  };
  if (LL.V16) LL.V16.sentMul = () => (G.cmd && G.cmd.triad >= 3 ? 0.7 : 1);

  // =====================================================================================================
  // Twin Fusion: two of a kind (same rarity, grade and identity) → the better one keeps going with +1 Twin rank (max 3):
  // stat rolls take the best of both (+0.1 quality), +8% base stats per rank and one added modifier per rank (it.fzx).
  // =====================================================================================================
  V.TWIN_MAX = 3; V.TWIN_STAT = 0.08;
  V.kindKey = it => !it || it.slot === 'charm' ? null : it.slot === 'weapon' ? 'w:' + it.weapon : it.ssg ? 'ssg:' + it.ssg : it.unique ? 'u:' + it.unique : it.set ? 's:' + it.set + ':' + it.slot : 'g:' + it.slot;
  V.twinCost = it => { const g = LL.Grade.of(it), k = g === 'sss' ? 20 : g === 'ss' ? 10 : g === 's' ? 3 : 1; return Math.round(M.fuseCost(it.rarity) * 6 * k * (1 + (it.fz || 0))); };
  V.twinCheck = ids => {
    const inv = S().inventory, items = ids.map(id => inv.find(i => i.id === id)).filter(Boolean);
    if (items.length !== 2) return { ok: false, why: 'Select 2 of a kind' };
    const [a, b] = items;
    if (a.slot === 'charm' || b.slot === 'charm') return { ok: false, why: 'Charms cannot be fused' };
    if (V.kindKey(a) !== V.kindKey(b)) return { ok: false, why: a.slot === 'weapon' && b.slot === 'weapon' ? 'Both must be the same weapon' : 'Both must be the same kind of piece' };
    if (a.rarity !== b.rarity || LL.Grade.of(a) !== LL.Grade.of(b)) return { ok: false, why: 'Both must share rarity and grade' };
    const eqA = Gear.isEquipped(S(), a.id), eqB = Gear.isEquipped(S(), b.id);
    const base = eqA && !eqB ? a : eqB && !eqA ? b : ((b.fz || 0) > (a.fz || 0) || ((b.fz || 0) === (a.fz || 0) && ((b.lvl || 0) > (a.lvl || 0) || ((b.lvl || 0) === (a.lvl || 0) && b.roll > a.roll)))) ? b : a;
    const fz = Math.max(a.fz || 0, b.fz || 0);
    if (fz >= V.TWIN_MAX) return { ok: false, why: 'Already Twin-Forged ' + V.TWIN_MAX + '/' + V.TWIN_MAX };
    const cost = V.twinCost(Object.assign({}, base, { fz }));
    if (S().account.scrap < cost) return { ok: false, why: 'Need ' + U.fmt(cost) + ' Scrap', cost, items, base };
    return { ok: true, items, base, other: base === a ? b : a, fz: fz + 1, cost, twin: true };
  };
  V.twinModPool = it => {
    const have = new Set(it.mods || []);
    let pool = Gear.slotPool(it.slot, RI(it.rarity)).filter(m => !have.has(m));
    if (!pool.length) pool = (LL.SLOT_MODS[it.slot] || []).filter(m => LL.MODS[m] && !have.has(m));
    return pool;
  };
  V.twinFuse = ids => {
    const c = V.twinCheck(ids); if (!c.ok) return null;
    const sv = S(), it = c.base, o = c.other;
    for (const s of it.stats) { const q = o.stats.find(x => x.k === s.k); s.q = Math.min(1, Math.max(s.q, q ? q.q : 0) + 0.1); }
    it.lvl = Math.min(Gear.maxLvl(it), Math.max(it.lvl || 0, o.lvl || 0));
    if (it.ev || o.ev) { const e1 = it.ev || { e: 0, v: 0 }, e2 = o.ev || { e: 0, v: 0 }; it.ev = { e: Math.max(e1.e | 0, e2.e | 0), v: Math.max(e1.v | 0, e2.v | 0) }; }
    const pool = V.twinModPool(it), add = pool.length ? U.pick(pool) : null;
    it.fz = c.fz; it.fzx = (it.fzx || []).concat(add ? [add] : []).slice(0, V.TWIN_MAX);
    Gear.handcraft(it, false); it.roll = Gear.rollOf(it);
    sv.account.scrap -= c.cost;
    for (const s of LL.GEAR_SLOTS) if (sv.armory.equipped[s] === o.id) sv.armory.equipped[s] = null;
    // Tech-Parts are keyed by weapon class, so nothing to move; charms are excluded
    sv.inventory.splice(sv.inventory.indexOf(o), 1);
    if (!sv.armory.equipped.weapon) sv.armory.equipped.weapon = (sv.inventory.find(i => i.slot === 'weapon') || {}).id || null;
    LL.Save.save();
    return { it, mod: add };
  };
  const baseStatV = Gear.statValue;
  Gear.statValue = (it, s) => baseStatV(it, s) * (1 + V.TWIN_STAT * (it.fz || 0));

  // =====================================================================================================
  // Astral (E / V track) respec per item: refunds every Divine / Void Core spent on that piece
  // =====================================================================================================
  V.astralRefund = it => {
    const ev = (it && it.ev) || { e: 0, v: 0 }, sum = (arr, n) => arr.slice(0, n | 0).reduce((a, b) => a + b, 0);
    return { solar: sum(LL.SS_TRACK.solarCost, ev.e), voidc: sum(LL.SS_TRACK.voidCost, ev.v) };
  };
  V.astralRespec = id => {
    const sv = S(), it = sv.inventory.find(i => i.id === id); if (!it || !LL.Grade.isSS(it) || !it.ev) return null;
    const r = V.astralRefund(it); if (!r.solar && !r.voidc) return null;
    sv.account.solar = (sv.account.solar || 0) + r.solar; sv.account.voidc = (sv.account.voidc || 0) + r.voidc;
    it.ev = { e: 0, v: 0 }; LL.Save.save(); return r;
  };

  // =====================================================================================================
  // Tech-Part auto-fit: best fitting part per socket (highest rarity; unsocketed or already in this weapon)
  // =====================================================================================================
  V.autoFit = wid => {
    if (!LL.WEAPONS[wid]) return 0;
    const d = TP.data(); let n = 0;
    for (const k of LL.TP_SOCKETS) {
      const cur = TP.sockets(wid)[k], curP = cur && TP.find(cur);
      const cand = d.inv.filter(p => LL.TECH_PARTS[p.id].socket === k && TP.fits(p.id, wid) && (!TP.where(p.u) || p.u === cur))
        .sort((a, b) => RI(b.r) - RI(a.r) || (b.u === cur) - (a.u === cur))[0];
      if (cand && (!curP || RI(cand.r) > RI(curP.r)) && cand.u !== cur) { if (TP.equip(cand.u, wid)) n++; }
    }
    if (n) LL.Save.save();
    return n;
  };
  V.primaryWid = () => { const sv = S(), wi = sv.inventory.find(i => i.id === sv.armory.equipped.weapon); return wi && wi.weapon; };
  const baseAdd = TP.add;
  TP.add = p => { const ok = baseAdd(p); if (ok && S().settings.tpAuto) { const w = V.primaryWid(); if (w && TP.fits(p.id, w)) V.autoFit(w); } return ok; };

  // =====================================================================================================
  // Run reset + save hook
  // =====================================================================================================
  const baseNew = G.newRun;
  G.newRun = (...a) => { G.cmd = null; G.cmdUpT = 0; return baseNew(...a); };
  V.sanitize = d => {
    d.settings.tpAuto = d.settings.tpAuto === true;
    for (const it of d.inventory) {
      if (it.slot === 'charm') { delete it.fz; delete it.fzx; continue; }
      it.fz = U.clamp(Math.floor(+it.fz || 0), 0, V.TWIN_MAX); if (!it.fz) delete it.fz;
      if (Array.isArray(it.fzx)) { it.fzx = it.fzx.filter(m => LL.MODS[m]).slice(0, it.fz || 0); if (!it.fzx.length) delete it.fzx; else Gear.handcraft(it, false); } else delete it.fzx;
    }
  };
})(window.LL);

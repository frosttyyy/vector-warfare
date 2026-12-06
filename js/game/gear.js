// VECTOR WARFARE v1.2 — gear generation (slot-locked modifier pools + handcrafted named kits), stat aggregation, salvage, auto-salvage whitelist
(function (LL) {
  const U = LL.U;
  const Gear = LL.Gear = {};

  // Roll a rarity. luck multiplies weights of Epic+ (Push Deeper multiplier feeds in here). minIdx floors the result.
  Gear.rollRarity = (luck = 1, minIdx = 0) => {
    const w = [[0, 60], [1, 28], [2, 9 * luck], [3, 2.6 * luck * luck], [4, 0.4 * luck * luck * luck * (LL.Ascend ? LL.Ascend.mythicMul() : 1)]].filter(e => e[0] >= minIdx);
    return LL.RARITIES[U.weighted(w)];
  };

  // Weapon blueprint: Weapon ATK always rolled first
  Gear.makeWeapon = (rarity, wid) => {
    wid = wid || U.pick(Object.keys(LL.WEAPONS).filter(k => !LL.WEAPONS[k].sgrade && !LL.WEAPONS[k].retired)); // S-Grade only from S-Grade/Vault crates
    const it = Gear.make(rarity, 'weapon');
    if (!it.stats.some(s => s.k === 'dmg')) it.stats[0] = { k: 'dmg', q: Math.random() };
    it.stats.sort((a, b) => (b.k === 'dmg') - (a.k === 'dmg'));
    it.weapon = wid; it.name = LL.WEAPONS[wid].name; it.roll = Gear.rollOf(it);
    if (LL.WEAPONS[wid].ss) { it.grade = LL.WEAPONS[wid].sss ? 'sss' : 'ss'; it.ev = { e: 0, v: 0 }; } else if (LL.WEAPONS[wid].sgrade) it.grade = 's'; // v1.1 Equipment Grade
    return it;
  };
  Gear.make = (rarity, slot) => {
    slot = slot || U.pick(LL.GEAR_SLOTS.filter(s => s !== 'weapon'));
    const ri = LL.RARITIES.indexOf(rarity);
    const pool = U.shuffle(LL.GEAR_STATS[slot].slice());
    const fl = LL.Ascend && LL.Save.data ? LL.Ascend.rollFloor() : 0, stats = pool.slice(0, LL.RARITY_STATS[rarity]).map(([k]) => ({ k, q: fl + (1 - fl) * Math.random() }));
    const [mn, mx] = LL.RARITY_MODS[rarity];
    const nMods = U.randi(mn, mx);
    // v1.2: standard gear rolls ONLY from its slot-locked modifier pool
    const modPool = U.shuffle(Gear.slotPool(slot, ri));
    const mods = modPool.slice(0, nMods);
    const name = rarity === 'mythic' ? U.pick(LL.MYTHIC_NAMES[slot]) : U.pick(LL.MAKERS) + ' ' + U.pick(LL.SLOT_NOUN[slot]);
    let it = { id: U.uid(), slot, rarity, name, lvl: 0, stats, mods, roll: 0 };
    if (slot !== 'weapon' && LL.Loadout) it = LL.Loadout.maybeSet(it);
    Gear.handcraft(it, true);
    it.roll = Gear.rollOf(it);
    return it;
  };
  Gear.rollOf = it => it.stats.length ? Math.round(it.stats.reduce((a, s) => a + s.q, 0) / it.stats.length * 100) : 50;
  Gear.slotPool = (slot, ri) => (LL.SLOT_MODS[slot] || []).filter(m => LL.MODS[m] && LL.MODS[m].min <= ri);
  // v1.2: named Set pieces, Mythic Uniques and named Mythics carry a fixed handcrafted kit (no random modifier rolls)
  Gear.kitOf = it => {
    if (!it || it.slot === 'charm' || it.slot === 'weapon') return null;
    if (it.unique && LL.UNIQUES[it.unique]) return LL.UNIQUES[it.unique].kit || null;
    if (it.set && LL.SETS[it.set] && LL.SETS[it.set].kit) return LL.SETS[it.set].kit[it.slot] || null;
    if (it.rarity === 'mythic' && LL.MYTHIC_KITS[it.name]) return LL.MYTHIC_KITS[it.name];
    return null;
  };
  Gear.isNamed = it => !!Gear.kitOf(it);
  // fresh: new drop (random qualities allowed); otherwise a migration that keeps existing stat qualities where the key survives
  Gear.handcraft = (it, fresh) => {
    if (!it || it.slot === 'charm') return it;
    const kit = Gear.kitOf(it);
    if (kit) {
      it.mods = kit.filter(m => LL.MODS[m]).slice(0, LL.RARITY_MODS[it.rarity][1]);
      const have = {}; for (const s of it.stats || []) have[s.k] = s.q;
      it.stats = LL.GEAR_STATS[it.slot].slice(0, LL.RARITY_STATS[it.rarity]).map(([k]) => ({ k, q: have[k] !== undefined ? have[k] : fresh ? Math.random() : 0.5 }));
      if (it.unique) { // superior base-stat floor: +15–25% over standard Mythics, quality floor
        const u = LL.UNIQUE_STAT;
        if (!(it.uqb >= u.lo && it.uqb <= u.hi)) it.uqb = Math.round((u.lo + Math.random() * (u.hi - u.lo)) * 100) / 100;
        for (const s of it.stats) s.q = Math.max(s.q, u.qFloor);
      } else delete it.uqb;
    } else {
      delete it.uqb;
      // slot-lock: drop out-of-slot modifiers, refill to the same count from the slot pool (deterministic by item id)
      const pool = Gear.slotPool(it.slot, LL.RARITIES.indexOf(it.rarity)), n = Math.min((it.mods || []).length, LL.RARITY_MODS[it.rarity][1]);
      const keep = [...new Set((it.mods || []).filter(m => pool.includes(m)))].slice(0, n);
      let h = 0; for (const ch of String(it.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const rest = pool.filter(m => !keep.includes(m));
      while (keep.length < n && rest.length) keep.push(rest.splice(h++ % rest.length, 1)[0]);
      it.mods = keep;
    }
    return it;
  };

  Gear.statDef = (slot, k) => LL.GEAR_STATS[slot].find(s => s[0] === k);
  Gear.statValue = (it, s) => {
    const def = Gear.statDef(it.slot, s.k);
    return def[2] * LL.Grade.mul(it) * (it.unique ? 1 + (it.uqb || 0.2) : 1) * (0.6 + 0.4 * s.q) * (1 + LL.GEAR_LVL_STEP * (it.lvl || 0));
  };
  Gear.statText = (it, s) => {
    const def = Gear.statDef(it.slot, s.k), v = Gear.statValue(it, s);
    if (def[3] === '%') return '+' + (v * 100).toFixed(1) + '% ' + def[1];
    if (def[3] === '%-') return '-' + (v * 100).toFixed(1) + '% ' + def[1];
    return '+' + (v < 5 ? v.toFixed(1) : Math.round(v)) + ' ' + def[1];
  };
  Gear.upgradeCost = it => Math.round((22 + 16 * LL.RARITIES.indexOf(it.rarity)) * (1 + (it.lvl || 0) * 0.5) * (1 + Math.pow((it.lvl || 0) / 10, 2) * 0.35));
  Gear.designCost = it => it.slot === 'weapon' ? 1 + Math.floor((it.lvl || 0) / 3) : 0;
  Gear.maxLvl = it => LL.Grade.maxLvl(it); // v1.1: rarity cap, +10 for S-Grade, Lv.100 for SS-Grade
  Gear.canUpgrade = (it, acc) => (it.lvl || 0) < Gear.maxLvl(it) && acc.scrap >= Gear.upgradeCost(it) && acc.designs >= Gear.designCost(it);
  Gear.upgrade = (it, acc) => { if (!Gear.canUpgrade(it, acc)) return false; acc.scrap -= Gear.upgradeCost(it); acc.designs -= Gear.designCost(it); it.lvl = (it.lvl || 0) + 1; return true; };
  Gear.salvageValue = it => Math.round((6 + Math.pow(LL.RARITIES.indexOf(it.rarity) + 1, 2.2) * 6) * (1 + (it.lvl || 0) * 0.35));
  Gear.MAX_LVL = 100;
  Gear.INV_CAP = 200;
  Gear.isEquipped = (save, id) => LL.GEAR_SLOTS.some(s => save.armory.equipped[s] === id) || (save.armory.charms || []).includes(id);

  // Sum equipped gear into a flat bonus object
  Gear.aggregate = save => {
    const b = { dmg: 0, rate: 0, crit: 0, hp: 0, armor: 0, regen: 0, move: 0, dashcd: 0, pickup: 0, cdr: 0, critdmg: 0, elite: 0, projspd: 0, range: 0, mods: new Set(), weaponRarity: 'common', weapon: 'pulse' };
    for (const slot of LL.GEAR_SLOTS) {
      const id = save.armory.equipped[slot];
      const it = id && save.inventory.find(i => i.id === id);
      if (!it) continue;
      for (const s of it.stats) b[s.k] += Gear.statValue(it, s);
      for (const m of it.mods) b.mods.add(m);
      if (slot === 'weapon') { b.weaponRarity = it.rarity; b.weapon = it.weapon; }
    }
    return b;
  };

  // Whitelist / exception rules: returns true if item must be KEPT despite auto-salvage
  Gear.isException = (it, rules) => {
    if (rules.keepMods.length && it.mods.some(m => rules.keepMods.includes(m))) return true;
    const names = (rules.keepNames || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    if (names.length && names.some(n => it.name.toLowerCase().includes(n))) return true;
    if (rules.keepRollAbove > 0 && it.roll >= rules.keepRollAbove) return true;
    return false;
  };
  Gear.shouldAutoSalvage = (it, settings) => {
    const r = settings.autoSalvage;
    if (!r.enabled || !r.rarities[it.rarity]) return false;
    return !Gear.isException(it, r);
  };

  // Bank a list of items into inventory, applying auto-salvage + cap. Returns report.
  Gear.bank = (save, items) => {
    const kept = [], salvaged = [];
    let scrap = 0;
    for (const it of items) {
      if (Gear.shouldAutoSalvage(it, save.settings) || save.inventory.length >= Gear.INV_CAP) {
        salvaged.push(it); scrap += Gear.salvageValue(it);
        if (it.slot === 'weapon') { save.account.designs += Gear.designYield(it); Gear.payCores(save, it); } // same Designs/Cores rule as manual salvage
      } else { save.inventory.push(it); kept.push(it); }
    }
    save.account.scrap += scrap;
    return { kept, salvaged, scrap };
  };

  Gear.designYield = it => 1 + LL.RARITIES.indexOf(it.rarity) * 2;
  // v1.1 Relic Forge currencies: salvaging S-Grade blueprints yields Divine + Void Cores (SS-Grade refunds half its forge cost)
  Gear.coreYield = it => {
    const g = LL.Grade.fam(it), ri = LL.RARITIES.indexOf(it.rarity), lv = it.lvl || 0;
    if (g === 's') return { solar: 1 + ri, voidc: 1 + Math.floor(ri / 2) + Math.floor(lv / 10) };
    if (g === 'ss') return { solar: Math.floor(LL.SS_FORGE.solar / 2), voidc: Math.floor(LL.SS_FORGE.voidc / 2) };
    return { solar: 0, voidc: 0 };
  };
  Gear.payCores = (save, it) => { const c = Gear.coreYield(it); save.account.solar = (save.account.solar || 0) + c.solar; save.account.voidc = (save.account.voidc || 0) + c.voidc; return c; };
  Gear.salvage = (save, id) => {
    const i = save.inventory.findIndex(x => x.id === id);
    if (i < 0) return 0;
    const it = save.inventory[i];
    if (it.slot === 'weapon' && (save.armory.equipped.weapon === id || save.inventory.filter(x => x.slot === 'weapon').length <= 1)) return 0; // never strip the last/equipped weapon
    for (const s of LL.GEAR_SLOTS) if (save.armory.equipped[s] === id) save.armory.equipped[s] = null;
    if (save.armory.charms) save.armory.charms = save.armory.charms.filter(c => c !== id);
    save.inventory.splice(i, 1);
    const v = Gear.salvageValue(it);
    save.account.scrap += v;
    if (it.slot === 'weapon') { save.account.designs += Gear.designYield(it); Gear.payCores(save, it); }
    return v;
  };
})(window.LL);

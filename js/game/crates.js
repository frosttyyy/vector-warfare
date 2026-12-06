// VECTOR WARFARE v1.1 — Requisition Supply Crates (gacha): rarity pity counters + S-Grade pity / wishlist
(function (LL) {
  const U = LL.U;
  const C = LL.Crates = {};
  const S = () => LL.Save.data;

  // Payment options for opening n crates of a type. S-Grade prefers Keys, falls back to Scrap.
  C.price = (type, n) => {
    const d = LL.CRATES[type], acc = S().account;
    const scrap = n === 10 ? d.scrap10 : d.scrap * n, keys = d.keys ? (n === 10 ? d.keys10 : d.keys * n) : 0;
    if (keys && acc.keys >= keys) return { keys, scrap: 0, ok: true };
    return { keys: 0, scrap, ok: acc.scrap >= scrap };
  };
  C.roll = type => {
    const d = LL.CRATES[type], cr = S().crates;
    let r = LL.RARITIES[U.weighted(LL.RARITIES.map((k, i) => [i, d.odds[k] || 0]))];
    if (d.pity === 'vault') { // Apex Tech Vault: own Mythic pity counter
      cr.pityVault++;
      if (cr.pityVault >= LL.PITY_VAULT) r = 'mythic';
      if (r === 'mythic') cr.pityVault = 0;
    } else if (d.pity) {
      cr.pityEpic++; cr.pityMythic++;
      if (cr.pityMythic >= LL.PITY_MYTHIC) r = 'mythic';
      else if (cr.pityEpic >= LL.PITY_EPIC && LL.RARITIES.indexOf(r) < 2) r = 'epic';
      if (LL.RARITIES.indexOf(r) >= 2) cr.pityEpic = 0;
      if (r === 'mythic') cr.pityMythic = 0;
    }
    return r;
  };
  // v1.1: S-Grade is a grade, rolled independently of rarity on S-Grade / Vault crates.
  // Shared 50-pull pity (crates.pityS); a wishlisted S weapon takes WISHLIST_SHARE of every S-Grade result.
  C.sPick = () => { const w = S().crates.wishlist; return w && LL.S_WEAPONS.includes(w) && Math.random() < LL.WISHLIST_SHARE ? w : LL.U.pick(LL.S_WEAPONS); };
  C.rollS = type => {
    const ch = LL.SGRADE_CHANCE[type]; if (!ch) return null;
    const cr = S().crates; cr.pityS = (cr.pityS || 0) + 1;
    if (cr.pityS < LL.PITY_S && Math.random() >= ch) return null;
    cr.pityS = 0; return C.sPick();
  };
  C.open = (type, n) => {
    const p = C.price(type, n), save = S();
    if (!p.ok) return null;
    save.account.keys -= p.keys; save.account.scrap -= p.scrap;
    const items = [];
    for (let i = 0; i < n; i++) {
      const r = C.roll(type), sg = C.rollS(type);
      const it = !sg && Math.random() < LL.CHARM_CRATE_CHANCE ? LL.Loadout.makeCharm(r)
        : sg ? LL.Gear.makeWeapon(r, sg)
        : Math.random() < (LL.CRATES[type].weaponChance || LL.CRATE_WEAPON_CHANCE) ? LL.Gear.makeWeapon(r) : LL.Gear.make(r);
      items.push(it);
      if (save.inventory.length < LL.Gear.INV_CAP) save.inventory.push(it); else { save.account.scrap += LL.Gear.salvageValue(it); it.autoSalvaged = true; }
    }
    const designs = n * (LL.CRATES[type].designs || (type === 'sgrade' ? 2 : 1));
    save.account.designs += designs; save.crates.opened += n;
    LL.Save.save();
    return { items, designs };
  };

  // ---------- v1.1 Relic Forge: SS-Grade weapons are forged (never dropped) from Divine + Void Cores ----------
  const F = LL.Forge = {};
  F.cost = () => LL.SS_FORGE;
  F.canForge = () => { const a = S().account, c = LL.SS_FORGE; return (a.solar || 0) >= c.solar && (a.voidc || 0) >= c.voidc && a.scrap >= c.scrap && S().inventory.length < LL.Gear.INV_CAP; };
  F.forge = wid => {
    if (!LL.SS_WEAPONS.includes(wid) || !F.canForge()) return null;
    const a = S().account, c = LL.SS_FORGE;
    a.solar -= c.solar; a.voidc -= c.voidc; a.scrap -= c.scrap;
    const it = LL.Gear.makeWeapon('mythic', wid); // SS is always Mythic rarity + SS grade
    S().inventory.push(it); LL.Save.save();
    return it;
  };
  // track: 'e' (Divine, paid in Divine Cores) or 'v' (Void, paid in Void Cores)
  F.trackCost = (it, track) => {
    if (!it || !LL.Grade.isSS(it)) return null; // v1.7: SS and SSS share the E/V tracks
    const ev = it.ev || (it.ev = { e: 0, v: 0 }), r = ev[track] | 0;
    if (r >= LL.SS_TRACK.max) return null;
    return track === 'e' ? { solar: LL.SS_TRACK.solarCost[r], voidc: 0 } : { solar: 0, voidc: LL.SS_TRACK.voidCost[r] };
  };
  F.canTrack = (it, track) => { const c = F.trackCost(it, track), a = S().account; return !!c && (a.solar || 0) >= c.solar && (a.voidc || 0) >= c.voidc; };
  F.upTrack = (it, track) => {
    if (!F.canTrack(it, track)) return false;
    const c = F.trackCost(it, track), a = S().account;
    a.solar -= c.solar; a.voidc -= c.voidc; it.ev[track]++; LL.Save.save();
    return true;
  };
})(window.LL);

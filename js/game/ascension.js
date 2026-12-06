// VECTOR WARFARE v0.4 — Core Ascension (dungeon meta-prestige). Unlocks at Dungeon Depth III cleared or Account Lv.15.
// Resets Account Level/XP, Scrap and the Skill Tree; keeps Crates, Keys, Designs, Codex/progress and Legendary/Mythic gear.
(function (LL) {
  const S = () => LL.Save.data;
  const A = LL.Ascend = {};
  A.NODES = {
    amp: { name: 'Vector Amplification', desc: '+15% global damage per rank (multiplicative)', max: 10 },
    relic: { name: 'Relic Resonance', desc: '+10% Mythic drop weight and +0.1 stat-roll floor per rank', max: 5 },
    start: { name: 'Forward Deployment', desc: '+1 starting weapon level per rank', max: 3 }
  };
  A.data = () => S().ascension;
  A.rank = id => A.data().nodes[id] || 0;
  A.unlocked = () => (S().progress.dungeon.best || 0) >= 3 || S().account.level >= 15;
  A.yieldCores = () => Math.max(0, Math.floor(S().account.level / 5)); // v1.9: 1 Reset Core per 5 account levels (was 1 per 5 levels above 10)
  A.free = () => A.data().cores - Object.values(A.data().nodes).reduce((a, b) => a + b, 0);
  A.buy = id => { const n = A.NODES[id]; if (!n || A.rank(id) >= n.max || A.free() <= 0) return false; A.data().nodes[id] = A.rank(id) + 1; LL.Save.save(); return true; };
  A.ascend = () => {
    const sv = S(), got = A.yieldCores();
    if (!A.unlocked() || got <= 0) return 0;
    const keep = sv.inventory.filter(i => i.rarity === 'legendary' || i.rarity === 'mythic');
    if (!keep.some(i => i.slot === 'weapon')) { const w = sv.inventory.find(i => i.id === sv.armory.equipped.weapon) || LL.Gear.makeWeapon('common', 'pulse'); keep.unshift(w); }
    sv.inventory = keep;
    for (const s of LL.GEAR_SLOTS) if (!keep.some(i => i.id === sv.armory.equipped[s])) sv.armory.equipped[s] = null;
    if (!sv.armory.equipped.weapon) sv.armory.equipped.weapon = keep.find(i => i.slot === 'weapon').id;
    sv.account.level = 1; sv.account.xp = 0; sv.account.scrap = 60; sv.skills = {};
    A.data().cores += got; A.data().count++;
    LL.Save.save();
    return got;
  };
  // effects
  A.dmgMul = () => Math.pow(1.15, A.rank('amp'));
  A.mythicMul = () => 1 + 0.1 * A.rank('relic');
  A.rollFloor = () => Math.min(0.5, 0.1 * A.rank('relic'));
  A.startLv = () => A.rank('start');
})(window.LL);

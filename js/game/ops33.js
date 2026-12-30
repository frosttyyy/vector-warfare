// VECTOR WARFARE v3.0.0 — Operator balance and unlocks (LL.OPS33). Loads before pace28.js. Buffs only: nothing here lowers a stat.
// Vulcan leads in damage, Deadeye is second and best at crits and draws level late, the others keep their uses and lose less ground.
(function (LL) {
  const G = LL.G, L = LL.Loadout, M = LL.Meta, V = LL.V19, PK = LL.Perks17, OP = LL.OPERATORS, op = () => G.op && G.op.id;
  const X = LL.OPS33 = {};
  X.N = {
    baseline: { dmg: 1.25 }, bulwark: { dmg: 1.2 }, spectre: { dmg: 1.05 }, sapper: { dmg: 1.1 },
    deadeye: { crit: 0.08, cdmg: 0.15, oc: 0.05, n: 3, spl: 75 }, // on top of +15%, +25% and +10% (crit chance +23% in all); splinters per crit and their damage
    vulcan: { cdmg: 0.25, heat: 0.75, tier: 0.17, feed: 0.1, cap: 0.8 } // crit damage, crit damage from full Heat (was 0.45), extra damage per Overcrit tier and cooldown refund per crit at full Heat
  };
  const N = X.N;
  V.HEAT.cdmg = N.vulcan.heat;
  const bonus = M.bonus;
  M.bonus = () => { const b = bonus(), n = N[b.opId]; if (n) { if (n.dmg) b.dmgMul *= n.dmg; if (n.crit) b.crit += n.crit; if (n.cdmg) b.critMul += n.cdmg; } return b; };
  const apply = PK.apply; // one place for runs and for Power
  PK.apply = (st, pm) => { const r = apply(st, pm); if (M.operator().id === 'deadeye') st.ocChance += N.deadeye.oc; return r; };
  const tier = PK.ocTierMul; PK.ocTierMul = (st, n) => tier(st, n) * (n > 0 && op() === 'vulcan' ? 1 + N.vulcan.tier * n * V.heatK() : 1);

  // Hot feed: crits push every weapon's cooldown forward, by more the hotter the barrels are (at most ten times a second)
  const after = L.afterHit; let last = 0;
  L.afterHit = (e, o) => { after(e, o); if (!o || !o.crit || op() !== 'vulcan') return; if (last > G.time) last = 0; const k = V.heatK(); if (k > 0 && G.time - last > 0.1) { last = G.time; for (const w of G.weapons) if (w.cd > 0) w.cd = Math.max(0, w.cd - N.vulcan.feed * k); } };

  // Punch-through: hot barrels raise the most a single hit can take from a commander
  const E = LL.Enemies, gate = E.bossGate;
  E.bossGate = (e, dmg) => {
    const k = op() === 'vulcan' ? 1 + N.vulcan.cap * V.heatK() : 1; if (k === 1) return gate(e, dmg);
    const B = LL.BOSS_V12, c = B.hitCap, v = e.v20cap; B.hitCap = c * k; if (v) e.v20cap = v * k;
    try { return gate(e, dmg); } finally { B.hitCap = c; if (v) e.v20cap = v; }
  };

  // ---------------- unlocks: the stronger the Operator, the later it opens ----------------
  X.OPEN = { baseline: [1, 0], bulwark: [4, 400], spectre: [10, 1500], sapper: [18, 4000], deadeye: [26, 9000], vulcan: [35, 18000] }; // account level, or Scrap
  const OLD = { baseline: 1, deadeye: 1, vulcan: 1, bulwark: 3, spectre: 5, sapper: 8 };
  for (const k in X.OPEN) { OP[k].unlockLv = X.OPEN[k][0]; OP[k].cost = X.OPEN[k][1]; }
  LL.OPERATORS = Object.fromEntries(Object.keys(X.OPEN).concat(Object.keys(OP)).filter((k, i, a) => OP[k] && a.indexOf(k) === i).map(k => [k, OP[k]]));
  X.open = (d, a) => { const l = d && d.unlocks && d.unlocks.operators; if (l) for (const k in LL.OPERATORS) if (a.level >= LL.OPERATORS[k].unlockLv && !l.includes(k)) l.push(k); }; // stays open after a Core Ascension
  X.sanitize = (d, raw) => {
    const l = d.unlocks.operators, a = d.account, add = k => { if (LL.OPERATORS[k] && !l.includes(k)) l.push(k); }; add('baseline');
    if (raw && raw.account && !(raw.grants && raw.grants.v30ops)) { for (const k in OLD) if ((+a.level || 1) >= OLD[k] || a.pg > 0) add(k); } // a save from before keeps every Operator it could use
    if (!d.grants || typeof d.grants !== 'object') d.grants = {}; d.grants.v30ops = true; X.open(d, a);
    if (!l.includes(d.armory.operator)) d.armory.operator = 'baseline';
  };

  // ---------------- texts ----------------
  OP.baseline.desc = '+25% damage, +22.5% move speed, −20% dash cooldown, 2 dash charges. −10% Max Hull.';
  OP.bulwark.desc = '+55% Max Hull, +25% damage reduction, +34% damage, anchored (immune to slows, ice drift and recoil). −5% Move Speed.';
  OP.spectre.desc = 'No bonus Hull. +33% Move Speed, −20% Dash cooldown, +37% damage, +15% XP and Scrap. Dash phase lasts 0.6s.';
  OP.sapper.desc = OP.sapper.desc.replace('+15% damage', '+26% damage');
  OP.deadeye.desc = '+23% Crit Rate, 2.4× Crit Damage, +15% Overcrit chance, +20% Range and Projectile Speed. −8% Fire Rate.';
  OP.deadeye.trait = 'Crits fire 3 ricocheting tungsten splinters at nearby targets and refund 0.12s of every weapon cooldown.';
  OP.vulcan.desc = '+25% ATK, +20% Fire Rate, +8% Crit Rate, +60% Crit Damage, +1 projectile on every 4th volley. −10% Max Hull.';
  OP.vulcan.trait = 'Heat: Primary volleys heat the barrels. Full Heat adds +15% crit chance, +75% crit damage and +17% damage per Overcrit tier, each crit cools every weapon by 0.1s, and hits on commanders can be 80% larger. Every 15 kills: a 3.5s Barrage (+50% fire rate, 1.6× projectiles). At full Heat it vents: every hit crits, +20% Overcrit chance.';
  if (LL.OP_PROFILE) Object.assign(LL.OP_PROFILE, { baseline: [3, 2, 4, 2], deadeye: [5, 2, 2, 3], vulcan: [5, 1, 2, 2] });
})(window.LL);

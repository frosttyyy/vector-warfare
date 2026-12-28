// VECTOR WARFARE v1.9 — Tier 1 / Tier 2 systems (LL.V19). Loads after tree18.js, before drafts.js.
// Tier 1: locked gear, rules-free Fusion + Fuse All, boss damage tracking, Elite Den cap, Command XP on Results, HUD lanes.
// Tier 2: SSS forge choice (Null Meridian | Terminus) with new costs, Terminus buffs + Divine / Void tracks,
// Uplink salvo (Crown Guard 6-pc), VULCAN Heat (crit identity), SAPPER rework (Breach Engineer).
(function (LL) {
  const V = LL.V19 = {}, G = LL.G, U = LL.U, M = LL.Meta, Gear = LL.Gear, L = LL.Loadout, FX = LL.FX, A = LL.A18, E = LL.Enemies;
  const S = () => LL.Save.data, RI = r => LL.RARITIES.indexOf(r), play = (n, a) => LL.Audio.play(n, a);
  const opId = () => (M.operator ? M.operator().id : '');

  // =====================================================================================================
  // A. Locked gear (`it.lk`): never fused, salvaged, auto-salvaged, Twin-consumed, dissolved or spent in the Forge.
  // =====================================================================================================
  V.locked = it => !!(it && it.lk);
  V.toggleLock = id => { const it = S().inventory.find(i => i.id === id); if (!it) return null; if (it.lk) delete it.lk; else it.lk = 1; LL.Save.save(); return !!it.lk; };
  const baseSalv = Gear.salvage;
  Gear.salvage = (save, id) => { const it = save.inventory.find(i => i.id === id); return it && it.lk ? 0 : baseSalv(save, id); };
  const baseShould = Gear.shouldAutoSalvage;
  Gear.shouldAutoSalvage = (it, st) => !(it && it.lk) && baseShould(it, st);
  if (A) { const baseProt = A.protect; A.protect = it => !!(it && it.lk) || baseProt(it); }
  if (LL.V17 && LL.V17.twinCheck) {
    const baseTC = LL.V17.twinCheck;
    LL.V17.twinCheck = ids => { const c = baseTC(ids); if (c.ok && c.other && c.other.lk) return { ok: false, why: 'The copy that gets consumed is locked', items: c.items }; return c; };
  }
  if (LL.V15) {
    const baseBases = LL.V15.gearBases; LL.V15.gearBases = slot => baseBases(slot).filter(i => !i.lk);
    const baseCan = LL.V15.canForgeGear; LL.V15.canForgeGear = (id, baseId) => { const b = S().inventory.find(i => i.id === baseId); if (b && b.lk) return { ok: false, why: 'That Mythic is locked' }; return baseCan(id, baseId); };
  }
  if (LL.V16 && LL.V16.salvageSS) { const baseSS = LL.V16.salvageSS; LL.V16.salvageSS = id => { const it = S().inventory.find(i => i.id === id); return it && it.lk ? 0 : baseSS(id); }; }
  // Core Ascension keeps Legendary / Mythic gear; locked pieces of any rarity are kept too
  if (LL.Ascend) {
    const baseAsc = LL.Ascend.ascend;
    LL.Ascend.ascend = () => { const keep = S().inventory.filter(i => i.lk); const got = baseAsc(); if (got) { const inv = S().inventory; for (const it of keep) if (!inv.includes(it)) inv.push(it); LL.Save.save(); } return got; };
  }

  // =====================================================================================================
  // B. Fusion without rules (Frost): any 3 unlocked, non-graded items. Result = one rarity above the LOWEST input
  // (three Mythics reforge into a fresh Mythic). Majority slot / weapon / Talisman wins. Ultimates fuse only with Ultimates.
  // Old 3-to-1 rules (same rarity, no charms, no Mythic) are gone; Twin Fusion (2 of a kind) is unchanged.
  // =====================================================================================================
  const top = obj => Object.keys(obj).sort((a, b) => obj[b] - obj[a])[0];
  V.REFORGE_MUL = 4; // Mythic ×3 → fresh Mythic costs 4× the Mythic fuse cost
  M.fuseCheck = ids => {
    const inv = S().inventory, items = ids.map(id => inv.find(i => i.id === id)).filter(Boolean);
    if (items.length !== 3) return { ok: false, why: 'Select 3 items' };
    if (items.some(i => i.lk)) return { ok: false, why: 'Locked items never fuse' };
    if (items.some(i => LL.Grade.of(i))) return { ok: false, why: 'S / SS / SSS gear never fuses: salvage it for Cores' };
    const ults = items.filter(i => i.slot === 'ultimate').length, charms = items.filter(i => i.slot === 'charm').length;
    if (ults && ults < 3) return { ok: false, why: 'Siege Cores fuse only with other Siege Cores' };
    const lo = Math.min(...items.map(i => RI(i.rarity))), nextI = Math.min(4, lo + 1), reforge = lo >= 4;
    const kind = ults ? 'ult' : charms >= 2 ? 'charm' : 'gear';
    const wSel = items.filter(i => i.slot === 'weapon').length, wLeft = inv.filter(i => i.slot === 'weapon' && !ids.includes(i.id)).length;
    if (wSel && !wLeft && !(kind === 'gear' && wSel >= 2)) return { ok: false, why: 'Keep at least one weapon blueprint' };
    const cost = Math.round(M.fuseCost(LL.RARITIES[lo]) * (reforge ? V.REFORGE_MUL : 1));
    if (S().account.scrap < cost) return { ok: false, why: 'Need ' + U.fmt(cost) + ' scrap', cost };
    return { ok: true, items, rarity: LL.RARITIES[nextI - 1], nextI, cost, kind, reforge, mixed: items.some(i => i.rarity !== items[0].rarity) };
  };
  const unequip = (sv, id) => {
    for (const s of Object.keys(sv.armory.equipped)) if (sv.armory.equipped[s] === id) sv.armory.equipped[s] = null;
    if (Array.isArray(sv.armory.charms)) sv.armory.charms = sv.armory.charms.filter(c => c !== id);
  };
  M.fuse = ids => {
    const c = M.fuseCheck(ids); if (!c.ok) return null;
    const sv = S(), next = LL.RARITIES[c.nextI];
    let out;
    if (c.kind === 'ult') out = A.makeUlt('mythic');
    else if (c.kind === 'charm') { const cc = {}; c.items.filter(i => i.slot === 'charm').forEach(i => { cc[i.charm] = (cc[i.charm] || 0) + 1; }); out = L.makeCharm(next, top(cc)); }
    else {
      const gear = c.items.filter(i => i.slot !== 'charm'), counts = {};
      gear.forEach(i => { counts[i.slot] = (counts[i.slot] || 0) + 1; });
      const slot = top(counts);
      if (slot === 'weapon') { const wc = {}; gear.forEach(i => { if (i.weapon && !LL.WEAPONS[i.weapon].retired) wc[i.weapon] = (wc[i.weapon] || 0) + 1; }); out = LL.Gear.makeWeapon(next, top(wc) || undefined); }
      else out = LL.Gear.make(next, slot);
      const inherited = U.shuffle(gear.flatMap(i => i.mods || [])).find(m => !out.mods.includes(m) && LL.MODS[m] && LL.MODS[m].min <= c.nextI && (LL.SLOT_MODS[out.slot] || []).includes(m));
      if (inherited && !LL.Gear.kitOf(out) && LL.RARITY_MODS[next][1] > 0) { if (out.mods.length >= LL.RARITY_MODS[next][1]) out.mods[0] = inherited; else out.mods.push(inherited); }
      if (c.reforge) { for (const s of out.stats || []) s.q = Math.max(s.q, 0.35 + 0.1 * Math.random()); out.roll = Gear.rollOf ? Gear.rollOf(out) : out.roll; }
    }
    sv.account.scrap -= c.cost;
    for (const it of c.items) { unequip(sv, it.id); sv.inventory.splice(sv.inventory.indexOf(it), 1); }
    sv.inventory.push(out);
    if (!sv.armory.equipped.weapon) sv.armory.equipped.weapon = (out.slot === 'weapon' ? out : sv.inventory.find(i => i.slot === 'weapon')).id;
    LL.Save.save();
    return out;
  };
  // Fuse All: gear triples of every rarity up to Legendary → next rarity (same-slot first, then mixed leftovers), matching
  // Talismans, Tech-Part merges and Twin pairs. Skips equipped, locked, S / SS / SSS, Mythic Uniques and Twin-forged pieces.
  V.fuseAllPool = (sv, ri) => sv.inventory.filter(i => i.rarity === LL.RARITIES[ri] && i.slot !== 'charm' && i.slot !== 'ultimate' && !i.lk && !Gear.isEquipped(sv, i.id) && !LL.Grade.of(i) && !i.unique && !i.fz);
  V.fusableCount = () => { const sv = S(); let n = 0; for (let ri = 0; ri <= 3; ri++) n += V.fuseAllPool(sv, ri).length; return n + sv.inventory.filter(i => i.slot === 'charm' && !i.lk && i.rarity !== 'mythic' && !Gear.isEquipped(sv, i.id)).length; };
  M.fuseAll = () => {
    const sv = S(), r = { gear: 0, charms: 0, parts: 0, twin: 0 };
    for (let ri = 0; ri <= 3; ri++) {
      for (const slot of LL.GEAR_SLOTS) {
        let g = V.fuseAllPool(sv, ri).filter(i => i.slot === slot), guard = 0;
        while (g.length >= 3 && guard++ < 400) { const ids = g.slice(0, 3).map(i => i.id); if (!M.fuseCheck(ids).ok) break; M.fuse(ids); r.gear++; g = V.fuseAllPool(sv, ri).filter(i => i.slot === slot); }
      }
      let left = V.fuseAllPool(sv, ri).filter(i => i.slot !== 'weapon'), guard = 0;
      while (left.length >= 3 && guard++ < 400) { const ids = left.slice(0, 3).map(i => i.id); if (!M.fuseCheck(ids).ok) break; M.fuse(ids); r.gear++; left = V.fuseAllPool(sv, ri).filter(i => i.slot !== 'weapon'); }
    }
    if (A) { r.charms = A.fuseCharms(); r.parts = A.mergeParts(); r.twin = A.autoTwin(); }
    r.total = r.gear + r.charms + r.parts + r.twin; LL.Save.save();
    return r;
  };
  if (A) { // lock-aware charm fusion (3 identical → next rarity)
    A.fuseCharms = () => {
      const sv = S(); let n = 0, again = true, guard = 0;
      while (again && guard++ < 200) {
        again = false; const groups = {};
        for (const it of sv.inventory) if (it.slot === 'charm' && it.rarity !== 'mythic' && !it.lk && !Gear.isEquipped(sv, it.id)) (groups[it.charm + '|' + it.rarity] = groups[it.charm + '|' + it.rarity] || []).push(it);
        for (const [k, g] of Object.entries(groups)) while (g.length >= 3) {
          const use = g.splice(0, 3), [cid, r] = k.split('|'), cost = M.fuseCost(r);
          if (sv.account.scrap < cost) return n;
          for (const it of use) sv.inventory.splice(sv.inventory.indexOf(it), 1);
          sv.account.scrap -= cost; sv.inventory.push(L.makeCharm(LL.RARITIES[RI(r) + 1], cid)); n++; again = true;
        }
      }
      if (n) LL.Save.save(); return n;
    };
  }

  // =====================================================================================================
  // C. Run tracking: boss damage (current commander / raid boss, rolling 3s DPS, run total), Command XP reset
  // =====================================================================================================
  const isBoss = e => e && e.boss && !e.mini && !e.lieutenant && !e.attached;
  V.bossHit = (e, r) => { // v2.0.6: shared by direct hits and damage-over-time ticks (ticks in the same frame share one sample)
    const R = G.v19; if (!R || !(r > 0) || !isBoss(e)) return;
    if (R.bRef !== e) { R.bRef = e; R.bd = 0; R.bq = []; R.bName = e.name; }
    R.bd += r; R.bdTot += r;
    const q = R.bq[R.bq.length - 1]; if (q && q[0] === G.time) q[1] += r; else R.bq.push([G.time, r]);
  };
  const baseHurt = G.hurtEnemy;
  G.hurtEnemy = (e, dmg, o) => { const r = baseHurt(e, dmg, o); V.bossHit(e, r); return r; };
  V.bossDps = () => { const R = G.v19; if (!R || !R.bq) return 0; const t0 = G.time - 3; while (R.bq.length && R.bq[0][0] < t0) R.bq.shift(); let s = 0; for (const q of R.bq) s += q[1]; return s / 3; };
  const baseNew = G.newRun;
  G.newRun = (...a) => {
    G.v19 = { bd: 0, bdTot: 0, bq: [], bRef: null, heat: 0, heatT: 0, cord: 0, cascT: 0 };
    G.cmdGain = 0;
    return baseNew(...a);
  };

  // =====================================================================================================
  // D. Elite Den (v1.8 known issue): one wave only, forced elites capped at 4 + 2 × depth (max 12); the rest spawn normal.
  // =====================================================================================================
  const D = LL.Dungeon;
  if (D && E) {
    V.denCap = () => Math.min(12, 4 + 2 * ((G.dg && G.dg.depth) || 1));
    const baseSpawnAt = E.spawnAt;
    E.spawnAt = (type, x, y) => {
      const r = G.dg && G.mode === 'dungeon' && D.room && D.room();
      if (r && r.eliteDen) {
        if ((r.denN || 0) >= V.denCap()) { r.eliteDen = false; try { return baseSpawnAt(type, x, y); } finally { r.eliteDen = true; } }
        const e = baseSpawnAt(type, x, y); if (e && e.elite && !e.boss) r.denN = (r.denN || 0) + 1; return e;
      }
      return baseSpawnAt(type, x, y);
    };
    const baseDU = D.update;
    D.update = dt => { const dg = G.dg, r = dg && D.room(); if (r && r.eliteDen && dg.waves >= 1) dg.waves = 99; return baseDU(dt); };
  }

  // =====================================================================================================
  // E. SSS forge (Frost): one choice between Null Meridian and Terminus in the Celestial Forge.
  // Null Meridian 50 Solaris + 1M Scrap (was 80 + 1.5M). Terminus 40 Solaris + 750k Scrap, no Mythic Ultimate
  // sacrifice (was 120 + 2.5M + a Mythic Ultimate). Terminus gets Divine / Void tracks like an SS / SSS weapon.
  // =====================================================================================================
  if (LL.V16 && LL.V16.SSS_COST) Object.assign(LL.V16.SSS_COST, { solaris: 50, scrap: 1000000 });
  if (A) {
    Object.assign(A.SSS_ULT_COST, { solaris: 40, scrap: 750000 });
    A.canForgeUlt = () => { const a = S().account; return (a.solaris || 0) >= A.SSS_ULT_COST.solaris && a.scrap >= A.SSS_ULT_COST.scrap; };
    A.forgeUlt = () => {
      if (!A.canForgeUlt()) return null;
      const sv = S(), out = A.makeUlt('mythic', 'vx100'); out.ev = { e: 0, v: 0 };
      sv.account.solaris -= A.SSS_ULT_COST.solaris; sv.account.scrap -= A.SSS_ULT_COST.scrap;
      sv.inventory.push(out); LL.Save.save(); return out;
    };
  }
  V.taEV = u => (u && u.ev) || { e: 0, v: 0 };
  V.TA = { cd: 8, cdV: 0.6, dps: 4, dpsE: 0.2, hull: 0.06, hullBoss: 0.02, amp: 0.5, ampV: 0.1, r: 190 };
  V.taCd = u => { const ev = V.taEV(u); return Math.max(3, (V.TA.cd - V.TA.cdV * (ev.v | 0)) * (G.cmd && G.cmd.triad >= 4 ? 0.75 : 1)); };
  if (LL.ULTIMATES && LL.ULTIMATES.vx100) {
    const T = V.TA;
    Object.assign(LL.ULTIMATES.vx100, { cd: T.cd,
      desc: m => 'SSS. +20% damage, +10% damage reduction, +20% crit damage. Every ' + T.cd + 's an orbital lance strikes the toughest hostile in 1,000px: ' + (T.dps * m).toFixed(1) + 's of your DPS plus ' + Math.round(T.hull * 100) + '% Max Hull (commanders ' + Math.round(T.hullBoss * 100) + '%), then a 4s killbox (+' + Math.round(T.amp * 100) + '% damage taken) on the impact.' });
  }
  LL.TA_TXT = { e: 'Per rank: +20% lance damage, +3% damage, +6% module stats. Rank V: the lance splits into 3 strikes.', v: 'Per rank: −0.6s cooldown, +10% killbox amplification. Rank V: every lance also drops an Eclipse mark (Severed + 5 Unmade).' };
  if (A) {
    const baseMag = A.ultMag;
    A.ultMag = it => baseMag(it) * (it && it.ult === 'vx100' ? 1 + V.TA.dpsE * (V.taEV(it).e | 0) : 1);
    const baseSV = Gear.statValue;
    Gear.statValue = (it, s) => baseSV(it, s) * (it && it.usss ? 1 + 0.06 * (V.taEV(it).e | 0) : 1);
    A.applyStats = (st, sv, live) => {
      const u = A.ultItem(sv);
      if (u && u.ult === 'vx100') { st.dmg *= 1.2 + 0.03 * (V.taEV(u).e | 0); st.armor = Math.min(0.8, st.armor + 0.1); st.critMul += 0.2; }
      if (live && G.ult && G.ult.ovT > 0) { const m = G.ult.ovM || 1; st.rate *= 1 + 0.4 * m; if (st.move !== undefined) st.move *= 1 + 0.3 * m; st.crit += 0.12 * m; }
      A.ssApply(st, sv);
      return st;
    };
    const basePM = L.powerMods;
    L.powerMods = sv => { const p = basePM(sv), u = A.ultItem(sv); if (u && u.ult === 'vx100') { const ev = V.taEV(u); p.off *= 1.12 * (1 + 0.05 * ((ev.e | 0) + (ev.v | 0))); p.def *= 1.08; } return p; };
    // runtime (replaces A.ultUpdate so the lance reads its own numbers; other modules unchanged)
    const dpsRef = () => LL.V18.dpsRef(), fromDps = (fn, name) => LL.V18.fromDps(fn, name);
    const tough = (x, y, R, skip) => { let best = null, bh = -1; for (const e of G.enemies) { if (e.dead || e.attached || e === skip || U.dist2(e.x, e.y, x, y) > R * R) continue; const h = e.hp + (e.boss ? 1e18 : 0); if (h > bh) { bh = h; best = e; } } return best; };
    const baseFire = A.ultFire;
    A.ultFire = (u, def, m) => {
      if (u.ult !== 'vx100') return baseFire(u, def, m);
      const P = G.player, ref = dpsRef(), ev = V.taEV(u), T = V.TA, e = tough(P.x, P.y, 1000); if (!e) return false;
      const amp = T.amp + T.ampV * (ev.v | 0), triad = !!(G.cmd && G.cmd.triad >= 4), mark = (ev.v | 0) >= 5 || triad;
      const shell = (tg, k, delay) => G.ult.shells.push({ x: tg.x, y: tg.y, t: delay, T: delay, r: T.r, dmg: ref * T.dps * m * k, lance: true, ta: true, tgt: tg, amp, mark, k });
      shell(e, 1, 0.55);
      if ((ev.e | 0) >= 5) { const e2 = tough(e.x, e.y, 700, e), e3 = e2 && tough(e.x, e.y, 700, e2); if (e2) shell(e2, 0.5, 0.7); if (e3) shell(e3, 0.5, 0.85); }
      play('ultBuild'); return true;
    };
    A.ultUpdate = dt => {
      const u = A.ultItem(), U2 = G.ult; if (!u || !U2 || !G.player) return;
      const def = LL.ULTIMATES[u.ult], m = A.ultMag(u), T = V.TA;
      if (U2.beacon && (U2.beacon.t -= dt) <= 0) U2.beacon = null;
      if (U2.ovT > 0 && (U2.ovT -= dt) <= 0) { U2.ovT = 0; G.recalc(); }
      if (U2.hxT > 0) U2.hxT -= dt; if (U2.hxCd > 0) U2.hxCd -= dt;
      for (let i = U2.shells.length - 1; i >= 0; i--) {
        const s = U2.shells[i]; s.t -= dt; if (s.t > 0) continue;
        U2.shells.splice(i, 1);
        if (s.lance) {
          const e = s.tgt && !s.tgt.dead ? s.tgt : null, x = e ? e.x : s.x, y = e ? e.y : s.y;
          (U2.hits || (U2.hits = [])).push({ x, y, t: 0.5, max: 0.5, k: s.k || 1 }); FX.explosion(x, y, s.r, '#e8183a', true); G.shake(6);
          G.craters.push({ x, y, r: s.r * 0.62, t: 7, max: 7, seed: Math.random() * 99, hex: '#e8183a' }); if (G.craters.length > 40) G.craters.shift();
          const hf = s.ta ? T.hull * (s.k || 1) : 0.04, hb = s.ta ? T.hullBoss * (s.k || 1) : 0.015;
          if (e) { fromDps(() => G.hurtEnemy(e, s.dmg + e.max * (e.boss ? hb : hf), { kind: 'ult' }), LL.ULTIMATES[u.ult].name); if (s.mark && !e.dead && LL.Status) { LL.Status.apply(e, 'unmade', 4, 5); LL.Status.apply(e, 'severed', 4, 1); } }
          fromDps(() => G.blast(x, y, s.r, s.dmg * 0.3, '#e8183a', true), LL.ULTIMATES[u.ult].name);
          U2.beacon = { x, y, r: 280, t: 4, max: 4, amp: s.amp || 0.4, col: '#e8183a' }; play('ultStrike', true);
        } else fromDps(() => G.blast(s.x, s.y, s.r, s.dmg, '#ffb04a', true), LL.ULTIMATES[u.ult].name);
      }
      if (u.ult === 'hx3') return;
      const cd = u.ult === 'vx100' ? V.taCd(u) : def.cd;
      if ((U2.t -= dt) <= 0) U2.t = A.ultFire(u, def, m) ? cd : 1;
      U2.cdMax = cd;
    };
  }
  // Crown Guard 6-pc: Uplink salvo of 6 seekers from the SS Primary
  V.uplinkSalvo = () => {
    const P = G.player; if (!P || !LL.Weapons.mkShot) return;
    for (let i = 0; i < 6; i++) { const a = (P.face || 0) + (i - 2.5) * 0.4 + Math.PI, s = LL.Weapons.mkShot(P.x, P.y, a, 420, 0.4 * Math.max(40 * G.stats.dmg, ((G.v18 && G.v18.own) || 0) * 0.15), 2.2, 3.2, 0, '#ff4d6d', 'missile', G.rollCrit()); s.blastR = 70 * (G.stats.area || 1); s.boomCol = '#ff4d6d'; G.shots.push(s); }
    FX.ring(P.x, P.y, '#ff4d6d', P.r, 160, 0.4, 5); play('hydra');
  };

  // =====================================================================================================
  // F. VULCAN crit identity (Frost: Deadeye outscales late): +8% crit chance, +35% crit damage, and Heat.
  // Every Primary volley adds Heat (max 100, cools after 1.2s idle). Heat gives up to +15% crit chance and +45% crit damage.
  // Overdrive Barrage vents at full Heat: for its 3.5s every hit is a crit and Overcrit chance +20%.
  // =====================================================================================================
  V.HEAT = { gain: 3.2, cool: 28, idle: 1.2, crit: 0.15, cdmg: 0.45, ocVent: 0.2 };
  V.sk = () => 0; // v1.9 Tier 3: build keys (Operator Specializations, artifact synergies), replaced by build19.js
  LL.OPERATORS.vulcan.desc = '+25% ATK, +20% Fire Rate, +8% Crit Rate, +35% Crit Damage, +1 projectile on every 4th volley. −10% Max Hull.';
  LL.OPERATORS.vulcan.trait = 'Heat: every Primary volley heats the barrels (max 100): up to +15% crit chance and +45% crit damage. Every 15 kills triggers a Barrage (3.5s of +50% fire rate, 1.6× projectiles); at full Heat it vents: every hit crits and Overcrit chance +20%.';
  const baseBonus = M.bonus;
  M.bonus = () => { const b = baseBonus(); if (b.opId === 'vulcan') { b.crit += 0.08; b.critMul += 0.35; } return b; };
  V.heatK = () => (G.v19 && opId() === 'vulcan' ? G.v19.heat / 100 : 0);
  V.vent = () => !!(G.v19 && G.v19.ventT > G.time);
  G.rollCrit = () => V.vent() || Math.random() < G.stats.crit + V.HEAT.crit * (1 + V.sk('heat')) * V.heatK();
  const baseVol = L.onVolley;
  L.onVolley = w => { baseVol(w); const R = G.v19; if (R && w === G.weapons[0] && opId() === 'vulcan') { R.heat = Math.min(100, R.heat + V.HEAT.gain * (1 + V.sk('heatGain'))); if (R.heat >= 99) R.hot = 1; R.heatT = G.time; } };
  const baseUpd = L.update;
  L.update = dt => {
    baseUpd(dt);
    const R = G.v19, ld = G.ld; if (!R || opId() !== 'vulcan') return;
    if (G.time - R.heatT > V.HEAT.idle + V.sk('heatHold')) R.heat = Math.max(R.hot ? Math.min(R.heat, V.sk('heatFloor')) : 0, R.heat - V.HEAT.cool * dt);
    if (ld && ld.od > 3.4 && R.heat >= 99 && !(R.ventT > G.time)) { R.ventT = G.time + 3.5; R.heat = Math.max(40, R.hot ? V.sk('heatFloor') : 0); if (V.onVent) V.onVent(); const P = G.player; FX.ring(P.x, P.y, '#ffd36b', P.r, 200, 0.45, 7); play('overcrit', 3); }
  };
  const PK = LL.Perks17;
  if (PK) { const baseEx = PK.ocExcess; PK.ocExcess = st => baseEx(st) + (st === G.stats && V.vent() ? V.HEAT.ocVent + (V.sk('slag') ? 0.15 : 0) : 0); }
  // crit damage from Heat: applied to crit hits only, relative to the build's Crit Damage
  const baseMod = L.modHit;
  L.modHit = (e, dmg, o) => { dmg = baseMod(e, dmg, o); const k = V.heatK(); if (k > 0 && o && o.crit && G.stats) dmg *= (G.stats.critMul + V.HEAT.cdmg * (1 + V.sk('heat')) * k) / G.stats.critMul; return dmg; };
  const basePow = L.powerMods;
  L.powerMods = sv => { const p = basePow(sv); if (M.operator().id === 'vulcan') p.off *= 1.12; else if (M.operator().id === 'sapper') p.off *= 1.1; return p; };

  // =====================================================================================================
  // G. SAPPER rework — Breach Engineer. +15% damage, +35% explosion damage, +25% area, −5% fire rate (was −10%).
  // Dash deploys a Breach Sentry (max 3, 14s): shaped-charge rounds every 0.35s burst for 12% of your live DPS in 80px
  // and add Rupture. Expiring / replaced sentries detonate for 0.8s of DPS (170px). Explosions you cause build Det-Cord;
  // at 100 the next dash triggers a Demolition Cascade. Numbers scale with your Primary's hit (×8 = one 'charge'):
// rounds 1.2 hits (×0.6 splash), detonation 8 hits, cascade 16 hits per sentry.
  // =====================================================================================================
  V.SAP = { max: 3, life: 14, cd: 0.35, shot: 0.15, burst: 80, det: 1, detR: 170, casc: 2, cascR: 220, cordHit: 0.6, cordKill: 3 }; // × sapRef (8 Primary hits)
  LL.OPERATORS.sapper.desc = '+15% damage, +35% explosion damage, +25% area, explosions Rupture. −5% Fire Rate.';
  LL.OPERATORS.sapper.trait = 'Breach Sentries: dashing deploys a sentry (max 3, 14s) firing homing shaped charges that burst in 80px and Rupture. Sentries detonate (8× your Primary hit) when they expire or are replaced. Explosions build Det-Cord; at 100 your next dash fires a Demolition Cascade: every sentry detonates at double strength and redeploys.';
  if (LL.OP_PROFILE) LL.OP_PROFILE.sapper = [4, 2, 2, 5];
  // damage reference = one Primary hit (never the measured DPS: sentries feeding their own reference would run away)
  const sapRef = () => { const w = G.weapons && G.weapons[0], d = w && G.weaponDef(w), lv = d && (d.lv ? d.lv[Math.max(1, Math.min(5, w.lv))] : d); return Math.max(20, (lv && lv.dmg) || 20) * (G.stats ? G.stats.dmg : 1) * (w && w.evo ? 1.25 : 1) * 8; };
  V.hitRef = () => sapRef() / 8;
  V.sapMax = () => V.SAP.max + Math.round(V.sk('sapN'));
  const baseBonus2 = M.bonus;
  M.bonus = () => { const b = baseBonus2(); if (b.opId === 'sapper') b.rate += 0.05; return b; };
  const baseApply = L.applyStats;
  L.applyStats = st => { baseApply(st); if (opId() === 'sapper') st.area *= 1.25 / 1.2; };
  const baseMod2 = L.modHit;
  L.modHit = (e, dmg, o) => { dmg = baseMod2(e, dmg, o); if (o && o.blast && opId() === 'sapper') dmg *= 1.35 / 1.3; return dmg; };
  const baseAfter = L.afterHit;
  L.afterHit = (e, o) => {
    baseAfter(e, o);
    const R = G.v19; if (!R || !o || !o.blast || opId() !== 'sapper') return;
    if (e && !e.dead && LL.Status && Math.random() < 0.35) LL.Status.apply(e, 'rupture', 3, 1);
    R.cord = Math.min(100, R.cord + (e && e.dead ? V.SAP.cordKill : V.SAP.cordHit) * (1 + V.sk('cord')));
  };
  const V15 = LL.V15;
  if (V15 && V15.sapDash) {
    const sentry = P => ({ x: P.x, y: P.y, t: V.SAP.life, T: V.SAP.life, cd: 0.25, a: P.face || 0, born: G.time });
    V15.sapDetonate = (s, k, r) => {
      const R = (r || V.SAP.detR) * G.stats.area; FX.ring(s.x, s.y, '#a3b86c', 8, R, 0.4, 6); FX.ring(s.x, s.y, '#ffd36b', 4, R * 0.6, 0.3, 3);
      G.blast(s.x, s.y, R, sapRef() * (k || V.SAP.det) * (1 + V.sk('sapDet')), '#d9a23a', true); G.shake(4);
    };
    V15.sapDash = P => {
      const R = G.v19;
      if (R && R.cord >= 100) {
        R.cord = 0; const n = Math.max(1, G.sentries.length);
        for (const s of G.sentries.splice(0)) V15.sapDetonate(s, V.SAP.casc, V.SAP.cascR);
        for (let i = 0; i < Math.min(V.sapMax(), n); i++) { const a = i / Math.max(1, n) * U.TAU, s = sentry(P); s.x += Math.cos(a) * 60; s.y += Math.sin(a) * 60; G.sentries.push(s); }
        FX.ring(P.x, P.y, '#ffd36b', P.r, 260, 0.5, 8); G.shake(8); LL.UI.banner('DEMOLITION CASCADE', 1.0); play('cascade', true); return;
      }
      if (G.sentries.length >= V.sapMax()) V15.sapDetonate(G.sentries.shift());
      G.sentries.push(sentry(P)); play('sentry'); FX.ring(P.x, P.y, '#a3b86c', 6, 60, 0.3, 3);
    };
    V15.sapTick = dt => {
      for (let i = G.sentries.length - 1; i >= 0; i--) {
        const s = G.sentries[i]; s.t -= dt;
        if (s.t <= 0) { G.sentries.splice(i, 1); V15.sapDetonate(s); continue; }
        const t = LL.Weapons.nearest(s.x, s.y, 600); if (t) s.a = Math.atan2(t.y - s.y, t.x - s.x);
        if ((s.cd -= dt) <= 0 && t) {
          s.cd = V.SAP.cd;
          const m = LL.Weapons.mkShot(s.x + Math.cos(s.a) * 16, s.y + Math.sin(s.a) * 16, s.a, 1250, sapRef() * V.SAP.shot * (1 + V.sk('sap')), 0.6, 3.6, 0, '#d9c27a', 'missile', G.rollCrit());
          m.blastR = V.SAP.burst * G.stats.area; m.boomCol = '#d9a23a'; G.shots.push(m); s.kick = 0.08;
        }
        if (s.kick > 0) s.kick -= dt;
      }
    };
  }

  // =====================================================================================================
  // H. Save (v19)
  // =====================================================================================================
  V.sanitize = d => {
    for (const it of d.inventory) {
      if (it.lk !== undefined) { if (it.lk) it.lk = 1; else delete it.lk; }
      if (it.slot === 'ultimate' && it.usss) { const ev = it.ev && typeof it.ev === 'object' ? it.ev : {}; it.ev = { e: U.clamp(Math.floor(+ev.e || 0), 0, 5), v: U.clamp(Math.floor(+ev.v || 0), 0, 5) }; }
      else if (it.slot === 'ultimate') delete it.ev;
    }
  };
})(window.LL);

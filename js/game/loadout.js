// VECTOR WARFARE v1.1 — Operator classes (DEADEYE / VULCAN / BULWARK / SPECTRE), slot perks (Signature / Tactical / Awakened),
// D3-style 5-piece sets (Harbinger Siege / Sable Recon / Conduit Lattice), D4-style Mythic Uniques, and the Talisman/Charm rack.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G;
  const L = LL.Loadout = {};
  const S = () => LL.Save.data;
  const play = n => LL.Audio.play(n);
  const RI = r => LL.RARITIES.indexOf(r);

  // ---------- pre-run (save-based) ----------
  L.charmSlots = sv => 2 + ((sv || S()).account.level >= 10 || ((sv || S()).ascension && S().ascension.count > 0) ? 1 : 0);
  L.equippedItems = sv => LL.GEAR_SLOTS.map(s => (sv || S()).inventory.find(i => i.id === (sv || S()).armory.equipped[s])).filter(Boolean);
  L.setCounts = sv => { const c = {}; for (const it of L.equippedItems(sv)) if (it.set && LL.SETS[it.set]) c[it.set] = (c[it.set] || 0) + 1; return c; };
  L.charms = sv => ((sv || S()).armory.charms || []).map(id => (sv || S()).inventory.find(i => i.id === id)).filter(Boolean).map(it => ({ id: it.charm, v: LL.CHARM_MUL[it.rarity] }));
  L.charmV = (list, id) => list.reduce((a, c) => a + (c.id === id ? c.v : 0), 0);
  // Perks an item carries (derived from slot + rarity, so every existing item gains them retroactively)
  L.itemPerks = it => {
    const out = []; if (!it || !LL.SLOT_PERKS[it.slot]) return out;
    const ri = RI(it.rarity), P = LL.SLOT_PERKS[it.slot];
    if (ri >= 2) out.push({ tier: ri >= 4 && !it.unique ? 'Awakened' : 'Signature', name: P.sig.name, desc: P.sig.desc(ri >= 4 && !it.unique ? 1.5 : 1) });
    if (ri >= 3) out.push({ tier: 'Tactical', name: P.tac.name, desc: P.tac.desc() });
    if (it.unique && LL.UNIQUES[it.unique]) out.push({ tier: 'Mythic Unique', name: LL.UNIQUES[it.unique].name, desc: LL.UNIQUES[it.unique].desc });
    return out;
  };
  L.perkMap = sv => {
    const m = {};
    for (const it of L.equippedItems(sv)) {
      if (!LL.SLOT_PERKS[it.slot]) continue; const ri = RI(it.rarity);
      m[it.slot] = { sig: ri >= 2, tac: ri >= 3, amp: ri >= 4 && !it.unique ? 1.5 : 1 };
    }
    return m;
  };
  L.uniques = sv => new Set(L.equippedItems(sv).map(i => i.unique).filter(u => u && LL.UNIQUES[u]));
  L.xpBonus = () => LL.Meta.operator().xpGain || 0;
  // multipliers fed into Meta.power so the rating reflects sets / perks / uniques / charms / grade / class
  L.powerMods = sv => {
    const c = L.setCounts(sv), ch = L.charms(sv), wi = (sv || S()).inventory.find(i => i.id === (sv || S()).armory.equipped.weapon), pm = L.perkMap(sv), un = L.uniques(sv);
    let off = 1, def = 1, wep = 1;
    if (c.harbinger >= 2) off *= 1.2; if (c.harbinger >= 4) off *= 1.25; // v1.2 set buffs
    if (c.sable >= 2) off *= 1.18; if (c.sable >= 4) off *= 1.25;
    if (c.conduit >= 2) off *= 1.18; if (c.conduit >= 4) off *= 1.25;
    for (const k in pm) { off *= 1 + (pm[k].sig ? 0.04 * pm[k].amp : 0) + (pm[k].tac ? 0.04 : 0); if (k === 'plating') def *= 1 + (pm[k].sig ? 0.06 : 0) + (pm[k].tac ? 0.12 : 0); }
    if (un.has('starless')) off *= 1.22; if (un.has('titan')) off *= 1.15; if (un.has('apex01')) { off *= 1.12; def *= 1.12; } if (un.has('seraphim')) { off *= 1.08; def *= 1.1; }
    off *= 1 + 0.12 * L.charmV(ch, 'wartag') + 0.04 * L.charmV(ch, 'capacitor') + 0.03 * L.charmV(ch, 'salvager');
    def *= 1 + 0.08 * L.charmV(ch, 'siphon') + 0.08 * L.charmV(ch, 'glacial') + 0.1 * L.charmV(ch, 'trauma');
    const g = LL.Grade.fam(wi); if (g === 's') wep *= 1.3; else if (g === 'ss') wep *= 1.6;
    const op = LL.Meta.operator().id;
    if (op === 'deadeye') off *= 1.06; else if (op === 'vulcan') off *= 1.08; else if (op === 'bulwark') def *= 1.1; else if (op === 'spectre') { off *= 1.04; def *= 1.08; }
    return { off, def, wep };
  };

  // ---------- run start ----------
  L.start = () => {
    const sv = S();
    G.sets = L.setCounts(sv); G.charmList = L.charms(sv); G.perks = L.perkMap(sv); G.uniq = L.uniques(sv);
    G.ld = { critN: 0, refT: 0, splT: 0, kills: 0, od: 0, kv: 0, kvT: 0, shard: 0, shardT: 0, dfT: 12, df: 0, streak: 0, streakT: 0, markT: 0, fuel: 0, defib: !!(G.perks.plating && G.perks.plating.tac),
      sable: 0, star: 0, vol: 0, arcIcd: new WeakMap() };
    G.snares = []; G.marked = null;
    if (G.mods && G.mods.has('uplink')) G.freeRerolls = (G.freeRerolls || 0) + 1;
  };
  L.cv = id => L.charmV(G.charmList || [], id);
  const op = () => G.op && G.op.id;
  const perk = (slot, k) => !!(G.perks && G.perks[slot] && G.perks[slot][k]);
  const amp = slot => (G.perks && G.perks[slot] && G.perks[slot].amp) || 1;
  const uq = id => !!(G.uniq && G.uniq.has(id));
  L.perk = perk; L.unique = uq;
  // called at the end of G.recalc
  L.applyStats = st => {
    const c = G.sets || {};
    if (c.sable >= 2) { st.critMul += 0.4; st.crit += 0.08; st.dashCd *= 0.75; }
    st.burnMul = 1;
    if (c.harbinger >= 2) { st.burnMul *= 1.4; st.area *= 1.15; }
    if (c.conduit >= 2) { st.cdr = Math.min(0.6, st.cdr + 0.2); st.burnMul *= 1.35; st.chill *= 1.35; st.zap *= 1.35; st.dur *= 1.35; }
    if (uq('apex01')) { st.armor = Math.min(0.75, st.armor + 0.2); st.cdr = Math.min(0.6, st.cdr + 0.2); }
    if (uq('titan')) st.critMul += 1;
    if (op() === 'spectre') st.xpMul *= 1.15;
    const md = G.mods || new Set(); // v1.2 slot-locked modifiers
    if (md.has('spall')) st.armor = Math.min(0.75, st.armor + 0.08);
    if (md.has('hollowpoint')) st.critMul += 0.3;
    if (md.has('ballistic')) { st.projSpd *= 1.15; st.range *= 1.12; }
    if (md.has('uplink')) st.xpMul *= 1.1;
    if (md.has('triangulate')) st.crit += 0.08;
    st.moveBase = st.move;
    const p = L.powerModsRun(); st.offMul = p.off; st.defMul = p.def; st.wepMul = p.wep;
  };
  L.powerModsRun = () => { try { return L.powerMods(); } catch (e) { return { off: 1, def: 1, wep: 1 }; } };
  // live fire-rate multiplier (class overdrive, core perks, streaks, Starless Coil)
  L.rateMul = () => {
    const ld = G.ld; if (!ld) return 1;
    let m = 1;
    if (ld.od > 0) m *= 1.5;
    if (ld.shard) m *= 1 + Math.min(0.4 * amp('core'), 0.04 * amp('core') * ld.shard);
    if (ld.df > 0) m *= 2;
    if (ld.streak) m *= 1 + 0.02 * amp('thruster') * ld.streak;
    if (ld.star) m /= 1 - Math.min(0.25, 0.01 * ld.star);
    return m;
  };
  const baseRate = G.fireRateMul;
  G.fireRateMul = () => Math.min(LL.RATE_CAP, baseRate() * L.rateMul());
  // VULCAN: +1 projectile on every 4th volley
  const baseStats = LL.Weapons.stats;
  LL.Weapons.stats = w => { const o = baseStats(w); if (op() === 'vulcan' && o.n && (w.volley || 0) % 4 === 3) o.n += 1; return o; };

  // ---------- combat hooks ----------
  L.modHit = (e, dmg, o) => {
    const ld = G.ld || {}, c = G.sets || {};
    if ((e.boss || e.elite) && G.charmList) dmg *= 1 + 0.22 * L.cv('wartag');
    if (c.harbinger >= 2 && (o.blast || o.kind === 'burn' || o.kind === 'bleed')) dmg *= 1.4;
    if (c.conduit >= 2 && L.statusCount(e) >= 1) dmg *= 1.15;
    if (c.sable >= 4 && ld.sableT > G.time) dmg *= 1.3; // Sable-9 4-pc post-dash window
    if (e.shredT > G.time) dmg *= e.boss ? 1.15 : 1.3; // BULWARK dash / Breach Dash armor shred
    if (e.markT > G.time) dmg *= 1 + 0.25 * amp('optics'); // Priority Marker
    if (G.mods && G.mods.size) {
      if (G.mods.has('triangulate') && e.markT > G.time) dmg *= 1.25;
      if (G.mods.has('rangelaser') && U.dist2(G.player.x, G.player.y, e.x, e.y) > 144400) dmg *= 1.2; // beyond 380px
    }
    if (ld.kv) dmg *= 1 + 0.08 * ld.kv; // Kinetic Vengeance
    if (ld.star) dmg *= 1 + 0.02 * ld.star; // Starless Coil
    if (G.syn.has('catalyzer') && L.statusCount(e) >= 2) dmg *= 1.25; // Synergy Catalyzer
    return dmg;
  };
  L.statusCount = e => (e.fx ? Object.keys(e.fx).filter(k => e.fx[k].t > 0).length : 0) + (e.chillT > 0 ? 1 : 0) + (e.burnT > 0 ? 1 : 0);
  L.afterHit = (e, o) => {
    const P = G.player, ld = G.ld, c = G.sets || {};
    if (!ld) return;
    if (G.syn.has('execute') && !e.dead && !e.boss && e.hp < e.max * 0.15 && !o.exec) { // Volatile Execution
      const x = e.x, y = e.y; G.killEnemy(e); FX.ring(x, y, '#ff7a2a', 6, 70, 0.25, 3);
      for (const n of G.query(x, y, 70)) if (!n.dead && U.dist2(x, y, n.x, n.y) < (70 + n.r) ** 2) G.hurtEnemy(n, 20 * G.stats.dmg, { silent: true, blast: true, exec: true });
    }
    if (perk('gauntlets', 'sig') && !e.dead && !e.boss && !o.exec && e.hp < e.max * 0.12 * amp('gauntlets')) { // Executioner Clamp
      const x = e.x, y = e.y; G.killEnemy(e); FX.ring(x, y, '#e8483a', e.r, e.r * 2.4, 0.2, 3); FX.burst(x, y, '#e8483a', 6, 0.8);
    }
    if (o.crit) {
      const v = L.cv('siphon'); if (v && !LL.Status.pHas('corroded')) P.shield = Math.min(P.maxHp * 0.25, Math.max(P.shield || 0, 0) + 2 * v);
      if (op() === 'deadeye') {
        if (G.time - ld.splT > 0.06 && !e.dead) { // tungsten splinters ricochet to nearby targets
          const Z = LL.OPS33 ? LL.OPS33.N.deadeye : { n: 2, spl: 22 };
          ld.splT = G.time; const hit = new Set([e]);
          for (let k = 0; k < Z.n; k++) { const n = LL.Weapons.nearest(e.x, e.y, 260, hit); if (!n) break; hit.add(n); const a = Math.atan2(n.y - e.y, n.x - e.x), s = LL.Weapons.mkShot(e.x, e.y, a, 900, Z.spl * G.stats.dmg + G.wave * 2, 0.5, 2.6, 0, '#e8d9a8', 'mini', false); G.shots.push(s); }
        }
        if (G.time - ld.refT > 0.1) { ld.refT = G.time; for (const w of G.weapons) if (w.cd > 0) w.cd = Math.max(0, w.cd - 0.12); }
      }
    }
    if (c.conduit >= 4 && !e.dead) { // multi-status chain surge
      const now = G.time, last = ld.arcIcd.get(e) || -9;
      if (L.statusCount(e) >= 1 && now - last > 0.6 && now - (ld.surgeT || -9) > 0.15) { ld.arcIcd.set(e, now); ld.surgeT = now; FX.ring(e.x, e.y, '#8fd6d8', e.r, e.r + 40, 0.2, 3); LL.Weapons.chain(e, 70 * G.stats.dmg * G.stats.zap, 7); }
    }
  };
  L.onKill = e => {
    const ld = G.ld, P = G.player; if (!ld) return;
    const v = L.cv('trauma'); if (v) G.heal(P.maxHp * 0.004 * v);
    if (op() === 'vulcan' && ++ld.kills % 15 === 0) { ld.od = 3.5; FX.ring(P.x, P.y, '#f2a33a', P.r, 120, 0.3, 5); play('vulcanHot'); }
    if (perk('thruster', 'sig')) { ld.streak = Math.min(15, ld.streak + 1); ld.streakT = 2; }
    if (perk('gauntlets', 'tac') && ++ld.fuel % 10 === 0) { // Fuel-Air Detonation
      const R = 240 * G.stats.area; FX.ring(e.x, e.y, '#ffb04a', 10, R, 0.5, 8);
      G.blast(e.x, e.y, R, 60 * G.stats.dmg + G.wave * 5, '#ff8a3d', true, ['scorch', 3, 1.2]); G.shake(8); play('cookoff');
    }
  };
  L.onGem = () => {
    const ld = G.ld; if (!ld) return;
    if (perk('core', 'sig')) { ld.shard = Math.min(10, ld.shard + 1); ld.shardT = 3; }
    const v = L.cv('capacitor'); if (!v) return;
    for (const s of LL.Skills.slots) s.cd = Math.max(0, s.cd - 0.08 * v);
    for (const w of G.weapons) if (w.cd > 0) w.cd = Math.max(0, w.cd - 0.03 * v);
  };
  L.scrapMul = () => (1 + 0.2 * L.cv('salvager')) * (op() === 'spectre' ? 1.15 : 1);
  L.debuffMul = () => (1 - 0.4 * Math.min(1.5, L.cv('glacial'))) * (uq('seraphim') ? 0.75 : 1);
  L.blockDebuff = kind => kind === 'jammed' && uq('titan');
  L.anchored = () => op() === 'bulwark';
  // every weapon volley (guns + custom weapons via Wp.ready)
  L.onVolley = w => {
    w.volley = (w.volley || 0) + 1;
    const ld = G.ld, P = G.player; if (!ld || w !== G.weapons[0]) return;
    ld.vol++;
    if (uq('starless')) ld.star = Math.min(25, ld.star + 1);
    if ((G.sets || {}).harbinger >= 4 && ld.vol % 4 === 0) { // autonomous seeker cluster-salvo (v1.2: every 4th volley, 8 seekers, +50% damage)
      for (let i = 0; i < 8; i++) { const a = P.face + (i - 3.5) * 0.32 + Math.PI, m = LL.Weapons.mkShot(P.x, P.y, a, 380, 45 * G.stats.dmg + G.wave * 4, 2.4, 3.5, 0, '#ff7a2a', 'missile', G.rollCrit()); m.blastR = 60 * G.stats.area; m.cluster = 3; m.boomCol = '#ff7a2a'; G.shots.push(m); }
      play('hydra');
    }
    if (uq('seraphim') && P.hp >= P.maxHp - 0.5) { // golden arc-bolt at full Hull
      const a = G.lastAim !== null && G.lastAim !== undefined ? G.lastAim : P.face, s = LL.Weapons.mkShot(P.x, P.y, a, 1500, 40 * G.stats.dmg + G.wave * 3, 0.6, 5, 99, '#f0c84a', 'lance', G.rollCrit());
      s.evo = true; G.shots.push(s);
    }
  };
  L.onDash = () => {
    const P = G.player, ld = G.ld, c = G.sets || {};
    if (!ld) return;
    if (c.sable >= 4 && G.weapons[0]) { for (const w of G.weapons) w.cd = 0; ld.sable = 8; ld.sableT = G.time + 3; FX.ring(P.x, P.y, '#7d9bd6', P.r, 90, 0.3, 4); }
    if (op() === 'bulwark') { // 160px armor-shredding shockwave
      const R = 160 * G.stats.area; FX.ring(P.x, P.y, '#c9a24a', P.r, R, 0.3, 6); G.shake(4);
      for (const e of G.query(P.x, P.y, R)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < (R + e.r) ** 2) { e.shredT = G.time + 4; const a = Math.atan2(e.y - P.y, e.x - P.x); G.hurtEnemy(e, 30 * G.stats.dmg + G.wave * 3, { silent: true, blast: true, kx: Math.cos(a) * 320, ky: Math.sin(a) * 320 }); }
      play('repulse');
    }
  };
  L.dmgTakenMul = deb => (deb && uq('seraphim') ? 0.75 : 1);
  L.onHurt = () => {
    const ld = G.ld; if (!ld) return;
    if (op() === 'bulwark') { ld.kv = Math.min(5, ld.kv + 1); ld.kvT = 4; }
    ld.star = 0;
  };
  L.onShieldBreak = () => {};
  // returns true if death was prevented
  L.onLethal = () => {
    const P = G.player, ld = G.ld;
    if (ld && ld.defib) { ld.defib = false; P.hp = P.maxHp * 0.4; P.inv = 1.5; LL.UI.banner('EMERGENCY DEFIBRILLATOR', 1.4); play('revive'); FX.ring(P.x, P.y, '#e8603e', P.r, 220, 0.5, 7); return true; }
    return false;
  };
  L.healOverflow = over => { // Plating Signature: overheal -> ablative shield (cap 30% Max Hull)
    if (!perk('plating', 'sig') || over <= 0 || LL.Status.pHas('corroded')) return;
    const P = G.player, cap = P.maxHp * 0.3; if ((P.shield || 0) >= cap) return;
    P.shield = Math.min(cap, (P.shield || 0) + over * 0.25 * amp('plating'));
  };
  L.update = dt => {
    const P = G.player, ld = G.ld; if (!ld) return;
    if (ld.od > 0) ld.od -= dt;
    if (ld.shard && (ld.shardT -= dt) <= 0) { ld.shard--; ld.shardT = 0.6; }
    if (ld.streak && (ld.streakT -= dt) <= 0) ld.streak = 0;
    if (ld.kv && (ld.kvT -= dt) <= 0) { ld.kv--; ld.kvT = 1; }
    if (perk('core', 'tac')) { if (ld.df > 0) ld.df -= dt; else if ((ld.dfT -= dt) <= 0) { ld.dfT = 12; ld.df = 3; FX.ring(P.x, P.y, '#f2c14e', P.r, 90, 0.3, 4); play('tacBuff'); } }
    G.stats.move = (G.stats.moveBase || G.stats.move) * (1 + (ld.streak ? 0.03 * amp('thruster') * ld.streak : 0));
    if (op() === 'spectre' && P.hp > 0) { // continuous regeneration; overflow charges a 25% shield
      const r = P.maxHp * 0.035 * dt;
      if (P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + r);
      else if (!LL.Status.pHas('corroded') && (P.shield || 0) < P.maxHp * 0.25) P.shield = Math.min(P.maxHp * 0.25, (P.shield || 0) + r);
    }
    if (perk('optics', 'sig') && (ld.markT -= dt) <= 0) { // Priority Marker: toughest hostile in 600px
      ld.markT = 2; let best = null;
      for (const e of G.query(P.x, P.y, 600)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < 360000 && (!best || e.hp > best.hp)) best = e;
      if (best) { best.markT = G.time + 4; G.marked = best; }
    }
    if (perk('thruster', 'tac') && P.dashT > 0) for (const e of G.query(P.x, P.y, P.r + 30)) if (!e.dead && e.brT !== P.dashCd && U.dist2(P.x, P.y, e.x, e.y) < (P.r + e.r + 10) ** 2) { e.brT = P.dashCd; LL.Status.apply(e, 'rupture', 4, 3); e.shredT = G.time + 4; FX.burst(e.x, e.y, '#e8483a', 5, 0.6); }
    // fresh projectiles: VULCAN Overdrive size, Sable Recon loaded crit shots
    if (ld.od > 0 || ld.sable > 0) for (let i = G.shots.length - 1; i >= 0 && i >= G.shots.length - 40; i--) {
      const s = G.shots[i]; if (s.tagged || s.kind === 'mini' || s.kind === 'bomblet') continue; s.tagged = true;
      if (ld.od > 0) s.r *= 1.6;
      if (ld.sable > 0) { ld.sable--; s.crit = true; s.pierce = (s.pierce || 0) + 2; s.hits = s.hits || new Set(); s.evo = true; }
    }
  };
  L.draw = ctx => {
    const m = G.marked;
    if (m && !m.dead && m.markT > G.time) {
      const r = m.r + 12, a = G.time * 2; ctx.strokeStyle = FX.rgba('#e8483a', 0.85); ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const b = a + i * Math.PI / 2; ctx.beginPath(); ctx.arc(m.x, m.y, r, b, b + 0.7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(m.x - r - 6, m.y); ctx.lineTo(m.x - r + 4, m.y); ctx.moveTo(m.x + r - 4, m.y); ctx.lineTo(m.x + r + 6, m.y); ctx.stroke();
    }
    const P = G.player, ld = G.ld;
    if (ld && (ld.od > 0 || ld.df > 0 || ld.kv)) { ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, ld.od > 0 ? '#f2a33a' : ld.df > 0 ? '#f2c14e' : '#c9a24a', P.x, P.y, P.r * (2 + 0.3 * (ld.kv || 0))); ctx.globalCompositeOperation = 'source-over'; }
  };

  // ---------- item factories ----------
  L.maybeSet = it => {
    if (!it || it.slot === 'weapon' || it.slot === 'charm' || it.set || it.unique) return it;
    if (it.rarity === 'mythic') { const u = LL.V16 ? LL.V16.pickUnique(it.slot) : Object.keys(LL.UNIQUES).find(k => LL.UNIQUES[k].slot === it.slot); if (u && Math.random() < LL.UNIQUE_CHANCE) { it.unique = u; it.name = LL.UNIQUES[u].name; return it; } }
    if (Math.random() < (LL.SET_CHANCE[it.rarity] || 0)) { // v1.2: the set's home mode weights it 3×
      const mode = G.state !== 'menu' ? G.mode : null;
      const k = Object.keys(LL.SETS)[U.weighted(Object.keys(LL.SETS).map((s, i) => [i, mode && (LL.SETS[s].mode || []).includes(mode) ? 3 : 1]))];
      it.set = k; it.name = LL.SETS[k].pieces[it.slot]; }
    return it;
  };
  L.makeCharm = (rarity, id) => { id = id || U.pick(Object.keys(LL.CHARMS)); return { id: U.uid(), slot: 'charm', charm: id, rarity, name: LL.CHARMS[id].name, lvl: 0, stats: [], mods: [], roll: 50 }; };
  L.isCharmEquipped = (sv, id) => ((sv || S()).armory.charms || []).includes(id);
})(window.LL);

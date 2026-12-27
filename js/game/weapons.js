// LAST LIGHT v0.3 — simultaneous weapon system: every equipped weapon fires on its own cooldown.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G;
  const Wp = LL.Weapons = {};
  const play = n => LL.Audio.play(n);
  const tmp = [];

  // Effective stats for a weapon instance (base level table or evolved def)
  Wp.stats = w => {
    const base = LL.WEAPONS[w.id];
    let out;
    if (w.evo) out = Object.assign({}, LL.EVOLVED[base.evo]);
    else { out = Object.assign({}, base, base.lv[w.lv]); delete out.lv; delete out.lvText; }
    if (w.extraN && out.n) out.n += w.extraN; // Legendary+ blueprint perk
    return out;
  };
  Wp.key = w => w.evo ? LL.WEAPONS[w.id].evo : w.id;

  Wp.primaryRatio = () => {
    const w = G.weapons[0]; if (!w) return 1;
    if (w.id === 'orbit') return w.evo ? 1 - U.clamp(w.arcT / LL.EVOLVED.tesla.arcCd, 0, 1) : null; // no cycle -> arc hidden
    if (w.id === 'razor' && w.evo) return null;
    const st = Wp.stats(w);
    if (!st.cd) return null; // aura/orbit style: no cycle to show
    return w.burstLeft > 0 ? 0 : 1 - U.clamp(w.cd / st.cd, 0, 1);
  };

  Wp.custom = {}; // id -> update(w, dt); registered by weapons2.js
  Wp.update = dt => {
    for (const w of G.weapons) {
      G.tpCtx = w; // v1.4 Tech-Part attribution: hits / blasts / objects created during this weapon's update belong to it
      if (Wp.custom[w.id]) Wp.custom[w.id](w, dt);
      else if (w.id === 'orbit') updateOrbit(w, dt); else updateGun(w, dt);
    }
    G.tpCtx = null;
    updateShots(dt);
    G.tpCtx = null;
  };

  function updateGun(w, dt) {
    const st = Wp.stats(w), range = st.range * G.stats.range;
    if (w.burstLeft > 0) {
      w.burstT -= dt;
      if (w.burstT <= 0) { w.burstLeft--; w.burstT = 0.065; spawnShot(w, st, w.burstAng + U.rand(-st.spread, st.spread), range); play('tri'); }
      return;
    }
    w.cd -= dt * G.cdTick(w, st.cd);
    if (w.cd > 0) return;
    const ang = G.aim(range);
    if (w === G.weapons[0]) G.lastAim = ang;
    if (ang === null) { w.cd = 0; return; }
    w.cd += st.cd;
    if (w.cd < -st.cd) w.cd = 0;
    fire(w, st, ang, range);
    LL.Loadout.onVolley(w);
  }

  function fire(w, st, ang, range) {
    const P = G.player, key = Wp.key(w), mx = P.x + Math.cos(ang) * 18, my = P.y + Math.sin(ang) * 18;
    // muzzle flash + ejected casing
    FX.add({ x: mx, y: my, vx: 0, vy: 0, life: 0.06, max: 0.06, size: key === 'hellfire' || key === 'scatter' ? 34 : 18, color: '#ffe2a0', drag: 0, kind: 'flash' });
    if (key !== 'helios' || Math.random() < 0.25) FX.casing(P.x, P.y, ang);
    const col = (w.evo ? LL.EVOLVED[key] : LL.WEAPONS[w.id]).color;
    P.recoil = Math.min(1, (P.recoil || 0) + (key === 'hellfire' || key === 'scatter' || key === 'helios' ? 0.9 : 0.5));
    if (key === 'pulse') { // Viper Gauss-Carbine: magnetic flechettes (Ruptured)
      for (let i = 0; i < st.n; i++) spawnShot(w, st, ang + (i - (st.n - 1) / 2) * 0.07, range);
      FX.cone(mx, my, ang, 0.35, col, 3, 0.8); FX.ring(mx, my, col, 2, 14, 0.1, 2); play('gauss');
      if ((w.vol = (w.vol || 0) + 1) % 4 === 0) { // v1.1: every 4th volley a piercing gauss spike (240%)
        const sp = st.speed * 1.35 * G.stats.projSpd, sk = mkShot(mx, my, ang, sp, st.dmg * 2.4 * G.stats.dmg, range * 1.2 / sp, 5, 3 + G.stats.bonusPierce, '#a9c1f0', 'rail', G.rollCrit());
        sk.src = 'pulse'; sk.evo = true; G.shots.push(sk); FX.ring(mx, my, '#a9c1f0', 4, 34, 0.16, 3); G.shake(1.5, ang + Math.PI); play('railstorm');
      }
    } else if (key === 'helios') { // Ragnarok Rail-Storm: twin piercing rail lances
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      for (let i = 0; i < st.n; i++) { const o = (i - (st.n - 1) / 2) * 12; spawnShot(w, st, ang, range, 1, nx * o, ny * o); }
      FX.cone(mx, my, ang, 0.2, col, 8, 1.8); FX.ring(mx, my, '#e8483a', 4, 30, 0.16, 3); G.shake(2.5, ang + Math.PI); play('railstorm');
    } else if (key === 'hellfire') { // Hellfire Airburst Cannon: shells airburst at range into a ring of incendiary shrapnel
      for (let i = 0; i < st.n; i++) { const a = ang + (i - (st.n - 1) / 2) * 0.22, sh = mkShot(mx, my, a, st.speed * G.stats.projSpd, st.dmg * 2 * G.stats.dmg, range * 0.8 / (st.speed * G.stats.projSpd), 6, 0, col, 'flakshell', G.rollCrit()); sh.evo = true; sh.src = key; sh.onEnd = Wp.airburst; G.shots.push(sh); }
      FX.cone(mx, my, ang, 0.6, col, 12, 1.4); FX.smoke(mx, my, 3, '#3a332c', 10); G.shake(3.5, ang + Math.PI); play('hellfire');
      FX.add({ x: mx, y: my, vx: 0, vy: 0, life: 0.12, max: 0.12, size: 60, color: '#ffb04a', drag: 0, kind: 'flash' });
    } else if (key === 'scatter') {
      const core = Math.ceil(st.n * 0.4); // v1.1 choke pattern: tight high-velocity core + wide serrated spread
      for (let i = 0; i < st.n; i++) spawnShot(w, st, ang + (i < core ? U.rand(-0.08, 0.08) : U.rand(-st.spread / 2, st.spread / 2)), range * (i < core ? 1.15 : 1), i < core ? U.rand(1.1, 1.25) : U.rand(0.8, 1.05));
      FX.cone(mx, my, ang, 0.9, col, key === 'hellfire' ? 16 : 9, 1.2); FX.smoke(mx, my, 2, '#3a332c', 8);
      G.shake(key === 'hellfire' ? 4 : 2.5, ang + Math.PI); play(key);
      if (key === 'hellfire') { FX.ring(mx, my, '#ff6a2a', 8, 70, 0.25, 5); FX.add({ x: mx, y: my, vx: 0, vy: 0, life: 0.12, max: 0.12, size: 60, color: '#ffb04a', drag: 0, kind: 'flash' }); }
      if (!LL.Loadout.anchored()) { P.x -= Math.cos(ang) * 3; P.y -= Math.sin(ang) * 3; }
    } else if (key === 'tri') {
      w.burstLeft = st.n - 1; w.burstT = 0.065; w.burstAng = ang;
      spawnShot(w, st, ang, range); play('tri');
    } else if (key === 'raillance') { // Prism Lance Array: hitscan laser refracting through its first target
      Wp.prism(st, ang, range, mx, my);
      FX.cone(mx, my, ang, 0.25, col, 8, 1.6); G.shake(2.5, ang + Math.PI); play('prism');
      FX.ring(mx, my, col, 6, 50, 0.2, 3);
    }
    P.gunShots++;
    if (G.syn.has('overpressure') && P.gunShots % 4 === 0) {
      const s = mkShot(mx, my, ang, 900 * G.stats.projSpd, 40 * G.stats.dmg + G.wave * 4, 1.1, 9, 8, '#ffe2a0', 'heavy', G.rollCrit()); G.shots.push(s);
      FX.ring(mx, my, '#ffe2a0', 6, 40, 0.2, 3);
    }
    if (w === G.weapons[0]) {
      P.shotCount++;
      if (G.mods.has('swarm') && P.shotCount % 5 === 0) {
        for (const s of [-1, 1]) { const a = ang + s * 1.2; G.shots.push(mkShot(P.x, P.y, a, 520, 26 * G.stats.dmg, 2.2, 3, 0, '#ffb04a', 'missile', G.rollCrit())); }
        play('missile');
      }
    }
  }

  Wp.cluster = s => {
    for (let i = 0; i < (s.cluster || 4); i++) { const b = mkShot(s.x, s.y, Math.random() * U.TAU, U.rand(160, 300), s.dmg * 0.45, U.rand(0.25, 0.45), 3, 0, '#ff8a3d', 'bomblet', false); b.evo = true; G.shots.push(b); }
  };
  Wp.splinter = e => {
    for (let i = 0; i < 2; i++) G.shots.push(mkShot(e.x, e.y, Math.random() * U.TAU, 420, 12 * G.stats.dmg + G.wave, 0.9, 2.4, 0, '#ffd36b', 'mini', false));
  };
  Wp.mkShot = (...a) => mkShot(...a);
  Wp.chain = (from, dmg, n) => chain(from, dmg, n);
  Wp.updateOrbit = (w, dt) => updateOrbit(w, dt);
  function mkShot(x, y, ang, speed, dmg, life, r, pierce, color, kind, crit) {
    return { x, y, px: x, py: y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, dmg, life, r, pierce, hits: pierce > 0 ? new Set() : null, color, kind, crit, src: null, tp: G.tpCtx || null };
  }
  function spawnShot(w, st, ang, range, spMul = 1, ox = 0, oy = 0) {
    const P = G.player, key = Wp.key(w), sp = st.speed * spMul * G.stats.projSpd;
    const kind = key === 'scatter' ? 'pellet' : key === 'hellfire' ? 'flak' : key === 'raillance' ? 'slug' : key === 'helios' ? 'rail' : key === 'pulse' ? 'gauss' : 'bolt';
    const r = kind === 'slug' || kind === 'rail' ? 5 : kind === 'flak' ? 3.5 : kind === 'pellet' ? 3 : 2.8;
    const s = mkShot(P.x + Math.cos(ang) * 16 + ox, P.y + Math.sin(ang) * 16 + oy, ang, sp, st.dmg * G.stats.dmg, range / sp * G.stats.projSpd, r, (st.pierce || 0) + G.stats.bonusPierce, (w.evo ? LL.EVOLVED[key] : LL.WEAPONS[w.id]).color, kind, G.rollCrit());
    s.src = key; s.evo = w.evo;
    if (key === 'tri' && LL.WEAPONS.tri.track) s.trk = true;
    if (G.syn.has('overflow') && ++G.ovfN % 5 === 0) { s.r *= 2; s.dmg *= 2.5; s.pierce += 3; s.hits = s.hits || new Set(); s.evo = true; } // Kinetic Overflow
    G.shots.push(s);
  }

  function updateShots(dt) {
    const S = G.shots;
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i]; G.tpCtx = s.tp || null;
      s.px = s.x; s.py = s.y;
      if (s.trk) { // light tracking (Tri-Burst)
        if (!s.tgt || s.tgt.dead || (s.rt = (s.rt || 0) - dt) <= 0) { s.rt = 0.15; s.tgt = Wp.nearest(s.x, s.y, 300); }
        if (s.tgt) { const sp = Math.hypot(s.vx, s.vy); let a = Math.atan2(s.vy, s.vx); a += U.clamp(U.angDiff(a, Math.atan2(s.tgt.y - s.y, s.tgt.x - s.x)), -3.5 * dt, 3.5 * dt); s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp; }
      }
      if (s.kind === 'missile' || s.kind === 'mini' || s.kind === 'needle') {
        // retarget through the spatial grid at most every 0.12s (was a full enemy scan per shot per frame)
        if (!s.tgt || s.tgt.dead || (s.rt = (s.rt || 0) - dt) <= 0) { s.rt = 0.12; s.tgt = Wp.nearest(s.x, s.y, 520); }
        const t = s.tgt;
        const sp = Math.hypot(s.vx, s.vy) + dt * 500;
        let a = Math.atan2(s.vy, s.vx);
        if (t) a += U.clamp(U.angDiff(a, Math.atan2(t.y - s.y, t.x - s.x)), -7 * dt, 7 * dt);
        s.vx = Math.cos(a) * Math.min(sp, 900); s.vy = Math.sin(a) * Math.min(sp, 900);
        if (s.kind === 'missile' && Math.random() < 0.6) FX.add({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.35, max: 0.35, size: 5, color: '#3a332c', drag: 0, kind: 'smoke', grow: 10 });
      }
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.kind === 'disc') { // carbide discs ricochet off the arena border
        if (s.x < G.B.x0 + 40 || s.x > G.B.x1 - 40) { s.vx = -s.vx; s.x = U.clamp(s.x, G.B.x0 + 40, G.B.x1 - 40); FX.burst(s.x, s.y, '#fff0d0', 4, 0.5); }
        if (s.y < G.B.y0 + 40 || s.y > G.B.y1 - 40) { s.vy = -s.vy; s.y = U.clamp(s.y, G.B.y0 + 40, G.B.y1 - 40); FX.burst(s.x, s.y, '#fff0d0', 4, 0.5); }
      }
      if (s.life > 0) collide(s);
      if (s.life <= 0 || s.x < G.B.x0 || s.y < G.B.y0 || s.x > G.B.x1 || s.y > G.B.y1) {
        if (s.kind === 'flak' && s.life <= 0 && !s.pooled) spawnPool(s.x, s.y);
        if (s.kind === 'missile' && s.life > -1) { G.blast(s.x, s.y, s.blastR || 50, s.dmg * 0.6, s.boomCol || '#ffb04a', s.siege, s.blastSt); if (s.cluster) Wp.cluster(s); if (s.onBoom) s.onBoom(s); }
        if (s.kind === 'bomblet') G.blast(s.x, s.y, 42, s.dmg, '#ff8a3d', false, ['scorch', 2.5, 1]);
        if (s.onEnd && !s.ended) { s.ended = true; s.onEnd(s); }
        S[i] = S[S.length - 1]; S.pop();
      }
    }
  }

  function spawnPool(x, y) {
    let n = 0; for (const q of G.pools) if (q.src === 'flak') n++;
    if (n > 46) return; // separate cap from dash trails
    const p = LL.EVOLVED.hellfire.pool;
    G.pools.push({ src: 'flak', x, y, r: p.r, t: p.t, max: p.t, dps: (p.dps + G.wave * 2) * G.stats.dmg, tick: 0, color: LL.PAL.burn });
  }

  function collide(s) {
    const list = G.query(s.x, s.y, s.r + 50, tmp);
    for (const e of list) {
      if (e.dead || (s.hits && s.hits.has(e))) continue;
      const rr = e.r + s.r;
      if (U.dist2(s.x, s.y, e.x, e.y) > rr * rr) continue;
      // Aegis directional shield
      if (e.shield > 0) {
        const a = Math.atan2(s.y - e.y, s.x - e.x);
        if (Math.abs(U.angDiff(e.ang, a)) < 1.15) {
          e.shield -= s.dmg * (s.kind === 'slug' ? 2.5 : 1); e.shieldFlash = 0.1;
          FX.burst(s.x, s.y, LL.PAL.shield, 4, 0.5, 0.25, 1.6); play('block');
          if (e.shield <= 0) { e.shield = 0; e.shieldDown = 5; FX.ring(e.x, e.y, LL.PAL.shield, e.r, e.r * 2.6, 0.4, 4); G.shake(3); LL.Audio.play('explosion'); }
          if (s.kind === 'slug') { s.hits.add(e); continue; }
          s.life = 0; s.pooled = true; return;
        }
      }
      const vl = Math.hypot(s.vx, s.vy) || 1, kb = s.kind === 'pellet' || s.kind === 'flak' ? 240 : s.kind === 'slug' ? 180 : 80;
      const dmg = s.dmg * (s.crit ? G.stats.critMul : 1);
      if (!(FX.impact && FX.impact(s, e))) FX.burst(s.x, s.y, s.color, s.crit ? 7 : 3, 0.5, 0.25, 1.8); // v2.2.0: hit mark by damage type
      G.hurtEnemy(e, dmg, { crit: s.crit, kx: s.vx / vl * kb, ky: s.vy / vl * kb, canIgnite: true, kind: s.evo ? 'evo' : s.kind === 'shard' ? 'cryo' : null });
      if (s.kind === 'shard') e.chillT = Math.max(e.chillT || 0, 1.5);
      if (s.onHit) s.onHit(s, e);
      if ((s.kind === 'slug' || s.kind === 'prism') && s.crit) chain(e, s.dmg * LL.EVOLVED.raillance.chainMul, LL.EVOLVED.raillance.chain);
      if (s.kind === 'flak' && Math.random() < 0.35) { spawnPool(s.x, s.y); }
      if (Wp.onShotHit) Wp.onShotHit(s, e);
      if (s.kind === 'missile') { G.blast(s.x, s.y, (s.blastR || 50) + 5, s.dmg * 0.6, s.boomCol || '#ffb04a', s.siege, s.blastSt); if (s.cluster) Wp.cluster(s); if (s.onBoom) s.onBoom(s); s.life = -2; return; }
      if (s.kind === 'flakshell') { s.life = 0; return; }
      if (s.pierce > 0) { s.pierce--; s.hits.add(e); }
      else { s.life = 0; s.pooled = true; return; }
    }
  }

  function chain(from, dmg, n) {
    const hit = new Set([from]); let cur = from;
    for (let k = 0; k < n; k++) {
      let best = null, bd = 230 * 230;
      for (const e of G.query(cur.x, cur.y, 230)) { if (e.dead || hit.has(e)) continue; const d = U.dist2(cur.x, cur.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
      if (!best) break;
      FX.arc(cur.x, cur.y, best.x, best.y, '#d8f07a', 0.18);
      hit.add(best); G.hurtEnemy(best, dmg, { silent: true }); cur = best;
    }
    play('zap');
  }

  function updateOrbit(w, dt) {
    const st = Wp.stats(w), P = G.player, evo = w.evo;
    const n = st.n, R = st.orbitR, dmg = st.dmg * G.stats.dmg, hitCd = evo ? 0.18 : 0.3;
    w.orbA += st.spin * dt;
    w.orbs = w.orbs || [];
    w.orbs.length = n;
    for (let i = 0; i < n; i++) {
      const a = w.orbA + i * U.TAU / n, ox = P.x + Math.cos(a) * R, oy = P.y + Math.sin(a) * R;
      w.orbs[i] = { x: ox, y: oy, a };
      for (const e of G.query(ox, oy, 16, tmp)) {
        if (e.dead) continue;
        const rr = e.r + (evo ? 13 : 10);
        if (U.dist2(ox, oy, e.x, e.y) > rr * rr) continue;
        if ((w.hits.get(e) || 0) > G.time) continue;
        w.hits.set(e, G.time + hitCd);
        const crit = G.rollCrit(), ka = Math.atan2(e.y - P.y, e.x - P.x);
        FX.burst(ox, oy, st.color || LL.WEAPONS.orbit.color, 3, 0.4, 0.2, 1.5);
        G.hurtEnemy(e, dmg * (crit ? G.stats.critMul : 1), { crit, kx: Math.cos(ka) * 170, ky: Math.sin(ka) * 170, canIgnite: true, kind: evo ? 'evo' : null, status: ['shock', 1.5] });
        play(evo ? 'tesla' : 'orbit');
      }
      if (evo) {
        for (let j = G.eshots.length - 1; j >= 0; j--) {
          const b = G.eshots[j];
          if (U.dist2(ox, oy, b.x, b.y) < st.zapR * st.zapR) { FX.arc(ox, oy, b.x, b.y, st.color, 0.1, 4); FX.burst(b.x, b.y, st.color, 4, 0.4); G.eshots[j] = G.eshots[G.eshots.length - 1]; G.eshots.pop(); play('zap'); }
        }
      }
    }
    if (evo) {
      w.novaT = (w.novaT || 3) - dt;
      if (w.novaT <= 0) { // capacitor nova: periodic ring discharge
        w.novaT = 3; FX.ring(P.x, P.y, st.color, R * 0.5, R * 1.9, 0.4, 6); G.shake(3); play('storm');
        for (const e of G.query(P.x, P.y, R * 1.9)) if (!e.dead && U.dist2(P.x, P.y, e.x, e.y) < (R * 1.9) ** 2) { G.hurtEnemy(e, st.arcDmg * G.stats.dmg * G.stats.zap, { silent: true, kind: 'evo' }); e.stunT = Math.max(e.stunT || 0, 0.3); }
      }
      w.arcT -= dt * G.fireRateMul();
      if (w.arcT <= 0) {
        w.arcT = st.arcCd;
        const t = G.findTarget(P.x, P.y, st.arcR);
        if (t) {
          let o = w.orbs[0], bd = Infinity;
          for (const q of w.orbs) { const d = U.dist2(q.x, q.y, t.x, t.y); if (d < bd) { bd = d; o = q; } }
          FX.arc(o.x, o.y, t.x, t.y, st.color, 0.15); play('zap');
          G.hurtEnemy(t, st.arcDmg * G.stats.dmg, { silent: true });
        }
      }
    }
    if (Math.random() < dt) w.hits.forEach((_, e) => { if (e.dead) w.hits.delete(e); });
  }
})(window.LL);

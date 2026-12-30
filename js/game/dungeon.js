// VECTOR WARFARE v0.4 — Dungeon Expedition (Depth I–V). Strictly dungeon-only: room graph, blast doors, mini-map,
// power-adaptive scaling, mobility overdrive. One room is live at a time: G.B shrinks to the room, doors are wall gaps.
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G;
  const D = LL.Dungeon = {};
  const play = (n, a) => LL.Audio.play(n, a);
  const CX = 1200, CY = 1200, DOOR = 80; // room centre in world space, door half-width
  const DIRS = { N: [0, -1, 'S'], S: [0, 1, 'N'], E: [1, 0, 'W'], W: [-1, 0, 'E'] };
  D.roman = n => { let s = '', v = Math.max(1, Math.floor(n)); for (const [k, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (v >= k) { s += r; v -= k; } return s; };
  D.ROMAN = new Proxy([], { get: (t, k) => (k === 'length' ? 6 : isNaN(+k) ? t[k] : (+k > 0 ? D.roman(+k) : '')) });
  // Power-adaptive exponent per difficulty: Medium moderate → Cataclysmic aggressive
  D.ADAPT = { standard: 0.25, veteran: 0.32, overdrive: 0.4, cataclysm: 0.48 }; // v1.0: softened (power-adaptive HP)
  D.TYPES = { start: { n: 'Staging', c: '#6c736f', i: '' }, combat: { n: 'Combat', c: '#9aa39d', i: '' }, vault: { n: 'Armory Vault', c: '#f0c84a', i: 'V' },
    trap: { n: 'Trap Gauntlet', c: '#e8603e', i: 'T' }, shrine: { n: 'Shrine', c: '#b9e86a', i: 'S' }, boss: { n: 'Boss Sanctum', c: '#e8483a', i: 'B' } };

  // ---------- floor generation: grid random-walk tree + 1–2 loop edges (hybrid graph) ----------
  D.build = depth => {
    const n = U.clamp(7 + depth + U.randi(0, 1), 8, 16), rooms = [{ id: 0, gx: 0, gy: 0, type: 'start', nb: {} }], at = { '0,0': rooms[0] };
    let guard = 0;
    while (rooms.length < n && guard++ < 2000) {
      const r = U.pick(rooms), d = U.pick(Object.keys(DIRS)), [dx, dy, back] = DIRS[d], k = (r.gx + dx) + ',' + (r.gy + dy);
      if (at[k] || Object.keys(r.nb).length >= 3) continue;
      const nr = { id: rooms.length, gx: r.gx + dx, gy: r.gy + dy, type: 'combat', nb: {} };
      r.nb[d] = nr.id; nr.nb[back] = r.id; rooms.push(nr); at[k] = nr;
    }
    let loops = U.randi(1, 2);
    for (const r of U.shuffle(rooms.slice())) for (const d in DIRS) {
      if (loops <= 0 || r.nb[d] !== undefined) continue;
      const [dx, dy, back] = DIRS[d], o = at[(r.gx + dx) + ',' + (r.gy + dy)];
      if (o && Math.random() < 0.5) { r.nb[d] = o.id; o.nb[back] = r.id; loops--; }
    }
    // BFS distance from start -> farthest = Boss Sanctum; specials on other leaves/rooms
    const dist = { 0: 0 }, q = [0];
    while (q.length) { const c = rooms[q.shift()]; for (const d in c.nb) { const o = c.nb[d]; if (dist[o] === undefined) { dist[o] = dist[c.id] + 1; q.push(o); } } }
    const order = rooms.slice(1).sort((a, b) => dist[b.id] - dist[a.id]);
    order[0].type = 'boss';
    const rest = U.shuffle(order.slice(1));
    for (const t of ['vault', 'trap', 'shrine']) if (rest.length) rest.shift().type = t;
    for (const r of rooms) { r.cleared = r.type === 'start'; r.seen = r.type === 'start'; r.visited = r.type === 'start'; r.dist = dist[r.id]; }
    return rooms;
  };

  // ---------- run lifecycle ----------
  D.waveFor = depth => 1 + (depth - 1) * 2;
  D.start = depth => {
    const pa = LL.Save.data.settings.pacts;
    G.dg = { depth, rooms: D.build(depth), cur: 0, state: 'clear', t: 0, waves: 0, doorCd: 0, hpMul: 1, rew: 1, cleared: 0, pacts: { brittle: !!pa.brittle, overclock: !!pa.overclock, scarcity: !!pa.scarcity } };
    if (G.dg.pacts.brittle && !G.run.brittleLuck) { G.run.brittleLuck = true; G.run.mult *= 1.25; } // Brittle Plating: +25% Mythic/Key multiplier
    G.zones = []; G.wave = D.waveFor(depth);
    D.enter(0, null);
    LL.UI.banner(depth > 1 && G.dg && G.run.pushes ? 'DESCENDING — FLOOR ' + D.roman(depth) : 'DUNGEON FLOOR ' + D.roman(depth), 2.2);
  };
  D.nextFloor = () => { // Push Deeper inside a dungeon = descend
    const depth = G.dg.depth + 1; // infinite floors
    G.run.mult *= 1.1; // Mythic drop weight compounds per floor
    for (const e of G.enemies) e.dead = true;
    G.eshots.length = 0; G.shells.length = 0; G.mines.length = 0; G.lanes.length = 0;
    D.start(depth); G.state = 'run';
  };
  D.room = () => G.dg.rooms[G.dg.cur];
  D.size = r => r.type === 'boss' ? [1900, 1300] : r.type === 'trap' ? [1600, 1000] : [1500, 1040];
  // live power-adaptive scaling (recomputed at every room entry)
  D.rescale = () => {
    const dg = G.dg, pw = Math.max(100, LL.Meta.power(G.stats)), k = D.ADAPT[LL.Save.data.settings.difficulty] || 0.3;
    // v1.0 compounding floors: HP ×1.28/floor, damage ×1.07/floor (damage grows slower than HP so deep floors stay dodge-and-survive, not one-shot)
    const adapt = Math.pow(pw / 100, k), depthMul = Math.pow((LL.V13 && LL.V13.floor[LL.Save.data.settings.difficulty]) || 1.28, dg.depth - 1); // v1.3: steeper floors on Extreme+
    dg.hpMul = depthMul * adapt * ((LL.V13 && LL.V13.dgComp[LL.Save.data.settings.difficulty]) || 1); dg.dmgMul = Math.pow(1.07, dg.depth - 1) * (1 + 0.06 * (adapt - 1));
    dg.rew = Math.pow(1.22, dg.depth - 1) * Math.pow(adapt, 0.6) * (D.pactMul ? D.pactMul() : 1);
    dg.eliteBonus = Math.min(0.25, 0.015 * (dg.depth - 1));
  };
  D.enter = (id, fromDir) => {
    const dg = G.dg, r = dg.rooms[id], [w, h] = D.size(r), P = G.player;
    dg.cur = id; r.visited = r.seen = true;
    for (const d in r.nb) dg.rooms[r.nb[d]].seen = true; // reveal adjacent room icons
    G.B = { x0: CX - w / 2, y0: CY - h / 2, x1: CX + w / 2, y1: CY + h / 2 };
    // arrive just inside the door we came through
    const inset = 130;
    if (fromDir === 'N') { P.x = CX; P.y = G.B.y0 + inset; } else if (fromDir === 'S') { P.x = CX; P.y = G.B.y1 - inset; }
    else if (fromDir === 'W') { P.x = G.B.x0 + inset; P.y = CY; } else if (fromDir === 'E') { P.x = G.B.x1 - inset; P.y = CY; } else { P.x = CX; P.y = CY; }
    P.vx = P.vy = 0; G.cam.x = P.x; G.cam.y = P.y;
    G.shots.length = 0; G.wells.length = 0; G.ions.length = 0; G.pools.length = 0; G.lasers && (G.lasers.length = 0); G.pylons && (G.pylons.length = 0);
    G.eshots.length = 0; G.shells.length = 0; G.mines.length = 0; G.lanes.length = 0; G.beams.length = 0;
    for (const g of G.gems) { g.x = P.x; g.y = P.y; } for (const d of G.drops) { d.x = P.x; d.y = P.y; } // leftover loot follows you
    dg.doorCd = 0.6; D.rescale();
    if (!r.cleared) { dg.state = 'sealed'; dg.t = 0.8; dg.waves = 0; r.phase = 'arm'; play('plate23'); LL.UI.banner(D.TYPES[r.type].n.toUpperCase() + ' — BLAST DOORS SEALED', 1.4); }
    else dg.state = 'clear';
    if (r.type === 'shrine' && !r.used && r.phase !== 'ambush') { dg.state = 'clear'; r.cleared = true; }
  };
  D.clearRoom = () => {
    const dg = G.dg, r = D.room(), P = G.player;
    r.cleared = true; dg.state = 'clear'; dg.cleared++;
    for (const g of G.gems) g.mag = true; for (const d of G.drops) d.mag = true;
    const sc = Math.round((10 + dg.depth * 6) * dg.rew);
    G.run.scrap += sc;
    if (r.type === 'vault') { // Armory Vault payout
      for (let i = 0; i < 2; i++) G.drops.push({ type: 'gear', x: CX + U.rand(-60, 60), y: CY + U.rand(-60, 60), item: LL.Gear.make(LL.Gear.rollRarity(G.run.mult * 1.5, 2)), mag: true });
      if (Math.random() < 0.5) G.drops.push({ type: 'gear', x: CX, y: CY, item: LL.Gear.makeWeapon(LL.Gear.rollRarity(G.run.mult * 1.5, 2)), mag: true });
      if (Math.random() < 0.5) G.drops.push({ type: 'gear', x: CX, y: CY, item: LL.Loadout.makeCharm(LL.Gear.rollRarity(G.run.mult * 1.5, 1)), mag: true });
      const ds = Math.round(2 * dg.rew); LL.Save.data.account.designs += ds; LL.UI.toast('Armory Vault: +' + ds + ' Weapon Designs');
    }
    if (r.type === 'trap' && Math.random() < 0.5 * dg.rew) { LL.Save.data.account.keys++; G.run.keys++; LL.UI.toast('Trap Gauntlet survived: +1 Requisition Key'); }
    FX.ring(P.x, P.y, LL.PAL.xp, 20, 900, 0.7, 4); play('extract');
    LL.UI.banner('ROOM CLEARED — DOORS UNLOCKED  +' + sc + ' SCRAP', 1.6);
  };

  // ---------- encounters ----------
  function spawnIn(type, elite) {
    const B = G.B, P = G.player; let x, y, n = 0;
    do { x = U.rand(B.x0 + 90, B.x1 - 90); y = U.rand(B.y0 + 90, B.y1 - 90); } while (U.dist2(x, y, P.x, P.y) < 330 * 330 && n++ < 20);
    const e = LL.Enemies.spawnAt(type, x, y); e.dgr = true;
    if (!elite && Math.random() < (G.dg.eliteBonus || 0)) elite = true; // affix density rises with depth
    if (elite) { e.elite = true; e.hp = e.max = e.max * 2.6; e.r *= 1.25; e.dmg *= 1.3; e.heavy = true; } else LL.Enemies.rollElite(e);
    if (LL.Affix) LL.Affix.roll(e);
    FX.ring(x, y, '#ff6a3d', 4, 40, 0.3, 2);
    return e;
  }
  function wave(r) {
    const dg = G.dg, n = Math.round((9 + dg.depth * 4 + r.dist) * (r.type === 'vault' ? 0.6 : 1));
    for (let i = 0; i < n; i++) { const t = LL.Enemies.pickType(); if (t === 'skitterer') { for (let k = 0; k < 3; k++) spawnIn(t, false); i += 2; } else spawnIn(t, r.type === 'vault'); }
    dg.waves++; play('swarm');
  }
  const alive = () => G.enemies.some(e => e.dgr && !e.dead) || (G.boss && !G.boss.dead);
  function trapTick(dt, r) {
    r.trapT -= dt; r.trapK = (r.trapK || 0) - dt;
    const P = G.player, B = G.B;
    if (r.trapK <= 0) {
      r.trapK = Math.max(0.8, 1.5 - G.dg.depth * 0.1);
      if ((r.trapN = (r.trapN || 0) + 1) % 2) for (let i = 0; i < 5; i++) LL.Enemies.groundBlast(P.x + U.rand(-220, 220), P.y + U.rand(-220, 220), 90, 1.2, 14 * G.dg.dmgMul * (1 + 0.07 * G.wave));
      else { const horiz = Math.random() < 0.5, o = horiz ? U.rand(B.y0 + 120, B.y1 - 120) : U.rand(B.x0 + 120, B.x1 - 120);
        G.lanes.push(horiz ? { x1: B.x0, y1: o, x2: B.x1, y2: o, w: 30, t: 0, T: 1.1, dmg: 18 * G.dg.dmgMul, src: 'Room laser grid', fired: false } : { x1: o, y1: B.y0, x2: o, y2: B.y1, w: 30, t: 0, T: 1.1, dmg: 18 * G.dg.dmgMul, src: 'Room laser grid', fired: false }); play('laserUp'); }
    }
  }
  D.update = dt => {
    const dg = G.dg; if (!dg) return;
    const r = D.room(), P = G.player;
    dg.doorCd -= dt;
    if (dg.state === 'sealed') {
      dg.t -= dt;
      if (r.phase === 'arm' && dg.t <= 0) {
        r.phase = 'fight';
        if (r.type === 'boss') { D.spawnBoss ? D.spawnBoss() : defaultBoss(); }
        else if (r.type === 'trap') { r.trapT = 14 + dg.depth; for (let i = 0; i < 3 + dg.depth; i++) spawnIn('hopper', false); }
        else wave(r);
      } else if (r.phase === 'fight') {
        if (r.type === 'trap') { trapTick(dt, r); if (r.trapT <= 0) { for (const e of G.enemies) if (e.dgr && !e.dead) G.killEnemy(e); D.clearRoom(); } }
        else if (r.type === 'boss') { /* cleared through G.onBossKilled -> D.onBossKilled */ }
        else if (!alive()) { if (dg.waves < (r.type === 'vault' ? 1 : 2 + (dg.depth >= 3 ? 1 : 0))) { dg.t = 0.9; r.phase = 'arm'; } else D.clearRoom(); }
      }
    }
    if (r.type === 'shrine' && D.shrineTick) D.shrineTick(dt, r);
    else if (r.type === 'shrine' && !r.used && U.dist2(P.x, P.y, CX, CY) < 80 * 80) { // fallback shrine: repair + bonus draft
      r.used = true; G.heal(P.maxHp * 0.4); G.pendingLevels++; LL.UI.toast('Shrine: repaired, bonus draft'); play('perk');
    }
    // door transitions (only once the room is cleared)
    if (dg.state === 'clear' && dg.doorCd <= 0) {
      const B = G.B, m = 40 + P.r + 3;
      for (const d in r.nb) {
        const hit = d === 'N' ? P.y <= B.y0 + m && Math.abs(P.x - CX) < DOOR : d === 'S' ? P.y >= B.y1 - m && Math.abs(P.x - CX) < DOOR
          : d === 'W' ? P.x <= B.x0 + m && Math.abs(P.y - CY) < DOOR : P.x >= B.x1 - m && Math.abs(P.y - CY) < DOOR;
        if (hit) { play('dash'); D.enter(r.nb[d], DIRS[d][2]); break; }
      }
    }
  };
  function defaultBoss() {
    const w = G.wave; G.wave = 5 * Math.min(2, G.dg.depth); LL.Enemies.spawnBoss(); G.wave = w;
    const b = G.boss; if (b) { b.x = CX; b.y = G.B.y0 + 260; b.dgr = true; b.hp = b.max = b.max * G.dg.hpMul * 0.7; b.dmg *= G.dg.dmgMul; }
  }
  // called from G.onBossKilled
  D.onBossKilled = () => {
    const dg = G.dg, pr = LL.Save.data.progress.dungeon;
    pr.cleared[dg.depth] = true; pr.best = Math.max(pr.best || 0, dg.depth);
    D.room().cleared = true; dg.state = 'clear';
  };

  // ================= Boss Sanctum: THE FURNACE ARCHITECT (dungeon-only choreography) =================
  // P1: two rotating amber sightlines (1.8s telegraph fill) sweep 180°, then a 2.5s heat-vent punish window.
  // P2: an outer danger ring expands across the sanctum leaving one small inner safe-zone (1.5s countdown) — dash into it — then vent.
  // While venting the Architect takes +50% damage from crits (G.hurtEnemy checks e.vent).
  D.spawnBoss = () => {
    const dg = G.dg, w = G.wave; G.wave = 5 * Math.min(2, dg.depth);
    LL.Enemies.spawnBoss(); G.wave = w;
    const e = G.boss; if (!e) return;
    for (const o of G.enemies) if (o.parent === e) o.dead = true; e.guarded = false; // no juggernaut pylons on the Architect
    Object.assign(e, { bossId: 'architect', name: 'THE FURNACE ARCHITECT', color: '#ff7a2a', r: 66, x: CX, y: CY - 120, spd: 0, dgr: true, ai: architectAI, step: 0, st: 'idle', stT: 1.6, vent: 0 });
    e.hp = e.max = e.max * dg.hpMul * 0.8; e.dmg *= dg.dmgMul;
    LL.UI.banner('BOSS SANCTUM — THE FURNACE ARCHITECT', 2.2); play('siren');
  };
  function architectAI(e, dt, d, dx, dy) {
    const P = G.player;
    if (e.phase === 1 && e.hp < e.max * 0.5) { e.phase = 2; LL.UI.banner('ARCHITECT — CORE BREACH', 1.4); play('phase2'); FX.ring(e.x, e.y, e.color, e.r, 300, 0.6, 7); G.shake(10); }
    e.ang = Math.atan2(dy, dx);
    // drift slowly toward sanctum centre between attacks
    if (e.st === 'idle') { e.x += (CX - e.x) * dt * 0.6; e.y += (CY - 120 - e.y) * dt * 0.6; }
    e.stT -= dt;
    if (e.vent > 0) { e.vent -= dt; if (Math.random() < dt * 30) FX.add({ x: e.x + U.rand(-e.r, e.r), y: e.y + U.rand(-e.r, e.r) * 0.4, vx: U.rand(-30, 30), vy: -U.rand(80, 200), life: 0.6, max: 0.6, size: 8, color: '#5a4a3a', drag: 1, kind: 'smoke', grow: 20 }); }
    if (e.stT > 0) return;
    if (e.st === 'idle') {
      const useRing = e.phase === 2 && e.step % 2 === 0;
      e.step++;
      if (useRing) { // expanding danger ring with an inner safe-zone
        const a = Math.random() * U.TAU, r = U.rand(150, 300);
        G.dg.ring = { x: e.x, y: e.y, sx: U.clamp(P.x + Math.cos(a) * r, G.B.x0 + 140, G.B.x1 - 140), sy: U.clamp(P.y + Math.sin(a) * r, G.B.y0 + 140, G.B.y1 - 140), sr: 70, t: 0, T: 1.5, dmg: e.dmg * 2.2 };
        e.st = 'ring'; e.stT = 1.6; play('phaseUp'); LL.UI.banner('GET TO THE SAFE ZONE', 1.2);
      } else { // twin sightlines sweeping 180°
        // v1.0 fairness: each sightline sweeps 150° (not 180°), leaving two marked 30° safe wedges; dashing through a beam is also safe
        const dur = e.phase === 2 ? 1.8 : 2.2, sweep = Math.PI * 150 / 180, dir = Math.random() < 0.5 ? -1 : 1, base = Math.atan2(dy, dx) + Math.PI / 2, spin = dir * sweep / dur;
        e.safe = [0, Math.PI].map(o => [base + o + dir * sweep, base + o + dir * Math.PI]);
        for (const o of [0, Math.PI]) G.beams.push({ boss: e, ang: base + o, spin, len: 1400, w: 15, t: 0, T: 1.8, dur: e.phase === 2 ? 1.8 : 2.2, dmg: e.dmg * 1.1, fill: true });
        e.st = 'sweep'; e.stT = 1.8 + (e.phase === 2 ? 1.8 : 2.2); play('laserUp');
      }
      return;
    }
    // attack finished -> heat-vent punish window
    e.st = 'idle'; e.safe = null; e.vent = 2.5; e.stT = 2.5 + (e.phase === 2 ? 0.6 : 1.0);
    LL.UI.banner('HEAT VENT — CRITS +50%', 1.2); play('thermal'); FX.ring(e.x, e.y, '#ffb04a', e.r, e.r * 2.6, 0.5, 6);
    if (e.phase === 2) for (let i = 0; i < 16; i++) LL.Enemies.bullet(e.x, e.y, i / 16 * U.TAU, 200, e.dmg * 0.5, 6);
  }
  const baseUpdate = D.update;
  D.update = dt => {
    baseUpdate(dt);
    const g = G.dg && G.dg.ring; if (!g) return;
    g.t += dt;
    if (g.t >= g.T) {
      const P = G.player, safe = U.dist2(P.x, P.y, g.sx, g.sy) < (g.sr - 4) ** 2;
      FX.ring(g.x, g.y, '#ff6a2a', 40, 1400, 0.5, 10); G.shake(10); play('collapse');
      if (!safe) { G.hitBy('purge', G.boss); G.damagePlayer(g.dmg, g.x, g.y, ['corroded', 3]); } else FX.ring(g.sx, g.sy, '#9fe06b', g.sr, g.sr * 1.6, 0.4, 4);
      G.dg.ring = null;
    }
  };
  D.drawHazards = ctx => {
    const b = G.boss;
    if (b && b.safe && b.st === 'sweep') for (const [a1, a2] of b.safe) { // safe wedges
      ctx.fillStyle = 'rgba(159,224,107,0.10)'; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.arc(b.x, b.y, 1400, Math.min(a1, a2), Math.max(a1, a2)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(159,224,107,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]);
    }
    const g = G.dg && G.dg.ring; if (!g) return;
    const k = Math.min(1, g.t / g.T), B = G.B, R = 60 + k * 1500;
    // danger fill everywhere inside the expanding ring except the safe circle
    ctx.save(); ctx.beginPath(); ctx.rect(B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0); ctx.arc(g.sx, g.sy, g.sr, 0, U.TAU, true); ctx.clip('evenodd');
    ctx.fillStyle = 'rgba(232,72,58,' + (0.06 + 0.18 * k) + ')'; ctx.beginPath(); ctx.arc(g.x, g.y, R, 0, U.TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,106,42,0.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(g.x, g.y, R, 0, U.TAU); ctx.stroke();
    // safe zone: bright contrast ring + countdown sweep
    ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#9fe06b', g.sx, g.sy, g.sr * 1.6); ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#0c0d0d'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(g.sx, g.sy, g.sr, 0, U.TAU); ctx.stroke();
    ctx.strokeStyle = '#e8fbe0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(g.sx, g.sy, g.sr, 0, U.TAU); ctx.stroke();
    ctx.strokeStyle = '#9fe06b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(g.sx, g.sy, g.sr + 8, -Math.PI / 2, -Math.PI / 2 + U.TAU * (1 - k)); ctx.stroke();
    ctx.fillStyle = '#e8fbe0'; ctx.font = '700 19px ' + LL.Render.F_NUM; ctx.textAlign = 'center'; ctx.fillText((g.T - g.t).toFixed(1), g.sx, g.sy + 6);
  };

  // ================= Torment Pacts (pre-dungeon curses) =================
  D.PACTS = {
    brittle: { name: 'Brittle Plating', curse: '+25% damage taken', boon: '+25% Mythic / Key multiplier' },
    overclock: { name: 'Overclocked Hostiles', curse: '+20% enemy speed and attack rate', boon: '+30% reward multiplier' },
    scarcity: { name: 'Scarcity Protocol', curse: 'No Med-Pack drops', boon: '+35% reward multiplier' }
  };
  D.pactMul = () => { const p = G.dg ? G.dg.pacts : LL.Save.data.settings.pacts; return (p.overclock ? 1.3 : 1) * (p.scarcity ? 1.35 : 1); };

  // ================= Shrine Room: CURSED FOUNDRY ALTAR =================
  D.shrineEligibleEvo = () => G.weapons.find(w => !w.evo && LL.Drafts.evoReady && LL.Drafts.evoReady(w));
  D.shrineTick = (dt, r) => {
    const P = G.player, dg = G.dg;
    if (r.phase === 'ambush') {
      r.ambT -= dt; r.ambK = (r.ambK || 0) - dt;
      if (r.ambT > 0 && r.ambK <= 0) { r.ambK = Math.max(0.9, 1.8 - dg.depth * 0.15); spawnIn(U.pick(['rammer', 'aegis', 'hulk', 'hopper']), true); }
      if (r.ambT <= 0 && !alive()) { // ambush survived: Epic+ drop + instant evolution if eligible
        r.phase = 'done'; r.used = true;
        G.drops.push({ type: 'gear', x: CX, y: CY, item: LL.Gear.make(LL.Gear.rollRarity(G.run.mult * 1.5, 2)), mag: true });
        const w = D.shrineEligibleEvo(); if (w) LL.Drafts.apply({ kind: 'evo', id: w.id });
        D.clearRoom(); LL.UI.toast('Altar ambush survived: Epic+ secured' + (w ? ' · weapon evolved' : ''));
      }
      return;
    }
    if (r.used) return;
    const near = U.dist2(P.x, P.y, CX, CY) < 90 * 90;
    if (!near) { r.away = true; return; }
    if (r.away === false) return; // must step away after declining
    r.away = false; G.state = 'shrine'; LL.UI.showShrine(); LL.Audio.play('perk');
  };
  D.shrineOptions = () => {
    const can3 = G.run.scrap >= 150 && G.weapons.some(w => !w.evo && w.lv < 5);
    return [
      { k: 'ambush', name: '20s Elite Ambush', desc: 'Seal the altar and survive 20 seconds of elite reinforcements. Reward: guaranteed Epic+ gear and an instant Weapon Evolution if one is eligible' + (D.shrineEligibleEvo() ? ' (eligible now)' : '') + '.', ok: true },
      { k: 'tithe', name: 'Blood Tithe', desc: '−25% Max HP for this run. +35% run damage and +15% crit chance.', ok: !G.run.tithe },
      { k: 'reforge', name: 'Salvage Re-forge', desc: 'Pay 150 run scrap: a random equipped weapon gains +1 level.' + (can3 ? '' : ' (need 150 run scrap and an unmaxed weapon)'), ok: can3 }
    ];
  };
  D.shrinePick = i => {
    const o = D.shrineOptions()[i], r = D.room(), P = G.player; if (!o) { G.state = 'run'; LL.UI.clear(); return; }
    if (!o.ok) { LL.Audio.play('deny'); return; }
    if (o.k === 'ambush') { r.phase = 'ambush'; r.ambT = 20; r.ambK = 0.5; r.cleared = false; G.dg.state = 'sealed'; LL.UI.banner('ELITE AMBUSH — SURVIVE 20s', 1.6); LL.Audio.play('siren'); }
    else if (o.k === 'tithe') { G.run.tithe = true; r.used = true; G.recalc(); P.hp = Math.min(P.hp, P.maxHp); LL.UI.toast('Blood Tithe accepted'); FX.ring(P.x, P.y, '#c8323a', P.r, 160, 0.5, 5); }
    else { G.run.scrap -= 150; const pool = G.weapons.filter(w => !w.evo && w.lv < 5), w = U.pick(pool); w.lv++; r.used = true; G.recalc(); LL.UI.toast('Re-forged: ' + LL.WEAPONS[w.id].name + ' Lv.' + w.lv); FX.ring(P.x, P.y, '#f2c14e', P.r, 140, 0.4, 4); }
    LL.Audio.play('evolve'); G.state = 'run'; LL.UI.clear();
  };
  D.shrineLeave = () => { G.state = 'run'; LL.UI.clear(); };
  D.drawRoomExtra = (ctx, r) => {
    if (r.type !== 'shrine') return;
    const on = !r.used && r.phase !== 'ambush';
    ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, on ? '#c8323a' : '#3a2a20', CX, CY, 90 + Math.sin(G.time * 3) * 8); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#16120e'; ctx.fillRect(CX - 34, CY - 20, 68, 44); ctx.fillStyle = '#2a1a12'; ctx.fillRect(CX - 24, CY - 40, 48, 24);
    ctx.fillStyle = on ? '#ff6a2a' : '#4a3a2a'; ctx.fillRect(CX - 16, CY - 34, 32, 10);
    if (on) { ctx.strokeStyle = 'rgba(200,50,58,0.6)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(CX, CY, 90, 0, U.TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#e8dcc0'; ctx.font = '700 15px ' + LL.Render.F_NUM; ctx.textAlign = 'center'; ctx.fillText('CURSED FOUNDRY ALTAR', CX, CY + 46); }
    if (r.phase === 'ambush' && r.ambT > 0) { ctx.fillStyle = '#ff6a2a'; ctx.font = '700 23px ' + LL.Render.F_NUM; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(r.ambT) + 's', CX, CY + 70); }
  };
  // ---------- rendering: walls + blast doors (world space), mini-map (screen space) ----------
  D.drawRoom = ctx => {
    const dg = G.dg; if (!dg) return;
    const B = G.B, r = D.room(), sealed = dg.state === 'sealed', W = 40;
    ctx.fillStyle = '#050606';
    ctx.fillRect(B.x0 - 2000, B.y0 - 2000, (B.x1 - B.x0) + 4000, 2000); ctx.fillRect(B.x0 - 2000, B.y1, (B.x1 - B.x0) + 4000, 2000);
    ctx.fillRect(B.x0 - 2000, B.y0, 2000, B.y1 - B.y0); ctx.fillRect(B.x1, B.y0, 2000, B.y1 - B.y0);
    ctx.fillStyle = LL.D253.tape(ctx, '#4a3816', '#15120e', 28); ctx.fillRect(B.x0, B.y0, B.x1 - B.x0, W); ctx.fillRect(B.x0, B.y1 - W, B.x1 - B.x0, W); ctx.fillRect(B.x0, B.y0, W, B.y1 - B.y0); ctx.fillRect(B.x1 - W, B.y0, W, B.y1 - B.y0);
    for (const [i, lw, col] of [[W, 7, '#0a0908'], [W, 2, '#b98a35'], [W + 7, 1, '#6f5424']]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.strokeRect(B.x0 + i, B.y0 + i, B.x1 - B.x0 - 2 * i, B.y1 - B.y0 - 2 * i); }
    const signs = [];
    for (const d in r.nb) {
      const horiz = d === 'N' || d === 'S', x = horiz ? CX - DOOR : d === 'W' ? B.x0 : B.x1 - W, y = horiz ? (d === 'N' ? B.y0 : B.y1 - W) : CY - DOOR, w = horiz ? DOOR * 2 : W, h = horiz ? W : DOOR * 2;
      if (sealed) { // hazard-striped blast door
        ctx.fillStyle = '#2a1a12'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#d9a227';
        for (let i = 0; i < 8; i++) horiz ? ctx.fillRect(x + i * 20 + 4, y + 8, 8, h - 16) : ctx.fillRect(x + 8, y + i * 20 + 4, w - 16, 8);
        ctx.strokeStyle = '#e8483a'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
      } else {
        ctx.fillStyle = '#0d1110'; ctx.fillRect(x, y, w, h);
        ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#9fe06b', x + w / 2, y + h / 2, 60 + Math.sin(G.time * 4) * 6); ctx.globalCompositeOperation = 'source-over';
        signs.push([dg.rooms[r.nb[d]], x + w / 2, y + h / 2, d]);
      }
    }
    for (const s of signs) LL.D32.sign(ctx, ...s); // js/render/rooms32.js
    if (D.drawHazards) D.drawHazards(ctx);
    if (D.drawRoomExtra) D.drawRoomExtra(ctx, r);
    else if (r.type === 'shrine' && !r.used) { ctx.globalCompositeOperation = 'lighter'; FX.drawGlow(ctx, '#b9e86a', CX, CY, 70); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#2a3020'; ctx.fillRect(CX - 18, CY - 26, 36, 52); }
  };
  // room-type glyphs (geometric, shared by minimap + tactical map)
  function glyph(ctx, type, x, y, s, col) {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1.2, s * 0.12); ctx.beginPath();
    if (type === 'boss') { ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, s * 0.35, 0, U.TAU); ctx.fill(); }
    else if (type === 'trap') { ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.95, y + s * 0.75); ctx.lineTo(x - s * 0.95, y + s * 0.75); ctx.closePath(); ctx.stroke(); ctx.fillRect(x - s * 0.08, y - s * 0.3, s * 0.16, s * 0.6); }
    else if (type === 'shrine') { ctx.arc(x, y, s * 0.8, 0, U.TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, s * 0.28, 0, U.TAU); ctx.fill(); }
    else if (type === 'vault') { for (let i = 0; i < 6; i++) { const a = i / 6 * U.TAU; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * s * 0.85, y + Math.sin(a) * s * 0.85); } ctx.closePath(); ctx.stroke(); ctx.fillRect(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.6); }
    else if (type === 'start') { ctx.moveTo(x - s * 0.6, y + s * 0.4); ctx.lineTo(x, y - s * 0.4); ctx.lineTo(x + s * 0.6, y + s * 0.4); ctx.stroke(); }
    else { ctx.moveTo(x - s * 0.7, y); ctx.lineTo(x + s * 0.7, y); ctx.moveTo(x, y - s * 0.7); ctx.lineTo(x, y + s * 0.7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, s * 0.45, 0, U.TAU); ctx.stroke(); }
  }
  // draws the floor graph into a box; full = tactical overlay (shows unexplored wings + legend)
  function drawGraph(ctx, bx, by, bw, bh, full) {
    const dg = G.dg, rs = dg.rooms, minX = Math.min(...rs.map(r => r.gx)), maxX = Math.max(...rs.map(r => r.gx)), minY = Math.min(...rs.map(r => r.gy)), maxY = Math.max(...rs.map(r => r.gy));
    const cols = maxX - minX + 1, rows = maxY - minY + 1, pitch = Math.min(bw / cols, bh / rows), cs = pitch * 0.62;
    const ox = bx + (bw - pitch * cols) / 2, oy = by + (bh - pitch * rows) / 2;
    const pos = r => [ox + (r.gx - minX + 0.5) * pitch, oy + (r.gy - minY + 0.5) * pitch];
    const show = r => full || r.seen;
    ctx.lineWidth = Math.max(2, pitch * 0.08);
    for (const r of rs) for (const d in r.nb) { const o = rs[r.nb[d]]; if (o.id < r.id || !show(r) || !show(o)) continue; const [ax, ay] = pos(r), [cx, cy] = pos(o); ctx.strokeStyle = r.seen && o.seen ? '#4a5254' : 'rgba(74,82,84,0.35)'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx, cy); ctx.stroke(); }
    for (const r of rs) {
      if (!show(r)) continue;
      const [x, y] = pos(r), T = D.TYPES[r.type], cur = r.id === dg.cur, known = r.seen;
      ctx.fillStyle = !known ? 'rgba(20,22,23,0.7)' : r.cleared ? '#1b2320' : r.visited ? '#2e1814' : '#16191a';
      ctx.fillRect(x - cs / 2, y - cs / 2, cs, cs);
      if (cur) { const p = 0.55 + 0.45 * Math.sin(G.time * 5); ctx.strokeStyle = 'rgba(242,193,78,' + p + ')'; ctx.lineWidth = Math.max(2.5, cs * 0.12); ctx.strokeRect(x - cs / 2 - 3, y - cs / 2 - 3, cs + 6, cs + 6); }
      ctx.strokeStyle = !known ? 'rgba(90,98,100,0.5)' : r.cleared ? '#5d6e62' : T.c; ctx.lineWidth = Math.max(1.2, cs * 0.06);
      if (!known) ctx.setLineDash([4, 4]); ctx.strokeRect(x - cs / 2, y - cs / 2, cs, cs); ctx.setLineDash([]);
      if (known) glyph(ctx, r.type, x, y, cs * 0.3, r.cleared ? '#6f8a76' : T.c);
      else { ctx.fillStyle = 'rgba(140,150,150,0.5)'; ctx.font = 'bold ' + Math.round(cs * 0.4) + 'px Bahnschrift, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', x, y + cs * 0.14); }
      if (known && r.cleared && r.type !== 'start') { ctx.strokeStyle = '#9fe06b'; ctx.lineWidth = Math.max(1.5, cs * 0.08); ctx.beginPath(); ctx.moveTo(x + cs * 0.12, y + cs * 0.3); ctx.lineTo(x + cs * 0.24, y + cs * 0.42); ctx.lineTo(x + cs * 0.44, y + cs * 0.16); ctx.stroke(); }
      if (cur) { // operator position inside the active room
        const B = G.B, P = G.player, px = x - cs / 2 + (P.x - B.x0) / (B.x1 - B.x0) * cs, py = y - cs / 2 + (P.y - B.y0) / (B.y1 - B.y0) * cs;
        ctx.fillStyle = '#ffe2a0'; ctx.beginPath(); ctx.arc(px, py, Math.max(2.5, cs * 0.07), 0, U.TAU); ctx.fill();
      }
    }
  }
  D.mapOpen = false;
  D.toggleMap = () => { D.mapOpen = !D.mapOpen; play('ui'); };
  D.drawMap = (ctx, vw, vh) => {
    const dg = G.dg; if (!dg) return;
    const S = 220, ox = vw - S - 16, oy = 104;
    ctx.fillStyle = 'rgba(10,12,13,0.78)'; ctx.fillRect(ox, oy, S, S + 20); ctx.strokeStyle = '#2c3234'; ctx.lineWidth = 1; ctx.strokeRect(ox + 0.5, oy + 0.5, S - 1, S + 19);
    ctx.fillStyle = '#c8c6bc'; ctx.font = '700 14px ' + LL.Render.F_NUM; ctx.textAlign = 'left';
    ctx.fillText('FLOOR ' + D.roman(dg.depth) + ' · ' + dg.cleared + '/' + (dg.rooms.length - 1), ox + 8, oy + 15);
    ctx.textAlign = 'right'; ctx.fillStyle = '#7d8580'; ctx.fillText('[M] MAP', ox + S - 8, oy + 15);
    drawGraph(ctx, ox + 8, oy + 22, S - 16, S - 8, false);
    if (!D.mapOpen) return;
    const W = vw * 0.75, H = (vh || 720) * 0.75, x0 = (vw - W) / 2, y0 = ((vh || 720) - H) / 2;
    ctx.fillStyle = 'rgba(8,10,11,0.86)'; ctx.fillRect(x0, y0, W, H); ctx.strokeStyle = '#d9a227'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, W, H);
    ctx.fillStyle = '#f2c14e'; ctx.font = '700 21px ' + LL.Render.F_NUM; ctx.textAlign = 'left'; ctx.fillText('TACTICAL MAP — FLOOR ' + D.roman(dg.depth), x0 + 20, y0 + 32);
    ctx.fillStyle = '#7d8580'; ctx.font = '500 12px ' + LL.Render.F_TXT; ctx.fillText('Rooms cleared ' + dg.cleared + '/' + (dg.rooms.length - 1) + ' · enemies ×' + dg.hpMul.toFixed(2) + ' HP · rewards ×' + dg.rew.toFixed(2) + ' · press M to close', x0 + 20, y0 + 52);
    const LW = 210;
    drawGraph(ctx, x0 + 20, y0 + 70, W - LW - 50, H - 90, true);
    const lx = x0 + W - LW - 10; let ly = y0 + 84;
    ctx.fillStyle = '#c8c6bc'; ctx.font = '700 15px ' + LL.Render.F_NUM; ctx.fillText('LEGEND', lx, ly); ly += 22;
    for (const t of ['boss', 'combat', 'trap', 'shrine', 'vault', 'start']) { glyph(ctx, t, lx + 10, ly - 4, 8, D.TYPES[t].c); ctx.fillStyle = '#c8c6bc'; ctx.font = '500 12px ' + LL.Render.F_TXT; ctx.fillText(({ boss: 'Boss Sanctum', combat: 'Standard Combat', trap: 'Trap Gauntlet', shrine: 'Shrine / Altar', vault: 'Armory Vault', start: 'Staging' })[t], lx + 26, ly); ly += 24; }
    ly += 6; ctx.strokeStyle = '#5d6e62'; ctx.strokeRect(lx + 3, ly - 12, 14, 14); ctx.strokeStyle = '#9fe06b'; ctx.beginPath(); ctx.moveTo(lx + 6, ly - 5); ctx.lineTo(lx + 9, ly - 2); ctx.lineTo(lx + 15, ly - 9); ctx.stroke(); ctx.fillStyle = '#c8c6bc'; ctx.fillText('Cleared', lx + 26, ly); ly += 24;
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5; ctx.strokeRect(lx + 3, ly - 12, 14, 14); ctx.fillStyle = '#c8c6bc'; ctx.fillText('Active room', lx + 26, ly); ly += 24;
    ctx.strokeStyle = 'rgba(90,98,100,0.8)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]); ctx.strokeRect(lx + 3, ly - 12, 14, 14); ctx.setLineDash([]); ctx.fillText('Unexplored', lx + 26, ly);
  };

})(window.LL);

// ================= v1.5 — Dungeon minimap rebuild: room-centred scrolling map, live hostile blips, sealed-door locks,
// route-to-objective trace, compass pip to the Sanctum, chamfered panel; tactical overlay (M) shares the renderer =================
(function (LL) {
  const U = LL.U, G = LL.G, D = LL.Dungeon;
  const DV = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  const RC = { start: '#6c736f', combat: '#9aa39d', cache: '#f2c14e', elite: '#ff5a3a', market: '#9fd0a0', vault: '#f0c84a', trap: '#e8603e', shrine: '#b9e86a', boss: '#e8483a' };
  const NAME = { boss: 'Boss Sanctum', combat: 'Combat', trap: 'Trap Gauntlet', shrine: 'Shrine', vault: 'Armory Vault', start: 'Staging', cache: 'Requisition Cache', elite: 'Elite Den', market: 'Black Market' }; // v1.9: v1.8 rooms were missing here and crashed the minimap footer
  function cham(ctx, x, y, w, h, c) { ctx.beginPath(); ctx.moveTo(x + c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h - c); ctx.lineTo(x + w - c, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + c); ctx.closePath(); }
  function glyph(ctx, type, x, y, s, col) {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1.3, s * 0.16); ctx.beginPath();
    if (type === 'boss') { ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, s * 0.35, 0, U.TAU); ctx.fill(); }
    else if (type === 'trap') { ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.95, y + s * 0.75); ctx.lineTo(x - s * 0.95, y + s * 0.75); ctx.closePath(); ctx.stroke(); ctx.fillRect(x - s * 0.08, y - s * 0.3, s * 0.16, s * 0.6); }
    else if (type === 'shrine') { ctx.arc(x, y, s * 0.8, 0, U.TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, s * 0.28, 0, U.TAU); ctx.fill(); }
    else if (type === 'vault') { for (let i = 0; i < 6; i++) { const a = i / 6 * U.TAU; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * s * 0.85, y + Math.sin(a) * s * 0.85); } ctx.closePath(); ctx.stroke(); ctx.fillRect(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.6); }
    else if (type === 'start') { ctx.moveTo(x - s * 0.6, y + s * 0.4); ctx.lineTo(x, y - s * 0.4); ctx.lineTo(x + s * 0.6, y + s * 0.4); ctx.stroke(); }
    else if (type === 'cache') { ctx.strokeRect(x - s * 0.8, y - s * 0.6, s * 1.6, s * 1.2); ctx.moveTo(x - s * 0.8, y); ctx.lineTo(x + s * 0.8, y); ctx.stroke(); }
    else if (type === 'elite') { for (const q of [-1, 1]) { ctx.moveTo(x + q * s * 0.9, y - s); ctx.lineTo(x + q * s * 0.2, y + s); ctx.lineTo(x + q * s * 0.2, y - s * 0.1); ctx.closePath(); } ctx.fill(); }
    else if (type === 'market') { ctx.moveTo(x - s, y - s * 0.7); ctx.lineTo(x + s, y - s * 0.7); ctx.lineTo(x + s * 0.7, y); ctx.lineTo(x - s * 0.7, y); ctx.closePath(); ctx.fill(); ctx.strokeRect(x - s * 0.7, y, s * 1.4, s * 0.8); }
    else { ctx.moveTo(x - s * 0.6, y); ctx.lineTo(x + s * 0.6, y); ctx.moveTo(x, y - s * 0.6); ctx.lineTo(x, y + s * 0.6); ctx.stroke(); }
  }
  D.glyph = glyph;
  // BFS over known rooms: route from the active room to the Sanctum (once seen) or the nearest unvisited known room
  D.route = () => {
    const dg = G.dg, rs = dg.rooms, prev = { [dg.cur]: -1 }, q = [dg.cur];
    let goal = null; const boss = rs.find(r => r.type === 'boss' && r.seen);
    while (q.length) {
      const id = q.shift(), r = rs[id];
      if (id !== dg.cur && (boss ? r === boss : !r.visited)) { goal = id; break; }
      for (const d in r.nb) { const o = r.nb[d]; if (prev[o] === undefined && rs[o].seen) { prev[o] = id; q.push(o); } }
    }
    if (goal === null) return null;
    const path = []; for (let c = goal; c !== -1; c = prev[c]) path.unshift(c);
    return { path, boss: !!boss && rs[goal] === boss };
  };
  function graph(ctx, bx, by, bw, bh, pitch, full) {
    const dg = G.dg, rs = dg.rooms, cur = rs[dg.cur], cs = pitch * 0.64, door = pitch - cs;
    let cx, cy;
    if (full) { const xs = rs.map(r => r.gx), ys = rs.map(r => r.gy); cx = (Math.min(...xs) + Math.max(...xs)) / 2; cy = (Math.min(...ys) + Math.max(...ys)) / 2; }
    else { cx = cur.gx; cy = cur.gy; }
    const pos = r => [bx + bw / 2 + (r.gx - cx) * pitch, by + bh / 2 + (r.gy - cy) * pitch];
    const known = r => full || r.seen;
    const route = D.route(), onRoute = new Set(route ? route.path : []);
    ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
    // grid ticks
    ctx.strokeStyle = 'rgba(90,98,100,0.10)'; ctx.lineWidth = 1;
    for (let x = bx + ((bw / 2) % pitch); x < bx + bw; x += pitch) { ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x, by + bh); ctx.stroke(); }
    for (let y = by + ((bh / 2) % pitch); y < by + bh; y += pitch) { ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke(); }
    // corridors
    for (const r of rs) for (const d in r.nb) {
      const o = rs[r.nb[d]]; if (o.id < r.id || !known(r) || !known(o)) continue;
      const [ax, ay] = pos(r), [ox, oy] = pos(o), lit = onRoute.has(r.id) && onRoute.has(o.id) && Math.abs(route.path.indexOf(r.id) - route.path.indexOf(o.id)) === 1;
      ctx.strokeStyle = lit ? (route.boss ? '#e8483a' : '#f2c14e') : r.visited && o.visited ? '#4f585a' : 'rgba(79,88,90,0.45)';
      ctx.lineWidth = Math.max(2, pitch * (lit ? 0.12 : 0.09)); if (lit) ctx.setLineDash([pitch * 0.14, pitch * 0.1]); if (lit) ctx.lineDashOffset = -G.time * pitch * 0.5;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ox, oy); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const r of rs) {
      if (!known(r)) continue;
      const [x, y] = pos(r), isCur = r.id === dg.cur, col = RC[r.type] || '#9aa39d';
      const fill = !r.visited ? 'rgba(18,20,21,0.92)' : r.cleared ? '#18201c' : '#2a1713';
      ctx.fillStyle = fill; cham(ctx, x - cs / 2, y - cs / 2, cs, cs, cs * 0.18); ctx.fill();
      ctx.strokeStyle = r.cleared && r.type !== 'boss' ? '#4f6656' : !r.visited ? 'rgba(150,158,160,0.55)' : col; ctx.lineWidth = Math.max(1.2, cs * 0.06);
      if (!r.visited) ctx.setLineDash([3, 3]); cham(ctx, x - cs / 2, y - cs / 2, cs, cs, cs * 0.18); ctx.stroke(); ctx.setLineDash([]);
      if (r.type !== 'combat' || !r.visited) glyph(ctx, r.type, x, y, cs * 0.24, r.cleared && r.type !== 'boss' ? '#6f8a76' : col);
      if (r.cleared && r.type !== 'start') { ctx.fillStyle = '#9fe06b'; ctx.fillRect(x + cs / 2 - cs * 0.2, y - cs / 2 + cs * 0.08, cs * 0.12, cs * 0.12); }
      if (r.type === 'boss' && !r.cleared) { const p = 0.35 + 0.35 * Math.sin(G.time * 4); ctx.strokeStyle = 'rgba(232,72,58,' + p + ')'; ctx.lineWidth = 2; cham(ctx, x - cs / 2 - 4, y - cs / 2 - 4, cs + 8, cs + 8, cs * 0.22); ctx.stroke(); }
      if (isCur) {
        const p = 0.6 + 0.4 * Math.sin(G.time * 5); ctx.strokeStyle = 'rgba(242,193,78,' + p + ')'; ctx.lineWidth = Math.max(2.2, cs * 0.08);
        cham(ctx, x - cs / 2 - 3, y - cs / 2 - 3, cs + 6, cs + 6, cs * 0.2); ctx.stroke();
        const B = G.B, mx = (wx) => x - cs / 2 + U.clamp((wx - B.x0) / (B.x1 - B.x0), 0, 1) * cs, my = (wy) => y - cs / 2 + U.clamp((wy - B.y0) / (B.y1 - B.y0), 0, 1) * cs;
        // live hostile blips + commander
        ctx.fillStyle = 'rgba(232,96,62,0.9)'; let n = 0;
        for (const e of G.enemies) { if (e.dead || n++ > 80) continue; const s = e.boss ? 0 : 1.6; if (s) ctx.fillRect(mx(e.x) - s / 2, my(e.y) - s / 2, s, s); }
        if (G.boss && !G.boss.dead) { ctx.fillStyle = '#ff4f3a'; const bx2 = mx(G.boss.x), by2 = my(G.boss.y); ctx.beginPath(); ctx.moveTo(bx2, by2 - 4); ctx.lineTo(bx2 + 4, by2); ctx.lineTo(bx2, by2 + 4); ctx.lineTo(bx2 - 4, by2); ctx.fill(); }
        // operator heading pip
        const P = G.player, px = mx(P.x), py = my(P.y), a = P.face || 0;
        ctx.fillStyle = '#ffe2a0'; ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * 5, py + Math.sin(a) * 5); ctx.lineTo(px + Math.cos(a + 2.4) * 3.6, py + Math.sin(a + 2.4) * 3.6); ctx.lineTo(px + Math.cos(a - 2.4) * 3.6, py + Math.sin(a - 2.4) * 3.6); ctx.fill();
        // doors: red locks while sealed, amber gaps when open
        for (const d in r.nb) {
          const [dx, dy] = DV[d], ex = x + dx * cs / 2, ey = y + dy * cs / 2;
          if (dg.state === 'sealed') { ctx.fillStyle = '#e8483a'; ctx.fillRect(ex - 3, ey - 3, 6, 6); }
          else { ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex - dy * 5, ey - dx * 5); ctx.lineTo(ex + dy * 5, ey + dx * 5); ctx.stroke(); }
        }
      }
    }
    ctx.restore();
    // compass pip toward the Sanctum when it is outside the box
    const boss = rs.find(r => r.type === 'boss' && r.seen && !r.cleared);
    if (boss && !full) {
      const [x, y] = pos(boss), inside = x > bx && x < bx + bw && y > by && y < by + bh;
      if (!inside) {
        const ccx = bx + bw / 2, ccy = by + bh / 2, a = Math.atan2(y - ccy, x - ccx), k = Math.min((bw / 2 - 8) / Math.abs(Math.cos(a) || 1e-6), (bh / 2 - 8) / Math.abs(Math.sin(a) || 1e-6));
        const qx = ccx + Math.cos(a) * k, qy = ccy + Math.sin(a) * k;
        ctx.fillStyle = '#e8483a'; ctx.beginPath(); ctx.moveTo(qx + Math.cos(a) * 7, qy + Math.sin(a) * 7); ctx.lineTo(qx + Math.cos(a + 2.5) * 6, qy + Math.sin(a + 2.5) * 6); ctx.lineTo(qx + Math.cos(a - 2.5) * 6, qy + Math.sin(a - 2.5) * 6); ctx.fill();
      }
    }
    return route;
  }
  D.drawMap = (ctx, vw, vh) => {
    const dg = G.dg; if (!dg) return;
    if (dg.cur !== D.lastCur) { D.lastCur = dg.cur; if (D.lastCur !== undefined) LL.Audio.play('mapping'); }
    if (!D.mapOpen) {
    const W = 250, H = 232, ox = vw - W - 16, oy = 100, total = dg.rooms.length - 1, rs = dg.rooms, room = rs[dg.cur];
    ctx.save();
    LL.D253.plate(ctx, ox, oy, W, H, dg.state === 'sealed');
    ctx.textAlign = 'left'; ctx.fillStyle = '#e6e2d6'; ctx.font = '700 15px ' + LL.Render.F_NUM; ctx.fillText('FLOOR ' + D.roman(dg.depth), ox + 12, oy + 19);
    ctx.fillStyle = dg.state === 'sealed' ? '#e8603e' : '#9fe06b'; ctx.font = '700 13px ' + LL.Render.F_NUM; ctx.fillText(dg.state === 'sealed' ? 'DOORS SEALED' : 'DOORS OPEN', ox + 76, oy + 19);
    ctx.textAlign = 'right'; ctx.fillStyle = '#7d8580'; ctx.fillText('M · MAP', ox + W - 12, oy + 19);
    // cleared-room progress segments
    const sw = (W - 24 - (total - 1) * 2) / Math.max(1, total);
    for (let i = 0; i < total; i++) { ctx.fillStyle = i < dg.cleared ? '#9fe06b' : '#33291a'; ctx.fillRect(ox + 12 + i * (sw + 2), oy + 26, sw, 3); }
    const route = graph(ctx, ox + 8, oy + 36, W - 16, H - 68, 34, false);
    // footer: active room + objective
    ctx.textAlign = 'left'; ctx.font = '700 14px ' + LL.Render.F_NUM; ctx.fillStyle = RC[room.type] || '#c8c6bc';
    ctx.fillText(NAME[room.type].toUpperCase() + (room.cleared ? ' · CLEAR' : ''), ox + 12, oy + H - 18);
    ctx.font = '500 12px ' + LL.Render.F_TXT; ctx.fillStyle = route && route.boss ? '#e8603e' : '#9aa09a';
    ctx.fillText(route ? (route.boss ? 'SANCTUM ' + (route.path.length - 1) + ' ROOM' + (route.path.length > 2 ? 'S' : '') + ' AWAY' : 'NEXT: ' + NAME[rs[route.path[route.path.length - 1]].type].toUpperCase() + ' · ' + (route.path.length - 1) + ' AWAY') : 'ALL KNOWN ROOMS EXPLORED', ox + 12, oy + H - 6);
    const left = ['vault', 'shrine', 'trap'].filter(t => rs.some(r => r.type === t && !r.cleared && r.seen));
    left.forEach((t, i) => glyph(ctx, t, ox + W - 18 - i * 18, oy + H - 14, 5, RC[t]));
    ctx.restore(); return;
    }
    // tactical overlay: takes the minimap's place, clear of the Hull panel, the run numbers and the bottom bars
    const total = dg.rooms.length - 1, rs = dg.rooms, x0 = vw * 0.295, TW = vw - 16 - x0, y0 = 100, TH = (vh || 720) * 0.77 - y0, LW = 220;
    ctx.save();
    LL.D253.plate(ctx, x0, y0, TW, TH);
    ctx.fillStyle = '#f2c14e'; ctx.font = '700 23px ' + LL.Render.F_NUM; ctx.textAlign = 'left'; ctx.fillText('TACTICAL MAP · FLOOR ' + D.roman(dg.depth), x0 + 24, y0 + 36);
    ctx.fillStyle = '#9aa09a'; ctx.font = '500 12px ' + LL.Render.F_TXT; ctx.fillText('Rooms cleared ' + dg.cleared + '/' + total + ' · hostile Hull ×' + dg.hpMul.toFixed(2) + ' · rewards ×' + dg.rew.toFixed(2) + ' · M to close', x0 + 24, y0 + 56);
    const xs = rs.map(r => r.gx), ys = rs.map(r => r.gy), cols = Math.max(...xs) - Math.min(...xs) + 1, rows = Math.max(...ys) - Math.min(...ys) + 1;
    const gw = TW - LW - 60, gh = TH - 96, pitch = Math.min(gw / cols, gh / rows, 110);
    graph(ctx, x0 + 24, y0 + 72, gw, gh, pitch, true);
    let lx = x0 + TW - LW - 12, ly = y0 + 92;
    ctx.fillStyle = '#e6e2d6'; ctx.font = '700 15px ' + LL.Render.F_NUM; ctx.fillText('LEGEND', lx, ly); ly += 24;
    for (const t of ['boss', 'combat', 'elite', 'trap', 'shrine', 'vault', 'cache', 'market', 'start']) {
      if (!rs.some(r => r.type === t)) continue;
      const n = rs.filter(r => r.type === t), c = n.filter(r => r.cleared).length;
      glyph(ctx, t, lx + 9, ly - 4, 7, RC[t]); ctx.fillStyle = '#c8c6bc'; ctx.font = '500 12px ' + LL.Render.F_TXT; ctx.fillText(NAME[t], lx + 26, ly);
      ctx.textAlign = 'right'; ctx.fillStyle = '#7d8580'; ctx.fillText(t === 'start' ? '' : c + '/' + n.length, lx + LW - 20, ly); ctx.textAlign = 'left'; ly += 24;
    }
    ly += 8;
    const key = (draw, label) => { draw(); ctx.fillStyle = '#c8c6bc'; ctx.font = '500 12px ' + LL.Render.F_TXT; ctx.fillText(label, lx + 26, ly); ly += 24; };
    key(() => { ctx.fillStyle = '#9fe06b'; ctx.fillRect(lx + 5, ly - 10, 8, 8); }, 'Cleared');
    key(() => { ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.2; ctx.strokeRect(lx + 2, ly - 13, 14, 14); }, 'Active room');
    key(() => { ctx.strokeStyle = 'rgba(150,158,160,0.7)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 3]); ctx.strokeRect(lx + 2, ly - 13, 14, 14); ctx.setLineDash([]); }, 'Seen, not entered');
    key(() => { ctx.strokeStyle = '#e8483a'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(lx, ly - 5); ctx.lineTo(lx + 18, ly - 5); ctx.stroke(); ctx.setLineDash([]); }, 'Route to Sanctum');
    key(() => { ctx.fillStyle = '#e8483a'; ctx.fillRect(lx + 6, ly - 9, 6, 6); }, 'Sealed blast door');
    ctx.restore();
  };
})(window.LL);

// VECTOR WARFARE v0.4 — Elite Affixes (Sector Ops, Swarm Mode, Dungeons, Raid Lieutenants; never the Crucible raid boss).
(function (LL) {
  const U = LL.U, FX = LL.FX, G = LL.G;
  const A = LL.Affix = {};
  A.DEF = {
    laser: { name: 'Rotating Laser', color: '#ff6a2a' },
    mortar: { name: 'Mortar Bombardier', color: '#d9a227' },
    cryo: { name: 'Cryo-Aura', color: '#c9ddd2' },
    vampiric: { name: 'Leech-Coil', color: '#c8323a' },
    splitter: { name: 'Splitter', color: '#b9e86a' }
  };
  const KEYS = Object.keys(A.DEF);
  // 1 affix, 2 deeper/later (depth III+, wave 15+, or 30%); force = raid lieutenants
  A.roll = (e, force) => {
    if (!e || (!e.elite && !force) || e.raid || e.affix) return;
    const deep = (G.dg && G.dg.depth >= 3) || G.wave >= 15 || Math.random() < 0.3;
    e.affix = U.shuffle(KEYS.slice()).slice(0, deep ? 2 : 1).filter(k => !(k === 'splitter' && e.boss));
    e.affT = U.rand(1, 2.5);
    if (e.affix.includes('laser') && G.beams.length < LL.LIST_CAPS.beams) G.beams.push({ boss: e, ang: Math.random() * U.TAU, spin: (Math.random() < 0.5 ? -1 : 1) * 1.1, len: 240 + e.r * 2, w: 9, t: 0, T: 1.2, dur: 1e9, dmg: e.dmg * 0.6, affix: true });
  };
  A.tick = (e, mdt, dt) => {
    const P = G.player, d2 = U.dist2(e.x, e.y, P.x, P.y);
    e.affT -= mdt;
    if (e.affix.includes('mortar') && e.affT <= 0) { e.affT = 3.2; LL.Enemies.shell(e.x, e.y, P.x + U.rand(-40, 40), P.y + U.rand(-40, 40), 1.25, 70, e.dmg * 0.9); }
    if (e.affix.includes('cryo') && d2 < 130 * 130) LL.Status.pApply('chilled', 1);
    if (e.affix.includes('vampiric')) e.hp = Math.min(e.max, e.hp + e.max * (d2 < (e.r + P.r + 6) ** 2 ? 0.08 : 0.015) * dt);
  };
  A.onDeath = e => {
    if (!e.affix) return;
    if (e.affix.includes('splitter') && !e.split) for (let i = 0; i < 3; i++) { const c = LL.Enemies.spawnAt('skitterer', e.x + U.rand(-20, 20), e.y + U.rand(-20, 20)); c.split = true; c.dgr = e.dgr; c.wv = e.wv; c.hp = c.max = e.max * 0.12; c.color = '#b9e86a'; }
    // bonus loot
    for (let i = 0; i < 2 * e.affix.length; i++) G.drops.push({ type: 'scrap', x: e.x + U.rand(-16, 16), y: e.y + U.rand(-16, 16), v: 3 + Math.floor(G.wave / 3) });
    if (Math.random() < 0.15 * e.affix.length) { LL.Save.data.account.designs++; LL.UI.toast('Affix elite: +1 Weapon Design'); }
  };
  A.draw = (ctx, e) => {
    if (!e.affix) return;
    e.affix.forEach((k, i) => {
      const c = A.DEF[k].color;
      ctx.strokeStyle = FX.rgba(c, 0.75); ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.lineDashOffset = -G.time * 20 * (i ? -1 : 1);
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 13 + i * 5, 0, U.TAU); ctx.stroke(); ctx.setLineDash([]);
      const bx = e.x - (e.affix.length - 1) * 7 + i * 14, by = e.y + e.r + 16;
      ctx.fillStyle = '#0c0d0d'; ctx.fillRect(bx - 6, by - 6, 12, 12); ctx.fillStyle = c; ctx.fillRect(bx - 4, by - 4, 8, 8);
    });
    if (e.affix.includes('cryo')) { ctx.strokeStyle = FX.rgba('#c9ddd2', 0.2 + 0.1 * Math.sin(G.time * 4)); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, 130, 0, U.TAU); ctx.stroke(); }
  };
})(window.LL);

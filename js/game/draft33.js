// VECTOR WARFARE v3.0.0 — smart auto-draft (LL.Drafts.smart). Loads after ops33.js. Every card gets one score for the build in hand:
// a strong weapon first, then weapons and modules that cover what is missing or share a module. The player's rule order settles close calls.
(function (LL) {
  const D = LL.Drafts, G = LL.G, U = LL.U, W = LL.WEAPONS;
  // measured in the Proving Ground: strength when picked, strength evolved (1 = the best of the ten), and the job it does
  const T = D.TIER33 = {
    pulse: [1, 0.45, 'line'], scatter: [0.8, 0.52, 'close'], tri: [0.86, 0.5, 'line'], arcwelder: [0.54, 0.5, 'crowd'], razor: [0.52, 0.32, 'crowd'],
    cryo: [0.85, 0.87, 'close'], magspike: [0.68, 0.6, 'blast'], ionbeacon: [0.64, 0.5, 'blast'], seeker: [0.35, 1, 'seek'], repulsor: [0.14, 0.36, 'close']
  };
  const JOB = { voidcore: 'crowd', glaive: 'crowd', chrono: 'line', mortar: 'blast', sovereign: 'line', cataclysm: 'blast', nullmeridian: 'line', escapement: 'crowd' };
  const LIKES = { // what an Operator gets more out of
    baseline: {}, deadeye: { pulse: 0.2, tri: 0.25, magspike: 0.15 }, vulcan: { pulse: 0.25, tri: 0.25, arcwelder: 0.1 }, bulwark: { scatter: 0.2, cryo: 0.2, repulsor: 0.25, arcwelder: 0.1 },
    spectre: { scatter: 0.2, razor: 0.15, cryo: 0.1 }, sapper: { seeker: 0.3, magspike: 0.3, ionbeacon: 0.25 }
  };
  const STAT = { coil: 1, thermite: 1, sensor: 0.75, optics: 0.7, gyro: 0.35, containment: 0.35, capacitor: 0.5, mesh: 0.4, servo: 0.3, magnet: 0.25, tank: 0.05 };
  const SYN = { splinter: 0.7, discharge: 0.4, overpressure: 0.7, cascade: 0.45, frostbite: 0.3, fieldsalvage: 0.2, thermalshock: 0.2, overloop: 0.75, ricochet: 0.85, execute: 0.7, overflow: 0.7, catalyzer: 0.4, chain10: 0.25, chain25: 0.5, chain50: 0.4, chain100: 0.8 };
  const own = () => G.weapons.map(w => w.id), has = id => G.weapons.some(w => w.id === id), op = () => (G.op && G.op.id) || 'baseline', job = id => T[id] ? T[id][2] : JOB[id];
  const late = () => U.clamp(((G.player && G.player.lvl) || 1) / 30, 0, 1), crit = () => /deadeye|vulcan/.test(op());
  const hurt = () => G.player ? U.clamp(1.2 - G.player.hp / Math.max(1, G.player.maxHp) * 1.5, 0, 1) : 0;
  const str = id => { const t = T[id] || [1, 1], k = 0.35 + 0.4 * late(); return t[0] * (1 - k) + t[1] * k; };
  // how well a new weapon fits the ones already carried
  D.fit33 = id => {
    let f = str(id) + ((LIKES[op()] || {})[id] || 0); const l = own(), same = l.filter(x => job(x) === job(id)).length, pair = W[id].pair;
    f += same ? -0.12 * same : 0.18; if (G.passives[pair]) f += 0.3; else if (l.some(x => W[x].pair === pair)) f += 0.2;
    else if (Object.keys(G.passives).length >= LL.MAX_PASSIVES) f -= 0.35; // its module would no longer fit
    if (has('cryo') && job(id) === 'blast') f += 0.08; return f;
  };
  const stat = id => {
    let v = STAT[id] || 0.3; const l = own(), n = j => l.filter(x => job(x) === j).length;
    if (id === 'sensor' || id === 'optics') v += crit() ? 0.3 : 0; if (id === 'containment') v += 0.12 * (n('blast') + n('crowd')); if (id === 'capacitor' && (has('arcwelder') || has('ionbeacon'))) v += 0.35;
    if (id === 'gyro') v += 0.1 * (n('line') + (has('razor') ? 2 : 0)); if (id === 'tank' && has('cryo')) v += 0.65; if (id === 'mesh') v += 0.25 * late() + 0.8 * hurt(); if (id === 'magnet') v += 0.3 * (1 - late());
    return v;
  };
  D.smart = (o, order) => {
    const st = LL.Save.data.settings, w = o.id && G.weapons.find(x => x.id === o.id); let v = 0;
    if (o.kind === 'evo') v = 200;
    else if (o.kind === 'wup') { const i = G.weapons.indexOf(w); v = 34 + 7 * w.lv + 18 * str(o.id) + (i === 0 ? 8 : 0) + (G.passives[W[o.id].pair] ? 10 : 0); } // finish what is close to evolving
    else if (o.kind === 'wnew') v = 68 - 10 * G.weapons.length + 34 * D.fit33(o.id);
    else if (o.kind === 'pnew' || o.kind === 'pup') {
      const P = LL.pairsOf(o.id).map(id => G.weapons.find(x => x.id === id && !x.evo)).filter(Boolean), up = o.kind === 'pup', lv = G.passives[o.id] || 0; v = 26 + 30 * stat(o.id);
      if (!up) {
        if (P.length) v += 10 + 8 * Math.max(...P.map(x => x.lv)) + 8 * (P.length - 1);
        else { const free = LL.MAX_PASSIVES - Object.keys(G.passives).length, need = new Set(G.weapons.filter(x => !x.evo && !G.passives[W[x.id].pair]).map(x => W[x.id].pair)).size + Math.max(0, LL.MAX_WEAPONS - G.weapons.length) * 0.5; if (free <= need) v -= 45; } // keep the slot for a module that evolves something
      } else v += lv === LL.MAX_LV - 1 ? 8 : 2; // the last level opens its Mastery
    } else if (o.kind === 'syn') {
      v = 30 + 40 * (SYN[o.id] === undefined ? 0.4 : SYN[o.id]);
      if (has('cryo')) v += { frostbite: 26, thermalshock: own().some(x => job(x) === 'blast') ? 26 : 8, catalyzer: 14 }[o.id] || 0; if (G.passives.thermite) v += { cascade: 18, catalyzer: 10 }[o.id] || 0;
    } else if (o.kind === 'heal') v = 4 + 60 * hurt(); else if (o.kind === 'scrap') v = 6;
    if (st.prefW && o.id === st.prefW && (o.kind === 'wnew' || o.kind === 'wup')) v += 60; if (st.prefP && o.id === st.prefP && (o.kind === 'pnew' || o.kind === 'pup')) v += 60;
    const C = LL.C25 && !G.lab && !G.wk && o.id && LL.C25.d && LL.C25.d().fav[o.id]; if (C) v += C > 0 ? 10 * C : -20; // Draft Favor
    return Math.max(0.1, v + 1.2 * order);
  };
})(window.LL);

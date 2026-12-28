// VECTOR WARFARE v2.7.0 — rendered sound (LL.Snd). Music stems and heavy one-shots made with tools/audio, stored as scripts in
// js/audio/data/ and loaded on demand. Wraps LL.Audio.play and LL.Music.tick: whatever is not loaded, or cannot be decoded, still
// plays through the live synth in audio.js and music22.js. Loads after music22.js.
(function (LL) {
  const A = LL.Audio, M = LL.Music, U = LL.U, Snd = LL.Snd = {}, st = () => LL.Save.data.settings;
  const raw = {}, state = {}; // group: undefined, 'load', 'ready' or 'fail'
  const buf = {}; // group -> name -> AudioBuffer

  // ---------------- loading ----------------
  Snd.add = (group, name, text) => { const s = atob(text), n = s.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = s.charCodeAt(i); (raw[group] || (raw[group] = {}))[name] = a.buffer; };
  const decode = data => new Promise((ok, no) => { const p = A.ctx.decodeAudioData(data.slice(0), ok, no); if (p && p.catch) p.catch(no); });
  const fail = g => err => { state[g] = 'fail'; delete buf[g]; console.warn('sound group ' + g + ' not available, using the synth', err || ''); };
  const unpack = g => Promise.all(Object.keys(raw[g] || {}).map(k => decode(raw[g][k]).then(b => [k, b]))).then(all => { if (!all.length) throw new Error('empty'); buf[g] = Object.fromEntries(all); state[g] = 'ready'; }).catch(fail(g));
  Snd.need = g => {
    if (state[g] || !A.ctx) return;
    if (typeof document === 'undefined' || !document.head) { state[g] = 'fail'; return; }
    state[g] = 'load'; if (raw[g]) { unpack(g); return; }
    const s = document.createElement('script'); s.src = 'js/audio/data/' + g + '.js'; s.onload = () => unpack(g); s.onerror = fail(g); document.head.appendChild(s);
  };
  Snd.free = g => { if (state[g] === 'ready') { delete buf[g]; state[g] = undefined; } }; // decoded audio is large; the packed copy stays
  Snd.state = g => state[g];

  // ---------------- one-shots ----------------
  // s: takes, v: volume, gap: shortest time between two, keep: also play the synth cue, p: pitch, when: only for some arguments
  const boom = ['boom0', 'boom1', 'boom2'], blast = ['blast0', 'blast1'], rail = ['rail0', 'rail1'], shot = ['shot0', 'shot1'], clank = ['clank0', 'clank1'], toll = ['toll0', 'toll1'];
  const CUE = Snd.CUE = {
    explosion: { s: boom, v: 0.4, gap: 0.06, big: { s: blast, v: 0.8, gap: 0.12 } }, hellfire: { s: boom, v: 0.42, gap: 0.1, p: 0.92 }, flakburst: { s: boom, v: 0.3, gap: 0.08, p: 1.3 }, detonate: { s: boom, v: 0.26, gap: 0.07, p: 1.45 },
    m84det: { s: boom, v: 0.42, gap: 0.08, p: 1.12 }, hammer: { s: boom, v: 0.45, gap: 0.1, p: 0.82 }, rod: { s: boom, v: 0.4, gap: 0.08, p: 0.9 }, breakup: { s: boom, v: 0.34, gap: 0.08, p: 1.05 }, wallbreak: { s: boom, v: 0.38, gap: 0.1, p: 0.96 },
    bomblet: { s: boom, v: 0.16, gap: 0.09, p: 1.6 }, siege: { s: blast, v: 0.76, gap: 0.12, p: 1.05 }, collapse: { s: blast, v: 0.76, gap: 0.12, p: 0.92 }, land22: { s: blast, v: 0.8, gap: 0.4 }, phaseshift: { s: blast, v: 0.5, gap: 0.3, p: 0.85, keep: true },
    kill: { s: ['kill0', 'kill1', 'kill2'], v: 0.1, gap: 0.035 }, hurt: { s: ['hurt0', 'hurt1'], v: 0.3, gap: 0.12 }, wallhit: { s: clank, v: 0.07, gap: 0.07 }, plate23: { s: clank, v: 0.3, gap: 0.3, p: 0.7 }, socket: { s: clank, v: 0.2, gap: 0.08 }, equip: { s: clank, v: 0.2, gap: 0.1, p: 0.86 },
    scatter: { s: shot, v: 0.15, gap: 0.08 }, concuss: { s: shot, v: 0.18, gap: 0.1, p: 0.8 }, raillance: { s: rail, v: 0.17, gap: 0.08 }, railstorm: { s: rail, v: 0.16, gap: 0.08, p: 1.12 }, ballista: { s: rail, v: 0.19, gap: 0.09, p: 0.9 }, lane23: { s: rail, v: 0.4, gap: 0.2, p: 0.8 },
    blackwell: { s: ['grav'], v: 0.25, gap: 0.12 }, gravitize: { s: ['grav'], v: 0.22, gap: 0.2, p: 0.85 }, cataclysm: { s: ['grav'], v: 0.26, gap: 0.15, p: 0.75, keep: true },
    timeblast: { s: toll, v: 0.28, gap: 0.1, p: 1.3 }, timenoon: { s: toll, v: 0.42, gap: 0.16 }, timehour: { s: toll, v: 0.44, gap: 0.12, p: 0.8, keep: true }, timebreak: { s: blast, v: 0.45, gap: 0.4, p: 1.15, keep: true },
    siren: { s: ['siren'], v: 0.34, gap: 1.5, even: true }, od26: { s: ['drive'], v: 0.24, gap: 0.5 }, death: { s: ['death'], v: 0.5, gap: 1, even: true }, extract: { s: ['win'], v: 0.27, gap: 1, even: true }, evolve: { s: ['evolve'], v: 0.38, gap: 0.3, even: true }, forge: { s: ['evolve'], v: 0.38, gap: 0.3, p: 0.84, even: true },
    levelup: { s: ['level'], v: 0.24, gap: 0.12, even: true }, crate: { s: ['crate'], v: 0.32, gap: 0.08 }, crateopen: { s: ['crate'], v: 0.2, gap: 0.08, p: 1.25 }, land: { s: ['reveal'], v: 0.42, gap: 0.2, even: true, when: a => a >= 3 }
  };
  const last = {}, live = {}; // live: running copies per take list, so a crowded field stays readable
  const shoot = (name, c) => {
    const t = A.ctx.currentTime; if (last[name] !== undefined && t - last[name] < c.gap) return; last[name] = t;
    const key = c.s[0], n = live[key] || 0; if (n >= 6) return;
    let i = Math.floor(Math.random() * c.s.length); if (c.s.length > 1 && i === c.li) i = (i + 1) % c.s.length; c.li = i;
    const src = A.ctx.createBufferSource(), g = A.ctx.createGain(); src.buffer = buf.sfx[c.s[i]];
    src.playbackRate.value = (c.p || 1) * (c.even ? 1 : 1 + (Math.random() - 0.5) * 0.16); g.gain.value = c.v * (c.even ? 1 : 0.88 + Math.random() * 0.24) / (1 + n * 0.22);
    src.connect(g); g.connect(A.bus[A.busOf(name)]); live[key] = n + 1; src.onended = () => { live[key]--; g.disconnect(); }; src.start();
  };
  const basePlay = A.play;
  A.play = (name, arg) => {
    let c = CUE[name]; if (!c || state.sfx !== 'ready' || !A.ctx || (c.when && !c.when(arg))) return basePlay(name, arg);
    if (c.big && arg) { c = c.big; name += '+'; } if (A.ctx.state !== 'running') return;
    shoot(name, c); if (c.keep) basePlay(name, arg);
  };
  const baseBus = A.busOf; A.busOf = name => baseBus(name.replace('+', ''));

  // ---------------- music ----------------
  const PAD = 0.1, LEN = { menu: 80 / 3, field: 38.4, boss: 32 }, BARS = { menu: 8, field: 16, boss: 16 };
  const up = (x, a, b) => { const t = U.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  Snd.LAYER = { // volume of each layer for a fight intensity of 0 to 1 (M.read)
    menu: { pad: () => 1, keys: () => 0.9 },
    field: { pad: i => 1 - 0.3 * i, bass: i => 0.95 * up(i, 0.15, 0.3), drums: i => 0.9 * up(i, 0.26, 0.5), lead: i => 0.85 * up(i, 0.5, 0.72) },
    boss: { pad: () => 0.85, bass: () => 0.95, drums: () => 0.95, lead: i => 0.9 * up(i, 0.82, 0.93) }
  };
  let cur = null;
  const stop = (p, time) => { const t = A.ctx.currentTime; p.out.gain.cancelScheduledValues(t); p.out.gain.setTargetAtTime(0, t, time / 4); for (const k in p.src) p.src[k].stop(t + time); setTimeout(() => p.out.disconnect(), time * 1000 + 200); };
  const start = mode => {
    const c = A.ctx, t = c.currentTime + 0.03, p = { mode, src: {}, gain: {}, out: c.createGain() }, id = LL.G.sector ? LL.G.sector.id : LL.Save.data.progress.sector;
    const rate = mode === 'menu' ? 1 : Math.pow(2, U.clamp(((M.KEY[id] || [38])[0] - 38), -3, 3) / 12), from = PAD + LEN[mode] / BARS[mode] * 4 * Math.floor(Math.random() * BARS[mode] / 4); // sectors keep their own key; darker ones run lower and slower
    p.sector = id; p.out.gain.value = 0; p.out.gain.setTargetAtTime(0.55, t, mode === 'boss' ? 0.12 : 0.6); p.out.connect(A.bus.music);
    for (const k in Snd.LAYER[mode]) {
      const s = p.src[k] = c.createBufferSource(), g = p.gain[k] = c.createGain(); s.buffer = buf[mode][mode + '_' + k]; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LEN[mode]; s.playbackRate.value = rate;
      g.gain.value = Snd.LAYER[mode][k](M.i); s.connect(g); g.connect(p.out); s.start(t, from);
    }
    return p;
  };
  Snd.now = () => cur;
  const baseTick = M.tick;
  M.tick = () => {
    if (!A.ctx || A.ctx.state !== 'running' || !A.bus || !LL.Save.data) return;
    Snd.need('sfx');
    const s = st(); if (s.muted || !(s.volMusic > 0) || !(s.volume > 0)) { if (cur) { stop(cur, 0.2); cur = null; } M.next = 0; return; }
    const [mode, want] = M.read(), G = LL.G; Snd.need(mode); if (mode === 'field') Snd.need('boss');
    if (state[mode] === 'fail') { if (cur) { stop(cur, 1); cur = null; } return baseTick(); }
    if (state[mode] !== 'ready') return; // a short silence while the first score loads
    const t = A.ctx.currentTime, dt = U.clamp(t - M.t, 0, 0.2); M.t = t; M.want = want; M.mode = mode; M.i += (want - M.i) * Math.min(1, dt * (want > M.i ? 0.7 : 0.28));
    const sector = LL.G.sector ? LL.G.sector.id : LL.Save.data.progress.sector;
    if (!cur || cur.mode !== mode || (mode !== 'menu' && cur.sector !== sector)) {
      if (cur) stop(cur, mode === 'boss' ? 0.9 : 2.4); cur = start(mode);
      if (mode === 'field') Snd.free('menu'); if (mode === 'menu') { Snd.free('field'); Snd.free('boss'); }
    }
    const held = G.state !== 'run' && mode !== 'menu', low = !held && G.player && mode !== 'menu' && G.player.hp < G.player.maxHp * 0.3, lp = held ? 620 : low ? 1100 : 16000;
    if (lp !== M.lp) { M.lp = lp; A.musicLp.frequency.setTargetAtTime(lp, t, 0.25); }
    if (!(cur.at > t - 0.1)) { cur.at = t; for (const k in cur.gain) cur.gain[k].gain.setTargetAtTime(Snd.LAYER[mode][k](M.i), t, 0.35); }
  };
})(window.LL);

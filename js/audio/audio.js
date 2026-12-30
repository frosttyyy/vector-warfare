// LAST LIGHT v0.3 — procedural Web Audio synth (no audio files)
(function (LL) {
  const A = LL.Audio = { ctx: null, master: null, noiseBuf: null, last: {} };

  A.init = () => {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    A.ctx = new C();
    const comp = A.ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
    A.master = A.ctx.createGain();
    A.master.connect(comp); comp.connect(A.ctx.destination);
    A.bus = { sfx: A.ctx.createGain(), ui: A.ctx.createGain(), music: A.ctx.createGain(), menu: A.ctx.createGain(), amb: A.ctx.createGain() }; // v2.0.6: effects and interface buses, both into the master; v2.2.0: music
    A.musicLp = A.ctx.createBiquadFilter(); A.musicLp.type = 'lowpass'; A.musicLp.frequency.value = 9000; A.bus.music.connect(A.musicLp); A.bus.menu.connect(A.musicLp); A.musicLp.connect(A.master); // music22.js closes it on low Hull and in menus
    for (const k of ['sfx', 'ui', 'amb']) A.bus[k].connect(A.master);
    const len = A.ctx.sampleRate;
    A.noiseBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = A.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.applyVolume();
  };
  A.applyVolume = () => {
    if (!A.master) return;
    const s = LL.Save.data.settings;
    A.master.gain.setTargetAtTime(s.muted ? 0 : s.volume * 0.55, A.ctx.currentTime, 0.02);
    A.bus.sfx.gain.setTargetAtTime(s.volSfx, A.ctx.currentTime, 0.02); A.bus.ui.gain.setTargetAtTime(s.volUi, A.ctx.currentTime, 0.02);
    A.bus.amb.gain.setTargetAtTime(s.volAmb === undefined ? 0.6 : s.volAmb, A.ctx.currentTime, 0.05);
    A.bus.menu.gain.setTargetAtTime(s.volMenu === undefined ? 0.5 : s.volMenu, A.ctx.currentTime, 0.05);
    A.bus.music.gain.setTargetAtTime(s.volMusic === undefined ? 0.5 : s.volMusic, A.ctx.currentTime, 0.05);
  };

  function gate(name, gap) {
    if (!A.ctx || A.ctx.state !== 'running') return false;
    const t = A.ctx.currentTime;
    if (A.last[name] !== undefined && t - A.last[name] < gap) return false;
    A.last[name] = t; return true;
  }
  function env(g, t0, v, atk, dur) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }
  // v0.3.3 per-play variation: one detune (±6–12%), filter jitter (±18%) and gain jitter (±12%) shared by every voice of a sound
  let route = 'sfx'; // bus of the cue being built (set in A.play)
  let J = { p: 1, f: 1, g: 1 };
  const jit = (lo, hi) => (Math.random() < 0.5 ? -1 : 1) * (lo + Math.random() * (hi - lo));
  function tone(o) {
    const c = A.ctx, t0 = c.currentTime + (o.delay || 0), dur = o.t || 0.1;
    o = Object.assign({}, o, { f: o.f * J.p, f2: o.f2 && o.f2 * J.p, lp: o.lp && o.lp * J.f, v: (o.v || 0.1) * J.g });
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + dur);
    env(g, t0, o.v || 0.1, o.atk || 0.003, dur);
    let node = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; node.connect(f); node = f; }
    node.connect(g); g.connect(A.bus[route]);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noise(o) {
    const c = A.ctx, t0 = c.currentTime + (o.delay || 0), dur = o.t || 0.15;
    o = Object.assign({}, o, { f: (o.f || 1200) * J.f, f2: o.f2 && o.f2 * J.f, rate: (o.rate || 1) * J.p, v: (o.v || 0.2) * J.g });
    const src = c.createBufferSource(); src.buffer = A.noiseBuf;
    src.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.Q.value = o.q || 0.8;
    f.frequency.setValueAtTime(o.f || 1200, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t0 + dur);
    const g = c.createGain(); env(g, t0, o.v || 0.2, o.atk || 0.002, dur);
    src.connect(f); f.connect(g); g.connect(A.bus[route]);
    src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.02);
  }

  const S = {
    pulse: () => gate('pulse', .05) && (tone({ type: 'square', f: 920, f2: 240, t: .07, v: .06, lp: 3200 }), noise({ ft: 'highpass', f: 3000, t: .04, v: .05 })),
    scatter: () => gate('scatter', .08) && (noise({ f: 2200, f2: 260, t: .2, v: .32 }), tone({ type: 'sine', f: 130, f2: 45, t: .18, v: .22 })),
    tri: () => gate('tri', .05) && tone({ type: 'triangle', f: 1500, f2: 520, t: .05, v: .08 }),
    orbit: () => gate('orbit', .09) && tone({ type: 'sine', f: 420, f2: 300, t: .04, v: .05 }),
    helios: () => gate('helios', .05) && (tone({ type: 'sawtooth', f: 1300, f2: 700, t: .045, v: .035, lp: 4200 }), noise({ ft: 'bandpass', f: 5200, t: .03, v: .04, q: 3 })),
    hellfire: () => gate('hellfire', .1) && (noise({ f: 3000, f2: 160, t: .38, v: .42 }), tone({ type: 'sine', f: 95, f2: 36, t: .34, v: .3 }), noise({ ft: 'bandpass', f: 700, t: .25, v: .12, delay: .04 })),
    raillance: () => gate('rail', .08) && (tone({ type: 'sawtooth', f: 180, f2: 2600, t: .13, v: .09, lp: 6000 }), noise({ ft: 'highpass', f: 4200, t: .12, v: .1 }), tone({ type: 'sine', f: 70, f2: 40, t: .15, v: .2 })),
    tesla: () => gate('teslaS', .12) && tone({ type: 'square', f: 2400, f2: 600, t: .05, v: .04 }),
    zap: () => gate('zap', .04) && (tone({ type: 'square', f: 1800 + Math.random() * 900, f2: 380, t: .06, v: .05 }), noise({ ft: 'highpass', f: 6000, t: .05, v: .05 })),
    missile: () => gate('missile', .06) && noise({ ft: 'bandpass', f: 900, f2: 2600, t: .14, v: .1, q: 2 }),
    hit: () => gate('hit', .035) && tone({ type: 'triangle', f: 320, f2: 120, t: .04, v: .05 }),
    crit: () => gate('crit', .05) && tone({ type: 'square', f: 1700, f2: 1300, t: .04, v: .05 }),
    overcrit: () => gate('ocrit', .07) && (tone({ type: 'square', f: 2300, f2: 1500, t: .05, v: .045, lp: 5200 }), tone({ type: 'triangle', f: 3100, f2: 2600, t: .07, v: .03, delay: .035 }), noise({ ft: 'highpass', f: 5200, t: .05, v: .05 })), // v1.7 Overcrit: brighter double-tick above the crit tick
    block: () => gate('block', .05) && tone({ type: 'triangle', f: 2300, f2: 1900, t: .05, v: .07 }),
    kill: () => gate('kill', .03) && noise({ ft: 'bandpass', f: 1000, f2: 180, t: .12, v: .14, q: 1.4 }),
    explosion: (big) => gate('boom', .06) && (noise({ f: big ? 1400 : 900, f2: 60, t: big ? .9 : .45, v: big ? .7 : .4 }), tone({ type: 'sine', f: big ? 80 : 110, f2: 28, t: big ? .8 : .4, v: big ? .5 : .3 })),
    xp: (chain) => gate('xp', .025) && tone({ type: 'sine', f: 520 * Math.pow(2, Math.min(chain, 24) / 12), t: .07, v: .06 }),
    pickup: () => gate('pick', .05) && (tone({ type: 'triangle', f: 660, t: .06, v: .08 }), tone({ type: 'triangle', f: 990, t: .08, v: .07, delay: .05 })),
    levelup: () => [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, t: .16, v: .12, delay: i * .07 })),
    evolve: () => {
      [262, 330, 392, 523, 659, 784].forEach((f, i) => tone({ type: 'sawtooth', f, t: .22, v: .07, delay: i * .06, lp: 2400 }));
      noise({ ft: 'bandpass', f: 300, f2: 6000, t: .7, v: .15, q: 2 });
      tone({ type: 'sine', f: 65, t: .9, v: .3, delay: .36 });
    },
    siren: () => { for (let i = 0; i < 3; i++) { tone({ type: 'sawtooth', f: 380, f2: 720, t: .45, v: .07, delay: i * .55, lp: 1800 }); } },
    dash: () => gate('dash', .1) && noise({ ft: 'bandpass', f: 500, f2: 2800, t: .16, v: .18, q: 1.5 }),
    hurt: () => gate('hurt', .12) && (tone({ type: 'square', f: 170, f2: 55, t: .22, v: .14, lp: 1200 }), noise({ f: 800, f2: 200, t: .15, v: .15 })),
    shell: () => gate('shell', .15) && tone({ type: 'sine', f: 240, f2: 90, t: .25, v: .12 }),
    charge: () => gate('charge', .2) && tone({ type: 'sawtooth', f: 90, f2: 300, t: .5, v: .05, lp: 900 }),
    ui: () => gate('ui', .03) && tone({ type: 'triangle', f: 880, t: .03, v: .06 }),
    deny: () => gate('ui', .03) && tone({ type: 'square', f: 140, t: .09, v: .06 }),
    extract: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, t: .3, v: .1, delay: i * .1 })),
    singularity: () => gate('sng', .1) && (tone({ type: 'sine', f: 140, f2: 60, t: .35, v: .18 }), noise({ ft: 'bandpass', f: 400, f2: 120, t: .3, v: .1, q: 3 })),
    horizon: () => gate('sng', .1) && (tone({ type: 'sawtooth', f: 90, f2: 40, t: .5, v: .12, lp: 700 }), tone({ type: 'sine', f: 55, t: .5, v: .2 })),
    implode: () => gate('imp', .06) && (noise({ ft: 'lowpass', f: 200, f2: 2400, t: .18, v: .3 }), noise({ f: 1600, f2: 60, t: .5, v: .4, delay: .16 }), tone({ type: 'sine', f: 60, f2: 25, t: .5, v: .3, delay: .16 })),
    arcweld: () => gate('arcw', .06) && (tone({ type: 'sawtooth', f: 2200, f2: 300, t: .09, v: .06, lp: 5000 }), noise({ ft: 'highpass', f: 5000, t: .08, v: .08 })),
    storm: () => gate('storm', .08) && (noise({ ft: 'highpass', f: 2500, f2: 600, t: .25, v: .2 }), tone({ type: 'square', f: 70, f2: 35, t: .3, v: .12, lp: 600 })),
    disc: () => gate('disc', .05) && tone({ type: 'triangle', f: 1900, f2: 2600, t: .06, v: .06 }),
    saw: () => gate('saw', .06) && (tone({ type: 'sawtooth', f: 520 + Math.random() * 80, t: .07, v: .04, lp: 2400 }), noise({ ft: 'bandpass', f: 3500, t: .05, v: .05, q: 4 })),
    cryo: () => gate('cryo', .09) && noise({ ft: 'highpass', f: 3800, f2: 2600, t: .12, v: .06 }),
    freeze: () => gate('frz', .06) && (tone({ type: 'triangle', f: 2600, f2: 3400, t: .1, v: .06 }), tone({ type: 'triangle', f: 3900, t: .08, v: .04, delay: .04 })),
    shatter: () => gate('shat', .05) && (noise({ ft: 'highpass', f: 6000, f2: 2000, t: .18, v: .18 }), tone({ type: 'triangle', f: 3100, f2: 1200, t: .12, v: .06 })),
    swarm: () => { for (let i = 0; i < 4; i++) tone({ type: 'square', f: 880, t: .08, v: .06, delay: i * .16, lp: 2000 }); noise({ ft: 'bandpass', f: 300, f2: 1400, t: .9, v: .12, q: 2 }); },
    fuse: () => { noise({ ft: 'bandpass', f: 200, f2: 4000, t: .6, v: .15, q: 2 }); [330, 440, 660, 880].forEach((f, i) => tone({ type: 'triangle', f, t: .2, v: .1, delay: .3 + i * .07 })); },
    perk: () => [440, 660, 990].forEach((f, i) => tone({ type: 'triangle', f, t: .12, v: .09, delay: i * .05 })),
    magspike: () => gate('mags', .07) && tone({ type: 'square', f: 1400, f2: 2200, t: .04, v: .04, lp: 4000 }),
    needle: () => gate('mags', .05) && noise({ ft: 'highpass', f: 5500, t: .03, v: .04 }),
    ion: () => gate('ion', .1) && (tone({ type: 'sawtooth', f: 900, f2: 180, t: .4, v: .07, lp: 2400 }), noise({ ft: 'bandpass', f: 2000, f2: 400, t: .35, v: .08, q: 2 })),
    solstice: () => gate('ion', .1) && [200, 300, 400, 600].forEach((f, i) => tone({ type: 'sawtooth', f, f2: f * 2, t: .4, v: .05, delay: i * .12, lp: 3000 })),
    repulse: () => gate('rep', .1) && (tone({ type: 'sine', f: 180, f2: 60, t: .25, v: .2 }), noise({ ft: 'bandpass', f: 600, f2: 200, t: .25, v: .12, q: 1.5 })),
    crate: () => noise({ ft: 'bandpass', f: 300, f2: 2400, t: .35, v: .15, q: 2 }),
    reveal: (ri) => [523, 659, 784, 1047, 1319].slice(0, 2 + ri).forEach((f, i) => tone({ type: ri >= 3 ? 'sawtooth' : 'triangle', f, t: .18, v: .08, delay: i * .06, lp: 3500 })),
    // ---- v0.3.4 weapon signatures ----
    gauss: () => gate('gauss', .05) && (tone({ type: 'square', f: 2400, f2: 900, t: .04, v: .05, lp: 5000 }), noise({ ft: 'bandpass', f: 3200, t: .035, v: .05, q: 5 })),
    railstorm: () => gate('rails', .08) && (tone({ type: 'sawtooth', f: 120, f2: 3400, t: .12, v: .08, lp: 7000 }), noise({ ft: 'highpass', f: 5000, t: .1, v: .08 }), tone({ type: 'sine', f: 55, f2: 35, t: .14, v: .18 })),
    detonate: () => gate('det', .06) && (noise({ ft: 'bandpass', f: 1800, f2: 200, t: .22, v: .22, q: 2 }), tone({ type: 'square', f: 300, f2: 60, t: .16, v: .1, lp: 1600 })),
    prism: () => gate('prism', .07) && (tone({ type: 'sine', f: 1800, f2: 2700, t: .09, v: .06 }), tone({ type: 'sine', f: 2700, f2: 4000, t: .07, v: .04, delay: .02 }), tone({ type: 'triangle', f: 900, t: .1, v: .04 })),
    pylon: () => gate('pyl', .15) && (tone({ type: 'square', f: 140, f2: 280, t: .2, v: .07, lp: 1200 }), noise({ ft: 'highpass', f: 6000, t: .12, v: .06 })),
    flakburst: () => gate('flakb', .07) && (noise({ f: 2600, f2: 300, t: .25, v: .3 }), tone({ type: 'sine', f: 140, f2: 50, t: .2, v: .2 })),
    warhead: () => gate('wh', .07) && (tone({ type: 'square', f: 900, f2: 1600, t: .05, v: .045, lp: 3500 }), noise({ ft: 'bandpass', f: 1400, t: .06, v: .05, q: 3 })),
    hydra: () => gate('hyd', .1) && (noise({ ft: 'bandpass', f: 600, f2: 2400, t: .3, v: .16, q: 1.5 }), tone({ type: 'sawtooth', f: 70, f2: 140, t: .3, v: .07, lp: 800 })),
    siege: () => gate('sieg', .1) && (noise({ f: 1200, f2: 40, t: 1.0, v: .6 }), tone({ type: 'sine', f: 60, f2: 22, t: .9, v: .45 })),
    thermal: () => gate('therm', .08) && (noise({ ft: 'lowpass', f: 2400, f2: 120, t: .5, v: .35 }), tone({ type: 'sawtooth', f: 160, f2: 50, t: .4, v: .08, lp: 900 })),
    gravitize: () => gate('grav', .2) && (tone({ type: 'sine', f: 80, f2: 38, t: .7, v: .25 }), noise({ ft: 'bandpass', f: 220, f2: 90, t: .7, v: .14, q: 4 })),
    collapse: () => gate('coll', .1) && (noise({ ft: 'lowpass', f: 150, f2: 3200, t: .25, v: .4 }), noise({ f: 2200, f2: 40, t: 1.1, v: .6, delay: .22 }), tone({ type: 'sine', f: 45, f2: 18, t: 1.1, v: .45, delay: .22 })),
    bastionA: () => gate('bA', .1) && (tone({ type: 'sine', f: 190, f2: 60, t: .25, v: .2 }), noise({ ft: 'bandpass', f: 700, f2: 200, t: .2, v: .12, q: 1.5 })),
    bastionB: () => gate('bB', .1) && (noise({ ft: 'highpass', f: 4200, f2: 2400, t: .3, v: .12 }), tone({ type: 'triangle', f: 2300, f2: 3100, t: .14, v: .05 })),
    overload: () => gate('ovl', .1) && (tone({ type: 'sawtooth', f: 2400, f2: 260, t: .2, v: .07, lp: 6000 }), noise({ ft: 'highpass', f: 5200, t: .18, v: .1 })),
    debuff: () => gate('deb', .25) && (tone({ type: 'square', f: 330, f2: 220, t: .14, v: .06, lp: 1400 }), tone({ type: 'square', f: 220, f2: 150, t: .14, v: .05, delay: .09, lp: 1400 })),
    // ---- v1.1 S/SS-Grade signatures + roulette ----
    blackwell: () => gate('bw', .12) && (tone({ type: 'sine', f: 110, f2: 32, t: .9, v: .32 }), noise({ ft: 'bandpass', f: 260, f2: 70, t: .8, v: .18, q: 5 }), noise({ f: 1800, f2: 120, t: .35, v: .3 })),
    hammer: () => gate('ham', .1) && (noise({ f: 900, f2: 120, t: .4, v: .38 }), tone({ type: 'sine', f: 75, f2: 30, t: .35, v: .32 }), tone({ type: 'square', f: 180, f2: 90, t: .08, v: .05, lp: 900 })),
    maelstrom: k => gate('mael', .1) && (noise({ ft: 'bandpass', f: k === 2 ? 900 : k ? 2600 : 1600, f2: k ? 600 : 3800, t: .3, v: .22, q: 2.2 }), tone({ type: 'sawtooth', f: k ? 520 : 380, f2: k ? 260 : 900, t: .22, v: .05, lp: 3200 })),
    ballista: k => gate('bal', .09) && (tone({ type: 'sawtooth', f: k ? 90 : 160, f2: 3800, t: .14, v: .09, lp: 7000 }), noise({ ft: 'highpass', f: 5200, t: .14, v: .1 }), tone({ type: 'triangle', f: 2900, f2: 1800, t: .12, v: .04 })),
    concuss: () => gate('conc', .1) && (tone({ type: 'sine', f: 220, f2: 70, t: .18, v: .22 }), noise({ ft: 'bandpass', f: 800, f2: 240, t: .2, v: .16, q: 1.4 })),
    m84det: () => gate('m84', .07) && (noise({ f: 3600, f2: 200, t: .35, v: .34 }), tone({ type: 'square', f: 1400, f2: 300, t: .12, v: .06, lp: 4000 }), tone({ type: 'sine', f: 90, f2: 40, t: .3, v: .26 })),
    solar: () => gate('sol', .09) && (noise({ ft: 'bandpass', f: 3000, f2: 1200, t: .22, v: .16, q: 2 }), tone({ type: 'triangle', f: 1320, f2: 1760, t: .16, v: .05 })),
    voidlance: () => gate('vl', .1) && (tone({ type: 'sawtooth', f: 70, f2: 1400, t: .18, v: .08, lp: 2600 }), noise({ ft: 'lowpass', f: 600, f2: 3000, t: .18, v: .16 }), tone({ type: 'sine', f: 55, f2: 40, t: .25, v: .2 })),
    cataclysm: () => gate('cat', .15) && (tone({ type: 'sawtooth', f: 60, f2: 180, t: .5, v: .1, lp: 1200 }), noise({ ft: 'bandpass', f: 400, f2: 1600, t: .5, v: .2, q: 1.8 }), tone({ type: 'sine', f: 48, f2: 30, t: .6, v: .3 })),
    orbital: () => gate('orbl', .15) && (tone({ type: 'sine', f: 1800, f2: 400, t: .6, v: .05 }), noise({ ft: 'highpass', f: 3000, f2: 7000, t: .5, v: .08 })),
    tick: k => gate('tick', .025) && (tone({ type: 'square', f: 900 + 900 * (k || 0), t: .025, v: .045, lp: 5000 }), noise({ ft: 'highpass', f: 6000, t: .015, v: .04 })),
    land: ri => { [392, 523, 659, 784, 1047, 1319].slice(0, 2 + (ri || 0)).forEach((f, i) => tone({ type: ri >= 3 ? 'sawtooth' : 'triangle', f, t: .22, v: .07, delay: i * .05, lp: 3800 })); if (ri >= 3) noise({ f: 2400, f2: 200, t: .7, v: .25 }), tone({ type: 'sine', f: 70, f2: 35, t: .6, v: .3 }); },
    forge: () => { noise({ ft: 'bandpass', f: 500, f2: 2600, t: .6, v: .22, q: 2 }); [196, 294, 392, 587].forEach((f, i) => tone({ type: 'sawtooth', f, t: .4, v: .05, delay: .1 + i * .08, lp: 2400 })); tone({ type: 'sine', f: 55, f2: 30, t: .9, v: .35, delay: .1 }); },
    death: () => { tone({ type: 'sawtooth', f: 300, f2: 40, t: 1.4, v: .15, lp: 900 }); noise({ f: 600, f2: 50, t: 1.2, v: .3 }); },
    // ---- v1.4 endgame sectors, commanders, Tech-Parts, Foundry tree ----
    railhum: () => gate('rail14', .5) && (tone({ type: 'sawtooth', f: 55, f2: 110, t: .9, v: .05, lp: 700 }), noise({ ft: 'bandpass', f: 300, f2: 1400, t: .8, v: .06, q: 4 })),
    slag: () => gate('slag', .6) && (noise({ ft: 'lowpass', f: 300, f2: 900, t: 1.1, v: .22 }), tone({ type: 'sine', f: 48, f2: 38, t: 1.0, v: .14 })),
    rift: () => gate('rift', .3) && (tone({ type: 'sawtooth', f: 900, f2: 70, t: .5, v: .07, lp: 2400 }), noise({ ft: 'bandpass', f: 1800, f2: 240, t: .45, v: .2, q: 3 }), tone({ type: 'sine', f: 62, f2: 40, t: .5, v: .2 })),
    phaseshift: () => gate('phs', .3) && (tone({ type: 'sine', f: 70, f2: 28, t: 1.0, v: .34 }), noise({ f: 1600, f2: 80, t: .8, v: .34 }), tone({ type: 'sawtooth', f: 220, f2: 880, t: .5, v: .05, lp: 2200, delay: .1 })),
    frequp: () => gate('fqu', .3) && (tone({ type: 'triangle', f: 440, f2: 1320, t: .45, v: .07 }), tone({ type: 'triangle', f: 660, f2: 1980, t: .45, v: .05, delay: .06 }), noise({ ft: 'highpass', f: 5000, t: .3, v: .04 })),
    freqbreak: () => gate('fqb', .2) && (noise({ ft: 'highpass', f: 3200, f2: 900, t: .35, v: .24 }), tone({ type: 'square', f: 1760, f2: 220, t: .25, v: .05, lp: 4000 }), tone({ type: 'sine', f: 120, f2: 50, t: .3, v: .2 })),
    blink: () => gate('blink', .15) && (tone({ type: 'sine', f: 1600, f2: 180, t: .22, v: .1 }), noise({ ft: 'bandpass', f: 2600, f2: 600, t: .2, v: .14, q: 4 })),
    gravflip: () => gate('grav14', .3) && (tone({ type: 'sine', f: 90, f2: 180, t: .7, v: .22 }), tone({ type: 'sawtooth', f: 45, f2: 90, t: .7, v: .05, lp: 600 })),
    cutter: () => gate('cut', .3) && (tone({ type: 'sawtooth', f: 140, f2: 1900, t: .35, v: .06, lp: 5000 }), noise({ ft: 'highpass', f: 4200, t: .3, v: .08 })),
    fork: () => gate('fork', .06) && (tone({ type: 'square', f: 2200 + Math.random() * 700, f2: 500, t: .05, v: .045 }), noise({ ft: 'highpass', f: 6500, t: .04, v: .05 })),
    bomblet: () => gate('bomblet', .08) && (noise({ f: 2200, f2: 300, t: .16, v: .14 }), tone({ type: 'sine', f: 180, f2: 70, t: .12, v: .08 })),
    socket: () => gate('sock', .08) && (tone({ type: 'square', f: 300, f2: 180, t: .05, v: .06, lp: 2000 }), tone({ type: 'triangle', f: 1200, t: .07, v: .06, delay: .05 }), noise({ ft: 'bandpass', f: 3000, t: .04, v: .06, q: 3 })),
    keystone: () => { [262, 392, 523, 784].forEach((f, i) => tone({ type: 'sawtooth', f, t: .35, v: .05, delay: i * .07, lp: 2600 })); noise({ ft: 'bandpass', f: 900, f2: 2400, t: .5, v: .12, q: 2 }); },
    // v1.5: Overwatch designation, SAPPER sentry deploy, Field Calibration, SS gear forge, set-target pick, room-map ping
    lock: () => gate('lock', .4) && (tone({ type: 'square', f: 1800, t: .04, v: .035, lp: 4000 }), tone({ type: 'square', f: 2400, t: .04, v: .03, delay: .06, lp: 4000 })),
    sentry: () => gate('sentry', .1) && (noise({ ft: 'lowpass', f: 900, f2: 200, t: .14, v: .14 }), tone({ type: 'square', f: 160, f2: 90, t: .1, v: .07, lp: 900 }), tone({ type: 'triangle', f: 880, f2: 1320, t: .08, v: .04, delay: .1 })),
    calib: () => gate('calib', .1) && (tone({ type: 'triangle', f: 660, f2: 990, t: .09, v: .05 }), tone({ type: 'square', f: 1320, t: .05, v: .03, delay: .08, lp: 3000 }), noise({ ft: 'bandpass', f: 4200, t: .05, v: .05, q: 4, delay: .02 })),
    target: () => gate('target', .1) && (tone({ type: 'sine', f: 520, t: .07, v: .06 }), tone({ type: 'sine', f: 780, t: .1, v: .05, delay: .06 })),
    mapping: () => gate('mapping', .25) && (tone({ type: 'sine', f: 1460, f2: 1380, t: .18, v: .035 }), tone({ type: 'sine', f: 2190, t: .1, v: .02, delay: .09 })),
    // v1.8: boss telegraph warning (gated so dense patterns read as one cue), Command Rank purchase
    tele: () => gate('tele18', .35) && (tone({ type: 'square', f: 640, t: .06, v: .03, lp: 2200 }), tone({ type: 'square', f: 480, t: .08, v: .03, delay: .09, lp: 2200 })),
    cmdrank: () => gate('cmdrank', .08) && ([392, 523, 659].forEach((f, i) => tone({ type: 'triangle', f, t: .16, v: .05, delay: i * .05 })), noise({ ft: 'bandpass', f: 3400, t: .06, v: .04, q: 4, delay: .12 })),
    // v2.0: dodge whiff, Equip Best, tungsten rod (descent whistle + impact), Frostburn, Stun, tab swipe, Extinction select, Atlas node, tier change
    dodge: () => gate('dodge', .12) && (noise({ ft: 'bandpass', f: 1800, f2: 5200, t: .12, v: .09, q: 2 }), tone({ type: 'sine', f: 900, f2: 1400, t: .08, v: .03 })),
    equip: () => gate('equip', .1) && (tone({ type: 'square', f: 220, f2: 140, t: .06, v: .06, lp: 1400 }), tone({ type: 'triangle', f: 880, t: .08, v: .05, delay: .05 }), tone({ type: 'triangle', f: 1320, t: .1, v: .04, delay: .1 })),
    rodfall: () => gate('rodfall', .18) && tone({ type: 'sine', f: 2600, f2: 380, t: .42, v: .035 }),
    rod: () => gate('rod', .07) && (noise({ ft: 'lowpass', f: 1400, f2: 90, t: .42, v: .3 }), tone({ type: 'sine', f: 120, f2: 38, t: .4, v: .3 }), tone({ type: 'square', f: 70, f2: 40, t: .18, v: .06, lp: 500 }), noise({ ft: 'highpass', f: 3800, t: .06, v: .08 })),
    frostburn: () => gate('frostburn', .2) && (noise({ ft: 'bandpass', f: 5200, f2: 2400, t: .18, v: .05, q: 3 }), tone({ type: 'triangle', f: 1760, f2: 1320, t: .12, v: .025 })),
    stun: () => gate('stun', .15) && (tone({ type: 'square', f: 1240, f2: 620, t: .09, v: .035, lp: 3000 }), tone({ type: 'square', f: 1240, f2: 620, t: .09, v: .03, delay: .1, lp: 3000 })),
    navswipe: () => gate('nav', .08) && (noise({ ft: 'bandpass', f: 600, f2: 2200, t: .14, v: .06, q: 1.5 }), tone({ type: 'sine', f: 180, f2: 260, t: .1, v: .04 })),
    extinction: () => gate('extn', .8) && (tone({ type: 'sawtooth', f: 55, f2: 28, t: 1.4, v: .1, lp: 420 }), noise({ ft: 'lowpass', f: 700, f2: 60, t: 1.5, v: .22 }), tone({ type: 'sine', f: 1900, f2: 300, t: .6, v: .03 }), noise({ ft: 'highpass', f: 2400, t: .2, v: .06, delay: .55 })),
    node: () => gate('node', .05) && (tone({ type: 'triangle', f: 660 + Math.random() * 60, t: .07, v: .045 }), noise({ ft: 'bandpass', f: 3600, t: .04, v: .035, q: 4 })),
    tierup: () => gate('tierup', .3) && [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'triangle', f, t: .14, v: .045, delay: i * .045 })),
    // v2.2.0: cover, squads, objectives, commander arrival and breakup, hit marks by damage type
    wallhit: () => gate('wallhit', .07) && (noise({ ft: 'bandpass', f: 1500, f2: 700, t: .07, v: .07, q: 2 }), tone({ type: 'square', f: 210, f2: 130, t: .05, v: .03, lp: 900 })),
    wallbreak: () => gate('wallbreak', .1) && (noise({ f: 1100, f2: 90, t: .6, v: .34 }), noise({ ft: 'bandpass', f: 2400, f2: 700, t: .3, v: .1, q: 2, delay: .08 }), tone({ type: 'sine', f: 90, f2: 34, t: .4, v: .26 })),
    crateopen: () => gate('crateopen', .06) && (noise({ ft: 'bandpass', f: 800, f2: 300, t: .16, v: .18, q: 1.2 }), tone({ type: 'square', f: 260, f2: 120, t: .07, v: .05, lp: 1100 }), tone({ type: 'triangle', f: 740, t: .08, v: .04, delay: .08 })),
    tankfuse: () => gate('tankfuse', .15) && (tone({ type: 'sawtooth', f: 260, f2: 1200, t: .7, v: .05, lp: 2600 }), noise({ ft: 'highpass', f: 3400, f2: 6200, t: .7, v: .06 })),
    squad: () => gate('squad', .5) && (tone({ type: 'square', f: 196, t: .12, v: .05, lp: 900 }), tone({ type: 'square', f: 196, t: .12, v: .05, lp: 900, delay: .18 }), tone({ type: 'square', f: 147, t: .24, v: .06, lp: 900, delay: .36 })),
    objective: () => gate('objective', .3) && (tone({ type: 'triangle', f: 587, t: .12, v: .07 }), tone({ type: 'triangle', f: 440, t: .12, v: .07, delay: .13 }), tone({ type: 'triangle', f: 880, t: .22, v: .07, delay: .26 })),
    relay: k => gate('relay', .2) && tone({ type: 'triangle', f: 440 * Math.pow(2, (k || 0) * 12 / 12), t: .09, v: .05 }),
    objdone: () => gate('objdone', .3) && [440, 587, 740, 880].forEach((f, i) => tone({ type: 'triangle', f, t: .2, v: .08, delay: i * .08 })),
    canister: () => gate('canister', .2) && (noise({ ft: 'highpass', f: 2600, f2: 900, t: .22, v: .1 }), tone({ type: 'square', f: 330, f2: 660, t: .1, v: .05, lp: 2400, delay: .06 }), tone({ type: 'triangle', f: 990, t: .16, v: .06, delay: .14 })),
    // v2.4.0: suspend, resume, key binding, Weekly Operation
    suspend24: () => gate('suspend24', .3) && (tone({ type: 'triangle', f: 523, f2: 262, t: .28, v: .08 }), noise({ f: 500, f2: 90, t: .2, v: .12, delay: .14 })),
    resume24: () => gate('resume24', .3) && (noise({ f: 90, f2: 700, t: .24, v: .12 }), tone({ type: 'triangle', f: 262, f2: 523, t: .24, v: .08 }), tone({ type: 'triangle', f: 784, t: .2, v: .06, delay: .24 })),
    bind24: () => gate('bind24', .05) && (noise({ ft: 'bandpass', f: 1800, f2: 900, t: .04, v: .14, q: 1.2 }), tone({ type: 'square', f: 240, f2: 160, t: .05, v: .05, lp: 1400 })),
    route25: () => gate('route25', .3) && (noise({ f: 420, f2: 120, t: .16, v: .16 }), [147, 220, 294].forEach((f, i) => tone({ type: 'triangle', f, t: .22, v: .1, lp: 1400, delay: i * .07 }))),
    stamp25: () => gate('stamp25', .06) && (noise({ f: 900, f2: 180, t: .07, v: .2 }), tone({ type: 'triangle', f: 210, f2: 120, t: .09, v: .14, lp: 1200 })),
    weekly24: () => gate('weekly24', .5) && (noise({ f: 160, f2: 60, t: .3, v: .2 }), [196, 294, 392].forEach((f, i) => tone({ type: 'sawtooth', f, t: .34, v: .05, lp: 1500, delay: i * .11 }))),
    // v2.6.0: kill chain stages (arg 1 to 4) and Overdrive
    chain26: s => gate('chain26', .25) && (tone({ type: 'triangle', f: [0, 392, 494, 587, 784][s] || 392, t: .16, v: .07 }), tone({ type: 'triangle', f: ([0, 392, 494, 587, 784][s] || 392) * 1.5, t: .2, v: .05, delay: .06 }), s > 2 && noise({ f: 700, f2: 160, t: .16, v: .12 })),
    odready26: () => gate('odready26', .5) && (tone({ type: 'sawtooth', f: 147, f2: 294, t: .22, v: .06, lp: 1400 }), tone({ type: 'triangle', f: 587, t: .18, v: .07, delay: .16 }), tone({ type: 'triangle', f: 880, t: .22, v: .06, delay: .24 })),
    od26: () => gate('od26', .5) && (noise({ ft: 'bandpass', f: 400, f2: 3200, t: .9, v: .16, q: .9 }), tone({ type: 'sawtooth', f: 70, f2: 260, t: 1.1, v: .1, lp: 1100 }), tone({ type: 'sine', f: 110, f2: 46, t: .35, v: .3 })),
    odend26: () => gate('odend26', .5) && (noise({ ft: 'bandpass', f: 2200, f2: 300, t: .5, v: .1, q: .9 }), tone({ type: 'sawtooth', f: 240, f2: 70, t: .5, v: .05, lp: 900 })),
    // v2.3.0: class abilities, Marked Commanders, Hull plates
    ready23: () => gate('ready23', .3) && (tone({ type: 'triangle', f: 660, t: .07, v: .05 }), tone({ type: 'triangle', f: 990, t: .1, v: .05, delay: .07 })),
    post23: () => gate('post23', .2) && (noise({ f: 900, f2: 120, t: .16, v: .24 }), tone({ type: 'square', f: 220, f2: 110, t: .1, v: .06, lp: 900 }), tone({ type: 'triangle', f: 523, t: .16, v: .06, delay: .12 }), tone({ type: 'triangle', f: 784, t: .22, v: .06, delay: .22 })),
    lane23: () => gate('lane23', .2) && (noise({ ft: 'highpass', f: 5200, f2: 900, t: .22, v: .2 }), tone({ type: 'sawtooth', f: 1400, f2: 90, t: .28, v: .11, lp: 3800 }), tone({ type: 'sine', f: 110, f2: 40, t: .3, v: .28 })),
    vent23: () => gate('vent23', .2) && (noise({ ft: 'bandpass', f: 700, f2: 3600, t: .4, v: .2, q: .8 }), tone({ type: 'sawtooth', f: 90, f2: 240, t: .35, v: .09, lp: 900 })),
    vshot23: () => gate('vshot23', .05) && (noise({ f: 2600, f2: 500, t: .05, v: .11 }), tone({ type: 'square', f: 190, f2: 80, t: .05, v: .05, lp: 1100 })),
    barrier23: () => gate('barrier23', .2) && (noise({ f: 700, f2: 60, t: .3, v: .34 }), tone({ type: 'sine', f: 96, f2: 44, t: .32, v: .34 }), tone({ type: 'square', f: 310, f2: 150, t: .14, v: .05, lp: 1300, delay: .05 })),
    black23: () => gate('black23', .2) && (noise({ ft: 'lowpass', f: 2600, f2: 180, t: .45, v: .18 }), tone({ type: 'sine', f: 320, f2: 70, t: .45, v: .12 })),
    strike23: () => gate('strike23', .2) && (noise({ ft: 'highpass', f: 3000, f2: 7000, t: .12, v: .16 }), tone({ type: 'sawtooth', f: 880, f2: 170, t: .18, v: .09, lp: 3000 }), tone({ type: 'sine', f: 140, f2: 50, t: .22, v: .24 })),
    charge23: () => gate('charge23', .2) && [0, .07, .14, .21].forEach(d => tone({ type: 'square', f: 420, f2: 300, t: .05, v: .05, lp: 1600, delay: d })),
    marked23: () => gate('marked23', .5) && (tone({ type: 'sawtooth', f: 98, t: .5, v: .09, lp: 700 }), tone({ type: 'sawtooth', f: 92.5, t: .7, v: .09, lp: 600, delay: .4 }), noise({ ft: 'bandpass', f: 1800, f2: 500, t: .5, v: .07, q: 5, delay: .1 })),
    bounty23: () => gate('bounty23', .3) && [392, 494, 587, 784].forEach((f, i) => tone({ type: 'triangle', f, t: .26, v: .08, delay: i * .09 })),
    plate23: () => gate('plate23', .3) && (noise({ ft: 'bandpass', f: 2600, f2: 800, t: .22, v: .16, q: 3 }), tone({ type: 'square', f: 240, f2: 90, t: .16, v: .07, lp: 1200 }), noise({ ft: 'bandpass', f: 3400, f2: 1500, t: .12, v: .08, q: 6, delay: .14 })),
    arrive: () => gate('arrive', .4) && (noise({ ft: 'bandpass', f: 3200, f2: 260, t: .75, v: .16, q: 1.6 }), tone({ type: 'sawtooth', f: 420, f2: 60, t: .7, v: .06, lp: 1200 })),
    land22: () => gate('land22', .4) && (noise({ f: 1300, f2: 40, t: .9, v: .55 }), tone({ type: 'sine', f: 84, f2: 24, t: .85, v: .5 }), tone({ type: 'square', f: 132, f2: 66, t: .3, v: .07, lp: 700 }), noise({ ft: 'bandpass', f: 2100, f2: 900, t: .5, v: .08, q: 6, delay: .12 })),
    timetick: () => gate('timetick', .12) && (noise({ ft: 'bandpass', f: 4200, f2: 3000, t: .016, v: .13, q: 3 }), tone({ type: 'square', f: 2350, f2: 1900, t: .018, v: .045, lp: 5600 }), tone({ type: 'triangle', f: 760, f2: 700, t: .05, v: .05 })), // v2.6.2 a clock: tick is bright, tock is lower and woody
    timetock: () => gate('timetock', .12) && (noise({ ft: 'bandpass', f: 2700, f2: 1900, t: .02, v: .13, q: 3 }), tone({ type: 'square', f: 1560, f2: 1280, t: .02, v: .04, lp: 4200 }), tone({ type: 'triangle', f: 540, f2: 490, t: .06, v: .06 })),
    timesec: () => gate('timesec', .1) && noise({ ft: 'bandpass', f: 2600, f2: 6200, t: .09, v: .07, q: 1.6 }),
    timeraise: () => gate('timeraise', .2) && [0, .08, .16, .24].forEach((d, i) => tone({ type: 'square', f: 210 + i * 46, f2: 180 + i * 46, t: .05, v: .045, lp: 1500, delay: d })),
    tear: () => gate('tear', .2) && (noise({ ft: 'bandpass', f: 420, f2: 5200, t: .32, v: .24, q: 1.1 }), noise({ ft: 'bandpass', f: 1400, f2: 260, t: .8, v: .13, q: 4, delay: .12 }), tone({ type: 'sawtooth', f: 74, f2: 38, t: 1.1, v: .13, lp: 420 }), tone({ type: 'sine', f: 58, f2: 33, t: 1.2, v: .28 }), tone({ type: 'sine', f: 311, f2: 287, t: 1, v: .035, delay: .1 })),
    timecast: () => gate('timecast', .12) && [0, .05, .1, .15].forEach((d, i) => tone({ type: 'square', f: 900 + i * 260, f2: 700 + i * 260, t: .03, v: .035, lp: 4200, delay: d })),
    timeblast: () => gate('timeblast', .08) && (tone({ type: 'sine', f: 196, f2: 65, t: .5, v: .3 }), tone({ type: 'triangle', f: 1180, f2: 1175, t: .7, v: .05 }), noise({ ft: 'bandpass', f: 2600, f2: 240, t: .38, v: .16, q: 1.4 })),
    timenoon: () => gate('timenoon', .16) && (tone({ type: 'sine', f: 262, t: 1.3, v: .16 }), tone({ type: 'triangle', f: 659, t: .9, v: .06 }), tone({ type: 'sine', f: 131, f2: 124, t: 1.5, v: .2 }), noise({ f: 1800, f2: 90, t: .34, v: .2 })),
    timemin: () => gate('timemin', .08) && (noise({ ft: 'bandpass', f: 900, f2: 4200, t: .22, v: .18, q: 1.2 }), tone({ type: 'sawtooth', f: 420, f2: 150, t: .2, v: .06, lp: 2400 })),
    timehour: () => gate('timehour', .12) && (noise({ f: 1500, f2: 40, t: .6, v: .42 }), tone({ type: 'sine', f: 98, f2: 30, t: .7, v: .42 }), tone({ type: 'triangle', f: 392, f2: 388, t: .9, v: .07 })),
    timefull: () => gate('timefull', .5) && [523, 659, 784].forEach((f, i) => tone({ type: 'triangle', f, t: .3, v: .07, delay: i * .08 })),
    timebreak: () => gate('timebreak', .4) && (noise({ ft: 'lowpass', f: 240, f2: 5200, t: .3, v: .24 }), noise({ f: 2600, f2: 50, t: 1, v: .4, delay: .26 }), tone({ type: 'sawtooth', f: 60, f2: 420, t: .28, v: .1, lp: 2200 }), tone({ type: 'sine', f: 220, f2: 36, t: 1.1, v: .36, delay: .26 }), tone({ type: 'triangle', f: 784, f2: 770, t: 1.2, v: .07, delay: .28 })),
    breakup: () => gate('breakup', .08) && (noise({ f: 2000, f2: 120, t: .34, v: .3 }), tone({ type: 'sine', f: 130, f2: 40, t: .3, v: .26 }), noise({ ft: 'bandpass', f: 3000, f2: 1100, t: .2, v: .12, q: 5, delay: .04 }))
  };
  const STEADY = new Set(['relay', 'objective', 'objdone', 'equip', 'node', 'tierup', 'navswipe', 'tele', 'cmdrank', 'calib', 'target', 'mapping', 'lock', 'socket', 'keystone', 'frequp', 'tick', 'land', 'forge', 'levelup', 'extract', 'evolve', 'perk', 'reveal', 'fuse', 'siren', 'swarm', 'ui', 'deny']); // musical cues: lighter variation
  // v2.0.6: interface cues use the interface bus. Everything played outside a run is interface too, so cues shared with
  // combat (keystone, lock, perk, crate) land on the right slider in both places.
  A.voice = (r, fn) => { const p = route; route = r; J = { p: 1, f: 1, g: 1 }; try { fn(tone, noise); } finally { route = p; } }; // v2.2.0: raw voices for the score
  const UI_CUES = new Set(['stamp25', 'suspend24', 'resume24', 'bind24', 'weekly24', 'ready23', 'bounty23', 'ui', 'deny', 'equip', 'node', 'tierup', 'navswipe', 'reveal', 'tick', 'land', 'forge', 'fuse', 'socket', 'calib', 'cmdrank', 'extinction', 'levelup']);
  A.busOf = name => UI_CUES.has(name) || !LL.G || LL.G.state !== 'run' ? 'ui' : 'sfx';
  A.play = (name, arg) => {
    if (!A.ctx || !S[name]) return;
    route = A.busOf(name);
    const k = STEADY.has(name) ? 0.25 : 1;
    J = { p: 1 + jit(0.06, 0.12) * k, f: 1 + jit(0, 0.18) * k, g: 1 + jit(0, 0.12) * k };
    try { S[name](arg); } finally { J = { p: 1, f: 1, g: 1 }; }
  };
})(window.LL);

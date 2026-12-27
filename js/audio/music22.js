// VECTOR WARFARE v2.2.0 — reactive score (LL.Music). Procedural, no audio files. Loads after audio.js.
// main.js calls tick() every frame; notes are scheduled at most a quarter second ahead on the music bus. Layers enter as the
// fight builds: pad, bass, kick, metal, hats, lead. Commanders switch the pulse. Low Hull and menus close the low-pass filter.
(function (LL) {
  const M = LL.Music = {}, A = LL.Audio, U = LL.U, S = () => LL.Save.data.settings;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  M.i = 0; M.want = 0; M.mode = 'menu'; M.next = 0; M.step = 0; M.bar = 0; M.seed = 1; M.lp = 0; M.t = 0;
  // root note (MIDI) and scale per sector: dark = Phrygian, cold = natural minor, hard = minor with a flat fifth
  M.KEY = { foundry: [38, 'cold'], cryo: [40, 'cold'], reactor: [36, 'dark'], drydock: [41, 'cold'], munitions: [37, 'dark'], blacksite: [35, 'hard'], shipbreak: [39, 'cold'], deepbore: [36, 'dark'], zeropoint: [34, 'hard'], hollowline: [33, 'dark'] };
  M.SCALE = { dark: [0, 1, 3, 5, 7, 8, 10], cold: [0, 2, 3, 5, 7, 8, 10], hard: [0, 1, 3, 5, 6, 8, 10] };
  M.PROG = { field: [0, 0, 5, 3], boss: [0, 1, 0, 6], menu: [0, 5, 3, 4] };
  M.BPM = { menu: 72, field: 100, boss: 116 };
  const rnd = () => { M.seed = (M.seed * 16807) % 2147483647; return M.seed / 2147483647; };
  const deg = (d, oct) => { const [root, sc] = M.KEY[M.sector] || M.KEY.foundry, s = M.SCALE[sc], o = Math.floor(d / 7); return hz(root + s[((d % 7) + 7) % 7] + 12 * (o + (oct || 0))); };

  // how hard the fight is right now, 0 to 1: hostiles close by, Threat against Power, and what stands on the field
  M.read = () => {
    const G = LL.G; if (G.state === 'menu' || G.state === 'results' || !G.player || !G.stats) return ['menu', 0.12];
    let n = 0; for (const e of G.enemies) if (!e.dead && U.dist2(e.x, e.y, G.player.x, G.player.y) < 700 * 700) n += e.heavy ? 1.6 : 1;
    if (M.t % 1 < 0.1 || M.th === undefined) { try { M.th = LL.Meta.threatV(G.wave, G.run.pushes) / Math.max(1, LL.Meta.power(G.stats)); } catch (err) { M.th = 0.5; } }
    let k = 0.14 + Math.min(0.55, n / 110) + 0.2 * U.clamp(M.th / 1.2, 0, 1) + (G.swarm && G.swarm.state === 'rush' ? 0.15 : 0) + (G.f22 && G.f22.obj ? 0.06 : 0);
    const boss = (G.boss && !G.boss.dead) || G.lts && G.lts.length;
    if (boss) k = Math.max(k, G.boss && (G.boss.phase === 2 || G.boss.enraged) ? 0.95 : 0.8); else if (G.bossWarn > 0) k = 0.3;
    if (G.extractDelay > 0) k = 0.15;
    return [boss ? 'boss' : 'field', U.clamp(k, 0, 1)];
  };
  M.notes = (t, at) => { // one sixteenth
    const s = M.step % 16, I = M.i, boss = M.mode === 'boss', menu = M.mode === 'menu', six = 60 / M.BPM[M.mode] / 4, chord = (M.PROG[M.mode] || M.PROG.field)[M.bar % 4];
    if (s === 0 && M.bar % 2 === 0) for (const [d, v] of [[0, 0.05], [4, 0.035], [menu || I < 0.5 ? 2 : 6, 0.028]]) for (const x of [0.997, 1.004]) at.tone({ type: 'sawtooth', f: deg(chord + d, 1) * x, t: six * 34, atk: six * 9, v, lp: 260 + 900 * I, delay: t }); // pad
    if (menu) { if (s === 8 && rnd() < 0.5) at.tone({ type: 'triangle', f: deg(chord + [0, 2, 4][Math.floor(rnd() * 3)], 3), t: 1.6, atk: 0.02, v: 0.022, delay: t }); return; }
    const bassAt = boss ? [0, 2, 3, 6, 8, 10, 11, 14] : I > 0.55 ? [0, 3, 6, 8, 11, 14] : [0, 6, 8, 14];
    if (I > 0.16 && bassAt.includes(s)) at.tone({ type: 'sawtooth', f: deg(chord + (s === 14 ? 4 : s === 11 ? 6 : 0), 0), t: six * 1.7, v: 0.09 + 0.05 * I, lp: 240 + 700 * I, delay: t });
    if (I > 0.28 && (boss ? s % 4 === 0 : s === 0 || s === 8 || (I > 0.62 && s === 10))) at.tone({ type: 'sine', f: 118, f2: 40, t: 0.2, v: 0.24, delay: t }); // kick
    if (I > 0.46 && (s === 4 || s === 12)) { at.noise({ ft: 'bandpass', f: 1700, f2: 900, t: 0.16, v: 0.075, q: 1.4, delay: t }); at.tone({ type: 'square', f: 233, f2: 180, t: 0.09, v: 0.022, lp: 1400, delay: t }); } // struck plate
    if (I > 0.38 && (I > 0.72 ? s % 2 === 0 || s === 7 || s === 15 : s % 4 === 2)) at.noise({ ft: 'highpass', f: 7200, t: s % 4 === 2 ? 0.05 : 0.025, v: s % 4 === 2 ? 0.034 : 0.02, delay: t }); // hats
    if (boss && I > 0.85 && s % 8 === 7) at.tone({ type: 'square', f: deg(chord + 1, 2), t: 0.08, v: 0.02, lp: 1800, delay: t });
    if ((boss || I > 0.66) && M.motif[s] !== null) at.tone({ type: boss ? 'sawtooth' : 'triangle', f: deg(chord + M.motif[s], 2), t: six * 2.4, v: boss ? 0.032 : 0.04, lp: 900 + 1500 * I, delay: t });
  };
  const newMotif = () => { const m = Array(16).fill(null); let d = Math.floor(rnd() * 3) * 2; for (const s of [0, 3, 6, 10, 12]) if (rnd() < 0.62) { d = U.clamp(d + Math.floor(rnd() * 5) - 2, -2, 8); m[s] = d; } return m; };
  M.motif = newMotif();
  M.tick = () => {
    if (!A.ctx || A.ctx.state !== 'running' || !A.bus || !LL.Save.data) return;
    const st = S(), G = LL.G, t = A.ctx.currentTime, dt = U.clamp(t - M.t, 0, 0.2); M.t = t;
    if (st.muted || !(st.volMusic > 0) || !(st.volume > 0)) { M.next = 0; return; }
    const [mode, want] = M.read(); M.want = want; M.i += (want - M.i) * Math.min(1, dt * (want > M.i ? 0.7 : 0.28));
    const held = G.state !== 'run' && mode !== 'menu', low = !held && G.player && mode !== 'menu' && G.player.hp < G.player.maxHp * 0.3, lp = held ? 620 : low ? 1100 : 9000;
    if (lp !== M.lp) { M.lp = lp; A.musicLp.frequency.setTargetAtTime(lp, t, 0.25); }
    if (!(M.next > t - 0.05)) M.next = t + 0.06; // first note, or back from a hidden window
    let guard = 0;
    while (M.next < t + 0.25 && guard++ < 16) {
      if (M.step % 16 === 0) { M.mode = mode; M.sector = G.sector && mode !== 'menu' ? G.sector.id : LL.Save.data.progress.sector; M.seed = (M.seed + M.bar * 7919) % 2147483646 + 1; if (M.bar % 4 === 0) M.motif = newMotif(); }
      A.voice('music', (tone, noise) => M.notes(Math.max(0, M.next - t), { tone, noise }));
      M.next += 60 / M.BPM[M.mode] / 4; if (++M.step % 16 === 0) M.bar++;
    }
  };
})(window.LL);

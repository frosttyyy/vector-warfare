// LAST LIGHT v0.3.3 — boot + main loop (fast-forward sub-stepping)
(function (LL) {
  const G = LL.G, I = LL.Input;
  // v2.0.1 boot gate: nothing renders until the save has loaded (a file-based storage backend answers asynchronously)
  LL.Save.loadAsync().catch(err => { console.warn('save load failed: fresh profile, stored save left untouched', err); return LL.Save.fresh(); }).then(boot);
  // 60 Hz screens never report less than 16.7 ms, so the old recovery limit of 14 ms was out of reach and effects stayed at 40% for good.
  const STEPS = [1, 0.85, 0.7, 0.6];
  LL.Gov = { SLOW: 0.0195, OK: 0.0176, i: 0, bad: 0, good: 0, wait: 6 };
  LL.Gov.tick = (raw, ema) => {
    const V = LL.Gov, FX = LL.FX, on = LL.Save.data.settings.dynRes !== false; if (raw > 0.25) return; // a hidden window is not a slow frame
    const go = i => { V.i = i; V.bad = V.good = 0; LL.Render.dyn = STEPS[i]; LL.Render.resize(); LL.Perf.ema = 1 / 60; };
    if (!on && V.i) go(0);
    if (ema > V.SLOW) { FX.q = Math.max(0.4, FX.q - 0.01); V.good = 0; V.bad += raw; if (on && FX.q <= 0.7 && V.bad > 1.2 && V.i < STEPS.length - 1) { if (V.up && V.up > performance.now() - 5000) V.wait = Math.min(60, V.wait * 2); go(V.i + 1); } }
    else if (ema < V.OK) { V.bad = 0; V.good += raw; FX.q = Math.min(1, FX.q + 0.003); if (V.i && V.good > V.wait) { go(V.i - 1); V.up = performance.now(); } }
  };
  function boot() {
  LL.Render.init();
  LL.UI.init();
  LL.UI.showMenu();

  // Audio needs a user gesture; LL.Platform fires the first one.
  LL.Platform.onFirstGesture(() => LL.Audio.init());

  LL.onBlur = () => { if (G.state === 'run') LL.UI.togglePause(); }; // called by input.js through LL.Platform.onBlur

  LL.Perf = { ema: 1 / 60, fps: 60 };
  let last = performance.now();
  function loop(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.033, raw); last = now;
    // adaptive quality governor (LL.Gov): sheds particles first, then sharpness, and gives both back when frames are on time again
    LL.Perf.ema = LL.Perf.ema * 0.95 + Math.min(0.1, raw) * 0.05; LL.Perf.fps = 1 / Math.max(0.001, LL.Perf.ema);
    if (G.state === 'run') LL.Gov.tick(raw, LL.Perf.ema);
    I.pad.poll(dt); // v2.4.0 gamepad
    if (I.consume('p') || I.consume('escape')) { if (G.state === 'shrine') LL.Dungeon.shrineLeave(); else if (G.state === 'run' || G.state === 'paused') LL.UI.togglePause(); }
    if (I.consume('tab') && G.state === 'run') { G.state = 'paused'; LL.UI.showCodex('pause'); }
    if (G.state === 'run' && I.consume('e')) LL.C26.use(); // v2.6.0 Overdrive
    if (I.consume('mode27') && G.state === 'run') LL.T27.use(); // v2.6.1 Borrowed Time mode
    if (G.state === 'run' && I.consume('q')) LL.Q23.use(); // v2.3.0 class ability
    if (G.state === 'run' && LL.Skills.active()) { for (let k = 1; k <= 4; k++) if (I.consume('sk' + k)) LL.Skills.use(k - 1); }
    if (G.state === 'shrine') { for (const k of ['1', '2', '3']) if (I.consume(k)) LL.Dungeon.shrinePick(+k - 1); }
    if (G.state === 'draft') { for (const k of ['1', '2', '3', '4', '5', '6', '7']) if (I.consume(k)) LL.Drafts.choose(+k - 1); if (I.consume('r') && LL.UI.A.reroll) LL.UI.A.reroll(); }
    if (I.consume('m') && G.dg && G.mode === 'dungeon' && (G.state === 'run' || G.state === 'paused')) LL.Dungeon.toggleMap();
    if (I.consume('f') && (G.state === 'run' || G.state === 'paused')) LL.UI.cycleSpeed();
    if (I.consume('g') && (G.state === 'run' || G.state === 'paused' || G.state === 'draft')) LL.Drafts.toggleAuto(); // v1.2 universal auto-draft
    // fast-forward: the time of this frame times the speed, in as few steps as the longest allowed step (one 30 FPS frame) permits
    if (G.state === 'run') { const all = dt * (LL.Save.data.settings.gameSpeed || 1), n = Math.max(1, Math.ceil(all / 0.0334)), t0 = performance.now(); for (let i = 0; i < n && G.state === 'run'; i++) G.update(all / n); LL.Perf.sim = (LL.Perf.sim || 0) * 0.95 + (performance.now() - t0) * 0.05; }
    else if (G.state !== 'menu') LL.FX.update(dt * 0.2);
    const t1 = performance.now(); LL.Render.draw(); LL.Perf.draw = (LL.Perf.draw || 0) * 0.95 + (performance.now() - t1) * 0.05;
    LL.UI.updateHUD();
    if (LL.Music) LL.Music.tick(); // v2.2.0 score: schedules a quarter second ahead
    if (LL.Save.data.settings.showFps && (LL.Perf.n = (LL.Perf.n || 0) + 1) % 15 === 0) document.getElementById('fps').textContent = Math.round(LL.Perf.fps) + ' FPS · fight ' + (LL.Perf.sim || 0).toFixed(1) + ' ms · drawing ' + (LL.Perf.draw || 0).toFixed(1) + ' ms · ' + LL.Render.internal + (LL.FX.q < 1 ? ' · effects ' + Math.round(LL.FX.q * 100) + '%' : '') + (LL.Render.dyn < 1 ? ' · sharpness ' + Math.round(LL.Render.dyn * 100) + '%' : '') + (LL.GL && LL.GL.on ? ' · GPU effects' : '');
    I.endFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  }
})(window.LL);

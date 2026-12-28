// LAST LIGHT v0.3.3 — boot + main loop (fast-forward sub-stepping)
(function (LL) {
  const G = LL.G, I = LL.Input;
  // v2.0.1 boot gate: nothing renders until the save has loaded (a file-based storage backend answers asynchronously)
  LL.Save.loadAsync().catch(err => { console.warn('save load failed: fresh profile, stored save left untouched', err); return LL.Save.fresh(); }).then(boot);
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
    // adaptive quality governor: sustained frame time > 18ms sheds particles/density, recovers under 14ms
    LL.Perf.ema = LL.Perf.ema * 0.95 + Math.min(0.1, raw) * 0.05; LL.Perf.fps = 1 / Math.max(0.001, LL.Perf.ema);
    if (G.state === 'run') { if (LL.Perf.ema > 0.018) LL.FX.q = Math.max(0.4, LL.FX.q - 0.01); else if (LL.Perf.ema < 0.014) LL.FX.q = Math.min(1, LL.FX.q + 0.004); }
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
    // 1×/2×/3× fast-forward: whole fixed sub-steps of the same capped dt, so physics/collisions are unchanged
    if (G.state === 'run') { const n = LL.Save.data.settings.gameSpeed || 1; for (let i = 0; i < n && G.state === 'run'; i++) G.update(dt); }
    else if (G.state !== 'menu') LL.FX.update(dt * 0.2);
    LL.Render.draw();
    LL.UI.updateHUD();
    if (LL.Music) LL.Music.tick(); // v2.2.0 score: schedules a quarter second ahead
    if (LL.Save.data.settings.showFps && (LL.Perf.n = (LL.Perf.n || 0) + 1) % 15 === 0) document.getElementById('fps').textContent = Math.round(LL.Perf.fps) + ' FPS · ' + LL.Render.internal + (LL.FX.q < 1 ? ' · auto-quality ' + Math.round(LL.FX.q * 100) + '%' : '');
    I.endFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  }
})(window.LL);

// VECTOR WARFARE v2.7.0 — rendered sound (LL.Snd). Soundtracks, ambience and every effect are made with tools/audio, stored as scripts in
// js/audio/data/ and loaded on demand. Wraps LL.Audio.play and LL.Music.tick: whatever is not loaded, or cannot be decoded, still plays
// through the live synth in audio.js and music22.js. Loads after music22.js; data/cues.js (gaps and volumes) loads right after it.
(function (LL) {
  const A = LL.Audio, M = LL.Music, U = LL.U, Snd = LL.Snd = {}, st = () => LL.Save.data.settings;
  const raw = {}, state = {}; // group: undefined, 'load', 'ready' or 'fail'
  const buf = {}; // group -> name -> AudioBuffer
  const now = () => A.ctx.currentTime;
  let G = {}; // LL.G loads after this file; set on every play and tick

  // ---------------- loading ----------------
  Snd.add = (group, name, text) => { (raw[group] || (raw[group] = {}))[name] = text; };
  const bytes = text => { const s = atob(text), n = s.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = s.charCodeAt(i); return a.buffer; };
  let dec = null; // decoding at 32 kHz keeps everything these sounds contain and takes a third less memory
  const decode = text => new Promise((ok, no) => { if (!dec) { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; dec = O ? new O(1, 1, 32000) : A.ctx; } const p = dec.decodeAudioData(bytes(text), ok, no); if (p && p.catch) p.catch(no); });
  const fail = g => err => { state[g] = 'fail'; delete buf[g]; console.warn('sound group ' + g + ' not available, using the synth', err || ''); };
  const LAZY = { sfx: true, amb: true }; // hundreds of clips: decoded one by one, the first time each is needed
  // layers of a track are unpacked one after the other, so a long track does not hold up a frame
  const unpack = g => { const all = raw[g] || {}, names = Object.keys(all); if (!names.length) return fail(g)('empty'); if (LAZY[g]) { buf[g] = {}; state[g] = 'ready'; return; } const got = {}; return names.reduce((p, k) => p.then(() => decode(all[k])).then(b => { got[k] = b; }), Promise.resolve()).then(() => { buf[g] = got; state[g] = 'ready'; }).catch(fail(g)); };
  Snd.need = g => {
    if (state[g] || !A.ctx) return;
    if (typeof document === 'undefined' || !document.head) { state[g] = 'fail'; return; }
    state[g] = 'load'; if (raw[g]) { unpack(g); return; }
    const s = document.createElement('script'); s.src = 'js/audio/data/' + g + '.js'; s.onload = () => unpack(g); s.onerror = fail(g); document.head.appendChild(s);
  };
  Snd.free = g => { if (state[g] === 'ready') { delete buf[g]; state[g] = undefined; } }; // decoded audio is large; the packed copy stays
  Snd.state = g => state[g];
  const KEEP = 190, wait = {}; // decoded effects kept at once; the ones unused for longest go first
  Snd.clip = (g, name, then) => {
    const b = buf[g] && buf[g][name]; if (b) { b.used = now(); return then(b); } if (!raw[g] || !raw[g][name]) return;
    const id = g + '/' + name; if (wait[id]) { wait[id].push(then); return; } wait[id] = [then];
    decode(raw[g][name]).then(x => {
      const l = wait[id]; delete wait[id]; if (!buf[g]) return; x.used = now(); buf[g][name] = x;
      if (g === 'sfx') { const k = Object.keys(buf.sfx); if (k.length > KEEP) k.sort((p, q) => buf.sfx[p].used - buf.sfx[q].used).slice(0, 30).forEach(n => { delete buf.sfx[n]; }); }
      for (const f of l) f(x);
    }).catch(() => { delete wait[id]; delete raw[g][name]; });
  };

  // ---------------- which recording a cue plays ----------------
  Snd.CUE = {}; // name: [shortest gap, volume of take 0, take 1, ...], from data/cues.js
  const lim = (a, lo, hi) => U.clamp(Math.round(+a || 0), lo, hi);
  // blasts carry the weapon that set them off: [frame, evolution]. null: that weapon has its own impact sound
  const BLAST = { seeker: ['hornetHit', 'hellHit'], magspike: ['nailHit', 'nailHit'], ionbeacon: null, tri: null, singularity: null, voidcore: null, mortar: null, chrono: null, sovereign: null, cataclysm: null, nullmeridian: null, escapement: null, razor: ['flakburst', 'flakburst'] };
  const NAME = {
    explosion: big => { const w = G.tpCtx, b = w ? BLAST[w.id] : undefined; return b === null ? '' : b ? b[w.evo ? 1 : 0] : big ? 'bigBlast' : 'explosion'; },
    maelstrom: k => 'maelstrom' + lim(k, 0, 2), ballista: k => 'ballista' + (k ? 1 : 0), chain26: s => 'chain' + lim(s, 1, 4), overcrit: n => 'overcrit' + lim(n, 1, 3), reveal: r => 'reveal' + lim(r, 0, 4), land: r => 'reveal' + lim(r, 0, 4)
  };
  const SAME = { hydra: 'battery', hellstorm: 'battery', implode: 'voidPop', collapse: 'bigBlast', railstorm: 'skRail', siege: 'mortarHit', thermal: 'sunSet', magspike: 'warhead', needle: 'warhead', ion: 'prism', solstice: 'helios', upgrade: 'node' };
  // what the live synth plays for the newer names while the recordings are missing
  const SYNTH = { needlePin: 'railstorm', shieldPop: 'shatter', droneZap: 'zap', droneNova: 'storm', sinkhole: 'implode', whiteout: 'freeze', horizonCol: 'collapse', warBlast: 'siege', battery: 'hydra', sunSet: 'thermal', sunBreak: 'collapse', ripcord: 'railstorm', triBeacon: 'lock', slug: 'hammer', satchel: 'siege', grind: 'saw',
    voidShot: 'hammer', abyssCol: 'collapse', voidPop: 'implode', valkCut: 'saw', omegaHit: 'collapse', solarFlare: 'collapse', starArc: 'zap', starFall: 'implode', starCol: 'collapse', orbShell: 'siege', mortarHit: 'siege', sunrod: 'rod', nullLance: 'voidlance', nullWell: 'implode', nullMark: 'lock', nullCol: 'collapse',
    skRail: 'railstorm', skBurst: 'hellfire', skPrism: 'prism', skStorm: 'storm', skGrav: 'gravitize', skSaw: 'saw', skFrost: 'freeze', skSalvo: 'hydra', skRing: 'bastionA', ultArc: 'tesla', ultBuild: 'charge', ultStrike: 'collapse', hardline: 'freqbreak', cascade: 'collapse', vulcanHot: 'overload', cookoff: 'thermal', tacBuff: 'overload', revive: 'evolve',
    raidHorn: 'siren', heal: 'pickup', gear: 'pickup', scrap: 'pickup', miniDown: 'explosion', bossDown: 'collapse', raidDown: 'collapse', commanderBlow: 'collapse', enrage: 'siren', miniCall: 'charge', phase2: 'siren', laserUp: 'charge', minelay: 'shell', barrage: 'siren', mortarUp: 'shell', shellHit: 'explosion', mineHit: 'explosion', enemyLance: 'raillance', enemyRail: 'raillance', phaseUp: 'charge', steps: 'charge',
    timefall: 'timemin', clockWarn: 'siren', slagBurst: 'explosion', riftBlast: 'collapse', bossNova: 'collapse', tankFire: 'explosion', tankFrost: 'shatter', tankShock: 'storm', click: 'ui', modeswitch: 'ui' };
  const PITCH = { xp: n => 0.6 * Math.pow(2, Math.min(n || 0, 24) / 12), relay: k => Math.pow(2, k || 0), tick: k => 1 + 0.6 * (k || 0) };
  const EVEN = new Set('xp relay chain1 chain2 chain3 chain4 levelup evolve revive extract objective objdone bounty23 keystone tierup node perk target siren raidHorn phase2 enrage death clockWarn marked23 weekly24 route25 timenoon timehour timeblast timefull reveal1 reveal2 reveal3 reveal4 gear heal fuse forge ready23'.split(' ')); // tuned: only a hair of drift
  Snd.cue = (name, arg) => { const n = NAME[name] ? NAME[name](arg) : name; return Snd.CUE[n] ? n : SAME[n] || n; };

  // ---------------- one-shots ----------------
  const last = {}, live = {}, prev = {}; let voices = 0;
  const MAXV = 34; // past this, quiet effects are left out so the loud ones stay clear
  // the mix: basic attacks and hits sit low, a crowded fight eases off, and in a raid the effects step back behind the music
  const LOW = {}; for (const n of 'gauss needlePin ripcord helios scatter slug hellfire flakburst tri triBeacon prism raillance orbit droneZap pylon tesla singularity sinkhole gravitize arcweld storm disc saw grind cryo freeze shatter frostburn warhead nailHit battery rodfall rod sunrod missile hornetHit hellHit bastionA bastionB zap hit crit kill wallhit block'.split(' ')) LOW[n] = 0.55; for (const n of ['explosion', 'bigBlast']) LOW[n] = 0.7;
  const SSS = new Set('nullLance nullWell nullMark nullCol tear timecast timetick timetock timesec timemin timeraise timefall timehour timeblast timenoon timefull timebreak'.split(' ')), MAJOR = new Set('siren raidHorn phase2 enrage bossNova barrage commanderBlow miniDown bossDown raidDown laserUp enemyLance steps ultArc ultStrike ultBuild cascade hardline'.split(' '));
  const raid = () => G.mode === 'raid' || !!(G.boss && G.boss.raid && !G.boss.dead);
  // Frost's levels: [effects, extra cut once 20 sounds play at once] for waves and commanders; in a raid SSS weapons and major attacks stand out
  const level = name => { const crowd = Math.min(1, voices / 20), big = MAJOR.has(name); if (raid()) return 0.6 * (big ? 1.1 : SSS.has(name) ? 1.05 : 1); if (G.boss && !G.boss.dead) return big ? 1 : 0.75 * (1 - 0.35 * crowd); return 0.85 * (1 - 0.25 * crowd); };
  const shoot = (name, src, arg) => {
    const c = Snd.CUE[name], t = now(); if (last[name] !== undefined && t - last[name] < c[0]) return; last[name] = t;
    const n = live[name] || 0, takes = c.length - 1; if (n >= 5) return;
    let i = Math.floor(Math.random() * takes); if (takes > 1 && i === prev[name]) i = (i + 1) % takes; prev[name] = i;
    const vol = c[1 + i]; if (voices >= MAXV && vol < 0.12) return;
    const to = A.busOf(src), bus = A.bus[to], mix = to === 'sfx' ? (LOW[name] || 1) * level(name) / (1 + voices * 0.012) : 1;
    Snd.clip('sfx', name + '.' + i, b => {
      if (now() - t > 0.14) return; // first use took too long to unpack: silence beats a late sound
      const s = A.ctx.createBufferSource(), g = A.ctx.createGain(), even = EVEN.has(name); s.buffer = b;
      s.playbackRate.value = (PITCH[name] ? PITCH[name](arg) : 1) * (1 + (Math.random() - 0.5) * (even ? 0.012 : 0.1)); g.gain.value = vol * mix * (even ? 1 : 0.88 + Math.random() * 0.24) / (1 + n * 0.25);
      s.connect(g); g.connect(bus); live[name] = (live[name] || 0) + 1; voices++; s.onended = () => { live[name]--; voices--; g.disconnect(); }; s.start();
    });
  };
  const basePlay = A.play;
  A.play = (name, arg) => {
    if (!A.ctx) return; G = LL.G; const n = Snd.cue(name, arg); if (!n) return;
    if (state.sfx !== 'ready' || !Snd.CUE[n]) return basePlay(SYNTH[name] || name, arg);
    if (A.ctx.state === 'running') shoot(n, name, arg);
  };
  // the weapons you carry are unpacked before their first shot
  const OWN = { pulse: 'gauss needlePin ripcord helios', scatter: 'scatter slug hellfire flakburst satchel', tri: 'tri triBeacon prism raillance', orbit: 'orbit droneZap pylon tesla droneNova', singularity: 'singularity sinkhole horizon gravitize horizonCol', arcwelder: 'arcweld storm', razor: 'disc saw grind', cryo: 'cryo freeze shatter frostburn whiteout', magspike: 'warhead detonate nailHit battery warBlast', ionbeacon: 'rodfall rod sunrod sunSet sunBreak', seeker: 'missile hornetHit battery hellHit', repulsor: 'bastionA bastionB overload', voidcore: 'voidShot blackwell voidPop abyssCol', glaive: 'maelstrom0 maelstrom1 maelstrom2 valkCut', chrono: 'ballista0 ballista1 concuss m84det omegaHit', mortar: 'hammer mortarHit orbital orbShell', sovereign: 'solar voidlance solarFlare', cataclysm: 'cataclysm starArc starFall starCol', nullmeridian: 'nullLance nullWell nullMark nullCol tear', escapement: 'timecast timetick timetock timeblast timenoon timemin timesec timehour timeraise timefall timefull timebreak' };
  const BASIC = 'hit crit kill hurt dash xp scrap pickup gear explosion bigBlast shell charge tele levelup wallhit chain1 siren';
  const warm = {}; let run = null;
  const warmUp = list => { for (const n of list.split(' ')) { if (warm[n] || !Snd.CUE[n]) continue; warm[n] = 1; for (let i = 0; i < Snd.CUE[n].length - 1; i++) Snd.clip('sfx', n + '.' + i, () => {}); } };
  Snd.prepare = () => { if (state.sfx !== 'ready') return; if (run !== G.run) { run = G.run; for (const k in warm) delete warm[k]; } warmUp(BASIC); if (G.state === 'run') for (const w of G.weapons) if (OWN[w.id]) warmUp(OWN[w.id]); };

  // ---------------- ambience ----------------
  const PLACE = { foundry: ['works', 'farCreak'], cryo: ['ice', 'farIce'], reactor: ['core', 'farZap'], drydock: ['dock', 'farCreak'], munitions: ['magma', 'farHiss'], blacksite: ['void', 'farZap'], shipbreak: ['dock', 'farCreak'], deepbore: ['magma', 'farBoom'], zeropoint: ['void', 'farZap'], hollowline: ['front', 'farBoom'] };
  let bed = null, far = 0;
  Snd.ambience = () => {
    const s = st(), on = !s.muted && s.volAmb > 0 && s.volume > 0, id = G.sector ? G.sector.id : LL.Save.data.progress.sector, home = G.state === 'menu' || G.state === 'results';
    const [name, event] = home || G.mode === 'dungeon' ? ['hall', 'farCreak'] : PLACE[id] || PLACE.foundry, want = on ? name : null, t = now();
    if ((bed && bed.name) !== want && !(bed && bed.wait)) {
      if (bed && bed.src) { const o = bed; o.g.gain.setTargetAtTime(0, t, 0.6); o.src.stop(t + 3); setTimeout(() => { o.g.disconnect(); if (buf.amb && (!bed || bed.name !== o.name)) delete buf.amb[o.name]; }, 3300); }
      bed = null; if (want) { const b = bed = { name: want, wait: true }; Snd.clip('amb', want, x => { b.wait = false; if (bed !== b) return; const q = b.src = A.ctx.createBufferSource(), g = b.g = A.ctx.createGain(); q.buffer = x; q.loop = true; q.loopStart = 0.1; q.loopEnd = 14.1; g.gain.value = 0; g.gain.setTargetAtTime(home ? 0.5 : 0.8, now(), 1.2); q.connect(g); g.connect(A.bus.amb); q.start(0, 0.1 + Math.random() * 12); }); }
      far = t + 5 + Math.random() * 8;
    }
    if (want && t > far && state.sfx === 'ready' && Snd.CUE[event]) { // something happening a long way off
      far = t + 7 + Math.random() * 14; const c = Snd.CUE[event], i = Math.floor(Math.random() * (c.length - 1));
      Snd.clip('sfx', event + '.' + i, b => { const q = A.ctx.createBufferSource(), g = A.ctx.createGain(), p = A.ctx.createStereoPanner ? A.ctx.createStereoPanner() : null; q.buffer = b; q.playbackRate.value = 0.85 + Math.random() * 0.3; g.gain.value = c[1 + i] * (home ? 0.5 : 0.9); q.connect(g); if (p) { p.pan.value = Math.random() * 1.6 - 0.8; g.connect(p); p.connect(A.bus.amb); } else g.connect(A.bus.amb); q.onended = () => { g.disconnect(); if (p) p.disconnect(); }; q.start(); });
    }
  };

  // ---------------- soundtracks ----------------
  const PAD = 0.1, TRACK = Snd.TRACK = { // len: loop in seconds; bars in the loop; intro: seconds in front of the loop that play once
    menu: { len: 48, bars: 16 },
    march: { name: 'Iron March', len: 38.4, bars: 16, note: 'Steady and restrained. A calm version plays in the menus.' },
    pulse: { name: 'Night Shift', len: 128 * 60 / 90, bars: 32, note: 'Dark, driving synths. Regular waves.' },
    siege: { name: 'Siege Engine', len: 87.461053, bars: 40, intro: 9.389474, note: 'War drums and brass. Commanders.' },
    choir: { name: 'Last Rites', len: 132.081818, bars: 48, intro: 12.218182, note: 'Choir and kettledrums that build to one heavy drop. Raids.' }
  };
  const up = (x, a, b) => { const t = U.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  Snd.LAYER = { // volume of each layer for a fight intensity of 0 to 1 (M.read)
    menu: { pad: () => 1, keys: () => 0.9, drums: () => 0.9 },
    field: { pad: i => 1 - 0.3 * i, bass: i => 0.95 * up(i, 0.15, 0.3), drums: i => 0.9 * up(i, 0.26, 0.5), lead: i => 0.85 * up(i, 0.5, 0.72) },
    boss: { pad: () => 0.95, bass: () => 0.95, drums: () => 1, lead: i => 0.95 * up(i, 0.74, 0.88) } // the melody arrives when a commander is hurt
  };
  // Auto: a track for each kind of fight. A chosen soundtrack plays in every fight and still builds with it.
  Snd.pick = mode => { if (mode === 'menu') return 'menu'; const s = st().score; if (TRACK[s] && s !== 'menu') return s; const raid = G.mode === 'raid' || G.boss && G.boss.raid; return mode === 'boss' ? raid ? 'choir' : 'siege' : raid ? 'choir' : 'pulse'; };
  let cur = null;
  const stop = (p, time) => { const t = now(); p.out.gain.cancelScheduledValues(t); p.out.gain.setTargetAtTime(0, t, time / 4); for (const k in p.src) p.src[k].stop(t + time); setTimeout(() => p.out.disconnect(), time * 1000 + 200); };
  const start = (track, mode) => {
    const c = A.ctx, t = c.currentTime + 0.03, p = { track, src: {}, gain: {}, out: c.createGain() }, T = TRACK[track], id = G.sector ? G.sector.id : LL.Save.data.progress.sector;
    const rate = track === 'march' || track === 'pulse' ? Math.pow(2, U.clamp(((M.KEY[id] || [38])[0] - 38), -3, 3) / 12) : 1, from = PAD + (mode === 'boss' || T.intro ? 0 : T.len / T.bars * 4 * Math.floor(Math.random() * T.bars / 4)); // sectors keep their own key in the wave music; a commander always opens on the first bar
    p.sector = id; p.out.gain.value = 0; p.out.gain.setTargetAtTime(mode === 'menu' ? 0.55 : raid() ? 1.105 : 0.85, t, mode === 'boss' ? 0.08 : 0.6); p.out.connect(mode === 'menu' ? A.bus.menu : A.bus.music);
    for (const k in Snd.LAYER[mode]) {
      const s = p.src[k] = c.createBufferSource(), g = p.gain[k] = c.createGain(); s.buffer = buf[track][track + '_' + k]; s.loop = true; s.loopStart = PAD + (T.intro || 0); s.loopEnd = s.loopStart + T.len; s.playbackRate.value = rate;
      g.gain.value = Snd.LAYER[mode][k](M.i); s.connect(g); g.connect(p.out); s.start(t, from);
    }
    return p;
  };
  // a raid boss close to death pulls the whole score up to 4% faster; every layer gets the same change at the same moment, so they stay together
  const pace = (p, t) => { const b = G.boss, v = p.track === 'choir' && b && !b.dead && b.max > 0 ? 1 + 0.04 * U.clamp(1 - b.hp / b.max, 0, 1) : 1; if (Math.abs(v - (p.pace || 1)) < 0.004) return; p.pace = v; for (const k in p.src) p.src[k].playbackRate.setTargetAtTime(v, t + 0.05, 1.5); };
  Snd.now = () => cur;
  const baseTick = M.tick; let sec = 0, tidy = 0;
  M.tick = () => {
    if (!A.ctx || A.ctx.state !== 'running' || !A.bus || !LL.Save.data) return;
    G = LL.G; Snd.need('sfx'); Snd.need('amb'); const t = now(); if (t > sec) { sec = t + 0.5; Snd.prepare(); if (state.amb === 'ready') Snd.ambience(); }
    let [mode, want] = M.read(); const s = st(); if (s.muted || !((mode === 'menu' ? s.volMenu : s.volMusic) > 0) || !(s.volume > 0)) { if (cur) { stop(cur, 0.2); cur = null; } M.next = 0; return; }
    const track = Snd.pick(mode), next = mode === 'field' ? Snd.pick('boss') : null; Snd.need(track);
    if (mode === 'boss' && G.boss && !G.boss.dead) want = Math.max(want, 0.74 + 0.26 * (1 - Math.max(0, G.boss.hp) / G.boss.max)); // the closer to the end, the bigger the score
    if (state[track] === 'fail') { if (cur) { stop(cur, 1); cur = null; } return baseTick(); }
    if (state[track] !== 'ready') return; // a short silence while a score loads
    if (next && next !== track) Snd.need(next);
    const dt = U.clamp(t - M.t, 0, 0.2); M.t = t; M.want = want; M.mode = mode; M.i += (want - M.i) * Math.min(1, dt * (want > M.i ? 0.7 : 0.28));
    const sector = G.sector ? G.sector.id : LL.Save.data.progress.sector;
    if (!cur || cur.track !== track || (mode !== 'menu' && cur.sector !== sector)) {
      if (cur) stop(cur, mode === 'boss' ? 0.7 : 2.4); if (mode === 'boss') M.i = Math.max(M.i, 0.6); cur = start(track, mode);
    }
    if (t > tidy) { tidy = t + 1; for (const k in TRACK) if (k !== track && k !== next && (k !== Snd.pick('field') || mode === 'menu')) Snd.free(k); } // also catches a track that finished loading after it was no longer needed
    const held = G.state !== 'run' && mode !== 'menu', low = !held && G.player && mode !== 'menu' && G.player.hp < G.player.maxHp * 0.3, lp = held ? 620 : low ? 1100 : 16000;
    if (lp !== M.lp) { M.lp = lp; A.musicLp.frequency.setTargetAtTime(lp, t, 0.25); }
    if (!(cur.at > t - 0.1)) { cur.at = t; pace(cur, t); for (const k in cur.gain) cur.gain[k].gain.setTargetAtTime(Snd.LAYER[mode][k](M.i), t, 0.35); }
  };
})(window.LL);

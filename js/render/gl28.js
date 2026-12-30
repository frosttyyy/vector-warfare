// VECTOR WARFARE v2.7.0 — GPU effects layer (LL.GL). Loads after fx.js and draw.js.
// Sparks, flames, smoke, flashes, shock fronts, small pickups and their glows are packed into typed arrays and drawn by WebGL2 in at most four
// instanced calls per frame. In a crowded wave they were about two thirds of all Canvas 2D calls. One WebGL canvas holds four tiles, one per layer:
//   0 glows under everything (added)   1 pickups and smoke   2 flame   3 sparks, flashes and fronts (added)
// draw.js copies each tile into the scene at the same place as before, so the drawing order is unchanged. Tiles are at most MAXW wide and scaled up.
// Without WebGL2, on a software driver, after a lost context or with the setting off, FX and draw.js use their Canvas 2D code as before.
(function (LL) {
  const FX = LL.FX, G = LL.G, U = LL.U, GL = LL.GL = { on: false, ready: false, force: false, calls: 0 };
  const F = 14, CAP = 5200, MAXW = 1600, ATLAS = 2048;
  let cv, gl, prog, tex, loc, vbo, quad, tw = 0, th = 0, sc = 1, ox = 0, oy = 0, live = false, dead = false;
  const L = [0, 1, 2, 3].map(() => ({ a: null, n: 0 }));

  // ---------------- atlas ----------------
  let px = 0, py = 0, row = 0; const slots = new Map();
  const reset = () => { slots.clear(); px = py = row = 0; };
  const slot = c => { // u0, v0, u1, v1 of a source canvas, uploaded the first time it is used
    let s = slots.get(c); if (s) return s; const w = c.width, h = c.height;
    if (px + w + 2 > ATLAS) { px = 0; py += row + 2; row = 0; } if (py + h + 2 > ATLAS) { GL.full = true; return null; } // starts over next frame
    gl.texSubImage2D(gl.TEXTURE_2D, 0, px, py, gl.RGBA, gl.UNSIGNED_BYTE, c); s = [(px + 0.5) / ATLAS, (py + 0.5) / ATLAS, (px + w - 0.5) / ATLAS, (py + h - 0.5) / ATLAS]; px += w + 2; row = Math.max(row, h); slots.set(c, s); return s;
  };
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
  let GLOW, SPARK, SCRAP, CHIP, HEAL, CASE; const GEMS = [];
  const art = () => {
    GLOW = mk(128, 128, g => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, a] of [[0, 0.95], [0.18, 0.55], [0.5, 0.14], [1, 0]]) k.addColorStop(o, 'rgba(255,255,255,' + a + ')'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
    SPARK = mk(64, 16, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(1, 8); g.lineTo(50, 1); g.lineTo(63, 8); g.lineTo(50, 15); g.fill(); });
    SCRAP = mk(32, 32, g => { g.fillStyle = '#0c0a0b'; g.beginPath(); g.moveTo(3, 7); g.lineTo(26, 3); g.lineTo(30, 20); g.lineTo(11, 29); g.closePath(); g.fill(); g.fillStyle = '#6a5c4e'; g.fillRect(6, 8, 13, 5); });
    CASE = mk(16, 8, g => { g.fillStyle = '#c9a24a'; g.fillRect(1, 2, 14, 4); });
    CHIP = mk(32, 32, g => { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(5, 6, 24, 24); g.fillStyle = LL.PAL.scrap; g.fillRect(3, 3, 24, 24); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(3, 3, 24, 5); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(10, 12, 10, 8); });
    HEAL = mk(32, 32, g => { g.fillStyle = '#ffd8c8'; g.fillRect(4, 12, 24, 8); g.fillRect(12, 4, 8, 24); });
  };
  const gem = T => { const i = T.n * 100 + T.s * 10 | 0; return GEMS[i] || (GEMS[i] = mk(48, 48, g => { const n = T.n, star = n === 8; g.translate(24, 24); for (const [k, c] of [[22, T.rim], [13.6, T.fill]]) { g.fillStyle = c; g.beginPath(); for (let j = 0; j < n * (star ? 2 : 1); j++) { const a = j / (n * (star ? 2 : 1)) * U.TAU, r = star && j % 2 ? k * 0.55 : k; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); } })); };

  // ---------------- set-up ----------------
  const VS = '#version 300 es\nlayout(location=0) in vec2 q;layout(location=1) in vec2 p;layout(location=2) in vec4 ax;layout(location=3) in vec4 uv;layout(location=4) in vec4 c;uniform vec4 view;out vec2 t;out vec4 k;void main(){vec2 w=p+ax.xy*q.x+ax.zw*q.y;gl_Position=vec4((w+view.xy)*view.zw+vec2(-1.,1.),0.,1.);t=mix(uv.xy,uv.zw,q*.5+.5);k=c;}';
  const FS = '#version 300 es\nprecision mediump float;in vec2 t;in vec4 k;uniform sampler2D s;out vec4 o;void main(){o=texture(s,t)*k;}';
  const build = () => {
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog); loc = gl.getUniformLocation(prog, 'view'); gl.bindVertexArray(gl.createVertexArray());
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, CAP * F * 4, gl.DYNAMIC_DRAW);
    for (const [i, n, o] of [[1, 2, 0], [2, 4, 2], [3, 4, 6], [4, 4, 10]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, F * 4, o * 4); gl.vertexAttribDivisor(i, 1); }
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ATLAS, ATLAS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.enable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); reset();
  };
  GL.init = () => {
    if (gl || dead) return; dead = true; // one try
    try {
      cv = document.createElement('canvas'); cv.width = cv.height = 2;
      gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !GL.force });
      if (!gl || !gl.createShader) { gl = null; return; } art(); build(); for (const l of L) l.a = new Float32Array(CAP * F);
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); GL.ready = false; }); cv.addEventListener('webglcontextrestored', () => { try { build(); GL.ready = true; } catch (err) { console.warn('GPU effects not restored', err); } });
      GL.ready = true; dead = false;
    } catch (err) { gl = null; console.warn('GPU effects not available, using Canvas 2D', err); }
  };

  // ---------------- one frame ----------------
  // half extents along two axes, colour 0 to 1, alpha
  const put = (l, c, x, y, axx, axy, bxx, bxy, r, g, b, a) => {
    const q = L[l]; if (q.n >= CAP || !(a > 0)) return; const s = slot(c); if (!s) return; const A = q.a, i = q.n++ * F;
    A[i] = x; A[i + 1] = y; A[i + 2] = axx; A[i + 3] = axy; A[i + 4] = bxx; A[i + 5] = bxy; A[i + 6] = s[0]; A[i + 7] = s[1]; A[i + 8] = s[2]; A[i + 9] = s[3]; A[i + 10] = r * a; A[i + 11] = g * a; A[i + 12] = b * a; A[i + 13] = a;
  };
  const flat = (l, c, x, y, w, h, a) => put(l, c, x, y, w, 0, 0, h, 1, 1, 1, a);
  const spin = (l, c, x, y, w, h, t, a, dx) => { const k = Math.cos(t), s = Math.sin(t), o = dx || 0; put(l, c, x + k * o, y + s * o, k * w, s * w, -s * h, k * h, 1, 1, 1, a); };
  const glow = (l, hex, x, y, r, a) => { if (!(r > 0)) return; if (FX.glowQ < 1) { if (FX.glowQ < 0.6 && r < 9) return; r *= FX.glowQ; } const c = FX.rgb(hex); put(l, GLOW, x, y, r, 0, 0, r, c[0] / 255, c[1] / 255, c[2] / 255, a); };
  GL.begin = (x, y) => {
    const on = LL.Save.data.settings.gpuFx !== false; if (on && !gl) GL.init(); GL.on = on && GL.ready && !!G.player; if (!GL.on) return;
    if (GL.full) { reset(); GL.full = false; } gl.bindTexture(gl.TEXTURE_2D, tex); ox = x; oy = y; for (const l of L) l.n = 0; live = true; GL.cap = false;
  };
  // while GL.cap is set (pools, drawn before the pickups) glows go to layer 0
  const base = FX.drawGlow; FX.drawGlow = (c, hex, x, y, r) => GL.cap && hex.length === 7 ? glow(0, hex, x, y, r, c.globalAlpha) : base(c, hex, x, y, r);
  const hexOf = c => c.length === 7 && c[0] === '#' ? c : '#ffd8a0', lifts = {}, lift = (h, k) => { const q = lifts[k] || (lifts[k] = {}); return q[h] || (q[h] = FX.lift(h, k)); };
  const pickups = () => {
    const t = G.time, PAL = LL.PAL;
    for (const g of G.gems) { if (!G.vis(g.x, g.y, 30)) continue; const T = LL.Render.gemTier(g.v), hi = T.s > 6; glow(0, T.glow, g.x, g.y, T.s * (3.4 + 0.5 * Math.sin(t * 5 + g.x)), 0.8); spin(1, gem(T), g.x, g.y + Math.sin(t * 4 + g.y * 0.05) * (g.mag ? 0 : 1.2), T.s * 1.09, T.s * 1.09, (hi ? t * (T.s > 9 ? 2 : 1.4) : Math.PI / 4) + g.x * 0.01, 1); }
    for (const d of G.drops) { if (d.type === 'gear' || !G.vis(d.x, d.y, 30)) continue; const heal = d.type === 'heal', z = heal ? 7 : Math.min(9, 4 + Math.log2(1 + (d.v || 1)) * 0.6); glow(0, heal ? PAL.heal : PAL.scrap, d.x, d.y, heal ? 20 : z * 2.4, heal ? 1 : 0.55); flat(1, heal ? HEAL : CHIP, d.x, d.y, z, z, 1); }
  };
  const parts = () => {
    const V = FX.vfx(); let puffs = 90;
    for (const p of FX.parts) {
      if (!G.vis(p.x, p.y, 80)) continue; const k = Math.max(0, p.life / p.max);
      if (p.kind === 'casing') { spin(1, CASE, p.x, p.y, 3.4, 1.5, p.rot += 0.3, Math.min(1, k * 2)); continue; }
      if (p.kind === 'smoke') {
        if (p.v === undefined) p.v = Math.floor(Math.random() * 3); const q = Math.min(60, p.size * 1.4), a = Math.min(1, k * 1.15) * 0.62; if (p.color.length === 7 && puffs-- > 0) flat(1, FX.puff(p.color, p.v), p.x, p.y, q, q, a); continue;
      }
      if (p.kind === 'fire') {
        if (k < 0.62 && p.v !== 1 && puffs-- > 0) { const q = p.size * 1.7; flat(1, FX.puff('#2b2523', p.v), p.x, p.y, q, q, Math.min(k * 1.9, (0.62 - k) * 2.6) * 0.62); }
        const h = (k - 0.28) / 0.72; if (h > 0) { const q = p.size * 1.45; flat(2, FX.puff(h > 0.74 ? lift(p.color, 0.55) : h > 0.4 ? p.color : lift(p.color, -0.42), p.v), p.x, p.y, q, q, Math.min(1, h * 1.7) * 0.72 * V); } continue;
      }
      if (p.kind === 'flash') { const a = Math.min(1, k * 1.2) * (p.s || 0.85) * V; if (p.size < 16) { glow(3, hexOf(p.color), p.x, p.y, p.size * (1.4 - k * 0.4), a); continue; } if (p.a === undefined) p.a = Math.random() * 6; const q = p.size * (1.25 - k * 0.35); spin(3, FX.flare(hexOf(p.color)), p.x, p.y, q, q, p.a, a); continue; }
      if (p.kind === 'muzzle') { const z = p.size * (0.75 + 0.35 * k); spin(3, FX.blast(hexOf(p.color)), p.x, p.y, z * 0.665, z * 0.5 * p.f, p.a, Math.min(1, k * 1.5) * V, z * 0.485); continue; }
      if (p.kind === 'scrap') { const z = p.size * 1.1; spin(1, SCRAP, p.x, p.y, z, z, p.a + p.life * p.w, Math.min(1, k * 2.5)); if (k < 0.35) continue; }
      const v = Math.hypot(p.vx, p.vy) || 1, l = p.kind === 'scrap' ? 0.05 : 0.042, w = p.size * 0.7 * (0.5 + 0.5 * k), len = (v * l + 3 + w * 1.6) / 2, cx = p.vx / v, cy = p.vy / v, o = w * 1.6 - len, c = FX.rgb(hexOf(p.color));
      put(3, SPARK, p.x + cx * o, p.y + cy * o, cx * len, cy * len, -cy * w, cx * w, c[0] / 255, c[1] / 255, c[2] / 255, k * V * (p.kind === 'scrap' ? 0.55 : 1));
    }
    for (const r of FX.rings) { if (r.k) continue; const t = 1 - r.life / r.max, q = U.lerp(r.r0, r.r1, 1 - Math.pow(1 - t, 3)); if (q > 330 || q < 22 || r.color.length !== 7) continue; const z = q / 0.968; flat(3, FX.wave(r.color), r.x, r.y, z, z, (1 - t) * Math.min(1, 0.5 + r.w * 0.09) * Math.min(1, 0.45 + 60 / q) * V); }
  };
  GL.render = () => { // called once per frame, before the pickups
    if (!GL.on || !live) return; live = false; GL.cap = false; pickups(); parts();
    const W = G.viewW, H = G.viewH, k = Math.min(1, MAXW / LL.Render.bufferW()) * (LL.Render.bufferW() / W), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
    if (w !== tw || h !== th) { tw = w; th = h; cv.width = w * 2; cv.height = h * 2; } GL.calls = 0;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.uniform4f(loc, ox, oy, 2 / W, -2 / H);
    for (let i = 0; i < 4; i++) {
      const q = L[i]; if (!q.n) continue; const x = i % 2 * w, y = (i >> 1) * h; gl.viewport(x, y, w, h); gl.scissor(x, y, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (i === 0 || i === 3) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.a.subarray(0, q.n * F)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, q.n); GL.calls++;
    }
  };
  GL.put = (c, i) => { // copy one layer into the scene; c is in world space
    if (!L[i].n) return; const a = c.globalAlpha, m = c.globalCompositeOperation; c.globalAlpha = 1; c.globalCompositeOperation = i === 0 || i === 3 ? 'lighter' : 'source-over';
    c.drawImage(cv, i % 2 * tw, (1 - (i >> 1)) * th, tw, th, -ox, -oy, G.viewW, G.viewH); c.globalAlpha = a; c.globalCompositeOperation = m; // WebGL counts rows from the bottom
  };
  GL.count = () => L.map(l => l.n);

  const baseSmoke = FX.drawSmoke, baseAdd = FX.drawAdditive;
  FX.drawSmoke = c => { if (GL.on) GL.put(c, 1); else baseSmoke(c); };
  FX.drawAdditive = c => { if (!GL.on) return baseAdd(c); GL.put(c, 2); GL.put(c, 3); const P = FX.parts, R = FX.rings; FX.parts = []; FX.rings = R.filter(r => r.k || r.q === 1 || r.color.length !== 7 || (q => q > 330 || q < 22)(U.lerp(r.r0, r.r1, 1 - Math.pow(r.life / r.max, 3)))); try { baseAdd(c); } finally { FX.parts = P; FX.rings = R; } }; // lightning and shaped fronts stay vector drawings
})(window.LL);

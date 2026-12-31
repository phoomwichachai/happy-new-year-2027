/* scene.js — paints a full-colour scene, then a shader redraws every cell of it
   as a round character (. o O 0 @). click = firework */
'use strict';
const YEAR = '2027';
const DURATION = 15;
const BLOOM_AT = 5.6; // when the big shell turns into the year
const GLYPHS = [' ', '.', '·', ':', 'o', 'c', 'o', 'O', '0', '8', '@'];

const view = document.getElementById('view');
const sub = document.getElementById('sub');
const tip = document.getElementById('tip');
const buf = document.createElement('canvas');
const ctx = buf.getContext('2d', { alpha: false });
const small = document.createElement('canvas');
const sctx = small.getContext('2d', { alpha: false });
const back = document.createElement('canvas');
let W = 1, H = 1, dpr = 1, horizon = 1, scale = 1, detail = 1, crop = 60, cell = [5, 6];
let windows = [], stars = [], lamps = [], dots = [], shows = [], extra = [], glints = [];

// ── gpu: scene → characters ──────────────────────────────────
const gl = view.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
let U = null, tex = [];
function initGL() {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform sampler2D scene, bloom, font; uniform vec2 res, cell; uniform float n;
    vec3 at(vec2 px){ return texture2D(scene, px / res).rgb; }
    void main(){
      vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
      vec2 id = floor(px / cell), f = fract(px / cell), o = id * cell;
      vec3 c = (at(o + cell*vec2(.25,.25)) + at(o + cell*vec2(.75,.25)) + at(o + cell*vec2(.25,.75)) + at(o + cell*vec2(.75,.75)) + at(o + cell*.5)) / 5.;
      float l = dot(c, vec3(.30,.55,.15));
      float k = floor(clamp(pow(l, .62) * 1.08, 0., .999) * n);
      float g = texture2D(font, vec2((k + f.x) / n, f.y)).r;
      vec3 b = texture2D(bloom, px / res).rgb;
      vec3 col = c * .50 + c * g * 1.05 + b * b * .38;
      gl_FragColor = vec4(col, 1.);
    }`));
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  U = {}; for (const k of ['scene', 'bloom', 'font', 'res', 'cell', 'n']) U[k] = gl.getUniformLocation(p, k);
  tex = [0, 1, 2].map((i) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  });
  gl.uniform1i(U.scene, 0); gl.uniform1i(U.bloom, 1); gl.uniform1i(U.font, 2);
}
const upload = (i, src) => { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };

function buildFont() {
  const cw = Math.max(3, Math.round(cell[0] * dpr)), ch = Math.max(4, Math.round(cell[1] * dpr));
  const f = document.createElement('canvas'), q = 4; // drawn large, sampled small
  f.width = cw * q * GLYPHS.length; f.height = ch * q;
  const g = f.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, f.width, f.height); g.fillStyle = '#fff';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  GLYPHS.forEach((s, i) => { g.font = `700 ${ch * q * 1.08}px Consolas, Menlo, monospace`; g.fillText(s, (i + 0.5) * cw * q, ch * q * ('.·:'.includes(s) ? 0.5 : 0.52)); });
  const out = document.createElement('canvas'); out.width = cw * GLYPHS.length; out.height = ch;
  out.getContext('2d').drawImage(f, 0, 0, out.width, out.height);
  upload(2, out);
  gl.uniform2f(U.res, view.width, view.height); gl.uniform2f(U.cell, cw, ch); gl.uniform1f(U.n, GLYPHS.length);
}

// ── still parts of the scenery ───────────────────────────────
function buildBack() {
  back.width = W; back.height = H;
  const g = back.getContext('2d'), r = rng(12);
  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#040617'); sky.addColorStop(0.5, '#0d1236'); sky.addColorStop(0.85, '#2b1c4d'); sky.addColorStop(1, '#5a2f52');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  windows = [];
  const u = H / 1000;
  for (let layer = 0; layer < 3; layer++) { // far to near
    let x = -20 * u;
    while (x < W) {
      const w = (26 + r() * 46) * u, h = (45 + r() * r() * 190) * u * (1 - layer * 0.17), y = horizon - h;
      const grad = g.createLinearGradient(x, 0, x + w, 0);
      const base = [['#2b2850', '#211f42'], ['#1d2044', '#141733'], ['#12152f', '#0b0d20']][layer];
      grad.addColorStop(0, base[0]); grad.addColorStop(1, base[1]);
      g.fillStyle = grad; g.fillRect(x, y, w, h);
      const top = r();
      if (top < 0.25) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2, y - w * 0.5); g.lineTo(x + w, y); g.fill(); }
      else if (top < 0.5) g.fillRect(x + w * 0.2, y - 9 * u, w * 0.6, 10 * u);
      if (h > 120 * u) { g.fillRect(x + w / 2 - u, y - 34 * u, 2 * u, 34 * u); windows.push([x + w / 2, y - 34 * u, 3.4 * u, '255,60,60', r() * 6, 1]); }
      const sx = 7 * u, sy = 9 * u;
      for (let wy = y + 6 * u; wy < horizon - 5 * u; wy += sy) for (let wx = x + 4 * u; wx < x + w - 5 * u; wx += sx) {
        if (r() > 0.4 - layer * 0.03) continue;
        const col = ['255,214,140', '255,190,110', '190,225,255', '255,240,210'][Math.floor(r() * 4)];
        g.fillStyle = `rgba(${col},${0.28 + r() * 0.55})`; g.fillRect(wx, wy, 3.6 * u, 4.6 * u);
        if (r() < 0.05) windows.push([wx + 2 * u, wy + 2 * u, 2.4 * u, col, r() * 6, 0]);
      }
      x += w + r() * 9 * u;
    }
  }
  // Wat Arun, floodlit
  const tx = W > H ? W * 0.115 : W * 0.33;
  const prang = (cx, h, w) => {
    const prof = [[0, 1], [0.06, 1], [0.07, 0.86], [0.15, 0.82], [0.16, 0.7], [0.25, 0.65], [0.26, 0.52], [0.35, 0.46], [0.36, 0.35], [0.45, 0.29], [0.5, 0.25], [0.62, 0.24], [0.74, 0.18], [0.84, 0.09], [0.88, 0.03], [1, 0.006]];
    const path = new Path2D();
    prof.forEach(([a, b], i) => path[i ? 'lineTo' : 'moveTo'](cx - b * w, horizon - a * h));
    [...prof].reverse().forEach(([a, b]) => path.lineTo(cx + b * w, horizon - a * h));
    const lit = g.createLinearGradient(cx - w * 0.6, 0, cx + w * 0.6, 0);
    lit.addColorStop(0, '#eebd70'); lit.addColorStop(0.45, '#b97a3c'); lit.addColorStop(1, '#57302a');
    g.fillStyle = lit; g.fill(path);
    g.save(); g.clip(path);
    for (let i = 0; i < 34; i++) { g.fillStyle = i % 2 ? 'rgba(40,14,20,0.55)' : 'rgba(255,235,170,0.3)'; g.fillRect(cx - w, horizon - (i / 34) * h, w * 2, h / 90); }
    for (let i = -7; i <= 7; i++) { g.fillStyle = 'rgba(70,30,30,0.22)'; g.fillRect(cx + i * w * 0.13, horizon - h * 0.8, w * 0.03, h); }
    g.restore();
  };
  const th = H * 0.225;
  g.globalCompositeOperation = 'lighter';
  const halo = g.createRadialGradient(tx, horizon - th * 0.3, 0, tx, horizon - th * 0.3, th * 1.3);
  halo.addColorStop(0, 'rgba(255,170,80,0.26)'); halo.addColorStop(1, 'rgba(255,140,60,0)');
  g.fillStyle = halo; g.fillRect(tx - th * 1.4, horizon - th * 1.7, th * 2.8, th * 1.7);
  g.globalCompositeOperation = 'source-over';
  for (const s of [-1, 1]) prang(tx + s * th * 0.52, th * 0.46, th * 0.12);
  prang(tx, th, th * 0.34);
}

function sampleText(text, cx, cy, maxW, maxH, step, font) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  const f = (s) => `900 ${s}px ${font}`;
  g.font = f(100);
  const m = g.measureText(text), mh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const s = 100 * Math.min(maxW / m.width, maxH / mh);
  g.font = f(s); g.textAlign = 'center'; g.fillText(text, cx, cy + (mh * s) / 200);
  const d = g.getImageData(0, 0, W, H).data, out = [];
  for (let y = Math.max(0, cy - maxH); y < Math.min(H, cy + maxH); y += step) for (let x = 0; x < W; x += step) {
    if (d[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 110) out.push([x, y]);
  }
  return out;
}

function buildScene() {
  const r = rng(5);
  horizon = Math.round(H * (W > H ? 0.68 : 0.62));
  scale = Math.min(W / 188, H * 0.0066);
  crop = W > H ? 84 : 60; // cm of legs below the picture
  buildBack();
  stars = Array.from({ length: 170 }, () => [r() * W, r() * horizon * 0.8, 0.5 + r() * 1.3, r() * TAU]);
  lamps = Array.from({ length: 26 }, () => { const z = 0.35 + r() * r() * 1.1; return { x: r(), y0: r(), v: 0.012 + z * 0.02, z, ph: r() * TAU }; }).sort((a, b) => a.z - b.z);
  glints = Array.from({ length: 150 }, () => { const k = r(); return [r() * W, horizon + 3 + k * k * (H - horizon), r() * TAU, 3 + k * 14]; });
  const step = Math.max(cell[0] * 1.02, 4), bold = '"Arial Black", "Segoe UI Black", Impact, sans-serif';
  const tw = Math.min(W * 0.88, H * 1.0);
  const land = W > H;
  dots = [
    ...sampleText(YEAR, W / 2, H * (land ? 0.225 : 0.235), tw * (land ? 0.62 : 1), H * (land ? 0.17 : 0.17), step, bold).map((p) => [...p, 0]),
    ...sampleText('HAPPY NEW YEAR', W / 2, H * (land ? 0.075 : 0.095), tw, H * 0.052, step * 0.8, bold).map((p) => [...p, 1]),
  ].map(([x, y, line]) => { const a = r() * TAU, v = 0.3 + Math.sqrt(r()) * 0.7; return { x, y, line, ex: Math.cos(a) * v, ey: Math.sin(a) * v, d: r(), ph: r() * TAU }; });

  const q = rng(77), ks = ['peony', 'willow', 'chrys', 'ring', 'crackle', 'palm', 'chrys'];
  const plan = [[1.0, 0.26, 0.24, 0.85, 'peony'], [1.7, 0.74, 0.17, 1.05, 'chrys'], [2.5, 0.42, 0.15, 0.95, 'ring'], [3.1, 0.86, 0.3, 0.8, 'crackle'],
    [3.6, 0.14, 0.18, 1.1, 'willow'], [4.3, 0.62, 0.2, 1.1, 'peony'], [BLOOM_AT, 0.5, 0.24, 1.9, 'chrys']];
  for (let i = 0; i < 20; i++) plan.push([6.6 + i * 0.37 + q() * 0.2, 0.5 + (i % 2 ? 1 : -1) * (0.1 + q() * 0.37), 0.1 + q() * 0.27, 0.85 + q() * 0.55, ks[i % 7]]);
  shows = plan.map(([t, x, y, s, k], i) => makeShell(t, x, y, s, k, i === 6 ? 0 : i, 300 + i));
}

// ── one frame ────────────────────────────────────────────────
function lightFrom(t, wall) {
  let a = 0, c = [0, 0, 0];
  const add = (s, now) => { const age = now - s.t; if (age < 0) return; const f = s.size * Math.exp(-age * 2.4); a += f; s.pal[0].split(',').forEach((v, i) => { c[i] += v * f; }); };
  shows.forEach((s) => add(s, t)); extra.forEach((s) => add(s, wall));
  return { a: Math.min(1, a), rgb: a > 0.02 ? c.map((v) => Math.round(v / a)).join(',') : '255,190,140' };
}
const blob = (x, y, r, rgb, a) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

function paint(t, wall) {
  const light = lightFrom(t, wall), u = H / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(back, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#fff';
  for (const [x, y, s, ph] of stars) { ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.3 + ph)); ctx.fillRect(x, y, s * 1.4, s * 1.4); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(${light.rgb},${light.a * 0.06})`; ctx.fillRect(0, 0, W, horizon);
  for (const [x, y, s, rgb, ph, beacon] of windows) {
    const k = beacon ? (Math.sin(t * 4 + ph) > 0 ? 1 : 0.1) : 0.5 + 0.5 * Math.sin(t * 1.5 + ph);
    blob(x, y, s * 2.6, rgb, k);
  }
  for (const s of shows) drawShell(ctx, s, t, W, H, horizon);
  for (const s of extra) drawShell(ctx, s, wall, W, H, horizon);

  // sky lanterns
  for (const l of lamps) {
    const y = horizon * (1 - ((l.y0 + t * l.v) % 1) * 1.05), x = l.x * W + Math.sin(t * 0.5 + l.ph) * 12 * u, s = 15 * l.z * u;
    const a = clamp((horizon - y) / (60 * u)) * (0.75 + 0.25 * Math.sin(t * 8 + l.ph));
    blob(x, y, s * 4.2, '255,150,60', 0.4 * a);
    const g = ctx.createLinearGradient(0, y - s * 1.3, 0, y + s);
    g.addColorStop(0, `rgba(200,80,30,${a * 0.75})`); g.addColorStop(1, `rgba(255,225,140,${a})`);
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(x - s * 0.62, y + s); ctx.bezierCurveTo(x - s * 1.15, y - s * 0.6, x - s * 0.8, y - s * 1.3, x, y - s * 1.3);
    ctx.bezierCurveTo(x + s * 0.8, y - s * 1.3, x + s * 1.15, y - s * 0.6, x + s * 0.62, y + s); ctx.fill();
  }

  // the year, made of sparks
  const age = t - BLOOM_AT;
  if (age > 0) {
    ctx.globalCompositeOperation = 'source-over';
    const k0 = span(age, 1, 1.9), v = ctx.createRadialGradient(W / 2, H * 0.19, 0, W / 2, H * 0.19, H * 0.42);
    v.addColorStop(0, `rgba(4,6,20,${0.5 * k0})`); v.addColorStop(1, 'rgba(4,6,20,0)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, horizon);
    ctx.globalCompositeOperation = 'lighter';
    const R = Math.min(W, H) * 0.5, e = 1 - Math.exp(-2.6 * age), sz = Math.max(cell[0] * 0.6, 2.6);
    const cols = ['255,236,170', '255,196,84', '255,132,58', '255,150,205', '150,225,255'], batch = cols.map(() => []);
    const cy = H * (W > H ? 0.225 : 0.235);
    for (const d of dots) {
      const k = smooth(span(age, 0.55 + d.d * 0.6 + d.line * 0.5, 1.25 + d.d * 0.6 + d.line * 0.5));
      const x = lerp(W / 2 + d.ex * R * e, d.x, k), y = lerp(H * 0.24 + d.ey * R * e + age * age * 0.03 * H, d.y, k);
      const sweep = Math.abs(d.x / W - ((t * 0.5) % 1.4) + 0.2) < 0.04;
      let ci = d.line ? 3 + (Math.floor(d.x / W * 14) & 1) : d.y < cy - H * 0.028 ? 0 : d.y < cy + H * 0.03 ? 1 : 2;
      if (k < 0.5) ci = Math.floor(d.d * 5);
      if (sweep || Math.sin(t * 5 + d.ph) > 0.985) ci = 0;
      batch[ci].push(x, y, sz * (d.line ? 0.8 : 1) * (0.88 + 0.12 * Math.sin(t * 6 + d.ph)));
    }
    batch.forEach((b, i) => {
      ctx.fillStyle = `rgba(${cols[i]},${span(age, 0, 0.1) * 0.95})`; ctx.beginPath();
      for (let j = 0; j < b.length; j += 3) { ctx.moveTo(b[j] + b[j + 2], b[j + 1]); ctx.arc(b[j], b[j + 1], b[j + 2], 0, TAU); }
      ctx.fill();
    });
    blob(W / 2, cy, H * 0.3, '255,170,80', 0.16 * k0);
  }

  // river: a rippling mirror of the finished sky
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#070a1c'; ctx.fillRect(0, horizon, W, H - horizon);
  const depth = H - horizon, squash = (horizon / depth) * 0.8;
  for (let y = 0; y < depth; y += 2) {
    const src = horizon - (y + 2) * squash; if (src < 0) break;
    const amp = 1 + y * 0.045, dx = Math.sin(y * 0.55 - t * 3) * amp + Math.sin(y * 0.17 + t * 1.7) * amp;
    ctx.globalAlpha = 0.66 - (y / depth) * 0.3;
    ctx.drawImage(buf, 0, src, W, Math.max(1, 2 * squash), dx, horizon + y, W, 2.5);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, ph, w] of glints) { const a = Math.sin(t * 2.4 + ph); if (a > 0.2) { ctx.fillStyle = `rgba(${light.rgb},${a * (0.12 + light.a * 0.45)})`; ctx.fillRect(x, y, w * u * 2, 1.6); } }

  // balustrade with a string of bulbs, then the friends
  ctx.globalCompositeOperation = 'source-over';
  const floor = H + scale * crop, ry = floor - 108 * scale;
  ctx.fillStyle = '#1b1a35'; ctx.fillRect(0, ry, W, 5 * scale);
  for (let x = 0; x < W; x += 9 * scale) { ctx.fillStyle = '#14142b'; ctx.fillRect(x, ry, 2.6 * scale, H); }
  ctx.fillStyle = `rgba(${light.rgb},${0.18 + light.a * 0.5})`; ctx.fillRect(0, ry, W, 1.1 * scale);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0, x = 0; x < W; i++, x += 8 * scale) {
    const y = ry + scale * (7 + Math.sin((x / (48 * scale)) * TAU) * 2.5);
    blob(x, y, 5.5 * scale, ['255,190,90', '255,110,140', '120,220,255'][i % 3], 0.55 + 0.4 * Math.sin(t * 3 + i * 1.9));
  }
  ctx.globalCompositeOperation = 'source-over';
  const joy = Math.max(0.25, span(t, BLOOM_AT, BLOOM_AT + 0.4), extra.length ? 0.8 : 0);
  ctx.save(); ctx.translate(W / 2 + 6 * scale, floor); ctx.scale(scale, scale);
  drawFriends(ctx, t, light, joy);
  ctx.restore();

  const dark = Math.max(1 - span(t, 0, 0.6), span(t, DURATION - 0.6, DURATION - 0.05));
  if (dark > 0) { ctx.fillStyle = `rgba(4,6,15,${dark})`; ctx.fillRect(0, 0, W, H); }
  sub.style.opacity = span(t, 7.8, 8.6) * (1 - span(t, DURATION - 0.6, DURATION - 0.1));
}

function present() {
  sctx.drawImage(buf, 0, 0, small.width, small.height);
  upload(0, buf); upload(1, small);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ── loop + input ─────────────────────────────────────────────
let elapsed = 0, wall = 0, last = 0, paused = false;
function frame(now) {
  const dt = Math.min(0.1, last ? (now - last) / 1000 : 0); last = now;
  wall += dt; // clicked fireworks keep going even while paused
  if (!paused) elapsed = (elapsed + dt) % DURATION;
  extra = extra.filter((s) => wall - s.t < 3.4);
  paint(elapsed, wall); present();
  requestAnimationFrame(frame);
}
function resize() {
  W = Math.max(200, window.innerWidth); H = Math.max(200, window.innerHeight); dpr = Math.min(2, window.devicePixelRatio || 1);
  buf.width = W; buf.height = H; small.width = Math.ceil(W / 14); small.height = Math.ceil(H / 14);
  view.width = Math.round(W * dpr); view.height = Math.round(H * dpr);
  gl.viewport(0, 0, view.width, view.height);
  const w = clamp(Math.min(W, H) / 215, dpr > 1.2 ? 2.7 : 3.2, 6) * detail; cell = [w, w * 1.2];
  buildFont(); buildScene();
}
let clicks = 0;
view.addEventListener('pointerdown', (e) => {
  const s = Math.floor(Math.random() * 1e9), ks = Object.keys(KINDS);
  extra.push(makeShell(wall, e.clientX / W, e.clientY / H, 0.95 + Math.random() * 0.4, ks[clicks++ % ks.length], s, s, true));
  if (extra.length > 14) extra.shift();
});
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Space') { e.preventDefault(); paused = !paused; }
  if (e.code === 'KeyR') { elapsed = 0; extra = []; }
  if (e.code === 'KeyH') tip.hidden = !tip.hidden;
  if (e.code === 'KeyD') { detail = detail === 1 ? 1.6 : detail === 1.6 ? 0.75 : 1; resize(); }
});
const query = new URLSearchParams(location.search);
if (query.has('t')) elapsed = clamp(parseFloat(query.get('t')) || 0, 0, DURATION - 0.01);
if (query.has('pause')) paused = true;
if (query.has('clean')) tip.hidden = true;
if (gl) { initGL(); resize(); window.addEventListener('resize', resize); setTimeout(() => { tip.style.opacity = 0; }, 9000); requestAnimationFrame(frame); }
else { tip.textContent = 'เบราว์เซอร์นี้ปิด WebGL อยู่ ลองเปิดด้วย Chrome หรือ Edge ครับ'; }

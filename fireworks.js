/* fireworks.js — shells are pure functions of their age, so they replay exactly */
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const span = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
function rng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRE = [
  ['255,206,110', '255,120,60'], ['255,110,170', '190,130,255'], ['110,225,255', '90,140,255'],
  ['255,84,84', '255,214,120'], ['130,245,150', '120,225,255'], ['190,140,255', '255,170,215'],
  ['255,240,205', '255,176,80'],
];
const KINDS = {
  //        sparks drag  fall  life trail step
  peony:   [170, 2.6, 0.050, 1.9, 5, 0.035],
  chrys:   [190, 2.3, 0.060, 2.3, 11, 0.045],
  willow:  [130, 1.9, 0.115, 3.2, 17, 0.06],
  palm:    [34, 2.0, 0.095, 2.4, 14, 0.045],
  ring:    [90, 2.7, 0.045, 1.8, 5, 0.035],
  crackle: [210, 2.9, 0.045, 2.3, 3, 0.03],
};

function makeShell(t, x, y, size, kind, pal, seed, instant) {
  const r = rng(seed), [n] = KINDS[kind];
  const groups = [[], []];
  const tilt = r() * TAU;
  for (let i = 0; i < n; i++) {
    // directions on a real sphere, seen from the front
    const z = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - z * z);
    let ux = Math.cos(a) * q, uy = Math.sin(a) * q, v = 0.93 + r() * 0.1, g = 0;
    if (kind === 'ring') {
      if (i < 58) {
        const b = (i / 58) * TAU, ex = Math.cos(b), ey = Math.sin(b) * 0.36;
        ux = ex * Math.cos(tilt) - ey * Math.sin(tilt);
        uy = ex * Math.sin(tilt) + ey * Math.cos(tilt);
      } else { v *= 0.5; g = 1; }
    } else if (kind === 'palm') {
      const b = (i / n) * TAU + r() * 0.15; ux = Math.cos(b) * (0.6 + r() * 0.4); uy = Math.sin(b) * (0.6 + r() * 0.4);
    } else if (i % 3 === 0) { v *= 0.52; g = 1; }
    groups[g].push([ux * v, uy * v, 0.72 + r() * 0.28, r()]);
  }
  return { t, x, y, size, kind, pal: FIRE[pal % FIRE.length], groups, instant, sway: (r() - 0.5) * 0.05 };
}

function drawShell(ctx, s, t, W, H, horizon) {
  const [, drag, fall, life, trail, step] = KINDS[s.kind];
  const R = Math.min(W, H) * 0.25 * s.size, X = s.x * W, Y = s.y * H, age = t - s.t;
  ctx.lineCap = 'round';
  if (age < 0) {
    if (age < -0.9 || s.instant) return;
    const at = (a) => { const k = 1 - Math.pow(1 - clamp((a + 0.9) / 0.9), 2.2); return [X + (s.sway * (1 - k) + Math.sin(a * 40) * 0.0008) * W, lerp(horizon, Y, k)]; };
    for (let i = 0; i < 12; i++) {
      const p = at(age - i * 0.018), q = at(age - (i + 1) * 0.018);
      ctx.strokeStyle = `rgba(255,${230 - i * 9},${190 - i * 13},${(1 - i / 12) * 0.9})`;
      ctx.lineWidth = 3.2 * (1 - i / 14);
      ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke();
    }
    return;
  }
  if (age > life) return;
  const left = 1 - age / life;
  const halo = (r, col, a) => {
    if (a < 0.01) return;
    const g = ctx.createRadialGradient(X, Y, 0, X, Y, r);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.35, `rgba(${col},${a * 0.3})`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.fillRect(X - r, Y - r, r * 2, r * 2);
  };
  halo(R * 2.3, s.pal[0], 0.42 * Math.exp(-age * 2.6)); // lit smoke
  halo(R * 0.8, '255,250,235', Math.exp(-age * 11));    // the bang

  const px = Math.max(1.5, Math.min(W, H) / 420);
  const pos = (p, a) => {
    const e = (1 - Math.exp(-drag * a)) * 1.04;
    return [X + p[0] * R * e, Y + p[1] * R * e + fall * H * a * a * (0.7 + p[3] * 0.3)];
  };
  s.groups.forEach((group, gi) => {
    const hot = Math.exp(-age * 9);
    const rgb = s.pal[gi].split(',').map((c) => Math.round(lerp(+c, 255, hot)));
    const alive = group.filter((p) => age < life * p[2]
      && !(s.kind === 'crackle' && left < 0.62 && Math.sin(t * 47 + p[3] * 90) < 0.15)
      && !(left < 0.3 && Math.sin(t * 31 + p[3] * 60) < -0.2));
    for (let i = trail - 1; i >= 0; i--) {
      const a0 = age - i * step, a1 = a0 - step;
      if (a0 <= 0) continue;
      const fade = 1 - i / trail;
      ctx.strokeStyle = `rgba(${rgb},${Math.pow(left, 0.75) * fade * fade * 0.95})`;
      ctx.lineWidth = px * (0.7 + fade * 0.9);
      ctx.beginPath();
      for (const p of alive) { const A = pos(p, a0), B = pos(p, Math.max(0, a1)); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); }
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(${rgb.map((c) => Math.round(lerp(c, 255, 0.55)))},${Math.pow(left, 0.5)})`;
    ctx.beginPath();
    const d = s.kind === 'crackle' && left < 0.62 ? px * 1.7 : px * 1.25;
    for (const p of alive) { const A = pos(p, age); ctx.moveTo(A[0] + d, A[1]); ctx.arc(A[0], A[1], d, 0, TAU); }
    ctx.fill();
  });
}

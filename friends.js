/* friends.js — three anime friends, drawn in centimetres.
   x = 0 is each person's middle, y = 0 is the floor, up is negative. */
'use strict';
const INK = '#141329';
const FRIENDS = {
  left:   { x: -50, h: 173, fw: 12.4, big: 1, sh: 27, waist: 32, hem: 30, skin: '#f6c39c', skinD: '#d18f72', hair: '#4a2d27', hairL: '#8a5640', eye: ['#5a2f16', '#e08a3c'], top: '#ef7d3c', topD: '#b34a2c', ph: 0.4 },
  middle: { x: 0,   h: 176, fw: 10.6, big: 0, neck: 7.4, fringe: -9, sh: 27, waist: 17.5, hem: 18, skin: '#f8cda9', skinD: '#d2967c', hair: '#1d2347', hairL: '#6f8ad6', eye: ['#152a63', '#5aa8f5'], top: '#3a4a93', topD: '#232c62', ph: 1.7 },
  right:  { x: 47,  h: 165, fw: 9.9, big: 0, sh: 17, waist: 14.5, hem: 15.5, skin: '#fbd6b6', skinD: '#d99f86', hair: '#a3262f', hairL: '#e8646a', eye: ['#17513f', '#63d79a'], top: '#3fb6a4', topD: '#22756f', ph: 3.1 },
};

function drawFriends(ctx, t, light, joy) {
  // light: {rgb:'r,g,b', a:0..1} from the fireworks behind them
  const shape = (build, fill, o = {}) => {
    const p = new Path2D(); build(p);
    ctx.fillStyle = fill; ctx.fill(p);
    ctx.save(); ctx.clip(p);
    if (o.in) o.in();
    if (o.rim !== 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(${light.rgb},${(0.1 + light.a * 0.42) * (o.rim || 1)})`;
      ctx.lineWidth = 2.2; ctx.stroke(p);
    }
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = o.line || 0.7; ctx.lineJoin = 'round'; ctx.stroke(p);
  };
  const line = (pts, w, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    if (pts.length === 6) ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    else for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.stroke();
  };
  const oval = (x, y, rx, ry, col, rot = 0) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill(); };
  const limb = (pts, w, col, dark) => { // outlined sleeve
    line(pts, w + 1.4, INK); line(pts, w, col);
    ctx.save(); ctx.translate(w * 0.2, w * 0.14); line(pts, w * 0.45, dark); ctx.restore();
    line(pts.map((v, i) => (i % 2 ? v - w * 0.16 : v - w * 0.2)), w * 0.16, `rgba(${light.rgb},${0.08 + light.a * 0.3})`);
  };

  function hand(c, x, y, rot, pose) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    const f = (pts, w = 2.3) => { line(pts, w + 1, INK); line(pts, w, c.skin); };
    if (pose === 'v') { f([-1.2, -2, -3.4, -10]); f([1.4, -2, 3, -10.3]); }
    if (pose === 'drape') { for (let i = -1; i < 3; i++) f([i * 2.1 - 1, 0, i * 2.2 - 1, 5.6 - Math.abs(i - 0.5) * 0.7]); }
    shape((p) => p.ellipse(0, 0, 4.2, 4.3, 0, 0, TAU), c.skin, { rim: 0.6 });
    if (pose !== 'drape') { f([-2.4, 0.6, 1.4, 1.2], 2); line([-0.8, -1.8, 1.8, -1.6], 0.5, c.skinD); line([-0.6, 2.8, 2, 2.7], 0.5, c.skinD); }
    ctx.restore();
  }

  function body(c) {
    const sy = -c.h + 32.5, hy = -c.h + (c.big ? 95 : 92);
    // trousers
    shape((p) => { p.rect(-c.hem * 0.95, hy - 3, c.hem * 1.9, 90); }, '#262a45', { in: () => { ctx.fillStyle = '#171a30'; ctx.fillRect(-1.2, hy + 8, 2.4, 90); ctx.fillRect(c.hem * 0.45, hy, 30, 90); } });
    // neck
    shape((p) => { const n = c.neck || 5 + c.big * 2; p.moveTo(-n, sy - 11); p.lineTo(n, sy - 11); p.quadraticCurveTo(n, sy - 3, n * 1.5, sy + 1); p.lineTo(n, sy + 6); p.lineTo(-n, sy + 6); p.lineTo(-n * 1.5, sy + 1); p.quadraticCurveTo(-n, sy - 3, -n, sy - 11); }, c.skin,
      { rim: 0.3, in: () => { ctx.fillStyle = c.skinD; ctx.fillRect(-12, sy - 12, 24, 9); } });
    // torso
    shape((p) => {
      p.moveTo(-6.5 - c.big * 1.5, sy - 3);
      p.quadraticCurveTo(-c.sh * 0.75, sy - 1, -c.sh, sy + 7);
      p.bezierCurveTo(-c.sh - 1, sy + 20, -c.waist - c.big * 3, sy + 30, -c.waist - c.big, hy - 16);
      p.quadraticCurveTo(-c.waist, hy - 4, -c.hem, hy);
      p.quadraticCurveTo(0, hy + 2.5 + c.big * 2, c.hem, hy);
      p.quadraticCurveTo(c.waist, hy - 4, c.waist + c.big, hy - 16);
      p.bezierCurveTo(c.waist + c.big * 3, sy + 30, c.sh + 1, sy + 20, c.sh, sy + 7);
      p.quadraticCurveTo(c.sh * 0.75, sy - 1, 6.5 + c.big * 1.5, sy - 3);
      p.quadraticCurveTo(0, sy + 5, -6.5 - c.big * 1.5, sy - 3);
    }, c.top, { in: () => {
      ctx.fillStyle = c.topD; // cel shadow on one side + under the chin
      ctx.beginPath(); ctx.moveTo(c.sh * 0.62, sy - 5); ctx.quadraticCurveTo(c.waist * 0.35 + c.big * 8, sy + 28, c.waist * 0.5, hy + 5); ctx.lineTo(60, hy + 5); ctx.lineTo(60, sy - 5); ctx.fill();
      ctx.beginPath(); ctx.ellipse(1, sy - 2, 13 + c.big * 3, 6.5, 0, 0, TAU); ctx.fill();
      c.wear(sy, hy);
    } });
  }

  // faces ------------------------------------------------------------
  function eye(c, x, y, side, open, look) {
    if (open < 0.18) { line([x - 3.2, y + 0.8, x, y - 1.9, x + 3.2, y + 0.8], 0.95, INK); return; }
    const h = 3.5 * open;
    ctx.save();
    const p = new Path2D(); p.ellipse(x, y, 3.05, h, 0, 0, TAU);
    ctx.fillStyle = '#fffdfa'; ctx.fill(p); ctx.clip(p);
    const ix = x + look[0], iy = y + look[1];
    const g = ctx.createLinearGradient(0, iy - 3.3, 0, iy + 3.3);
    g.addColorStop(0, c.eye[0]); g.addColorStop(0.45, c.eye[0]); g.addColorStop(1, c.eye[1]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(ix, iy, 2.35, 3.2, 0, 0, TAU); ctx.fill();
    oval(ix, iy + 0.1, 1.05, 1.5, '#0a0a1c');
    oval(ix, iy + 2, 1.4, 0.75, `rgba(${light.rgb},${0.35 + light.a * 0.6})`);
    oval(ix - 0.95, iy - 1.35, 0.95, 1.1, '#fff');
    oval(ix + 1, iy + 1, 0.45, 0.5, '#fff');
    ctx.fillStyle = 'rgba(30,24,60,0.28)'; ctx.fillRect(x - 4, y - h, 8, 1.3);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(x, y, 3.2, h, 0, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
    line([x + side * 3, y - h * 0.4, x + side * 4, y - h * 0.62], 0.85, INK);
    ctx.strokeStyle = 'rgba(80,40,40,0.55)'; ctx.lineWidth = 0.4;
    ctx.beginPath(); ctx.ellipse(x, y, 2.8, h, 0, 0.7, Math.PI - 0.7); ctx.stroke();
  }

  const inHead = (c, fn) => { ctx.save(); ctx.translate(0, -c.h + 14.5); ctx.rotate(Math.sin(t * 1.5 + c.ph) * 0.028 + c.tilt); fn(); ctx.restore(); };

  function head(c) {
    const f = c.fw, ch = 13.2 + c.big * 0.2, k = c.big;
    ctx.save();
    ctx.translate(0, -c.h + 14.5);
    ctx.rotate(Math.sin(t * 1.5 + c.ph) * 0.028 + c.tilt);
    c.back(f);
    for (const s of [-1, 1]) shape((p) => p.ellipse(s * f, 2.6, 2.2, 3.2, 0, 0, TAU), c.skin, { rim: 0.8, in: () => oval(s * f, 3, 1, 1.8, c.skinD) });
    shape((p) => {
      p.moveTo(-f, -6);
      p.bezierCurveTo(-f * 1.03, 2, -f * (0.97 + k * 0.07), 6 + k, -f * (0.62 + k * 0.18), 9.4 + k * 0.6);
      p.quadraticCurveTo(-f * 0.3, ch, 0, ch);
      p.quadraticCurveTo(f * 0.3, ch, f * (0.62 + k * 0.18), 9.4 + k * 0.6);
      p.bezierCurveTo(f * (0.97 + k * 0.07), 6 + k, f * 1.03, 2, f, -6);
      p.quadraticCurveTo(0, -20, -f, -6);
    }, c.skin, { rim: 0.12, in: () => {
      ctx.fillStyle = c.skinD; // fringe shadow + shaded cheek
      ctx.fillRect(-20, -20, 40, 20 + (c.fringe || -2.8));
      ctx.beginPath(); ctx.moveTo(f * 1.1, -4); ctx.quadraticCurveTo(f * 0.72, 7, f * 0.25, ch + 1); ctx.lineTo(20, 20); ctx.fill();
    } });
    if (k) line([-4.2, ch + 1.8, 0, ch + 3.1, 4.2, ch + 1.8], 0.55, c.skinD);
    const ex = f * 0.47;
    for (const s of [-1, 1]) {
      oval(s * f * 0.62, 6.5, 2.7 + k * 0.5, 1.4, 'rgba(255,96,96,0.38)');
      line([s * f * 0.62 - 0.9, 7, s * f * 0.62 - 0.2, 5.9], 0.35, 'rgba(210,70,70,0.6)');
      line([s * f * 0.62 + 0.5, 7, s * f * 0.62 + 1.2, 5.9], 0.35, 'rgba(210,70,70,0.6)');
    }
    const blinkAt = (t + c.ph * 1.3) % 3.7;
    const blink = blinkAt < 0.16 ? Math.abs(blinkAt - 0.08) / 0.08 : 1;
    const laugh = c.laugh(t);
    const open = laugh ? 0 : blink * (1 + joy * 0.05);
    const look = [Math.sin(t * 0.7 + c.ph) * 0.45, -0.35 + Math.sin(t * 0.9 + c.ph) * 0.25];
    for (const s of [-1, 1]) {
      eye(c, s * ex, 2, s, open, look);
      line([s * (ex - 2.6), -3.7 - joy * 0.5, s * ex, -4.9 - joy * 0.6, s * (ex + 3), -3.6 - joy * 0.3], 0.95, c.hair);
    }
    line([0.3, 5.4, 0.9, 6.3, 0, 6.6], 0.5, '#a8604f');
    // mouth: wide laugh
    const m = 0.55 + joy * 0.45 + Math.sin(t * 7 + c.ph) * 0.07, mw = 3.7 + k * 0.7;
    shape((p) => { p.moveTo(-mw, 7.9); p.quadraticCurveTo(0, 8.9, mw, 7.9); p.bezierCurveTo(mw * 0.8, 8 + 4.8 * m, -mw * 0.8, 8 + 4.8 * m, -mw, 7.9); }, '#7c2032',
      { rim: 0, line: 0.6, in: () => { ctx.fillStyle = '#fffaf5'; ctx.fillRect(-6, 7, 12, 2.3); oval(0, 8.6 + 3.7 * m, 2.5, 1.5, '#ff8a8a'); } });
    c.front(f);
    ctx.restore();
  }

  // hair locks: [tip x, tip y, valley x, valley y ...] around the forehead
  const locks = (c, start, outer, tips) => {
    const sway = Math.sin(t * 2.1 + c.ph) * 0.45;
    shape((p) => {
      p.moveTo(start[0], start[1]);
      for (const o of outer) o.length === 6 ? p.bezierCurveTo(...o) : p.quadraticCurveTo(...o);
      for (let i = 0; i < tips.length; i += 4) {
        const [tx, ty, vx, vy] = tips.slice(i, i + 4);
        p.quadraticCurveTo(tx + 1.6, ty - 3.2, tx + sway, ty);
        p.quadraticCurveTo(tx - 1.2, ty - 3.8, vx, vy);
      }
      p.closePath();
    }, c.hair, { rim: 0.3, line: 0.5, in: () => {
      ctx.strokeStyle = c.hairL; ctx.lineWidth = 1.7; ctx.setLineDash([3.2, 1.3, 1.6, 1.1]);
      ctx.beginPath(); ctx.ellipse(-0.5, 0, c.fw * 0.82, 10.4, 0, Math.PI * 1.14, Math.PI * 1.8); ctx.stroke(); ctx.setLineDash([]);
      for (let i = -3; i < 4; i++) line([i * 2.1, -14, i * 2.9, -9, i * 3.2, -5], 0.35, 'rgba(12,10,30,0.5)');
    } });
  };

  const L = { ...FRIENDS.left, tilt: 0.05, laugh: (T) => (T % 5) > 3.1 || (T > 6 && T < 7.6),
    wear(sy, hy) { // tee, belly folds, round print
      line([-24, hy - 20, -12, hy - 13, 2, hy - 16], 0.8, this.topD); line([-20, hy - 9, 0, hy - 3, 18, hy - 9], 0.9, this.topD);
      line([-24, sy + 18, -17, sy + 23, -9, sy + 23], 0.8, this.topD);
      oval(-3, sy + 26, 10, 10, '#ffe2a6'); oval(-3, sy + 26, 8.2, 8.2, '#d6452f');
      for (let i = 0; i < 8; i++) line([-3 + Math.cos(i * TAU / 8) * 2, sy + 26 + Math.sin(i * TAU / 8) * 2, -3 + Math.cos(i * TAU / 8) * 6.4, sy + 26 + Math.sin(i * TAU / 8) * 6.4], 1.2, '#ffe2a6');
      line([-9, sy - 2, 0, sy + 6.5, 9, sy - 2], 2, '#ffd9a0');
    },
    back() {},
    front(f) {
      locks(this, [-f - 0.9, 2], [[-f - 2.6, -15, -4, -17.6, 1, -17.2], [f + 2.6, -16, f + 1, 2]],
        [f - 0.9, -2, 7.4, -7, 5.5, -3.6, 3, -7.8, 0.8, -3.4, -2, -8, -4.6, -3.4, -7, -7, -f + 0.8, -2, -f - 0.9, 2]);
      // party hat
      ctx.save(); ctx.translate(3.5, -15.5); ctx.rotate(0.22);
      shape((p) => { p.moveTo(-6, 1); p.lineTo(0, -15); p.lineTo(6, 1); p.quadraticCurveTo(0, 3.4, -6, 1); }, '#ff5c93', { in: () => { for (let i = 0; i < 4; i++) line([-8, -1 - i * 4.4, 8, -4.5 - i * 4.4], 1.5, '#ffe37a'); } });
      oval(0, -15.5, 2.5, 2.5, INK); oval(0, -15.5, 1.9, 1.9, '#fff3b8'); ctx.restore();
    } };
  const M = { ...FRIENDS.middle, tilt: 0, laugh: (T) => T > 10.4 && T < 11.6,
    wear(sy, hy) { // open varsity jacket over a fitted tee
      ctx.fillStyle = '#eef0fa'; ctx.beginPath(); ctx.moveTo(-11, sy - 4); ctx.quadraticCurveTo(-15, sy + 18, -9.5, hy + 4); ctx.lineTo(9.5, hy + 4); ctx.quadraticCurveTo(15, sy + 18, 11, sy - 4); ctx.fill();
      ctx.fillStyle = '#aab2d6';
      ctx.beginPath(); ctx.ellipse(0, sy - 1, 11, 6.5, 0, 0, TAU); ctx.fill();
      for (const s of [-1, 1]) { // chest and stomach shadows
        ctx.beginPath(); ctx.moveTo(s * 0.7, sy + 19); ctx.quadraticCurveTo(s * 7.5, sy + 29, s * 14, sy + 15); ctx.quadraticCurveTo(s * 8, sy + 22, s * 0.7, sy + 19); ctx.fill();
        ctx.beginPath(); ctx.moveTo(s * 13.6, sy + 18); ctx.quadraticCurveTo(s * 8.2, sy + 30, s * 8.4, hy + 4); ctx.lineTo(s * 9.6, hy + 4); ctx.quadraticCurveTo(s * 13.4, sy + 34, s * 13.6, sy + 18); ctx.fill();
        line([s * 0.8, sy + 19.6, s * 7, sy + 24.2, s * 12.6, sy + 18.5], 1.15, '#6d76a6');
        line([s * 1.4, sy + 32, s * 4, sy + 33.2, s * 6.5, sy + 31.4], 0.95, '#8c95c2');
        line([s * 1.4, sy + 41, s * 4, sy + 42, s * 6, sy + 40.4], 0.95, '#8c95c2');
      }
      line([0, sy + 8, 0.4, sy + 14, 0, sy + 20], 1.1, '#8c95c2'); line([0, sy + 25, 0.3, sy + 36, 0, sy + 48], 0.95, '#8c95c2');
      for (const s of [-1, 1]) {
        line([s * 11, sy - 4, s * 15.4, sy + 18, s * 9.8, hy + 4], 2.4, '#f2c14e');
        line([s * 12.3, sy - 4, s * 16.7, sy + 18, s * 11.1, hy + 4], 0.5, INK);
        line([s * 25, sy + 13, s * 21, sy + 19, s * 22, sy + 26], 0.8, this.topD);
      }
      oval(-20, sy + 13, 2.9, 2.9, '#f2c14e'); oval(-20, sy + 13, 1.7, 1.7, this.top);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(-30, hy - 3.5, 19, 1.4); ctx.fillRect(11, hy - 3.5, 22, 1.4);
    },
    back(f) { // short, tidy sides
      shape((p) => { p.moveTo(-f - 0.6, 3.5); p.bezierCurveTo(-f - 3.4, -4, -f - 3, -20, -1, -20); p.bezierCurveTo(f + 3, -20, f + 3.4, -4, f + 0.6, 3.5); p.closePath(); }, this.hair, { rim: 1.2 });
    },
    front(f) { // centre part, both sides curling in like commas
      const w = Math.sin(t * 2.1 + this.ph) * 0.35;
      for (const s of [-1, 1]) {
        const X = (v) => s * v;
        shape((p) => {
          p.moveTo(X(-0.2), -18.4);
          p.bezierCurveTo(X(4), -24.2, X(f + 4), -20, X(f + 2.6), -8);
          p.quadraticCurveTo(X(f + 2), -1.5, X(f - 0.2), 2.4);
          p.quadraticCurveTo(X(f - 0.2), -0.6, X(f - 1), -2);
          p.bezierCurveTo(X(f - 2.4), 0.6, X(5), 0.6, X(3 + w * s), -2.9); // comma tip
          p.bezierCurveTo(X(5.4), -2.2, X(7.4), -4.6, X(6.7), -7.6);
          p.bezierCurveTo(X(5.8), -11, X(2.4), -11.4, X(0.1), -15);
          p.closePath();
        }, this.hair, { rim: 0.3, line: 0.5, in: () => {
          line([X(2.4), -18.6, X(9.4), -19, X(10.6), -9], 1.3, this.hairL);
          line([X(8.6), -8.6, X(9.2), -3.4, X(5.4), -2], 0.8, this.hairL);
          for (const d of [0, 1.5, 3]) line([X(0.8 + d * 0.5), -16.4 - d * 0.7, X(8 + d), -15.5 - d, X(7.8 + d), -4], 0.4, 'rgba(8,8,24,0.75)');
        } });
      }
    } };
  const R = { ...FRIENDS.right, tilt: -0.05, laugh: (T) => T > 3.4 && T < 4.6,
    wear(sy, hy) { // hoodie: strings, pocket, cuffs
      ctx.fillStyle = this.topD; ctx.beginPath(); ctx.ellipse(0, sy + 1, 11.5, 6.5, 0, 0, TAU); ctx.fill();
      line([-10, sy, 0, sy + 9, 10, sy], 2.4, '#62d6c2');
      for (const s of [-1, 1]) { line([s * 3, sy + 6, s * 3.6, sy + 17 + Math.sin(t * 2 + s) * 0.5], 0.95, '#fff'); oval(s * 3.6, sy + 17.5, 0.9, 1.3, '#fff'); }
      ctx.strokeStyle = this.topD; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-7, hy - 19); ctx.lineTo(7, hy - 19); ctx.lineTo(11, hy - 6); ctx.lineTo(-11, hy - 6); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = this.topD; ctx.fillRect(-30, hy - 3, 60, 5);
      line([-12, sy + 20, -8, sy + 25, -4, sy + 25], 0.7, this.topD);
    },
    behind(f) { // straight hair, cut at the jaw
      const w = Math.sin(t * 1.8) * 0.6;
      shape((p) => {
        p.moveTo(0, -18); p.bezierCurveTo(-f - 4, -18, -f - 4, -4, -f - 3, 4);
        p.lineTo(-f - 3.6 + w, 11); p.lineTo(-f - 0.6, 9.4); p.lineTo(-f + 1.4 + w, 12.4); p.lineTo(0, 10); p.lineTo(f - 1.4 + w, 12.4); p.lineTo(f + 0.6, 9.4); p.lineTo(f + 3.6 + w, 11);
        p.lineTo(f + 3, 4); p.bezierCurveTo(f + 4, -4, f + 4, -18, 0, -18);
      }, '#7a1a26', { rim: 1.2 });
    },
    back() {},
    front(f) {
      const w = Math.sin(t * 1.8 + 0.6) * 0.45;
      const strands = (list) => () => list.forEach((q, i) => line(q, i % 3 ? 0.4 : 0.9, i % 3 ? 'rgba(60,6,20,0.6)' : this.hairL));
      // open side: hair tucked along the cheek
      shape((p) => {
        p.moveTo(2.2, -17.8); p.bezierCurveTo(f + 3.6, -18.4, f + 3.6, -6, f + 2.6, 2);
        p.lineTo(f + 2.8 + w, 9); p.lineTo(f + 0.8, 6.4); p.lineTo(f - 0.4 + w, 7.8);
        p.bezierCurveTo(f - 0.4, 4, f - 0.6, 0, 7.4, -3.4); p.lineTo(6.9 + w, -1.2); p.quadraticCurveTo(5.6, -7, 2.2, -11); p.closePath();
      }, this.hair, { rim: 0.4, line: 0.5, in: strands([[4, -16, 10, -13, 10.8, 1], [3.4, -13.6, 9, -9, 10, 4], [5, -17, 12.4, -12, 12.4, 6]]) });
      // long fringe falling straight over the other eye
      shape((p) => {
        p.moveTo(3, -17.6); p.bezierCurveTo(-3, -19.4, -f - 4, -18, -f - 2.8, 2);
        p.lineTo(-f - 3 + w, 9.4); p.lineTo(-f - 0.8, 6.8); p.lineTo(-f + 0.8 + w, 8.8); p.lineTo(-f + 1.8, 5.6);
        p.lineTo(-6.2 + w, 7); p.lineTo(-5.2, 4.6); p.lineTo(-3.2 + w, 5.6); p.lineTo(-2.4, 1.6); p.lineTo(-0.8 + w, 1.8);
        p.bezierCurveTo(0.2, -3, 2, -8, 3.4, -11.6); p.closePath();
      }, this.hair, { rim: 0.4, line: 0.5, in: strands([[1.6, -16, -5.6, -12, -6.2, 6], [2, -13.6, -2.4, -8, -2.8, 4], [0.6, -16.8, -9, -13, -9, 9], [0, -17, -11, -14, -11.4, 8], [2.4, -12.6, -0.4, -6, -1.2, 2], [1, -15.2, -7.4, -11, -7.6, 8]]) });
    } };

  const hop = (c, amp) => -joy * Math.abs(Math.sin(t * 4.6 + c.ph)) * amp + Math.sin(t * 2 + c.ph) * 0.35;
  const at = (c, y, fn) => { ctx.save(); ctx.translate(c.x, y); fn(); ctx.restore(); };
  const yL = hop(L, 1.6), yM = hop(M, 2.2), yR = hop(R, 3.4);

  // middle: arms around both friends
  at(M, yM, () => {
    limb([-23, -135, -38, -140, -56, -137], 14.5, M.top, M.topD);
    limb([23, -135, 36, -138, 50, -130], 14.5, M.top, M.topD);
    body(M); head(M);
  });
  // left: big, cheering with a V sign and a drink
  at(L, yL, () => {
    const w = Math.sin(t * 3.4) * 2 * (0.4 + joy);
    limb([-25, -129, -41, -124, -38 + w * 0.6, -146], 13, L.skin, L.skinD);
    body(L);
    limb([-23, -131, -31, -128, -34, -125], 17, L.top, L.topD);
    hand(L, -37 + w, -152, -0.12 + w * 0.03, 'v');
    limb([25, -126, 33, -104, 19, -99], 12.5, L.skin, L.skinD);
    limb([24, -131, 29, -122, 30, -116], 16.5, L.top, L.topD);
    shape((p) => { p.moveTo(9, -113); p.lineTo(20, -113); p.lineTo(18.6, -95); p.lineTo(10.4, -95); p.closePath(); }, '#ff9fb8', { in: () => { ctx.fillStyle = '#fff2f4'; ctx.fillRect(8, -113, 14, 4); ctx.fillStyle = '#d8607f'; ctx.fillRect(16.5, -109, 5, 20); } });
    line([15, -113, 17.5, -121], 1.2, '#fff');
    hand(L, 17, -101, 1.4, 'hold');
    head(L);
  });
  // right: small, waving a sparkler
  let tip;
  at(R, yR, () => {
    const w = Math.sin(t * 3 + 1) * 3;
    limb([-14, -123, -20, -108, -9, -88], 8.6, R.top, R.topD);
    inHead(R, () => R.behind(R.fw));
    body(R);
    line([28 + w, -134, 31 + w * 1.5, -152], 0.9, '#c9ccd8');
    limb([14, -124, 28, -112, 27 + w * 0.8, -129], 8.6, R.top, R.topD);
    hand(R, 28 + w, -135, 0.1, 'hold');
    head(R);
    tip = [R.x + 31 + w * 1.5, yR - 153];
  });
  // middle's hands resting on their shoulders
  hand(M, L.x - 17, -137.5 + yL, 0.25, 'drape');
  hand(M, R.x + 13.5, -130 + yR, -0.3, 'drape');

  // sparkler
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], 20);
  g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(0.18, 'rgba(255,190,90,0.6)'); g.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g; ctx.fillRect(tip[0] - 20, tip[1] - 20, 40, 40);
  const r = rng(Math.floor(t * 24) + 5);
  for (let i = 0; i < 34; i++) {
    const a = r() * TAU, d = 3 + r() * 10, e = d + 1.5 + r() * 3;
    line([tip[0] + Math.cos(a) * d, tip[1] + Math.sin(a) * d, tip[0] + Math.cos(a) * e, tip[1] + Math.sin(a) * e], 0.55, r() < 0.4 ? '#fff' : '#ffcf70');
  }
  ctx.globalCompositeOperation = 'source-over';
}

'use strict';
/* Matěj a jeho stín – postavy pro short „Stín, který mě předběhl“. */
const E = require('./engine');
const { rgba, lighten, darken, lg, rg, rr, fillRR, circle, fillCircle, ellipse, softEllipse, glow, limb, line, clamp, lerp, seg, bump, E: ease } = E;

const SKIN = '#f2bf9b', SKIN_D = '#d1977a', HAIR = '#5a3222', HAIR_L = '#8a5235', COAT = '#ffcf3f', COAT_L = '#ffe57a', COAT_D = '#e59a1f', JEANS = '#2b4b7c', JEANS_D = '#1b3157', PACK = '#e0473f', PACK_D = '#a82a35', BOOT = '#e64b3c';

function blinkVal(t, seed = 0, period = 2.8) { const u = ((t / period + seed) % 1 + 1) % 1; return u > 0.955 ? Math.sin(((u - 0.955) / 0.045) * Math.PI) : 0; }

function drawFaceFront(ctx, cx, cy, r, o = {}) {
  const { lookX = 0, lookY = 0, blink = 0, eyesOpen = 1, mouth = 0, smile = 0.2, brow = 0, hairSway = 0, tear = 0, rim = '#ffd580' } = o;
  ctx.save(); ctx.translate(cx, cy);
  // uši
  fillCircle(ctx, -r * 0.93, r * 0.08, r * 0.17, SKIN_D); fillCircle(ctx, r * 0.93, r * 0.08, r * 0.17, SKIN_D);
  // krk
  fillRR(ctx, -r * 0.3, r * 0.72, r * 0.6, r * 0.55, r * 0.16, SKIN_D);
  // tvář – baculatější dětská
  ctx.beginPath();
  ctx.moveTo(-r * 0.9, -r * 0.2);
  ctx.bezierCurveTo(-r * 1.02, r * 0.3, -r * 0.7, r * 0.84, -r * 0.3, r * 0.96);
  ctx.quadraticCurveTo(0, r * 1.06, r * 0.3, r * 0.96);
  ctx.bezierCurveTo(r * 0.7, r * 0.84, r * 1.02, r * 0.3, r * 0.9, -r * 0.2);
  ctx.bezierCurveTo(r * 0.84, -r * 0.86, r * 0.42, -r * 1.02, 0, -r * 1.02);
  ctx.bezierCurveTo(-r * 0.42, -r * 1.02, -r * 0.84, -r * 0.86, -r * 0.9, -r * 0.2);
  ctx.closePath();
  const g = ctx.createLinearGradient(-r * 0.7, -r * 0.6, r * 0.6, r * 0.95);
  g.addColorStop(0, '#ffd9b8'); g.addColorStop(0.5, SKIN); g.addColorStop(1, '#d19376');
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(70,35,30,0.2)'; ctx.beginPath(); ctx.ellipse(0, -r * 0.74, r * 0.95, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  softEllipse(ctx, r * 0.7, r * 0.1, r * 0.62, r * 0.96, rim, 0.22, 'screen');
  softEllipse(ctx, -r * 0.56, r * 0.38, r * 0.3, r * 0.2, '#ff7a6a', 0.3); softEllipse(ctx, r * 0.56, r * 0.38, r * 0.3, r * 0.2, '#ff7a6a', 0.3);
  ctx.restore();
  // pihy
  for (const [fx, fy] of [[-0.44, 0.24], [-0.56, 0.18], [-0.36, 0.17], [0.44, 0.24], [0.56, 0.18], [0.36, 0.17]]) fillCircle(ctx, fx * r, fy * r, r * 0.018, 'rgba(150,85,55,0.55)');
  // oči – velké, výrazné
  const eyeY = -r * 0.02, eyeX = r * 0.37, eyeW = r * 0.235, eyeH = r * 0.225;
  for (const side of [-1, 1]) {
    const ex = side * eyeX, open = clamp(eyesOpen) * (1 - blink * 0.95);
    ctx.save();
    if (open > 0.04) {
      ctx.beginPath(); ctx.ellipse(ex, eyeY, eyeW, eyeH * open, 0, 0, Math.PI * 2); ctx.fillStyle = '#fffaf2'; ctx.fill();
      ctx.save(); ctx.clip();
      const ix = ex + lookX * r * 0.09, iy = eyeY + lookY * r * 0.075;
      const ig = ctx.createRadialGradient(ix - r * 0.03, iy - r * 0.03, r * 0.01, ix, iy, r * 0.13);
      ig.addColorStop(0, '#8ccf8f'); ig.addColorStop(0.5, '#3c8a62'); ig.addColorStop(1, '#123c34');
      fillCircle(ctx, ix, iy, r * 0.125, ig); fillCircle(ctx, ix, iy, r * 0.064, '#081414');
      fillCircle(ctx, ix - r * 0.045, iy - r * 0.045, r * 0.034, 'rgba(255,255,255,0.96)');
      fillCircle(ctx, ix + r * 0.04, iy + r * 0.04, r * 0.016, 'rgba(200,255,220,0.8)');
      ctx.fillStyle = 'rgba(25,12,20,0.24)'; ctx.fillRect(ex - eyeW, eyeY - eyeH, eyeW * 2, eyeH * 0.38);
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(ex, eyeY, eyeW, eyeH * open + 0.5, 0, Math.PI * 1.02, Math.PI * 2.02);
      ctx.strokeStyle = '#2a1612'; ctx.lineWidth = Math.max(1.8, r * 0.038); ctx.lineCap = 'round'; ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(ex - eyeW, eyeY); ctx.quadraticCurveTo(ex, eyeY + r * 0.06, ex + eyeW, eyeY);
      ctx.strokeStyle = '#2a1612'; ctx.lineWidth = Math.max(2, r * 0.042); ctx.lineCap = 'round'; ctx.stroke();
    }
    // obočí
    const by = eyeY - r * 0.33 + brow * r * 0.05;
    ctx.beginPath(); ctx.moveTo(ex - side * r * 0.19, by + (side === 1 ? brow * r * 0.06 : 0)); ctx.quadraticCurveTo(ex, by - r * 0.08, ex + side * r * 0.19, by + (side === -1 ? -brow * r * 0.04 : 0));
    ctx.strokeStyle = HAIR; ctx.lineWidth = r * 0.075; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
  }
  // nos
  ctx.beginPath(); ctx.moveTo(r * 0.01, r * 0.14); ctx.quadraticCurveTo(r * 0.08, r * 0.27, -r * 0.02, r * 0.31);
  ctx.strokeStyle = 'rgba(130,65,55,0.6)'; ctx.lineWidth = Math.max(1.5, r * 0.03); ctx.lineCap = 'round'; ctx.stroke();
  // pusa
  if (mouth > 0.06) {
    const mw = r * (0.17 + mouth * 0.05), mh = r * 0.11 * mouth + r * 0.03;
    ctx.beginPath(); ctx.ellipse(0, r * 0.56 + mh * 0.2, mw, mh, 0, 0, Math.PI * 2); ctx.fillStyle = '#42161f'; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#fff5e8'; ctx.fillRect(-mw, r * 0.56 - mh, mw * 2, mh * 0.5); ctx.fillStyle = '#c25563'; ctx.beginPath(); ctx.ellipse(0, r * 0.64 + mh * 0.7, mw * 0.6, mh * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, r * 0.56 + mh * 0.2, mw, mh, 0, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(80,25,32,0.9)'; ctx.lineWidth = Math.max(1.5, r * 0.03); ctx.stroke();
  } else {
    const sm = smile * r * 0.13;
    ctx.beginPath(); ctx.moveTo(-r * 0.19, r * 0.55); ctx.quadraticCurveTo(0, r * 0.55 + sm, r * 0.19, r * 0.55);
    ctx.strokeStyle = '#6a2a30'; ctx.lineWidth = Math.max(2, r * 0.045); ctx.lineCap = 'round'; ctx.stroke();
  }
  if (tear > 0.03) {
    ctx.save(); ctx.globalAlpha *= clamp(tear);
    const ty = r * 0.28 + tear * r * 0.28;
    ctx.beginPath(); ctx.moveTo(-r * 0.37, ty - r * 0.1); ctx.quadraticCurveTo(-r * 0.43, ty + r * 0.06, -r * 0.37, ty + r * 0.1); ctx.quadraticCurveTo(-r * 0.31, ty + r * 0.06, -r * 0.37, ty - r * 0.1);
    ctx.fillStyle = 'rgba(150,225,255,0.9)'; ctx.fill();
    fillCircle(ctx, -r * 0.385, ty, r * 0.022, 'rgba(255,255,255,0.9)'); ctx.restore();
  }
  // rozcuchané hnědé vlasy
  ctx.save(); ctx.translate(0, -r * 0.06); ctx.rotate(hairSway);
  ctx.beginPath();
  ctx.moveTo(-r * 0.98, -r * 0.12);
  ctx.bezierCurveTo(-r * 1.12, -r * 0.7, -r * 0.76, -r * 1.12, -r * 0.4, -r * 1.1);
  ctx.lineTo(-r * 0.48, -r * 1.32); ctx.lineTo(-r * 0.2, -r * 1.14);
  ctx.lineTo(-r * 0.06, -r * 1.38); ctx.lineTo(r * 0.12, -r * 1.14);
  ctx.lineTo(r * 0.38, -r * 1.32); ctx.lineTo(r * 0.42, -r * 1.06);
  ctx.bezierCurveTo(r * 0.82, -r * 1.06, r * 1.1, -r * 0.66, r * 0.98, -r * 0.12);
  ctx.lineTo(r * 0.9, -r * 0.46);
  ctx.quadraticCurveTo(r * 0.74, -r * 0.36, r * 0.62, -r * 0.58);
  ctx.quadraticCurveTo(r * 0.46, -r * 0.3, r * 0.28, -r * 0.56);
  ctx.quadraticCurveTo(r * 0.08, -r * 0.28, -r * 0.1, -r * 0.58);
  ctx.quadraticCurveTo(-r * 0.3, -r * 0.3, -r * 0.48, -r * 0.55);
  ctx.quadraticCurveTo(-r * 0.68, -r * 0.32, -r * 0.84, -r * 0.5);
  ctx.closePath();
  const hg = ctx.createLinearGradient(-r * 0.8, -r * 1.2, r * 0.6, r * 0.1);
  hg.addColorStop(0, HAIR_L); hg.addColorStop(0.45, HAIR); hg.addColorStop(1, '#321a12');
  ctx.fillStyle = hg; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.9); ctx.quadraticCurveTo(-r * 0.16, -r * 1.14, r * 0.3, -r * 0.98);
  ctx.strokeStyle = 'rgba(255,190,120,0.5)'; ctx.lineWidth = r * 0.06; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 0.9, -r * 0.3); ctx.quadraticCurveTo(-r * 0.98, -r * 0.76, -r * 0.56, -r * 1.02);
  ctx.strokeStyle = rgba(rim, 0.65); ctx.lineWidth = r * 0.05; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawFaceSide(ctx, cx, cy, r, o = {}) {
  const { lookX = 0, lookY = 0, blink = 0, eyesOpen = 1, mouth = 0, smile = 0.2, brow = 0, tear = 0, hairSway = 0, rim = '#ffd580' } = o;
  ctx.save(); ctx.translate(cx, cy);
  fillRR(ctx, -r * 0.38, r * 0.6, r * 0.55, r * 0.5, r * 0.14, SKIN_D);
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, -r * 0.55);
  ctx.bezierCurveTo(-r * 0.92, r * 0.0, -r * 0.64, r * 0.7, -r * 0.12, r * 0.87);
  ctx.quadraticCurveTo(r * 0.4, r * 0.99, r * 0.64, r * 0.72);
  ctx.quadraticCurveTo(r * 0.82, r * 0.58, r * 0.8, r * 0.42);
  ctx.quadraticCurveTo(r * 0.84, r * 0.3, r * 1.1, r * 0.22);
  ctx.quadraticCurveTo(r * 1.18, r * 0.12, r * 1.0, r * 0.05);
  ctx.quadraticCurveTo(r * 0.9, -r * 0.02, r * 0.93, -r * 0.18);
  ctx.quadraticCurveTo(r * 0.86, -r * 0.38, r * 0.74, -r * 0.5);
  ctx.bezierCurveTo(r * 0.6, -r * 0.92, r * 0.12, -r * 1.08, -r * 0.32, -r * 0.94);
  ctx.bezierCurveTo(-r * 0.68, -r * 0.82, -r * 0.78, -r * 0.2, -r * 0.62, -r * 0.55);
  ctx.closePath();
  const g = ctx.createLinearGradient(-r * 0.7, -r * 0.6, r * 0.8, r * 0.7);
  g.addColorStop(0, '#ffd9b8'); g.addColorStop(0.5, SKIN); g.addColorStop(1, '#d09376'); ctx.fillStyle = g; ctx.fill();
  fillCircle(ctx, -r * 0.24, r * 0.12, r * 0.16, SKIN_D); fillCircle(ctx, -r * 0.24, r * 0.12, r * 0.085, '#e8a98a');
  softEllipse(ctx, r * 0.34, r * 0.36, r * 0.25, r * 0.16, '#ff7a6a', 0.32);
  const ex = r * 0.5, ey = -r * 0.04, ew = r * 0.2, eh = r * 0.19, open = clamp(eyesOpen) * (1 - blink * 0.95);
  ctx.save();
  if (open > 0.04) {
    ctx.beginPath(); ctx.ellipse(ex, ey, ew, eh * open, -0.08, 0, Math.PI * 2); ctx.fillStyle = '#fffaf2'; ctx.fill();
    ctx.save(); ctx.clip();
    const ix = ex + lookX * r * 0.075 + r * 0.035, iy = ey + lookY * r * 0.06;
    fillCircle(ctx, ix, iy, r * 0.12, '#3c8a62'); fillCircle(ctx, ix, iy, r * 0.062, '#081414'); fillCircle(ctx, ix - r * 0.04, iy - r * 0.04, r * 0.032, '#fff');
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(ex, ey, ew, eh * open + 0.5, -0.08, Math.PI * 1.03, Math.PI * 2.0); ctx.strokeStyle = '#2a1612'; ctx.lineWidth = Math.max(1.8, r * 0.038); ctx.lineCap = 'round'; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(ex - ew, ey + r * 0.02); ctx.quadraticCurveTo(ex, ey + r * 0.08, ex + ew, ey + r * 0.01); ctx.strokeStyle = '#2a1612'; ctx.lineWidth = Math.max(2, r * 0.042); ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(r * 0.3, -r * 0.29 - brow * r * 0.05); ctx.quadraticCurveTo(r * 0.5, -r * 0.38 - brow * r * 0.08, r * 0.71, -r * 0.28 - brow * r * 0.02); ctx.strokeStyle = HAIR; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round'; ctx.stroke();
  // nos
  ctx.beginPath(); ctx.moveTo(r * 0.86, r * 0.18); ctx.quadraticCurveTo(r * 0.95, r * 0.23, r * 0.88, r * 0.27); ctx.strokeStyle = 'rgba(120,60,55,0.6)'; ctx.lineWidth = Math.max(1.5, r * 0.028); ctx.stroke();
  if (mouth > 0.06) {
    ctx.beginPath(); ctx.ellipse(r * 0.75, r * 0.47 + mouth * r * 0.03, r * 0.13, r * 0.035 + r * 0.085 * mouth, 0.15, 0, Math.PI * 2); ctx.fillStyle = '#42161f'; ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(r * 0.62, r * 0.46); ctx.quadraticCurveTo(r * 0.76, r * 0.46 + smile * r * 0.11, r * 0.87, r * 0.44); ctx.strokeStyle = '#6a2a30'; ctx.lineWidth = Math.max(2, r * 0.042); ctx.lineCap = 'round'; ctx.stroke();
  }
  if (tear > 0.03) { ctx.save(); ctx.globalAlpha *= clamp(tear); fillCircle(ctx, ex + r * 0.02, ey + r * 0.22 + tear * r * 0.22, r * 0.05, 'rgba(160,228,255,0.9)'); ctx.restore(); }
  // vlasy
  ctx.save(); ctx.translate(0, -r * 0.06); ctx.rotate(hairSway);
  ctx.beginPath();
  ctx.moveTo(r * 0.76, -r * 0.36);
  ctx.bezierCurveTo(r * 0.84, -r * 0.96, r * 0.24, -r * 1.24, -r * 0.3, -r * 1.1);
  ctx.lineTo(-r * 0.46, -r * 1.34); ctx.lineTo(-r * 0.56, -r * 1.02);
  ctx.lineTo(-r * 0.94, -r * 1.08); ctx.lineTo(-r * 0.84, -r * 0.7);
  ctx.lineTo(-r * 1.12, -r * 0.5); ctx.lineTo(-r * 0.82, -r * 0.38);
  ctx.quadraticCurveTo(-r * 0.72, -r * 0.05, -r * 0.56, r * 0.1);
  ctx.quadraticCurveTo(-r * 0.48, -r * 0.3, -r * 0.3, -r * 0.5);
  ctx.quadraticCurveTo(-r * 0.12, -r * 0.22, r * 0.04, -r * 0.52);
  ctx.quadraticCurveTo(r * 0.22, -r * 0.28, r * 0.36, -r * 0.56);
  ctx.quadraticCurveTo(r * 0.52, -r * 0.4, r * 0.76, -r * 0.36);
  ctx.closePath();
  const hg = ctx.createLinearGradient(-r * 0.8, -r * 1.2, r * 0.6, r * 0.1);
  hg.addColorStop(0, HAIR_L); hg.addColorStop(0.5, HAIR); hg.addColorStop(1, '#321a12'); ctx.fillStyle = hg; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.98); ctx.quadraticCurveTo(0, -r * 1.14, r * 0.46, -r * 0.86); ctx.strokeStyle = 'rgba(255,190,120,0.5)'; ctx.lineWidth = r * 0.06; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(r * 0.76, -r * 0.45); ctx.quadraticCurveTo(r * 0.94, 0, r * 1.09, r * 0.16); ctx.strokeStyle = rgba(rim, 0.65); ctx.lineWidth = r * 0.045; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

function boot(ctx, x, y, ang, s, col = BOOT) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-24, -16); ctx.quadraticCurveTo(-8, -28, 8, -20); ctx.quadraticCurveTo(24, -12, 52, 0); ctx.quadraticCurveTo(64, 8, 58, 18); ctx.lineTo(-26, 18); ctx.quadraticCurveTo(-34, 4, -24, -16); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#3a1418'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = '#fff4e2'; rr(ctx, -28, 11, 88, 11, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; rr(ctx, -14, -14, 22, 8, 4); ctx.fill();
  ctx.restore();
}

function drawMatejSide(ctx, x, y, s, o = {}) {
  const { t = 0, phase = 0, mode = 'walk', lookBack = 0, blink = 0, mouth = 0, smile = 0.45, brow = 0, lookX = 0, lookY = 0, rim = '#ffd580', eyesOpen = 1, wave = 0, armsUp = 0 } = o;
  const run = mode === 'run';
  const lean = run ? 0.24 : 0.05;
  const bob = run ? -Math.abs(Math.sin(phase)) * 14 : -Math.abs(Math.sin(phase)) * 6;
  const hipY = -160 + bob, thigh = 76, shin = 78;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  softEllipse(ctx, run ? 10 : 0, 6, 120, 22, '#3a1620', 0.5);
  for (const [which, col] of [[-1, JEANS_D], [1, JEANS]]) {
    const ph = phase + (which === -1 ? Math.PI : 0);
    const ang = (run ? 0.98 : 0.5) * Math.sin(ph);
    const lift = Math.max(0, Math.cos(ph));
    const bend = (run ? 0.95 : 0.42) * lift + (run ? 0.4 : 0.08) * (1 - lift) + 0.05;
    const kx = thigh * Math.sin(ang) + which * 4, ky = hipY + thigh * Math.cos(ang);
    const fa = ang - bend, fx = kx + shin * Math.sin(fa), fy = ky + shin * Math.cos(fa);
    limb(ctx, [[0, hipY], [kx, ky], [fx, fy - 4]], 34, col, { outline: '#12203c', outlineW: 3.5 });
    boot(ctx, fx, fy - 2, fa * 0.45 + 0.02, 0.95);
  }
  ctx.save(); ctx.translate(0, hipY); ctx.rotate(lean);
  // batoh
  ctx.save(); ctx.translate(-50, -98); ctx.rotate(-0.06);
  fillRR(ctx, -42, -46, 70, 116, 24, PACK, '#3a1418', 4);
  fillRR(ctx, -42, -46, 70, 34, 20, PACK_D, '#3a1418', 4);
  fillRR(ctx, -12, 10, 32, 34, 9, PACK_D, 'rgba(58,20,24,0.6)', 2.5);
  fillRR(ctx, -26, -30, 38, 16, 7, 'rgba(255,240,220,0.8)'); // jmenovka
  ctx.restore();
  // vzdálenější ruka
  {
    const a = (run ? -0.95 : -0.5) * Math.sin(phase + Math.PI);
    const ex = 4 + 46 * Math.sin(a), ey = -112 + 46 * Math.cos(a);
    const fa = a + (run ? 1.25 : 0.35) + (run ? Math.max(0, Math.sin(phase + Math.PI)) * 0.3 : 0);
    const wx = ex + 42 * Math.sin(fa), wy = ey + 42 * Math.cos(fa);
    limb(ctx, [[-4, -112], [ex - 8, ey], [wx - 8, wy]], 30, COAT_D, { outline: '#3a1418', outlineW: 3.5 }); fillCircle(ctx, wx - 8, wy, 15, SKIN_D);
  }
  // žlutá pláštěnka
  ctx.beginPath();
  ctx.moveTo(-52, 26); ctx.quadraticCurveTo(-62, -50, -42, -124); ctx.quadraticCurveTo(-18, -150, 14, -146);
  ctx.quadraticCurveTo(48, -138, 52, -96); ctx.quadraticCurveTo(54, -40, 44, 26); ctx.closePath();
  const cg = ctx.createLinearGradient(-50, -140, 52, 30);
  cg.addColorStop(0, COAT_L); cg.addColorStop(0.45, COAT); cg.addColorStop(1, COAT_D);
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = '#3a1418'; ctx.lineWidth = 4; ctx.stroke();
  // lem, kapsa, knoflíky
  fillRR(ctx, -52, 6, 96, 26, 9, COAT_D, '#3a1418', 3.5);
  ctx.beginPath(); ctx.moveTo(-10, -42); ctx.lineTo(8, -12); ctx.lineTo(42, -12); ctx.strokeStyle = 'rgba(120,70,10,0.55)'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
  line(ctx, 22, -138, 26, 4, 'rgba(120,70,10,0.45)', 3);
  for (const by of [-104, -74, -44]) fillCircle(ctx, 33, by, 7, '#3a2414');
  // kapuce
  ctx.beginPath(); ctx.ellipse(-28, -128, 35, 28, -0.5, 0, Math.PI * 2); ctx.fillStyle = COAT_D; ctx.fill(); ctx.strokeStyle = '#3a1418'; ctx.lineWidth = 4; ctx.stroke();
  // přední ruka
  {
    const sx = 10, sy = -112;
    if (wave > 0.02) {
      // mává: ruka nahoru a kýve
      const wa = -1.25 + 0.35 * Math.sin(t * 13) * wave;
      const ex = sx + 48 * Math.sin(wa), ey = sy + 48 * Math.cos(wa);
      const fa = wa + 0.35 + 0.3 * Math.sin(t * 13 + 0.5) * wave;
      const wx = ex + 44 * Math.sin(fa), wy = ey + 44 * Math.cos(fa);
      limb(ctx, [[sx, sy], [ex, ey], [wx, wy]], 32, COAT, { outline: '#3a1418', outlineW: 3.5 }); fillCircle(ctx, wx, wy, 17, SKIN);
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = rgba('#ffd580', 0.5 * wave); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(wx, wy, 30 + i * 12, -1.1, 0.2); ctx.stroke(); }
    } else if (armsUp > 0.02) {
      const a = -0.9 - 0.5 * armsUp + 0.1 * Math.sin(phase);
      const ex = sx + 46 * Math.sin(a), ey = sy + 46 * Math.cos(a);
      const fa = a + 1.0 * armsUp + 0.4; const wx = ex + 42 * Math.sin(fa), wy = ey + 42 * Math.cos(fa);
      limb(ctx, [[sx, sy], [ex, ey], [wx, wy]], 32, COAT, { outline: '#3a1418', outlineW: 3.5 }); fillCircle(ctx, wx, wy, 17, SKIN);
    } else {
      const a = (run ? 0.95 : 0.5) * Math.sin(phase);
      const ex = sx + 48 * Math.sin(a), ey = sy + 48 * Math.cos(a);
      const fa = a + (run ? 1.25 : 0.35) + (run ? Math.max(0, Math.sin(phase)) * 0.3 : 0);
      const wx = ex + 42 * Math.sin(fa), wy = ey + 42 * Math.cos(fa);
      limb(ctx, [[sx, sy], [ex, ey], [wx, wy]], 32, COAT, { outline: '#3a1418', outlineW: 3.5 }); fillCircle(ctx, wx, wy, 16, SKIN);
    }
  }
  // hlava
  ctx.save(); ctx.translate(16, -170); ctx.rotate((lookBack > 0 ? -0.66 * lookBack : 0) + 0.03 * Math.sin(phase * 2));
  drawFaceSide(ctx, 0, 0, 56, { lookX: lookBack > 0.5 ? -0.6 * lookBack : lookX, lookY, blink, eyesOpen, mouth, smile, brow, rim, tear: o.tear || 0, hairSway: Math.sin(t * 8) * 0.05 * (run ? 1 : 0.3) + (run ? -0.07 : 0) });
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

/* stín – vlastní živý tvor: stejná silueta (rozcuchané vlasy, batoh), fialový stín, zářící oči */
function drawShadowSide(ctx, x, y, s, o = {}) {
  const { t = 0, phase = 0, mode = 'walk', lookBack = 0, wave = 0, alpha = 1, eyes = 1, rim = '#ffd580', stretch = 0, point = 0 } = o;
  const run = mode === 'run';
  const lean = run ? 0.28 : 0.06;
  const bob = run ? -Math.abs(Math.sin(phase)) * 16 : -Math.abs(Math.sin(phase)) * 7;
  const hipY = -160 + bob, thigh = 78 + stretch * 10, shin = 80 + stretch * 8;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  // podstín
  softEllipse(ctx, 0, 4, 150, 24, '#2a1640', 0.55);
  const DARK = '#2b1752', DARK2 = '#3d226e', OUTC = '#150a2e';
  for (const [which, col] of [[-1, DARK], [1, DARK2]]) {
    const ph = phase + (which === -1 ? Math.PI : 0);
    const ang = (run ? 1.0 : 0.5) * Math.sin(ph);
    const lift = Math.max(0, Math.cos(ph));
    const bend = (run ? 0.95 : 0.42) * lift + (run ? 0.4 : 0.08) * (1 - lift) + 0.05;
    const kx = thigh * Math.sin(ang) + which * 4, ky = hipY + thigh * Math.cos(ang);
    const fa = ang - bend, fx = kx + shin * Math.sin(fa), fy = ky + shin * Math.cos(fa);
    limb(ctx, [[0, hipY], [kx, ky], [fx, fy - 4]], 36, col, { outline: OUTC, outlineW: 4 });
    boot(ctx, fx, fy - 2, fa * 0.45 + 0.02, 0.96, DARK);
  }
  ctx.save(); ctx.translate(0, hipY); ctx.rotate(lean);
  // batoh
  fillRR(ctx, -94, -144, 72, 118, 26, DARK, OUTC, 4); fillRR(ctx, -90, -140, 64, 36, 20, '#1d0e3d', OUTC, 3);
  // zadní ruka
  {
    const a = (run ? -0.95 : -0.5) * Math.sin(phase + Math.PI);
    const ex = 4 + 46 * Math.sin(a), ey = -112 + 46 * Math.cos(a), fa = a + (run ? 1.25 : 0.35);
    const wx = ex + 42 * Math.sin(fa), wy = ey + 42 * Math.cos(fa);
    limb(ctx, [[-4, -112], [ex - 8, ey], [wx - 8, wy]], 30, DARK, { outline: OUTC, outlineW: 3.5 });
  }
  // tělo – stejný tvar pláštěnky
  ctx.beginPath();
  ctx.moveTo(-52, 26); ctx.quadraticCurveTo(-62, -50, -42, -124); ctx.quadraticCurveTo(-18, -150, 14, -146);
  ctx.quadraticCurveTo(48, -138, 52, -96); ctx.quadraticCurveTo(54, -40, 44, 26); ctx.closePath();
  const cg = ctx.createLinearGradient(-50, -140, 52, 30); cg.addColorStop(0, '#3f2474'); cg.addColorStop(0.6, DARK); cg.addColorStop(1, '#1d0f3d');
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = OUTC; ctx.lineWidth = 4; ctx.stroke();
  // žhnoucí obrys na okraji
  ctx.strokeStyle = rgba(rim, 0.32); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(14, -144); ctx.quadraticCurveTo(48, -136, 51, -96); ctx.stroke();
  // přední ruka
  {
    const sx = 10, sy = -112;
    if (wave > 0.02) {
      const wa = -1.3 + 0.36 * Math.sin(t * 13) * wave, ex = sx + 48 * Math.sin(wa), ey = sy + 48 * Math.cos(wa), fa = wa + 0.35 + 0.3 * Math.sin(t * 13 + 0.5) * wave;
      const wx = ex + 44 * Math.sin(fa), wy = ey + 44 * Math.cos(fa);
      limb(ctx, [[sx, sy], [ex, ey], [wx, wy]], 32, DARK2, { outline: OUTC, outlineW: 3.5 }); fillCircle(ctx, wx, wy, 17, DARK2);
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = rgba(rim, 0.55 * wave); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(wx, wy, 32 + i * 13, -1.2, 0.25); ctx.stroke(); }
    } else if (point > 0.02) {
      const wa = -0.22, ex = sx + 48 * Math.sin(wa), ey = sy + 48 * Math.cos(wa), fa = wa + 0.05;
      const wx = ex + 46 * Math.sin(fa), wy = ey + 46 * Math.cos(fa);
      limb(ctx, [[sx, sy], [ex, ey], [wx, wy]], 32, DARK2, { outline: OUTC, outlineW: 3.5 }); fillCircle(ctx, wx, wy, 17, DARK2);
    } else {
      const a = (run ? 0.95 : 0.5) * Math.sin(phase), ex = sx + 48 * Math.sin(a), ey = sy + 48 * Math.cos(a), fa = a + (run ? 1.25 : 0.35) + (run ? Math.max(0, Math.sin(phase)) * 0.3 : 0);
      const wx = ex + 42 * Math.sin(fa), wy = ey + 42 * Math.cos(fa);
      limb(ctx, [[sx, sy], [ex, ey], [wx, wy]], 32, DARK2, { outline: OUTC, outlineW: 3.5 }); fillCircle(ctx, wx, wy, 16, DARK2);
    }
  }
  // hlava ze stínu – profil s rozcuchanými vlasy, zářící oči
  ctx.save(); ctx.translate(16, -170); ctx.rotate((lookBack > 0 ? -0.66 * lookBack : 0) + 0.03 * Math.sin(phase * 2));
  ctx.fillStyle = DARK2; ctx.strokeStyle = OUTC; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-r0(56, -0.6), r0(56, -0.55)); ctx.bezierCurveTo(-r0(56, 0.9), 0, -r0(56, 0.64), r0(56, 0.7), -r0(56, 0.12), r0(56, 0.87));
  ctx.quadraticCurveTo(r0(56, 0.4), r0(56, 0.99), r0(56, 0.64), r0(56, 0.72)); ctx.quadraticCurveTo(r0(56, 0.82), r0(56, 0.58), r0(56, 0.8), r0(56, 0.42));
  ctx.quadraticCurveTo(r0(56, 0.84), r0(56, 0.3), r0(56, 1.1), r0(56, 0.22)); ctx.quadraticCurveTo(r0(56, 1.18), r0(56, 0.12), r0(56, 1.0), r0(56, 0.05));
  ctx.quadraticCurveTo(r0(56, 0.9), -r0(56, 0.02), r0(56, 0.93), -r0(56, 0.18)); ctx.quadraticCurveTo(r0(56, 0.86), -r0(56, 0.38), r0(56, 0.74), -r0(56, 0.5));
  ctx.bezierCurveTo(r0(56, 0.6), -r0(56, 0.92), r0(56, 0.12), -r0(56, 1.08), -r0(56, 0.32), -r0(56, 0.94));
  ctx.bezierCurveTo(-r0(56, 0.68), -r0(56, 0.82), -r0(56, 0.78), -r0(56, 0.2), -r0(56, 0.62), -r0(56, 0.55)); ctx.closePath(); ctx.fill(); ctx.stroke();
  // rozcuchané vlasy
  ctx.beginPath(); ctx.moveTo(r0(56, 0.76), -r0(56, 0.36)); ctx.bezierCurveTo(r0(56, 0.84), -r0(56, 0.96), r0(56, 0.24), -r0(56, 1.24), -r0(56, 0.3), -r0(56, 1.1));
  ctx.lineTo(-r0(56, 0.46), -r0(56, 1.34)); ctx.lineTo(-r0(56, 0.56), -r0(56, 1.02)); ctx.lineTo(-r0(56, 0.94), -r0(56, 1.08)); ctx.lineTo(-r0(56, 0.84), -r0(56, 0.7)); ctx.lineTo(-r0(56, 1.12), -r0(56, 0.5)); ctx.lineTo(-r0(56, 0.82), -r0(56, 0.38));
  ctx.quadraticCurveTo(-r0(56, 0.72), -r0(56, 0.05), -r0(56, 0.56), r0(56, 0.1)); ctx.quadraticCurveTo(-r0(56, 0.48), -r0(56, 0.3), -r0(56, 0.3), -r0(56, 0.5)); ctx.quadraticCurveTo(-r0(56, 0.12), -r0(56, 0.22), r0(56, 0.04), -r0(56, 0.52));
  ctx.quadraticCurveTo(r0(56, 0.22), -r0(56, 0.28), r0(56, 0.36), -r0(56, 0.56)); ctx.quadraticCurveTo(r0(56, 0.52), -r0(56, 0.4), r0(56, 0.76), -r0(56, 0.36)); ctx.closePath(); ctx.fillStyle = '#1b0d3b'; ctx.fill(); ctx.stroke();
  // oči
  if (eyes > 0.03) {
    glow(ctx, 34, -4, 60, rim, 0.75 * eyes, 'screen');
    ctx.save(); ctx.globalAlpha *= eyes;
    ctx.beginPath(); ctx.ellipse(34, -4, 14, 8, -0.15, 0, Math.PI * 2); ctx.fillStyle = '#fff3c9'; ctx.fill();
    fillCircle(ctx, 37, -4, 4.5, '#2a1640');
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
  ctx.restore();
}
const r0 = (r, k) => r * k;

module.exports = { SKIN, SKIN_D, HAIR, HAIR_L, COAT, COAT_L, COAT_D, JEANS, JEANS_D, PACK, PACK_D, BOOT, blinkVal, drawFaceFront, drawFaceSide, drawMatejSide, drawShadowSide, boot };

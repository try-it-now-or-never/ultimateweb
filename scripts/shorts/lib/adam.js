'use strict';
/* Adam – hrdina shortu „Nechoď domů“. Vektorová postava s klouby, vlasy, oblečením a výrazy. */
const E = require('./engine');
const { rgba, lighten, darken, lg, rg, rr, fillRR, ellipse, circle, fillCircle, softEllipse, glow, limb, smoothClosed, smoothOpen, line, E: ease, clamp, lerp, seg, bump } = E;

const SKIN = '#e8b48f', SKIN_D = '#c58a6e', HAIR = '#0c1126', HAIR_L = '#26335f', TEAL = '#1f8494', TEAL_L = '#35adba', TEAL_D = '#125463', JEANS = '#1b2747', JEANS_D = '#111a33', PACK = '#b33b61', PACK_D = '#7c2447';

function blinkVal(t, seed = 0, period = 2.9) {
  const u = (t / period + seed) % 1;
  return u > 0.955 ? Math.sin(((u - 0.955) / 0.045) * Math.PI) : 0;
}

function drawFaceFront(ctx, cx, cy, r, o = {}) {
  const { lookX = 0, lookY = 0, blink = 0, mouth = 0, smile = 0, brow = 0, rim = '#38e8ff', rimSide = 1, hairSway = 0, sweat = 0 } = o;
  ctx.save(); ctx.translate(cx, cy);
  // uši
  fillCircle(ctx, -r * 0.93, r * 0.12, r * 0.17, SKIN_D);
  fillCircle(ctx, r * 0.93, r * 0.12, r * 0.17, SKIN_D);
  fillCircle(ctx, -r * 0.93, r * 0.12, r * 0.09, '#e0a181');
  fillCircle(ctx, r * 0.93, r * 0.12, r * 0.09, '#e0a181');
  // krk
  fillRR(ctx, -r * 0.34, r * 0.72, r * 0.68, r * 0.58, r * 0.16, SKIN_D);
  fillRR(ctx, -r * 0.3, r * 0.74, r * 0.6, r * 0.22, r * 0.1, 'rgba(60,25,30,0.28)');
  // tvář
  ctx.beginPath();
  ctx.moveTo(-r * 0.87, -r * 0.23);
  ctx.bezierCurveTo(-r * 0.96, r * 0.24, -r * 0.64, r * 0.8, -r * 0.28, r * 0.94);
  ctx.quadraticCurveTo(0, r * 1.04, r * 0.28, r * 0.94);
  ctx.bezierCurveTo(r * 0.64, r * 0.8, r * 0.96, r * 0.24, r * 0.87, -r * 0.23);
  ctx.bezierCurveTo(r * 0.84, -r * 0.86, r * 0.42, -r * 1.04, 0, -r * 1.04);
  ctx.bezierCurveTo(-r * 0.42, -r * 1.04, -r * 0.84, -r * 0.86, -r * 0.87, -r * 0.23);
  ctx.closePath();
  const g = ctx.createLinearGradient(-r * 0.75, -r * 0.7, r * 0.55, r * 0.95);
  g.addColorStop(0, '#f8cfae'); g.addColorStop(0.45, SKIN); g.addColorStop(1, '#bf8166');
  ctx.fillStyle = g; ctx.fill();
  // stín vlasů na čele
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(45,22,40,0.22)';
  ctx.beginPath(); ctx.ellipse(0, -r * 0.72, r * 0.95, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  softEllipse(ctx, r * 0.72, r * 0.15, r * 0.6, r * 0.95, rim, 0.2, 'screen');
  softEllipse(ctx, -r * 0.55, r * 0.4, r * 0.3, r * 0.2, '#ff6d7a', 0.22);
  softEllipse(ctx, r * 0.55, r * 0.4, r * 0.3, r * 0.2, '#ff6d7a', 0.22);
  ctx.restore();
  // oči
  const eyeY = -r * 0.03, eyeX = r * 0.37, eyeW = r * 0.215, eyeH = r * 0.19;
  for (const side of [-1, 1]) {
    const ex = side * eyeX;
    ctx.save();
    // bělmo
    ctx.beginPath(); ctx.ellipse(ex, eyeY, eyeW, Math.max(eyeH * (1 - blink * 0.94), r * 0.012), 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fbf6f0'; ctx.fill();
    ctx.save(); ctx.clip();
    // duhovka + zornice
    const ix = ex + lookX * r * 0.085, iy = eyeY + lookY * r * 0.07;
    const ig = ctx.createRadialGradient(ix - r * 0.03, iy - r * 0.03, r * 0.01, ix, iy, r * 0.115);
    ig.addColorStop(0, '#5aa7c4'); ig.addColorStop(0.55, '#2c6386'); ig.addColorStop(1, '#102c46');
    fillCircle(ctx, ix, iy, r * 0.112, ig);
    fillCircle(ctx, ix, iy, r * 0.058, '#071120');
    fillCircle(ctx, ix - r * 0.04, iy - r * 0.04, r * 0.028, 'rgba(255,255,255,0.95)');
    fillCircle(ctx, ix + r * 0.035, iy + r * 0.035, r * 0.014, 'rgba(160,235,255,0.8)');
    // horní stín víčka
    ctx.fillStyle = 'rgba(20,12,30,0.28)';
    ctx.fillRect(ex - eyeW, eyeY - eyeH, eyeW * 2, eyeH * 0.42);
    ctx.restore();
    // linka víčka
    ctx.beginPath(); ctx.ellipse(ex, eyeY, eyeW, eyeH * (1 - blink * 0.94) + 0.5, 0, Math.PI * 1.02, Math.PI * 2.02);
    ctx.strokeStyle = '#1a1226'; ctx.lineWidth = Math.max(1.5, r * 0.035); ctx.lineCap = 'round'; ctx.stroke();
    // obočí
    const by = eyeY - r * 0.29 + brow * r * 0.06 + (side === 1 ? -brow * r * 0.05 : 0);
    ctx.beginPath();
    ctx.moveTo(ex - side * r * 0.2, by + (side === 1 ? brow * r * 0.05 : 0));
    ctx.quadraticCurveTo(ex, by - r * 0.07, ex + side * r * 0.2, by + (side === -1 ? -brow * r * 0.03 : 0));
    ctx.strokeStyle = '#131329'; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
  }
  // nos
  ctx.beginPath();
  ctx.moveTo(lookX * r * 0.04 + r * 0.015, r * 0.14);
  ctx.quadraticCurveTo(lookX * r * 0.04 + r * 0.09, r * 0.27, lookX * r * 0.04 - r * 0.02, r * 0.31);
  ctx.strokeStyle = 'rgba(120,60,55,0.65)'; ctx.lineWidth = Math.max(1.5, r * 0.03); ctx.lineCap = 'round'; ctx.stroke();
  fillCircle(ctx, lookX * r * 0.04 - r * 0.03, r * 0.31, r * 0.022, 'rgba(90,40,45,0.55)');
  // pusa
  if (mouth > 0.06) {
    const mw = r * (0.16 + mouth * 0.05), mh = r * 0.1 * mouth + r * 0.025;
    ctx.beginPath(); ctx.ellipse(0, r * 0.55 + mh * 0.2, mw, mh, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#3a1420'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#f6ecdf'; ctx.fillRect(-mw, r * 0.55 - mh, mw * 2, mh * 0.5);
    ctx.fillStyle = '#b84a5a'; ctx.beginPath(); ctx.ellipse(0, r * 0.62 + mh * 0.7, mw * 0.62, mh * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, r * 0.55 + mh * 0.2, mw, mh, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(70,22,32,0.9)'; ctx.lineWidth = Math.max(1.5, r * 0.03); ctx.stroke();
  } else {
    const sm = smile * r * 0.11;
    ctx.beginPath();
    ctx.moveTo(-r * 0.17, r * 0.54);
    ctx.quadraticCurveTo(0, r * 0.54 + sm, r * 0.17, r * 0.54);
    ctx.strokeStyle = '#5a2330'; ctx.lineWidth = Math.max(2, r * 0.04); ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.08, r * 0.66); ctx.quadraticCurveTo(0, r * 0.69, r * 0.08, r * 0.66);
    ctx.strokeStyle = 'rgba(140,70,75,0.45)'; ctx.lineWidth = Math.max(1.5, r * 0.025); ctx.stroke();
  }
  if (sweat > 0.05) {
    ctx.save(); ctx.globalAlpha *= sweat;
    ctx.beginPath(); ctx.moveTo(-r * 0.72, -r * 0.35); ctx.quadraticCurveTo(-r * 0.83, -r * 0.1, -r * 0.72, -r * 0.02); ctx.quadraticCurveTo(-r * 0.61, -r * 0.1, -r * 0.72, -r * 0.35);
    ctx.fillStyle = 'rgba(140,225,255,0.85)'; ctx.fill(); ctx.restore();
  }
  // vlasy
  ctx.save(); ctx.translate(0, -r * 0.05); ctx.rotate(hairSway);
  ctx.beginPath();
  ctx.moveTo(-r * 1.0, -r * 0.08);
  ctx.bezierCurveTo(-r * 1.14, -r * 0.62, -r * 0.84, -r * 1.14, -r * 0.46, -r * 1.1);
  ctx.lineTo(-r * 0.36, -r * 1.26); ctx.lineTo(-r * 0.2, -r * 1.1);
  ctx.lineTo(r * 0.02, -r * 1.3); ctx.lineTo(r * 0.14, -r * 1.1);
  ctx.lineTo(r * 0.42, -r * 1.2); ctx.lineTo(r * 0.46, -r * 1.04);
  ctx.bezierCurveTo(r * 0.86, -r * 1.06, r * 1.14, -r * 0.6, r * 1.0, -r * 0.08);
  ctx.lineTo(r * 0.94, -r * 0.48);
  ctx.quadraticCurveTo(r * 0.78, -r * 0.42, r * 0.64, -r * 0.62);
  ctx.quadraticCurveTo(r * 0.5, -r * 0.34, r * 0.3, -r * 0.6);
  ctx.quadraticCurveTo(r * 0.12, -r * 0.28, -r * 0.08, -r * 0.6);
  ctx.quadraticCurveTo(-r * 0.28, -r * 0.32, -r * 0.46, -r * 0.58);
  ctx.quadraticCurveTo(-r * 0.66, -r * 0.34, -r * 0.82, -r * 0.52);
  ctx.closePath();
  const hg = ctx.createLinearGradient(-r * 0.8, -r * 1.2, r * 0.7, r * 0.1);
  hg.addColorStop(0, '#1c2850'); hg.addColorStop(0.45, HAIR); hg.addColorStop(1, '#070a18');
  ctx.fillStyle = hg; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, -r * 0.92); ctx.quadraticCurveTo(-r * 0.2, -r * 1.16, r * 0.28, -r * 1.0);
  ctx.strokeStyle = 'rgba(92,122,205,0.55)'; ctx.lineWidth = r * 0.055; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.86, -r * 0.3); ctx.quadraticCurveTo(-r * 0.98, -r * 0.75, -r * 0.58, -r * 1.02);
  ctx.strokeStyle = rgba(rim, 0.55); ctx.lineWidth = r * 0.045; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawFaceSide(ctx, cx, cy, r, o = {}) {
  // profil doprava
  const { lookX = 0, lookY = 0, blink = 0, mouth = 0, smile = 0, brow = 0, rim = '#38e8ff', hairSway = 0 } = o;
  ctx.save(); ctx.translate(cx, cy);
  fillRR(ctx, -r * 0.38, r * 0.62, r * 0.55, r * 0.5, r * 0.14, SKIN_D);
  // tvář z profilu
  ctx.beginPath();
  ctx.moveTo(-r * 0.62, -r * 0.55);
  ctx.bezierCurveTo(-r * 0.9, r * 0.0, -r * 0.62, r * 0.7, -r * 0.12, r * 0.86);
  ctx.quadraticCurveTo(r * 0.38, r * 0.98, r * 0.64, r * 0.72);
  ctx.quadraticCurveTo(r * 0.82, r * 0.58, r * 0.8, r * 0.42);
  ctx.quadraticCurveTo(r * 0.84, r * 0.3, r * 1.12, r * 0.22);
  ctx.quadraticCurveTo(r * 1.2, r * 0.12, r * 1.02, r * 0.05);
  ctx.quadraticCurveTo(r * 0.9, -r * 0.02, r * 0.93, -r * 0.18);
  ctx.quadraticCurveTo(r * 0.86, -r * 0.38, r * 0.74, -r * 0.5);
  ctx.bezierCurveTo(r * 0.6, -r * 0.92, r * 0.12, -r * 1.08, -r * 0.32, -r * 0.94);
  ctx.bezierCurveTo(-r * 0.68, -r * 0.82, -r * 0.78, -r * 0.2, -r * 0.62, -r * 0.55);
  ctx.closePath();
  const g = ctx.createLinearGradient(-r * 0.7, -r * 0.6, r * 0.8, r * 0.7);
  g.addColorStop(0, '#f9d0ae'); g.addColorStop(0.5, SKIN); g.addColorStop(1, '#c48569');
  ctx.fillStyle = g; ctx.fill();
  // ucho
  fillCircle(ctx, -r * 0.24, r * 0.12, r * 0.16, SKIN_D);
  fillCircle(ctx, -r * 0.24, r * 0.12, r * 0.085, '#e2a283');
  // oko z profilu
  const ex = r * 0.5, ey = -r * 0.04, ew = r * 0.19, eh = r * 0.165;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(ex, ey, ew, Math.max(eh * (1 - blink * 0.94), r * 0.012), -0.08, 0, Math.PI * 2); ctx.fillStyle = '#fbf6f0'; ctx.fill();
  ctx.save(); ctx.clip();
  const ix = ex + lookX * r * 0.075 + r * 0.035, iy = ey + lookY * r * 0.055;
  fillCircle(ctx, ix, iy, r * 0.1, '#2c6386'); fillCircle(ctx, ix, iy, r * 0.055, '#071120');
  fillCircle(ctx, ix - r * 0.035, iy - r * 0.035, r * 0.026, '#fff');
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(ex, ey, ew, eh * (1 - blink * 0.94) + 0.5, -0.08, Math.PI * 1.03, Math.PI * 2.0);
  ctx.strokeStyle = '#1a1226'; ctx.lineWidth = Math.max(1.5, r * 0.035); ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
  // obočí
  ctx.beginPath(); ctx.moveTo(r * 0.3, -r * 0.27 - brow * r * 0.05); ctx.quadraticCurveTo(r * 0.5, -r * 0.36 - brow * r * 0.08, r * 0.7, -r * 0.27 - brow * r * 0.02);
  ctx.strokeStyle = '#131329'; ctx.lineWidth = r * 0.065; ctx.lineCap = 'round'; ctx.stroke();
  // nos a pusa
  ctx.beginPath(); ctx.moveTo(r * 0.86, r * 0.18); ctx.quadraticCurveTo(r * 0.95, r * 0.23, r * 0.88, r * 0.27);
  ctx.strokeStyle = 'rgba(110,55,55,0.6)'; ctx.lineWidth = Math.max(1.5, r * 0.028); ctx.stroke();
  if (mouth > 0.06) {
    ctx.beginPath(); ctx.ellipse(r * 0.75, r * 0.46 + mouth * r * 0.03, r * 0.13, r * 0.035 + r * 0.085 * mouth, 0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#3a1420'; ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(r * 0.62, r * 0.46); ctx.quadraticCurveTo(r * 0.76, r * 0.46 + smile * r * 0.1, r * 0.86, r * 0.44);
    ctx.strokeStyle = '#5a2330'; ctx.lineWidth = Math.max(2, r * 0.038); ctx.lineCap = 'round'; ctx.stroke();
  }
  // vlasy
  ctx.save(); ctx.translate(0, -r * 0.06); ctx.rotate(hairSway);
  ctx.beginPath();
  ctx.moveTo(r * 0.76, -r * 0.38);
  ctx.bezierCurveTo(r * 0.82, -r * 0.94, r * 0.24, -r * 1.26, -r * 0.3, -r * 1.12);
  ctx.lineTo(-r * 0.52, -r * 1.3); ctx.lineTo(-r * 0.58, -r * 1.02);
  ctx.lineTo(-r * 0.98, -r * 1.06); ctx.lineTo(-r * 0.86, -r * 0.7);
  ctx.lineTo(-r * 1.16, -r * 0.52); ctx.lineTo(-r * 0.84, -r * 0.38);
  ctx.quadraticCurveTo(-r * 0.72, -r * 0.05, -r * 0.56, r * 0.1);
  ctx.quadraticCurveTo(-r * 0.48, -r * 0.3, -r * 0.3, -r * 0.5);
  ctx.quadraticCurveTo(-r * 0.12, -r * 0.22, r * 0.04, -r * 0.52);
  ctx.quadraticCurveTo(r * 0.22, -r * 0.28, r * 0.36, -r * 0.56);
  ctx.quadraticCurveTo(r * 0.52, -r * 0.4, r * 0.76, -r * 0.38);
  ctx.closePath();
  const hg = ctx.createLinearGradient(-r * 0.8, -r * 1.2, r * 0.6, r * 0.1);
  hg.addColorStop(0, '#1c2850'); hg.addColorStop(0.5, HAIR); hg.addColorStop(1, '#070a18');
  ctx.fillStyle = hg; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.98); ctx.quadraticCurveTo(r * 0.0, -r * 1.14, r * 0.46, -r * 0.86);
  ctx.strokeStyle = 'rgba(92,122,205,0.5)'; ctx.lineWidth = r * 0.055; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
  // rim light přední hrana
  ctx.beginPath(); ctx.moveTo(r * 0.76, -r * 0.45); ctx.quadraticCurveTo(r * 0.94, r * 0.0, r * 1.1, r * 0.16);
  ctx.strokeStyle = rgba(rim, 0.55); ctx.lineWidth = r * 0.04; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

function sneaker(ctx, x, y, ang, s = 1, accent = '#a8f4ff') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-26, -14); ctx.quadraticCurveTo(-10, -26, 8, -18); ctx.quadraticCurveTo(22, -12, 52, 0); ctx.quadraticCurveTo(66, 6, 60, 18); ctx.lineTo(-28, 18); ctx.quadraticCurveTo(-36, 4, -26, -14); ctx.closePath();
  ctx.fillStyle = '#e9edf7'; ctx.fill();
  ctx.strokeStyle = '#0a0f22'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#0a0f22'; rr(ctx, -30, 12, 92, 10, 5); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(20, -4); ctx.moveTo(10, -12); ctx.lineTo(28, -6); ctx.stroke();
  ctx.restore();
}

// stojící / kráčející postava zepředu (do kamery)
function drawAdamFront(ctx, x, y, s, o = {}) {
  const { t = 0, phase = 0, walking = 0, lookX = 0, lookY = 0.5, blink = 0, mouth = 0, smile = -0.2, brow = 0.4, headTilt = 0, armPhone = true, rim = '#38e8ff', phone = false } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bob = -Math.abs(Math.sin(phase)) * 7 * walking;
  // stín pod nohama
  softEllipse(ctx, 0, 8, 120, 26, '#000000', 0.55);
  // nohy
  for (const side of [-1, 1]) {
    const lift = Math.max(0, Math.sin(phase + (side === -1 ? 0 : Math.PI))) * 24 * walking;
    const hx = side * 30, hy = -178 + bob;
    const kx = side * 34 + side * lift * 0.25, ky = -96 - lift * 0.35;
    const fx = side * 36, fy = -10 - lift;
    limb(ctx, [[hx, hy], [kx, ky], [fx, fy]], 42, side === -1 ? JEANS_D : JEANS, { outline: '#080c1c', outlineW: 3 });
    // bota
    ctx.save(); ctx.translate(fx, fy + 6); ctx.scale(side * -1, 1);
    ctx.beginPath(); ctx.moveTo(-32, -16); ctx.quadraticCurveTo(-8, -30, 16, -18); ctx.quadraticCurveTo(38, -8, 48, 8); ctx.lineTo(-34, 8); ctx.quadraticCurveTo(-42, -4, -32, -16); ctx.closePath();
    ctx.fillStyle = '#e8edf8'; ctx.fill(); ctx.strokeStyle = '#080c1c'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = rim; ctx.globalAlpha = 0.75; ctx.fillRect(-28, 2, 72, 5); ctx.globalAlpha = 1;
    ctx.restore();
  }
  // trup – mikina
  ctx.save(); ctx.translate(0, bob);
  // batoh za rameny
  fillRR(ctx, -74, -318, 30, 128, 14, PACK_D, '#080c1c', 3);
  fillRR(ctx, 44, -318, 30, 128, 14, PACK_D, '#080c1c', 3);
  // levá ruka (volně visí, houpá se)
  const swL = Math.sin(phase) * 10 * walking;
  limb(ctx, [[-58, -288], [-82, -230 + swL], [-74, -170 + swL * 1.4]], 38, TEAL_D, { outline: '#080c1c', outlineW: 3 });
  fillCircle(ctx, -74, -164 + swL * 1.4, 18, SKIN_D);
  // tělo
  ctx.beginPath();
  ctx.moveTo(-62, -298); ctx.quadraticCurveTo(-76, -250, -72, -160); ctx.lineTo(72, -160);
  ctx.quadraticCurveTo(76, -250, 62, -298); ctx.quadraticCurveTo(34, -322, 0, -322); ctx.quadraticCurveTo(-34, -322, -62, -298); ctx.closePath();
  const tg = ctx.createLinearGradient(-70, -320, 70, -150);
  tg.addColorStop(0, TEAL_L); tg.addColorStop(0.5, TEAL); tg.addColorStop(1, TEAL_D);
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = '#080c1c'; ctx.lineWidth = 4; ctx.stroke();
  // spodní lem a kapsa
  fillRR(ctx, -69, -182, 138, 26, 8, TEAL_D, '#080c1c', 3);
  ctx.beginPath(); ctx.moveTo(-46, -228); ctx.lineTo(-36, -194); ctx.lineTo(36, -194); ctx.lineTo(46, -228);
  ctx.strokeStyle = 'rgba(6,25,38,0.65)'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
  // zip a tkaničky
  line(ctx, 0, -314, 0, -186, 'rgba(7,28,42,0.5)', 3);
  line(ctx, -14, -310, -18, -262, '#d7f7ff', 4); line(ctx, 14, -310, 18, -262, '#d7f7ff', 4);
  // kapuce
  ctx.beginPath(); ctx.ellipse(0, -310, 62, 24, 0, 0, Math.PI * 2); ctx.fillStyle = TEAL_D; ctx.fill(); ctx.strokeStyle = '#080c1c'; ctx.lineWidth = 4; ctx.stroke();
  // pravá ruka s telefonem
  if (armPhone) {
    limb(ctx, [[58, -288], [90, -252], [66, -236]], 38, TEAL, { outline: '#080c1c', outlineW: 3 });
    // ruka + telefon
    ctx.save(); ctx.translate(66, -240); ctx.rotate(-0.28 + 0.03 * Math.sin(t * 1.4));
    fillRR(ctx, -20, -46, 40, 72, 8, '#060912', '#2d4668', 2.5);
    ctx.fillStyle = 'rgba(56,232,255,0.22)'; rr(ctx, -15, -41, 30, 62, 5); ctx.fill();
    if (phone) outlinedPhoneTime(ctx);
    fillCircle(ctx, 6, -10, 15, SKIN); fillCircle(ctx, -8, 16, 13, SKIN_D); fillCircle(ctx, 4, 22, 13, SKIN);
    glow(ctx, 0, -8, 150, rim, 0.34, 'screen');
    ctx.restore();
  } else {
    limb(ctx, [[58, -288], [80, -232], [72, -170]], 38, TEAL, { outline: '#080c1c', outlineW: 3 });
    fillCircle(ctx, 72, -164, 18, SKIN);
  }
  // hlava
  ctx.save(); ctx.translate(0, -352 + 4 * Math.sin(t * 1.6)); ctx.rotate(headTilt);
  drawFaceFront(ctx, 0, 0, 60, { lookX, lookY, blink, mouth, smile, brow, rim });
  ctx.restore();
  // odlesk telefonu na hrudi
  softEllipse(ctx, 46, -246, 96, 110, rim, 0.16, 'screen');
  ctx.restore();
  ctx.restore();
}
function outlinedPhoneTime(ctx) {
  E.outlinedText(ctx, '23:59', 0, -8, { font: 'PoppinsBold', size: 13, fill: '#9ff4ff', stroke: null, strokeW: 0 });
}

// boční pohled (chůze / běh doprava)
function drawAdamSide(ctx, x, y, s, o = {}) {
  const { t = 0, phase = 0, mode = 'walk', lookBack = 0, blink = 0, mouth = 0, smile = 0, brow = 0.4, lookX = 0, lookY = 0, rim = '#38e8ff', holdPhone = true } = o;
  const run = mode === 'run';
  const A = run ? 0.98 : 0.5;
  const lean = run ? 0.2 : 0.055;
  const bob = run ? -Math.abs(Math.sin(phase)) * 13 : -Math.abs(Math.sin(phase)) * 5;
  const hipX = 0, hipY = -184 + bob;
  const thigh = 88, shin = 90;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // stín
  softEllipse(ctx, 0, 6, 130, 22, '#000000', 0.55);
  // nohy – zadní, pak přední
  for (const cfg of [[-1, -1, JEANS_D], [1, 1, JEANS]]) {
    const [which, sign, col] = cfg;
    const ph = phase + (which === -1 ? Math.PI : 0);
    const ang = (run ? 0.95 : 0.5) * Math.sin(ph);
    const lift = Math.max(0, Math.cos(ph));
    const bend = (run ? 0.95 : 0.4) * lift + (run ? 0.35 : 0.06) * (1 - lift) + 0.05;
    const kx = hipX + thigh * Math.sin(ang) + (which === -1 ? -4 : 4), ky = hipY + thigh * Math.cos(ang);
    const fa = ang - bend;
    const fx = kx + shin * Math.sin(fa), fy = ky + shin * Math.cos(fa);
    limb(ctx, [[hipX + (which === -1 ? -5 : 5), hipY], [kx, ky], [fx, fy - 4]], 38, col, { outline: '#070b1b', outlineW: 3.5 });
    sneaker(ctx, fx, fy - 2, fa * 0.45 + 0.02, 1.02, rim);
  }
  // horní tělo
  ctx.save(); ctx.translate(hipX, hipY); ctx.rotate(lean);
  // batoh (na zádech vlevo)
  ctx.save(); ctx.translate(-58, -118); ctx.rotate(-0.06);
  fillRR(ctx, -46, -56, 78, 132, 26, PACK, '#070b1b', 4);
  fillRR(ctx, -46, -56, 78, 40, 22, PACK_D, '#070b1b', 4);
  fillRR(ctx, -12, 10, 34, 38, 10, PACK_D, 'rgba(7,11,27,0.6)', 2);
  line(ctx, -40, -28, -26, 58, rgba(rim, 0.55), 5);
  ctx.restore();
  // vzdálenější ruka
  const armAng = run ? -0.95 * Math.sin(phase + Math.PI) : -0.45 * Math.sin(phase + Math.PI);
  {
    const sx = 6, sy = -136;
    const ex = sx + 52 * Math.sin(armAng), ey = sy + 52 * Math.cos(armAng);
    const fa = armAng + (run ? 1.25 : 0.35) + (run ? Math.max(0, Math.sin(phase + Math.PI)) * 0.3 : 0);
    const wx = ex + 48 * Math.sin(fa), wy = ey + 48 * Math.cos(fa);
    limb(ctx, [[sx - 12, sy], [ex - 12, ey], [wx - 12, wy]], 32, TEAL_D, { outline: '#070b1b', outlineW: 3.5 });
    fillCircle(ctx, wx - 12, wy, 16, SKIN_D);
  }
  // tělo mikiny
  ctx.beginPath();
  ctx.moveTo(-46, 16); ctx.quadraticCurveTo(-56, -68, -40, -136); ctx.quadraticCurveTo(-20, -164, 14, -160);
  ctx.quadraticCurveTo(50, -152, 52, -112); ctx.quadraticCurveTo(56, -50, 44, 16); ctx.closePath();
  const tg = ctx.createLinearGradient(-50, -150, 52, 20);
  tg.addColorStop(0, TEAL_L); tg.addColorStop(0.5, TEAL); tg.addColorStop(1, TEAL_D);
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = '#070b1b'; ctx.lineWidth = 4; ctx.stroke();
  // lem, kapsa, zip
  fillRR(ctx, -46, -2, 92, 24, 8, TEAL_D, '#070b1b', 3.5);
  ctx.beginPath(); ctx.moveTo(-12, -48); ctx.lineTo(6, -18); ctx.lineTo(44, -18); ctx.strokeStyle = 'rgba(7,28,42,0.6)'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
  line(ctx, 22, -150, 26, 2, 'rgba(7,28,42,0.45)', 3);
  // kapuce na zádech
  ctx.beginPath(); ctx.ellipse(-30, -140, 36, 30, -0.5, 0, Math.PI * 2); ctx.fillStyle = TEAL_D; ctx.fill(); ctx.strokeStyle = '#070b1b'; ctx.lineWidth = 4; ctx.stroke();
  // tkanička (sekundární pohyb)
  ctx.beginPath(); ctx.moveTo(-24, -128); ctx.quadraticCurveTo(-34 + Math.sin(t * 9 + 1) * 8 * (run ? 1 : 0.35), -90, -28 + Math.sin(t * 9) * 10 * (run ? 1 : 0.3), -58);
  ctx.strokeStyle = '#d7f7ff'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  // přední ruka
  {
    const sx = 10, sy = -132;
    if (holdPhone && !run) {
      // ruka s telefonem napřed
      const hx = 62, hy = -78 + Math.sin(phase * 2) * 3;
      limb(ctx, [[sx, sy], [46, -112], [hx, hy]], 34, TEAL, { outline: '#070b1b', outlineW: 3.5 });
      ctx.save(); ctx.translate(hx + 8, hy + 12); ctx.rotate(0.18);
      fillRR(ctx, -16, -38, 32, 60, 7, '#060912', '#2d4668', 2.5);
      fillRR(ctx, -12, -34, 24, 52, 5, 'rgba(56,232,255,0.35)');
      fillCircle(ctx, -4, 20, 14, SKIN); fillCircle(ctx, 8, 8, 12, SKIN);
      glow(ctx, 0, -8, 90, rim, 0.36, 'screen');
      ctx.restore();
    } else {
      const a = run ? 0.95 * Math.sin(phase) : 0.45 * Math.sin(phase);
      const ex = sx + 54 * Math.sin(a), ey = sy + 54 * Math.cos(a);
      const fa = a + (run ? 1.25 : 0.35) + (run ? Math.max(0, Math.sin(phase)) * 0.3 : 0);
      const wx = ex + 48 * Math.sin(fa), wy = ey + 48 * Math.cos(fa);
      limb(ctx, [[sx, sy], [ex, ey], [wx, wy]], 34, TEAL, { outline: '#070b1b', outlineW: 3.5 });
      fillCircle(ctx, wx, wy, 17, SKIN);
    }
  }
  // hlava
  ctx.save(); ctx.translate(16, -188); ctx.rotate((lookBack > 0 ? -0.62 * lookBack : 0) + 0.03 * Math.sin(phase * 2));
  drawFaceSide(ctx, 0, 0, 54, { lookX: lookBack > 0.5 ? -0.6 * lookBack : lookX, lookY, blink, mouth, smile, brow, rim, hairSway: Math.sin(t * 8) * 0.05 * (run ? 1 : 0.3) + (run ? -0.06 : 0) });
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

// zadní pohled (chodba, dveře)
function drawAdamBack(ctx, x, y, s, o = {}) {
  const { t = 0, phase = 0, walking = 0, rim = '#38e8ff', headTurn = 0, tilt = 0, phoneGlow = 0, handReach = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bob = -Math.abs(Math.sin(phase)) * 6 * walking;
  softEllipse(ctx, 0, 6, 110, 22, '#000000', 0.5);
  for (const side of [-1, 1]) {
    const lift = Math.max(0, Math.sin(phase + (side === -1 ? 0 : Math.PI))) * 20 * walking;
    const hx = side * 28, hy = -172 + bob, kx = side * 31, ky = -92 - lift * 0.35, fx = side * 33, fy = -8 - lift;
    limb(ctx, [[hx, hy], [kx, ky], [fx, fy]], 40, side === -1 ? JEANS_D : JEANS, { outline: '#070b1b', outlineW: 3 });
    fillRR(ctx, fx - 28, fy - 14, 56, 24, 11, side === 1 ? '#dfe6f3' : '#b9c2d6', '#070b1b', 3.5);
  }
  ctx.save(); ctx.translate(0, bob);
  // ruce
  const sw = Math.sin(phase) * 12 * walking;
  limb(ctx, [[-58, -286], [-80, -226 + sw], [-76, -164 + sw * 1.2]], 36, TEAL_D, { outline: '#070b1b', outlineW: 3.5 });
  fillCircle(ctx, -76, -158 + sw * 1.2, 17, SKIN_D);
  if (handReach > 0) {
    const rx = lerp(66, 96, handReach), ry = lerp(-160, -238, handReach);
    limb(ctx, [[58, -286], [88, -238], [rx, ry]], 36, TEAL, { outline: '#070b1b', outlineW: 3.5 });
    fillCircle(ctx, rx + 6, ry - 4, 18, SKIN);
  } else {
    limb(ctx, [[58, -286], [82, -226 - sw], [80, -164 - sw * 1.2]], 36, TEAL, { outline: '#070b1b', outlineW: 3.5 });
    fillCircle(ctx, 80, -158 - sw * 1.2, 17, SKIN_D);
  }
  // mikina zezadu
  ctx.beginPath();
  ctx.moveTo(-64, -294); ctx.quadraticCurveTo(-78, -240, -72, -152); ctx.lineTo(72, -152); ctx.quadraticCurveTo(78, -240, 64, -294);
  ctx.quadraticCurveTo(34, -318, 0, -318); ctx.quadraticCurveTo(-34, -318, -64, -294); ctx.closePath();
  const tg = ctx.createLinearGradient(-70, -310, 70, -150);
  tg.addColorStop(0, TEAL_L); tg.addColorStop(0.55, TEAL); tg.addColorStop(1, TEAL_D);
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = '#070b1b'; ctx.lineWidth = 4; ctx.stroke();
  fillRR(ctx, -70, -174, 140, 25, 8, TEAL_D, '#070b1b', 3.5);
  // batoh
  ctx.save(); ctx.translate(0, -230); ctx.rotate(Math.sin(phase) * 0.03 * walking);
  fillRR(ctx, -54, -62, 108, 124, 28, PACK, '#070b1b', 4);
  fillRR(ctx, -48, -56, 96, 42, 22, PACK_D, '#070b1b', 3.5);
  fillRR(ctx, -26, 4, 52, 34, 10, PACK_D, 'rgba(7,11,27,0.5)', 2.5);
  line(ctx, -34, -22, -36, 40, rgba(rim, 0.45), 5);
  ctx.restore();
  // kapuce
  ctx.beginPath(); ctx.ellipse(0, -306, 58, 28, 0, 0, Math.PI * 2); ctx.fillStyle = TEAL_D; ctx.fill(); ctx.strokeStyle = '#070b1b'; ctx.lineWidth = 4; ctx.stroke();
  // hlava zezadu
  ctx.save(); ctx.translate(headTurn * 12, -354 + 3 * Math.sin(t * 1.7)); ctx.rotate(tilt);
  fillCircle(ctx, -52, 6, 14, SKIN_D); fillCircle(ctx, 52, 6, 14, SKIN_D);
  ctx.beginPath(); ctx.ellipse(0, 0, 58, 63, 0, 0, Math.PI * 2); ctx.fillStyle = SKIN_D; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-60, 6); ctx.bezierCurveTo(-66, -52, -34, -70, 0, -70); ctx.bezierCurveTo(34, -70, 66, -52, 60, 6);
  ctx.quadraticCurveTo(52, 38, 34, 46); ctx.lineTo(26, 28); ctx.lineTo(14, 50); ctx.lineTo(2, 30); ctx.lineTo(-12, 50); ctx.lineTo(-24, 30); ctx.lineTo(-38, 46); ctx.quadraticCurveTo(-52, 38, -60, 6); ctx.closePath();
  const hg = ctx.createLinearGradient(-50, -70, 50, 50); hg.addColorStop(0, '#1c2850'); hg.addColorStop(0.5, HAIR); hg.addColorStop(1, '#070a18');
  ctx.fillStyle = hg; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-40, -34); ctx.quadraticCurveTo(0, -58, 40, -34); ctx.strokeStyle = 'rgba(92,122,205,0.45)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
  ctx.restore();
  if (phoneGlow > 0) softEllipse(ctx, 50, -200, 150, 260, rim, 0.15 * phoneGlow, 'screen');
  ctx.restore();
}

// židle – základna
function drawChairBase(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#0a0d1c'; ctx.lineWidth = 22; ctx.lineCap = 'round';
  for (const dx of [-150, -70, 70, 150]) { ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(dx, -8); ctx.stroke(); }
  ctx.strokeStyle = '#283154'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const dx of [-150, -70, 70, 150]) { ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(dx * 0.95, -11); ctx.stroke(); }
  fillCircle(ctx, -150, -8, 12, '#0b0f20'); fillCircle(ctx, -70, -8, 12, '#0b0f20'); fillCircle(ctx, 70, -8, 12, '#0b0f20'); fillCircle(ctx, 150, -8, 12, '#0b0f20');
  fillRR(ctx, -16, -200, 32, 138, 12, '#222a4c', '#070b1b', 4);
  // plynová páka
  ctx.strokeStyle = '#11162d'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-10, -150); ctx.lineTo(60, -150); ctx.stroke();
  ctx.restore();
}

// sedící Adam zepředu (otočený do místnosti)
function drawAdamSittingFront(ctx, x, y, s, o = {}) {
  const { t = 0, blink = 0, lookX = 0, lookY = 0, brow = 0.25, smile = 0.35, mouth = 0, phoneUp = 1, rim = '#38e8ff', headTurn = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // opěradlo židle
  fillRR(ctx, -118, -500, 236, 360, 46, '#2a2352', '#070b1b', 5);
  fillRR(ctx, -96, -474, 192, 120, 30, '#3b3070', null);
  fillRR(ctx, -96, -330, 192, 150, 30, '#241e48', null);
  // opěrky
  fillRR(ctx, -176, -296, 62, 28, 12, '#1a1638', '#070b1b', 4); fillRR(ctx, 114, -296, 62, 28, 12, '#1a1638', '#070b1b', 4);
  // sedák
  fillRR(ctx, -130, -218, 260, 62, 24, '#32285e', '#070b1b', 5);
  // nohy
  for (const side of [-1, 1]) {
    const kx = side * 62, ky = -206, fx = side * 76, fy = -14 + (side === -1 ? 4 : 0);
    limb(ctx, [[side * 34, -218], [kx, ky], [fx, fy]], 46, side === -1 ? JEANS_D : JEANS, { outline: '#070b1b', outlineW: 4 });
    // bota
    ctx.save(); ctx.translate(fx, fy + 8); ctx.scale(side * -0.9, 1);
    ctx.beginPath(); ctx.moveTo(-34, -16); ctx.quadraticCurveTo(-8, -32, 18, -18); ctx.quadraticCurveTo(38, -8, 48, 8); ctx.lineTo(-36, 8); ctx.closePath();
    ctx.fillStyle = '#e8edf8'; ctx.fill(); ctx.strokeStyle = '#070b1b'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = rim; ctx.fillRect(-30, 2, 74, 5);
    ctx.restore();
  }
  // trup
  ctx.save(); ctx.translate(0, 2 * Math.sin(t * 1.5));
  ctx.beginPath();
  ctx.moveTo(-64, -214); ctx.quadraticCurveTo(-78, -280, -62, -356); ctx.quadraticCurveTo(-30, -382, 0, -382);
  ctx.quadraticCurveTo(30, -382, 62, -356); ctx.quadraticCurveTo(78, -280, 64, -214); ctx.closePath();
  const tg = ctx.createLinearGradient(-70, -370, 65, -210);
  tg.addColorStop(0, TEAL_L); tg.addColorStop(0.5, TEAL); tg.addColorStop(1, TEAL_D);
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = '#070b1b'; ctx.lineWidth = 4.5; ctx.stroke();
  fillRR(ctx, -66, -232, 132, 26, 8, TEAL_D, '#070b1b', 3.5);
  line(ctx, 0, -374, 0, -238, 'rgba(7,28,42,0.5)', 3.5);
  line(ctx, -14, -368, -20, -320, '#d7f7ff', 4); line(ctx, 14, -368, 20, -320, '#d7f7ff', 4);
  // levá ruka na opěrce
  limb(ctx, [[-58, -350], [-104, -292], [-144, -280]], 38, TEAL_D, { outline: '#070b1b', outlineW: 4 });
  fillCircle(ctx, -148, -280, 18, SKIN);
  // pravá ruka s telefonem
  const ph = phoneUp;
  const hx = lerp(104, 92, ph), hy = lerp(-274, -300, ph);
  limb(ctx, [[58, -350], [114, -292], [hx, hy]], 38, TEAL, { outline: '#070b1b', outlineW: 4 });
  ctx.save(); ctx.translate(hx + 2, hy - 22); ctx.rotate(0.14);
  fillRR(ctx, -27, -52, 54, 92, 11, '#060912', '#36527a', 3);
  const sg = ctx.createLinearGradient(0, -48, 0, 36); sg.addColorStop(0, '#15355c'); sg.addColorStop(1, '#38c8ee');
  fillRR(ctx, -21, -46, 42, 80, 7, sg);
  E.outlinedText(ctx, '23:59', 0, 2, { font: 'PoppinsBold', size: 16, fill: '#eaffff', stroke: null, strokeW: 0 });
  fillCircle(ctx, 2, 46, 19, SKIN); fillCircle(ctx, -14, 52, 16, SKIN_D);
  glow(ctx, 0, -10, 170, rim, 0.5, 'screen');
  ctx.restore();
  // hlava
  ctx.save(); ctx.translate(headTurn * 16, -430); ctx.rotate(headTurn * 0.08);
  drawFaceFront(ctx, 0, 0, 62, { lookX, lookY, blink, mouth, smile, brow, rim });
  ctx.restore();
  ctx.restore();
  ctx.restore();
}
// sedící Adam zezadu (před otočením)
function drawAdamSittingBack(ctx, x, y, s, o = {}) {
  const { t = 0, rim = '#38e8ff' } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // nohy
  for (const side of [-1, 1]) {
    limb(ctx, [[side * 34, -218], [side * 70, -200], [side * 80, -14]], 46, side === -1 ? JEANS_D : JEANS, { outline: '#070b1b', outlineW: 4 });
    fillRR(ctx, side * 80 - 30, -22, 60, 24, 12, '#dfe6f3', '#070b1b', 4);
  }
  // trup
  ctx.beginPath(); ctx.moveTo(-66, -214); ctx.quadraticCurveTo(-80, -280, -64, -356); ctx.quadraticCurveTo(0, -388, 64, -356); ctx.quadraticCurveTo(80, -280, 66, -214); ctx.closePath();
  const tg = ctx.createLinearGradient(-70, -370, 65, -210); tg.addColorStop(0, TEAL_L); tg.addColorStop(0.6, TEAL); tg.addColorStop(1, TEAL_D);
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = '#070b1b'; ctx.lineWidth = 4.5; ctx.stroke();
  // opěradlo židle před ním
  fillRR(ctx, -122, -506, 244, 356, 48, '#2a2352', '#070b1b', 5);
  fillRR(ctx, -98, -480, 196, 112, 30, '#3b3070', null);
  fillRR(ctx, -98, -342, 196, 150, 30, '#241e48', null);
  fillRR(ctx, -150, -196, 300, 54, 22, '#32285e', '#070b1b', 5);
  fillRR(ctx, -176, -290, 62, 28, 12, '#1a1638', '#070b1b', 4); fillRR(ctx, 114, -290, 62, 28, 12, '#1a1638', '#070b1b', 4);
  // hlava zezadu nad opěradlem
  ctx.save(); ctx.translate(0, -452 + 2 * Math.sin(t * 1.5));
  fillCircle(ctx, -52, 6, 14, SKIN_D); fillCircle(ctx, 52, 6, 14, SKIN_D);
  ctx.beginPath(); ctx.ellipse(0, 0, 58, 63, 0, 0, Math.PI * 2); ctx.fillStyle = SKIN_D; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-60, 6); ctx.bezierCurveTo(-66, -52, -34, -70, 0, -70); ctx.bezierCurveTo(34, -70, 66, -52, 60, 6);
  ctx.quadraticCurveTo(52, 38, 34, 46); ctx.lineTo(26, 28); ctx.lineTo(14, 50); ctx.lineTo(2, 30); ctx.lineTo(-12, 50); ctx.lineTo(-24, 30); ctx.lineTo(-38, 46); ctx.quadraticCurveTo(-52, 38, -60, 6); ctx.closePath();
  const hg = ctx.createLinearGradient(-50, -70, 50, 50); hg.addColorStop(0, '#1c2850'); hg.addColorStop(0.5, HAIR); hg.addColorStop(1, '#070a18');
  ctx.fillStyle = hg; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-40, -34); ctx.quadraticCurveTo(0, -58, 40, -34); ctx.strokeStyle = 'rgba(92,122,205,0.45)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
  ctx.restore();
}

module.exports = {
  SKIN, SKIN_D, HAIR, TEAL, TEAL_L, TEAL_D, JEANS, JEANS_D, PACK, PACK_D,
  blinkVal, drawFaceFront, drawFaceSide, drawAdamFront, drawAdamSide, drawAdamBack, drawChairBase, drawAdamSittingFront, drawAdamSittingBack, sneaker,
};

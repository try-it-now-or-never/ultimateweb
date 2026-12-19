'use strict';
/* „Nechoď domů“ – scény s telefonem: uzamčená obrazovka (hook/loop) a odeslání zprávy. */
const E = require('./engine');
const { W, H, clamp, lerp, seg, bump, E: ease, rgba, lg, rg, rr, fillRR, circle, fillCircle, ellipse, softEllipse, glow, line, outlinedText, gradientText, particles, drawVignette } = E;
const A = require('./adam');

function drawBokeh(ctx, t, seed, colors) {
  const r = E.rng(seed);
  for (let i = 0; i < 14; i++) {
    const x = r() * W, y = 200 + r() * (H - 200), rad = 90 + r() * 240;
    glow(ctx, x + Math.sin(t * 0.25 + i) * 30, y + Math.cos(t * 0.2 + i * 2) * 20, rad, colors[i % colors.length], 0.12 + 0.08 * Math.sin(t * 0.7 + i), 'screen');
  }
}

function drawPhoneLock(ctx, T, o = {}) {
  const { ending = false, t = T } = o;
  // pozadí – noční město v bokehu
  ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#05081a'], [0.55, '#101334'], [1, '#070915']]); ctx.fillRect(0, 0, W, H);
  drawBokeh(ctx, t, 31, ['#38e8ff', '#ff3b8d', '#ffb347', '#6d5bff']);
  fillCircle(ctx, 900, 260, 250, 'rgba(255,255,255,0.03)');

  // zapnutí displeje
  let e = 0.18 + 0.82 * ease.outCubic(seg(T, 0.1, 0.5));
  let notifA = 1;
  if (ending) {
    e = clamp(e);
    if (T > 2.1) e = lerp(1, 0.18, ease.inOutCubic(seg(T, 2.1, 2.55)));
    notifA = 1 - ease.inCubic(seg(T, 2.0, 2.32));
  }
  const buzz = bump(T, 0.3, 0.24) + bump(T, 0.62, 0.2) + bump(T, 1.78, 0.26);
  const zoom = ending ? 1 : 1 + 0.16 * ease.inOutCubic(seg(T, 2.38, 3.0));
  const flash = ending ? 0 : seg(T, 2.82, 3.0);

  ctx.save();
  ctx.translate(540, 690); ctx.rotate(-0.04 + 0.008 * Math.sin(t * 0.8)); ctx.scale(zoom, zoom);
  ctx.translate(Math.sin(t * 95) * 7 * buzz, 0);

  // ruka v pozadí (dlaň + předloktí zleva dole)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-334, 630); ctx.bezierCurveTo(-356, 780, -296, 980, -232, 1140); ctx.lineTo(-196, 1360); ctx.lineTo(190, 1360); ctx.lineTo(232, 1140); ctx.bezierCurveTo(306, 980, 342, 780, 330, 615); ctx.closePath();
  ctx.fillStyle = lg(ctx, -300, 620, 250, 1250, [[0, '#c98d72'], [0.45, '#a96b60'], [1, '#6e4250']]); ctx.fill();
  ctx.strokeStyle = '#341b28'; ctx.lineWidth = 5; ctx.stroke();
  // jemné rýhy dlaně
  ctx.strokeStyle = 'rgba(60,28,38,0.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-210, 1000); ctx.quadraticCurveTo(-40, 1060, 150, 990); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-150, 1090); ctx.quadraticCurveTo(0, 1130, 170, 1080); ctx.stroke();
  softEllipse(ctx, -150, 860, 150, 240, '#f3c4a4', 0.2, 'screen');
  // tmavý rukáv mikiny
  fillRR(ctx, -220, 1150, 440, 260, 40, '#15203e', '#05070f', 6);
  for (let i = 0; i < 9; i++) line(ctx, -190 + i * 46, 1180, -196 + i * 46, 1290, 'rgba(110,140,210,0.18)', 5);
  // prsty obepínající pravý okraj
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.translate(312, 170 + i * 118); ctx.rotate(-0.06 + i * 0.035);
    fillRR(ctx, 0, -46, 118 - i * 4, 92, 46, '#c98c70', '#3a1f2a', 5);
    fillRR(ctx, 34, -22, 48, 44, 22, 'rgba(245,205,180,0.28)', null);
    ctx.restore();
  }
  ctx.restore();

  // tělo telefonu
  ctx.save();
  ctx.shadowColor = 'rgba(56,232,255,0.5)'; ctx.shadowBlur = 70 + 60 * buzz;
  fillRR(ctx, -332, -587, 664, 1174, 76, '#05070f', 'rgba(110,150,255,0.42)', 4);
  ctx.restore();
  fillRR(ctx, -322, -577, 644, 1154, 68, '#0b0f1f', null);
  fillRR(ctx, -28, -600, 14, 42, 6, '#1c2747', null); fillRR(ctx, 336, -380, 10, 90, 5, '#1c2747', null);

  // displej
  ctx.save();
  rr(ctx, -312, -567, 624, 1134, 56); ctx.clip();
  // tapeta
  ctx.fillStyle = lg(ctx, -312, -567, 312, 567, [[0, '#1b1c62'], [0.42, '#4a1e7a'], [0.75, '#1c2a78'], [1, '#0a1034']]); ctx.fillRect(-312, -567, 624, 1134);
  softEllipse(ctx, -180, -120, 420, 420, '#38e8ff', 0.4, 'screen');
  softEllipse(ctx, 220, 240, 460, 460, '#ff3b8d', 0.36, 'screen');
  softEllipse(ctx, 40, -420, 360, 240, '#8a5bff', 0.32, 'screen');
  ctx.save(); ctx.globalAlpha = 0.12; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-312, -200 + i * 95); ctx.bezierCurveTo(-80, -280 + i * 95, 120, -60 + i * 95, 312, -160 + i * 95); ctx.stroke(); }
  ctx.restore();
  // jemné kapky na skle
  const rr2 = E.rng(9);
  for (let i = 0; i < 22; i++) {
    const x = -300 + rr2() * 600, y = -560 + rr2() * 1100, rad = 5 + rr2() * 12;
    fillCircle(ctx, x, y, rad, 'rgba(190,235,255,0.12)'); fillCircle(ctx, x - rad * 0.3, y - rad * 0.3, rad * 0.3, 'rgba(255,255,255,0.35)');
    ctx.strokeStyle = 'rgba(190,235,255,0.09)'; ctx.lineWidth = rad * 0.7; ctx.beginPath(); ctx.moveTo(x, y + rad); ctx.lineTo(x, y + rad + 30 + rr2() * 80); ctx.stroke();
  }
  // obsah uzamčené obrazovky
  ctx.save(); ctx.globalAlpha = clamp(e);
  // zámek
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -448, 15, Math.PI, 0); ctx.stroke();
  fillRR(ctx, -21, -448, 42, 32, 8, 'rgba(255,255,255,0.85)');
  outlinedText(ctx, 'pátek 13. prosince', 0, -386, { font: 'PoppinsMedium', size: 29, fill: 'rgba(255,255,255,0.86)', stroke: null, strokeW: 0, letterSpacing: 0.5 });
  const tg = ctx.createLinearGradient(0, -360, 0, -190); tg.addColorStop(0, '#ffffff'); tg.addColorStop(1, '#bfeaff');
  ctx.save(); ctx.shadowColor = 'rgba(56,232,255,0.55)'; ctx.shadowBlur = 34;
  ctx.font = '172px PoppinsExtraBold'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '-6px';
  ctx.fillStyle = tg; ctx.fillText('23:59', 0, -282);
  ctx.restore();
  outlinedText(ctx, 'Praha  ·  3 °C  ·  déšť', 0, -178, { font: 'PoppinsMedium', size: 25, fill: 'rgba(255,255,255,0.55)', stroke: null, strokeW: 0 });
  // spodní zkratky
  for (const sx of [-188, 188]) { fillCircle(ctx, sx, 498, 60, 'rgba(255,255,255,0.13)'); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 5; ctx.stroke(); }
  // baterie
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3; fillRR(ctx, 236, -552, 40, 20, 5, null, 'rgba(255,255,255,0.65)', 3); fillRR(ctx, 240, -548, 18, 12, 2, '#ff5d6c');
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '24px PoppinsBold'; ctx.textAlign = 'right'; ctx.fillText('23:59', 224, -532);
  ctx.restore();

  // oznámení
  const slideIn = ease.outBack(seg(T, 0.42, 0.86), 1.25);
  const cardY = lerp(-420, -136, slideIn);
  const ca = clamp(seg(T, 0.42, 0.56)) * notifA;
  if (ca > 0.01) {
    ctx.save(); ctx.globalAlpha = ca;
    ctx.translate(0, cardY);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
    fillRR(ctx, -288, 0, 576, 248, 44, '#f6f8ff'); ctx.restore();
    // ikona aplikace
    const ig = ctx.createLinearGradient(-250, 26, -178, 98); ig.addColorStop(0, '#34d399'); ig.addColorStop(1, '#0ea5e9');
    fillRR(ctx, -252, 28, 74, 74, 20, ig);
    fillRR(ctx, -232, 48, 38, 28, 9, '#ffffff'); fillPolyTriangle(ctx, -218, 72, -206, 72, -206, 86, '#ffffff');
    fillCircle(ctx, -186, 34, 13, '#ff3b5c'); outlinedText(ctx, '1', -186, 35, { font: 'PoppinsBold', size: 18, fill: '#fff', stroke: null, strokeW: 0 });
    outlinedText(ctx, 'ZPRÁVY', -160, 52, { font: 'PoppinsBold', size: 23, fill: '#6b7592', stroke: null, strokeW: 0, align: 'left', letterSpacing: 1.5 });
    outlinedText(ctx, 'teď', 252, 52, { font: 'PoppinsMedium', size: 23, fill: '#8a93ac', stroke: null, strokeW: 0, align: 'right' });
    // odesílatel JÁ
    outlinedText(ctx, 'JÁ', -256, 134, { font: 'PoppinsExtraBold', size: 43, fill: '#ff3b8d', stroke: null, strokeW: 0, align: 'left' });
    outlinedText(ctx, '·  moje číslo', -192, 137, { font: 'PoppinsMedium', size: 23, fill: '#8a93ac', stroke: null, strokeW: 0, align: 'left' });
    outlinedText(ctx, 'Nechoď domů.', -254, 198, { font: 'PoppinsExtraBold', size: 49, fill: '#0d1226', stroke: null, strokeW: 0, align: 'left' });
    // červený pruh pozornosti
    fillRR(ctx, -288, 0, 12, 248, 6, '#ff3b8d');
    ctx.restore();
  }
  // šum displeje
  if (e < 0.98) { ctx.fillStyle = `rgba(2,4,14,${(1 - e) * 0.94})`; ctx.fillRect(-312, -567, 624, 1134); }
  // odlesk skla
  ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(-312, -430); ctx.lineTo(120, -567); ctx.lineTo(260, -567); ctx.lineTo(-312, -250); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.restore();

  // vibrační oblouky
  if (buzz > 0.03) {
    ctx.save(); ctx.strokeStyle = rgba('#38e8ff', 0.75 * buzz); ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
      ctx.beginPath(); ctx.arc(0, 0, 430 + k * 34, side === 1 ? -0.36 : Math.PI - 0.36, side === 1 ? 0.36 : Math.PI + 0.36); ctx.stroke();
    }
    ctx.restore();
  }
  // palec přes spodní levý roh
  ctx.save(); ctx.translate(-262 + Math.sin(t * 1.2) * 3, 470); ctx.rotate(-0.42);
  fillRR(ctx, -52, -88, 104, 190, 50, '#d19675', '#3a1f2a', 5);
  fillRR(ctx, -30, -64, 50, 70, 24, 'rgba(250,215,190,0.3)');
  ctx.restore();
  ctx.restore();

  drawVignette(ctx, 0.72, '0,0,0', 0.5);
  E.drawGrain(ctx, t, 0.08);
  if (flash > 0) E.flashOverlay(ctx, flash * 0.95, '#9ff4ff');
}
function fillPolyTriangle(ctx, x1, y1, x2, y2, x3, y3, color) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

/* Odeslání zprávy – T 0..3.4 (od 28.0 s do 31.4 s) */
function drawPhoneSend(ctx, T, t) {
  ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#070b22'], [0.5, '#151238'], [1, '#060816']]); ctx.fillRect(0, 0, W, H);
  drawBokeh(ctx, t, 47, ['#38e8ff', '#ff3b8d', '#6d5bff']);
  const press = bump(T, 1.18, 0.16);
  const sent = T >= 1.16;
  const sendP = ease.outBack(seg(T, 1.16, 1.46), 1.6);
  const typed = Math.floor(seg(T, 0.3, 0.92) * 12 + 0.001);
  const text = 'Nechoď domů.'.slice(0, clamp(typed, 0, 12));
  const dark = ease.inOutCubic(seg(T, 2.15, 2.85)); // přechod k loopu

  ctx.save();
  ctx.translate(548 + Math.sin(t * 0.9) * 4, 700); ctx.rotate(0.045 + 0.008 * Math.sin(t * 0.7));
  // dlaň vpravo dole
  ctx.save();
  ctx.beginPath(); ctx.moveTo(300, 260); ctx.quadraticCurveTo(520, 520, 470, 1080); ctx.lineTo(-80, 1080); ctx.quadraticCurveTo(250, 860, 330, 480); ctx.closePath();
  ctx.fillStyle = lg(ctx, 250, 300, 420, 1000, [[0, '#c98c70'], [0.6, '#9d6058'], [1, '#6d4250']]); ctx.fill(); ctx.strokeStyle = '#341b27'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
  // telefon
  ctx.save(); ctx.shadowColor = 'rgba(56,232,255,0.45)'; ctx.shadowBlur = 70;
  fillRR(ctx, -316, -568, 632, 1136, 74, '#05070f', 'rgba(110,150,255,0.42)', 4); ctx.restore();
  ctx.save(); rr(ctx, -300, -552, 600, 1104, 58); ctx.clip();
  ctx.fillStyle = lg(ctx, 0, -552, 0, 552, [[0, '#10183a'], [0.55, '#131b40'], [1, '#0a0f28']]); ctx.fillRect(-300, -552, 600, 1104);
  softEllipse(ctx, -220, -520, 380, 300, '#38e8ff', 0.22, 'screen'); softEllipse(ctx, 250, 540, 360, 300, '#ff3b8d', 0.16, 'screen');
  // hlavička
  ctx.fillStyle = 'rgba(9,14,36,0.86)'; ctx.fillRect(-300, -552, 600, 138);
  line(ctx, -300, -414, 300, -414, 'rgba(120,160,255,0.22)', 2);
  // zpět
  ctx.strokeStyle = '#8feaff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-246, -506); ctx.lineTo(-270, -482); ctx.lineTo(-246, -458); ctx.stroke();
  // avatar
  fillCircle(ctx, -70, -482, 35, '#1a8ba0'); ctx.strokeStyle = '#8feaff'; ctx.lineWidth = 4; ctx.stroke();
  outlinedText(ctx, 'J', -70, -480, { font: 'PoppinsExtraBold', size: 36, fill: '#eafcff', stroke: null, strokeW: 0 });
  outlinedText(ctx, 'JÁ', -20, -496, { font: 'PoppinsExtraBold', size: 38, fill: '#ffffff', stroke: null, strokeW: 0, align: 'left' });
  outlinedText(ctx, 'online', -20, -458, { font: 'PoppinsMedium', size: 23, fill: '#58e6a8', stroke: null, strokeW: 0, align: 'left' });
  outlinedText(ctx, '23:59', 250, -480, { font: 'PoppinsBold', size: 28, fill: '#9fb1d8', stroke: null, strokeW: 0, align: 'right' });
  // dřívější konverzace
  fillRR(ctx, -8, -404, 256, 64, 26, 'rgba(40,150,210,0.34)');
  outlinedText(ctx, 'Přijdu v 10.', 120, -372, { font: 'PoppinsMedium', size: 29, fill: '#dff7ff', stroke: null, strokeW: 0 });
  fillRR(ctx, -264, -336, 152, 62, 26, 'rgba(255,255,255,0.09)', 'rgba(255,255,255,0.12)', 2);
  outlinedText(ctx, 'Dobře.', -188, -305, { font: 'PoppinsMedium', size: 29, fill: '#c9d4f0', stroke: null, strokeW: 0 });
  fillRR(ctx, -264, -268, 356, 70, 28, 'rgba(255,255,255,0.09)', 'rgba(255,255,255,0.12)', 2);
  outlinedText(ctx, 'Už jsi doma?', -238, -233, { font: 'PoppinsMedium', size: 30, fill: '#c9d4f0', stroke: null, strokeW: 0, align: 'left' });
  // odeslaná bublina (pokud odesláno)
  if (sent) {
    const by = lerp(430, -128, sendP);
    const bx = lerp(-270, -44, sendP);
    ctx.save(); ctx.translate(bx, by); ctx.scale(lerp(0.5, 1, sendP), lerp(0.5, 1, sendP));
    const bg = lg(ctx, 0, -45, 0, 45, [[0, '#39d5ef'], [1, '#1485d8']]);
    fillRR(ctx, -210, -46, 420, 92, 32, bg);
    fillPolyTriangle(ctx, 196, 6, 228, 28, 184, 40, '#1485d8');
    outlinedText(ctx, 'Nechoď domů.', 0, 2, { font: 'PoppinsExtraBold', size: 42, fill: '#041326', stroke: null, strokeW: 0 });
    ctx.restore();
  }
  // čas a doručení
  if (T > 1.5) {
    const a = clamp(seg(T, 1.5, 1.75));
    ctx.save(); ctx.globalAlpha = a;
    outlinedText(ctx, 'Odesláno  ·  23:59  ✓✓', -242, -62, { font: 'PoppinsMedium', size: 24, fill: '#7ef0ff', stroke: null, strokeW: 0, align: 'left' });
    ctx.restore();
  }
  // „píše…“ tečky před odesláním
  if (!sent && T > 1.0) {
    for (let i = 0; i < 3; i++) { const a = 0.4 + 0.6 * Math.abs(Math.sin(T * 8 + i * 0.7)); fillCircle(ctx, 130 + i * 26, 80, 8, `rgba(160,200,255,${a})`); }
  }
  // input bar
  const iy = 466;
  if (dark < 0.8) {
    ctx.save(); ctx.globalAlpha = 1 - dark;
    fillRR(ctx, -282, iy - 36, 564, 74, 37, 'rgba(255,255,255,0.09)', 'rgba(255,255,255,0.18)', 2.5);
    if (!sent) {
      ctx.save(); rr(ctx, -268, iy - 28, 440, 58, 29); ctx.clip();
      outlinedText(ctx, text || 'Zpráva…', -250, iy + 3, { font: 'PoppinsMedium', size: 31, fill: text ? '#ffffff' : 'rgba(160,180,220,0.5)', stroke: null, strokeW: 0, align: 'left' });
      if (Math.floor(t * 3) % 2 === 0) ctx.fillStyle = '#8feaff', ctx.fillRect(-250 + ctx.measureText(text).width + 6, iy - 20, 4, 42);
      ctx.restore();
    } else {
      outlinedText(ctx, 'Zpráva…', -252, iy + 3, { font: 'PoppinsMedium', size: 31, fill: 'rgba(160,180,220,0.4)', stroke: null, strokeW: 0, align: 'left' });
    }
    // tlačítko odeslat
    const bx = 246, by = iy;
    const bg = sent ? '#243456' : lg(ctx, bx - 34, by - 34, bx + 34, by + 34, [[0, '#56e8ff'], [1, '#1d8de0']]);
    fillCircle(ctx, bx, by, 36 - press * 4, bg);
    ctx.strokeStyle = sent ? '#6f86b5' : '#041326'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by + 15); ctx.lineTo(bx, by - 15); ctx.moveTo(bx - 14, by - 1); ctx.lineTo(bx, by - 16); ctx.lineTo(bx + 14, by - 1); ctx.stroke();
    ctx.restore();
  }
  // klávesnice (jen náznak)
  if (!sent) {
    ctx.save(); ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#080d22'; ctx.fillRect(-300, 540, 600, 140);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) fillRR(ctx, -278 + c * 71, 556 + r * 44, 58, 34, 9, 'rgba(255,255,255,0.13)');
    ctx.restore();
  }
  // potvrzení „Odesláno“
  if (T > 1.2 && T < 2.1) {
    const a = bump(T, 1.38, 0.28);
    ctx.save(); ctx.globalAlpha = a * 0.95; fillCircle(ctx, 0, 120, 78 + 18 * (1 - a), 'rgba(10,22,40,0.75)'); ctx.strokeStyle = '#6ff2c2'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = '#6ff2c2'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-28, 120); ctx.lineTo(-6, 144); ctx.lineTo(34, 96); ctx.stroke(); ctx.restore();
  }
  // ztmavení displeje
  if (dark > 0) { ctx.fillStyle = `rgba(2,4,14,${dark})`; ctx.fillRect(-300, -552, 600, 1104); }
  ctx.restore();

  // palec
  ctx.save();
  ctx.translate(lerp(430, 248, ease.inOutCubic(seg(T, 0.35, 1.1))) - press * 6, lerp(760, 506, ease.inOutCubic(seg(T, 0.35, 1.1))) + press * 10);
  ctx.rotate(-0.5);
  fillRR(ctx, -54, -110, 112, 230, 54, '#d59a78', '#3a1f2a', 5);
  fillRR(ctx, -30, -86, 54, 82, 26, 'rgba(252,220,196,0.32)');
  ctx.restore();
  ctx.restore();
  drawVignette(ctx, 0.7, '0,0,0', 0.5);
  E.drawGrain(ctx, t, 0.07);
  if (dark > 0) { ctx.fillStyle = `rgba(3,5,14,${dark})`; ctx.fillRect(0, 0, W, H); }
}

module.exports = { drawPhoneLock, drawPhoneSend, drawBokeh };

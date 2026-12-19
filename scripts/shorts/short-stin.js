'use strict';
/* SHORT 2 – „Stín, který mě předběhl“ (36 s, 1080×1920, 30 fps)
 * Magický podvečer: Matějův stín se odtrhne, vede ho nočním městem do nemocnice
 * a tam ho přivede zpátky k životu. Ráno ho stín znovu předběhne – smyčka.
 * Spuštění: node render.js stin keys|sheet|frame --t 12.5|final
 */
const E = require('./lib/engine');
const { W, H, seg, bump, clamp, lerp, E: ease, rgba, lg, rg, rr, fillRR, circle, fillCircle, softEllipse, glow, line, limb, outlinedText, drawVignette } = E;
const M = require('./lib/matej');
const OA = require('./lib/stin-outside-a');
const OB = require('./lib/stin-outside-b');
const I = require('./lib/stin-inside');

const duration = 36.0;
const keyTimes = [0.45, 1.8, 3.5, 5.6, 8.2, 10.6, 12.7, 16.0, 18.7, 21.0, 24.1, 27.0, 30.7, 32.5, 34.2];
const keyLabels = [
  'hook – stín se odtrhne', 'stín utíká a mává', 'honička zlatým městem', 'stín ukazuje „Pojď!“', 'nemocnice za soumraku', 'stín se chystá do dveří', 'chodba – dveře 208',
  'pokoj 208 – v posteli ležím já', 'máma u postele', 'A TEĎ…', 'probuzení', 'objetí – „Probudil jsem se.“', 'ráno před nemocnicí', 'stín mává, Matěj mává zpět', 'znovu na cestě – smyčka',
];
const CAPS = [
  { t0: 0.15, t1: 2.35, text: 'Můj stín mě *předběhl*.', y: 288, size: 92, accent: '#ffd166' },
  { t0: 2.66, t1: 4.86, text: 'Byl vždycky o *krok napřed*.', y: 288, size: 84, accent: '#ffd166' },
  { t0: 4.86, t1: 7.12, text: 'Přes most a přes trh.\nBez zastavení.', y: 300, size: 82, accent: '#ffd166' },
  { t0: 7.36, t1: 9.44, text: 'Vedl mě k *nemocnici*.', y: 300, size: 88, accent: '#ffd166' },
  { t0: 9.46, t1: 11.32, text: 'Sám bych tam nikdy nešel.', y: 300, size: 82, accent: '#ffd166' },
  { t0: 11.6, t1: 14.42, text: 'Zastavil se u dveří\n*208*.', y: 300, size: 92, accent: '#ffd166' },
  { t0: 15.1, t1: 18.8, text: 'A v posteli jsem ležel *já*.', y: 280, size: 82, accent: '#ffd166' },
  { t0: 23.85, t1: 25.35, text: 'Probudil jsem se.', y: 280, size: 92, accent: '#ffd166' },
  { t0: 25.65, t1: 28.95, text: 'A poprvé jsem svému stínu\n*poděkoval*.', y: 300, size: 82, accent: '#ffd166' },
  { t0: 29.45, t1: 31.25, text: 'Někdy je tvůj stín\n*o krok napřed*…', y: 292, size: 84, accent: '#ffd166' },
  { t0: 31.27, t1: 33.18, text: '…aby tě dovedl *zpátky*.', y: 292, size: 88, accent: '#ffd166' },
];

/* podpisová scéna A TEĎ – detail tváře a stínova ruka na rameni */
function sceneET(ctx, local, t) {
  const zoom = 1.02 + 0.05 * ease.inOutSine(seg(local, 0, 2.8));
  ctx.save(); ctx.translate(540, 900); ctx.scale(zoom, zoom); ctx.translate(-540, -900);
  // rozostřené pozadí pokoje
  I.sceneRoom(ctx, 5.2, t);
  ctx.fillStyle = 'rgba(22,10,38,0.62)'; ctx.fillRect(-100, -100, 1300, 2200);
  softEllipse(ctx, 800, 400, 700, 620, '#ffcf7a', 0.2, 'screen');
  // stín v pozadí vpravo
  ctx.save(); ctx.translate(830, 770);
  // ruka na rameni
  limb(ctx, [[10, 260], [-110, 280], [-210, 300]], 76, '#2b1752', { outline: '#150a2e', outlineW: 10 });
  fillCircle(ctx, -222, 302, 44, '#3d226e'); ctx.strokeStyle = '#150a2e'; ctx.lineWidth = 10; ctx.stroke();
  // tělo stínu
  ctx.beginPath(); ctx.moveTo(-160, 700); ctx.quadraticCurveTo(-190, 430, -110, 290); ctx.quadraticCurveTo(-30, 230, 60, 240); ctx.quadraticCurveTo(160, 270, 190, 420); ctx.quadraticCurveTo(220, 560, 190, 700); ctx.closePath();
  ctx.fillStyle = lg(ctx, -150, 240, 170, 700, [[0, '#3f2474'], [0.6, '#2b1752'], [1, '#1d0f3d']]); ctx.fill(); ctx.strokeStyle = '#150a2e'; ctx.lineWidth = 10; ctx.stroke();
  // hlava stína s rozcuchanými vlasy
  ctx.beginPath(); ctx.arc(0, 20, 150, 0, Math.PI * 2); ctx.fillStyle = '#331c64'; ctx.fill(); ctx.strokeStyle = '#150a2e'; ctx.lineWidth = 10; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-150, -20); ctx.lineTo(-176, -110); ctx.lineTo(-104, -80); ctx.lineTo(-96, -166); ctx.lineTo(-30, -112); ctx.lineTo(10, -188); ctx.lineTo(54, -118); ctx.lineTo(124, -160); ctx.lineTo(130, -84); ctx.lineTo(180, -92); ctx.lineTo(158, -10); ctx.quadraticCurveTo(120, -110, 10, -120); ctx.quadraticCurveTo(-100, -112, -150, -20); ctx.closePath();
  ctx.fillStyle = '#1b0d3b'; ctx.fill(); ctx.strokeStyle = '#150a2e'; ctx.lineWidth = 10; ctx.stroke();
  // zářící oči
  glow(ctx, -58, 24, 60, '#ffe6a8', 0.8, 'screen'); glow(ctx, 54, 24, 60, '#ffe6a8', 0.8, 'screen');
  ctx.beginPath(); ctx.ellipse(-58, 24, 22, 13, -0.1, 0, Math.PI * 2); ctx.fillStyle = '#fff3c9'; ctx.fill(); fillCircle(ctx, -54, 24, 7, '#2a1640');
  ctx.beginPath(); ctx.ellipse(54, 24, 22, 13, 0.1, 0, Math.PI * 2); ctx.fillStyle = '#fff3c9'; ctx.fill(); fillCircle(ctx, 58, 24, 7, '#2a1640');
  ctx.restore();
  // Matěj – velká tvář v popředí
  softEllipse(ctx, 430, 760, 360, 420, '#ffe1a0', 0.26, 'screen');
  // ramena – žlutá pláštěnka
  ctx.beginPath(); ctx.moveTo(110, 1640); ctx.quadraticCurveTo(150, 1300, 300, 1160); ctx.quadraticCurveTo(460, 1080, 640, 1170); ctx.quadraticCurveTo(780, 1270, 830, 1640); ctx.closePath();
  ctx.fillStyle = lg(ctx, 120, 1100, 800, 1600, [[0, '#ffe57a'], [0.5, '#ffcf3f'], [1, '#d98a1c']]); ctx.fill(); ctx.strokeStyle = '#3a1418'; ctx.lineWidth = 14; ctx.stroke();
  line(ctx, 480, 1150, 510, 1640, 'rgba(120,70,10,0.4)', 10); for (const by of [1340, 1460, 1580]) fillCircle(ctx, 540, by, 20, '#3a2414');
  // límec
  ctx.beginPath(); ctx.ellipse(470, 1180, 230, 70, 0.03, 0, Math.PI * 2); ctx.fillStyle = '#e59a1f'; ctx.fill(); ctx.strokeStyle = '#3a1418'; ctx.lineWidth = 12; ctx.stroke();
  // Matějova hlava
  ctx.save(); ctx.translate(462, 790 + 4 * Math.sin(t * 1.8)); ctx.rotate(-0.03 + 0.012 * Math.sin(t * 1.4));
  M.drawFaceFront(ctx, 0, 0, 200, { lookX: 0.18, lookY: 0.06, blink: M.blinkVal(t, 0.25, 3.2), eyesOpen: 1, mouth: 0.16 + 0.05 * Math.sin(t * 3.2), smile: 0.12, brow: 0.55, tear: 0.65 + 0.12 * Math.sin(t * 2.2), hairSway: 0.012 * Math.sin(t * 1.6), rim: '#ffe08a' });
  ctx.restore();
  // jiskry
  E.particles(ctx, t, { count: 26, seed: 13, color: '#ffe6a8', size: [2, 6], alpha: 0.55, area: [80, 160, 920, 1400], drift: [10, -30], wobble: 24, shape: 'spark', speed: 0.8 });
  ctx.restore();
  drawVignette(ctx, 0.68, '16,8,30', 0.48);
  E.drawGrain(ctx, t, 0.07);
}

function cutFlash(ctx, t, at, strength = 0.6, color = '#fff0c8', len = 0.2) {
  if (t >= at && t < at + len) E.flashOverlay(ctx, (1 - ease.outCubic(seg(t, at, at + len))) * strength, color);
}

function drawFrame(ctx, t) {
  if (t < 2.4) OA.sceneHook(ctx, t, t);
  else if (t < 7.2) OA.sceneChase(ctx, t - 2.4, t);
  else if (t < 11.4) OB.sceneHospital(ctx, t - 7.2, t);
  else if (t < 14.6) I.sceneCorridor(ctx, t - 11.4, t);
  else if (t < 19.8) I.sceneRoom(ctx, t - 14.6, t);
  else if (t < 22.6) sceneET(ctx, t - 19.8, t);
  else if (t < 29.2) I.sceneWake(ctx, t - 22.6, t);
  else if (t < 33.4) OB.sceneMorning(ctx, t - 29.2, t);
  else if (t < 35.0) OA.sceneChase(ctx, 0.25 + (t - 33.4) * 1.05, t);
  else OA.sceneHook(ctx, t - 35.0, t - 35.0);
}

function draw(ctx, t) {
  drawFrame(ctx, t);
  // střihové záblesky
  cutFlash(ctx, t, 2.4, 0.65, '#fff0c8', 0.2);
  cutFlash(ctx, t, 7.2, 0.45, '#ffd8b0', 0.2);
  cutFlash(ctx, t, 11.4, 0.55, '#e8fff8', 0.22);
  cutFlash(ctx, t, 14.6, 0.45, '#ffe6c0', 0.22);
  cutFlash(ctx, t, 19.8, 0.6, '#ffe6b8', 0.25);
  cutFlash(ctx, t, 22.6, 0.5, '#fff0c8', 0.25);
  cutFlash(ctx, t, 29.2, 0.7, '#fff6dc', 0.3);
  cutFlash(ctx, t, 33.4, 0.45, '#ffe6b8', 0.2);
  cutFlash(ctx, t, 35.0, 0.35, '#ffe6b8', 0.16);

  // podpis A TEĎ… (teplý styl, posunutý níž, aby zůstala vidět tvář)
  if (t >= 19.95 && t <= 22.58) {
    ctx.save(); ctx.translate(0, 250); E.drawSignature(ctx, t, 19.95, 22.56, 'warm'); ctx.restore();
  }

  // titulky (při smyčce na konci používají čas 0–1 s, aby přesně navázaly na začátek)
  const capT = t >= 35.0 ? t - 35.0 : t;
  for (const c of CAPS) E.drawCaption(ctx, { ...c, font: 'Baloo2', weight: '800', color: '#fffaf0', stroke: '#2a164d', strokeW: 0.075, glow: 'rgba(42,22,77,0.55)' }, capT);

  // brand
  ctx.save(); ctx.globalAlpha = 0.62;
  outlinedText(ctx, 'ultimateweb', 48, 72, { font: 'PoppinsBold', size: 25, fill: 'rgba(255,250,235,0.9)', stroke: 'rgba(42,22,77,0.6)', strokeW: 5, align: 'left', letterSpacing: 0.5 });
  ctx.restore();
  if (t < 0.1) E.flashOverlay(ctx, 1 - seg(t, 0, 0.1), '#ffe6b8');
}

module.exports = { id: 'stin', duration, keyTimes, keyLabels, draw, crf: 20 };

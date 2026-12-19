'use strict';
/* „Stín, který mě předběhl“ – nemocnice za soumraku a ráno. */
const E = require('./engine');
const { W, H, clamp, lerp, seg, bump, kick, hash, hash2, rng, E: ease, rgba, lg, rg, rr, fillRR, circle, fillCircle, ellipse, softEllipse, glow, line, limb, poly, outlinedText, particles, drawVignette } = E;
const M = require('./matej');
const O = require('./stin-outside-a');

function drawHospital(ctx, t, morning, doorOpen = 1) {
  const baseY = 1520;
  // okolní stromy
  O.drawTree(ctx, 60, 1560, 1.7, t, morning, 5); O.drawTree(ctx, 1030, 1560, 1.55, t, morning, 9);
  // hlavní křídla
  const wallG = morning ? lg(ctx, 0, 600, 0, baseY, [[0, '#f6c6a4'], [0.5, '#eaa58f'], [1, '#c77d7e']]) : lg(ctx, 0, 600, 0, baseY, [[0, '#4b4482'], [0.5, '#36316a'], [1, '#211f4c']]);
  const trim = morning ? '#9c5548' : '#181640';
  fillRR(ctx, 96, 690, 888, 840, 10, wallG, trim, 8);
  fillRR(ctx, 40, 830, 90, 700, 8, morning ? '#dc9385' : '#2c285c', trim, 7); fillRR(ctx, 950, 830, 90, 700, 8, morning ? '#dc9385' : '#2c285c', trim, 7);
  // střecha
  fillRR(ctx, 70, 660, 940, 44, 12, trim);
  // středová věž
  fillRR(ctx, 352, 486, 376, 1060, 8, wallG, trim, 8);
  ctx.beginPath(); ctx.moveTo(332, 490); ctx.lineTo(540, 360); ctx.lineTo(748, 490); ctx.closePath(); ctx.fillStyle = morning ? '#b8604e' : '#231f54'; ctx.fill(); ctx.strokeStyle = trim; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.stroke();
  fillCircle(ctx, 540, 352, 20, morning ? '#ffd166' : '#ffcf7a'); glow(ctx, 540, 352, 100, '#ffd27a', 0.5, 'screen');
  // okna – křídla
  for (const wx of [150, 262, 746, 858]) for (let r = 0; r < 4; r++) {
    const wy = 760 + r * 176, k = hash(wx * 0.13 + r * 1.7);
    const lit = !morning ? k > 0.38 : true;
    const wg = morning ? lg(ctx, wx, wy, wx, wy + 116, [[0, '#bfe7ff'], [1, '#7fb6e0']]) : lg(ctx, wx, wy, wx, wy + 116, k > 0.7 ? [[0, '#fff0c0'], [1, '#ffb65c']] : [[0, '#2a2c60'], [1, '#1a1a44']]);
    fillRR(ctx, wx - 8, wy - 8, 92, 132, 36, trim); fillRR(ctx, wx, wy, 76, 116, 30, wg);
    if (!morning && k > 0.38) glow(ctx, wx + 38, wy + 58, 105, k > 0.7 ? '#ffcf7a' : '#6d7dff', k > 0.7 ? 0.26 : 0.14, 'screen');
    ctx.strokeStyle = trim; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx + 38, wy + 8); ctx.lineTo(wx + 38, wy + 112); ctx.moveTo(wx + 6, wy + 60); ctx.lineTo(wx + 70, wy + 60); ctx.stroke();
  }
  // okna věže nad znakem
  for (const wx of [412, 566]) { fillRR(ctx, wx - 6, 524, 108, 68, 30, trim); fillRR(ctx, wx, 530, 96, 56, 24, morning ? '#c6ebff' : '#ffdf9a'); }
  // nápis NEMOCNICE
  ctx.save();
  if (!morning) { ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 20; }
  outlinedText(ctx, 'NEMOCNICE', 540, 650, { font: 'Anton', size: 64, fill: morning ? '#7a2f2f' : '#ffe9b8', stroke: morning ? 'rgba(255,240,220,0.6)' : '#1a1440', strokeW: 6, letterSpacing: 5 });
  ctx.restore();
  // červený kříž v kruhu
  glow(ctx, 540, 760, 130, '#ff5d6a', morning ? 0.24 : 0.5, 'screen');
  fillCircle(ctx, 540, 760, 58, '#fff6e6'); ctx.strokeStyle = '#c8414a'; ctx.lineWidth = 8; ctx.stroke();
  fillRR(ctx, 523, 722, 34, 76, 6, '#e0434a'); fillRR(ctx, 502, 743, 76, 34, 6, '#e0434a');
  // dveře – světlý oblouk
  const doorGlow = morning ? 0.5 : 0.7 + 0.12 * Math.sin(t * 3);
  softEllipse(ctx, 540, 1260, 260, 360, '#ffdf9a', doorGlow, 'screen');
  ctx.beginPath(); ctx.moveTo(418, baseY); ctx.lineTo(418, 1110); ctx.quadraticCurveTo(418, 1030, 540, 1000); ctx.quadraticCurveTo(662, 1030, 662, 1110); ctx.lineTo(662, baseY); ctx.closePath();
  ctx.fillStyle = trim; ctx.fill();
  ctx.beginPath(); ctx.moveTo(434, baseY); ctx.lineTo(434, 1116); ctx.quadraticCurveTo(434, 1048, 540, 1022); ctx.quadraticCurveTo(646, 1048, 646, 1116); ctx.lineTo(646, baseY); ctx.closePath();
  ctx.fillStyle = lg(ctx, 0, 1020, 0, baseY, morning ? [[0, '#fffaf0'], [0.6, '#ffe4ad'], [1, '#e6a66e']] : [[0, '#fff6d8'], [0.5, '#ffd88e'], [1, '#c9834e']]); ctx.fill();
  // vnitřní schody a dveřní křídla
  for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(120,70,40,${0.13 + i * 0.03})`; ctx.fillRect(434, 1320 + i * 52, 212, 24); }
  // otevřené dveře (křídlo vlevo)
  ctx.beginPath(); ctx.moveTo(434, baseY); ctx.lineTo(434, 1116); ctx.quadraticCurveTo(434, 1052, 500, 1030); ctx.lineTo(500, baseY); ctx.closePath(); ctx.fillStyle = morning ? '#8a5a4e' : '#3a2a5a'; ctx.fill(); ctx.strokeStyle = trim; ctx.lineWidth = 5; ctx.stroke();
  // schody před vchodem
  fillRR(ctx, 392, baseY, 296, 24, 6, morning ? '#f1d2b4' : '#4b4380', trim, 5); fillRR(ctx, 364, baseY + 24, 352, 24, 6, morning ? '#e4b89a' : '#38316a', trim, 5);
  // lampy
  for (const lx of [356, 724]) {
    fillRR(ctx, lx - 7, 1260, 14, 270, 7, trim); fillCircle(ctx, lx, 1252, 26, morning ? '#fff8dc' : '#ffe4a8'); glow(ctx, lx, 1252, morning ? 120 : 190, '#ffd27a', morning ? 0.35 : 0.6, 'screen');
  }
}

/* ---------- S3 nemocnice za soumraku (7.2–11.4; local 0–4.2) ---------- */
function sceneHospital(ctx, local, t) {
  const zoom = 1.02 + 0.05 * ease.inOutSine(seg(local, 0, 4.2));
  ctx.save(); ctx.translate(540, 1100); ctx.scale(zoom, zoom); ctx.translate(-540, -1100);
  // nebe
  ctx.fillStyle = lg(ctx, 0, 0, 0, 1400, [[0, '#0c0b34'], [0.35, '#241a5c'], [0.68, '#5b2c76'], [0.9, '#c45a72'], [1, '#f08a6e']]); ctx.fillRect(0, 0, W, 1400);
  const sr = rng(15);
  for (let i = 0; i < 60; i++) { const x = sr() * W, y = sr() * 500, a = 0.25 + 0.55 * Math.abs(Math.sin(t * (0.6 + sr()) + sr() * 9)); fillCircle(ctx, x, y, 1.2 + sr() * 1.8, `rgba(220,230,255,${a})`); }
  softEllipse(ctx, 250, 380, 360, 260, '#7e6cff', 0.26, 'screen'); fillCircle(ctx, 250, 370, 70, 'rgba(225,230,255,0.85)'); fillCircle(ctx, 278, 350, 62, 'rgba(24,20,70,0.92)'); glow(ctx, 250, 370, 220, '#9fa8ff', 0.22, 'screen');
  // obrys města
  const br = rng(27);
  for (let i = 0; i < 12; i++) { const bw = 70 + br() * 60, bh = 80 + br() * 160; fillRR(ctx, -30 + i * 100, 1500 - bh, bw, bh + 40, 6, 'rgba(20,16,56,0.92)'); if (br() > 0.4) { ctx.fillStyle = 'rgba(255,205,120,0.5)'; ctx.fillRect(-16 + i * 100 + 26, 1490 - bh, 12, 18); } }
  // nemocnice
  drawHospital(ctx, t, false);
  // světlo z vchodu na zem
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const g = ctx.createLinearGradient(0, 1520, 0, H); g.addColorStop(0, 'rgba(255,215,140,0.5)'); g.addColorStop(1, 'rgba(255,215,140,0)');
  ctx.beginPath(); ctx.moveTo(430, 1530); ctx.lineTo(650, 1530); ctx.lineTo(900, H); ctx.lineTo(180, H); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  // zem
  ctx.fillStyle = lg(ctx, 0, 1540, 0, H, [[0, '#3a2a62'], [0.4, '#221a48'], [1, '#0c0a24']]); ctx.fillRect(0, 1540, W, 400);
  softEllipse(ctx, 540, 1740, 520, 170, '#ffcf7a', 0.26, 'screen');
  // padající listí
  const lr = rng(52);
  for (let i = 0; i < 10; i++) { const lx = ((lr() * W + t * (30 + lr() * 40)) % (W + 80)) - 40, ly = 300 + lr() * 1300 + Math.sin(t * 1.4 + i) * 44; ctx.save(); ctx.translate(lx, ly); ctx.rotate(t * (1.2 + lr()) + i); ctx.scale(1, 0.5); fillCircle(ctx, 0, 0, 11 + lr() * 9, ['#ffb347', '#ff7a5c', '#ffd166'][i % 3]); ctx.restore(); }

  // Stín přiběhne, otočí se, mávne a vklouzne pod dveře
  const sink = ease.inCubic(seg(local, 1.7, 2.3));
  if (local < 2.3) {
    const inP = ease.outCubic(seg(local, 0, 1.0));
    const sx = lerp(-120, 540, inP), sy = lerp(1630, 1572, inP) + sink * 12, ss = lerp(1.45, 1.36, inP);
    const running = local < 0.95;
    const lookP = clamp(bump(local, 1.3, 0.42) * 1.5), waveP = clamp(bump(local, 1.35, 0.34) * 1.5);
    ctx.save();
    if (sink > 0) { ctx.translate(sx, sy); ctx.scale(1 + sink * 0.2, Math.max(0.04, 1 - sink * 0.96)); ctx.translate(-sx, -sy); ctx.globalAlpha = 1 - ease.inCubic(seg(local, 1.95, 2.3)); }
    softEllipse(ctx, sx, sy + 6, 160, 28, '#120a30', 0.5);
    glow(ctx, sx, sy - 250, 240, '#ffd27a', 0.16, 'screen');
    M.drawShadowSide(ctx, sx, sy, ss, { t, phase: inP * 14, mode: running ? 'run' : 'walk', lookBack: lookP, wave: waveP, eyes: 1, alpha: 0.96 });
    ctx.restore();
    if (sink > 0.1 && sink < 0.95) particles(ctx, t, { count: 12, seed: 12, color: '#ffe08a', size: [2, 5], alpha: 0.7 * (1 - sink), area: [440, 1380, 200, 220], drift: [-10, -50], wobble: 18, shape: 'spark', speed: 1 });
  }
  // dveřní světlo pulzuje, když stín proklouzne
  const doorPulse = bump(local, 2.05, 0.4);
  if (doorPulse > 0.02) { glow(ctx, 540, 1260, 360, '#ffe6a8', 0.4 * doorPulse, 'screen'); for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(255,230,170,${0.5 * doorPulse * (1 - k * 0.2)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(540, 1290, 80 + k * 44, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); } }

  // Matěj doběhne, podívá se nahoru a jde ke dveřím
  if (local > 1.25) {
    const runP = ease.outCubic(seg(local, 1.25, 2.55));
    const walkP = ease.inOutCubic(seg(local, 2.95, 4.2));
    const mx = lerp(-110, 300, runP) + walkP * 190, my = lerp(1680, 1640, runP) + 8 * Math.sin(local * 7.5) * (walkP > 0 ? 1 : 0), ms = lerp(1.34, 1.22, runP);
    const running = local < 2.5, walking = local >= 2.95;
    const exhausted = local > 2.5 && local < 2.95;
    softEllipse(ctx, mx + 10, my + 8, 130, 24, '#0c0a24', 0.55);
    M.drawMatejSide(ctx, mx, my, ms, {
      t, phase: walking ? local * 8 : local * 15, mode: running ? 'run' : 'walk', blink: M.blinkVal(t, 0.4),
      mouth: running ? 0.35 : exhausted ? 0.3 + 0.2 * Math.abs(Math.sin(t * 7)) : 0.08, smile: running ? 0.25 : 0.35, brow: exhausted ? 0.7 : 0.3,
      lookX: walking ? 0.3 : 0.15, lookY: exhausted ? -0.45 : -0.1, rim: '#ffd580',
    });
    if (exhausted) { // zpocená kapka
      fillCircle(ctx, mx + 34, my - 300, 8, 'rgba(160,225,255,0.85)'); fillCircle(ctx, mx + 36, my - 302, 3, '#fff');
    }
  }
  // lampy v popředí a světlušky
  particles(ctx, t, { count: 18, seed: 44, color: '#ffe08a', size: [2, 5], alpha: 0.55, area: [80, 1150, 920, 620], drift: [14, -18], wobble: 26, shape: 'dot', speed: 0.8 });
  ctx.restore();
  drawVignette(ctx, 0.64, '8,6,28', 0.5);
  E.drawGrain(ctx, t, 0.075);
}

/* ---------- S8 ráno před nemocnicí (29.2–33.4; local 0–4.2) ---------- */
function sceneMorning(ctx, local, t) {
  const pan = ease.inOutSine(seg(local, 0, 4.2));
  const zoom = 1.04 + 0.03 * pan;
  ctx.save(); ctx.translate(540 - 30 * pan, 1050); ctx.scale(zoom, zoom); ctx.translate(-540, -1050);
  O.skyGolden(ctx, t, { sunX: 180, sunY: 360, sunR: 120, morning: true });
  // mraky a ptáci
  const br = rng(64);
  for (let i = 0; i < 6; i++) {
    const bx = ((br() * 800 + t * (48 + i * 10)) % 1200) - 100, by = 240 + br() * 260 + Math.sin(t * 2 + i) * 14, sz = 16 + br() * 10, fl = Math.sin(t * 9 + i) * 0.5 + 0.5;
    ctx.strokeStyle = 'rgba(50,35,70,0.7)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(bx - sz, by - sz * 0.5 * fl); ctx.lineTo(bx, by); ctx.lineTo(bx + sz, by - sz * 0.5 * fl); ctx.stroke();
  }
  // nemocnice v ranním světle
  drawHospital(ctx, t, true);
  // světlo na schodech a zemi
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const g = ctx.createLinearGradient(0, 1540, 0, H); g.addColorStop(0, 'rgba(255,240,190,0.5)'); g.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillRect(0, 1540, W, 400); ctx.fillStyle = g; ctx.fillRect(0, 1540, W, 400); ctx.restore();
  ctx.fillStyle = lg(ctx, 0, 1560, 0, H, [[0, '#f5cf9e'], [0.35, '#e2a37e'], [1, '#9a5a62']]); ctx.fillRect(0, 1560, W, 400);
  ctx.strokeStyle = 'rgba(120,70,60,0.25)'; ctx.lineWidth = 5;
  for (let i = -2; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 170, 1580); ctx.lineTo(i * 170 - 110, 1920); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 1700); ctx.lineTo(W, 1700); ctx.stroke();
  // květiny v popředí
  for (let i = 0; i < 9; i++) {
    const fx = 30 + i * 128 + (i % 2) * 20, fy = 1830 + (i % 3) * 22, sway = Math.sin(t * 1.6 + i) * 8;
    line(ctx, fx, fy + 80, fx + sway, fy, '#3f8f5a', 7);
    for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; fillCircle(ctx, fx + sway + Math.cos(a) * 16, fy + Math.sin(a) * 16, 12, i % 2 ? '#ff8a9a' : '#ffd166'); }
    fillCircle(ctx, fx + sway, fy, 10, '#fff3c0');
  }
  // maminka s Matějem odcházejí, stín je doprovází
  const walkP = seg(local, 0.1, 4.2);
  const mx = 530 + walkP * 330, my = 1660, ms = 1.32;
  const waveBack = clamp(bump(local, 1.72, 0.5) * 1.6);
  const momX = mx - 238, momWalk = local > 0.1 ? 1 : 0;
  // stín vpředu vpravo
  const sx = mx + 292, sy = 1642, ss = 1.32;
  const shWave = clamp(bump(local, 1.15, 0.5) * 1.6);
  ctx.save();
  softEllipse(ctx, sx + 10, sy + 8, 150, 24, '#3a1620', 0.34);
  M.drawShadowSide(ctx, sx, sy, ss, { t, phase: walkP * 8.5 + 0.6, mode: 'walk', lookBack: 0.55 * shWave + 0.3, wave: shWave, eyes: 1, alpha: 0.86 });
  ctx.restore();
  // maminka
  O.drawMomSide(ctx, momX, my + 26, 1.52, { t, phase: walkP * 8.5 + Math.PI, walking: momWalk, smile: 0.85, blink: M.blinkVal(t, 0.8) });
  // Matěj
  softEllipse(ctx, mx + 10, my + 8, 140, 24, '#3a1620', 0.4);
  M.drawMatejSide(ctx, mx, my, ms, { t, phase: walkP * 8.5, mode: 'walk', blink: M.blinkVal(t, 0.2), mouth: 0.14, smile: 0.85, brow: 0.05, lookX: 0.5, lookY: -0.05, wave: waveBack, rim: '#ffe08a', armsUp: 0 });
  // srdíčka / jiskřičky mezi Matějem a stínem
  if (local > 1.5 && local < 2.8) {
    const p = bump(local, 2.1, 0.6);
    ctx.save(); ctx.globalAlpha = clamp(p * 1.4);
    E.heart(ctx, mx + 160 + 8 * Math.sin(t * 3), 1210 - 30 * p, 26); ctx.fillStyle = '#ff6b7a'; ctx.fill(); ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
  }
  // létající okvětní lístky
  const pr = rng(87);
  for (let i = 0; i < 18; i++) {
    const lx = ((pr() * W + t * (36 + pr() * 60)) % (W + 100)) - 50, ly = 300 + pr() * 1300 + Math.sin(t * 1.8 + i) * 40;
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(t * (1.5 + pr()) + i); ctx.scale(1, 0.55); fillCircle(ctx, 0, 0, 9 + pr() * 9, ['#fff0d0', '#ffd9c0', '#ffe6a0', '#ffc0cb'][i % 4]); ctx.restore();
  }
  ctx.restore();
  // ranní sluneční závoj
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEllipse(ctx, 180, 360, 760, 560, '#fff2c0', 0.28, 'screen'); ctx.restore();
  drawVignette(ctx, 0.42, '60,26,40', 0.58);
  E.drawGrain(ctx, t, 0.065);
}

module.exports = { drawHospital, sceneHospital, sceneMorning };

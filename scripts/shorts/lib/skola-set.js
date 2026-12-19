'use strict';
/* „Poslední minuta“ – školní třída, hodiny, okno, tabule a komiksové pozadí. */
const E = require('./engine');
const { W, H, clamp, lerp, seg, bump, hash, hash2, rng, E: ease, rgba, lg, rg, rr, fillRR, fillCircle, softEllipse, glow, line, outlinedText, particles, drawVignette } = E;
const P = require('./skola-people');
const { INK, CREAM, YELLOW, RED, BLUE, PINK, TEAL, PURPLE, starBurst } = P;

function drawClock(ctx, x, y, r, o = {}) {
  const { t = 0, hour = 11, minute = 0, second = 0, shake = 0, broken = false, glowA = 0 } = o;
  const sx = Math.sin(t * 61) * 9 * shake, sy = Math.cos(t * 53) * 7 * shake;
  ctx.save(); ctx.translate(x + sx, y + sy); ctx.rotate(Math.sin(t * 47) * 0.025 * shake);
  if (glowA > 0) glow(ctx, 0, 0, r * 2.1, '#fff0a0', glowA, 'screen');
  // vnější červený věnec
  fillCircle(ctx, 0, 0, r * 1.11, RED); ctx.strokeStyle = INK; ctx.lineWidth = r * 0.075; ctx.stroke();
  fillCircle(ctx, -r * 0.3, -r * 0.3, r * 0.05, null);
  // ciferník
  const fg = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r); fg.addColorStop(0, '#fffdf2'); fg.addColorStop(1, '#ffe9a8');
  fillCircle(ctx, 0, 0, r, fg); ctx.strokeStyle = INK; ctx.lineWidth = r * 0.065; ctx.stroke();
  // 60 značek a 12 tlustých
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2, big = i % 5 === 0, r1 = r * (big ? 0.79 : 0.87), r2 = r * 0.93;
    line(ctx, Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2, INK, big ? r * 0.065 : r * 0.022, 'round');
  }
  // číslice 12, 3, 6, 9
  for (const [n, a] of [['12', -Math.PI / 2], ['3', 0], ['6', Math.PI / 2], ['9', Math.PI]]) {
    outlinedText(ctx, n, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6 + (n === '12' ? r * 0.02 : 0), { font: 'PoppinsExtraBold', size: r * (n.length > 1 ? 0.25 : 0.28), fill: INK, stroke: null, strokeW: 0 });
  }
  // ručičky
  const hA = (((hour % 12) + minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const mA = ((minute + second / 60) / 60) * Math.PI * 2 - Math.PI / 2;
  const sA = (second / 60) * Math.PI * 2 - Math.PI / 2;
  const hand = (a, len, w, col, tail = 0.16) => { line(ctx, -Math.cos(a) * len * tail, -Math.sin(a) * len * tail, Math.cos(a) * len, Math.sin(a) * len, INK, w + r * 0.05, 'round'); line(ctx, -Math.cos(a) * len * tail, -Math.sin(a) * len * tail, Math.cos(a) * len, Math.sin(a) * len, col, w, 'round'); };
  hand(hA, r * 0.47, r * 0.105, INK, 0.1);
  hand(mA, r * 0.69, r * 0.065, INK, 0.14);
  hand(sA, r * 0.8, r * 0.03, RED, 0.2);
  fillCircle(ctx, 0, 0, r * 0.085, INK); fillCircle(ctx, 0, 0, r * 0.035, YELLOW);
  // odlesk skla
  ctx.beginPath(); ctx.arc(0, 0, r * 0.84, Math.PI * 1.12, Math.PI * 1.42); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = r * 0.06; ctx.lineCap = 'round'; ctx.stroke();
  if (broken) { ctx.strokeStyle = INK; ctx.lineWidth = r * 0.03; ctx.beginPath(); ctx.moveTo(r * 0.2, -r * 0.55); ctx.lineTo(r * 0.36, -r * 0.3); ctx.lineTo(r * 0.25, -r * 0.12); ctx.lineTo(r * 0.42, r * 0.05); ctx.stroke(); }
  ctx.restore();
}

/* okno do světa: roční období, den/noc, éra */
function drawWindow(ctx, t, o = {}) {
  const { x = 34, y = 300, w = 186, h = 470, season = 0, dayPhase = 1, era = 0, decay = 0, sunX = 0.5, blizzard = 0 } = o;
  ctx.save();
  rr(ctx, x, y, w, h, 18); ctx.clip();
  const day = clamp(dayPhase);
  const nightTop = '#141a54', nightBot = '#3a2a78', dayTop = '#48a8f0', dayBot = '#ffe2a0';
  const col = (a, b) => { const A = E.hexToRgb(a), B = E.hexToRgb(b); return `rgb(${Math.round(lerp(A[0], B[0], day))},${Math.round(lerp(A[1], B[1], day))},${Math.round(lerp(A[2], B[2], day))})`; };
  ctx.fillStyle = lg(ctx, 0, y, 0, y + h, [[0, col(nightTop, dayTop)], [0.65, col('#7a3a8a', '#ffd28a')], [1, col(nightBot, dayBot)]]); ctx.fillRect(x, y, w, h);
  // hvězdy v noci
  if (day < 0.6) { const r = rng(31); for (let i = 0; i < 14; i++) fillCircle(ctx, x + r() * w, y + r() * h * 0.55, 2 + r() * 2, `rgba(255,255,240,${(0.6 - day) * 1.4 * (0.5 + 0.5 * Math.sin(t * 3 + i))})`); }
  // slunce / měsíc
  const cx = x + w * (0.25 + 0.5 * clamp(sunX)), cy = y + h * lerp(0.62, 0.26, Math.sin(day * Math.PI) * 0.8 + 0.2);
  if (day > 0.28) { fillCircle(ctx, cx, cy, 28, '#fff4b8'); glow(ctx, cx, cy, 110, season === 0 ? '#ffe66d' : '#fff0c0', 0.6, 'screen'); }
  else { fillCircle(ctx, x + w * 0.68, y + h * 0.22, 20, '#f2f0ff'); fillCircle(ctx, x + w * 0.68 + 10, y + h * 0.22 - 5, 17, col('#1a1c5e', '#3a2a78')); glow(ctx, x + w * 0.68, y + h * 0.22, 70, '#c8d0ff', 0.4, 'screen'); }
  // panorama za oknem
  const baseY = y + h - (season === 2 ? 34 : 0);
  if (era === 0) {
    for (let i = 0; i < 5; i++) { const bw = 30 + hash(i * 2.1) * 18, bh = 70 + hash(i * 3.3) * 110; fillRR(ctx, x - 6 + i * 40, baseY - bh, bw, bh + 10, 4, day > 0.4 ? '#4a7fb5' : '#1c2260'); for (let k = 0; k < 4; k++) if (hash(i * 5 + k) > 0.45) { ctx.fillStyle = day > 0.4 ? 'rgba(255,245,200,0.7)' : 'rgba(255,220,120,0.8)'; ctx.fillRect(x - 2 + i * 40 + (k % 2) * 12, baseY - bh + 12 + Math.floor(k / 2) * 28, 8, 12); } }
  } else if (era === 1) {
    for (let i = 0; i < 5; i++) { const bw = 24 + hash(i * 2.7) * 14, bh = 120 + hash(i * 3.9) * 150; ctx.fillStyle = day > 0.4 ? '#5b6cc0' : '#20245e'; ctx.beginPath(); ctx.moveTo(x - 8 + i * 42, baseY); ctx.lineTo(x + i * 42 + bw * 0.3, baseY - bh); ctx.lineTo(x + i * 44 + bw, baseY - bh); ctx.lineTo(x + 8 + i * 44 + bw, baseY); ctx.closePath(); ctx.fill(); }
    // létající auto
    const fx = x + ((t * 70) % (w + 80)) - 30, fy = y + 100 + 16 * Math.sin(t * 3);
    fillRR(ctx, fx, fy, 44, 14, 7, PINK, INK, 3); fillCircle(ctx, fx + 11, fy + 14, 5, YELLOW); fillCircle(ctx, fx + 33, fy + 14, 5, YELLOW); glow(ctx, fx + 22, fy + 18, 30, '#7ff3ff', 0.5, 'screen');
  } else {
    // vzrostlé stromy a trosky
    for (let i = 0; i < 4; i++) { const hx = x + 20 + i * 46, hh = 60 + hash(i * 4.1) * 80; ctx.fillStyle = day > 0.4 ? '#4f9a6a' : '#1f3a58'; fillCircle(ctx, hx, baseY - hh, 34 + hash(i) * 12, ctx.fillStyle); fillRR(ctx, hx - 6, baseY - hh + 14, 12, hh - 10, 4, '#5a3a2a'); }
  }
  // roční období – počasí
  if (season === 0) { // léto: sluneční paprsky, ptáček
    ctx.save(); ctx.globalCompositeOperation = 'screen'; softEllipse(ctx, cx, cy, 130, 130, '#fff2a8', 0.34, 'screen'); ctx.restore();
    const bx = x + 30 + ((t * 26) % (w - 60));
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx - 9, y + 80); ctx.lineTo(bx, y + 86); ctx.lineTo(bx + 9, y + 80); ctx.stroke();
  } else if (season === 1) { // podzim: listí
    const lr = rng(7); for (let i = 0; i < 12; i++) { const lx = x + ((lr() * w + t * (20 + lr() * 40)) % w), ly = y + ((lr() * h + t * (40 + lr() * 40)) % h); ctx.save(); ctx.translate(lx, ly); ctx.rotate(t * 2 + i); ctx.scale(1, 0.55); fillCircle(ctx, 0, 0, 6 + lr() * 5, ['#ff8a3d', '#ffb52e', '#e0434a'][i % 3]); ctx.restore(); }
  } else if (season === 2) { // zima: sníh a závěje
    const sr = rng(8); for (let i = 0; i < 26; i++) { const sx = x + ((sr() * w + Math.sin(t * 2 + i) * 14 + W) % w), sy = y + ((sr() * h + t * (30 + sr() * 50)) % h); fillCircle(ctx, sx, sy, 2 + sr() * 4, 'rgba(255,255,255,0.85)'); }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.quadraticCurveTo(x + w * 0.3, y + h - 42, x + w * 0.65, y + h - 22); ctx.quadraticCurveTo(x + w * 0.85, y + h - 34, x + w, y + h - 26); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  } else { // jaro: okvětní lístky
    const pr = rng(11); for (let i = 0; i < 14; i++) { const sx = x + ((pr() * w + t * (16 + pr() * 30)) % w), sy = y + ((pr() * h + t * (24 + pr() * 30)) % h); ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 2 + i); ctx.scale(1, 0.55); fillCircle(ctx, 0, 0, 4 + pr() * 4, ['#ffc0d8', '#fff0b0', '#ff9ab8'][i % 3]); ctx.restore(); }
  }
  // pavučina / vlhkost při chátrání
  if (decay > 0.4) { ctx.strokeStyle = `rgba(20,24,30,${0.4 * decay})`; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + 10, y + 20 + i * 40); ctx.lineTo(x + 60, y + 80 + i * 60); ctx.stroke(); } }
  ctx.restore();
  // rám a příčky
  fillRR(ctx, x - 10, y - 10, w + 20, h + 20, 24, null, INK, 14); ctx.strokeStyle = CREAM; ctx.lineWidth = 6; ctx.stroke();
  line(ctx, x + w / 2, y, x + w / 2, y + h, CREAM, 10); line(ctx, x + w / 2, y, x + w / 2, y + h, INK, 3);
  line(ctx, x, y + h * 0.48, x + w, y + h * 0.48, CREAM, 10); line(ctx, x, y + h * 0.48, x + w, y + h * 0.48, INK, 3);
  fillRR(ctx, x - 22, y + h + 6, w + 44, 26, 10, '#e8a25a', INK, 7);
}

function drawBoard(ctx, t, o = {}) {
  const { x = 250, y = 300, w = 590, h = 480, progress = 1, layers = 0, decay = 0, dust = 1 } = o;
  // rám
  fillRR(ctx, x - 18, y - 18, w + 36, h + 36, 18, '#c9782e', INK, 10);
  fillRR(ctx, x - 4, y - 4, w + 8, h + 8, 10, '#f0b45a', INK, 6);
  ctx.save(); rr(ctx, x, y, w, h, 8); ctx.clip();
  ctx.fillStyle = lg(ctx, x, y, x + w, y + h, [[0, '#23584f'], [0.55, '#1c4a43'], [1, '#153a36']]); ctx.fillRect(x, y, w, h);
  // jemný závoj křídy
  softEllipse(ctx, x + w * 0.3, y + h * 0.35, w * 0.5, h * 0.4, '#bfeee0', 0.12, 'screen');
  // zápis na tabuli – vrstvy čar, které přibývají
  const writeX = x + 44;
  // nadpis
  outlinedText(ctx, 'POSLEDNÍ MINUTA', writeX, y + 62, { font: 'Bangers', size: 58, fill: '#f6fbf2', stroke: null, strokeW: 0, align: 'left', letterSpacing: 2 });
  ctx.strokeStyle = 'rgba(246,251,242,0.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(writeX, y + 94); ctx.lineTo(writeX + 510, y + 92); ctx.stroke();
  // řádky učiva
  const rows = [
    '7 × 8 = 56', 'DŮMÁCÍ ÚKOL: 12 STRAN', 'ZÍTRA: TEST Z MATIKY', 'ROZVRH: PONDĚLÍ', 'KDO CHCE JEDNIČKU?', 'OTÁZKA Č. 1000', 'JEŠTĚ JEDNA OTÁZKA…', 'A JEŠTĚ JEDNA…', 'A JEŠTĚ JEDNA…', 'PROSÍM, ZVONĚNÍ!',
  ];
  const filled = clamp(progress) * 10;
  for (let i = 0; i < 10; i++) {
    if (i > filled) break;
    const yy = y + 142 + i * 36 + (i > 4 ? 8 : 0), show = clamp(filled - i);
    ctx.save(); ctx.globalAlpha = 0.92 * show;
    if (i === 9) outlinedText(ctx, rows[i], writeX, yy, { font: 'Bangers', size: 36, fill: '#ffe66d', stroke: null, strokeW: 0, align: 'left', letterSpacing: 1 });
    else { ctx.font = `${i === 0 ? 'Bangers' : 'PoppinsBold'} ${i === 0 ? 40 : 25}px`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = i === 5 ? '#ffd0d0' : '#f2fbf4'; ctx.fillText(rows[i], writeX, yy); }
    ctx.restore();
  }
  // staré vrstvy (přibývají v time-lapse)
  for (let k = 0; k < Math.floor(layers); k++) {
    ctx.save(); ctx.globalAlpha = 0.22 + 0.1 * (k % 3);
    ctx.strokeStyle = '#e8f8ee'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const r = rng(400 + k);
    for (let j = 0; j < 5; j++) { const y0 = y + 110 + r() * (h - 150), x0 = writeX + r() * 80; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(x0 + 90, y0 - 18 + r() * 36, x0 + 190, y0 - 18 + r() * 36, x0 + 330 + r() * 90, y0); ctx.stroke(); }
    ctx.restore();
  }
  // křídový prach
  if (dust > 0) particles(ctx, t, { count: 14, seed: 21, color: '#f0fff8', size: [1.5, 3.5], alpha: 0.38 * dust, area: [x + 20, y + 40, w - 40, h - 80], drift: [4, 10], wobble: 14, mode: 'source-over' });
  // praskliny a liána při chátrání
  if (decay > 0.2) {
    ctx.strokeStyle = `rgba(8,20,18,${0.65 * decay})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + w * 0.72, y); ctx.lineTo(x + w * 0.7, y + 70); ctx.lineTo(x + w * 0.76, y + 120); ctx.lineTo(x + w * 0.72, y + 200); ctx.lineTo(x + w * 0.79, y + 280); ctx.stroke();
    for (let i = 0; i < 5; i++) { const ly = y + 60 + i * 70; ctx.fillStyle = `rgba(70,150,90,${0.8 * decay})`; ctx.beginPath(); ctx.ellipse(x + w - 30 + (i % 2) * 24, ly, 30, 14, (i % 2 ? 0.5 : -0.5), 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  // fixy a houba
  fillRR(ctx, x + 26, y + h + 4, 116, 20, 8, '#e8a25a', INK, 6); fillRR(ctx, x + 40, y + h - 4, 46, 22, 8, '#f4f0e8', INK, 5); fillRR(ctx, x + 100, y + h - 4, 34, 22, 8, '#ff7a9a', INK, 5);
}

/* komiksové pozadí třídy (bez nábytku) */
function classroomWall(ctx, t, o = {}) {
  const { decay = 0 } = o;
  ctx.fillStyle = lg(ctx, 0, 0, 0, 1460, [[0, '#ffe59a'], [0.55, '#ffd66b'], [1, '#ffc04d']]); ctx.fillRect(0, 0, W, 1460);
  // pruhy a půlbody
  ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = RED;
  for (let i = -2; i < 12; i++) { ctx.save(); ctx.translate(i * 130, 0); ctx.transform(1, 0, -0.35, 1, 0, 0); ctx.fillRect(0, 0, 34, 1460); ctx.restore(); }
  ctx.restore();
  // tečkovaný rámeček v rozích
  ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = RED;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) { fillCircle(ctx, 20 + c * 20 + r * 6, 1460 - 20 - r * 20, 5 - r * 0.5, RED); fillCircle(ctx, W - 20 - c * 20 - r * 6, 1460 - 20 - r * 20, 5 - r * 0.5, RED); }
  ctx.restore();
  // spodní obklad
  fillRR(ctx, 0, 1230, W, 240, 0, '#ff8f5e'); ctx.fillStyle = lg(ctx, 0, 1230, 0, 1470, [[0, 'rgba(255,255,255,0.14)'], [1, 'rgba(120,30,20,0.18)']]); ctx.fillRect(0, 1230, W, 240);
  line(ctx, 0, 1230, W, 1230, INK, 10); for (let i = 0; i < 9; i++) line(ctx, i * 135, 1236, i * 135, 1464, 'rgba(21,18,37,0.25)', 5);
  // podlaha
  ctx.fillStyle = lg(ctx, 0, 1460, 0, H, [[0, '#e8824e'], [0.5, '#c9653f'], [1, '#9c4a36']]); ctx.fillRect(0, 1460, W, 470);
  line(ctx, 0, 1460, W, 1460, INK, 10);
  for (let i = 0; i < 6; i++) line(ctx, -80 + i * 250, 1462, -420 + i * 390, H, 'rgba(21,18,37,0.22)', 6);
  line(ctx, 0, 1700, W, 1700, 'rgba(21,18,37,0.2)', 5);
  // stíny nábytku na zdi
  if (decay > 0.2) {
    const r = rng(66);
    ctx.strokeStyle = `rgba(90,50,30,${0.5 * decay})`; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) { let x = r() * W, y = 100 + r() * 1100; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 90; y += 30 + r() * 60; ctx.lineTo(x, y); } ctx.stroke(); }
    // liány
    for (let i = 0; i < 5; i++) { const lx = 80 + i * 230 + r() * 40, len = 140 + r() * 260; ctx.strokeStyle = '#3f8f5a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.quadraticCurveTo(lx + 30, len * 0.5, lx - 10, len); ctx.stroke(); for (let k = 0; k < 4; k++) { const ly = 30 + k * len * 0.22; ctx.fillStyle = k % 2 ? '#4fae6e' : '#3f8f5a'; ctx.beginPath(); ctx.ellipse(lx + (k % 2 ? 26 : -18), ly, 28, 13, k % 2 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(21,18,37,0.5)'; ctx.lineWidth = 4; ctx.stroke(); } }
  }
  // nástěnka s abecedou vpravo dole pod hodinami
  fillRR(ctx, 846, 330, 190, 200, 14, '#f6ecd2', INK, 8);
  outlinedText(ctx, 'A B C', 941, 386, { font: 'Baloo2', size: 40, fill: BLUE, stroke: INK, strokeW: 3 });
  outlinedText(ctx, '1 2 3', 941, 444, { font: 'Baloo2', size: 40, fill: RED, stroke: INK, strokeW: 3 });
  outlinedText(ctx, 'UČ SE!', 941, 500, { font: 'Bangers', size: 38, fill: '#8a4a1a', stroke: null, strokeW: 0, letterSpacing: 2 });
  fillCircle(ctx, 941, 344, 10, RED);
}

/* hlavní třída */
function drawClassroom(ctx, t, o = {}) {
  const {
    season = 0, dayPhase = 1, era = 0, age = 0, decay = 0, mood = 'normal', tomArmUp = 0, jump = 0, talkTom = 0,
    teacherPose = 'write', teacherX = 900, teacherAge = age, teacherWalk = 0, teacherWalkPhase = 0, bell = 0, coffee = 0, teacherAngry = 0.5, teacherSmile = 0, teacherTurn = 0,
    clock = { h: 11, m: 0, s: 0 }, clockShake = 0, clockBroken = false,
    board = {}, layers = 0, writing = 1, hideStudents = false, peek = false, studentsJumpAll = 0, tomJump = 0, shake = 0, empty = false,
  } = o;
  ctx.save();
  if (shake > 0) ctx.translate(Math.sin(t * 67) * 16 * shake, Math.cos(t * 59) * 12 * shake);
  classroomWall(ctx, t, { decay });
  drawWindow(ctx, t, { season, dayPhase, era, decay, sunX: o.sunX != null ? o.sunX : 0.5 });
  drawBoard(ctx, t, { progress: board.progress != null ? board.progress : 1, layers, decay, dust: 1 + decay * 2 });
  drawClock(ctx, 936, 208, 92, { t, hour: clock.h, minute: clock.m, second: clock.s, shake: clockShake, broken: clockBroken, glowA: clockShake > 0.3 ? 0.35 : 0 });
  // učitelka
  if (teacherPose === 'write' || teacherPose === 'back') P.drawTeacherBack(ctx, teacherX, 1118, 0.98, { t, age: teacherAge, writing, turn: teacherTurn });
  else P.drawTeacherFront(ctx, teacherX, 1118 + 8 * Math.abs(Math.sin(teacherWalkPhase)) * teacherWalk, 0.98, { t, age: teacherAge, arm: teacherPose === 'bell' ? 'bell' : teacherPose === 'coffee' ? 'coffee' : teacherPose === 'point' ? 'point' : 'side', bell, coffee, angry: teacherAngry, smile: teacherSmile, walkPhase: teacherWalkPhase, walking: teacherWalk, blink: P.hashSeat(Math.floor(t * 2.7)) > 0.92 ? 1 : 0 });
  // žáci
  const kids = [['tom', 232], ['bara', 540], ['filip', 850]];
  if (!hideStudents) {
    if (peek) {
      // hlavy nakukující zespodu v popředí
      P.drawStudent(ctx, 176, 1930, 1.72, { kind: 'tom', t, age: 1, mood: 'horror', blink: P.hashSeat(Math.floor(t * 2.3)) > 0.9 ? 1 : 0, lookX: 0.2, lookY: -0.35 });
      P.drawStudent(ctx, 540, 1960, 1.8, { kind: 'bara', t, age: 1, mood: 'horror', lookX: 0, lookY: -0.35 });
      P.drawStudent(ctx, 902, 1930, 1.72, { kind: 'filip', t, age: 1, mood: 'horror', lookX: -0.2, lookY: -0.35 });
    } else {
      kids.forEach(([kind, x], i) => {
        const jp = kind === 'tom' ? tomJump : studentsJumpAll;
        P.drawStudent(ctx, x, 1326, kind === 'filip' ? 1.06 : 1.12, {
          kind, t, age: age + (kind === 'filip' ? 0.05 : 0), mood, armUp: kind === 'tom' ? tomArmUp : 0, jump: jp, lookX: kind === 'tom' ? 0.25 : kind === 'bara' ? -0.15 : 0, lookY: o.studentLookY != null ? o.studentLookY : 0,
          blink: P.hashSeat(Math.floor(t * 2.2) + i * 5) > 0.92 ? 1 : 0, talk: kind === 'tom' ? talkTom : 0,
        });
      });
    }
  }
  // odpadávající kousky omítky
  if (decay > 0.35) {
    const r = rng(48);
    for (let i = 0; i < 8; i++) { const px = r() * W, py = ((r() * 1300 + t * (28 + r() * 30)) % 1380) + 60; ctx.save(); ctx.translate(px, py); ctx.rotate(t * 2 + i); fillRR(ctx, -12, -7, 24, 14, 4, i % 2 ? '#e8d8b0' : '#c9b48a', INK, 4); ctx.restore(); }
  }
  ctx.restore();
}

module.exports = { drawClock, drawWindow, drawBoard, classroomWall, drawClassroom };

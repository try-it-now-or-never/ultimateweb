'use strict';
/* SHORT 3 – „Poslední minuta“ (35 s, 1080×1920, 30 fps)
 * Komiksová školní groteska: do zvonění zbývá 10 sekund, učitelka řekne „Ještě něco dodám!“
 * a třída uvízne v nekonečné poslední minutě. Po staletích se ukáže, kdo vlastně drží zvonek.
 * Spuštění: node render.js posledni-minuta keys|sheet|frame --t 12.5|final
 */
const E = require('./lib/engine');
const { W, H, seg, bump, kick, clamp, lerp, hash, rng, E: ease, rgba, lg, rr, fillRR, fillCircle, softEllipse, glow, line, outlinedText, particles, drawVignette } = E;
const P = require('./lib/skola-people');
const S = require('./lib/skola-set');
const { INK, CREAM, YELLOW, RED, BLUE, PINK, TEAL, PURPLE, starBurst } = P;

const duration = 35.0;
const keyTimes = [0.55, 1.72, 3.3, 7.3, 12.6, 13.75, 17.3, 19.4, 21.7, 23.6, 25.0, 27.4, 28.6, 29.9, 31.8, 34.2];
const keyLabels = [
  'hook – do zvonění 10 sekund', '„JEŠTĚ NĚCO DODÁM!“', '11:00 – zvonění nikde', '12:00 / 18:00 – čas letí', 'Podzim', 'Zima', '100 let – vzdušné město', 'A pořád nic.',
  'A TEĎ…', '„Paní učitelko… hodiny se rozbily.“', '„Já vím.“', '„Zvonit totiž umím já.“', 'CRRRR!', 'A pak už bylo ticho.', '„A ještě něco dodám…“', 'smyčka – znovu 10 sekund',
];

const CAPS = [
  { t0: 0.12, t1: 1.25, text: 'Do zvonění zbývalo\n*10 sekund*.', y: 1648, size: 104, accent: '#ffe14d' },
  { t0: 2.5, t1: 4.35, text: '11:00. Zvonit mělo *teď*.', y: 1660, size: 100, accent: '#ffe14d' },
  { t0: 4.4, t1: 5.58, text: 'Zvonění nikde.', y: 1660, size: 112, accent: '#ffe14d' },
  { t0: 5.6, t1: 6.54, text: 'Tak jsme čekali.', y: 1660, size: 106, accent: '#ffe14d' },
  { t0: 6.65, t1: 7.55, text: '12:00.', y: 1650, size: 126, accent: '#ffe14d' },
  { t0: 7.55, t1: 8.4, text: '18:00.', y: 1650, size: 126, accent: '#ffe14d' },
  { t0: 8.4, t1: 9.4, text: 'Pondělí.', y: 1650, size: 122, accent: '#ffe14d' },
  { t0: 9.4, t1: 10.95, text: 'A pořád nic.', y: 1655, size: 108, accent: '#ffe14d' },
  { t0: 11.05, t1: 12.1, text: 'Léto.', y: 1650, size: 130, accent: '#ffe14d' },
  { t0: 12.12, t1: 13.15, text: 'Podzim.', y: 1650, size: 130, accent: '#ffe14d' },
  { t0: 13.17, t1: 14.2, text: 'Zima.', y: 1650, size: 130, accent: '#ffe14d' },
  { t0: 14.3, t1: 15.72, text: 'Pět let.', y: 1650, size: 134, accent: '#ffe14d' },
  { t0: 15.85, t1: 16.95, text: '50 let.', y: 1650, size: 132, accent: '#ffe14d' },
  { t0: 16.97, t1: 18.0, text: '100 let.', y: 1650, size: 132, accent: '#ffe14d' },
  { t0: 18.02, t1: 20.45, text: 'A pořád *nic*.', y: 1655, size: 114, accent: '#ffe14d' },
  { t0: 22.55, t1: 24.45, text: '„Paní učitelko…\nhodiny se *rozbily*.“', y: 1636, size: 94, accent: '#ffe14d' },
  { t0: 24.5, t1: 25.42, text: 'Učitelka se otočila.', y: 1655, size: 104, accent: '#ffe14d' },
  { t0: 25.5, t1: 26.44, text: '„Já vím.“', y: 1650, size: 134, accent: '#ffe14d' },
  { t0: 26.5, t1: 28.14, text: 'Zvonit totiž umím *já*.', y: 1655, size: 108, accent: '#ffe14d' },
  { t0: 29.5, t1: 30.72, text: 'A pak už bylo *ticho*.', y: 1655, size: 108, accent: '#ffe14d' },
];

function flashCut(ctx, t, at, len = 0.18, strength = 0.85, color = '#fff8e0') {
  if (t >= at && t < at + len) E.flashOverlay(ctx, (1 - ease.outCubic(seg(t, at, at + len))) * strength, color);
}
function comicRays(ctx, cx, cy, t, c1, c2, n = 24, speed = 0.12) {
  ctx.fillStyle = c1; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * speed);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.5) / n) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a0) * 2300, Math.sin(a0) * 2300); ctx.lineTo(Math.cos(a1) * 2300, Math.sin(a1) * 2300); ctx.closePath();
    ctx.fillStyle = i % 2 ? c2 : c1; ctx.fill();
  }
  ctx.restore();
}
function halftoneCorner(ctx, x, y, dirX, dirY, color, n = 10, step = 34) {
  ctx.save(); ctx.fillStyle = color;
  for (let r = 0; r < n; r++) for (let c = 0; c < n - r; c++) fillCircle(ctx, x + dirX * (c * step + r * step * 0.5), y + dirY * r * step * 0.86, Math.max(1.5, (n - r) * 1.9 - c * 1.1), color);
  ctx.restore();
}

/* ---------- hook 1: obří hodiny (0–1,25 s; stejné i na konci pro smyčku) ---------- */
function sceneClockHook(ctx, local, t) {
  const zoom = 1.1 - 0.1 * ease.outCubic(seg(local, 0, 1.25));
  comicRays(ctx, 540, 900, t, '#ffd23f', '#ffe88a', 26, 0.2);
  halftoneCorner(ctx, 0, 0, 1, 1, 'rgba(255,77,77,0.32)', 11, 34); halftoneCorner(ctx, W, 0, -1, 1, 'rgba(36,87,255,0.26)', 11, 34);
  halftoneCorner(ctx, 0, H, 1, -1, 'rgba(36,87,255,0.24)', 11, 34); halftoneCorner(ctx, W, H, -1, -1, 'rgba(255,77,77,0.28)', 11, 34);
  const tickTimes = [0.06, 0.48, 0.9];
  let tick = 0, tickIdx = -1;
  for (let i = 0; i < tickTimes.length; i++) { const k = bump(local, tickTimes[i], 0.16); if (k > tick) { tick = k; tickIdx = i; } }
  const sec = 50 + clamp(Math.floor((local + 0.02) / 0.42), 0, 2);
  ctx.save(); ctx.translate(540, 905); ctx.scale(zoom * (1 + 0.025 * tick), zoom * (1 + 0.025 * tick)); ctx.rotate(-0.03 + 0.012 * tick);
  // komiksové hvězdy za hodinami
  starBurst(ctx, 0, 0, 480, 480, 18, '#fff6e5', INK, 12, 0.15, 3, 0.08);
  starBurst(ctx, 0, 0, 430, 430, 14, RED, INK, 10, 0.4, 7, 0.1);
  S.drawClock(ctx, 0, 0, 350, { t: t + tick * 0.02, hour: 10, minute: 59, second: sec, shake: 0.25 + tick * 0.9, broken: false });
  // malé komiksové hvězdičky
  starBurst(ctx, -390, -330, 64, 64, 5, YELLOW, INK, 9, t * 0.4, 2, 0.2); starBurst(ctx, 400, 300, 54, 54, 5, BLUE, INK, 9, -t * 0.3, 5, 0.2); starBurst(ctx, 380, -360, 42, 42, 5, PINK, INK, 8, t * 0.5, 9, 0.2);
  ctx.restore();
  // zvukové efekty TIK / ŤUK
  if (tickIdx >= 0) {
    const s = tickTimes[tickIdx], p = seg(local, s, s + 0.28), alpha = 1 - ease.inCubic(p), sc = 0.6 + 0.5 * ease.outBack(clamp(p * 3), 2);
    if (alpha > 0.01) {
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(895, 600 - tickIdx * 34); ctx.rotate(-0.18 + tickIdx * 0.07); ctx.scale(sc, sc);
      starBurst(ctx, 0, 0, 135, 96, 11, tickIdx % 2 ? BLUE : RED, INK, 9, 0, tickIdx + 4, 0.16);
      outlinedText(ctx, tickIdx % 2 ? 'ŤUK!' : 'TIK!', 0, 2, { font: 'Bangers', size: 72, fill: '#fff8e0', stroke: INK, strokeW: 7, letterSpacing: 1 });
      ctx.restore();
    }
  }
  // jiskření
  particles(ctx, t, { count: 16, seed: 3, color: '#fff8e0', size: [3, 8], alpha: 0.7, area: [100, 300, 880, 1200], drift: [12, -24], wobble: 30, shape: 'spark', speed: 0.9 });
  drawVignette(ctx, 0.3, '120,40,10', 0.62);
  E.drawGrain(ctx, t, 0.07);
}

/* ---------- hook 2: „JEŠTĚ NĚCO DODÁM!“ (1,25–2,2 s) ---------- */
function drawBubble(ctx, local, x, y, rx, ry, lines, o = {}) {
  const { tailX = -70, tailY = 170, popDur = 0.2, t = 0, tailLen = 80, redLine = 1, size = [112, 158], base = 0 } = o;
  const sc = clamp(ease.outBack(seg(local, base, base + popDur), 2.0), 0.01, 1.25) * (1 + 0.025 * Math.sin(local * 16));
  if (sc <= 0.02) return;
  ctx.save(); ctx.translate(x + Math.sin(t * 70) * 4, y); ctx.rotate(-0.025 + 0.012 * Math.sin(t * 9)); ctx.scale(sc, sc);
  // bublina – nepravidelná komiksová obláčka
  starBurst(ctx, 0, 0, rx, ry, 18, CREAM, INK, 15, 0, 11, 0.07);
  // ocásek
  ctx.beginPath(); ctx.moveTo(tailX - 46, ry * 0.62); ctx.lineTo(tailX + tailX * 0.2, ry * 0.62 + tailLen); ctx.lineTo(tailX + 56, ry * 0.56); ctx.closePath(); ctx.fillStyle = CREAM; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tailX - 40, ry * 0.6); ctx.lineTo(tailX + 52, ry * 0.55); ctx.strokeStyle = CREAM; ctx.lineWidth = 22; ctx.stroke();
  // text
  const totalH = lines.reduce((a, l) => a + l.size, 0);
  let yy = -totalH / 2 + 8;
  lines.forEach((l, i) => {
    yy += l.size * 0.48;
    outlinedText(ctx, l.text, 0, yy + 5, { font: 'Bangers', size: l.size, fill: 'rgba(21,18,37,0.28)', stroke: null, strokeW: 0, letterSpacing: 2 });
    outlinedText(ctx, l.text, 0, yy, { font: 'Bangers', size: l.size, fill: l.color || (i === redLine ? RED : INK), stroke: i === redLine ? INK : null, strokeW: i === redLine ? 5 : 0, letterSpacing: 2 });
    yy += l.size * 0.52;
  });
  ctx.restore();
}

function sceneDodam(ctx, local, t) {
  comicRays(ctx, 520, 980, t, '#ff5a4d', '#ffcf3f', 22, -0.25);
  halftoneCorner(ctx, 0, 0, 1, 1, 'rgba(21,18,37,0.22)', 12, 36); halftoneCorner(ctx, W, H, -1, -1, 'rgba(21,18,37,0.22)', 12, 36);
  // učitelka – velký výhrůžný detail
  const pop = clamp(ease.outBack(seg(local, 0, 0.22), 1.6), 0.2, 1.12);
  ctx.save(); ctx.translate(540, 1900); ctx.scale(pop, pop); ctx.translate(-540, -1900);
  softEllipse(ctx, 500, 1200, 560, 700, '#fff2b0', 0.24, 'screen');
  P.drawTeacherFront(ctx, 500, 1930, 2.3, { t, age: 0, arm: 'point', angry: 1, smile: 0, turn: -0.15, blink: 0 });
  ctx.restore();
  // výrazné linky hněvu
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2] of [[780, 690, 850, 630], [800, 760, 890, 748], [120, 640, 60, 570]]) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  ctx.restore();
  // bublina
  drawBubble(ctx, local, 540, 395, 500, 205, [
    { text: 'JEŠTĚ NĚCO', size: 120, color: INK },
    { text: 'DODÁM!', size: 170, color: RED },
  ], { tailX: -150, tailY: 185, tailLen: 95, popDur: 0.22, t, redLine: 1 });
  drawVignette(ctx, 0.34, '80,20,10', 0.6);
  E.drawGrain(ctx, t, 0.07);
}

/* pomocné překryvy pro time-lapse */
function seasonWeather(ctx, local, season, t) {
  if (season === 1) { // listí
    const r = rng(14);
    for (let i = 0; i < 28; i++) { const x = ((r() * (W + 200) - t * (120 + r() * 240)) % (W + 200) + W + 200) % (W + 200) - 100, y = ((r() * 1700 + t * (180 + r() * 200)) % 1800) - 40; ctx.save(); ctx.translate(x, y); ctx.rotate(t * (2 + r() * 3) + i); ctx.scale(1, 0.55); fillCircle(ctx, 0, 0, 12 + r() * 12, ['#ff8a3d', '#ffb52e', '#e0434a', '#c95a2a'][i % 4]); ctx.strokeStyle = 'rgba(21,18,37,0.55)'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
  } else if (season === 2) { // sníh
    const r = rng(15);
    for (let i = 0; i < 70; i++) { const x = ((r() * W + Math.sin(t * 2 + i) * 30 + W) % W), y = ((r() * 1700 + t * (170 + r() * 260)) % 1800) - 40; fillCircle(ctx, x, y, 3 + r() * 6, `rgba(255,255,255,${0.65 + r() * 0.3})`); }
    softEllipse(ctx, 540, 250, 900, 320, '#dff4ff', 0.22, 'screen');
  } else if (season === 3) { // jarní okvětní lístky
    const r = rng(16);
    for (let i = 0; i < 26; i++) { const x = ((r() * (W + 200) - t * (80 + r() * 160)) % (W + 200) + W + 200) % (W + 200) - 100, y = ((r() * 1700 + t * (90 + r() * 130)) % 1800) - 40; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); ctx.scale(1, 0.55); fillCircle(ctx, 0, 0, 9 + r() * 8, ['#ffc0d8', '#fff0b0', '#ff9ab8', '#ffffff'][i % 4]); ctx.restore(); }
  } else { softEllipse(ctx, 100, 300, 520, 480, '#fff2a8', 0.26, 'screen'); }
}

/* ---------- hlavní scény ---------- */
function drawFrame(ctx, t) {
  // hook + replay smyčky
  const hookT = t >= 32.8 ? t - 32.8 : t;
  if (t < 2.2 || t >= 32.8) {
    if (hookT < 1.25) sceneClockHook(ctx, hookT, t);
    else sceneDodam(ctx, hookT - 1.25, t);
    return;
  }
  if (t < 6.6) { // třída 11:00
    const l = t - 2.2;
    const zoom = 1.02 + 0.025 * ease.inOutSine(seg(l, 0, 4.4));
    ctx.save(); ctx.translate(540, 1000); ctx.scale(zoom, zoom); ctx.translate(-540, -1000);
    const tickK = bump(l, 3.0, 0.25);
    S.drawClassroom(ctx, t, {
      season: 0, dayPhase: 1, era: 0, age: 0, decay: 0, mood: 'normal', teacherPose: 'write', teacherX: 900, writing: 0.8, layers: 0,
      board: { progress: 0.35 + l * 0.06 }, clock: { h: 11, m: 0, s: Math.floor(1 + l * 3) % 60 }, clockShake: 0.12 + 0.3 * tickK, lookY: -0.25,
      studentLookY: l > 2.6 ? -0.4 : 0, tomArmUp: 0,
    });
    ctx.restore();
    // bublina s čekáním nad Bárou
    if (l > 2.0 && l < 3.25) {
      const a = bump(l, 2.62, 0.58) * 1.5; ctx.save(); ctx.globalAlpha = clamp(a); ctx.translate(650, 920); ctx.rotate(0.05);
      fillRR(ctx, -70, -42, 140, 74, 30, CREAM, INK, 7); fillCircle(ctx, 22, 26, 15, CREAM, INK, 7); ctx.beginPath(); ctx.moveTo(18, 34); ctx.lineTo(44, 64); ctx.lineTo(44, 34); ctx.closePath(); ctx.fillStyle = CREAM; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
      for (let i = 0; i < 3; i++) fillCircle(ctx, -34 + i * 34, -4, 8, INK);
      ctx.restore();
    }
    drawVignette(ctx, 0.28, '60,24,8', 0.62); E.drawGrain(ctx, t, 0.07);
    return;
  }
  if (t < 11.0) { // čas letí – den a noc
    const l = t - 6.6, p = l / 4.4;
    const zoom = 1.03 + 0.025 * Math.sin(p * Math.PI * 2);
    ctx.save(); ctx.translate(540, 1000); ctx.scale(zoom, zoom); ctx.translate(-540 + 8 * Math.sin(t * 3), -1000);
    S.drawClassroom(ctx, t, {
      season: 0, dayPhase: 0.5 + 0.5 * Math.cos(l * 2.9), era: 0, age: 0.03 + 0.06 * p, decay: 0.03 * p, mood: 'normal', teacherPose: 'write', teacherX: 900, writing: 1,
      layers: 0.5 + l * 0.5, board: { progress: 0.62 + p * 0.2 }, clock: { h: (11 + l * 5.5) % 12, m: (l * 520 + l * l * 30) % 60, s: (l * 2200) % 60 }, clockShake: 0.15, studentLookY: -0.5, tomArmUp: 0,
    });
    // letící listy papíru a vítr
    const r = rng(22);
    for (let i = 0; i < 7; i++) { const x = ((r() * W + t * (240 + r() * 200)) % (W + 200)) - 100, y = 300 + r() * 1100 + Math.sin(t * 3 + i) * 50; ctx.save(); ctx.translate(x, y); ctx.rotate(t * (2 + r() * 2) + i); fillRR(ctx, -34, -44, 68, 88, 6, CREAM, INK, 7); for (let k = 0; k < 3; k++) line(ctx, -20, -22 + k * 18, 20, -22 + k * 18, 'rgba(21,18,37,0.45)', 5); ctx.restore(); }
    // oblouky pohybu hodin
    ctx.save(); ctx.strokeStyle = 'rgba(21,18,37,0.5)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(936, 208, 124 + k * 16, -2.2 + l * 5, -1.2 + l * 5); ctx.stroke(); }
    ctx.restore();
    ctx.restore();
    drawVignette(ctx, 0.3, '30,20,50', 0.6); E.drawGrain(ctx, t, 0.075);
    return;
  }
  if (t < 15.8) { // roční období
    const l = t - 11.0, idx = Math.min(4, Math.floor(l / 1.05)), season = [0, 1, 2, 3, 0][idx], sl = l - idx * 1.05;
    const sw = bump(sl, 0, 0.2);
    ctx.save(); ctx.translate(Math.sin(t * 70) * 12 * sw, Math.cos(t * 63) * 9 * sw);
    S.drawClassroom(ctx, t, {
      season, dayPhase: 1, era: 0, age: 0.12 + 0.42 * clamp(l / 4.4), decay: 0.03 * l, mood: 'normal', teacherPose: 'write', teacherX: 900, writing: 1,
      layers: 2.4 + l * 1.4, board: { progress: 0.9 + l * 0.02 }, clock: { h: (11 + l * 7.5) % 12, m: (l * 760) % 60, s: (l * 3000) % 60 }, clockShake: 0.2, studentLookY: -0.45, tomArmUp: 0,
    });
    seasonWeather(ctx, l, season, t);
    // nálepka ročního období v okně (komiksová)
    ctx.restore();
    drawVignette(ctx, 0.28, '40,20,20', 0.62); E.drawGrain(ctx, t, 0.07);
    return;
  }
  if (t < 20.6) { // hluboký čas
    const l = t - 15.8, p = l / 4.8;
    const era = l < 1.0 ? 0 : l < 2.0 ? 1 : 2;
    const zoom = 1.02 + 0.04 * ease.inOutSine(seg(l, 0, 4.8));
    ctx.save(); ctx.translate(540, 1000); ctx.scale(zoom, zoom); ctx.translate(-540, -1000);
    S.drawClassroom(ctx, t, {
      season: l < 2.2 ? 2 : 3, dayPhase: 1, era, age: clamp(0.54 + l * 0.34, 0, 1), decay: clamp(l / 2.5), mood: 'normal', teacherPose: 'write', teacherX: 900, writing: 1,
      layers: 6 + l * 2.6, board: { progress: 0.93 }, clock: { h: 10, m: 59, s: 50 }, clockShake: 0.55 + 0.35 * Math.abs(Math.sin(t * 7)), clockBroken: l > 1.6, studentLookY: -0.4, tomArmUp: 0,
    });
    if (l < 1.0) { // letící kalendáře
      const r = rng(29);
      for (let i = 0; i < 5; i++) { const x = ((r() * W + l * (500 + i * 90)) % (W + 200)) - 100, y = 300 + r() * 800; ctx.save(); ctx.translate(x, y); ctx.rotate(l * 5 + i); fillRR(ctx, -70, -84, 140, 168, 14, CREAM, INK, 9); fillRR(ctx, -70, -84, 140, 46, 14, RED, INK, 9); outlinedText(ctx, ['PONDĚLÍ', 'ÚTERÝ', 'STŘEDA', 'ČTVRTEK', 'PÁTEK'][i], 0, 18, { font: 'Bangers', size: 38, fill: INK, stroke: null, strokeW: 0 }); ctx.restore(); }
    }
    ctx.restore();
    drawVignette(ctx, 0.34, '24,20,20', 0.58); E.drawGrain(ctx, t, 0.08);
    return;
  }
  if (t < 24.2) { // A TEĎ… a starý Tomáš zvedá ruku
    const l = t - 20.6;
    const zoom = 1.035 + 0.03 * ease.inOutSine(seg(l, 0, 3.6));
    ctx.save(); ctx.translate(540, 1000); ctx.scale(zoom, zoom); ctx.translate(-540, -1000);
    const armUp = ease.outBack(seg(l, 0.18, 0.85), 1.3) + 0.03 * Math.sin(t * 22) * (l > 0.85 ? 1 : 0);
    S.drawClassroom(ctx, t, {
      season: 3, dayPhase: 1, era: 2, age: 1, decay: 1, mood: 'normal', teacherPose: l < 2.35 ? 'write' : 'front', teacherX: 900, writing: l < 2.35 ? 1 : 0.2, teacherTurn: l > 2.1 ? 0.8 : 0.3, teacherAngry: 0.1, teacherSmile: 0.15,
      layers: 20, board: { progress: 0.95 }, clock: { h: 10, m: 59, s: 50 }, clockShake: 0.8 + 0.3 * Math.abs(Math.sin(t * 8)), clockBroken: true, tomArmUp: clamp(armUp, 0, 1), talkTom: l > 2.0 ? 0.55 + 0.25 * Math.abs(Math.sin(t * 10)) : 0.08, studentLookY: -0.1,
    });
    ctx.restore();
    // podpisová karta
    if (t >= 20.95 && t <= 23.0) { ctx.save(); ctx.translate(0, -280); E.drawSignature(ctx, t, 20.95, 22.98, 'comic'); ctx.restore(); }
    drawVignette(ctx, 0.34, '24,20,20', 0.58); E.drawGrain(ctx, t, 0.08);
    return;
  }
  if (t < 29.3) { // zvrat: učitelka a zlatý zvonek
    const l = t - 24.2;
    const ringP = seg(l, 4.0, 4.25);
    const ringK = l >= 4.0 ? Math.exp(-(l - 4.0) * 2.4) : 0;
    const walkP = ease.inOutCubic(seg(l, 0.0, 0.95));
    const teacherX = lerp(650, 915, walkP);
    const bell = l >= 1.9 ? clamp(ease.outBack(seg(l, 1.9, 2.25), 1.8), 0, 1.3) : 0;
    let pose = 'front';
    if (l >= 1.9) pose = 'bell'; else pose = 'front';
    const jump = l >= 4.0 ? Math.abs(Math.sin((l - 4.0) * 13)) * 0.9 * (1 - seg(l, 4.35, 4.55)) : 0;
    const gone = l > 4.32;
    ctx.save(); ctx.translate(Math.sin(t * 70) * 14 * ringK, Math.cos(t * 61) * 10 * ringK);
    S.drawClassroom(ctx, t, {
      season: 3, dayPhase: 1, era: 2, age: 1, decay: 1, mood: l > 1.85 ? 'shock' : 'normal', teacherPose: pose, teacherX, teacherWalk: l < 0.95 ? 1 : 0, teacherWalkPhase: l * 11, teacherAngry: l < 0.9 ? 0.1 : 0.0, teacherSmile: l > 0.95 ? 0.7 : 0.2, bell: clamp(bell, 0, 1),
      layers: 20, board: { progress: 0.95 }, clock: { h: 10, m: 59, s: 50 }, clockShake: l < 4.08 ? 0.5 : 0, clockBroken: true,
      hideStudents: gone, studentsJumpAll: jump, tomArmUp: 0,
    });
    // šokové vlny a CRRRR!
    if (l >= 4.0 && l < 5.1) {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      for (let k = 0; k < 4; k++) { const p = clamp(((l - 4.0) * 1.6 - k * 0.16) / 0.7); if (p > 0 && p < 1) { ctx.strokeStyle = `rgba(255,241,168,${0.85 * (1 - p)})`; ctx.lineWidth = 26 * (1 - p) + 5; ctx.beginPath(); ctx.arc(820, 640, 100 + p * 860, 0, Math.PI * 2); ctx.stroke(); } }
      ctx.restore();
      const sp = clamp(ease.outBack(seg(l, 4.0, 4.18), 2.2), 0.01, 1.2) * (1 - 0.6 * seg(l, 4.85, 5.1));
      ctx.save(); ctx.translate(540, 780); ctx.rotate(-0.09 + 0.02 * Math.sin(t * 30)); ctx.scale(sp, sp);
      starBurst(ctx, 0, 0, 490, 300, 18, '#fff8e0', INK, 16, 0, 21, 0.1);
      starBurst(ctx, 0, 0, 420, 245, 14, YELLOW, INK, 12, 0.12, 27, 0.12);
      outlinedText(ctx, 'CRRRR!', 0, 10, { font: 'Bangers', size: 230, fill: RED, stroke: INK, strokeW: 14, letterSpacing: 3 });
      ctx.restore();
      // malé hvězdičky
      for (const [x, y, c, r] of [[150, 470, PINK, 54], [930, 500, BLUE, 48], [170, 1080, TEAL, 40], [900, 1090, RED, 44]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 4 + x) * 0.3); starBurst(ctx, 0, 0, r, r, 5, c, INK, 9, 0, x, 0.2); ctx.restore(); }
      if (gone) { ctx.fillStyle = 'rgba(255,246,229,0.22)'; ctx.fillRect(0, 1320, W, 600); }
    }
    ctx.restore();
    drawVignette(ctx, 0.3, '24,20,20', 0.58); E.drawGrain(ctx, t, 0.08);
    return;
  }
  if (t < 30.8) { // ticho
    const l = t - 29.3;
    const zoom = 1.02 + 0.03 * ease.inOutSine(seg(l, 0, 1.5));
    ctx.save(); ctx.translate(540, 1000); ctx.scale(zoom, zoom); ctx.translate(-540, -1000);
    S.drawClassroom(ctx, t, {
      season: 3, dayPhase: 1, era: 2, age: 1, decay: 1, hideStudents: true, teacherPose: 'coffee', teacherX: 840, coffee: 1, teacherSmile: 0.8, teacherAngry: 0,
      layers: 20, board: { progress: 0.95 }, clock: { h: 11, m: 0, s: Math.floor(l * 4) % 60 }, clockShake: 0, clockBroken: false,
    });
    // zlatý zvonek odložený na lavici v popředí
    ctx.save(); ctx.translate(230, 1760); ctx.rotate(-0.16);
    fillRR(ctx, -28, -150, 56, 150, 22, '#c98a1f', INK, 9);
    ctx.beginPath(); ctx.moveTo(-98, -10); ctx.quadraticCurveTo(-102, -168, 0, -178); ctx.quadraticCurveTo(102, -168, 98, -10); ctx.closePath();
    ctx.fillStyle = lg(ctx, -96, -176, 94, 0, [[0, '#fff1a8'], [0.45, '#ffcf3f'], [1, '#c98a1f']]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke();
    fillRR(ctx, -108, -20, 216, 34, 14, '#e0a52c', INK, 9); fillCircle(ctx, 0, 28, 24, '#b57a1c', INK, 9);
    glow(ctx, 0, -70, 220, '#ffe680', 0.36, 'screen'); ctx.restore();
    ctx.restore();
    drawVignette(ctx, 0.32, '24,20,20', 0.58); E.drawGrain(ctx, t, 0.075);
    return;
  }
  // 30.8–32.8: „A ještě něco dodám…“ + žáci nakukují
  {
    const l = t - 30.8;
    const zoom = 1.02 + 0.04 * ease.inOutSine(seg(l, 0, 2.0));
    ctx.save(); ctx.translate(540, 1000); ctx.scale(zoom, zoom); ctx.translate(-540, -1000);
    S.drawClassroom(ctx, t, {
      season: 3, dayPhase: 1, era: 2, age: 1, decay: 1, peek: true, teacherPose: l > 0.85 ? 'front' : 'coffee', teacherX: 850, coffee: l > 0.85 ? 0 : 1, teacherSmile: 0.9, teacherAngry: 0, teacherTurn: 0.2,
      layers: 20, board: { progress: 0.95 }, clock: { h: 11, m: 0, s: 5 + Math.floor(l * 3) % 50 }, clockShake: 0, clockBroken: false,
    });
    ctx.restore();
    // bublina
    drawBubble(ctx, l, 540, 380, 455, 185, [
      { text: 'A JEŠTĚ NĚCO', size: 104, color: INK },
      { text: 'DODÁM…', size: 146, color: RED },
    ], { tailX: 130, tailY: 160, tailLen: 80, popDur: 0.22, t, redLine: 1, base: 0.15 });
    drawVignette(ctx, 0.32, '24,20,20', 0.58); E.drawGrain(ctx, t, 0.075);
  }
}

function draw(ctx, t) {
  drawFrame(ctx, t);
  // střihové záblesky
  flashCut(ctx, t, 2.2, 0.2, 0.9); flashCut(ctx, t, 6.6, 0.14, 0.5, '#fff2b0'); flashCut(ctx, t, 11.0, 0.14, 0.5, '#fff2b0'); flashCut(ctx, t, 15.8, 0.16, 0.6, '#fff2b0');
  flashCut(ctx, t, 24.2, 0.14, 0.45, '#fff2b0'); flashCut(ctx, t, 29.3, 0.2, 0.85, '#fff8e0'); flashCut(ctx, t, 30.8, 0.14, 0.4, '#fff2b0');

  // titulky (na konci vrácené hodiny používají čas 0–2,2 s jako na začátku)
  const capT = t >= 32.8 ? t - 32.8 : t;
  for (const c of CAPS) {
    if (t >= 32.8 && c.t0 > 2.3) continue;
    if (t < 32.8 && t < 2.2 && c.t0 > 2.3) continue;
    E.drawCaption(ctx, { ...c, font: 'Bangers', color: '#fffaf0', stroke: INK, strokeW: 0.085, glow: 'rgba(21,18,37,0.45)' }, capT);
  }
  // brand
  ctx.save(); ctx.globalAlpha = 0.72;
  outlinedText(ctx, 'ultimateweb', 48, 72, { font: 'PoppinsBold', size: 25, fill: 'rgba(255,250,235,0.95)', stroke: 'rgba(21,18,37,0.75)', strokeW: 6, align: 'left', letterSpacing: 0.5 });
  ctx.restore();
  if (t < 0.08) E.flashOverlay(ctx, 1 - seg(t, 0, 0.08), '#ffd23f');
}

module.exports = { id: 'posledni-minuta', duration, keyTimes, keyLabels, draw, crf: 20 };

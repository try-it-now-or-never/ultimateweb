'use strict';
/* „Poslední minuta“ – komiksové postavy: učitelka a tři žáci. */
const E = require('./engine');
const { rgba, lighten, darken, lg, rg, rr, fillRR, circle, fillCircle, ellipse, softEllipse, glow, limb, line, clamp, lerp, seg, bump, E: ease } = E;

const INK = '#151225', CREAM = '#fff6e5', YELLOW = '#ffd23f', RED = '#ff4d4d', BLUE = '#2457ff', PINK = '#ff5da2', TEAL = '#2ec4b6', PURPLE = '#6c4bd8';

function starBurst(ctx, x, y, rx, ry, points, fill, stroke = INK, lw = 10, rot = 0, seed = 1, jitter = 0.12) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2;
    const rad = i % 2 ? 1 - jitter - hashSeat(seed + i) * 0.1 : 1 + hashSeat(seed + i * 3) * jitter;
    const px = Math.cos(a) * rx * rad, py = Math.sin(a) * ry * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'miter'; ctx.stroke(); }
  ctx.restore();
}
const hashSeat = n => E.fract(Math.sin(n * 91.7 + 3.1) * 43758.5453);

/* učitelka – frontální pohled. anchor = střed chodidel */
function drawTeacherFront(ctx, x, y, s, o = {}) {
  const { t = 0, age = 0, arm = 'side', bell = 0, coffee = 0, angry = 0.4, smile = 0, blink = 0, turn = 0, walkPhase = 0, walking = 0 } = o;
  const hair = age > 0.55 ? '#c9c4d8' : age > 0.2 ? '#6e6577' : '#4a2f2a';
  const hairHi = age > 0.55 ? '#f0edf8' : '#7a5140';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // stín
  softEllipse(ctx, 0, 6, 88, 18, '#2a1428', 0.3);
  // boty
  fillRR(ctx, -42, -26, 40, 26, 10, '#3a2a5c', INK, 5); fillRR(ctx, 4, -26, 40, 26, 10, '#3a2a5c', INK, 5);
  // sukně
  ctx.beginPath(); ctx.moveTo(-38, -240); ctx.lineTo(38, -240); ctx.lineTo(64, -20); ctx.lineTo(-64, -20); ctx.closePath();
  ctx.fillStyle = lg(ctx, -60, -240, 60, -20, [[0, '#5a4bc4'], [1, '#3c2f96']]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  for (let i = 0; i < 4; i++) line(ctx, -30 + i * 22, -226, -44 + i * 30, -32, 'rgba(20,14,50,0.35)', 5);
  // svetr / kardigan
  ctx.save(); ctx.translate(0, -8 * Math.abs(Math.sin(walkPhase)) * walking);
  ctx.beginPath(); ctx.moveTo(-58, -236); ctx.quadraticCurveTo(-76, -300, -52, -368); ctx.quadraticCurveTo(-20, -394, 0, -394); ctx.quadraticCurveTo(20, -394, 52, -368); ctx.quadraticCurveTo(76, -300, 58, -236); ctx.closePath();
  ctx.fillStyle = lg(ctx, -60, -380, 60, -240, [[0, '#9a7bf0'], [0.5, '#7c5de0'], [1, '#573cb8']]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  // límec a knoflíky
  ctx.beginPath(); ctx.moveTo(-26, -382); ctx.lineTo(0, -330); ctx.lineTo(26, -382); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  for (let i = 0; i < 3; i++) fillCircle(ctx, 0, -300 + i * 28, 7, CREAM);
  // ruce
  const drawArm = (side, mode) => {
    // side: -1 vlevo (z našeho pohledu), +1 vpravo
    let ex, ey, wx, wy, hand = '#f2c4a0';
    if (mode === 'bell') { ex = side * 66, ey = -380; wx = side * 78, wy = -470 + 8 * Math.sin(t * 18) * bell; }
    else if (mode === 'coffee') { ex = side * 62, ey = -290; wx = side * 34, wy = -330; }
    else if (mode === 'point') { ex = side * 68, ey = -354; wx = side * 98, wy = -440; }
    else if (mode === 'hip') { ex = side * 68, ey = -300; wx = side * 42, wy = -256; }
    else { ex = side * 66, ey = -296 + 8 * Math.sin(walkPhase + (side > 0 ? Math.PI : 0)) * walking; wx = side * 64, wy = -232 + 10 * Math.sin(walkPhase + (side > 0 ? Math.PI : 0)) * walking; }
    limb(ctx, [[side * 50, -358], [ex, ey], [wx, wy]], 36, side === 1 ? '#7c5de0' : '#6c50cc', { outline: INK, outlineW: 6 });
    fillCircle(ctx, wx, wy, 18, hand); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    return [wx, wy];
  };
  if (arm === 'bell' || arm === 'point') { drawArm(-1, 'hip'); } else if (arm === 'coffee') { drawArm(-1, 'coffee'); } else { drawArm(-1, 'side'); }
  const [rwx, rwy] = drawArm(1, arm === 'bell' ? 'bell' : arm === 'coffee' ? 'coffee' : arm === 'point' ? 'point' : 'side');
  if (arm === 'bell' && bell > 0.02) {
    // zlatý ruční zvonek
    ctx.save(); ctx.translate(rwx + 4, rwy - 42); ctx.rotate(0.18 * Math.sin(t * 26) * bell);
    fillRR(ctx, -10, -46, 20, 48, 8, '#c98a1f', INK, 5); // rukojeť
    ctx.beginPath(); ctx.moveTo(-36, -4); ctx.quadraticCurveTo(-38, -58, 0, -62); ctx.quadraticCurveTo(38, -58, 36, -4); ctx.closePath();
    ctx.fillStyle = lg(ctx, -36, -60, 34, 0, [[0, '#fff1a8'], [0.45, '#ffcf3f'], [1, '#c98a1f']]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
    fillRR(ctx, -40, -10, 80, 14, 7, '#e0a52c', INK, 5); fillCircle(ctx, 0, 12, 10, '#b57a1c', INK, 5);
    glow(ctx, 0, -24, 120, '#ffe680', 0.4 + 0.3 * bell, 'screen');
    ctx.restore();
  }
  if (arm === 'coffee') {
    fillRR(ctx, rwx + 8, rwy - 54, 54, 56, 12, '#fff6e5', INK, 6); ctx.strokeStyle = '#fff6e5'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(rwx + 62, rwy - 26, 16, -1.2, 1.2); ctx.stroke();
    fillRR(ctx, rwx + 14, rwy - 48, 42, 12, 5, '#7a4a2a');
    for (let i = 0; i < 2; i++) { ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(t * 3 + i)})`; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(rwx + 26 + i * 16, rwy - 66); ctx.quadraticCurveTo(rwx + 16 + i * 16 + 8 * Math.sin(t * 4 + i), rwy - 86, rwx + 28 + i * 16, rwy - 104); ctx.stroke(); }
  }
  // hlava – učitelka s drdolem a brýlemi
  ctx.save(); ctx.translate(0, -436);
  // drdol
  fillCircle(ctx, 0, -78, 34, hair); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  fillCircle(ctx, -8, -84, 14, rgba('#ffffff', 0.16));
  // uši + krk
  fillCircle(ctx, -50, 6, 13, '#e8b18c'); fillCircle(ctx, 50, 6, 13, '#e8b18c');
  fillRR(ctx, -20, 38, 40, 40, 12, '#e0a47e');
  // obličej
  ctx.beginPath(); ctx.moveTo(-50, -36); ctx.bezierCurveTo(-58, 16, -34, 50, 0, 56); ctx.bezierCurveTo(34, 50, 58, 16, 50, -36); ctx.bezierCurveTo(40, -72, -40, -72, -50, -36); ctx.closePath();
  ctx.fillStyle = lg(ctx, -40, -60, 36, 56, [[0, '#ffe0c4'], [0.5, '#f2c4a0'], [1, '#cf9574']]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  // vlasy – ofina a boky
  ctx.beginPath(); ctx.moveTo(-54, -10); ctx.bezierCurveTo(-66, -66, -34, -92, 0, -92); ctx.bezierCurveTo(34, -92, 66, -66, 54, -10); ctx.quadraticCurveTo(46, -42, 26, -48); ctx.quadraticCurveTo(0, -34, -26, -48); ctx.quadraticCurveTo(-46, -42, -54, -10); ctx.closePath();
  ctx.fillStyle = hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-32, -68); ctx.quadraticCurveTo(-6, -82, 22, -72); ctx.strokeStyle = hairHi; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
  // brýle
  for (const side of [-1, 1]) {
    const ex = side * 25, ey = -4;
    ctx.beginPath(); ctx.ellipse(ex - 8, ey, 19, 10 * (1 - blink * 0.9), 0, 0, Math.PI * 2); ctx.fillStyle = '#fffaf2'; ctx.fill();
    fillCircle(ctx, ex - 4 + turn * 4, ey + 1, 9, '#2e5b48'); fillCircle(ctx, ex - 2 + turn * 4, ey, 4, INK); fillCircle(ctx, ex - 6, ey - 3, 3, '#fff');
    ctx.beginPath(); ctx.ellipse(ex - 8, ey, 21, 17, 0, 0, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side === -1 ? ex - 28 : ex + 12, ey - 2); ctx.lineTo(side * 52, ey - 6); ctx.stroke();
  }
  line(ctx, -6, -4, 6, -4, INK, 5);
  // obočí, nos, ústa
  ctx.strokeStyle = age > 0.55 ? '#8a869c' : '#3a2420'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-44, -28 + angry * 4); ctx.lineTo(-14, -32 - angry * 5); ctx.moveTo(44, -28 + angry * 4); ctx.lineTo(14, -32 - angry * 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(-4, 14, 6, 16); ctx.strokeStyle = 'rgba(120,60,50,0.65)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-16, 30 + smile * 2); ctx.quadraticCurveTo(0, 30 + smile * 14 + (smile < 0 ? 10 : 0), 16, 30 + smile * 2); ctx.strokeStyle = '#a83a48'; ctx.lineWidth = 7; ctx.stroke();
  // vrásky při stáří
  if (age > 0.3) { ctx.strokeStyle = `rgba(120,70,60,${0.5 * age})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-20, 42); ctx.quadraticCurveTo(0, 48, 20, 42); ctx.moveTo(-32, 20); ctx.lineTo(-38, 26); ctx.moveTo(32, 20); ctx.lineTo(38, 26); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

/* učitelka od zad – píše na tabuli */
function drawTeacherBack(ctx, x, y, s, o = {}) {
  const { t = 0, age = 0, writing = 0.5, turn = 0 } = o;
  const hair = age > 0.55 ? '#c9c4d8' : age > 0.2 ? '#6e6577' : '#4a2f2a';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  softEllipse(ctx, 0, 6, 86, 18, '#2a1428', 0.3);
  fillRR(ctx, -40, -26, 38, 26, 10, '#3a2a5c', INK, 5); fillRR(ctx, 2, -26, 38, 26, 10, '#3a2a5c', INK, 5);
  ctx.beginPath(); ctx.moveTo(-38, -240); ctx.lineTo(38, -240); ctx.lineTo(62, -20); ctx.lineTo(-62, -20); ctx.closePath(); ctx.fillStyle = '#4a3cae'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  // kardigan zezadu
  ctx.beginPath(); ctx.moveTo(-58, -236); ctx.quadraticCurveTo(-76, -300, -52, -368); ctx.quadraticCurveTo(-20, -392, 0, -392); ctx.quadraticCurveTo(20, -392, 52, -368); ctx.quadraticCurveTo(76, -300, 58, -236); ctx.closePath();
  ctx.fillStyle = lg(ctx, -60, -380, 60, -240, [[0, '#9276ec'], [0.5, '#7657da'], [1, '#5439b2']]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  // levá ruka v bok, pravá píše
  limb(ctx, [[-50, -354], [-72, -296], [-48, -256]], 36, '#6c50cc', { outline: INK, outlineW: 6 }); fillCircle(ctx, -46, -254, 18, '#f2c4a0');
  const wx = 64 + Math.sin(t * 13) * 22 * writing, wy = -344 + Math.cos(t * 17) * 16 * writing;
  limb(ctx, [[50, -356], [82, -380], [wx, wy]], 36, '#7c5de0', { outline: INK, outlineW: 6 }); fillCircle(ctx, wx + 4, wy, 18, '#f2c4a0');
  // křída
  fillRR(ctx, wx + 10, wy - 8, 30, 12, 5, '#fffdf4', INK, 4);
  // hlava zezadu s drdolem
  ctx.save(); ctx.translate(0, -436); ctx.rotate(-0.08 + turn * 0.5);
  fillCircle(ctx, 0, -80, 36, hair); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  fillCircle(ctx, -22, 4, 13, '#e8b18c'); fillCircle(ctx, 22, 4, 13, '#e8b18c');
  ctx.beginPath(); ctx.ellipse(0, 0, 54, 58, 0, 0, Math.PI * 2); ctx.fillStyle = hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -6, 34, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = rgba('#ffffff', 0.18); ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/* žák za lavicí – horní polovina těla. (x,y) = střed horní hrany lavice */
function drawStudent(ctx, x, y, s, o = {}) {
  const { kind = 'tom', t = 0, age = 0, mood = 'normal', armUp = 0, jump = 0, lookX = 0, lookY = 0, blink = 0, talk = 0, time = 0 } = o;
  const P = kind === 'tom' ? { hoodie: '#2bbf8a', hoodieD: '#168a68', hair: '#6b4226', skin: '#f2c19d', desk: '#38a6ff', book: '#ff5d7a' }
    : kind === 'bara' ? { hoodie: '#ff6fae', hoodieD: '#d9468a', hair: '#8a4a2a', skin: '#ffd0b0', desk: '#ffb52e', book: '#38a6ff' }
    : { hoodie: '#4f7cff', hoodieD: '#3158cf', hair: '#3a2a2a', skin: '#d9a47e', desk: '#7bd36a', book: '#ffd23f' };
  ctx.save(); ctx.translate(x, y - jump * 120); ctx.scale(s, s);
  // židle za zády (malý náznak)
  fillRR(ctx, -66, -150, 132, 190, 26, '#c77a3a', INK, 7);
  ctx.save();
  if (jump > 0.02) ctx.translate(0, 0);
  // tělo
  ctx.beginPath(); ctx.moveTo(-74, 6); ctx.quadraticCurveTo(-84, -100, -52, -156); ctx.quadraticCurveTo(-20, -178, 0, -178); ctx.quadraticCurveTo(20, -178, 52, -156); ctx.quadraticCurveTo(84, -100, 74, 6); ctx.closePath();
  ctx.fillStyle = lg(ctx, -70, -170, 70, 10, [[0, lighten(P.hoodie, 0.22)], [0.5, P.hoodie], [1, P.hoodieD]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  // kapuce
  ctx.beginPath(); ctx.ellipse(0, -166, 54, 18, 0, 0, Math.PI * 2); ctx.fillStyle = P.hoodieD; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  // ruce na lavici / nahoře
  const armY = -10;
  if (kind === 'tom' && armUp > 0.02) {
    const ex = 74, ey = lerp(-70, -168, armUp), wx = 82 + 6 * Math.sin(t * 9) * armUp, wy = lerp(-6, -262, armUp);
    limb(ctx, [[46, -130], [ex, ey], [wx, wy]], 34, '#2bbf8a', { outline: INK, outlineW: 6 }); fillCircle(ctx, wx, wy, 18, P.skin); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    limb(ctx, [[-46, -130], [-72, -70], [-58, armY]], 34, '#22a67a', { outline: INK, outlineW: 6 });
  } else {
    limb(ctx, [[-46, -128], [-76, -66], [-52, armY]], 34, P.hoodieD, { outline: INK, outlineW: 6 });
    limb(ctx, [[46, -128], [76, -66], [52, armY]], 34, P.hoodie, { outline: INK, outlineW: 6 });
    fillCircle(ctx, -50, armY, 18, P.skin); fillCircle(ctx, 50, armY, 18, P.skin);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-50, armY, 18, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(50, armY, 18, 0, Math.PI * 2); ctx.stroke();
  }
  // hlava
  ctx.save(); ctx.translate(lookX * 8, -206 + 3 * Math.sin(t * 1.8) + jump * 4); ctx.rotate(lookX * 0.06);
  // uši
  fillCircle(ctx, -54, 4, 14, P.skin); fillCircle(ctx, 54, 4, 14, P.skin); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-54, 4, 14, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(54, 4, 14, 0, Math.PI * 2); ctx.stroke();
  // obličej
  ctx.beginPath(); ctx.ellipse(0, 0, 56, 60, 0, 0, Math.PI * 2); ctx.fillStyle = lg(ctx, -40, -50, 40, 55, [[0, lighten(P.skin, 0.25)], [0.55, P.skin], [1, darken(P.skin, 0.16)]]); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  // oči
  for (const side of [-1, 1]) {
    const ex = side * 22, ey = -4;
    if (kind === 'filip') {
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - 13, ey); ctx.quadraticCurveTo(ex, ey + 8, ex + 13, ey); ctx.stroke();
    } else if (mood === 'shock' || mood === 'horror') {
      ctx.beginPath(); ctx.arc(ex, ey, 16, 0, Math.PI * 2); ctx.fillStyle = '#fffaf2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); fillCircle(ctx, ex + lookX * 4, ey + lookY * 4, 5, INK);
      if (mood === 'horror') { ctx.beginPath(); ctx.arc(ex, ey, 19, 0, Math.PI * 2); ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.stroke(); }
    } else {
      ctx.beginPath(); ctx.ellipse(ex, ey, 15, 17 * (1 - blink * 0.9), 0, 0, Math.PI * 2); ctx.fillStyle = '#fffaf2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
      fillCircle(ctx, ex + lookX * 6, ey + lookY * 6, 8, kind === 'bara' ? '#3f8f5a' : '#6b4a2a'); fillCircle(ctx, ex + lookX * 6, ey + lookY * 6, 4, INK); fillCircle(ctx, ex + lookX * 6 - 3, ey + lookY * 6 - 4, 3, '#fff');
    }
    // obočí
    ctx.strokeStyle = age > 0.5 ? '#f2f0f8' : INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
    if (mood === 'shock' || mood === 'horror') { ctx.beginPath(); ctx.moveTo(ex - 14, ey - 30 + side * 6); ctx.lineTo(ex + 14, ey - 38 - side * 4); ctx.stroke(); }
    else if (mood === 'bored') { ctx.beginPath(); ctx.moveTo(ex - 14, ey - 24); ctx.lineTo(ex + 14, ey - 22); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(ex - 14, ey - 28); ctx.quadraticCurveTo(ex, ey - 36, ex + 14, ey - 28); ctx.stroke(); }
  }
  // nos a pusa
  ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(6, 17, -2, 19); ctx.strokeStyle = 'rgba(110,60,45,0.65)'; ctx.lineWidth = 5; ctx.stroke();
  if (mood === 'shock' || mood === 'horror') { ctx.beginPath(); ctx.ellipse(0, 34, 14, 15, 0, 0, Math.PI * 2); ctx.fillStyle = '#3a1620'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); }
  else if (talk > 0.05) { ctx.beginPath(); ctx.ellipse(0, 33, 12, 4 + 9 * talk, 0, 0, Math.PI * 2); ctx.fillStyle = '#3a1620'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(-13, 32); ctx.quadraticCurveTo(0, 32 + (mood === 'bored' ? -5 : 9), 13, 32); ctx.strokeStyle = '#8a3340'; ctx.lineWidth = 6; ctx.stroke(); }
  // vlasy
  if (kind === 'bara') {
    // copy
    fillCircle(ctx, -66, 20 + Math.sin(t * 2) * 4, 22, age > 0.5 ? '#d9d5e8' : '#8a4a2a'); fillCircle(ctx, 66, 20 + Math.sin(t * 2) * 4, 22, age > 0.5 ? '#d9d5e8' : '#8a4a2a');
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-66, 20, 22, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(66, 20, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-56, -8); ctx.bezierCurveTo(-64, -76, -30, -92, 0, -92); ctx.bezierCurveTo(30, -92, 64, -76, 56, -8); ctx.quadraticCurveTo(40, -42, 24, -48); ctx.quadraticCurveTo(0, -34, -24, -48); ctx.quadraticCurveTo(-40, -42, -56, -8); ctx.closePath();
    ctx.fillStyle = age > 0.5 ? '#d9d5e8' : '#8a4a2a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
    // brýle
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 22, -3, 21, 0, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); }
    line(ctx, -1, -3, 1, -3, INK, 5);
  } else if (kind === 'filip') {
    // čepice / tmavé vlasy
    ctx.beginPath(); ctx.moveTo(-58, -10); ctx.bezierCurveTo(-62, -82, 62, -82, 58, -10); ctx.quadraticCurveTo(0, -38, -58, -10); ctx.closePath(); ctx.fillStyle = age > 0.5 ? '#d9d5e8' : '#3a2a2a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  } else {
    // rozcuchané hnědé vlasy
    ctx.beginPath(); ctx.moveTo(-58, -8); ctx.bezierCurveTo(-66, -62, -44, -88, -30, -80); ctx.lineTo(-22, -108); ctx.lineTo(-6, -86); ctx.lineTo(8, -114); ctx.lineTo(22, -84); ctx.lineTo(42, -100); ctx.lineTo(38, -70); ctx.bezierCurveTo(58, -56, 66, -36, 58, -8); ctx.quadraticCurveTo(40, -42, 24, -46); ctx.quadraticCurveTo(0, -30, -24, -46); ctx.quadraticCurveTo(-40, -42, -58, -8); ctx.closePath();
    ctx.fillStyle = age > 0.5 ? '#eeeaf8' : P.hair; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
  }
  // stáří: vousy, vrásky, brýle
  if (age > 0.25 && kind !== 'bara') {
    const b = clamp((age - 0.25) / 0.75);
    // dlouhý vous
    ctx.beginPath(); ctx.moveTo(-44, 26); ctx.quadraticCurveTo(-56, 90 + b * 150, -18 + 5 * Math.sin(t * 2), 110 + b * 200); ctx.quadraticCurveTo(0, 80 + b * 170, 18 - 5 * Math.sin(t * 2), 110 + b * 200); ctx.quadraticCurveTo(56, 90 + b * 150, 44, 26); ctx.quadraticCurveTo(0, 58, -44, 26); ctx.closePath();
    ctx.fillStyle = '#f6f3ff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16, 34); ctx.quadraticCurveTo(0, 26, 16, 34); ctx.strokeStyle = '#cfc9e4'; ctx.lineWidth = 4; ctx.stroke();
    // knírek
    ctx.beginPath(); ctx.moveTo(-22, 22); ctx.quadraticCurveTo(0, 12, 22, 22); ctx.strokeStyle = '#f6f3ff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
  }
  if (age > 0.45) {
    ctx.strokeStyle = `rgba(90,60,60,${0.55 * clamp((age - 0.45) / 0.55)})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, 8); ctx.lineTo(-40, 13); ctx.moveTo(34, 8); ctx.lineTo(40, 13); ctx.moveTo(-14, 4); ctx.quadraticCurveTo(0, 10, 14, 4); ctx.stroke();
  }
  ctx.restore();
  // Zzz pro Filipa
  if (kind === 'filip' && mood !== 'shock' && mood !== 'horror' && mood !== 'gone') {
    for (let i = 0; i < 3; i++) {
      const p = E.fract(t * 0.55 + i * 0.33), zx = 78 + i * 26 + 10 * Math.sin(t * 1.5 + i), zy = -300 - i * 34 - p * 30;
      E.outlinedText(ctx, 'Z', zx, zy, { font: 'Bangers', size: 30 + i * 8, fill: BLUE, stroke: INK, strokeW: 5, alpha: 0.45 + 0.55 * (1 - p) });
    }
  }
  // pavučina nad Filipem ve stáří
  if (kind === 'filip' && age > 0.35) {
    const a = clamp((age - 0.35) / 0.65);
    ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const cx = 108, cy = -286;
    for (let i = 0; i < 5; i++) { const ang = 0.35 + i * 0.32; ctx.beginPath(); ctx.moveTo(cx - Math.cos(ang) * 96, cy + Math.sin(ang) * 80); ctx.lineTo(cx, cy); ctx.stroke(); }
    for (const rad of [36, 66, 96]) { ctx.beginPath(); ctx.arc(cx, cy, rad, 0.55, 1.95); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
  // lavice
  fillRR(ctx, -104, 2, 208, 34, 12, P.desk, INK, 8);
  fillRR(ctx, -94, 36, 188, 150, 10, '#c77a3a', INK, 8);
  fillRR(ctx, -70, 48, 140, 36, 8, 'rgba(60,30,20,0.22)');
  fillRR(ctx, -22, 46, 44, 16, 6, '#8a4515', INK, 5);
  // sešit na lavici
  ctx.save(); ctx.translate(-56, 2); ctx.rotate(-0.1); fillRR(ctx, -36, -14, 72, 22, 6, P.book, INK, 5); fillRR(ctx, -28, -10, 40, 6, 3, 'rgba(255,255,255,0.6)'); ctx.restore();
  ctx.restore();
}

module.exports = { INK, CREAM, YELLOW, RED, BLUE, PINK, TEAL, PURPLE, starBurst, drawTeacherFront, drawTeacherBack, drawStudent, hashSeat };

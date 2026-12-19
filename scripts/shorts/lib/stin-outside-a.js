'use strict';
/* „Stín, který mě předběhl“ – zlatý podvečer: hook a honička městem. */
const E = require('./engine');
const { W, H, clamp, lerp, seg, bump, hash, hash2, rng, E: ease, rgba, lg, rg, rr, fillRR, circle, fillCircle, ellipse, softEllipse, glow, line, limb, poly, outlinedText, particles, drawVignette } = E;
const M = require('./matej');

function skyGolden(ctx, t, o = {}) {
  const { sunX = 760, sunY = 520, sunR = 150, morning = false } = o;
  if (morning) {
    ctx.fillStyle = lg(ctx, 0, 0, 0, 1400, [[0, '#4fa8e8'], [0.4, '#8fd6f5'], [0.72, '#ffe4a8'], [1, '#ffc98a']]); ctx.fillRect(0, 0, W, 1400);
  } else {
    ctx.fillStyle = lg(ctx, 0, 0, 0, 1400, [[0, '#2c1a64'], [0.32, '#7a3b86'], [0.58, '#e7696f'], [0.8, '#ff9e5e'], [1, '#ffd27a']]); ctx.fillRect(0, 0, W, 1400);
  }
  // sluneční záře a paprsky
  glow(ctx, sunX, sunY, sunR * 5.2, morning ? '#fff4c2' : '#ffd27a', morning ? 0.6 : 0.55, 'screen');
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2 + Math.sin(t * 0.25 + i) * 0.04;
    const g = ctx.createLinearGradient(sunX, sunY, sunX + Math.cos(a) * 1100, sunY + Math.sin(a) * 1100);
    g.addColorStop(0, morning ? 'rgba(255,245,200,0.2)' : 'rgba(255,220,150,0.22)'); g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sunX, sunY);
    ctx.lineTo(sunX + Math.cos(a - (morning ? 0.05 : 0.035)) * 1300, sunY + Math.sin(a - 0.035) * 1300);
    ctx.lineTo(sunX + Math.cos(a + 0.035) * 1300, sunY + Math.sin(a + 0.035) * 1300); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  fillCircle(ctx, sunX, sunY, sunR, morning ? '#fffbe8' : '#fff0b8');
  glow(ctx, sunX, sunY, sunR * 2.4, '#fff3cf', 0.8, 'screen');
  // měkké mraky
  const cr = rng(morning ? 71 : 37);
  for (let i = 0; i < 6; i++) {
    const cx = ((cr() * (W + 500) + t * (6 + i * 3)) % (W + 500)) - 250, cy = 220 + cr() * 480, rw = 150 + cr() * 180;
    softEllipse(ctx, cx, cy, rw, 46 + cr() * 26, morning ? '#ffffff' : '#ffd0b0', morning ? 0.55 : 0.3, 'screen');
    softEllipse(ctx, cx + rw * 0.45, cy + 16, rw * 0.7, 36, morning ? '#ffffff' : '#ffb79c', morning ? 0.4 : 0.24, 'screen');
  }
}

function drawRowHouses(ctx, t, scroll, baseY, morning = false) {
  const unit = 300;
  const i0 = Math.floor((scroll - 100) / unit);
  for (let i = i0; i < i0 + 6; i++) {
    const x = i * unit - scroll, w = unit - 14, h = 330 + hash(i * 2.3 + 1) * 190;
    const cols = morning ? ['#f2b38a', '#e9957a', '#f6cc9a', '#d98a8a', '#efc39a'] : ['#7c3a82', '#c25476', '#e0796a', '#8a4088', '#d0687a'];
    const col = cols[Math.abs(i) % cols.length];
    // střecha
    ctx.fillStyle = morning ? '#9c5548' : '#3d1f56';
    ctx.beginPath(); ctx.moveTo(x - 12, baseY - h); ctx.lineTo(x + w * 0.5, baseY - h - 74 - hash(i * 1.7) * 40); ctx.lineTo(x + w + 12, baseY - h); ctx.closePath(); ctx.fill();
    fillRR(ctx, x, baseY - h, w, h + 30, 4, col);
    fillRR(ctx, x, baseY - h, w, 18, 4, morning ? 'rgba(255,240,220,0.4)' : 'rgba(60,25,80,0.45)');
    // okna
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const wx = x + 36 + c * 82, wy = baseY - h + 56 + r * 118, k = hash2(i * 3.7 + c, r * 2.9 + 1);
      fillRR(ctx, wx - 6, wy - 6, 66, 88, 6, morning ? '#fff3e0' : '#3a1c52');
      ctx.fillStyle = morning ? (k > 0.5 ? 'rgba(255,250,230,0.9)' : 'rgba(120,180,210,0.85)') : (k > 0.48 ? 'rgba(255,224,150,0.95)' : 'rgba(50,30,90,0.9)');
      fillRR(ctx, wx, wy, 54, 76, 4, ctx.fillStyle);
      ctx.strokeStyle = morning ? '#c98a6e' : '#3a1c52'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx + 27, wy); ctx.lineTo(wx + 27, wy + 76); ctx.moveTo(wx, wy + 38); ctx.lineTo(wx + 54, wy + 38); ctx.stroke();
      if (k > 0.35 && !morning) glow(ctx, wx + 27, wy + 40, 80, '#ffd27a', 0.2, 'screen');
    }
    // markýza
    fillRR(ctx, x + 16, baseY - 88, w - 32, 26, 8, morning ? '#d94b4b' : '#ff5d6a');
    for (let s = 0; s < 7; s++) fillCircle(ctx, x + 34 + s * 38, baseY - 62, 19, morning ? (s % 2 ? '#fff0d8' : '#d94b4b') : (s % 2 ? '#ffd27a' : '#ff5d6a'));
  }
}

function drawTree(ctx, x, y, s, t, morning = false, seed = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  fillRR(ctx, -14, -190, 28, 200, 10, morning ? '#6e4a32' : '#3a2148');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + hash(seed + i) * 0.6, r = 72 + hash(seed + i * 3) * 30;
    const cx = Math.cos(a) * 54 + Math.sin(t * 1.2 + i) * 5, cy = -250 + Math.sin(a) * 46;
    fillCircle(ctx, cx, cy, r, morning ? ['#4fae6e', '#3f9860', '#6cc47e'][i % 3] : ['#c2543f', '#e0783f', '#f2a13f', '#9c3f52'][i % 4]);
  }
  ctx.restore();
}

/* ---------- S1 hook: boty na chodníku a odtržení stínu (0–2.4 s) ---------- */
function sceneHook(ctx, local, t, o = {}) {
  const zoom = 1 + 0.055 * ease.inOutSine(seg(local, 0, 2.4));
  ctx.save(); ctx.translate(540, 1250); ctx.scale(zoom, zoom); ctx.translate(-540, -1250);
  // nebe a horizont
  skyGolden(ctx, t, { sunX: 250, sunY: 560, sunR: 130 });
  // vzdálené město
  const r = rng(61);
  for (let i = 0; i < 11; i++) { const bw = 70 + r() * 70, bh = 90 + r() * 190; fillRR(ctx, -40 + i * 110, 700 - bh, bw, bh + 40, 6, 'rgba(60,30,86,0.75)'); for (let k = 0; k < 4; k++) if (r() > 0.45) { ctx.fillStyle = 'rgba(255,215,140,0.7)'; ctx.fillRect(-26 + i * 110 + (k % 2) * 28, 690 - bh + Math.floor(k / 2) * 44, 14, 20); } }
  // chodník v perspektivě
  ctx.fillStyle = lg(ctx, 0, 700, 0, H, [[0, '#ffb168'], [0.3, '#e27d5f'], [0.68, '#9c4662'], [1, '#4d2752']]); ctx.fillRect(0, 700, W, 1300);
  ctx.save(); ctx.strokeStyle = 'rgba(70,25,60,0.28)'; ctx.lineWidth = 5;
  for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(540 + i * 50, 700); ctx.lineTo(540 + i * 290, H); ctx.stroke(); }
  for (let i = 0; i < 7; i++) { const y = 780 + i * i * 26 + i * 44; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  // teplé odlesky na zemi
  softEllipse(ctx, 260, 1180, 420, 360, '#ffe08a', 0.32, 'screen'); softEllipse(ctx, 800, 1500, 520, 300, '#ff7d7a', 0.2, 'screen');

  // Matějovy boty – velký detail
  const walking = ease.outCubic(seg(local, 0, 0.25)) * (1 - ease.inCubic(seg(local, 0.72, 0.95)));
  const stopP = ease.outCubic(seg(local, 0.62, 0.95));
  const ax = 330 - 40 * stopP, ph = local * 10.5;
  const bob = -Math.abs(Math.sin(ph)) * 20 * walking;
  const shX = local > 0.62 ? ax + 60 + ease.outCubic(seg(local, 0.62, 1.55)) * 470 : 0;
  // odstředivé čáry při odtržení
  if (local > 0.62 && local < 1.5) {
    const p = seg(local, 0.62, 1.5);
    ctx.save(); ctx.strokeStyle = `rgba(255,230,160,${0.7 * (1 - p)})`; ctx.lineWidth = 8; ctx.lineCap = 'round';
    const rr2 = rng(88);
    for (let i = 0; i < 9; i++) { const yy = 1090 + rr2() * 420, x1 = ax + 120 + rr2() * 120 + p * 380, len = 90 + rr2() * 150; ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x1 + len, yy - 26); ctx.stroke(); }
    ctx.restore();
  }
  // připoutaný stín (před odtržením)
  if (local < 0.66) {
    ctx.save(); ctx.translate(ax + 40, 1388); ctx.rotate(-0.12); ctx.transform(1, 0, -0.5, 0.5, 0, 0);
    M.drawShadowSide(ctx, 0, 0, 1.28, { t, phase: ph, mode: 'walk', alpha: 0.9, eyes: 0, rim: '#ffd580' });
    ctx.restore();
  }
  // boty a nohy
  ctx.save(); ctx.translate(ax, 1370 + bob);
  // zadní noha
  const l1 = Math.max(0, Math.sin(ph)) * 46 * walking, l2 = Math.max(0, -Math.sin(ph)) * 46 * walking;
  limb(ctx, [[-96, -760], [-110, -200], [-70, -l1 - 10]], 160, '#1b3157', { outline: '#0c1830', outlineW: 11 });
  limb(ctx, [[70, -760], [100, -210], [76, -l2 - 6]], 170, '#2b4b7c', { outline: '#0c1830', outlineW: 11 });
  line(ctx, -166, -480, -36, -462, 'rgba(120,160,230,0.3)', 12); line(ctx, 14, -470, 162, -488, 'rgba(140,180,250,0.34)', 12);
  // ponožky
  fillRR(ctx, -132, -l1 - 60, 124, 54, 16, '#fff3df', '#3a1418', 7); fillRR(ctx, 24, -l2 - 62, 126, 54, 16, '#fff3df', '#3a1418', 7);
  M.boot(ctx, -70, -l1 + 2, -0.06 - 0.1 * walking * Math.sin(ph), 3.3);
  M.boot(ctx, 86, -l2 + 4, 0.06 + 0.1 * walking * Math.sin(ph), 3.4);
  // highlight na špičce
  glow(ctx, 160, -l2 - 10, 180, '#ffe08a', 0.3, 'screen');
  ctx.restore();
  // prášící obláčky při rozjezdu stínu
  if (local > 0.62 && local < 1.35) {
    const p = seg(local, 0.62, 1.35);
    for (let i = 0; i < 6; i++) softEllipse(ctx, 420 + i * 56 + p * 230, 1370 - (i % 3) * 30 - p * 50, 46 + i * 6, 30, '#ffe6b8', 0.34 * (1 - p), 'screen');
  }
  // odtržený stín utíká / mává
  if (local >= 0.62) {
    const runP = ease.outCubic(seg(local, 0.62, 1.55));
    const sx = ax + 60 + runP * 470;
    const running = local < 1.55;
    const waveP = local > 1.6 ? ease.outBack(seg(local, 1.6, 1.9), 1.5) : 0;
    // klouzavý stín pod běžícím stínem
    softEllipse(ctx, sx, 1388, 190, 30, '#2a1640', 0.4);
    M.drawShadowSide(ctx, sx, 1378, 1.5, { t, phase: local * 16, mode: running ? 'run' : 'walk', lookBack: waveP * 0.85, wave: waveP, eyes: 1, alpha: 0.96 });
    if (!running) { // jiskřičky při otočení
      particles(ctx, t, { count: 14, seed: 51, color: '#ffe08a', size: [2, 6], alpha: 0.8, area: [sx - 120, 700, 300, 600], drift: [10, -30], wobble: 22, shape: 'spark', speed: 1 });
    }
  }
  // lístky a světelný prach
  particles(ctx, t, { count: 26, seed: 17, color: '#ffe1a0', size: [2.5, 7], alpha: 0.6, area: [0, 500, W, 1200], drift: [-34, 26], wobble: 36, shape: 'dot', speed: 0.9 });
  const lr = rng(42);
  for (let i = 0; i < 9; i++) {
    const lx = ((lr() * W + t * (40 + lr() * 50)) % (W + 100)) - 50, ly = 760 + lr() * 900 + Math.sin(t * 1.5 + i) * 40;
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(t * (1 + lr()) + i); ctx.scale(1, 0.5); fillCircle(ctx, 0, 0, 12 + lr() * 10, ['#ff9b4a', '#ffd166', '#ff6b6b'][i % 3]); ctx.restore();
  }
  ctx.restore();
  drawVignette(ctx, 0.6, '30,10,40', 0.5);
  E.drawGrain(ctx, t, 0.07);
}

/* ---------- S2 honička zlatým městem (2.4–7.2; local 0–4.8) ---------- */
function sceneChase(ctx, local, t) {
  const scroll = local * 360;
  const zoom = 1.03 + 0.03 * ease.inOutSine(seg(local, 0, 4.8));
  const sh = { x: Math.sin(t * 31) * 2.5, y: Math.cos(t * 27) * 3 };
  ctx.save(); ctx.translate(540 + sh.x, 1000 + sh.y); ctx.scale(zoom, zoom); ctx.translate(-540, -1000 - 6 * Math.sin(t * 2.2));
  skyGolden(ctx, t, { sunX: 790, sunY: 500, sunR: 170 });
  // vzdálené město
  {
    const baseY = 1160, off = scroll * 0.1 + 60, unit = 150;
    const i0 = Math.floor(off / unit) - 1;
    for (let i = i0; i < i0 + 10; i++) {
      const x = i * unit - off, h = 150 + hash(i * 2.7 + 5) * 210;
      fillRR(ctx, x, baseY - h, unit - 14, h + 30, 8, 'rgba(96,48,112,0.78)');
      fillCircle(ctx, x + (unit - 14) / 2, baseY - h, 9, 'rgba(96,48,112,0.78)');
      for (let k = 0; k < 4; k++) if (hash(i * 3.1 + k) > 0.55) { ctx.fillStyle = 'rgba(255,215,140,0.75)'; ctx.fillRect(x + 24 + (k % 2) * 44, baseY - h + 30 + Math.floor(k / 2) * 60, 20, 30); }
    }
  }
  // kopce / most
  softEllipse(ctx, 300, 1000, 600, 180, '#b85a6e', 0.5, 'screen'); softEllipse(ctx, 900, 1030, 520, 160, '#d2705f', 0.4, 'screen');
  // řada domů
  drawRowHouses(ctx, t, scroll * 0.85 + 120, 1340);
  // chodník a ulice
  ctx.fillStyle = lg(ctx, 0, 1330, 0, H, [[0, '#ffc27a'], [0.28, '#e08a5e'], [0.7, '#8f4360'], [1, '#3c214c']]); ctx.fillRect(0, 1330, W, 600);
  ctx.fillStyle = 'rgba(255,240,210,0.28)'; ctx.fillRect(0, 1326, W, 14);
  // dlažba jede s kamerou
  ctx.save(); ctx.strokeStyle = 'rgba(80,30,60,0.25)'; ctx.lineWidth = 5;
  const pOff = (local * 540) % 150;
  for (let i = -1; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 150 - pOff, 1360); ctx.lineTo(i * 150 - pOff - 90, 1620); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 1620); ctx.lineTo(W, 1620); ctx.stroke();
  ctx.restore();
  // lucerny a stromy (střední vrstva)
  for (let i = -1; i < 4; i++) {
    const lx = i * 780 - ((local * 520 + 380) % 780);
    fillRR(ctx, lx - 8, 820, 16, 560, 8, '#2a1740');
    ctx.beginPath(); ctx.arc(lx, 810, 44, Math.PI, 0); ctx.strokeStyle = '#2a1740'; ctx.lineWidth = 12; ctx.stroke();
    fillCircle(ctx, lx, 832, 30, '#fff0b8'); glow(ctx, lx, 840, 190, '#ffd27a', 0.55, 'screen');
  }
  for (let i = -1; i < 3; i++) {
    const tx = i * 980 - ((local * 400 + 900) % 980);
    drawTree(ctx, tx, 1380, 1.15, t, false, i + 3);
  }
  // Matěj běží
  const bounce = Math.abs(Math.sin(local * 15.5)) * 12;
  // prách za ním
  for (let i = 0; i < 5; i++) {
    const p = E.fract(local * 3.1 + i * 0.2);
    softEllipse(ctx, 250 - i * 62 - p * 130, 1468 - p * 60, 34 + p * 34, 22 + p * 22, '#ffe8c4', 0.36 * (1 - p), 'screen');
    softEllipse(ctx, 840 - p * 120, 1462 - p * 50, 30 + p * 26, 18 + p * 18, '#ffe8c4', 0.3 * (1 - p), 'screen');
  }
  const mx = 318, my = 1468, ms = 1.42;
  softEllipse(ctx, mx + 20, my + 10, 150, 26, '#3a1620', 0.45);
  M.drawMatejSide(ctx, mx, my, ms, { t, phase: local * 15.5, mode: 'run', blink: 0, mouth: 0.34, smile: 0.65, brow: 0.1, lookX: 0.35, lookY: 0, rim: '#ffd580' });
  // stín vpředu
  const sx = 770 + 34 * Math.sin(local * 2.2), sy = 1462, ss = 1.46;
  softEllipse(ctx, sx + 20, sy + 10, 180, 28, '#2a1640', 0.45);
  const waveP = Math.max(bump(local, 1.55, 0.55), bump(local, 4.3, 0.4));
  const backP = clamp(bump(local, 1.55, 0.75) * 1.3 + bump(local, 4.3, 0.6) * 1.3);
  glow(ctx, sx, sy - 280, 260, '#ffd27a', 0.18, 'screen');
  M.drawShadowSide(ctx, sx, sy, ss, { t, phase: local * 15.5 + 1.4, mode: 'run', lookBack: backP, wave: waveP, eyes: 1, alpha: 0.96 });
  // bublina „Pojď!“
  const bp = bump(local, 1.55, 0.5);
  if (bp > 0.02) {
    ctx.save(); ctx.globalAlpha = clamp(bp * 1.6); ctx.translate(sx - 20, sy - 520); ctx.scale(0.7 + 0.3 * bp, 0.7 + 0.3 * bp); ctx.rotate(0.05);
    fillRR(ctx, -104, -56, 208, 106, 34, '#fff6dc', '#4a2038', 6);
    ctx.beginPath(); ctx.moveTo(-30, 46); ctx.lineTo(-52, 92); ctx.lineTo(12, 48); ctx.closePath(); ctx.fillStyle = '#fff6dc'; ctx.fill(); ctx.strokeStyle = '#4a2038'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke();
    fillRR(ctx, -96, -48, 192, 90, 26, '#fff6dc');
    outlinedText(ctx, 'Pojď!', 0, 0, { font: 'Baloo2', size: 62, fill: '#d9483f', stroke: '#4a2038', strokeW: 0 });
    ctx.restore();
  }
  // létající lístky a jiskry
  const lr = rng(73);
  for (let i = 0; i < 16; i++) {
    const lx = W + 80 - ((lr() * (W + 200) + t * (220 + lr() * 300)) % (W + 200)), ly = 420 + lr() * 1000 + Math.sin(t * 2 + i) * 40;
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(t * (2 + lr() * 2) + i); ctx.scale(1, 0.5); fillCircle(ctx, 0, 0, 13 + lr() * 12, ['#ff9b4a', '#ffd166', '#ff6b6b', '#ffb347'][i % 4]); ctx.restore();
  }
  particles(ctx, t, { count: 26, seed: 24, color: '#ffe9b0', size: [2, 6], alpha: 0.55, area: [0, 300, W, 1300], drift: [-70, 18], wobble: 30, shape: 'dot', speed: 1.2 });
  // přední vrstva – tmavý keř/roh rychle
  const fg = (local * 760) % 1300;
  softEllipse(ctx, 1300 - fg, 1700, 300, 190, '#2a1240', 0.85);
  ctx.restore();
  drawVignette(ctx, 0.55, '30,10,40', 0.52);
  E.drawGrain(ctx, t, 0.07);
}

/* maminka – zjednodušená milá postava v korálovém svetru (pro venkovní scénu) */
function drawMomSide(ctx, x, y, s, o = {}) {
  const { t = 0, phase = 0, walking = 0, smile = 0.8, blink = 0, rim = '#ffd580', armHug = 0 } = o;
  const bob = -Math.abs(Math.sin(phase)) * 5 * walking;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  softEllipse(ctx, 0, 6, 110, 22, '#3a1620', 0.45);
  for (const [which, col] of [[-1, '#17606e'], [1, '#1f7d8c']]) {
    const ph = phase + (which === -1 ? Math.PI : 0), ang = 0.46 * Math.sin(ph) * walking, lift = Math.max(0, Math.cos(ph)) * walking;
    const kx = 72 * Math.sin(ang) + which * 5, ky = -150 + 72 * Math.cos(ang), fa = ang - 0.5 * lift - 0.06, fx = kx + 74 * Math.sin(fa), fy = ky + 74 * Math.cos(fa);
    limb(ctx, [[which * 4, -150 + bob], [kx, ky], [fx, fy - 4]], 36, col, { outline: '#0a2030', outlineW: 4 });
    fillRR(ctx, fx - 26, fy - 12, 58, 26, 13, '#f2e6d8', '#0a2030', 4);
  }
  ctx.save(); ctx.translate(0, bob); ctx.rotate(0.04);
  // svetr
  ctx.beginPath(); ctx.moveTo(-44, 16); ctx.quadraticCurveTo(-56, -50, -38, -132); ctx.quadraticCurveTo(-12, -158, 18, -150); ctx.quadraticCurveTo(48, -140, 46, -98); ctx.quadraticCurveTo(50, -40, 42, 16); ctx.closePath();
  ctx.fillStyle = lg(ctx, -40, -140, 46, 20, [[0, '#ff8d7a'], [0.5, '#ef6a68'], [1, '#bf4558']]); ctx.fill(); ctx.strokeStyle = '#3a1620'; ctx.lineWidth = 4.5; ctx.stroke();
  fillRR(ctx, -44, 0, 88, 24, 8, '#c2485a', '#3a1620', 4);
  for (let i = 0; i < 5; i++) fillCircle(ctx, -26 + i * 15, -70 - (i % 2) * 24, 5, 'rgba(255,240,220,0.55)');
  // ruka – volně nebo objetí
  {
    const a = 0.42 * Math.sin(phase) * walking, ex = 8 + 42 * Math.sin(a), ey = -114 + 42 * Math.cos(a), fa = a + 0.4, wx = ex + 40 * Math.sin(fa), wy = ey + 40 * Math.cos(fa);
    limb(ctx, [[10, -118], [ex, ey], [wx, wy]], 32, '#ef6a68', { outline: '#3a1620', outlineW: 4 }); fillCircle(ctx, wx, wy, 16, '#f2bf9b');
  }
  // hlava – vlasy do drdolu, jemný obličej z profilu
  ctx.save(); ctx.translate(16, -168); ctx.rotate(0.02 * Math.sin(t * 1.3));
  // drdol
  fillCircle(ctx, -52, -46, 32, '#7a4630'); fillCircle(ctx, -44, -40, 18, '#9a5e40');
  fillRR(ctx, -28, 50, 40, 46, 14, '#d1977a');
  // tvář
  ctx.beginPath(); ctx.moveTo(-40, -46); ctx.bezierCurveTo(-66, 0, -46, 58, -6, 66); ctx.quadraticCurveTo(42, 72, 58, 36); ctx.quadraticCurveTo(74, 18, 66, 2); ctx.quadraticCurveTo(80, -12, 62, -22); ctx.quadraticCurveTo(50, -48, 30, -52); ctx.bezierCurveTo(6, -70, -26, -66, -40, -46); ctx.closePath();
  ctx.fillStyle = lg(ctx, -40, -50, 56, 60, [[0, '#ffe0c4'], [0.5, '#f2bf9b'], [1, '#d1977a']]); ctx.fill();
  // oči, obočí, úsměv
  ctx.fillStyle = '#fffaf2'; ctx.beginPath(); ctx.ellipse(28, -14, 10, 9 * (1 - blink * 0.9), -0.1, 0, Math.PI * 2); ctx.fill();
  fillCircle(ctx, 31, -13, 5, '#3c8a62'); fillCircle(ctx, 32, -14, 2, '#fff');
  ctx.strokeStyle = '#3a1e1a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(16, -32); ctx.quadraticCurveTo(28, -38, 40, -31); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(36, 22); ctx.quadraticCurveTo(48, 24 + smile * 10, 58, 16); ctx.strokeStyle = '#a8424a'; ctx.lineWidth = 5; ctx.stroke();
  // stín pod očima, ruměnec
  softEllipse(ctx, 38, 10, 18, 11, '#ff7a6a', 0.35);
  // vlasy
  ctx.beginPath(); ctx.moveTo(26, -52); ctx.bezierCurveTo(0, -86, -52, -84, -58, -36); ctx.quadraticCurveTo(-54, -8, -34, 0); ctx.quadraticCurveTo(-20, -24, 6, -30); ctx.quadraticCurveTo(24, -26, 32, -40); ctx.closePath();
  ctx.fillStyle = lg(ctx, -50, -80, 20, -10, [[0, '#9a5e40'], [0.6, '#7a4630'], [1, '#5a3022']]); ctx.fill();
  ctx.strokeStyle = rgba(rim, 0.5); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10, -68); ctx.quadraticCurveTo(18, -62, 30, -44); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

module.exports = { skyGolden, drawRowHouses, drawTree, sceneHook, sceneChase, drawMomSide };

'use strict';
/* „Nechoď domů“ – pouliční scény: deštivá ulice, chůze, běh, dům č. 13. */
const E = require('./engine');
const { W, H, clamp, lerp, seg, bump, hash, hash2, rng, E: ease, rgba, lg, rg, rr, fillRR, circle, fillCircle, ellipse, softEllipse, glow, line, poly, limb, outlinedText, particles, rain, drawVignette } = E;
const A = require('./adam');

function drawSky(ctx, t, tint = 0) {
  ctx.fillStyle = lg(ctx, 0, 0, 0, 1300, [[0, '#03061a'], [0.35, '#0a1034'], [0.7, '#1f1848'], [1, '#3a1f55']]); ctx.fillRect(0, 0, W, 1320);
  // hvězdy
  const r = rng(5);
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * 700, a = 0.25 + 0.55 * Math.abs(Math.sin(t * (0.6 + r()) + r() * 9)); fillCircle(ctx, x, y, 1.3 + r() * 1.7, `rgba(200,225,255,${a})`); }
  // měsíc v oparu
  softEllipse(ctx, 800, 290, 360, 300, '#7e8cff', 0.3, 'screen');
  fillCircle(ctx, 800, 280, 86, 'rgba(215,225,255,0.82)'); fillCircle(ctx, 832, 258, 76, 'rgba(20,26,70,0.9)');
  glow(ctx, 800, 280, 260, '#9fb0ff', 0.24, 'screen');
  // oblačné pásy
  for (let i = 0; i < 5; i++) {
    const y = 430 + i * 90, x = ((t * (10 + i * 4) + i * 300) % (W + 700)) - 350;
    softEllipse(ctx, x, y, 420, 62, i % 2 ? '#5a3f8f' : '#2c3a7a', 0.28, 'screen');
    softEllipse(ctx, 980 - x * 0.6, y + 30, 360, 48, '#5a3f8f', 0.18, 'screen');
  }
}

function drawSkyline(ctx, t, scrollX, baseY, color, seed, hMin, hMax, wUnit = 180, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  const i0 = Math.floor(scrollX / wUnit) - 1;
  for (let i = i0; i < i0 + 11; i++) {
    const x = i * wUnit - scrollX, h = hMin + hash(i * 1.37 + seed) * (hMax - hMin), w = wUnit - 16;
    fillRR(ctx, x, baseY - h, w, h + 40, 6, color);
    const cols = 4, rows = Math.floor(h / 54);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const k = hash2(i * 7.1 + c * 3.3 + seed, r * 5.7 + 1.2);
      if (k > 0.52) {
        const fl = k > 0.93 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i + r)) : 1;
        ctx.fillStyle = k > 0.82 ? `rgba(86,225,255,${0.5 * fl})` : k > 0.72 ? `rgba(255,90,160,${0.45 * fl})` : `rgba(255,205,120,${0.62 * fl})`;
        ctx.fillRect(x + 16 + c * ((w - 26) / cols), baseY - h + 22 + r * 54, 14, 20);
      }
    }
  }
  ctx.restore();
}

function neonVertical(ctx, text, x, y, color, size, lh, alpha = 1) {
  ctx.save(); ctx.globalAlpha *= alpha;
  const chars = [...text];
  chars.forEach((ch, i) => {
    const yy = y + i * lh;
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 34;
    outlinedText(ctx, ch, x, yy, { font: 'Anton', size, fill: color, stroke: 'rgba(8,6,24,0.9)', strokeW: 5 });
    ctx.restore();
  });
  ctx.restore();
}
function neonSign(ctx, text, x, y, color, size, rot = 0, alpha = 1, font = 'Anton') {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot);
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 38;
  outlinedText(ctx, text, 0, 0, { font, size, fill: '#fff', stroke: color, strokeW: size * 0.055, letterSpacing: 3 });
  ctx.restore();
  outlinedText(ctx, text, 0, 0, { font, size, fill: color, stroke: darkStroke, strokeW: 3.5, letterSpacing: 3 });
  ctx.restore();
}
const darkStroke = 'rgba(8,6,24,0.85)';

function drawLamp(ctx, x, baseY, topY, color = '#ffb65c', armLen = 120, scale = 1, flicker = 1) {
  ctx.save();
  // světelný kužel
  const gy = baseY + 120;
  const cg = ctx.createLinearGradient(x - armLen, topY, x - armLen, gy);
  cg.addColorStop(0, rgba(color, 0.3 * flicker)); cg.addColorStop(0.6, rgba(color, 0.09 * flicker)); cg.addColorStop(1, rgba(color, 0));
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  ctx.beginPath(); ctx.moveTo(x - armLen - 26, topY + 10); ctx.lineTo(x - armLen + 26, topY + 10); ctx.lineTo(x - armLen + 330, gy); ctx.lineTo(x - armLen - 330, gy); ctx.closePath(); ctx.fillStyle = cg; ctx.fill();
  ctx.restore();
  // sloup
  fillRR(ctx, x - 9 * scale, topY, 18 * scale, baseY - topY + 20, 8 * scale, '#0a0e22');
  fillRR(ctx, x - 3 * scale, topY, 5 * scale, baseY - topY + 10, 3 * scale, 'rgba(80,110,180,0.4)');
  fillRR(ctx, x - 34 * scale, baseY - 20, 68 * scale, 34 * scale, 10 * scale, '#0a0e22');
  // rameno
  ctx.strokeStyle = '#0a0e22'; ctx.lineWidth = 16 * scale; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, topY + 14); ctx.quadraticCurveTo(x - armLen * 0.55, topY - 42 * scale, x - armLen, topY + 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(80,110,180,0.35)'; ctx.lineWidth = 4 * scale;
  ctx.beginPath(); ctx.moveTo(x - 6, topY + 14); ctx.quadraticCurveTo(x - armLen * 0.55, topY - 36 * scale, x - armLen + 6, topY + 2); ctx.stroke();
  // hlava
  fillRR(ctx, x - armLen - 38 * scale, topY, 76 * scale, 26 * scale, 12 * scale, '#0a0e22');
  fillRR(ctx, x - armLen - 28 * scale, topY + 22 * scale, 56 * scale, 12 * scale, 6 * scale, rgba('#ffe8b8', flicker));
  glow(ctx, x - armLen, topY + 34 * scale, 250 * scale, color, 0.6 * flicker, 'screen');
  ctx.restore();
}

function wetGround(ctx, t, scrollX, opts = {}) {
  const { y0 = 1290, signGlow = true } = opts;
  ctx.fillStyle = lg(ctx, 0, y0, 0, H, [[0, '#1a1a44'], [0.25, '#0b0f29'], [1, '#040612']]); ctx.fillRect(0, y0, W, H - y0);
  // obrubník
  fillRR(ctx, 0, y0 - 6, W, 22, 0, '#232750'); fillRR(ctx, 0, y0 + 14, W, 8, 0, 'rgba(0,0,0,0.45)');
  // mokré odlesky – svislé pruhy pod světly
  if (signGlow) {
    softEllipse(ctx, 170, y0 + 320, 240, 420, '#ff3b8d', 0.22, 'screen');
    softEllipse(ctx, 880, y0 + 280, 250, 380, '#38e8ff', 0.2, 'screen');
    softEllipse(ctx, 540, y0 + 340, 380, 380, '#ffb65c', 0.13, 'screen');
  }
  // vodorovné vlny odlesků
  ctx.save();
  const r = rng(77);
  for (let i = 0; i < 70; i++) {
    const x = r() * W, yy = y0 + 50 + r() * (H - y0 - 60), w = 30 + r() * 130;
    const col = ['rgba(255,59,141,0.22)', 'rgba(56,232,255,0.22)', 'rgba(255,182,92,0.2)', 'rgba(170,190,255,0.13)'][i % 4];
    ctx.strokeStyle = col; ctx.lineWidth = 3 + r() * 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + Math.sin(t * 2 + i) * 14, yy); ctx.lineTo(x + w + Math.sin(t * 2 + i) * 14, yy); ctx.stroke();
  }
  ctx.restore();
  // dlažba v perspektivě
  ctx.save(); ctx.strokeStyle = 'rgba(120,150,230,0.13)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const yy = y0 + 80 + i * i * 22 + i * 30; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
  ctx.restore();
}

function drawFacades(ctx, t, scrollX, baseY = 1300) {
  const unit = 620;
  const i0 = Math.floor((scrollX - 200) / unit);
  for (let i = i0; i < i0 + 4; i++) {
    const x = i * unit - scrollX;
    const h = 760 + hash(i * 2.1 + 3) * 240;
    const col = ['#151b40', '#1b1d4a', '#1e1a44', '#131c3c'][Math.abs(i) % 4];
    fillRR(ctx, x, baseY - h, unit + 6, h + 20, 0, col);
    // střecha a římsa
    fillRR(ctx, x - 8, baseY - h - 22, unit + 22, 30, 8, '#252a58');
    fillRR(ctx, x + 40, baseY - h - 82, 90, 64, 10, '#0d1230'); fillRR(ctx, x + 430, baseY - h - 62, 120, 44, 8, '#0d1230');
    // svislé rozvody
    ctx.strokeStyle = 'rgba(8,10,28,0.55)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + 560, baseY - h); ctx.lineTo(x + 560, baseY); ctx.stroke();
    // okna 4 sloupce × 5 řad
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
      const wx = x + 48 + c * 138, wy = baseY - h + 52 + r * 148, ww = 92, wh = 104;
      const k = hash2(i * 9.3 + c * 2.7, r * 4.1 + 0.7);
      const lit = k > 0.4;
      fillRR(ctx, wx - 8, wy - 8, ww + 16, wh + 16, 8, '#0b0f28');
      if (lit) {
        const fl = k > 0.94 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 6 + i * 2 + r)) : 1;
        const g = lg(ctx, wx, wy, wx, wy + wh, k > 0.78 ? [[0, rgba('#7fe9ff', 0.9 * fl)], [1, rgba('#2a6fbf', 0.75 * fl)]] : [[0, rgba('#ffe0a0', 0.92 * fl)], [1, rgba('#ff9c52', 0.78 * fl)]]);
        fillRR(ctx, wx, wy, ww, wh, 4, g);
        // silueta záclony / květináče
        ctx.fillStyle = 'rgba(20,16,40,0.35)'; ctx.fillRect(wx + (c % 2 ? 12 : 54), wy, 24, wh);
        if (hash(k * 17 + i) > 0.55) { ctx.fillRect(wx, wy + 70, ww, 34); }
        glow(ctx, wx + ww / 2, wy + wh / 2, 130, k > 0.78 ? '#38e8ff' : '#ffb65c', 0.22 * fl, 'screen');
      } else {
        ctx.fillStyle = lg(ctx, wx, wy, wx + ww, wy + wh, [[0, '#101a3e'], [1, '#1c2a5e']]);
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeStyle = 'rgba(120,160,255,0.15)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
      }
      // balkon
      if (r === 2 || r === 4) { fillRR(ctx, wx - 20, wy + wh + 4, ww + 40, 16, 5, '#2a2f62'); }
    }
    // pruhy paneláku
    ctx.strokeStyle = 'rgba(8,10,30,0.35)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, baseY - h + 310); ctx.lineTo(x + unit, baseY - h + 310); ctx.moveTo(x, baseY - h + 606); ctx.lineTo(x + unit, baseY - h + 606); ctx.stroke();
  }
}

/* ---------- S2: ulice, Adam čte zprávu (3.0–6.3; local 0–3.3) ---------- */
function sceneStreet(ctx, local, t) {
  const zoom = 1 + 0.075 * ease.inOutSine(seg(local, 0, 3.3));
  ctx.save();
  ctx.translate(540, 980); ctx.scale(zoom, zoom); ctx.translate(-540 + 12 * Math.sin(t * 0.5), -980);
  drawSky(ctx, t);
  drawSkyline(ctx, t, 40 + local * 10, 1190, '#10163a', 3.2, 260, 520, 150, 0.95);
  // střední patro – domy
  const r = rng(19);
  for (let i = -1; i < 7; i++) {
    const x = i * 230 + 40 - local * 12, h = 340 + hash(i * 3.7 + 1) * 190;
    const col = ['#151d45', '#1a1f4d', '#211b48'][Math.abs(i) % 3];
    fillRR(ctx, x, 1260 - h, 220, h + 20, 8, col);
    for (let rr2 = 0; rr2 < 4; rr2++) for (let cc = 0; cc < 3; cc++) {
      const k = hash2(i * 5.1 + cc, rr2 * 3.3);
      if (k > 0.42) { ctx.fillStyle = k > 0.8 ? 'rgba(90,225,255,0.6)' : 'rgba(255,205,120,0.66)'; ctx.fillRect(x + 26 + cc * 62, 1260 - h + 42 + rr2 * 76, 34, 44); }
    }
  }
  // neonové cedule
  neonVertical(ctx, 'NONSTOP', 130, 650, '#ff4d9d', 84, 92, 0.95);
  neonSign(ctx, 'BISTRO', 880, 760, '#3be8ff', 76, 0.03, 0.95);
  neonSign(ctx, '24', 760, 940, '#ffd166', 70, -0.04, 0.9);
  // světlo z oken
  glow(ctx, 150, 820, 280, '#ff4d9d', 0.22, 'screen'); glow(ctx, 880, 760, 270, '#38e8ff', 0.22, 'screen');

  wetGround(ctx, t, 0, { y0: 1280 });
  drawLamp(ctx, 905, 1390, 720, '#ffc06a', 120, 1.05, 0.85 + 0.15 * Math.sin(t * 23));
  drawLamp(ctx, 185, 1300, 880, '#ffc06a', 74, 0.62, 0.8);

  // Adam
  const p = ease.inOutCubic(seg(local, 1.45, 3.2));
  const walking = ease.outCubic(seg(local, 1.4, 1.85));
  const phase = Math.max(0, local - 1.4) * 7.6;
  const ax = 560, ay = lerp(1490, 1592, p), s = lerp(1.26, 1.46, p);
  // odraz na mokré zemi
  softEllipse(ctx, ax, ay + 90, 150, 320, '#1d8ba0', 0.22, 'screen');
  softEllipse(ctx, ax, ay + 10, 150, 34, '#000000', 0.5);
  glow(ctx, ax + 40, ay - 280 * s, 280, '#38e8ff', 0.16, 'screen');
  A.drawAdamFront(ctx, ax, ay, s, {
    t, phase, walking, lookX: 0, lookY: lerp(0.8, -0.05, ease.inOutCubic(seg(local, 2.2, 2.62))),
    blink: A.blinkVal(t, 0.2), mouth: 0, smile: lerp(-0.35, -0.1, seg(local, 2.2, 2.7)), brow: lerp(0.55, 0.25, seg(local, 2.2, 2.65)),
    headTilt: lerp(0.05, -0.02, seg(local, 2.2, 2.65)), armPhone: true, phone: true,
  });
  // plovoucí bublina zprávy
  const bp = ease.outBack(seg(local, 0.08, 0.4), 1.2) * (1 - ease.inCubic(seg(local, 1.35, 1.7)));
  if (bp > 0.01) {
    ctx.save(); ctx.globalAlpha = clamp(bp); ctx.translate(690 + 48 * (1 - clamp(bp)), 505); ctx.rotate(0.035 + 0.01 * Math.sin(t * 1.3)); ctx.scale(0.85 + 0.15 * bp, 0.85 + 0.15 * bp);
    ctx.save(); ctx.shadowColor = 'rgba(56,232,255,0.5)'; ctx.shadowBlur = 36;
    fillRR(ctx, -215, -68, 430, 136, 34, 'rgba(8,14,38,0.9)', 'rgba(56,232,255,0.55)', 3); ctx.restore();
    fillRR(ctx, -215, -68, 10, 136, 5, '#38e8ff');
    fillCircle(ctx, -160, -8, 34, '#1a8ba0'); ctx.strokeStyle = '#8feaff'; ctx.lineWidth = 4; ctx.stroke();
    outlinedText(ctx, 'J', -160, -6, { font: 'PoppinsExtraBold', size: 36, fill: '#eafcff', stroke: null, strokeW: 0 });
    outlinedText(ctx, 'JÁ  ·  teď', -108, -34, { font: 'PoppinsBold', size: 23, fill: '#7fe9ff', stroke: null, strokeW: 0, align: 'left' });
    outlinedText(ctx, 'Nechoď domů.', -108, 14, { font: 'PoppinsExtraBold', size: 41, fill: '#ffffff', stroke: null, strokeW: 0, align: 'left' });
    ctx.restore();
  }
  // déšť
  rain(ctx, t, { count: 90, speed: 1250, alpha: 0.22, len: 46, slant: -0.2, seed: 4, lw: 1.8 });
  rain(ctx, t, { count: 46, speed: 1900, alpha: 0.32, len: 82, slant: -0.22, seed: 8, lw: 3 });
  ctx.restore();
  drawVignette(ctx, 0.66, '0,0,0', 0.48);
  // barevný nádech
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = lg(ctx, 0, 0, W, 0, [[0, 'rgba(56,232,255,0.2)'], [0.5, 'rgba(255,59,141,0.08)'], [1, 'rgba(56,232,255,0.14)']]); ctx.fillRect(0, 0, W, H); ctx.restore();
}

/* temná postava sledující Adama (v pozadí) */
function drawStalker(ctx, x, y, s, phase, alpha = 1, t = 0) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  softEllipse(ctx, 0, 6, 90, 18, '#000000', 0.5);
  for (const side of [-1, 1]) {
    const ang = 0.5 * Math.sin(phase + (side === 1 ? Math.PI : 0));
    limb(ctx, [[side * 18, -150], [side * 18 + 66 * Math.sin(ang), -70], [side * 18 + 70 * Math.sin(ang), -8]], 32, '#0a0e22', { outline: '#02040c', outlineW: 3 });
    fillRR(ctx, side * 18 + 70 * Math.sin(ang) - 26, -12, 52, 22, 10, '#070a18');
  }
  // dlouhý plášť
  ctx.beginPath(); ctx.moveTo(-48, -132); ctx.quadraticCurveTo(-66, -60, -58, 24); ctx.lineTo(58, 24); ctx.quadraticCurveTo(66, -60, 48, -132); ctx.quadraticCurveTo(0, -160, -48, -132); ctx.closePath();
  ctx.fillStyle = lg(ctx, -50, -150, 50, 20, [[0, '#1a2040'], [0.5, '#0b1026'], [1, '#05070f']]); ctx.fill();
  // kapuce + hlava
  ctx.beginPath(); ctx.moveTo(-42, -126); ctx.quadraticCurveTo(-52, -206, 0, -218); ctx.quadraticCurveTo(52, -206, 42, -126); ctx.closePath(); ctx.fillStyle = '#0b1026'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, -162, 28, 34, 0, 0, Math.PI * 2); ctx.fillStyle = '#03050d'; ctx.fill();
  // zářící oči
  fillCircle(ctx, -5, -166, 3.6, '#9ff4ff'); fillCircle(ctx, 14, -166, 3.6, '#9ff4ff'); glow(ctx, 5, -166, 30, '#38e8ff', 0.8, 'screen');
  // telefon v ruce
  const hx = 62, hy = -88 + Math.sin(phase) * 5;
  limb(ctx, [[40, -118], [58, -104], [hx, hy]], 26, '#10162f', { outline: '#02040c', outlineW: 3 });
  fillRR(ctx, hx - 12, hy - 34, 26, 48, 6, '#060912', '#38e8ff', 2);
  glow(ctx, hx, hy - 10, 78, '#38e8ff', 0.65, 'screen');
  ctx.restore();
}

/* ---------- S3: kamera sleduje Adama (6.3–10.0; local 0–3.7) ---------- */
function sceneWalk(ctx, local, t) {
  const speed = 260 + 90 * ease.inCubic(seg(local, 2.8, 3.7));
  const scroll = 200 + local * 300 + 60 * local * local * 0.3;
  const shake = { x: Math.sin(t * 31) * 3, y: Math.cos(t * 27) * 3 };
  ctx.save(); ctx.translate(shake.x, shake.y);
  drawSky(ctx, t);
  drawSkyline(ctx, t, scroll * 0.08 + 80, 1180, '#11163c', 8.4, 240, 470, 140, 0.95);
  // patrové domy
  ctx.save(); ctx.translate(-((scroll * 0.35) % 620), 0); drawFacades(ctx, t, 0, 1260); ctx.restore();
  ctx.save(); ctx.translate(-((scroll * 0.35) % 620) - 620, 0); drawFacades(ctx, t, 0, 1260); ctx.restore();
  wetGround(ctx, t, 0, { y0: 1260 });
  // dlažba – spáry jedou s kamerou
  ctx.save(); ctx.strokeStyle = 'rgba(150,180,255,0.12)'; ctx.lineWidth = 4;
  const off = (scroll * 1.0) % 160;
  for (let i = -1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 160 - off, 1330); ctx.lineTo(i * 160 - off - 60, 1490); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(150,180,255,0.1)'; ctx.beginPath(); ctx.moveTo(0, 1490); ctx.lineTo(W, 1490); ctx.stroke();
  ctx.restore();
  // lampy jedou s kamerou (střední vrstva)
  for (let i = -1; i < 4; i++) {
    const lx = i * 780 - ((scroll * 0.8 + 150) % 780);
    drawLamp(ctx, lx, 1390, 650, '#ffc06a', 112, 0.95, 0.85 + 0.15 * Math.sin(t * 17 + i));
  }
  // sledující postava (je za Adamem)
  const stalkA = ease.outCubic(seg(local, 0.9, 1.5)) * (1 - ease.inCubic(seg(local, 2.62, 2.8)));
  if (stalkA > 0.01) {
    const sy = 1456, sx = 150 + local * 26;
    softEllipse(ctx, sx + 30, sy + 90, 130, 280, '#38e8ff', 0.14 * stalkA, 'screen');
    drawStalker(ctx, sx, sy, 1.5, local * 7.4, stalkA, t);
  }
  // Adam
  const running = local > 3.3;
  const phase = local * 7.6 + Math.pow(Math.max(0, local - 3.1), 2) * 7;
  const ax = 552, ay = 1452, s = 1.32;
  softEllipse(ctx, ax, ay + 100, 150, 300, '#1d8ba0', 0.2, 'screen');
  glow(ctx, ax + 70, ay - 150, 260, '#38e8ff', 0.16, 'screen');
  const lookBack = Math.sin(Math.PI * seg(local, 2.3, 2.95)) ** 0.7;
  A.drawAdamSide(ctx, ax, ay, s, {
    t, phase, mode: running ? 'run' : 'walk', lookBack, blink: A.blinkVal(t, 0.5), mouth: running ? 0.25 : 0,
    smile: -0.15, brow: lerp(0.5, 0.8, lookBack), lookX: 0, lookY: 0, holdPhone: true,
  });
  // přední vrstva – sloupky a keře rychleji
  const fgOff = (scroll * 2.1) % 900;
  for (let i = -1; i < 3; i++) {
    const x = i * 900 - fgOff;
    fillRR(ctx, x, 1370, 34, 300, 10, '#050816');
    fillRR(ctx, x - 16, 1330, 66, 46, 12, '#050816');
    softEllipse(ctx, x + 60, 1640, 230, 70, '#03050f', 0.85);
  }
  rain(ctx, t, { count: 100, speed: 2600, alpha: 0.26, len: 120, slant: -0.55, seed: 14, lw: 2.4 });
  // rychlostní linky
  ctx.save(); ctx.globalAlpha = 0.2 + 0.25 * seg(local, 2.8, 3.6); ctx.strokeStyle = '#bfeaff'; ctx.lineCap = 'round';
  const rr2 = rng(23);
  for (let i = 0; i < 16; i++) { const y = rr2() * 1300 + 200, l = 80 + rr2() * 220, x = W - ((t * (1300 + rr2() * 900) + rr2() * W * 2) % (W + 400)); ctx.lineWidth = 2 + rr2() * 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y); ctx.stroke(); }
  ctx.restore();
  ctx.restore();
  drawVignette(ctx, 0.62, '0,0,0', 0.48);
}

/* ---------- S4: běh (10.0–12.2; local 0–2.2) ---------- */
function sceneRun(ctx, local, t) {
  if (local < 0.75) {
    // detail bot v louži
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#080c24'], [0.55, '#151a3e'], [1, '#050817']]); ctx.fillRect(0, 0, W, H);
    softEllipse(ctx, 300, 1250, 520, 400, '#ff3b8d', 0.28, 'screen'); softEllipse(ctx, 820, 1100, 480, 380, '#38e8ff', 0.26, 'screen');
    ctx.save(); ctx.strokeStyle = 'rgba(160,200,255,0.14)'; ctx.lineWidth = 5;
    for (let i = 0; i < 7; i++) { const y = 300 + i * 220 + (local * 900 % 220); ctx.beginPath(); ctx.moveTo(-50, y); ctx.lineTo(W + 50, y - 70); ctx.stroke(); }
    ctx.restore();
    const step = local / 0.375; // dva kroky
    const k = E.fract(step), sgn = step < 1 ? 1 : -1;
    const impact = bump(k, 0.08, 0.24);
    const shake = { x: Math.sin(t * 70) * 14 * impact, y: Math.cos(t * 63) * 10 * impact };
    // louže
    ctx.save(); ctx.translate(shake.x, shake.y);
    // kapky a šplouchání
    const splashT = E.fract(step);
    if (splashT < 0.55) {
      const rr2 = rng(101);
      for (let i = 0; i < 26; i++) {
        const ang = -Math.PI * (0.15 + rr2() * 0.7), v = 260 + rr2() * 520, p = splashT / 0.55;
        const x = 690 + Math.cos(ang) * v * p - sgn * 120 * p, y = 1360 + Math.sin(ang) * v * p + 680 * p * p;
        fillCircle(ctx, x, y, (5 + rr2() * 12) * (1 - p * 0.6), `rgba(170,230,255,${(1 - p) * 0.85})`);
      }
    }
    // odrazové kruhy
    for (const [lag, col] of [[0.0, '#8feaff'], [0.25, '#ff8cc4'], [0.5, '#ffd580']]) {
      const pp = E.fract(step + lag);
      ctx.strokeStyle = rgba(col, 0.42 * (1 - pp)); ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(650, 1390, 200 + pp * 420, 54 + pp * 120, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // nohy a boty (velký detail) – zadní noha se zvedá, přední dopadá
    const lift = Math.sin(Math.PI * k);
    limb(ctx, [[-260, 60], [90, 620], [330 - lift * 30, 1210 - lift * 90]], 200, '#111a33', { outline: '#04060f', outlineW: 12 });
    limb(ctx, [[-150, 150], [140, 610], [352 - lift * 26, 1216 - lift * 86]], 90, 'rgba(110,150,230,0.2)', { outline: null });
    A.sneaker(ctx, 350 - lift * 26, 1250 - lift * 90, -0.3 + 0.2 * lift, 3.9, '#8feaff');
    // přední noha dopadá
    const fx = 700, fy = 1372 + 22 * impact;
    limb(ctx, [[460, 80], [820, 660], [fx - 30, fy - 78]], 220, '#1b2747', { outline: '#04060f', outlineW: 12 });
    limb(ctx, [[520, 180], [816, 664], [fx - 40, fy - 110]], 74, 'rgba(150,190,255,0.22)', { outline: null });
    A.sneaker(ctx, fx, fy, 0.12 - 0.2 * impact, 4.25, '#ff8cc4');
    // odlesky na botě
    glow(ctx, fx + 40, fy - 40, 440, '#38e8ff', 0.22, 'screen');
    glow(ctx, 350 - lift * 26, 1250 - lift * 90, 300, '#ff8cc4', 0.18, 'screen');
    ctx.restore();
    rain(ctx, t, { count: 70, speed: 2400, alpha: 0.3, len: 110, slant: -0.6, seed: 31, lw: 4 });
    drawVignette(ctx, 0.65, '0,0,0', 0.46);
    return;
  }
  // boční běh
  const l2 = local - 0.75;
  const shake = { x: Math.sin(t * 47) * 9, y: Math.cos(t * 41) * 7 };
  ctx.save(); ctx.translate(shake.x, shake.y);
  drawSky(ctx, t);
  drawSkyline(ctx, t, 400 + l2 * 900, 1170, '#12163e', 11.2, 240, 460, 140, 0.95);
  ctx.save(); ctx.translate(-((l2 * 760 + 150) % 620), 0); drawFacades(ctx, t, 0, 1250); ctx.restore();
  ctx.save(); ctx.translate(-((l2 * 760 + 150) % 620) - 620, 0); drawFacades(ctx, t, 0, 1250); ctx.restore();
  ctx.save(); ctx.translate(-((l2 * 760 + 150) % 620) - 1240, 0); drawFacades(ctx, t, 0, 1250); ctx.restore();
  wetGround(ctx, t, 0, { y0: 1250 });
  // lampy
  for (let i = -1; i < 3; i++) { const lx = i * 760 - ((l2 * 1150 + 420) % 760); drawLamp(ctx, lx, 1380, 610, '#ffc06a', 104, 0.92, 0.8 + 0.2 * Math.sin(t * 21 + i)); }
  // rychlostní linky za ním
  ctx.save(); ctx.lineCap = 'round';
  const rr2 = rng(41);
  for (let i = 0; i < 26; i++) {
    const y = 240 + rr2() * 1300, l = 140 + rr2() * 360, x = W - ((t * (1700 + rr2() * 1700) + rr2() * W * 2) % (W + 600));
    ctx.strokeStyle = `rgba(170,235,255,${0.12 + rr2() * 0.28})`; ctx.lineWidth = 3 + rr2() * 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y); ctx.stroke();
  }
  ctx.restore();
  const ax = 530, ay = 1456, s = 1.5;
  softEllipse(ctx, ax, ay + 96, 200, 330, '#1d8ba0', 0.22, 'screen');
  A.drawAdamSide(ctx, ax, ay, s, { t, phase: l2 * 15.5 + 1.3, mode: 'run', blink: 0, mouth: 0.45, smile: 0, brow: 0.9, lookX: 0.2, lookY: 0, holdPhone: false, rim: '#38e8ff' });
  // telefon v ruce při běhu – záře
  glow(ctx, ax + 120, ay - 200, 240, '#38e8ff', 0.18, 'screen');
  // přední sloupky
  const fgOff = (l2 * 2100 + 300) % 1050;
  for (let i = -1; i < 3; i++) { const x = i * 1050 - fgOff; fillRR(ctx, x, 1300, 46, 620, 14, '#050816'); softEllipse(ctx, x + 110, 1640, 260, 90, '#03050f', 0.8); }
  rain(ctx, t, { count: 110, speed: 3300, alpha: 0.3, len: 150, slant: -0.7, seed: 44, lw: 2.8 });
  ctx.restore();
  drawVignette(ctx, 0.6, '0,0,0', 0.48);
}

/* ---------- S5: dům č. 13 (12.2–14.6; local 0–2.4) ---------- */
function sceneEntrance(ctx, local, t) {
  const zoom = 1 + 0.08 * ease.inOutSine(seg(local, 0, 2.4));
  ctx.save(); ctx.translate(540, 1000); ctx.scale(zoom, zoom); ctx.translate(-540 + Math.sin(t * 1.1) * 4, -1000);
  // noc
  ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#080d28'], [0.6, '#14173a'], [1, '#060815']]); ctx.fillRect(0, 0, W, H);
  // cihlová fasáda
  const r = rng(53);
  ctx.fillStyle = '#1b1f45'; ctx.fillRect(0, 240, W, 1260);
  for (let row = 0; row < 18; row++) for (let col = 0; col < 8; col++) {
    const x = col * 150 - (row % 2) * 75 + 10, y = 300 + row * 70;
    ctx.fillStyle = `rgba(${hash2(row, col) > 0.5 ? '32,36,82' : '22,26,64'},${0.55 + hash2(row * 3, col) * 0.3})`;
    ctx.fillRect(x, y, 138, 58);
  }
  // okno vlevo
  fillRR(ctx, 70, 640, 210, 280, 14, '#0d1230'); fillRR(ctx, 84, 654, 182, 252, 8, lg(ctx, 0, 654, 0, 906, [[0, 'rgba(255,210,140,0.85)'], [1, 'rgba(255,150,80,0.6)']]));
  fillRR(ctx, 84, 654, 60, 252, 8, 'rgba(160,70,80,0.55)'); ctx.strokeStyle = '#0d1230'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(175, 654); ctx.lineTo(175, 906); ctx.moveTo(84, 775); ctx.lineTo(266, 775); ctx.stroke();
  glow(ctx, 175, 790, 240, '#ffb65c', 0.24, 'screen');
  // nápis 13 nad dveřmi
  const numGlow = 0.8 + 0.2 * Math.sin(t * 2.2);
  glow(ctx, 540, 520, 280, '#ffcf7a', 0.36 * numGlow, 'screen');
  fillRR(ctx, 400, 452, 280, 150, 26, '#10132c', '#ffcf7a', 4);
  outlinedText(ctx, '13', 540, 528, { font: 'Anton', size: 132, fill: '#ffe2ad', stroke: '#2a1a12', strokeW: 8, glowColor: 'rgba(255,190,100,0.8)', glowBlur: 26 });
  // lampa nad dveřmi
  glow(ctx, 540, 650, 320, '#ffc27a', 0.4, 'screen');
  fillRR(ctx, 500, 610, 80, 30, 12, '#0c1024');
  // rám dveří
  fillRR(ctx, 310, 690, 460, 840, 16, '#0c1028', '#2b3164', 6);
  // světlá chodba za dveřmi
  const d = local < 0.85 ? 0 : local < 1.72 ? ease.outCubic(seg(local, 0.85, 1.35)) : 1 - ease.inCubic(seg(local, 1.72, 2.02));
  if (d > 0.001) {
    ctx.save(); rr(ctx, 330, 706, 420, 808, 8); ctx.clip();
    ctx.fillStyle = lg(ctx, 0, 706, 0, 1514, [[0, '#fff2cf'], [0.4, '#ffd58f'], [0.8, '#e19a5c'], [1, '#7c4c3a']]); ctx.fillRect(330, 706, 420, 808);
    // schody a zábradlí
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? 'rgba(120,70,50,0.35)' : 'rgba(255,245,220,0.25)'; ctx.fillRect(330, 1270 + i * 52, 420, 26); }
    ctx.strokeStyle = 'rgba(70,40,35,0.55)'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(620, 1240); ctx.lineTo(760, 1100); ctx.stroke();
    // lampa v chodbě
    glow(ctx, 540, 820, 200, '#fff6dd', 0.8, 'screen');
    fillCircle(ctx, 540, 800, 34, '#fff9e8');
    // Adam vchází – silueta
    const ip = ease.inOutCubic(seg(local, 0.75, 1.35));
    if (ip > 0.01) {
      ctx.save(); ctx.globalAlpha = clamp(1 - seg(local, 1.3, 1.6));
      A.drawAdamBack(ctx, lerp(500, 590, ip), lerp(1500, 1430, ip), lerp(1.05, 0.8, ip), { t, phase: local * 9, walking: ip > 0.02 && ip < 0.98 ? 1 : 0, rim: '#ffcf7a', phoneGlow: 0 });
      ctx.restore();
    }
    ctx.restore();
  }
  // dveřní křídlo (zavírá se zleva)
  const leafW = 420 * Math.max(0.04, 1 - d * 0.92);
  if (d < 0.995) {
    ctx.save(); ctx.globalAlpha = clamp(1 - seg(d, 0.9, 0.995));
    fillRR(ctx, 330, 706, leafW, 808, 10, lg(ctx, 330, 706, 330 + leafW, 1514, [[0, '#233a64'], [0.5, '#17284a'], [1, '#0c1730']]), '#060a1a', 5);
    if (leafW > 120) {
      fillRR(ctx, 360, 742, leafW - 60, 290, 12, 'rgba(10,22,46,0.6)', 'rgba(120,160,255,0.22)', 3);
      fillRR(ctx, 360, 1060, leafW - 60, 400, 12, 'rgba(10,22,46,0.6)', 'rgba(120,160,255,0.22)', 3);
      fillCircle(ctx, 330 + leafW - 48, 1110, 24, '#ffcf7a'); fillCircle(ctx, 330 + leafW - 48, 1110, 12, '#fff0c8');
      glow(ctx, 330 + leafW - 48, 1110, 70, '#ffcf7a', 0.5, 'screen');
    }
    ctx.restore();
  }
  // světelný kužel z lampy na zem
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const cg = ctx.createLinearGradient(0, 650, 0, 1750); cg.addColorStop(0, 'rgba(255,200,130,0.22)'); cg.addColorStop(1, 'rgba(255,200,130,0)');
  ctx.beginPath(); ctx.moveTo(500, 650); ctx.lineTo(580, 650); ctx.lineTo(880, 1760); ctx.lineTo(200, 1760); ctx.closePath(); ctx.fillStyle = cg; ctx.fill();
  ctx.restore();
  // světlo pod dveřmi po zavření
  if (local > 1.95) {
    const a = seg(local, 1.95, 2.15);
    const fl = 0.6 + 0.4 * Math.abs(Math.sin(t * 9));
    fillRR(ctx, 338, 1512, 404, 9, 4, `rgba(130,238,255,${a * fl})`); glow(ctx, 540, 1520, 260, '#38e8ff', 0.36 * a * fl, 'screen');
    // klíč v zámku
    const kp = bump(local, 2.12, 0.12); fillCircle(ctx, 748, 1070, 14 + kp * 4, '#ffe2ad'); glow(ctx, 748, 1070, 50, '#ffcf7a', kp, 'screen');
  }
  // mechanika zámku
  fillRR(ctx, 720, 980, 76, 120, 14, '#0a1024', '#3a4580', 4); fillCircle(ctx, 758, 1040, 16, '#1b2448'); fillCircle(ctx, 758, 1040, 8, '#ffcf7a');
  // interkom
  fillRR(ctx, 815, 890, 96, 170, 14, '#111735', '#34407a', 4);
  for (let i = 0; i < 6; i++) { fillCircle(ctx, 838 + (i % 2) * 48, 916 + Math.floor(i / 2) * 34, 9, i === 0 ? '#38e8ff' : '#2a3568'); }
  fillRR(ctx, 834, 1016, 58, 24, 6, '#0a1024'); 
  // popelnice vpravo dole
  fillRR(ctx, 900, 1360, 150, 250, 16, '#101632', '#232c5e', 4); fillRR(ctx, 888, 1338, 174, 36, 12, '#1c2450', '#232c5e', 4);
  // mokrý chodník
  ctx.fillStyle = lg(ctx, 0, 1520, 0, H, [[0, '#191d46'], [0.4, '#0b0f2a'], [1, '#040612']]); ctx.fillRect(0, 1520, W, 400);
  softEllipse(ctx, 540, 1660, 430, 180, '#ffc27a', 0.28 * (0.4 + 0.6 * d), 'screen');
  softEllipse(ctx, 540, 1680, 500, 150, '#38e8ff', 0.16, 'screen');
  ctx.restore();
  // běžící Adam zleva (jen do otevření dveří)
  if (local < 1.05) {
    ctx.save(); ctx.globalAlpha = 1 - seg(local, 0.85, 1.05);
    const rx = lerp(-120, 500, ease.outCubic(seg(local, 0, 0.68)));
    const moving = local < 0.66;
    A.drawAdamSide(ctx, rx, lerp(1730, 1770, seg(local, 0, 0.7)), 1.42, { t, phase: local * 15, mode: moving ? 'run' : 'walk', blink: 0, mouth: 0.35, brow: 0.8, lookX: 0.2, holdPhone: false, rim: '#ffcf7a' });
    // klíče v ruce
    if (local > 0.45 && local < 0.95) { const kp = bump(local, 0.65, 0.18); const kx = rx + 150, ky = 1770 - 230; glow(ctx, kx, ky, 70, '#ffe2ad', kp, 'screen'); fillCircle(ctx, kx, ky, 15, '#ffe2ad'); fillCircle(ctx, kx, ky, 8, '#ffcf7a'); }
    ctx.restore();
  }
  // déšť
  rain(ctx, t, { count: 90, speed: 1400, alpha: 0.24, len: 60, slant: -0.2, seed: 67, lw: 2.2 });
  drawVignette(ctx, 0.62, '0,0,0', 0.5);
}

module.exports = { sceneStreet, sceneWalk, sceneRun, sceneEntrance, drawSky, drawSkyline, drawFacades, drawLamp, wetGround, neonSign };

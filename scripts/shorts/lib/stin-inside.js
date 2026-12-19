'use strict';
/* „Stín, který mě předběhl“ – nemocniční chodba, pokoj 208 a probuzení. */
const E = require('./engine');
const { W, H, clamp, lerp, seg, bump, kick, hash, hash2, rng, E: ease, rgba, lg, rg, rr, fillRR, circle, fillCircle, ellipse, softEllipse, glow, line, limb, poly, outlinedText, particles, drawVignette } = E;
const M = require('./matej');
const O = require('./stin-outside-a');

/* ---------- S4 chodba (11.4–14.6; local 0–3.2) ---------- */
function sceneCorridor(ctx, local, t) {
  const push = ease.inOutCubic(seg(local, 2.55, 3.2));
  const zoom = 1.02 + 0.03 * ease.inOutSine(seg(local, 0, 2.6)) + 0.28 * push;
  ctx.save(); ctx.translate(540, 950); ctx.scale(zoom, zoom); ctx.translate(-540 + Math.sin(t * 1.2) * 2, -950);
  // stěny a strop
  ctx.fillStyle = lg(ctx, 0, 0, 0, 800, [[0, '#0d2330'], [1, '#1b3f4c']]);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(760, 760); ctx.lineTo(320, 760); ctx.closePath(); ctx.fill();
  const wallG = (left) => lg(ctx, left ? 0 : W, 0, left ? 330 : 750, 0, [[0, '#173b48'], [0.55, '#2b6570'], [1, '#3b8286']]);
  ctx.fillStyle = wallG(true); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(320, 760); ctx.lineTo(320, 1120); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = wallG(false); ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(760, 760); ctx.lineTo(760, 1120); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  // obklad dole
  for (const side of [-1, 1]) {
    ctx.fillStyle = 'rgba(12,42,54,0.6)';
    ctx.beginPath(); if (side === -1) { ctx.moveTo(0, 1280); ctx.lineTo(320, 990); ctx.lineTo(320, 1120); ctx.lineTo(0, H); } else { ctx.moveTo(W, 1280); ctx.lineTo(760, 990); ctx.lineTo(760, 1120); ctx.lineTo(W, H); } ctx.closePath(); ctx.fill();
  }
  // podlaha – lesklá, mint
  ctx.fillStyle = lg(ctx, 0, 760, 0, H, [[0, '#3b8086'], [0.25, '#275b68'], [0.7, '#153c4c'], [1, '#0a2230']]);
  ctx.beginPath(); ctx.moveTo(320, 1120); ctx.lineTo(760, 1120); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.strokeStyle = 'rgba(180,240,235,0.16)'; ctx.lineWidth = 4;
  for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(540 + i * 55, 1120); ctx.lineTo(540 + i * 240, H); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { const y = 1150 + i * i * 22 + i * 36; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  // koncová stěna
  ctx.fillStyle = lg(ctx, 0, 760, 0, 1120, [[0, '#1a4350'], [1, '#2c6870']]); ctx.fillRect(320, 760, 440, 360);
  // dveře na stěnách (204, 206 vlevo; 205, 207 vpravo)
  const sideDoors = [[-1, 0, '204', 70, 1210, 104, 350], [-1, 1, '206', 170, 1040, 74, 250], [1, 0, '205', 906, 1210, 104, 350], [1, 1, '207', 836, 1040, 74, 250]];
  for (const [side, k, num, x0, yTop, w, h] of sideDoors) {
    const dir = side === -1 ? 1 : -1;
    ctx.save(); ctx.fillStyle = '#1f4f5c'; ctx.strokeStyle = '#0c2634'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x0, yTop); ctx.lineTo(x0 + dir * w, yTop + (k === 0 ? 70 : 46)); ctx.lineTo(x0 + dir * w, yTop + h - (k === 0 ? 96 : 50)); ctx.lineTo(x0, yTop + h); ctx.closePath(); ctx.fill(); ctx.stroke();
    fillRR(ctx, x0 + dir * 14, yTop + 26, w - 30, 120, 6, 'rgba(10,34,48,0.45)'); fillRR(ctx, x0 + dir * 14, yTop + 180, w - 30, 130, 6, 'rgba(10,34,48,0.45)');
    fillCircle(ctx, x0 + dir * w * 0.76, yTop + h * 0.56, 8, '#ffd27a');
    fillRR(ctx, x0 + dir * 16, yTop - 46, w - 30, 40, 8, '#e8f4e8');
    outlinedText(ctx, num, x0 + dir * (w / 2 + 4), yTop - 26, { font: 'PoppinsExtraBold', size: k === 0 ? 27 : 21, fill: '#1b4a58', stroke: null, strokeW: 0 });
    ctx.restore();
  }
  // stropní zářivky
  for (const [lx, ly, sc] of [[540, 800, 0.32], [540, 846, 0.58], [530, 640, 0.95]]) {
    glow(ctx, lx, ly, 130 * sc + 55, '#d8fff4', 0.42, 'screen');
    fillRR(ctx, lx - 54 * sc, ly - 9 * sc, 108 * sc, 18 * sc, 8 * sc, '#eafff8');
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const g = ctx.createLinearGradient(0, ly, 0, ly + 260 * sc + 80); g.addColorStop(0, 'rgba(190,255,240,0.18)'); g.addColorStop(1, 'rgba(190,255,240,0)');
    ctx.beginPath(); ctx.moveTo(lx - 52 * sc, ly + 8); ctx.lineTo(lx + 52 * sc, ly + 8); ctx.lineTo(lx + 220 * sc, ly + 330 * sc + 80); ctx.lineTo(lx - 220 * sc, ly + 330 * sc + 80); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  }
  // dveře 208 vpravo na konci – pootevřené, teplé světlo
  const dx = 520, dy = 812, dw = 148, dh = 292;
  fillRR(ctx, dx - 10, dy - 10, dw + 20, dh + 24, 8, '#0c2634');
  const dg = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh); dg.addColorStop(0, '#fff4cf'); dg.addColorStop(0.5, '#ffd88e'); dg.addColorStop(1, '#d98e5a');
  ctx.fillStyle = dg; ctx.fillRect(dx, dy, dw, dh);
  // pootevřené křídlo
  ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 62, dy + 18); ctx.lineTo(dx + 62, dy + dh - 6); ctx.lineTo(dx, dy + dh); ctx.closePath(); ctx.fillStyle = '#2c6870'; ctx.fill(); ctx.strokeStyle = '#0c2634'; ctx.lineWidth = 5; ctx.stroke();
  fillRR(ctx, dx + 54, dy + 140, 70, 14, 6, '#e8fff8');
  fillRR(ctx, dx - 6, dy - 62, dw + 12, 48, 10, '#f2fbee', '#0c2634', 4);
  outlinedText(ctx, '208', dx + dw / 2, dy - 37, { font: 'PoppinsExtraBold', size: 34, fill: '#1b4a58', stroke: null, strokeW: 0 });
  const doorPulse = 0.75 + 0.25 * bump(local, 1.9, 0.5);
  glow(ctx, dx + dw * 0.7, dy + dh * 0.5, 250, '#ffd88e', 0.55 * doorPulse, 'screen');
  // světelný pruh z pootevřených dveří na podlahu
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const fg = ctx.createLinearGradient(0, dy + dh, 0, 1500); fg.addColorStop(0, `rgba(255,216,142,${0.5 * doorPulse})`); fg.addColorStop(1, 'rgba(255,216,142,0)');
  ctx.beginPath(); ctx.moveTo(dx + 60, dy + dh); ctx.lineTo(dx + dw, dy + dh); ctx.lineTo(760, 1460); ctx.lineTo(560, 1420); ctx.closePath(); ctx.fillStyle = fg; ctx.fill(); ctx.restore();
  softEllipse(ctx, 720, 1420, 210, 210, '#ffd88e', 0.2 * doorPulse, 'screen');

  // stín proklouzne do dveří 208
  const slip = ease.inOutCubic(seg(local, 0.5, 1.55));
  if (local < 1.65) {
    const sz = lerp(0.95, 0.62, slip), sy = 960 + 760 * sz + 76 * sz, sx = lerp(480, 590, slip);
    const sink = ease.inCubic(seg(local, 1.3, 1.62));
    ctx.save(); ctx.globalAlpha = 1 - sink * 0.85;
    ctx.translate(sx, sy); ctx.scale(1, 1 - sink * 0.8); ctx.translate(-sx, -sy);
    M.drawShadowSide(ctx, sx, sy, sz, { t, phase: local * 11, mode: 'walk', lookBack: local > 0.85 ? 0.6 : 0, wave: bump(local, 1.0, 0.28) * 1.3, eyes: 1, alpha: 0.92 });
    ctx.restore();
    softEllipse(ctx, sx, sy + 4, 80 * sz, 16 * sz, '#0b2030', 0.4);
  }
  // Matěj jde pomalu za ním
  const p = ease.inOutCubic(seg(local, 0.1, 2.85));
  const z = lerp(1.5, 0.72, p), mx = lerp(300, 470, p), my = 950 + 760 * z;
  softEllipse(ctx, mx, my + 6, 115 * z, 22 * z, '#071a26', 0.5);
  softEllipse(ctx, mx, my + 34, 110 * z, 170 * z, '#9fe8de', 0.14, 'screen');
  M.drawMatejSide(ctx, mx, my, z, { t, phase: local * 7.2 + 0.4, mode: 'walk', blink: M.blinkVal(t, 0.5), mouth: 0.08, smile: 0.2, brow: 0.6, lookX: 0.4, lookY: local > 2.6 ? -0.35 : -0.05, rim: '#ffe1a0' });
  // jiskřičky v teplém světle
  particles(ctx, t, { count: 20, seed: 31, color: '#ffe6a8', size: [1.5, 4], alpha: 0.5, area: [480, 780, 360, 620], drift: [8, -14], wobble: 20, speed: 0.7 });
  ctx.restore();
  drawVignette(ctx, 0.62, '4,16,26', 0.5);
  E.drawGrain(ctx, t, 0.08);
}

/* pokoj 208 – základ, světlo se přelévá podle morning (0 = soumrak, 1 = svítání) */
function drawRoom208(ctx, t, morning = 0, o = {}) {
  const { noPeople = false } = o;
  // stěna
  ctx.fillStyle = lg(ctx, 0, 0, 0, 1500, morning > 0.5 ? [[0, '#f6c690'], [0.5, '#e9a57e'], [1, '#b87372']] : [[0, '#22505c'], [0.5, '#2c6068'], [1, '#1a3f4e']]); ctx.fillRect(-100, -100, 1300, 1700);
  // okno vpravo – západ / svítání
  ctx.save(); rr(ctx, 690, 250, 300, 470, 18); ctx.clip();
  ctx.fillStyle = morning > 0.5 ? lg(ctx, 0, 250, 0, 720, [[0, '#8fd6f5'], [0.55, '#ffe4a8'], [1, '#ffb37a']]) : lg(ctx, 0, 250, 0, 720, [[0, '#3a2b7a'], [0.45, '#d8607a'], [0.8, '#ff9a5e'], [1, '#ffd27a']]);
  ctx.fillRect(690, 250, 300, 470);
  // slunce
  const sy = morning > 0.5 ? 420 : 640;
  fillCircle(ctx, 860, sy, 70, '#fff3c9'); glow(ctx, 860, sy, 260, '#ffd27a', 0.75, 'screen');
  // panorama města
  for (let i = 0; i < 8; i++) { const bw = 34 + hash(i * 2.3) * 26, bh = 70 + hash(i * 3.7) * 130; fillRR(ctx, 690 + i * 39, 720 - bh, bw, bh, 4, morning > 0.5 ? 'rgba(140,90,120,0.6)' : 'rgba(60,36,96,0.72)'); }
  // ptáčci
  if (morning > 0.5) for (let i = 0; i < 3; i++) { const bx = 730 + i * 56 + Math.sin(t * 2 + i) * 10, by = 340 + i * 36, sz = 10; ctx.strokeStyle = 'rgba(60,40,80,0.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx - sz, by); ctx.lineTo(bx, by + sz * 0.5); ctx.lineTo(bx + sz, by); ctx.stroke(); }
  ctx.restore();
  fillRR(ctx, 678, 240, 324, 490, 24, null, '#f4ead8', 18); ctx.strokeStyle = 'rgba(14,40,52,0.6)'; ctx.lineWidth = 4; ctx.stroke();
  line(ctx, 840, 250, 840, 720, '#f4ead8', 14); line(ctx, 690, 484, 990, 484, '#f4ead8', 14);
  // závěs vlevo od okna
  ctx.beginPath(); ctx.moveTo(640, 220); ctx.quadraticCurveTo(700, 430, 664, 790); ctx.lineTo(624, 790); ctx.quadraticCurveTo(648, 430, 608, 230); ctx.closePath(); ctx.fillStyle = morning > 0.5 ? '#fff0d8' : '#3f7d84'; ctx.fill();
  // sluneční paprsky do místnosti
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const rayCol = morning > 0.5 ? '255,235,170' : '255,180,130';
  for (let i = 0; i < 4; i++) {
    const g = ctx.createLinearGradient(690, 300, 180 + i * 40, 1500); g.addColorStop(0, `rgba(${rayCol},${(morning > 0.5 ? 0.3 : 0.2)})`); g.addColorStop(1, `rgba(${rayCol},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(700 + i * 44, 280); ctx.lineTo(716 + i * 44, 280); ctx.lineTo(140 + i * 150, 1520); ctx.lineTo(20 + i * 150, 1520); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // podlaha
  ctx.fillStyle = morning > 0.5 ? lg(ctx, 0, 1450, 0, H, [[0, '#b87a6e'], [1, '#6e4458']]) : lg(ctx, 0, 1450, 0, H, [[0, '#1e4554'], [1, '#0a1e2c']]); ctx.fillRect(-100, 1460, 1300, 560);
  // postel
  fillRR(ctx, 130, 1010, 90, 590, 26, morning > 0.5 ? '#8f5a52' : '#3e2c5a', '#2a1828', 7); // čelo
  fillRR(ctx, 154, 1400, 760, 150, 28, '#f1e8da', '#2a1828', 7);
  fillRR(ctx, 154, 1510, 760, 90, 20, '#c9b8c8', '#2a1828', 7);
  // polštář
  ctx.save(); ctx.translate(340, 1330); ctx.rotate(-0.06); fillRR(ctx, -140, -86, 280, 170, 56, '#fff8ea', '#2a1828', 7); fillRR(ctx, -120, -66, 240, 130, 44, 'rgba(210,190,200,0.35)'); ctx.restore();
  // spící / sedící Matěj – hlava
  if (!noPeople) {
    ctx.save(); ctx.translate(388, 1288); ctx.rotate(-0.2);
    M.drawFaceSide(ctx, 0, 0, 58, { blink: 1, eyesOpen: o.eyesOpen != null ? o.eyesOpen : 0, mouth: o.mouth || 0, smile: o.smile != null ? o.smile : 0.25, brow: -0.1, tear: o.tear || 0, hairSway: 0, rim: '#ffd580' });
    ctx.restore();
    // tělo v dece (žlutá mikina vykukuje)
    ctx.beginPath(); ctx.moveTo(470, 1480); ctx.quadraticCurveTo(520, 1340, 640, 1360); ctx.quadraticCurveTo(760, 1370, 880, 1430); ctx.lineTo(880, 1510); ctx.lineTo(460, 1510); ctx.closePath(); ctx.fillStyle = '#fff3e2'; ctx.fill(); ctx.strokeStyle = '#2a1828'; ctx.lineWidth = 7; ctx.stroke();
    // barevná deka
    ctx.save();
    ctx.beginPath(); ctx.moveTo(540, 1510); ctx.quadraticCurveTo(560, 1390, 700, 1380); ctx.quadraticCurveTo(840, 1390, 900, 1440); ctx.lineTo(900, 1520); ctx.closePath();
    ctx.fillStyle = lg(ctx, 540, 1380, 900, 1520, [[0, '#ffb36b'], [0.5, '#ff8a7a'], [1, '#d95f7a']]); ctx.fill(); ctx.strokeStyle = '#2a1828'; ctx.lineWidth = 7; ctx.stroke();
    ctx.save(); ctx.clip(); for (let i = 0; i < 12; i++) { ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(560 + i * 34, 1520); ctx.lineTo(600 + i * 34, 1370); ctx.stroke(); } ctx.restore();
    ctx.restore();
  }
  // přístroj na levé straně
  fillRR(ctx, 60, 980, 170, 170, 22, '#102834', '#06141e', 7);
  ctx.save(); rr(ctx, 74, 996, 142, 90, 10); ctx.clip(); ctx.fillStyle = '#04231c'; ctx.fillRect(74, 996, 142, 90);
  ctx.strokeStyle = '#58f2b0'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath();
  const sp = o.ecgSpeed || 1;
  for (let i = 0; i <= 142; i += 4) { const x = i / 142, ph = ((t * 1.6 * sp) + x * 2.2) % 1; let yy = 0; if (ph > 0.42 && ph < 0.46) yy = -26 * (ph - 0.42) / 0.04; else if (ph >= 0.46 && ph < 0.52) yy = -26 + 58 * ((ph - 0.46) / 0.06); else if (ph >= 0.52 && ph < 0.58) yy = 32 - 46 * ((ph - 0.52) / 0.06); else if (ph >= 0.58 && ph < 0.63) yy = -14 + 14 * ((ph - 0.58) / 0.05); i === 0 ? ctx.moveTo(74 + i, 1040 + yy) : ctx.lineTo(74 + i, 1040 + yy); }
  ctx.stroke(); ctx.restore();
  glow(ctx, 145, 1040, 120, '#58f2b0', 0.24, 'screen');
  outlinedText(ctx, '72', 100, 1116, { font: 'PoppinsBold', size: 26, fill: '#7ef2c2', stroke: null, strokeW: 0, align: 'left' });
  outlinedText(ctx, 'BPM', 148, 1119, { font: 'PoppinsMedium', size: 18, fill: '#4c9b8c', stroke: null, strokeW: 0, align: 'left' });
  line(ctx, 190, 1150, 190, 1540, '#0a1e2c', 10); fillRR(ctx, 170, 1150, 40, 12, 6, '#0a1e2c');
  // stojánek s kapkou
  line(ctx, 110, 860, 110, 980, '#b8d8dc', 8); fillRR(ctx, 82, 830, 56, 96, 18, 'rgba(210,245,255,0.6)', '#7fb4c0', 4); fillRR(ctx, 86, 880, 48, 42, 12, 'rgba(140,220,250,0.65)');
  // noční stolek vpravo
  fillRR(ctx, 858, 1180, 162, 26, 10, '#d8b38e', '#2a1828', 6); fillRR(ctx, 888, 1206, 20, 310, 8, '#a67a5e', '#2a1828', 5); fillRR(ctx, 970, 1206, 20, 310, 8, '#a67a5e', '#2a1828', 5);
  // květiny a přání
  fillRR(ctx, 900, 1110, 48, 72, 12, '#5fb0c8', '#2a1828', 5);
  for (let i = 0; i < 3; i++) { line(ctx, 924, 1110, 908 + i * 16, 1040 - (i === 1 ? 26 : 0), '#3f8f5a', 6); fillCircle(ctx, 906 + i * 17, 1036 - (i === 1 ? 26 : 0), 18, ['#fff3c0', '#ff9aa8', '#ffd166'][i]); fillCircle(ctx, 906 + i * 17, 1036 - (i === 1 ? 26 : 0), 8, '#ffb347'); }
  fillRR(ctx, 956, 1100, 58, 78, 6, '#fff3e2', '#2a1828', 4); E.heart(ctx, 985, 1136, 18); ctx.fillStyle = '#ff6b7a'; ctx.fill();
  // ranní světelný nádech
  if (morning > 0) { softEllipse(ctx, 800, 500, 700, 620, '#ffe6a8', 0.32 * morning, 'screen'); }
}

/* maminka sedící u postele – ruční vektorová verze (otočená doleva) */
function drawMomSeated(ctx, x, y, s, t, o = {}) {
  const { lookAtBed = 1, tear = 0, lean = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.1 * lean); ctx.scale(s, s);
  // židle
  fillRR(ctx, 20, -430, 26, 470, 12, '#6e4a52', '#2a1828', 6); fillRR(ctx, -46, -150, 170, 32, 12, '#7d565c', '#2a1828', 6); fillRR(ctx, -40, -120, 18, 130, 8, '#4a3038'); fillRR(ctx, 104, -120, 18, 130, 8, '#4a3038');
  // nohy
  limb(ctx, [[0, -150], [-70, -140], [-84, -16]], 42, '#1f6d7c', { outline: '#0a2030', outlineW: 5 }); limb(ctx, [[10, -140], [24, -70], [20, -16]], 42, '#17606e', { outline: '#0a2030', outlineW: 5 });
  fillRR(ctx, -112, -26, 64, 28, 13, '#f2e6d8', '#0a2030', 5); fillRR(ctx, -4, -26, 64, 28, 13, '#f2e6d8', '#0a2030', 5);
  // svetr – předklon k posteli
  ctx.save(); ctx.translate(-6, -150); ctx.rotate(-0.16 - 0.12 * lean);
  ctx.beginPath(); ctx.moveTo(-50, 10); ctx.quadraticCurveTo(-70, -70, -46, -152); ctx.quadraticCurveTo(-10, -180, 28, -166); ctx.quadraticCurveTo(60, -150, 54, -96); ctx.quadraticCurveTo(58, -40, 48, 10); ctx.closePath();
  const cg = ctx.createLinearGradient(-50, -160, 50, 20); cg.addColorStop(0, '#ff9a84'); cg.addColorStop(0.5, '#ef6a68'); cg.addColorStop(1, '#bd4356'); ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = '#3a1620'; ctx.lineWidth = 6; ctx.stroke();
  for (let i = 0; i < 5; i++) fillCircle(ctx, -22 + i * 15, -90 - (i % 2) * 26, 6, 'rgba(255,240,220,0.5)');
  // ruka k Matějovi (natažená doleva)
  const reachY = -52 + 8 * Math.sin(t * 1.6), ex = -78, ey = -12 + reachY * 0.2, wx = -146, wy = 18 + reachY * 0.4;
  limb(ctx, [[-24, -114], [ex, ey], [wx, wy]], 42, '#ef6a68', { outline: '#3a1620', outlineW: 5.5 }); fillCircle(ctx, wx - 8, wy + 2, 22, '#f2bf9b');
  // druhá ruka podpírá hlavu / drží
  limb(ctx, [[10, -126], [-34, -150], [-78, -162]], 40, '#e65f60', { outline: '#3a1620', outlineW: 5.5 }); fillCircle(ctx, -84, -162, 21, '#f2bf9b');
  // hlava – profil doleva (zrcadleně)
  ctx.save(); ctx.translate(-6, -214); ctx.scale(-1, 1); ctx.rotate(0.04);
  // drdol
  fillCircle(ctx, -50, -40, 34, '#7a4630'); fillCircle(ctx, -42, -34, 18, '#9a5e40'); fillRR(ctx, -26, 46, 40, 44, 14, '#d1977a');
  ctx.beginPath(); ctx.moveTo(-40, -46); ctx.bezierCurveTo(-66, 0, -46, 58, -6, 66); ctx.quadraticCurveTo(42, 72, 58, 36); ctx.quadraticCurveTo(74, 18, 66, 2); ctx.quadraticCurveTo(80, -12, 62, -22); ctx.quadraticCurveTo(50, -48, 30, -52); ctx.bezierCurveTo(6, -70, -26, -66, -40, -46); ctx.closePath();
  ctx.fillStyle = lg(ctx, -40, -50, 56, 60, [[0, '#ffe0c4'], [0.5, '#f2bf9b'], [1, '#d1977a']]); ctx.fill();
  // zavřené šťastné oči (obloučky)
  ctx.strokeStyle = '#3a1e1a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(18, -10); ctx.quadraticCurveTo(28, -22, 40, -10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -34); ctx.quadraticCurveTo(28, -42, 42, -34); ctx.stroke();
  // slza a úsměv
  ctx.beginPath(); ctx.moveTo(38, 20); ctx.quadraticCurveTo(52, 22 + 8, 60, 14); ctx.strokeStyle = '#a8424a'; ctx.lineWidth = 7; ctx.stroke();
  if (tear > 0.03) { ctx.save(); ctx.globalAlpha *= clamp(tear); fillCircle(ctx, 44, 8 + tear * 18, 7, 'rgba(160,228,255,0.9)'); ctx.restore(); }
  softEllipse(ctx, 38, 10, 18, 11, '#ff7a6a', 0.36);
  // vlasy
  ctx.beginPath(); ctx.moveTo(26, -52); ctx.bezierCurveTo(0, -86, -52, -84, -58, -36); ctx.quadraticCurveTo(-54, -8, -34, 0); ctx.quadraticCurveTo(-20, -24, 6, -30); ctx.quadraticCurveTo(24, -26, 32, -40); ctx.closePath();
  ctx.fillStyle = lg(ctx, -50, -80, 20, -10, [[0, '#9a5e40'], [0.6, '#7a4630'], [1, '#5a3022']]); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

/* ---------- S5 pokoj 208 (14.6–19.8; local 0–5.2) ---------- */
function sceneRoom(ctx, local, t) {
  const zoom = 1.02 + 0.09 * ease.inOutSine(seg(local, 0, 5.2));
  const bobY = 4 * Math.sin(t * 1.2);
  ctx.save(); ctx.translate(540, 1050); ctx.scale(zoom, zoom); ctx.translate(-540 + 10 * Math.sin(t * 0.6), -1050 + bobY);
  drawRoom208(ctx, t, 0, { eyesOpen: 0 });
  // maminka sedí u postele a drží Matěje za ruku
  drawMomSeated(ctx, 962, 1630, 1.22, t, { lean: 0.3 });
  // Matějův stín (duch) stojí vpředu vlevo, dívá se na postel
  M.drawShadowSide(ctx, 334, 1722, 1.38, { t, phase: 0.4, mode: 'walk', lookBack: 0.55, eyes: 1, alpha: 0.9 });
  // Matěj – duch v popředí vlevo, dívá se na sebe v posteli
  softEllipse(ctx, 120, 1716, 150, 26, '#08202c', 0.5);
  glow(ctx, 150, 1430, 320, '#ffe1a0', 0.16, 'screen');
  M.drawMatejSide(ctx, 118, 1706, 1.46, { t, phase: local * 1.4, mode: 'walk', lookBack: 0.25, blink: M.blinkVal(t, 0.3), mouth: local > 2.2 ? 0.22 : 0.06, smile: 0.1, brow: 0.75, lookX: 0.35, lookY: 0.05, rim: '#ffe6a8', tear: local > 2.5 ? 0.5 : 0.15 });
  // jemná průsvitnost ducha + zlaté jiskry
  softEllipse(ctx, 130, 1410, 190, 360, '#ffe1a0', 0.16, 'screen');
  particles(ctx, t, { count: 30, seed: 57, color: '#ffe6a8', size: [2, 6], alpha: 0.6, area: [60, 500, 940, 1200], drift: [10, -26], wobble: 26, shape: 'dot', speed: 0.7 });
  ctx.restore();
  // teplý nádech
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEllipse(ctx, 860, 520, 620, 560, '#ffd9a0', 0.16, 'screen'); ctx.restore();
  drawVignette(ctx, 0.56, '8,18,28', 0.5);
  E.drawGrain(ctx, t, 0.075);
}

/* objetí – statický záběr na Matěje a maminku (od cca 24.7 s) */
function drawHug(ctx, t, happy = 1) {
  // světlejší pokoj
  drawRoom208(ctx, t, 1, { noPeople: true });
  // sluneční clona
  softEllipse(ctx, 700, 700, 760, 760, '#fff0c0', 0.36, 'screen');
  // maminka vpravo, nakloněná k Matějovi
  ctx.save(); ctx.translate(650, 1500); ctx.rotate(0.08);
  // tělo svetru
  ctx.beginPath(); ctx.moveTo(40, 70); ctx.quadraticCurveTo(180, -20, 200, -220); ctx.quadraticCurveTo(180, -360, 40, -400); ctx.quadraticCurveTo(-110, -420, -150, -300); ctx.quadraticCurveTo(-180, -150, -150, 60); ctx.closePath();
  ctx.fillStyle = lg(ctx, -150, -380, 180, 60, [[0, '#ff9a84'], [0.5, '#ef6a68'], [1, '#bd4356']]); ctx.fill(); ctx.strokeStyle = '#3a1620'; ctx.lineWidth = 9; ctx.stroke();
  // ruka přes Matějovo rameno
  limb(ctx, [[-100, -320], [-210, -270], [-330, -300]], 64, '#ef6a68', { outline: '#3a1620', outlineW: 8.5 }); fillCircle(ctx, -342, -302, 34, '#f2bf9b');
  // ruka na jeho zádech
  limb(ctx, [[-140, -190], [-250, -120], [-350, -150 + 6 * Math.sin(t * 2)]], 64, '#e65f60', { outline: '#3a1620', outlineW: 8.5 }); fillCircle(ctx, -360, -150 + 6 * Math.sin(t * 2), 34, '#f2bf9b');
  // hlava maminky (profil doleva)
  ctx.save(); ctx.translate(-112, -470); ctx.rotate(-0.12); ctx.scale(-1, 1);
  fillCircle(ctx, -52, -42, 46, '#7a4630'); fillCircle(ctx, -42, -34, 24, '#9a5e40'); fillRR(ctx, -28, 60, 52, 60, 18, '#d1977a');
  ctx.beginPath(); ctx.moveTo(-52, -60); ctx.bezierCurveTo(-86, 0, -60, 74, -8, 86); ctx.quadraticCurveTo(54, 94, 76, 46); ctx.quadraticCurveTo(98, 22, 86, 2); ctx.quadraticCurveTo(104, -16, 82, -30); ctx.quadraticCurveTo(66, -64, 40, -68); ctx.bezierCurveTo(8, -92, -34, -86, -52, -60); ctx.closePath();
  ctx.fillStyle = lg(ctx, -52, -66, 74, 80, [[0, '#ffe0c4'], [0.5, '#f2bf9b'], [1, '#d1977a']]); ctx.fill(); ctx.strokeStyle = '#3a1620'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = '#3a1e1a'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(22, -12); ctx.quadraticCurveTo(36, -30, 52, -12); ctx.stroke(); ctx.beginPath(); ctx.moveTo(18, -44); ctx.quadraticCurveTo(36, -56, 54, -44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(46, 26); ctx.quadraticCurveTo(66, 34 + happy * 8, 80, 18); ctx.strokeStyle = '#a8424a'; ctx.lineWidth = 9; ctx.stroke();
  fillCircle(ctx, 56, 12, 8, 'rgba(160,228,255,0.9)'); softEllipse(ctx, 48, 12, 24, 14, '#ff7a6a', 0.4);
  ctx.beginPath(); ctx.moveTo(32, -67); ctx.bezierCurveTo(0, -110, -68, -108, -76, -46); ctx.quadraticCurveTo(-70, -10, -44, 0); ctx.quadraticCurveTo(-26, -30, 8, -38); ctx.quadraticCurveTo(30, -34, 42, -52); ctx.closePath();
  ctx.fillStyle = lg(ctx, -66, -104, 26, -12, [[0, '#9a5e40'], [0.6, '#7a4630'], [1, '#5a3022']]); ctx.fill();
  ctx.restore();
  ctx.restore();

  // Matěj sedí v posteli
  ctx.save(); ctx.translate(426, 1500); ctx.rotate(-0.05 + 0.015 * Math.sin(t * 1.7));
  // polštář za ním
  fillRR(ctx, -170, -340, 210, 210, 60, '#fff8ea', '#2a1828', 8);
  // tělo – žlutá mikina
  ctx.beginPath(); ctx.moveTo(-104, 90); ctx.quadraticCurveTo(-124, -60, -90, -210); ctx.quadraticCurveTo(-40, -260, 30, -256); ctx.quadraticCurveTo(96, -250, 112, -190); ctx.quadraticCurveTo(136, -50, 110, 90); ctx.closePath();
  const cg = ctx.createLinearGradient(-110, -250, 110, 90); cg.addColorStop(0, '#ffe57a'); cg.addColorStop(0.5, '#ffcf3f'); cg.addColorStop(1, '#e59a1f'); ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = '#3a1418'; ctx.lineWidth = 9; ctx.stroke();
  line(ctx, 14, -248, 22, 80, 'rgba(120,70,10,0.45)', 6); for (const by of [-190, -140, -90]) fillCircle(ctx, 34, by, 12, '#3a2414');
  // ruka objímá maminku
  limb(ctx, [[84, -206], [148, -120], [116, -40]], 58, '#ffcf3f', { outline: '#3a1418', outlineW: 8 }); fillCircle(ctx, 112, -34, 30, '#f2bf9b');
  // hlava
  ctx.save(); ctx.translate(6, -322 + 4 * Math.sin(t * 2)); ctx.rotate(0.08);
  M.drawFaceFront(ctx, 0, 0, 78, { lookX: 0.25, lookY: -0.08, blink: M.blinkVal(t, 0.1, 3.4), eyesOpen: 1, mouth: 0.16 + 0.06 * Math.sin(t * 3), smile: 0.9, brow: -0.15, tear: 0.8, hairSway: 0.01 * Math.sin(t * 2), rim: '#ffe6a8' });
  ctx.restore();
  // deka přes nohy
  ctx.beginPath(); ctx.moveTo(-130, 106); ctx.quadraticCurveTo(-20, 50, 180, 70); ctx.quadraticCurveTo(300, 84, 350, 140); ctx.lineTo(350, 230); ctx.lineTo(-140, 230); ctx.closePath();
  ctx.fillStyle = lg(ctx, -130, 60, 340, 230, [[0, '#ffb36b'], [0.5, '#ff8a7a'], [1, '#d95f7a']]); ctx.fill(); ctx.strokeStyle = '#2a1828'; ctx.lineWidth = 9; ctx.stroke();
  ctx.save(); ctx.clip(); for (let i = 0; i < 12; i++) { ctx.strokeStyle = 'rgba(255,240,210,0.36)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-100 + i * 40, 230); ctx.lineTo(-40 + i * 40, 50); ctx.stroke(); } ctx.restore();
  ctx.restore();
  // zlaté jiskry stoupající vzhůru
  particles(ctx, t, { count: 34, seed: 77, color: '#fff0b0', size: [2.5, 7], alpha: 0.7, area: [100, 420, 880, 1150], drift: [12, -46], wobble: 28, shape: 'spark', speed: 0.9 });
}

/* ---------- S7 probuzení a objetí (22.6–29.2; local 0–6.6) ---------- */
function sceneWake(ctx, local, t) {
  if (local < 2.0) {
    // Matěj se probouzí v posteli, stín se rozpouští
    const zoom = 1.04 + 0.1 * ease.inOutSine(seg(local, 0, 2.0));
    ctx.save(); ctx.translate(540, 1200); ctx.scale(zoom, zoom); ctx.translate(-540, -1200);
    drawRoom208(ctx, t, 0.55, { eyesOpen: ease.inOutCubic(seg(local, 0.65, 1.0)), smile: 0.35, brow: 0.1, ecgSpeed: lerp(1.0, 1.7, seg(local, 0.8, 1.5)), tear: 0 });
    drawMomSeated(ctx, 962, 1630, 1.22, t, { lean: 0.3 });
    // stín odchází k posteli a mění se v jiskry
    const walkP = ease.inOutCubic(seg(local, 0, 1.2));
    const fade = 1 - ease.inCubic(seg(local, 0.75, 1.55));
    if (fade > 0.01) {
      const sx = lerp(180, 520, walkP), sy = lerp(1700, 1520, walkP), ss = lerp(1.46, 1.0, walkP);
      ctx.save(); ctx.globalAlpha = fade;
      M.drawShadowSide(ctx, sx, sy, ss, { t, phase: local * 13, mode: 'walk', lookBack: 0.25, wave: 0, eyes: 1, alpha: 0.9 });
      ctx.restore();
      for (let i = 0; i < 28; i++) {
        const a = hash(i * 3.1) * Math.PI * 2, sp = 0.3 + hash(i * 5.7) * 1.2, birth = 0.5 + hash(i) * 0.9, age = local - birth;
        if (age > 0 && age < 1.0) { const px = lerp(180, 520, 0.5) + (Math.cos(a) * 120 + 40 * hash(i)) * age * sp * 2.6, py = 1420 + Math.sin(a) * 160 * age * sp * 2.2 - 160 * age; glow(ctx, px, py, 22, '#ffe6a8', 0.9 * (1 - age), 'screen'); fillCircle(ctx, px, py, 3.2 + hash(i * 2) * 4.5, `rgba(255,240,180,${1 - age})`); }
      }
    }
    // jiskry nad postelí
    particles(ctx, t, { count: 24, seed: 99, color: '#ffe6a8', size: [2, 6], alpha: 0.5, area: [240, 1000, 500, 600], drift: [8, -30], wobble: 22, shape: 'dot', speed: 0.8 });
    ctx.restore();
    // zlatý záblesk na konci (přechod k objetí)
    const fl = bump(local, 1.92, 0.28);
    if (fl > 0.01) E.flashOverlay(ctx, fl * 0.5, '#fff0c8');
    drawVignette(ctx, 0.5, '24,16,26', 0.5);
    E.drawGrain(ctx, t, 0.07);
  } else {
    const zoom = 1.02 + 0.055 * ease.inOutSine(seg(local, 2.0, 6.6));
    ctx.save(); ctx.translate(540, 1150); ctx.scale(zoom, zoom); ctx.translate(-540 + 8 * Math.sin(t * 0.8), -1150 + 5 * Math.sin(t * 1.4));
    drawHug(ctx, t);
    ctx.restore();
    // měkký zlatý opar
    ctx.save(); ctx.globalCompositeOperation = 'screen'; softEllipse(ctx, 300, 500, 800, 620, '#ffe8b0', 0.22, 'screen'); ctx.restore();
    drawVignette(ctx, 0.42, '46,22,34', 0.56);
    E.drawGrain(ctx, t, 0.065);
    const fl = bump(local, 2.08, 0.2);
    if (fl > 0.01) E.flashOverlay(ctx, fl * 0.5, '#fff0c8');
  }
}

module.exports = { sceneCorridor, sceneRoom, sceneWake, drawRoom208, drawHug, drawMomSeated };

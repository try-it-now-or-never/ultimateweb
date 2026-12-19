'use strict';
/* „Nechoď domů“ – interiér: chodba, klika, pokoj s dvojníkem. */
const E = require('./engine');
const { W, H, clamp, lerp, seg, bump, kick, hash, hash2, rng, E: ease, rgba, lg, rg, rr, fillRR, circle, fillCircle, ellipse, softEllipse, glow, line, poly, limb, outlinedText, particles, rain, drawVignette } = E;
const A = require('./adam');

/* ---------- S6: temná chodba (14.6–18.6; local 0–4.0) ---------- */
function sceneHall(ctx, local, t) {
  const push = ease.inOutCubic(seg(local, 3.15, 4.0));
  const zoom = 1 + 0.06 * ease.inOutSine(seg(local, 0, 3.2)) + 0.62 * push;
  const fx = lerp(540, 540, push), fy = lerp(960, 1000, push);
  ctx.save(); ctx.translate(fx, fy); ctx.scale(zoom, zoom); ctx.translate(-fx, -fy + Math.sin(t * 26) * 1.5);
  // stěny, strop, podlaha v perspektivě
  const VX = 540, VY = 900;
  ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#05081a'], [1, '#0b0d24']]); ctx.fillRect(0, 0, W, H);
  // levá stěna
  ctx.fillStyle = lg(ctx, 0, 0, 420, 0, [[0, '#231a38'], [0.6, '#1a1834'], [1, '#10152c']]);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(330, 760); ctx.lineTo(330, 1090); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  // pravá stěna
  ctx.fillStyle = lg(ctx, W, 0, 660, 0, [[0, '#1a1c3c'], [0.6, '#151a36'], [1, '#0d132a']]);
  ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(750, 760); ctx.lineTo(750, 1090); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  // strop
  ctx.fillStyle = lg(ctx, 0, 0, 0, 780, [[0, '#070a1a'], [1, '#141a34']]);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(750, 760); ctx.lineTo(330, 760); ctx.closePath(); ctx.fill();
  // podlaha
  const floorGrad = lg(ctx, 0, 760, 0, H, [[0, '#131a38'], [0.35, '#111630'], [1, '#060817']]);
  ctx.beginPath(); ctx.moveTo(330, 1090); ctx.lineTo(750, 1090); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fillStyle = floorGrad; ctx.fill();
  // spáry podlahy
  ctx.save(); ctx.strokeStyle = 'rgba(100,140,230,0.16)'; ctx.lineWidth = 4;
  for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(VX + i * 52, 1090); ctx.lineTo(VX + i * 240, H); ctx.stroke(); }
  for (const y of [1140, 1210, 1300, 1420, 1580, 1780]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  // koncová stěna
  fillRR(ctx, 330, 760, 420, 330, 0, '#0f1430');
  // boční dveře v perspektivě
  for (const side of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const x0 = side === -1 ? 152 - k * 84 : 928 + k * 84, w = 86 - k * 10;
      const yt = 880 + k * 54, yb = 1400 - k * 84;
      ctx.save(); ctx.fillStyle = k === 0 ? '#1a2848' : '#17223e'; ctx.strokeStyle = '#080c20'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x0, yt); ctx.lineTo(x0 + side * -w, yt + 42); ctx.lineTo(x0 + side * -w, yb - 86); ctx.lineTo(x0, yb); ctx.closePath(); ctx.fill(); ctx.stroke();
      fillCircle(ctx, x0 + side * -w * 0.42, (yt + yb) / 2 + 8, 7, '#c99b5e');
      ctx.restore();
    }
  }
  // obrazy na stěnách
  for (const [sx, sy, sw, sh, col] of [[70, 520, 86, 120, '#3a2450'], [70, 760, 70, 96, '#1d3a52'], [930, 520, 86, 120, '#4a2a4e'], [930, 760, 70, 96, '#233a5a']]) {
    ctx.save(); ctx.translate(sx + sw / 2, sy + sh / 2); ctx.transform(1, 0, (sx < 500 ? 1 : -1) * 0.28, 1, 0, 0);
    fillRR(ctx, -sw / 2, -sh / 2, sw, sh, 6, col, '#0a0d20', 4); fillRR(ctx, -sw / 2 + 12, -sh / 2 + 12, sw - 24, sh - 24, 4, 'rgba(10,12,30,0.45)');
    ctx.restore();
  }
  // stropní světla + kužely
  for (const [lx, ly, sc] of [[540, 800, 0.3], [540, 850, 0.55], [515, 600, 0.85]]) {
    glow(ctx, lx, ly, 190 * sc + 60, '#ffd08a', 0.45 + (local > 2.2 && local < 2.35 ? -0.2 : 0), 'screen');
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const cg = ctx.createLinearGradient(0, ly, 0, ly + 330 * sc + 80); cg.addColorStop(0, 'rgba(255,205,130,0.2)'); cg.addColorStop(1, 'rgba(255,205,130,0)');
    ctx.beginPath(); ctx.moveTo(lx - 16 * sc, ly); ctx.lineTo(lx + 16 * sc, ly); ctx.lineTo(lx + 190 * sc, ly + 360 * sc + 80); ctx.lineTo(lx - 190 * sc, ly + 360 * sc + 80); ctx.closePath(); ctx.fillStyle = cg; ctx.fill(); ctx.restore();
    fillRR(ctx, lx - 42 * sc, ly - 12 * sc, 84 * sc, 22 * sc, 10 * sc, '#fff0c8');
  }
  // únikový nápis
  ctx.save(); ctx.shadowColor = '#4dffa6'; ctx.shadowBlur = 26;
  fillRR(ctx, 594, 772, 116, 44, 8, '#0d3a2c', '#4dffa6', 3);
  outlinedText(ctx, 'ÚNIK', 652, 795, { font: 'PoppinsExtraBold', size: 24, fill: '#b8ffdd', stroke: null, strokeW: 0, letterSpacing: 2 }); ctx.restore();

  // vzdálené dveře (cíl)
  const buzz = bump(local, 2.2, 0.24) + bump(local, 2.48, 0.24);
  const doorG = 0.75 + 0.25 * buzz + 0.08 * Math.sin(t * 3);
  fillRR(ctx, 458, 806, 164, 284, 6, '#111c38', '#070b1c', 5);
  fillRR(ctx, 468, 816, 144, 122, 4, 'rgba(8,14,32,0.7)', 'rgba(120,160,255,0.2)', 2);
  fillRR(ctx, 468, 950, 144, 130, 4, 'rgba(8,14,32,0.7)', 'rgba(120,160,255,0.2)', 2);
  fillCircle(ctx, 604, 962, 8, '#e8c27a');
  glow(ctx, 540, 1090, 220, '#38e8ff', 0.6 * doorG, 'screen');
  // světlo pod dveřmi
  const pulseW = 1 + 0.06 * Math.sin(t * (buzz > 0.1 ? 46 : 3));
  fillRR(ctx, 470, 1086, 140 * pulseW, 8, 4, `rgba(150,244,255,${0.85 * doorG})`);
  // paprsky světla po podlaze
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const fg = ctx.createLinearGradient(0, 1086, 0, 1500); fg.addColorStop(0, `rgba(56,232,255,${0.36 * doorG})`); fg.addColorStop(1, 'rgba(56,232,255,0)');
  ctx.beginPath(); ctx.moveTo(470, 1092); ctx.lineTo(610, 1092); ctx.lineTo(760, 1480); ctx.lineTo(320, 1480); ctx.closePath(); ctx.fillStyle = fg; ctx.fill();
  ctx.restore();
  if (buzz > 0.02) {
    ctx.save(); ctx.strokeStyle = `rgba(120,240,255,${0.6 * buzz})`; ctx.lineWidth = 6;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(540, 1060, 90 + k * 34, Math.PI, 0); ctx.stroke(); }
    ctx.restore();
  }

  // Adam jde chodbou od kamery ke dveřím
  const p = ease.inOutCubic(seg(local, 0.15, 3.05));
  const z = lerp(1.42, 0.64, p);
  const feetY = 960 + 760 * z;
  // odraz na lesklé podlaze
  softEllipse(ctx, 540, feetY + 30 * z, 110 * z, 190 * z, '#1a8ea3', 0.25, 'screen');
  softEllipse(ctx, 540, feetY + 6, 95 * z, 22 * z, '#000000', 0.55);
  A.drawAdamBack(ctx, 540 + Math.sin(local * 2.2) * 8 * (1 - p), feetY, z, {
    t, phase: local * 6.8, walking: local < 2.25 ? 1 : 0, rim: '#38e8ff', headTurn: lerp(0, 1, ease.outCubic(seg(local, 2.25, 2.5))), tilt: -0.04 * Math.sin(Math.PI * seg(local, 2.2, 2.75)), phoneGlow: 0.5 + 0.5 * buzz, handReach: ease.outCubic(seg(local, 3.05, 3.6)),
  });
  // telefon v ruce – cyan záře u pravé strany
  softEllipse(ctx, 540 + 56 * z, feetY - 250 * z, 110 * z, 150 * z, '#38e8ff', 0.22, 'screen');
  // prach
  particles(ctx, t, { count: 22, seed: 12, color: '#bfeaff', size: [1.5, 4], alpha: 0.35, area: [200, 700, 680, 900], drift: [8, 6], wobble: 24, speed: 0.5 });
  ctx.restore();
  drawVignette(ctx, 0.75, '0,0,0', 0.46);
  E.drawGrain(ctx, t, 0.09);
}

/* ---------- S7: klika a otevírání dveří (18.6–22.4; local 0–3.8) ---------- */
function sceneHandle(ctx, local, t) {
  const open = ease.inOutCubic(seg(local, 1.35, 3.25));
  const turn = ease.inOutCubic(seg(local, 0.25, 1.05));
  const lightW = open * 560 * ease.inCubic(seg(local, 0.9, 3.2)) + 26 * seg(local, 0.4, 1.2);
  const push = 1 + 0.09 * ease.inOutSine(seg(local, 0, 3.3));
  const shake = { x: Math.sin(t * 33) * (3 + 12 * open), y: Math.cos(t * 29) * (2 + 8 * open) };
  ctx.save(); ctx.translate(540 + shake.x, 1000 + shake.y); ctx.scale(push, push); ctx.translate(-540, -1000);
  // tmavá chodba v pozadí vlevo
  ctx.fillStyle = lg(ctx, 0, 0, 1080, 0, [[0, '#070a1c'], [0.55, '#141a3a'], [1, '#0c1730']]); ctx.fillRect(-100, -100, 1300, 2200);
  softEllipse(ctx, 120, 420, 360, 500, '#ffb65c', 0.16, 'screen');
  // dveřní výplň
  const doorG = ctx.createLinearGradient(0, 300, 0, 1800); doorG.addColorStop(0, '#233a64'); doorG.addColorStop(0.5, '#16284a'); doorG.addColorStop(1, '#0a1630');
  ctx.fillStyle = doorG; ctx.fillRect(0, 200, 640, 1600);
  // rámování dveří
  fillRR(ctx, 70, 300, 470, 400, 16, 'rgba(9,20,42,0.55)', 'rgba(120,160,255,0.22)', 5);
  fillRR(ctx, 70, 1180, 470, 500, 16, 'rgba(9,20,42,0.55)', 'rgba(120,160,255,0.22)', 5);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(610, 200, 40, 1600);
  // světlo pronikající pootevřenými dveřmi
  ctx.save();
  ctx.beginPath(); ctx.rect(650, 0, lightW + 500, H); ctx.clip();
  ctx.fillStyle = lg(ctx, 650, 0, 650 + lightW + 500, 0, [[0, '#ffffff'], [0.25, '#c8f8ff'], [0.65, '#4fd8f5'], [1, '#123a5c']]); ctx.fillRect(600, 0, 1400, H);
  softEllipse(ctx, 660 + lightW * 0.5, 900, 420, 900, '#ffffff', 0.7, 'screen');
  ctx.restore();
  if (lightW > 10) {
    glow(ctx, 650, 900, 520, '#7deeff', 0.45 + 0.2 * Math.sin(t * 3), 'screen');
    // světelný paprsek přes kliku
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    const bg = ctx.createLinearGradient(650, 0, 0, 0); bg.addColorStop(0, 'rgba(140,240,255,0.36)'); bg.addColorStop(1, 'rgba(140,240,255,0)');
    ctx.beginPath(); ctx.moveTo(660, 0); ctx.lineTo(660, H); ctx.lineTo(60, 1500); ctx.lineTo(60, 240); ctx.closePath(); ctx.fillStyle = bg; ctx.fill(); ctx.restore();
  }
  // kování a klika
  fillRR(ctx, 496, 850, 108, 300, 26, lg(ctx, 496, 850, 604, 1150, [[0, '#3b3022'], [0.5, '#1d1a1c'], [1, '#0c0f1c']]), '#060812', 6);
  fillCircle(ctx, 550, 1000, 58, '#0a0c18'); fillCircle(ctx, 550, 1000, 48, '#8a6a3e'); fillCircle(ctx, 550, 1000, 34, '#c9a15f');
  ctx.save(); ctx.translate(550, 1000); ctx.rotate(turn * 0.2);
  // držadlo
  fillRR(ctx, -266, -27, 274, 54, 27, lg(ctx, 0, -27, 0, 27, [[0, '#ffe2a6'], [0.45, '#c79a55'], [1, '#6b4a22']]), '#1a1208', 6);
  fillRR(ctx, -250, -19, 220, 12, 6, 'rgba(255,247,220,0.55)');
  fillCircle(ctx, 0, 0, 22, '#e9c079', '#1a1208', 5);
  // vějířek klíčů visící z klíčenky
  ctx.save(); ctx.translate(-240, 18); ctx.rotate(0.25 * Math.sin(t * 1.6) - turn * 0.15);
  ctx.strokeStyle = '#c9a15f'; ctx.lineWidth = 7; fillCircle(ctx, 0, 0, 20, null, '#c9a15f', 7);
  fillRR(ctx, -6, 18, 26, 74, 8, '#d8b878', '#1a1208', 4); fillRR(ctx, 8, 34, 12, 20, 4, '#2a1c0c'); fillRR(ctx, 8, 66, 12, 14, 4, '#2a1c0c');
  fillRR(ctx, -24, 22, 18, 58, 6, '#9aa4c4', '#1a1208', 4);
  ctx.restore();
  ctx.restore();

  // ruka na klice
  ctx.save(); ctx.translate(-turn * 16, turn * 10);
  // rukáv
  ctx.beginPath(); ctx.moveTo(-40, 820); ctx.quadraticCurveTo(120, 840, 310, 902); ctx.lineTo(300, 1076); ctx.quadraticCurveTo(120, 1130, -40, 1180); ctx.closePath();
  ctx.fillStyle = lg(ctx, 0, 840, 300, 1160, [[0, '#125463'], [0.5, '#1f8494'], [1, '#2da9b8']]); ctx.fill(); ctx.strokeStyle = '#050914'; ctx.lineWidth = 8; ctx.stroke();
  fillRR(ctx, 268, 892, 44, 192, 16, '#125463', '#050914', 7);
  // dlaň
  ctx.save(); ctx.translate(340, 985); ctx.rotate(-0.08 + turn * 0.08);
  fillRR(ctx, -40, -96, 168, 196, 66, lg(ctx, 0, -90, 100, 100, [[0, '#f6cba9'], [0.5, '#e0a583'], [1, '#b47a64']]), '#2f1820', 7);
  // prsty přes držadlo
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.translate(20 + i * 32, -42 + i * 6); ctx.rotate(0.2 + i * 0.05);
    fillRR(ctx, -18, -6, 44, 150, 22, i % 2 ? '#e8b390' : '#f0c09d', '#2f1820', 6);
    fillRR(ctx, -4, 12, 12, 78, 6, 'rgba(255,235,215,0.28)'); ctx.restore();
  }
  // palec
  ctx.save(); ctx.translate(24, -94); ctx.rotate(-0.5); fillRR(ctx, -20, -28, 128, 56, 28, '#f3c6a4', '#2f1820', 6); ctx.restore();
  ctx.restore();
  // cyan odlesk na ruce
  softEllipse(ctx, 560, 950, 260, 300, '#38e8ff', 0.25 * open, 'screen');
  ctx.restore();
  // prach v paprsku
  if (lightW > 20) particles(ctx, t, { count: 46, seed: 22, color: '#d8fbff', size: [1.5, 5], alpha: 0.6 * (0.3 + open), area: [640, 250, 440, 1400], drift: [-22, 10], wobble: 26, speed: 0.8, shape: 'spark' });
  // rám dveří vpravo (tmavý okraj)
  ctx.fillStyle = '#060a18'; ctx.fillRect(640, 0, 60, H);
  fillRR(ctx, 624, 0, 36, H, 0, '#1c2a4c');
  ctx.restore();
  drawVignette(ctx, 0.66, '0,0,0', 0.5);
  E.drawGrain(ctx, t, 0.09);
  // oslnění na konci
  const flash = seg(local, 3.25, 3.8);
  if (flash > 0) E.flashOverlay(ctx, ease.inCubic(flash), '#d9fbff');
}

/* ---------- S8: pokoj a dvojník (22.4–28.0; local 0–5.6) ---------- */
function sceneRoom(ctx, local, t) {
  const turnP = ease.inOutCubic(seg(local, 0.38, 1.08));
  const revealK = kick(local, 1.08, 17, 6);
  const zoom = 1.04 + 0.05 * ease.inOutSine(seg(local, 0, 5.6)) + 0.025 * bump(local, 1.1, 0.5);
  const shake = { x: Math.sin(t * 51) * 10 * revealK + Math.sin(t * 1.1) * 2, y: Math.cos(t * 43) * 8 * revealK };
  ctx.save(); ctx.translate(540 + shake.x, 1000 + shake.y); ctx.scale(zoom, zoom); ctx.translate(-540, -1000);
  // stěny
  ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, '#171432'], [0.5, '#221b40'], [1, '#0b0c1e']]); ctx.fillRect(-100, -100, 1300, 2200);
  // podlaha + koberec
  ctx.fillStyle = lg(ctx, 0, 1420, 0, H, [[0, '#151530'], [1, '#070916']]); ctx.fillRect(-100, 1420, 1300, 600);
  ctx.save(); ctx.translate(560, 1660); ctx.scale(1, 0.34); fillRR(ctx, -470, -330, 940, 660, 60, '#2a2550', '#141230', 8); fillRR(ctx, -420, -290, 840, 580, 40, null, 'rgba(120,110,220,0.25)', 6); ctx.restore();
  // okno vpravo – noc a déšť
  ctx.save(); rr(ctx, 764, 250, 250, 500, 18); ctx.clip();
  ctx.fillStyle = lg(ctx, 0, 250, 0, 750, [[0, '#0a1036'], [0.7, '#2a1a58'], [1, '#5a2a66']]); ctx.fillRect(764, 250, 250, 500);
  // město za oknem
  for (let i = 0; i < 7; i++) { const bw = 34 + hash(i * 2.1) * 24, bh = 90 + hash(i * 3.3) * 150; fillRR(ctx, 770 + i * 36, 750 - bh, bw, bh, 3, '#0d1234'); for (let k = 0; k < 5; k++) if (hash(i * 5 + k) > 0.45) { ctx.fillStyle = hash(i + k) > 0.7 ? 'rgba(56,232,255,0.65)' : 'rgba(255,90,160,0.6)'; ctx.fillRect(776 + i * 36 + (k % 2) * 14, 760 - bh + Math.floor(k / 2) * 28, 9, 14); } }
  rain(ctx, t, { count: 46, speed: 780, alpha: 0.5, len: 44, slant: -0.18, seed: 91, lw: 2, yMin: 250, yMax: 750 });
  glow(ctx, 890, 600, 260, '#ff4d9d', 0.2, 'screen');
  ctx.restore();
  fillRR(ctx, 754, 240, 270, 520, 22, null, '#0a0c1e', 16); ctx.strokeStyle = 'rgba(120,140,230,0.35)'; ctx.lineWidth = 4; ctx.stroke();
  line(ctx, 889, 250, 889, 750, '#0a0c1e', 12); line(ctx, 764, 500, 1014, 500, '#0a0c1e', 12);
  // závěs
  ctx.beginPath(); ctx.moveTo(716, 220); ctx.quadraticCurveTo(780, 420, 742, 790); ctx.lineTo(700, 790); ctx.quadraticCurveTo(726, 430, 680, 230); ctx.closePath(); ctx.fillStyle = '#3a2c6a'; ctx.fill();
  // plakát (kasseta) a police
  ctx.save(); ctx.translate(200, 470); ctx.rotate(-0.04);
  fillRR(ctx, -135, -170, 270, 340, 10, '#f2e4c8', '#0a0c1e', 6); fillRR(ctx, -112, -146, 224, 240, 6, '#2a2458');
  fillRR(ctx, -74, -96, 148, 92, 12, '#38c8ee', '#090c20', 5); fillCircle(ctx, -34, -50, 20, '#0b1030'); fillCircle(ctx, 34, -50, 20, '#0b1030'); fillRR(ctx, -64, -60, 128, 22, 5, '#0b1030');
  outlinedText(ctx, 'NOC  ·  23:59', 0, 44, { font: 'Anton', size: 32, fill: '#f2e4c8', stroke: null, strokeW: 0, letterSpacing: 2 });
  outlinedText(ctx, 'NEOTVÍREJ', 0, 132, { font: 'Bangers', size: 42, fill: '#ff4d7a', stroke: '#2a1020', strokeW: 3, letterSpacing: 2 });
  ctx.restore();
  // police nad stolem
  fillRR(ctx, 486, 620, 240, 18, 6, '#2c2452', '#0a0c1e', 4);
  for (const [bx, bw, bh, col] of [[500, 26, 96, '#ff5d7a'], [530, 30, 120, '#38c8ee'], [564, 24, 84, '#ffd166'], [592, 32, 108, '#8f6bff']]) fillRR(ctx, bx, 620 - bh, bw, bh, 5, col, '#0a0c1e', 3);
  // rostlina
  fillRR(ctx, 680, 566, 44, 54, 10, '#c96f5a', '#0a0c1e', 3);
  for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(702, 566); ctx.rotate((i - 2) * 0.42 + Math.sin(t * 1.2 + i) * 0.03); ellipse(ctx, 0, -42, 14, 46, 0, 0, Math.PI * 2); ctx.fillStyle = '#2f9f78'; ctx.fill(); ctx.strokeStyle = '#0a0c1e'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
  // světlo PC a lampy na stěně
  softEllipse(ctx, 830, 900, 420, 400, '#38c8ff', 0.26, 'screen');
  softEllipse(ctx, 990, 960, 330, 330, '#ffb65c', 0.28, 'screen');
  // stůl
  fillRR(ctx, 452, 1132, 600, 42, 12, '#3a2c52', '#0a0c1e', 6); fillRR(ctx, 468, 1170, 560, 18, 6, '#241c3c');
  fillRR(ctx, 486, 1184, 32, 390, 8, '#1c1834'); fillRR(ctx, 980, 1184, 32, 390, 8, '#1c1834');
  // monitor
  fillRR(ctx, 790, 800, 250, 300, 18, '#080b18', '#3a4370', 7);
  ctx.save(); rr(ctx, 800, 810, 230, 262, 10); ctx.clip();
  ctx.fillStyle = lg(ctx, 0, 810, 0, 1072, [[0, '#113b58'], [1, '#0a2038']]); ctx.fillRect(800, 810, 230, 262);
  const scr = 0.8 + 0.2 * Math.abs(Math.sin(t * 5));
  softEllipse(ctx, 915, 900, 200, 160, '#38e8ff', 0.4 * scr, 'screen');
  outlinedText(ctx, '23:59', 915, 892, { font: 'PoppinsExtraBold', size: 62, fill: '#dffcff', stroke: null, strokeW: 0, glowColor: '#38e8ff', glowBlur: 24 });
  outlinedText(ctx, 'NOVÁ ZPRÁVA', 915, 952, { font: 'PoppinsBold', size: 19, fill: '#7fe9ff', stroke: null, strokeW: 0, letterSpacing: 2 });
  outlinedText(ctx, 'JÁ: Nechoď domů.', 915, 998, { font: 'PoppinsBold', size: 22, fill: '#ffffff', stroke: null, strokeW: 0 });
  ctx.restore();
  fillRR(ctx, 894, 1098, 42, 36, 6, '#1c2444'); fillRR(ctx, 838, 1128, 154, 16, 8, '#1c2444');
  // lampička
  line(ctx, 1002, 1132, 1002, 950, '#14162e', 12); ctx.save(); ctx.translate(1002, 950); ctx.rotate(-0.5); fillRR(ctx, 0, -28, 110, 56, 28, '#ffcf7a', '#14162e', 6); ctx.restore();
  glow(ctx, 1004, 970, 240, '#ffc06a', 0.62, 'screen');
  // klávesnice, hrnek, telefon
  fillRR(ctx, 716, 1102, 220, 24, 8, '#171c36', '#0a0c1e', 4); for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) fillRR(ctx, 724 + c * 23, 1106 + r * 9, 17, 6, 2, 'rgba(150,180,255,0.35)');
  fillRR(ctx, 650, 1070, 50, 62, 12, '#e8e2f2', '#0a0c1e', 4); ctx.strokeStyle = '#e8e2f2'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(700, 1100, 18, -1.2, 1.2); ctx.stroke();
  // postel vlevo (jen náznak)
  fillRR(ctx, -40, 1260, 380, 330, 30, '#2b2a5c', '#0a0c1e', 6); fillRR(ctx, 10, 1220, 190, 90, 30, '#cfd6f2', '#0a0c1e', 5); fillRR(ctx, -20, 1310, 330, 200, 26, '#3d397c', 'rgba(120,140,255,0.25)', 4);
  // světelná zóna u dveří (cyan) a u stolu
  softEllipse(ctx, 300, 1380, 520, 300, '#38e8ff', 0.16 * (0.5 + turnP), 'screen');

  // židle a dvojník
  const cx = 704, cy = 1600, sc = 1.27;
  A.drawChairBase(ctx, cx, cy, sc);
  if (turnP < 0.5) {
    const sx = Math.max(0.04, 1 - turnP * 2);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sx, 1); A.drawAdamSittingBack(ctx, 0, 0, sc, { t, rim: '#38e8ff' }); ctx.restore();
  } else {
    const sx = Math.max(0.04, turnP * 2 - 1);
    const talking = local > 2.5 && local < 5.25;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sx, 1);
    A.drawAdamSittingFront(ctx, 0, 0, sc, {
      t, blink: A.blinkVal(t, 0.7), lookX: -0.45, lookY: 0.02, brow: 0.18, smile: local < 2.6 ? 0.35 : 0.12,
      mouth: talking ? 0.22 + 0.2 * Math.abs(Math.sin(t * 11.5)) : 0, phoneUp: 1, rim: '#38e8ff', headTurn: -0.25,
    });
    ctx.restore();
  }
  // záře telefonu v jeho ruce
  if (turnP >= 0.5) { glow(ctx, cx + 104 * sc, cy - 322 * sc, 170, '#38e8ff', 0.36, 'screen'); }
  // obrysová záře při otočení
  if (Math.abs(turnP - 0.5) < 0.16) glow(ctx, cx, cy - 330, 620, '#9ff4ff', 0.45 * (1 - Math.abs(turnP - 0.5) / 0.16), 'screen');

  // Adam v popředí vlevo (zády k nám, vnímá dvojníka)
  const flinch = kick(local, 1.1, 20, 6);
  ctx.save();
  ctx.translate(92 + flinch * 26, 1770); ctx.scale(1.62, 1.62); ctx.rotate(0.03);
  if ('filter' in ctx) ctx.filter = 'brightness(0.46) saturate(0.8)';
  A.drawAdamBack(ctx, 0, 0, 1, { t, phase: 0.4, walking: 0, rim: '#38e8ff', headTurn: 0.8, tilt: -0.05 + 0.04 * seg(local, 2.6, 3.4), handReach: 0, phoneGlow: 0 });
  if ('filter' in ctx) ctx.filter = 'none';
  ctx.restore();
  // cyan rim na jeho pravé straně
  softEllipse(ctx, 250, 1270, 210, 620, '#38e8ff', 0.2, 'screen');

  // částice prachu
  particles(ctx, t, { count: 26, seed: 33, color: '#bfeaff', size: [1.5, 4.5], alpha: 0.4, area: [120, 250, 840, 1200], drift: [6, 10], wobble: 20, speed: 0.5 });
  ctx.restore();
  // blesk při otočení
  const fl = bump(local, 1.08, 0.24);
  if (fl > 0.01) E.flashOverlay(ctx, fl * 0.35, '#bff6ff');
  drawVignette(ctx, 0.7, '0,0,0', 0.46);
  E.drawGrain(ctx, t, 0.085);
}

module.exports = { sceneHall, sceneHandle, sceneRoom };

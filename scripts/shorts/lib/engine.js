'use strict';
/*
 * ultimateweb shorts – renderovací engine
 * Vektorové kreslení přes @napi-rs/canvas (Skia), výstup raw RGBA do ffmpeg.
 * Všechny pomocné funkce jsou bezstavové (kromě předpočítaného zrna).
 */
const path = require('path');
const fs = require('fs');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const FONT_DIR = path.join(ROOT, 'fonts');
const FONTS = {
  Anton: 'Anton-Regular.ttf',
  Bangers: 'Bangers-Regular.ttf',
  Baloo2: 'Baloo2.ttf',
  Paytone: 'PaytoneOne.ttf',
  PoppinsMedium: 'Poppins-Medium.ttf',
  PoppinsBold: 'Poppins-Bold.ttf',
  PoppinsExtraBold: 'Poppins-ExtraBold.ttf',
  PoppinsBlack: 'Poppins-Black.ttf',
  Rubik: 'Rubik.ttf',
  Nunito: 'Nunito.ttf',
  ArchivoBlack: 'ArchivoBlack-Regular.ttf',
  RussoOne: 'RussoOne-Regular.ttf',
  Bebas: 'BebasNeue-Regular.ttf',
};
let fontsLoaded = false;
function loadFonts() {
  if (fontsLoaded) return;
  for (const [name, file] of Object.entries(FONTS)) {
    const p = path.join(FONT_DIR, file);
    if (fs.existsSync(p)) GlobalFonts.registerFromPath(p, name);
  }
  fontsLoaded = true;
}

const W = 1080, H = 1920, FPS = 30;
const TAU = Math.PI * 2;

// ---------- matematika a easing ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, x) => clamp((x - a) / (b - a));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const pulse = (t, t0, dur) => (t < t0 || t > t0 + dur ? 0 : Math.sin(Math.PI * (t - t0) / dur));
const mix = (a, b, t) => a + (b - a) * t;
const fract = x => x - Math.floor(x);

const E = {
  linear: t => t,
  inQuad: t => t * t,
  outQuad: t => 1 - (1 - t) * (1 - t),
  inOutQuad: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inCubic: t => t * t * t,
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuart: t => 1 - Math.pow(1 - t, 4),
  inQuart: t => t * t * t * t,
  inOutQuart: t => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  outExpo: t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inExpo: t => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outSine: t => Math.sin((t * Math.PI) / 2),
  inSine: t => 1 - Math.cos((t * Math.PI) / 2),
  outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  inBack: (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t,
  outElastic: t => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
  outBounce: t => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};
// pružinový impuls 0→1→0 (pro pulzování)
const bump = (t, center, width) => {
  const d = Math.abs(t - center) / width;
  return d >= 1 ? 0 : Math.cos(d * Math.PI * 0.5) ** 2;
};
// tlumený kmit po rázu (0 před rázem)
const kick = (t, t0, freq = 18, decay = 6) => (t < t0 ? 0 : Math.exp(-(t - t0) * decay) * Math.sin((t - t0) * freq));

// deterministický pseudonáhodný generátor
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(n) { return fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123); }
function hash2(x, y) { return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123); }
// hladký šum 1D (pro kameru, vítr, světlo)
function noise1(x) {
  const i = Math.floor(x), f = fract(x);
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u) * 2 - 1;
}
function seededShake(t, seed, amp) {
  return { x: noise1(t * 23 + seed) * amp, y: noise1(t * 29 + seed + 17) * amp };
}

// ---------- barvy ----------
function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgba(hex, a = 1) {
  if (hex.startsWith('rgb')) {
    const m = hex.match(/[\d.]+/g).map(Number);
    if (m.length > 3) return `rgba(${m[0]},${m[1]},${m[2]},${clamp(a * m[3], 0, 1)})`;
    return `rgba(${m[0]},${m[1]},${m[2]},${a})`;
  }
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${clamp(a, 0, 1)})`;
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function lighten(hex, amt) { return mixHex(hex, '#ffffff', amt); }
function darken(hex, amt) { return mixHex(hex, '#000000', amt); }

// ---------- tvary ----------
function rr(ctx, x, y, w, h, r) {
  const rad = typeof r === 'number' ? Math.min(r, w / 2, h / 2) : Math.min(r[0] || 0, w / 2, h / 2);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rad);
}
function fillRR(ctx, x, y, w, h, r, fill, stroke, lw) {
  rr(ctx, x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
}
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); }
function fillCircle(ctx, x, y, r, fill) { circle(ctx, x, y, r); ctx.fillStyle = fill; ctx.fill(); }
function strokeCircle(ctx, x, y, r, stroke, lw = 2) { circle(ctx, x, y, r); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); }
function poly(ctx, pts, close = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  if (close) ctx.closePath();
}
function fillPoly(ctx, pts, fill, stroke, lw) {
  poly(ctx, pts);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, lw = 2, cap = 'round') {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = cap; ctx.stroke();
}
// hladká uzavřená cesta přes body (Catmull-Rom)
function smoothClosed(ctx, pts, tension = 0.5) {
  const n = pts.length;
  if (n < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension * 2;
    const c1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension * 2;
    const c2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension * 2;
    const c2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension * 2;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
  ctx.closePath();
}
function smoothOpen(ctx, pts, tension = 0.5) {
  const n = pts.length;
  if (n < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const c1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension * 2;
    const c1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension * 2;
    const c2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension * 2;
    const c2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension * 2;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
}
function star(ctx, x, y, r, points = 5, inner = 0.45, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 ? r * inner : r;
    const a = rot + (i * Math.PI) / points;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}
function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.45, y - s * 0.9, x, y - s * 0.38);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 0.9, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
  ctx.closePath();
}
// silná končetina (kostra z bodů) s obrysem, zakončením a zvýrazněním
function limb(ctx, pts, width, color, opts = {}) {
  const { outline = null, outlineW = 0, cap = 'round', highlight = null } = opts;
  ctx.save();
  ctx.lineCap = cap; ctx.lineJoin = 'round';
  if (outline) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = outline; ctx.lineWidth = width + outlineW * 2; ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  if (highlight) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = highlight; ctx.lineWidth = Math.max(1.5, width * 0.22); ctx.globalAlpha *= 0.35; ctx.stroke();
  }
  ctx.restore();
}

// ---------- gradienty, světlo ----------
function lg(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [p, c] of stops) g.addColorStop(clamp(p), c);
  return g;
}
function rg(ctx, cx, cy, r, stops, fx = cx, fy = cy, r0 = 0) {
  const g = ctx.createRadialGradient(fx, fy, r0, cx, cy, r);
  for (const [p, c] of stops) g.addColorStop(clamp(p), c);
  return g;
}
function glow(ctx, x, y, r, color, alpha = 1, mode = 'screen') {
  if (alpha <= 0.002 || r <= 0) return;
  const prev = ctx.globalCompositeOperation;
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = rg(ctx, x, y, r, [[0, rgba(color, alpha)], [0.35, rgba(color, alpha * 0.55)], [0.7, rgba(color, alpha * 0.14)], [1, rgba(color, 0)]]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.globalCompositeOperation = prev;
}
function softEllipse(ctx, x, y, rx, ry, color, alpha = 1, mode = 'source-over') {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.translate(x, y); ctx.scale(1, ry / rx);
  ctx.fillStyle = rg(ctx, 0, 0, rx, [[0, rgba(color, alpha)], [0.55, rgba(color, alpha * 0.55)], [1, rgba(color, 0)]]);
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
  ctx.restore();
}

// kreslení s měkkým stínem/glowem
function withGlow(ctx, color, blur, fn) {
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = blur;
  fn();
  ctx.restore();
}
// text s obrysem a stínem
function outlinedText(ctx, text, x, y, opts = {}) {
  const { font = 'Anton', size = 80, fill = '#fff', stroke = '#000', strokeW = 10, align = 'center', baseline = 'middle', shadow = 0, shadowY = 0, alpha = 1, glowColor = null, glowBlur = 0, letterSpacing = 0 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = baseline;
  if (letterSpacing) ctx.letterSpacing = `${letterSpacing}px`;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (shadow) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.filter = `blur(${shadow}px)`;
    ctx.fillText(text, x, y + shadowY);
    ctx.restore();
  }
  if (glowColor && glowBlur) {
    ctx.save(); ctx.shadowColor = glowColor; ctx.shadowBlur = glowBlur;
    ctx.fillStyle = glowColor; ctx.fillText(text, x, y);
    ctx.restore();
  }
  if (stroke && strokeW > 0) {
    ctx.strokeStyle = stroke; ctx.lineWidth = strokeW * 2; ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
  ctx.restore();
}
// text vycházející z gradientu
function gradientText(ctx, text, x, y, grad, opts = {}) {
  const { font = 'Anton', size = 80, stroke = '#000', strokeW = 10, align = 'center', baseline = 'middle', shadow = 0, shadowY = 0, alpha = 1, glowColor = null, glowBlur = 0, letterSpacing = 0 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = baseline;
  if (letterSpacing) ctx.letterSpacing = `${letterSpacing}px`;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (shadow) {
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.filter = `blur(${shadow}px)`; ctx.fillText(text, x, y + shadowY); ctx.restore();
  }
  if (glowColor && glowBlur) {
    ctx.save(); ctx.shadowColor = glowColor; ctx.shadowBlur = glowBlur; ctx.fillStyle = glowColor; ctx.fillText(text, x, y); ctx.restore();
  }
  if (stroke && strokeW > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeW * 2; ctx.strokeText(text, x, y); }
  ctx.fillStyle = grad; ctx.fillText(text, x, y);
  ctx.restore();
}
function measure(ctx, text, font, size, letterSpacing = 0) {
  ctx.save(); ctx.font = `${size}px ${font}`; if (letterSpacing) ctx.letterSpacing = `${letterSpacing}px`;
  const w = ctx.measureText(text).width; ctx.restore(); return w;
}

// ---------- titulky ----------
/*
 cap = {
   t0, t1, text: 'Můj stín mě *předběhl*.',  // * = zvýrazněná část
   x=540, y=1360, size=104, font='Anton', color='#ffffff', accent='#ffd166',
   stroke='#070b1f', strokeW=0.085 (poměr k velikosti), maxW=950, punch=0.18, stagger=0.04,
   weight='', upper=false, rot=0, outStyle='up', shadow=true, glow=null
 }
*/
function parseMarkup(text) {
  const out = [];
  let hl = false, buf = '';
  for (const ch of text) {
    if (ch === '*') { if (buf) { out.push({ text: buf, hl }); buf = ''; } hl = !hl; }
    else buf += ch;
  }
  if (buf) out.push({ text: buf, hl });
  return out;
}
function drawCaption(ctx, cap, t) {
  if (t < cap.t0 - 0.02 || t > cap.t1 + 0.02) return;
  const { t0, t1, x = 540, y = 1360, font = 'Anton', weight = '', color = '#ffffff', accent = '#ffd166', stroke = '#080b18', maxW = 950, stagger = 0.042, punch = 0, upper = false, rot = 0, glow = null, outLead = 0.22 } = cap;
  let size = cap.size || 104;
  let lines = cap.text.split('\n').map(l => {
    const words = [];
    let cur = '', curHl = false, hl = false;
    const push = () => { if (cur) { words.push({ text: upper ? cur.toUpperCase() : cur, hl: curHl }); cur = ''; } };
    for (const ch of l) {
      if (ch === '*') { hl = !hl; continue; }
      if (ch === ' ') { push(); continue; }
      if (!cur) curHl = hl;
      cur += ch;
    }
    push();
    return words;
  });
  ctx.save();
  ctx.font = `${weight ? weight + ' ' : ''}${size}px ${font}`;
  let widest = 0;
  for (const words of lines) {
    let w = 0;
    for (const wd of words) w += ctx.measureText(wd.text).width + size * 0.24;
    widest = Math.max(widest, w - size * 0.24);
  }
  if (widest > maxW) size = Math.floor(size * (maxW / widest));
  ctx.font = `${weight ? weight + ' ' : ''}${size}px ${font}`;
  const lineH = size * 1.04;
  const totalH = lineH * lines.length;
  const startY = y - totalH / 2 + lineH / 2;
  const outP = seg(t, t1 - outLead, t1);
  const outE = E.inCubic(outP);
  const groupAlpha = 1 - outE;
  const groupScale = 1 - 0.06 * outE;
  const groupY = -28 * outE;
  ctx.translate(x, y + groupY);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.scale(groupScale, groupScale);
  ctx.translate(-x, -y);
  ctx.globalAlpha *= groupAlpha;
  let idx = 0;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const linesWords = [];
  lines.forEach((words, li) => {
    const widths = words.map(wd => ctx.measureText(wd.text).width);
    const total = widths.reduce((a, b) => a + b, 0) + Math.max(0, words.length - 1) * size * 0.24;
    let cur = x - total / 2;
    const line = [];
    words.forEach((wd, wi) => {
      line.push({ ...wd, cx: cur + widths[wi] / 2, cy: startY + li * lineH, w: widths[wi], idx: idx++ });
      cur += widths[wi] + size * 0.24;
    });
    linesWords.push(line);
  });
  const totalWords = idx;
  const pStagger = stagger * Math.min(1, 6 / Math.max(1, totalWords));
  for (const line of linesWords) {
    for (const wd of line) {
      const wt = t0 + wd.idx * pStagger;
      const inP = seg(t, wt, wt + 0.3);
      if (inP <= 0) continue;
      const e = E.outBack(inP, 2.1);
      const a = clamp((t - wt) / 0.1);
      const dy = (1 - E.outCubic(inP)) * size * 0.42;
      const sc = lerp(1.28, 1, E.outBack(inP, 1.6)) * (1 + 0.08 * (punch ? bump(t, wt + 0.12 + punch, 0.16) : 0));
      const wobble = (hash(wd.idx * 3.3 + 1) - 0.5) * 0.045 * (1 - E.outCubic(inP));
      ctx.save();
      ctx.translate(wd.cx, wd.cy + dy);
      ctx.rotate(wobble);
      ctx.scale(sc, sc);
      ctx.globalAlpha *= a;
      ctx.font = `${weight ? weight + ' ' : ''}${size}px ${font}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const sw = size * (cap.strokeW != null ? cap.strokeW : 0.085);
      // jemný barevný stín / glow
      if (glow) {
        ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = size * 0.35; ctx.fillStyle = glow; ctx.fillText(wd.text, 0, 0); ctx.restore();
      }
      if (cap.shadow !== false) {
        ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.48)'; ctx.filter = `blur(${Math.round(size * 0.07)}px)`; ctx.fillText(wd.text, 0, size * 0.085); ctx.restore();
      }
      ctx.strokeStyle = stroke; ctx.lineWidth = sw * 2; ctx.strokeText(wd.text, 0, 0);
      ctx.fillStyle = wd.hl ? accent : color;
      ctx.fillText(wd.text, 0, 0);
      // horní lesk u velkých písmen
      if (cap.shine !== false) {
        ctx.save();
        const g = ctx.createLinearGradient(0, -size * 0.42, 0, size * 0.42);
        g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.12)');
        ctx.fillStyle = g; ctx.fillText(wd.text, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

// podpisová karta „A TEĎ…“
function drawSignature(ctx, t, t0, t1, style = 'neon') {
  if (t < t0 || t > t1 + 0.05) return;
  const aIn = seg(t, t0, t0 + 0.18);
  const aOut = 1 - seg(t, t1 - 0.18, t1);
  const alpha = Math.min(aIn, aOut);
  const tt = t - t0;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (style === 'neon') {
    // tmavá clona + cyan/magenta linky (nízko nad středem, aby nezakryla akci)
    const g = ctx.createLinearGradient(0, 360, 0, 980);
    g.addColorStop(0, 'rgba(4,6,18,0)'); g.addColorStop(0.3, 'rgba(4,6,18,0.8)'); g.addColorStop(0.7, 'rgba(4,6,18,0.8)'); g.addColorStop(1, 'rgba(4,6,18,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 300, W, 760);
    line(ctx, 150, 470, 930, 470, rgba('#38e8ff', 0.65), 3);
    line(ctx, 150, 830, 930, 830, rgba('#ff3b8d', 0.65), 3);
    const slam = E.outBack(seg(t, t0, t0 + 0.32), 1.7);
    const sc = lerp(1.55, 1, slam) * 0.84 + 0.01 * tt;
    ctx.save();
    ctx.translate(540, 650); ctx.scale(sc, sc); ctx.rotate((-2.2 * Math.PI) / 180);
    ctx.font = '252px Anton'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(56,232,255,0.85)'; ctx.shadowBlur = 46;
    ctx.strokeStyle = '#04101c'; ctx.lineWidth = 26; ctx.lineJoin = 'round'; ctx.strokeText('A TEĎ', 0, 0);
    const grad = ctx.createLinearGradient(0, -100, 0, 110);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.55, '#b9f4ff'); grad.addColorStop(1, '#38e8ff');
    ctx.fillStyle = grad; ctx.fillText('A TEĎ', 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff3b8d'; ctx.beginPath(); ctx.arc(432, 44, 15, 0, TAU); ctx.fill();
    ctx.restore();
  } else if (style === 'warm') {
    // zlatý kruh za textem
    const rr0 = 330 * E.outCubic(seg(t, t0, t0 + 0.5));
    ctx.save();
    ctx.translate(540, 850);
    softEllipse(ctx, 0, 0, 560, 460, '#1b1035', 0.82);
    ctx.strokeStyle = 'rgba(255,213,128,0.8)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, rr0, 0, TAU); ctx.stroke();
    ctx.setLineDash([4, 26]); ctx.strokeStyle = 'rgba(255,179,107,0.65)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, rr0 + 34, -0.3 + tt * 0.2, TAU - 0.3 + tt * 0.2); ctx.stroke();
    ctx.setLineDash([]);
    const slam = E.outBack(seg(t, t0 + 0.05, t0 + 0.4), 1.9);
    const sc = lerp(1.6, 1, slam) + 0.01 * tt;
    ctx.scale(sc, sc); ctx.rotate((-2.5 * Math.PI) / 180);
    ctx.font = '212px Baloo2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(27,16,53,0.65)'; ctx.fillText('A TEĎ…', 0, 13);
    ctx.strokeStyle = '#2a164d'; ctx.lineWidth = 26; ctx.lineJoin = 'round'; ctx.strokeText('A TEĎ…', 0, 0);
    const grad = ctx.createLinearGradient(0, -100, 0, 100);
    grad.addColorStop(0, '#fff7d6'); grad.addColorStop(0.55, '#ffd580'); grad.addColorStop(1, '#ff9a5c');
    ctx.fillStyle = grad; ctx.fillText('A TEĎ…', 0, 0);
    ctx.restore();
  } else {
    // comic: výbuch
    ctx.save();
    ctx.translate(540, 860);
    const pop = E.outBack(seg(t, t0, t0 + 0.3), 2.2);
    ctx.scale(pop, pop); ctx.rotate(-0.045 + 0.01 * tt);
    // bílý komiksový výstřel
    ctx.save();
    ctx.beginPath();
    const n = 22;
    for (let i = 0; i < n * 2; i++) {
      const ang = (i / (n * 2)) * TAU;
      const rad = (i % 2 ? 260 : 372) + hash(i) * 34 + 0.08 * 372 * Math.min(tt, 2);
      const px = Math.cos(ang) * rad * 1.28, py = Math.sin(ang) * rad * 0.62;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffd23f'; ctx.fill();
    ctx.strokeStyle = '#151225'; ctx.lineWidth = 14; ctx.lineJoin = 'miter'; ctx.stroke();
    ctx.restore();
    ctx.rotate(-0.03);
    ctx.scale(1, 0.94);
    ctx.font = '236px Bangers'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '4px';
    ctx.strokeStyle = '#151225'; ctx.lineWidth = 28; ctx.lineJoin = 'round'; ctx.strokeText('A TEĎ…', 0, 8);
    const grad = ctx.createLinearGradient(0, -100, 0, 100);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.5, '#ffe66d'); grad.addColorStop(1, '#ffb703');
    ctx.fillStyle = grad; ctx.fillText('A TEĎ…', 0, 8);
    ctx.restore();
  }
  ctx.restore();
}

// ---------- filmové vrstvy ----------
let GRAIN = null;
function buildGrain() {
  GRAIN = [];
  for (let k = 0; k < 4; k++) {
    const c = createCanvas(360, 640), x = c.getContext('2d');
    const img = x.createImageData(360, 640), d = img.data, r = rng(1000 + k * 97);
    for (let i = 0; i < 360 * 640; i++) {
      const v = 90 + Math.floor(r() * 150);
      d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    GRAIN.push(c);
  }
}
function drawGrain(ctx, t, alpha = 0.09) {
  if (!GRAIN) buildGrain();
  const k = Math.floor(t * 30) % GRAIN.length;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(GRAIN[k], 0, 0, W, H);
  ctx.restore();
}
function drawVignette(ctx, strength = 0.62, color = '0,0,0', inner = 0.45) {
  const g = ctx.createRadialGradient(W / 2, H * 0.48, H * inner * 0.5, W / 2, H * 0.5, H * 0.72);
  g.addColorStop(0, `rgba(${color},0)`);
  g.addColorStop(0.55, `rgba(${color},${strength * 0.25})`);
  g.addColorStop(1, `rgba(${color},${strength})`);
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function drawLetterbox(ctx, top = 0, bottom = 0, color = '#000') {
  ctx.save(); ctx.fillStyle = color;
  if (top > 0) ctx.fillRect(0, 0, W, top);
  if (bottom > 0) ctx.fillRect(0, H - bottom, W, bottom);
  ctx.restore();
}
// jemné ztmavení horní/dolní části pro čitelnost
function edgeShade(ctx, topA = 0.35, bottomA = 0.4) {
  let g = ctx.createLinearGradient(0, 0, 0, 360);
  g.addColorStop(0, `rgba(0,0,0,${topA})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 360);
  g = ctx.createLinearGradient(0, H - 520, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${bottomA})`);
  ctx.fillStyle = g; ctx.fillRect(0, H - 520, W, 520);
}

// dešťové kapky (parallaxní vrstvy)
function rain(ctx, t, opts = {}) {
  const { count = 140, speed = 1500, color = '#bfe9ff', alpha = 0.35, len = 55, slant = -0.2, seed = 7, yMin = -100, yMax = H + 100, lw = 2 } = opts;
  const r = rng(seed);
  ctx.save(); ctx.strokeStyle = rgba(color, alpha); ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const sx = r() * (W + 300) - 150, sp = speed * (0.55 + r() * 0.9), off = r() * (H + 200), l = len * (0.5 + r() * 0.9);
    const y = yMin + ((t * sp + off) % (yMax - yMin + 200));
    const x = sx + (y - yMin) * slant;
    ctx.globalAlpha = alpha * (0.35 + r() * 0.65);
    ctx.lineWidth = lw * (0.5 + r());
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l * slant, y + l); ctx.stroke();
  }
  ctx.restore();
}
// plovoucí částice (světlušky, prach, sníh, jiskry)
function particles(ctx, t, opts = {}) {
  const { count = 40, seed = 3, color = '#ffd580', size = [3, 9], alpha = 0.7, area = [0, 0, W, H], drift = [10, -20], wobble = 30, speed = 1, shape = 'dot', mode = 'lighter' } = opts;
  const r = rng(seed);
  ctx.save();
  ctx.globalCompositeOperation = mode;
  for (let i = 0; i < count; i++) {
    const bx = area[0] + r() * area[2], by = area[1] + r() * area[3];
    const ph = r() * TAU, sp = (0.3 + r() * 0.8) * speed;
    const rad = lerp(size[0], size[1], r());
    let x = bx + drift[0] * sp * t + Math.sin(t * 0.8 * sp + ph) * wobble;
    let y = by + drift[1] * sp * t + Math.cos(t * 0.6 * sp + ph * 1.7) * wobble * 0.6;
    // obal oblastí
    x = area[0] + ((((x - area[0]) % area[2]) + area[2]) % area[2]);
    y = area[1] + ((((y - area[1]) % area[3]) + area[3]) % area[3]);
    const tw = alpha * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * (1.5 + r() * 2.2) * sp + ph)));
    if (shape === 'dot') {
      glow(ctx, x, y, rad * 5, color, tw * 0.6);
      fillCircle(ctx, x, y, rad, rgba(color, tw));
    } else if (shape === 'snow') {
      fillCircle(ctx, x, y, rad, rgba(color, tw));
    } else if (shape === 'spark') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.6 + ph); star(ctx, 0, 0, rad * 2.2, 4, 0.3); ctx.fillStyle = rgba(color, tw); ctx.fill(); ctx.restore();
    } else if (shape === 'leaf') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (1 + sp) + ph); ctx.scale(1, 0.45);
      fillCircle(ctx, 0, 0, rad * 2.2, rgba(color, tw)); ctx.restore();
    }
  }
  ctx.restore();
}

// posun barevného bodu po přímce s easingem
function tween(t, keys, ease = E.inOutCubic) {
  // keys: [[t0, v0], [t1, v1], ...], v může být číslo nebo pole
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [ta, va] = keys[i], [tb, vb] = keys[i + 1];
    if (t <= tb) {
      const p = ease(seg(t, ta, tb));
      if (Array.isArray(va)) return va.map((v, j) => lerp(v, vb[j], p));
      return lerp(va, vb, p);
    }
  }
  return keys[keys.length - 1][1];
}
function flashOverlay(ctx, alpha, color = '#ffffff') {
  if (alpha <= 0.003) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha); ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore();
}

module.exports = {
  W, H, FPS, TAU, ROOT, FONT_DIR,
  loadFonts, createCanvas, GlobalFonts,
  clamp, lerp, inv, seg, pulse, mix, fract,
  E, bump, kick, rng, hash, hash2, noise1, seededShake,
  hexToRgb, rgba, mixHex, lighten, darken,
  rr, fillRR, circle, fillCircle, strokeCircle, ellipse, poly, fillPoly, line,
  smoothClosed, smoothOpen, star, heart, limb,
  lg, rg, glow, softEllipse, withGlow, outlinedText, gradientText, measure,
  drawCaption, drawSignature, drawGrain, drawVignette, drawLetterbox, edgeShade, rain, particles, tween, flashOverlay,
};

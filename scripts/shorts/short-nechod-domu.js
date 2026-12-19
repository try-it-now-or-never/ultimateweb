'use strict';
/* SHORT 1 – „Nechoď domů“ (34 s, 1080×1920, 30 fps)
 * Noční neonový thriller se smyčkou. Kluk dostane od svého čísla zprávu „Nechoď domů“,
 * přesto dojde domů a v pokoji najde sám sebe, jak mu tu zprávu právě posílá.
 * Spuštění: node render.js nechod-domu keys|sheet|frame --t 12.5|final
 */
const E = require('./lib/engine');
const { W, H, seg, bump, clamp, lerp, E: ease, rgba, lg, fillRR, glow, outlinedText, drawVignette } = E;
const P = require('./lib/nechod-phone');
const S = require('./lib/nechod-street');
const Hs = require('./lib/nechod-house');

const duration = 34.0;
const keyTimes = [0.75, 2.2, 4.0, 8.0, 10.35, 11.6, 13.1, 16.9, 19.9, 23.2, 26.2, 29.0, 30.4, 32.3];
const keyLabels = [
  'hook – telefon 23:59', 'zpráva od mého čísla', 'ulice – Nechoď domů', 'stín sledovatele', 'detail bot v louži', 'běh ulicí', 'dům č. 13', 'chodba – bzučení',
  'A TEĎ…', 'odhalení – v křesle sedí já', '„Říkal jsem ti, nechoď domů.“', 'odesílání zprávy', 'odesláno 23:59', 'smyčka se uzavírá',
];

const CAPS = [
  { t0: 0.2, t1: 1.48, text: 'Ve 23:59 mi přišla zpráva.', y: 1508, size: 82, accent: '#38e8ff' },
  { t0: 1.48, t1: 2.95, text: 'Od *mého čísla*.', y: 1508, size: 106, accent: '#ff5da2' },
  { t0: 3.16, t1: 4.62, text: '„*NECHOĎ DOMŮ.*“', y: 300, size: 108, accent: '#38e8ff', upper: true },
  { t0: 4.62, t1: 6.18, text: 'Tak jsem šel domů.', y: 300, size: 92, accent: '#ffd166' },
  { t0: 6.46, t1: 8.32, text: 'Byl jsem *200 metrů*\nod domu.', y: 315, size: 92, accent: '#38e8ff' },
  { t0: 8.34, t1: 9.96, text: 'A někdo šel *za mnou*.', y: 300, size: 88, accent: '#ff5da2' },
  { t0: 10.02, t1: 11.24, text: 'Zrychlil jsem.', y: 300, size: 104, accent: '#ffd166' },
  { t0: 11.26, t1: 12.16, text: 'Klíče. Chodba.', y: 300, size: 96, accent: '#ffd166' },
  { t0: 12.3, t1: 13.26, text: 'Dveře *13*.', y: 260, size: 108, accent: '#ffd166' },
  { t0: 13.38, t1: 14.56, text: 'Zamkl jsem.', y: 300, size: 96, accent: '#ffd166' },
  { t0: 14.86, t1: 16.58, text: 'V bytě bylo *ticho*.', y: 270, size: 92, accent: '#38e8ff' },
  { t0: 16.6, t1: 18.46, text: 'Až na jedno\n*bzučení*.', y: 300, size: 96, accent: '#38e8ff' },
  { t0: 22.78, t1: 24.78, text: 'V křesle seděl *já*.', y: 250, size: 94, accent: '#38e8ff' },
  { t0: 24.86, t1: 27.86, text: '„Říkal jsem ti,\n*nechoď domů*.“', y: 290, size: 84, accent: '#ff5da2' },
  { t0: 28.12, t1: 29.72, text: 'A pak jsem zmáčkl *ODESLAT*.', y: 1510, size: 82, accent: '#38e8ff' },
  { t0: 29.78, t1: 31.32, text: 'Pokaždé to skončí *stejně*.', y: 1510, size: 86, accent: '#ff5da2' },
  { t0: 31.78, t1: 33.4, text: 'Ve 23:59 mi přišla zpráva.', y: 1508, size: 82, accent: '#38e8ff' },
];

function cutFlash(ctx, t, at, strength = 0.75, color = '#bfeaff', len = 0.18) {
  if (t >= at && t < at + len) E.flashOverlay(ctx, (1 - ease.outCubic(seg(t, at, at + len))) * strength, color);
}

function draw(ctx, t) {
  if (t < 3.0) {
    P.drawPhoneLock(ctx, t, { ending: false, t });
  } else if (t < 6.3) {
    S.sceneStreet(ctx, t - 3.0, t);
  } else if (t < 10.0) {
    S.sceneWalk(ctx, t - 6.3, t);
  } else if (t < 12.2) {
    S.sceneRun(ctx, t - 10.0, t);
  } else if (t < 14.6) {
    S.sceneEntrance(ctx, t - 12.2, t);
  } else if (t < 18.6) {
    Hs.sceneHall(ctx, t - 14.6, t);
  } else if (t < 22.4) {
    Hs.sceneHandle(ctx, t - 18.6, t);
  } else if (t < 28.0) {
    Hs.sceneRoom(ctx, t - 22.4, t);
  } else if (t < 31.4) {
    P.drawPhoneSend(ctx, t - 28.0, t);
  } else {
    P.drawPhoneLock(ctx, t - 31.4, { ending: true, t });
  }

  // střihové záblesky
  cutFlash(ctx, t, 3.0, 0.8, '#bfeaff', 0.2);
  cutFlash(ctx, t, 10.0, 0.55, '#ffffff', 0.14);
  cutFlash(ctx, t, 10.75, 0.3, '#bfeaff', 0.1);
  cutFlash(ctx, t, 12.2, 0.5, '#ffd9a8', 0.14);
  cutFlash(ctx, t, 14.6, 0.35, '#bfeaff', 0.12);
  cutFlash(ctx, t, 22.4, 0.9, '#d9fbff', 0.24);
  cutFlash(ctx, t, 28.0, 0.45, '#ffffff', 0.12);

  // podpisová karta
  E.drawSignature(ctx, t, 19.3, 22.28, 'neon');

  // titulky
  for (const c of CAPS) E.drawCaption(ctx, { ...c, font: 'Anton', color: '#ffffff', stroke: '#040816', glow: 'rgba(4,10,28,0.55)' }, t);

  // jemný brand
  ctx.save();
  ctx.globalAlpha = 0.6;
  outlinedText(ctx, 'ultimateweb', 48, 72, { font: 'PoppinsBold', size: 25, fill: 'rgba(255,255,255,0.85)', stroke: 'rgba(4,8,22,0.6)', strokeW: 5, align: 'left', letterSpacing: 0.5 });
  ctx.restore();

  // na úplném začátku/konci smyčky stejný tmavý stav
  if (t > 33.55) E.flashOverlay(ctx, ease.inOutCubic(seg(t, 33.55, 33.97)), '#02040e');
  if (t < 0.12) E.flashOverlay(ctx, 1 - seg(t, 0, 0.12), '#02040e');
}

module.exports = { id: 'nechod-domu', duration, keyTimes, keyLabels, draw, crf: 20 };

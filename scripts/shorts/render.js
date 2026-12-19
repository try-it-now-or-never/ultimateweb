'use strict';
/*
 * Renderer shorts:
 *   node render.js <id> keys                 – uloží klíčové záběry do screenshots/
 *   node render.js <id> frame --t 12.5 [--out soubor.png]
 *   node render.js <id> final [--crf 20]     – vyrenderuje video/<id>.mp4 (spojí i zvuk z out/<id>.wav)
 *   node render.js <id> sheet                – kontaktní list do out/<id>-sheet.jpg
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { once } = require('events');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const ffmpegPath = require('ffmpeg-static');
const E = require('./lib/engine');

const ROOT = E.ROOT;
const OUT_DIR = path.join(__dirname, 'out');
const SHOT_DIR = path.join(ROOT, 'screenshots');
const VIDEO_DIR = path.join(ROOT, 'video');
for (const d of [OUT_DIR, SHOT_DIR, VIDEO_DIR]) fs.mkdirSync(d, { recursive: true });

function args() {
  const a = process.argv.slice(2);
  const cmd = a[1];
  const opt = {};
  for (let i = 2; i < a.length; i++) {
    if (a[i].startsWith('--')) { opt[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; }
  }
  return { id: a[0], cmd, opt };
}

async function run() {
  const { id, cmd = 'keys', opt } = args();
  const mod = require(`./short-${id}.js`);
  E.loadFonts();
  const canvas = createCanvas(E.W, E.H);
  const ctx = canvas.getContext('2d');
  ctx.antialias = 'lighter';
  const dur = mod.duration;

  function renderAt(t) {
    ctx.save();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, E.W, E.H);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, E.W, E.H);
    mod.draw(ctx, Math.max(0, Math.min(dur, t)));
    ctx.restore();
  }

  if (cmd === 'frame') {
    const t = Number(opt.t || 0);
    renderAt(t);
    const out = path.resolve(opt.out || path.join(OUT_DIR, `${id}-${t.toFixed(2)}.png`));
    fs.writeFileSync(out, canvas.toBuffer('image/png'));
    console.log('frame', t, '->', out);
    return;
  }

  if (cmd === 'keys') {
    const times = mod.keyTimes || [1, 5, 10, 15, 20, 25, 30];
    const small = createCanvas(720, 1280);
    const sctx = small.getContext('2d');
    const manifest = [];
    for (let i = 0; i < times.length; i++) {
      const t = times[i];
      renderAt(t);
      sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
      sctx.drawImage(canvas, 0, 0, 720, 1280);
      const file = path.join(SHOT_DIR, `shorts-${id}-${i + 1}.png`);
      fs.writeFileSync(file, small.toBuffer('image/png'));
      manifest.push({ file, t, label: (mod.keyLabels && mod.keyLabels[i]) || '' });
      console.log('key', i + 1, t, '->', file);
    }
    fs.writeFileSync(path.join(OUT_DIR, `${id}-keys.json`), JSON.stringify(manifest, null, 2));
    return;
  }

  if (cmd === 'sheet') {
    // kontaktní list 4×2 z klíčových záběrů (pro rychlou kontrolu)
    const times = mod.keyTimes || [1, 5, 10, 15, 20, 25, 30];
    const cols = 4, rows = Math.ceil(times.length / cols), tw = 360, th = 640;
    const sheet = createCanvas(cols * tw, rows * th), sctx = sheet.getContext('2d');
    const tmp = createCanvas(tw, th), tctx = tmp.getContext('2d');
    for (let i = 0; i < times.length; i++) {
      renderAt(times[i]);
      tctx.drawImage(canvas, 0, 0, tw, th);
      sctx.drawImage(tmp, (i % cols) * tw, Math.floor(i / cols) * th);
    }
    const out = path.join(OUT_DIR, `${id}-sheet.jpg`);
    fs.writeFileSync(out, sheet.toBuffer('image/jpeg', 86));
    console.log('sheet ->', out);
    return;
  }

  if (cmd === 'final') {
    if (!ffmpegPath) throw new Error('ffmpeg-static nemá binárku');
    const total = Math.round(dur * E.FPS);
    const vidOnly = path.join(OUT_DIR, `${id}-video.mp4`);
    const wav = path.join(OUT_DIR, `${id}.wav`);
    const finalOut = path.join(VIDEO_DIR, `${id}.mp4`);
    const crf = String(opt.crf || mod.crf || 20);
    const ffArgs = [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${E.W}x${E.H}`, '-r', String(E.FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-tune', 'animation',
      '-profile:v', 'high', '-level', '4.2', '-pix_fmt', 'yuv420p', '-g', '60', '-bf', '2',
      '-movflags', '+faststart', '-an', vidOnly,
    ];
    const ff = spawn(ffmpegPath, ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
    let ffErr = null;
    ff.on('error', e => { ffErr = e; });
    const t0 = Date.now();
    for (let i = 0; i < total; i++) {
      renderAt(i / E.FPS);
      const buf = canvas.data();
      if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain');
      if (i % 150 === 0) console.log(`[${id}] frame ${i}/${total} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    }
    ff.stdin.end();
    const [code] = await once(ff, 'close');
    if (ffErr) throw ffErr;
    if (code !== 0) throw new Error('ffmpeg video failed: ' + code);
    console.log(`[${id}] video hotovo: ${vidOnly} (${(fs.statSync(vidOnly).size / 1048576).toFixed(2)} MB, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);

    let base = vidOnly;
    if (fs.existsSync(wav)) {
      const muxArgs = [
        '-hide_banner', '-loglevel', 'error', '-y',
        '-i', vidOnly, '-i', wav,
        '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2',
        '-shortest', '-movflags', '+faststart', finalOut,
      ];
      await new Promise((res, rej) => {
        const p = spawn(ffmpegPath, muxArgs, { stdio: 'inherit' });
        p.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg mux failed: ' + c))));
      });
      base = finalOut;
      console.log(`[${id}] zmixováno se zvukem: ${finalOut}`);
    } else {
      fs.copyFileSync(vidOnly, finalOut);
      console.warn(`[${id}] POZOR: chybí ${wav}, video je bez zvuku`);
    }
    console.log(`[${id}] HOTOVO: ${finalOut} (${(fs.statSync(finalOut).size / 1048576).toFixed(2)} MB, ${dur.toFixed(1)} s)`);
    return;
  }

  throw new Error('neznámý příkaz: ' + cmd);
}

run().catch(e => { console.error(e); process.exit(1); });

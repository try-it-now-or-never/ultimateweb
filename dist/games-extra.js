/* ============================================================
   ultimateweb — games-extra.js
   Šest nových her: Světelný obvod, Nádraží, Balon nad Vltavou,
   Paměť, Slovosběr a Sejf. Čistý JS + canvas, bez knihoven.
   ============================================================ */
'use strict';

(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const store = {
    get(key, fallback = null) {
      try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : value;
      } catch (_) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (_) { /* ignorovat */ }
    }
  };

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function canvasPoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  const UG = window.UltimateGames;
  if (!UG || typeof UG.register !== 'function') return;

  /* ============================================================
     1) SVĚTELNÝ OBVOD — otáčej dílky a propoj zdroj se žárovkou
     ============================================================ */
  const obvod = (function () {
    const SIZE = 560;
    const LEVELS = [4, 4, 5, 5, 6, 6, 7, 7];
    const D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; /* N, E, S, W */
    const SAVE_KEY = 'uw.obvod';

    const mod = {
      built: false,
      running: false,
      timer: null,
      canvas: null,
      ctx: null,
      level: 0,
      n: 4,
      cells: [],
      sy: 0,
      ly: 0,
      moves: 0,
      elapsed: 0,
      startedAt: 0,
      solved: false,
      bests: {},

      dirs(cell) {
        if (cell.kind === 'source') return [(1 + cell.rot) % 4];
        if (cell.kind === 'lamp') return [(3 + cell.rot) % 4];
        const base = cell.shape === 'straight' ? [0, 2] : [0, 1];
        return base.map(d => (d + cell.rot) % 4);
      },

      power() {
        const n = this.n;
        const seen = new Set();
        const queue = [[0, this.sy]];
        seen.add(this.sy * n);
        while (queue.length) {
          const [x, y] = queue.shift();
          const cell = this.cells[y * n + x];
          for (const d of this.dirs(cell)) {
            const nx = x + D[d][0];
            const ny = y + D[d][1];
            if (nx < 0 || nx >= n || ny < 0 || ny >= n) continue;
            const nb = this.cells[ny * n + nx];
            if (!this.dirs(nb).includes((d + 2) % 4)) continue;
            const idx = ny * n + nx;
            if (!seen.has(idx)) { seen.add(idx); queue.push([nx, ny]); }
          }
        }
        return seen;
      },

      isSolved() {
        return this.power().has(this.ly * this.n + (this.n - 1));
      },

      pieceFromDirs(list) {
        const set = list.slice().sort((a, b) => a - b).join(',');
        if (set === '0,2') return { shape: 'straight', rot: 0 };
        if (set === '1,3') return { shape: 'straight', rot: 1 };
        const map = { '0,1': 0, '1,2': 1, '2,3': 2, '0,3': 3 };
        return { shape: 'elbow', rot: map[set] !== undefined ? map[set] : 0 };
      },

      findPath(n, sy, ly) {
        const target = { x: n - 2, y: ly };
        const visited = new Set();
        const path = [];
        let steps = 0;
        const key = (x, y) => x + ',' + y;
        const dfs = (x, y) => {
          steps += 1;
          if (steps > 6000) return false;
          if (x === target.x && y === target.y) { path.push({ x, y }); return true; }
          visited.add(key(x, y));
          path.push({ x, y });
          const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]]
            .filter(([dx, dy]) => {
              const nx = x + dx, ny = y + dy;
              return nx >= 1 && nx <= n - 2 && ny >= 0 && ny < n && !visited.has(key(nx, ny));
            })
            .sort(() => Math.random() - 0.5);
          for (const [dx, dy] of opts) {
            if (dfs(x + dx, y + dy)) return true;
          }
          path.pop();
          visited.delete(key(x, y));
          return false;
        };
        if (n < 4) return null;
        if (!dfs(1, sy)) return null;
        return [{ x: 0, y: sy }].concat(path, [{ x: n - 1, y: ly }]);
      },

      generate(levelIndex) {
        const n = LEVELS[Math.min(levelIndex, LEVELS.length - 1)];
        let path = null;
        let sy = 0;
        let ly = 0;
        for (let attempt = 0; attempt < 60 && !path; attempt++) {
          sy = Math.floor(Math.random() * n);
          ly = Math.floor(Math.random() * n);
          path = this.findPath(n, sy, ly);
        }
        if (!path) {
          sy = Math.floor(n / 2);
          ly = Math.floor(n / 2);
          path = [{ x: 0, y: sy }];
          for (let x = 1; x <= n - 2; x++) path.push({ x, y: sy });
          path.push({ x: n - 1, y: ly });
        }
        const cells = new Array(n * n);
        for (let i = 0; i < n * n; i++) {
          cells[i] = {
            kind: 'wire',
            shape: Math.random() < 0.5 ? 'straight' : 'elbow',
            rot: Math.floor(Math.random() * 4)
          };
        }
        const first = path[0];
        const last = path[path.length - 1];
        cells[first.y * n + first.x] = { kind: 'source', rot: 0 };
        cells[last.y * n + last.x] = { kind: 'lamp', rot: 0 };

        const dirBetween = (a, b) => {
          const dx = b.x - a.x, dy = b.y - a.y;
          if (dx === 1) return 1;
          if (dx === -1) return 3;
          if (dy === -1) return 0;
          return 2;
        };
        const solution = [];
        for (let i = 1; i < path.length - 1; i++) {
          const p = path[i];
          const dPrev = dirBetween(p, path[i - 1]);
          const dNext = dirBetween(p, path[i + 1]);
          const piece = this.pieceFromDirs([dPrev, dNext]);
          const idx = p.y * n + p.x;
          cells[idx] = { kind: 'wire', shape: piece.shape, rot: piece.rot };
          solution.push(idx);
        }

        this.n = n;
        this.level = levelIndex;
        this.sy = sy;
        this.ly = ly;
        this.cells = cells;
        this.moves = 0;
        this.elapsed = 0;
        this.solved = false;
        this.solution = {};
        solution.forEach(idx => { this.solution[idx] = cells[idx].rot; });

        /* Zajistit, aby skládanka nebyla na začátku už hotová. */
        let guard = 0;
        while (this.isSolved() && guard < 40 && solution.length) {
          const idx = solution[Math.floor(Math.random() * solution.length)];
          cells[idx].rot = (cells[idx].rot + 1 + Math.floor(Math.random() * 3)) % 4;
          guard += 1;
        }
        $('#obvod-overlay').hidden = true;
        this.startedAt = performance.now();
        this.updateHud();
        this.draw();
      },

      updateHud() {
        $('#obvod-level').textContent = `${Math.min(this.level + 1, LEVELS.length)} / ${LEVELS.length}`;
        $('#obvod-moves').textContent = String(this.moves);
        $('#obvod-time').textContent = formatTime(this.elapsed);
        const best = this.bests[this.level];
        $('#obvod-best').textContent = best ? `${best} tahů` : '–';
      },

      draw() {
        const ctx = this.ctx;
        if (!ctx) return;
        const n = this.n;
        const cs = SIZE / n;
        const powered = this.power();
        const lampPowered = powered.has(this.ly * n + (this.n - 1));

        ctx.clearRect(0, 0, SIZE, SIZE);
        const bg = ctx.createLinearGradient(0, 0, SIZE, SIZE);
        bg.addColorStop(0, '#0c101a');
        bg.addColorStop(1, '#111726');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, SIZE, SIZE);

        for (let y = 0; y < n; y++) {
          for (let x = 0; x < n; x++) {
            const idx = y * n + x;
            const cell = this.cells[idx];
            const on = powered.has(idx);
            const px = x * cs, py = y * cs;
            const pad = Math.max(3, cs * 0.05);
            roundRect(ctx, px + pad, py + pad, cs - pad * 2, cs - pad * 2, Math.max(6, cs * 0.12));
            ctx.fillStyle = on ? 'rgba(109, 74, 255, .16)' : 'rgba(22, 27, 39, .85)';
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = on ? 'rgba(160, 140, 255, .55)' : 'rgba(46, 56, 78, .9)';
            ctx.stroke();

            const cx = px + cs / 2, cy = py + cs / 2;
            if (cell.kind === 'source' || cell.kind === 'lamp') {
              const isLamp = cell.kind === 'lamp';
              const lit = isLamp ? lampPowered : true;
              const color = isLamp ? (lit ? '#ffd166' : '#6c5b2e') : '#2fd4b5';
              /* vývod */
              ctx.save();
              ctx.lineCap = 'round';
              ctx.lineWidth = Math.max(5, cs * 0.16);
              ctx.strokeStyle = lit ? color : '#39435c';
              ctx.shadowColor = color;
              ctx.shadowBlur = lit ? 16 : 0;
              for (const d of this.dirs(cell)) {
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + D[d][0] * cs * 0.42, cy + D[d][1] * cs * 0.42);
                ctx.stroke();
              }
              ctx.restore();
              ctx.save();
              ctx.beginPath();
              ctx.arc(cx, cy, cs * 0.2, 0, Math.PI * 2);
              ctx.fillStyle = isLamp
                ? (lit ? 'rgba(255, 209, 102, .28)' : 'rgba(120, 100, 50, .16)')
                : 'rgba(47, 212, 181, .22)';
              ctx.fill();
              ctx.lineWidth = 2;
              ctx.strokeStyle = color;
              ctx.stroke();
              ctx.fillStyle = color;
              ctx.font = `700 ${Math.round(cs * 0.24)}px system-ui, sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(isLamp ? '✦' : 'ϟ', cx, cy + 1);
              ctx.restore();
            } else {
              ctx.save();
              ctx.lineCap = 'round';
              ctx.lineWidth = Math.max(5, cs * 0.15);
              ctx.strokeStyle = on ? '#8f76ff' : '#47526b';
              ctx.shadowColor = on ? '#7c5cff' : 'transparent';
              ctx.shadowBlur = on ? 14 : 0;
              for (const d of this.dirs(cell)) {
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + D[d][0] * cs * 0.47, cy + D[d][1] * cs * 0.47);
                ctx.stroke();
              }
              ctx.beginPath();
              ctx.arc(cx, cy, Math.max(3, cs * 0.075), 0, Math.PI * 2);
              ctx.fillStyle = on ? '#c7b8ff' : '#5b6780';
              ctx.fill();
              ctx.restore();
            }
          }
        }
      },

      tick() {
        if (this.solved) return;
        this.elapsed = (performance.now() - this.startedAt) / 1000;
        $('#obvod-time').textContent = formatTime(this.elapsed);
      },

      rotateAt(px, py) {
        if (!this.running || this.solved) return;
        const n = this.n;
        const cs = SIZE / n;
        const x = Math.floor(px / cs);
        const y = Math.floor(py / cs);
        if (x < 0 || x >= n || y < 0 || y >= n) return;
        const cell = this.cells[y * n + x];
        if (!cell || cell.kind !== 'wire') return;
        cell.rot = (cell.rot + 1) % 4;
        this.moves += 1;
        if (this.isSolved()) {
          this.finish();
        } else {
          this.updateHud();
          this.draw();
        }
      },

      finish() {
        this.solved = true;
        this.elapsed = (performance.now() - this.startedAt) / 1000;
        const prev = this.bests[this.level];
        if (!prev || this.moves < prev) this.bests[this.level] = this.moves;
        const isLast = this.level >= LEVELS.length - 1;
        if (!isLast) {
          const saved = Number(store.get(SAVE_KEY, '0')) || 0;
          store.set(SAVE_KEY, String(Math.max(saved, this.level + 1)));
        }
        store.set(SAVE_KEY + 'Best', JSON.stringify(this.bests));
        this.updateHud();
        this.draw();
        const title = $('#obvod-overlay-title');
        const text = $('#obvod-overlay-text');
        const next = $('#obvod-next');
        if (isLast) {
          const total = Object.values(this.bests).reduce((a, b) => a + b, 0);
          title.textContent = 'Všechny obvody svítí!';
          text.textContent = `Dokončeno všech ${LEVELS.length} levelů · celkem ${total} tahů`;
          next.textContent = 'Hrát znovu';
        } else {
          title.textContent = 'Spojeno!';
          text.textContent = `Level ${this.level + 1} · tahy: ${this.moves} · čas: ${formatTime(this.elapsed)}`;
          next.textContent = 'Další level';
        }
        $('#obvod-overlay').hidden = false;
      },

      nextLevel() {
        if (this.solved) {
          const isLast = this.level >= LEVELS.length - 1;
          this.generate(isLast ? 0 : this.level + 1);
        }
      },

      resetLevel() {
        this.generate(this.level);
      },

      build() {
        this.canvas = $('#obvod-canvas');
        this.ctx = this.canvas.getContext('2d');
        try {
          const savedBest = JSON.parse(store.get(SAVE_KEY + 'Best', '{}'));
          if (savedBest && typeof savedBest === 'object') this.bests = savedBest;
        } catch (_) { this.bests = {}; }
        this.canvas.addEventListener('pointerdown', event => {
          event.preventDefault();
          const p = canvasPoint(this.canvas, event);
          this.rotateAt(p.x, p.y);
        });
        $('#obvod-next').addEventListener('click', () => this.nextLevel());
        $('#obvod-restart').addEventListener('click', () => this.resetLevel());
        this.built = true;
      },

      start() {
        if (!this.built) this.build();
        if (!this.cells.length) {
          const savedLevel = Math.floor(Number(store.get(SAVE_KEY, '0')) || 0);
          this.generate(Math.max(0, Math.min(LEVELS.length - 1, savedLevel)));
        } else {
          const overlayHidden = $('#obvod-overlay').hidden;
          if (!this.solved) this.startedAt = performance.now() - this.elapsed * 1000;
          if (overlayHidden) this.draw();
        }
        this.running = true;
        if (this.timer) clearInterval(this.timer);
        this.timer = setInterval(() => this.tick(), 200);
      },

      stop() {
        this.running = false;
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
      }
    };
    return mod;
  })();

  /* ============================================================
     2) NÁDRAŽÍ — přehazuj výhybku a posílej vlaky správným směrem
     ============================================================ */
  const nadrazi = (function () {
    const W = 900, H = 420;
    const SPLIT_X = 240;
    const MAIN_Y = 210;
    const TOP_Y = 100;
    const BOT_Y = 320;
    const END_X = 830;
    const PLATFORMS = [
      { id: 1, y: TOP_Y, color: '#5b9dff', name: 'Brno', short: '1' },
      { id: 2, y: BOT_Y, color: '#ff8a5b', name: 'Plzeň', short: '2' }
    ];
    const SAVE_KEY = 'uw.nadraziBest';

    const mod = {
      built: false,
      running: false,
      raf: null,
      lastTs: 0,
      canvas: null,
      ctx: null,
      switchTo: 1,
      score: 0,
      misses: 0,
      best: 0,
      over: false,
      trains: [],
      spawnTimer: 0,
      distance: 0,
      flash: null,
      pops: [],
      shake: 0,
      boundKeyDown: null,
      boundKeyUp: null,

      setSwitch(id) {
        if (!this.running || this.over) return;
        if (id !== 1 && id !== 2) return;
        this.switchTo = id;
        this.updateButtons();
      },

      toggleSwitch() {
        this.setSwitch(this.switchTo === 1 ? 2 : 1);
      },

      updateButtons() {
        $$('[data-nadrazi]').forEach(button => {
          const active = Number(button.dataset.nadrazi) === this.switchTo;
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-pressed', String(active));
        });
      },

      reset() {
        this.score = 0;
        this.misses = 0;
        this.over = false;
        this.trains = [];
        this.pops = [];
        this.flash = null;
        this.shake = 0;
        this.spawnTimer = 1.1;
        this.distance = 0;
        this.switchTo = 1;
        this.lastTs = 0;
        $('#nadrazi-overlay').hidden = true;
        this.updateHud();
        this.updateButtons();
        this.draw();
      },

      updateHud() {
        $('#nadrazi-score').textContent = String(this.score);
        $('#nadrazi-misses').textContent = `${this.misses} / 3`;
        $('#nadrazi-best').textContent = String(this.best);
      },

      build() {
        this.canvas = $('#nadrazi-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.best = Math.max(0, Number(store.get(SAVE_KEY, '0')) || 0);
        $$('[data-nadrazi]').forEach(button => {
          button.addEventListener('click', () => this.setSwitch(Number(button.dataset.nadrazi)));
        });
        $('#nadrazi-again').addEventListener('click', () => this.reset());
        this.boundKeyDown = event => {
          if (!this.running) return;
          if (event.repeat) return;
          const key = event.key;
          if (key === 'a' || key === 'A' || key === 'ArrowLeft') { event.preventDefault(); this.setSwitch(1); }
          else if (key === 'd' || key === 'D' || key === 'ArrowRight') { event.preventDefault(); this.setSwitch(2); }
          else if (key === ' ' || key === 'Spacebar') { event.preventDefault(); this.toggleSwitch(); }
        };
        this.boundKeyUp = () => {};
        window.addEventListener('keydown', this.boundKeyDown);
        this.built = true;
        this.updateHud();
      },

      start() {
        if (!this.built) this.build();
        this.running = true;
        if (!this.trains.length && !this.over && this.score === 0 && this.misses === 0) this.reset();
        if (!this.raf) {
          this.lastTs = 0;
          this.raf = requestAnimationFrame(ts => this.loop(ts));
        }
      },

      stop() {
        this.running = false;
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = null;
      },

      speed() {
        return 150 + Math.min(120, this.score * 4);
      },

      interval() {
        return Math.max(0.95, 1.75 - this.score * 0.03);
      },

      spawn() {
        const want = Math.random() < 0.5 ? 1 : 2;
        this.trains.push({ x: -80, want, routed: null, passed: false });
      },

      loop(ts) {
        if (!this.running) return;
        const dt = this.lastTs ? Math.min((ts - this.lastTs) / 1000, 0.05) : 0.016;
        this.lastTs = ts;
        this.update(dt);
        this.draw();
        this.raf = requestAnimationFrame(next => this.loop(next));
      },

      update(dt) {
        if (!this.over) {
          this.spawnTimer -= dt;
          if (this.spawnTimer <= 0) {
            this.spawn();
            this.spawnTimer = this.interval();
          }
        }
        const v = this.speed();
        this.distance += v * dt;
        if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);

        for (const train of this.trains) {
          train.x += v * dt;
          if (!train.passed && train.x >= SPLIT_X) {
            train.passed = true;
            train.routed = this.switchTo;
          }
          if (train.x >= END_X && !train.done) {
            train.done = true;
            if (this.over) continue;
            if (train.routed === train.want) {
              this.score += 1;
              if (this.score > this.best) {
                this.best = this.score;
                store.set(SAVE_KEY, String(this.best));
              }
              this.pops.push({ x: END_X, y: PLATFORMS[train.want - 1].y, text: '+1', life: 0.9, color: '#2fd4b5' });
              this.flash = { color: 'rgba(47, 212, 181, .18)', life: 0.25 };
              this.updateHud();
            } else {
              this.misses += 1;
              this.shake = 10;
              this.flash = { color: 'rgba(255, 107, 107, .26)', life: 0.4 };
              this.pops.push({ x: END_X, y: PLATFORMS[train.want - 1].y || MAIN_Y, text: '✗', life: 0.9, color: '#ff6b6b' });
              this.updateHud();
              if (this.misses >= 3) this.gameOver();
            }
          }
        }
        this.trains = this.trains.filter(train => train.x < W + 120 && !(train.done && train.x > W + 60));
        for (const pop of this.pops) { pop.life -= dt; pop.y -= dt * 36; }
        this.pops = this.pops.filter(p => p.life > 0);
        if (this.flash) {
          this.flash.life -= dt;
          if (this.flash.life <= 0) this.flash = null;
        }
      },

      gameOver() {
        this.over = true;
        $('#nadrazi-overlay-title').textContent = 'Konec hry';
        $('#nadrazi-overlay-text').textContent = `Skóre: ${this.score} · Nejlepší: ${this.best}`;
        $('#nadrazi-overlay').hidden = false;
      },

      trainY(train) {
        if (train.x <= SPLIT_X) return MAIN_Y;
        const t = Math.min(1, (train.x - SPLIT_X) / 180);
        const target = train.routed === 1 ? TOP_Y : BOT_Y;
        return MAIN_Y + (target - MAIN_Y) * t;
      },

      draw() {
        const ctx = this.ctx;
        if (!ctx) return;
        ctx.save();
        if (this.shake > 0) {
          ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
        }
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0b1019');
        bg.addColorStop(1, '#0f1624');
        ctx.fillStyle = bg;
        ctx.fillRect(-20, -20, W + 40, H + 40);

        /* hvězdy na obloze */
        ctx.fillStyle = 'rgba(200, 210, 255, .25)';
        for (let i = 0; i < 40; i++) {
          const sx = (i * 137 + 41) % W;
          const sy = (i * 59 + 17) % 70;
          ctx.fillRect(sx, sy, 2, 2);
        }

        /* koleje */
        const rail = (pts, active) => {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 12;
          ctx.strokeStyle = active ? 'rgba(47, 212, 181, .22)' : 'rgba(90, 104, 132, .16)';
          ctx.beginPath();
          pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
          ctx.stroke();
          ctx.lineWidth = 3;
          ctx.strokeStyle = active ? '#7f9bff' : '#46536e';
          ctx.beginPath();
          pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
          ctx.stroke();
          /* pražce */
          ctx.lineWidth = 2;
          ctx.strokeStyle = active ? 'rgba(140, 160, 255, .45)' : 'rgba(70, 83, 110, .6)';
          for (let i = 0; i < pts.length - 1; i++) {
            const [x1, y1] = pts[i];
            const [x2, y2] = pts[i + 1];
            const len = Math.hypot(x2 - x1, y2 - y1);
            const steps = Math.floor(len / 26);
            for (let s = 1; s < steps; s++) {
              const t = s / steps;
              const x = x1 + (x2 - x1) * t;
              const y = y1 + (y2 - y1) * t;
              ctx.beginPath();
              ctx.moveTo(x - 6, y - 7);
              ctx.lineTo(x + 6, y + 7);
              ctx.stroke();
            }
          }
          ctx.restore();
        };

        const topActive = this.switchTo === 1;
        rail([[0, MAIN_Y], [SPLIT_X, MAIN_Y]], true);
        rail([[SPLIT_X, MAIN_Y], [SPLIT_X + 180, TOP_Y], [W + 40, TOP_Y]], topActive);
        rail([[SPLIT_X, MAIN_Y], [SPLIT_X + 180, BOT_Y], [W + 40, BOT_Y]], !topActive);

        /* nástupiště */
        PLATFORMS.forEach(p => {
          const active = this.switchTo === p.id;
          ctx.save();
          roundRect(ctx, 622, p.y - 46, W - 622 - 12, 92, 12);
          ctx.fillStyle = active ? 'rgba(109, 74, 255, .16)' : 'rgba(20, 26, 40, .75)';
          ctx.fill();
          ctx.lineWidth = active ? 3 : 1.5;
          ctx.strokeStyle = active ? 'rgba(160, 138, 255, .9)' : 'rgba(46, 56, 78, .9)';
          ctx.stroke();
          const bx = 662;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(bx, p.y, 27, 0, Math.PI * 2);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = active ? 18 : 8;
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#0b0e14';
          ctx.font = '800 32px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.short, bx, p.y + 2);
          ctx.fillStyle = '#e8ecf4';
          ctx.font = '800 28px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('Nást. ' + p.id, 700, p.y - 15);
          ctx.fillStyle = '#b6c0d4';
          ctx.font = '600 21px system-ui, sans-serif';
          ctx.fillText('směr ' + p.name, 700, p.y + 16);
          ctx.restore();
        });

        /* výhybka */
        ctx.save();
        ctx.translate(SPLIT_X, MAIN_Y);
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fillStyle = '#161b27';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#8a6dff';
        ctx.shadowColor = '#6d4aff';
        ctx.shadowBlur = 14;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#c7b8ff';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const ang = this.switchTo === 1 ? -0.75 : 0.75;
        ctx.lineTo(Math.cos(ang) * 34, Math.sin(ang) * 34);
        ctx.stroke();
        ctx.restore();

        /* vlaky */
        for (const train of this.trains) {
          const ty = this.trainY(train);
          const p = PLATFORMS[train.want - 1];
          ctx.save();
          ctx.translate(train.x, ty);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 18;
          roundRect(ctx, -48, -22, 96, 44, 11);
          ctx.fillStyle = 'rgba(17, 22, 34, .96)';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = p.color;
          ctx.stroke();
          ctx.shadowBlur = 0;
          /* okna */
          ctx.fillStyle = 'rgba(160, 180, 230, .35)';
          for (let i = 0; i < 3; i++) {
            roundRect(ctx, -38 + i * 16, -13, 11, 10, 3);
            ctx.fill();
          }
          roundRect(ctx, 16, -13, 10, 26, 3);
          ctx.fillStyle = 'rgba(255, 255, 255, .12)';
          ctx.fill();
          /* číslo nástupiště */
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(34, 0, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0b0e14';
          ctx.font = '800 24px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.short, 34, 1);
          ctx.restore();
        }

        /* nápověda výhybky vlevo dole */
        ctx.save();
        ctx.fillStyle = 'rgba(190, 200, 220, .9)';
        ctx.font = '700 24px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(`Výhybka: nást. ${this.switchTo}`, 18, H - 20);
        ctx.restore();

        /* texty +1 / ✗ */
        for (const pop of this.pops) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, pop.life));
          ctx.fillStyle = pop.color;
          ctx.font = '800 26px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(pop.text, pop.x, pop.y);
          ctx.restore();
        }

        if (this.flash) {
          ctx.fillStyle = this.flash.color;
          ctx.fillRect(0, 0, W, H);
        }

        /* jemné čáry mizící */
        ctx.restore();
      }
    };
    return mod;
  })();

  /* ============================================================
     3) BALON NAD VLTOVOU — drž a stoupej, sbírej lucerny
     ============================================================ */
  const balon = (function () {
    const W = 480, H = 640;
    const BX = 112;
    const TOP_LIMIT = 64;
    const BOTTOM_LIMIT = 560;
    const SAVE_KEY = 'uw.balonBest';

    const mod = {
      built: false,
      running: false,
      raf: null,
      lastTs: 0,
      canvas: null,
      ctx: null,
      y: 220,
      vy: 0,
      grace: 0,
      score: 0,
      best: 0,
      over: false,
      started: false,
      holding: false,
      objects: [],
      spawnTimer: 0,
      scroll: 0,
      time: 0,
      stars: [],
      boundDown: null,
      boundUp: null,

      reset() {
        this.y = 220;
        this.vy = 0;
        this.grace = 1.2;
        this.score = 0;
        this.over = false;
        this.started = true;
        this.holding = false;
        this.objects = [];
        this.spawnTimer = 1.7;
        this.scroll = 0;
        this.time = 0;
        $('#balon-overlay').hidden = true;
        this.updateHud();
        this.draw();
      },

      updateHud() {
        $('#balon-score').textContent = String(this.score);
        $('#balon-best').textContent = String(this.best);
      },

      build() {
        this.canvas = $('#balon-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.best = Math.max(0, Number(store.get(SAVE_KEY, '0')) || 0);
        for (let i = 0; i < 46; i++) {
          this.stars.push({
            x: Math.random() * W,
            y: Math.random() * (H - 120),
            r: 0.6 + Math.random() * 1.6,
            p: Math.random() * Math.PI * 2
          });
        }
        const press = event => {
          if (event && event.cancelable) event.preventDefault();
          this.holding = true;
        };
        const release = () => { this.holding = false; };
        this.canvas.addEventListener('pointerdown', press);
        window.addEventListener('pointerup', release);
        this.canvas.addEventListener('pointercancel', release);
        const burn = $('#balon-burn');
        burn.addEventListener('pointerdown', press);
        burn.addEventListener('pointerup', release);
        burn.addEventListener('pointerleave', release);
        burn.addEventListener('pointercancel', release);
        burn.addEventListener('contextmenu', event => event.preventDefault());
        $('#balon-again').addEventListener('click', () => this.reset());
        this.boundDown = event => {
          if (!this.running || this.over) return;
          if (event.key === ' ' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
            event.preventDefault();
            this.holding = true;
          }
        };
        this.boundUp = event => {
          if (event.key === ' ' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
            this.holding = false;
          }
        };
        window.addEventListener('keydown', this.boundDown);
        window.addEventListener('keyup', this.boundUp);
        window.addEventListener('blur', () => { this.holding = false; });
        this.built = true;
        this.updateHud();
      },

      start() {
        if (!this.built) this.build();
        this.running = true;
        if (!this.started) this.reset();
        if (!this.raf) {
          this.lastTs = 0;
          this.raf = requestAnimationFrame(ts => this.loop(ts));
        }
      },

      stop() {
        this.running = false;
        this.holding = false;
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = null;
      },

      loop(ts) {
        if (!this.running) return;
        const dt = this.lastTs ? Math.min((ts - this.lastTs) / 1000, 0.05) : 0.016;
        this.lastTs = ts;
        this.update(dt);
        this.draw();
        this.raf = requestAnimationFrame(next => this.loop(next));
      },

      speed() {
        return 160 + Math.min(170, this.score * 0.55);
      },

      spawn() {
        const roll = Math.random();
        const y = 110 + Math.random() * (H - 220);
        if (roll < 0.46) {
          this.objects.push({ type: 'lantern', x: W + 30, y, phase: Math.random() * 6, r: 19, alive: true });
        } else if (roll < 0.74) {
          this.objects.push({ type: 'bird', x: W + 40, y, phase: Math.random() * 6, r: 17, alive: true, baseY: y });
        } else {
          this.objects.push({ type: 'drone', x: W + 40, y, phase: Math.random() * 6, r: 20, alive: true, baseY: y });
        }
      },

      update(dt) {
        this.time += dt;
        if (this.over) return;
        const v = this.speed();
        this.scroll += v * dt;

        /* fyzika balónu (krátký náběh na začátku) */
        if (this.grace > 0) {
          this.grace -= dt;
          this.vy = 0;
        } else {
          this.vy += (this.holding ? -1150 : 360) * dt;
          this.vy = Math.max(-240, Math.min(220, this.vy));
          this.y += this.vy * dt;
          if (this.y < TOP_LIMIT) { this.y = TOP_LIMIT; this.vy = Math.max(0, this.vy); }
          if (this.y > BOTTOM_LIMIT) { this.y = BOTTOM_LIMIT; this.gameOver('Spadl jsi na střechy!'); return; }
        }

        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawn();
          this.spawnTimer = Math.max(0.5, 0.95 - this.score * 0.002) + Math.random() * 0.3;
        }

        for (const obj of this.objects) {
          obj.x -= v * dt;
          if (obj.type === 'bird') {
            obj.y = obj.baseY + Math.sin(this.time * 3 + obj.phase) * 26;
          } else if (obj.type === 'drone') {
            obj.y = obj.baseY + Math.sin(this.time * 1.4 + obj.phase) * 44;
          } else {
            obj.y += Math.sin(this.time * 2 + obj.phase) * 12 * dt;
          }
          const dx = obj.x - BX;
          const dy = obj.y - (this.y + 8);
          const hitDist = obj.r + 24;
          if (dx * dx + dy * dy < hitDist * hitDist) {
            if (obj.type === 'lantern') {
              obj.alive = false;
              this.score += 10;
              if (this.score > this.best) {
                this.best = this.score;
                store.set(SAVE_KEY, String(this.best));
              }
              this.updateHud();
            } else {
              this.gameOver(obj.type === 'bird' ? 'Narazil jsi do ptáka!' : 'Srazil tě dron!');
              return;
            }
          }
        }
        this.objects = this.objects.filter(obj => obj.alive && obj.x > -60);
      },

      gameOver(reason) {
        if (this.over) return;
        this.over = true;
        this.holding = false;
        $('#balon-overlay-title').textContent = 'Konec letu';
        $('#balon-overlay-text').textContent = `${reason} Skóre: ${this.score} · Nejlepší: ${this.best}`;
        $('#balon-overlay').hidden = false;
      },

      draw() {
        const ctx = this.ctx;
        if (!ctx) return;

        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#080b14');
        sky.addColorStop(0.6, '#121a33');
        sky.addColorStop(1, '#1a1638');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        /* hvězdy */
        for (const s of this.stars) {
          const tw = 0.35 + 0.35 * Math.sin(this.time * 2 + s.p);
          ctx.globalAlpha = tw;
          ctx.fillStyle = '#cfd6ff';
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        /* měsíc */
        ctx.save();
        ctx.shadowColor = '#ffe9a8';
        ctx.shadowBlur = 26;
        ctx.fillStyle = '#f6e7b4';
        ctx.beginPath();
        ctx.arc(392, 92, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        /* silueta Prahy (posouvá se pomalu) */
        const off = (this.scroll * 0.18) % 280;
        ctx.save();
        ctx.fillStyle = '#0d1224';
        for (let i = -1; i < 4; i++) {
          const baseX = i * 280 - off;
          /* Hrad */
          ctx.fillRect(baseX + 30, 470, 66, 90);
          ctx.fillRect(baseX + 52, 444, 12, 30);
          ctx.fillRect(baseX + 98, 486, 44, 74);
          ctx.beginPath();
          ctx.moveTo(baseX + 98, 486);
          ctx.lineTo(baseX + 120, 460);
          ctx.lineTo(baseX + 142, 486);
          ctx.fill();
          /* věže a domy */
          ctx.fillRect(baseX + 170, 500, 40, 60);
          ctx.fillRect(baseX + 218, 480, 28, 80);
          ctx.beginPath();
          ctx.moveTo(baseX + 218, 480);
          ctx.lineTo(baseX + 232, 456);
          ctx.lineTo(baseX + 246, 480);
          ctx.fill();
        }
        ctx.restore();

        /* řeka Vltava */
        const river = ctx.createLinearGradient(0, 560, 0, H);
        river.addColorStop(0, '#132447');
        river.addColorStop(1, '#0a1228');
        ctx.fillStyle = river;
        ctx.fillRect(0, 560, W, H - 560);
        ctx.strokeStyle = 'rgba(124, 160, 255, .22)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const yy = 584 + i * 10;
          const xx = ((i * 83 - this.scroll * 0.6) % (W + 80)) - 40;
          ctx.beginPath();
          ctx.moveTo(xx, yy);
          ctx.lineTo(xx + 46, yy);
          ctx.stroke();
        }
        /* most */
        ctx.fillStyle = '#0c1120';
        ctx.fillRect(0, 556, W, 8);
        for (let i = 0; i < 5; i++) {
          const px = ((i * 130 - (this.scroll * 0.9) % 650) + 650) % 650 - 80;
          ctx.fillRect(px, 526, 14, 34);
          ctx.fillRect(px + 56, 526, 14, 34);
          ctx.beginPath();
          ctx.arc(px + 35, 548, 19, Math.PI, 0);
          ctx.fill();
        }

        /* lucerny a překážky */
        for (const obj of this.objects) {
          ctx.save();
          if (obj.type === 'lantern') {
            ctx.translate(obj.x, obj.y);
            ctx.rotate(Math.sin(this.time * 2 + obj.phase) * 0.12);
            ctx.shadowColor = '#ffd166';
            ctx.shadowBlur = 22;
            roundRect(ctx, -11, -14, 22, 28, 6);
            ctx.fillStyle = '#ffb84d';
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#fff3c4';
            roundRect(ctx, -6, -9, 12, 18, 4);
            ctx.fill();
            ctx.fillStyle = '#6b4a12';
            ctx.fillRect(-12, -17, 24, 4);
            ctx.fillRect(-12, 13, 24, 4);
          } else if (obj.type === 'bird') {
            ctx.translate(obj.x, obj.y);
            const flap = Math.sin(this.time * 12 + obj.phase) * 10;
            ctx.strokeStyle = '#ff8a8a';
            ctx.shadowColor = '#ff6b6b';
            ctx.shadowBlur = 10;
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-20, -flap);
            ctx.quadraticCurveTo(-10, -4, 0, 2);
            ctx.quadraticCurveTo(10, -4, 20, -flap);
            ctx.stroke();
            ctx.fillStyle = '#ffb3b3';
            ctx.beginPath();
            ctx.arc(0, 3, 5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.translate(obj.x, obj.y);
            ctx.shadowColor = '#ff6b6b';
            ctx.shadowBlur = 12;
            ctx.strokeStyle = '#9aa5b8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-17, -8); ctx.lineTo(17, 8);
            ctx.moveTo(17, -8); ctx.lineTo(-17, 8);
            ctx.stroke();
            ctx.fillStyle = '#1d2433';
            roundRect(ctx, -11, -8, 22, 16, 5);
            ctx.fill();
            ctx.strokeStyle = '#5b6780';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = Math.sin(this.time * 14) > 0 ? '#ff6b6b' : '#5a2222';
            ctx.beginPath();
            ctx.arc(0, 0, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        /* balón */
        ctx.save();
        ctx.translate(BX, this.y + 8);
        if (this.holding) {
          ctx.fillStyle = 'rgba(255, 184, 77, .85)';
          ctx.shadowColor = '#ffb84d';
          ctx.shadowBlur = 24;
          ctx.beginPath();
          ctx.moveTo(-8, 34);
          ctx.quadraticCurveTo(0, 58 + Math.random() * 8, 8, 34);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.shadowColor = '#8a6dff';
        ctx.shadowBlur = 22;
        const grad = ctx.createLinearGradient(-34, -44, 34, 34);
        grad.addColorStop(0, '#8a6dff');
        grad.addColorStop(0.5, '#6d4aff');
        grad.addColorStop(1, '#2fd4b5');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.bezierCurveTo(38, -48, 44, -6, 22, 18);
        ctx.lineTo(12, 32);
        ctx.lineTo(-12, 32);
        ctx.lineTo(-22, 18);
        ctx.bezierCurveTo(-44, -6, -38, -48, 0, -48);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255, 255, 255, .35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.quadraticCurveTo(-18, -10, -12, 32);
        ctx.moveTo(0, -48);
        ctx.quadraticCurveTo(18, -10, 12, 32);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(232, 236, 244, .55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12, 32); ctx.lineTo(-9, 44);
        ctx.moveTo(12, 32); ctx.lineTo(9, 44);
        ctx.stroke();
        roundRect(ctx, -12, 44, 24, 16, 4);
        ctx.fillStyle = '#c99a5b';
        ctx.fill();
        ctx.strokeStyle = '#7a5a2b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        /* náběh */
        if (this.grace > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(232, 236, 244, .92)';
          ctx.font = '700 24px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('Připrav se…', W / 2, 76);
          ctx.restore();
        }

        /* jemný gradient nahoře */
        ctx.fillStyle = 'rgba(8, 11, 20, .25)';
        ctx.fillRect(0, 0, W, 40);
      }
    };
    return mod;
  })();

  /* ============================================================
     4) PAMĚŤ — sleduj a opakuj rostoucí pořadí světel
     ============================================================ */
  const pamet = (function () {
    const SAVE_KEY = 'uw.pametBest';
    const SOUND_KEY = 'uw.pametZvuk';
    const FREQ = [329.63, 415.3, 493.88, 659.25];
    const COLORS = ['#2fd4b5', '#6d4aff', '#ffb84d', '#ff5d7a'];

    const mod = {
      built: false,
      running: false,
      sequence: [],
      inputIndex: 0,
      round: 0,
      phase: 'idle',
      best: 0,
      soundOn: true,
      timers: [],
      audio: null,

      updateHud() {
        $('#pamet-round').textContent = String(this.round);
        $('#pamet-best').textContent = String(this.best);
        $('#pamet-sound').textContent = 'Zvuk: ' + (this.soundOn ? 'zap' : 'vyp');
      },

      setStatus(text) {
        $('#pamet-status').textContent = text;
      },

      clearTimers() {
        this.timers.forEach(id => clearTimeout(id));
        this.timers = [];
      },

      later(fn, ms) {
        const id = setTimeout(() => {
          this.timers = this.timers.filter(t => t !== id);
          if (this.running) fn();
        }, ms);
        this.timers.push(id);
      },

      tone(index, duration = 0.24) {
        if (!this.soundOn) return;
        try {
          if (!this.audio) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            this.audio = new Ctx();
          }
          if (this.audio.state === 'suspended') this.audio.resume();
          const now = this.audio.currentTime;
          const osc = this.audio.createOscillator();
          const gain = this.audio.createGain();
          osc.type = 'sine';
          osc.frequency.value = FREQ[index] || 440;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.16, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
          osc.connect(gain);
          gain.connect(this.audio.destination);
          osc.start(now);
          osc.stop(now + duration + 0.02);
        } catch (_) { /* zvuk není povinný */ }
      },

      flashPad(index, className, ms) {
        const pad = $(`.pamet-pad[data-pad="${index}"]`);
        if (!pad) return;
        pad.classList.add(className);
        this.later(() => pad.classList.remove(className), ms);
      },

      playSequence() {
        this.phase = 'showing';
        this.inputIndex = 0;
        this.setStatus(`Sleduj světla (kolo ${this.round})…`);
        this.sequence.forEach((padIndex, i) => {
          this.later(() => {
            this.flashPad(padIndex, 'is-lit', 320);
            this.tone(padIndex, 0.3);
          }, i * 560 + 250);
        });
        this.later(() => {
          this.phase = 'input';
          this.setStatus(`Opakuj pořadí (${this.sequence.length} světel)`);
        }, this.sequence.length * 560 + 420);
      },

      startGame() {
        this.clearTimers();
        this.sequence = [];
        this.inputIndex = 0;
        this.round = 1;
        this.phase = 'showing';
        this.sequence.push(Math.floor(Math.random() * 4));
        this.updateHud();
        $$('.pamet-pad').forEach(pad => pad.classList.remove('is-lit', 'is-wrong'));
        this.playSequence();
      },

      pressPad(index) {
        if (this.phase !== 'input') return;
        this.flashPad(index, 'is-lit', 220);
        this.tone(index, 0.2);
        if (index === this.sequence[this.inputIndex]) {
          this.inputIndex += 1;
          if (this.inputIndex >= this.sequence.length) {
            this.phase = 'wait';
            const done = this.round;
            this.setStatus(`Správně! Kolo ${done} hotové.`);
            if (done > this.best) {
              this.best = done;
              store.set(SAVE_KEY, String(this.best));
            }
            this.updateHud();
            this.later(() => {
              if (!this.running) return;
              this.round += 1;
              this.sequence.push(Math.floor(Math.random() * 4));
              this.updateHud();
              this.playSequence();
            }, 900);
          }
        } else {
          this.phase = 'over';
          this.flashPad(index, 'is-wrong', 450);
          this.setStatus('Špatné pole. Konec hry.');
          const reached = Math.max(0, this.round - 1);
          if (this.best < reached) {
            this.best = reached;
            store.set(SAVE_KEY, String(this.best));
          }
          this.updateHud();
          $('#pamet-overlay-title').textContent = 'Konec hry';
          $('#pamet-overlay-text').textContent = `Konec v kole ${this.round} · Nejlepší výsledek: ${this.best}`;
          $('#pamet-overlay').hidden = false;
        }
      },

      build() {
        this.best = Math.max(0, Number(store.get(SAVE_KEY, '0')) || 0);
        this.soundOn = store.get(SOUND_KEY, '1') !== '0';
        $$('.pamet-pad').forEach(pad => {
          pad.addEventListener('click', () => this.pressPad(Number(pad.dataset.pad)));
        });
        $('#pamet-start').addEventListener('click', () => this.startGame());
        $('#pamet-again').addEventListener('click', () => {
          $('#pamet-overlay').hidden = true;
          this.startGame();
        });
        $('#pamet-sound').addEventListener('click', () => {
          this.soundOn = !this.soundOn;
          store.set(SOUND_KEY, this.soundOn ? '1' : '0');
          this.updateHud();
        });
        this.boundKey = event => {
          if (!this.running) return;
          if (event.key >= '1' && event.key <= '4') {
            event.preventDefault();
            this.pressPad(Number(event.key) - 1);
          }
        };
        window.addEventListener('keydown', this.boundKey);
        COLORS.forEach((color, i) => {
          const pad = $(`.pamet-pad[data-pad="${i}"]`);
          if (pad) pad.style.setProperty('--pad-color', color);
        });
        this.built = true;
        this.updateHud();
      },

      start() {
        if (!this.built) this.build();
        this.running = true;
      },

      stop() {
        this.running = false;
        this.clearTimers();
        $$('.pamet-pad').forEach(pad => pad.classList.remove('is-lit', 'is-wrong'));
        if (this.phase === 'showing' || this.phase === 'input' || this.phase === 'wait') {
          this.phase = 'idle';
          this.setStatus('Hra je pozastavená. Stiskněte Start.');
        }
      }
    };
    return mod;
  })();

  /* ============================================================
     5) SLOVOSBĚR — skládej česká slova ze sedmi písmen
     ============================================================ */
  const slovosber = (function () {
    const SAVE_KEY = 'uw.slovosberBest';
    const TOTAL_TIME = 90;
    const ALPHABET = 'aaaaaaaeeeeeiiiiiooooouuuuyybbbccčdddďfffghjjkklllmmnnňpprrřssšttťvzzž';
    const WORDS = ('dům les had lev med sůl sýr čaj rak dub sup sen den noc nos oko koš bůh věk rok čas cíl ' +
      'pán pan syn pes myš vlk vůl krk zub jaro léto zima voda kolo ruka noha ucho most mrak krev klíč ' +
      'sníh déšť bota víno maso vlna moře pole hora hory řeka věž hrad stůl pero mapa cesta vlak auto loď ' +
      'pták ryba ovce koza kůň husa žába dort káva pivo rýže cukr pepř olej ocet led oheň dým žito ' +
      'bylina louka lesík skála kámen potok zámek město ulice okno dveře židle lampa kniha papír škola ' +
      'tužka liška zajíc kráva prase kočka brouk včela motýl jablko hruška jahoda malina mrkev cibule ' +
      'česnek mléko chléb rohlík koláč guláš mouka polévka knedlík rytíř král meč štít brána ostrov ' +
      'plachta kotva rybář písek jeskyně strom list květ tráva houba borůvka slunce hvězda měsíc obloha ' +
      'duha vítr bouře mlha mráz plamen jiskra popel uhlí studna chalupa kytara ' +
      'jít jet spát hrát číst psát stát říct umět znát moci žít růst běžet sedět ležet dělat chtít muset ' +
      'vařit tančit zpívat malovat kreslit svítit pršet hřmít mrznout kvést ' +
      'oběd večeře svačina kuchyně talíř hrnek lžíce nůž pánev hrnec batoh bunda čepice šála boty ponožky ' +
      'kalhoty košile svetr šaty sukně pásek hodinky prsten klobouk deštník motorka autobus člun raketa ' +
      'družice planeta vesmír galaxie kometa země blesk hrom teplo ráno poledne večer hodina minuta ' +
      'sekunda týden století svátek Vánoce dárek oslava hudba píseň buben flétna housle klavír trubka ' +
      'zpěv tanec divadlo kino film časopis noviny pohádka příběh báseň slovo věta písmeno otázka ' +
      'odpověď učitel žák student tabule sešit guma úkol zkouška známka kamarád přítel soused rodina ' +
      'máma táta maminka tatínek bratr sestra babička dědeček dcera dítě kluk holka muž žena člověk lidi ' +
      'vesnice náměstí park zahrada byt pokoj ložnice stěna podlaha strop střecha komín schody výtah plot ' +
      'jezero kopec keř květina kořen větev švestka třešeň meruňka broskev hrozno banán citron okurka ' +
      'rajče paprika salát zelí hrášek fazole čočka houska buchta bonbon sušenka džem máslo jogurt ' +
      'smetana vejce omáčka kuře řízek párek klobása šunka slanina džus sirup skříň postel polštář deka ' +
      'zrcadlo svíčka záclona koberec váza obraz hodiny telefon počítač kamera rádio dopis balík krabice ' +
      'taška kompas baterka zápalky nůžky kladivo hřebík prkno cihla beton hlína bahno prach dřevo kov ' +
      'sklo plast provaz nit jehla látka bavlna hedvábí kůže peří roh kost srdce plíce žaludek játra ' +
      'ledvina mozek ústa jazyk rameno loket prst nehet koleno kotník pata záda břicho hlava vlasy čelo ' +
      'obočí řasa tvář brada').split(/\s+/);
    const DICT = new Set(WORDS);

    const mod = {
      built: false,
      running: false,
      timer: null,
      letters: [],
      used: [],
      word: [],
      found: [],
      score: 0,
      timeLeft: TOTAL_TIME,
      lastTick: 0,
      phase: 'idle',
      best: 0,
      msgTimer: null,

      canBuild(word, counts) {
        const need = {};
        for (const ch of word) need[ch] = (need[ch] || 0) + 1;
        for (const ch in need) {
          if ((counts[ch] || 0) < need[ch]) return false;
        }
        return true;
      },

      generateLetters() {
        for (let attempt = 0; attempt < 3000; attempt++) {
          const pool = [];
          for (let i = 0; i < 7; i++) {
            pool.push(ALPHABET[Math.floor(Math.random() * ALPHABET.length)]);
          }
          const counts = {};
          for (const ch of pool) counts[ch] = (counts[ch] || 0) + 1;
          const matches = WORDS.filter(w => w.length >= 3 && this.canBuild(w, counts));
          if (matches.length >= 5) {
            return { letters: pool.sort(() => Math.random() - 0.5), matches: matches.length };
          }
        }
        return { letters: ['l', 'd', 'e', 'v', 'k', 'a', 'r'].sort(() => Math.random() - 0.5), matches: 7 };
      },

      words: WORDS,

      updateHud() {
        $('#slovosber-score').textContent = String(this.score);
        $('#slovosber-time').textContent = formatTime(this.timeLeft);
        $('#slovosber-best').textContent = String(this.best);
      },

      showMsg(text, kind) {
        const msg = $('#slovosber-msg');
        msg.textContent = text;
        msg.className = 'sb-msg' + (kind ? ' ' + kind : '');
        if (this.msgTimer) clearTimeout(this.msgTimer);
        this.msgTimer = setTimeout(() => {
          if (msg.textContent === text) { msg.textContent = ''; msg.className = 'sb-msg'; }
        }, 2600);
      },

      renderLetters() {
        const wrap = $('#slovosber-letters');
        wrap.innerHTML = '';
        this.letters.forEach((ch, i) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'sb-letter' + (this.used.includes(i) ? ' is-used' : '');
          button.textContent = ch;
          button.disabled = this.used.includes(i) || this.phase !== 'play';
          button.setAttribute('aria-label', `Písmeno ${ch}`);
          button.addEventListener('click', () => this.pick(i));
          wrap.appendChild(button);
        });
      },

      renderWord() {
        const wrap = $('#slovosber-word');
        wrap.innerHTML = '';
        if (!this.word.length) {
          const span = document.createElement('span');
          span.className = 'sb-empty';
          span.textContent = 'Klikejte na písmena a skládejte slovo';
          wrap.appendChild(span);
          return;
        }
        this.word.forEach((entry, pos) => {
          const span = document.createElement('span');
          span.className = 'sb-char';
          span.textContent = entry.ch;
          if (pos === this.word.length - 1) span.classList.add('is-last');
          wrap.appendChild(span);
        });
      },

      renderFound() {
        const wrap = $('#slovosber-found');
        wrap.innerHTML = '';
        if (!this.found.length) return;
        this.found.slice().reverse().forEach(item => {
          const span = document.createElement('span');
          span.className = 'sb-found-word';
          span.textContent = `${item.w} +${item.p}`;
          wrap.appendChild(span);
        });
      },

      pick(index) {
        if (this.phase !== 'play' || this.used.includes(index)) return;
        this.used.push(index);
        this.word.push({ ch: this.letters[index], index });
        this.renderLetters();
        this.renderWord();
      },

      backspace() {
        if (this.phase !== 'play' || !this.word.length) return;
        const entry = this.word.pop();
        this.used = this.used.filter(i => i !== entry.index);
        this.renderLetters();
        this.renderWord();
      },

      clearWord() {
        if (this.phase !== 'play') return;
        this.word = [];
        this.used = [];
        this.renderLetters();
        this.renderWord();
      },

      submit() {
        if (this.phase !== 'play') return;
        const word = this.word.map(e => e.ch).join('');
        if (word.length < 3) {
          this.showMsg('Slovo musí mít aspoň 3 písmena.', 'is-bad');
          return;
        }
        if (this.found.some(f => f.w === word)) {
          this.showMsg(`Slovo „${word}“ už máš.`, 'is-bad');
          return;
        }
        if (!DICT.has(word)) {
          this.showMsg(`Slovo „${word}“ v seznamu není. Zkus jiné.`, 'is-bad');
          return;
        }
        const points = word.length * word.length;
        this.score += points;
        this.found.push({ w: word, p: points });
        if (this.score > this.best) {
          this.best = this.score;
          store.set(SAVE_KEY, String(this.best));
        }
        this.word = [];
        this.used = [];
        this.showMsg(`+${points} bodů za „${word}“`, 'is-good');
        this.updateHud();
        this.renderLetters();
        this.renderWord();
        this.renderFound();
      },

      startGame() {
        this.phase = 'play';
        this.letters = this.generateLetters().letters;
        this.used = [];
        this.word = [];
        this.found = [];
        this.score = 0;
        this.timeLeft = TOTAL_TIME;
        this.lastTick = performance.now();
        $('#slovosber-overlay').hidden = true;
        $('#slovosber-msg').textContent = '';
        $('#slovosber-msg').className = 'sb-msg';
        this.updateHud();
        this.renderLetters();
        this.renderWord();
        this.renderFound();
        if (this.timer) clearInterval(this.timer);
        this.timer = setInterval(() => this.tick(), 200);
      },

      tick() {
        if (this.phase !== 'play') return;
        const now = performance.now();
        const dt = (now - this.lastTick) / 1000;
        this.lastTick = now;
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        $('#slovosber-time').textContent = formatTime(Math.ceil(this.timeLeft));
        if (this.timeLeft <= 0) this.finish('Čas vypršel!');
      },

      finish(titleText) {
        if (this.phase === 'over') return;
        this.phase = 'over';
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        this.renderLetters();
        if (this.score > this.best) {
          this.best = this.score;
          store.set(SAVE_KEY, String(this.best));
        }
        this.updateHud();
        const words = this.found.map(f => f.w).join(', ');
        $('#slovosber-overlay-title').textContent = titleText;
        $('#slovosber-overlay-text').textContent = `Skóre: ${this.score} · Slov: ${this.found.length} · Nejlepší: ${this.best}`;
        const list = $('#slovosber-overlay-words');
        if (list) list.textContent = words ? 'Nalezená slova: ' + words : 'Žádná slova. Zkus to znovu!';
        $('#slovosber-overlay').hidden = false;
      },

      build() {
        this.best = Math.max(0, Number(store.get(SAVE_KEY, '0')) || 0);
        $('#slovosber-submit').addEventListener('click', () => this.submit());
        $('#slovosber-clear').addEventListener('click', () => this.clearWord());
        $('#slovosber-quit').addEventListener('click', () => this.finish('Vzdal jsi to'));
        $('#slovosber-again').addEventListener('click', () => this.startGame());
        this.boundKey = event => {
          if (!this.running || this.phase !== 'play') return;
          if (event.key === 'Enter') { event.preventDefault(); this.submit(); }
          else if (event.key === 'Backspace') { event.preventDefault(); this.backspace(); }
        };
        window.addEventListener('keydown', this.boundKey);
        this.built = true;
        this.updateHud();
        this.renderWord();
      },

      start() {
        if (!this.built) this.build();
        this.running = true;
        if (this.phase === 'idle') this.startGame();
        else if (this.phase === 'play') {
          this.lastTick = performance.now();
          if (!this.timer) this.timer = setInterval(() => this.tick(), 200);
        }
      },

      stop() {
        this.running = false;
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
      }
    };
    return mod;
  })();

  /* ============================================================
     6) SEJF — uhodni čtyřbarevný kód na omezený počet pokusů
     ============================================================ */
  const trezor = (function () {
    const SAVE_KEY = 'uw.trezorBest';
    const MAX_TRIES = 8;
    const COLORS = [
      { name: 'Rubín', color: '#ff5d7a', sym: '◆' },
      { name: 'Jantar', color: '#ffb84d', sym: '●' },
      { name: 'Smaragd', color: '#2fd4b5', sym: '▲' },
      { name: 'Safír', color: '#5b9dff', sym: '■' },
      { name: 'Ametyst', color: '#b085ff', sym: '★' }
    ];

    const mod = {
      built: false,
      running: false,
      timer: null,
      code: [],
      slots: [null, null, null, null],
      attempts: 0,
      history: [],
      score: 0,
      best: 0,
      elapsed: 0,
      startedAt: 0,
      phase: 'idle',

      makeCode() {
        this.code = [];
        for (let i = 0; i < 4; i++) this.code.push(Math.floor(Math.random() * COLORS.length));
      },

      updateHud() {
        $('#trezor-try').textContent = `${Math.min(MAX_TRIES, this.attempts + 1)} / ${MAX_TRIES}`;
        $('#trezor-score').textContent = String(this.score);
        $('#trezor-best').textContent = String(this.best);
      },

      renderSlots() {
        $$('.tz-slot').forEach((slot, i) => {
          const val = this.slots[i];
          slot.innerHTML = '';
          slot.style.borderColor = '';
          slot.style.background = '';
          if (val === null) {
            slot.classList.remove('is-filled');
          } else {
            slot.classList.add('is-filled');
            const c = COLORS[val];
            slot.style.borderColor = c.color;
            slot.style.background = c.color + '22';
            const span = document.createElement('span');
            span.textContent = c.sym;
            span.style.color = c.color;
            span.style.textShadow = `0 0 12px ${c.color}`;
            slot.appendChild(span);
          }
        });
      },

      renderHistory() {
        const wrap = $('#trezor-history');
        wrap.innerHTML = '';
        this.history.slice().reverse().forEach(row => {
          const line = document.createElement('div');
          line.className = 'tz-row';
          const guess = document.createElement('div');
          guess.className = 'tz-guess';
          row.guess.forEach(ci => {
            const c = COLORS[ci];
            const span = document.createElement('span');
            span.className = 'tz-mini';
            span.textContent = c.sym;
            span.style.color = c.color;
            guess.appendChild(span);
          });
          const fb = document.createElement('div');
          fb.className = 'tz-feedback';
          const dots = row.exact + row.misplaced;
          for (let i = 0; i < 4; i++) {
            const dot = document.createElement('span');
            dot.className = 'tz-dot' + (i < row.exact ? ' is-exact' : i < dots ? ' is-misplaced' : '');
            fb.appendChild(dot);
          }
          const label = document.createElement('span');
          label.className = 'tz-fb-label';
          label.textContent = `${row.exact} přesně · ${row.misplaced} jinde`;
          fb.appendChild(label);
          line.appendChild(guess);
          line.appendChild(fb);
          wrap.appendChild(line);
        });
      },

      addColor(ci) {
        if (this.phase !== 'play') return;
        const idx = this.slots.indexOf(null);
        if (idx === -1) return;
        this.slots[idx] = ci;
        this.renderSlots();
      },

      removeLast() {
        if (this.phase !== 'play') return;
        for (let i = this.slots.length - 1; i >= 0; i--) {
          if (this.slots[i] !== null) { this.slots[i] = null; break; }
        }
        this.renderSlots();
      },

      clearSlots() {
        if (this.phase !== 'play') return;
        this.slots = [null, null, null, null];
        this.renderSlots();
      },

      evaluate(guess) {
        let exact = 0;
        const codeLeft = {};
        const guessLeft = {};
        for (let i = 0; i < 4; i++) {
          if (guess[i] === this.code[i]) exact += 1;
          else {
            codeLeft[this.code[i]] = (codeLeft[this.code[i]] || 0) + 1;
            guessLeft[guess[i]] = (guessLeft[guess[i]] || 0) + 1;
          }
        }
        let misplaced = 0;
        for (const c in guessLeft) misplaced += Math.min(guessLeft[c], codeLeft[c] || 0);
        return { exact, misplaced };
      },

      submit() {
        if (this.phase !== 'play') return;
        if (this.slots.some(v => v === null)) {
          $('#trezor-hint').textContent = 'Nejdřív naplň všechna čtyři políčka.';
          return;
        }
        const guess = this.slots.slice();
        const res = this.evaluate(guess);
        this.history.push({ guess, exact: res.exact, misplaced: res.misplaced });
        this.attempts += 1;
        this.renderHistory();
        this.slots = [null, null, null, null];
        this.renderSlots();
        $('#trezor-hint').textContent = res.exact === 4 ? '' : `${res.exact} přesně, ${res.misplaced} na špatném místě.`;
        if (res.exact === 4) {
          this.win();
        } else if (this.attempts >= MAX_TRIES) {
          this.lose();
        } else {
          this.updateHud();
        }
      },

      win() {
        this.phase = 'over';
        const timeBonus = Math.max(0, 90 - Math.floor(this.elapsed));
        this.score = Math.max(10, (MAX_TRIES + 1 - this.attempts) * 100 + timeBonus);
        if (this.score > this.best) {
          this.best = this.score;
          store.set(SAVE_KEY, String(this.best));
        }
        this.updateHud();
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        $('#trezor-overlay-title').textContent = 'Sejf otevřen!';
        $('#trezor-overlay-text').textContent = `Skóre: ${this.score} · pokusů: ${this.attempts} · čas: ${formatTime(this.elapsed)}`;
        $('#trezor-overlay').hidden = false;
      },

      lose() {
        this.phase = 'over';
        this.score = 0;
        this.updateHud();
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        const codeText = this.code.map(ci => COLORS[ci].sym).join(' ');
        $('#trezor-overlay-title').textContent = 'Sejf se zamkl';
        $('#trezor-overlay-text').textContent = `Kód byl: ${codeText} · Zkus to znovu.`;
        $('#trezor-overlay').hidden = false;
      },

      newGame() {
        this.makeCode();
        this.slots = [null, null, null, null];
        this.attempts = 0;
        this.history = [];
        this.score = 0;
        this.elapsed = 0;
        this.phase = 'play';
        this.startedAt = performance.now();
        $('#trezor-overlay').hidden = true;
        $('#trezor-hint').textContent = '';
        this.updateHud();
        this.renderSlots();
        this.renderHistory();
        if (this.timer) clearInterval(this.timer);
        this.timer = setInterval(() => {
          if (this.phase !== 'play') return;
          this.elapsed = (performance.now() - this.startedAt) / 1000;
        }, 250);
      },

      build() {
        this.best = Math.max(0, Number(store.get(SAVE_KEY, '0')) || 0);
        $$('.tz-color').forEach(button => {
          const ci = Number(button.dataset.color);
          const c = COLORS[ci];
          button.style.color = c.color;
          button.style.borderColor = c.color + '66';
          button.style.background = c.color + '14';
          button.addEventListener('click', () => this.addColor(ci));
        });
        $$('.tz-slot').forEach((slot, i) => {
          slot.addEventListener('click', () => {
            if (this.phase === 'play' && this.slots[i] !== null) {
              this.slots[i] = null;
              this.renderSlots();
            }
          });
        });
        $('#trezor-clear').addEventListener('click', () => this.clearSlots());
        $('#trezor-open').addEventListener('click', () => this.submit());
        $('#trezor-new').addEventListener('click', () => this.newGame());
        $('#trezor-again').addEventListener('click', () => this.newGame());
        this.boundKey = event => {
          if (!this.running || this.phase !== 'play') return;
          if (event.key >= '1' && event.key <= '5') {
            event.preventDefault();
            this.addColor(Number(event.key) - 1);
          } else if (event.key === 'Backspace') {
            event.preventDefault();
            this.removeLast();
          } else if (event.key === 'Enter') {
            event.preventDefault();
            this.submit();
          }
        };
        window.addEventListener('keydown', this.boundKey);
        this.built = true;
        this.updateHud();
      },

      start() {
        if (!this.built) this.build();
        this.running = true;
        if (this.phase === 'idle') this.newGame();
      },

      stop() {
        this.running = false;
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
      }
    };
    return mod;
  })();

  UG.register('obvod', obvod);
  UG.register('nadrazi', nadrazi);
  UG.register('balon', balon);
  UG.register('pamet', pamet);
  UG.register('slovosber', slovosber);
  UG.register('trezor', trezor);
})();

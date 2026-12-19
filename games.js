/* ============================================================
   ultimateweb — games.js
   Tycoon, 2D tanky, Had a Piškvorky. Čistý JS + canvas.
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

  /* Čitelné formátování čísel: 1 234, 12,3 tis., 4,56 mil. */
  function fmt(value) {
    const n = Number(value) || 0;
    if (n < 1000) return String(Math.floor(n));
    const units = [
      [1e12, 'bil.'],
      [1e9, 'mld.'],
      [1e6, 'mil.'],
      [1e3, 'tis.']
    ];
    for (const [size, suffix] of units) {
      if (n >= size) {
        const scaled = n / size;
        const digits = scaled < 10 ? 2 : 1;
        return `${scaled.toFixed(digits).replace('.', ',')} ${suffix}`;
      }
    }
    return String(Math.floor(n));
  }

  function formatDuration(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  /* ============================================================
     TYCOON
     ============================================================ */
  const BIZ = [
    { icon: '🍋', name: 'Stánek s limonádou', desc: 'Malý stánek na rohu ulice.', cost: 15, income: 1 },
    { icon: '🥐', name: 'Pekárna', desc: 'Čerstvé pečivo každé ráno.', cost: 120, income: 6 },
    { icon: '☕', name: 'Kavárna', desc: 'Káva, dort a wifi zdarma.', cost: 900, income: 40 },
    { icon: '🏭', name: 'Továrna', desc: 'Vyrábí věci ve velkém.', cost: 7000, income: 260 },
    { icon: '⚡', name: 'Elektrárna', desc: 'Energie pro celé město.', cost: 55000, income: 1800 },
    { icon: '🚀', name: 'Vesmírná základna', desc: 'Největší byznys ve vesmíru.', cost: 450000, income: 12500 }
  ];

  const tycoon = {
    built: false,
    timer: null,
    lastSave: 0,
    lastTick: 0,
    state: { money: 20, total: 0, counts: BIZ.map(() => 0) },
    cards: [],

    load() {
      try {
        const raw = JSON.parse(store.get('uw.tycoon', 'null'));
        if (raw && typeof raw.money === 'number') {
          this.state = {
            money: Math.max(0, raw.money),
            total: Math.max(0, Number(raw.total) || 0),
            counts: BIZ.map((_, i) => Math.max(0, Math.floor(Number(raw.counts?.[i]) || 0)))
          };
        }
      } catch (_) { /* poškozená data → začít znovu */ }
    },

    save() {
      store.set('uw.tycoon', JSON.stringify({ ...this.state, at: Date.now() }));
    },

    income() {
      return this.state.counts.reduce((sum, count, i) => sum + count * BIZ[i].income, 0);
    },

    cost(index) {
      return BIZ[index].cost * Math.pow(1.15, this.state.counts[index]);
    },

    build() {
      const list = $('#tyc-list');
      list.innerHTML = '';
      this.cards = BIZ.map((biz, index) => {
        const card = document.createElement('div');
        card.className = 'biz';

        const head = document.createElement('div');
        head.className = 'biz-head';

        const name = document.createElement('div');
        name.className = 'biz-name';
        name.textContent = `${biz.icon} ${biz.name}`;

        const owned = document.createElement('span');
        owned.className = 'biz-owned';
        owned.textContent = '0×';

        head.append(name, owned);

        const income = document.createElement('div');
        income.className = 'biz-income';
        income.textContent = `+${fmt(biz.income)} / s za kus`;

        const buy = document.createElement('button');
        buy.type = 'button';
        buy.className = 'btn btn-primary biz-buy';
        buy.addEventListener('click', () => this.buy(index));

        card.append(head, income, buy);
        list.appendChild(card);
        return { card, owned, income, buy, cost: 0 };
      });
      this.built = true;
    },

    buy(index) {
      const price = this.cost(index);
      if (this.state.money < price) return;
      this.state.money -= price;
      this.state.counts[index] += 1;
      this.save();
      this.render();
    },

    render() {
      $('#tyc-money').textContent = fmt(this.state.money);
      $('#tyc-income').textContent = `${fmt(this.income())} / s`;
      $('#tyc-total').textContent = fmt(this.state.total);

      BIZ.forEach((biz, index) => {
        const card = this.cards[index];
        if (!card) return;
        const count = this.state.counts[index];
        const price = this.cost(index);
        card.owned.textContent = `${count}×`;
        card.buy.textContent = `Koupit za ${fmt(price)}`;
        card.buy.disabled = this.state.money < price;
        card.income.textContent = `+${fmt(biz.income)} / s za kus`;
      });
    },

    tick() {
      const now = Date.now();
      const dt = this.lastTick ? Math.min((now - this.lastTick) / 1000, 2) : 0;
      this.lastTick = now;
      const gain = this.income() * dt;
      this.state.money += gain;
      this.state.total += gain;
      this.render();
      if (now - this.lastSave > 2000) {
        this.lastSave = now;
        this.save();
      }
    },

    start() {
      if (!this.built) {
        this.build();
        this.load();
      }
      this.render();
      if (!this.timer) {
        this.lastTick = Date.now();
        this.timer = setInterval(() => this.tick(), 100);
      }
    },

    stop() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
        this.save();
      }
    },

    reset() {
      this.state = { money: 20, total: 0, counts: BIZ.map(() => 0) };
      this.lastTick = Date.now();
      this.save();
      this.render();
    }
  };

  /* ============================================================
     2D TANKY
     ============================================================ */
  const TANK_W = 900;
  const TANK_H = 600;

  const tanks = {
    built: false,
    raf: null,
    running: false,
    keys: { up: false, down: false, left: false, right: false, fire: false },

    player: null,
    enemies: [],
    bullets: [],
    obstacles: [],
    score: 0,
    wave: 1,
    over: false,
    respawnIn: 0,
    lastTs: 0,
    shootCooldown: 0,

    build() {
      this.canvas = $('#tanks-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.built = true;

      $('#tanks-restart').addEventListener('click', () => {
        this.reset();
        this.start();
      });

      this.boundKeyDown = event => {
        const key = this.mapKey(event);
        if (!key) return;
        event.preventDefault();
        this.keys[key] = true;
      };
      this.boundKeyUp = event => {
        const key = this.mapKey(event);
        if (!key) return;
        event.preventDefault();
        this.keys[key] = false;
      };

      $$('[data-tank-key]').forEach(button => {
        const key = button.dataset.tankKey;
        const press = event => { event.preventDefault(); this.keys[key] = true; };
        const release = event => { event.preventDefault(); this.keys[key] = false; };
        button.addEventListener('pointerdown', press);
        button.addEventListener('pointerup', release);
        button.addEventListener('pointerleave', release);
        button.addEventListener('pointercancel', release);
        button.addEventListener('contextmenu', event => event.preventDefault());
      });
    },

    mapKey(event) {
      switch (event.code) {
        case 'KeyW': case 'ArrowUp': return 'up';
        case 'KeyS': case 'ArrowDown': return 'down';
        case 'KeyA': case 'ArrowLeft': return 'left';
        case 'KeyD': case 'ArrowRight': return 'right';
        case 'Space': return 'fire';
        default: return null;
      }
    },

    reset() {
      this.score = 0;
      this.wave = 1;
      this.over = false;
      this.respawnIn = 0;
      this.bullets = [];
      this.keys = { up: false, down: false, left: false, right: false, fire: false };
      this.player = { x: TANK_W / 2, y: TANK_H - 85, angle: -Math.PI / 2, hp: 100, radius: 20, cooldown: 0 };
      this.obstacles = [
        { x: 150, y: 110, w: 150, h: 34 },
        { x: 600, y: 110, w: 150, h: 34 },
        { x: 150, y: 456, w: 150, h: 34 },
        { x: 600, y: 456, w: 150, h: 34 },
        { x: 420, y: 260, w: 60, h: 80 },
        { x: 250, y: 270, w: 34, h: 60 },
        { x: 616, y: 270, w: 34, h: 60 }
      ];
      this.spawnEnemies();
      this.updateHud();
    },

    spawnEnemies() {
      const spots = [{ x: 80, y: 80 }, { x: TANK_W - 80, y: TANK_H - 80 }, { x: TANK_W - 80, y: 80 }];
      const count = 2;
      this.enemies = [];
      for (let i = 0; i < count; i++) {
        const spot = spots[i % spots.length];
        this.enemies.push({
          x: spot.x,
          y: spot.y,
          angle: Math.PI / 2,
          hp: 40 + this.wave * 10,
          maxHp: 40 + this.wave * 10,
          radius: 20,
          cooldown: 0.8 + Math.random() * 0.8,
          strafe: Math.random() < 0.5 ? 1 : -1
        });
      }
    },

    start() {
      if (!this.built) this.build();
      if (!this.player) this.reset();
      if (!this.running) {
        this.running = true;
        this.lastTs = 0;
        window.addEventListener('keydown', this.boundKeyDown);
        window.addEventListener('keyup', this.boundKeyUp);
        this.raf = requestAnimationFrame(ts => this.loop(ts));
      }
    },

    stop() {
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = null;
      window.removeEventListener('keydown', this.boundKeyDown);
      window.removeEventListener('keyup', this.boundKeyUp);
      this.keys = { up: false, down: false, left: false, right: false, fire: false };
    },

    updateHud() {
      $('#tanks-score').textContent = String(this.score);
      $('#tanks-wave').textContent = String(this.wave);
      $('#tanks-hp').textContent = this.player ? String(Math.max(0, Math.round(this.player.hp))) : '0';
    },

    collides(x, y, radius) {
      if (x < radius + 4 || x > TANK_W - radius - 4 || y < radius + 4 || y > TANK_H - radius - 4) return true;
      return this.obstacles.some(o => circleRect(x, y, radius, o));
    },

    moveTank(tank, dx, dy, speed, dt) {
      const nx = tank.x + dx * speed * dt;
      if (!this.collides(nx, tank.y, tank.radius)) tank.x = nx;
      const ny = tank.y + dy * speed * dt;
      if (!this.collides(tank.x, ny, tank.radius)) tank.y = ny;
    },

    shoot(owner, x, y, angle, speed, damage) {
      this.bullets.push({
        x: x + Math.cos(angle) * 22,
        y: y + Math.sin(angle) * 22,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        owner,
        damage,
        ttl: 3
      });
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
      if (this.over) return;

      const p = this.player;
      let dx = 0;
      let dy = 0;
      if (this.keys.up) dy -= 1;
      if (this.keys.down) dy += 1;
      if (this.keys.left) dx -= 1;
      if (this.keys.right) dx += 1;
      if (dx || dy) {
        const len = Math.hypot(dx, dy);
        dx /= len; dy /= len;
        p.angle = Math.atan2(dy, dx);
        this.moveTank(p, dx, dy, 190, dt);
      }

      p.cooldown = Math.max(0, p.cooldown - dt);
      if (this.keys.fire && p.cooldown <= 0) {
        this.shoot('player', p.x, p.y, p.angle, 460, 25);
        p.cooldown = 0.26;
      }

      this.enemies.forEach(enemy => {
        const ex = p.x - enemy.x;
        const ey = p.y - enemy.y;
        const dist = Math.hypot(ex, ey) || 1;
        let mx = 0;
        let my = 0;

        if (dist > 210) {
          mx = ex / dist;
          my = ey / dist;
        } else {
          mx = (-ey / dist) * enemy.strafe;
          my = (ex / dist) * enemy.strafe;
        }

        enemy.angle = Math.atan2(ey, ex);
        const speed = Math.min(65 + this.wave * 8, 140);
        const beforeX = enemy.x;
        const beforeY = enemy.y;
        this.moveTank(enemy, mx, my, speed, dt);
        if (Math.abs(enemy.x - beforeX) < 0.01 && Math.abs(enemy.y - beforeY) < 0.01) {
          enemy.strafe *= -1;
        }

        enemy.cooldown -= dt;
        if (dist < 560 && enemy.cooldown <= 0) {
          const spread = Math.max(0.03, 0.16 - this.wave * 0.01);
          const angle = Math.atan2(ey, ex) + (Math.random() - 0.5) * spread * 2;
          this.shoot('enemy', enemy.x, enemy.y, angle, 280, 12);
          enemy.cooldown = Math.max(0.65, 1.5 - this.wave * 0.05) + Math.random() * 0.3;
        }
      });

      this.bullets.forEach(bullet => {
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        bullet.ttl -= dt;
        if (bullet.x < 0 || bullet.x > TANK_W || bullet.y < 0 || bullet.y > TANK_H) bullet.ttl = 0;
        if (bullet.ttl > 0 && this.obstacles.some(o => circleRect(bullet.x, bullet.y, 3, o))) bullet.ttl = 0;

        if (bullet.ttl > 0 && bullet.owner === 'player') {
          for (const enemy of this.enemies) {
            if (distance(bullet.x, bullet.y, enemy.x, enemy.y) < enemy.radius + 4) {
              enemy.hp -= bullet.damage;
              bullet.ttl = 0;
              if (enemy.hp <= 0) {
                this.score += 100;
                this.enemies = this.enemies.filter(e => e !== enemy);
                this.updateHud();
              }
              break;
            }
          }
        } else if (bullet.ttl > 0 && bullet.owner === 'enemy') {
          if (distance(bullet.x, bullet.y, p.x, p.y) < p.radius + 4) {
            p.hp -= bullet.damage;
            bullet.ttl = 0;
            this.updateHud();
            if (p.hp <= 0) {
              p.hp = 0;
              this.over = true;
              this.updateHud();
            }
          }
        }
      });
      this.bullets = this.bullets.filter(bullet => bullet.ttl > 0);

      if (!this.over && this.enemies.length === 0) {
        this.wave += 1;
        this.respawnIn += dt;
        if (this.respawnIn > 1.2) {
          this.respawnIn = 0;
          this.spawnEnemies();
          this.updateHud();
        }
      }
    },

    draw() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, TANK_W, TANK_H);

      ctx.fillStyle = '#0d1119';
      ctx.fillRect(0, 0, TANK_W, TANK_H);

      ctx.strokeStyle = 'rgba(124, 92, 255, .08)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= TANK_W; x += 45) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, TANK_H); ctx.stroke();
      }
      for (let y = 0; y <= TANK_H; y += 45) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(TANK_W, y); ctx.stroke();
      }

      this.obstacles.forEach(o => {
        roundRect(ctx, o.x, o.y, o.w, o.h, 6);
        ctx.fillStyle = '#1d2433';
        ctx.fill();
        ctx.strokeStyle = '#35405a';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      this.bullets.forEach(bullet => {
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = bullet.owner === 'player' ? '#2fd4b5' : '#ff8a5c';
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      this.enemies.forEach(enemy => drawTank(ctx, enemy.x, enemy.y, enemy.angle, '#ff6b6b', '#3a1f28'));
      this.enemies.forEach(enemy => {
        const ratio = Math.max(0, enemy.hp / enemy.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.fillRect(enemy.x - 20, enemy.y - 30, 40, 5);
        ctx.fillStyle = ratio > 0.4 ? '#ff6b6b' : '#ffb347';
        ctx.fillRect(enemy.x - 20, enemy.y - 30, 40 * ratio, 5);
      });

      if (this.player) {
        drawTank(ctx, this.player.x, this.player.y, this.player.angle, '#2fd4b5', '#12303a');
        const ratio = Math.max(0, this.player.hp / 100);
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.fillRect(this.player.x - 22, this.player.y - 32, 44, 5);
        ctx.fillStyle = ratio > 0.35 ? '#2fd4b5' : '#ff6b6b';
        ctx.fillRect(this.player.x - 22, this.player.y - 32, 44 * ratio, 5);
      }

      if (this.over) {
        ctx.fillStyle = 'rgba(5, 8, 14, .78)';
        ctx.fillRect(0, 0, TANK_W, TANK_H);
        ctx.fillStyle = '#e8ecf4';
        ctx.textAlign = 'center';
        ctx.font = '700 44px system-ui, sans-serif';
        ctx.fillText('Konec hry', TANK_W / 2, TANK_H / 2 - 20);
        ctx.font = '500 24px system-ui, sans-serif';
        ctx.fillStyle = '#9aa5b8';
        ctx.fillText(`Skóre: ${this.score} · Vlna: ${this.wave}`, TANK_W / 2, TANK_H / 2 + 28);
        ctx.fillStyle = '#7c5cff';
        ctx.font = '600 20px system-ui, sans-serif';
        ctx.fillText('Stiskněte Restart', TANK_W / 2, TANK_H / 2 + 76);
        ctx.textAlign = 'start';
      }
    }
  };

  function circleRect(cx, cy, radius, rect) {
    const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    return (cx - nx) ** 2 + (cy - ny) ** 2 <= radius * radius;
  }

  function distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawTank(ctx, x, y, angle, color, dark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = dark;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-18, -15, 36, 30);
    ctx.strokeRect(-18, -15, 36, 30);

    ctx.fillStyle = color;
    ctx.fillRect(8, -5, 24, 10);

    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = dark;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.fillRect(-19, -15, 5, 30);

    ctx.restore();
  }

  /* ============================================================
     HAD
     ============================================================ */
  const SNAKE_CELLS = 22;
  const SNAKE_SIZE = 560;

  const snake = {
    built: false,
    raf: null,
    running: false,
    acc: 0,
    lastTs: 0,
    over: false,
    started: false,
    snake: [],
    dir: { x: 1, y: 0 },
    pending: null,
    food: { x: 15, y: 11 },
    score: 0,
    speed: 150,
    best: Number(store.get('uw.snakeBest', '0')) || 0,
    swipe: null,

    build() {
      this.canvas = $('#snake-canvas');
      this.canvas.width = SNAKE_SIZE;
      this.canvas.height = SNAKE_SIZE;
      this.ctx = this.canvas.getContext('2d');
      this.built = true;
      $('#snake-best').textContent = String(this.best);

      $('#snake-restart').addEventListener('click', () => this.reset());
      $('#snake-again').addEventListener('click', () => this.reset());

      this.boundKeyDown = event => {
        const map = {
          ArrowUp: 'up', KeyW: 'up',
          ArrowDown: 'down', KeyS: 'down',
          ArrowLeft: 'left', KeyA: 'left',
          ArrowRight: 'right', KeyD: 'right'
        };
        const dir = map[event.code];
        if (!dir) return;
        event.preventDefault();
        this.setDirection(dir);
      };
      window.addEventListener('keydown', this.boundKeyDown);

      $$('[data-snake-dir]').forEach(button => {
        button.addEventListener('pointerdown', event => {
          event.preventDefault();
          this.setDirection(button.dataset.snakeDir);
        });
      });

      this.canvas.addEventListener('pointerdown', event => {
        this.swipe = { x: event.clientX, y: event.clientY };
      });
      this.canvas.addEventListener('pointerup', event => {
        if (!this.swipe) return;
        const dx = event.clientX - this.swipe.x;
        const dy = event.clientY - this.swipe.y;
        this.swipe = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
        if (Math.abs(dx) > Math.abs(dy)) this.setDirection(dx > 0 ? 'right' : 'left');
        else this.setDirection(dy > 0 ? 'down' : 'up');
      });
      this.canvas.addEventListener('pointercancel', () => { this.swipe = null; });
    },

    reset() {
      this.snake = [
        { x: 10, y: 11 },
        { x: 9, y: 11 },
        { x: 8, y: 11 }
      ];
      this.dir = { x: 1, y: 0 };
      this.pending = null;
      this.score = 0;
      this.speed = 150;
      this.over = false;
      this.acc = 0;
      this.placeFood();
      $('#snake-overlay').hidden = true;
      $('#snake-score').textContent = '0';
      this.draw();
    },

    setDirection(name) {
      if (!this.running) return;
      const dirs = {
        up: { x: 0, y: -1 },
        down: { x: 0, y: 1 },
        left: { x: -1, y: 0 },
        right: { x: 1, y: 0 }
      };
      const next = dirs[name];
      if (!next) return;
      const base = this.pending || this.dir;
      if (base.x + next.x === 0 && base.y + next.y === 0) return;
      this.pending = next;
    },

    placeFood() {
      const free = [];
      for (let y = 0; y < SNAKE_CELLS; y++) {
        for (let x = 0; x < SNAKE_CELLS; x++) {
          if (!this.snake.some(part => part.x === x && part.y === y)) free.push({ x, y });
        }
      }
      this.food = free[Math.floor(Math.random() * free.length)] || { x: 0, y: 0 };
    },

    start() {
      if (!this.built) this.build();
      if (!this.snake.length) this.reset();
      if (!this.running) {
        this.running = true;
        this.lastTs = 0;
        this.raf = requestAnimationFrame(ts => this.loop(ts));
      }
    },

    stop() {
      this.running = false;
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = null;
    },

    loop(ts) {
      if (!this.running) return;
      const dt = this.lastTs ? Math.min(ts - this.lastTs, 200) : 16;
      this.lastTs = ts;
      if (!this.over) {
        this.acc += dt;
        if (this.acc >= this.speed) {
          this.acc = 0;
          this.step();
        }
      }
      this.draw();
      this.raf = requestAnimationFrame(next => this.loop(next));
    },

    step() {
      if (this.pending) {
        this.dir = this.pending;
        this.pending = null;
      }
      const head = { x: this.snake[0].x + this.dir.x, y: this.snake[0].y + this.dir.y };

      if (head.x < 0 || head.x >= SNAKE_CELLS || head.y < 0 || head.y >= SNAKE_CELLS ||
          this.snake.some(part => part.x === head.x && part.y === head.y)) {
        this.gameOver();
        return;
      }

      this.snake.unshift(head);

      if (head.x === this.food.x && head.y === this.food.y) {
        this.score += 1;
        this.speed = Math.max(70, 150 - this.score * 4);
        $('#snake-score').textContent = String(this.score);
        if (this.score > this.best) {
          this.best = this.score;
          store.set('uw.snakeBest', String(this.best));
          $('#snake-best').textContent = String(this.best);
        }
        this.placeFood();
      } else {
        this.snake.pop();
      }
    },

    gameOver() {
      this.over = true;
      $('#snake-overlay-title').textContent = 'Konec hry';
      $('#snake-overlay-text').textContent = `Skóre: ${this.score} · Nejlepší: ${this.best}`;
      $('#snake-overlay').hidden = false;
    },

    draw() {
      const ctx = this.ctx;
      const cell = SNAKE_SIZE / SNAKE_CELLS;

      ctx.fillStyle = '#0d1119';
      ctx.fillRect(0, 0, SNAKE_SIZE, SNAKE_SIZE);

      ctx.strokeStyle = 'rgba(124, 92, 255, .07)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= SNAKE_CELLS; i++) {
        ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, SNAKE_SIZE); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(SNAKE_SIZE, i * cell); ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc((this.food.x + 0.5) * cell, (this.food.y + 0.5) * cell, cell * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ff6b6b';
      ctx.shadowColor = '#ff6b6b';
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.shadowBlur = 0;

      this.snake.forEach((part, index) => {
        const pad = index === 0 ? 1.5 : 2.5;
        const size = cell - pad * 2;
        roundRect(ctx, part.x * cell + pad, part.y * cell + pad, size, size, 5);
        ctx.fillStyle = index === 0 ? '#2fd4b5' : `rgba(47, 212, 181, ${Math.max(0.3, 0.85 - index * 0.02)})`;
        ctx.fill();
        if (index === 0) {
          ctx.fillStyle = '#0d1119';
          const cx = (part.x + 0.5) * cell;
          const cy = (part.y + 0.5) * cell;
          const ox = this.dir.x * cell * 0.16;
          const oy = this.dir.y * cell * 0.16;
          ctx.beginPath(); ctx.arc(cx - cell * 0.16 + ox, cy - cell * 0.16 + oy, cell * 0.07, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx + cell * 0.16 + ox, cy + cell * 0.16 + oy, cell * 0.07, 0, Math.PI * 2); ctx.fill();
        }
      });
    }
  };

  /* ============================================================
     PIŠKVORKY 15×15
     ============================================================ */
  const GOMOKU_SIZE = 15;

  const gomoku = {
    built: false,
    board: new Array(GOMOKU_SIZE * GOMOKU_SIZE).fill(0),
    cells: [],
    playerTurn: true,
    over: false,
    busy: false,
    aiTimer: null,
    lastMove: -1,
    wins: { player: 0, ai: 0 },
    lost: 0,

    build() {
      const host = $('#gomoku-board');
      host.innerHTML = '';
      this.cells = [];
      this.built = true;

      for (let i = 0; i < GOMOKU_SIZE * GOMOKU_SIZE; i++) {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'gomoku-cell';
        cell.dataset.index = String(i);
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-label', `Sloupec ${(i % GOMOKU_SIZE) + 1}, řádek ${Math.floor(i / GOMOKU_SIZE) + 1}`);
        host.appendChild(cell);
        this.cells.push(cell);
      }

      host.addEventListener('click', event => {
        const cell = event.target.closest('.gomoku-cell');
        if (!cell) return;
        this.playPlayer(Number(cell.dataset.index));
      });

      $('#gomoku-restart').addEventListener('click', () => this.reset());

      try {
        const saved = JSON.parse(store.get('uw.gomokuScore', 'null'));
        if (saved) this.wins = { player: Number(saved.player) || 0, ai: Number(saved.ai) || 0 };
      } catch (_) { /* ignorovat */ }
      this.updateScore();
    },

    updateScore() {
      $('#gomoku-score').textContent = `${this.wins.player} : ${this.wins.ai}`;
    },

    reset() {
      clearTimeout(this.aiTimer);
      this.board = new Array(GOMOKU_SIZE * GOMOKU_SIZE).fill(0);
      this.playerTurn = true;
      this.over = false;
      this.busy = false;
      this.lastMove = -1;
      this.cells.forEach(cell => {
        cell.textContent = '';
        cell.className = 'gomoku-cell';
      });
      $('#gomoku-status').textContent = 'Hrajete X';
      this.updateScore();
    },

    start() {
      if (!this.built) {
        this.build();
        this.reset();
      } else if (this.busy && !this.over && !this.playerTurn && !this.aiTimer) {
        this.aiTimer = setTimeout(() => this.playAi(), 300);
      }
    },

    stop() {
      clearTimeout(this.aiTimer);
      this.aiTimer = null;
    },

    playPlayer(index) {
      if (this.over || this.busy || !this.playerTurn || this.board[index] !== 0) return;
      this.place(index, 1);
      if (this.afterMove(1)) return;
      this.playerTurn = false;
      this.busy = true;
      $('#gomoku-status').textContent = 'Počítač přemýšlí…';
      this.aiTimer = setTimeout(() => this.playAi(), 260);
    },

    playAi() {
      if (this.over) return;
      const index = this.chooseAiMove();
      if (index < 0) return;
      this.place(index, 2);
      if (this.afterMove(2)) return;
      this.playerTurn = true;
      this.busy = false;
      $('#gomoku-status').textContent = 'Hrajete X';
    },

    place(index, player) {
      this.board[index] = player;
      const cell = this.cells[index];
      cell.textContent = player === 1 ? 'X' : 'O';
      cell.classList.add(player === 1 ? 'x' : 'o', 'filled');
      if (this.lastMove >= 0) this.cells[this.lastMove].classList.remove('last');
      this.lastMove = index;
      cell.classList.add('last');
    },

    afterMove(player) {
      const index = this.lastMove;
      if (this.isWinning(index, player)) {
        this.over = true;
        this.busy = false;
        if (player === 1) {
          this.wins.player += 1;
          $('#gomoku-status').textContent = 'Vyhráli jste! 🎉';
        } else {
          this.wins.ai += 1;
          $('#gomoku-status').textContent = 'Vyhrál počítač.';
        }
        this.updateScore();
        store.set('uw.gomokuScore', JSON.stringify(this.wins));
        return true;
      }
      if (this.board.every(value => value !== 0)) {
        this.over = true;
        this.busy = false;
        $('#gomoku-status').textContent = 'Remíza.';
        return true;
      }
      return false;
    },

    isWinning(index, player) {
      const x = index % GOMOKU_SIZE;
      const y = Math.floor(index / GOMOKU_SIZE);
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        let count = 1;
        for (const sign of [1, -1]) {
          let nx = x + dx * sign;
          let ny = y + dy * sign;
          while (nx >= 0 && nx < GOMOKU_SIZE && ny >= 0 && ny < GOMOKU_SIZE &&
                 this.board[ny * GOMOKU_SIZE + nx] === player) {
            count += 1;
            nx += dx * sign;
            ny += dy * sign;
          }
        }
        if (count >= 5) return true;
      }
      return false;
    },

    chooseAiMove() {
      const candidates = [];
      for (let i = 0; i < this.board.length; i++) {
        if (this.board[i] !== 0) continue;
        const x = i % GOMOKU_SIZE;
        const y = Math.floor(i / GOMOKU_SIZE);
        let nearStone = false;
        for (let dy = -2; dy <= 2 && !nearStone; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || nx >= GOMOKU_SIZE || ny < 0 || ny >= GOMOKU_SIZE) continue;
            if (this.board[ny * GOMOKU_SIZE + nx] !== 0) { nearStone = true; break; }
          }
        }
        if (nearStone) candidates.push(i);
      }

      if (!candidates.length) {
        const center = Math.floor(GOMOKU_SIZE / 2);
        return center * GOMOKU_SIZE + center;
      }

      let best = candidates[0];
      let bestScore = -Infinity;

      for (const index of candidates) {
        this.board[index] = 2;
        const attack = this.lineScore(index, 2);
        this.board[index] = 1;
        const defend = this.lineScore(index, 1);
        this.board[index] = 0;

        const x = index % GOMOKU_SIZE;
        const y = Math.floor(index / GOMOKU_SIZE);
        const center = (GOMOKU_SIZE - 1) / 2;
        const centerBonus = (GOMOKU_SIZE - Math.abs(x - center) - Math.abs(y - center)) * 2;
        const score = attack * 1.08 + defend + centerBonus + Math.random() * 4;

        if (score > bestScore) {
          bestScore = score;
          best = index;
        }
      }
      return best;
    },

    lineScore(index, player) {
      const x = index % GOMOKU_SIZE;
      const y = Math.floor(index / GOMOKU_SIZE);
      let total = 0;

      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        let count = 1;
        let open = 0;

        for (const sign of [1, -1]) {
          let nx = x + dx * sign;
          let ny = y + dy * sign;
          while (nx >= 0 && nx < GOMOKU_SIZE && ny >= 0 && ny < GOMOKU_SIZE &&
                 this.board[ny * GOMOKU_SIZE + nx] === player) {
            count += 1;
            nx += dx * sign;
            ny += dy * sign;
          }
          if (nx >= 0 && nx < GOMOKU_SIZE && ny >= 0 && ny < GOMOKU_SIZE &&
              this.board[ny * GOMOKU_SIZE + nx] === 0) {
            open += 1;
          }
        }

        total += patternScore(count, open);
      }
      return total;
    }
  };

  function patternScore(count, open) {
    if (count >= 5) return 10000000;
    if (count === 4) return open === 2 ? 200000 : open === 1 ? 15000 : 0;
    if (count === 3) return open === 2 ? 8000 : open === 1 ? 900 : 0;
    if (count === 2) return open === 2 ? 400 : open === 1 ? 60 : 0;
    return open === 2 ? 15 : 4;
  }

  /* ============================================================
     SPRÁVA HER
     ============================================================ */
  const modules = { tycoon, tanks, snake, gomoku };
  if (window.UltimateChessGame) modules.chess = window.UltimateChessGame;
  let current = null;

  function register(id, mod) {
    if (id && mod && typeof mod.start === 'function') modules[id] = mod;
  }

  function show(id) {
    if (!modules[id]) return;
    if (current === id) {
      modules[id].start();
      return;
    }
    if (current) modules[current].stop();
    current = id;

    $$('[data-game]').forEach(card => {
      card.hidden = card.dataset.game !== id;
    });
    modules[id].start();
  }

  function stopCurrent() {
    if (current) modules[current].stop();
  }

  window.UltimateGames = {
    show,
    stop: stopCurrent,
    register,
    get(id) { return modules[id] || null; },
    reset() {
      if (current && typeof modules[current].reset === 'function') modules[current].reset();
    },
    get current() { return current; }
  };

  /* Reset tycoonu */
  const tycReset = $('#tyc-reset');
  if (tycReset) {
    tycReset.addEventListener('click', () => {
      if (window.confirm('Opravdu začít tycoon znovu? Postup se smaže.')) tycoon.reset();
    });
  }
})();

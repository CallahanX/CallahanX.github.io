/* ==========================================================
   CALLAHAN ARCADE — Cyber Snake & Space Breach
   Vanilla Canvas. Terminalden açılır:
     CallahanArcade.start('snake' | 'invaders', hooks)
   hooks: { sfx(freq, dur, type, gain), kick(v), glitch(), onExit({score, best, newBest}) }
   ========================================================== */
(() => {
  'use strict';

  const W = 640, H = 420;
  const COL = { red: '#ff1e38', cyan: '#00f0ff', green: '#00ff9c', amber: '#ffb020', white: '#ffffff', violet: '#9b7dff' };
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const rand = (a, b) => Math.random() * (b - a) + a;
  const irand = (a, b) => Math.floor(rand(a, b + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const $ = s => document.querySelector(s);
  const TAU = Math.PI * 2;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let modal = null, canvas = null, ctx = null, hudEl = {};
  let hooks = {}, game = null, raf = 0, last = 0, isOpen = false, inited = false;
  let session = { name: '', start: 0, max: 0 };
  let shake = 0;
  const held = new Set();
  const ptr = { down: false, x: W / 2, y: H / 2, sx: 0, sy: 0 };
  const particles = [];
  const hudCache = {};

  const sfx = (f, d, t, g) => { if (hooks.sfx) hooks.sfx(f, d, t, g); };
  const kick = v => { if (hooks.kick) hooks.kick(v); };
  const glitch = () => { if (hooks.glitch) hooks.glitch(); };

  /* ---------- rekor (localStorage) ---------- */
  const hiKey = g => 'callahan_hi_' + g;
  function getBest(g) { try { return Number(localStorage.getItem(hiKey(g))) || 0; } catch (e) { return 0; } }
  function setBest(g, v) { try { localStorage.setItem(hiKey(g), String(v)); } catch (e) { /* yoksay */ } }
  function report(score) { if (score > session.max) session.max = score; }
  function commit() { if (session.max > getBest(session.name)) setBest(session.name, session.max); }

  function setHud(score, level, extra) {
    const vals = { score, level, high: Math.max(session.start, session.max, score), extra: extra || '' };
    Object.keys(vals).forEach(k => {
      if (hudCache[k] !== vals[k]) {
        hudCache[k] = vals[k];
        if (hudEl[k]) hudEl[k].textContent = String(vals[k]);
      }
    });
  }

  /* ---------- parçacıklar & çizim yardımcıları ---------- */
  function burst(x, y, color, n = 14, speed = 140, life = 0.6) {
    if (reduceMotion) n = Math.ceil(n / 3);
    for (let i = 0; i < n && particles.length < 400; i++) {
      const a = rand(0, TAU), s = rand(speed * 0.3, speed);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * rand(0.6, 1), max: life, color, size: rand(1.5, 3.5) });
    }
  }
  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.96; p.vy *= 0.96;
    }
  }
  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
  function text(str, x, y, size, color, align = 'center', glow = true) {
    ctx.font = `700 ${size}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = glow ? 12 : 0;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
    ctx.shadowBlur = 0;
  }
  function overlay(title, sub, color) {
    ctx.fillStyle = 'rgba(4,6,10,.72)';
    ctx.fillRect(0, 0, W, H);
    text(title, W / 2, H / 2 - 26, 30, color);
    text(sub, W / 2, H / 2 + 14, 14, '#cfd1da', 'center', false);
  }

  /* ==========================================================
     CYBER SNAKE
     ========================================================== */
  function createSnake() {
    const C = 20, GW = W / C, GH = H / C;
    let snake, dir, queue, food, walls, power, fx, score, level, eaten, combo, lastEat;
    let over, paused, acc, time, wallTimer, powerTimer, popups;

    const occupied = (x, y) =>
      snake.some(s => s.x === x && s.y === y) ||
      (food && food.x === x && food.y === y) ||
      walls.some(w => w.x === x && w.y === y) ||
      (power && power.x === x && power.y === y);

    function freeCell(minHeadDist = 0) {
      const h = snake[0];
      for (let i = 0; i < 300; i++) {
        const x = irand(0, GW - 1), y = irand(0, GH - 1);
        if (occupied(x, y)) continue;
        if (minHeadDist && Math.abs(x - h.x) + Math.abs(y - h.y) < minHeadDist) continue;
        return { x, y };
      }
      return null;
    }
    const interval = () => {
      let ms = clamp(135 - (level - 1) * 9, 60, 135);
      if (fx.slow > 0) ms *= 1.7;
      if (fx.fast > 0) ms *= 0.62;
      return ms / 1000;
    };
    function updateHud() {
      const parts = [];
      if (combo > 1 && time - lastEat <= 3) parts.push('KOMBO x' + combo);
      if (fx.fast > 0) parts.push('HIZLI ' + Math.ceil(fx.fast) + 's x2');
      if (fx.slow > 0) parts.push('YAVAŞ ' + Math.ceil(fx.slow) + 's');
      setHud(score, level, parts.join(' · '));
    }

    function reset() {
      snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
      dir = { x: 1, y: 0 };
      queue = [];
      walls = [];
      power = null;
      food = null;
      fx = { slow: 0, fast: 0 };
      score = 0; level = 1; eaten = 0; combo = 1; lastEat = -99;
      over = false; paused = false; acc = 0; time = 0;
      wallTimer = 7; powerTimer = 10; popups = [];
      food = freeCell();
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, W, H);
      updateHud();
    }

    function turn(x, y) {
      if (over || paused) return;
      const ref = queue.length ? queue[queue.length - 1] : dir;
      if ((x === -ref.x && y === -ref.y) || (x === ref.x && y === ref.y)) return;
      if (queue.length < 2) queue.push({ x, y });
    }

    function die() {
      over = true;
      const h = snake[0];
      burst(h.x * C + C / 2, h.y * C + C / 2, COL.red, 44, 280, 1);
      burst(h.x * C + C / 2, h.y * C + C / 2, COL.cyan, 24, 200, 0.8);
      shake = 0.6;
      sfx(120, 0.4, 'sawtooth', 0.06);
      kick(0.9);
      glitch();
      report(score);
      commit();
      updateHud();
    }

    function onEat(x, y) {
      combo = (time - lastEat <= 3) ? Math.min(combo + 1, 5) : 1;
      lastEat = time;
      eaten++;
      const gain = 10 * combo * (fx.fast > 0 ? 2 : 1);
      score += gain;
      report(score);
      const newLevel = 1 + Math.floor(eaten / 5);
      popups.push({ x: x * C + C / 2, y: y * C, text: '+' + gain + (combo > 1 ? ' x' + combo : ''), life: 1, color: COL.amber });
      if (newLevel > level) {
        level = newLevel;
        popups.push({ x: W / 2, y: H / 2, text: 'SEVİYE ' + level, life: 1.4, color: COL.cyan, big: true });
        sfx(880, 0.15, 'triangle', 0.05);
      }
      burst(x * C + C / 2, y * C + C / 2, COL.red, 16, 150, 0.55);
      sfx(500 + combo * 90, 0.06, 'square', 0.04);
      kick(0.25);
      food = freeCell();
    }

    function onPower() {
      const t = power.type;
      const px = power.x * C + C / 2, py = power.y * C + C / 2;
      power = null;
      if (t === 'slow') fx.slow = 6; else fx.fast = 5;
      score += 25;
      report(score);
      popups.push({ x: px, y: py, text: t === 'slow' ? 'YAVAŞLAT +25' : 'HIZ x2 +25', life: 1.2, color: t === 'slow' ? COL.cyan : COL.amber });
      burst(px, py, t === 'slow' ? COL.cyan : COL.amber, 22, 200, 0.7);
      sfx(t === 'slow' ? 330 : 990, 0.12, 'triangle', 0.05);
      kick(0.35);
    }

    function step() {
      if (queue.length) dir = queue.shift();
      const h = snake[0];
      const nx = (h.x + dir.x + GW) % GW, ny = (h.y + dir.y + GH) % GH;
      const eating = !!food && nx === food.x && ny === food.y;
      const body = eating ? snake : snake.slice(0, -1);
      if (body.some(s => s.x === nx && s.y === ny)) { die(); return; }
      if (walls.some(w => w.armed && w.x === nx && w.y === ny)) { die(); return; }
      snake.unshift({ x: nx, y: ny });
      if (!eating) snake.pop(); else onEat(nx, ny);
      if (power && nx === power.x && ny === power.y) onPower();
    }

    function update(dt) {
      updateParticles(dt);
      shake = Math.max(0, shake - dt * 1.5);
      popups.forEach(p => { p.life -= dt; p.y -= 24 * dt; });
      popups = popups.filter(p => p.life > 0);
      if (over || paused) return;
      time += dt;
      fx.slow = Math.max(0, fx.slow - dt);
      fx.fast = Math.max(0, fx.fast - dt);

      for (let i = walls.length - 1; i >= 0; i--) {
        const w = walls[i];
        w.age += dt;
        if (!w.armed && w.age > 1.2) w.armed = true;
        if (w.bomb && w.age > 12) {
          burst(w.x * C + C / 2, w.y * C + C / 2, COL.red, 20, 180, 0.6);
          sfx(160, 0.12, 'sawtooth', 0.04);
          walls.splice(i, 1);
        }
      }
      wallTimer -= dt;
      if (wallTimer <= 0) {
        wallTimer = clamp(7.5 - level * 0.6, 2.8, 7.5);
        if (walls.length < Math.min(14, 2 + level * 2)) {
          const c = freeCell(7);
          if (c) walls.push({ x: c.x, y: c.y, age: 0, armed: false, bomb: Math.random() < 0.35 });
        }
      }
      if (power) {
        power.life -= dt;
        if (power.life <= 0) power = null;
      } else {
        powerTimer -= dt;
        if (powerTimer <= 0) {
          powerTimer = rand(9, 14);
          const c = freeCell(3);
          if (c) power = { x: c.x, y: c.y, type: Math.random() < 0.5 ? 'slow' : 'fast', life: 8 };
        }
      }

      acc += dt;
      const iv = interval();
      let guard = 0;
      while (acc >= iv && !over && guard++ < 4) { acc -= iv; step(); }
      if (guard >= 4) acc = 0;
      updateHud();
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate(rand(-1, 1) * shake * 10, rand(-1, 1) * shake * 10);
      ctx.fillStyle = 'rgba(4,6,10,0.2)';
      ctx.fillRect(-20, -20, W + 40, H + 40);
      ctx.strokeStyle = 'rgba(0,240,255,0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= W; x += C) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
      for (let y = 0; y <= H; y += C) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
      ctx.stroke();

      // firewall / bomba
      walls.forEach(w => {
        const x = w.x * C, y = w.y * C;
        if (!w.armed) {
          ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(w.age * 14));
          ctx.strokeStyle = COL.red;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 2, y + 2, C - 4, C - 4);
          ctx.globalAlpha = 1;
          return;
        }
        const hot = w.bomb && w.age > 9 && Math.floor(w.age * 8) % 2 === 0;
        ctx.shadowColor = COL.red;
        ctx.shadowBlur = 10;
        ctx.fillStyle = hot ? COL.white : (w.bomb ? '#7a0012' : '#4a000b');
        ctx.fillRect(x + 1, y + 1, C - 2, C - 2);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = COL.red;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 1.5, y + 1.5, C - 3, C - 3);
        ctx.beginPath();
        if (w.bomb) {
          ctx.arc(x + C / 2, y + C / 2, 4, 0, TAU);
          ctx.fillStyle = COL.red;
          ctx.fill();
        } else {
          ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + C - 4, y + C - 4);
          ctx.moveTo(x + C - 4, y + 4); ctx.lineTo(x + 4, y + C - 4);
          ctx.stroke();
        }
      });

      // yem
      if (food) {
        const p = 1 + 0.15 * Math.sin(time * 8);
        ctx.shadowColor = COL.red; ctx.shadowBlur = 14;
        ctx.fillStyle = COL.red;
        ctx.beginPath();
        ctx.arc(food.x * C + C / 2, food.y * C + C / 2, 6 * p, 0, TAU);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // veri paketi (power-up)
      if (power) {
        const px = power.x * C + C / 2, py = power.y * C + C / 2;
        const col = power.type === 'slow' ? COL.cyan : COL.amber;
        ctx.globalAlpha = power.life < 2 ? (Math.floor(time * 10) % 2 ? 0.35 : 1) : 1;
        ctx.shadowColor = col; ctx.shadowBlur = 14;
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py - 9); ctx.lineTo(px + 9, py); ctx.lineTo(px, py + 9); ctx.lineTo(px - 9, py);
        ctx.closePath();
        ctx.stroke();
        ctx.shadowBlur = 0;
        text(power.type === 'slow' ? 'S' : 'F', px, py + 1, 11, col, 'center', false);
        ctx.globalAlpha = 1;
      }

      // yılan (neon iz: yarı saydam arka plan dolgusu + parıltı)
      const base = fx.fast > 0 ? COL.amber : (fx.slow > 0 ? COL.violet : COL.cyan);
      ctx.shadowColor = base; ctx.shadowBlur = 14;
      for (let i = snake.length - 1; i >= 0; i--) {
        const s = snake[i];
        ctx.globalAlpha = 1 - (i / snake.length) * 0.55;
        ctx.fillStyle = i === 0 ? COL.white : base;
        const pad = i === 0 ? 1 : 2;
        ctx.fillRect(s.x * C + pad, s.y * C + pad, C - pad * 2, C - pad * 2);
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;

      drawParticles();
      popups.forEach(p => {
        ctx.globalAlpha = clamp(p.life, 0, 1);
        text(p.text, p.x, p.y, p.big ? 26 : 13, p.color);
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      if (over) overlay('BAĞLANTI KOPTU', `Skor ${score} · R / Enter: yeniden · Esc: çık`, COL.red);
      else if (paused) overlay('DURAKLATILDI', 'P / Boşluk: devam · Esc: çık', COL.cyan);
    }

    function key(k) {
      if (k === 'arrowup' || k === 'w') turn(0, -1);
      else if (k === 'arrowdown' || k === 's') turn(0, 1);
      else if (k === 'arrowleft' || k === 'a') turn(-1, 0);
      else if (k === 'arrowright' || k === 'd') turn(1, 0);
      else if (k === 'p' || k === ' ') { if (!over) paused = !paused; }
      else if (k === 'r' || (k === 'enter' && over)) reset();
    }
    function swipe(dx, dy) {
      if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0); else turn(0, dy > 0 ? 1 : -1);
    }
    function tap() { if (over) reset(); else paused = !paused; }

    return {
      title: 'CYBER SNAKE', levelLabel: 'SEVİYE',
      help: 'WASD / Ok tuşları: yön · P: duraklat · R: yeniden · Esc: çık · Mobil: kaydır / dokun',
      reset, update, draw, key, swipe, tap
    };
  }

  /* ==========================================================
     SPACE BREACH (Cyber Invaders)
     ========================================================== */
  function createInvaders() {
    let ship, bullets, ebullets, enemies, drops, stars, wave, score, over, paused, dir, banner, total, time, popups;

    const livesStr = () => '♥'.repeat(Math.max(0, ship.lives));
    function updateHud() {
      const parts = ['CAN ' + livesStr()];
      if (ship.shield > 0) parts.push('KALKAN');
      if (ship.rapid > 0) parts.push('HIZLI ATEŞ ' + Math.ceil(ship.rapid) + 's');
      setHud(score, wave, parts.join(' · '));
    }

    function spawnWave() {
      enemies = [];
      const rows = Math.min(3 + Math.floor((wave - 1) / 2), 6), cols = 8;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wall = r === 0;
          enemies.push({ x: 60 + c * 52, y: 46 + r * 36, w: wall ? 34 : 28, h: wall ? 20 : 18, hp: wall ? (wave >= 4 ? 3 : 2) : 1, wall, col: c, flash: 0, ph: rand(0, 6) });
        }
      }
      total = enemies.length;
      dir = 1;
      ebullets = [];
      banner = { text: 'DALGA ' + wave, t: 1.6 };
    }

    function reset() {
      ship = { x: W / 2, y: H - 30, w: 34, h: 16, cd: 0, lives: 3, inv: 0, shield: 0, rapid: 0 };
      bullets = []; ebullets = []; drops = []; popups = [];
      stars = Array.from({ length: 50 }, () => ({ x: rand(0, W), y: rand(0, H), s: rand(10, 60), r: rand(0.5, 1.6) }));
      wave = 1; score = 0; over = false; paused = false; time = 0;
      spawnWave();
      ctx.fillStyle = '#04060a';
      ctx.fillRect(0, 0, W, H);
      updateHud();
    }

    function shoot() {
      bullets.push({ x: ship.x, y: ship.y - ship.h / 2, vy: -520 });
      ship.cd = ship.rapid > 0 ? 0.11 : 0.28;
      sfx(ship.rapid > 0 ? 1100 : 900, 0.04, 'square', 0.02);
    }

    function gameOver() {
      over = true;
      burst(ship.x, ship.y, COL.cyan, 40, 260, 1);
      burst(ship.x, ship.y, COL.red, 30, 220, 0.9);
      shake = 0.7;
      sfx(100, 0.5, 'sawtooth', 0.06);
      kick(1);
      glitch();
      report(score);
      commit();
      updateHud();
    }

    function hurt() {
      if (ship.inv > 0 || over) return;
      if (ship.shield > 0) {
        ship.shield = 0;
        ship.inv = 0.6;
        burst(ship.x, ship.y, COL.cyan, 18, 200, 0.6);
        sfx(600, 0.1, 'triangle', 0.05);
        updateHud();
        return;
      }
      ship.lives--;
      ship.inv = 1.6;
      burst(ship.x, ship.y, COL.red, 26, 240, 0.8);
      shake = 0.5;
      sfx(110, 0.3, 'sawtooth', 0.06);
      kick(0.8);
      glitch();
      if (ship.lives <= 0) gameOver();
      updateHud();
    }

    function kill(e) {
      const i = enemies.indexOf(e);
      if (i >= 0) enemies.splice(i, 1);
      const gain = e.wall ? 25 + wave * 3 : 10 + wave * 2;
      score += gain;
      report(score);
      popups.push({ x: e.x + e.w / 2, y: e.y, text: '+' + gain, life: 0.8, color: COL.amber });
      burst(e.x + e.w / 2, e.y + e.h / 2, e.wall ? COL.red : COL.cyan, 14, 170, 0.5);
      sfx(220, 0.08, 'sawtooth', 0.04);
      kick(0.3);
      if (Math.random() < 0.12) drops.push({ x: e.x + e.w / 2, y: e.y + e.h / 2, type: Math.random() < 0.5 ? 'shield' : 'rapid' });
      updateHud();
    }

    function update(dt) {
      updateParticles(dt);
      shake = Math.max(0, shake - dt * 1.5);
      stars.forEach(s => { s.y += s.s * dt; if (s.y > H) { s.y = 0; s.x = rand(0, W); } });
      popups.forEach(p => { p.life -= dt; p.y -= 24 * dt; });
      popups = popups.filter(p => p.life > 0);
      if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
      if (over || paused) return;
      time += dt;

      // gemi
      let mv = 0;
      if (held.has('arrowleft') || held.has('a')) mv -= 1;
      if (held.has('arrowright') || held.has('d')) mv += 1;
      ship.x += mv * 300 * dt;
      if (ptr.down) ship.x += clamp(ptr.x - ship.x, -420 * dt, 420 * dt);
      ship.x = clamp(ship.x, ship.w / 2 + 6, W - ship.w / 2 - 6);
      ship.cd -= dt;
      ship.inv = Math.max(0, ship.inv - dt);
      const hadShield = ship.shield > 0, hadRapid = ship.rapid > 0;
      ship.shield = Math.max(0, ship.shield - dt);
      ship.rapid = Math.max(0, ship.rapid - dt);
      if ((hadShield && ship.shield === 0) || (hadRapid && ship.rapid === 0)) updateHud();
      const firing = held.has(' ') || held.has('arrowup') || held.has('w') || ptr.down;
      if (firing && ship.cd <= 0) shoot();

      // oyuncu mermileri (süpürmeli çarpışma: yüksek hızda tünellemeyi engeller)
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        const prevY = b.y;
        b.y += b.vy * dt;
        if (b.y < -12) { bullets.splice(i, 1); continue; }
        const lo = Math.min(prevY, b.y), hi = Math.max(prevY, b.y);
        const hit = enemies.find(e => b.x > e.x && b.x < e.x + e.w && lo < e.y + e.h && hi > e.y);
        if (hit) {
          bullets.splice(i, 1);
          hit.hp--;
          hit.flash = 0.08;
          if (hit.hp <= 0) kill(hit);
          else { sfx(400, 0.04, 'square', 0.03); burst(b.x, b.y, COL.white, 4, 90, 0.25); }
        }
      }

      // düşmanlar
      let minX = Infinity, maxX = -Infinity, maxY = 0;
      const speed = 26 + wave * 7 + (1 - enemies.length / Math.max(total, 1)) * 80;
      enemies.forEach(e => {
        e.x += dir * speed * dt;
        e.flash = Math.max(0, e.flash - dt);
        minX = Math.min(minX, e.x);
        maxX = Math.max(maxX, e.x + e.w);
        maxY = Math.max(maxY, e.y + e.h);
      });
      if (enemies.length && ((dir > 0 && maxX > W - 14) || (dir < 0 && minX < 14))) {
        dir *= -1;
        enemies.forEach(e => { e.y += 14; });
        maxY += 14;
      }
      if (enemies.length && maxY >= ship.y - ship.h) { gameOver(); return; }

      // düşman ateşi (her sütunun en alttaki düşmanı)
      if (enemies.length && Math.random() < (0.55 + wave * 0.18) * dt) {
        const bottom = {};
        enemies.forEach(e => { if (!bottom[e.col] || e.y > bottom[e.col].y) bottom[e.col] = e; });
        const e = pick(Object.values(bottom));
        ebullets.push({ x: e.x + e.w / 2, y: e.y + e.h, vy: 140 + wave * 10 });
      }
      for (let i = ebullets.length - 1; i >= 0; i--) {
        const b = ebullets[i];
        b.y += b.vy * dt;
        if (b.y > H + 12) { ebullets.splice(i, 1); continue; }
        if (b.x > ship.x - ship.w / 2 && b.x < ship.x + ship.w / 2 && b.y + 10 > ship.y - ship.h / 2 && b.y < ship.y + ship.h / 2) {
          ebullets.splice(i, 1);
          hurt();
          if (over) return;
        }
      }

      // güçlendirmeler
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += 90 * dt;
        if (d.y > H + 12) { drops.splice(i, 1); continue; }
        if (Math.abs(d.x - ship.x) < ship.w / 2 + 8 && Math.abs(d.y - ship.y) < ship.h / 2 + 10) {
          drops.splice(i, 1);
          if (d.type === 'shield') ship.shield = 10; else ship.rapid = 8;
          score += 50;
          report(score);
          popups.push({ x: ship.x, y: ship.y - 20, text: d.type === 'shield' ? 'KALKAN +50' : 'HIZLI ATEŞ +50', life: 1.1, color: d.type === 'shield' ? COL.cyan : COL.amber });
          burst(ship.x, ship.y, d.type === 'shield' ? COL.cyan : COL.amber, 16, 180, 0.6);
          sfx(760, 0.1, 'triangle', 0.05);
          updateHud();
        }
      }

      // dalga bitti
      if (!enemies.length) {
        score += 100 * wave;
        report(score);
        wave++;
        if (wave % 3 === 1 && ship.lives < 5) ship.lives++;
        bullets = [];
        spawnWave();
        sfx(660, 0.2, 'triangle', 0.05);
        kick(0.6);
        updateHud();
      }
    }

    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate(rand(-1, 1) * shake * 10, rand(-1, 1) * shake * 10);
      ctx.fillStyle = 'rgba(4,6,10,0.35)';
      ctx.fillRect(-20, -20, W + 40, H + 40);
      stars.forEach(s => {
        ctx.globalAlpha = 0.25 + s.r * 0.3;
        ctx.fillStyle = '#9bd';
        ctx.fillRect(s.x, s.y, s.r, s.r * 2.2);
      });
      ctx.globalAlpha = 1;

      // düşmanlar
      enemies.forEach(e => {
        const flash = e.flash > 0;
        ctx.shadowColor = COL.red; ctx.shadowBlur = 10;
        if (e.wall) {
          ctx.fillStyle = flash ? COL.white : '#4a000b';
          ctx.fillRect(e.x, e.y, e.w, e.h);
          ctx.shadowBlur = 0;
          ctx.strokeStyle = COL.red; ctx.lineWidth = 1.5;
          ctx.strokeRect(e.x + 0.5, e.y + 0.5, e.w - 1, e.h - 1);
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y + e.h / 2); ctx.lineTo(e.x + e.w, e.y + e.h / 2);
          ctx.moveTo(e.x + e.w / 3, e.y); ctx.lineTo(e.x + e.w / 3, e.y + e.h / 2);
          ctx.moveTo(e.x + 2 * e.w / 3, e.y + e.h / 2); ctx.lineTo(e.x + 2 * e.w / 3, e.y + e.h);
          ctx.stroke();
          ctx.globalAlpha = 1;
          if (e.hp > 1) text('▮'.repeat(e.hp), e.x + e.w / 2, e.y + e.h / 2, 7, COL.white, 'center', false);
        } else {
          const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
          ctx.fillStyle = flash ? COL.white : '#0b2a30';
          ctx.strokeStyle = COL.cyan; ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx - e.w / 2, cy); ctx.lineTo(cx - e.w / 4, cy - e.h / 2); ctx.lineTo(cx + e.w / 4, cy - e.h / 2);
          ctx.lineTo(cx + e.w / 2, cy); ctx.lineTo(cx + e.w / 4, cy + e.h / 2); ctx.lineTo(cx - e.w / 4, cy + e.h / 2);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = COL.red;
          ctx.beginPath(); ctx.arc(cx, cy, 2.5 + Math.sin(time * 6 + e.ph) * 0.8, 0, TAU); ctx.fill();
        }
        ctx.shadowBlur = 0;
      });

      // mermiler
      ctx.shadowColor = COL.cyan; ctx.shadowBlur = 8;
      ctx.fillStyle = COL.cyan;
      bullets.forEach(b => ctx.fillRect(b.x - 1.5, b.y, 3, 12));
      ctx.shadowColor = COL.red;
      ctx.fillStyle = COL.red;
      ebullets.forEach(b => ctx.fillRect(b.x - 1.5, b.y, 3, 10));
      ctx.shadowBlur = 0;

      // güçlendirmeler
      drops.forEach(d => {
        const col = d.type === 'shield' ? COL.cyan : COL.amber;
        ctx.shadowColor = col; ctx.shadowBlur = 12;
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(d.x, d.y, 9, 0, TAU); ctx.stroke();
        ctx.shadowBlur = 0;
        text(d.type === 'shield' ? 'S' : 'R', d.x, d.y + 1, 11, col, 'center', false);
      });

      // gemi
      if (!over && !(ship.inv > 0 && Math.floor(time * 14) % 2)) {
        ctx.shadowColor = COL.cyan; ctx.shadowBlur = 14;
        ctx.fillStyle = '#071a1f';
        ctx.strokeStyle = COL.cyan; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ship.x, ship.y - ship.h / 2 - 4);
        ctx.lineTo(ship.x + ship.w / 2, ship.y + ship.h / 2);
        ctx.lineTo(ship.x, ship.y + ship.h / 2 - 5);
        ctx.lineTo(ship.x - ship.w / 2, ship.y + ship.h / 2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0;
        if (ship.shield > 0) {
          ctx.globalAlpha = ship.shield < 2 ? (Math.floor(time * 10) % 2 ? 0.3 : 0.9) : 0.9;
          ctx.strokeStyle = COL.cyan; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(ship.x, ship.y, 26, 0, TAU); ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      drawParticles();
      popups.forEach(p => {
        ctx.globalAlpha = clamp(p.life, 0, 1);
        text(p.text, p.x, p.y, 12, p.color);
      });
      ctx.globalAlpha = 1;
      if (banner) {
        ctx.globalAlpha = clamp(banner.t, 0, 1);
        text(banner.text, W / 2, H / 2 - 40, 34, COL.cyan);
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      if (over) overlay('SİSTEM ÇÖKTÜ', `Skor ${score} · Dalga ${wave} · R / Enter: yeniden · Esc: çık`, COL.red);
      else if (paused) overlay('DURAKLATILDI', 'P: devam · Esc: çık', COL.cyan);
    }

    function key(k) {
      if (k === 'p') { if (!over) paused = !paused; }
      else if (k === 'r' || (k === 'enter' && over)) reset();
    }
    function tap() { if (over) reset(); }

    return {
      title: 'SPACE BREACH', levelLabel: 'DALGA',
      help: 'A/D veya ◄ ► : hareket · Boşluk / W : ateş · P: duraklat · R: yeniden · Esc: çık · Mobil: sürükle (otomatik ateş)',
      reset, update, draw, key, tap
    };
  }

  /* ==========================================================
     ÇEKİRDEK: modal, döngü, giriş
     ========================================================== */
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (game) { game.update(dt); game.draw(); }
  }

  const GAME_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 'a', 's', 'd', 'p', 'r', 'enter'];
  function onKeyDown(e) {
    if (!isOpen) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'q') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (GAME_KEYS.includes(k)) e.preventDefault();
    held.add(k);
    if (!e.repeat && game && game.key) game.key(k);
  }

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  function onPtrDown(e) {
    if (!isOpen) return;
    e.preventDefault();
    const p = toLogical(e);
    ptr.down = true; ptr.x = ptr.sx = p.x; ptr.y = ptr.sy = p.y;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
  }
  function onPtrMove(e) {
    if (!isOpen || !ptr.down) return;
    const p = toLogical(e);
    ptr.x = p.x; ptr.y = p.y;
  }
  function onPtrUp() {
    if (!isOpen || !ptr.down) return;
    ptr.down = false;
    const dx = ptr.x - ptr.sx, dy = ptr.y - ptr.sy;
    if (!game) return;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 24) { if (game.swipe) game.swipe(dx, dy); }
    else if (game.tap) game.tap();
  }

  function init() {
    if (inited) return true;
    modal = $('#game-modal');
    canvas = $('#game-canvas');
    if (!modal || !canvas) return false;
    ctx = canvas.getContext('2d');
    hudEl = { title: $('#g-title'), score: $('#g-score'), level: $('#g-level'), levelLabel: $('#g-lvl-label'), high: $('#g-high'), extra: $('#g-extra'), help: $('#g-help') };
    const closeBtn = $('#g-close');
    if (closeBtn) closeBtn.addEventListener('click', close);
    modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('keyup', e => held.delete(e.key.toLowerCase()), true);
    window.addEventListener('blur', () => held.clear());
    canvas.addEventListener('pointerdown', onPtrDown);
    window.addEventListener('pointermove', onPtrMove);
    window.addEventListener('pointerup', onPtrUp);
    window.addEventListener('pointercancel', onPtrUp);
    inited = true;
    return true;
  }

  function start(name, h) {
    if (!init()) { if (h && h.onExit) h.onExit({ score: 0, best: 0, newBest: false }); return; }
    if (isOpen) return;
    hooks = h || {};
    session = { name, start: getBest(name), max: 0 };
    particles.length = 0;
    shake = 0;
    held.clear();
    ptr.down = false;
    Object.keys(hudCache).forEach(k => delete hudCache[k]);
    game = name === 'invaders' ? createInvaders() : createSnake();
    hudEl.title.textContent = game.title;
    hudEl.levelLabel.textContent = game.levelLabel;
    hudEl.help.textContent = game.help;
    modal.hidden = false;
    isOpen = true;
    document.body.classList.add('game-open');
    game.reset();
    last = performance.now();
    raf = requestAnimationFrame(loop);
    try { canvas.focus({ preventScroll: true }); } catch (e) { /* yoksay */ }
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    cancelAnimationFrame(raf);
    commit();
    modal.hidden = true;
    document.body.classList.remove('game-open');
    held.clear();
    ptr.down = false;
    const res = { score: session.max, best: Math.max(session.start, session.max), newBest: session.max > session.start };
    game = null;
    if (hooks.onExit) hooks.onExit(res);
  }

  window.CallahanArcade = { start, close, isOpen: () => isOpen };
})();

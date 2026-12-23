import { readHubData, writeHubData } from './storage.js';

const TANK_BEST_KEY = 'airwall_tank_best';
const GRID = 13;
const TILE = 34;
const SIZE = GRID * TILE; // 442px

// Tile kinds: 0=empty, 1=brick, 2=steel, 3=bush, 4=water, 9=base
const BASE_MAP = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 1, 0, 1, 0, 1, 2, 1, 0, 1, 0, 1, 0],
  [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  [0, 1, 3, 1, 0, 0, 0, 0, 0, 1, 3, 1, 0],
  [0, 0, 3, 0, 0, 1, 2, 1, 0, 0, 3, 0, 0],
  [2, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 2],
  [0, 1, 1, 1, 4, 4, 0, 4, 4, 1, 1, 1, 0],
  [0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
  [0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0],
  [0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0],
  [0, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0],
  [0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 1, 9, 1, 0, 0, 0, 0, 0]
];

const DIRS = {
  up: { dx: 0, dy: -1 },
  right: { dx: 1, dy: 0 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 }
};

export async function mountTankBattle(container, ctx) {
  const { lang } = ctx;
  const zh = lang === 'zh-CN';

  let bestScore = Number(await readHubData(TANK_BEST_KEY, 0)) || 0;
  let map = [];
  let player = null;
  let enemies = [];
  let bullets = [];
  let bursts = [];
  let keysHeld = new Set();
  let padDir = null;
  let score = 0;
  let wave = 1;
  let lives = 3;
  let enemiesLeft = 6;
  let spawnCooldown = 0;
  let paused = false;
  let gameOver = false;
  let rafId = 0;
  let lastTs = 0;

  const layout = document.createElement('div');
  layout.className = 'game-layout';

  const boardCard = document.createElement('div');
  boardCard.className = 'game-canvas-card';
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext('2d');
  boardCard.appendChild(canvas);

  const sidebar = document.createElement('div');
  sidebar.className = 'game-sidebar';

  const statsBox = document.createElement('div');
  statsBox.className = 'game-stat-box';
  const mkRow = (lbl) => {
    const r = document.createElement('div');
    r.className = 'game-stat-row';
    const l = document.createElement('span');
    l.textContent = lbl;
    const v = document.createElement('span');
    v.className = 'game-stat-val';
    r.append(l, v);
    statsBox.appendChild(r);
    return v;
  };
  const scoreVal = mkRow(zh ? '得分' : 'Score');
  const waveVal = mkRow(zh ? '关卡波次' : 'Wave');
  const enemiesVal = mkRow(zh ? '剩余敌坦' : 'Enemies');
  const livesVal = mkRow(zh ? '生命' : 'Lives');
  const bestVal = mkRow(zh ? '最高分' : 'Best');

  const btnRow = document.createElement('div');
  btnRow.style.display = 'flex';
  btnRow.style.gap = '8px';
  const pauseBtn = document.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.className = 'ghost-btn';
  const restartBtn = document.createElement('button');
  restartBtn.type = 'button';
  restartBtn.className = 'primary-btn';
  restartBtn.textContent = zh ? '重新开始' : 'Restart';
  btnRow.append(pauseBtn, restartBtn);

  const dpad = document.createElement('div');
  dpad.className = 'game-dpad';
  const holdPad = (label, dir, col) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'game-dpad-btn';
    b.textContent = label;
    if (col) b.style.gridColumn = col;
    b.addEventListener('pointerdown', () => { padDir = dir; });
    b.addEventListener('pointerup', () => { if (padDir === dir) padDir = null; });
    b.addEventListener('pointerleave', () => { if (padDir === dir) padDir = null; });
    dpad.appendChild(b);
  };
  holdPad('↑', 'up', '2');
  holdPad('←', 'left', '1');
  holdPad('↓', 'down', '2');
  holdPad('→', 'right', '3');
  const firePad = document.createElement('button');
  firePad.type = 'button';
  firePad.className = 'game-dpad-btn';
  firePad.style.gridColumn = '1 / span 3';
  firePad.textContent = zh ? '开火 (Space)' : 'Fire (Space)';
  firePad.addEventListener('click', () => fireBullet(player));
  dpad.appendChild(firePad);

  const hint = document.createElement('p');
  hint.className = 'game-hint';
  hint.textContent = zh
    ? '操作：方向键 / WASD 移动，Space 开火，P 暂停；守住底部核心基地！'
    : 'Keys: Arrows / WASD to drive, Space to fire, P to pause. Defend the base!';

  sidebar.append(statsBox, btnRow, dpad, hint);
  layout.append(boardCard, sidebar);
  container.appendChild(layout);

  function cloneMap() {
    return BASE_MAP.map((row) => [...row]);
  }

  function updateHud() {
    scoreVal.textContent = String(score);
    waveVal.textContent = String(wave);
    enemiesVal.textContent = String(enemiesLeft + enemies.length);
    livesVal.textContent = String(Math.max(0, lives));
    bestVal.textContent = String(bestScore);
    pauseBtn.textContent = paused ? (zh ? '继续' : 'Resume') : (zh ? '暂停' : 'Pause');
  }

  function createPlayer() {
    return {
      id: 'player',
      x: 4 * TILE + 3,
      y: 12 * TILE + 3,
      size: TILE - 6,
      dir: 'up',
      speed: 132,
      cooldown: 0,
      shield: 2.2
    };
  }

  function initWave(resetAll = false) {
    if (resetAll) {
      map = cloneMap();
      score = 0;
      wave = 1;
      lives = 3;
      gameOver = false;
      paused = false;
    } else {
      map = cloneMap();
    }
    player = createPlayer();
    enemies = [];
    bullets = [];
    bursts = [];
    enemiesLeft = 5 + wave * 2;
    spawnCooldown = 0.3;
    updateHud();
  }

  function tankHitsMap(nx, ny, sz) {
    if (nx < 0 || ny < 0 || nx + sz > SIZE || ny + sz > SIZE) return true;
    const minC = Math.floor(nx / TILE);
    const maxC = Math.floor((nx + sz - 1) / TILE);
    const minR = Math.floor(ny / TILE);
    const maxR = Math.floor((ny + sz - 1) / TILE);
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const t = map[r]?.[c];
        if (t === 1 || t === 2 || t === 4 || t === 9) return true;
      }
    }
    return false;
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function spawnEnemy() {
    if (enemiesLeft <= 0 || enemies.length >= 4) return;
    const slots = [0, 6 * TILE + 3, 12 * TILE + 3];
    const x = slots[Math.floor(Math.random() * slots.length)];
    const y = 3;
    const sz = TILE - 6;
    if (rectsOverlap(x, y, sz, sz, player.x, player.y, player.size, player.size)) return;
    if (enemies.some((e) => rectsOverlap(x, y, sz, sz, e.x, e.y, e.size, e.size))) return;
    enemiesLeft--;
    const fast = Math.random() < Math.min(0.45, wave * 0.1);
    enemies.push({
      id: `en-${Date.now()}-${Math.random()}`,
      x,
      y,
      size: sz,
      dir: 'down',
      speed: fast ? 115 : 85,
      color: fast ? '#f97316' : '#ef4444',
      cooldown: 0.9,
      turnTimer: 1.2 + Math.random() * 1.4
    });
    updateHud();
  }

  function fireBullet(actor) {
    if (!actor || paused || gameOver || actor.cooldown > 0) return;
    const activeOwned = bullets.filter((b) => b.owner === actor.id).length;
    if (actor.id === 'player' && activeOwned >= 2) return;
    if (actor.id !== 'player' && activeOwned >= 1) return;

    const d = DIRS[actor.dir];
    bullets.push({
      owner: actor.id,
      x: actor.x + actor.size / 2 + d.dx * (actor.size / 2) - 3,
      y: actor.y + actor.size / 2 + d.dy * (actor.size / 2) - 3,
      size: 6,
      dx: d.dx,
      dy: d.dy,
      speed: actor.id === 'player' ? 320 : 255
    });
    actor.cooldown = actor.id === 'player' ? 0.28 : 1.05;
  }

  function moveTank(tank, dir, dt, others) {
    const d = DIRS[dir];
    tank.dir = dir;
    const nx = tank.x + d.dx * tank.speed * dt;
    const ny = tank.y + d.dy * tank.speed * dt;
    if (tankHitsMap(nx, ny, tank.size)) return false;
    if (others.some((o) => o !== tank && rectsOverlap(nx, ny, tank.size, tank.size, o.x, o.y, o.size, o.size))) {
      return false;
    }
    tank.x = nx;
    tank.y = ny;
    return true;
  }

  function addBurst(x, y, color = '#facc15') {
    bursts.push({ x, y, life: 0.26, color });
  }

  function readInputDir() {
    if (padDir) return padDir;
    if (keysHeld.has('ArrowUp') || keysHeld.has('w') || keysHeld.has('W')) return 'up';
    if (keysHeld.has('ArrowDown') || keysHeld.has('s') || keysHeld.has('S')) return 'down';
    if (keysHeld.has('ArrowLeft') || keysHeld.has('a') || keysHeld.has('A')) return 'left';
    if (keysHeld.has('ArrowRight') || keysHeld.has('d') || keysHeld.has('D')) return 'right';
    return null;
  }

  function update(dt) {
    if (paused || gameOver) return;

    if (player.cooldown > 0) player.cooldown -= dt;
    if (player.shield > 0) player.shield -= dt;

    const dir = readInputDir();
    if (dir) moveTank(player, dir, dt, enemies);
    if (keysHeld.has(' ')) fireBullet(player);

    spawnCooldown -= dt;
    if (spawnCooldown <= 0) {
      spawnEnemy();
      spawnCooldown = 2.0;
    }

    const dirKeys = ['up', 'down', 'left', 'right'];
    for (const en of enemies) {
      if (en.cooldown > 0) en.cooldown -= dt;
      en.turnTimer -= dt;
      const moved = moveTank(en, en.dir, dt, [player, ...enemies]);
      if (!moved || en.turnTimer <= 0) {
        en.dir = Math.random() < 0.45 ? 'down' : dirKeys[Math.floor(Math.random() * 4)];
        en.turnTimer = 0.8 + Math.random() * 1.5;
      }
      if (en.cooldown <= 0 && Math.random() < 0.04) fireBullet(en);
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.dx * b.speed * dt;
      b.y += b.dy * b.speed * dt;

      if (b.x < 0 || b.y < 0 || b.x + b.size > SIZE || b.y + b.size > SIZE) {
        bullets.splice(i, 1);
        continue;
      }

      const c = Math.floor((b.x + b.size / 2) / TILE);
      const r = Math.floor((b.y + b.size / 2) / TILE);
      const tile = map[r]?.[c];
      if (tile === 1) {
        map[r][c] = 0;
        addBurst(c * TILE + TILE / 2, r * TILE + TILE / 2, '#fb923c');
        bullets.splice(i, 1);
        continue;
      }
      if (tile === 2) {
        addBurst(b.x, b.y, '#e2e8f0');
        bullets.splice(i, 1);
        continue;
      }
      if (tile === 9) {
        map[r][c] = 0;
        addBurst(c * TILE + TILE / 2, r * TILE + TILE / 2, '#f87171');
        bullets.splice(i, 1);
        gameOver = true;
        updateHud();
        continue;
      }

      if (b.owner === 'player') {
        const hitIdx = enemies.findIndex((e) => rectsOverlap(b.x, b.y, b.size, b.size, e.x, e.y, e.size, e.size));
        if (hitIdx !== -1) {
          const hit = enemies[hitIdx];
          addBurst(hit.x + hit.size / 2, hit.y + hit.size / 2, '#facc15');
          enemies.splice(hitIdx, 1);
          bullets.splice(i, 1);
          score += 100;
          if (score > bestScore) {
            bestScore = score;
            writeHubData(TANK_BEST_KEY, bestScore);
          }
          if (enemiesLeft === 0 && enemies.length === 0) {
            wave++;
            initWave(false);
            return;
          }
          updateHud();
          continue;
        }
      } else if (rectsOverlap(b.x, b.y, b.size, b.size, player.x, player.y, player.size, player.size)) {
        bullets.splice(i, 1);
        if (player.shield <= 0) {
          lives--;
          addBurst(player.x + player.size / 2, player.y + player.size / 2, '#38bdf8');
          if (lives <= 0) {
            gameOver = true;
          } else {
            player = createPlayer();
          }
          updateHud();
        }
        continue;
      }

      // Bullet-vs-bullet interception
      const otherBIdx = bullets.findIndex((ob, idx) => idx !== i && ob.owner !== b.owner && rectsOverlap(b.x, b.y, b.size, b.size, ob.x, ob.y, ob.size, ob.size));
      if (otherBIdx !== -1) {
        addBurst(b.x, b.y, '#ffffff');
        const hi = Math.max(i, otherBIdx);
        const lo = Math.min(i, otherBIdx);
        bullets.splice(hi, 1);
        bullets.splice(lo, 1);
        i = Math.min(i, lo);
      }
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      bursts[i].life -= dt;
      if (bursts[i].life <= 0) bursts.splice(i, 1);
    }
  }

  function drawTank(t, bodyColor) {
    g.save();
    g.translate(t.x + t.size / 2, t.y + t.size / 2);
    const angle = t.dir === 'up' ? 0 : t.dir === 'right' ? Math.PI / 2 : t.dir === 'down' ? Math.PI : -Math.PI / 2;
    g.rotate(angle);
    g.fillStyle = bodyColor;
    g.fillRect(-t.size / 2 + 2, -t.size / 2 + 3, t.size - 4, t.size - 6);
    g.fillStyle = '#0f172a';
    g.fillRect(-t.size / 2, -t.size / 2 + 1, 5, t.size - 2);
    g.fillRect(t.size / 2 - 5, -t.size / 2 + 1, 5, t.size - 2);
    g.fillStyle = '#f8fafc';
    g.fillRect(-2, -t.size / 2 - 4, 4, t.size / 2);
    g.restore();

    if (t.shield > 0) {
      g.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(t.x + t.size / 2, t.y + t.size / 2, t.size * 0.65, 0, Math.PI * 2);
      g.stroke();
    }
  }

  function draw() {
    g.fillStyle = '#0a0f1d';
    g.fillRect(0, 0, SIZE, SIZE);

    // Non-foliage tiles
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const t = map[r][c];
        const x = c * TILE;
        const y = r * TILE;
        if (t === 1) {
          g.fillStyle = '#b45309';
          g.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
          g.fillStyle = '#d97706';
          g.fillRect(x + 3, y + 3, TILE / 2 - 4, TILE / 2 - 4);
          g.fillRect(x + TILE / 2 + 1, y + TILE / 2 + 1, TILE / 2 - 4, TILE / 2 - 4);
        } else if (t === 2) {
          g.fillStyle = '#94a3b8';
          g.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
          g.fillStyle = '#e2e8f0';
          g.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
        } else if (t === 4) {
          g.fillStyle = '#0284c7';
          g.fillRect(x, y, TILE, TILE);
        } else if (t === 9) {
          g.fillStyle = '#38bdf8';
          g.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
          g.fillStyle = '#facc15';
          g.beginPath();
          g.arc(x + TILE / 2, y + TILE / 2, 7, 0, Math.PI * 2);
          g.fill();
        }
      }
    }

    drawTank(player, '#38bdf8');
    for (const en of enemies) drawTank(en, en.color);

    g.fillStyle = '#f8fafc';
    for (const b of bullets) {
      g.fillRect(b.x, b.y, b.size, b.size);
    }

    // Foliage overlay
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        if (map[r][c] === 3) {
          g.fillStyle = 'rgba(34, 197, 94, 0.72)';
          g.fillRect(c * TILE + 2, r * TILE + 2, TILE - 4, TILE - 4);
        }
      }
    }

    for (const br of bursts) {
      g.fillStyle = br.color;
      g.globalAlpha = Math.max(0, br.life / 0.26);
      g.beginPath();
      g.arc(br.x, br.y, (0.3 - br.life) * 65, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }

    if (paused || gameOver) {
      g.fillStyle = 'rgba(6, 10, 22, 0.7)';
      g.fillRect(0, 0, SIZE, SIZE);
      g.fillStyle = '#f8fafc';
      g.font = 'bold 22px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(
        gameOver ? (zh ? '基地失守 · 游戏结束' : 'Game Over') : (zh ? '已暂停' : 'Paused'),
        SIZE / 2,
        SIZE / 2
      );
    }
  }

  function loop(ts = 0) {
    const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
    lastTs = ts;
    update(dt);
    draw();
    rafId = requestAnimationFrame(loop);
  }

  const onKeyDown = (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (e.key === 'p' || e.key === 'P') {
      if (!gameOver) {
        paused = !paused;
        updateHud();
      }
      return;
    }
    keysHeld.add(e.key);
  };

  const onKeyUp = (e) => {
    keysHeld.delete(e.key);
  };

  pauseBtn.addEventListener('click', () => {
    if (gameOver) return;
    paused = !paused;
    updateHud();
  });
  restartBtn.addEventListener('click', () => initWave(true));
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  initWave(true);
  rafId = requestAnimationFrame(loop);

  return {
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    }
  };
}

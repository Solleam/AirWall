import { readHubData, writeHubData } from './storage.js';

const TETRIS_BEST_KEY = 'airwall_tetris_best';
const COLS = 10;
const ROWS = 20;
const CELL = 26;

const SHAPES = {
  I: { color: '#38bdf8', matrix: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]] },
  O: { color: '#facc15', matrix: [[1,1],[1,1]] },
  T: { color: '#a855f7', matrix: [[0,1,0],[1,1,1],[0,0,0]] },
  S: { color: '#4ade80', matrix: [[0,1,1],[1,1,0],[0,0,0]] },
  Z: { color: '#f87171', matrix: [[1,1,0],[0,1,1],[0,0,0]] },
  J: { color: '#60a5fa', matrix: [[1,0,0],[1,1,1],[0,0,0]] },
  L: { color: '#fb923c', matrix: [[0,0,1],[1,1,1],[0,0,0]] }
};

function rotateMatrix(mat) {
  const n = mat.length;
  const out = Array.from({ length: n }, () => Array(n).fill(0));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      out[x][n - 1 - y] = mat[y][x];
    }
  }
  return out;
}

export async function mountTetris(container, ctx) {
  const { lang } = ctx;
  const zh = lang === 'zh-CN';

  let bestScore = Number(await readHubData(TETRIS_BEST_KEY, 0)) || 0;
  let board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  let bag = [];
  let current = null;
  let nextType = null;
  let holdType = null;
  let holdUsed = false;
  let score = 0;
  let lines = 0;
  let level = 1;
  let paused = false;
  let gameOver = false;
  let dropCounter = 0;
  let lastTime = 0;
  let rafId = 0;

  const layout = document.createElement('div');
  layout.className = 'game-layout';

  const boardCard = document.createElement('div');
  boardCard.className = 'game-canvas-card';
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = COLS * CELL;
  canvas.height = ROWS * CELL;
  const g = canvas.getContext('2d');
  boardCard.appendChild(canvas);

  const sidebar = document.createElement('div');
  sidebar.className = 'game-sidebar';

  const nextBox = document.createElement('div');
  nextBox.className = 'game-stat-box';
  const nextLabel = document.createElement('div');
  nextLabel.className = 'game-stat-row';
  nextLabel.textContent = zh ? '下一个方块' : 'Next Piece';
  const nextCanvas = document.createElement('canvas');
  nextCanvas.width = 96;
  nextCanvas.height = 76;
  nextCanvas.style.alignSelf = 'center';
  const ng = nextCanvas.getContext('2d');
  nextBox.append(nextLabel, nextCanvas);

  const statsBox = document.createElement('div');
  statsBox.className = 'game-stat-box';
  const mkRow = (labelText) => {
    const row = document.createElement('div');
    row.className = 'game-stat-row';
    const l = document.createElement('span');
    l.textContent = labelText;
    const v = document.createElement('span');
    v.className = 'game-stat-val';
    row.append(l, v);
    statsBox.appendChild(row);
    return v;
  };
  const scoreVal = mkRow(zh ? '得分' : 'Score');
  const linesVal = mkRow(zh ? '消行' : 'Lines');
  const levelVal = mkRow(zh ? '等级' : 'Level');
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
  const mkPad = (text, fn, col = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'game-dpad-btn';
    b.textContent = text;
    if (col) b.style.gridColumn = col;
    b.addEventListener('click', fn);
    dpad.appendChild(b);
  };
  mkPad('↻', () => playerRotate(), '2');
  mkPad('←', () => playerMove(-1), '1');
  mkPad('↓', () => playerDrop(), '2');
  mkPad('→', () => playerMove(1), '3');
  mkPad(zh ? '直落 (Space)' : 'Drop', () => hardDrop(), '1 / span 3');

  const hint = document.createElement('p');
  hint.className = 'game-hint';
  hint.textContent = zh
    ? '操作：← → 移动，↑ 旋转，↓ 加速，Space 硬降落，C 暂存，P 暂停'
    : 'Keys: ← → Move, ↑ Rotate, ↓ Soft drop, Space Hard drop, C Hold, P Pause';

  sidebar.append(nextBox, statsBox, btnRow, dpad, hint);
  layout.append(boardCard, sidebar);
  container.appendChild(layout);

  function refillBag() {
    const keys = Object.keys(SHAPES);
    for (let i = keys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [keys[i], keys[j]] = [keys[j], keys[i]];
    }
    bag.push(...keys);
  }

  function pullType() {
    if (bag.length === 0) refillBag();
    return bag.pop();
  }

  function collides(piece, b = board) {
    const m = piece.matrix;
    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < m[y].length; x++) {
        if (!m[y][x]) continue;
        const bx = piece.x + x;
        const by = piece.y + y;
        if (bx < 0 || bx >= COLS || by >= ROWS) return true;
        if (by >= 0 && b[by][bx]) return true;
      }
    }
    return false;
  }

  function spawnPiece(typeOverride = null) {
    const type = typeOverride || nextType || pullType();
    if (!typeOverride) nextType = pullType();
    const matrix = SHAPES[type].matrix.map((r) => [...r]);
    current = {
      type,
      color: SHAPES[type].color,
      matrix,
      x: Math.floor(COLS / 2) - Math.ceil(matrix[0].length / 2),
      y: -1
    };
    holdUsed = false;
    if (collides(current)) {
      gameOver = true;
    }
    drawNext();
  }

  function mergePiece() {
    const m = current.matrix;
    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < m[y].length; x++) {
        if (m[y][x]) {
          const by = current.y + y;
          if (by < 0) {
            gameOver = true;
            return;
          }
          board[by][current.x + x] = current.color;
        }
      }
    }
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (board[y].every(Boolean)) {
        board.splice(y, 1);
        board.unshift(Array(COLS).fill(null));
        cleared++;
        y++;
      }
    }
    if (cleared > 0) {
      const pts = [0, 100, 300, 500, 800][cleared] || 800;
      score += pts * level;
      lines += cleared;
      level = Math.floor(lines / 10) + 1;
      if (score > bestScore) {
        bestScore = score;
        writeHubData(TETRIS_BEST_KEY, bestScore);
      }
    }
    updateStats();
  }

  function playerMove(dir) {
    if (paused || gameOver || !current) return;
    current.x += dir;
    if (collides(current)) current.x -= dir;
  }

  function playerRotate() {
    if (paused || gameOver || !current) return;
    const prev = current.matrix;
    current.matrix = rotateMatrix(prev);
    const kicks = [0, -1, 1, -2, 2];
    const origX = current.x;
    for (const offset of kicks) {
      current.x = origX + offset;
      if (!collides(current)) return;
    }
    current.x = origX;
    current.matrix = prev;
  }

  function playerDrop() {
    if (paused || gameOver || !current) return;
    current.y++;
    if (collides(current)) {
      current.y--;
      mergePiece();
      if (!gameOver) spawnPiece();
    }
    dropCounter = 0;
  }

  function hardDrop() {
    if (paused || gameOver || !current) return;
    let dist = 0;
    while (!collides({ ...current, y: current.y + 1 })) {
      current.y++;
      dist++;
    }
    score += dist * 2;
    if (score > bestScore) {
      bestScore = score;
      writeHubData(TETRIS_BEST_KEY, bestScore);
    }
    mergePiece();
    if (!gameOver) spawnPiece();
    dropCounter = 0;
  }

  function holdPiece() {
    if (paused || gameOver || !current || holdUsed) return;
    const curType = current.type;
    if (holdType) {
      const swap = holdType;
      holdType = curType;
      spawnPiece(swap);
    } else {
      holdType = curType;
      spawnPiece();
    }
    holdUsed = true;
  }

  function updateStats() {
    scoreVal.textContent = String(score);
    linesVal.textContent = String(lines);
    levelVal.textContent = String(level);
    bestVal.textContent = String(bestScore);
    pauseBtn.textContent = paused ? (zh ? '继续' : 'Resume') : (zh ? '暂停' : 'Pause');
  }

  function drawCell(ctx2d, x, y, size, color, alpha = 1) {
    ctx2d.save();
    ctx2d.globalAlpha = alpha;
    ctx2d.fillStyle = color;
    ctx2d.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
    ctx2d.fillStyle = 'rgba(255,255,255,0.22)';
    ctx2d.fillRect(x * size + 2, y * size + 2, size - 4, 4);
    ctx2d.restore();
  }

  function drawNext() {
    ng.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (!nextType) return;
    const spec = SHAPES[nextType];
    const sz = 18;
    const ox = (nextCanvas.width - spec.matrix[0].length * sz) / 2;
    const oy = (nextCanvas.height - spec.matrix.length * sz) / 2;
    for (let y = 0; y < spec.matrix.length; y++) {
      for (let x = 0; x < spec.matrix[y].length; x++) {
        if (spec.matrix[y][x]) {
          ng.fillStyle = spec.color;
          ng.fillRect(ox + x * sz + 1, oy + y * sz + 1, sz - 2, sz - 2);
        }
      }
    }
  }

  function draw() {
    g.fillStyle = '#0b1020';
    g.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid lines
    g.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    g.lineWidth = 1;
    for (let x = 1; x < COLS; x++) {
      g.beginPath();
      g.moveTo(x * CELL, 0);
      g.lineTo(x * CELL, canvas.height);
      g.stroke();
    }
    for (let y = 1; y < ROWS; y++) {
      g.beginPath();
      g.moveTo(0, y * CELL);
      g.lineTo(canvas.width, y * CELL);
      g.stroke();
    }

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (board[y][x]) drawCell(g, x, y, CELL, board[y][x]);
      }
    }

    if (current && !gameOver) {
      // Ghost piece preview
      let ghostY = current.y;
      while (!collides({ ...current, y: ghostY + 1 })) ghostY++;
      const m = current.matrix;
      for (let y = 0; y < m.length; y++) {
        for (let x = 0; x < m[y].length; x++) {
          if (m[y][x] && ghostY + y >= 0) {
            drawCell(g, current.x + x, ghostY + y, CELL, current.color, 0.22);
          }
          if (m[y][x] && current.y + y >= 0) {
            drawCell(g, current.x + x, current.y + y, CELL, current.color, 1);
          }
        }
      }
    }

    if (paused || gameOver) {
      g.fillStyle = 'rgba(6, 10, 22, 0.68)';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = '#f8fafc';
      g.font = 'bold 20px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(
        gameOver ? (zh ? '游戏结束' : 'Game Over') : (zh ? '已暂停' : 'Paused'),
        canvas.width / 2,
        canvas.height / 2
      );
    }
  }

  function loop(time = 0) {
    const dt = time - lastTime;
    lastTime = time;
    if (!paused && !gameOver) {
      dropCounter += dt;
      const interval = Math.max(110, 820 - (level - 1) * 70);
      if (dropCounter > interval) playerDrop();
    }
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function resetGame() {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    bag = [];
    nextType = pullType();
    holdType = null;
    score = 0;
    lines = 0;
    level = 1;
    paused = false;
    gameOver = false;
    dropCounter = 0;
    spawnPiece();
    updateStats();
  }

  const onKeyDown = (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') playerMove(-1);
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') playerMove(1);
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') playerDrop();
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'x') playerRotate();
    else if (e.key === ' ') hardDrop();
    else if (e.key === 'c' || e.key === 'C') holdPiece();
    else if (e.key === 'p' || e.key === 'P') {
      if (!gameOver) {
        paused = !paused;
        updateStats();
      }
    }
  };

  pauseBtn.addEventListener('click', () => {
    if (gameOver) return;
    paused = !paused;
    updateStats();
  });
  restartBtn.addEventListener('click', resetGame);
  window.addEventListener('keydown', onKeyDown);

  resetGame();
  rafId = requestAnimationFrame(loop);

  return {
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    }
  };
}

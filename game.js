const GRID = 20;
const CELL = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cell')) || 24;
const W = GRID * CELL;
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = W;

const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const finalScore = document.getElementById('final-score');
const startBtn = document.getElementById('start-btn');

const GREEN = '#00ff41';
const GREEN_DIM = '#00cc33';
const GREEN_DARK = '#004d14';
const GREEN_FAINT = '#011a05';
const RED = '#ff2244';
const AMBER = '#ffaa00';
const BG = '#020802';

let snake, dir, nextDir, food, score, best, level, speed, loop, alive, paused;

best = parseInt(localStorage.getItem('snake_best') || '0');
bestEl.textContent = best;

function init() {
  snake = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  dir = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  score = 0;
  level = 1;
  speed = 220;
  alive = true;
  paused = false;
  scoreEl.textContent = 0;
  levelEl.textContent = 1;
  spawnFood();
}

function spawnFood() {
  let pos;
  do {
    pos = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  food = pos;
}

function step() {
  if (!alive || paused) return;

  dir = { ...nextDir };
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  // Wall collision
  if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) {
    return die();
  }
  // Self collision
  if (snake.some(s => s.x === head.x && s.y === head.y)) {
    return die();
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += level * 10;
    scoreEl.textContent = score;
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      localStorage.setItem('snake_best', best);
    }
    // Level up every 5 food
    if (score % (5 * level * 10) === 0) {
      level = Math.min(level + 1, 10);
      levelEl.textContent = level;
      speed = Math.max(80, 220 - (level - 1) * 15);
      clearInterval(loop);
      loop = setInterval(step, speed);
    }
    spawnFood();
  } else {
    snake.pop();
  }

  draw();
}

function die() {
  alive = false;
  clearInterval(loop);
  // Flash effect
  let flashes = 0;
  const flash = setInterval(() => {
    drawDead(flashes % 2 === 0);
    flashes++;
    if (flashes > 5) {
      clearInterval(flash);
      showOverlay(true);
    }
  }, 120);
}

function draw() {
  // Background
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, W);

  // Grid dots
  ctx.fillStyle = GREEN_FAINT;
  for (let x = 0; x < GRID; x++) {
    for (let y = 0; y < GRID; y++) {
      ctx.fillRect(x * CELL + CELL / 2 - 1, y * CELL + CELL / 2 - 1, 1, 1);
    }
  }

  // Food — pulsing circle
  const t = Date.now() / 400;
  const pulse = 0.8 + 0.2 * Math.sin(t);
  ctx.save();
  ctx.shadowColor = AMBER;
  ctx.shadowBlur = 12 * pulse;
  ctx.fillStyle = AMBER;
  const fx = food.x * CELL + CELL / 2;
  const fy = food.y * CELL + CELL / 2;
  const fr = (CELL * 0.28) * pulse;
  ctx.beginPath();
  ctx.arc(fx, fy, fr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Snake body
  snake.forEach((seg, i) => {
    const isHead = i === 0;
    const alpha = isHead ? 1 : Math.max(0.35, 1 - i * 0.02);
    const pad = isHead ? 2 : 3;
    ctx.save();
    ctx.shadowColor = GREEN;
    ctx.shadowBlur = isHead ? 14 : 6;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = isHead ? GREEN : GREEN_DIM;
    ctx.fillRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2);
    // Inner highlight on head
    if (isHead) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, (CELL - pad * 2) * 0.4);
    }
    ctx.restore();
  });
}

function drawDead(lit) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, W);
  snake.forEach(seg => {
    ctx.fillStyle = lit ? RED : '#330010';
    ctx.shadowColor = lit ? RED : 'transparent';
    ctx.shadowBlur = lit ? 10 : 0;
    ctx.fillRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4);
  });
}

function showOverlay(isDead) {
  overlay.classList.remove('hidden');
  if (isDead) {
    overlayTitle.textContent = 'GAME OVER';
    overlayTitle.className = 'overlay-title dead';
    overlayScore.style.display = 'block';
    finalScore.textContent = score;
    startBtn.textContent = '[ PLAY AGAIN ]';
  } else {
    overlayTitle.textContent = 'SNAKE';
    overlayTitle.className = 'overlay-title';
    overlayScore.style.display = 'none';
    startBtn.textContent = '[ PRESS START ]';
  }
}

function startGame() {
  overlay.classList.add('hidden');
  init();
  clearInterval(loop);
  loop = setInterval(step, speed);
  // Keep food pulsing
  requestAnimationFrame(function pulse() {
    if (alive && !paused) draw();
    requestAnimationFrame(pulse);
  });
}

// Controls
const dirMap = {
  ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 },
};

document.addEventListener('keydown', e => {
  if (e.key === 'p' || e.key === 'P') {
    if (!alive) return;
    paused = !paused;
    return;
  }
  const d = dirMap[e.key];
  if (!d) return;
  e.preventDefault();
  // Prevent reversing
  if (d.x !== -dir.x || d.y !== -dir.y) nextDir = d;
});

// D-pad
document.querySelectorAll('.dpad-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const map = { UP: { x: 0, y: -1 }, DOWN: { x: 0, y: 1 }, LEFT: { x: -1, y: 0 }, RIGHT: { x: 1, y: 0 } };
    const d = map[btn.dataset.dir];
    if (d && (d.x !== -dir.x || d.y !== -dir.y)) nextDir = d;
  });
});

startBtn.addEventListener('click', startGame);

// Initial draw
ctx.fillStyle = BG;
ctx.fillRect(0, 0, W, W);
ctx.fillStyle = GREEN_FAINT;
for (let x = 0; x < GRID; x++) for (let y = 0; y < GRID; y++)
  ctx.fillRect(x * CELL + CELL / 2 - 1, y * CELL + CELL / 2 - 1, 1, 1);


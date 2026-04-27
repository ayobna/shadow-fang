const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const dangerEl = document.querySelector("#danger");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlayTitle");
const overlayText = document.querySelector("#overlayText");
const startBtn = document.querySelector("#startBtn");
const pauseBtn = document.querySelector("#pauseBtn");
const restartBtn = document.querySelector("#restartBtn");
const arenaWrap = document.querySelector(".arena-wrap");

const grid = 24;
const tile = canvas.width / grid;
const bestKey = "shadow-fang-best";

let snake;
let food;
let traps;
let direction;
let nextDirection;
let score;
let best = Number(localStorage.getItem(bestKey) || 0);
let danger;
let tickMs;
let lastTick;
let rafId;
let running = false;
let paused = false;
let gameOver = false;
let pulse = 0;

bestEl.textContent = best;

function resetGame() {
  snake = [
    { x: 11, y: 12 },
    { x: 10, y: 12 },
    { x: 9, y: 12 }
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  danger = 1;
  tickMs = 118;
  traps = [];
  food = randomFreeCell();
  lastTick = 0;
  paused = false;
  gameOver = false;
  updateHud();
  draw();
}

function randomFreeCell() {
  let cell;
  do {
    cell = {
      x: Math.floor(Math.random() * grid),
      y: Math.floor(Math.random() * grid)
    };
  } while (
    snake?.some(part => sameCell(part, cell)) ||
    traps?.some(trap => sameCell(trap, cell))
  );
  return cell;
}

function sameCell(a, b) {
  return a.x === b.x && a.y === b.y;
}

function updateHud() {
  scoreEl.textContent = score;
  bestEl.textContent = best;
  dangerEl.textContent = danger;
}

function startGame() {
  if (gameOver || !snake) resetGame();
  running = true;
  paused = false;
  overlay.classList.add("hidden");
  pauseBtn.textContent = "إيقاف";
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
}

function pauseGame() {
  if (!running || gameOver) return;
  paused = !paused;
  pauseBtn.textContent = paused ? "متابعة" : "إيقاف";
  if (paused) {
    showOverlay("الصمت مؤقت فقط", "اضغط متابعة عندما تكون مستعدًا للعودة إلى الظلام.", "متابعة");
  } else {
    overlay.classList.add("hidden");
    lastTick = performance.now();
    rafId = requestAnimationFrame(loop);
  }
}

function showOverlay(title, text, buttonText) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  startBtn.textContent = buttonText;
  overlay.classList.remove("hidden");
}

function loop(time) {
  if (!running || paused) return;
  pulse += 0.035;
  if (time - lastTick >= tickMs) {
    step();
    lastTick = time;
  }
  draw();
  rafId = requestAnimationFrame(loop);
}

function step() {
  direction = nextDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  if (
    head.x < 0 ||
    head.x >= grid ||
    head.y < 0 ||
    head.y >= grid ||
    snake.some(part => sameCell(part, head)) ||
    traps.some(trap => sameCell(trap, head))
  ) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (sameCell(head, food)) {
    score += 10 + danger * 3;
    best = Math.max(best, score);
    localStorage.setItem(bestKey, best);
    danger = Math.min(9, 1 + Math.floor(score / 45));
    tickMs = Math.max(54, 118 - danger * 8 - Math.floor(score / 30));
    addTrap();
    food = randomFreeCell();
    flashArena();
  } else {
    snake.pop();
  }

  updateHud();
}

function addTrap() {
  const trapCount = Math.min(34, 4 + danger * 3);
  while (traps.length < trapCount) {
    traps.push(randomFreeCell());
  }
  if (Math.random() > 0.48 && traps.length > 5) {
    traps.shift();
  }
}

function endGame() {
  running = false;
  gameOver = true;
  cancelAnimationFrame(rafId);
  flashArena();
  showOverlay("انتهت المطاردة", `وصلت إلى ${score} نقطة. الظلام أصبح أسرع في المرة القادمة.`, "حاول مجددًا");
}

function flashArena() {
  arenaWrap.classList.remove("shake");
  void arenaWrap.offsetWidth;
  arenaWrap.classList.add("shake");
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  drawFood();
  drawTraps();
  drawSnake();
  drawDarkness();
}

function drawBackground() {
  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255,255,255,0.045)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= grid; i++) {
    const p = i * tile;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, canvas.height);
    ctx.moveTo(0, p);
    ctx.lineTo(canvas.width, p);
    ctx.stroke();
  }
}

function drawFood() {
  const cx = food.x * tile + tile / 2;
  const cy = food.y * tile + tile / 2;
  const glow = 9 + Math.sin(pulse * 4) * 3;
  const gradient = ctx.createRadialGradient(cx, cy, 2, cx, cy, tile);
  gradient.addColorStop(0, "#fff2c8");
  gradient.addColorStop(0.28, "#ff3358");
  gradient.addColorStop(1, "rgba(255,51,88,0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(cx, cy, tile * 0.64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff3358";
  ctx.beginPath();
  ctx.arc(cx, cy, glow, 0, Math.PI * 2);
  ctx.fill();
}

function drawTraps() {
  traps.forEach((trap, index) => {
    const x = trap.x * tile;
    const y = trap.y * tile;
    const flicker = Math.sin(pulse * 5 + index) * 0.16 + 0.84;
    ctx.fillStyle = `rgba(255, 51, 88, ${0.72 * flicker})`;
    ctx.beginPath();
    ctx.moveTo(x + tile / 2, y + 5);
    ctx.lineTo(x + tile - 5, y + tile - 5);
    ctx.lineTo(x + 5, y + tile - 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.stroke();
  });
}

function drawSnake() {
  snake.forEach((part, index) => {
    const x = part.x * tile + 3;
    const y = part.y * tile + 3;
    const size = tile - 6;
    const isHead = index === 0;
    ctx.fillStyle = isHead ? "#32e6d3" : `rgba(50, 230, 211, ${Math.max(0.34, 1 - index * 0.045)})`;
    ctx.shadowColor = isHead ? "#32e6d3" : "transparent";
    ctx.shadowBlur = isHead ? 18 : 0;
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, isHead ? 8 : 5);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (isHead) {
      ctx.fillStyle = "#071014";
      const eyeOffsetX = direction.x === 0 ? 7 : direction.x > 0 ? 16 : 8;
      const eyeOffsetY = direction.y === 0 ? 8 : direction.y > 0 ? 16 : 7;
      ctx.beginPath();
      ctx.arc(x + eyeOffsetX, y + eyeOffsetY, 3, 0, Math.PI * 2);
      ctx.arc(x + eyeOffsetX, y + eyeOffsetY + 10, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawDarkness() {
  const head = snake[0];
  const cx = head.x * tile + tile / 2;
  const cy = head.y * tile + tile / 2;
  const radius = Math.max(130, 245 - danger * 12);
  const gradient = ctx.createRadialGradient(cx, cy, 30, cx, cy, radius);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(0.72, "rgba(0,0,0,0.38)");
  gradient.addColorStop(1, "rgba(0,0,0,0.88)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function setDirection(next) {
  if (next.x + direction.x === 0 && next.y + direction.y === 0) return;
  nextDirection = next;
}

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();
  const keys = ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " "];
  if (keys.includes(key)) event.preventDefault();

  if (key === "arrowup" || key === "w") setDirection({ x: 0, y: -1 });
  if (key === "arrowdown" || key === "s") setDirection({ x: 0, y: 1 });
  if (key === "arrowleft" || key === "a") setDirection({ x: -1, y: 0 });
  if (key === "arrowright" || key === "d") setDirection({ x: 1, y: 0 });
  if (key === " ") pauseGame();
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", pauseGame);
restartBtn.addEventListener("click", () => {
  resetGame();
  startGame();
});

resetGame();

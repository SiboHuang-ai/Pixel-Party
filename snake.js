const snakeCanvas = document.getElementById("snake-board");
const snakeCtx = snakeCanvas.getContext("2d");
const snakeScore = document.getElementById("snake-score");
const snakeBest = document.getElementById("snake-best");
const snakeStatus = document.getElementById("snake-status");
const snakeStart = document.getElementById("snake-start");
const snakeReset = document.getElementById("snake-reset");

const snakeSize = 20;
const snakeCells = snakeCanvas.width / snakeSize;
const snakeSkins = {
  "snake-classic": { head: "#30b978", body: "#86efac", lose: "#ff5d5d" },
  "snake-blueberry": { head: "#23bfd8", body: "#93c5fd", lose: "#60a5fa" },
  "snake-lava": { head: "#ff5d5d", body: "#ffb86b", lose: "#f97316" }
};
let snake = [];
let snack = { x: 12, y: 10 };
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let snakeTimer = null;
let snakeRunning = false;
let snakeAttemptStarted = false;
let score = 0;
let best = Number(localStorage.getItem("pixelPartySnakeBest") || 0);

snakeBest.textContent = best;

function resetSnake() {
  snake = [
    { x: 8, y: 12 },
    { x: 7, y: 12 },
    { x: 6, y: 12 }
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  snakeAttemptStarted = false;
  snakeScore.textContent = score;
  snack = placeSnack();
  snakeStatus.textContent = "Press Start or an arrow key.";
  drawSnake();
}

function startSnake() {
  if (snakeRunning) {
    return;
  }
  if (!snakeAttemptStarted) {
    snakeAttemptStarted = true;
    window.PixelParty?.recordAttempt();
  }
  snakeRunning = true;
  snakeStatus.textContent = "Go!";
  snakeTimer = window.setInterval(tickSnake, 115);
}

function stopSnake(message) {
  snakeRunning = false;
  window.clearInterval(snakeTimer);
  snakeTimer = null;
  snakeStatus.textContent = message;
}

function placeSnack() {
  let nextSnack;
  do {
    nextSnack = {
      x: Math.floor(Math.random() * snakeCells),
      y: Math.floor(Math.random() * snakeCells)
    };
  } while (snake.some((part) => part.x === nextSnack.x && part.y === nextSnack.y));
  return nextSnack;
}

function setSnakeDirection(name) {
  const options = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  const next = options[name];
  if (!next) {
    return;
  }
  if (next.x + direction.x === 0 && next.y + direction.y === 0) {
    return;
  }
  nextDirection = next;
  startSnake();
}

function tickSnake() {
  direction = nextDirection;
  const head = snake[0];
  const nextHead = { x: head.x + direction.x, y: head.y + direction.y };
  const wallHit =
    nextHead.x < 0 ||
    nextHead.y < 0 ||
    nextHead.x >= snakeCells ||
    nextHead.y >= snakeCells;
  const tailHit = snake.some((part) => part.x === nextHead.x && part.y === nextHead.y);

  if (wallHit || tailHit) {
    if (score > best) {
      best = score;
      localStorage.setItem("pixelPartySnakeBest", String(best));
      window.PixelParty?.awardAchievement("snake-highscore");
    }
    window.PixelParty?.awardAchievement("first-loss");
    window.PixelParty?.recordGameFinished("snake", { score });
    snakeBest.textContent = best;
    stopSnake("Game over. Hit Restart for another run.");
    drawSnake(true);
    return;
  }

  snake.unshift(nextHead);

  if (nextHead.x === snack.x && nextHead.y === snack.y) {
    score += 10;
    snakeScore.textContent = score;
    snack = placeSnack();
  } else {
    snake.pop();
  }

  drawSnake();
}

function drawSnake(isGameOver = false) {
  const skin = snakeSkins[window.PixelParty?.getEquipped("snake")] || snakeSkins["snake-classic"];
  snakeCtx.fillStyle = "#111827";
  snakeCtx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);

  snakeCtx.strokeStyle = "rgba(255, 255, 255, 0.06)";
  for (let i = 0; i <= snakeCells; i += 1) {
    const line = i * snakeSize;
    snakeCtx.beginPath();
    snakeCtx.moveTo(line, 0);
    snakeCtx.lineTo(line, snakeCanvas.height);
    snakeCtx.moveTo(0, line);
    snakeCtx.lineTo(snakeCanvas.width, line);
    snakeCtx.stroke();
  }

  snakeCtx.fillStyle = "#ff6fb5";
  snakeCtx.fillRect(snack.x * snakeSize + 3, snack.y * snakeSize + 3, snakeSize - 6, snakeSize - 6);

  snake.forEach((part, index) => {
    snakeCtx.fillStyle = index === 0 ? (isGameOver ? skin.lose : skin.head) : skin.body;
    snakeCtx.fillRect(part.x * snakeSize + 2, part.y * snakeSize + 2, snakeSize - 4, snakeSize - 4);
  });
}

document.addEventListener("keydown", (event) => {
  const keys = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right"
  };
  if (keys[event.key]) {
    event.preventDefault();
    setSnakeDirection(keys[event.key]);
  }
});

document.querySelectorAll("[data-snake-dir]").forEach((button) => {
  button.addEventListener("click", () => setSnakeDirection(button.dataset.snakeDir));
});

snakeStart.addEventListener("click", startSnake);
snakeReset.addEventListener("click", () => {
  stopSnake("Press Start or an arrow key.");
  resetSnake();
});

resetSnake();

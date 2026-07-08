const tetrisCanvas = document.getElementById("tetris-board");
const tetrisCtx = tetrisCanvas.getContext("2d");
const tetrisScore = document.getElementById("tetris-score");
const tetrisLines = document.getElementById("tetris-lines");
const tetrisLevel = document.getElementById("tetris-level");
const tetrisStatus = document.getElementById("tetris-status");
const tetrisStart = document.getElementById("tetris-start");
const tetrisReset = document.getElementById("tetris-reset");

const tetCols = 10;
const tetRows = 20;
const block = 22;
const colors = {
  I: "#23bfd8",
  J: "#2f80ed",
  L: "#ff8a4c",
  O: "#f4bd2a",
  S: "#30b978",
  T: "#8f6cff",
  Z: "#ff5d5d"
};
const tetrisPalettes = {
  "tetris-classic": colors,
  "tetris-neon": {
    I: "#67e8f9",
    J: "#60a5fa",
    L: "#fb7185",
    O: "#fde047",
    S: "#34d399",
    T: "#c084fc",
    Z: "#f472b6"
  },
  "tetris-candy": {
    I: "#9ee7ff",
    J: "#a7c7ff",
    L: "#ffc09f",
    O: "#fff18f",
    S: "#b7f7c8",
    T: "#e5b8ff",
    Z: "#ffb3d1"
  },
  "tetris-mono": {
    I: "#f8fafc",
    J: "#cbd5e1",
    L: "#94a3b8",
    O: "#e2e8f0",
    S: "#64748b",
    T: "#475569",
    Z: "#334155"
  },
  "tetris-sunset": {
    I: "#ffd166",
    J: "#f4a261",
    L: "#f97316",
    O: "#ffe066",
    S: "#fb8500",
    T: "#ef476f",
    Z: "#d9480f"
  }
};
const shapes = {
  I: [[1, 1, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  T: [[0, 1, 0], [1, 1, 1]],
  Z: [[1, 1, 0], [0, 1, 1]]
};

let tetBoard = [];
let activePiece = null;
let tetScoreValue = 0;
let tetLinesValue = 0;
let tetLevelValue = 1;
let tetRunning = false;
let tetAttemptStarted = false;
let tetLastTime = 0;
let tetDropCounter = 0;
let animationId = null;

function resetTetris() {
  tetBoard = Array.from({ length: tetRows }, () => Array(tetCols).fill(""));
  activePiece = randomPiece();
  tetScoreValue = 0;
  tetLinesValue = 0;
  tetLevelValue = 1;
  tetRunning = false;
  tetAttemptStarted = false;
  tetLastTime = 0;
  tetDropCounter = 0;
  updateTetrisStats();
  tetrisStatus.textContent = "Press Start or Space.";
  drawTetris();
}

function startTetris() {
  if (tetRunning) {
    return;
  }
  if (!tetAttemptStarted) {
    tetAttemptStarted = true;
    window.PixelParty?.recordAttempt();
  }
  tetRunning = true;
  tetrisStatus.textContent = "Stack it up.";
  tetLastTime = performance.now();
  animationId = requestAnimationFrame(updateTetris);
}

function stopTetris(message) {
  tetRunning = false;
  if (animationId) {
    cancelAnimationFrame(animationId);
  }
  animationId = null;
  tetrisStatus.textContent = message;
}

function randomPiece() {
  const names = Object.keys(shapes);
  const name = names[Math.floor(Math.random() * names.length)];
  const matrix = shapes[name].map((row) => [...row]);
  return {
    name,
    matrix,
    x: Math.floor((tetCols - matrix[0].length) / 2),
    y: 0
  };
}

function updateTetris(time = 0) {
  if (!tetRunning) {
    return;
  }
  const delta = time - tetLastTime;
  tetLastTime = time;
  tetDropCounter += delta;

  if (tetDropCounter > dropInterval()) {
    softDrop();
  }

  drawTetris();
  animationId = requestAnimationFrame(updateTetris);
}

function dropInterval() {
  return Math.max(130, 760 - (tetLevelValue - 1) * 70);
}

function collides(piece, offsetX = 0, offsetY = 0, matrix = piece.matrix) {
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix[y].length; x += 1) {
      if (!matrix[y][x]) {
        continue;
      }
      const boardX = piece.x + x + offsetX;
      const boardY = piece.y + y + offsetY;
      if (boardX < 0 || boardX >= tetCols || boardY >= tetRows) {
        return true;
      }
      if (boardY >= 0 && tetBoard[boardY][boardX]) {
        return true;
      }
    }
  }
  return false;
}

function movePiece(dx) {
  if (!activePiece || collides(activePiece, dx, 0)) {
    return;
  }
  activePiece.x += dx;
  drawTetris();
}

function softDrop() {
  if (!activePiece) {
    return;
  }
  if (!collides(activePiece, 0, 1)) {
    activePiece.y += 1;
    tetDropCounter = 0;
    drawTetris();
    return;
  }
  lockPiece();
}

function hardDrop() {
  if (!activePiece) {
    return;
  }
  while (!collides(activePiece, 0, 1)) {
    activePiece.y += 1;
    tetScoreValue += 1;
  }
  lockPiece();
}

function rotatePiece() {
  if (!activePiece) {
    return;
  }
  const rotated = activePiece.matrix[0].map((_, index) =>
    activePiece.matrix.map((row) => row[index]).reverse()
  );
  const nudges = [0, -1, 1, -2, 2];
  const nudge = nudges.find((amount) => !collides(activePiece, amount, 0, rotated));
  if (nudge !== undefined) {
    activePiece.x += nudge;
    activePiece.matrix = rotated;
    drawTetris();
  }
}

function lockPiece() {
  activePiece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        const boardY = activePiece.y + y;
        const boardX = activePiece.x + x;
        if (boardY >= 0) {
          tetBoard[boardY][boardX] = activePiece.name;
        }
      }
    });
  });

  clearLines();
  activePiece = randomPiece();
  tetDropCounter = 0;

  if (collides(activePiece)) {
    const best = Number(localStorage.getItem("pixelPartyTetrisBest") || 0);
    if (tetScoreValue > best) {
      localStorage.setItem("pixelPartyTetrisBest", String(tetScoreValue));
      window.PixelParty?.awardAchievement("tetris-highscore");
    }
    window.PixelParty?.awardAchievement("first-loss");
    window.PixelParty?.recordGameFinished("tetris", { score: tetScoreValue });
    stopTetris("Game over. Restart to play again.");
  }
  updateTetrisStats();
  drawTetris();
}

function clearLines() {
  let cleared = 0;
  tetBoard = tetBoard.filter((row) => {
    if (row.every(Boolean)) {
      cleared += 1;
      return false;
    }
    return true;
  });

  while (tetBoard.length < tetRows) {
    tetBoard.unshift(Array(tetCols).fill(""));
  }

  if (cleared > 0) {
    const points = [0, 100, 300, 500, 800][cleared];
    tetScoreValue += points * tetLevelValue;
    tetLinesValue += cleared;
    tetLevelValue = Math.floor(tetLinesValue / 6) + 1;
  }
}

function updateTetrisStats() {
  tetrisScore.textContent = tetScoreValue;
  tetrisLines.textContent = tetLinesValue;
  tetrisLevel.textContent = tetLevelValue;
}

function drawTetris() {
  const palette = tetrisPalettes[window.PixelParty?.getEquipped("tetris")] || colors;
  tetrisCtx.fillStyle = "#111827";
  tetrisCtx.fillRect(0, 0, tetrisCanvas.width, tetrisCanvas.height);
  tetrisCtx.strokeStyle = "rgba(255, 255, 255, 0.07)";
  for (let x = 0; x <= tetCols; x += 1) {
    tetrisCtx.beginPath();
    tetrisCtx.moveTo(x * block, 0);
    tetrisCtx.lineTo(x * block, tetrisCanvas.height);
    tetrisCtx.stroke();
  }
  for (let y = 0; y <= tetRows; y += 1) {
    tetrisCtx.beginPath();
    tetrisCtx.moveTo(0, y * block);
    tetrisCtx.lineTo(tetrisCanvas.width, y * block);
    tetrisCtx.stroke();
  }

  tetBoard.forEach((row, y) => {
    row.forEach((name, x) => {
      if (name) {
        drawBlock(x, y, palette[name]);
      }
    });
  });

  if (activePiece) {
    activePiece.matrix.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value) {
          drawBlock(activePiece.x + x, activePiece.y + y, palette[activePiece.name]);
        }
      });
    });
  }
}

function drawBlock(x, y, color) {
  tetrisCtx.fillStyle = color;
  tetrisCtx.fillRect(x * block + 2, y * block + 2, block - 4, block - 4);
  tetrisCtx.fillStyle = "rgba(255, 255, 255, 0.22)";
  tetrisCtx.fillRect(x * block + 5, y * block + 5, block - 10, 5);
}

function handleTetrisAction(action) {
  if (action === "start") {
    startTetris();
    return;
  }
  if (!tetRunning && action !== "drop") {
    startTetris();
  }
  if (action === "left") movePiece(-1);
  if (action === "right") movePiece(1);
  if (action === "down") {
    softDrop();
    tetScoreValue += 1;
    updateTetrisStats();
  }
  if (action === "rotate") rotatePiece();
  if (action === "drop") {
    startTetris();
    hardDrop();
    updateTetrisStats();
  }
}

document.addEventListener("keydown", (event) => {
  const keys = {
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowUp: "rotate",
    w: "rotate",
    W: "rotate",
    " ": "drop"
  };
  if (keys[event.key]) {
    event.preventDefault();
    handleTetrisAction(keys[event.key]);
  }
});

document.querySelectorAll("[data-tetris-action]").forEach((button) => {
  button.addEventListener("click", () => handleTetrisAction(button.dataset.tetrisAction));
});

tetrisStart.addEventListener("click", startTetris);
tetrisReset.addEventListener("click", () => {
  stopTetris("Press Start or Space.");
  resetTetris();
});

resetTetris();

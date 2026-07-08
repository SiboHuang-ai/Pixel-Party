const mineBoard = document.getElementById("mine-board");
const mineCount = document.getElementById("mine-count");
const mineTime = document.getElementById("mine-time");
const mineStatus = document.getElementById("mine-status");
const mineRestart = document.getElementById("mine-restart");
const flagModeButton = document.getElementById("flag-mode");

const mineRows = 9;
const mineCols = 9;
const totalMines = 10;
let mineCells = [];
let mineStarted = false;
let mineFinished = false;
let mineAttemptRecorded = false;
let firstReveal = true;
let flagMode = false;
let mineSeconds = 0;
let mineTimer = null;

function createMineBoard() {
  mineCells = Array.from({ length: mineRows * mineCols }, (_, index) => ({
    index,
    row: Math.floor(index / mineCols),
    col: index % mineCols,
    mine: false,
    revealed: false,
    flagged: false,
    nearby: 0
  }));

  mineStarted = false;
  mineFinished = false;
  mineAttemptRecorded = false;
  firstReveal = true;
  mineSeconds = 0;
  mineTime.textContent = "0";
  mineStatus.textContent = "Reveal a tile to begin.";
  window.clearInterval(mineTimer);
  mineTimer = null;
  placeMines();
  calculateNearby();
  renderMines();
}

function placeMines() {
  const indexes = [...mineCells.keys()];
  for (let i = indexes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
  }
  indexes.slice(0, totalMines).forEach((index) => {
    mineCells[index].mine = true;
  });
}

function calculateNearby() {
  mineCells.forEach((cell) => {
    cell.nearby = neighbors(cell).filter((neighbor) => neighbor.mine).length;
  });
}

function neighbors(cell) {
  const result = [];
  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let colOffset = -1; colOffset <= 1; colOffset += 1) {
      if (rowOffset === 0 && colOffset === 0) {
        continue;
      }
      const row = cell.row + rowOffset;
      const col = cell.col + colOffset;
      if (row >= 0 && row < mineRows && col >= 0 && col < mineCols) {
        result.push(mineCells[row * mineCols + col]);
      }
    }
  }
  return result;
}

function startMineTimer() {
  if (mineStarted) {
    return;
  }
  if (!mineAttemptRecorded) {
    mineAttemptRecorded = true;
    window.PixelParty?.recordAttempt();
  }
  mineStarted = true;
  mineTimer = window.setInterval(() => {
    mineSeconds += 1;
    mineTime.textContent = mineSeconds;
  }, 1000);
}

function revealCell(index) {
  const cell = mineCells[index];
  if (mineFinished || cell.revealed || cell.flagged) {
    return;
  }

  if (firstReveal && cell.mine) {
    moveMine(cell);
    calculateNearby();
  }
  firstReveal = false;
  startMineTimer();

  if (cell.mine) {
    cell.revealed = true;
    finishMines(false);
    return;
  }

  floodReveal(cell);
  mineStatus.textContent = "Good start. Keep clearing safe tiles.";
  checkMineWin();
  renderMines();
}

function moveMine(cell) {
  cell.mine = false;
  const target = mineCells.find((candidate) => !candidate.mine && candidate.index !== cell.index);
  if (target) {
    target.mine = true;
  }
}

function floodReveal(cell) {
  if (cell.revealed || cell.flagged) {
    return;
  }
  cell.revealed = true;
  if (cell.nearby !== 0) {
    return;
  }
  neighbors(cell).forEach((neighbor) => {
    if (!neighbor.mine) {
      floodReveal(neighbor);
    }
  });
}

function toggleFlag(index) {
  const cell = mineCells[index];
  if (mineFinished || cell.revealed) {
    return;
  }
  cell.flagged = !cell.flagged;
  renderMines();
}

function checkMineWin() {
  const safeTiles = mineCells.filter((cell) => !cell.mine);
  if (safeTiles.every((cell) => cell.revealed)) {
    finishMines(true);
  }
}

function finishMines(won) {
  mineFinished = true;
  window.clearInterval(mineTimer);
  mineTimer = null;
  mineCells.forEach((cell) => {
    if (cell.mine) {
      cell.revealed = true;
    }
  });
  if (won) {
    window.PixelParty?.awardAchievement("mine-clear");
  } else {
    window.PixelParty?.awardAchievement("first-loss");
    mineBoard.dataset.explosion = window.PixelParty?.getEquipped("mineExplosion") || "mine-pop";
  }
  window.PixelParty?.recordGameFinished("minesweeper", { won });
  mineStatus.textContent = won ? "You cleared the board!" : "Boom. Try a new board.";
  renderMines();
}

function renderMines() {
  mineBoard.innerHTML = "";
  if (!mineFinished) {
    delete mineBoard.dataset.explosion;
  }
  const flagsLeft = totalMines - mineCells.filter((cell) => cell.flagged).length;
  mineCount.textContent = flagsLeft;

  mineCells.forEach((cell) => {
    const button = document.createElement("button");
    button.className = "mine-cell";
    button.type = "button";
    button.dataset.index = cell.index;

    if (cell.revealed) {
      button.classList.add("revealed");
      if (cell.mine) {
        button.classList.add("mine-hit");
        button.textContent = "*";
      } else if (cell.nearby > 0) {
        button.textContent = cell.nearby;
        button.dataset.nearby = cell.nearby;
      }
    } else if (cell.flagged) {
      button.classList.add("flagged");
      button.textContent = "!";
    }

    button.setAttribute("aria-label", describeMineCell(cell));
    button.addEventListener("click", () => {
      if (flagMode) {
        toggleFlag(cell.index);
      } else {
        revealCell(cell.index);
      }
    });
    button.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      toggleFlag(cell.index);
    });
    mineBoard.append(button);
  });
}

function describeMineCell(cell) {
  if (cell.revealed && cell.mine) {
    return "Mine";
  }
  if (cell.revealed && cell.nearby > 0) {
    return `${cell.nearby} nearby mines`;
  }
  if (cell.revealed) {
    return "Empty safe tile";
  }
  if (cell.flagged) {
    return "Flagged hidden tile";
  }
  return "Hidden tile";
}

mineRestart.addEventListener("click", createMineBoard);
flagModeButton.addEventListener("click", () => {
  flagMode = !flagMode;
  flagModeButton.textContent = `Flag Mode: ${flagMode ? "On" : "Off"}`;
  flagModeButton.setAttribute("aria-pressed", String(flagMode));
});

createMineBoard();

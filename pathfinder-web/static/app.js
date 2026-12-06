const ROWS = Number(document.body.dataset.rows) || 20;
const COLS = Number(document.body.dataset.cols) || 20;
const CELL_SIZE = 26;
const STEP_DELAY_MS = 15;
const BATCH_SIZE = 2;

const DEFAULT_START = [16, 13];
const DEFAULT_GOAL = [2, 2];

function clampCoord(pos) {
  return [
    Math.max(0, Math.min(ROWS - 1, pos[0])),
    Math.max(0, Math.min(COLS - 1, pos[1])),
  ];
}

let grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
let startPos = clampCoord(DEFAULT_START);
let goalPos = clampCoord(DEFAULT_GOAL);
let editMode = "start";
let isMouseDown = false;
let isAnimating = false;
let animationTimer = null;

const gridEl = document.getElementById("grid");
const statusEl = document.getElementById("statusText");
const startCoordEl = document.getElementById("startCoord");
const goalCoordEl = document.getElementById("goalCoord");
const cellCoordEl = document.getElementById("cellCoord");
const algoSelect = document.getElementById("algorithmSelect");
const runBtn = document.getElementById("runBtn");
const clearPathBtn = document.getElementById("clearPathBtn");
const resetBtn = document.getElementById("resetBtn");
const modeButtons = document.querySelectorAll(".mode-btn");

gridEl.style.gridTemplateColumns = `repeat(${COLS}, ${CELL_SIZE}px)`;
gridEl.style.gridTemplateRows = `repeat(${ROWS}, ${CELL_SIZE}px)`;

const cellElements = [];
for (let r = 0; r < ROWS; r++) {
  const rowCells = [];
  for (let c = 0; c < COLS; c++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.row = r;
    cell.dataset.col = c;

    cell.addEventListener("mousedown", (e) => {
      e.preventDefault();
      if (isAnimating) return;
      isMouseDown = true;
      applyEdit(r, c);
    });

    cell.addEventListener("mouseenter", () => {
      cellCoordEl.textContent = `Cell: (${r}, ${c})`;
      if (!isMouseDown || isAnimating) return;
      if (editMode === "wall" || editMode === "erase") {
        applyEdit(r, c);
      }
    });

    gridEl.appendChild(cell);
    rowCells.push(cell);
  }
  cellElements.push(rowCells);
}

gridEl.addEventListener("mouseleave", () => {
  cellCoordEl.textContent = "Cell: (-, -)";
});

document.addEventListener("mouseup", () => {
  isMouseDown = false;
});

function updateCoordLabels() {
  startCoordEl.textContent = `(${startPos[0]}, ${startPos[1]})`;
  goalCoordEl.textContent = `(${goalPos[0]}, ${goalPos[1]})`;
}

function clearVisuals() {
  if (animationTimer) {
    clearInterval(animationTimer);
    animationTimer = null;
  }
  isAnimating = false;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      cellElements[r][c].classList.remove("visited", "path");
    }
  }
}

function renderBoard() {
  updateCoordLabels();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = cellElements[r][c];
      cell.classList.remove("start", "goal", "wall");

      if (r === startPos[0] && c === startPos[1]) {
        cell.classList.add("start");
      } else if (r === goalPos[0] && c === goalPos[1]) {
        cell.classList.add("goal");
      } else if (grid[r][c] === 1) {
        cell.classList.add("wall");
      }
    }
  }
}

function applyEdit(r, c) {
  clearVisuals();

  if (editMode === "start") {
    if (r === goalPos[0] && c === goalPos[1]) return;
    grid[r][c] = 0;
    startPos = [r, c];
    statusEl.textContent = `Start set to (${r}, ${c}) — Press SPACE to run`;
  } else if (editMode === "goal") {
    if (r === startPos[0] && c === startPos[1]) return;
    grid[r][c] = 0;
    goalPos = [r, c];
    statusEl.textContent = `Finish set to (${r}, ${c}) — Press SPACE to run`;
  } else if (editMode === "wall") {
    if ((r === startPos[0] && c === startPos[1]) || (r === goalPos[0] && c === goalPos[1])) return;
    grid[r][c] = 1;
  } else if (editMode === "erase") {
    grid[r][c] = 0;
  }

  renderBoard();
}

function getAlgoLabel(value) {
  if (value === "dfs") return "DFS";
  if (value === "astar") return "A*";
  return "BFS";
}

algoSelect.addEventListener("change", () => {
  statusEl.textContent = `${getAlgoLabel(algoSelect.value)} selected — Press SPACE to run`;
});

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    editMode = btn.dataset.mode;
  });
});

async function runAlgorithm() {
  if (isAnimating) return;
  clearVisuals();
  isAnimating = true;
  statusEl.textContent = `Running ${getAlgoLabel(algoSelect.value)}...`;

  try {
    const response = await fetch("/api/solve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        algorithm: algoSelect.value,
        grid: grid,
        start: startPos,
        goal: goalPos,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      statusEl.textContent = data.error || "Error running algorithm.";
      isAnimating = false;
      return;
    }

    animateResult(data.visited, data.path);
  } catch (err) {
    statusEl.textContent = "Failed to connect to Python server.";
    isAnimating = false;
  }
}

function animateResult(visited, path) {
  let vIdx = 0;
  let pIdx = 0;
  let phase = "visited";

  animationTimer = setInterval(() => {
    if (phase === "visited") {
      let count = 0;
      while (vIdx < visited.length && count < BATCH_SIZE) {
        const [r, c] = visited[vIdx];
        if (!((r === startPos[0] && c === startPos[1]) || (r === goalPos[0] && c === goalPos[1]))) {
          cellElements[r][c].classList.add("visited");
        }
        vIdx++;
        count++;
      }
      if (vIdx >= visited.length) {
        phase = "path";
      }
    } else if (phase === "path") {
      let count = 0;
      while (pIdx < path.length && count < BATCH_SIZE) {
        const [r, c] = path[pIdx];
        if (!((r === startPos[0] && c === startPos[1]) || (r === goalPos[0] && c === goalPos[1]))) {
          cellElements[r][c].classList.add("path");
        }
        pIdx++;
        count++;
      }
      if (pIdx >= path.length) {
        clearInterval(animationTimer);
        animationTimer = null;
        isAnimating = false;
        if (path.length > 0) {
          statusEl.textContent = `Path found (${path.length} steps, ${visited.length} visited)`;
        } else {
          statusEl.textContent = `No path found (${visited.length} visited)`;
        }
      }
    }
  }, STEP_DELAY_MS);
}

function resetAll() {
  clearVisuals();
  grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  startPos = clampCoord(DEFAULT_START);
  goalPos = clampCoord(DEFAULT_GOAL);
  renderBoard();
  statusEl.textContent = `${getAlgoLabel(algoSelect.value)} selected — Press SPACE to run`;
}

runBtn.addEventListener("click", runAlgorithm);
clearPathBtn.addEventListener("click", () => {
  clearVisuals();
  statusEl.textContent = `${getAlgoLabel(algoSelect.value)} selected — Press SPACE to run`;
});
resetBtn.addEventListener("click", resetAll);

document.addEventListener("keydown", (e) => {
  if (e.key === "1") {
    algoSelect.value = "bfs";
    statusEl.textContent = "BFS selected — Press SPACE to run";
  } else if (e.key === "2") {
    algoSelect.value = "dfs";
    statusEl.textContent = "DFS selected — Press SPACE to run";
  } else if (e.key === "3") {
    algoSelect.value = "astar";
    statusEl.textContent = "A* selected — Press SPACE to run";
  } else if (e.key === " ") {
    e.preventDefault();
    runAlgorithm();
  } else if (e.key.toLowerCase() === "r") {
    resetAll();
  }
});

renderBoard();
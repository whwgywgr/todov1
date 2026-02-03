const listForm = document.querySelector("#list-form");
const listTitleInput = document.querySelector("#list-title");
const listColorInput = document.querySelector("#list-color");
const lists = document.querySelector("#lists");
const listTemplate = document.querySelector("#list-template");
const subTemplate = document.querySelector("#sub-template");
const collapseAllButton = document.querySelector("#collapse-all");
const expandAllButton = document.querySelector("#expand-all");
const todayLabel = document.querySelector("#today-label");
const snakeGrid = document.querySelector("#snake-grid");
const snakeScore = document.querySelector("#snake-score");
const snakeStatus = document.querySelector("#snake-status");
const snakeRestart = document.querySelector("#snake-restart");
const snakeButtons = document.querySelectorAll(".snake-btn");

const palette = ["Coral", "Moss", "Ink", "Citrus", "Clay", "Ocean", "Slate"];

const state = {
  lists: [],
};

const save = () => {
  localStorage.setItem("layered-lists", JSON.stringify(state.lists));
};

const load = () => {
  const stored = localStorage.getItem("layered-lists");
  if (!stored) return;
  try {
    state.lists = JSON.parse(stored);
  } catch (error) {
    state.lists = [];
  }
};

const formatMeta = (list) => {
  const total = list.subItems.length;
  const done = list.subItems.filter((item) => item.done).length;
  if (total === 0) return "No sub-items yet.";
  return `${done} of ${total} sub-items complete`;
};

const updateToday = () => {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat(undefined, { weekday: "long" });
  todayLabel.textContent = formatter.format(now);
};

const buildSubItem = (listId, subItem) => {
  const subNode = subTemplate.content.firstElementChild.cloneNode(true);
  const checkbox = subNode.querySelector("input");
  const text = subNode.querySelector(".sub-text");
  const removeButton = subNode.querySelector(".remove");

  text.textContent = subItem.text;
  checkbox.checked = subItem.done;

  if (subItem.done) {
    subNode.classList.add("completed");
  }

  checkbox.addEventListener("change", () => {
    subItem.done = checkbox.checked;
    subNode.classList.toggle("completed", subItem.done);
    render();
  });

  removeButton.addEventListener("click", () => {
    const list = state.lists.find((item) => item.id === listId);
    list.subItems = list.subItems.filter((item) => item.id !== subItem.id);
    render();
  });

  return subNode;
};

const render = () => {
  lists.innerHTML = "";

  state.lists.forEach((list) => {
    const node = listTemplate.content.firstElementChild.cloneNode(true);
    const tag = node.querySelector(".list-tag");
    const title = node.querySelector(".list-title");
    const meta = node.querySelector(".list-meta");
    const toggleButton = node.querySelector(".toggle");
    const deleteButton = node.querySelector(".delete");
    const subForm = node.querySelector(".sub-form");
    const subInput = node.querySelector(".sub-input");
    const subList = node.querySelector(".sub-list");

    tag.textContent = list.color || palette[list.id % palette.length];
    title.textContent = list.title;
    meta.textContent = formatMeta(list);

    if (list.collapsed) {
      subForm.classList.add("hidden");
      subList.classList.add("hidden");
      toggleButton.textContent = "Expand";
    }

    toggleButton.addEventListener("click", () => {
      list.collapsed = !list.collapsed;
      render();
    });

    deleteButton.addEventListener("click", () => {
      state.lists = state.lists.filter((item) => item.id !== list.id);
      render();
    });

    subForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = subInput.value.trim();
      if (!value) return;
      list.subItems.push({
        id: Date.now() + Math.random(),
        text: value,
        done: false,
      });
      subInput.value = "";
      render();
    });

    list.subItems.forEach((subItem) => {
      subList.appendChild(buildSubItem(list.id, subItem));
    });

    lists.appendChild(node);
  });

  save();
};

listForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = listTitleInput.value.trim();
  if (!title) return;

  state.lists.unshift({
    id: Date.now(),
    title,
    color: listColorInput.value.trim(),
    collapsed: false,
    subItems: [],
  });

  listTitleInput.value = "";
  listColorInput.value = "";
  render();
});

collapseAllButton.addEventListener("click", () => {
  state.lists.forEach((list) => {
    list.collapsed = true;
  });
  render();
});

expandAllButton.addEventListener("click", () => {
  state.lists.forEach((list) => {
    list.collapsed = false;
  });
  render();
});

const init = () => {
  load();
  updateToday();
  render();
};

init();

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const nextSeed = (seed) => (seed * 1664525 + 1013904223) >>> 0;

const randomInt = (max, seed) => {
  const next = nextSeed(seed);
  return { value: next % max, seed: next };
};

const createInitialState = ({ rows, cols, seed }) => {
  const start = {
    x: Math.floor(cols / 2),
    y: Math.floor(rows / 2),
  };
  const state = {
    rows,
    cols,
    snake: [start],
    direction: "right",
    nextDirection: null,
    food: null,
    score: 0,
    status: "running",
    rngSeed: seed >>> 0,
  };
  return placeFood(state);
};

const isOpposite = (current, next) => {
  const a = DIRECTIONS[current];
  const b = DIRECTIONS[next];
  return a.x + b.x === 0 && a.y + b.y === 0;
};

const setDirection = (state, dir) => {
  if (!DIRECTIONS[dir]) return state;
  if (dir === state.direction) return state;
  if (isOpposite(state.direction, dir)) return state;
  return { ...state, nextDirection: dir };
};

const positionKey = (pos) => `${pos.x},${pos.y}`;

const placeFood = (state) => {
  const occupied = new Set(state.snake.map(positionKey));
  const free = [];
  for (let y = 0; y < state.rows; y += 1) {
    for (let x = 0; x < state.cols; x += 1) {
      const key = `${x},${y}`;
      if (!occupied.has(key)) free.push({ x, y });
    }
  }
  if (free.length === 0) {
    return { ...state, food: null, status: "won" };
  }
  const rand = randomInt(free.length, state.rngSeed);
  return {
    ...state,
    food: free[rand.value],
    rngSeed: rand.seed,
  };
};

const stepGame = (state) => {
  if (state.status !== "running") return state;
  const direction = state.nextDirection || state.direction;
  const vector = DIRECTIONS[direction];
  const head = state.snake[0];
  const next = { x: head.x + vector.x, y: head.y + vector.y };
  const willGrow =
    state.food && next.x === state.food.x && next.y === state.food.y;

  if (
    next.x < 0 ||
    next.y < 0 ||
    next.x >= state.cols ||
    next.y >= state.rows
  ) {
    return { ...state, status: "gameover" };
  }

  const body = willGrow ? state.snake : state.snake.slice(0, -1);
  const collision = body.some((segment) => segment.x === next.x && segment.y === next.y);
  if (collision) {
    return { ...state, status: "gameover" };
  }

  const nextSnake = [next, ...state.snake];
  if (!willGrow) nextSnake.pop();

  let nextState = {
    ...state,
    snake: nextSnake,
    direction,
    nextDirection: null,
  };

  if (willGrow) {
    nextState = {
      ...nextState,
      score: state.score + 1,
    };
    nextState = placeFood(nextState);
  }

  return nextState;
};

const togglePause = (state) => {
  if (state.status === "running") return { ...state, status: "paused" };
  if (state.status === "paused") return { ...state, status: "running" };
  return state;
};

const buildGrid = (element, rows, cols) => {
  element.style.setProperty("--snake-rows", rows);
  element.style.setProperty("--snake-cols", cols);
  element.innerHTML = "";
  const cells = [];
  for (let i = 0; i < rows * cols; i += 1) {
    const cell = document.createElement("div");
    cell.className = "snake-cell";
    element.appendChild(cell);
    cells.push(cell);
  }
  return cells;
};

const renderGame = (state, cells) => {
  if (snakeScore) snakeScore.textContent = state.score;
  if (snakeStatus) {
    const label =
      state.status === "gameover"
        ? "Game over"
        : state.status === "paused"
        ? "Paused"
        : state.status === "won"
        ? "You won"
        : "Running";
    snakeStatus.textContent = label;
  }

  for (let i = 0; i < cells.length; i += 1) {
    cells[i].className = "snake-cell";
  }

  const head = state.snake[0];
  state.snake.forEach((segment, index) => {
    const cellIndex = segment.y * state.cols + segment.x;
    if (!cells[cellIndex]) return;
    cells[cellIndex].classList.add("snake");
    if (index === 0) cells[cellIndex].classList.add("head");
  });

  if (state.food) {
    const foodIndex = state.food.y * state.cols + state.food.x;
    if (cells[foodIndex]) cells[foodIndex].classList.add("food");
  }
};

const initSnake = () => {
  if (!snakeGrid) return;
  const rows = 16;
  const cols = 16;
  const cells = buildGrid(snakeGrid, rows, cols);
  let gameState = createInitialState({
    rows,
    cols,
    seed: Date.now(),
  });
  renderGame(gameState, cells);

  const restart = () => {
    gameState = createInitialState({ rows, cols, seed: Date.now() });
    renderGame(gameState, cells);
  };

  if (snakeRestart) {
    snakeRestart.addEventListener("click", restart);
  }

  snakeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      gameState = setDirection(gameState, button.dataset.dir);
    });
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target.isContentEditable
    ) {
      return;
    }
    const key = event.key.toLowerCase();
    const mapping = {
      arrowup: "up",
      arrowdown: "down",
      arrowleft: "left",
      arrowright: "right",
      w: "up",
      s: "down",
      a: "left",
      d: "right",
    };

    if (mapping[key]) {
      event.preventDefault();
      gameState = setDirection(gameState, mapping[key]);
      return;
    }

    if (key === " " || key === "spacebar" || event.code === "Space") {
      event.preventDefault();
      gameState = togglePause(gameState);
      renderGame(gameState, cells);
      return;
    }

    if (key === "r") {
      restart();
    }
  });

  setInterval(() => {
    gameState = stepGame(gameState);
    renderGame(gameState, cells);
  }, 140);
};

initSnake();

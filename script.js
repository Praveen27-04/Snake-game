
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const bestElement = document.getElementById("bestScore");
const statusElement = document.getElementById("status");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");

// Game settings
const GRID_SIZE = 18;
const CELL_SIZE = canvas.width / GRID_SIZE;
const GAME_SPEED = 70;

// Game variables
let snake = [];
let food = null;

let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };

let score = 0;
let bestScore = 0;

let gameRunning = false;
let gameOver = false;
let paused = false;

let lastUpdate = 0;
let animationId = null;

// Load best score safely
try {
  bestScore = Number(localStorage.getItem("snakeBest")) || 0;
} catch (error) {
  bestScore = 0;
}

bestElement.textContent = bestScore;


// 1. INITIALIZE GAME
function initializeGame() {
  snake = [
    { x: 8, y: 9 },
    { x: 7, y: 9 },
    { x: 6, y: 9 }
  ];

  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };

  score = 0;

  gameOver = false;
  paused = false;

  scoreElement.textContent = score;
  statusElement.textContent = "Ready to play!";

  pauseBtn.textContent = "Ⅱ PAUSE";

  spawnFood();
  drawGame();
}


// 2. SPAWN FOOD
function spawnFood() {
  const emptyCells = [];

  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {

      const occupied = snake.some(segment =>
        segment.x === x && segment.y === y
      );

      if (!occupied) {
        emptyCells.push({ x, y });
      }
    }
  }

  if (emptyCells.length === 0) {
    winGame();
    return;
  }

  const randomIndex = Math.floor(
    Math.random() * emptyCells.length
  );

  food = emptyCells[randomIndex];
}


// 3. DRAW GAME BOARD
function drawGame() {

  // Background
  ctx.fillStyle = "#0b160f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Grid lines
  ctx.strokeStyle = "#172b1d";
  ctx.lineWidth = 1;

  for (let i = 0; i <= GRID_SIZE; i++) {

    const position = i * CELL_SIZE;

    ctx.beginPath();
    ctx.moveTo(position, 0);
    ctx.lineTo(position, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, position);
    ctx.lineTo(canvas.width, position);
    ctx.stroke();
  }

  // Draw food
  if (food) {

    ctx.fillStyle = "#ef4444";

    ctx.beginPath();

    ctx.arc(
      food.x * CELL_SIZE + CELL_SIZE / 2,
      food.y * CELL_SIZE + CELL_SIZE / 2,
      CELL_SIZE * 0.36,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  // Draw snake
  snake.forEach((segment, index) => {

    const padding = 1.5;

    ctx.fillStyle =
      index === 0 ? "#86efac" : "#22c55e";

    ctx.fillRect(
      segment.x * CELL_SIZE + padding,
      segment.y * CELL_SIZE + padding,
      CELL_SIZE - padding * 2,
      CELL_SIZE - padding * 2
    );

  });

  // Draw snake eyes
  if (snake.length > 0) {

    const head = snake[0];

    ctx.fillStyle = "#052e16";

    const eyeOffset = CELL_SIZE * 0.22;
    const eyeSize = 2.5;

    const centerX =
      head.x * CELL_SIZE + CELL_SIZE / 2;

    const centerY =
      head.y * CELL_SIZE + CELL_SIZE / 2;

    const eye1 = {
      x: centerX - direction.y * eyeOffset -
         direction.x * eyeOffset,

      y: centerY + direction.x * eyeOffset -
         direction.y * eyeOffset
    };

    const eye2 = {
      x: centerX + direction.y * eyeOffset -
         direction.x * eyeOffset,

      y: centerY - direction.x * eyeOffset -
         direction.y * eyeOffset
    };

    ctx.beginPath();

    ctx.arc(
      eye1.x,
      eye1.y,
      eyeSize,
      0,
      Math.PI * 2
    );

    ctx.arc(
      eye2.x,
      eye2.y,
      eyeSize,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }
}


// 4. CHANGE DIRECTION
function changeDirection(newDirection) {

  if (!gameRunning || paused || gameOver) {
    return;
  }

  // Prevent reverse movement
  if (
    newDirection.x === -direction.x &&
    newDirection.y === -direction.y
  ) {
    return;
  }

  nextDirection = newDirection;
}


// 5. MOVE SNAKE
function moveSnake() {

  direction = nextDirection;

  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  // Wall collision
  if (
    head.x < 0 ||
    head.y < 0 ||
    head.x >= GRID_SIZE ||
    head.y >= GRID_SIZE
  ) {
    endGame();
    return;
  }

  // Check food
  const eatingFood =
    head.x === food.x &&
    head.y === food.y;

  // Check body collision
  const bodyToCheck = eatingFood
    ? snake
    : snake.slice(0, -1);

  const hitBody = bodyToCheck.some(segment =>
    segment.x === head.x &&
    segment.y === head.y
  );

  if (hitBody) {
    endGame();
    return;
  }

  // Move head
  snake.unshift(head);

  // Eat food
  if (eatingFood) {

    score += 10;

    scoreElement.textContent = score;

    // Update best score
    if (score > bestScore) {

      bestScore = score;

      bestElement.textContent = bestScore;

      try {
        localStorage.setItem(
          "snakeBest",
          bestScore
        );
      } catch (error) {
        // Continue without saved score
      }
    }

    spawnFood();

    if (gameOver) {
      return;
    }

    statusElement.textContent =
      "Great! Keep going!";

  } else {

    // Remove tail when no food is eaten
    snake.pop();
  }
}


// 6. GAME LOOP
function gameLoop(timestamp) {

  if (!gameRunning) {
    return;
  }

  animationId = requestAnimationFrame(gameLoop);

  if (paused || gameOver) {
    return;
  }

  if (timestamp - lastUpdate >= GAME_SPEED) {

    moveSnake();

    lastUpdate = timestamp;

    drawGame();
  }
}


// 7. START GAME
function startGame() {

  if (gameOver) {
    initializeGame();
  }

  if (gameRunning && !paused) {
    return;
  }

  gameRunning = true;
  paused = false;

  overlay.style.display = "none";

  statusElement.textContent =
    "Game in progress";

  pauseBtn.textContent = "Ⅱ PAUSE";

  lastUpdate = 0;

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
  }

  animationId = requestAnimationFrame(gameLoop);
}


// 8. PAUSE AND RESUME
function togglePause() {

  if (!gameRunning || gameOver) {
    return;
  }

  paused = !paused;

  if (paused) {

    statusElement.textContent =
      "Game Paused";

    pauseBtn.textContent = "▶ RESUME";

  } else {

    statusElement.textContent =
      "Game in progress";

    pauseBtn.textContent = "Ⅱ PAUSE";

    lastUpdate = 0;
  }

  drawGame();
}


// 9. GAME OVER
function endGame() {

  gameRunning = false;
  gameOver = true;

  statusElement.textContent = "Game Over!";

  overlayTitle.textContent = "GAME OVER";

  overlayText.textContent =
    "Your final score: " + score;

  startBtn.textContent = "PLAY AGAIN";

  overlay.style.display = "flex";

  pauseBtn.textContent = "Ⅱ PAUSE";
}


// 10. WIN GAME
function winGame() {

  gameRunning = false;
  gameOver = true;

  statusElement.textContent = "You Win!";

  overlayTitle.textContent = "YOU WIN!";

  overlayText.textContent =
    "Amazing! Final score: " + score;

  startBtn.textContent = "PLAY AGAIN";

  overlay.style.display = "flex";
}


// 11. RESTART GAME
function restartGame() {

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  gameRunning = false;

  initializeGame();

  overlayTitle.textContent = "SNAKE GAME";

  overlayText.textContent =
    "Ready for a challenge?";

  startBtn.textContent = "START GAME";

  overlay.style.display = "flex";
}


// 12. KEYBOARD CONTROLS
document.addEventListener("keydown", event => {

  const keys = {

    ArrowUp: { x: 0, y: -1 },

    ArrowDown: { x: 0, y: 1 },

    ArrowLeft: { x: -1, y: 0 },

    ArrowRight: { x: 1, y: 0 }

  };

  if (keys[event.key]) {

    event.preventDefault();

    changeDirection(keys[event.key]);
  }

  // Space bar pause
  if (event.code === "Space") {

    event.preventDefault();

    togglePause();
  }
});


// 13. MOBILE TOUCH CONTROLS
document.querySelectorAll(".direction").forEach(button => {

  button.addEventListener("pointerdown", event => {

    event.preventDefault();

    const directions = {

      up: { x: 0, y: -1 },

      down: { x: 0, y: 1 },

      left: { x: -1, y: 0 },

      right: { x: 1, y: 0 }

    };

    changeDirection(
      directions[button.dataset.dir]
    );

  });

});


// 14. BUTTON EVENTS
startBtn.addEventListener(
  "click",
  startGame
);

pauseBtn.addEventListener(
  "click",
  togglePause
);

restartBtn.addEventListener(
  "click",
  restartGame
);


// 15. STARTUP
initializeGame();

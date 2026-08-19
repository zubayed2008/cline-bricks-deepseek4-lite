// ========================================
// CANVAS SETUP
// ========================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

// ========================================
// GAME CONSTANTS
// ========================================
const BRICK_ROWS = 6;
const BRICK_COLS = 8;
const BRICK_WIDTH = 60;
const BRICK_HEIGHT = 20;
const BRICK_PADDING = 8;
const BRICK_OFFSET_TOP = 40;
const BRICK_OFFSET_LEFT = 20;
const BRICK_COLORS = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#9b59b6', '#ff9ff3'];

const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 12;
const PADDLE_SPEED = 8;
const PADDLE_Y = HEIGHT - 30;

const BALL_RADIUS = 7;
const BALL_SPEED = 4;

// ========================================
// GAME STATE
// ========================================
let paddle = {
  x: (WIDTH - PADDLE_WIDTH) / 2,
  y: PADDLE_Y,
  width: PADDLE_WIDTH,
  height: PADDLE_HEIGHT
};

let ball = {
  x: WIDTH / 2,
  y: PADDLE_Y - BALL_RADIUS - 1,
  dx: BALL_SPEED,
  dy: -BALL_SPEED,
  radius: BALL_RADIUS
};

let bricks = [];
let score = 0;
let lives = 3;
let gameState = 'ready'; // 'ready', 'playing', 'won', 'gameover'
let rightPressed = false;
let leftPressed = false;
let mouseX = null;
let animationId = null;

// ========================================
// BRICK INITIALIZATION
// ========================================
function initBricks() {
  bricks = [];
  for (let r = 0; r < BRICK_ROWS; r++) {
    bricks[r] = [];
    for (let c = 0; c < BRICK_COLS; c++) {
      bricks[r][c] = {
        x: c * (BRICK_WIDTH + BRICK_PADDING) + BRICK_OFFSET_LEFT,
        y: r * (BRICK_HEIGHT + BRICK_PADDING) + BRICK_OFFSET_TOP,
        status: 1,
        color: BRICK_COLORS[r % BRICK_COLORS.length]
      };
    }
  }
}

// ========================================
// GAME RESET
// ========================================
function resetBall() {
  ball.x = WIDTH / 2;
  ball.y = PADDLE_Y - BALL_RADIUS - 1;
  ball.dx = BALL_SPEED;
  ball.dy = -BALL_SPEED;
}

function resetPaddle() {
  paddle.x = (WIDTH - PADDLE_WIDTH) / 2;
}

function resetGame() {
  score = 0;
  lives = 3;
  gameState = 'playing';
  initBricks();
  resetBall();
  resetPaddle();
  updateHUD();
}

// ========================================
// HUD UPDATE
// ========================================
function updateHUD() {
  scoreEl.textContent = score;
  livesEl.textContent = lives;
}

// ========================================
// DRAWING FUNCTIONS
// ========================================
function drawBackground() {
  ctx.fillStyle = '#111';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawPaddle() {
  ctx.fillStyle = '#61dafb';
  ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
  // Highlight
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(paddle.x, paddle.y, paddle.width, 4);
}

function drawBall() {
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.closePath();
}

function drawBricks() {
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      const b = bricks[r][c];
      if (b.status === 1) {
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, BRICK_WIDTH, BRICK_HEIGHT);
        // Highlight top
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(b.x, b.y, BRICK_WIDTH, 3);
        // Border
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.strokeRect(b.x, b.y, BRICK_WIDTH, BRICK_HEIGHT);
      }
    }
  }
}

function drawMessage(text, subText) {
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 40px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(text, WIDTH / 2, HEIGHT / 2 - 10);

  ctx.fillStyle = '#fff';
  ctx.font = '18px Arial';
  ctx.fillText(subText, WIDTH / 2, HEIGHT / 2 + 30);
}

// ========================================
// COLLISION DETECTION
// ========================================
function checkBrickCollision() {
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      const b = bricks[r][c];
      if (b.status === 1) {
        if (
          ball.x + ball.radius > b.x &&
          ball.x - ball.radius < b.x + BRICK_WIDTH &&
          ball.y + ball.radius > b.y &&
          ball.y - ball.radius < b.y + BRICK_HEIGHT
        ) {
          b.status = 0;
          score += 10;
          updateHUD();

          // Determine collision side
          const overlapLeft = ball.x + ball.radius - b.x;
          const overlapRight = b.x + BRICK_WIDTH - (ball.x - ball.radius);
          const overlapTop = ball.y + ball.radius - b.y;
          const overlapBottom = b.y + BRICK_HEIGHT - (ball.y - ball.radius);

          const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

          if (minOverlap === overlapTop || minOverlap === overlapBottom) {
            ball.dy = -ball.dy;
          } else {
            ball.dx = -ball.dx;
          }

          // Check win condition
          let bricksLeft = 0;
          for (let i = 0; i < BRICK_ROWS; i++) {
            for (let j = 0; j < BRICK_COLS; j++) {
              if (bricks[i][j].status === 1) bricksLeft++;
            }
          }
          if (bricksLeft === 0) {
            gameState = 'won';
          }
          return;
        }
      }
    }
  }
}

function checkPaddleCollision() {
  if (
    ball.y + ball.radius >= paddle.y &&
    ball.y + ball.radius <= paddle.y + paddle.height &&
    ball.x >= paddle.x - ball.radius &&
    ball.x <= paddle.x + paddle.width + ball.radius
  ) {
    // Calculate bounce angle based on hit position
    const hitPos = (ball.x - paddle.x) / paddle.width; // 0 to 1
    const angle = (hitPos - 0.5) * Math.PI / 3; // -30 to +30 degrees
    const speed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
    ball.dx = speed * Math.sin(angle);
    ball.dy = -Math.abs(speed * Math.cos(angle));
  }
}

// ========================================
// GAME UPDATE
// ========================================
function update() {
  // Move paddle with keyboard
  if (rightPressed && paddle.x < WIDTH - paddle.width) {
    paddle.x += PADDLE_SPEED;
  }
  if (leftPressed && paddle.x > 0) {
    paddle.x -= PADDLE_SPEED;
  }

  // Move paddle with mouse
  if (mouseX !== null) {
    const targetX = mouseX - paddle.width / 2;
    paddle.x = Math.max(0, Math.min(WIDTH - paddle.width, targetX));
  }

  // Move ball
  ball.x += ball.dx;
  ball.y += ball.dy;

  // Wall collisions (left/right)
  if (ball.x + ball.radius > WIDTH || ball.x - ball.radius < 0) {
    ball.dx = -ball.dx;
  }

  // Wall collision (top)
  if (ball.y - ball.radius < 0) {
    ball.dy = -ball.dy;
  }

  // Ball falls below paddle
  if (ball.y - ball.radius > HEIGHT) {
    lives--;
    updateHUD();
    if (lives <= 0) {
      gameState = 'gameover';
    } else {
      resetBall();
      resetPaddle();
    }
  }

  // Check collisions
  checkBrickCollision();
  checkPaddleCollision();
}

// ========================================
// MAIN DRAW
// ========================================
function draw() {
  drawBackground();
  drawBricks();
  drawPaddle();
  drawBall();

  if (gameState === 'ready') {
    drawMessage('BREAKOUT', 'Press Enter to start');
  } else if (gameState === 'won') {
    drawMessage('YOU WIN!', 'Press Enter to play again');
  } else if (gameState === 'gameover') {
    drawMessage('GAME OVER', 'Press Enter to play again');
  }
}

// ========================================
// GAME LOOP
// ========================================
function gameLoop() {
  if (gameState === 'playing') {
    update();
  }
  draw();
  animationId = requestAnimationFrame(gameLoop);
}

// ========================================
// EVENT LISTENERS
// ========================================
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') {
    rightPressed = true;
  } else if (e.key === 'ArrowLeft') {
    leftPressed = true;
  } else if (e.key === 'Enter') {
    if (gameState === 'ready' || gameState === 'won' || gameState === 'gameover') {
      resetGame();
    }
  }
});

document.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowRight') {
    rightPressed = false;
  } else if (e.key === 'ArrowLeft') {
    leftPressed = false;
  }
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left;
});

canvas.addEventListener('mouseleave', () => {
  mouseX = null;
});

// ========================================
// INITIALIZE
// ========================================
initBricks();
updateHUD();
gameLoop();
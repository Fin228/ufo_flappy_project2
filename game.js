const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const GROUND_HEIGHT = 54;

const CONFIG = {
  gravity: 1250,
  lift: -420,
  speed: 185,
  obstacleWidth: 76,
  gap: 190,
  spawnInterval: 1.55,
  ufoWidth: 66,
  ufoHeight: 34
};

const assets = {};
function loadImage(name, src) {
  const img = new Image();
  img.src = src;
  assets[name] = img;
}
loadImage("background", "assets/background.png");
loadImage("cloud1", "assets/cloud1.png");
loadImage("cloud2", "assets/cloud2.png");
loadImage("cloud3", "assets/cloud3.png");
loadImage("ufo", "assets/ufo.png");
loadImage("block", "assets/block.png");
loadImage("ground", "assets/ground.png");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const scoreElement = document.getElementById("score");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");

let state = "ready";
let score = 0;
let bestScore = Number(localStorage.getItem("ufoFlappyBest") || 0);
let lastTime = 0;
let spawnTimer = 0;
let sceneryOffset = 0;
let obstacles = [];

const ufo = { x: 105, y: 285, vy: 0, rotation: 0,
              width: CONFIG.ufoWidth, height: CONFIG.ufoHeight };

function resetUfo() {
  ufo.x = 105; ufo.y = 285; ufo.vy = 0; ufo.rotation = 0;
}
function updateScore() { scoreElement.textContent = score; }
function startGame() {
  if (state !== "ready") return;
  state = "playing";
  startScreen.classList.add("hidden");
  scoreElement.classList.remove("hidden");
  flap();
}
function flap() {
  if (state === "ready") { startGame(); return; }
  if (state === "playing") ufo.vy = CONFIG.lift;
}
function restartGame() {
  state = "ready"; score = 0; obstacles = []; spawnTimer = 0;
  sceneryOffset = 0; resetUfo(); updateScore();
  gameOverScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
  scoreElement.classList.add("hidden");
}
function gameOver() {
  if (state !== "playing") return;
  state = "over";
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("ufoFlappyBest", String(bestScore));
  }
  document.getElementById("finalScore").textContent = score;
  document.getElementById("bestScore").textContent = bestScore;
  gameOverScreen.classList.remove("hidden");
}
function random(min, max) { return Math.random() * (max - min) + min; }

function spawnObstacle() {
  const margin = 125;
  const gapCenter = random(margin, HEIGHT - GROUND_HEIGHT - margin);
  obstacles.push({ x: WIDTH, gapCenter, passed: false });
}
function intersects(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
         a.y < b.y + b.height && a.y + a.height > b.y;
}
function checkCollision() {
  const hitbox = { x: ufo.x + 8, y: ufo.y + 7,
    width: ufo.width - 16, height: ufo.height - 14 };
  if (ufo.y < 0 || ufo.y + ufo.height > HEIGHT - GROUND_HEIGHT) {
    gameOver(); return;
  }
  for (const obstacle of obstacles) {
    const topH = obstacle.gapCenter - CONFIG.gap / 2;
    const bottomY = obstacle.gapCenter + CONFIG.gap / 2;
    const top = { x: obstacle.x, y: 0, width: CONFIG.obstacleWidth, height: topH };
    const bottom = { x: obstacle.x, y: bottomY, width: CONFIG.obstacleWidth,
      height: HEIGHT - GROUND_HEIGHT - bottomY };
    if (intersects(hitbox, top) || intersects(hitbox, bottom)) {
      gameOver(); return;
    }
    if (!obstacle.passed && obstacle.x + CONFIG.obstacleWidth < ufo.x) {
      obstacle.passed = true; score++; updateScore();
    }
  }
}
function update(dt) {
  if (state !== "playing") return;
  ufo.vy += CONFIG.gravity * dt;
  ufo.y += ufo.vy * dt;
  const target = Math.max(-0.35, Math.min(ufo.vy / 900, 0.65));
  ufo.rotation += (target - ufo.rotation) * dt * 5;

  spawnTimer += dt;
  if (spawnTimer >= CONFIG.spawnInterval) {
    spawnObstacle(); spawnTimer -= CONFIG.spawnInterval;
  }
  for (const o of obstacles) o.x -= CONFIG.speed * dt;
  obstacles = obstacles.filter(o => o.x + CONFIG.obstacleWidth > 0);
  sceneryOffset = (sceneryOffset + CONFIG.speed * 0.22 * dt) % WIDTH;
  checkCollision();
}
function drawCover(img, x, y, w, h) {
  if (!img || !img.complete || !img.naturalWidth) return false;
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale, sh = h / scale;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2,
                sw, sh, x, y, w, h);
  return true;
}
function drawBackground() {
  if (!drawCover(assets.background, 0, 0, WIDTH, HEIGHT)) {
    const g = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    g.addColorStop(0, "#75c9ed"); g.addColorStop(1, "#d4f1ff");
    ctx.fillStyle = g; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
  const clouds = ["cloud1", "cloud2", "cloud3"];
  clouds.forEach((name, i) => {
    const img = assets[name];
    if (img && img.complete && img.naturalWidth) {
      const x = ((i * 205 - sceneryOffset * (0.7 + i * 0.12)) % (WIDTH + 220)) - 110;
      ctx.globalAlpha = 0.75;
      ctx.drawImage(img, x, 75 + i * 95, 105, 70);
      ctx.globalAlpha = 1;
    }
  });
}
function drawBlock(x, y, w, h, flip = false) {
  const img = assets.block;
  if (img && img.complete && img.naturalWidth) {
    ctx.save();
    if (flip) { ctx.translate(x, y + h); ctx.scale(1, -1); ctx.drawImage(img, 0, 0, w, h); }
    else ctx.drawImage(img, x, y, w, h);
    ctx.restore();
  } else {
    ctx.fillStyle = "#59677c"; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#b5c5d8"; ctx.strokeRect(x, y, w, h);
  }
}
function drawObstacles() {
  for (const o of obstacles) {
    const topH = o.gapCenter - CONFIG.gap / 2;
    const bottomY = o.gapCenter + CONFIG.gap / 2;
    drawBlock(o.x, 0, CONFIG.obstacleWidth, topH);
    drawBlock(o.x, bottomY, CONFIG.obstacleWidth,
              HEIGHT - GROUND_HEIGHT - bottomY, true);
    ctx.fillStyle = "#35445b";
    ctx.fillRect(o.x - 4, topH - 12, CONFIG.obstacleWidth + 8, 12);
    ctx.fillRect(o.x - 4, bottomY, CONFIG.obstacleWidth + 8, 12);
  }
}
function drawUfo() {
  ctx.save();
  ctx.translate(ufo.x + ufo.width / 2, ufo.y + ufo.height / 2);
  ctx.rotate(ufo.rotation);
  const img = assets.ufo;
  if (img && img.complete && img.naturalWidth) {
    ctx.drawImage(img, -ufo.width / 2, -ufo.height / 2, ufo.width, ufo.height);
  } else {
    ctx.fillStyle = "#ffd84d"; ctx.beginPath();
    ctx.ellipse(0, 0, ufo.width / 2, ufo.height / 2, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawGround() {
  const y = HEIGHT - GROUND_HEIGHT;
  ctx.fillStyle = "#26354b"; ctx.fillRect(0, y, WIDTH, GROUND_HEIGHT);
  const img = assets.ground;
  if (img && img.complete && img.naturalWidth) {
    const tile = 36;
    for (let x = -(sceneryOffset % tile); x < WIDTH; x += tile)
      for (let yy = y; yy < HEIGHT; yy += tile)
        ctx.drawImage(img, x, yy, tile, tile);
  }
  ctx.fillStyle = "#d4e4f6"; ctx.fillRect(0, y, WIDTH, 5);
}
function draw() {
  drawBackground(); drawObstacles(); drawUfo(); drawGround();
}
function loop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.033);
  lastTime = timestamp; update(dt); draw();
  requestAnimationFrame(loop);
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", restartGame);
canvas.addEventListener("pointerdown", event => { event.preventDefault(); flap(); });
document.addEventListener("keydown", event => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault(); flap();
  }
});
resetUfo(); updateScore(); requestAnimationFrame(loop);

'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');
const startButton = document.getElementById('startButton');
const scoreLabel = document.getElementById('score');
const livesLabel = document.getElementById('lives');
const WIDTH = canvas.width;
const HEIGHT = canvas.height;

let running = false;
let score = 0;
let lives = 3;
let player;
let bullets = [];
let enemies = [];
let stars = [];
let keys = new Set();
let elapsedSinceSpawn = 0;
let elapsedSinceShot = 0;
let lastTime = 0;
let animationId = null;

function makeStars() {
  stars = Array.from({ length: 100 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * HEIGHT,
    radius: Math.random() * 1.6 + 0.4,
    speed: Math.random() * 20 + 8
  }));
}

function resetGame() {
  score = 0;
  lives = 3;
  player = { x: WIDTH / 2, y: HEIGHT - 58, width: 46, height: 42, speed: 380, invulnerable: 0 };
  bullets = [];
  enemies = [];
  keys.clear();
  elapsedSinceSpawn = 0;
  elapsedSinceShot = 0;
  scoreLabel.textContent = 'Score: 0';
  livesLabel.textContent = 'Lives: 3';
}

function startGame() {
  if (animationId !== null) cancelAnimationFrame(animationId);
  resetGame();
  running = true;
  overlay.classList.add('hidden');
  lastTime = performance.now();
  animationId = requestAnimationFrame(frame);
}

function endGame() {
  running = false;
  overlayTitle.textContent = 'Game Over';
  overlayText.textContent = `Final score: ${score}. Ready for another flight?`;
  startButton.textContent = 'Restart Game';
  overlay.classList.remove('hidden');
}

function spawnEnemy() {
  const width = 42;
  enemies.push({
    x: 24 + Math.random() * (WIDTH - 48),
    y: -32,
    width,
    height: 34,
    speed: 70 + Math.random() * 40
  });
}

function overlaps(a, b) {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2 &&
         Math.abs(a.y - b.y) < (a.height + b.height) / 2;
}

function update(dt) {
  for (const star of stars) {
    star.y += star.speed * dt;
    if (star.y > HEIGHT) { star.y = 0; star.x = Math.random() * WIDTH; }
  }
  const direction = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) -
                    (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  player.x = Math.max(player.width / 2, Math.min(WIDTH - player.width / 2, player.x + direction * player.speed * dt));
  player.invulnerable = Math.max(0, player.invulnerable - dt);

  elapsedSinceShot += dt;
  if (keys.has('Space') && elapsedSinceShot >= 0.22) {
    bullets.push({ x: player.x, y: player.y - 26, width: 6, height: 18, speed: 550 });
    elapsedSinceShot = 0;
  }
  elapsedSinceSpawn += dt;
  if (elapsedSinceSpawn >= 1.15) {
    spawnEnemy();
    elapsedSinceSpawn = 0;
  }
  for (const bullet of bullets) bullet.y -= bullet.speed * dt;
  for (const enemy of enemies) enemy.y += enemy.speed * dt;

  for (let i = bullets.length - 1; i >= 0; i--) {
    if (bullets[i].y < -20) { bullets.splice(i, 1); continue; }
    for (let j = enemies.length - 1; j >= 0; j--) {
      if (overlaps(bullets[i], enemies[j])) {
        bullets.splice(i, 1);
        enemies.splice(j, 1);
        score += 10;
        scoreLabel.textContent = `Score: ${score}`;
        break;
      }
    }
  }
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    if (enemy.y - enemy.height / 2 > HEIGHT) {
      enemies.splice(i, 1);
    } else if (player.invulnerable <= 0 && overlaps(player, enemy)) {
      enemies.splice(i, 1);
      lives--;
      livesLabel.textContent = `Lives: ${lives}`;
      player.invulnerable = 1.2;
      if (lives <= 0) { endGame(); return; }
    }
  }
}

function drawShip(x, y, width, height, enemy = false) {
  ctx.save();
  ctx.translate(x, y);
  if (enemy) ctx.rotate(Math.PI);
  ctx.fillStyle = enemy ? '#ff6b85' : '#64e6ff';
  ctx.beginPath();
  ctx.moveTo(0, -height / 2);
  ctx.lineTo(width / 2, height / 2);
  ctx.lineTo(0, height / 3);
  ctx.lineTo(-width / 2, height / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = enemy ? '#ffe0a0' : '#163d78';
  ctx.fillRect(-6, -3, 12, 15);
  ctx.restore();
}

function draw() {
  ctx.fillStyle = '#050b1c';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (const star of stars) {
    ctx.fillStyle = '#c5e6ff';
    ctx.globalAlpha = 0.35 + star.radius / 3;
    ctx.fillRect(star.x, star.y, star.radius, star.radius);
  }
  ctx.globalAlpha = 1;
  for (const bullet of bullets) {
    ctx.fillStyle = '#fff38c';
    ctx.shadowColor = '#fff38c';
    ctx.shadowBlur = 12;
    ctx.fillRect(bullet.x - bullet.width / 2, bullet.y - bullet.height / 2, bullet.width, bullet.height);
  }
  ctx.shadowBlur = 0;
  for (const enemy of enemies) drawShip(enemy.x, enemy.y, enemy.width, enemy.height, true);
  if (player && (player.invulnerable <= 0 || Math.floor(player.invulnerable * 10) % 2 === 0)) {
    drawShip(player.x, player.y, player.width, player.height);
  }
}

function frame(now) {
  if (!running) { animationId = null; draw(); return; }
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  update(dt);
  draw();
  if (running) animationId = requestAnimationFrame(frame);
  else animationId = null;
}

const gameKeys = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Space']);
window.addEventListener('keydown', (event) => {
  if (gameKeys.has(event.code) && running) {
    event.preventDefault();
    keys.add(event.code);
  }
});
window.addEventListener('keyup', (event) => {
  if (gameKeys.has(event.code)) {
    if (running) event.preventDefault();
    keys.delete(event.code);
  }
});
window.addEventListener('blur', () => keys.clear());
startButton.addEventListener('click', startGame);
makeStars();
resetGame();
draw();

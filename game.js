const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Éléments UI
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('high-score');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySubtitle = document.getElementById('overlay-subtitle');
const statusBadge = document.getElementById('status-badge');
const finalStats = document.getElementById('final-stats');
const finalScoreEl = document.getElementById('final-score');
const finalBestEl = document.getElementById('final-best');
const startBtn = document.getElementById('start-btn');
const resumeBtn = document.getElementById('resume-btn');
const btnText = document.getElementById('btn-text');
const muteBtn = document.getElementById('mute-btn');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');

// --- MOTEUR AUDIO SYNTHÉTISÉ (Web Audio API) ---
let isMuted = false;
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSound(type) {
  if (isMuted || !audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;

  if (type === 'powerup') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.18);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.18);
  } else if (type === 'shieldBreak') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    osc.start(now);
    osc.stop(now + 0.25);
  } else if (type === 'nearmiss') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(750, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
    osc.start(now);
    osc.stop(now + 0.09);
  } else if (type === 'levelup') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(660, now + 0.08);
    osc.frequency.setValueAtTime(880, now + 0.16);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'gameover') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.45);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
    osc.start(now);
    osc.stop(now + 0.45);
  }
}

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  iconSoundOn.classList.toggle('hidden', isMuted);
  iconSoundOff.classList.toggle('hidden', !isMuted);
});

// --- CONFIGURATION DU JEU ---
const PALETTE = [
  { fill: '#38bdf8', glow: 'rgba(56, 189, 248, 0.7)' },
  { fill: '#f43f5e', glow: 'rgba(244, 63, 94, 0.7)' },
  { fill: '#c084fc', glow: 'rgba(192, 132, 252, 0.7)' },
  { fill: '#fbbf24', glow: 'rgba(251, 191, 36, 0.7)' },
  { fill: '#34d399', glow: 'rgba(52, 211, 153, 0.7)' },
  { fill: '#fb923c', glow: 'rgba(251, 146, 60, 0.7)' }
];

let score = 0;
let level = 1;
let highScore = Number(localStorage.getItem('prismDriftBest')) || 0;
highScoreEl.textContent = highScore;

let isRunning = false;
let isPaused = false;
let enemies = [];
let powerups = [];
let particles = [];
let floatingTexts = [];
let trail = [];
let frameCount = 0;
let shakeTime = 0;

// États des bonus actifs
let hasShield = false;
let doubleScoreTimer = 0; // en frames (60fps = 1 sec)
const DOUBLE_SCORE_DURATION = 420; // 7 secondes

const player = {
  x: canvas.width / 2 - 18,
  y: canvas.height - 65,
  width: 36,
  height: 36,
  speed: 8
};

const keys = { ArrowLeft: false, ArrowRight: false };

// Contrôles Clavier & Pause
window.addEventListener('keydown', (e) => {
  if (e.key in keys) keys[e.key] = true;
  if ((e.code === 'Space' || e.key === 'p' || e.key === 'P') && isRunning) {
    e.preventDefault();
    togglePause();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key in keys) keys[e.key] = false;
});

function togglePause() {
  isPaused = !isPaused;
  pauseOverlay.classList.toggle('hidden', !isPaused);
  if (!isPaused) gameLoop();
}

resumeBtn.addEventListener('click', togglePause);

// Contrôle Souris
canvas.addEventListener('mousemove', (e) => {
  if (!isRunning || isPaused) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const mouseX = (e.clientX - rect.left) * scaleX;
  player.x = Math.max(0, Math.min(canvas.width - player.width, mouseX - player.width / 2));
});

// Contrôle Tactile
canvas.addEventListener('touchmove', (e) => {
  if (!isRunning || isPaused) return;
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const touchX = (e.touches[0].clientX - rect.left) * scaleX;
  player.x = Math.max(0, Math.min(canvas.width - player.width, touchX - player.width / 2));
}, { passive: false });

function createParticles(x, y, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 5 + 1.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: Math.random() * 4 + 2,
      color,
      alpha: 1,
      decay: Math.random() * 0.03 + 0.02
    });
  }
}

function addFloatingText(x, y, text, color) {
  floatingTexts.push({
    x,
    y,
    text,
    color,
    alpha: 1,
    vy: -1.5
  });
}

function addScore(points) {
  const finalPoints = doubleScoreTimer > 0 ? points * 2 : points;
  score += finalPoints;
  scoreEl.textContent = score;

  const newLevel = Math.floor(score / 20) + 1;
  if (newLevel > level) {
    level = newLevel;
    levelEl.textContent = level;
    playSound('levelup');
    addFloatingText(canvas.width / 2, canvas.height / 2, `NIVEAU ${level}`, '#34d399');
  }
}

function spawnEnemy() {
  const size = Math.random() * 24 + 22;
  const theme = PALETTE[Math.floor(Math.random() * PALETTE.length)];
  enemies.push({
    x: Math.random() * (canvas.width - size),
    y: -size,
    width: size,
    height: size,
    speed: Math.random() * 2.5 + 3.2 + level * 0.42,
    color: theme.fill,
    glow: theme.glow,
    rotation: 0,
    rotSpeed: (Math.random() - 0.5) * 0.06,
    nearMissed: false
  });
}

function spawnPowerup() {
  const type = Math.random() < 0.5 ? 'shield' : 'double';
  powerups.push({
    x: Math.random() * (canvas.width - 30) + 15,
    y: -20,
    radius: 13,
    speed: 3.5,
    type,
    color: type === 'shield' ? '#38bdf8' : '#fbbf24',
    pulse: 0
  });
}

function checkCollision(a, b) {
  const padding = 4;
  return (
    a.x + padding < b.x + b.width - padding &&
    a.x + a.width - padding > b.x + padding &&
    a.y + padding < b.y + b.height - padding &&
    a.y + a.height - padding > b.y + padding
  );
}

function checkNearMiss(p, e) {
  const margin = 24;
  return (
    p.x - margin < e.x + e.width &&
    p.x + p.width + margin > e.x &&
    p.y - margin < e.y + e.height &&
    p.y + p.height + margin > e.y
  );
}

function drawGrid() {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1;
  const step = 40;
  for (let x = 0; x < canvas.width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = (frameCount * 2) % step; y < canvas.height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function drawRoundedRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function update() {
  if (keys.ArrowLeft && player.x > 0) player.x -= player.speed;
  if (keys.ArrowRight && player.x + player.width < canvas.width) player.x += player.speed;

  if (doubleScoreTimer > 0) doubleScoreTimer--;

  // Traînée lumineuse
  trail.push({ x: player.x + player.width / 2, y: player.y + player.height / 2 });
  if (trail.length > 12) trail.shift();

  frameCount++;
  const spawnRate = Math.max(14, 34 - level * 2);
  if (frameCount % spawnRate === 0) spawnEnemy();
  if (frameCount % 480 === 0) spawnPowerup(); // Un bonus toutes les ~8 secondes

  // Mise à jour Power-ups
  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    p.y += p.speed;
    p.pulse += 0.1;

    const distX = (player.x + player.width / 2) - p.x;
    const distY = (player.y + player.height / 2) - p.y;
    const distance = Math.hypot(distX, distY);

    if (distance < p.radius + player.width / 2) {
      playSound('powerup');
      createParticles(p.x, p.y, p.color, 20);
      if (p.type === 'shield') {
        hasShield = true;
        addFloatingText(p.x, p.y - 10, 'BOUCLIER ACTIF', '#38bdf8');
      } else {
        doubleScoreTimer = DOUBLE_SCORE_DURATION;
        addFloatingText(p.x, p.y - 10, 'SCORE x2', '#fbbf24');
      }
      powerups.splice(i, 1);
      continue;
    }

    if (p.y > canvas.height + 30) powerups.splice(i, 1);
  }

  // Mise à jour Ennemis
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    enemy.y += enemy.speed;
    enemy.rotation += enemy.rotSpeed;

    // Collision directe
    if (checkCollision(player, enemy)) {
      if (hasShield) {
        hasShield = false;
        playSound('shieldBreak');
        shakeTime = 10;
        createParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#38bdf8', 28);
        addFloatingText(player.x + player.width / 2, player.y - 15, 'BOUCLIER BRISÉ', '#38bdf8');
        enemies.splice(i, 1);
        continue;
      } else {
        playSound('gameover');
        createParticles(player.x + player.width / 2, player.y + player.height / 2, enemy.color, 38);
        shakeTime = 16;
        gameOver();
        return;
      }
    }

    // Détection Frôlement (Near Miss)
    if (!enemy.nearMissed && enemy.y > player.y && checkNearMiss(player, enemy)) {
      enemy.nearMissed = true;
      playSound('nearmiss');
      addScore(3);
      addFloatingText(player.x + player.width / 2, player.y - 12, '+3 FRÔLEMENT', '#c084fc');
    }

    if (enemy.y > canvas.height) {
      createParticles(enemy.x + enemy.width / 2, canvas.height - 5, enemy.color, 5);
      enemies.splice(i, 1);
      addScore(1);
    }
  }

  // Mise à jour Particules
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= p.decay;
    if (p.alpha <= 0) particles.splice(i, 1);
  }

  // Mise à jour Textes Flottants
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.y += ft.vy;
    ft.alpha -= 0.02;
    if (ft.alpha <= 0) floatingTexts.splice(i, 1);
  }
}

function draw() {
  ctx.save();

  if (shakeTime > 0) {
    ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    shakeTime--;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // Barre de progression si Score x2 actif
  if (doubleScoreTimer > 0) {
    const ratio = doubleScoreTimer / DOUBLE_SCORE_DURATION;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
    ctx.fillRect(0, 0, canvas.width, 4);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, 0, canvas.width * ratio, 4);
  }

  // Traînée du joueur
  const trailColor = doubleScoreTimer > 0 ? '251, 191, 36' : '56, 189, 248';
  trail.forEach((t, index) => {
    const ratio = index / trail.length;
    ctx.fillStyle = `rgba(${trailColor}, ${ratio * 0.25})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, (player.width / 2) * ratio, 0, Math.PI * 2);
    ctx.fill();
  });

  // Vaisseau Joueur
  ctx.save();
  ctx.shadowBlur = 20;
  ctx.shadowColor = doubleScoreTimer > 0 ? '#fbbf24' : '#38bdf8';
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(player.x + player.width / 2, player.y);
  ctx.lineTo(player.x + player.width, player.y + player.height);
  ctx.lineTo(player.x + player.width / 2, player.y + player.height - 8);
  ctx.lineTo(player.x, player.y + player.height);
  ctx.closePath();
  ctx.fill();

  // Bulle de Bouclier si actif
  if (hasShield) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x + player.width / 2, player.y + player.height / 2 + 2, player.width * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.fill();
  }
  ctx.restore();

  // Power-ups
  powerups.forEach((p) => {
    ctx.save();
    const r = p.radius + Math.sin(p.pulse) * 2;
    ctx.shadowBlur = 16;
    ctx.shadowColor = p.color;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0b0f1a';
    ctx.font = 'bold 11px Space Grotesk, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.type === 'shield' ? 'S' : '2X', p.x, p.y + 0.5);
    ctx.restore();
  });

  // Ennemis multicolores
  enemies.forEach((enemy) => {
    ctx.save();
    ctx.translate(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
    ctx.rotate(enemy.rotation);
    ctx.shadowBlur = 18;
    ctx.shadowColor = enemy.glow;
    ctx.fillStyle = enemy.color;
    drawRoundedRect(-enemy.width / 2, -enemy.height / 2, enemy.width, enemy.height, 8);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    drawRoundedRect(-enemy.width / 2 + 4, -enemy.height / 2 + 4, enemy.width - 8, 5, 3);
    ctx.restore();
  });

  // Particules
  particles.forEach((p) => {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Textes Flottants
  floatingTexts.forEach((ft) => {
    ctx.save();
    ctx.globalAlpha = ft.alpha;
    ctx.fillStyle = ft.color;
    ctx.font = 'bold 12px Space Grotesk, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  });

  ctx.restore();
}

function gameLoop() {
  if (!isRunning || isPaused) return;
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

function startGame() {
  initAudio();
  score = 0;
  level = 1;
  frameCount = 0;
  enemies = [];
  powerups = [];
  particles = [];
  floatingTexts = [];
  trail = [];
  hasShield = false;
  doubleScoreTimer = 0;
  isPaused = false;
  player.x = canvas.width / 2 - player.width / 2;

  scoreEl.textContent = '0';
  levelEl.textContent = '1';

  isRunning = true;
  pauseOverlay.classList.add('hidden');
  overlay.classList.add('opacity-0', 'pointer-events-none');
  gameLoop();
}

function gameOver() {
  isRunning = false;
  draw();

  if (score > highScore) {
    highScore = score;
    localStorage.setItem('prismDriftBest', highScore);
    highScoreEl.textContent = highScore;
  }

  statusBadge.textContent = 'Session Terminée';
  statusBadge.className = 'px-3 py-1 mb-3 text-[11px] font-semibold tracking-widest uppercase rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30';
  overlayTitle.textContent = 'GAME OVER';
  overlaySubtitle.classList.add('hidden');

  finalStats.classList.remove('hidden');
  finalScoreEl.textContent = score;
  finalBestEl.textContent = highScore;
  btnText.textContent = 'REJOUER';

  overlay.classList.remove('opacity-0', 'pointer-events-none');
}

startBtn.addEventListener('click', startGame);
const loader = document.getElementById('loader');
const startButton = document.getElementById('startButton');
const continueBtn = document.getElementById('continueBtn');
const letterButton = document.getElementById('letterButton');
const viewGalleryBtn = document.getElementById('viewGalleryBtn');
const seeCakeBtn = document.getElementById('seeCakeBtn');
const celebrateBtn = document.getElementById('celebrateBtn');
const replayBtn = document.getElementById('replayBtn');
const scoreEl = document.getElementById('score');
const timerEl = document.getElementById('timer');
const gameArea = document.getElementById('gameArea');
const basket = document.getElementById('basket');
const toast = document.getElementById('toast');
const canvas = document.getElementById('fireworksCanvas');
const ctx = canvas.getContext('2d');

const pages = Array.from(document.querySelectorAll('.page'));
const sections = {
  landing: document.getElementById('landing'),
  game: document.getElementById('game'),
  reveal: document.getElementById('reveal'),
  letter: document.getElementById('letter'),
  gallery: document.getElementById('gallery'),
  cake: document.getElementById('cake'),
  final: document.getElementById('final'),
};

let score = 0;
let timeLeft = 30;
let gameActive = false;
let gameInterval = null;
let spawnInterval = null;
let animationFrame = null;
let confettiAnimation = null;
let confettiPieces = [];
let confettiActive = false;
let width = 0;
let height = 0;

function resizeCanvas() {
  // Use client size so CSS-scaled canvas works on mobile
  width = canvas.clientWidth || window.innerWidth;
  height = canvas.clientHeight || window.innerHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.floor(width * ratio));
  canvas.height = Math.max(1, Math.floor(height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function showSection(sectionId) {
  pages.forEach((page) => {
    if (page.id === sectionId) {
      page.classList.remove('hidden');
      page.classList.add('active');
    } else {
      page.classList.add('hidden');
      page.classList.remove('active');
    }
  });

  if (sectionId === 'final') {
    startConfetti();
  } else {
    stopConfetti();
  }
}

function hideLoader() {
  showSection('landing');
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(showToast.timeoutId);
  showToast.timeoutId = setTimeout(() => {
    toast.classList.remove('visible');
  }, 2600);
}

function resetGame() {
  score = 0;
  timeLeft = 30;
  updateScore();
  updateTimer();
  continueBtn && continueBtn.classList.add('hidden');

  const activeHearts = gameArea ? gameArea.querySelectorAll('.heart') : [];
  activeHearts.forEach((heart) => heart.remove());

  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }

  if (spawnInterval) {
    clearInterval(spawnInterval);
    spawnInterval = null;
  }

  if (gameInterval) {
    clearInterval(gameInterval);
    gameInterval = null;
  }
}

function updateScore() {
  if (scoreEl) scoreEl.textContent = score;
}

function updateTimer() {
  if (timerEl) timerEl.textContent = timeLeft;
}

function endGame() {
  if (!gameActive) {
    return;
  }

  gameActive = false;
  clearInterval(spawnInterval);
  clearInterval(gameInterval);
  spawnInterval = null;
  gameInterval = null;
  continueBtn && continueBtn.classList.remove('hidden');

  if (score >= 15) {
    showToast('Great job! The gift is ready.');
  } else {
    showToast('Time is up — the reveal is still waiting.');
  }
}

function spawnHeart() {
  if (!gameArea) return null;
  const heart = document.createElement('div');
  heart.className = 'heart';
  heart.textContent = '❤️';
  const areaWidth = gameArea.clientWidth || window.innerWidth;
  const startX = Math.random() * Math.max(1, (areaWidth - 42));
  heart.style.left = `${startX}px`;
  heart.style.top = '-36px';
  gameArea.appendChild(heart);

  return {
    element: heart,
    x: startX,
    y: -36,
    speed: 1.4 + Math.random() * 1.6,
  };
}

function startGameAnimation() {
  function updateHearts() {
    if (!gameActive || !gameArea) {
      return;
    }

    const basketRect = basket.getBoundingClientRect();
    const areaRect = gameArea.getBoundingClientRect();
    const heartElements = Array.from(gameArea.querySelectorAll('.heart'));

    heartElements.forEach((heartElement) => {
      const currentY = parseFloat(heartElement.style.top) || 0;
      const speed = parseFloat(heartElement.dataset.speed) || 2;
      const nextY = currentY + speed;
      heartElement.style.top = `${nextY}px`;

      const heartRect = heartElement.getBoundingClientRect();
      const isCaptured =
        heartRect.bottom >= basketRect.top + 4 &&
        heartRect.left + 8 >= basketRect.left &&
        heartRect.right - 8 <= basketRect.right;

      if (isCaptured) {
        heartElement.remove();
        score += 1;
        updateScore();
        if (score >= 15) {
          endGame();
        }
        return;
      }

      if (nextY > areaRect.height + 24) {
        heartElement.remove();
      }
    });

    if (gameActive) {
      animationFrame = requestAnimationFrame(updateHearts);
    }
  }

  animationFrame = requestAnimationFrame(updateHearts);
}

function startGame() {
  resetGame();
  showSection('game');
  gameActive = true;
  if (basket) basket.style.left = 'calc(50% - 26px)';

  spawnInterval = setInterval(() => {
    const heartData = spawnHeart();
    if (heartData && heartData.element) {
      heartData.element.dataset.speed = heartData.speed;
    }
  }, 700);

  gameInterval = setInterval(() => {
    timeLeft -= 1;
    updateTimer();
    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);

  startGameAnimation();
}

function handlePointerMove(clientX) {
  if (!gameArea || !basket) return;
  const areaRect = gameArea.getBoundingClientRect();
  const x = clientX - areaRect.left - basket.clientWidth / 2;
  const minLeft = 8;
  const maxLeft = gameArea.clientWidth - basket.clientWidth - 8;
  basket.style.left = `${Math.min(Math.max(x, minLeft), Math.max(maxLeft, minLeft))}px`;
}

function handleMouseMove(event) {
  handlePointerMove(event.clientX);
}

function handleTouchMove(event) {
  if (!gameActive) return;
  // touchmove might contain multiple touches; use the first
  const touch = event.touches && event.touches[0];
  if (!touch) return;
  handlePointerMove(touch.clientX);
}

// Unified pointer events (preferred) with fallbacks
if (gameArea) {
  // Prevent default scrolling during gameplay when using touch
  gameArea.style.touchAction = 'none';

  // Pointer API handles mouse, pen, and touch on supporting browsers
  gameArea.addEventListener('pointermove', (e) => {
    if (!gameActive) return;
    handlePointerMove(e.clientX);
  }, { passive: true });

  gameArea.addEventListener('pointerdown', (e) => {
    if (!gameActive) return;
    handlePointerMove(e.clientX);
  }, { passive: true });

  // Fallbacks for older browsers
  gameArea.addEventListener('mousemove', (e) => {
    if (!gameActive) return;
    handleMouseMove(e);
  }, { passive: true });

  gameArea.addEventListener('touchstart', (event) => {
    if (!gameActive) return;
    event.preventDefault();
    handleTouchMove(event);
  }, { passive: false });

  gameArea.addEventListener('touchmove', (event) => {
    if (!gameActive) return;
    // preventDefault kept to stop page scrolling during gameplay on mobile
    event.preventDefault();
    handleTouchMove(event);
  }, { passive: false });
}

class ConfettiPiece {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = Math.random() * width;
    this.y = Math.random() * -height;
    this.size = 6 + Math.random() * 8;
    this.velocityX = (Math.random() - 0.5) * 2.8;
    this.velocityY = 2 + Math.random() * 3;
    this.tilt = Math.random() * 360;
    this.tiltSpeed = 0.08 + Math.random() * 0.12;
    this.color = ['#ff8bb0', '#f9d37b', '#73d6ff', '#8df5b1', '#d282ff'][
      Math.floor(Math.random() * 5)
    ];
  }

  update() {
    this.x += this.velocityX;
    this.y += this.velocityY;
    this.tilt += this.tiltSpeed;

    if (this.y > height + 20) {
      this.reset();
      this.y = -20;
    }

    if (this.x < -20 || this.x > width + 20) {
      this.x = Math.random() * width;
    }
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size * 0.4);
    ctx.restore();
  }
}

function startConfetti() {
  if (confettiActive) {
    return;
  }

  confettiActive = true;
  canvas.style.opacity = '1';
  // Reduce piece count on small screens for performance
  const count = Math.min(160, Math.max(60, Math.floor((width * height) / 8000)));
  confettiPieces = Array.from({ length: count }, () => new ConfettiPiece());
  runConfetti();
}

function stopConfetti() {
  confettiActive = false;
  canvas.style.opacity = '0';
  if (confettiAnimation) {
    cancelAnimationFrame(confettiAnimation);
    confettiAnimation = null;
  }
  if (ctx) ctx.clearRect(0, 0, width, height);
}

function runConfetti() {
  if (!confettiActive) {
    return;
  }

  ctx.clearRect(0, 0, width, height);
  confettiPieces.forEach((piece) => {
    piece.update();
    piece.draw();
  });
  confettiAnimation = requestAnimationFrame(runConfetti);
}

startButton && startButton.addEventListener('click', startGame);
continueBtn && continueBtn.addEventListener('click', () => showSection('reveal'));
letterButton && letterButton.addEventListener('click', () => showSection('letter'));
viewGalleryBtn && viewGalleryBtn.addEventListener('click', () => showSection('gallery'));
seeCakeBtn && seeCakeBtn.addEventListener('click', () => showSection('cake'));
celebrateBtn && celebrateBtn.addEventListener('click', () => showSection('final'));
replayBtn && replayBtn.addEventListener('click', () => window.location.reload());

setTimeout(() => {
  hideLoader();
}, 1800);

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

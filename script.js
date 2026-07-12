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
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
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
  continueBtn.classList.add('hidden');

  const activeHearts = gameArea.querySelectorAll('.heart');
  activeHearts.forEach((heart) => heart.remove());

  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
  }

  if (spawnInterval) {
    clearInterval(spawnInterval);
  }

  if (gameInterval) {
    clearInterval(gameInterval);
  }
}

function updateScore() {
  scoreEl.textContent = score;
}

function updateTimer() {
  timerEl.textContent = timeLeft;
}

function endGame() {
  if (!gameActive) {
    return;
  }

  gameActive = false;
  clearInterval(spawnInterval);
  clearInterval(gameInterval);
  continueBtn.classList.remove('hidden');

  if (score >= 15) {
    showToast('Great job! The gift is ready.');
  } else {
    showToast('Time is up — the reveal is still waiting.');
  }
}

function spawnHeart() {
  const heart = document.createElement('div');
  heart.className = 'heart';
  heart.textContent = '❤️';
  const areaWidth = gameArea.clientWidth;
  const startX = Math.random() * (areaWidth - 42);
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
  const hearts = Array.from(gameArea.querySelectorAll('.heart')).map((element) => ({
    element,
    x: parseFloat(element.style.left),
    y: parseFloat(element.style.top),
    speed: parseFloat(element.dataset.speed) || 2,
  }));

  function updateHearts() {
    if (!gameActive) {
      return;
    }

    const basketRect = basket.getBoundingClientRect();
    const areaRect = gameArea.getBoundingClientRect();
    const heartElements = Array.from(gameArea.querySelectorAll('.heart'));

    heartElements.forEach((heartElement) => {
      const currentY = parseFloat(heartElement.style.top);
      const currentX = parseFloat(heartElement.style.left);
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
  basket.style.left = 'calc(50% - 26px)';

  spawnInterval = setInterval(() => {
    const heartData = spawnHeart();
    heartData.element.dataset.speed = heartData.speed;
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
  const areaRect = gameArea.getBoundingClientRect();
  const x = clientX - areaRect.left - basket.clientWidth / 2;
  const minLeft = 8;
  const maxLeft = gameArea.clientWidth - basket.clientWidth - 8;
  basket.style.left = `${Math.min(Math.max(x, minLeft), maxLeft)}px`;
}

function handleMouseMove(event) {
  handlePointerMove(event.clientX);
}

function handleTouchMove(event) {
  if (!gameActive) return;
  event.preventDefault();
  const touch = event.touches[0];
  if (!touch) return;
  handlePointerMove(touch.clientX);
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
  confettiPieces = Array.from({ length: 120 }, () => new ConfettiPiece());
  runConfetti();
}

function stopConfetti() {
  confettiActive = false;
  canvas.style.opacity = '0';
  if (confettiAnimation) {
    cancelAnimationFrame(confettiAnimation);
  }
  ctx.clearRect(0, 0, width, height);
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

startButton.addEventListener('click', startGame);
continueBtn.addEventListener('click', () => showSection('reveal'));
letterButton.addEventListener('click', () => showSection('letter'));
viewGalleryBtn.addEventListener('click', () => showSection('gallery'));
seeCakeBtn.addEventListener('click', () => showSection('cake'));
celebrateBtn.addEventListener('click', () => showSection('final'));
replayBtn.addEventListener('click', () => window.location.reload());
gameArea.addEventListener('mousemove', handleMouseMove);
gameArea.addEventListener('touchmove', handleTouchMove, { passive: false });

gameArea.addEventListener('touchstart', (event) => {
  if (!gameActive) return;
  event.preventDefault();
  handleTouchMove(event);
});

setTimeout(() => {
  hideLoader();
}, 1800);

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

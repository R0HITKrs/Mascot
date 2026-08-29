/**
 * Browser Homescreen (New Tab) Script: Real-time Spring-Pendulum Physics & Sync
 */

const PRESET_CHARACTERS = [
  // Lucky Dangles & Charms (integrated ropes)
  { id: 'nimbu-mirchi', name: 'Nimbu Mirchi', file: 'assets/nimbu-mirchi.png', hanger: 'jute', isTall: true, hasOwnRope: true },
  { id: 'nazar-battu', name: 'Nazar Battu', file: 'assets/lucky_nazar_battu.jpg', hanger: 'jute', isTall: true, hasOwnRope: true },
  { id: 'fengshui-coins', name: 'Feng Shui Coins', file: 'assets/lucky_fengshui_coins.jpg', hanger: 'redsilk', isTall: true, hasOwnRope: true },
  { id: 'omamori', name: 'Omamori Amulet', file: 'assets/lucky_omamori.jpg', hanger: 'redsilk', isTall: true, hasOwnRope: true },
  { id: 'maneki-neko', name: 'Maneki Neko', file: 'assets/lucky_maneki.jpg', hanger: 'redsilk', isTall: true, hasOwnRope: true },
  // Animated GIFs (use chain)
  { id: 'gif-1', name: 'Animated GIF 1', file: 'assets/mascot.gif', hanger: 'silver', isTall: false, hasOwnRope: false },
  { id: 'gif-2', name: 'Animated GIF 2', file: 'assets/mascot2.gif', hanger: 'silver', isTall: false, hasOwnRope: false },
  // Classic Mascots (use chain)
  { id: 'cat', name: 'Mascot Kitty', file: 'assets/mascot.png', hanger: 'gold', isTall: false, hasOwnRope: false },
  { id: 'capybara', name: 'Capybara', file: 'assets/capybara.svg', hanger: 'silver', isTall: false, hasOwnRope: false },
  { id: 'dino', name: 'Dino', file: 'assets/dino.svg', hanger: 'silver', isTall: false, hasOwnRope: false },
  { id: 'ghost', name: 'Ghost', file: 'assets/ghost.svg', hanger: 'silver', isTall: false, hasOwnRope: false }
];

function getCharacterMeta(characterId) {
  return PRESET_CHARACTERS.find(c => c.id === characterId) || PRESET_CHARACTERS[0];
}

function getCharacterSrc(characterId, customData) {
  if (characterId === 'custom' && customData) {
    return customData;
  }
  const meta = getCharacterMeta(characterId);
  return meta.file;
}

function getHangerStyle(characterId, userRopeChoice) {
  if (userRopeChoice && userRopeChoice !== 'auto') {
    return userRopeChoice;
  }
  const meta = getCharacterMeta(characterId);
  return meta.hanger || 'silver';
}

// =========================================================================
// REAL-TIME SPRING-PENDULUM PHYSICS ENGINE (60 FPS / Low-Energy Sleep)
// =========================================================================
class PhysicsPendulumEngine {
  constructor(pendulumEl, onUpdate) {
    this.el = pendulumEl;
    this.onUpdate = onUpdate;

    this.theta = 0;
    this.omega = 0;
    this.isDragging = false;
    this.isSleeping = false;
    this.animFrameId = null;
    this.lastTime = 0;

    this.gravity = 28.0;
    this.length = 1.0;
    this.damping = 1.4;
    this.ambientSwayAmp = 0.05;
    this.ambientTime = 0;

    this.anchorX = 0;
    this.anchorY = 0;
    this.dragSamples = [];

    this.initEvents();
    this.wake();
  }

  setSpeedProfile(speed) {
    if (speed === 'gentle') {
      this.gravity = 18.0;
      this.damping = 1.8;
    } else if (speed === 'energetic') {
      this.gravity = 42.0;
      this.damping = 0.9;
    } else {
      this.gravity = 28.0;
      this.damping = 1.4;
    }
    this.wake();
  }

  setTall(isTall) {
    this.length = isTall ? 1.45 : 1.0;
    this.wake();
  }

  updateAnchorPos() {
    const rect = this.el.getBoundingClientRect();
    this.anchorX = rect.left + rect.width / 2;
    this.anchorY = rect.top;
  }

  initEvents() {
    const startDrag = (clientX, clientY, e) => {
      this.updateAnchorPos();
      this.isDragging = true;
      this.el.classList.add('is-dragging');
      this.dragSamples = [{ x: clientX, y: clientY, t: performance.now() }];
      this.wake();

      const onMove = (moveEvt) => {
        const x = moveEvt.clientX || (moveEvt.touches && moveEvt.touches[0].clientX);
        const y = moveEvt.clientY || (moveEvt.touches && moveEvt.touches[0].clientY);
        if (x === undefined || y === undefined) return;

        const dx = x - this.anchorX;
        const dy = Math.max(15, y - this.anchorY);
        const targetAngle = Math.atan2(dx, dy);

        this.theta = targetAngle;
        this.omega = 0;

        const now = performance.now();
        this.dragSamples.push({ x, y, t: now });
        if (this.dragSamples.length > 5) this.dragSamples.shift();
      };

      const onEnd = () => {
        this.isDragging = false;
        this.el.classList.remove('is-dragging');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onEnd);
        window.removeEventListener('touchmove', onMove);
        window.removeEventListener('touchend', onEnd);

        if (this.dragSamples.length >= 2) {
          const first = this.dragSamples[0];
          const last = this.dragSamples[this.dragSamples.length - 1];
          const dt = (last.t - first.t) / 1000;
          if (dt > 0.01 && dt < 0.3) {
            const dx = last.x - first.x;
            const throwVelocity = (dx / dt) * 0.012;
            this.omega = Math.max(-25, Math.min(25, throwVelocity));
          }
        }

        this.wake();
      };

      window.addEventListener('mousemove', onMove, { passive: true });
      window.addEventListener('mouseup', onEnd);
      window.addEventListener('touchmove', onMove, { passive: true });
      window.addEventListener('touchend', onEnd);
    };

    this.el.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      startDrag(e.clientX, e.clientY, e);
    });

    this.el.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches[0]) {
        startDrag(e.touches[0].clientX, e.touches[0].clientY, e);
      }
    }, { passive: true });

    window.addEventListener('wheel', (e) => {
      const impulse = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.008, 2.5);
      this.applyImpulse(impulse);
    }, { passive: true });
  }

  applyImpulse(radVelocity) {
    this.omega += radVelocity;
    this.omega = Math.max(-30, Math.min(30, this.omega));
    this.wake();
  }

  wake() {
    if (this.isSleeping) {
      this.isSleeping = false;
      this.lastTime = performance.now();
      this.loop();
    } else if (!this.animFrameId) {
      this.lastTime = performance.now();
      this.loop();
    }
  }

  loop() {
    this.animFrameId = requestAnimationFrame((now) => {
      if (!this.lastTime) this.lastTime = now;
      let dt = (now - this.lastTime) / 1000;
      this.lastTime = now;

      if (dt > 0.1) dt = 0.1;
      this.ambientTime += dt;

      if (!this.isDragging) {
        const ambientDrift = Math.sin(this.ambientTime * 1.8) * this.ambientSwayAmp;
        const restoringForce = -(this.gravity / this.length) * Math.sin(this.theta);
        const dampingForce = -this.damping * this.omega;
        const alpha = restoringForce + dampingForce + (Math.abs(this.theta) < 0.1 ? ambientDrift : 0);

        this.omega += alpha * dt;
        this.theta += this.omega * dt;

        if (
          Math.abs(this.theta) < 0.003 &&
          Math.abs(this.omega) < 0.003 &&
          !this.isDragging
        ) {
          this.theta = Math.sin(this.ambientTime * 1.8) * 0.03;
          this.omega = 0;
          this.render();
        }
      }

      this.render();
      this.loop();
    });
  }

  render() {
    const degrees = (this.theta * 180) / Math.PI;
    this.el.style.setProperty('--pendulum-angle', `${degrees.toFixed(2)}deg`);
    if (this.onUpdate) this.onUpdate(degrees);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const pendulum = document.getElementById('keychainPendulum');
  const mascotImg = document.getElementById('mascotImage');
  const mascotCharm = document.getElementById('mascotCharm');
  const chainAssembly = document.getElementById('chainAssembly');
  const mascotToast = document.getElementById('mascotToast');

  let currentMascotId = 'nimbu-mirchi';
  let customMascotData = null;
  let currentRopeChoice = 'auto';

  // Initialize Physics Engine
  const defaultMeta = getCharacterMeta(currentMascotId);
  const physicsEngine = new PhysicsPendulumEngine(pendulum);
  physicsEngine.setTall(defaultMeta.isTall);

  // 1. Live Mascot Updating
  function updateMascotView(mascotId, customData, userRope, showToast = false) {
    currentMascotId = mascotId;
    customMascotData = customData;
    currentRopeChoice = userRope || currentRopeChoice;

    if (!mascotImg) return;

    const meta = getCharacterMeta(mascotId);
    const newSrc = getCharacterSrc(mascotId, customData);
    const activeHanger = getHangerStyle(mascotId, currentRopeChoice);

    // Update Hanger Rope Style & Visibility
    if (pendulum) {
      pendulum.classList.toggle('no-chain', !!meta.hasOwnRope);
    }

    if (chainAssembly) {
      chainAssembly.className = `chain-assembly hanger-${activeHanger}`;
    }

    if (mascotCharm) {
      mascotCharm.classList.toggle('charm-tall', !!meta.isTall);
    }
    physicsEngine.setTall(meta.isTall);

    mascotImg.classList.add('mascot-flip');
    setTimeout(() => {
      mascotImg.src = newSrc;
      mascotImg.classList.remove('mascot-flip');
    }, 150);

    if (showToast && mascotToast) {
      mascotToast.textContent = (mascotId === 'custom') ? 'Custom GIF' : meta.name;
      mascotToast.classList.add('show');
      clearTimeout(mascotToast._timer);
      mascotToast._timer = setTimeout(() => {
        mascotToast.classList.remove('show');
      }, 1800);
    }
  }

  function updateSpeed(speed) {
    physicsEngine.setSpeedProfile(speed);
  }

  if (mascotImg) {
    mascotImg.onerror = () => {
      mascotImg.onerror = null;
      mascotImg.src = 'assets/nimbu-mirchi.png';
    };
  }

  // 2. Load and Sync Storage
  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
    chrome.storage.sync.get(['selectedMascot', 'customMascotData', 'swaySpeed', 'ropeStyle'], (res) => {
      if (res?.selectedMascot) {
        updateMascotView(res.selectedMascot, res.customMascotData || null, res.ropeStyle || 'auto', false);
      }
      if (res?.swaySpeed) {
        updateSpeed(res.swaySpeed);
      }
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'sync') {
        chrome.storage.sync.get(['selectedMascot', 'customMascotData', 'ropeStyle', 'swaySpeed'], (res) => {
          updateMascotView(res.selectedMascot, res.customMascotData, res.ropeStyle, true);
          if (res.swaySpeed) updateSpeed(res.swaySpeed);
        });
      }
    });
  }

  // 3. Keychain Mascot Click & Double Click Interaction
  let lastClickTime = 0;

  if (pendulum) {
    pendulum.addEventListener('click', (e) => {
      e.stopPropagation();

      const now = performance.now();
      if (now - lastClickTime < 300) {
        const currentIndex = PRESET_CHARACTERS.findIndex(c => c.id === currentMascotId);
        let nextIndex = (currentIndex + 1) % PRESET_CHARACTERS.length;
        const nextChar = PRESET_CHARACTERS[nextIndex];

        updateMascotView(nextChar.id, null, currentRopeChoice, true);

        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
          chrome.storage.sync.set({ selectedMascot: nextChar.id });
        }
        return;
      }
      lastClickTime = now;

      const rect = pendulum.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const isRightSide = clickX > rect.width / 2;
      const impulse = (isRightSide ? 1 : -1) * (14.0 + Math.random() * 6.0);

      physicsEngine.applyImpulse(impulse);
      createSparkles(pendulum);
    });

    pendulum.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        physicsEngine.applyImpulse(18.0);
        createSparkles(pendulum);
      }
    });
  }

  function createSparkles(targetElement) {
    const colors = ['#f59e0b', '#ef4444', '#10b981', '#fbbf24', '#8b5cf6', '#ec4899'];
    for (let i = 0; i < 8; i++) {
      const sparkle = document.createElement('div');
      sparkle.className = 'click-sparkle';
      
      const angle = (i / 8) * 2 * Math.PI;
      const distance = 35 + Math.random() * 30;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;

      sparkle.style.setProperty('--tx', `${tx}px`);
      sparkle.style.setProperty('--ty', `${ty}px`);
      sparkle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];

      targetElement.appendChild(sparkle);

      sparkle.addEventListener('animationend', () => {
        sparkle.remove();
      });
    }
  }
});

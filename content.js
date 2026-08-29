/**
 * Physics-Driven Keychain Mascot & Lucky Dangles Content Script
 * Manifest V3 Chrome Extension - Real-time Spring-Pendulum Physics Engine
 */

(() => {
  const CONTAINER_ID = 'chrome-keychain-mascot-root';

  if (document.getElementById(CONTAINER_ID)) {
    return;
  }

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
    return chrome.runtime.getURL(meta.file);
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

      // State
      this.theta = 0;             // Angle (radians)
      this.omega = 0;             // Angular velocity (rad/s)
      this.isDragging = false;
      this.isSleeping = false;
      this.animFrameId = null;
      this.lastTime = 0;

      // Physics Parameters
      this.gravity = 28.0;        // Gravitational acceleration factor
      this.length = 1.0;          // Base pendulum length (short vs tall)
      this.damping = 1.4;         // Air resistance & joint friction
      this.ambientSwayAmp = 0.05; // Natural subtle breeze (radians)
      this.ambientTime = 0;

      // Drag Tracking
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
        // normal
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
          const dy = Math.max(15, y - this.anchorY); // Prevent flipping over anchor
          const targetAngle = Math.atan2(dx, dy);

          // Smooth elastic pull
          this.theta = targetAngle;
          this.omega = 0;

          // Record samples for velocity throw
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

          // Calculate throw velocity from recent drag samples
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
        if (e.button !== 0) return; // Left click only
        startDrag(e.clientX, e.clientY, e);
      });

      this.el.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches[0]) {
          startDrag(e.touches[0].clientX, e.touches[0].clientY, e);
        }
      }, { passive: true });

      // Page Scroll Inertia Reaction
      let scrollTimer = null;
      window.addEventListener('wheel', (e) => {
        const impulse = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.008, 2.5);
        this.applyImpulse(impulse);
      }, { passive: true });
    }

    applyImpulse(radVelocity) {
      this.omega += radVelocity;
      // Clamp max velocity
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

    sleep() {
      this.isSleeping = true;
      if (this.animFrameId) {
        cancelAnimationFrame(this.animFrameId);
        this.animFrameId = null;
      }
    }

    loop() {
      this.animFrameId = requestAnimationFrame((now) => {
        if (!this.lastTime) this.lastTime = now;
        let dt = (now - this.lastTime) / 1000;
        this.lastTime = now;

        // Clamp dt for tab switching stability
        if (dt > 0.1) dt = 0.1;

        this.ambientTime += dt;

        if (!this.isDragging) {
          // Mathematical Pendulum Equation of Motion:
          // alpha = -(g / L) * sin(theta) - damping * omega + ambientDrift
          const ambientDrift = Math.sin(this.ambientTime * 1.8) * this.ambientSwayAmp;
          const restoringForce = -(this.gravity / this.length) * Math.sin(this.theta);
          const dampingForce = -this.damping * this.omega;
          const alpha = restoringForce + dampingForce + (Math.abs(this.theta) < 0.1 ? ambientDrift : 0);

          // Semi-implicit Euler integration
          this.omega += alpha * dt;
          this.theta += this.omega * dt;

          // Check if settled to sleep
          if (
            Math.abs(this.theta) < 0.003 &&
            Math.abs(this.omega) < 0.003 &&
            !this.isDragging
          ) {
            // Settle precisely to ambient drift
            this.theta = Math.sin(this.ambientTime * 1.8) * 0.03;
            this.omega = 0;
            this.render();
            // Continue ambient drift smoothly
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

  // =========================================================================
  // DOM INJECTION & SETUP
  // =========================================================================
  function initKeychain() {
    if (document.getElementById(CONTAINER_ID)) return;

    // 1. Create Host Element
    const host = document.createElement('div');
    host.id = CONTAINER_ID;

    // 2. Attach Isolated Shadow DOM
    const shadowRoot = host.attachShadow({ mode: 'open' });

    // 3. Link Encapsulated Stylesheet
    const styleLink = document.createElement('link');
    styleLink.rel = 'stylesheet';
    styleLink.href = chrome.runtime.getURL('style.css');
    shadowRoot.appendChild(styleLink);

    // Initial state
    let currentMascotId = 'nimbu-mirchi';
    let customMascotData = null;
    let currentSpeed = 'normal';
    let currentRopeChoice = 'auto';

    // 4. Build DOM Structure
    const defaultMeta = getCharacterMeta(currentMascotId);
    const defaultSrc = getCharacterSrc(currentMascotId, customMascotData);
    const initialHanger = getHangerStyle(currentMascotId, currentRopeChoice);

    const container = document.createElement('div');
    container.className = 'keychain-container';
    container.innerHTML = `
      <div class="mount-bracket" title="Anchor Pin"></div>
      <div class="keychain-pendulum ${defaultMeta.hasOwnRope ? 'no-chain' : ''}" id="keychainPendulum" role="button" aria-label="Interactive Keychain Mascot" tabindex="0">
        <div class="chain-assembly hanger-${initialHanger}" id="chainAssembly">
          <div class="ring-top"></div>
          <div class="chain-link"></div>
          <div class="chain-link"></div>
          <div class="ring-bottom"></div>
        </div>
        <div class="mascot-charm ${defaultMeta.isTall ? 'charm-tall' : ''}" id="mascotCharm">
          <img id="mascotImage" src="${defaultSrc}" class="mascot-image" alt="Keychain Mascot" draggable="false" />
          <div class="mascot-toast" id="mascotToast"></div>
        </div>
      </div>
    `;

    shadowRoot.appendChild(container);

    const pendulum = shadowRoot.getElementById('keychainPendulum');
    const mascotImg = shadowRoot.getElementById('mascotImage');
    const mascotCharm = shadowRoot.getElementById('mascotCharm');
    const chainAssembly = shadowRoot.getElementById('chainAssembly');
    const mascotToast = shadowRoot.getElementById('mascotToast');

    // Bulletproof image fallback
    if (mascotImg) {
      mascotImg.onerror = () => {
        mascotImg.onerror = () => {
          mascotImg.onerror = null;
          mascotImg.src = chrome.runtime.getURL('assets/mascot.png');
        };
        mascotImg.src = chrome.runtime.getURL('assets/nimbu-mirchi.png');
      };
    }

    // Initialize Physics Engine
    const physicsEngine = new PhysicsPendulumEngine(pendulum);
    physicsEngine.setTall(defaultMeta.isTall);
    physicsEngine.setSpeedProfile(currentSpeed);

    // Function to update mascot visually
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

      // Update Tall Charm Dimensions & Physics length
      if (mascotCharm) {
        mascotCharm.classList.toggle('charm-tall', !!meta.isTall);
      }
      physicsEngine.setTall(meta.isTall);

      // Flip animation
      mascotImg.classList.add('mascot-flip');
      setTimeout(() => {
        mascotImg.src = newSrc;
        mascotImg.classList.remove('mascot-flip');
      }, 150);

      // Show toast
      if (showToast && mascotToast) {
        mascotToast.textContent = (mascotId === 'custom') ? 'Custom GIF' : meta.name;
        mascotToast.classList.add('show');
        clearTimeout(mascotToast._timer);
        mascotToast._timer = setTimeout(() => {
          mascotToast.classList.remove('show');
        }, 1800);
      }
    }

    // Function to update sway speed
    function updateSpeed(speed) {
      currentSpeed = speed;
      physicsEngine.setSpeedProfile(speed);
    }

    // Load initial preferences from storage
    if (chrome?.storage?.sync) {
      chrome.storage.sync.get(['selectedMascot', 'customMascotData', 'swaySpeed', 'ropeStyle'], (res) => {
        if (res?.selectedMascot) {
          updateMascotView(res.selectedMascot, res.customMascotData || null, res.ropeStyle || 'auto', false);
        }
        if (res?.swaySpeed) {
          updateSpeed(res.swaySpeed);
        }
      });

      // Listen for changes from popup
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'sync') {
          chrome.storage.sync.get(['selectedMascot', 'customMascotData', 'ropeStyle', 'swaySpeed'], (res) => {
            updateMascotView(res.selectedMascot, res.customMascotData, res.ropeStyle, true);
            if (res.swaySpeed) updateSpeed(res.swaySpeed);
          });
        }
      });
    }

    // 5. Interactive Click & Double-Click Logic
    let lastClickTime = 0;

    pendulum.addEventListener('click', (e) => {
      e.stopPropagation();

      const now = performance.now();
      if (now - lastClickTime < 300) {
        // Double click: Cycle Character!
        const currentIndex = PRESET_CHARACTERS.findIndex(c => c.id === currentMascotId);
        let nextIndex = (currentIndex + 1) % PRESET_CHARACTERS.length;
        const nextChar = PRESET_CHARACTERS[nextIndex];

        updateMascotView(nextChar.id, null, currentRopeChoice, true);

        if (chrome?.storage?.sync) {
          chrome.storage.sync.set({ selectedMascot: nextChar.id });
        }
        return;
      }
      lastClickTime = now;

      // Single click: Directional impulse based on click side
      const rect = pendulum.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const isRightSide = clickX > rect.width / 2;
      const impulse = (isRightSide ? 1 : -1) * (14.0 + Math.random() * 6.0);

      physicsEngine.applyImpulse(impulse);
      createSparkles(pendulum);
    });

    // Keyboard accessibility
    pendulum.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        physicsEngine.applyImpulse(18.0);
        createSparkles(pendulum);
      }
    });

    // Listen for runtime messages (e.g. Test Swing from popup)
    if (chrome?.runtime?.onMessage) {
      chrome.runtime.onMessage.addListener((msg) => {
        if (msg.action === 'TRIGGER_SWING') {
          physicsEngine.applyImpulse(22.0);
          createSparkles(pendulum);
        }
      });
    }

    // Micro Sparkle Burst Generator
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

    // 6. Inject safely into the document
    const targetParent = document.body || document.documentElement;
    if (targetParent) {
      targetParent.appendChild(host);
    }
  }

  // Ensure DOM is ready before injection
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initKeychain);
  } else {
    initKeychain();
  }
})();

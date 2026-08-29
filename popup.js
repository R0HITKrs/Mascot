/**
 * Popup Script: Character Gallery, Lucky Dangles, Ropes, and Settings
 */

const PRESET_CHARACTERS = [
  // Lucky Dangles & Charms
  { id: 'nimbu-mirchi', name: 'Nimbu Mirchi', file: 'assets/nimbu-mirchi.png', hanger: 'jute', isTall: true, category: 'lucky' },
  { id: 'nazar-battu', name: 'Nazar Battu', file: 'assets/lucky_nazar_battu.jpg', hanger: 'jute', isTall: true, category: 'lucky' },
  { id: 'fengshui-coins', name: 'Feng Shui Coins', file: 'assets/lucky_fengshui_coins.jpg', hanger: 'redsilk', isTall: true, category: 'lucky' },
  { id: 'omamori', name: 'Omamori Amulet', file: 'assets/lucky_omamori.jpg', hanger: 'redsilk', isTall: true, category: 'lucky' },
  { id: 'maneki-neko', name: 'Maneki Neko', file: 'assets/lucky_maneki.jpg', hanger: 'redsilk', isTall: true, category: 'lucky' },
  // Animated GIFs
  { id: 'gif-1', name: 'Animated GIF 1', file: 'assets/mascot.gif', hanger: 'silver', isTall: false, category: 'gif' },
  { id: 'gif-2', name: 'Animated GIF 2', file: 'assets/mascot2.gif', hanger: 'silver', isTall: false, category: 'gif' },
  // Classic Mascots
  { id: 'cat', name: 'Mascot Kitty', file: 'assets/mascot.png', hanger: 'gold', isTall: false, category: 'classic' },
  { id: 'capybara', name: 'Capybara', file: 'assets/capybara.svg', hanger: 'silver', isTall: false, category: 'classic' },
  { id: 'dino', name: 'Dino', file: 'assets/dino.svg', hanger: 'silver', isTall: false, category: 'classic' },
  { id: 'ghost', name: 'Ghost', file: 'assets/ghost.svg', hanger: 'silver', isTall: false, category: 'classic' }
];

document.addEventListener('DOMContentLoaded', () => {
  const characterGrid = document.getElementById('characterGrid');
  const customFileInput = document.getElementById('customFileInput');
  const clearCustomBtn = document.getElementById('clearCustomBtn');
  const testSwingBtn = document.getElementById('testSwingBtn');
  const speedButtons = document.querySelectorAll('.speed-btn');
  const ropeButtons = document.querySelectorAll('.rope-btn');
  const catTabs = document.querySelectorAll('.cat-tab');

  let currentSelection = 'nimbu-mirchi';
  let customMascotData = null;
  let currentCategory = 'all';
  let currentRope = 'auto';

  // 1. Render Character Grid
  function renderGrid() {
    characterGrid.innerHTML = '';

    const filtered = PRESET_CHARACTERS.filter(char => {
      if (currentCategory === 'all') return true;
      return char.category === currentCategory;
    });

    filtered.forEach(char => {
      const card = document.createElement('div');
      card.className = `character-card ${currentSelection === char.id ? 'active' : ''}`;
      card.dataset.id = char.id;

      card.innerHTML = `
        <div class="active-badge"></div>
        <div class="character-thumb">
          <img src="${char.file}" alt="${char.name}" />
        </div>
        <span class="character-name">${char.name}</span>
      `;

      card.addEventListener('click', () => selectCharacter(char.id));
      characterGrid.appendChild(card);
    });

    // Render Custom Card if uploaded and in relevant tab
    if (customMascotData && (currentCategory === 'all' || currentCategory === 'gif')) {
      const customCard = document.createElement('div');
      customCard.className = `character-card ${currentSelection === 'custom' ? 'active' : ''}`;
      customCard.dataset.id = 'custom';

      customCard.innerHTML = `
        <div class="active-badge"></div>
        <div class="character-thumb">
          <img src="${customMascotData}" alt="Custom" />
        </div>
        <span class="character-name">Custom GIF</span>
      `;

      customCard.addEventListener('click', () => selectCharacter('custom'));
      characterGrid.appendChild(customCard);
      clearCustomBtn.style.display = 'block';
    } else if (!customMascotData) {
      clearCustomBtn.style.display = 'none';
    }
  }

  // 2. Select Character and Save
  function selectCharacter(id) {
    currentSelection = id;
    renderGrid();

    chrome.storage.sync.set({
      selectedMascot: id,
      customMascotData: customMascotData,
      ropeStyle: currentRope
    });
  }

  // 3. Category Filter Tabs
  catTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      catTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentCategory = tab.dataset.cat;
      renderGrid();
    });
  });

  // 4. Load Storage on Popup Open
  chrome.storage.sync.get(['selectedMascot', 'customMascotData', 'swaySpeed', 'ropeStyle'], (result) => {
    if (result.selectedMascot) {
      currentSelection = result.selectedMascot;
    } else {
      currentSelection = 'nimbu-mirchi';
    }

    if (result.customMascotData) {
      customMascotData = result.customMascotData;
    }

    if (result.swaySpeed) {
      updateSpeedUI(result.swaySpeed);
    }

    if (result.ropeStyle) {
      currentRope = result.ropeStyle;
      updateRopeUI(result.ropeStyle);
    }

    renderGrid();
  });

  // 5. Handle Rope Selector
  function updateRopeUI(rope) {
    ropeButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.rope === rope);
    });
  }

  ropeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      currentRope = btn.dataset.rope;
      updateRopeUI(currentRope);
      chrome.storage.sync.set({ ropeStyle: currentRope });
    });
  });

  // 6. Handle Custom File Upload
  customFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Please select an image/GIF under 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      customMascotData = event.target.result;
      currentSelection = 'custom';
      renderGrid();

      chrome.storage.sync.set({
        selectedMascot: 'custom',
        customMascotData: customMascotData
      });
    };
    reader.readAsDataURL(file);
  });

  // 7. Clear Custom Mascot
  clearCustomBtn.addEventListener('click', () => {
    customMascotData = null;
    currentSelection = 'nimbu-mirchi';
    renderGrid();

    chrome.storage.sync.set({
      selectedMascot: 'nimbu-mirchi',
      customMascotData: null
    });
  });

  // 8. Handle Sway Speed Buttons
  function updateSpeedUI(speed) {
    speedButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.speed === speed);
    });
  }

  speedButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const speed = btn.dataset.speed;
      updateSpeedUI(speed);
      chrome.storage.sync.set({ swaySpeed: speed });
    });
  });

  // 9. Test Swing Trigger
  testSwingBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'TRIGGER_SWING' }).catch(() => {});
      }
    });
  });
});

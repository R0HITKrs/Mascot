/**
 * Popup Script: Character Gallery, Lucky Dangles, Ropes, and Settings
 * Supports seamless manual upload of custom GIFs/PNGs/SVGs via chrome.storage.local
 */

const PRESET_CHARACTERS = [
  { id: 'nimbu-mirchi', name: 'Nimbu Mirchi', file: 'assets/nimbu-mirchi.png', hanger: 'jute', isTall: true, category: 'lucky' }
];

document.addEventListener('DOMContentLoaded', () => {
  const characterGrid = document.getElementById('characterGrid');
  const customFileInput = document.getElementById('customFileInput');
  const clearCustomBtn = document.getElementById('clearCustomBtn');
  const testSwingBtn = document.getElementById('testSwingBtn');
  const speedButtons = document.querySelectorAll('.speed-btn');
  const ropeButtons = document.querySelectorAll('.rope-btn');
  const catTabs = document.querySelectorAll('.cat-tab');
  const brandIcon = document.querySelector('.brand-icon');

  let currentSelection = 'nimbu-mirchi';
  let customMascotData = null;
  let currentCategory = 'all';
  let currentRope = 'auto';

  // Use chrome.storage.local for reliable large file storage
  const storage = chrome.storage.local;

  if (brandIcon) {
    brandIcon.onerror = () => {
      brandIcon.src = 'assets/icon-48.png';
    };
  }

  // 1. Render Character Grid (Available characters + uploaded custom mascot)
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

      const thumb = document.createElement('div');
      thumb.className = 'character-thumb';

      const img = document.createElement('img');
      img.src = char.file;
      img.alt = char.name;
      img.onerror = () => {
        card.remove();
      };
      thumb.appendChild(img);

      card.innerHTML = `<div class="active-badge"></div>`;
      card.appendChild(thumb);

      const nameSpan = document.createElement('span');
      nameSpan.className = 'character-name';
      nameSpan.textContent = char.name;
      card.appendChild(nameSpan);

      card.addEventListener('click', () => selectCharacter(char.id));
      characterGrid.appendChild(card);
    });

    // Render Custom Card if uploaded and in relevant tab
    if (customMascotData && (currentCategory === 'all' || currentCategory === 'gif' || currentCategory === 'lucky' || currentCategory === 'classic')) {
      const customCard = document.createElement('div');
      customCard.className = `character-card ${currentSelection === 'custom' ? 'active' : ''}`;
      customCard.dataset.id = 'custom';

      const thumb = document.createElement('div');
      thumb.className = 'character-thumb';

      const customImg = document.createElement('img');
      customImg.src = customMascotData;
      customImg.alt = 'Custom';
      customImg.onerror = () => {
        customCard.remove();
      };
      thumb.appendChild(customImg);

      customCard.innerHTML = `<div class="active-badge"></div>`;
      customCard.appendChild(thumb);

      const nameSpan = document.createElement('span');
      nameSpan.className = 'character-name';
      nameSpan.textContent = 'Custom Mascot';
      customCard.appendChild(nameSpan);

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

    storage.set({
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
  storage.get(['selectedMascot', 'customMascotData', 'swaySpeed', 'ropeStyle'], (result) => {
    if (result && result.selectedMascot) {
      currentSelection = result.selectedMascot;
    } else {
      currentSelection = 'nimbu-mirchi';
    }

    if (result && result.customMascotData) {
      customMascotData = result.customMascotData;
    }

    if (result && result.swaySpeed) {
      updateSpeedUI(result.swaySpeed);
    }

    if (result && result.ropeStyle) {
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
      storage.set({ ropeStyle: currentRope });
    });
  });

  // 6. Handle Custom File Upload (GIF, PNG, JPEG, SVG, WebP)
  customFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Please select an image/GIF under 5MB.');
      customFileInput.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      customMascotData = event.target.result;
      currentSelection = 'custom';
      renderGrid();

      storage.set({
        selectedMascot: 'custom',
        customMascotData: customMascotData
      }, () => {
        // Reset file input so user can re-select the same or new file
        customFileInput.value = '';
      });
    };

    reader.onerror = () => {
      alert('Error reading image file.');
      customFileInput.value = '';
    };

    reader.readAsDataURL(file);
  });

  // 7. Clear Custom Mascot
  clearCustomBtn.addEventListener('click', () => {
    customMascotData = null;
    currentSelection = 'nimbu-mirchi';
    renderGrid();

    storage.set({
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
      storage.set({ swaySpeed: speed });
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

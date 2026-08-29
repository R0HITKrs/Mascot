# 🌶️ Nimbu Mirchi - Physics Keychain Chrome Extension (Manifest V3)

An interactive, physics-driven swinging **Nimbu Mirchi (नींबू मिर्च)** ward charm hanging from the top frame of every webpage and your Chrome New Tab to ward off the evil eye (Nazar / बुरी नज़र) with realistic pendulum momentum!

---

## ✨ Features

- **🌶️ Authentic Nimbu Mirchi Ward Charm**: Crafted with natural jute twine thread, 7 layered green chillies, a juicy yellow lemon, and a protective charcoal bead (*koyla*).
- **🧲 Real-Time Spring-Pendulum Physics**:
  - **Click & Drag**: Grab and pull the Nimbu Mirchi back to any angle with natural elastic rope tension.
  - **Velocity Throw / Flick**: Flick it with your cursor to throw it with realistic angular momentum.
  - **Directional Click Nudge**: Clicking the left or right side applies an authentic physical kick.
  - **Page Scroll Inertia**: Scrolling web pages applies realistic inertial nudges to the dangling cord.
- **🔋 Zero-Idle Battery Sleep**: The 60 FPS physics loop automatically goes to sleep when at rest (**0.00% CPU usage**).
- **🛡️ Zero Page Interference**: Injected inside an **Isolated Shadow DOM** with `pointer-events: none` on container wrappers so all webpage buttons and links remain 100% clickable.
- **🎨 Browser Toolbar Settings**: Adjust sway speed (*Gentle*, *Normal*, *Energetic*) or trigger test swings directly from the extension popup.

---

## 📁 File Structure

```text
personal-chain/
├── manifest.json       # Manifest V3 extension configuration
├── content.js          # Injected physics simulation & DOM lifecycle
├── style.css           # GPU-accelerated styling, hardware anchor & rope
├── popup.html          # Extension toolbar popup interface
├── popup.css           # Glassmorphic dark popup styling
├── popup.js            # Popup controls & settings storage
├── newtab.html         # Custom Chrome New Tab page with hanging Nimbu Mirchi
├── newtab.css          # Clean Google New Tab styles
├── newtab.js           # New Tab physics engine
└── assets/
    ├── nimbu-mirchi.png# Transparent high-res Nimbu Mirchi charm asset
    ├── icon-16.png     # 16x16 toolbar icon
    ├── icon-48.png     # 48x48 extensions manager icon
    └── icon-128.png    # 128x128 store & High-DPI icon
```

---

## 🚀 How to Install in Chrome / Edge / Brave

1. Clone or download this repository:
   ```bash
   git clone git@github.com:R0HITKrs/Mascot.git
   ```
2. Open **Google Chrome** (or Edge, Brave, Arc, Opera).
3. In the URL address bar, go to:
   ```
   chrome://extensions/
   ```
4. Enable **Developer mode** toggle in the top-right corner.
5. Click the **Load unpacked** button.
6. Select this repository folder (`personal-chain`).
7. Open any website or open a New Tab — your **Nimbu Mirchi** is now hanging, swaying, and protecting your browser!

---

## 🛠️ Tech Stack

- **Manifest V3** Chrome Extension architecture
- **Vanilla JavaScript (ES6+)** with custom non-linear differential pendulum equation solver
- **GPU-Composited CSS Transforms** for 60 FPS performance with zero layout reflows
- **Web Storage API (`chrome.storage.sync`)** for cross-device preferences

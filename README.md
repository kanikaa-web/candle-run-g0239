# 🕯 CANDLE RUN (G0239)

A 2D top-down horror survival maze game built with **HTML5**, **CSS3**, and **Vanilla JavaScript**. Navigate procedurally generated haunted mazes with only a flickering candle to light your way, collect keys to unlock the exit, gather wax to keep your flame alive, and evade stalking ghosts across four escalating levels.
---

## 🎮 Play the Game

[CLICK HERE TO PLAY CANDLE RUN](YOUR_GITHUB_PAGES_LINK)

---
---

## ✨ Features

- **Procedural Maze Generation:** Every level generates a fresh, fully solvable 25×17 labyrinth using randomized depth-first search.
- **Dynamic Candlelight & Darkness System:** Canvas radial lighting shrinks as your candle power drains—forcing you to balance exploration and survival.
- **Four Escalating Levels:** Each stage increases the number of required keys, patrolling ghosts, and candle burn rate.
- **Stalking Ghost AI:** Ghosts wander the corridors and actively chase you when you come within range.
- **Wax Refills:** Pick up wax orbs scattered through the maze to restore `+24%` candle energy.
- **Synthesized Sound Effects:** Built-in Web Audio API sound effects for key pickups, wax refills, level transitions, and game-over events (with a mute toggle in the top bar).
- **Responsive Desktop & Mobile Support:** Play with a keyboard or use the on-screen directional pad on touch devices.
- **Complete Game Loop & HUD:** Live level indicator, candle power bar, key counter, run timer, pause/resume overlay, instructions modal, and victory/game-over screens.

---

## 🗺️ Levels

| Level | Name | Keys Required | Ghosts | Candle Drain Rate |
| :---: | :--- | :---: | :---: | :---: |
| **01** | Abandoned Basement | 1 | 1 | 1.3% / sec |
| **02** | Haunted Hospital | 2 | 2 | 1.6% / sec |
| **03** | Dark Mansion | 3 | 3 | 1.9% / sec |
| **04** | Forgotten Catacombs | 4 | 4 | 2.2% / sec |

---

## 🎮 Controls

| Input | Action |
| :--- | :--- |
| **W / A / S / D** or **Arrow Keys** | Move Up / Left / Down / Right (supports diagonal movement) |
| **On-Screen ▲ ◀ ▼ ▶ Buttons** | Move on mobile or touch devices |
| **Esc** | Pause / Resume game (or close the How to Play modal) |
| **Pause Button (`Ⅱ PAUSE`)** | Pause the current run |
| **Sound Button (`♫ SOUND ON/OFF`)** | Toggle synthesized audio |

### Objective
1. Explore the dark maze using your candle's light radius.
2. Collect all **golden keys** in the level to unlock the exit door.
3. Collect **wax orbs** before your candle power drops to `0%`.
4. Avoid **ghosts**—contact ends the run immediately.
5. Reach the unlocked exit in all four levels to escape!

---

## 🛠️ Technologies Used

- **HTML5** — Semantic structure and `<canvas>` rendering surface (`700×476`)
- **CSS3** — Responsive layout, dark atmospheric styling, HUD bar, and modal overlays (`Cinzel` & `Inter` typography)
- **JavaScript (ES6+)** — Procedural maze generation, `requestAnimationFrame` delta-time game loop, 2D collision detection, ghost AI, canvas lighting (`destination-out` compositing), and **Web Audio API** sound synthesis

---

## 🚀 Installation & Running Locally

No build tools or external dependencies are required.

### Option 1: Open Directly
1. Clone the repository:
   ```bash
   git clone https://github.com/<your-username>/candle-run-g0239.git
   ```
2. Navigate into the project folder:
   ```bash
   cd candle-run-g0239
   ```
3. Open `index.html` in any modern web browser.

### Option 2: Run with a Local Development Server
If you prefer serving over HTTP (e.g., using Python or VS Code Live Server):

```bash
# Using Python 3
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

---

## 📁 Project Structure

```text
candle-run-g0239/
├── index.html   # Main page layout, HUD, overlays, and canvas element
├── style.css    # Dark horror theme, responsive rules, and UI styling
├── script.js    # Maze generator, game loop, AI, lighting, and audio engine
└── README.md    # Project documentation
```


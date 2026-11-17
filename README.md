# OFPPT Canteen — Interactive 3D Scale Model & Playable Game

A walkable, browser-based architectural scale model and playable 3D game of a three-level canteen (*cantine*) designed for an **OFPPT** (Office de la Formation Professionnelle et de la Promotion du Travail) vocational training center in Morocco.


**Status:** Fully Playable, Optimized Scale Model (Immersion 1:1 + Maquette 1:50)

---

## 🏛️ Background & Purpose

**OFPPT** is Morocco's premier public vocational training agency. This interactive scale model serves a dual purpose:
1. **Architectural Maquette (Échelle 1:50) :** Inspect and validate the architectural volumes, acoustic isolation, and capacity before construction on a physical presentation table with an exploded multi-floor view.
2. **Immersion & Playable Game (Échelle 1:1) :** Experience a realistic "Day in the Life of an OFPPT Trainee" through first-person and third-person exploration, interactive Moroccan food ordering, tea pouring minigames, foosball tournaments, library book sorting, and architectural auditing.

---

## ⚡ Recent Optimizations & Physics Polish

- **Decoupled Wall-Sliding Collision :** Moving diagonally against walls, counters, tables, or bookshelves no longer sticks or halts motion. The player glides smoothly along surfaces.
- **Physical Stair Climbing :** Both staircases (Flight 1: Level 0 ➔ 1, Flight 2: Level 1 ➔ 2) feature continuous slope physics. Players can physically walk up and down steps naturally without needing to teleport.
- **Open Architectural Stairwells :** Floor and ceiling slabs on Levels 1 and 2 feature real stairwell openings (*trémies d'escalier*) with protective glass balustrades.
- **Snappy Acceleration & Instant Braking :** Eliminates sluggish floatiness; releasing move keys stops the character crisply in ~0.08s.
- **Polished Exit / Escape UX :** Pressing <kbd>Escape</kbd> frees the cursor to click top-bar navigation buttons (Mode Maquette, Vue Éclatée, Plans, Audio) without kicking the user back to the intro splash screen. A floating resume pill lets you re-engage camera lock with one click.
- **Dual Touch & Mobile Controls :** Virtual touch thumbstick on the left screen and touch-look on the right screen, plus on-screen Jump and Action buttons.
- **Zero-GC Allocations :** Scratch vector reuse in the locomotion loop eliminates GC-induced stutter.
- **Offscreen Minimap Caching :** Static floorplan pre-rendered offscreen, cutting minimap draw overhead by >85%.
- **Procedural Moroccan Skybox:** A lightweight dusk panorama adds visual depth without external image downloads.
- **Adaptive GPU Budget:** Pixel ratio and shadow-map resolution are capped for smoother performance on mobile and high-DPI screens.
- **Unified Input & Camera Sync:** Keyboard, arrows, touch, pointer-lock, and drag look now share stable input state with exponential steering and browser-scroll protection.

---

## 🏢 Building Layout & Principles

The building strictly adheres to real-world units (**1 Three.js unit = 1 meter**) with a $28\text{ m} \times 20\text{ m}$ footprint ($1\,152\text{ m}^2$ total surface) across three dedicated levels:

| Level | Purpose | Key Amenities | Target Acoustic Ambiance |
|---|---|---|---|
| **Niveau 0 : Restauration** | Lunch & hot meals | Self-service counter (Tajine, Couscous, Bocadillo), cashier, 48 dining seats, tray return carousel, outdoor garden patio with Zellij fountain & palm trees | Lively, social (58–65 dB) |
| **Niveau 1 : Café & Chill** | Relaxing & socializing | Moroccan tea & espresso bar, traditional Moroccan salon with Sedari banquettes, Baby-Foot (foosball) table, lounge seating | Relaxed, informal (45–52 dB) |
| **Niveau 2 : Médiathèque** | Quiet study & research | Towering bookshelves, quiet study carrels with banker lamps, computer lab with code IDEs, campus architectural maquette table, librarian desk | **Absolute quiet (< 35 dB)** |

> **Core Acoustic Principle:** The library level is completely isolated at the top floor with sound-dampening acoustic baffles and carpet to preserve absolute quiet.

---

## 🎮 Game Modes & Features

### 1. Dual Perspective Navigation
- **First-Person Immersion (1:1) :** Realistic eye height (1.6 m), dynamic sprint FOV, smooth head-bobbing, footsteps synced to surface type (tile, parquet, carpet).
- **Third-Person View (`V`) :** Follow-cam behind a fully animated 3D trainee wearing the iconic white blouse (*blouse blanche*) and OFPPT badge.
- **Architectural Maquette Mode (`M`) :** Orbit camera over an exhibition mahogany table with scale ruler, brass plaque, and **Vue Éclatée (Exploded View)** to inspect all 3 floors simultaneously.

### 2. "A Trainee's Day" Quest Campaign
1. **Le Déjeuner Marocain :** Pick up a meal tray, choose a hot dish (Tajine Poulet au Citron or Couscous Royal), scan your OFPPT badge at the cashier, eat with fellow trainees, and return the tray.
2. **Le Rituel du Thé à la Menthe :** Head to Level 1 and play the interactive **Moroccan Tea Pouring Minigame** — pour from height with the silver *berrad* to create the traditional frothy crown (*rezza*).
3. **Le Tournoi de Baby-Foot :** Play a fast-paced foosball minigame against trainee Salma (First to 3 goals wins!).
4. **La Mission Médiathèque :** Ascend to the quiet library and help Mme. Alami sort scattered technical manuals (Web/Python, Electromechanics, Business Management) into their correct shelves.
5. **L'Audit de l'Architecte :** Inspect the central campus scale model and validate acoustic ratings, PMR accessibility, and seating capacities.

### 3. Vertical Circulation
- **Architectural Staircases :** Smooth dual flights with glass balustrades connecting all levels with full physical climbing.
- **Active Glass Elevator (PMR) :** Interactive panoramic lift with floor buttons (`0`, `1`, `2`), smooth transit animation, mechanical sound, and arrival ding.

### 4. Hidden Collectibles & Radar Minimap
- **6 Golden OFPPT Tokens :** Secretly scattered throughout the building and patio.
- **2D Real-time Architectural Minimap :** Displays current floor layout, trainee positions, golden tokens, and player vision cone in real time.

### 5. 100% Self-Contained Web Audio Synthesizer
- Procedural footsteps (tile, wood, carpet), dining room social murmur, coffee lounge sub-harmonics, quiet library air drone, cash register beeps, tea pouring trickle, foosball kicks, and elevator chimes. Zero external audio files required!

---

## 🕹️ Controls

| Key / Action | Function |
|---|---|
| <kbd>↑</kbd> | Walk forward (in the direction character faces) |
| <kbd>↓</kbd> | Walk backward |
| <kbd>←</kbd> / <kbd>→</kbd> | Rotate character left / right (camera follows immediately) |
| <kbd>Ctrl</kbd> | Toggle Free Camera Mode (orbit freely around character with mouse; press [Ctrl] again to re-center) |
| <kbd>V</kbd> | Toggle between Third-Person (default) and First-Person view |
| <kbd>Shift</kbd> | Sprint (1.65× speed) |
| <kbd>Space</kbd> | Jump |
| <kbd>E</kbd> | Interact with objects / NPCs / Elevator |
| <kbd>M</kbd> | Toggle Maquette Table Orbit Presentation mode (1:50) |
| <kbd>0</kbd>, <kbd>1</kbd>, <kbd>2</kbd> | Call elevator directly to Level 0, 1, or 2 |
| <kbd>Escape</kbd> | Close modal / dialogue (does not interrupt gameplay) |
| **Touch Left** | Virtual movement thumbstick (Mobile / Tablet) |
| **Touch Right** | Touch-drag steering (Mobile / Tablet) |

---

## 🚀 How to Run Locally

Because the project uses ES Modules and local Three.js vendor packages, serve the folder over HTTP:

```bash
# Using Python 3
python3 -m http.server 800

# Or with Node.js
npx serve .
```

Then open your browser at:
- **Default Full Game:** [http://localhost:800](http://localhost:800)
- **Instant Maquette View:** [http://localhost:800/?mode=maquette](http://localhost:800/?mode=maquette)
- **Instant First-Person Immersion:** [http://localhost:800/?autostart=1](http://localhost:800/?autostart=1)

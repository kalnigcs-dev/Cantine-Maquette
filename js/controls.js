// controls.js — Arrow-Key Character Controller with Follow Camera & Ctrl Free-Cam
// Arrow Keys ONLY: Up=Forward, Down=Backward, Left=Rotate Left, Right=Rotate Right
// Camera follows character immediately. No mouse steering. No pointer lock.
// Ctrl key detaches camera into free orbit mode to look around with mouse.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sound } from './audio.js';

export const CAMERA_MODES = {
  FIRST_PERSON: 'first_person',
  THIRD_PERSON: 'third_person',
  MAQUETTE: 'maquette'
};

// Reusable scratch objects — zero GC allocations in animation loop
const _vForward = new THREE.Vector3();

export class ControllerManager {
  constructor(camera, renderer, building, gameplay) {
    this.camera = camera;
    this.renderer = renderer;
    this.building = building;
    this.gameplay = gameplay;

    // Movement & physics constants
    this.EYE_HEIGHT = 1.6;
    this.PLAYER_RADIUS = 0.32;
    this.WALK_SPEED = 4.6;
    this.SPRINT_SPEED = 7.6;
    this.JUMP_FORCE = 5.6;
    this.GRAVITY = 16.0;
    this.TURN_SPEED = 2.8;          // radians / sec for Left/Right arrow turn

    // Player physical state
    this.position = new THREE.Vector3(0, this.EYE_HEIGHT, 5);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;                    // facing angle (0 = facing North / -Z)
    this.isGrounded = true;
    this.activeLevel = 0;
    this.currentMode = CAMERA_MODES.THIRD_PERSON;   // Third Person by default
    this.savedMode = CAMERA_MODES.THIRD_PERSON;

    // Forward vector getter for other systems
    this.forward = _vForward;

    // Free camera state (Ctrl key toggle)
    this.isFreeCameraMode = false;
    this.gameStarted = false;
    this.isMoving = false;

    // Input state
    this.keys = {};
    this.moveVector = new THREE.Vector2();   // mobile touch input
    this.distanceWalked = 0;
    this.headBobTime = 0;

    // OrbitControls for Free-Cam and Maquette mode
    this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbitControls.enabled = false;
    this.orbitControls.enableDamping = true;
    this.orbitControls.dampingFactor = 0.08;
    this.orbitControls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.orbitControls.minPolarAngle = 0.12;
    this.orbitControls.minDistance = 2.0;
    this.orbitControls.maxDistance = 16.0;
    this.orbitControls.enablePan = false;

    // Raycaster for 3D interactables
    this.closestInteractable = null;

    // DOM references
    this.promptEl = document.getElementById('interaction-prompt');
    this.resumeBanner = document.getElementById('resume-banner');

    this.bindEvents();
    this.bindTouchControls();
    this.updateForwardVector();
  }

  /* ================================================================ */
  /*  EVENT BINDING — Keyboard only, NO pointer lock, NO mouse steer  */
  /* ================================================================ */
  bindEvents() {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup',   (e) => this.onKeyUp(e));

    // Mouse click on canvas: used exclusively for 3D raycast interaction
    this.renderer.domElement.addEventListener('mousedown', (e) => {
      if (this.currentMode === CAMERA_MODES.MAQUETTE) return;
      if (!this.isFreeCameraMode) {
        this.checkRaycastClick(e);
      }
    });
  }

  /* ================================================================ */
  /*  TOUCH CONTROLS (mobile)                                         */
  /* ================================================================ */
  bindTouchControls() {
    let touchMoveOrigin = { x: 0, y: 0 };
    let activeMoveTouchId = null;

    this.renderer.domElement.addEventListener('touchstart', (e) => {
      if (this.currentMode === CAMERA_MODES.MAQUETTE) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.clientX < window.innerWidth * 0.45 && activeMoveTouchId === null) {
          activeMoveTouchId = t.identifier;
          touchMoveOrigin = { x: t.clientX, y: t.clientY };
        }
      }
    }, { passive: true });

    this.renderer.domElement.addEventListener('touchmove', (e) => {
      if (this.currentMode === CAMERA_MODES.MAQUETTE) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeMoveTouchId) {
          const dx = t.clientX - touchMoveOrigin.x;
          const dy = t.clientY - touchMoveOrigin.y;
          const maxDist = 45;
          // X turns left/right, Y moves forward/backward
          this.moveVector.x = Math.max(-1, Math.min(1, dx / maxDist));
          this.moveVector.y = Math.max(-1, Math.min(1, -dy / maxDist));
        }
      }
    }, { passive: true });

    const endTouch = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeMoveTouchId) {
          activeMoveTouchId = null;
          this.moveVector.set(0, 0);
        }
      }
    };
    this.renderer.domElement.addEventListener('touchend',    endTouch, { passive: true });
    this.renderer.domElement.addEventListener('touchcancel', endTouch, { passive: true });
  }

  /* ================================================================ */
  /*  KEY HANDLERS                                                    */
  /* ================================================================ */
  onKeyDown(e) {
    this.keys[e.code] = true;

    // Prevent arrow keys from scrolling the browser window
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    // Camera view toggle (V) — 1st person <-> 3rd person
    if (e.code === 'KeyV') {
      sound.playUI('click');
      if (this.currentMode === CAMERA_MODES.FIRST_PERSON) {
        this.setMode(CAMERA_MODES.THIRD_PERSON);
      } else if (this.currentMode === CAMERA_MODES.THIRD_PERSON) {
        this.setMode(CAMERA_MODES.FIRST_PERSON);
      }
    }

    // Maquette presentation view toggle (M)
    if (e.code === 'KeyM') {
      sound.playUI('click');
      if (this.currentMode === CAMERA_MODES.MAQUETTE) {
        this.setMode(this.savedMode || CAMERA_MODES.THIRD_PERSON);
      } else {
        this.savedMode = this.currentMode;
        this.setMode(CAMERA_MODES.MAQUETTE);
      }
    }

    // Interaction trigger (E)
    if (e.code === 'KeyE' && this.closestInteractable) {
      this.triggerCurrentInteractable();
    }

    // Elevator Floor shortcuts (0, 1, 2)
    if (e.code === 'Digit0' || e.code === 'Numpad0') this.goToLevel(0);
    if (e.code === 'Digit1' || e.code === 'Numpad1') this.goToLevel(1);
    if (e.code === 'Digit2' || e.code === 'Numpad2') this.goToLevel(2);

    // Ctrl key: toggle Free Camera Mode
    if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
      sound.playUI('click');
      this.toggleFreeCameraMode();
    }
  }

  onKeyUp(e) {
    this.keys[e.code] = false;
  }

  /* ================================================================ */
  /*  FREE CAMERA MODE (Ctrl toggle)                                  */
  /* ================================================================ */
  toggleFreeCameraMode(forceState) {
    if (this.currentMode === CAMERA_MODES.MAQUETTE) return;

    this.isFreeCameraMode = forceState !== undefined ? forceState : !this.isFreeCameraMode;

    const modeBadge = document.getElementById('camera-mode-badge');
    const btnCursor = document.getElementById('btn-toggle-cursor');
    const banner    = this.resumeBanner;

    if (this.isFreeCameraMode) {
      // Setup orbit controls around player
      this.orbitControls.target.set(this.position.x, this.position.y + 0.5, this.position.z);
      // If we were in FP, back up slightly so we can orbit
      if (this.currentMode === CAMERA_MODES.FIRST_PERSON) {
        this.camera.position.set(
          this.position.x - _vForward.x * 3.2,
          this.position.y + 1.4,
          this.position.z - _vForward.z * 3.2
        );
      }
      this.orbitControls.enabled = true;
      this.orbitControls.enablePan = false;
      this.orbitControls.update();

      document.body.classList.add('cursor-mode');
      if (btnCursor) btnCursor.classList.add('active');
      if (modeBadge) {
        modeBadge.textContent = 'CAMÉRA LIBRE [CTRL pour verrouiller]';
        modeBadge.style.color = 'var(--gold-accent)';
      }
      if (banner) {
        banner.style.display = 'flex';
        const span = banner.querySelector('span');
        if (span) span.textContent = '🖱️ Caméra Libre : Faites glisser la souris pour regarder autour. Appuyez sur [Ctrl] pour revenir.';
      }
      this.gameplay.showToast('🖱️ Caméra libre : glissez la souris pour regarder autour. [Ctrl] pour revenir.');
    } else {
      // Disable orbit and immediately snap camera back behind the character
      this.orbitControls.enabled = false;
      document.body.classList.remove('cursor-mode');
      if (btnCursor) btnCursor.classList.remove('active');
      if (modeBadge) {
        modeBadge.textContent = this.currentMode === CAMERA_MODES.THIRD_PERSON
          ? 'MODE : 3ÈME PERSONNE (V)'
          : 'MODE : 1ÈRE PERSONNE (V)';
        modeBadge.style.color = '';
      }
      if (banner) banner.style.display = 'none';
      this.placeCamera();
      this.gameplay.showToast('🎯 Caméra recentrée sur le personnage (Flèches pour diriger).');
    }
  }

  /* ================================================================ */
  /*  UI / BLOCKER MANAGEMENT                                         */
  /* ================================================================ */
  updateLockUI() {
    const blocker = document.getElementById('blocker');
    if (this.gameStarted && blocker) {
      blocker.style.display = 'none';
    }
    if (!this.isFreeCameraMode && this.resumeBanner) {
      this.resumeBanner.style.display = 'none';
    }
  }

  /* ================================================================ */
  /*  MODE SWITCHING                                                  */
  /* ================================================================ */
  setMode(mode) {
    if (this.isFreeCameraMode) {
      this.toggleFreeCameraMode(false);
    }

    this.currentMode = mode;
    const modeBadge = document.getElementById('camera-mode-badge');

    if (mode === CAMERA_MODES.MAQUETTE) {
      this.orbitControls.enabled = true;
      this.orbitControls.enablePan = true;
      this.orbitControls.target.set(0, 4.5, 0);
      this.orbitControls.minDistance = 5;
      this.orbitControls.maxDistance = 50;
      this.camera.position.set(24, 20, 26);
      this.orbitControls.update();
      if (modeBadge) modeBadge.textContent = 'MODE : MAQUETTE (TABLE D\'EXPOSITION 1:50)';
      document.body.classList.add('maquette-mode');
    } else {
      this.orbitControls.enabled = false;
      this.orbitControls.enablePan = false;
      this.orbitControls.minDistance = 2.0;
      this.orbitControls.maxDistance = 16.0;
      document.body.classList.remove('maquette-mode');
      if (mode === CAMERA_MODES.THIRD_PERSON) {
        if (modeBadge) modeBadge.textContent = 'MODE : 3ÈME PERSONNE (V)';
      } else {
        if (modeBadge) modeBadge.textContent = 'MODE : 1ÈRE PERSONNE (V)';
      }
      this.placeCamera();
    }
  }

  /* ================================================================ */
  /*  UPDATE FORWARD VECTOR                                           */
  /* ================================================================ */
  updateForwardVector() {
    // Standard forward vector: at yaw=0, faces -Z (North)
    _vForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }

  /* ================================================================ */
  /*  MAIN UPDATE LOOP                                                */
  /* ================================================================ */
  update(dt) {
    /* ---------- Maquette orbit mode ---------- */
    if (this.currentMode === CAMERA_MODES.MAQUETTE) {
      this.orbitControls.update();
      return;
    }

    /* ---------- Free camera orbit mode (Ctrl active) ---------- */
    if (this.isFreeCameraMode) {
      this.processMovement(dt);
      this.orbitControls.target.set(this.position.x, this.position.y + 0.5, this.position.z);
      this.orbitControls.update();
      this.updateInteractables();
      return;
    }

    /* ---------- Normal gameplay: Arrow keys drive character & cam ---------- */
    this.processMovement(dt);
    this.placeCamera();
    this.updateInteractables();
  }

  /* ================================================================ */
  /*  ARROW-KEY MOVEMENT & TURNING                                    */
  /* ================================================================ */
  processMovement(dt) {
    // ---- Turning: Left / Right arrows rotate character & camera ----
    if (this.keys['ArrowLeft'])  this.yaw += this.TURN_SPEED * dt;
    if (this.keys['ArrowRight']) this.yaw -= this.TURN_SPEED * dt;

    // Mobile touch steering
    if (Math.abs(this.moveVector.x) > 0.05) {
      this.yaw -= this.moveVector.x * this.TURN_SPEED * dt;
    }

    // Keep yaw normalized between -PI and PI
    while (this.yaw > Math.PI)  this.yaw -= Math.PI * 2;
    while (this.yaw < -Math.PI) this.yaw += Math.PI * 2;

    this.updateForwardVector();

    // ---- Forward / Backward: Up / Down arrows ----
    const isSprinting  = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
    const currentSpeed = isSprinting ? this.SPRINT_SPEED : this.WALK_SPEED;

    let moveInput = 0;
    if (this.keys['ArrowUp'])   moveInput += 1;
    if (this.keys['ArrowDown']) moveInput -= 1;

    // Mobile touch forward/back
    if (Math.abs(this.moveVector.y) > 0.05) {
      moveInput = this.moveVector.y;
    }

    const hasInput = Math.abs(moveInput) > 0;
    const accel = this.isGrounded ? 28.0 : 6.0;

    if (hasInput) {
      this.velocity.x += _vForward.x * moveInput * currentSpeed * accel * dt;
      this.velocity.z += _vForward.z * moveInput * currentSpeed * accel * dt;

      // Cap horizontal speed to currentSpeed
      const hSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
      if (hSpeed > currentSpeed) {
        this.velocity.x = (this.velocity.x / hSpeed) * currentSpeed;
        this.velocity.z = (this.velocity.z / hSpeed) * currentSpeed;
      }
    } else {
      // Instant crisp braking
      const brakeFactor = Math.pow(0.02, dt * 60);
      this.velocity.x *= brakeFactor;
      this.velocity.z *= brakeFactor;
      if (Math.abs(this.velocity.x) < 0.05) this.velocity.x = 0;
      if (Math.abs(this.velocity.z) < 0.05) this.velocity.z = 0;
    }

    // Update moving flag for animations
    this.isMoving = hasInput || (this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z > 0.04);

    // Jump & Gravity
    if (this.keys['Space'] && this.isGrounded) {
      this.velocity.y = this.JUMP_FORCE;
      this.isGrounded = false;
      sound.playFootstep('tile');
    }
    this.velocity.y -= this.GRAVITY * dt;

    // Next candidate position
    const nextX = this.position.x + this.velocity.x * dt;
    const nextZ = this.position.z + this.velocity.z * dt;
    const nextY = this.position.y + this.velocity.y * dt;

    // Slide collision resolution
    const resolved = this.resolveCollisions(nextX, nextY, nextZ);
    this.position.x = resolved.x;
    this.position.z = resolved.z;
    this.position.y = resolved.y;

    // Detect level transition
    this.detectLevel();

    // Footstep audio synchronization
    if (this.isMoving && this.isGrounded) {
      const stepDist = isSprinting ? 1.7 : 1.25;
      const speed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
      this.distanceWalked += speed * dt;
      if (this.distanceWalked >= stepDist) {
        this.distanceWalked = 0;
        const surf = this.activeLevel === 2 ? 'carpet' : (this.activeLevel === 1 ? 'wood' : 'tile');
        sound.playFootstep(surf);
      }
      this.headBobTime += dt * (isSprinting ? 14 : 9);
    } else {
      this.headBobTime = 0;
    }
  }

  /* ================================================================ */
  /*  CAMERA PLACEMENT — immediately behind or inside character       */
  /* ================================================================ */
  placeCamera() {
    if (this.currentMode === CAMERA_MODES.FIRST_PERSON) {
      const bobOffset = Math.sin(this.headBobTime) * 0.035;
      this.camera.position.set(this.position.x, this.position.y + bobOffset, this.position.z);
      this.camera.lookAt(
        this.position.x + _vForward.x * 10,
        this.position.y + bobOffset,
        this.position.z + _vForward.z * 10
      );

    } else if (this.currentMode === CAMERA_MODES.THIRD_PERSON) {
      const camDist    = 3.2;
      const camHeight  = 1.35;
      const lookHeight = 0.55;

      // Position directly behind the character along _vForward
      this.camera.position.set(
        this.position.x - _vForward.x * camDist,
        this.position.y + camHeight,
        this.position.z - _vForward.z * camDist
      );
      this.camera.lookAt(
        this.position.x,
        this.position.y + lookHeight,
        this.position.z
      );
    }
  }

  /* ================================================================ */
  /*  COLLISION & STAIR CLIMBING                                      */
  /* ================================================================ */
  calculateGroundHeight(x, z) {
    // Flight 1 (East lane, Level 0 <-> Level 1): X: [12.5, 14.0], Z: [-6.15, 1.65]
    if (x >= 12.5 && x <= 14.0 && z >= -6.15 && z <= 1.65 && this.position.y < 6.2) {
      const t = Math.max(0, Math.min(1, (z - (-6.0)) / 7.5));
      return t * 4.2;
    }
    // Flight 2 (West lane, Level 1 <-> Level 2): X: [11.0, 12.5], Z: [-6.15, 1.65]
    if (x >= 11.0 && x <= 12.5 && z >= -6.15 && z <= 1.65 && this.position.y >= 3.6 && this.position.y <= 11.0) {
      const t = Math.max(0, Math.min(1, (1.5 - z) / 7.5));
      return 4.2 + t * 4.2;
    }
    // Courtyard patio
    if (z >= 10.0 && this.position.y < 3.0) return 0.05;
    // Default floor height
    return this.building.levelGroups[this.activeLevel]?.position.y || 0;
  }

  checkCollisionAt(px, pz) {
    const colliders = this.building.colliders;
    const len = colliders.length;
    const playerFeet = this.position.y - this.EYE_HEIGHT;
    const playerHead = this.position.y + 0.3;

    for (let i = 0; i < len; i++) {
      const c = colliders[i];
      if (c.type === 'trigger') continue;
      if (c.level !== -1 && c.level !== this.activeLevel) continue;

      const b = c.box;
      if (c.level === -1 && (b.max.y <= playerFeet + 0.28 || b.min.y >= playerHead)) continue;

      const closestX = Math.min(Math.max(px, b.min.x), b.max.x);
      const closestZ = Math.min(Math.max(pz, b.min.z), b.max.z);
      const dx = px - closestX;
      const dz = pz - closestZ;
      if (dx * dx + dz * dz < this.PLAYER_RADIUS * this.PLAYER_RADIUS) return true;
    }
    return false;
  }

  resolveCollisions(nx, ny, nz) {
    let cx = nx, cz = nz, cy = ny;

    const groundBaseY  = this.calculateGroundHeight(cx, cz);
    const groundLevelY = groundBaseY + this.EYE_HEIGHT;
    const stepUpLimit  = 0.35;

    if (cy <= groundLevelY + stepUpLimit) {
      cy = groundLevelY;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    // Decoupled X test
    if (this.checkCollisionAt(cx, this.position.z)) {
      cx = this.position.x;
      this.velocity.x = 0;
    }
    // Decoupled Z test
    if (this.checkCollisionAt(cx, cz)) {
      cz = this.position.z;
      this.velocity.z = 0;
    }

    // World bounds
    cx = Math.max(-13.65, Math.min(13.65, cx));
    cz = Math.max(-9.5, Math.min(17.5, cz));

    return { x: cx, y: cy, z: cz };
  }

  detectLevel() {
    const y = this.position.y;
    let newLevel = 0;
    if (y >= 7.8) newLevel = 2;
    else if (y >= 3.6) newLevel = 1;

    if (newLevel !== this.activeLevel) {
      this.activeLevel = newLevel;
      sound.startAmbiance(this.activeLevel);
      const lvlIndicator = document.getElementById('level-name');
      if (lvlIndicator) {
        const names = ['Niveau 0 : Restauration', 'Niveau 1 : Café & Détente', 'Niveau 2 : Médiathèque'];
        lvlIndicator.textContent = names[this.activeLevel];
      }
      document.querySelectorAll('.floor-nav-btn').forEach((btn) => {
        const lvl = parseInt(btn.dataset.level, 10);
        btn.classList.toggle('active', lvl === this.activeLevel);
      });
    }
  }

  goToLevel(targetLevel) {
    if (targetLevel < 0 || targetLevel > 2) return;
    sound.playElevatorDing();
    this.activeLevel = targetLevel;
    const targetBaseY = this.building.levelGroups[targetLevel].position.y;
    this.position.set(0, targetBaseY + this.EYE_HEIGHT, 4);
    this.velocity.set(0, 0, 0);
    this.detectLevel();

    if (this.building.elevator) {
      this.building.elevator.position.y = targetBaseY;
    }
    this.gameplay.showToast(`🛗 Arrivée à l'étage : Niveau ${targetLevel}`);
  }

  /* ================================================================ */
  /*  INTERACTABLES & RAYCAST CLICKS                                  */
  /* ================================================================ */
  updateInteractables() {
    const p = this.position;
    let closest = null;
    let minDist = 3.5;

    const items = this.building.interactables;
    const len = items.length;
    for (let i = 0; i < len; i++) {
      const item = items[i];
      if (item.level !== -1 && item.level !== this.activeLevel) continue;
      const d = p.distanceTo(item.position);
      if (d <= item.radius && d < minDist) {
        minDist = d;
        closest = item;
      }
    }

    this.closestInteractable = closest;

    if (this.promptEl) {
      if (closest) {
        this.promptEl.innerHTML = `<span class="key-badge">E</span> ${closest.prompt}`;
        this.promptEl.style.opacity = '1';
        this.promptEl.style.transform = 'translate(-50%, -50%) scale(1.0)';
      } else {
        this.promptEl.style.opacity = '0';
        this.promptEl.style.transform = 'translate(-50%, -50%) scale(0.9)';
      }
    }
  }

  checkRaycastClick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera({ x: mouseX, y: mouseY }, this.camera);

    const items = this.building.interactables;
    let clickedItem = null;
    let minDist = 4.5;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.level !== -1 && item.level !== this.activeLevel) continue;
      const d = this.position.distanceTo(item.position);
      if (d <= (item.radius || 2.0) + 2.0 && d < minDist) {
        const sphere = new THREE.Sphere(item.position, (item.radius || 1.8) * 0.75);
        if (raycaster.ray.intersectsSphere(sphere)) {
          minDist = d;
          clickedItem = item;
        }
      }
    }

    if (clickedItem) {
      sound.playUI('click');
      this.closestInteractable = clickedItem;
      this.triggerCurrentInteractable();
    }
  }

  triggerCurrentInteractable() {
    if (!this.closestInteractable) return;
    const target = this.closestInteractable;

    if (target.action === 'call_elevator' || target.action === 'elevator_select_floor') {
      this.openElevatorSelector();
      return;
    }
    if (target.action === 'use_stairs') {
      let nextLvl = this.activeLevel;
      if (target.id.startsWith('stairs_0_to_1')) {
        nextLvl = this.activeLevel === 0 ? 1 : 0;
      } else if (target.id.startsWith('stairs_1_to_2')) {
        nextLvl = this.activeLevel === 1 ? 2 : 1;
      }
      this.goToLevel(nextLvl);
      return;
    }
    this.gameplay.handleInteraction(target);
  }

  openElevatorSelector() {
    this.gameplay.openModal(
      '🛗 Ascenseur Panoramique PMR',
      `
      <div style="text-align:center;">
        <p style="margin-bottom:1.2rem; font-size:1rem;">Sélectionnez votre niveau de destination :</p>
        <div style="display:flex; flex-direction:column; gap:0.8rem; max-width:320px; margin:0 auto;">
          <button class="game-btn elev-btn" data-floor="2" style="background:#264653; color:#fff; padding:0.9rem;">
            <strong>Niveau 2 : Médiathèque & Études</strong><br>
            <small style="opacity:0.8;">Silence Absolu • Box d'études • PC</small>
          </button>
          <button class="game-btn elev-btn" data-floor="1" style="background:#2a9d8f; color:#fff; padding:0.9rem;">
            <strong>Niveau 1 : Café & Détente</strong><br>
            <small style="opacity:0.8;">Thé à la menthe • Salon marocain • Baby-foot</small>
          </button>
          <button class="game-btn elev-btn" data-floor="0" style="background:#e76f51; color:#fff; padding:0.9rem;">
            <strong>Niveau 0 : Restauration</strong><br>
            <small style="opacity:0.8;">Cantine • Tajine & Couscous • Cour & Fontaine</small>
          </button>
        </div>
      </div>
      `
    );

    document.querySelectorAll('.elev-btn').forEach((btn) => {
      btn.onclick = () => {
        const floor = parseInt(btn.dataset.floor, 10);
        this.gameplay.closeModal();
        this.goToLevel(floor);
      };
    });
  }
}

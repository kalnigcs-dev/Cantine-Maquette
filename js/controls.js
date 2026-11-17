// controls.js - Highly Optimized First-Person, Third-Person, and Maquette Orbit Controller
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sound } from './audio.js';

export const CAMERA_MODES = {
  FIRST_PERSON: 'first_person',
  THIRD_PERSON: 'third_person',
  MAQUETTE: 'maquette'
};

// Reusable scratch objects to eliminate Garbage Collection allocations in render loop
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vWishDir = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

export class ControllerManager {
  constructor(camera, renderer, building, gameplay) {
    this.camera = camera;
    this.renderer = renderer;
    this.building = building;
    this.gameplay = gameplay;

    // Movement constants tuned for responsive, snappy physics
    this.EYE_HEIGHT = 1.6;
    this.PLAYER_RADIUS = 0.32;
    this.WALK_SPEED = 4.6;
    this.SPRINT_SPEED = 7.6;
    this.JUMP_FORCE = 5.6;
    this.GRAVITY = 16.0;

    // Player state
    this.position = new THREE.Vector3(0, this.EYE_HEIGHT, 5);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.isGrounded = true;
    this.activeLevel = 0;
    this.currentMode = CAMERA_MODES.FIRST_PERSON;

    // Game lifecycle & pointer lock state
    this.gameStarted = false;
    this.isLocked = false;
    this.isMouseDown = false;
    this.isCursorMode = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    // Input state
    this.keys = {};
    this.moveVector = new THREE.Vector2();
    this.touchMoveActive = false;
    this.isMoving = false;
    this.distanceWalked = 0;
    this.headBobTime = 0;

    // OrbitControls for Maquette Presentation Mode
    this.orbitControls = new OrbitControls(this.camera, this.renderer.domElement);
    this.orbitControls.enabled = false;
    this.orbitControls.enableDamping = true;
    this.orbitControls.dampingFactor = 0.08;
    this.orbitControls.maxPolarAngle = Math.PI / 2 - 0.05;

    // Raycaster for interactables
    this.closestInteractable = null;

    // DOM prompts & banners
    this.promptEl = document.getElementById('interaction-prompt');
    this.resumeBanner = document.getElementById('resume-banner');

    this.bindEvents();
    this.bindTouchControls();
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('blur', () => {
      this.keys = {};
      this.moveVector.set(0, 0);
      this.touchMoveActive = false;
      this.isMouseDown = false;
    });

    // Canvas click to focus and engage pointer lock (or raycast click when in cursor mode)
    this.renderer.domElement.addEventListener('mousedown', (e) => {
      if (this.currentMode === CAMERA_MODES.MAQUETTE) return;
      this.isMouseDown = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      // In cursor mode, don't lock pointer - click interacts with 3D objects
      if (this.isCursorMode) {
        this.checkRaycastClick(e);
        return;
      }

      if (this.gameStarted && !this.isLocked) {
        this.renderer.domElement.requestPointerLock();
      }
    });

    window.addEventListener('mouseup', () => {
      this.isMouseDown = false;
    });

    // Mouse look: works with pointer lock OR while dragging, but DISABLED in cursor mode!
    document.addEventListener('mousemove', (e) => {
      if (this.currentMode === CAMERA_MODES.MAQUETTE) return;
      if (this.isCursorMode) return; // Cursor mode frees mouse from camera moving focus!

      if (this.isLocked || (this.isMouseDown && !this.isCursorMode)) {
        const sensitivity = 0.0022;
        const dx = this.isLocked ? e.movementX : e.clientX - this.lastMouseX;
        const dy = this.isLocked ? e.movementY : e.clientY - this.lastMouseY;
        this.yaw -= dx * sensitivity;
        this.pitch -= dy * sensitivity;
        this.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.pitch));
      }
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });

    // Pointer lock transition handler
    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.renderer.domElement;
      this.updateLockUI();
    });
  }

  updateLockUI() {
    const blocker = document.getElementById('blocker');
    const resumeBanner = document.getElementById('resume-banner');
    const btnCursor = document.getElementById('btn-toggle-cursor');

    // Never show the initial blocker again once the game has started!
    if (this.gameStarted && blocker) {
      blocker.style.display = 'none';
    }

    if (this.isLocked) {
      this.isCursorMode = false;
      document.body.classList.remove('cursor-mode');
      if (btnCursor) btnCursor.classList.remove('active');
      if (resumeBanner) resumeBanner.style.display = 'none';
    } else {
      if (this.gameStarted && this.currentMode !== CAMERA_MODES.MAQUETTE) {
        const gameModal = document.getElementById('game-modal');
        const diagModal = document.getElementById('dialogue-modal');
        const isModalOpen = (gameModal && gameModal.style.display !== 'none') ||
                            (diagModal && diagModal.style.display !== 'none');
        if (resumeBanner && !isModalOpen) {
          resumeBanner.style.display = 'flex';
          const bannerText = resumeBanner.querySelector('span');
          if (bannerText) {
            bannerText.textContent = this.isCursorMode
              ? '🖱️ Mode Curseur Actif • Appuyez sur [Ctrl] pour reverrouiller la caméra'
              : '🎮 Curseur libre • Cliquez sur la scène ou appuyez sur [Ctrl] pour reprendre la caméra';
          }
        }
      }
    }
  }

  bindTouchControls() {
    let touchMoveOrigin = { x: 0, y: 0 };
    let touchStartLook = { x: 0, y: 0 };
    let activeMoveTouchId = null;
    let activeLookTouchId = null;

    this.renderer.domElement.addEventListener('touchstart', (e) => {
      if (this.currentMode === CAMERA_MODES.MAQUETTE) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.clientX < window.innerWidth * 0.45 && activeMoveTouchId === null) {
          activeMoveTouchId = t.identifier;
          this.touchMoveActive = true;
          touchMoveOrigin = { x: t.clientX, y: t.clientY };
        } else if (activeLookTouchId === null) {
          activeLookTouchId = t.identifier;
          touchStartLook = { x: t.clientX, y: t.clientY };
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
          this.moveVector.x = Math.max(-1, Math.min(1, dx / maxDist));
          this.moveVector.y = Math.max(-1, Math.min(1, -dy / maxDist));
        } else if (t.identifier === activeLookTouchId) {
          const dx = t.clientX - touchStartLook.x;
          const dy = t.clientY - touchStartLook.y;
          touchStartLook = { x: t.clientX, y: t.clientY };
          this.yaw -= dx * 0.004;
          this.pitch -= dy * 0.004;
          this.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.pitch));
        }
      }
    }, { passive: true });

    const endTouch = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeMoveTouchId) {
          activeMoveTouchId = null;
          this.touchMoveActive = false;
          this.moveVector.set(0, 0);
        }
        if (t.identifier === activeLookTouchId) {
          activeLookTouchId = null;
        }
      }
    };
    this.renderer.domElement.addEventListener('touchend', endTouch, { passive: true });
    this.renderer.domElement.addEventListener('touchcancel', endTouch, { passive: true });
  }

  onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }

    if (e.repeat && ['KeyV', 'KeyM', 'ControlLeft', 'ControlRight'].includes(e.code)) {
      return;
    }

    this.keys[e.code] = true;

    // Camera view toggle (V)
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
        this.setMode(CAMERA_MODES.FIRST_PERSON);
      } else {
        this.setMode(CAMERA_MODES.MAQUETTE);
      }
    }

    // Interaction trigger (E)
    if (e.code === 'KeyE') {
      if (this.closestInteractable) {
        this.triggerCurrentInteractable();
      }
    }

    // Elevator Floor shortcut keys (0, 1, 2)
    if (e.code === 'Digit0' || e.code === 'Numpad0') this.goToLevel(0);
    if (e.code === 'Digit1' || e.code === 'Numpad1') this.goToLevel(1);
    if (e.code === 'Digit2' || e.code === 'Numpad2') this.goToLevel(2);

    // Toggle Mouse Cursor Mode with Ctrl (ControlLeft / ControlRight)
    if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
      sound.playUI('click');
      this.toggleCursorMode();
    }
  }

  toggleCursorMode(forceState) {
    if (this.currentMode === CAMERA_MODES.MAQUETTE) return;

    if (forceState !== undefined) {
      this.isCursorMode = forceState;
    } else {
      this.isCursorMode = !this.isCursorMode;
    }

    const modeBadge = document.getElementById('camera-mode-badge');
    const btnCursor = document.getElementById('btn-toggle-cursor');

    if (this.isCursorMode) {
      if (document.exitPointerLock) document.exitPointerLock();
      document.body.classList.add('cursor-mode');
      if (btnCursor) btnCursor.classList.add('active');

      if (modeBadge) {
        modeBadge.textContent = 'SOURIS : CURSEUR LIBRE [CTRL]';
        modeBadge.style.color = 'var(--gold-accent)';
      }
      this.gameplay.showToast('🖱️ Curseur libre activé : la souris n’oriente plus la caméra. Appuyez sur [Ctrl] pour reprendre.');
    } else {
      document.body.classList.remove('cursor-mode');
      if (btnCursor) btnCursor.classList.remove('active');

      if (this.gameStarted) {
        this.renderer.domElement.requestPointerLock();
      }
      if (modeBadge) {
        modeBadge.textContent = this.currentMode === CAMERA_MODES.THIRD_PERSON ? 'MODE : 3ÈME PERSONNE (V)' : 'MODE : 1ÈRE PERSONNE (V)';
        modeBadge.style.color = '';
      }
      this.gameplay.showToast('🎯 Caméra verrouillée : la souris oriente la vue. Appuyez sur [Ctrl] pour libérer le curseur.');
    }

    this.updateLockUI();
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

  onKeyUp(e) {
    e.preventDefault();
    this.keys[e.code] = false;
  }

  setMode(mode) {
    this.currentMode = mode;
    const modeBadge = document.getElementById('camera-mode-badge');
    const resumeBanner = document.getElementById('resume-banner');

    if (mode === CAMERA_MODES.MAQUETTE) {
      this.isCursorMode = false;
      document.body.classList.remove('cursor-mode');
      const btnCursor = document.getElementById('btn-toggle-cursor');
      if (btnCursor) btnCursor.classList.remove('active');
      if (document.exitPointerLock) document.exitPointerLock();
      if (resumeBanner) resumeBanner.style.display = 'none';
      this.orbitControls.enabled = true;
      this.orbitControls.target.set(0, 4.5, 0);
      this.camera.position.set(24, 20, 26);
      this.orbitControls.update();
      if (modeBadge) modeBadge.textContent = 'MODE : MAQUETTE (TABLE D’EXPOSITION 1:50)';
      document.body.classList.add('maquette-mode');
    } else {
      this.orbitControls.enabled = false;
      document.body.classList.remove('maquette-mode');
      if (mode === CAMERA_MODES.THIRD_PERSON) {
        if (modeBadge) modeBadge.textContent = 'MODE : 3ÈME PERSONNE (V)';
      } else {
        if (modeBadge) modeBadge.textContent = 'MODE : 1ÈRE PERSONNE (V)';
      }
      this.updateLockUI();
    }
  }

  update(dt) {
    if (this.currentMode === CAMERA_MODES.MAQUETTE) {
      this.orbitControls.update();
      return;
    }

    // Determine movement direction & speed
    const isSprinting = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
    const currentSpeed = isSprinting ? this.SPRINT_SPEED : this.WALK_SPEED;

    // Read keyboard unless a touch movement stick is active.
    if (!this.touchMoveActive) {
      let mx = 0, my = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) my += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) my -= 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) mx -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) mx += 1;
      const len = Math.sqrt(mx * mx + my * my);
      this.moveVector.set(mx / (len || 1), my / (len || 1));
    }

    const isMoving = this.moveVector.lengthSq() > 0;
    this.isMoving = isMoving;

    // Calculate forward & right vectors (reusing scratch objects)
    _vForward.set(Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    _vRight.set(Math.cos(this.yaw), 0, Math.sin(this.yaw)).normalize();

    _vWishDir.set(0, 0, 0)
      .addScaledVector(_vForward, this.moveVector.y)
      .addScaledVector(_vRight, this.moveVector.x);

    // Exponential steering keeps direction changes smooth without overshooting.
    const targetX = isMoving ? _vWishDir.x * currentSpeed : 0;
    const targetZ = isMoving ? _vWishDir.z * currentSpeed : 0;
    const response = this.isGrounded ? (isMoving ? 20 : 26) : 7;
    const blend = 1 - Math.exp(-response * dt);
    this.velocity.x += (targetX - this.velocity.x) * blend;
    this.velocity.z += (targetZ - this.velocity.z) * blend;
    if (Math.abs(this.velocity.x) < 0.01) this.velocity.x = 0;
    if (Math.abs(this.velocity.z) < 0.01) this.velocity.z = 0;

    // Jump & Gravity
    if (this.keys['Space'] && this.isGrounded) {
      this.velocity.y = this.JUMP_FORCE;
      this.isGrounded = false;
      sound.playFootstep('tile');
    }

    this.velocity.y -= this.GRAVITY * dt;

    // Next proposed position
    const nextX = this.position.x + this.velocity.x * dt;
    const nextZ = this.position.z + this.velocity.z * dt;
    const nextY = this.position.y + this.velocity.y * dt;

    // Decoupled AABB sliding & physical stair climbing
    const resolved = this.resolveCollisions(nextX, nextY, nextZ);
    this.position.x = resolved.x;
    this.position.z = resolved.z;
    this.position.y = resolved.y;

    // Update active level based on altitude
    this.detectLevel();

    // Footstep audio synchronization
    if (isMoving && this.isGrounded) {
      const stepDist = isSprinting ? 1.7 : 1.25;
      this.distanceWalked += Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z) * dt;
      if (this.distanceWalked >= stepDist) {
        this.distanceWalked = 0;
        const surf = this.activeLevel === 2 ? 'carpet' : (this.activeLevel === 1 ? 'wood' : 'tile');
        sound.playFootstep(surf);
      }
      this.headBobTime += dt * (isSprinting ? 14 : 9);
    } else {
      this.headBobTime = 0;
    }

    // Camera Placement according to mode
    if (this.currentMode === CAMERA_MODES.FIRST_PERSON) {
      const bobOffset = Math.sin(this.headBobTime) * 0.035;
      this.camera.position.set(this.position.x, this.position.y + bobOffset, this.position.z);
      _euler.set(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(_euler);
    } else if (this.currentMode === CAMERA_MODES.THIRD_PERSON) {
      const camDist = 2.6;
      const camHeight = 0.8;
      const offsetX = Math.sin(this.yaw) * camDist * Math.cos(this.pitch);
      const offsetZ = -Math.cos(this.yaw) * camDist * Math.cos(this.pitch);
      const offsetY = camDist * Math.sin(this.pitch) + camHeight;

      this.camera.position.set(
        this.position.x - offsetX,
        this.position.y + offsetY,
        this.position.z - offsetZ
      );
      this.camera.lookAt(
        this.position.x,
        this.position.y + 0.2,
        this.position.z
      );
    }

    // Check nearest interactables
    this.updateInteractables();
  }

  calculateGroundHeight(x, z) {
    // 1. Stair 1 (Level 0 -> Level 1): X: [11.0, 13.4], Z: [-6.2, 1.8]
    if (x >= 11.0 && x <= 13.4 && z >= -6.2 && z <= 1.8 && this.position.y < 5.2) {
      const t = Math.max(0, Math.min(1, (z - (-6.0)) / 7.5));
      return t * 4.2;
    }

    // 2. Stair 2 (Level 1 -> Level 2): X: [11.0, 13.4], Z: [-5.8, 2.2]
    if (x >= 11.0 && x <= 13.4 && z >= -5.8 && z <= 2.2 && this.position.y >= 3.6 && this.position.y < 9.6) {
      const t = Math.max(0, Math.min(1, (2.0 - z) / 7.5));
      return 4.2 + t * 4.2;
    }

    // 3. Outdoor Courtyard Patio (Z > 10.0 on ground level)
    if (z >= 10.0 && this.position.y < 3.0) {
      return 0.05;
    }

    // 4. Default level floor height
    return this.building.levelGroups[this.activeLevel]?.position.y || 0;
  }

  checkCollisionAt(px, pz) {
    const colliders = this.building.colliders;
    const len = colliders.length;
    const playerFeet = this.position.y - this.EYE_HEIGHT;
    const playerHead = this.position.y + 0.3;

    // Stair ramp zone exclusion (don't block walking up the stairs)
    if (px >= 11.0 && px <= 13.4 && pz >= -6.2 && pz <= 2.2) {
      return false;
    }

    for (let i = 0; i < len; i++) {
      const c = colliders[i];
      if (c.type === 'trigger') continue;
      if (c.level !== -1 && c.level !== this.activeLevel) continue;

      const b = c.box;
      // Vertical clearance: if obstacle is completely below player's feet or above head
      if (b.max.y <= playerFeet + 0.28 || b.min.y >= playerHead) {
        continue;
      }

      const closestX = Math.min(Math.max(px, b.min.x), b.max.x);
      const closestZ = Math.min(Math.max(pz, b.min.z), b.max.z);
      const dx = px - closestX;
      const dz = pz - closestZ;
      if (dx * dx + dz * dz < this.PLAYER_RADIUS * this.PLAYER_RADIUS) {
        return true;
      }
    }
    return false;
  }

  resolveCollisions(nx, ny, nz) {
    let cx = nx;
    let cz = nz;
    let cy = ny;

    // Ground & Stair slope height
    const groundBaseY = this.calculateGroundHeight(cx, cz);
    const groundLevelY = groundBaseY + this.EYE_HEIGHT;

    // Step-up / slope handling
    const stepUpLimit = 0.35;
    if (cy <= groundLevelY + stepUpLimit) {
      cy = groundLevelY;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    // Decoupled X test: test new X with current Z (allows sliding along Z)
    if (this.checkCollisionAt(cx, this.position.z)) {
      cx = this.position.x;
      this.velocity.x = 0;
    }

    // Decoupled Z test: test new Z with resolved X (allows sliding along X)
    if (this.checkCollisionAt(cx, cz)) {
      cz = this.position.z;
      this.velocity.z = 0;
    }

    // World boundary limits
    cx = Math.max(-13.5, Math.min(13.5, cx));
    cz = Math.max(-9.5, Math.min(17.5, cz));

    return { x: cx, y: cy, z: cz };
  }

  detectLevel() {
    const y = this.position.y;
    let newLevel = 0;
    if (y >= 7.8) newLevel = 2;
    else if (y >= 3.6) newLevel = 1;
    else newLevel = 0;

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

  triggerCurrentInteractable() {
    if (!this.closestInteractable) return;
    const target = this.closestInteractable;

    if (target.action === 'call_elevator' || target.action === 'elevator_select_floor') {
      this.openElevatorSelector();
      return;
    }

    if (target.action === 'use_stairs') {
      const nextLvl = (this.activeLevel + 1) % 3;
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

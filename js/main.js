// main.js - Master Orchestrator for OFPPT Canteen 3D Scale Model Game
import * as THREE from 'three';
import { sound } from './audio.js';
import { BuildingManager } from './building.js';
import { NPCManager } from './characters.js';
import { GameplayManager } from './gameplay.js';
import { ControllerManager, CAMERA_MODES } from './controls.js';
import { TextureFactory } from './textures.js';

class App {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.building = null;
    this.npcManager = null;
    this.gameplay = null;
    this.controller = null;
    this.clock = new THREE.Clock();
    this.frameCount = 0;

    // Minimap canvas & offscreen static cache
    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.minimapCtx = this.minimapCanvas ? this.minimapCanvas.getContext('2d') : null;
    this.staticMapCanvas = document.createElement('canvas');
    this.staticMapCanvas.width = 200;
    this.staticMapCanvas.height = 200;
    this.staticMapCtx = this.staticMapCanvas.getContext('2d');

    this.init();
  }

  init() {
    // 1. Scene Setup with Moroccan Warm Atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = TextureFactory.createBackgroundTexture();
    this.scene.fog = new THREE.Fog(0xd88d55, 60, 220);

    // 2. Camera Setup
    this.camera = new THREE.PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.1,
      400
    );

    // 3. Renderer with ACESFilmic Tone Mapping and Shadows
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    const isMobile = window.matchMedia('(pointer: coarse)').matches;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    document.body.appendChild(this.renderer.domElement);

    // 4. Lighting: Moroccan Sunlight & Warm Ambient Fill
    this.setupLighting();

    // 5. Instantiate Architecture, Characters, Gameplay, and Controls
    this.building = new BuildingManager(this.scene);
    this.building.buildAll();

    this.npcManager = new NPCManager(this.scene, this.building);
    this.gameplay = new GameplayManager(this.scene, this.building, this.npcManager);
    this.controller = new ControllerManager(this.camera, this.renderer, this.building, this.gameplay);

    // 6. Pre-render static minimap floorplan
    this.initStaticMinimap();

    // 7. Connect UI Actions
    this.setupUI();

    // Check URL parameters for autostart or initial mode
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || params.get('mode') === 'maquette') {
      this.controller.gameStarted = true;
      const blocker = document.getElementById('blocker');
      if (blocker) blocker.style.display = 'none';
      if (params.get('mode') === 'maquette') {
        this.controller.setMode(CAMERA_MODES.MAQUETTE);
      }
    }

    // 8. Window resize
    window.addEventListener('resize', () => this.onWindowResize());

    // 9. Start Loop
    this.animate();
  }

  setupLighting() {
    const hemiLight = new THREE.HemisphereLight(0xfff3e0, 0x3d352e, 0.65);
    this.scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 1.4);
    sunLight.position.set(18, 30, 22);
    sunLight.castShadow = true;
    const shadowMapSize = window.matchMedia('(pointer: coarse)').matches ? 1024 : 1536;
    sunLight.shadow.mapSize.width = shadowMapSize;
    sunLight.shadow.mapSize.height = shadowMapSize;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 70;
    const d = 26;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    this.scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xa0c4e2, 0.45);
    fillLight.position.set(-20, 20, -15);
    this.scene.add(fillLight);
  }

  initStaticMinimap() {
    const ctx = this.staticMapCtx;
    const w = 200, h = 200;
    const mapX = (x) => ((x + 15) / 30) * w;
    const mapZ = (z) => ((z + 11) / 30) * h;

    ctx.fillStyle = '#0f1720';
    ctx.fillRect(0, 0, w, h);

    // Building footprint outline
    ctx.strokeStyle = '#2a9d8f';
    ctx.lineWidth = 2;
    ctx.strokeRect(mapX(-14), mapZ(-10), mapX(14) - mapX(-14), mapZ(10) - mapZ(-10));

    // Outdoor courtyard outline
    ctx.strokeStyle = '#e76f51';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mapX(-14), mapZ(10), mapX(14) - mapX(-14), mapZ(18) - mapZ(10));

    // Fountain dot on patio
    ctx.fillStyle = '#1a8c9e';
    ctx.beginPath();
    ctx.arc(mapX(0), mapZ(14), 4, 0, Math.PI * 2);
    ctx.fill();

    // Elevator shaft on West
    ctx.fillStyle = '#3a86ff';
    ctx.fillRect(mapX(-13.8), mapZ(-1.2), mapX(-12.2) - mapX(-13.8), mapZ(1.2) - mapZ(-1.2));

    // Stairs on East
    ctx.fillStyle = '#e9c46a';
    ctx.fillRect(mapX(11.2), mapZ(-5), mapX(13.2) - mapX(11.2), mapZ(3) - mapZ(-5));
  }

  setupUI() {
    // Start exploring button (Permanently dismisses blocker)
    const startBtn = document.getElementById('start');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        sound.init();
        sound.playUI('click');
        this.controller.gameStarted = true;
        const blocker = document.getElementById('blocker');
        if (blocker) blocker.style.display = 'none';
      });
    }

    // Resume button — snaps camera back to character
    const resumeBtn = document.getElementById('btn-resume-lock');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', () => {
        sound.playUI('click');
        this.controller.toggleFreeCameraMode(false);
      });
    }

    // Toggle Free Camera Mode Button (Ctrl)
    const btnCursor = document.getElementById('btn-toggle-cursor');
    if (btnCursor) {
      btnCursor.addEventListener('click', () => {
        sound.playUI('click');
        this.controller.toggleFreeCameraMode();
      });
    }

    // Mobile on-screen action buttons
    const btnMobileJump = document.getElementById('btn-mobile-jump');
    if (btnMobileJump) {
      btnMobileJump.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.controller.keys['Space'] = true;
        setTimeout(() => { this.controller.keys['Space'] = false; }, 120);
      });
    }

    const btnMobileInteract = document.getElementById('btn-mobile-interact');
    if (btnMobileInteract) {
      btnMobileInteract.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this.controller.triggerCurrentInteractable();
      });
    }

    // Camera Mode Button (1st / 3rd Person)
    const btnCam = document.getElementById('btn-toggle-cam');
    if (btnCam) {
      btnCam.addEventListener('click', () => {
        sound.playUI('click');
        if (this.controller.currentMode === CAMERA_MODES.FIRST_PERSON) {
          this.controller.setMode(CAMERA_MODES.THIRD_PERSON);
        } else {
          this.controller.setMode(CAMERA_MODES.FIRST_PERSON);
        }
      });
    }

    // Maquette Table Orbit Mode Button
    const btnMaquette = document.getElementById('btn-toggle-maquette');
    if (btnMaquette) {
      btnMaquette.addEventListener('click', () => {
        sound.playUI('click');
        if (this.controller.currentMode === CAMERA_MODES.MAQUETTE) {
          this.controller.setMode(CAMERA_MODES.FIRST_PERSON);
        } else {
          this.controller.setMode(CAMERA_MODES.MAQUETTE);
        }
      });
    }

    // Exploded View Button (Vue Éclatée)
    const btnExplode = document.getElementById('btn-toggle-explode');
    if (btnExplode) {
      let isExploded = false;
      btnExplode.addEventListener('click', () => {
        sound.playUI('click');
        isExploded = !isExploded;
        this.building.toggleExplodedView(isExploded);
        btnExplode.textContent = isExploded ? 'Vue Compacte' : 'Vue Éclatée (Étages)';
        this.gameplay.showToast(isExploded ? '📐 Vue éclatée activée : les étages sont séparés verticalement.' : '📐 Vue compacte rétablie.');
      });
    }

    // Audio Mute Toggle Button
    const btnAudio = document.getElementById('btn-toggle-audio');
    if (btnAudio) {
      btnAudio.addEventListener('click', () => {
        const enabled = sound.toggleMute();
        btnAudio.textContent = enabled ? '🔊 Son Actif' : '🔇 Muet';
      });
    }

    // Blueprint / Plans Button
    const btnBlueprint = document.getElementById('btn-view-blueprint');
    if (btnBlueprint) {
      btnBlueprint.addEventListener('click', () => {
        this.gameplay.openBlueprintModal();
      });
    }

    // Quick Floor Navigation Buttons in HUD
    document.querySelectorAll('.floor-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetLvl = parseInt(btn.dataset.level, 10);
        this.controller.goToLevel(targetLvl);
      });
    });

    // Escape Key Handling: cleanly close modals or exit maquette mode without blocking game
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        const modal = document.getElementById('game-modal');
        const dModal = document.getElementById('dialogue-modal');
        let closedModal = false;

        if (modal && modal.style.display !== 'none') {
          modal.style.display = 'none';
          closedModal = true;
        }
        if (dModal && dModal.style.display !== 'none') {
          dModal.style.display = 'none';
          closedModal = true;
        }

        if (closedModal) {
          this.controller.updateLockUI();
        } else if (this.controller.currentMode === CAMERA_MODES.MAQUETTE) {
          this.controller.setMode(CAMERA_MODES.FIRST_PERSON);
        }
      }
    });
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /* ---------------------------------------------------------------- */
  /* Optimized Minimap 2D Floor Plan Rendering                        */
  /* ---------------------------------------------------------------- */
  renderMinimap() {
    if (!this.minimapCtx) return;
    const ctx = this.minimapCtx;
    const w = 200, h = 200;

    // Single blit of pre-rendered static structure
    ctx.drawImage(this.staticMapCanvas, 0, 0);

    const mapX = (x) => ((x + 15) / 30) * w;
    const mapZ = (z) => ((z + 11) / 30) * h;

    // Draw NPCs for active floor
    ctx.fillStyle = '#ffffff';
    const npcs = this.npcManager.npcs;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.userData.level === this.controller.activeLevel) {
        ctx.beginPath();
        ctx.arc(mapX(npc.position.x), mapZ(npc.position.z), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw Golden Tokens on active floor
    const tokens = this.gameplay.tokens;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok.userData.collected) {
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(mapX(tok.position.x), mapZ(tok.position.z), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw Player Position & Orientation Cone
    const px = mapX(this.controller.position.x);
    const pz = mapZ(this.controller.position.z);
    const yaw = this.controller.yaw;

    // Vision cone pointing in character's facing direction
    const mapAngle = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
    ctx.fillStyle = 'rgba(42, 157, 143, 0.35)';
    ctx.beginPath();
    ctx.moveTo(px, pz);
    ctx.arc(px, pz, 18, mapAngle - 0.4, mapAngle + 0.4);
    ctx.closePath();
    ctx.fill();

    // Player dot
    ctx.fillStyle = '#e76f51';
    ctx.beginPath();
    ctx.arc(px, pz, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /* ---------------------------------------------------------------- */
  /* Main Animation Loop                                              */
  /* ---------------------------------------------------------------- */
  animate() {
    requestAnimationFrame(() => this.animate());

    this.frameCount++;
    const dt = Math.min(this.clock.getDelta(), 0.05);

    // 1. Controller & Physics Update
    this.controller.update(dt);

    // 2. Animated Moroccan Fountain Shimmer
    if (this.building.fountainWater) {
      this.building.fountainWater.rotation.y += dt * 0.2;
    }

    // 3. NPC & Player Avatar Animations
    const isMoving = this.controller.isMoving;
    const isTP = this.controller.currentMode === CAMERA_MODES.THIRD_PERSON || this.controller.isFreeCameraMode;
    this.npcManager.update(dt, this.controller.position, this.controller.yaw, isMoving, isTP);

    // 4. Collectibles Update
    this.gameplay.updateTokens(dt, this.controller.position);

    // 5. Render Minimap every 2 frames for maximum CPU efficiency
    if (this.frameCount % 2 === 0) {
      this.renderMinimap();
    }

    // 6. Main Scene Render
    this.renderer.render(this.scene, this.camera);
  }
}

// Start application when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  new App();
});

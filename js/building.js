// building.js - High-Fidelity 3D Architectural Scale Model of OFPPT Canteen
import * as THREE from 'three';
import { TextureFactory } from './textures.js';

export const LEVEL_CONFIGS = [
  {
    id: 'dining',
    name: 'Niveau 0 : Restauration (Dining)',
    shortName: 'Restauration',
    baseY: 0,
    height: 3.8,
    ambiance: 'Lively, social',
    color: 0xf4a261,
    floorType: 'stone',
    bounds: { minX: -14, maxX: 14, minZ: -10, maxZ: 10 },
    capacity: 48,
    area: '384 m²',
    acoustic: '58-65 dB (Social)'
  },
  {
    id: 'coffee',
    name: 'Niveau 1 : Café & Espace Détente',
    shortName: 'Café & Détente',
    baseY: 4.2,
    height: 3.8,
    ambiance: 'Relaxed, informal',
    color: 0x2a9d8f,
    floorType: 'wood',
    bounds: { minX: -14, maxX: 14, minZ: -10, maxZ: 10 },
    capacity: 32,
    area: '384 m²',
    acoustic: '45-52 dB (Lounge)'
  },
  {
    id: 'library',
    name: 'Niveau 2 : Médiathèque & Études',
    shortName: 'Médiathèque',
    baseY: 8.4,
    height: 3.8,
    ambiance: 'Absolute quiet',
    color: 0x264653,
    floorType: 'carpet',
    bounds: { minX: -14, maxX: 14, minZ: -10, maxZ: 10 },
    capacity: 28,
    area: '384 m²',
    acoustic: '< 35 dB (Silence Absolu)'
  }
];

export class BuildingManager {
  constructor(scene) {
    this.scene = scene;
    this.levelGroups = [];
    this.colliders = []; // { box: THREE.Box3, level: int, type: string }
    this.interactables = []; // { id, name, position: Vector3, radius, action, prompt, level }
    this.elevator = null;
    this.elevatorDoors = [];
    this.elevatorState = { currentLevel: 0, targetLevel: 0, y: 0, moving: false };
    this.maquetteTableGroup = null;
    this.exploded = false;
    this.explodeOffset = 3.5;

    // Shared materials
    this.initMaterials();
  }

  initMaterials() {
    this.zellijTex = TextureFactory.createZellijTile(512);
    this.stoneTex = TextureFactory.createPolishedStone(512);
    this.woodTex = TextureFactory.createWoodParquet(512);
    this.bookshelfTex = TextureFactory.createBookshelfTexture(512, 512);
    this.menuTex = TextureFactory.createMenuBoard();
    this.screenTex = TextureFactory.createComputerScreen();
    this.blueprintTex = TextureFactory.createCampusBlueprint();

    this.matWallWhite = new THREE.MeshStandardMaterial({
      color: 0xf4f4f4,
      roughness: 0.85,
      metalness: 0.05
    });

    this.matWallExterior = new THREE.MeshStandardMaterial({
      color: 0xeee8dd, // Moroccan warm sandstone plaster
      roughness: 0.9,
      metalness: 0.02
    });

    this.matCeiling = new THREE.MeshStandardMaterial({
      color: 0xe6e6e6,
      roughness: 0.9
    });

    this.matGlass = new THREE.MeshStandardMaterial({
      color: 0xa8d5e5,
      transparent: true,
      opacity: 0.32,
      roughness: 0.1,
      metalness: 0.15
    });

    this.matDarkMetal = new THREE.MeshStandardMaterial({
      color: 0x24272c,
      roughness: 0.4,
      metalness: 0.8
    });

    this.matWoodCedar = new THREE.MeshStandardMaterial({
      color: 0x7c4d32,
      roughness: 0.6,
      metalness: 0.1
    });

    this.matBrassGold = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      roughness: 0.3,
      metalness: 0.85
    });

    this.matZellij = new THREE.MeshStandardMaterial({
      map: this.zellijTex,
      roughness: 0.4,
      metalness: 0.1
    });

    this.matStoneFloor = new THREE.MeshStandardMaterial({
      map: this.stoneTex,
      roughness: 0.5,
      metalness: 0.05
    });

    this.matWoodFloor = new THREE.MeshStandardMaterial({
      map: this.woodTex,
      roughness: 0.6,
      metalness: 0.05
    });

    this.matCarpetFloor = new THREE.MeshStandardMaterial({
      color: 0x34495e,
      roughness: 0.95,
      metalness: 0.0
    });
  }

  buildAll() {
    this.buildPresentationTable();
    this.buildSurroundingCampus();
    this.buildOutdoorCourtyard();

    LEVEL_CONFIGS.forEach((cfg, idx) => {
      const group = new THREE.Group();
      group.name = `Level_${cfg.id}`;
      group.position.y = cfg.baseY;
      group.userData = { levelIndex: idx, defaultY: cfg.baseY };
      this.scene.add(group);
      this.levelGroups.push(group);

      this.buildLevelStructure(cfg, group, idx);
      if (idx === 0) this.buildDiningFloor(group, idx);
      else if (idx === 1) this.buildCoffeeFloor(group, idx);
      else if (idx === 2) this.buildLibraryFloor(group, idx);
    });

    this.buildStaircases();
    this.buildElevator();
    this.buildRoofTerrace();
  }

  /* ---------------------------------------------------------------- */
  /* Presentation Table & Surroundings (Maquette Exhibition)          */
  /* ---------------------------------------------------------------- */
  buildPresentationTable() {
    this.maquetteTableGroup = new THREE.Group();
    this.maquetteTableGroup.name = 'MaquetteTable';
    this.scene.add(this.maquetteTableGroup);

    // Huge polished mahogany exhibition table
    const tableMat = new THREE.MeshStandardMaterial({
      color: 0x2c1d11,
      roughness: 0.35,
      metalness: 0.15
    });
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(42, 1.2, 34),
      tableMat
    );
    tableTop.position.set(0, -0.65, 0);
    tableTop.receiveShadow = true;
    this.maquetteTableGroup.add(tableTop);

    // Brass corner braces and edges
    const brassMat = this.matBrassGold;
    const rimW = new THREE.Mesh(new THREE.BoxGeometry(42.4, 0.15, 0.4), brassMat);
    rimW.position.set(0, -0.05, 17.1);
    this.maquetteTableGroup.add(rimW);
    const rimW2 = rimW.clone();
    rimW2.position.z = -17.1;
    this.maquetteTableGroup.add(rimW2);

    // Architectural scale ruler printed along front edge (1:50)
    const rulerGeo = new THREE.BoxGeometry(16, 0.04, 0.8);
    const rulerCanvas = document.createElement('canvas');
    rulerCanvas.width = 1024;
    rulerCanvas.height = 64;
    const rCtx = rulerCanvas.getContext('2d');
    rCtx.fillStyle = '#ffffff';
    rCtx.fillRect(0, 0, 1024, 64);
    rCtx.fillStyle = '#111111';
    rCtx.font = 'bold 22px monospace';
    rCtx.fillText('ÉCHELLE 1:50  |  0m    5m    10m    15m    20m    25m    30m', 20, 38);
    for (let x = 20; x <= 1000; x += 15) {
      rCtx.fillRect(x, 44, 2, 16);
    }
    const rulerTex = new THREE.CanvasTexture(rulerCanvas);
    const rulerMesh = new THREE.Mesh(
      rulerGeo,
      new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.4 })
    );
    rulerMesh.position.set(0, 0.02, 13.5);
    this.maquetteTableGroup.add(rulerMesh);

    // Brass Plaque on table front
    const plaqueCanvas = document.createElement('canvas');
    plaqueCanvas.width = 512;
    plaqueCanvas.height = 128;
    const pCtx = plaqueCanvas.getContext('2d');
    pCtx.fillStyle = '#b8860b';
    pCtx.fillRect(0, 0, 512, 128);
    pCtx.strokeStyle = '#5a3d0b';
    pCtx.lineWidth = 6;
    pCtx.strokeRect(6, 6, 500, 116);
    pCtx.fillStyle = '#1a1103';
    pCtx.font = 'bold 24px serif';
    pCtx.textAlign = 'center';
    pCtx.fillText('ROYAUME DU MAROC — OFPPT', 256, 45);
    pCtx.font = '19px sans-serif';
    pCtx.fillText('PROJET MAQUETTE : NOUVELLE CANTINE 3 NIVEAUX', 256, 75);
    pCtx.font = 'italic 15px sans-serif';
    pCtx.fillText('Échelle 1:1 en mode Immersion / 1:50 en mode Maquette', 256, 104);

    const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
    const plaqueMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 0.05, 1.2),
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.25, metalness: 0.8 })
    );
    plaqueMesh.position.set(-11, 0.02, 13.5);
    this.maquetteTableGroup.add(plaqueMesh);
  }

  /* ---------------------------------------------------------------- */
  /* Surrounding Moroccan Campus & Landscape (No Void Abyss)          */
  /* ---------------------------------------------------------------- */
  buildSurroundingCampus() {
    const campusGroup = new THREE.Group();
    campusGroup.name = 'SurroundingCampus';
    this.scene.add(campusGroup);

    // 1. Expansive Moroccan Desert Earth Ground (extends 400m to the horizon)
    const groundGeo = new THREE.PlaneGeometry(420, 420, 4, 4);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xc49666, // Warm Moroccan ochre desert sand
      roughness: 0.95,
      metalness: 0.0
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.06, 5);
    ground.receiveShadow = true;
    campusGroup.add(ground);

    // 2. Wide Terracotta Campus Plaza Paving (68m x 68m)
    const plazaGeo = new THREE.PlaneGeometry(72, 72);
    const plazaMat = new THREE.MeshStandardMaterial({
      color: 0xba6a44, // Warm terracotta courtyard pavers
      roughness: 0.85,
      metalness: 0.02
    });
    const plaza = new THREE.Mesh(plazaGeo, plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, -0.02, 5);
    plaza.receiveShadow = true;
    campusGroup.add(plaza);

    // 3. Sandy Walkway & Green Landscape Ring (surrounding the plaza)
    const gardenMat = new THREE.MeshStandardMaterial({
      color: 0x3d6642, // Moroccan cypress & olive greenery
      roughness: 0.9
    });
    const borderNorth = new THREE.Mesh(new THREE.BoxGeometry(70, 0.12, 6), gardenMat);
    borderNorth.position.set(0, 0.04, 38);
    campusGroup.add(borderNorth);

    const borderSouth = new THREE.Mesh(new THREE.BoxGeometry(70, 0.12, 6), gardenMat);
    borderSouth.position.set(0, 0.04, -28);
    campusGroup.add(borderSouth);

    const borderEast = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 60), gardenMat);
    borderEast.position.set(33, 0.04, 5);
    campusGroup.add(borderEast);

    const borderWest = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 60), gardenMat);
    borderWest.position.set(-33, 0.04, 5);
    campusGroup.add(borderWest);

    // 4. Low Moroccan Perimeter Sandstone Walls
    const wallMat = this.matWallExterior;
    const wallGeoX = new THREE.BoxGeometry(66, 1.4, 0.45);
    const wallGeoZ = new THREE.BoxGeometry(0.45, 1.4, 60);

    const wallN = new THREE.Mesh(wallGeoX, wallMat);
    wallN.position.set(0, 0.7, 40.5);
    wallN.castShadow = true;
    campusGroup.add(wallN);

    const wallS = new THREE.Mesh(wallGeoX, wallMat);
    wallS.position.set(0, 0.7, -30.5);
    wallS.castShadow = true;
    campusGroup.add(wallS);

    const wallE = new THREE.Mesh(wallGeoZ, wallMat);
    wallE.position.set(35.5, 0.7, 5);
    wallE.castShadow = true;
    campusGroup.add(wallE);

    const wallW = new THREE.Mesh(wallGeoZ, wallMat);
    wallW.position.set(-35.5, 0.7, 5);
    wallW.castShadow = true;
    campusGroup.add(wallW);

    // Decorative Islamic wall pilasters / crenellations every 6 meters
    for (let x = -30; x <= 30; x += 6) {
      const capN = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, 0.65), this.matBrassGold);
      capN.position.set(x, 1.55, 40.5);
      campusGroup.add(capN);

      const capS = capN.clone();
      capS.position.set(x, 1.55, -30.5);
      campusGroup.add(capS);
    }

    // 5. Outer Campus Palm Trees
    const outerPalms = [
      [-22, 22], [22, 22], [-22, -14], [22, -14],
      [-18, 30], [18, 30], [-18, -22], [18, -22],
      [-26, 6], [26, 6]
    ];
    outerPalms.forEach(([px, pz]) => {
      this.buildPalmTree(campusGroup, px, pz);
    });

    // 6. Warm Moroccan Lanterns along perimeter walkways
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffaa44,
      emissive: 0xff8822,
      emissiveIntensity: 0.8
    });
    const lanternPositions = [
      [-14, 20], [14, 20], [-14, -10], [14, -10],
      [0, 24], [0, -16]
    ];
    lanternPositions.forEach(([lx, lz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 8), this.matDarkMetal);
      post.position.set(lx, 1.2, lz);
      campusGroup.add(post);

      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), lanternMat);
      lamp.position.set(lx, 2.45, lz);
      campusGroup.add(lamp);
    });
  }

  /* ---------------------------------------------------------------- */
  /* Outdoor Courtyard Patio (Moroccan Fountain & Palm Trees)          */
  /* ---------------------------------------------------------------- */
  buildOutdoorCourtyard() {
    const group = new THREE.Group();
    group.name = 'Courtyard';
    this.scene.add(group);

    // Terracotta patio paving outside dining hall (North side: Z from 10 to 16, X from -14 to 14)
    const patioGeo = new THREE.BoxGeometry(28, 0.1, 8);
    const patioMat = new THREE.MeshStandardMaterial({
      color: 0xc87d55, // Warm terracotta pavers
      roughness: 0.8
    });
    const patio = new THREE.Mesh(patioGeo, patioMat);
    patio.position.set(0, 0.02, 14);
    patio.receiveShadow = true;
    group.add(patio);

    // Moroccan 8-pointed star fountain in courtyard center
    const fountainGroup = new THREE.Group();
    fountainGroup.position.set(0, 0.05, 14);
    group.add(fountainGroup);

    // Fountain basin rim (Zellij)
    const rimGeo = new THREE.CylinderGeometry(2.4, 2.6, 0.45, 8);
    const fountainRim = new THREE.Mesh(rimGeo, this.matZellij);
    fountainRim.position.y = 0.22;
    fountainRim.castShadow = true;
    fountainRim.receiveShadow = true;
    fountainGroup.add(fountainRim);

    // Basin water (animated shimmering blue)
    const waterGeo = new THREE.CylinderGeometry(2.1, 2.1, 0.05, 16);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x1a8c9e,
      roughness: 0.12,
      metalness: 0.25,
      transparent: true,
      opacity: 0.82
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = 0.38;
    fountainGroup.add(water);
    this.fountainWater = water;

    // Central jet pillar
    const jetPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.4, 0.8, 8),
      this.matBrassGold
    );
    jetPillar.position.y = 0.4;
    fountainGroup.add(jetPillar);

    // Water jet spray
    const sprayGeo = new THREE.ConeGeometry(0.15, 0.7, 8);
    const sprayMat = new THREE.MeshBasicMaterial({ color: 0xdff9fb, transparent: true, opacity: 0.7 });
    const spray = new THREE.Mesh(sprayGeo, sprayMat);
    spray.position.y = 0.95;
    fountainGroup.add(spray);

    // Fountain collider
    this.addCollider(-2.4, 0, 11.6, 2.4, 1.2, 16.4, 0, 'fountain');

    // Palm trees in decorative planters
    const palmPositions = [
      [-10, 14], [-5, 16], [5, 16], [10, 14]
    ];
    palmPositions.forEach(([px, pz]) => {
      this.buildPalmTree(group, px, pz);
    });

    // Modern architectural wooden pergola over patio
    const pergolaMat = this.matWoodCedar;
    for (let x = -12; x <= 12; x += 3) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.2), pergolaMat);
      post.position.set(x, 1.6, 17.5);
      group.add(post);
      this.addCollider(x - 0.15, 0, 17.35, x + 0.15, 3.2, 17.65, 0, 'pergola_post');
    }
    for (let z = 10.5; z <= 17.5; z += 1.4) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(26, 0.12, 0.2), pergolaMat);
      slat.position.set(0, 3.2, z);
      slat.castShadow = true;
      group.add(slat);
    }
  }

  buildPalmTree(parent, x, z) {
    const palmGroup = new THREE.Group();
    palmGroup.position.set(x, 0, z);
    parent.add(palmGroup);

    // Terracotta pot
    const potGeo = new THREE.CylinderGeometry(0.7, 0.5, 0.9, 12);
    const potMat = new THREE.MeshStandardMaterial({ color: 0xb55333, roughness: 0.85 });
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.y = 0.45;
    pot.castShadow = true;
    palmGroup.add(pot);
    this.addCollider(x - 0.7, 0, z - 0.7, x + 0.7, 1.0, z + 0.7, 0, 'palm_pot');

    // Curved trunk
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.25, 3.8, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3e28, roughness: 0.9 });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(0.1, 2.2, 0);
    trunk.rotation.z = -0.06;
    trunk.castShadow = true;
    palmGroup.add(trunk);

    // Palm fronds (lush arching leaves)
    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x2d6a4f,
      roughness: 0.6,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 9; i++) {
      const angle = (i * Math.PI * 2) / 9;
      const frondGeo = new THREE.PlaneGeometry(0.7, 2.4);
      const frond = new THREE.Mesh(frondGeo, frondMat);
      frond.position.set(0.1, 4.0, 0);
      frond.rotation.y = angle;
      frond.rotation.x = 0.65;
      frond.castShadow = true;
      palmGroup.add(frond);
    }
  }

  /* ---------------------------------------------------------------- */
  /* Level Structure (Floor, Ceiling, Walls, Glass Curtain)           */
  /* ---------------------------------------------------------------- */
  buildLevelStructure(cfg, group, lvlIdx) {
    const { minX, maxX, minZ, maxZ } = cfg.bounds;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const H = cfg.height;
    const t = 0.25; // wall thickness

    // Floor slab
    let floorMat = this.matStoneFloor;
    if (cfg.floorType === 'wood') floorMat = this.matWoodFloor;
    else if (cfg.floorType === 'carpet') floorMat = this.matCarpetFloor;

    if (lvlIdx === 0) {
      // Solid ground floor slab
      const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), floorMat);
      floor.position.set(cx, 0.075, cz);
      floor.receiveShadow = true;
      group.add(floor);
    } else {
      // Upper floors with separated stairwell void for clean side-by-side U-turn stairs
      const floorGroup = new THREE.Group();
      const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(25, 0.15, d), floorMat);
      mainFloor.position.set(-1.5, 0.075, cz);
      mainFloor.receiveShadow = true;
      floorGroup.add(mainFloor);

      const eastSouth = new THREE.Mesh(new THREE.BoxGeometry(3, 0.15, 4.0), floorMat);
      eastSouth.position.set(12.5, 0.075, -8.0);
      eastSouth.receiveShadow = true;
      floorGroup.add(eastSouth);

      const eastNorth = new THREE.Mesh(new THREE.BoxGeometry(3, 0.15, 8.5), floorMat);
      eastNorth.position.set(12.5, 0.075, 5.75);
      eastNorth.receiveShadow = true;
      floorGroup.add(eastNorth);

      if (lvlIdx === 1) {
        // Level 1: Floor under Flight 2 (X: 11.0..12.5), leaving void ONLY for Flight 1 (X: 12.5..14.0)
        const eastFlight2Pad = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, 7.5), floorMat);
        eastFlight2Pad.position.set(11.75, 0.075, -2.25);
        eastFlight2Pad.receiveShadow = true;
        floorGroup.add(eastFlight2Pad);

        // Protective glass railing on South edge of Flight 1 void (Z = -6.0, X: 12.5..14.0)
        const southVoidRail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 0.05), this.matGlass);
        southVoidRail.position.set(13.25, 0.55, -6.0);
        floorGroup.add(southVoidRail);
        this.addCollider(12.5, 0, -6.08, 14.0, 1.1, -5.92, lvlIdx, 'void_rail');

        // Protective glass railing on West edge of Flight 1 void (X = 12.5, Z: -6.0..1.5)
        const westVoidRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 7.5), this.matGlass);
        westVoidRail.position.set(12.5, 0.55, -2.25);
        floorGroup.add(westVoidRail);
        this.addCollider(12.42, 0, -6.0, 12.58, 1.1, 1.5, lvlIdx, 'void_rail');
      } else {
        // Level 2: Solid floor above Flight 1 (X: 12.5..14.0), leaving void ONLY for Flight 2 (X: 11.0..12.5)
        const eastOverFlight1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, 7.5), floorMat);
        eastOverFlight1.position.set(13.25, 0.075, -2.25);
        eastOverFlight1.receiveShadow = true;
        floorGroup.add(eastOverFlight1);

        // Protective glass railings around Flight 2 void (open only at top South Z = -6.0)
        const westVoidRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 7.5), this.matGlass);
        westVoidRail.position.set(11.0, 0.55, -2.25);
        floorGroup.add(westVoidRail);
        this.addCollider(10.92, 0, -6.0, 11.08, 1.1, 1.5, lvlIdx, 'void_rail');

        const eastVoidRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 7.5), this.matGlass);
        eastVoidRail.position.set(12.5, 0.55, -2.25);
        floorGroup.add(eastVoidRail);
        this.addCollider(12.42, 0, -6.0, 12.58, 1.1, 1.5, lvlIdx, 'void_rail');

        const northVoidRail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 0.05), this.matGlass);
        northVoidRail.position.set(11.75, 0.55, 1.5);
        floorGroup.add(northVoidRail);
        this.addCollider(11.0, 0, 1.42, 12.5, 1.1, 1.58, lvlIdx, 'void_rail');
      }

      group.add(floorGroup);
    }

    // Ceiling slab
    if (lvlIdx === 2) {
      // Solid roof slab
      const ceiling = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, d), this.matCeiling);
      ceiling.position.set(cx, H - 0.075, cz);
      ceiling.castShadow = true;
      group.add(ceiling);
    } else {
      // Ceilings of level 0 and 1 match the stairwell void above
      const ceilGroup = new THREE.Group();
      const mainCeil = new THREE.Mesh(new THREE.BoxGeometry(25, 0.15, d), this.matCeiling);
      mainCeil.position.set(-1.5, H - 0.075, cz);
      mainCeil.castShadow = true;
      ceilGroup.add(mainCeil);

      const eastSouthCeil = new THREE.Mesh(new THREE.BoxGeometry(3, 0.15, 4.0), this.matCeiling);
      eastSouthCeil.position.set(12.5, H - 0.075, -8.0);
      ceilGroup.add(eastSouthCeil);

      const eastNorthCeil = new THREE.Mesh(new THREE.BoxGeometry(3, 0.15, 8.5), this.matCeiling);
      eastNorthCeil.position.set(12.5, H - 0.075, 5.75);
      ceilGroup.add(eastNorthCeil);

      const padCeil = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, 7.5), this.matCeiling);
      padCeil.position.set(lvlIdx === 0 ? 11.75 : 13.25, H - 0.075, -2.25);
      ceilGroup.add(padCeil);

      group.add(ceilGroup);
    }

    // Solid back and side walls
    // South Wall (solid plaster with architectural signage)
    const southWall = new THREE.Mesh(new THREE.BoxGeometry(w, H, t), this.matWallExterior);
    southWall.position.set(cx, H / 2, minZ - t / 2);
    southWall.castShadow = true;
    southWall.receiveShadow = true;
    group.add(southWall);
    this.addCollider(minX, cfg.baseY, minZ - t, maxX, cfg.baseY + H, minZ, lvlIdx, 'wall_south');

    // West Wall (with windows or solid)
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(t, H, d), this.matWallExterior);
    westWall.position.set(minX - t / 2, H / 2, cz);
    westWall.castShadow = true;
    group.add(westWall);
    this.addCollider(minX - t, cfg.baseY, minZ, minX, cfg.baseY + H, maxZ, lvlIdx, 'wall_west');

    // East Wall (connects to staircase/elevator core)
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(t, H, d), this.matWallExterior);
    eastWall.position.set(maxX + t / 2, H / 2, cz);
    eastWall.castShadow = true;
    group.add(eastWall);
    this.addCollider(maxX, cfg.baseY, minZ, maxX + t, cfg.baseY + H, maxZ, lvlIdx, 'wall_east');

    // North Wall: Grand Glass Curtain Wall overlooking courtyard / garden
    this.buildGlassFacade(group, cfg, lvlIdx, minX, maxX, maxZ, H, t);

    // Floor Level Architectural Banner Sign
    const bannerTex = TextureFactory.createSignboard(
      cfg.name.toUpperCase(),
      `CAPACITÉ: ${cfg.capacity} PLACES  •  ${cfg.area}  •  ${cfg.acoustic}`,
      cfg.id === 'library' ? '#264653' : (cfg.id === 'coffee' ? '#2a9d8f' : '#b25d36'),
      '#ffffff',
      '#e9c46a'
    );
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(9, 1.1, 0.08),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.3 })
    );
    banner.position.set(0, H - 0.7, minZ + 0.05);
    group.add(banner);

    // Acoustic baffles & Warm ceiling downlights
    this.buildCeilingLighting(group, cfg, H, minX, maxX, minZ, maxZ);
  }

  buildGlassFacade(group, cfg, lvlIdx, minX, maxX, maxZ, H, t) {
    const w = maxX - minX;
    const mullionMat = this.matDarkMetal;

    // Glass panes with mullions
    const sections = 8;
    const secW = w / sections;
    for (let i = 0; i < sections; i++) {
      const gx = minX + i * secW + secW / 2;

      // On dining floor (level 0), center two sections have wide sliding glass patio doors
      const isDoorway = (cfg.id === 'dining' && (i === 3 || i === 4));

      if (isDoorway) {
        // Double glass entrance sliding door
        const door = new THREE.Mesh(new THREE.BoxGeometry(secW - 0.05, 2.6, 0.04), this.matGlass);
        door.position.set(gx, 1.3, maxZ);
        group.add(door);

        // Door frame
        const header = new THREE.Mesh(new THREE.BoxGeometry(secW, 0.2, 0.15), mullionMat);
        header.position.set(gx, 2.7, maxZ);
        group.add(header);

        // Top glass transom above door
        const transom = new THREE.Mesh(new THREE.BoxGeometry(secW - 0.05, H - 2.8, 0.04), this.matGlass);
        transom.position.set(gx, 2.8 + (H - 2.8) / 2, maxZ);
        group.add(transom);

        // Interactable door
        this.addInteractable(
          `door_${cfg.id}_${i}`,
          'Porte Patio Cour',
          new THREE.Vector3(gx, cfg.baseY + 1.2, maxZ),
          2.0,
          'inspect_door',
          'Sortir sur la cour / terrasse',
          lvlIdx
        );
      } else {
        // Standard window section with low sill
        const sill = new THREE.Mesh(new THREE.BoxGeometry(secW, 0.6, 0.25), this.matWallExterior);
        sill.position.set(gx, 0.3, maxZ);
        group.add(sill);

        const glassPane = new THREE.Mesh(new THREE.BoxGeometry(secW - 0.06, H - 0.7, 0.04), this.matGlass);
        glassPane.position.set(gx, 0.6 + (H - 0.7) / 2, maxZ);
        group.add(glassPane);

        this.addCollider(gx - secW / 2, cfg.baseY, maxZ - 0.15, gx + secW / 2, cfg.baseY + H, maxZ + 0.15, lvlIdx, 'window_sill');
      }

      // Vertical mullion column — skip the one between sections 4 & 5 on library level
      const isCenterMullion = (cfg.id === 'library' && i === 4);
      if (!isCenterMullion) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, H, 0.25), mullionMat);
        mullion.position.set(minX + i * secW, H / 2, maxZ);
        group.add(mullion);
      }
    }

    // OFPPT Logo decal on Level 2 (Library) glass facade — centered across sections 4 & 5
    if (cfg.id === 'library') {
      const logoTex = new THREE.TextureLoader().load('Logo_ofppt.png');
      logoTex.colorSpace = THREE.SRGBColorSpace;
      const logoW = secW * 1.85; // nearly fill combined width of 2 sections
      const logoH = H * 0.82;   // nearly full glass height
      const logoGeo = new THREE.PlaneGeometry(logoW, logoH);
      const logoMat = new THREE.MeshBasicMaterial({
        map: logoTex,
        transparent: true,
        opacity: 0.95,
        alphaTest: 0.05,
        side: THREE.FrontSide
      });

      // Outside face (+Z)
      const logoOut = new THREE.Mesh(logoGeo, logoMat);
      logoOut.position.set(0, H / 2 + 0.1, maxZ + 0.03);
      group.add(logoOut);

      // Inside face (-Z) so it is also visible from inside the library
      const logoIn = new THREE.Mesh(logoGeo, logoMat);
      logoIn.position.set(0, H / 2 + 0.1, maxZ - 0.03);
      logoIn.rotation.y = Math.PI;
      group.add(logoIn);
    }
  }

  buildCeilingLighting(group, cfg, H, minX, maxX, minZ, maxZ) {
    const lightColor = cfg.id === 'library' ? 0xfff5e6 : (cfg.id === 'coffee' ? 0xffe0b2 : 0xffffff);
    const fixtureGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12);
    const fixtureMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: lightColor,
      emissiveIntensity: 0.8
    });

    // Grid of recessed ceiling spotlights (sparse PointLights for Iris Xe GPU performance)
    let xi = 0;
    for (let x = minX + 3; x <= maxX - 3; x += 5, xi++) {
      let zi = 0;
      for (let z = minZ + 3; z <= maxZ - 3; z += 4, zi++) {
        const fixture = new THREE.Mesh(fixtureGeo, fixtureMat);
        fixture.position.set(x, H - 0.05, z);
        group.add(fixture);

        if (xi % 2 === 0 && zi % 2 === 0) {
          const pLight = new THREE.PointLight(lightColor, 0.9, 12);
          pLight.position.set(x, H - 0.4, z);
          group.add(pLight);
        }
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* LEVEL 0: DINING HALL (Cantine & Restauration)                    */
  /* ---------------------------------------------------------------- */
  buildDiningFloor(group, lvlIdx) {
    // Central Zellij mosaic carpet
    const carpetGeo = new THREE.BoxGeometry(16, 0.02, 10);
    const carpet = new THREE.Mesh(carpetGeo, this.matZellij);
    carpet.position.set(0, 0.08, 0);
    carpet.receiveShadow = true;
    group.add(carpet);

    // 1. Food Serving Counter (Self-Service Line) on South-West side
    this.buildFoodServingLine(group, lvlIdx);

    // 2. Tray Return Carousel (Dépose-Plateaux) on South-East side
    this.buildTrayReturnStation(group, lvlIdx);

    // 3. Dining Tables & Chairs (Accommodates 48 trainees)
    this.buildDiningTables(group, lvlIdx);

    // 4. Menu Chalkboard Stand
    const menuStand = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.4, 0.08),
      new THREE.MeshStandardMaterial({ map: this.menuTex, roughness: 0.5 })
    );
    menuStand.position.set(-8, 1.2, -6.8);
    menuStand.rotation.y = 0.2;
    menuStand.castShadow = true;
    group.add(menuStand);
    this.addCollider(-8.8, 0, -7.2, -7.2, 2.4, -6.4, lvlIdx, 'menu_stand');

    this.addInteractable(
      'menu_board',
      'Menu de la Cantine',
      new THREE.Vector3(-8, 1.2, -6.5),
      2.2,
      'read_menu',
      'Consulter le Menu du Jour',
      lvlIdx
    );

    // 5. Water Fountain / Juice Dispenser Station
    this.buildWaterDrinkStation(group, lvlIdx);
  }

  buildFoodServingLine(group, lvlIdx) {
    const counterMat = new THREE.MeshStandardMaterial({ color: 0xd9d9d9, metalness: 0.8, roughness: 0.2 });
    const woodKickMat = this.matWoodCedar;

    // Main serving counter (L-shape or long counter: X from -11 to -2, Z = -6)
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.9, 1.1), counterMat);
    counterTop.position.set(-6.5, 0.45, -6);
    counterTop.castShadow = true;
    group.add(counterTop);
    this.addCollider(-11.1, 0, -6.6, -1.9, 1.4, -5.4, lvlIdx, 'food_counter');

    // Sneeze Guard Glass Barrier
    const glassGuard = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.5, 0.02), this.matGlass);
    glassGuard.position.set(-6.5, 1.15, -5.5);
    group.add(glassGuard);

    // Tray slide rails (tubular stainless steel)
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 0.05, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.1 })
    );
    rail.position.set(-6.5, 0.85, -5.35);
    group.add(rail);

    // Steam warming wells (Bain-marie) with Moroccan dishes!
    // Well 1: Tajine Poulet aux Olives
    const well1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.1, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xc47b2b, roughness: 0.7 })
    );
    well1.position.set(-9.5, 0.91, -6);
    group.add(well1);

    // Tajine conical clay pots
    for (let i = 0; i < 2; i++) {
      const tajineCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.25, 0.35, 16),
        new THREE.MeshStandardMaterial({ color: 0xa84824, roughness: 0.6 })
      );
      tajineCone.position.set(-9.8 + i * 0.6, 1.1, -6);
      tajineCone.castShadow = true;
      group.add(tajineCone);
    }

    // Well 2: Couscous Marocain royal
    const well2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.1, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xe6b85c, roughness: 0.8 })
    );
    well2.position.set(-7.5, 0.91, -6);
    group.add(well2);

    // Well 3: Salade Marocaine & Fruits
    const well3 = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.1, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x40916c, roughness: 0.5 })
    );
    well3.position.set(-5.5, 0.91, -6);
    group.add(well3);

    // Tray Stack dispenser on left
    const trayStack = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.85, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xb52b2b, roughness: 0.4 })
    );
    trayStack.position.set(-10.8, 0.9, -6);
    group.add(trayStack);

    // Cashier Terminal & Card Reader on right
    const register = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.4, 0.4),
      this.matDarkMetal
    );
    register.position.set(-2.4, 1.1, -6);
    group.add(register);

    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.25, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x2a9d8f, emissiveIntensity: 0.6 })
    );
    screen.position.set(-2.4, 1.35, -5.9);
    group.add(screen);

    // Interactable: Pick up Meal Tray & Food
    this.addInteractable(
      'canteen_serving_line',
      'Comptoir de Service des Plats',
      new THREE.Vector3(-6.5, 1.0, -4.8),
      2.5,
      'order_meal',
      'Prendre un plateau & Choisir un plat chaud',
      lvlIdx
    );

    // Interactable: Cashier Badge checkout
    this.addInteractable(
      'canteen_cashier',
      'Caisse Enregistreuse OFPPT',
      new THREE.Vector3(-2.4, 1.0, -4.8),
      2.0,
      'pay_cashier',
      'Biper mon badge stagiaire pour valider le repas',
      lvlIdx
    );
  }

  buildTrayReturnStation(group, lvlIdx) {
    // Window in wall with roller conveyor for dirty trays
    const stationFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 2.2, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x4a5568 })
    );
    stationFrame.position.set(7, 1.3, -9.8);
    group.add(stationFrame);

    // Roller conveyor shelf
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.85, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xa0aec0, metalness: 0.7, roughness: 0.3 })
    );
    shelf.position.set(7, 0.45, -9.3);
    group.add(shelf);
    this.addCollider(5.8, 0, -9.9, 8.2, 1.5, -8.7, lvlIdx, 'tray_return');

    // Sign above window
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sCtx = signCanvas.getContext('2d');
    sCtx.fillStyle = '#2b6cb0';
    sCtx.fillRect(0, 0, 512, 128);
    sCtx.fillStyle = '#ffffff';
    sCtx.font = 'bold 32px sans-serif';
    sCtx.textAlign = 'center';
    sCtx.fillText('DÉPOSE-PLATEAUX', 256, 55);
    sCtx.font = '20px sans-serif';
    sCtx.fillText('Merci de trier vos déchets', 256, 95);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.55, 0.05),
      new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(signCanvas) })
    );
    sign.position.set(7, 2.5, -9.6);
    group.add(sign);

    this.addInteractable(
      'tray_return_station',
      'Dépose-Plateaux',
      new THREE.Vector3(7, 1.0, -8.5),
      2.2,
      'return_tray',
      'Déposer mon plateau repas vide',
      lvlIdx
    );
  }

  buildDiningTables(group, lvlIdx) {
    // 8 large dining clusters (4-6 seats each)
    const tableCoords = [
      [-6, -1], [-6, 3], [-6, 7],
      [0, -1],  [0, 3],  [0, 7],
      [6, -1],  [6, 3]
    ];

    tableCoords.forEach(([tx, tz], i) => {
      // Table top (light oak laminate)
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.08, 1.2),
        new THREE.MeshStandardMaterial({ color: 0xded3c1, roughness: 0.4 })
      );
      table.position.set(tx, 0.74, tz);
      table.castShadow = true;
      table.receiveShadow = true;
      group.add(table);

      // Metal table legs
      const legGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8);
      const legMat = this.matDarkMetal;
      [[-0.95, -0.45], [0.95, -0.45], [-0.95, 0.45], [0.95, 0.45]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, legMat);
        leg.position.set(tx + lx, 0.36, tz + lz);
        group.add(leg);
      });

      // Table collider
      this.addCollider(tx - 1.15, 0, tz - 0.65, tx + 1.15, 0.9, tz + 0.65, lvlIdx, `table_${i}`);

      // Condiment caddy in center of table
      const caddy = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.15, 0.15),
        new THREE.MeshStandardMaterial({ color: 0xb23b23 })
      );
      caddy.position.set(tx, 0.85, tz);
      group.add(caddy);

      // 4 modern chairs per table
      const chairMat = new THREE.MeshStandardMaterial({
        color: (i % 2 === 0) ? 0x2a9d8f : 0xe76f51, // alternating teal & coral
        roughness: 0.6
      });
      [
        [tx - 0.6, tz - 0.8, 0],
        [tx + 0.6, tz - 0.8, 0],
        [tx - 0.6, tz + 0.8, Math.PI],
        [tx + 0.6, tz + 0.8, Math.PI]
      ].forEach(([cx, cz, rotY]) => {
        const chair = new THREE.Group();
        chair.position.set(cx, 0, cz);
        chair.rotation.y = rotY;

        // Seat
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.42), chairMat);
        seat.position.y = 0.44;
        chair.add(seat);

        // Backrest
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.04), chairMat);
        back.position.set(0, 0.66, -0.19);
        chair.add(back);

        // Legs
        const cLegGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6);
        [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]].forEach(([clx, clz]) => {
          const cl = new THREE.Mesh(cLegGeo, legMat);
          cl.position.set(clx, 0.22, clz);
          chair.add(cl);
        });

        group.add(chair);
      });

      // Interactable to sit and eat
      this.addInteractable(
        `dining_table_${i}`,
        `Table de Cantine #${i + 1}`,
        new THREE.Vector3(tx, 0.8, tz),
        1.8,
        'sit_eat',
        'Prendre place & Déguster le repas avec les collègues',
        lvlIdx
      );
    });
  }

  buildWaterDrinkStation(group, lvlIdx) {
    const station = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 1.8, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x3182ce, roughness: 0.4 })
    );
    station.position.set(11, 0.9, -4);
    group.add(station);
    this.addCollider(10.3, 0, -4.4, 11.7, 1.8, -3.6, lvlIdx, 'drink_station');

    // Bottle fill dispenser recess
    const alcove = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.6, 0.3),
      this.matDarkMetal
    );
    alcove.position.set(11, 1.1, -3.6);
    group.add(alcove);

    this.addInteractable(
      'water_station',
      'Fontaine d’Eau Fraîche & Boissons',
      new THREE.Vector3(11, 1.0, -3.2),
      2.0,
      'drink_water',
      'Remplir ma gourde d’eau fraîche',
      lvlIdx
    );
  }

  /* ---------------------------------------------------------------- */
  /* LEVEL 1: COFFEE & CHILL (Café & Espace Détente)                 */
  /* ---------------------------------------------------------------- */
  buildCoffeeFloor(group, lvlIdx) {
    // 1. Espresso & Moroccan Mint Tea Bar Counter
    this.buildCoffeeTeaBar(group, lvlIdx);

    // 2. Moroccan Traditional Salon (Salon Marocain avec banquettes & berrad)
    this.buildMoroccanTeaSalon(group, lvlIdx);

    // 3. Game & Chill Area: Baby-Foot (Foosball table) & Chess Tables
    this.buildChillGamesArea(group, lvlIdx);

    // 4. Lounge Sofas & Coffee Tables
    this.buildLoungeSeating(group, lvlIdx);
  }

  buildCoffeeTeaBar(group, lvlIdx) {
    // Curved/Polished coffee bar on North-West (X from -11 to -3, Z = 5)
    const barTop = new THREE.Mesh(
      new THREE.BoxGeometry(8.0, 1.1, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.3 })
    );
    barTop.position.set(-7, 0.55, 5);
    barTop.castShadow = true;
    group.add(barTop);
    this.addCollider(-11.1, 0, 4.3, -2.9, 1.4, 5.7, lvlIdx, 'coffee_bar');

    // Professional Italian Espresso Machine (Chrome + red body)
    const espressoBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.65, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xd90429, metalness: 0.6, roughness: 0.2 })
    );
    espressoBody.position.set(-9, 1.42, 5);
    group.add(espressoBody);

    // Chrome groupheads and steam wands
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.95, roughness: 0.1 });
    for (let i = 0; i < 2; i++) {
      const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.25, 8), chromeMat);
      wand.position.set(-9.3 + i * 0.6, 1.2, 4.6);
      wand.rotation.x = 0.4;
      group.add(wand);
    }

    // Moroccan Silver Tea Service (Berrad traditionnel & decorative glasses)
    const berradGroup = new THREE.Group();
    berradGroup.position.set(-6.5, 1.15, 5);

    // Silver Berrad (teapot)
    const berradBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.3, 12), chromeMat);
    berradGroup.add(berradBase);
    const berradDome = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 12), chromeMat);
    berradDome.position.y = 0.25;
    berradGroup.add(berradDome);
    const berradSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.28, 8), chromeMat);
    berradSpout.position.set(0.18, 0.16, 0);
    berradSpout.rotation.z = -0.6;
    berradGroup.add(berradSpout);

    // Decorative Moroccan tea glasses on silver round tray
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.03, 16), chromeMat);
    tray.position.y = -0.05;
    berradGroup.add(tray);

    const glassColors = [0xef233c, 0x2a9d8f, 0xe9c46a, 0x3a86ff];
    glassColors.forEach((gc, i) => {
      const gAngle = (i * Math.PI) / 2;
      const tGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.035, 0.12, 10),
        new THREE.MeshStandardMaterial({ color: gc, transparent: true, opacity: 0.75 })
      );
      tGlass.position.set(Math.cos(gAngle) * 0.28, 0.05, Math.sin(gAngle) * 0.28);
      berradGroup.add(tGlass);
    });
    group.add(berradGroup);

    // Bar stools
    for (let x = -10; x <= -4; x += 1.5) {
      const stool = new THREE.Group();
      stool.position.set(x, 0, 3.8);
      const sSeat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.4 })
      );
      sSeat.position.y = 0.78;
      stool.add(sSeat);
      const sStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.74, 8), chromeMat);
      sStem.position.y = 0.37;
      stool.add(sStem);
      const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), chromeMat);
      sBase.position.y = 0.02;
      stool.add(sBase);
      group.add(stool);
    }

    // Interactable: Traditional Tea Pouring Minigame / Coffee Order
    this.addInteractable(
      'tea_ceremony',
      'Rituel du Thé à la Menthe & Barista',
      new THREE.Vector3(-6.5, 1.2, 4.0),
      2.5,
      'pour_tea_game',
      'Préparer le thé à la menthe (Minijeu du Versage traditionnel)',
      lvlIdx
    );
  }

  buildMoroccanTeaSalon(group, lvlIdx) {
    const salonGroup = new THREE.Group();
    salonGroup.position.set(7, 0, 4);
    group.add(salonGroup);

    // Moroccan rug
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 0.02, 5.0),
      this.matZellij
    );
    rug.position.set(0, 0.08, 0);
    salonGroup.add(rug);

    // Traditional U-shaped banquettes (Sedari)
    const sedariMat = new THREE.MeshStandardMaterial({
      color: 0x800e13, // Deep Moroccan velvet burgundy
      roughness: 0.7
    });
    const woodBaseMat = this.matWoodCedar;

    // Back sedari
    const sedariBack = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.48, 0.9), sedariMat);
    sedariBack.position.set(0, 0.24, 2.0);
    sedariBack.castShadow = true;
    salonGroup.add(sedariBack);

    // Left sedari
    const sedariLeft = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.48, 3.4), sedariMat);
    sedariLeft.position.set(-2.2, 0.24, 0.3);
    salonGroup.add(sedariLeft);

    // Right sedari
    const sedariRight = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.48, 3.4), sedariMat);
    sedariRight.position.set(2.2, 0.24, 0.3);
    salonGroup.add(sedariRight);

    // Cushions (Moussayed) along banquettes
    for (let x = -1.8; x <= 1.8; x += 0.9) {
      const cushion = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.3, 0.25),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.6 })
      );
      cushion.position.set(x, 0.55, 2.25);
      cushion.rotation.x = -0.2;
      salonGroup.add(cushion);
    }

    // Central round engraved Moroccan brass table (Maïda)
    const maida = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 0.06, 24),
      this.matBrassGold
    );
    maida.position.set(0, 0.45, 0.3);
    maida.castShadow = true;
    salonGroup.add(maida);

    const maidaLegs = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.7, 0.42, 8),
      this.matWoodCedar
    );
    maidaLegs.position.set(0, 0.21, 0.3);
    salonGroup.add(maidaLegs);

    this.addCollider(4.0, 0, 1.5, 10.0, 1.0, 6.8, lvlIdx, 'moroccan_salon');

    this.addInteractable(
      'moroccan_salon_chill',
      'Salon Traditionnel Marocain',
      new THREE.Vector3(7, 0.8, 3.5),
      2.6,
      'relax_salon',
      'Prendre une pause détente dans le salon marocain',
      lvlIdx
    );
  }

  buildChillGamesArea(group, lvlIdx) {
    // Baby-Foot (Foosball table) on South-West side: X = -7, Z = -3
    const babyfoot = new THREE.Group();
    babyfoot.position.set(-7, 0, -3);
    group.add(babyfoot);

    // Cabinet body (vintage beech wood with green pitch)
    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.4, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.5 })
    );
    cabinet.position.y = 0.72;
    cabinet.castShadow = true;
    babyfoot.add(cabinet);

    // Green playing pitch
    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.02, 0.74),
      new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.6 })
    );
    pitch.position.y = 0.86;
    babyfoot.add(pitch);

    // Legs
    const bfLegGeo = new THREE.BoxGeometry(0.1, 0.7, 0.1);
    const bfLegMat = this.matDarkMetal;
    [[-0.7, -0.38], [0.7, -0.38], [-0.7, 0.38], [0.7, 0.38]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(bfLegGeo, bfLegMat);
      leg.position.set(lx, 0.35, lz);
      babyfoot.add(leg);
    });

    // 8 player rods with handles
    const rodGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.25, 8);
    const rodMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.9 });
    for (let r = 0; r < 8; r++) {
      const rx = -0.55 + r * 0.16;
      const rod = new THREE.Mesh(rodGeo, rodMat);
      rod.position.set(rx, 0.94, 0);
      rod.rotation.x = Math.PI / 2;
      babyfoot.add(rod);

      // Mini players on rods (Blue vs Red)
      const isBlue = r % 2 === 0;
      const playerMat = new THREE.MeshStandardMaterial({
        color: isBlue ? 0x1d3557 : 0xe63946
      });
      [-0.18, 0.18].forEach((pz) => {
        const figure = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), playerMat);
        figure.position.set(rx, 0.92, pz);
        babyfoot.add(figure);
      });
    }

    this.addCollider(-7.9, 0, -3.6, -6.1, 1.2, -2.4, lvlIdx, 'babyfoot');

    // Interactable: Play Foosball minigame
    this.addInteractable(
      'babyfoot_table',
      'Baby-Foot OFPPT Tournoi',
      new THREE.Vector3(-7, 0.9, -3),
      2.4,
      'play_babyfoot',
      'Faire une partie de Baby-Foot avec un stagiaire',
      lvlIdx
    );
  }

  buildLoungeSeating(group, lvlIdx) {
    // Cozy modern sectional sofa sets
    const sofaColors = [0x264653, 0x2a9d8f];
    const sofaSets = [
      { x: 3, z: -4, rot: 0 },
      { x: -1, z: -4, rot: 0 }
    ];

    sofaSets.forEach((s, idx) => {
      const sGroup = new THREE.Group();
      sGroup.position.set(s.x, 0, s.z);
      sGroup.rotation.y = s.rot;
      group.add(sGroup);

      const sMat = new THREE.MeshStandardMaterial({
        color: sofaColors[idx % sofaColors.length],
        roughness: 0.7
      });

      // Sofa base & back
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 0.9), sMat);
      base.position.y = 0.21;
      base.castShadow = true;
      sGroup.add(base);

      const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.25), sMat);
      back.position.set(0, 0.58, -0.32);
      sGroup.add(back);

      // Low glass/wood coffee table
      const cTable = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.35, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.4 })
      );
      cTable.position.set(0, 0.175, 1.0);
      sGroup.add(cTable);

      this.addCollider(s.x - 1.3, 0, s.z - 0.6, s.x + 1.3, 1.0, s.z + 1.5, lvlIdx, `sofa_${idx}`);
    });
  }

  /* ---------------------------------------------------------------- */
  /* LEVEL 2: LIBRARY & MEDIATHEQUE (Silence & Études)               */
  /* ---------------------------------------------------------------- */
  buildLibraryFloor(group, lvlIdx) {
    // 1. Tall Bookshelves filled with books
    this.buildLibraryBookstacks(group, lvlIdx);

    // 2. Study Carrels with individual desk lamps
    this.buildStudyCarrels(group, lvlIdx);

    // 3. Computer Lab & Technical Terminals (Coding & Web Dev)
    this.buildComputerLab(group, lvlIdx);

    // 4. Centerpiece: Campus Architectural Maquette Table
    this.buildCampusModelDisplay(group, lvlIdx);

    // 5. Librarian Desk & Archive (Mme. Alami)
    this.buildLibrarianDesk(group, lvlIdx);
  }

  buildLibraryBookstacks(group, lvlIdx) {
    // Parallel towering bookshelves along North and South walls
    const shelfRows = [
      { z: -7.5, name: 'Rayon Informatique & IA' },
      { z: -4.5, name: 'Rayon Électromécanique & Réseaux' },
      { z: 6.5,  name: 'Rayon Gestion, Comptabilité & Droit' }
    ];

    shelfRows.forEach((row, rIdx) => {
      // 3 double-sided bookshelf units per row
      for (let x = -10; x <= -2; x += 3.6) {
        const shelf = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 2.7, 0.7),
          new THREE.MeshStandardMaterial({
            map: this.bookshelfTex,
            roughness: 0.6
          })
        );
        shelf.position.set(x, 1.35, row.z);
        shelf.castShadow = true;
        shelf.receiveShadow = true;
        group.add(shelf);
        this.addCollider(x - 1.65, 0, row.z - 0.4, x + 1.65, 2.7, row.z + 0.4, lvlIdx, `shelf_${rIdx}_${x}`);

        // Shelf header label
        const labelGeo = new THREE.BoxGeometry(2.0, 0.25, 0.72);
        const lCanvas = document.createElement('canvas');
        lCanvas.width = 512;
        lCanvas.height = 64;
        const lCtx = lCanvas.getContext('2d');
        lCtx.fillStyle = '#264653';
        lCtx.fillRect(0, 0, 512, 64);
        lCtx.fillStyle = '#e9c46a';
        lCtx.font = 'bold 24px sans-serif';
        lCtx.textAlign = 'center';
        lCtx.fillText(row.name, 256, 40);
        const labelMesh = new THREE.Mesh(
          labelGeo,
          new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(lCanvas) })
        );
        labelMesh.position.set(x, 2.8, row.z);
        group.add(labelMesh);
      }
    });

    // Interactable: Book Sorting Puzzle & Research
    this.addInteractable(
      'library_books_research',
      'Rayon Recherche & Ouvrages Techniques',
      new THREE.Vector3(-6.4, 1.2, -6.0),
      2.5,
      'sort_books_game',
      'Consulter les manuels ou ranger les livres éparpillés',
      lvlIdx
    );
  }

  buildStudyCarrels(group, lvlIdx) {
    // Quiet individual study carrels with warm brass desk lamps
    const carrelMat = this.matWoodCedar;
    const carrelCoords = [
      [3, -6], [6, -6], [9, -6],
      [3, 4],  [6, 4],  [9, 4]
    ];

    carrelCoords.forEach(([cx, cz], i) => {
      const carrel = new THREE.Group();
      carrel.position.set(cx, 0, cz);
      group.add(carrel);

      // Desk surface
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.8), carrelMat);
      desk.position.set(0, 0.75, 0);
      carrel.add(desk);

      // Acoustic privacy divider panels on 3 sides
      const panelMat = new THREE.MeshStandardMaterial({ color: 0x457b9d, roughness: 0.8 });
      const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 0.04), panelMat);
      backPanel.position.set(0, 1.05, -0.38);
      carrel.add(backPanel);

      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.65, 0.8), panelMat);
      sideL.position.set(-0.68, 1.05, 0);
      carrel.add(sideL);

      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.65, 0.8), panelMat);
      sideR.position.set(0.68, 1.05, 0);
      carrel.add(sideR);

      // Green banker's lamp
      const lamp = new THREE.Group();
      lamp.position.set(0.35, 0.78, -0.2);
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10), this.matBrassGold);
      lamp.add(lampBase);
      const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8), this.matBrassGold);
      lampStem.position.y = 0.14;
      lamp.add(lampStem);
      const lampShade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 0.16, 8, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x1b4332, emissive: 0xffeeaa, emissiveIntensity: 0.5 })
      );
      lampShade.position.set(0, 0.28, 0.06);
      lampShade.rotation.x = Math.PI / 2;
      lamp.add(lampShade);
      carrel.add(lamp);

      // Open book on desk
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.03, 0.24),
        new THREE.MeshStandardMaterial({ color: 0xfaf0ca })
      );
      book.position.set(-0.15, 0.79, 0.05);
      carrel.add(book);

      this.addCollider(cx - 0.75, 0, cz - 0.45, cx + 0.75, 1.4, cz + 0.45, lvlIdx, `carrel_${i}`);

      this.addInteractable(
        `study_carrel_${i}`,
        `Box d’Étude Silencieux #${i + 1}`,
        new THREE.Vector3(cx, 0.85, cz + 0.6),
        1.8,
        'study_revise',
        'Étudier au calme & Réviser les cours OFPPT',
        lvlIdx
      );
    });
  }

  buildComputerLab(group, lvlIdx) {
    // 4 modern PC stations with glowing IDE screens
    const labGroup = new THREE.Group();
    labGroup.position.set(-6, 0, 0);
    group.add(labGroup);

    // Lab bench
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.75, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.4 })
    );
    bench.position.set(0, 0.375, 0);
    labGroup.add(bench);
    this.addCollider(-8.6, 0, -0.65, -3.4, 1.3, 0.65, lvlIdx, 'comp_bench');

    // 4 Workstation Monitors with code
    for (let i = 0; i < 4; i++) {
      const mx = -1.8 + i * 1.2;
      const screenMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.45, 0.04),
        new THREE.MeshStandardMaterial({
          map: this.screenTex,
          emissive: 0x3a86ff,
          emissiveIntensity: 0.35
        })
      );
      screenMesh.position.set(mx, 1.05, -0.15);
      labGroup.add(screenMesh);

      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), this.matDarkMetal);
      stand.position.set(mx, 0.85, -0.15);
      labGroup.add(stand);

      // Keyboard
      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.16), this.matDarkMetal);
      kb.position.set(mx, 0.76, 0.2);
      labGroup.add(kb);
    }

    this.addInteractable(
      'computer_terminal',
      'Poste Informatique Stagiaire',
      new THREE.Vector3(-6, 0.9, 0.8),
      2.4,
      'terminal_code',
      'Lancer le terminal de développement & Quiz Technique',
      lvlIdx
    );
  }

  buildCampusModelDisplay(group, lvlIdx) {
    // Architectural presentation pedestal with a 3D miniature scale model of the entire OFPPT campus
    const dispGroup = new THREE.Group();
    dispGroup.position.set(1.5, 0, 0);
    group.add(dispGroup);

    // Pedestal table
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.8, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x1f2421, roughness: 0.35 })
    );
    pedestal.position.set(0, 0.4, 0);
    pedestal.castShadow = true;
    dispGroup.add(pedestal);

    // Glass display vitrine cover
    const vitrine = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.9, 2.2),
      this.matGlass
    );
    vitrine.position.set(0, 1.25, 0);
    dispGroup.add(vitrine);

    // Miniature buildings inside vitrine
    const miniBuildingMat = new THREE.MeshStandardMaterial({ color: 0xe0e1dd, roughness: 0.5 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.5), miniBuildingMat);
    b1.position.set(-0.6, 0.95, -0.3);
    dispGroup.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 0.6), miniBuildingMat);
    b2.position.set(0.4, 1.05, 0.2);
    dispGroup.add(b2);
    const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.35, 16), this.matZellij);
    b3.position.set(-0.5, 0.95, 0.4);
    dispGroup.add(b3);

    // Tiny trees
    for (let t = 0; t < 5; t++) {
      const tree = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x2d6a4f })
      );
      tree.position.set(-0.9 + Math.random() * 1.8, 0.88, -0.7 + Math.random() * 1.4);
      dispGroup.add(tree);
    }

    this.addCollider(-0.15, 0, -1.25, 3.15, 1.6, 1.25, lvlIdx, 'maquette_vitrine');

    this.addInteractable(
      'campus_blueprint_display',
      'Maquette Architectural du Campus OFPPT',
      new THREE.Vector3(1.5, 1.0, 1.5),
      2.2,
      'inspect_blueprint',
      'Examiner les plans de masse et l’audit architectural',
      lvlIdx
    );
  }

  buildLibrarianDesk(group, lvlIdx) {
    // Librarian desk at entrance
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.95, 1.1),
      this.matWoodCedar
    );
    desk.position.set(8.5, 0.475, 0);
    group.add(desk);
    this.addCollider(7.2, 0, -0.6, 9.8, 1.4, 0.6, lvlIdx, 'librarian_desk');

    // Desk sign
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.15, 0.1),
      this.matBrassGold
    );
    sign.position.set(8.5, 1.0, 0.4);
    group.add(sign);

    this.addInteractable(
      'librarian_reception',
      'Accueil Médiathèque — Mme Alami',
      new THREE.Vector3(8.5, 1.0, 1.0),
      2.4,
      'talk_librarian',
      'Parler avec la documentaliste (Médiathèque)',
      lvlIdx
    );
  }

  /* ---------------------------------------------------------------- */
  /* Vertical Circulation: Architectural Stairs & Active Lift        */
  /* ---------------------------------------------------------------- */
  buildStaircases() {
    const stairGroup = new THREE.Group();
    stairGroup.name = 'Staircases';
    this.scene.add(stairGroup);

    // Side-by-side U-turn architectural stair flights:
    // Flight 1 (East lane, X: 12.6..13.9): Level 0 (Z = -6.0) -> Level 1 (Z = +1.5)
    this.buildStairFlight(stairGroup, 13.25, 0, -6.0, 1.3, 7.5, 4.2, 0, 1);

    // Flight 2 (West lane, X: 11.1..12.4): Level 1 (Z = +1.5) -> Level 2 (Z = -6.0)
    this.buildStairFlight(stairGroup, 11.75, 4.2, 1.5, 1.3, 7.5, 4.2, 1, 2);
  }

  buildStairFlight(parent, startX, baseY, startZ, width, run, rise, fromLvl, toLvl) {
    const flight = new THREE.Group();
    parent.add(flight);

    const steps = 16;
    const stepRise = rise / steps;
    const stepRun = run / steps;
    const dir = startZ < 0 ? 1 : -1;

    const stepMat = new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.45 });
    const nosingMat = this.matDarkMetal;
    const stringerMat = this.matDarkMetal;

    // Angled side structural steel stringers supporting the flight
    const diagLen = Math.sqrt(run * run + rise * rise);
    const pitchAngle = Math.atan2(rise, run);
    [-width / 2 - 0.03, width / 2 + 0.03].forEach((offset) => {
      const stringer = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.22, diagLen),
        stringerMat
      );
      stringer.position.set(startX + offset, baseY + rise / 2 - 0.08, startZ + dir * (run / 2));
      stringer.rotation.x = dir > 0 ? -pitchAngle : pitchAngle;
      stringer.castShadow = true;
      flight.add(stringer);
    });

    for (let i = 0; i < steps; i++) {
      const sy = baseY + i * stepRise + stepRise / 2;
      const sz = startZ + dir * (i * stepRun + stepRun / 2);

      const step = new THREE.Mesh(new THREE.BoxGeometry(width, stepRise, stepRun + 0.02), stepMat);
      step.position.set(startX, sy, sz);
      step.castShadow = true;
      step.receiveShadow = true;
      flight.add(step);

      // Metal non-slip nosing
      const nosing = new THREE.Mesh(new THREE.BoxGeometry(width, 0.02, 0.04), nosingMat);
      nosing.position.set(startX, sy + stepRise / 2, sz + (dir > 0 ? stepRun / 2 : -stepRun / 2));
      flight.add(nosing);
    }

    // Sloped Glass Balustrades, Posts & Handrails on both sides
    const minZRail = Math.min(startZ, startZ + dir * run);
    const maxZRail = Math.max(startZ, startZ + dir * run);
    [-width / 2, width / 2].forEach((offset) => {
      const handrail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, diagLen, 8),
        this.matDarkMetal
      );
      handrail.position.set(startX + offset, baseY + rise / 2 + 0.92, startZ + dir * (run / 2));
      handrail.rotation.x = Math.PI / 2 + (dir > 0 ? -pitchAngle : pitchAngle);
      flight.add(handrail);

      const railGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.85, diagLen),
        this.matGlass
      );
      railGlass.position.set(startX + offset, baseY + rise / 2 + 0.48, startZ + dir * (run / 2));
      railGlass.rotation.x = dir > 0 ? -pitchAngle : pitchAngle;
      flight.add(railGlass);

      // Vertical posts at bottom, middle, and top
      [0, 0.5, 1].forEach((tPost) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 8), this.matDarkMetal);
        post.position.set(startX + offset, baseY + tPost * rise + 0.47, startZ + dir * tPost * run);
        flight.add(post);
      });

      this.addCollider(
        startX + offset - 0.06,
        baseY,
        minZRail,
        startX + offset + 0.06,
        baseY + rise + 0.95,
        maxZRail,
        -1,
        'stair_rail'
      );
    });

    // Stair Interactables at both ends for optional quick ascent / descent
    this.addInteractable(
      `stairs_${fromLvl}_to_${toLvl}_bottom`,
      `Escalier ${fromLvl} ➔ ${toLvl}`,
      new THREE.Vector3(startX, baseY + 1.2, startZ + dir * 0.8),
      2.2,
      'use_stairs',
      `Monter à l'étage (Niveau ${toLvl})`,
      fromLvl
    );
    this.addInteractable(
      `stairs_${fromLvl}_to_${toLvl}_top`,
      `Escalier ${toLvl} ➔ ${fromLvl}`,
      new THREE.Vector3(startX, baseY + rise + 1.2, startZ + dir * (run - 0.8)),
      2.2,
      'use_stairs',
      `Descendre à l'étage (Niveau ${fromLvl})`,
      toLvl
    );
  }

  buildElevator() {
    // Glass panoramic elevator shaft in West corner (X = -13, Z = 0)
    const shaftGroup = new THREE.Group();
    shaftGroup.name = 'ElevatorShaft';
    this.scene.add(shaftGroup);

    // Steel column frame for all 3 levels
    const totalHeight = 12.5;
    const colGeo = new THREE.BoxGeometry(0.15, totalHeight, 0.15);
    const colMat = this.matDarkMetal;
    [[-13.8, -1.2], [-12.2, -1.2], [-13.8, 1.2], [-12.2, 1.2]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(cx, totalHeight / 2, cz);
      shaftGroup.add(col);
    });

    // Shaft glass enclosing walls
    const shaftGlassN = new THREE.Mesh(new THREE.BoxGeometry(1.6, totalHeight, 0.02), this.matGlass);
    shaftGlassN.position.set(-13, totalHeight / 2, 1.2);
    shaftGroup.add(shaftGlassN);
    const shaftGlassS = new THREE.Mesh(new THREE.BoxGeometry(1.6, totalHeight, 0.02), this.matGlass);
    shaftGlassS.position.set(-13, totalHeight / 2, -1.2);
    shaftGroup.add(shaftGlassS);
    const shaftGlassW = new THREE.Mesh(new THREE.BoxGeometry(0.02, totalHeight, 2.4), this.matGlass);
    shaftGlassW.position.set(-13.8, totalHeight / 2, 0);
    shaftGroup.add(shaftGlassW);

    // Colliders for elevator glass shaft walls (N, S, W) across all levels
    this.addCollider(-13.85, 0, 1.15, -12.15, totalHeight, 1.25, -1, 'elevator_shaft');
    this.addCollider(-13.85, 0, -1.25, -12.15, totalHeight, -1.15, -1, 'elevator_shaft');
    this.addCollider(-13.85, 0, -1.25, -13.75, totalHeight, 1.25, -1, 'elevator_shaft');

    // Moving Elevator Cabin
    this.elevator = new THREE.Group();
    this.elevator.name = 'ElevatorCabin';
    this.elevator.position.set(-13, 0, 0);
    this.scene.add(this.elevator);

    // Cabin floor & ceiling
    const cabFloor = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.1, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.6 })
    );
    cabFloor.position.y = 0.05;
    this.elevator.add(cabFloor);

    const cabCeil = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.1, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xefefef, emissive: 0xffffff, emissiveIntensity: 0.3 })
    );
    cabCeil.position.y = 2.4;
    this.elevator.add(cabCeil);

    // Cabin panoramic glass sides
    const cabGlassW = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.3, 2.1), this.matGlass);
    cabGlassW.position.set(-0.68, 1.2, 0);
    this.elevator.add(cabGlassW);

    // Handrail inside cabin
    const hRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), this.matBrassGold);
    hRail.position.set(-0.62, 0.9, 0);
    hRail.rotation.x = Math.PI / 2;
    this.elevator.add(hRail);

    // Floor Call Buttons Panel inside cabin
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.6, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8 })
    );
    panel.position.set(0.65, 1.2, 0.4);
    this.elevator.add(panel);

    // Elevator doors on each level
    LEVEL_CONFIGS.forEach((cfg, idx) => {
      this.addInteractable(
        `elevator_call_lvl_${idx}`,
        `Ascenseur PMR (Niveau ${idx})`,
        new THREE.Vector3(-12.0, cfg.baseY + 1.2, 0),
        2.5,
        'call_elevator',
        `Appeler l'ascenseur PMR (Niveau ${idx})`,
        idx
      );
    });

    // Also interactable inside elevator to choose destination floor!
    this.addInteractable(
      'elevator_inside_panel',
      'Tableau de Commande Ascenseur',
      new THREE.Vector3(-13.0, 1.2, 0.0),
      1.8,
      'elevator_select_floor',
      'Choisir l’étage de destination [0, 1 ou 2]',
      -1 // accessible on any floor
    );
  }

  buildRoofTerrace() {
    // Rooftop Terrace with solar panels, green roof planters & panoramic view
    const roofY = 12.2;
    const roofGroup = new THREE.Group();
    roofGroup.name = 'RooftopTerrace';
    roofGroup.position.y = roofY;
    this.scene.add(roofGroup);

    // Solar panels on roof (Eco-training vocational center OFPPT)
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x0a192f,
      metalness: 0.9,
      roughness: 0.1
    });
    for (let x = -10; x <= 6; x += 4) {
      const solar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 2.0), panelMat);
      solar.position.set(x, 0.6, -4);
      solar.rotation.x = 0.35; // angled towards Moroccan sun
      solar.castShadow = true;
      roofGroup.add(solar);
    }
  }

  /* ---------------------------------------------------------------- */
  /* Colliders & Interactions Registry                                */
  /* ---------------------------------------------------------------- */
  addCollider(minX, minY, minZ, maxX, maxY, maxZ, level, type = 'solid') {
    this.colliders.push({
      box: new THREE.Box3(
        new THREE.Vector3(minX, minY, minZ),
        new THREE.Vector3(maxX, maxY, maxZ)
      ),
      level,
      type
    });
  }

  addInteractable(id, name, position, radius, action, prompt, level) {
    this.interactables.push({
      id,
      name,
      position,
      radius,
      action,
      prompt,
      level
    });
  }

  toggleExplodedView(explode) {
    this.exploded = explode;
    this.levelGroups.forEach((group, idx) => {
      const defaultY = group.userData.defaultY;
      const targetY = explode ? defaultY + idx * this.explodeOffset : defaultY;
      // Smooth animation or snap
      group.position.y = targetY;
    });
  }
}

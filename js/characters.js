// characters.js - OFPPT Trainees & NPC System (Iconic White Blouses)
import * as THREE from 'three';

export class CharacterFactory {
  static createTrainee(options = {}) {
    const {
      name = 'Stagiaire OFPPT',
      role = 'Trainee',
      level = 0,
      hairColor = 0x1f1f1f,
      pantsColor = 0x2b2d42,
      skinTone = 0xd4a373,
      isChef = false,
      isLibrarian = false,
      hasHijab = false,
      dialogue = []
    } = options;

    const group = new THREE.Group();
    group.name = `NPC_${name}`;
    group.userData = {
      name,
      role,
      level,
      dialogue,
      initialY: 0,
      walkAnimTime: Math.random() * 10
    };

    // Materials
    const blouseMat = new THREE.MeshStandardMaterial({
      color: 0xfafafa,
      roughness: 0.7,
      metalness: 0.05
    });

    const badgeMat = new THREE.MeshStandardMaterial({
      color: 0x1d3557,
      emissive: 0x2a9d8f,
      emissiveIntensity: 0.3
    });

    const skinMat = new THREE.MeshStandardMaterial({
      color: skinTone,
      roughness: 0.8
    });

    const pantsMat = new THREE.MeshStandardMaterial({
      color: pantsColor,
      roughness: 0.85
    });

    const shoesMat = new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 0.6
    });

    // 1. Torso / White Blouse
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.26), blouseMat);
    torso.position.y = 1.05;
    torso.castShadow = true;
    group.add(torso);

    // Blouse collar
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.28), blouseMat);
    collar.position.y = 1.4;
    group.add(collar);

    // OFPPT Badge on chest pocket
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.02), badgeMat);
    badge.position.set(-0.12, 1.22, 0.14);
    group.add(badge);

    // 2. Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
    head.position.y = 1.62;
    head.castShadow = true;
    group.add(head);

    // Hair or Chef Hat or Hijab
    if (isChef) {
      // Tall white toque (Chef hat)
      const hatBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.14, 16),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      hatBase.position.y = 1.76;
      group.add(hatBase);

      const hatTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.18, 0.32, 16),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
      );
      hatTop.position.y = 1.95;
      group.add(hatTop);
    } else if (hasHijab) {
      const hijab = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0x264653, roughness: 0.8 })
      );
      hijab.position.set(0, 1.63, -0.02);
      group.add(hijab);
    } else {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.175, 10, 10),
        new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.9 })
      );
      hair.position.set(0, 1.66, -0.03);
      group.add(hair);
    }

    // 3. Legs
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.72, 0.18), pantsMat);
    leftLeg.position.set(-0.11, 0.45, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.72, 0.18), pantsMat);
    rightLeg.position.set(0.11, 0.45, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    // Shoes
    const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.24), shoesMat);
    leftShoe.position.set(-0.11, 0.05, 0.03);
    group.add(leftShoe);

    const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.24), shoesMat);
    rightShoe.position.set(0.11, 0.05, 0.03);
    group.add(rightShoe);

    // 4. Arms
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.27, 1.35, 0);
    const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.55, 0.14), blouseMat);
    leftSleeve.position.y = -0.27;
    leftArm.add(leftSleeve);
    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
    leftHand.position.y = -0.58;
    leftArm.add(leftHand);
    group.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.27, 1.35, 0);
    const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.55, 0.14), blouseMat);
    rightSleeve.position.y = -0.27;
    rightArm.add(rightSleeve);
    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
    rightHand.position.y = -0.58;
    rightArm.add(rightHand);
    group.add(rightArm);

    group.userData.leftArm = leftArm;
    group.userData.rightArm = rightArm;
    group.userData.leftLeg = leftLeg;
    group.userData.rightLeg = rightLeg;
    group.userData.torso = torso;

    // Name tag floating billboard
    const nameCanvas = document.createElement('canvas');
    nameCanvas.width = 256;
    nameCanvas.height = 64;
    const nCtx = nameCanvas.getContext('2d');
    nCtx.fillStyle = 'rgba(26, 38, 57, 0.85)';
    nCtx.roundRect(4, 4, 248, 56, 12);
    nCtx.fill();
    nCtx.strokeStyle = '#2a9d8f';
    nCtx.lineWidth = 3;
    nCtx.stroke();
    nCtx.fillStyle = '#ffffff';
    nCtx.font = 'bold 22px system-ui, sans-serif';
    nCtx.textAlign = 'center';
    nCtx.fillText(name, 128, 32);
    nCtx.font = '14px system-ui, sans-serif';
    nCtx.fillStyle = '#e9c46a';
    nCtx.fillText(role, 128, 50);

    const nameTex = new THREE.CanvasTexture(nameCanvas);
    const namePlate = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: nameTex, transparent: true })
    );
    namePlate.position.set(0, 2.15, 0);
    namePlate.scale.set(1.2, 0.3, 1.0);
    group.add(namePlate);

    return group;
  }
}

export class NPCManager {
  constructor(scene, building) {
    this.scene = scene;
    this.building = building;
    this.npcs = [];
    this.playerAvatar = null;
    this.initNPCs();
    this.initPlayerAvatar();
  }

  initNPCs() {
    const list = [
      // Level 0: Dining Level
      {
        name: 'Amin',
        role: 'Stagiaire Dév. Digital',
        level: 0,
        x: -4, z: -2, rotY: 0.5,
        hairColor: 0x2c1d11,
        dialogue: [
          "Salam ! Bienvenue dans la cantine OFPPT !",
          "Prends un plateau au comptoir à gauche, choisis un tajine bien chaud, et valide ton repas avec ton badge à la caisse.",
          "C'est un régal, et l'ambiance entre stagiaires est au top !"
        ]
      },
      {
        name: 'Chef Rachid',
        role: 'Chef Cuisinier OFPPT',
        level: 0,
        x: -6.5, z: -6.8, rotY: 0,
        isChef: true,
        dialogue: [
          "Bienvenue mon ami ! Aujourd'hui nous avons un délicieux Tajine de poulet au citron confit et le grand couscous !",
          "Tout est frais et préparé pour vous donner l'énergie d'étudier toute la journée !"
        ]
      },
      {
        name: 'Karim',
        role: 'Stagiaire Réseaux',
        level: 0,
        x: 0, z: 2.2, rotY: Math.PI,
        dialogue: [
          "La terrasse extérieure avec la fontaine zellij est magnifique !",
          "Après manger, je monte au premier étage pour le rituel du thé."
        ]
      },

      // Level 1: Coffee & Chill Level
      {
        name: 'Youssef',
        role: 'Barista & Maître Théier',
        level: 1,
        x: -6.5, z: 5.6, rotY: Math.PI,
        dialogue: [
          "Marhaban ! Un bon thé à la menthe fraîche ou un espresso bien serré ?",
          "Viens tester le minijeu du versage traditionnel du thé : lève le berrad bien haut sans renverser !"
        ]
      },
      {
        name: 'Salma',
        role: 'Stagiaire Gestion',
        level: 1,
        x: -5.5, z: -3, rotY: -Math.PI / 2,
        hasHijab: true,
        dialogue: [
          "Tu veux faire une partie de Baby-Foot ?",
          "On fait un tournoi inter-classes entre les développeurs et les gestionnaires !"
        ]
      },
      {
        name: 'Tariq',
        role: 'Stagiaire Électromécanique',
        level: 1,
        x: 6.5, z: 3.5, rotY: 0.8,
        dialogue: [
          "Ce salon marocain est le meilleur endroit pour décompresser entre deux ateliers pratiques."
        ]
      },

      // Level 2: Library Level
      {
        name: 'Mme Alami',
        role: 'Documentaliste en Chef',
        level: 2,
        x: 8.5, z: -0.8, rotY: 0,
        dialogue: [
          "Chut... Bienvenue à la médiathèque. Ici, le silence est absolu pour garantir la concentration.",
          "Plusieurs stagiaires ont laissé des manuels éparpillés. Peux-tu m'aider à les classer par spécialité ?"
        ]
      },
      {
        name: 'Mehdi',
        role: 'Stagiaire IA & Big Data',
        level: 2,
        x: -6, z: 0.6, rotY: Math.PI,
        dialogue: [
          "Je code le modèle de simulation énergétique de notre maquette en Three.js !",
          "Le terminal informatique est accessible si tu veux tester tes connaissances dans le quiz technique."
        ]
      },
      {
        name: 'Architecte Karim',
        role: 'Concepteur de la Maquette',
        level: 2,
        x: 1.5, z: -1.8, rotY: 0,
        dialogue: [
          "Bonjour ! Je suis l'architecte du projet. Cette maquette respecte scrupuleusement l'échelle 1:1 en immersion et 1:50 sur la table d'exposition.",
          "Observe bien : le 2ème niveau est totalement isolé acoustiquement des étages inférieurs pour préserver le calme absolu."
        ]
      }
    ];

    list.forEach((item) => {
      const npc = CharacterFactory.createTrainee(item);
      const lvlGroup = this.building.levelGroups[item.level];
      if (lvlGroup) {
        npc.position.set(item.x, 0, item.z);
        npc.rotation.y = item.rotY || 0;
        lvlGroup.add(npc);
        this.npcs.push(npc);

        // Add interaction hotspot
        this.building.addInteractable(
          `talk_${item.name.toLowerCase()}`,
          `Parler avec ${item.name}`,
          new THREE.Vector3(item.x, this.building.levelGroups[item.level].position.y + 1.2, item.z),
          2.2,
          'talk_npc',
          `Discuter avec ${item.name} (${item.role})`,
          item.level
        );
      }
    });
  }

  initPlayerAvatar() {
    this.playerAvatar = CharacterFactory.createTrainee({
      name: 'Vous (Stagiaire)',
      role: 'Explorateur',
      hairColor: 0x111111,
      pantsColor: 0x1d3557
    });
    this.playerAvatar.name = 'PlayerAvatar';
    this.scene.add(this.playerAvatar);
    this.playerAvatar.visible = false; // Hidden in 1st person, shown in 3rd person
  }

  update(dt, playerPos, playerYaw, isMoving, isThirdPerson) {
    // Update player avatar position & rotation
    if (this.playerAvatar) {
      this.playerAvatar.visible = isThirdPerson;
      if (isThirdPerson) {
        this.playerAvatar.position.set(playerPos.x, playerPos.y - 1.6, playerPos.z);
        this.playerAvatar.rotation.y = Math.atan2(-Math.sin(playerYaw), -Math.cos(playerYaw));

        if (isMoving) {
          const t = performance.now() * 0.008;
          this.playerAvatar.userData.leftArm.rotation.x = Math.sin(t) * 0.5;
          this.playerAvatar.userData.rightArm.rotation.x = -Math.sin(t) * 0.5;
          this.playerAvatar.userData.leftLeg.rotation.x = -Math.sin(t) * 0.5;
          this.playerAvatar.userData.rightLeg.rotation.x = Math.sin(t) * 0.5;
        } else {
          this.playerAvatar.userData.leftArm.rotation.x = 0;
          this.playerAvatar.userData.rightArm.rotation.x = 0;
          this.playerAvatar.userData.leftLeg.rotation.x = 0;
          this.playerAvatar.userData.rightLeg.rotation.x = 0;
        }
      }
    }

    // Subtle breathing / idle motion for NPCs
    const now = performance.now() * 0.002;
    this.npcs.forEach((npc) => {
      if (npc.userData.torso) {
        npc.userData.torso.scale.y = 1.0 + Math.sin(now + npc.userData.walkAnimTime) * 0.02;
      }
    });
  }
}

// gameplay.js - Quests, Minigames, Interactive Dialogues & Hidden Collectibles
import * as THREE from 'three';
import { sound } from './audio.js';

export class GameplayManager {
  constructor(scene, building, npcManager) {
    this.scene = scene;
    this.building = building;
    this.npcManager = npcManager;

    // Quest state
    this.quests = [
      {
        id: 'lunch',
        title: '1. Le Déjeuner à la Cantine',
        desc: 'Prendre un plateau au comptoir du Niveau 0, choisir un Tajine et biper ton badge à la caisse.',
        completed: false,
        subtasks: { tray: false, paid: false, eaten: false }
      },
      {
        id: 'tea',
        title: '2. Le Rituel du Thé à la Menthe',
        desc: 'Monter au Niveau 1 et réussir le minijeu du versage traditionnel du thé avec Youssef le barista.',
        completed: false
      },
      {
        id: 'babyfoot',
        title: '3. La Pause Détente au Baby-Foot',
        desc: 'Faire une partie de Baby-Foot avec Salma dans l’espace détente du Niveau 1.',
        completed: false
      },
      {
        id: 'library',
        title: '4. La Mission Médiathèque',
        desc: 'Monter au Niveau 2 (Silence absolu) et aider Mme Alami à classer les manuels techniques.',
        completed: false
      },
      {
        id: 'audit',
        title: '5. L’Audit de l’Architecte',
        desc: 'Examiner la maquette centrale au Niveau 2 et valider l’isolation acoustique et la capacité.',
        completed: false
      }
    ];

    this.currentQuestIndex = 0;
    this.tokensCollected = 0;
    this.totalTokens = 6;
    this.tokens = [];

    // UI overlays
    this.modalEl = document.getElementById('game-modal');
    this.dialogueEl = document.getElementById('dialogue-modal');
    this.hudQuestTitle = document.getElementById('quest-title');
    this.hudQuestDesc = document.getElementById('quest-desc');
    this.hudQuestCheck = document.getElementById('quest-checkbox');
    this.hudTokens = document.getElementById('tokens-count');

    this.initTokens();
    this.updateQuestHUD();
  }

  /* ---------------------------------------------------------------- */
  /* Hidden Golden Tokens Collectibles                                */
  /* ---------------------------------------------------------------- */
  initTokens() {
    const tokenSpawns = [
      { x: 0, y: 0.6, z: 14, lvl: 0, hint: 'Près de la fontaine zellij dans la cour' },
      { x: 7, y: 1.1, z: -8.8, lvl: 0, hint: 'Au dépose-plateaux de la cantine' },
      { x: 7, y: 4.8, z: 4.5, lvl: 1, hint: 'Sur la table de cuivre du salon marocain' },
      { x: -7, y: 5.1, z: -2.3, lvl: 1, hint: 'Derrière le baby-foot de détente' },
      { x: 6, y: 9.3, z: 4, lvl: 2, hint: 'Dans un box d’étude individuel au calme' },
      { x: 0, y: 0.3, z: 13.5, lvl: 0, hint: 'Sur la grande règle architecturale de la table' }
    ];

    const tokenGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16);
    const tokenMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x996515,
      emissiveIntensity: 0.4
    });

    tokenSpawns.forEach((ts, idx) => {
      const mesh = new THREE.Mesh(tokenGeo, tokenMat);
      mesh.position.set(ts.x, ts.y, ts.z);
      mesh.rotation.x = Math.PI / 2;
      mesh.userData = { id: idx, collected: false, hint: ts.hint };
      this.scene.add(mesh);
      this.tokens.push(mesh);
    });
  }

  updateTokens(dt, playerPos) {
    const t = performance.now() * 0.003;
    this.tokens.forEach((token) => {
      if (token.userData.collected) return;
      token.rotation.z += dt * 2.5;
      token.position.y += Math.sin(t + token.userData.id) * 0.001;

      // Pickup check
      const d = playerPos.distanceTo(token.position);
      if (d < 1.4) {
        this.collectToken(token);
      }
    });
  }

  collectToken(token) {
    token.userData.collected = true;
    token.visible = false;
    this.tokensCollected++;
    sound.playTokenPickup();

    if (this.hudTokens) {
      this.hudTokens.textContent = `${this.tokensCollected}/${this.totalTokens}`;
    }

    this.showToast(`✨ Écusson Doré OFPPT trouvé ! (${this.tokensCollected}/${this.totalTokens})`);

    if (this.tokensCollected === this.totalTokens) {
      sound.playSuccess();
      this.showToast('🏆 Félicitations ! Vous avez trouvé tous les 6 Écussons Dorés secrets !');
    }
  }

  /* ---------------------------------------------------------------- */
  /* Interaction Router                                               */
  /* ---------------------------------------------------------------- */
  handleInteraction(target) {
    sound.playUI('click');
    const act = target.action;

    switch (act) {
      case 'talk_npc':
        this.triggerNPCDialogue(target);
        break;
      case 'order_meal':
        this.openMealSelectionModal();
        break;
      case 'pay_cashier':
        this.handleCashierPayment();
        break;
      case 'sit_eat':
        this.handleSitEat();
        break;
      case 'return_tray':
        this.handleReturnTray();
        break;
      case 'read_menu':
        this.openMenuModal();
        break;
      case 'drink_water':
        sound.playPourTea(0.6);
        this.showToast('💧 Gourde remplie d’eau fraîche de source !');
        break;
      case 'pour_tea_game':
        this.openTeaPouringGame();
        break;
      case 'play_babyfoot':
        this.openBabyfootGame();
        break;
      case 'relax_salon':
        sound.playSuccess();
        this.showToast('🛋️ Moment de détente marocain... Énergie rechargée à 100% !');
        break;
      case 'sort_books_game':
        this.openBookSortingGame();
        break;
      case 'study_revise':
        sound.playBookShuffle();
        this.showToast('📖 Révision des modules OFPPT : Savoir-faire technique consolidé !');
        break;
      case 'terminal_code':
        this.openCodeTerminalQuiz();
        break;
      case 'inspect_blueprint':
        this.openBlueprintModal();
        break;
      case 'talk_librarian':
        this.openBookSortingGame();
        break;
      case 'inspect_door':
        this.showToast('☀️ Vous êtes sur la terrasse extérieure ensoleillée.');
        break;
      default:
        this.showToast(`Action : ${target.name}`);
        break;
    }
  }

  /* ---------------------------------------------------------------- */
  /* Dialogue System                                                  */
  /* ---------------------------------------------------------------- */
  triggerNPCDialogue(target) {
    const npcMesh = this.npcManager.npcs.find((n) => target.id.includes(n.userData.name.toLowerCase()));
    if (!npcMesh) return;
    const { name, role, dialogue } = npcMesh.userData;

    const modal = document.getElementById('dialogue-modal');
    if (!modal) return;

    const nameEl = document.getElementById('npc-dialogue-name');
    const roleEl = document.getElementById('npc-dialogue-role');
    const textEl = document.getElementById('npc-dialogue-text');
    const btnNext = document.getElementById('npc-dialogue-next');

    nameEl.textContent = name;
    roleEl.textContent = role;

    let lineIdx = 0;
    textEl.textContent = dialogue[lineIdx] || "...";
    modal.style.display = 'flex';
    const resumeBanner = document.getElementById('resume-banner');
    if (resumeBanner) resumeBanner.style.display = 'none';

    btnNext.onclick = () => {
      sound.playUI('click');
      lineIdx++;
      if (lineIdx < dialogue.length) {
        textEl.textContent = dialogue[lineIdx];
      } else {
        modal.style.display = 'none';
        const isLocked = document.pointerLockElement !== null;
        if (!isLocked && resumeBanner) {
          resumeBanner.style.display = 'flex';
        }
        // Auto trigger quest check if applicable
        if (name === 'Amin' && !this.quests[0].completed) {
          this.showToast('💡 Astuce d’Amin : Va chercher ton plateau au comptoir à gauche !');
        }
      }
    };
  }

  /* ---------------------------------------------------------------- */
  /* Quest 1 Flow: Food, Cashier, Eating                              */
  /* ---------------------------------------------------------------- */
  openMealSelectionModal() {
    this.openModal(
      '🍽️ Comptoir de Restauration OFPPT',
      `
      <div style="text-align:left; margin-bottom: 1rem;">
        <p style="margin-bottom:0.8rem; font-size:1.05rem;">Choisissez votre formule repas équilibrée :</p>
        <div style="display:flex; flex-direction:column; gap:0.6rem;">
          <label style="display:flex; align-items:center; gap:0.8rem; background:rgba(255,255,255,0.08); padding:0.8rem; border-radius:6px; cursor:pointer;">
            <input type="radio" name="meal" value="tajine" checked style="accent-color:#e76f51;">
            <div>
              <strong>🥘 Tajine de Poulet au Citron Confit & Olives</strong>
              <div style="font-size:0.85rem; opacity:0.8;">Avec pain rond marocain, salade verte & orange à la cannelle</div>
            </div>
          </label>
          <label style="display:flex; align-items:center; gap:0.8rem; background:rgba(255,255,255,0.08); padding:0.8rem; border-radius:6px; cursor:pointer;">
            <input type="radio" name="meal" value="couscous" style="accent-color:#e76f51;">
            <div>
              <strong>🍲 Couscous Marocain Royal aux 7 Légumes</strong>
              <div style="font-size:0.85rem; opacity:0.8;">Semoule fine, pois chiches, bouillon savoureux & verre de lben</div>
            </div>
          </label>
          <label style="display:flex; align-items:center; gap:0.8rem; background:rgba(255,255,255,0.08); padding:0.8rem; border-radius:6px; cursor:pointer;">
            <input type="radio" name="meal" value="bocadillo" style="accent-color:#e76f51;">
            <div>
              <strong>🥪 Bocadillo Chaud Marocain & Frites Fraîches</strong>
              <div style="font-size:0.85rem; opacity:0.8;">Viande hachée épicée, sauce maison, salade & pomme fraîche</div>
            </div>
          </label>
        </div>
      </div>
      <button id="btn-take-tray" class="game-btn primary-btn">Prendre mon plateau repas</button>
      `
    );

    document.getElementById('btn-take-tray').onclick = () => {
      sound.playSuccess();
      this.closeModal();
      this.quests[0].subtasks.tray = true;
      this.showToast('✅ Plateau repas servi ! Direction la caisse pour biper votre badge.');
    };
  }

  handleCashierPayment() {
    if (!this.quests[0].subtasks.tray) {
      this.showToast('⚠️ Prenez d’abord un plateau au comptoir avant de passer en caisse !');
      return;
    }
    sound.playCashierRegister();
    this.quests[0].subtasks.paid = true;
    this.showToast('💳 BEEP ! Badge OFPPT validé. Repas subventionné débité. Bon appétit !');
  }

  handleSitEat() {
    if (!this.quests[0].subtasks.paid) {
      this.showToast('⚠️ Vous devez d’abord prendre votre plateau et biper votre badge en caisse.');
      return;
    }
    sound.playSuccess();
    this.quests[0].subtasks.eaten = true;
    this.showToast('😋 Repas savouré avec vos camarades ! N’oubliez pas de déposer votre plateau au dépose-plateaux.');
  }

  handleReturnTray() {
    if (!this.quests[0].subtasks.eaten) {
      this.showToast('⚠️ Déposez votre plateau seulement après avoir déjeuné !');
      return;
    }
    sound.playSuccess();
    this.completeQuest(0);
    this.showToast('🌟 Chapitre 1 Terminé ! Montez au Niveau 1 (Escalier ou Ascenseur PMR) pour la pause thé.');
  }

  openMenuModal() {
    this.openModal(
      '📋 Menu de la Cantine OFPPT',
      `
      <div style="text-align:left; font-size:0.95rem; line-height:1.6;">
        <h4 style="color:#e9c46a; margin-top:0.4rem;">Plats du Jour :</h4>
        • Tajine de Poulet au Citron confit (18 DH)<br>
        • Couscous Royal aux Légumes Frais (20 DH)<br>
        • Sandwich Bocadillo Chaud & Frites (14 DH)<br>
        <h4 style="color:#2a9d8f; margin-top:0.8rem;">Entrées & Desserts :</h4>
        • Salade Marocaine fraîche Tomates/Poivrons (6 DH)<br>
        • Thé à la Menthe Fraîche de Meknès (4 DH)<br>
        • Jus d'Orange Pressé de Berkane (6 DH)<br>
        <p style="margin-top:1rem; opacity:0.8; font-style:italic;">Formule complète stagiaire subventionnée par l'OFPPT.</p>
      </div>
      <button class="game-btn" onclick="document.getElementById('game-modal').style.display='none'">Fermer</button>
      `
    );
  }

  /* ---------------------------------------------------------------- */
  /* Minigame 1: Moroccan Mint Tea Pouring (Le Rituel du Berrad)      */
  /* ---------------------------------------------------------------- */
  openTeaPouringGame() {
    this.openModal(
      '☕ Rituel du Thé à la Menthe Marocain',
      `
      <div style="text-align:center;">
        <p style="font-size:0.95rem; margin-bottom:1rem;">
          Pour réussir un bon thé marocain, il faut verser le thé d’une grande hauteur depuis le <em>Berrad</em> pour créer la fameuse mousse protectrice (« <em>Rezza</em> ») sans déborder !
        </p>
        <div style="position:relative; width:100%; height:180px; background:#1a2530; border-radius:8px; overflow:hidden; border:2px solid #2a9d8f; margin-bottom:1rem;">
          <div id="tea-stream" style="position:absolute; left:50%; top:20px; width:6px; height:100px; background:#e9c46a; transform:translateX(-50%); display:none;"></div>
          <div id="berrad-icon" style="position:absolute; left:50%; top:15px; transform:translateX(-50%); font-size:2.4rem;">🫖</div>
          <div id="glass-target" style="position:absolute; left:50%; bottom:15px; transform:translateX(-50%); font-size:2.2rem;">🥛</div>
          <div id="tea-level" style="position:absolute; left:50%; bottom:20px; width:34px; height:0px; background:#e76f51; transform:translateX(-50%); border-radius:0 0 6px 6px;"></div>
        </div>
        <div style="font-size:1.1rem; font-weight:bold; color:#e9c46a; margin-bottom:0.8rem;" id="tea-score-text">
          Hauteur du Berrad : 10 cm | Mousse : 0%
        </div>
        <button id="btn-pour-tea" class="game-btn primary-btn" style="padding:0.9rem 2rem;">Maintenir pour Verser & Monter 🫖</button>
      </div>
      `
    );

    const btn = document.getElementById('btn-pour-tea');
    const stream = document.getElementById('tea-stream');
    const berrad = document.getElementById('berrad-icon');
    const teaLvl = document.getElementById('tea-level');
    const scoreText = document.getElementById('tea-score-text');

    let height = 10;
    let froth = 0;
    let interval = null;

    const startPour = () => {
      stream.style.display = 'block';
      sound.playPourTea(2.0);
      interval = setInterval(() => {
        height = Math.min(height + 1.8, 65);
        froth = Math.min(froth + 2.5, 100);
        berrad.style.top = `${Math.max(15, 60 - height * 0.7)}px`;
        teaLvl.style.height = `${froth * 0.35}px`;
        scoreText.innerHTML = `Hauteur du Berrad : <strong>${Math.floor(height)} cm</strong> | Mousse (Rezza) : <strong>${Math.floor(froth)}%</strong>`;

        if (froth >= 100) {
          stopPour();
          sound.playSuccess();
          scoreText.innerHTML = `🌟 <strong>Thé Parfait ! Une magnifique couronne de mousse digne des grands maîtres théiers !</strong>`;
          btn.textContent = 'Terminer & Savourer le thé';
          btn.onclick = () => {
            this.closeModal();
            this.completeQuest(1);
            this.showToast('🎉 Chapitre 2 Validé ! Rendez-vous au Baby-Foot pour défier Salma.');
          };
        }
      }, 50);
    };

    const stopPour = () => {
      stream.style.display = 'none';
      if (interval) clearInterval(interval);
    };

    btn.onmousedown = startPour;
    btn.onmouseup = stopPour;
    btn.ontouchstart = startPour;
    btn.ontouchend = stopPour;
  }

  /* ---------------------------------------------------------------- */
  /* Minigame 2: Babyfoot (Foosball) Match                            */
  /* ---------------------------------------------------------------- */
  openBabyfootGame() {
    this.openModal(
      '⚽ Tournoi de Baby-Foot OFPPT',
      `
      <div style="text-align:center;">
        <p style="font-size:0.95rem; margin-bottom:0.8rem;">
          Match amical : <strong>Stagiaires Dév (Bleu)</strong> vs <strong>Stagiaires Gestion (Rouge)</strong>.
          Premier à 3 buts gagne !
        </p>
        <div style="font-size:1.6rem; font-weight:bold; margin-bottom:0.8rem; color:#e9c46a;" id="bf-score">
          BLEU : 0  —  0 : ROUGE
        </div>
        <div style="width:100%; height:160px; background:#2e7d32; border:4px solid #ffffff; border-radius:8px; position:relative; overflow:hidden; margin-bottom:1rem;">
          <div style="position:absolute; left:50%; top:0; bottom:0; width:3px; background:#ffffff;"></div>
          <div style="position:absolute; left:50%; top:50%; width:50px; height:50px; border:3px solid #ffffff; border-radius:50%; transform:translate(-50%,-50%);"></div>
          <div id="bf-ball" style="position:absolute; left:50%; top:50%; width:16px; height:16px; background:#ffffff; border-radius:50%; transform:translate(-50%,-50%); box-shadow:0 0 4px #000;"></div>
        </div>
        <button id="btn-bf-shoot" class="game-btn primary-btn" style="padding:0.8rem 1.8rem;">TIRER ! ⚡</button>
      </div>
      `
    );

    let scoreBlue = 0;
    let scoreRed = 0;
    const scoreEl = document.getElementById('bf-score');
    const ballEl = document.getElementById('bf-ball');
    const shootBtn = document.getElementById('btn-bf-shoot');

    shootBtn.onclick = () => {
      sound.playBabyfootHit();
      // Animation of ball shot
      const goalBlue = Math.random() > 0.35;
      ballEl.style.transition = 'all 0.3s cubic-bezier(0.25, 1, 0.5, 1)';
      ballEl.style.left = goalBlue ? '92%' : '8%';

      setTimeout(() => {
        if (goalBlue) {
          scoreBlue++;
          sound.playSuccess();
          this.showToast('⚽ BUUUUT pour les Bleus ! Superbe lucarne !');
        } else {
          scoreRed++;
          this.showToast('🧤 Bel arrêt et contre-attaque des Rouges !');
        }
        scoreEl.textContent = `BLEU : ${scoreBlue}  —  ${scoreRed} : ROUGE`;

        ballEl.style.transition = 'none';
        ballEl.style.left = '50%';

        if (scoreBlue >= 3) {
          sound.playSuccess();
          scoreEl.innerHTML = '🏆 <strong>VICTOIRE DES BLEUS 3 - ' + scoreRed + ' !</strong>';
          shootBtn.textContent = 'Célébrer la Victoire';
          shootBtn.onclick = () => {
            this.closeModal();
            this.completeQuest(2);
            this.showToast('🎉 Chapitre 3 Validé ! Montez au Niveau 2 (Médiathèque silencieuse) pour aider Mme Alami.');
          };
        } else if (scoreRed >= 3) {
          scoreEl.innerHTML = 'Match serré ! Rejouer une manche.';
          scoreBlue = 0;
          scoreRed = 0;
        }
      }, 350);
    };
  }

  /* ---------------------------------------------------------------- */
  /* Minigame 3: Book Sorting Puzzle (Médiathèque)                    */
  /* ---------------------------------------------------------------- */
  openBookSortingGame() {
    this.openModal(
      '📚 Classement des Manuels Techniques',
      `
      <div style="text-align:left;">
        <p style="font-size:0.95rem; margin-bottom:1rem;">
          Mme Alami a besoin d’aide : classez chaque ouvrage technique dans son rayon spécialisé :
        </p>
        <div id="books-list" style="display:flex; flex-direction:column; gap:0.6rem; margin-bottom:1rem;">
          <div class="book-card" data-cat="info" style="background:rgba(42,157,143,0.15); border:1px solid #2a9d8f; padding:0.6rem 0.9rem; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
            <span>💻 Développement Web & Python 3D</span>
            <select class="shelf-select" style="background:#264653; color:#fff; border:none; padding:0.4rem; border-radius:4px;">
              <option value="">Choisir Rayon...</option>
              <option value="info">Informatique & IA</option>
              <option value="elec">Électromécanique</option>
              <option value="gest">Gestion & Droit</option>
            </select>
          </div>
          <div class="book-card" data-cat="elec" style="background:rgba(231,111,81,0.15); border:1px solid #e76f51; padding:0.6rem 0.9rem; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
            <span>⚡ Maintenance des Systèmes Automatisés</span>
            <select class="shelf-select" style="background:#264653; color:#fff; border:none; padding:0.4rem; border-radius:4px;">
              <option value="">Choisir Rayon...</option>
              <option value="info">Informatique & IA</option>
              <option value="elec">Électromécanique</option>
              <option value="gest">Gestion & Droit</option>
            </select>
          </div>
          <div class="book-card" data-cat="gest" style="background:rgba(233,196,106,0.15); border:1px solid #e9c46a; padding:0.6rem 0.9rem; border-radius:6px; display:flex; justify-content:space-between; align-items:center;">
            <span>📊 Comptabilité Analytique & Entrepreneuriat</span>
            <select class="shelf-select" style="background:#264653; color:#fff; border:none; padding:0.4rem; border-radius:4px;">
              <option value="">Choisir Rayon...</option>
              <option value="info">Informatique & IA</option>
              <option value="elec">Électromécanique</option>
              <option value="gest">Gestion & Droit</option>
            </select>
          </div>
        </div>
        <button id="btn-validate-books" class="game-btn primary-btn">Valider le Rangement</button>
      </div>
      `
    );

    document.getElementById('btn-validate-books').onclick = () => {
      const selects = document.querySelectorAll('.shelf-select');
      let allCorrect = true;
      selects.forEach((sel) => {
        const parent = sel.closest('.book-card');
        if (sel.value !== parent.dataset.cat) {
          allCorrect = false;
        }
      });

      if (allCorrect) {
        sound.playSuccess();
        this.closeModal();
        this.completeQuest(3);
        this.showToast('📖 Bravo ! Tous les manuels sont parfaitement rangés dans leurs rayons respectifs !');
      } else {
        sound.playUI('hover');
        this.showToast('⚠️ Certaines correspondances sont incorrectes. Vérifiez les spécialités.');
      }
    };
  }

  /* ---------------------------------------------------------------- */
  /* Minigame 4: Code Terminal Quiz                                   */
  /* ---------------------------------------------------------------- */
  openCodeTerminalQuiz() {
    this.openModal(
      '💻 Terminal de Développement Stagiaire OFPPT',
      `
      <div style="text-align:left; font-family:monospace;">
        <p style="color:#2a9d8f; margin-bottom:0.8rem;">$ ofppt-quiz --run-evaluation</p>
        <p style="margin-bottom:0.6rem;"><strong>Question 1 :</strong> Quelle unité de mesure est utilisée pour garantir l'échelle exacte de notre maquette 3D ?</p>
        <div style="margin-bottom:1rem;">
          <label><input type="radio" name="q1" value="m" checked> 1 unité Three.js = 1 mètre réel</label><br>
          <label><input type="radio" name="q1" value="cm"> 1 unité = 1 centimètre</label>
        </div>
        <p style="margin-bottom:0.6rem;"><strong>Question 2 :</strong> Pourquoi le niveau Médiathèque est-il isolé au dernier étage ?</p>
        <div style="margin-bottom:1rem;">
          <label><input type="radio" name="q2" value="quiet" checked> Pour garantir un silence absolu (< 35 dB) loin du réfectoire</label><br>
          <label><input type="radio" name="q2" value="wifi"> Pour mieux capter le Wi-Fi</label>
        </div>
        <button id="btn-submit-quiz" class="game-btn primary-btn">Exécuter le test de validation</button>
      </div>
      `
    );

    document.getElementById('btn-submit-quiz').onclick = () => {
      sound.playSuccess();
      this.closeModal();
      this.showToast('✅ Test technique validé avec succès (Score 100%) !');
    };
  }

  /* ---------------------------------------------------------------- */
  /* Blueprint & Architectural Audit                                  */
  /* ---------------------------------------------------------------- */
  openBlueprintModal() {
    this.openModal(
      '📐 Dossier d’Audit Architectural de la Maquette',
      `
      <div style="text-align:left;">
        <div style="background:#0a3d62; padding:1rem; border-radius:6px; color:#ffffff; font-family:monospace; margin-bottom:1rem;">
          <h4 style="color:#e9c46a;">OFPPT ARCHITECTURAL SPECIFICATION:</h4>
          • Échelle : 1:1 en mode Immersion | 1:50 en mode Maquette<br>
          • Empreinte : 28 m x 20 m (Surface bâtie totale : 1 152 m²)<br>
          • Niveau 0 : Restauration (48 places assises, self-service, patio)<br>
          • Niveau 1 : Café & Détente (32 places, salon marocain, babyfoot)<br>
          • Niveau 2 : Médiathèque (28 places d'études, isolation acoustique <35 dB)<br>
          • Accessibilité : Ascenseur vitré panoramique PMR & Escaliers doubles
        </div>
        <button id="btn-validate-audit" class="game-btn primary-btn">Valider l’Audit de l’Architecte</button>
      </div>
      `
    );

    document.getElementById('btn-validate-audit').onclick = () => {
      sound.playSuccess();
      this.closeModal();
      this.completeQuest(4);
      this.showToast('🏛️ Audit architectural validé ! Le projet de cantine OFPPT est prêt pour la construction !');
    };
  }

  /* ---------------------------------------------------------------- */
  /* Quest Completion & HUD                                           */
  /* ---------------------------------------------------------------- */
  completeQuest(index) {
    if (this.quests[index].completed) return;
    this.quests[index].completed = true;
    sound.playSuccess();

    if (index === this.currentQuestIndex && index < this.quests.length - 1) {
      this.currentQuestIndex++;
    }
    this.updateQuestHUD();

    // Check all completed
    const allDone = this.quests.every((q) => q.completed);
    if (allDone) {
      sound.playSuccess();
      setTimeout(() => {
        this.openModal(
          '🎉 FÉLICITATIONS ! PROJET COMPLET VALIDÉ',
          `
          <div style="text-align:center;">
            <div style="font-size:3.5rem; margin-bottom:0.5rem;">🏆</div>
            <h3 style="color:#e9c46a; margin-bottom:0.8rem;">MAQUETTE ÉCHELLE MODÈLE OFPPT TERMINÉE</h3>
            <p style="font-size:1.05rem; line-height:1.6; margin-bottom:1.2rem;">
              Vous avez exploré l'intégralité du bâtiment à l'échelle réelle, dégusté le repas marocain, maîtrisé l'art du thé à la menthe, remporté le tournoi de baby-foot, rangé la médiathèque et certifié l'audit architectural !
            </p>
            <p style="font-size:0.9rem; opacity:0.85;">
              Vous pouvez continuer à explorer librement en vue Première Personne (V), Troisième Personne (V), ou inspecter la table d'exposition en Mode Maquette (M).
            </p>
            <button class="game-btn primary-btn" onclick="document.getElementById('game-modal').style.display='none'">Poursuivre la Visite Libre</button>
          </div>
          `
        );
      }, 500);
    }
  }

  updateQuestHUD() {
    const cur = this.quests[this.currentQuestIndex];
    if (this.hudQuestTitle) this.hudQuestTitle.textContent = cur.title;
    if (this.hudQuestDesc) this.hudQuestDesc.textContent = cur.desc;
    if (this.hudQuestCheck) this.hudQuestCheck.checked = cur.completed;
  }

  /* ---------------------------------------------------------------- */
  /* UI Modal Helpers & Toasts                                        */
  /* ---------------------------------------------------------------- */
  openModal(title, contentHtml) {
    if (!this.modalEl) return;
    const tEl = document.getElementById('modal-title');
    const bEl = document.getElementById('modal-body');
    if (tEl) tEl.textContent = title;
    if (bEl) bEl.innerHTML = contentHtml;
    this.modalEl.style.display = 'flex';
    const resumeBanner = document.getElementById('resume-banner');
    if (resumeBanner) resumeBanner.style.display = 'none';
  }

  closeModal() {
    if (this.modalEl) this.modalEl.style.display = 'none';
    const resumeBanner = document.getElementById('resume-banner');
    const isLocked = document.pointerLockElement !== null;
    if (!isLocked && resumeBanner) {
      resumeBanner.style.display = 'flex';
    }
  }

  showToast(msg) {
    let toast = document.getElementById('game-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'game-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.className = 'show';
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      toast.className = '';
    }, 4000);
  }
}

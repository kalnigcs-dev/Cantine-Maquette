// textures.js - Procedural Canvas Texture Generator for OFPPT Canteen
import * as THREE from 'three';

export class TextureFactory {
  static createBackgroundTexture(width = 2048, height = 1024) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // ═══════════════════════════════════════════════════════
    // Rich Moroccan Sunset Panorama — eliminates the "void"
    // ═══════════════════════════════════════════════════════

    // 1. Full-height sky gradient: deep blue zenith → warm golden horizon → ground
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0.00, '#0b1628');     // deep night zenith
    sky.addColorStop(0.12, '#162d4a');     // upper sky
    sky.addColorStop(0.30, '#2d6b8a');     // mid sky
    sky.addColorStop(0.48, '#5a9baa');     // lower sky
    sky.addColorStop(0.56, '#e8a862');     // sunset glow
    sky.addColorStop(0.62, '#f4c06e');     // warm horizon
    sky.addColorStop(0.66, '#d98745');     // horizon edge
    sky.addColorStop(0.68, '#7a5a3a');     // ground horizon line
    sky.addColorStop(0.72, '#4a3828');     // near ground
    sky.addColorStop(0.85, '#3d2e20');     // mid ground
    sky.addColorStop(1.00, '#2a1f15');     // deep ground
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // 2. Stars in the upper sky
    ctx.fillStyle = '#ffffff';
    const starSeed = 42;
    for (let i = 0; i < 120; i++) {
      const sx = ((i * 7919 + starSeed) % width);
      const sy = ((i * 6271 + starSeed * 3) % (height * 0.4));
      const sr = 0.4 + ((i * 3571) % 100) / 100 * 1.2;
      ctx.globalAlpha = 0.3 + ((i * 2347) % 100) / 100 * 0.5;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Layered cloud formations
    const cloudColors = ['#fff8e8', '#fde8c8', '#e8d0b0'];
    for (let layer = 0; layer < 3; layer++) {
      ctx.globalAlpha = 0.12 - layer * 0.025;
      ctx.fillStyle = cloudColors[layer];
      for (let i = 0; i < 14; i++) {
        const cx = ((i * width * 0.09) + layer * 80 + i * 37) % width;
        const cy = height * (0.26 + layer * 0.06 + (i % 4) * 0.03);
        const rx = width * (0.08 + (i % 3) * 0.06);
        const ry = height * (0.015 + (i % 2) * 0.012);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 4. Sun/moon glow at the horizon
    const sunX = width * 0.72;
    const sunY = height * 0.57;
    // Outer glow halo
    const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, height * 0.22);
    glow.addColorStop(0, 'rgba(255, 220, 140, 0.6)');
    glow.addColorStop(0.3, 'rgba(255, 180, 90, 0.25)');
    glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - height * 0.25, sunY - height * 0.25, height * 0.5, height * 0.5);
    // Sun disk
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#ffe4a0';
    ctx.beginPath();
    ctx.arc(sunX, sunY, height * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 5. Moroccan city silhouette on the horizon
    const horizonY = height * 0.66;
    ctx.fillStyle = '#1a1410';
    ctx.globalAlpha = 0.85;

    // Draw repeating city skyline across the full width
    for (let pass = 0; pass < 2; pass++) {
      const offset = pass * width;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);

      for (let x = 0; x < width; x += 1) {
        // Procedural skyline: flat roofs, minarets, domes
        const section = Math.floor((x + pass * 137) / 60) % 12;
        let bh = 0;
        switch (section) {
          case 0: bh = 18 + Math.sin(x * 0.05) * 4; break;        // flat roof block
          case 1: bh = 10; break;                                    // low gap
          case 2: bh = 45 + Math.sin(x * 0.1) * 3; break;          // tall minaret
          case 3: bh = 22; break;                                    // medium building
          case 4: bh = 8; break;                                     // gap
          case 5: // dome
            const dx = (x % 60) / 60;
            bh = 28 * Math.sin(dx * Math.PI);
            break;
          case 6: bh = 15 + Math.sin(x * 0.08) * 3; break;         // houses
          case 7: bh = 55; break;                                    // tall minaret 2
          case 8: bh = 20; break;                                    // building
          case 9: bh = 5; break;                                     // low wall
          case 10: // mosque dome
            const dm = (x % 60) / 60;
            bh = 35 * Math.sin(dm * Math.PI);
            break;
          case 11: bh = 25; break;                                   // residential block
        }
        ctx.lineTo(x, horizonY - bh * 0.55);
      }

      ctx.lineTo(width, horizonY + 2);
      ctx.lineTo(0, horizonY + 2);
      ctx.closePath();
      ctx.fill();
    }

    // 6. Palm tree silhouettes scattered along the horizon
    ctx.fillStyle = '#12100c';
    ctx.globalAlpha = 0.7;
    const palmPositions = [0.05, 0.15, 0.28, 0.42, 0.58, 0.73, 0.85, 0.95];
    for (const px of palmPositions) {
      const tx = width * px;
      const ty = horizonY - 2;
      // Trunk
      ctx.fillRect(tx - 1.5, ty - 30, 3, 32);
      // Fronds (simple fan shape)
      for (let f = 0; f < 7; f++) {
        const angle = -Math.PI / 2 + (f - 3) * 0.35;
        const len = 18 + (f % 2) * 6;
        ctx.beginPath();
        ctx.moveTo(tx, ty - 28);
        ctx.quadraticCurveTo(
          tx + Math.cos(angle) * len * 0.6,
          ty - 28 + Math.sin(angle) * len * 0.4,
          tx + Math.cos(angle + 0.15) * len,
          ty - 28 + Math.sin(angle + 0.15) * len
        );
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#12100c';
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // 7. Ground texture variation (subtle sandy patches)
    const groundTop = height * 0.68;
    for (let i = 0; i < 40; i++) {
      const gx = ((i * 3917) % width);
      const gy = groundTop + ((i * 2741) % (height * 0.3));
      const gr = 20 + (i % 5) * 15;
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = i % 2 === 0 ? '#5a4a35' : '#3a2a1a';
      ctx.beginPath();
      ctx.ellipse(gx, gy, gr, gr * 0.3, (i * 0.7) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 8. Warm atmospheric haze band at the horizon
    const haze = ctx.createLinearGradient(0, horizonY - 20, 0, horizonY + 30);
    haze.addColorStop(0, 'rgba(230, 170, 90, 0)');
    haze.addColorStop(0.5, 'rgba(230, 170, 90, 0.15)');
    haze.addColorStop(1, 'rgba(230, 170, 90, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizonY - 20, width, 50);

    const texture = new THREE.CanvasTexture(canvas);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  }

  static createZellijTile(size = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Base cream
    ctx.fillStyle = '#f6f3ea';
    ctx.fillRect(0, 0, size, size);

    // Zellij geometric star patterns (8-pointed Moroccan star)
    const tileSize = size / 4;
    for (let x = 0; x < size; x += tileSize) {
      for (let y = 0; y < size; y += tileSize) {
        ctx.save();
        ctx.translate(x + tileSize / 2, y + tileSize / 2);

        // Teal outer diamond
        ctx.fillStyle = '#2a9d8f';
        ctx.beginPath();
        ctx.moveTo(0, -tileSize * 0.45);
        ctx.lineTo(tileSize * 0.45, 0);
        ctx.lineTo(0, tileSize * 0.45);
        ctx.lineTo(-tileSize * 0.45, 0);
        ctx.closePath();
        ctx.fill();

        // Terracotta rotated square
        ctx.fillStyle = '#e76f51';
        ctx.beginPath();
        const r = tileSize * 0.32;
        ctx.rect(-r / 2, -r / 2, r, r);
        ctx.fill();

        // Cobalt 8-point star center
        ctx.fillStyle = '#264653';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          const outerR = tileSize * 0.22;
          const innerR = tileSize * 0.11;
          const p1x = Math.cos(angle) * outerR;
          const p1y = Math.sin(angle) * outerR;
          const p2x = Math.cos(angle + Math.PI / 8) * innerR;
          const p2y = Math.sin(angle + Math.PI / 8) * innerR;
          if (i === 0) ctx.moveTo(p1x, p1y);
          else ctx.lineTo(p1x, p1y);
          ctx.lineTo(p2x, p2y);
        }
        ctx.closePath();
        ctx.fill();

        // Gold center dot
        ctx.fillStyle = '#e9c46a';
        ctx.beginPath();
        ctx.arc(0, 0, tileSize * 0.05, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // Subtle tile grout lines
    ctx.strokeStyle = 'rgba(180, 170, 155, 0.6)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= size; x += tileSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    for (let y = 0; y <= size; y += tileSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return tex;
  }

  static createPolishedStone(size = 512, baseColor = '#e2dfd2', darkFlecks = '#b0a990') {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, size, size);

    // Subtle stone speckles
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? darkFlecks : '#ffffff';
      ctx.globalAlpha = 0.15 + Math.random() * 0.2;
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = Math.random() * 2.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // Grid lines for large 1m x 1m architectural floor slabs
    ctx.strokeStyle = 'rgba(120, 110, 100, 0.4)';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 4);
    return tex;
  }

  static createWoodParquet(size = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#8d5b36';
    ctx.fillRect(0, 0, size, size);

    const plankH = size / 8;
    for (let i = 0; i < 8; i++) {
      const y = i * plankH;
      // Shade variations
      const tone = 20 - Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgb(${141 + tone}, ${91 + tone / 2}, ${54 + tone / 3})`;
      ctx.fillRect(0, y, size, plankH);

      // Wood grain lines
      ctx.strokeStyle = 'rgba(60, 30, 15, 0.2)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const gy = y + Math.random() * plankH;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(size * 0.3, gy + 3, size * 0.7, gy - 3, size, gy + 1);
        ctx.stroke();
      }

      // Plank seams
      ctx.strokeStyle = '#4e2d17';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return tex;
  }

  static createBookshelfTexture(width = 512, height = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Dark mahogany background
    ctx.fillStyle = '#3a2016';
    ctx.fillRect(0, 0, width, height);

    const shelves = 4;
    const shelfH = height / shelves;
    const bookColors = [
      '#1d3557', '#457b9d', '#e63946', '#2a9d8f', '#e76f51', '#264653',
      '#6b705c', '#3f37c9', '#480ca8', '#588157', '#d4a373', '#7f5539'
    ];

    for (let s = 0; s < shelves; s++) {
      const yShelf = (s + 1) * shelfH - 12;
      // Wooden shelf shelf plank
      ctx.fillStyle = '#5c3826';
      ctx.fillRect(0, yShelf, width, 12);
      ctx.fillStyle = '#26150d';
      ctx.fillRect(0, yShelf + 10, width, 2);

      // Populate books
      let curX = 14;
      while (curX < width - 20) {
        const bookW = 10 + Math.random() * 16;
        const bookH = shelfH * 0.65 + Math.random() * (shelfH * 0.25);
        const col = bookColors[Math.floor(Math.random() * bookColors.length)];

        ctx.fillStyle = col;
        ctx.fillRect(curX, yShelf - bookH, bookW, bookH);

        // Gold spine ribbing
        ctx.fillStyle = 'rgba(233, 196, 106, 0.7)';
        ctx.fillRect(curX + 2, yShelf - bookH + 8, bookW - 4, 3);
        ctx.fillRect(curX + 2, yShelf - 16, bookW - 4, 2);

        // Book title line
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillRect(curX + 3, yShelf - bookH / 2, bookW - 6, 1.5);

        curX += bookW + 2;
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  static createSignboard(text, subtitle, bgColor = '#264653', textColor = '#ffffff', accentColor = '#e9c46a') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 1024, 256);

    // Accent borders
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 1000, 232);

    // Emblem circle / Moroccan star on left
    ctx.save();
    ctx.translate(110, 128);
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bgColor;
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OFPPT', 0, 0);
    ctx.restore();

    // Main text
    ctx.fillStyle = textColor;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 200, 96);

    // Subtitle
    if (subtitle) {
      ctx.fillStyle = accentColor;
      ctx.font = '500 28px system-ui, sans-serif';
      ctx.fillText(subtitle, 202, 164);
    }

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  static createEmojiBanner(emoji, bgColor = '#264653', accentColor = '#e9c46a') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 488, 232);

    ctx.font = '140px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 256, 134);

    return new THREE.CanvasTexture(canvas);
  }

  static createOFPPTGlassLogo(size = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Fully transparent background
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.38;

    // Outer ring (frosted white)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = size * 0.03;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner filled circle (OFPPT green)
    ctx.fillStyle = 'rgba(42, 157, 143, 0.75)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Inner ring accent
    ctx.strokeStyle = 'rgba(233, 196, 106, 0.8)';
    ctx.lineWidth = size * 0.015;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    // Large "O" letter
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${size * 0.28}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('O', cx, cy - size * 0.06);

    // "OFPPT" text below
    ctx.font = `bold ${size * 0.1}px system-ui, sans-serif`;
    ctx.fillText('OFPPT', cx, cy + size * 0.18);

    // Small tagline
    ctx.fillStyle = 'rgba(233, 196, 106, 0.9)';
    ctx.font = `${size * 0.045}px system-ui, sans-serif`;
    ctx.fillText('FORMATION PROFESSIONNELLE', cx, cy + size * 0.28);

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  static createMenuBoard() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');

    // Slate chalkboard
    ctx.fillStyle = '#1e2428';
    ctx.fillRect(0, 0, 512, 768);

    // Wood frame
    ctx.strokeStyle = '#8d5b36';
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, 496, 752);

    // Header
    ctx.fillStyle = '#e9c46a';
    ctx.font = 'bold 32px serif';
    ctx.textAlign = 'center';
    ctx.fillText('🍽️ MENU DU JOUR', 256, 60);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 18px sans-serif';
    ctx.fillText('CANTINE OFPPT — FORMULE ÉTUDIANTE', 256, 95);

    ctx.strokeStyle = '#e9c46a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(60, 115);
    ctx.lineTo(452, 115);
    ctx.stroke();

    const items = [
      { cat: 'PLATS CHAUDS', dish: 'Tajine de Poulet au Citron confit', price: '18 DH' },
      { cat: '', dish: 'Couscous Royal aux Légumes Frais', price: '20 DH' },
      { cat: '', dish: 'Sandwich Bocadillo Chaud & Frites', price: '14 DH' },
      { cat: 'ENTRÉES & SALADES', dish: 'Salade Marocaine Tomates & Poivrons', price: '6 DH' },
      { cat: '', dish: 'Zaalouk d’Aubergines Épicé', price: '7 DH' },
      { cat: 'BOISSONS & DESSERTS', dish: 'Thé à la Menthe Fraîche (Berrad)', price: '4 DH' },
      { cat: '', dish: 'Jus d’Orange Pressé de Berkane', price: '6 DH' },
      { cat: '', dish: 'Café Espresso Italien / Crème', price: '5 DH' },
      { cat: '', dish: 'Orange à la Cannelle & Fleur d’oranger', price: '4 DH' }
    ];

    let y = 160;
    items.forEach((item) => {
      if (item.cat) {
        ctx.fillStyle = '#2a9d8f';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(item.cat, 50, y);
        y += 28;
      }
      ctx.fillStyle = '#e8eaf2';
      ctx.font = '17px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.dish, 50, y);

      ctx.fillStyle = '#e9c46a';
      ctx.textAlign = 'right';
      ctx.fillText(item.price, 460, y);

      y += 36;
    });

    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Badge OFPPT requis au passage en caisse', 256, 720);

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  static createComputerScreen() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');

    // IDE dark theme
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, 512, 320);

    // Code lines
    ctx.font = '14px monospace';
    const lines = [
      { col: '#6a9955', text: '// OFPPT - Module Dév. Web & 3D' },
      { col: '#569cd6', text: 'import * as THREE from "three";' },
      { col: '#dcdcaa', text: 'class CanteenModel {' },
      { col: '#9cdcfe', text: '  constructor() {' },
      { col: '#ce9178', text: '    this.levels = ["Dining", "Coffee", "Library"];' },
      { col: '#c586c0', text: '    this.quietMode = true;' },
      { col: '#9cdcfe', text: '  }' },
      { col: '#569cd6', text: '  renderArchitecturalScale() {' },
      { col: '#4ec9b0', text: '    return "1 unit = 1 meter";' },
      { col: '#9cdcfe', text: '  }' },
      { col: '#dcdcaa', text: '}' }
    ];

    let y = 30;
    lines.forEach((l) => {
      ctx.fillStyle = l.col;
      ctx.fillText(l.text, 24, y);
      y += 24;
    });

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  static createCampusBlueprint() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');

    // Cyan blueprint background
    ctx.fillStyle = '#0a3d62';
    ctx.fillRect(0, 0, 1024, 768);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 1024; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 768);
      ctx.stroke();
    }
    for (let y = 0; y < 768; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Floor outline
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(100, 100, 824, 568);

    // Inner partitions
    ctx.strokeRect(100, 100, 520, 300);
    ctx.strokeRect(620, 100, 304, 300);
    ctx.strokeRect(100, 400, 420, 268);
    ctx.strokeRect(520, 400, 404, 268);

    // Labels
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('NIVEAU 0: RESTAURATION (SURFACE: 384 m²)', 120, 140);
    ctx.fillText('CUISINE & SERVICE (64 m²)', 640, 140);
    ctx.fillText('PATIO EXTÉRIEUR JARDIN (120 m²)', 120, 440);
    ctx.fillText('ESCALIERS & ASCENSEUR PMR (48 m²)', 540, 440);

    ctx.fillStyle = '#e9c46a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('ARCHITECTURAL SCALE 1:50 — OFPPT CAMPUS MAQUETTE', 100, 60);

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }
}

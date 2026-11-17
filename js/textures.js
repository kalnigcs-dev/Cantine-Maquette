// textures.js - Procedural Canvas Texture Generator for OFPPT Canteen
import * as THREE from 'three';

export class TextureFactory {
  static createBackgroundTexture(width = 1024, height = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Warm Moroccan dusk gradient keeps the exterior readable without extra lights.
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#162b49');
    sky.addColorStop(0.52, '#4b7890');
    sky.addColorStop(0.78, '#e99a67');
    sky.addColorStop(1, '#2d3e42');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Soft cloud bands add depth while remaining a single small GPU texture.
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#fff4df';
    for (let i = 0; i < 10; i++) {
      const x = (i * width * 0.13) - width * 0.12;
      const y = height * (0.25 + (i % 3) * 0.09);
      ctx.beginPath();
      ctx.ellipse(x, y, width * 0.18, height * 0.035, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sunset disk and a subtle eight-point star motif.
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#f6c56f';
    ctx.beginPath();
    ctx.arc(width * 0.72, height * 0.58, height * 0.105, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#f8dfaa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const radius = i % 2 === 0 ? height * 0.16 : height * 0.07;
      const x = width * 0.18 + Math.cos(angle) * radius;
      const y = height * 0.38 + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;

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

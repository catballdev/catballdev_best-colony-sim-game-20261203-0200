(function (H) {
  'use strict';
  H.TextureFactory = class {
    constructor(seed = 4801) { this.seed = seed; this.cache = new Map(); }
    create(kind, channel = 'color') {
      const key = kind + ':' + channel;
      if (this.cache.has(key)) return this.cache.get(key);
      const kinds = ['metal', 'stone', 'snow', 'windows'];
      if (!kinds.includes(kind) || !['color', 'roughness', 'bump'].includes(channel)) {
        throw new Error('Unknown procedural texture: ' + key);
      }
      const rng = new H.RNG(this.seed + kinds.indexOf(kind) * 103);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const gray = channel !== 'color';
      const fill = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
      fill(gray ? '#a8a8a8' : '#344959', 0, 0, 256, 256);
      if (kind === 'metal') {
        for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 128) {
          const v = rng.int(57, 80);
          fill(gray ? `rgb(${v + 75},${v + 75},${v + 75})` : `rgb(${v - 20},${v},${v + 12})`, x + 2, y + 2, 124, 60);
          fill(gray ? '#444' : '#0a1821', x, y, 128, 2);
          for (const dx of [7, 120]) for (const dy of [7, 56]) {
            ctx.fillStyle = gray ? '#eee' : '#91a4ad';
            ctx.beginPath(); ctx.arc(x + dx, y + dy, 1.4, 0, Math.PI * 2); ctx.fill();
          }
        }
        for (let i = 0; i < 1100; i++) fill(gray ? '#ffffff08' : '#cce5ef0b', rng.int(0, 255), rng.int(0, 255), rng.int(2, 22), 1);
      } else if (kind === 'stone') {
        fill(gray ? '#4b4b4b' : '#152734', 0, 0, 256, 256);
        for (let row = 0; row < 8; row++) for (let col = -1; col < 5; col++) {
          const v = rng.int(65, 100), x = col * 64 + (row % 2) * 32;
          fill(gray ? `rgb(${v + 80},${v + 80},${v + 80})` : `rgb(${v * 0.53},${v * 0.8},${v})`, x + 2, row * 32 + 2, 60, 28);
          fill(gray ? '#e5e5e5' : '#6a83904d', x + 3, row * 32 + 3, 57, 1);
        }
      } else if (kind === 'snow') {
        fill(gray ? '#e0e0e0' : '#d6e7ef', 0, 0, 256, 256);
        for (let i = 0; i < 5500; i++) {
          const v = rng.int(170, 255);
          const alpha = rng.range(0.04, 0.18);
          fill(gray ? `rgb(${v},${v},${v})` : `rgba(150,185,218,${alpha})`, rng.int(0, 255), rng.int(0, 255), rng.int(1, 4), 1);
        }
      } else {
        fill(gray ? '#151515' : '#02060d', 0, 0, 256, 256);
        for (let y = 8; y < 256; y += 24) for (let x = 6; x < 256; x += 20) {
          const on = rng.next() > 0.28;
          const color = on ? rng.pick(['#91f9f2', '#58cbd9', '#ffdc9b', '#d6faff']) : '#122737';
          fill(gray ? (on ? '#d0d0d0' : '#282828') : color, x, y, 12, 12);
          fill(gray ? '#333' : '#06131e', x + 5, y, 1, 12);
        }
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = gray ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 4;
      texture.name = 'procedural-' + key;
      this.cache.set(key, texture);
      return texture;
    }
    material(kind, options = {}) {
      return new THREE.MeshStandardMaterial({
        map: this.create(kind), roughnessMap: this.create(kind, 'roughness'),
        bumpMap: this.create(kind, 'bump'), bumpScale: kind === 'snow' ? 0.06 : 0.035,
        roughness: kind === 'metal' ? 0.7 : 0.95, metalness: kind === 'metal' ? 0.65 : 0.08,
        ...options
      });
    }
    dispose() { for (const texture of this.cache.values()) texture.dispose(); this.cache.clear(); }
  };
})(Harbor);

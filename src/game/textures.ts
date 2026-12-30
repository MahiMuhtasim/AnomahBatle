import * as THREE from 'three';
import { MapId } from './types';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finishTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  isColor: boolean,
): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(16, maxAniso);
  return t;
}

export function createTerrainPbr(maxAniso: number, mapId: MapId): PbrTextureSet {
  const size = 512;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = '#c8cec4';
  d.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 6 + Math.random() * 26;
    const p = Math.random();
    if (mapId === 'desert') {
      d.fillStyle = p > 0.5 ? 'rgba(248,214,175,0.2)' : 'rgba(130,72,44,0.22)';
    } else if (mapId === 'alpine') {
      d.fillStyle = p > 0.5 ? 'rgba(210,218,224,0.16)' : 'rgba(72,82,88,0.18)';
    } else if (mapId === 'rooppur') {
      d.fillStyle = p > 0.62 ? 'rgba(176,184,172,0.2)' : p > 0.28 ? 'rgba(76,104,64,0.2)' : 'rgba(134,126,106,0.18)';
    } else if (mapId === 'hatirjheel') {
      d.fillStyle = p > 0.6 ? 'rgba(98,142,84,0.22)' : p > 0.28 ? 'rgba(54,88,52,0.22)' : 'rgba(140,144,142,0.18)';
    } else if (mapId === 'vice_city') {
      d.fillStyle = p > 0.62 ? 'rgba(116,158,92,0.22)' : p > 0.3 ? 'rgba(222,202,158,0.18)' : 'rgba(128,132,138,0.18)';
    } else {
      d.fillStyle = p > 0.58 ? 'rgba(148,178,108,0.2)' : p > 0.25 ? 'rgba(60,86,44,0.22)' : 'rgba(122,102,68,0.16)';
    }
    d.beginPath();
    d.arc(x, y, r, 0, Math.PI * 2);
    d.fill();

    const bv = Math.floor(95 + p * 65);
    b.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    b.beginPath();
    b.arc(x, y, r * 0.8, 0, Math.PI * 2);
    b.fill();
  }

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const dark = Math.random() > 0.45;
    d.fillStyle = dark ? 'rgba(20,28,18,0.16)' : 'rgba(240,244,226,0.12)';
    d.fillRect(x, y, 2, 3);
    b.fillStyle = dark ? 'rgba(55,55,55,0.3)' : 'rgba(205,205,205,0.25)';
    b.fillRect(x, y, 2, 3);
  }

  return {
    map: finishTex(dc, 32, 32, maxAniso, true),
    bumpMap: finishTex(bc, 32, 32, maxAniso, false),
  };
}

export function createAsphaltPbr(maxAniso: number, repeatY = 1): PbrTextureSet {
  const w = 256;
  const h = 512;
  const [dc, d] = makeCanvas(w, h);
  const [bc, b] = makeCanvas(w, h);

  d.fillStyle = '#323638';
  d.fillRect(0, 0, w, h);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, w, h);

  // Subtle dark wheel tracks
  d.fillStyle = 'rgba(18,20,22,0.36)';
  d.fillRect(46, 0, 50, h);
  d.fillRect(160, 0, 50, h);

  // Fine stone aggregate grain + bump texture
  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = 38 + Math.floor(Math.random() * 58);
    d.fillStyle = `rgba(${v},${v + 1},${v + 2},0.38)`;
    d.fillRect(x, y, 2, 2);
    const bv = 70 + Math.floor(Math.random() * 115);
    b.fillStyle = `rgb(${bv},${bv},${bv})`;
    b.fillRect(x, y, 2, 2);
  }

  // Painted white shoulders
  d.fillStyle = 'rgba(232,230,220,0.78)';
  d.fillRect(14, 0, 7, h);
  d.fillRect(w - 21, 0, 7, h);

  // Dashed amber centerline
  d.fillStyle = 'rgba(230,178,66,0.9)';
  for (let y = 16; y < h; y += 96) {
    d.fillRect(w / 2 - 4, y, 8, 52);
  }

  return {
    map: finishTex(dc, 1, repeatY, maxAniso, true),
    bumpMap: finishTex(bc, 1, repeatY, maxAniso, false),
  };
}

export function createPlasterWallPbr(maxAniso: number, baseHex: string): PbrTextureSet {
  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = baseHex;
  d.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  // Subtle horizontal masonry seams & weathered bottom damp band
  const grad = d.createLinearGradient(0, size * 0.6, 0, size);
  grad.addColorStop(0, 'rgba(30,32,28,0)');
  grad.addColorStop(1, 'rgba(38,34,26,0.28)');
  d.fillStyle = grad;
  d.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 32) {
    d.fillStyle = 'rgba(30,28,24,0.12)';
    d.fillRect(0, y, size, 2);
    b.fillStyle = '#505050';
    b.fillRect(0, y, size, 2);
  }
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * size;
    d.fillStyle = 'rgba(42,38,30,0.08)';
    d.fillRect(x, 0, 2 + Math.random() * 5, size * (0.4 + Math.random() * 0.6));
  }
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const dark = Math.random() > 0.5;
    d.fillStyle = dark ? 'rgba(20,20,18,0.12)' : 'rgba(255,252,245,0.1)';
    d.fillRect(x, y, 2, 2);
    b.fillStyle = dark ? '#646464' : '#9c9c9c';
    b.fillRect(x, y, 2, 2);
  }

  return {
    map: finishTex(dc, 2, 1, maxAniso, true),
    bumpMap: finishTex(bc, 2, 1, maxAniso, false),
  };
}

export function createCorrugatedRoofPbr(maxAniso: number, baseHex: string): PbrTextureSet {
  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = baseHex;
  d.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 12) {
    const g = d.createLinearGradient(x, 0, x + 12, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.22)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0.22)');
    d.fillStyle = g;
    d.fillRect(x, 0, 12, size);

    const bg = b.createLinearGradient(x, 0, x + 12, 0);
    bg.addColorStop(0, '#383838');
    bg.addColorStop(0.5, '#d8d8d8');
    bg.addColorStop(1, '#383838');
    b.fillStyle = bg;
    b.fillRect(x, 0, 12, size);
  }

  // Slight rust speckles
  for (let i = 0; i < 420; i++) {
    d.fillStyle = 'rgba(115,58,34,0.16)';
    d.fillRect(Math.random() * size, Math.random() * size, 3 + Math.random() * 5, 2 + Math.random() * 6);
  }

  return {
    map: finishTex(dc, 2, 2, maxAniso, true),
    bumpMap: finishTex(bc, 2, 2, maxAniso, false),
  };
}

export function createUrbanFacadePbr(maxAniso: number, tintHex: string): PbrTextureSet {
  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = tintHex;
  d.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  // Clean multi-story recessed window grid
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = col * 64 + 12;
      const wy = row * 64 + 14;
      d.fillStyle = '#25333d';
      d.fillRect(wx - 2, wy - 2, 44, 38);
      const wg = d.createLinearGradient(wx, wy, wx + 40, wy + 34);
      wg.addColorStop(0, '#7ba4bd');
      wg.addColorStop(0.5, '#3b5869');
      wg.addColorStop(1, '#263945');
      d.fillStyle = wg;
      d.fillRect(wx, wy, 40, 34);
      // Warm occasional lit interior window
      if ((row + col * 3) % 5 === 0) {
        d.fillStyle = 'rgba(255,214,138,0.48)';
        d.fillRect(wx + 2, wy + 2, 36, 30);
      }
      b.fillStyle = '#383838';
      b.fillRect(wx, wy, 40, 34);
    }
    // Concrete floor slab ledge line
    d.fillStyle = 'rgba(30,34,38,0.28)';
    d.fillRect(0, row * 64 + 58, size, 6);
    b.fillStyle = '#c8c8c8';
    b.fillRect(0, row * 64 + 58, size, 6);
  }

  return {
    map: finishTex(dc, 2, 2, maxAniso, true),
    bumpMap: finishTex(bc, 2, 2, maxAniso, false),
  };
}

export function createWoodPbr(maxAniso: number): PbrTextureSet {
  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  for (let y = 0; y < size; y += 32) {
    const sh = 95 + Math.floor(Math.random() * 34);
    d.fillStyle = `rgb(${sh + 24}, ${sh - 4}, ${sh - 34})`;
    d.fillRect(0, y, size, 30);
    d.fillStyle = 'rgba(28,18,10,0.5)';
    d.fillRect(0, y + 30, size, 2);

    b.fillStyle = `rgb(${120 + (y % 64) / 2}, ${120 + (y % 64) / 2}, ${120 + (y % 64) / 2})`;
    b.fillRect(0, y, size, 30);
    b.fillStyle = '#323232';
    b.fillRect(0, y + 30, size, 2);
  }

  return {
    map: finishTex(dc, 2, 2, maxAniso, true),
    bumpMap: finishTex(bc, 2, 2, maxAniso, false),
  };
}

export function createSciFiPanelPbr(maxAniso: number, baseHex: string): PbrTextureSet {
  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = baseHex;
  d.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  d.strokeStyle = 'rgba(30,45,56,0.45)';
  d.lineWidth = 4;
  d.strokeRect(4, 4, size - 8, size - 8);
  d.strokeRect(64, 64, size - 128, size - 128);
  d.fillStyle = 'rgba(72,220,240,0.35)';
  d.fillRect(18, 22, 42, 6);
  d.fillRect(size - 60, size - 28, 42, 6);

  b.strokeStyle = '#3a3a3a';
  b.lineWidth = 4;
  b.strokeRect(4, 4, size - 8, size - 8);
  b.strokeRect(64, 64, size - 128, size - 128);

  return {
    map: finishTex(dc, 2, 2, maxAniso, true),
    bumpMap: finishTex(bc, 2, 2, maxAniso, false),
  };
}

export function createWaterTextures(maxAniso: number): PbrTextureSet {
  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = '#24667d';
  d.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  for (let i = 0; i < 140; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 26 + Math.random() * 76;
    const bright = i % 2 === 0;
    d.fillStyle = bright ? 'rgba(185,232,248,0.18)' : 'rgba(10,36,54,0.22)';
    d.fillRect(x, y, len, 3 + Math.random() * 5);
    b.fillStyle = bright ? '#c8c8c8' : '#404040';
    b.fillRect(x, y, len, 4 + Math.random() * 4);
  }

  return {
    map: finishTex(dc, 24, 24, maxAniso, true),
    bumpMap: finishTex(bc, 24, 24, maxAniso, false),
  };
}

export function createCoolingTowerPbr(maxAniso: number): PbrTextureSet {
  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = '#c8cbc7';
  d.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  // Subtle horizontal concrete slip-form bands & weathered moisture gradient
  const grad = d.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, 'rgba(60,64,66,0.22)');
  grad.addColorStop(0.28, 'rgba(245,246,242,0.08)');
  grad.addColorStop(0.8, 'rgba(92,94,86,0.14)');
  grad.addColorStop(1, 'rgba(54,58,52,0.34)');
  d.fillStyle = grad;
  d.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 24) {
    d.fillStyle = 'rgba(70,74,72,0.16)';
    d.fillRect(0, y, size, 2);
    b.fillStyle = '#525252';
    b.fillRect(0, y, size, 2);
  }
  // Vertical cooling tower rain stains
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * size;
    d.fillStyle = `rgba(68,72,66,${0.06 + Math.random() * 0.1})`;
    d.fillRect(x, 0, 2 + Math.random() * 4, size * (0.35 + Math.random() * 0.65));
  }

  return {
    map: finishTex(dc, 4, 2, maxAniso, true),
    bumpMap: finishTex(bc, 4, 2, maxAniso, false),
  };
}

export function createReactorWallPbr(maxAniso: number): PbrTextureSet {
  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = '#dde1e0';
  d.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  // Subtle architectural formwork grid
  d.strokeStyle = 'rgba(78,86,90,0.22)';
  d.lineWidth = 2;
  b.strokeStyle = '#505050';
  b.lineWidth = 2;
  for (let p = 0; p < size; p += 32) {
    d.strokeRect(p, 0, 32, size);
    d.strokeRect(0, p, size, 32);
    b.strokeRect(p, 0, 32, size);
    b.strokeRect(0, p, size, 32);
  }

  // Rooppur Bangladesh inspired green + red emblem ribbon near top
  d.fillStyle = '#1b6d48';
  d.fillRect(0, 28, size, 18);
  d.fillStyle = '#c43235';
  d.fillRect(0, 46, size, 8);

  return {
    map: finishTex(dc, 3, 1, maxAniso, true),
    bumpMap: finishTex(bc, 3, 1, maxAniso, false),
  };
}

export function createIndustrialCladdingPbr(maxAniso: number, baseHex: string, accentHex: string): PbrTextureSet {
  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = baseHex;
  d.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 10) {
    d.fillStyle = x % 20 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
    d.fillRect(x, 0, 5, size);
    b.fillStyle = x % 20 === 0 ? '#666666' : '#a8a8a8';
    b.fillRect(x, 0, 5, size);
  }
  // Upper industrial skylight window strip + safety accent stripe
  d.fillStyle = '#2d4554';
  d.fillRect(0, 36, size, 24);
  d.fillStyle = accentHex;
  d.fillRect(0, 72, size, 14);
  d.fillStyle = 'rgba(42,46,48,0.28)';
  d.fillRect(0, size - 28, size, 28);

  return {
    map: finishTex(dc, 2, 1, maxAniso, true),
    bumpMap: finishTex(bc, 2, 1, maxAniso, false),
  };
}

export function createHazardStripePbr(maxAniso: number): PbrTextureSet {
  const size = 128;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = '#e0a92b';
  d.fillRect(0, 0, size, size);
  d.fillStyle = '#1e2124';
  for (let x = -size; x < size * 2; x += 32) {
    d.beginPath();
    d.moveTo(x, 0);
    d.lineTo(x + 16, 0);
    d.lineTo(x - size + 16, size);
    d.lineTo(x - size, size);
    d.closePath();
    d.fill();
  }
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  return {
    map: finishTex(dc, 2, 1, maxAniso, true),
    bumpMap: finishTex(bc, 2, 1, maxAniso, false),
  };
}

const faceTexCache = new Map<string, THREE.CanvasTexture>();

export function createHumanFaceTexture(opts: {
  skinHex?: string;
  gender?: 'male' | 'female';
  hairHex?: string;
  facialHair?: boolean;
  eyeHex?: string;
  lipHex?: string;
}): THREE.CanvasTexture {
  const skin = opts.skinHex ?? '#d4a17d';
  const gender = opts.gender ?? 'male';
  const hair = opts.hairHex ?? '#1d1816';
  const facialHair = Boolean(opts.facialHair);
  const eyeHex = opts.eyeHex ?? '#2b1e16';
  const lipHex = opts.lipHex ?? (gender === 'female' ? '#b8545c' : '#a36459');
  const key = `v2|${skin}|${gender}|${hair}|${facialHair}|${eyeHex}|${lipHex}`;
  const cached = faceTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size * 0.5;

  // Base warm human skin tone
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, size, size);

  // Subtle natural skin undertone depth: lighter forehead/cheekbone, warmer cheeks, shadowed jawline
  const faceGlow = ctx.createRadialGradient(cx, size * 0.46, 20, cx, size * 0.5, 175);
  faceGlow.addColorStop(0, 'rgba(255, 236, 220, 0.34)');
  faceGlow.addColorStop(0.52, 'rgba(255, 214, 188, 0.08)');
  faceGlow.addColorStop(0.84, 'rgba(130, 74, 48, 0.14)');
  faceGlow.addColorStop(1, 'rgba(78, 42, 26, 0.28)');
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic skin micro-texture (realistic pores / natural tone variation)
  for (let i = 0; i < 420; i++) {
    const sx = cx + (Math.random() - 0.5) * 180;
    const sy = size * (0.28 + Math.random() * 0.48);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,220,0.03)' : 'rgba(95,52,32,0.035)';
    ctx.fillRect(sx, sy, 2, 2);
  }

  // Cheek warmth & temple contouring
  ctx.fillStyle = gender === 'female' ? 'rgba(220, 96, 102, 0.17)' : 'rgba(178, 86, 68, 0.1)';
  [-48, 48].forEach((ox) => {
    ctx.beginPath();
    ctx.ellipse(cx + ox, size * 0.565, 28, 18, ox < 0 ? -0.15 : 0.15, 0, Math.PI * 2);
    ctx.fill();
  });

  // Natural chin / jawline shadow
  const jawGrad = ctx.createLinearGradient(0, size * 0.68, 0, size * 0.85);
  jawGrad.addColorStop(0, 'rgba(70, 38, 24, 0)');
  jawGrad.addColorStop(1, 'rgba(65, 34, 20, 0.34)');
  ctx.fillStyle = jawGrad;
  ctx.fillRect(cx - 110, size * 0.68, 220, size * 0.2);

  // Hairline crown + temple & back hair coverage
  ctx.fillStyle = hair;
  ctx.fillRect(0, 0, size, 94);
  ctx.beginPath();
  ctx.ellipse(cx, 92, 108, 30, 0, 0, Math.PI, true);
  ctx.fill();
  // Soft baby-hair hairline taper
  ctx.fillStyle = 'rgba(24, 18, 16, 0.25)';
  for (let hx = cx - 90; hx <= cx + 90; hx += 6) {
    ctx.fillRect(hx, 88 + Math.sin(hx * 0.08) * 5, 2, 9);
  }

  // Back-of-head hair coverage
  ctx.fillStyle = hair;
  ctx.fillRect(0, 0, 114, size * 0.78);
  ctx.fillRect(size - 114, 0, 114, size * 0.78);
  // Sideburns
  ctx.fillRect(cx - 94, 88, 16, gender === 'female' ? 76 : 96);
  ctx.fillRect(cx + 78, 88, 16, gender === 'female' ? 76 : 96);

  // Realistic feathered eyebrows (layered hair strokes)
  ctx.strokeStyle = hair;
  ctx.lineCap = 'round';
  [-1, 1].forEach((side) => {
    ctx.lineWidth = gender === 'female' ? 5.2 : 7.6;
    ctx.beginPath();
    ctx.moveTo(cx + side * 16, size * 0.415);
    ctx.quadraticCurveTo(cx + side * 34, size * 0.388, cx + side * 56, size * 0.418);
    ctx.stroke();

    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(20, 14, 12, 0.55)';
    for (let s = 0; s < 10; s++) {
      const bx = cx + side * (17 + s * 3.8);
      const by = size * 0.408 - Math.sin((s / 10) * Math.PI) * 8;
      ctx.beginPath();
      ctx.moveTo(bx, by + 3);
      ctx.lineTo(bx + side * 2, by - 4);
      ctx.stroke();
    }
    ctx.strokeStyle = hair;
  });

  // Ultra-detailed human eyes (orbital shadow, eyelid crease, crisp white sclera, radial iris, pupil, twin catchlights, sharp lashes)
  [-1, 1].forEach((side) => {
    const ex = cx + side * 31;
    const ey = size * 0.468;

    // Eye socket depth
    const sock = ctx.createRadialGradient(ex, ey, 6, ex, ey, 26);
    sock.addColorStop(0, 'rgba(68, 34, 22, 0.3)');
    sock.addColorStop(1, 'rgba(68, 34, 22, 0)');
    ctx.fillStyle = sock;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Double eyelid crease
    ctx.strokeStyle = 'rgba(72, 36, 22, 0.56)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 4.0, 19, 10.5, 0, Math.PI + 0.25, -0.25);
    ctx.stroke();

    // Crisp sclera
    const scleraGrad = ctx.createRadialGradient(ex, ey, 3, ex, ey, 19);
    scleraGrad.addColorStop(0, '#ffffff');
    scleraGrad.addColorStop(0.82, '#f2ede8');
    scleraGrad.addColorStop(1, '#cbb6ae');
    ctx.fillStyle = scleraGrad;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 17.5, 9.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer limbal ring + colored iris
    ctx.fillStyle = '#120e0d';
    ctx.beginPath();
    ctx.arc(ex, ey, 8.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = eyeHex;
    ctx.beginPath();
    ctx.arc(ex, ey, 7.4, 0, Math.PI * 2);
    ctx.fill();

    // Subtle iris highlight crescent
    ctx.fillStyle = 'rgba(195, 158, 120, 0.34)';
    ctx.beginPath();
    ctx.arc(ex, ey + 2.2, 4.9, 0, Math.PI);
    ctx.fill();

    // Deep pupil
    ctx.fillStyle = '#050507';
    ctx.beginPath();
    ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
    ctx.fill();

    // Crisp twin cornea catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 2.6, ey - 2.6, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.beginPath();
    ctx.arc(ex - 2.2, ey + 2.0, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line & gentle lower waterline
    ctx.strokeStyle = '#120c0b';
    ctx.lineWidth = gender === 'female' ? 4.8 : 3.6;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 0.6, 18.4, 9.6, 0, Math.PI + 0.14, -0.14);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(58, 30, 22, 0.56)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 0.8, 16.5, 9.0, 0, 0.22, Math.PI - 0.22);
    ctx.stroke();
  });

  // Realistic Nose bridge highlight & soft side shadows + nostrils
  ctx.fillStyle = 'rgba(255, 236, 220, 0.28)';
  ctx.fillRect(cx - 3.5, size * 0.465, 7, 46);
  ctx.fillStyle = 'rgba(92, 48, 30, 0.2)';
  ctx.fillRect(cx - 9, size * 0.47, 5, 44);
  ctx.fillRect(cx + 4, size * 0.47, 5, 44);
  ctx.fillStyle = 'rgba(72, 34, 22, 0.44)';
  ctx.beginPath();
  ctx.ellipse(cx - 8, size * 0.562, 4.4, 2.9, -0.25, 0, Math.PI * 2);
  ctx.ellipse(cx + 8, size * 0.562, 4.4, 2.9, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Philtrum dip
  ctx.fillStyle = 'rgba(94, 52, 36, 0.22)';
  ctx.fillRect(cx - 2.5, size * 0.585, 5, 13);

  // Subtle male jawline stubble & mustache shadow when enabled
  if (gender === 'male' && facialHair) {
    ctx.fillStyle = 'rgba(34, 24, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, size * 0.68, 58, 34, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(34, 24, 20, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, size * 0.606, 22, 5.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted Realistic Lips + Cupid's Bow + Highlight
  ctx.fillStyle = lipHex;
  ctx.beginPath();
  ctx.moveTo(cx - 22, size * 0.635);
  ctx.quadraticCurveTo(cx - 8, size * 0.612, cx, size * 0.623);
  ctx.quadraticCurveTo(cx + 8, size * 0.612, cx + 22, size * 0.635);
  ctx.quadraticCurveTo(cx, size * 0.671, cx - 22, size * 0.635);
  ctx.fill();

  // Lower lip glossy catchlight
  ctx.fillStyle = 'rgba(255, 230, 230, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, size * 0.646, 12, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mouth parting crease
  ctx.strokeStyle = 'rgba(54, 18, 16, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 21, size * 0.635);
  ctx.quadraticCurveTo(cx, size * 0.643, cx + 21, size * 0.635);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  faceTexCache.set(key, tex);
  return tex;
}

const fabricTexCache = new Map<string, PbrTextureSet>();

export function createClothingFabricPbr(
  maxAniso: number,
  opts: {
    baseHex: string;
    accentHex?: string;
    style: 'shirt' | 'kurti' | 'denim' | 'jacket' | 'uniform';
  },
): PbrTextureSet {
  const accent = opts.accentHex ?? '#d8dde2';
  const key = `${opts.baseHex}|${accent}|${opts.style}`;
  const cached = fabricTexCache.get(key);
  if (cached) return cached;

  const size = 256;
  const [dc, d] = makeCanvas(size, size);
  const [bc, b] = makeCanvas(size, size);

  d.fillStyle = opts.baseHex;
  d.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  // Authentic fine cotton / denim weave lines
  for (let y = 0; y < size; y += 4) {
    d.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    d.fillRect(0, y, size, 2);
    b.fillStyle = y % 8 === 0 ? '#969696' : '#6c6c6c';
    b.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    d.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
    d.fillRect(x, 0, 2, size);
  }

  // Natural fabric drape folds
  const fold = d.createLinearGradient(0, 0, size, 0);
  fold.addColorStop(0, 'rgba(0,0,0,0.16)');
  fold.addColorStop(0.28, 'rgba(255,255,255,0.07)');
  fold.addColorStop(0.5, 'rgba(0,0,0,0.05)');
  fold.addColorStop(0.75, 'rgba(255,255,255,0.08)');
  fold.addColorStop(1, 'rgba(0,0,0,0.16)');
  d.fillStyle = fold;
  d.fillRect(0, 0, size, size);

  if (opts.style === 'shirt' || opts.style === 'uniform') {
    // Center button placket & tailored pocket
    d.fillStyle = 'rgba(0,0,0,0.14)';
    d.fillRect(size * 0.5 - 6, 0, 12, size);
    for (let by = 24; by < size - 16; by += 38) {
      d.fillStyle = accent;
      d.beginPath();
      d.arc(size * 0.5, by, 3.6, 0, Math.PI * 2);
      d.fill();
      b.fillStyle = '#c4c4c4';
      b.beginPath();
      b.arc(size * 0.5, by, 3.6, 0, Math.PI * 2);
      b.fill();
    }
    // Left chest pocket
    d.strokeStyle = 'rgba(0,0,0,0.28)';
    d.lineWidth = 2;
    d.strokeRect(size * 0.62, 58, 38, 44);
  } else if (opts.style === 'kurti') {
    // Subtle decorative neckline embroidery & hem pattern
    d.fillStyle = accent;
    d.fillRect(size * 0.44, 0, size * 0.12, 86);
    d.fillRect(0, size - 22, size, 12);
  } else if (opts.style === 'jacket') {
    // Zipper & collar seam
    d.fillStyle = '#b9c0c7';
    d.fillRect(size * 0.5 - 2, 0, 4, size);
    d.strokeStyle = 'rgba(0,0,0,0.3)';
    d.lineWidth = 2;
    d.strokeRect(24, 150, 56, 48);
    d.strokeRect(size - 80, 150, 56, 48);
  } else if (opts.style === 'denim') {
    // Seam stitching
    d.strokeStyle = 'rgba(220, 178, 108, 0.45)';
    d.setLineDash([4, 3]);
    d.lineWidth = 1.6;
    d.beginPath();
    d.moveTo(16, 0);
    d.lineTo(16, size);
    d.moveTo(size - 16, 0);
    d.lineTo(size - 16, size);
    d.stroke();
    d.setLineDash([]);
  }

  const out: PbrTextureSet = {
    map: finishTex(dc, 1, 1, maxAniso, true),
    bumpMap: finishTex(bc, 1, 1, maxAniso, false),
  };
  fabricTexCache.set(key, out);
  return out;
}




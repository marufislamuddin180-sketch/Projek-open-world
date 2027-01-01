import * as THREE from 'three';

export interface ProceduralPBRSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  aoMap: THREE.DataTexture;
}

export interface TextureLibrary {
  cobble: ProceduralPBRSet;
  plaster: ProceduralPBRSet;
  roof: ProceduralPBRSet;
  marble: ProceduralPBRSet;
  wood: ProceduralPBRSet;
  bark: ProceduralPBRSet;
  skyStone: ProceduralPBRSet;
  grass: ProceduralPBRSet;
  asphalt: ProceduralPBRSet;
  flagstone: ProceduralPBRSet;
  mossStone: ProceduralPBRSet;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

const SEPIA_LINE = 'rgba(42, 32, 26, 0.56)';
const SEPIA_SOFT = 'rgba(66, 50, 38, 0.34)';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Layers soft translucent watercolor pigment blotches with faint darker wet edges. */
function paintPigmentBlotches(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  count: number,
  lightCol: string,
  darkCol: string,
  minR = 14,
  maxR = 46,
): void {
  for (let i = 0; i < count; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rx = minR + rand() * (maxR - minR);
    const ry = rx * (0.58 + rand() * 0.65);
    const rot = rand() * Math.PI;
    const col = rand() > 0.45 ? lightCol : darkCol;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    const rg = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    rg.addColorStop(0, col);
    rg.addColorStop(0.82, col);
    rg.addColorStop(1, 'rgba(56, 44, 34, 0)');
    ctx.scale(1, ry / Math.max(1, rx));
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Adds subtle dry-brush fiber streaks across painted canvas surfaces. */
function paintDryBrushStreaks(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  count: number,
  horizontal: boolean,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 44;
    ctx.lineWidth = 0.7 + rand() * 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (horizontal) {
      ctx.lineTo(x + len, y + (rand() - 0.5) * 4);
    } else {
      ctx.lineTo(x + (rand() - 0.5) * 4, y + len);
    }
    ctx.stroke();
  }
}

/** Draws a loose hand-inked sepia line with subtle organic midpoint bow. */
function drawLooseInkLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rand: () => number,
  width = 1.7,
  color = SEPIA_LINE,
): void {
  const mx = (x1 + x2) * 0.5 + (rand() - 0.5) * 3.2;
  const my = (y1 + y2) * 0.5 + (rand() - 0.5) * 3.2;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();
}

function buildNormalFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const idx = (x: number, y: number) => ((y + size) % size) * size + ((x + size) % size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = height[idx(x - 1, y - 1)];
      const t = height[idx(x, y - 1)];
      const tr = height[idx(x + 1, y - 1)];
      const l = height[idx(x - 1, y)];
      const r = height[idx(x + 1, y)];
      const bl = height[idx(x - 1, y + 1)];
      const b = height[idx(x, y + 1)];
      const br = height[idx(x + 1, y + 1)];

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const p = (y * size + x) * 4;
      data[p] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      data[p + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      data[p + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[p + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildGrayscaleDataTex(values: Float32Array, size: number): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, Math.round(values[i] * 255)));
    const p = i * 4;
    data[p] = v;
    data[p + 1] = v;
    data[p + 2] = v;
    data[p + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function finalizePBR(
  canvas: HTMLCanvasElement,
  height: Float32Array,
  rough: Float32Array,
  ao: Float32Array,
  size: number,
  normalStrength: number,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): ProceduralPBRSet {
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  map.repeat.set(repeatX, repeatY);

  const normalMap = buildNormalFromHeight(height, size, normalStrength);
  normalMap.anisotropy = anisotropy;
  normalMap.repeat.set(repeatX, repeatY);

  const roughnessMap = buildGrayscaleDataTex(rough, size);
  roughnessMap.repeat.set(repeatX, repeatY);

  const aoMap = buildGrayscaleDataTex(ao, size);
  aoMap.repeat.set(repeatX, repeatY);

  return { map, normalMap, roughnessMap, aoMap };
}

function createCobble(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(101);

  // Warm parchment-sand mortar with watercolor moss blooms
  ctx.fillStyle = '#8b7e68';
  ctx.fillRect(0, 0, size, size);
  paintPigmentBlotches(ctx, size, rand, 120, 'rgba(104, 134, 78, 0.24)', 'rgba(54, 44, 34, 0.22)', 8, 22);

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);
  height.fill(0.14);
  rough.fill(0.94);
  ao.fill(0.46);

  const rows = 8;
  const cols = 6;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = 0; r < rows; r++) {
    const offsetX = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const cx = c * cellW + offsetX + cellW * 0.5 + (rand() - 0.5) * 6;
      const cy = r * cellH + cellH * 0.5 + (rand() - 0.5) * 4;
      const sw = cellW * (0.8 + rand() * 0.12);
      const sh = cellH * (0.76 + rand() * 0.12);
      const base = 186 + Math.round((rand() - 0.5) * 32);
      const warm = Math.round((rand() - 0.3) * 18);

      const x0 = cx - sw * 0.5;
      const y0 = cy - sh * 0.5;

      const grad = ctx.createLinearGradient(x0, y0, x0 + sw, y0 + sh);
      grad.addColorStop(0, `rgb(${base + warm + 14}, ${base + Math.round(warm * 0.5) + 10}, ${base - warm + 2})`);
      grad.addColorStop(1, `rgb(${base + warm - 18}, ${base + Math.round(warm * 0.5) - 18}, ${base - warm - 14})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x0, y0, sw, sh, 12);
      ctx.fill();

      // Watercolor pooling & limestone pigment specks
      for (let s = 0; s < 4; s++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 248, 228, 0.24)' : 'rgba(84, 72, 58, 0.16)';
        ctx.beginPath();
        ctx.ellipse(x0 + rand() * sw, y0 + rand() * sh, 3 + rand() * 9, 2 + rand() * 6, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }

      // Loose sepia ink contour around cobblestone
      ctx.strokeStyle = 'rgba(46, 34, 24, 0.48)';
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Subtle ivory top-edge highlight brush stroke
      drawLooseInkLine(ctx, x0 + 6, y0 + 5, x0 + sw - 8, y0 + 5, rand, 1.8, 'rgba(255, 248, 226, 0.46)');

      const ix0 = Math.max(0, Math.floor(x0));
      const ix1 = Math.min(size - 1, Math.ceil(x0 + sw));
      const iy0 = Math.max(0, Math.floor(y0));
      const iy1 = Math.min(size - 1, Math.ceil(y0 + sh));
      for (let py = iy0; py <= iy1; py++) {
        const ny = (py - cy) / (sh * 0.5);
        for (let px = ix0; px <= ix1; px++) {
          const nx = (px - cx) / (sw * 0.5);
          const edge = Math.max(Math.abs(nx), Math.abs(ny));
          if (edge > 1.0) continue;
          const dome = Math.sqrt(Math.max(0, 1 - edge * edge * 0.78));
          const i = py * size + px;
          height[i] = 0.34 + dome * 0.65;
          rough[i] = 0.68 - dome * 0.2 + (rand() - 0.5) * 0.05;
          ao[i] = 0.62 + dome * 0.38;
        }
      }
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 3.0, anisotropy, 6, 6);
}

function createPlaster(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(202);

  // Soft warm ivory-cream stucco base
  ctx.fillStyle = '#f5ecd9';
  ctx.fillRect(0, 0, size, size);

  // Layered watercolor plaster washes & dry-brush streaks
  paintPigmentBlotches(
    ctx,
    size,
    rand,
    180,
    'rgba(255, 250, 236, 0.20)',
    'rgba(202, 180, 148, 0.14)',
    14,
    48,
  );
  paintDryBrushStreaks(ctx, size, rand, 110, true, 'rgba(130, 108, 84, 0.08)');

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);

  // Warm tea-wash weathering near base
  const botGrad = ctx.createLinearGradient(0, size - 78, 0, size);
  botGrad.addColorStop(0, 'rgba(128, 108, 82, 0)');
  botGrad.addColorStop(1, 'rgba(104, 86, 64, 0.26)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, size - 78, size, 78);

  // Half-timber framing borders with sepia ink edges
  ctx.fillStyle = '#603d26';
  ctx.fillRect(0, 0, size, 24);
  ctx.fillRect(0, size - 24, size, 24);
  ctx.fillRect(0, 0, 24, size);
  ctx.fillRect(size - 24, 0, 24, size);
  drawLooseInkLine(ctx, 24, 24, size - 24, 24, rand, 2.2);
  drawLooseInkLine(ctx, 24, size - 24, size - 24, size - 24, rand, 2.2);
  drawLooseInkLine(ctx, 24, 24, 24, size - 24, rand, 2.2);
  drawLooseInkLine(ctx, size - 24, 24, size - 24, size - 24, rand, 2.2);
  paintDryBrushStreaks(ctx, size, rand, 28, true, 'rgba(38, 24, 16, 0.25)');

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const isBeam = x < 24 || x >= size - 24 || y < 24 || y >= size - 24;
      const grain = Math.sin(x * 0.14 + y * 0.08) * 0.07 + (rand() - 0.5) * 0.09;
      height[i] = isBeam ? 0.9 + grain * 0.4 : 0.44 + grain;
      rough[i] = isBeam ? 0.76 : 0.91;
      const edgeDist = Math.min(x - 24, size - 24 - x, y - 24, size - 24 - y);
      ao[i] = isBeam ? 0.92 : Math.min(1, 0.68 + edgeDist / 56);
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 2.0, anisotropy, 1, 1);
}

function createRoofTiles(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(303);

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);

  const rows = 10;
  const cols = 10;
  const tw = size / cols;
  const th = size / rows;

  ctx.fillStyle = '#5c2419';
  ctx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * tw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * tw + off;
      const y = r * th;
      const red = 186 + Math.round((rand() - 0.5) * 30);
      const green = 80 + Math.round((rand() - 0.5) * 20);
      const blue = 54 + Math.round((rand() - 0.5) * 14);

      const tg = ctx.createLinearGradient(x, y, x, y + th);
      tg.addColorStop(0, `rgb(${red + 18}, ${green + 14}, ${blue + 8})`);
      tg.addColorStop(0.75, `rgb(${red}, ${green}, ${blue})`);
      tg.addColorStop(1, `rgb(${red - 34}, ${green - 20}, ${blue - 12})`);
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 1, tw - 4, th + 2, [0, 0, 15, 15]);
      ctx.fill();

      // Sepia inked scalloped tile edge
      ctx.strokeStyle = 'rgba(42, 26, 20, 0.52)';
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Watercolor sun-bleached cream/moss wash fleck
      if (rand() < 0.24) {
        ctx.fillStyle = rand() > 0.45 ? 'rgba(130, 148, 76, 0.22)' : 'rgba(255, 224, 184, 0.2)';
        ctx.beginPath();
        ctx.ellipse(x + tw * (0.25 + rand() * 0.5), y + th * 0.65, 6 + rand() * 7, 4 + rand() * 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Warm cream gouache ridge highlight
      ctx.fillStyle = 'rgba(255, 224, 188, 0.34)';
      ctx.fillRect(x + 8, y + 4, tw - 16, 4);
    }
  }

  for (let y = 0; y < size; y++) {
    const rowT = (y % th) / th;
    const rowIdx = Math.floor(y / th);
    const off = (rowIdx % 2) * tw * 0.5;
    for (let x = 0; x < size; x++) {
      const colT = ((x + off) % tw) / tw;
      const arch = Math.sin(colT * Math.PI);
      const i = y * size + x;
      height[i] = 0.25 + arch * 0.52 + (1 - rowT) * 0.23;
      rough[i] = 0.6 + (1 - arch) * 0.22;
      ao[i] = 0.58 + rowT * 0.22 + arch * 0.2;
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 2.7, anisotropy, 2, 2);
}

function createMarble(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(404);

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);

  ctx.fillStyle = '#f0e9da';
  ctx.fillRect(0, 0, size, size);
  paintPigmentBlotches(
    ctx,
    size,
    rand,
    90,
    'rgba(255, 252, 244, 0.26)',
    'rgba(182, 186, 200, 0.14)',
    22,
    60,
  );

  // Loose watercolor slate-lavender & ochre veins
  for (let v = 0; v < 30; v++) {
    ctx.strokeStyle =
      v % 3 === 0 ? 'rgba(176, 152, 120, 0.28)' : 'rgba(116, 128, 156, 0.24)';
    ctx.lineWidth = 0.9 + rand() * 2.4;
    ctx.beginPath();
    let vx = rand() * size;
    let vy = 0;
    ctx.moveTo(vx, vy);
    for (let step = 0; step < 12; step++) {
      vx += (rand() - 0.5) * 68;
      vy += size / 11;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // Hand-inked sepia block seams
  const grid = 4;
  const step = size / grid;
  for (let g = 0; g <= grid; g++) {
    drawLooseInkLine(ctx, g * step, 0, g * step, size, rand, 2.2, SEPIA_SOFT);
    drawLooseInkLine(ctx, 0, g * step, size, g * step, rand, 2.2, SEPIA_SOFT);
  }
  ctx.strokeStyle = 'rgba(255, 252, 242, 0.45)';
  ctx.lineWidth = 1.6;
  for (let g = 0; g < grid; g++) {
    for (let r = 0; r < grid; r++) {
      ctx.strokeRect(g * step + 5, r * step + 5, step - 10, step - 10);
    }
  }

  for (let y = 0; y < size; y++) {
    const gy = y % step;
    const ey = Math.min(gy, step - gy);
    for (let x = 0; x < size; x++) {
      const gx = x % step;
      const ex = Math.min(gx, step - gx);
      const seam = Math.min(ex, ey) < 5 ? 0.22 : Math.min(ex, ey) < 9 ? 0.65 : 0.88;
      const i = y * size + x;
      height[i] = seam + (rand() - 0.5) * 0.03;
      rough[i] = seam < 0.5 ? 0.68 : 0.28 + (rand() - 0.5) * 0.05;
      ao[i] = seam < 0.5 ? 0.56 : 0.96;
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 1.8, anisotropy, 2, 2);
}

function createWood(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(505);

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);

  const planks = 8;
  const pw = size / planks;
  for (let p = 0; p < planks; p++) {
    const baseR = 152 + Math.round((rand() - 0.5) * 26);
    const baseG = 104 + Math.round((rand() - 0.5) * 20);
    const baseB = 64 + Math.round((rand() - 0.5) * 14);
    ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    ctx.fillRect(0, p * pw, size, pw);

    // Painted watercolor pigment shift per plank
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 224, 178, 0.14)' : 'rgba(72, 42, 24, 0.14)';
    ctx.beginPath();
    ctx.ellipse(rand() * size, p * pw + pw * 0.5, 90 + rand() * 80, pw * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing hand-inked wood grain lines
    for (let g = 0; g < 18; g++) {
      const gy = p * pw + rand() * pw;
      ctx.strokeStyle =
        rand() > 0.42 ? 'rgba(54, 34, 22, 0.30)' : 'rgba(232, 198, 148, 0.22)';
      ctx.lineWidth = 1.0 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(
        size * 0.33,
        gy + (rand() - 0.5) * 10,
        size * 0.66,
        gy + (rand() - 0.5) * 10,
        size,
        gy,
      );
      ctx.stroke();
    }

    if (rand() > 0.4) {
      const kx = 60 + rand() * (size - 120);
      const ky = p * pw + pw * (0.3 + rand() * 0.4);
      ctx.strokeStyle = 'rgba(48, 30, 18, 0.44)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 14, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(42, 30, 22, 0.7)';
    for (const nx of [18, size - 18]) {
      ctx.beginPath();
      ctx.arc(nx, p * pw + pw * 0.3, 3, 0, Math.PI * 2);
      ctx.arc(nx, p * pw + pw * 0.7, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    drawLooseInkLine(ctx, 0, p * pw, size, p * pw, rand, 2.4, 'rgba(42, 32, 26, 0.68)');
  }

  for (let y = 0; y < size; y++) {
    const py = y % pw;
    const isGap = py < 3.5 || py > pw - 2.5;
    for (let x = 0; x < size; x++) {
      const grain = Math.sin(x * 0.04 + Math.sin(y * 0.35) * 2.2) * 0.09;
      const i = y * size + x;
      height[i] = isGap ? 0.12 : 0.72 + grain;
      rough[i] = isGap ? 0.94 : 0.66 + (rand() - 0.5) * 0.08;
      ao[i] = isGap ? 0.48 : 0.93;
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 2.1, anisotropy, 2, 2);
}

function createBark(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(606);

  ctx.fillStyle = '#5c402c';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);

  for (let s = 0; s < 110; s++) {
    const x = rand() * size;
    const w = 4 + rand() * 14;
    ctx.fillStyle =
      rand() > 0.42 ? 'rgba(54, 34, 22, 0.52)' : 'rgba(138, 106, 76, 0.34)';
    ctx.fillRect(x, 0, w, size);
  }
  paintDryBrushStreaks(ctx, size, rand, 120, false, 'rgba(38, 26, 20, 0.42)');
  paintPigmentBlotches(ctx, size, rand, 44, 'rgba(84, 124, 62, 0.28)', 'rgba(54, 88, 44, 0.22)', 8, 22);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const furrow =
        Math.sin(x * 0.19 + Math.sin(y * 0.05) * 2.8) * 0.34 +
        Math.cos(x * 0.41) * 0.16;
      const i = y * size + x;
      height[i] = 0.5 + furrow;
      rough[i] = 0.92 - Math.max(0, furrow) * 0.14;
      ao[i] = 0.58 + (furrow + 0.5) * 0.42;
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 3.2, anisotropy, 1, 2);
}

function createSkyStone(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(707);

  ctx.fillStyle = '#eceef4';
  ctx.fillRect(0, 0, size, size);
  paintPigmentBlotches(
    ctx,
    size,
    rand,
    80,
    'rgba(255, 250, 238, 0.32)',
    'rgba(164, 186, 218, 0.16)',
    22,
    56,
  );

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);

  // Hand-inked celestial border & compass circle
  ctx.strokeStyle = 'rgba(72, 118, 174, 0.55)';
  ctx.lineWidth = 4.5;
  ctx.strokeRect(14, 14, size - 28, size - 28);
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, size * 0.29, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(66, 180, 238, 0.62)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 42);
  ctx.lineTo(size * 0.5, size - 42);
  ctx.moveTo(42, size * 0.5);
  ctx.lineTo(size - 42, size * 0.5);
  ctx.stroke();

  ctx.fillStyle = 'rgba(72, 198, 250, 0.82)';
  for (const [cx, cy] of [
    [42, 42],
    [size - 42, 42],
    [42, size - 42],
    [size - 42, size - 42],
    [size * 0.5, size * 0.5],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, cx === size * 0.5 ? 16 : 11, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - size * 0.5;
      const dy = y - size * 0.5;
      const r = Math.hypot(dx, dy);
      const ring = Math.abs(r - size * 0.29) < 7;
      const border = x < 20 || x > size - 20 || y < 20 || y > size - 20;
      const cross = (Math.abs(dx) < 5 || Math.abs(dy) < 5) && r > 22 && r < size * 0.42;
      const i = y * size + x;
      height[i] = ring || border || cross ? 0.26 : 0.82 + (rand() - 0.5) * 0.04;
      rough[i] = ring || cross ? 0.18 : 0.36 + (rand() - 0.5) * 0.06;
      ao[i] = ring || border ? 0.58 : 0.96;
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 2.0, anisotropy, 3, 3);
}

function createGrass(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(808);

  // Warm sunlit meadow watercolor base
  ctx.fillStyle = '#6da64a';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);

  paintPigmentBlotches(
    ctx,
    size,
    rand,
    260,
    'rgba(162, 206, 98, 0.24)',
    'rgba(58, 118, 52, 0.22)',
    12,
    42,
  );

  // Loose dry-brush grass blade flicks with occasional warm sepia shadow blades
  for (let i = 0; i < 1200; i++) {
    const bx = rand() * size;
    const by = rand() * size;
    const pick = rand();
    ctx.strokeStyle =
      pick > 0.55
        ? 'rgba(182, 224, 108, 0.40)'
        : pick > 0.12
          ? 'rgba(54, 104, 42, 0.36)'
          : 'rgba(48, 42, 28, 0.28)';
    ctx.lineWidth = 1.2 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + (rand() - 0.5) * 6, by - 7 - rand() * 11);
    ctx.stroke();
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const n = Math.sin(x * 0.17) * Math.cos(y * 0.19) * 0.22 + (rand() - 0.5) * 0.25;
      height[i] = 0.5 + n;
      rough[i] = 0.88 - n * 0.1;
      ao[i] = 0.8 + n * 0.2;
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 1.5, anisotropy, 12, 12);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    4,
    size * 0.5,
    size * 0.5,
    size * 0.48,
  );
  // Cool slate-lavender contact AO wash instead of pure black
  grad.addColorStop(0, 'rgba(46, 50, 74, 0.56)');
  grad.addColorStop(0.55, 'rgba(64, 70, 96, 0.26)');
  grad.addColorStop(1, 'rgba(74, 82, 108, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type EyeBlinkState = 'open' | 'half' | 'closed';

/**
 * Draws an expressive hand-inked anime chibi face onto a 256x256 canvas with crisp sepia
 * eyelashes, layered watercolor irises, double white specular dots, and soft rosy wash/hatch blush.
 */
export function drawChibiFaceCanvas(
  ctx: CanvasRenderingContext2D,
  eyeColorHex = '#2e5da8',
  skinHex = '#ffe2cb',
  blinkState: EyeBlinkState = 'open',
): void {
  const size = ctx.canvas.width || 256;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, size, size);

  const drawEye = (cx: number, isRight: boolean) => {
    const cy = 132;
    const lashDir = isRight ? 1 : -1;

    if (blinkState === 'closed') {
      ctx.strokeStyle = '#2a201a';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 19, Math.PI * 0.14, Math.PI * 0.86);
      ctx.stroke();
      // Delicate corner eyelash flick
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx + lashDir * 17, cy + 12);
      ctx.lineTo(cx + lashDir * 24, cy + 9);
      ctx.stroke();
    } else if (blinkState === 'half') {
      ctx.fillStyle = '#2a201a';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = eyeColorHex;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.arc(cx - 6, cy + 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Sclera highlight behind iris
      ctx.fillStyle = '#fffcf5';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 20, 21, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layered watercolor iris gradient
      const iris = ctx.createLinearGradient(cx, cy - 22, cx, cy + 20);
      iris.addColorStop(0, '#23283d');
      iris.addColorStop(0.45, eyeColorHex);
      iris.addColorStop(1, '#bce8ff');
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, 17, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft lower iris crescent wash
      ctx.fillStyle = 'rgba(255, 252, 240, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 12, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep sepia pupil
      ctx.fillStyle = '#221a1e';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, 7.6, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp upper hand-inked sepia eyelash arch + outer wing flick
      ctx.strokeStyle = '#2a201a';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy + 3, 21.5, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(cx + lashDir * 19, cy - 7);
      ctx.lineTo(cx + lashDir * 27, cy - 13);
      ctx.stroke();

      // Subtle lower lash hint
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy + 1, 19.5, Math.PI * 0.25, Math.PI * 0.75);
      ctx.stroke();

      // Double white gouache specular dots
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 7, cy - 9, 6.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 8, cy + 9, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm sepia eyebrow stroke
    ctx.strokeStyle = '#4c342b';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy - 28, 18, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  };

  drawEye(84, false);
  drawEye(172, true);

  // Soft rosy watercolor wash blush + delicate anime diagonal hatch lines
  for (const bx of [58, 198]) {
    ctx.fillStyle = 'rgba(244, 134, 138, 0.36)';
    ctx.beginPath();
    ctx.ellipse(bx, 162, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(218, 92, 98, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const off of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(bx + off - 3, 166);
      ctx.lineTo(bx + off + 3, 158);
      ctx.stroke();
    }
  }

  // Gentle sepia smile
  ctx.strokeStyle = '#75433b';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 174, 12, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
}

export function createChibiFaceTexture(
  eyeColorHex = '#2e5da8',
  skinHex = '#ffe2cb',
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  drawChibiFaceCanvas(ctx, eyeColorHex, skinHex, 'open');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAsphalt(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(909);

  // Soft watercolor slate-charcoal avenue wash
  ctx.fillStyle = '#5a6070';
  ctx.fillRect(0, 0, size, size);
  paintPigmentBlotches(
    ctx,
    size,
    rand,
    130,
    'rgba(124, 134, 154, 0.16)',
    'rgba(48, 52, 64, 0.18)',
    16,
    46,
  );
  paintDryBrushStreaks(ctx, size, rand, 90, true, 'rgba(38, 42, 52, 0.14)');

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);

  for (let i = 0; i < 3600; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 0.8 + rand() * 2.2;
    const shade = 70 + Math.round(rand() * 44);
    ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 10})`;
    ctx.fillRect(px, py, r, r);
  }

  for (const tx of [size * 0.28, size * 0.72]) {
    const g = ctx.createLinearGradient(tx - 48, 0, tx + 48, 0);
    g.addColorStop(0, 'rgba(32, 36, 48, 0)');
    g.addColorStop(0.5, 'rgba(32, 36, 48, 0.22)');
    g.addColorStop(1, 'rgba(32, 36, 48, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(tx - 48, 0, 96, size);
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const n = (rand() - 0.5) * 0.32 + Math.sin(x * 0.31) * Math.cos(y * 0.29) * 0.08;
      height[i] = 0.5 + n;
      rough[i] = 0.84 - n * 0.14;
      ao[i] = 0.84 + n * 0.16;
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 1.8, anisotropy, 6, 2);
}

function createFlagstone(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(1011);

  ctx.fillStyle = '#9c9282';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);
  height.fill(0.18);
  rough.fill(0.92);
  ao.fill(0.55);

  const rows = 4;
  const cols = 4;
  const cw = size / cols;
  const ch = size / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off + 4;
      const y = r * ch + 4;
      const w = cw - 8;
      const h = ch - 8;
      const base = 216 + Math.round((rand() - 0.5) * 18);
      const warm = Math.round((rand() - 0.3) * 12);
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, `rgb(${base + warm + 10}, ${base + Math.round(warm * 0.6) + 6}, ${base - 4})`);
      grad.addColorStop(1, `rgb(${base + warm - 14}, ${base + Math.round(warm * 0.6) - 14}, ${base - 18})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();

      ctx.strokeStyle = 'rgba(48, 38, 30, 0.44)';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      drawLooseInkLine(ctx, x + 6, y + 6, x + w - 8, y + 6, rand, 1.5, 'rgba(255, 250, 236, 0.45)');

      const ix0 = Math.max(0, Math.floor(x));
      const ix1 = Math.min(size - 1, Math.ceil(x + w));
      const iy0 = Math.max(0, Math.floor(y));
      const iy1 = Math.min(size - 1, Math.ceil(y + h));
      for (let py = iy0; py <= iy1; py++) {
        for (let px = ix0; px <= ix1; px++) {
          const edge = Math.min(px - x, x + w - px, py - y, y + h - py);
          const bevel = Math.min(1, Math.max(0, edge / 10));
          const i = py * size + px;
          height[i] = 0.45 + bevel * 0.45 + (rand() - 0.5) * 0.04;
          rough[i] = 0.6 + (1 - bevel) * 0.18;
          ao[i] = 0.68 + bevel * 0.32;
        }
      }
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 1.9, anisotropy, 4, 4);
}

function createMossStone(size: number, anisotropy: number): ProceduralPBRSet {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(1213);

  ctx.fillStyle = '#536252';
  ctx.fillRect(0, 0, size, size);

  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const ao = new Float32Array(size * size);
  height.fill(0.2);
  rough.fill(0.95);
  ao.fill(0.45);

  const rows = 5;
  const cols = 4;
  const cw = size / cols;
  const ch = size / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.45);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off + 5;
      const y = r * ch + 5;
      const w = cw - 10;
      const h = ch - 10;
      const shade = 134 + Math.round((rand() - 0.5) * 30);
      ctx.fillStyle = `rgb(${shade - 4}, ${shade + 6}, ${shade - 4})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 10);
      ctx.fill();

      ctx.strokeStyle = 'rgba(38, 32, 26, 0.52)';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      for (let m = 0; m < 4; m++) {
        ctx.fillStyle = rand() > 0.4 ? 'rgba(72, 132, 62, 0.40)' : 'rgba(104, 158, 78, 0.28)';
        ctx.beginPath();
        ctx.ellipse(
          x + rand() * w,
          y + (m === 0 ? 4 : rand() * h),
          10 + rand() * 18,
          6 + rand() * 12,
          rand() * Math.PI,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      const ix0 = Math.max(0, Math.floor(x));
      const ix1 = Math.min(size - 1, Math.ceil(x + w));
      const iy0 = Math.max(0, Math.floor(y));
      const iy1 = Math.min(size - 1, Math.ceil(y + h));
      for (let py = iy0; py <= iy1; py++) {
        for (let px = ix0; px <= ix1; px++) {
          const edge = Math.min(px - x, x + w - px, py - y, y + h - py);
          const bevel = Math.min(1, Math.max(0, edge / 12));
          const i = py * size + px;
          height[i] = 0.35 + bevel * 0.58 + (rand() - 0.5) * 0.1;
          rough[i] = 0.84 - bevel * 0.1;
          ao[i] = 0.54 + bevel * 0.44;
        }
      }
    }
  }

  return finalizePBR(canvas, height, rough, ao, size, 2.8, anisotropy, 2, 2);
}

/**
 * Generates a tileable 256x256 cold-press watercolor paper grain texture as a data URL
 * for the subtle multiply screen overlay (zero external assets).
 */
export function createPaperGrainDataUrl(): string {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(4242);

  ctx.fillStyle = '#fbf7ee';
  ctx.fillRect(0, 0, size, size);

  // Fine cold-press dimple grain
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const wave =
        Math.sin(x * 0.42 + y * 0.13) * 0.35 +
        Math.cos(x * 0.19 - y * 0.47) * 0.35 +
        (rand() - 0.5) * 1.1;
      const shade = Math.max(205, Math.min(255, Math.round(240 + wave * 16)));
      const p = (y * size + x) * 4;
      data[p] = shade;
      data[p + 1] = Math.max(198, shade - 4);
      data[p + 2] = Math.max(185, shade - 12);
      data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Tiny subtle paper fibers
  paintDryBrushStreaks(ctx, size, rand, 65, true, 'rgba(92, 74, 54, 0.08)');
  paintDryBrushStreaks(ctx, size, rand, 45, false, 'rgba(92, 74, 54, 0.07)');

  return canvas.toDataURL('image/png');
}

/**
 * Generates a crisp hand-inked signboard / billboard texture using Canvas2D.
 * Keeps lettering high-contrast sans-serif for instant readability.
 */
export function createSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  fgHex = '#fff8eb',
  accentHex = '#f5c851',
): THREE.CanvasTexture {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(title.length * 97 + subtitle.length * 31);

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle watercolor pigment variation across signboard
  paintPigmentBlotches(
    ctx,
    w,
    rand,
    18,
    'rgba(255, 248, 224, 0.08)',
    'rgba(28, 20, 14, 0.14)',
    22,
    60,
  );

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Inner delicate sepia sketchbook framing lines
  drawLooseInkLine(ctx, 20, 20, w - 20, 20, rand, 2.0, 'rgba(42, 32, 26, 0.42)');
  drawLooseInkLine(ctx, 20, h - 20, w - 20, h - 20, rand, 2.0, 'rgba(42, 32, 26, 0.42)');

  ctx.fillStyle = fgHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 52px "Segoe Print", "Bradley Hand", "Trebuchet MS", sans-serif';
  ctx.fillText(title, w * 0.5, subtitle ? h * 0.42 : h * 0.52);

  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = '600 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, w * 0.5, h * 0.74);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a crisp watercolor route map & tourist board graphic.
 */
export function createRouteMapTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(777);

  ctx.fillStyle = '#f9f3e6';
  ctx.fillRect(0, 0, size, size);
  paintPigmentBlotches(
    ctx,
    size,
    rand,
    24,
    'rgba(255, 250, 236, 0.25)',
    'rgba(182, 162, 132, 0.14)',
    18,
    46,
  );
  ctx.strokeStyle = '#2a201a';
  ctx.lineWidth = 7;
  ctx.strokeRect(6, 6, size - 12, size - 12);

  ctx.fillStyle = '#2f6ea6';
  ctx.fillRect(10, 10, size - 20, 42);
  ctx.fillStyle = '#fff8eb';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ENGLISH WORLD MAP', size * 0.5, 38);

  ctx.strokeStyle = '#5c4938';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(40, 185);
  ctx.lineTo(216, 185);
  ctx.moveTo(128, 70);
  ctx.lineTo(128, 185);
  ctx.moveTo(64, 128);
  ctx.lineTo(205, 128);
  ctx.stroke();

  const pins: Array<[number, number, string, string]> = [
    [128, 74, '#38bdf8', 'SKY'],
    [128, 128, '#d99a32', 'VLG'],
    [60, 128, '#7a6cb0', 'ACD'],
    [206, 128, '#3b7a57', 'FOR'],
    [90, 185, '#c95f4a', 'CTY'],
  ];
  for (const [px, py, col, lbl] of pins) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a201a';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = '#2a201a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(lbl, px, py + 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTextureLibrary(anisotropy: number): TextureLibrary {
  const size = 512;
  const cobble = createCobble(size, anisotropy);
  const plaster = createPlaster(size, anisotropy);
  const roof = createRoofTiles(size, anisotropy);
  const marble = createMarble(size, anisotropy);
  const wood = createWood(size, anisotropy);
  const bark = createBark(size, anisotropy);
  const skyStone = createSkyStone(size, anisotropy);
  const grass = createGrass(size, anisotropy);
  const asphalt = createAsphalt(size, anisotropy);
  const flagstone = createFlagstone(size, anisotropy);
  const mossStone = createMossStone(size, anisotropy);
  const contactShadow = createContactShadowTexture();

  const sets = [
    cobble,
    plaster,
    roof,
    marble,
    wood,
    bark,
    skyStone,
    grass,
    asphalt,
    flagstone,
    mossStone,
  ];
  return {
    cobble,
    plaster,
    roof,
    marble,
    wood,
    bark,
    skyStone,
    grass,
    asphalt,
    flagstone,
    mossStone,
    contactShadow,
    dispose: () => {
      for (const s of sets) {
        s.map.dispose();
        s.normalMap.dispose();
        s.roughnessMap.dispose();
        s.aoMap.dispose();
      }
      contactShadow.dispose();
    },
  };
}

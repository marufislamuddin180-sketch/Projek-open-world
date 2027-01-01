import * as THREE from 'three';
import {
  createSignTexture,
  createRouteMapTexture,
  type TextureLibrary,
} from '../engine/textures';
import { createWaterMaterial, type WaterMaterialController } from '../engine/shaders';

export type DisposableList = Array<{ dispose: () => void }>;

function track<T extends { dispose: () => void }>(list: DisposableList, obj: T): T {
  list.push(obj);
  return obj;
}

function makeClockFaceTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff9ec';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d5a80';
  ctx.lineWidth = 12;
  ctx.stroke();

  // Tick marks
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 86 : 96;
    const r1 = 110;
    ctx.strokeStyle = i % 3 === 0 ? '#1e293b' : '#475569';
    ctx.lineWidth = i % 3 === 0 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    ctx.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNoticeBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#735035';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#9c6e46';
  ctx.fillRect(10, 10, 236, 172);
  const notes = [
    [22, 22, 64, 72, '#fef3c7'],
    [98, 28, 58, 66, '#e0f2fe'],
    [168, 20, 68, 78, '#fce7f3'],
    [34, 106, 84, 58, '#dcfce7'],
    [132, 110, 96, 56, '#fff8eb'],
  ] as const;
  for (const [x, y, w, h, col] of notes) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(51,65,85,0.45)';
    for (let ly = 20; ly < h - 10; ly += 10) {
      ctx.fillRect(x + 8, y + ly, w - 16, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChalkboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#264438';
  ctx.fillRect(0, 0, 256, 144);
  ctx.fillStyle = 'rgba(248,250,252,0.92)';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Grammar Note', 20, 36);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(253,224,71,0.9)';
  ctx.fillText('Subject + Verb + Object', 20, 72);
  ctx.fillStyle = 'rgba(248,250,252,0.82)';
  ctx.fillText('"She reads a book."', 20, 106);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =========================================================================
// HARMONY VILLAGE COMPOSITE BUILDERS
// =========================================================================

export function buildVillageGroceryMarket(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.cobble.map,
      normalMap: tex.cobble.normalMap,
      roughness: 0.85,
    }),
  );
  const wallMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xf7ecd8,
      map: tex.plaster.map,
      normalMap: tex.plaster.normalMap,
      roughness: 0.82,
    }),
  );
  const roofMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xbf5b42,
      map: tex.roof.map,
      normalMap: tex.roof.normalMap,
      roughness: 0.65,
    }),
  );
  const woodMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.wood.map,
      normalMap: tex.wood.normalMap,
      roughness: 0.78,
    }),
  );
  const awningA = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xd94f43, roughness: 0.82 }),
  );
  const awningB = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xfff6e5, roughness: 0.85 }),
  );
  const winMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffe4a1,
      emissive: 0xffb347,
      emissiveIntensity: 0.8,
      roughness: 0.16,
      metalness: 0.2,
    }),
  );

  // Foundation plinth buried 0.45m downward
  const plinth = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(6.2, 1.05, 4.4)),
    stoneMat,
  );
  plinth.position.y = 0.08;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(5.8, 3.3, 3.8)),
    wallMat,
  );
  body.position.set(0, 2.25, -0.2);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Gabled overhanging roof
  const rShape = new THREE.Shape();
  rShape.moveTo(-3.4, 0);
  rShape.lineTo(0, 1.9);
  rShape.lineTo(3.4, 0);
  rShape.closePath();
  const rGeo = track(
    disposables,
    new THREE.ExtrudeGeometry(rShape, {
      depth: 4.7,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.1,
      bevelSegments: 2,
    }),
  );
  rGeo.translate(0, 0, -2.35);
  const roof = new THREE.Mesh(rGeo, roofMat);
  roof.position.set(0, 3.85, -0.2);
  roof.castShadow = true;
  g.add(roof);

  // Shopfront window & wooden door
  const win = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(2.8, 1.5, 0.18)),
    winMat,
  );
  win.position.set(-0.9, 1.9, 1.72);
  const door = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(1.15, 2.1, 0.2)),
    woodMat,
  );
  door.position.set(1.65, 1.65, 1.72);
  g.add(win, door);

  // Extended striped cloth awning supported by front posts
  const stripes = 8;
  const sw = 6.0 / stripes;
  for (let i = 0; i < stripes; i++) {
    const s = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(sw, 0.1, 1.8)),
      i % 2 === 0 ? awningA : awningB,
    );
    s.position.set(-3.0 + sw * (i + 0.5), 2.88, 2.4);
    s.rotation.x = 0.26;
    s.castShadow = true;
    g.add(s);
  }
  for (const px of [-2.8, 2.8]) {
    const post = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(0.16, 2.6, 0.16)),
      woodMat,
    );
    post.position.set(px, 1.35, 3.15);
    post.castShadow = true;
    g.add(post);
  }

  // Timber display counter + colorful produce crates & wicker baskets
  const counter = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(3.4, 0.85, 0.9)),
    woodMat,
  );
  counter.position.set(-0.85, 0.45, 2.35);
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  const produceColors = [0xfb923c, 0xef4444, 0x84cc16, 0xfacc15];
  const crateGeo = track(disposables, new THREE.BoxGeometry(0.68, 0.34, 0.56));
  const fruitGeo = track(disposables, new THREE.SphereGeometry(0.13, 8, 8));
  for (let i = 0; i < 4; i++) {
    const cx = -2.0 + i * 0.78;
    const crate = new THREE.Mesh(crateGeo, woodMat);
    crate.position.set(cx, 1.02, 2.35);
    g.add(crate);
    const fMat = track(
      disposables,
      new THREE.MeshStandardMaterial({ color: produceColors[i], roughness: 0.55 }),
    );
    for (let f = 0; f < 3; f++) {
      const fruit = new THREE.Mesh(fruitGeo, fMat);
      fruit.position.set(cx + (f - 1) * 0.16, 1.24, 2.35 + (f % 2 === 0 ? 0.06 : -0.06));
      g.add(fruit);
    }
  }

  // Hanging Signboard
  const signTex = track(
    disposables,
    createSignTexture('VILLAGE MARKET', 'FRESH FRUITS & BREAD', '#3c2a1e', '#fff6e5', '#f5c851'),
  );
  const signMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 }),
  );
  const signBoard = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(3.2, 0.85, 0.12)),
    signMat,
  );
  signBoard.position.set(0, 3.65, 2.08);
  g.add(signBoard);

  return g;
}

export function buildGuideKiosk(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.wood.map, roughness: 0.78 }),
  );
  const roofMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x3b63a8, roughness: 0.52 }),
  );
  const boardTex = track(disposables, makeNoticeBoardTexture());
  const boardMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.8 }),
  );
  const glowMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffefc2,
      emissive: 0xffab38,
      emissiveIntensity: 1.4,
    }),
  );

  for (const sx of [-0.92, 0.92]) {
    const post = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(0.18, 2.85, 0.18)),
      woodMat,
    );
    post.position.set(sx, 1.35, 0);
    post.castShadow = true;
    g.add(post);
  }
  const board = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(1.9, 1.32, 0.14)),
    boardMat,
  );
  board.position.set(0, 1.52, 0);
  board.castShadow = true;
  g.add(board);

  const roof = new THREE.Mesh(
    track(disposables, new THREE.ConeGeometry(1.55, 0.72, 4)),
    roofMat,
  );
  roof.rotation.y = Math.PI * 0.25;
  roof.scale.set(1.25, 1, 0.72);
  roof.position.set(0, 2.95, 0);
  roof.castShadow = true;
  g.add(roof);

  const lamp = new THREE.Mesh(
    track(disposables, new THREE.SphereGeometry(0.14, 8, 8)),
    glowMat,
  );
  lamp.position.set(0, 2.48, 0.42);
  g.add(lamp);

  return g;
}

export function buildVillageWell(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.cobble.map,
      normalMap: tex.cobble.normalMap,
      roughness: 0.85,
    }),
  );
  const woodMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.wood.map, roughness: 0.78 }),
  );
  const roofMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xb8543d, roughness: 0.68 }),
  );

  const wall = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(1.05, 1.15, 1.05, 12)),
    stoneMat,
  );
  wall.position.y = 0.45;
  wall.castShadow = true;
  wall.receiveShadow = true;
  const water = new THREE.Mesh(
    track(disposables, new THREE.CircleGeometry(0.84, 16)),
    track(
      disposables,
      new THREE.MeshStandardMaterial({ color: 0x228be6, roughness: 0.14, metalness: 0.2 }),
    ),
  );
  water.rotation.x = -Math.PI * 0.5;
  water.position.y = 0.82;
  g.add(wall, water);

  for (const sx of [-0.95, 0.95]) {
    const p = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(0.14, 2.0, 0.14)),
      woodMat,
    );
    p.position.set(sx, 1.85, 0);
    p.castShadow = true;
    g.add(p);
  }
  const roof = new THREE.Mesh(
    track(disposables, new THREE.ConeGeometry(1.55, 1.0, 4)),
    roofMat,
  );
  roof.rotation.y = Math.PI * 0.25;
  roof.position.y = 3.15;
  roof.castShadow = true;
  g.add(roof);

  return g;
}

export function buildCrossroadsSignpost(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.wood.map, roughness: 0.78 }),
  );
  const post = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(0.1, 0.13, 3.1, 8)),
    woodMat,
  );
  post.position.y = 1.5;
  post.castShadow = true;
  g.add(post);

  const arms: Array<{ text: string; bg: string; yaw: number; y: number }> = [
    { text: 'ACADEMY ←', bg: '#3b5998', yaw: Math.PI * 0.5, y: 2.75 },
    { text: 'FOREST →', bg: '#2f6e44', yaw: -Math.PI * 0.5, y: 2.35 },
    { text: 'MODERN CITY ↓', bg: '#b8543d', yaw: -Math.PI * 0.22, y: 1.95 },
  ];
  for (const a of arms) {
    const sTex = track(
      disposables,
      createSignTexture(a.text, '', a.bg, '#fff8eb', '#fde047'),
    );
    const mat = track(
      disposables,
      new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.55 }),
    );
    const arm = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(1.7, 0.36, 0.08)),
      mat,
    );
    arm.rotation.y = a.yaw;
    arm.position.set(Math.sin(a.yaw) * 0.05, a.y, Math.cos(a.yaw) * 0.05);
    arm.castShadow = true;
    g.add(arm);
  }
  return g;
}

export function buildBuntingRing(
  radius: number,
  poleCount: number,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const poleMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.8 }),
  );
  const ropeMat = track(
    disposables,
    new THREE.MeshBasicMaterial({ color: 0x5c4033 }),
  );
  const flagPalette = [0xf59e0b, 0xe05d4f, 0x38bdf8, 0xfef08a, 0x22c55e];
  const poleGeo = track(disposables, new THREE.CylinderGeometry(0.08, 0.11, 4.4, 8));
  const flagGeo = track(disposables, new THREE.ConeGeometry(0.24, 0.44, 3));
  flagGeo.rotateX(Math.PI);

  const pts: Array<THREE.Vector3 | null> = [];
  for (let i = 0; i < poleCount; i++) {
    const a = (i / poleCount) * Math.PI * 2 + 0.32;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    // Leave wide unobstructed corridors along North stairway apron AND South spawn camera lane
    const inNorthCorridor = z < -7 && Math.abs(x) < 10;
    const inSouthCorridor = z > 7 && Math.abs(x) < 10;
    if (inNorthCorridor || inSouthCorridor) {
      pts.push(null);
      continue;
    }
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, 2.15, z);
    pole.castShadow = true;
    g.add(pole);
    pts.push(new THREE.Vector3(x, 4.1, z));
  }

  for (let i = 0; i < poleCount; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % poleCount];
    if (!p0 || !p1) continue;
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    mid.y -= 0.72;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
    const tubeGeo = track(disposables, new THREE.TubeGeometry(curve, 12, 0.025, 4, false));
    g.add(new THREE.Mesh(tubeGeo, ropeMat));

    const flags = 6;
    for (let f = 1; f < flags; f++) {
      const fp = curve.getPoint(f / flags);
      const fm = track(
        disposables,
        new THREE.MeshStandardMaterial({
          color: flagPalette[(i + f) % flagPalette.length],
          roughness: 0.7,
        }),
      );
      const flag = new THREE.Mesh(flagGeo, fm);
      flag.position.set(fp.x, fp.y - 0.22, fp.z);
      g.add(flag);
    }
  }
  return g;
}

export function buildGardenPlot(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.wood.map, roughness: 0.8 }),
  );
  const soilMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.95 }),
  );
  const frame = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(3.2, 0.42, 1.8)),
    woodMat,
  );
  frame.position.y = 0.21;
  frame.castShadow = true;
  frame.receiveShadow = true;
  const soil = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(2.9, 0.44, 1.5)),
    soilMat,
  );
  soil.position.y = 0.22;
  g.add(frame, soil);

  const leafMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x4ca644, roughness: 0.78 }),
  );
  const vegGeo = track(disposables, new THREE.DodecahedronGeometry(0.22, 0));
  for (let r = -0.36; r <= 0.36; r += 0.72) {
    for (let cx = -1.0; cx <= 1.0; cx += 0.5) {
      const bush = new THREE.Mesh(vegGeo, leafMat);
      bush.position.set(cx, 0.52, r);
      g.add(bush);
    }
  }
  return g;
}

export function buildHayBaleAndCart(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const hayMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xdcb452, roughness: 0.92 }),
  );
  const woodMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.wood.map, roughness: 0.8 }),
  );
  const bale = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(0.58, 0.58, 1.1, 12)),
    hayMat,
  );
  bale.rotation.z = Math.PI * 0.5;
  bale.position.set(-1.3, 0.56, 0.3);
  bale.castShadow = true;
  const bale2 = bale.clone();
  bale2.position.set(-0.9, 0.56, -0.75);
  bale2.rotation.y = 0.45;
  g.add(bale, bale2);

  // Wooden farm cart
  const bed = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(2.0, 0.55, 1.2)),
    woodMat,
  );
  bed.position.set(1.2, 0.72, 0);
  bed.castShadow = true;
  g.add(bed);
  const wheelGeo = track(disposables, new THREE.CylinderGeometry(0.45, 0.45, 0.14, 12));
  wheelGeo.rotateX(Math.PI * 0.5);
  for (const sz of [-0.66, 0.66]) {
    const w = new THREE.Mesh(wheelGeo, woodMat);
    w.position.set(1.2, 0.45, sz);
    g.add(w);
  }
  return g;
}

// =========================================================================
// KNOWLEDGE ACADEMY COMPOSITE BUILDERS
// =========================================================================

export function buildAcademyGrandLibrary(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.marble.map,
      normalMap: tex.marble.normalMap,
      roughness: 0.36,
      metalness: 0.05,
    }),
  );
  const slateMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x3b5885,
      roughness: 0.45,
      metalness: 0.16,
    }),
  );
  const goldMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.25, metalness: 0.85 }),
  );
  const winMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xfce7a6,
      emissive: 0xffc04d,
      emissiveIntensity: 0.72,
      roughness: 0.15,
      metalness: 0.25,
    }),
  );
  const woodMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.72 }),
  );

  // Stepped marble podium buried 0.5m below terrain
  const pod1 = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(19.2, 1.0, 11.4)),
    marbleMat,
  );
  pod1.position.y = 0.05;
  pod1.receiveShadow = true;
  const pod2 = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(17.8, 0.45, 9.8)),
    marbleMat,
  );
  pod2.position.y = 0.76;
  pod2.receiveShadow = true;
  g.add(pod1, pod2);

  // Main library hall body
  const hall = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(16.4, 6.2, 7.6)),
    marbleMat,
  );
  hall.position.set(0, 4.05, -0.6);
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  // 6 grand fluted columns along south portico
  const colGeo = track(disposables, new THREE.CylinderGeometry(0.38, 0.45, 5.7, 14));
  const capGeo = track(disposables, new THREE.BoxGeometry(1.1, 0.34, 1.1));
  for (const cx of [-6.4, -3.8, -1.3, 1.3, 3.8, 6.4]) {
    const col = new THREE.Mesh(colGeo, marbleMat);
    col.position.set(cx, 3.82, 4.15);
    col.castShadow = true;
    const cap = new THREE.Mesh(capGeo, marbleMat);
    cap.position.set(cx, 6.72, 4.15);
    const base = new THREE.Mesh(capGeo, marbleMat);
    base.position.set(cx, 1.08, 4.15);
    g.add(col, cap, base);
  }

  // Tall arched leaded-glass windows
  const winGeo = track(disposables, new THREE.BoxGeometry(1.35, 3.2, 0.16));
  for (const wx of [-5.2, -2.6, 2.6, 5.2]) {
    const w = new THREE.Mesh(winGeo, winMat);
    w.position.set(wx, 4.1, 3.25);
    g.add(w);
  }
  // Double mahogany entrance doors
  const door = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(2.1, 3.1, 0.22)),
    woodMat,
  );
  door.position.set(0, 2.55, 3.26);
  g.add(door);

  // Entablature & sloped slate roof
  const beam = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(17.6, 0.72, 9.8)),
    marbleMat,
  );
  beam.position.set(0, 7.22, 0.25);
  beam.castShadow = true;
  g.add(beam);

  const roof = new THREE.Mesh(
    track(disposables, new THREE.ConeGeometry(11.6, 2.9, 4)),
    slateMat,
  );
  roof.rotation.y = Math.PI * 0.25;
  roof.scale.set(1.22, 1.0, 0.76);
  roof.position.set(0, 9.0, -0.1);
  roof.castShadow = true;
  g.add(roof);

  // Central clock gable pediment + cupola dome lantern
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-4.8, 0);
  pedShape.lineTo(0, 2.1);
  pedShape.lineTo(4.8, 0);
  pedShape.closePath();
  const pedGeo = track(
    disposables,
    new THREE.ExtrudeGeometry(pedShape, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08 }),
  );
  const pediment = new THREE.Mesh(pedGeo, marbleMat);
  pediment.position.set(0, 7.5, 4.35);
  pediment.castShadow = true;
  g.add(pediment);

  const domeBase = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(1.5, 1.65, 1.4, 16)),
    marbleMat,
  );
  domeBase.position.set(0, 10.6, -0.1);
  const dome = new THREE.Mesh(
    track(disposables, new THREE.SphereGeometry(1.55, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    slateMat,
  );
  dome.position.set(0, 11.2, -0.1);
  const finial = new THREE.Mesh(
    track(disposables, new THREE.OctahedronGeometry(0.32, 0)),
    goldMat,
  );
  finial.position.set(0, 13.05, -0.1);
  g.add(domeBase, dome, finial);

  const signTex = track(
    disposables,
    createSignTexture('GRAND LIBRARY', 'KNOWLEDGE ACADEMY', '#243b5e', '#fff8eb', '#f5c851'),
  );
  const sign = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(5.2, 1.15, 0.16)),
    track(disposables, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })),
  );
  sign.position.set(0, 7.22, 5.2);
  g.add(sign);

  return g;
}

export function buildAcademyObservatory(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.marble.map, roughness: 0.42 }),
  );
  const domeMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x355c7d, roughness: 0.36, metalness: 0.32 }),
  );
  const brassMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xe6b64c, roughness: 0.25, metalness: 0.85 }),
  );

  // Cylinder tower buried 0.5m
  const base = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(4.4, 4.7, 1.2, 16)),
    marbleMat,
  );
  base.position.y = 0.1;
  const shaft = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(4.0, 4.2, 6.2, 16)),
    marbleMat,
  );
  shaft.position.y = 3.7;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  const gallery = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(4.5, 4.3, 0.45, 16)),
    marbleMat,
  );
  gallery.position.y = 6.9;
  const dome = new THREE.Mesh(
    track(disposables, new THREE.SphereGeometry(4.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    domeMat,
  );
  dome.position.y = 7.05;
  dome.castShadow = true;
  g.add(base, shaft, gallery, dome);

  // Emerging brass telescope tube
  const scope = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(0.32, 0.48, 4.2, 12)),
    brassMat,
  );
  scope.position.set(2.4, 9.6, 0.6);
  scope.rotation.z = -Math.PI * 0.28;
  scope.castShadow = true;
  g.add(scope);

  // Outdoor chalkboard easel in front
  const boardTex = track(disposables, makeChalkboardTexture());
  const board = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(2.2, 1.25, 0.12)),
    track(disposables, new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.72 })),
  );
  board.position.set(5.3, 1.45, 2.2);
  board.rotation.y = Math.PI * 0.35;
  const easelL = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(0.1, 1.85, 0.1)),
    track(disposables, new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.8 })),
  );
  easelL.position.set(5.1, 0.9, 1.75);
  const easelR = easelL.clone();
  easelR.position.set(5.5, 0.9, 2.65);
  g.add(board, easelL, easelR);

  return g;
}

export function buildAcademyStudyCloister(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.marble.map, roughness: 0.38 }),
  );
  const roofMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x456990, roughness: 0.52 }),
  );
  const woodMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.wood.map, roughness: 0.74 }),
  );

  // Floor pad
  const floor = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(11.6, 0.35, 5.2)),
    marbleMat,
  );
  floor.position.y = 0.05;
  floor.receiveShadow = true;
  g.add(floor);

  // Back wall & open front colonnade
  const back = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(11.0, 3.8, 0.55)),
    marbleMat,
  );
  back.position.set(0, 2.1, 2.25);
  back.castShadow = true;
  g.add(back);

  const colGeo = track(disposables, new THREE.CylinderGeometry(0.24, 0.28, 3.8, 12));
  for (const cx of [-4.8, -1.6, 1.6, 4.8]) {
    const col = new THREE.Mesh(colGeo, marbleMat);
    col.position.set(cx, 2.1, -2.0);
    col.castShadow = true;
    g.add(col);
  }
  const roof = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(12.2, 0.45, 5.8)),
    roofMat,
  );
  roof.position.set(0, 4.18, 0.1);
  roof.castShadow = true;
  g.add(roof);

  // 3 Wooden study desks with stacked books
  const bookColors = [0xd94f43, 0x3b82f6, 0x16a34a];
  for (let i = 0; i < 3; i++) {
    const dx = -3.2 + i * 3.2;
    const desk = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(1.9, 0.72, 0.9)),
      woodMat,
    );
    desk.position.set(dx, 0.58, 0.4);
    desk.castShadow = true;
    g.add(desk);
    const book = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(0.38, 0.12, 0.28)),
      track(
        disposables,
        new THREE.MeshStandardMaterial({ color: bookColors[i], roughness: 0.65 }),
      ),
    );
    book.position.set(dx + 0.35, 1.0, 0.4);
    g.add(book);
  }

  return g;
}

export function buildAcademyGateAndWalls(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.marble.map, roughness: 0.45 }),
  );
  const ironMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x2c3645, roughness: 0.42, metalness: 0.78 }),
  );

  const addWall = (x: number, z: number, lenX: number, lenZ: number) => {
    const base = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(lenX, 1.35, lenZ)),
      marbleMat,
    );
    base.position.set(x, 0.45, z);
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
    // Iron fence railing on top
    const rail = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(lenX > lenZ ? lenX : 0.12, 0.1, lenZ > lenX ? lenZ : 0.12)),
      ironMat,
    );
    rail.position.set(x, 1.75, z);
    g.add(rail);
  };

  addWall(-50.1, -22.2, 36.2, 0.8); // North
  addWall(-50.1, 14.2, 36.2, 0.8); // South
  addWall(-68.0, -4.0, 0.8, 36.4); // West
  addWall(-32.2, -15.2, 0.8, 14.0); // East north
  addWall(-32.2, 7.2, 0.8, 14.0); // East south

  // Corner piers
  const pierGeo = track(disposables, new THREE.BoxGeometry(1.3, 2.5, 1.3));
  for (const [px, pz] of [
    [-68.0, -22.2],
    [-32.2, -22.2],
    [-68.0, 14.2],
    [-32.2, 14.2],
  ]) {
    const pier = new THREE.Mesh(pierGeo, marbleMat);
    pier.position.set(px, 1.15, pz);
    pier.castShadow = true;
    g.add(pier);
  }

  // Twin marble entrance gate pillars at (-32.2, -8.2) & (-32.2, 0.2)
  const gatePillarGeo = track(disposables, new THREE.BoxGeometry(1.5, 5.2, 1.5));
  for (const gz of [-8.2, 0.2]) {
    const p = new THREE.Mesh(gatePillarGeo, marbleMat);
    p.position.set(-32.2, 2.4, gz);
    p.castShadow = true;
    const cap = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(1.85, 0.45, 1.85)),
      marbleMat,
    );
    cap.position.set(-32.2, 5.15, gz);
    g.add(p, cap);
  }
  const archTop = new THREE.Mesh(
    track(disposables, new THREE.TorusGeometry(4.2, 0.2, 8, 28, Math.PI)),
    ironMat,
  );
  archTop.rotation.y = Math.PI * 0.5;
  archTop.scale.set(1, 0.45, 1);
  archTop.position.set(-32.2, 5.1, -4.0);
  g.add(archTop);

  const signTex = track(
    disposables,
    createSignTexture('KNOWLEDGE ACADEMY', 'AKADEMI PENGETAHUAN', '#243b5e', '#fff8eb', '#f5c851'),
  );
  const sign = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(0.18, 0.95, 4.4)),
    track(disposables, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })),
  );
  sign.position.set(-32.2, 6.2, -4.0);
  g.add(sign);

  return g;
}

export function buildArmillaryMonument(
  tex: TextureLibrary,
  disposables: DisposableList,
): { group: THREE.Group; outerRing: THREE.Mesh; innerRing: THREE.Mesh; water: WaterMaterialController } {
  const group = new THREE.Group();
  const marbleMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.marble.map, roughness: 0.34 }),
  );
  const bronzeMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xdca542, roughness: 0.24, metalness: 0.88 }),
  );

  const basin = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(2.55, 2.75, 0.72, 8)),
    marbleMat,
  );
  basin.position.y = 0.28;
  basin.receiveShadow = true;
  group.add(basin);

  const water = createWaterMaterial({ shallowColor: 0x7dd3fc, deepColor: 0x2563a8, isFountain: true });
  track(disposables, water.material);
  const waterDisc = new THREE.Mesh(
    track(disposables, new THREE.CircleGeometry(2.2, 16)),
    water.material,
  );
  waterDisc.rotation.x = -Math.PI * 0.5;
  waterDisc.position.y = 0.66;
  group.add(waterDisc);

  const ped = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(0.38, 0.56, 1.85, 12)),
    marbleMat,
  );
  ped.position.y = 1.4;
  ped.castShadow = true;
  group.add(ped);

  const outerRing = new THREE.Mesh(
    track(disposables, new THREE.TorusGeometry(1.15, 0.08, 10, 32)),
    bronzeMat,
  );
  outerRing.position.y = 3.25;
  outerRing.castShadow = true;
  const innerRing = new THREE.Mesh(
    track(disposables, new THREE.TorusGeometry(0.84, 0.07, 10, 28)),
    bronzeMat,
  );
  innerRing.position.y = 3.25;
  const core = new THREE.Mesh(
    track(disposables, new THREE.OctahedronGeometry(0.28, 1)),
    track(
      disposables,
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.2,
      }),
    ),
  );
  core.position.y = 3.25;
  group.add(outerRing, innerRing, core);

  return { group, outerRing, innerRing, water };
}

// =========================================================================
// MODERN CITY (WARM PASTEL EUROPEAN / GHIBLI) BUILDERS
// =========================================================================

export interface CityBuildingOpts {
  width: number;
  depth: number;
  floors: number;
  wallColor: number;
  roofColor: number;
  awningColor: number;
  signTitle: string;
  signSub: string;
  hasBalconies?: boolean;
  roofProp?: 'ac' | 'tank' | 'billboard' | 'pergola';
}

export function buildCityBuilding(
  tex: TextureLibrary,
  opts: CityBuildingOpts,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const floorH = 2.9;
  const totalH = opts.floors * floorH;

  const plinthMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xded6c8, map: tex.flagstone.map, roughness: 0.78 }),
  );
  const wallMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: opts.wallColor, roughness: 0.82 }),
  );
  const trimMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.68 }),
  );
  const roofMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: opts.roofColor, roughness: 0.56, metalness: 0.12 }),
  );
  const awningA = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: opts.awningColor, roughness: 0.8 }),
  );
  const ironMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 }),
  );
  const shopGlow = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffebb8,
      emissive: 0xffb347,
      emissiveIntensity: 0.62,
      roughness: 0.16,
      metalness: 0.18,
    }),
  );
  const upperWinMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xc2e2f7,
      roughness: 0.18,
      metalness: 0.35,
    }),
  );

  // Foundation plinth buried 0.5m below road/sidewalk
  const plinth = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(opts.width + 0.35, 1.0, opts.depth + 0.35)),
    plinthMat,
  );
  plinth.position.y = 0.0;
  plinth.receiveShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(opts.width, totalH, opts.depth)),
    wallMat,
  );
  body.position.y = 0.5 + totalH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Cornice horizontal moldings between levels
  for (let f = 1; f <= opts.floors; f++) {
    const cornice = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(opts.width + 0.38, 0.24, opts.depth + 0.38)),
      trimMat,
    );
    cornice.position.y = 0.5 + f * floorH;
    g.add(cornice);
  }

  // Ground-floor recessed storefront window + door + striped awning (front = +Z)
  const fz = opts.depth * 0.5;
  const shopWin = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(opts.width * 0.48, 1.75, 0.16)),
    shopGlow,
  );
  shopWin.position.set(-opts.width * 0.14, 1.7, fz + 0.04);
  const door = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(1.18, 2.15, 0.18)),
    track(disposables, new THREE.MeshStandardMaterial({ color: 0x5d4030, roughness: 0.72 })),
  );
  door.position.set(opts.width * 0.26, 1.55, fz + 0.04);
  g.add(shopWin, door);

  const stripes = 7;
  const sw = (opts.width - 0.8) / stripes;
  for (let i = 0; i < stripes; i++) {
    const s = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(sw, 0.08, 1.3)),
      i % 2 === 0 ? awningA : trimMat,
    );
    s.position.set(-(opts.width - 0.8) * 0.5 + sw * (i + 0.5), 2.86, fz + 0.58);
    s.rotation.x = 0.32;
    s.castShadow = true;
    g.add(s);
  }

  // Storefront Signboard
  const signTex = track(
    disposables,
    createSignTexture(opts.signTitle, opts.signSub, '#2b3a4a', '#fff8eb', '#f5c851'),
  );
  const sign = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(opts.width * 0.62, 0.76, 0.14)),
    track(disposables, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })),
  );
  sign.position.set(0, 3.45, fz + 0.16);
  g.add(sign);

  // Upper floor mullioned windows & optional wrought-iron balconies
  const winCount = Math.max(2, Math.floor(opts.width / 2.3));
  const winFrameGeo = track(disposables, new THREE.BoxGeometry(1.1, 1.45, 0.14));
  const winGlassGeo = track(disposables, new THREE.BoxGeometry(0.88, 1.24, 0.18));
  for (let f = 1; f < opts.floors; f++) {
    const wy = 0.5 + f * floorH + 1.48;
    for (let w = 0; w < winCount; w++) {
      const wx = ((w + 0.5) / winCount - 0.5) * (opts.width - 1.2);
      const fr = new THREE.Mesh(winFrameGeo, trimMat);
      fr.position.set(wx, wy, fz + 0.04);
      const gl = new THREE.Mesh(winGlassGeo, upperWinMat);
      gl.position.set(wx, wy, fz + 0.05);
      g.add(fr, gl);

      if (opts.hasBalconies && f === 1) {
        const slab = new THREE.Mesh(
          track(disposables, new THREE.BoxGeometry(1.5, 0.12, 0.65)),
          trimMat,
        );
        slab.position.set(wx, wy - 0.78, fz + 0.34);
        const topBar = new THREE.Mesh(
          track(disposables, new THREE.BoxGeometry(1.5, 0.055, 0.055)),
          ironMat,
        );
        topBar.position.set(wx, wy - 0.24, fz + 0.62);
        const botBar = new THREE.Mesh(
          track(disposables, new THREE.BoxGeometry(1.5, 0.045, 0.045)),
          ironMat,
        );
        botBar.position.set(wx, wy - 0.66, fz + 0.62);
        g.add(slab, topBar, botBar);
        const postGeo = track(disposables, new THREE.BoxGeometry(0.04, 0.44, 0.04));
        for (let b = -2; b <= 2; b++) {
          const post = new THREE.Mesh(postGeo, ironMat);
          post.position.set(wx + b * 0.33, wy - 0.45, fz + 0.62);
          g.add(post);
        }
      }
    }
  }

  // Mansard / sloped rooftop
  const roof = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(opts.width - 0.2, 1.05, opts.depth - 0.2)),
    roofMat,
  );
  roof.position.y = 0.5 + totalH + 0.65;
  roof.castShadow = true;
  g.add(roof);

  // Rooftop storytelling prop
  const ry = 0.5 + totalH + 1.18;
  if (opts.roofProp === 'tank') {
    const tank = new THREE.Mesh(
      track(disposables, new THREE.CylinderGeometry(0.75, 0.75, 1.35, 12)),
      trimMat,
    );
    tank.position.set(-opts.width * 0.22, ry + 0.68, -0.4);
    g.add(tank);
  } else if (opts.roofProp === 'ac') {
    const ac = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(1.5, 0.85, 0.9)),
      trimMat,
    );
    ac.position.set(opts.width * 0.2, ry + 0.42, -0.5);
    g.add(ac);
  } else if (opts.roofProp === 'billboard') {
    const bTex = track(
      disposables,
      createSignTexture('LEARN ENGLISH!', 'SPEAK WITH CONFIDENCE', '#1e5f74', '#fff8eb', '#fde047'),
    );
    const board = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(4.2, 1.5, 0.16)),
      track(disposables, new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.48 })),
    );
    board.position.set(0, ry + 1.35, 0.6);
    g.add(board);
    for (const bx of [-1.4, 1.4]) {
      const pole = new THREE.Mesh(
        track(disposables, new THREE.BoxGeometry(0.12, 1.0, 0.12)),
        ironMat,
      );
      pole.position.set(bx, ry + 0.4, 0.6);
      g.add(pole);
    }
  } else if (opts.roofProp === 'pergola') {
    for (const px of [-2.0, 2.0]) {
      const post = new THREE.Mesh(
        track(disposables, new THREE.BoxGeometry(0.14, 1.7, 0.14)),
        trimMat,
      );
      post.position.set(px, ry + 0.85, 0.4);
      g.add(post);
    }
    const bar = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(4.6, 0.14, 1.4)),
      trimMat,
    );
    bar.position.set(0, ry + 1.72, 0.4);
    g.add(bar);
  }

  return g;
}

export function buildCityWelcomeArch(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xe6dac4, map: tex.flagstone.map, roughness: 0.72 }),
  );
  const ironMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x2c3645, roughness: 0.45, metalness: 0.72 }),
  );
  for (const sx of [-3.7, 3.7]) {
    const p = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(1.1, 4.8, 1.1)),
      stoneMat,
    );
    p.position.set(sx, 2.2, 0);
    p.castShadow = true;
    g.add(p);
  }
  const arch = new THREE.Mesh(
    track(disposables, new THREE.TorusGeometry(3.7, 0.18, 8, 28, Math.PI)),
    ironMat,
  );
  arch.position.set(0, 4.5, 0);
  arch.scale.set(1, 0.42, 1);
  g.add(arch);

  const sTex = track(
    disposables,
    createSignTexture('MODERN CITY', 'KOTA MODERN', '#1e5f74', '#fff8eb', '#fde047'),
  );
  const sign = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(4.6, 0.96, 0.18)),
    track(disposables, new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.48 })),
  );
  sign.position.set(0, 5.25, 0);
  g.add(sign);
  return g;
}

export function buildCafeTerrace(disposables: DisposableList): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xfff8ef, roughness: 0.38 }),
  );
  const ironMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 }),
  );
  const umbrellaColors = [0xd95f4e, 0x3d8b7d, 0xe8a825];

  for (let i = 0; i < 3; i++) {
    const ox = -2.4 + i * 2.4;
    const table = new THREE.Mesh(
      track(disposables, new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12)),
      marbleMat,
    );
    table.position.set(ox, 0.74, 0);
    table.castShadow = true;
    const leg = new THREE.Mesh(
      track(disposables, new THREE.CylinderGeometry(0.06, 0.14, 0.74, 8)),
      ironMat,
    );
    leg.position.set(ox, 0.37, 0);
    const pole = new THREE.Mesh(
      track(disposables, new THREE.CylinderGeometry(0.04, 0.04, 2.25, 6)),
      ironMat,
    );
    pole.position.set(ox, 1.5, 0);
    const canopy = new THREE.Mesh(
      track(disposables, new THREE.ConeGeometry(1.15, 0.42, 8)),
      track(
        disposables,
        new THREE.MeshStandardMaterial({ color: umbrellaColors[i], roughness: 0.76 }),
      ),
    );
    canopy.position.set(ox, 2.58, 0);
    canopy.castShadow = true;
    g.add(table, leg, pole, canopy);

    // 2 small bistro chairs
    for (const sx of [-0.62, 0.62]) {
      const seat = new THREE.Mesh(
        track(disposables, new THREE.BoxGeometry(0.38, 0.08, 0.38)),
        ironMat,
      );
      seat.position.set(ox + sx, 0.44, 0);
      g.add(seat);
    }
  }
  return g;
}

export function buildBusShelter(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const steelMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.72 }),
  );
  const glassMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.2,
    }),
  );
  const woodMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.wood.map, roughness: 0.72 }),
  );

  for (const px of [-2.0, 2.0]) {
    const p = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(0.14, 2.6, 0.14)),
      steelMat,
    );
    p.position.set(px, 1.3, 0.55);
    p.castShadow = true;
    g.add(p);
  }
  const back = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(4.1, 2.25, 0.08)),
    glassMat,
  );
  back.position.set(0, 1.32, 0.55);
  const roof = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(4.6, 0.18, 1.8)),
    steelMat,
  );
  roof.position.set(0, 2.65, -0.05);
  roof.castShadow = true;
  const bench = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(3.2, 0.12, 0.5)),
    woodMat,
  );
  bench.position.set(0, 0.52, 0.15);
  g.add(back, roof, bench);

  // Bus Stop sign pole beside shelter
  const signPole = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(0.05, 0.06, 2.9, 8)),
    steelMat,
  );
  signPole.position.set(2.55, 1.45, -0.35);
  const bTex = track(
    disposables,
    createSignTexture('BUS STOP', 'ROUTE 1', '#0e7490', '#ffffff', '#fde047'),
  );
  const sign = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(0.85, 0.48, 0.08)),
    track(disposables, new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.45 })),
  );
  sign.position.set(2.55, 2.75, -0.35);
  g.add(signPole, sign);

  return g;
}

export function buildCityShuttleBus(disposables: DisposableList): THREE.Group {
  const g = new THREE.Group();
  const tealMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x3a96a3, roughness: 0.36, metalness: 0.18 }),
  );
  const creamMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.42 }),
  );
  const glassMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.14, metalness: 0.45 }),
  );
  const tireMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.88 }),
  );
  const lampMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xffd166,
      emissiveIntensity: 1.5,
    }),
  );

  const lower = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(6.6, 1.15, 2.2)),
    tealMat,
  );
  lower.position.y = 0.96;
  lower.castShadow = true;
  const upper = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(6.4, 1.1, 2.12)),
    creamMat,
  );
  upper.position.y = 2.08;
  upper.castShadow = true;
  const roof = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(6.1, 0.24, 1.95)),
    tealMat,
  );
  roof.position.y = 2.72;
  g.add(lower, upper, roof);

  // Side windows + front windshield
  const winGeo = track(disposables, new THREE.BoxGeometry(1.12, 0.72, 2.18));
  for (const wx of [-2.0, -0.65, 0.7, 2.0]) {
    const w = new THREE.Mesh(winGeo, glassMat);
    w.position.set(wx, 2.02, 0);
    g.add(w);
  }
  const windshield = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(0.14, 0.82, 1.85)),
    glassMat,
  );
  windshield.position.set(3.18, 2.02, 0);
  g.add(windshield);

  // 4 wheels
  const wheelGeo = track(disposables, new THREE.CylinderGeometry(0.42, 0.42, 0.26, 14));
  wheelGeo.rotateX(Math.PI * 0.5);
  for (const wx of [-2.0, 2.0]) {
    for (const wz of [-1.06, 1.06]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.42, wz);
      g.add(w);
    }
  }
  // Headlights
  for (const hz of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(
      track(disposables, new THREE.SphereGeometry(0.14, 8, 8)),
      lampMat,
    );
    hl.position.set(3.32, 0.9, hz);
    g.add(hl);
  }
  return g;
}

export function buildCityClockTower(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xf4ead6, map: tex.flagstone.map, roughness: 0.68 }),
  );
  const slateMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x3d5a80, roughness: 0.42, metalness: 0.24 }),
  );
  const goldMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.22, metalness: 0.88 }),
  );
  const clockTex = track(disposables, makeClockFaceTexture());
  const clockMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.35 }),
  );

  const plinth = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(2.4, 2.75, 1.15, 8)),
    stoneMat,
  );
  plinth.position.y = 0.2;
  plinth.receiveShadow = true;
  const shaft = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(3.2, 10.6, 3.2)),
    stoneMat,
  );
  shaft.position.y = 6.0;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  const belfry = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(3.6, 2.6, 3.6)),
    stoneMat,
  );
  belfry.position.y = 12.1;
  belfry.castShadow = true;
  const spire = new THREE.Mesh(
    track(disposables, new THREE.ConeGeometry(2.7, 5.2, 4)),
    slateMat,
  );
  spire.rotation.y = Math.PI * 0.25;
  spire.position.y = 16.0;
  spire.castShadow = true;
  const finial = new THREE.Mesh(
    track(disposables, new THREE.OctahedronGeometry(0.36, 0)),
    goldMat,
  );
  finial.position.y = 18.85;
  g.add(plinth, shaft, belfry, spire, finial);

  // 4 Clock faces
  const faceGeo = track(disposables, new THREE.CircleGeometry(1.02, 24));
  const faces: Array<[number, number, number]> = [
    [1.82, 0, Math.PI * 0.5],
    [-1.82, 0, -Math.PI * 0.5],
    [0, 1.82, 0],
    [0, -1.82, Math.PI],
  ];
  for (const [fx, fz, rot] of faces) {
    const face = new THREE.Mesh(faceGeo, clockMat);
    face.position.set(fx, 12.1, fz);
    face.rotation.y = rot;
    g.add(face);
  }
  return g;
}

export function buildTouristMapKiosk(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const frameMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.65 }),
  );
  const mapTex = track(disposables, createRouteMapTexture());
  const mapMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.5 }),
  );
  const post = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(0.18, 2.2, 0.18)),
    frameMat,
  );
  post.position.y = 1.05;
  const panel = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(1.45, 1.45, 0.16)),
    frameMat,
  );
  panel.position.y = 1.65;
  panel.castShadow = true;
  const faceF = new THREE.Mesh(
    track(disposables, new THREE.PlaneGeometry(1.25, 1.25)),
    mapMat,
  );
  faceF.position.set(0, 1.65, 0.09);
  const faceB = faceF.clone();
  faceB.position.z = -0.09;
  faceB.rotation.y = Math.PI;
  g.add(post, panel, faceF, faceB);

  // Subtle decorative base using flagstone
  const base = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(1.6, 0.2, 0.7)),
    track(
      disposables,
      new THREE.MeshStandardMaterial({ map: tex.flagstone.map, roughness: 0.75 }),
    ),
  );
  base.position.y = 0.1;
  g.add(base);
  return g;
}

export function buildTrafficLightPole(disposables: DisposableList): THREE.Group {
  const g = new THREE.Group();
  const metalMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.76 }),
  );
  const pole = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(0.08, 0.11, 4.2, 8)),
    metalMat,
  );
  pole.position.y = 2.1;
  pole.castShadow = true;
  const box = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(0.38, 1.05, 0.34)),
    metalMat,
  );
  box.position.set(0, 3.65, 0.18);
  g.add(pole, box);

  const lights: Array<[number, number]> = [
    [3.95, 0xef4444],
    [3.65, 0xfacc15],
    [3.35, 0x22c55e],
  ];
  for (const [ly, col] of lights) {
    const bulb = new THREE.Mesh(
      track(disposables, new THREE.SphereGeometry(0.11, 8, 8)),
      track(
        disposables,
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4 }),
      ),
    );
    bulb.position.set(0, ly, 0.36);
    g.add(bulb);
  }
  return g;
}

export function buildPlanterBox(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ map: tex.flagstone.map, roughness: 0.78 }),
  );
  const bushMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x4ca644, roughness: 0.78 }),
  );
  const box = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(1.4, 0.56, 0.78)),
    stoneMat,
  );
  box.position.y = 0.28;
  box.castShadow = true;
  const bush = new THREE.Mesh(
    track(disposables, new THREE.DodecahedronGeometry(0.45, 0)),
    bushMat,
  );
  bush.scale.set(1.2, 0.75, 0.85);
  bush.position.y = 0.76;
  const flower = new THREE.Mesh(
    track(disposables, new THREE.DodecahedronGeometry(0.16, 0)),
    track(disposables, new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 })),
  );
  flower.position.set(0.32, 0.96, 0.14);
  g.add(box, bush, flower);
  return g;
}

// =========================================================================
// MYSTIC FOREST COMPOSITE BUILDERS
// =========================================================================

export function buildMysticGrandBridge(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.mossStone.map,
      normalMap: tex.mossStone.normalMap,
      roughness: 0.82,
    }),
  );
  const deckMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.cobble.map,
      normalMap: tex.cobble.normalMap,
      roughness: 0.76,
    }),
  );
  const lanternMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0x38d69a,
      emissiveIntensity: 1.5,
      roughness: 0.18,
    }),
  );

  const deckCount = 15;
  const span = 14.8;
  for (let i = 0; i < deckCount; i++) {
    const t = i / (deckCount - 1);
    const x = -span * 0.5 + t * span;
    const archY = 0.35 + Math.sin(t * Math.PI) * 0.92;
    const slab = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(1.18, 0.28, 4.9)),
      deckMat,
    );
    slab.position.set(x, archY, 0);
    slab.rotation.z = Math.cos(t * Math.PI) * 0.17;
    slab.receiveShadow = true;
    slab.castShadow = true;
    g.add(slab);
  }

  for (const sz of [-2.45, 2.45]) {
    const archRing = new THREE.Mesh(
      track(disposables, new THREE.TorusGeometry(7.35, 0.42, 8, 24, Math.PI)),
      stoneMat,
    );
    archRing.scale.set(1.0, 0.28, 1.0);
    archRing.position.set(0, 0.22, sz);
    archRing.castShadow = true;
    g.add(archRing);

    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const x = -span * 0.5 + t * span;
      const archY = 0.35 + Math.sin(t * Math.PI) * 0.92;
      const post = new THREE.Mesh(
        track(disposables, new THREE.BoxGeometry(0.55, 1.55, 0.55)),
        stoneMat,
      );
      post.position.set(x, archY + 0.65, sz);
      post.castShadow = true;
      g.add(post);
      if (i === 0 || i === 4) {
        const cap = new THREE.Mesh(
          track(disposables, new THREE.ConeGeometry(0.42, 0.3, 4)),
          stoneMat,
        );
        cap.rotation.y = Math.PI * 0.25;
        cap.position.set(x, archY + 1.78, sz);
        const orb = new THREE.Mesh(
          track(disposables, new THREE.OctahedronGeometry(0.2, 0)),
          lanternMat,
        );
        orb.position.set(x, archY + 1.5, sz);
        g.add(cap, orb);
      }
    }
  }
  return g;
}

export function buildRuinsSanctuary(
  tex: TextureLibrary,
  disposables: DisposableList,
): { group: THREE.Group; runes: THREE.Mesh[]; crystals: THREE.Mesh[] } {
  const group = new THREE.Group();
  const runes: THREE.Mesh[] = [];
  const crystals: THREE.Mesh[] = [];

  const mossMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.mossStone.map,
      normalMap: tex.mossStone.normalMap,
      roughness: 0.85,
    }),
  );
  const runeMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 1.75,
      roughness: 0.16,
    }),
  );
  const crystalMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.3,
      roughness: 0.14,
      metalness: 0.25,
    }),
  );

  // Overgrown circular altar dais buried 0.3m below terrain
  const dais = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(6.2, 6.8, 0.56, 20)),
    mossMat,
  );
  dais.position.y = -0.05;
  dais.receiveShadow = true;
  group.add(dais);

  // Glowing carved rune circle inlaid on dais
  const ring = new THREE.Mesh(
    track(disposables, new THREE.RingGeometry(3.1, 3.42, 32)),
    track(
      disposables,
      new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        emissive: 0x10b981,
        emissiveIntensity: 1.25,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.245;
  group.add(ring);
  runes.push(ring);

  // Grand Carved Rune Archway at west entrance (local x = -5.7, wide 4.8m walk opening)
  for (const sz of [-2.9, 2.9]) {
    const pier = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(1.3, 5.4, 1.3)),
      mossMat,
    );
    pier.position.set(-5.7, 2.5, sz);
    pier.castShadow = true;
    const band = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(1.42, 0.22, 1.42)),
      runeMat,
    );
    band.position.set(-5.7, 3.6, sz);
    group.add(pier, band);
    runes.push(band);
  }
  const archBeam = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(1.45, 0.95, 7.6)),
    mossMat,
  );
  archBeam.position.set(-5.7, 5.45, 0);
  archBeam.castShadow = true;
  group.add(archBeam);

  // 3 Standing Rune Obelisks matching WORLD_COLLIDERS relative to (66.5, 6.0)
  const obelisks: Array<[number, number, number]> = [
    [4.7, -4.5, 3.8],
    [4.7, 4.5, 4.2],
    [0.0, -7.8, 3.4],
  ];
  for (const [ox, oz, h] of obelisks) {
    const body = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(0.95, h, 0.95)),
      mossMat,
    );
    body.position.set(ox, h * 0.5 - 0.1, oz);
    body.castShadow = true;
    const cap = new THREE.Mesh(
      track(disposables, new THREE.ConeGeometry(0.68, 0.85, 4)),
      mossMat,
    );
    cap.rotation.y = Math.PI * 0.25;
    cap.position.set(ox, h + 0.3, oz);
    const glyph = new THREE.Mesh(
      track(disposables, new THREE.BoxGeometry(0.99, 0.18, 0.99)),
      runeMat,
    );
    glyph.position.set(ox, h * 0.65, oz);
    group.add(body, cap, glyph);
    runes.push(glyph);
  }

  // Broken fluted stone columns for atmospheric ruin framing
  const brokenCols: Array<[number, number, number]> = [
    [-2.8, -6.2, 2.6],
    [-2.4, 6.8, 1.9],
    [7.4, -0.4, 2.2],
    [6.6, 7.5, 3.1],
  ];
  for (const [cx, cz, ch] of brokenCols) {
    const col = new THREE.Mesh(
      track(disposables, new THREE.CylinderGeometry(0.42, 0.5, ch, 10)),
      mossMat,
    );
    col.position.set(cx, ch * 0.5 - 0.15, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);
  }

  // Glowing crystal clusters tucked near altar rim
  const cGeo = track(disposables, new THREE.OctahedronGeometry(0.36, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const cr = new THREE.Mesh(cGeo, crystalMat);
    cr.scale.set(0.6, 1.4 + (i % 2) * 0.5, 0.6);
    cr.position.set(Math.cos(a) * 5.8, 0.45, Math.sin(a) * 5.8);
    cr.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.22;
    group.add(cr);
    crystals.push(cr);
  }

  return { group, runes, crystals };
}

export function buildGnarledHeroTree(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const barkMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.bark.map,
      normalMap: tex.bark.normalMap,
      roughness: 0.9,
    }),
  );
  const deepLeaf = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x246b3e, roughness: 0.72 }),
  );
  const brightLeaf = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x52a648, roughness: 0.68 }),
  );

  // Massive tapering trunk buried 0.5m
  const trunk = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(1.15, 2.15, 7.6, 10)),
    barkMat,
  );
  trunk.position.y = 3.3;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 5 flaring exposed buttress roots
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.2;
    const root = new THREE.Mesh(
      track(disposables, new THREE.CylinderGeometry(0.32, 0.68, 3.2, 7)),
      barkMat,
    );
    root.position.set(Math.cos(a) * 2.0, 0.65, Math.sin(a) * 2.0);
    root.rotation.z = -Math.cos(a) * 0.85;
    root.rotation.x = Math.sin(a) * 0.85;
    root.castShadow = true;
    g.add(root);
  }

  // Lush layered Ghibli hero canopy
  const lobes: Array<[number, number, number, number, boolean]> = [
    [0, 8.2, 0, 4.4, false],
    [-3.1, 7.1, 1.4, 3.1, false],
    [2.9, 7.4, -1.2, 3.3, false],
    [0.8, 9.8, 0.4, 2.9, true],
    [-1.4, 9.4, -0.8, 2.5, true],
    [2.0, 8.6, 2.0, 2.2, true],
  ];
  const lobeGeo = track(disposables, new THREE.IcosahedronGeometry(1.0, 1));
  for (const [lx, ly, lz, sc, bright] of lobes) {
    const lobe = new THREE.Mesh(lobeGeo, bright ? brightLeaf : deepLeaf);
    lobe.position.set(lx, ly, lz);
    lobe.scale.set(sc * 1.15, sc * 0.78, sc * 1.15);
    lobe.castShadow = true;
    g.add(lobe);
  }
  return g;
}

export function buildMossyLog(
  tex: TextureLibrary,
  disposables: DisposableList,
): THREE.Group {
  const g = new THREE.Group();
  const barkMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ map: tex.bark.map, roughness: 0.92 }),
  );
  const mossMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0x4ca644, roughness: 0.82 }),
  );
  const log = new THREE.Mesh(
    track(disposables, new THREE.CylinderGeometry(0.42, 0.48, 3.8, 9)),
    barkMat,
  );
  log.rotation.z = Math.PI * 0.5;
  log.position.y = 0.36;
  log.castShadow = true;
  const moss = new THREE.Mesh(
    track(disposables, new THREE.BoxGeometry(2.6, 0.14, 0.56)),
    mossMat,
  );
  moss.position.set(0.2, 0.72, 0);
  g.add(log, moss);
  return g;
}

export function buildGlowingMushroomCluster(disposables: DisposableList): THREE.Group {
  const g = new THREE.Group();
  const stemMat = track(
    disposables,
    new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.78 }),
  );
  const capMat = track(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }),
  );
  const specs: Array<[number, number, number]> = [
    [0, 0, 1.0],
    [0.34, 0.2, 0.72],
    [-0.28, 0.18, 0.58],
  ];
  for (const [x, z, s] of specs) {
    const stem = new THREE.Mesh(
      track(disposables, new THREE.CylinderGeometry(0.08 * s, 0.11 * s, 0.42 * s, 7)),
      stemMat,
    );
    stem.position.set(x, 0.2 * s, z);
    const cap = new THREE.Mesh(
      track(disposables, new THREE.SphereGeometry(0.24 * s, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      capMat,
    );
    cap.position.set(x, 0.38 * s, z);
    g.add(stem, cap);
  }
  return g;
}

import * as THREE from 'three';
import {
  SKY_ISLAND_CENTER,
  SKY_ISLAND_Y,
  STAIR_COUNT,
  STAIR_START_Z,
  STAIR_END_Z,
  STAIR_HALF_WIDTH,
  PORTALS,
  NPC_PLACEMENTS,
  STUDY_BEACONS,
  WINDMILL_KNOLL_CENTER,
  ACADEMY_CENTER,
  CITY_AVENUE_Z,
  FOREST_BRIDGE_Z,
  FOREST_RUINS_CENTER,
  mainlandGroundHeightAt,
  riverCenterX,
  riverHalfWidth,
  isOnRiverBridge,
} from '../engine/terrain';
import {
  enhanceAnimeStandardMaterial,
  createSketchSharedUniforms,
  applySketchbookToObject3D,
  createSkyDome,
  createWaterMaterial,
  createGodRayMaterial,
  type SketchSharedUniforms,
  type SkyDomeController,
  type WaterMaterialController,
  type GodRayMaterialController,
} from '../engine/shaders';
import type { TextureLibrary } from '../engine/textures';
import {
  buildChibiCharacter,
  buildCottage,
  buildVillageFountain,
  buildPortalArch,
  buildSkyIslandSanctuary,
  buildWindmill,
  buildParkBench,
  buildStreetLantern,
  buildAcademyRunes,
  buildSkyTempleGatePylons,
  createContactAO,
  type ChibiRig,
} from './models';
import {
  buildVillageGroceryMarket,
  buildGuideKiosk,
  buildVillageWell,
  buildCrossroadsSignpost,
  buildBuntingRing,
  buildGardenPlot,
  buildHayBaleAndCart,
  buildAcademyGrandLibrary,
  buildAcademyObservatory,
  buildAcademyStudyCloister,
  buildAcademyGateAndWalls,
  buildArmillaryMonument,
  buildCityBuilding,
  buildCityWelcomeArch,
  buildCafeTerrace,
  buildBusShelter,
  buildCityShuttleBus,
  buildCityClockTower,
  buildTouristMapKiosk,
  buildTrafficLightPole,
  buildPlanterBox,
  buildMysticGrandBridge,
  buildRuinsSanctuary,
  buildGnarledHeroTree,
  buildMossyLog,
  buildGlowingMushroomCluster,
} from './mainlandArchitecture';

export interface DustPuff {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
}

export interface WorldRefs {
  skyDome: SkyDomeController;
  waterControllers: WaterMaterialController[];
  timeUniform: { value: number };
  sunDirUniform: { value: THREE.Vector3 };
  sketchUniforms: SketchSharedUniforms;
  wettableMaterials: Array<{ mat: THREE.MeshStandardMaterial; baseRoughness: number }>;
  npcs: Map<string, ChibiRig>;
  portals: Array<{
    id: 'ascent' | 'return';
    ring: THREE.Mesh;
    core: THREE.Mesh;
  }>;
  runeMeshes: THREE.Mesh[];
  floatingCrystals: THREE.Mesh[];
  fireflyPoints: THREE.Points;
  petalPoints: THREE.Points;
  rainLines: THREE.LineSegments;
  dustMesh: THREE.InstancedMesh;
  dustPool: DustPuff[];
  spawnDust: (x: number, y: number, z: number, count: number, power?: number) => void;
  setFocusTarget: (x: number, y: number, z: number, colorHex: number | null) => void;
  setNpcOutlinesVisible: (visible: boolean) => void;
  setWorldOutlinesVisible: (visible: boolean) => void;
  setBeaconDiscovered: (id: string, discovered: boolean) => void;
  beaconPickMeshes: THREE.Mesh[];
  updateAmbient: (dt: number, elapsed: number, rainFactor: number, cloudCover: number) => void;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildWorld(
  scene: THREE.Scene,
  tex: TextureLibrary,
  isSoftwareGl: boolean,
): WorldRefs {
  const sketchUniforms = createSketchSharedUniforms();
  const timeUniform = sketchUniforms.timeUniform;
  const sunDirUniform = sketchUniforms.sunDirUniform;
  const worldOutlineMeshes: THREE.Mesh[] = [];
  const rand = seededRand(2026);
  const wettableMaterials: Array<{ mat: THREE.MeshStandardMaterial; baseRoughness: number }> = [];
  const waterControllers: WaterMaterialController[] = [];

  // 1. Custom GLSL Atmospheric Sky Dome
  const skyDome = createSkyDome();
  scene.add(skyDome.mesh);

  // 2. Expanded Mainland Terrain Mesh (230m x 230m; strictly flat beneath Sky Island!)
  const terrainSize = 230;
  const terrainSegs = 128;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colorArr = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color(0x529b38);
  const cLush = new THREE.Color(0x367532);
  const cSand = new THREE.Color(0xcab282);
  const cDirt = new THREE.Color(0xb89f74);
  const cForestFloor = new THREE.Color(0x356936);
  const cTmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = mainlandGroundHeightAt(vx, vz);
    posAttr.setY(i, vy);

    const rcx = riverCenterX(vz);
    const rhw = riverHalfWidth(vz);
    const dRiver = Math.abs(vx - rcx);
    const distCenter = Math.hypot(vx, vz);

    cTmp.copy(cGrass);
    if (dRiver < rhw + 3.0) {
      cTmp.lerp(cSand, Math.max(0, 1 - (dRiver - rhw * 0.35) / 4.6));
    } else if (vx > 30) {
      cTmp.lerp(cForestFloor, Math.min(0.65, (vx - 30) / 28));
    } else if (distCenter < 16.0) {
      cTmp.lerp(cDirt, 0.42);
    } else if (vy > 2.0) {
      cTmp.lerp(cLush, Math.min(0.65, (vy - 1.5) * 0.16));
    }
    colorArr[i * 3] = cTmp.r;
    colorArr[i * 3 + 1] = cTmp.g;
    colorArr[i * 3 + 2] = cTmp.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colorArr, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: tex.grass.map,
      normalMap: tex.grass.normalMap,
      roughnessMap: tex.grass.roughnessMap,
      aoMap: tex.grass.aoMap,
      roughness: 0.88,
      metalness: 0.0,
    }),
    {
      rimColor: 0xfff4dc,
      rimIntensity: 0.14,
      timeUniform,
      sunDirUniform,
      sketchUniforms,
      hatchStrength: 0.24,
      hatchScale: 0.42,
      toonStrength: 0.56,
    },
  );
  wettableMaterials.push({ mat: terrainMat, baseRoughness: 0.88 });

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  const extraDisposables: Array<{ dispose: () => void }> = [];
  const placeAO = (x: number, y: number, z: number, radius: number, opacity = 0.45) => {
    const ao = createContactAO(tex.contactShadow, radius, opacity);
    ao.position.set(x, y, z);
    scene.add(ao);
    extraDisposables.push(ao.geometry, ao.material as THREE.Material);
  };

  // Shared PBR road & paving materials (polygonOffset prevents z-fighting; excluded from outlines)
  const cobbleMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.cobble.map,
      normalMap: tex.cobble.normalMap,
      roughnessMap: tex.cobble.roughnessMap,
      aoMap: tex.cobble.aoMap,
      roughness: 0.72,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    { timeUniform, sunDirUniform, sketchUniforms, hatchStrength: 0.2, hatchScale: 0.75, rimIntensity: 0.1 },
  );
  const flagstoneMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.flagstone.map,
      normalMap: tex.flagstone.normalMap,
      roughnessMap: tex.flagstone.roughnessMap,
      aoMap: tex.flagstone.aoMap,
      roughness: 0.68,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    { timeUniform, sunDirUniform, sketchUniforms, hatchStrength: 0.18, hatchScale: 0.68, rimIntensity: 0.1 },
  );
  const asphaltMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.asphalt.map,
      normalMap: tex.asphalt.normalMap,
      roughnessMap: tex.asphalt.roughnessMap,
      aoMap: tex.asphalt.aoMap,
      roughness: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    { timeUniform, sunDirUniform, sketchUniforms, hatchStrength: 0.22, hatchScale: 0.55, rimIntensity: 0.08 },
  );
  const dirtTrailMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xb99d73,
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    { timeUniform, sunDirUniform, sketchUniforms, hatchStrength: 0.2, hatchScale: 0.6, rimIntensity: 0.08 },
  );
  const lanePaintMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const whitePaintMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  extraDisposables.push(flagstoneMat, asphaltMat, dirtTrailMat, lanePaintMat, whitePaintMat);
  wettableMaterials.push(
    { mat: cobbleMat, baseRoughness: 0.72 },
    { mat: flagstoneMat, baseRoughness: 0.68 },
    { mat: asphaltMat, baseRoughness: 0.82 },
  );

  // 3. Expanded Harmony Village Cobblestone Plaza (keeps north apron z = -13 unobstructed!)
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.8, 0.14, 40), cobbleMat);
  plaza.position.y = 0.015;
  plaza.receiveShadow = true;
  scene.add(plaza);
  extraDisposables.push(plaza.geometry);

  const addRoadSegment = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    w: number,
    mat: THREE.Material,
    y = 0.045,
    h = 0.09,
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const geo = new THREE.BoxGeometry(w, h, len);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((x1 + x2) * 0.5, y, (z1 + z2) * 0.5);
    mesh.rotation.y = Math.atan2(dx, dz);
    mesh.receiveShadow = true;
    scene.add(mesh);
    extraDisposables.push(geo);
  };

  // Clear Inter-Region Road Network radiating from Harmony Village Hub
  addRoadSegment(0, -10.5, 0, -14.0, 5.4, cobbleMat, 0.045); // North apron to Rainbow Stairway
  addRoadSegment(-13.5, -4.0, -33.2, -4.0, 5.4, flagstoneMat, 0.05); // West ceremonial promenade -> Academy
  addRoadSegment(-6.8, 12.2, -13.6, 28.5, 5.6, cobbleMat, 0.048); // SW cobble lane -> City Arch
  addRoadSegment(-13.6, 28.5, -13.6, 40.5, 6.2, asphaltMat, 0.05); // City Arch -> Avenue entry
  addRoadSegment(13.5, 5.2, 29.0, 5.2, 4.4, cobbleMat, 0.048); // East lane -> Mystic Trail
  addRoadSegment(28.5, 5.2, 42.8, FOREST_BRIDGE_Z, 4.6, dirtTrailMat, 0.04); // Dirt & moss trail -> Mystic Bridge
  addRoadSegment(57.2, FOREST_BRIDGE_Z, 61.5, FOREST_BRIDGE_Z, 4.6, dirtTrailMat, 0.04); // East bridge -> Ruins

  // 4. Shifted & Widened Stylized Mystic Forest River Ribbon
  const riverWater = createWaterMaterial({
    shallowColor: 0x45d6d6,
    deepColor: 0x196492,
  });
  waterControllers.push(riverWater);

  const riverSegs = 64;
  const riverLen = 196;
  const riverGeo = new THREE.PlaneGeometry(1, riverLen, 8, riverSegs);
  riverGeo.rotateX(-Math.PI / 2);
  const rPos = riverGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const u = rPos.getX(i);
    const vz = rPos.getZ(i);
    const cx = riverCenterX(vz);
    const hw = riverHalfWidth(vz) + 1.4;
    rPos.setX(i, cx + u * hw * 2);
    rPos.setY(i, -0.38);
  }
  riverGeo.computeVertexNormals();
  const riverMesh = new THREE.Mesh(riverGeo, riverWater.material);
  scene.add(riverMesh);

  // Wider Arched Cobblestone Mystic Bridge spanning shifted river at z = 6
  const bridge = buildMysticGrandBridge(tex, extraDisposables);
  bridge.position.set(riverCenterX(FOREST_BRIDGE_Z), 0, FOREST_BRIDGE_Z);
  applySketchbookToObject3D(bridge, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.018,
    heroBoil: true,
    boilAmplitude: 0.012,
    hatchStrength: 0.34,
    hatchScale: 1.25,
  });
  scene.add(bridge);

  // Decorative River Stepping Stones north of bridge
  const stepStoneGeo = new THREE.CylinderGeometry(0.65, 0.78, 0.42, 7);
  const stepStoneMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({ map: tex.mossStone.map, roughness: 0.85 }),
    { timeUniform, sunDirUniform, sketchUniforms, hatchStrength: 0.28, hatchScale: 1.3 },
  );
  extraDisposables.push(stepStoneGeo, stepStoneMat);
  const stepZ = -13.5;
  const stepCx = riverCenterX(stepZ);
  for (let s = -2; s <= 2; s++) {
    const stone = new THREE.Mesh(stepStoneGeo, stepStoneMat);
    stone.position.set(stepCx + s * 2.0, -0.22, stepZ + (s % 2) * 0.45);
    scene.add(stone);
  }

  // === DISTRICT 1: HARMONY VILLAGE ===
  const fountain = buildVillageFountain(tex);
  waterControllers.push(fountain.water);
  applySketchbookToObject3D(fountain.group, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.018,
    hatchStrength: 0.32,
    hatchScale: 1.4,
  });
  scene.add(fountain.group);
  placeAO(0, 0.095, 0, 4.5, 0.42);

  // Cheerful Ghibli bunting garlands around plaza rim (wide clear north gap!)
  const bunting = buildBuntingRing(14.0, 10, extraDisposables);
  applySketchbookToObject3D(bunting, sketchUniforms, extraDisposables, undefined, {
    addOutlines: false,
    hatchStrength: 0.22,
    hatchScale: 1.6,
  });
  scene.add(bunting);

  // 5 varied half-timbered cottages framing Harmony Village
  const cottageSpecs: Array<[number, number, number, number]> = [
    [16.5, -8.0, -Math.PI * 0.3, 1.04],
    [-16.5, -13.5, Math.PI * 0.28, 0.96],
    [16.5, 21.0, -Math.PI * 0.78, 1.0],
    [-4.5, 22.0, Math.PI * 0.92, 0.98],
    [6.5, 21.5, -Math.PI * 0.9, 0.92],
  ];
  for (const [cx, cz, yaw, sc] of cottageSpecs) {
    const cot = buildCottage(tex, sc);
    cot.position.set(cx, mainlandGroundHeightAt(cx, cz) - 0.15, cz);
    cot.rotation.y = yaw;
    applySketchbookToObject3D(cot, sketchUniforms, extraDisposables, worldOutlineMeshes, {
      addOutlines: true,
      outlineThickness: 1.016,
      hatchStrength: 0.36,
      hatchScale: 1.35,
    });
    scene.add(cot);
    placeAO(cx, mainlandGroundHeightAt(cx, cz) + 0.04, cz, 4.6, 0.46);
  }

  // Extended Village Market & Grocery Store
  const market = buildVillageGroceryMarket(tex, extraDisposables);
  market.position.set(15.2, 0, 12.2);
  market.rotation.y = -Math.PI * 0.65;
  applySketchbookToObject3D(market, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.018,
    hatchStrength: 0.32,
    hatchScale: 1.45,
  });
  scene.add(market);
  placeAO(15.2, 0.04, 12.2, 4.6, 0.44);

  // Guide Kiosk / Notice Board beside Luna
  const guideKiosk = buildGuideKiosk(tex, extraDisposables);
  guideKiosk.position.set(-9.4, 0, 7.4);
  guideKiosk.rotation.y = Math.PI * 0.35;
  applySketchbookToObject3D(guideKiosk, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.022,
    hatchStrength: 0.3,
    hatchScale: 1.6,
  });
  scene.add(guideKiosk);
  placeAO(-9.4, 0.06, 7.4, 1.7, 0.38);

  // Village Well & Crossroads Signpost
  const well = buildVillageWell(tex, extraDisposables);
  well.position.set(7.2, 0, 13.8);
  applySketchbookToObject3D(well, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.022,
    hatchStrength: 0.32,
    hatchScale: 1.5,
  });
  scene.add(well);
  placeAO(7.2, 0.04, 13.8, 2.0, 0.4);

  const signpost = buildCrossroadsSignpost(tex, extraDisposables);
  signpost.position.set(-9.6, 0, 10.6);
  applySketchbookToObject3D(signpost, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.022,
    hatchStrength: 0.28,
    hatchScale: 1.6,
  });
  scene.add(signpost);
  placeAO(-9.6, 0.04, 10.6, 0.9, 0.35);

  // Raised grassy Windmill Knoll (clear of Sky Island!) + farm props + retaining steps
  const windmill = buildWindmill(tex);
  const windmillY = mainlandGroundHeightAt(WINDMILL_KNOLL_CENTER.x, WINDMILL_KNOLL_CENTER.z);
  windmill.group.position.set(WINDMILL_KNOLL_CENTER.x, windmillY - 0.15, WINDMILL_KNOLL_CENTER.z);
  windmill.group.rotation.y = -Math.PI * 0.25;
  applySketchbookToObject3D(windmill.group, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.016,
    heroBoil: true,
    boilAmplitude: 0.014,
    hatchStrength: 0.36,
    hatchScale: 1.25,
  });
  scene.add(windmill.group);
  placeAO(WINDMILL_KNOLL_CENTER.x, windmillY + 0.03, WINDMILL_KNOLL_CENTER.z, 4.8, 0.5);

  // Stone retaining steps ascending toward the windmill knoll
  for (let s = 0; s < 6; s++) {
    const t = s / 5;
    const sx = 21.0 + t * 3.6;
    const sz = -13.8 - t * 2.5;
    const sy = mainlandGroundHeightAt(sx, sz);
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.35, 0.95),
      flagstoneMat,
    );
    step.position.set(sx, sy - 0.05, sz);
    step.rotation.y = Math.PI * 0.28;
    step.receiveShadow = true;
    scene.add(step);
    extraDisposables.push(step.geometry);
  }
  const vegPlot1 = buildGardenPlot(tex, extraDisposables);
  vegPlot1.position.set(22.5, mainlandGroundHeightAt(22.5, -21.0), -21.0);
  const vegPlot2 = buildGardenPlot(tex, extraDisposables);
  vegPlot2.position.set(22.5, mainlandGroundHeightAt(22.5, -24.2), -24.2);
  const farmCart = buildHayBaleAndCart(tex, extraDisposables);
  farmCart.position.set(29.8, mainlandGroundHeightAt(29.8, -12.5), -12.5);
  farmCart.rotation.y = -0.5;
  applySketchbookToObject3D(vegPlot1, sketchUniforms, extraDisposables, undefined, { addOutlines: false, hatchStrength: 0.24 });
  applySketchbookToObject3D(vegPlot2, sketchUniforms, extraDisposables, undefined, { addOutlines: false, hatchStrength: 0.24 });
  applySketchbookToObject3D(farmCart, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.022,
    hatchStrength: 0.32,
  });
  scene.add(vegPlot1, vegPlot2, farmCart);

  // === DISTRICT 2: KNOWLEDGE ACADEMY (WALLED CAMPUS QUAD) ===
  const academyPad = new THREE.Mesh(new THREE.BoxGeometry(35.6, 0.1, 36.2), flagstoneMat);
  academyPad.position.set(-50.1, 0.01, -4.0);
  academyPad.receiveShadow = true;
  scene.add(academyPad);
  extraDisposables.push(academyPad.geometry);

  const academyWalls = buildAcademyGateAndWalls(tex, extraDisposables);
  applySketchbookToObject3D(academyWalls, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.014,
    hatchStrength: 0.34,
    hatchScale: 1.2,
  });
  scene.add(academyWalls);

  const grandLibrary = buildAcademyGrandLibrary(tex, extraDisposables);
  grandLibrary.position.set(-49.5, 0, -15.8);
  applySketchbookToObject3D(grandLibrary, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.012,
    heroBoil: true,
    boilAmplitude: 0.015,
    hatchStrength: 0.36,
    hatchScale: 1.15,
  });
  scene.add(grandLibrary);
  placeAO(-49.5, 0.07, -15.8, 10.5, 0.42);

  // Floating Luminous Academy Runes hovering above the Grand Library dome
  const academyRunes = buildAcademyRunes();
  academyRunes.group.position.set(-49.5, 10.2, -15.8);
  scene.add(academyRunes.group);

  const observatory = buildAcademyObservatory(tex, extraDisposables);
  observatory.position.set(-62.5, 0, -2.5);
  applySketchbookToObject3D(observatory, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.014,
    heroBoil: true,
    boilAmplitude: 0.014,
    hatchStrength: 0.36,
    hatchScale: 1.2,
  });
  scene.add(observatory);
  placeAO(-62.5, 0.07, -2.5, 5.4, 0.44);

  const cloister = buildAcademyStudyCloister(tex, extraDisposables);
  cloister.position.set(-41.5, 0, 9.2);
  applySketchbookToObject3D(cloister, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.015,
    hatchStrength: 0.34,
    hatchScale: 1.3,
  });
  scene.add(cloister);
  placeAO(-41.5, 0.07, 9.2, 6.2, 0.36);

  const armillary = buildArmillaryMonument(tex, extraDisposables);
  armillary.group.position.set(ACADEMY_CENTER.x, 0, ACADEMY_CENTER.z);
  waterControllers.push(armillary.water);
  applySketchbookToObject3D(armillary.group, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.02,
    hatchStrength: 0.32,
    hatchScale: 1.4,
  });
  scene.add(armillary.group);
  placeAO(ACADEMY_CENTER.x, 0.07, ACADEMY_CENTER.z, 3.3, 0.42);

  // === DISTRICT 3: MODERN CITY (WARM PASTEL EUROPEAN / GHIBLI AVENUE) ===
  const cityAsphalt = new THREE.Mesh(new THREE.BoxGeometry(49.0, 0.1, 9.2), asphaltMat);
  cityAsphalt.position.set(-28.5, 0.02, CITY_AVENUE_Z);
  cityAsphalt.receiveShadow = true;
  scene.add(cityAsphalt);
  extraDisposables.push(cityAsphalt.geometry);

  // Beveled raised stone sidewalks flanking both sides of Modern City avenue
  for (const sz of [37.4, 50.6]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(49.0, 0.24, 4.0), flagstoneMat);
    sw.position.set(-28.5, 0.06, sz);
    sw.receiveShadow = true;
    scene.add(sw);
    extraDisposables.push(sw.geometry);
  }
  // West pocket cobblestone plaza framing the Clock Tower Monument
  const clockPlaza = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.2, 0.16, 32), cobbleMat);
  clockPlaza.position.set(-53.2, 0.03, CITY_AVENUE_Z);
  clockPlaza.receiveShadow = true;
  scene.add(clockPlaza);
  extraDisposables.push(clockPlaza.geometry);

  // Centerline dashed lane markings
  const dashGeo = new THREE.BoxGeometry(2.4, 0.02, 0.24);
  extraDisposables.push(dashGeo);
  for (let dx = -48; dx <= -7; dx += 4.6) {
    const dash = new THREE.Mesh(dashGeo, lanePaintMat);
    dash.position.set(dx, 0.085, CITY_AVENUE_Z);
    scene.add(dash);
  }
  // 2 Crisp Zebra Crosswalks
  const stripeGeo = new THREE.BoxGeometry(2.6, 0.02, 0.62);
  extraDisposables.push(stripeGeo);
  for (const cx of [-17.0, -37.2]) {
    for (let zOff = -3.4; zOff <= 3.4; zOff += 1.12) {
      const s = new THREE.Mesh(stripeGeo, whitePaintMat);
      s.position.set(cx, 0.09, CITY_AVENUE_Z + zOff);
      scene.add(s);
    }
  }

  // Stone Welcome Arch at road transition into Modern City
  const welcomeArch = buildCityWelcomeArch(tex, extraDisposables);
  welcomeArch.position.set(-13.3, 0, 28.0);
  welcomeArch.rotation.y = Math.atan2(-6.8, 16.3);
  applySketchbookToObject3D(welcomeArch, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.016,
    heroBoil: true,
    boilAmplitude: 0.012,
    hatchStrength: 0.34,
  });
  scene.add(welcomeArch);

  // 7 Warm Pastel European / Ghibli 2–4F Mid-Rise Buildings
  const cityNorthSpecs = [
    { x: -10.5, z: 31.4, width: 7.4, depth: 6.6, floors: 3, wallColor: 0xf9e29c, roofColor: 0xc25f45, awningColor: 0xd95f4e, signTitle: 'SUNRISE BAKERY', signSub: 'COFFEE & PASTRY', hasBalconies: true, roofProp: 'pergola' as const },
    { x: -22.5, z: 31.4, width: 7.8, depth: 6.6, floors: 2, wallColor: 0xf2cfd4, roofColor: 0x4b637f, awningColor: 0x5c8b6f, signTitle: 'CITY BOOKSHOP', signSub: 'ENGLISH BOOKS', hasBalconies: true, roofProp: 'ac' as const },
    { x: -32.5, z: 31.2, width: 8.2, depth: 7.0, floors: 4, wallColor: 0xf5ebd8, roofColor: 0x3d5a80, awningColor: 0x3d5a80, signTitle: 'GRAND HOTEL', signSub: 'WELCOME GUESTS', hasBalconies: true, roofProp: 'tank' as const },
    { x: -43.0, z: 31.5, width: 7.6, depth: 6.6, floors: 3, wallColor: 0xcfe2cf, roofColor: 0xa65e46, awningColor: 0xe8a825, signTitle: 'GREEN FLORIST', signSub: 'FLOWERS & GIFTS', hasBalconies: false, roofProp: 'billboard' as const },
  ];
  for (const spec of cityNorthSpecs) {
    const b = buildCityBuilding(tex, spec, extraDisposables);
    b.position.set(spec.x, 0.06, spec.z);
    applySketchbookToObject3D(b, sketchUniforms, extraDisposables, worldOutlineMeshes, {
      addOutlines: true,
      outlineThickness: 1.012,
      hatchStrength: 0.34,
      hatchScale: 1.15,
    });
    scene.add(b);
    placeAO(spec.x, 0.06, spec.z, spec.width * 0.65, 0.42);
  }
  const citySouthSpecs = [
    { x: -12.5, z: 56.4, width: 7.6, depth: 6.6, floors: 2, wallColor: 0xf6d4b3, roofColor: 0xb85c44, awningColor: 0x2f759c, signTitle: 'CORNER GROCER', signSub: 'DAILY GOODS', hasBalconies: false, roofProp: 'ac' as const },
    { x: -25.5, z: 56.6, width: 8.0, depth: 6.8, floors: 3, wallColor: 0xd3e4f0, roofColor: 0x3d5a80, awningColor: 0xe05d4f, signTitle: 'POST & TRAVEL', signSub: 'CITY STATION', hasBalconies: true, roofProp: 'tank' as const },
    { x: -40.5, z: 56.4, width: 8.6, depth: 6.8, floors: 3, wallColor: 0xf3eadc, roofColor: 0x566c84, awningColor: 0xc97b84, signTitle: 'ART GALLERY', signSub: 'OPEN DAILY', hasBalconies: true, roofProp: 'pergola' as const },
  ];
  for (const spec of citySouthSpecs) {
    const b = buildCityBuilding(tex, spec, extraDisposables);
    b.position.set(spec.x, 0.06, spec.z);
    b.rotation.y = Math.PI;
    applySketchbookToObject3D(b, sketchUniforms, extraDisposables, worldOutlineMeshes, {
      addOutlines: true,
      outlineThickness: 1.012,
      hatchStrength: 0.34,
      hatchScale: 1.15,
    });
    scene.add(b);
    placeAO(spec.x, 0.06, spec.z, spec.width * 0.65, 0.42);
  }

  // Corner Cafe Terrace, Bus Shelter, Parked Pastel City Shuttle Bus, Clock Tower & Kiosk
  const cafe = buildCafeTerrace(extraDisposables);
  cafe.position.set(-10.5, 0.18, 36.2);
  applySketchbookToObject3D(cafe, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.022,
    hatchStrength: 0.28,
  });
  scene.add(cafe);

  const busShelter = buildBusShelter(tex, extraDisposables);
  busShelter.position.set(-31.5, 0.18, 51.3);
  applySketchbookToObject3D(busShelter, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.02,
    hatchStrength: 0.3,
  });
  scene.add(busShelter);

  const shuttleBus = buildCityShuttleBus(extraDisposables);
  shuttleBus.position.set(-31.5, 0.08, 46.8);
  applySketchbookToObject3D(shuttleBus, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.016,
    hatchStrength: 0.28,
  });
  scene.add(shuttleBus);
  placeAO(-31.5, 0.09, 46.8, 3.8, 0.48);

  const clockTower = buildCityClockTower(tex, extraDisposables);
  clockTower.position.set(-53.2, 0.06, CITY_AVENUE_Z);
  applySketchbookToObject3D(clockTower, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.014,
    heroBoil: true,
    boilAmplitude: 0.015,
    hatchStrength: 0.36,
    hatchScale: 1.15,
  });
  scene.add(clockTower);
  placeAO(-53.2, 0.12, CITY_AVENUE_Z, 3.6, 0.48);

  const mapKiosk = buildTouristMapKiosk(tex, extraDisposables);
  mapKiosk.position.set(-18.8, 0.18, 51.4);
  applySketchbookToObject3D(mapKiosk, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.022,
    hatchStrength: 0.28,
  });
  scene.add(mapKiosk);

  // Traffic Light Poles & Sidewalk Planters
  for (const [tx, tz, ry] of [
    [-16.2, 39.2, 0],
    [-37.9, 48.8, Math.PI],
  ] as const) {
    const tl = buildTrafficLightPole(extraDisposables);
    tl.position.set(tx, 0.18, tz);
    tl.rotation.y = ry;
    applySketchbookToObject3D(tl, sketchUniforms, extraDisposables, undefined, { addOutlines: false, hatchStrength: 0.25 });
    scene.add(tl);
  }
  for (const [px, pz] of [
    [-25.5, 38.6],
    [-42.5, 38.6],
    [-11.5, 49.4],
    [-43.5, 49.4],
  ]) {
    const planter = buildPlanterBox(tex, extraDisposables);
    planter.position.set(px, 0.18, pz);
    applySketchbookToObject3D(planter, sketchUniforms, extraDisposables, undefined, { addOutlines: false, hatchStrength: 0.24 });
    scene.add(planter);
  }

  // === DISTRICT 4: MYSTIC FOREST (RUINS SANCTUARY & GIANT HERO TREE) ===
  const ruins = buildRuinsSanctuary(tex, extraDisposables);
  ruins.group.position.set(FOREST_RUINS_CENTER.x, 0, FOREST_RUINS_CENTER.z);
  applySketchbookToObject3D(ruins.group, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.016,
    heroBoil: true,
    boilAmplitude: 0.014,
    hatchStrength: 0.38,
    hatchScale: 1.25,
  });
  scene.add(ruins.group);
  placeAO(FOREST_RUINS_CENTER.x, 0.04, FOREST_RUINS_CENTER.z, 7.6, 0.44);

  const heroTree = buildGnarledHeroTree(tex, extraDisposables);
  heroTree.position.set(63.0, mainlandGroundHeightAt(63.0, -10.5), -10.5);
  applySketchbookToObject3D(heroTree, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.016,
    hatchStrength: 0.34,
    hatchScale: 1.35,
    minOutlineRadius: 0.9,
  });
  scene.add(heroTree);
  placeAO(63.0, mainlandGroundHeightAt(63.0, -10.5) + 0.05, -10.5, 4.8, 0.52);

  // Fallen mossy logs & glowing mushroom clusters around the ruins approach
  for (const [lx, lz, ry] of [
    [35.2, 11.2, 0.5],
    [59.0, 15.8, -0.7],
    [71.8, -8.5, 1.1],
  ]) {
    const log = buildMossyLog(tex, extraDisposables);
    log.position.set(lx, mainlandGroundHeightAt(lx, lz), lz);
    log.rotation.y = ry;
    applySketchbookToObject3D(log, sketchUniforms, extraDisposables, worldOutlineMeshes, {
      addOutlines: true,
      outlineThickness: 1.022,
      hatchStrength: 0.34,
    });
    scene.add(log);
  }
  for (const [mx, mz] of [
    [38.5, 8.8],
    [41.5, 1.0],
    [58.8, 9.6],
    [61.2, -5.2],
    [69.4, 14.2],
    [72.2, -2.5],
  ]) {
    const shrooms = buildGlowingMushroomCluster(extraDisposables);
    shrooms.position.set(mx, mainlandGroundHeightAt(mx, mz), mz);
    scene.add(shrooms);
  }

  // Grounded park benches around Village Plaza, Academy Quad, and City Sidewalk
  const benchSpecs: Array<{ x: number; y: number; z: number; yaw: number }> = [
    { x: -8.6, y: 0.08, z: -4.2, yaw: Math.atan2(8.6, 4.2) },
    { x: 8.6, y: 0.08, z: 3.6, yaw: Math.atan2(-8.6, -3.6) },
    { x: -45.5, y: 0.06, z: -2.0, yaw: Math.PI * 0.5 },
    { x: -24.5, y: 0.18, z: 38.6, yaw: 0 },
  ];
  for (const bs of benchSpecs) {
    const bench = buildParkBench(tex);
    bench.position.set(bs.x, bs.y, bs.z);
    bench.rotation.y = bs.yaw;
    applySketchbookToObject3D(bench, sketchUniforms, extraDisposables, worldOutlineMeshes, {
      addOutlines: true,
      outlineThickness: 1.024,
      hatchStrength: 0.3,
    });
    scene.add(bench);
    placeAO(bs.x, bs.y + 0.02, bs.z, 1.5, 0.36);
  }

  // Glowing wrought-iron street lanterns lining roads, Academy promenade, and City avenue
  const lanternSpecs: Array<{ x: number; y: number; z: number; yaw: number }> = [
    { x: -8.4, y: 0.08, z: -8.8, yaw: 0 },
    { x: 8.4, y: 0.08, z: -8.8, yaw: Math.PI },
    { x: -18.5, y: 0.05, z: -7.2, yaw: Math.PI * 0.5 },
    { x: -27.5, y: 0.05, z: -0.8, yaw: -Math.PI * 0.5 },
    { x: -49.5, y: 0.06, z: -9.8, yaw: 0 },
    { x: -12.0, y: 0.18, z: 38.8, yaw: 0 },
    { x: -26.0, y: 0.18, z: 38.8, yaw: 0 },
    { x: -40.0, y: 0.18, z: 38.8, yaw: 0 },
    { x: -16.0, y: 0.18, z: 49.2, yaw: Math.PI },
    { x: -40.0, y: 0.18, z: 49.2, yaw: Math.PI },
    { x: 24.5, y: 0.04, z: 2.2, yaw: -Math.PI * 0.5 },
    { x: 34.5, y: 0.04, z: 8.8, yaw: Math.PI * 0.5 },
  ];
  for (const ls of lanternSpecs) {
    const lantern = buildStreetLantern();
    lantern.position.set(ls.x, ls.y, ls.z);
    lantern.rotation.y = ls.yaw;
    applySketchbookToObject3D(lantern, sketchUniforms, extraDisposables, worldOutlineMeshes, {
      addOutlines: true,
      outlineThickness: 1.028,
      minOutlineRadius: 0.25,
      hatchStrength: 0.28,
    });
    scene.add(lantern);
    placeAO(ls.x, ls.y + 0.02, ls.z, 0.75, 0.34);
  }

  // 6. Sky Island Sanctuary + Temple Gate Pylons + Flush 24-Step Rainbow Sky Stairway (geometry strictly untouched!)
  const skyIsland = buildSkyIslandSanctuary(tex);
  skyIsland.group.position.set(SKY_ISLAND_CENTER.x, SKY_ISLAND_Y, SKY_ISLAND_CENTER.z);
  applySketchbookToObject3D(skyIsland.group, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.012,
    heroBoil: true,
    boilAmplitude: 0.015,
    hatchStrength: 0.34,
    hatchScale: 1.15,
    minOutlineRadius: 0.75,
  });
  scene.add(skyIsland.group);

  // Twin ceremonial gate pylons flanking the Rainbow Stairway arrival on Sky Island
  const gatePylons = buildSkyTempleGatePylons(tex);
  gatePylons.group.position.set(0, SKY_ISLAND_Y, -39.2);
  applySketchbookToObject3D(gatePylons.group, sketchUniforms, extraDisposables, worldOutlineMeshes, {
    addOutlines: true,
    outlineThickness: 1.018,
    heroBoil: true,
    boilAmplitude: 0.012,
    hatchStrength: 0.34,
  });
  scene.add(gatePylons.group);
  placeAO(-4.2, SKY_ISLAND_Y + 0.03, -39.2, 1.4, 0.44);
  placeAO(4.2, SKY_ISLAND_Y + 0.03, -39.2, 1.4, 0.44);

  // Weather-responsive sunlit God-Ray Cones around the Sky Island Ancient Temple
  const godRayControllers: GodRayMaterialController[] = [];
  const godRayGroup = new THREE.Group();
  const raySpecs: Array<{ x: number; y: number; z: number; rx: number; rz: number; rTop: number; rBot: number; h: number }> = [
    { x: 0, y: SKY_ISLAND_Y + 9.2, z: -60.5, rx: 0.18, rz: -0.22, rTop: 1.6, rBot: 6.2, h: 19 },
    { x: -7.0, y: SKY_ISLAND_Y + 8.6, z: -57.2, rx: 0.2, rz: -0.25, rTop: 1.1, rBot: 4.5, h: 18 },
    { x: 7.0, y: SKY_ISLAND_Y + 8.6, z: -57.2, rx: 0.16, rz: -0.25, rTop: 1.1, rBot: 4.5, h: 18 },
    { x: -4.2, y: SKY_ISLAND_Y + 10.0, z: -65.5, rx: 0.18, rz: -0.2, rTop: 1.2, rBot: 4.8, h: 20 },
    { x: 4.2, y: SKY_ISLAND_Y + 10.0, z: -65.5, rx: 0.18, rz: -0.2, rTop: 1.2, rBot: 4.8, h: 20 },
  ];
  for (const rs of raySpecs) {
    const ctrl = createGodRayMaterial(0xfff2c2);
    godRayControllers.push(ctrl);
    const geo = new THREE.ConeGeometry(rs.rBot, rs.h, 18, 1, true);
    const mesh = new THREE.Mesh(geo, ctrl.material);
    mesh.position.set(rs.x, rs.y, rs.z);
    mesh.rotation.set(rs.rx, 0, rs.rz);
    mesh.renderOrder = 2;
    godRayGroup.add(mesh);
    extraDisposables.push(geo, ctrl.material);
  }
  scene.add(godRayGroup);

  // Drifting Layered Cloud Rings strictly BELOW y = 18.2m hugging Sky Island (clear of mainland trees)
  const cloudPuffGeo = new THREE.IcosahedronGeometry(1.0, 1);
  const innerCloudMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf8,
    emissive: 0xe6f0ff,
    emissiveIntensity: 0.24,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: 0.84,
  });
  const outerCloudMat = new THREE.MeshStandardMaterial({
    color: 0xf6f9ff,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.18,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
  });
  extraDisposables.push(cloudPuffGeo, innerCloudMat, outerCloudMat);

  const cloudRingInner = new THREE.Group();
  cloudRingInner.position.set(SKY_ISLAND_CENTER.x, 13.4, SKY_ISLAND_CENTER.z);
  const cloudRingOuter = new THREE.Group();
  cloudRingOuter.position.set(SKY_ISLAND_CENTER.x, 10.2, SKY_ISLAND_CENTER.z);

  const addCloudCluster = (
    parent: THREE.Group,
    mat: THREE.MeshStandardMaterial,
    angle: number,
    rad: number,
    yOff: number,
    scaleMul: number,
  ) => {
    const cluster = new THREE.Group();
    cluster.position.set(Math.cos(angle) * rad, yOff, Math.sin(angle) * rad);
    cluster.rotation.y = angle + Math.PI * 0.5;
    const puffs = [
      { ox: 0, oy: 0.15, oz: 0, sx: 2.3, sy: 1.05, sz: 1.9 },
      { ox: -1.7, oy: -0.15, oz: 0.2, sx: 1.75, sy: 0.82, sz: 1.45 },
      { ox: 1.65, oy: -0.12, oz: -0.15, sx: 1.8, sy: 0.85, sz: 1.5 },
    ];
    for (const p of puffs) {
      const m = new THREE.Mesh(cloudPuffGeo, mat);
      m.position.set(p.ox * scaleMul, p.oy * scaleMul, p.oz * scaleMul);
      m.scale.set(p.sx * scaleMul, p.sy * scaleMul, p.sz * scaleMul);
      cluster.add(m);
    }
    parent.add(cluster);
  };

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = 21.8 + (i % 2) * 1.9;
    addCloudCluster(cloudRingInner, innerCloudMat, a, rad, (rand() - 0.5) * 0.8, 0.92 + rand() * 0.26);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.22;
    const rad = 25.8 + (i % 3) * 1.8;
    addCloudCluster(cloudRingOuter, outerCloudMat, a, rad, (rand() - 0.5) * 1.1, 1.0 + rand() * 0.32);
  }
  scene.add(cloudRingInner, cloudRingOuter);

  const stairLen = STAIR_START_Z - STAIR_END_Z; // 24m
  const stepDepth = stairLen / STAIR_COUNT;
  const stepRise = SKY_ISLAND_Y / STAIR_COUNT;
  const stepGeo = new THREE.BoxGeometry(STAIR_HALF_WIDTH * 2, stepRise * 0.92, stepDepth * 1.18);

  const railMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.35,
  });
  for (let i = 0; i < STAIR_COUNT; i++) {
    const t = i / STAIR_COUNT;
    const hue = 0.01 + t * 0.84;
    const col = new THREE.Color().setHSL(hue, 0.86, 0.52);
    const stepMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.06,
      roughness: 0.38,
      metalness: 0.06,
    });
    const stepMesh = new THREE.Mesh(stepGeo, stepMat);
    const sz = STAIR_START_Z - (i + 0.5) * stepDepth;
    const sy = (i + 0.5) * stepRise;
    stepMesh.position.set(0, sy, sz);
    stepMesh.receiveShadow = true;
    stepMesh.castShadow = !isSoftwareGl;
    scene.add(stepMesh);
  }
  // Glowing side rails along the Rainbow Stairway
  const slopeAngle = Math.atan2(SKY_ISLAND_Y, stairLen);
  const railLength = Math.hypot(stairLen, SKY_ISLAND_Y);
  const railGeo = new THREE.BoxGeometry(0.16, 0.16, railLength);
  for (const sx of [-STAIR_HALF_WIDTH - 0.08, STAIR_HALF_WIDTH + 0.08]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(sx, SKY_ISLAND_Y * 0.5 + 0.95, (STAIR_START_Z + STAIR_END_Z) * 0.5);
    rail.rotation.x = slopeAngle;
    scene.add(rail);
  }

  // 7. Ascent & Return Portals
  const portalRefs: WorldRefs['portals'] = [];
  for (const p of PORTALS) {
    const arch = buildPortalArch(p.color, tex);
    arch.group.position.set(p.position.x, p.position.y, p.position.z);
    applySketchbookToObject3D(arch.group, sketchUniforms, extraDisposables, worldOutlineMeshes, {
      addOutlines: true,
      outlineThickness: 1.018,
      heroBoil: true,
      boilAmplitude: 0.01,
      hatchStrength: 0.3,
    });
    scene.add(arch.group);
    placeAO(p.position.x, p.position.y + 0.03, p.position.z, 2.35, 0.45);
    portalRefs.push({ id: p.id, ring: arch.ring, core: arch.core });
  }

  // 8. 6 Expressive Anime Chibi NPCs (Luna, Ethan, Mira, Alden, Lyra, Alex)
  const npcs = new Map<string, ChibiRig>();
  const npcStyles: Record<
    string,
    {
      eye: string;
      hairStyle: 'spiky' | 'bob' | 'ponytail' | 'twintails' | 'wavy';
      hat: 'wizard' | 'straw' | 'sailor' | 'ranger' | 'crown' | 'none';
      backpack?: 'none' | 'explorer' | 'satchel' | 'wings';
      accessory?: 'none' | 'glasses' | 'scarf_star' | 'cat_ears' | 'headphones' | 'wizard_hat' | 'halo';
      staff?: boolean;
    }
  > = {
    budi: { eye: '#2b5ea8', hairStyle: 'bob', hat: 'straw', backpack: 'satchel' }, // Luna
    clara: { eye: '#6d39a8', hairStyle: 'wavy', hat: 'wizard', accessory: 'glasses', staff: true }, // Ethan
    dina: { eye: '#a84c28', hairStyle: 'twintails', hat: 'none', backpack: 'satchel', accessory: 'scarf_star' }, // Mira
    arif: { eye: '#2d7a4f', hairStyle: 'spiky', hat: 'ranger', backpack: 'explorer' }, // Alden
    sari: { eye: '#0e7490', hairStyle: 'ponytail', hat: 'sailor' }, // Lyra
    kael: { eye: '#0ea5e9', hairStyle: 'wavy', hat: 'crown', backpack: 'wings', staff: true }, // Alex
  };
  for (const npc of NPC_PLACEMENTS) {
    const style = npcStyles[npc.id] ?? { eye: '#2e5da8', hairStyle: 'bob', hat: 'none' };
    const rig = buildChibiCharacter({
      outfitColor: npc.outfitColor,
      hairColor: npc.hairColor,
      accentColor: npc.accentColor,
      eyeColorHex: style.eye,
      hairStyle: style.hairStyle,
      hatStyle: style.hat,
      backpackStyle: style.backpack ?? 'none',
      accessory: style.accessory ?? 'none',
      hasStaff: style.staff,
      outlinesVisible: true,
      timeUniform,
      sunDirUniform,
      sketchUniforms,
      contactShadowTex: tex.contactShadow,
    });
    const y = npc.region === 'sky' ? SKY_ISLAND_Y : mainlandGroundHeightAt(npc.position.x, npc.position.z);
    rig.root.position.set(npc.position.x, y, npc.position.z);
    rig.root.rotation.y = npc.facingYaw;
    scene.add(rig.root);
    npcs.set(npc.id, rig);
  }

  // 8b. Pulsing Ground Focus Ring beneath nearby interactable NPC or portal
  const focusGroup = new THREE.Group();
  focusGroup.visible = false;
  const focusRingGeo = new THREE.RingGeometry(1.12, 1.38, 40);
  focusRingGeo.rotateX(-Math.PI / 2);
  const focusRingMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const focusRingMesh = new THREE.Mesh(focusRingGeo, focusRingMat);
  focusRingMesh.renderOrder = 3;
  const focusInnerGeo = new THREE.RingGeometry(0.65, 1.12, 40);
  focusInnerGeo.rotateX(-Math.PI / 2);
  const focusInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const focusInnerMesh = new THREE.Mesh(focusInnerGeo, focusInnerMat);
  focusInnerMesh.renderOrder = 3;
  focusGroup.add(focusInnerMesh, focusRingMesh);
  scene.add(focusGroup);
  extraDisposables.push(focusRingGeo, focusRingMat, focusInnerGeo, focusInnerMat);

  let focusActive = false;
  const setFocusTarget = (x: number, y: number, z: number, colorHex: number | null) => {
    if (colorHex === null) {
      focusActive = false;
      focusGroup.visible = false;
      return;
    }
    focusActive = true;
    focusGroup.visible = true;
    focusGroup.position.set(x, y + 0.06, z);
    focusRingMat.color.setHex(colorHex);
    focusInnerMat.color.setHex(colorHex);
  };

  const setNpcOutlinesVisible = (visible: boolean) => {
    npcs.forEach((rig) => rig.setOutlinesVisible(visible));
  };
  const setWorldOutlinesVisible = (visible: boolean) => {
    for (let i = 0; i < worldOutlineMeshes.length; i++) {
      worldOutlineMeshes[i].visible = visible;
    }
  };

  // 8c. 10 Glowing Interactive 3D Study Beacons (2 per region -> 60 words!)
  const beaconPedGeo = new THREE.CylinderGeometry(0.42, 0.56, 0.72, 8);
  const beaconCapGeo = new THREE.CylinderGeometry(0.48, 0.44, 0.14, 8);
  const beaconCrystalGeo = new THREE.OctahedronGeometry(0.36, 0);
  const beaconHaloGeo = new THREE.TorusGeometry(0.56, 0.04, 8, 24);
  const beaconPedMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xe6e0d4,
      roughness: 0.72,
      metalness: 0.08,
    }),
    { timeUniform, sunDirUniform, sketchUniforms, hatchStrength: 0.28, hatchScale: 1.6 },
  );
  extraDisposables.push(beaconPedGeo, beaconCapGeo, beaconCrystalGeo, beaconHaloGeo, beaconPedMat);

  interface BeaconVisual {
    id: string;
    baseColor: number;
    discovered: boolean;
    crystal: THREE.Mesh;
    crystalMat: THREE.MeshStandardMaterial;
    halo: THREE.Mesh;
    haloMat: THREE.MeshBasicMaterial;
    phase: number;
  }
  const beaconVisuals = new Map<string, BeaconVisual>();
  const beaconPickMeshes: THREE.Mesh[] = [];

  for (let i = 0; i < STUDY_BEACONS.length; i++) {
    const b = STUDY_BEACONS[i];
    const by = b.region === 'sky' ? SKY_ISLAND_Y : mainlandGroundHeightAt(b.position.x, b.position.z);
    const group = new THREE.Group();
    group.position.set(b.position.x, by, b.position.z);

    const ped = new THREE.Mesh(beaconPedGeo, beaconPedMat);
    ped.position.y = 0.36;
    ped.castShadow = !isSoftwareGl;
    ped.receiveShadow = true;
    group.add(ped);

    const cap = new THREE.Mesh(beaconCapGeo, beaconPedMat);
    cap.position.y = 0.76;
    cap.receiveShadow = true;
    group.add(cap);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: b.color,
      emissive: b.color,
      emissiveIntensity: 1.05,
      roughness: 0.18,
      metalness: 0.25,
    });
    const crystal = new THREE.Mesh(beaconCrystalGeo, crystalMat);
    crystal.position.y = 1.55;
    crystal.userData.beaconId = b.id;
    group.add(crystal);

    const haloMat = new THREE.MeshBasicMaterial({
      color: b.color,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(beaconHaloGeo, haloMat);
    halo.position.y = 1.55;
    halo.rotation.x = Math.PI * 0.5;
    halo.userData.beaconId = b.id;
    group.add(halo);

    extraDisposables.push(crystalMat, haloMat);
    scene.add(group);
    placeAO(b.position.x, by + 0.04, b.position.z, 0.95, 0.42);
    beaconVisuals.set(b.id, {
      id: b.id,
      baseColor: b.color,
      discovered: false,
      crystal,
      crystalMat,
      halo,
      haloMat,
      phase: i * 0.85,
    });
    beaconPickMeshes.push(crystal, halo);
  }

  const setBeaconDiscovered = (id: string, discovered: boolean) => {
    const bv = beaconVisuals.get(id);
    if (!bv) return;
    bv.discovered = discovered;
    const col = discovered ? 0x10b981 : bv.baseColor;
    bv.crystalMat.color.setHex(col);
    bv.crystalMat.emissive.setHex(col);
    bv.crystalMat.emissiveIntensity = discovered ? 0.42 : 1.05;
    bv.haloMat.color.setHex(col);
    bv.haloMat.opacity = discovered ? 0.36 : 0.78;
  };

  // 9. Living Instanced World: 4 Regional Tree Species, Grass Tufts, Wildflowers, Rocks
  const dummy = new THREE.Object3D();
  const cInstance = new THREE.Color();

  const trunkMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.bark.map,
      normalMap: tex.bark.normalMap,
      roughness: 0.9,
    }),
    { timeUniform, sunDirUniform, sketchUniforms, hatchStrength: 0.3, hatchScale: 1.25, rimIntensity: 0.12 },
  );
  const foliageMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.0,
    }),
    {
      rimColor: 0xfff4dc,
      rimIntensity: 0.34,
      subsurface: 0.42,
      windStrength: 0.08,
      windSpeed: 1.5,
      useInstancedWind: true,
      timeUniform,
      sunDirUniform,
      sketchUniforms,
      hatchStrength: 0.16,
      hatchScale: 0.85,
    },
  );

  // Collect tree positions around outer village, mystic forest, hills, and Sky Island
  interface TreeSpot {
    x: number;
    y: number;
    z: number;
    scale: number;
    species: 0 | 1 | 2 | 3; // 0 Oak, 1 Sakura, 2 Pine, 3 Golden Sky Willow
  }
  const treeSpots: TreeSpot[] = [];

  for (let i = 0; i < 155; i++) {
    const angle = (i / 155) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const rad = 22 + rand() * 72;
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;
    // Keep clear of Harmony Village plaza, cottages, market, windmill knoll
    if (Math.hypot(tx, tz) < 25.5) continue;
    if (Math.hypot(tx - WINDMILL_KNOLL_CENTER.x, tz - WINDMILL_KNOLL_CENTER.z) < 11) continue;
    // Keep clear of Knowledge Academy walled campus & east ceremonial promenade
    if (tx > -72 && tx < -28 && tz > -26 && tz < 18) continue;
    if (tx > -35 && tx < -12 && tz > -9.5 && tz < 2.0) continue;
    // Keep clear of Modern City avenue, sidewalks, buildings, and Clock Tower plaza
    if (tx > -64 && tx < -2 && tz > 24 && tz < 63) continue;
    if (Math.hypot(tx + 12, tz - 24) < 8) continue;
    // Keep clear of Sky Island ground footprint & Rainbow Stairway apron
    if (Math.abs(tx) < 10 && tz < -8 && tz > -42) continue;
    if (Math.hypot(tx - SKY_ISLAND_CENTER.x, tz - SKY_ISLAND_CENTER.z) < 24) continue;
    // Keep clear of river, Mystic bridge, trail, Ruins Sanctuary, and hero gnarled tree
    if (Math.abs(tx - riverCenterX(tz)) < riverHalfWidth(tz) + 2.8) continue;
    if (tx > 12 && tx < 62 && Math.abs(tz - FOREST_BRIDGE_Z) < 6.0) continue;
    if (Math.hypot(tx - FOREST_RUINS_CENTER.x, tz - FOREST_RUINS_CENTER.z) < 12.5) continue;
    if (Math.hypot(tx - 63.0, tz + 10.5) < 7.5) continue;

    const ty = mainlandGroundHeightAt(tx, tz);
    let species: 0 | 1 | 2 | 3 = 0;
    if (tx > 30) species = rand() > 0.32 ? 2 : 0; // Mystic Forest pines & oaks
    else if (tz > 22 || tx < -26) species = rand() > 0.42 ? 1 : 0; // Sakura around city & academy
    else species = i % 3 === 0 ? 1 : 0;
    treeSpots.push({ x: tx, y: ty, z: tz, scale: 0.9 + rand() * 0.56, species });
  }
  // Golden Sky Willows perched along the Sky Island rim
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.55;
    const tx = SKY_ISLAND_CENTER.x + Math.cos(a) * 16.5;
    const tz = SKY_ISLAND_CENTER.z + Math.sin(a) * 16.5;
    if (Math.abs(tx) < 5 && tz > SKY_ISLAND_CENTER.z) continue;
    treeSpots.push({ x: tx, y: SKY_ISLAND_Y, z: tz, scale: 0.9 + rand() * 0.25, species: 3 });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.4, 2.8, 7);
  trunkGeo.translate(0, 1.4, 0);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
  trunkInst.castShadow = !isSoftwareGl;
  trunkInst.receiveShadow = true;

  const crownGeo = new THREE.IcosahedronGeometry(1.75, 1);
  crownGeo.translate(0, 3.6, 0);
  const crownInst = new THREE.InstancedMesh(crownGeo, foliageMat, treeSpots.length * 3);
  crownInst.castShadow = !isSoftwareGl;

  let crownIdx = 0;
  for (let i = 0; i < treeSpots.length; i++) {
    const t = treeSpots[i];
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(t.scale, t.scale * (t.species === 2 ? 1.25 : 1.0), t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    // Primary crown silhouette
    if (t.species === 0) cInstance.setHex(0x3a8d3c).offsetHSL((rand() - 0.5) * 0.04, 0.05, (rand() - 0.5) * 0.08);
    else if (t.species === 1) cInstance.setHex(0xee78a8).offsetHSL((rand() - 0.5) * 0.02, 0.04, (rand() - 0.5) * 0.06);
    else if (t.species === 2) cInstance.setHex(0x215b42).offsetHSL((rand() - 0.5) * 0.03, 0.05, (rand() - 0.5) * 0.06);
    else cInstance.setHex(0xe8a825).offsetHSL((rand() - 0.5) * 0.02, 0.04, (rand() - 0.5) * 0.06);

    dummy.scale.set(
      t.scale * (t.species === 2 ? 0.88 : 1.12),
      t.scale * (t.species === 2 ? 1.3 : 0.92),
      t.scale * (t.species === 2 ? 0.88 : 1.12),
    );
    dummy.updateMatrix();
    crownInst.setMatrixAt(crownIdx, dummy.matrix);
    crownInst.setColorAt(crownIdx, cInstance);
    crownIdx++;

    // Secondary offset canopy lobe for fuller Ghibli silhouette
    dummy.position.set(t.x + (rand() - 0.5) * 1.15, t.y + 0.85 * t.scale, t.z + (rand() - 0.5) * 1.15);
    dummy.scale.setScalar(t.scale * (t.species === 2 ? 0.65 : 0.74));
    dummy.updateMatrix();
    crownInst.setMatrixAt(crownIdx, dummy.matrix);
    crownInst.setColorAt(crownIdx, cInstance.clone().offsetHSL(0, 0, 0.06));
    crownIdx++;

    // Third sunlit top tuft lobe for layered painterly depth
    dummy.position.set(t.x + (rand() - 0.5) * 0.6, t.y + (t.species === 2 ? 2.1 : 1.45) * t.scale, t.z + (rand() - 0.5) * 0.6);
    dummy.scale.setScalar(t.scale * (t.species === 2 ? 0.44 : 0.56));
    dummy.updateMatrix();
    crownInst.setMatrixAt(crownIdx, dummy.matrix);
    crownInst.setColorAt(crownIdx, cInstance.clone().offsetHSL(0.01, 0.03, 0.1));
    crownIdx++;
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  scene.add(trunkInst, crownInst);

  // Instanced wind-swaying Grass Tufts (3-blade curved stylized tuft)
  const grassCount = 460;
  const grassBladeGeo = new THREE.BufferGeometry();
  {
    const verts: number[] = [];
    const normals: number[] = [];
    const angles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
    for (const a of angles) {
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const bw = 0.11;
      const bh = 0.52;
      const lean = 0.16;
      const x0 = -sin * bw;
      const z0 = cos * bw;
      const x1 = sin * bw;
      const z1 = -cos * bw;
      const tx = cos * lean;
      const tz = sin * lean;
      verts.push(x0, 0, z0, x1, 0, z1, tx, bh, tz);
      normals.push(cos, 0.45, sin, cos, 0.45, sin, cos, 0.65, sin);
    }
    grassBladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    grassBladeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    grassBladeGeo.computeVertexNormals();
  }
  const grassInstMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
    {
      rimColor: 0xc2f27a,
      rimIntensity: 0.16,
      subsurface: 0.35,
      windStrength: 0.13,
      windSpeed: 2.1,
      useInstancedWind: true,
      timeUniform,
      sunDirUniform,
      sketchUniforms,
      hatchStrength: 0.08,
      hatchScale: 0.7,
    },
  );
  const grassInst = new THREE.InstancedMesh(grassBladeGeo, grassInstMat, grassCount);
  let gi = 0;
  for (let attempt = 0; attempt < 1500 && gi < grassCount; attempt++) {
    const gx = (rand() - 0.5) * 165;
    const gz = (rand() - 0.5) * 165;
    if (Math.hypot(gx, gz) < 16.5) continue;
    if (gx > -69 && gx < -31 && gz > -23 && gz < 15) continue;
    if (gx > -58 && gx < -4 && gz > 26 && gz < 61) continue;
    if (Math.hypot(gx - FOREST_RUINS_CENTER.x, gz - FOREST_RUINS_CENTER.z) < 7.5) continue;
    if (Math.abs(gx - riverCenterX(gz)) < riverHalfWidth(gz) + 1.4) continue;
    if (isOnRiverBridge(gx, gz)) continue;
    const gy = mainlandGroundHeightAt(gx, gz);
    if (gy < -0.2) continue;
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    const s = 0.72 + rand() * 0.7;
    dummy.scale.set(s, s * (0.75 + rand() * 0.5), s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(gi, dummy.matrix);
    cInstance.setHex(0x4a9e33).offsetHSL((rand() - 0.5) * 0.05, 0.04, (rand() - 0.5) * 0.1);
    grassInst.setColorAt(gi, cInstance);
    gi++;
  }
  grassInst.count = gi;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  scene.add(grassInst);

  // Instanced Wildflowers
  const flowerCount = 210;
  const flowerGeo = new THREE.DodecahedronGeometry(0.16, 0);
  flowerGeo.translate(0, 0.36, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const flowerPalette = [0xfef08a, 0xfbcfe8, 0xffffff, 0xbae6fd, 0xfdba74];
  let fi = 0;
  for (let attempt = 0; attempt < 680 && fi < flowerCount; attempt++) {
    const fx = (rand() - 0.5) * 155;
    const fz = (rand() - 0.5) * 155;
    if (Math.hypot(fx, fz) < 16.0) continue;
    if (fx > -69 && fx < -31 && fz > -23 && fz < 15) continue;
    if (fx > -58 && fx < -4 && fz > 26 && fz < 61) continue;
    if (Math.abs(fx - riverCenterX(fz)) < riverHalfWidth(fz) + 1.5) continue;
    const fy = mainlandGroundHeightAt(fx, fz);
    if (fy < -0.1) continue;
    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.8 + rand() * 0.6);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(fi, dummy.matrix);
    cInstance.setHex(flowerPalette[fi % flowerPalette.length]);
    flowerInst.setColorAt(fi, cInstance);
    fi++;
  }
  flowerInst.count = fi;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  flowerInst.computeBoundingSphere();
  scene.add(flowerInst);

  // Instanced Stylized Rocks along hills and river banks
  const rockCount = 78;
  const rockGeo = new THREE.DodecahedronGeometry(0.85, 0);
  const rockMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({ color: 0x738294, roughness: 0.88, flatShading: true }),
    { timeUniform, sunDirUniform, sketchUniforms, hatchStrength: 0.32, hatchScale: 1.15, rimIntensity: 0.16 },
  );
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.receiveShadow = true;
  rockInst.castShadow = !isSoftwareGl;
  let ri = 0;
  for (let attempt = 0; attempt < 260 && ri < rockCount; attempt++) {
    const isBank = ri < 34;
    const rz = (rand() - 0.5) * 140;
    const rx = isBank
      ? riverCenterX(rz) + (ri % 2 === 0 ? 1 : -1) * (riverHalfWidth(rz) + 0.9 + rand() * 1.8)
      : Math.cos(attempt * 1.7) * (68 + rand() * 28);
    if (Math.hypot(rx, rz) < 22.0) continue;
    if (rx > -71 && rx < -30 && rz > -25 && rz < 16) continue;
    if (rx > -60 && rx < -3 && rz > 25 && rz < 62) continue;
    if (Math.abs(rx) < 9 && rz < -10 && rz > -40) continue;
    if (isOnRiverBridge(rx, rz) || (Math.abs(rz - FOREST_BRIDGE_Z) < 6.5 && Math.abs(rx - riverCenterX(FOREST_BRIDGE_Z)) < 11.0)) continue;
    if (Math.hypot(rx - FOREST_RUINS_CENTER.x, rz - FOREST_RUINS_CENTER.z) < 9.5) continue;
    const ry = mainlandGroundHeightAt(rx, rz);
    dummy.position.set(rx, ry + 0.25, rz);
    dummy.rotation.set(rand(), rand(), rand());
    dummy.scale.set(0.8 + rand() * 1.15, 0.5 + rand() * 0.72, 0.8 + rand() * 1.15);
    dummy.updateMatrix();
    rockInst.setMatrixAt(ri, dummy.matrix);
    cInstance.setHex(0x7e8c9c).offsetHSL(0, 0, (rand() - 0.5) * 0.12);
    rockInst.setColorAt(ri, cInstance);
    ri++;
  }
  rockInst.count = ri;
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  scene.add(rockInst);

  // Instanced Multi-Frond Ferns (shady forest floor & near trees)
  const fernCount = 110;
  const fernGeo = new THREE.BufferGeometry();
  {
    const verts: number[] = [];
    const normals: number[] = [];
    const fronds = 5;
    for (let f = 0; f < fronds; f++) {
      const a = (f / fronds) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const w = 0.22;
      const len = 1.05;
      const h = 0.42;
      const x0 = -sin * w;
      const z0 = cos * w;
      const x1 = sin * w;
      const z1 = -cos * w;
      const mx = cos * (len * 0.55);
      const mz = sin * (len * 0.55);
      const tx = cos * len;
      const tz = sin * len;
      // Lower half quad as 2 triangles + arching tip triangle
      verts.push(
        0, 0.04, 0, mx + x0, h, mz + z0, mx + x1, h, mz + z1,
        mx + x0, h, mz + z0, tx, h * 0.42, tz, mx + x1, h, mz + z1,
      );
      for (let k = 0; k < 6; k++) normals.push(0, 1, 0);
    }
    fernGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    fernGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    fernGeo.computeVertexNormals();
  }
  const fernMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
    {
      rimColor: 0xaef07a,
      rimIntensity: 0.22,
      subsurface: 0.32,
      windStrength: 0.09,
      windSpeed: 1.7,
      useInstancedWind: true,
      timeUniform,
      sunDirUniform,
      sketchUniforms,
      hatchStrength: 0.1,
    },
  );
  const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
  let fni = 0;
  for (let i = 0; i < treeSpots.length && fni < fernCount; i++) {
    const t = treeSpots[i];
    if (t.species === 3) continue; // Keep ferns on mainland forest floor
    const clusters = t.x > 14 ? 2 : 1;
    for (let c = 0; c < clusters && fni < fernCount; c++) {
      const a = rand() * Math.PI * 2;
      const r = 1.4 + rand() * 1.9;
      const fx = t.x + Math.cos(a) * r;
      const fz = t.z + Math.sin(a) * r;
      if (Math.hypot(fx, fz) < 13.5) continue;
      if (Math.abs(fx - riverCenterX(fz)) < riverHalfWidth(fz) + 0.9) continue;
      const fy = mainlandGroundHeightAt(fx, fz);
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.75 + rand() * 0.55);
      dummy.updateMatrix();
      fernInst.setMatrixAt(fni, dummy.matrix);
      cInstance.setHex(0x2c7a3d).offsetHSL((rand() - 0.5) * 0.03, 0.06, (rand() - 0.5) * 0.08);
      fernInst.setColorAt(fni, cInstance);
      fni++;
    }
  }
  fernInst.count = fni;
  fernInst.instanceMatrix.needsUpdate = true;
  if (fernInst.instanceColor) fernInst.instanceColor.needsUpdate = true;
  fernInst.computeBoundingSphere();
  scene.add(fernInst);
  extraDisposables.push(fernGeo, fernMat);

  // Instanced Swaying River Reeds along both Mystic River banks
  const reedCount = 120;
  const reedGeo = new THREE.BufferGeometry();
  {
    const verts: number[] = [];
    const normals: number[] = [];
    const stalks = 3;
    for (let s = 0; s < stalks; s++) {
      const ox = (s - 1) * 0.16;
      const oz = (s % 2 === 0 ? 1 : -1) * 0.1;
      const h = 1.35 + (s % 2) * 0.42;
      const w = 0.055;
      verts.push(ox - w, 0, oz, ox + w, 0, oz, ox + 0.04, h, oz + 0.05);
      normals.push(0, 0.25, 1, 0, 0.25, 1, 0, 0.5, 0.86);
    }
    reedGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    reedGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    reedGeo.computeVertexNormals();
  }
  const reedMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
    {
      rimColor: 0xd9f99d,
      rimIntensity: 0.22,
      subsurface: 0.36,
      windStrength: 0.16,
      windSpeed: 2.3,
      useInstancedWind: true,
      timeUniform,
      sunDirUniform,
      sketchUniforms,
      hatchStrength: 0.1,
    },
  );
  const reedInst = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
  let rdi = 0;
  for (let attempt = 0; attempt < 280 && rdi < reedCount; attempt++) {
    const rz = -62 + rand() * 128;
    if (Math.abs(rz - FOREST_BRIDGE_Z) < 4.4) continue; // Keep Mystic stone bridge clear
    const side = attempt % 2 === 0 ? 1 : -1;
    const rx = riverCenterX(rz) + side * (riverHalfWidth(rz) - 0.1 + rand() * 1.25);
    const ry = mainlandGroundHeightAt(rx, rz);
    dummy.position.set(rx, Math.max(-0.55, ry - 0.12), rz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const sc = 0.82 + rand() * 0.45;
    dummy.scale.set(sc, sc * (0.85 + rand() * 0.4), sc);
    dummy.updateMatrix();
    reedInst.setMatrixAt(rdi, dummy.matrix);
    cInstance.setHex(rdi % 3 === 0 ? 0x6ea342 : 0x45853c).offsetHSL((rand() - 0.5) * 0.03, 0.04, (rand() - 0.5) * 0.06);
    reedInst.setColorAt(rdi, cInstance);
    rdi++;
  }
  reedInst.count = rdi;
  reedInst.instanceMatrix.needsUpdate = true;
  if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;
  reedInst.computeBoundingSphere();
  scene.add(reedInst);
  extraDisposables.push(reedGeo, reedMat);

  // 10. Glowing Mystic River Fireflies
  const fireflyCount = 72;
  const fireflyBase = new Float32Array(fireflyCount * 3);
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const fz = (rand() - 0.5) * 70;
    const fx = riverCenterX(fz) + (rand() - 0.5) * 14;
    const fy = 0.8 + rand() * 3.4;
    fireflyBase[i * 3] = fx;
    fireflyBase[i * 3 + 1] = fy;
    fireflyBase[i * 3 + 2] = fz;
    fireflyPositions[i * 3] = fx;
    fireflyPositions[i * 3 + 1] = fy;
    fireflyPositions[i * 3 + 2] = fz;
  }
  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPositions, 3));
  const fireflyMat = new THREE.PointsMaterial({
    color: 0xd9f99d,
    size: 0.42,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflyPoints = new THREE.Points(fireflyGeo, fireflyMat);
  scene.add(fireflyPoints);

  // 11. Floating Sakura Petals / Sun Motes
  const petalCount = 85;
  const petalPositions = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = (rand() - 0.5) * 70;
    petalPositions[i * 3 + 1] = 1 + rand() * 14;
    petalPositions[i * 3 + 2] = (rand() - 0.5) * 70;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPositions, 3));
  const petalMat = new THREE.PointsMaterial({
    color: 0xfbcfe8,
    size: 0.28,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const petalPoints = new THREE.Points(petalGeo, petalMat);
  scene.add(petalPoints);

  // 12. 3D Rain Streaks (activated smoothly during rainy weather)
  const rainCount = 340;
  const rainPositions = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (rand() - 0.5) * 60;
    const ry = rand() * 28;
    const rz = (rand() - 0.5) * 60;
    rainPositions[i * 6] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.34;
    rainPositions[i * 6 + 4] = ry - 1.45;
    rainPositions[i * 6 + 5] = rz;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xe8e2d5,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  // 13. Zero-GC Sprint & Landing Dust Puffs Ring Buffer (InstancedMesh)
  const DUST_POOL_SIZE = 32;
  const dustPool: DustPuff[] = Array.from({ length: DUST_POOL_SIZE }, () => ({
    active: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    age: 0,
    life: 0.45,
    scale: 0.2,
  }));
  let dustCursor = 0;
  const dustGeo = new THREE.IcosahedronGeometry(0.24, 0);
  const dustMat = new THREE.MeshBasicMaterial({
    color: 0xf4eee0,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, DUST_POOL_SIZE);
  dustMesh.frustumCulled = false;
  for (let i = 0; i < DUST_POOL_SIZE; i++) {
    dummy.position.set(0, -100, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    dustMesh.setMatrixAt(i, dummy.matrix);
  }
  dustMesh.instanceMatrix.needsUpdate = true;
  scene.add(dustMesh);

  const spawnDust = (x: number, y: number, z: number, count: number, power = 1.0) => {
    for (let i = 0; i < count; i++) {
      const p = dustPool[dustCursor];
      dustCursor = (dustCursor + 1) % DUST_POOL_SIZE;
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.9) * power;
      p.active = true;
      p.pos.set(x + Math.cos(a) * 0.18, y + 0.12, z + Math.sin(a) * 0.18);
      p.vel.set(Math.cos(a) * spd, 0.7 + Math.random() * 0.8 * power, Math.sin(a) * spd);
      p.age = 0;
      p.life = 0.35 + Math.random() * 0.2;
      p.scale = 0.65 + Math.random() * 0.6 * power;
    }
  };

  // Ambient update (zero allocations per frame)
  const updateAmbient = (dt: number, elapsed: number, rainFactor: number, cloudCover: number) => {
    timeUniform.value = elapsed;
    skyDome.uniforms.uTime.value = elapsed;
    skyDome.uniforms.uRainFactor.value = rainFactor;
    skyDome.uniforms.uCloudCover.value = cloudCover;

    for (let i = 0; i < waterControllers.length; i++) {
      waterControllers[i].uniforms.uTime.value = elapsed;
      waterControllers[i].uniforms.uRainFactor.value = rainFactor;
    }

    // Rotate portals
    for (let i = 0; i < portalRefs.length; i++) {
      portalRefs[i].ring.rotation.z = elapsed * 1.15;
    }

    // Rotate Windmill sails smoothly
    windmill.bladePivot.rotation.z -= dt * 0.65;

    // Rotate Knowledge Academy bronze armillary sphere monument
    armillary.outerRing.rotation.y = elapsed * 0.45;
    armillary.outerRing.rotation.x = Math.sin(elapsed * 0.3) * 0.35 + 0.4;
    armillary.innerRing.rotation.x = -elapsed * 0.65;
    armillary.innerRing.rotation.z = elapsed * 0.35;

    // Orbit Academy floating luminous runes & core
    academyRunes.core.rotation.y = elapsed * 1.1;
    academyRunes.core.position.y = 3.2 + Math.sin(elapsed * 2.0) * 0.22;
    for (let i = 0; i < academyRunes.orbiters.length; i++) {
      const m = academyRunes.orbiters[i];
      const a = m.userData.angle + elapsed * 0.72;
      m.position.set(
        Math.cos(a) * 1.9,
        3.2 + Math.sin(elapsed * 1.8 + i * 1.05) * 0.28,
        Math.sin(a) * 1.9,
      );
      m.rotation.y = -a + Math.PI * 0.5;
    }

    // Bob & spin Sky Temple Gate Pylon capstones
    for (let i = 0; i < gatePylons.capstones.length; i++) {
      const cap = gatePylons.capstones[i];
      cap.position.y = cap.userData.baseY + Math.sin(elapsed * 2.2 + i * 1.4) * 0.22;
      cap.rotation.y = elapsed * 1.1 + i;
    }

    // Modulate Sky Island God-Ray cones (stronger in sun, fade softly in rain)
    const rayOpacity = Math.max(0, (1 - rainFactor) * (1 - cloudCover * 0.55) * 0.22);
    godRayGroup.visible = rayOpacity > 0.004;
    for (let i = 0; i < godRayControllers.length; i++) {
      godRayControllers[i].uniforms.uTime.value = elapsed;
      godRayControllers[i].uniforms.uOpacity.value = rayOpacity;
    }

    // Slowly counter-rotate layered cloud rings below Sky Island & tint for rain
    cloudRingInner.rotation.y += dt * 0.025;
    cloudRingOuter.rotation.y -= dt * 0.015;
    innerCloudMat.color.setRGB(
      1.0 - rainFactor * 0.44,
      0.99 - rainFactor * 0.41,
      0.97 - rainFactor * 0.34,
    );
    innerCloudMat.emissiveIntensity = Math.max(0.02, 0.24 * (1 - rainFactor * 0.85));
    outerCloudMat.color.setRGB(
      0.97 - rainFactor * 0.44,
      0.98 - rainFactor * 0.41,
      1.0 - rainFactor * 0.35,
    );
    outerCloudMat.emissiveIntensity = Math.max(0.02, 0.18 * (1 - rainFactor * 0.85));

    // Pulse Sky Island crystals & runes
    for (let i = 0; i < skyIsland.floatingCrystals.length; i++) {
      const cr = skyIsland.floatingCrystals[i];
      cr.position.y = cr.userData.baseY + Math.sin(elapsed * 1.4 + cr.userData.phase) * 0.55;
      cr.rotation.y = elapsed * 0.7 + cr.userData.phase;
    }

    // Animate NPC quest diamonds
    npcs.forEach((rig) => {
      if (rig.questMarker) {
        rig.questMarker.position.y = 2.62 + Math.sin(elapsed * 2.8) * 0.12;
        rig.questMarker.rotation.y = elapsed * 1.8;
      }
    });

    // Animate 10 floating 3D Study Beacons
    beaconVisuals.forEach((bv) => {
      const speed = bv.discovered ? 0.7 : 1.85;
      bv.crystal.position.y = 1.55 + Math.sin(elapsed * (bv.discovered ? 1.4 : 2.5) + bv.phase) * 0.16;
      bv.crystal.rotation.y = elapsed * speed + bv.phase;
      bv.halo.position.y = bv.crystal.position.y;
      bv.halo.rotation.z = -elapsed * (bv.discovered ? 0.4 : 1.15);
    });

    // Pulse ground focus ring beneath nearby interactable
    if (focusActive) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.4);
      const scale = 0.94 + pulse * 0.14;
      focusRingMesh.scale.set(scale, 1, scale);
      focusRingMat.opacity = 0.58 + pulse * 0.34;
      focusInnerMat.opacity = 0.14 + pulse * 0.16;
    }

    // Drift fireflies along Mystic River
    const fArr = fireflyGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < fireflyCount; i++) {
      const idx = i * 3;
      fArr[idx] = fireflyBase[idx] + Math.sin(elapsed * 0.8 + i) * 1.2;
      fArr[idx + 1] = fireflyBase[idx + 1] + Math.sin(elapsed * 1.4 + i * 1.3) * 0.55;
      fArr[idx + 2] = fireflyBase[idx + 2] + Math.cos(elapsed * 0.7 + i * 0.9) * 1.2;
    }
    fireflyGeo.attributes.position.needsUpdate = true;

    // Drift floating sakura petals
    const pArr = petalGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < petalCount; i++) {
      const idx = i * 3;
      pArr[idx] += Math.sin(elapsed * 0.7 + i) * 0.3 * dt;
      pArr[idx + 1] -= (0.65 + (i % 5) * 0.12) * dt;
      if (pArr[idx + 1] < 0.2) pArr[idx + 1] = 14 + (i % 4);
    }
    petalGeo.attributes.position.needsUpdate = true;

    // Rain streaks fall
    rainMat.opacity = rainFactor * 0.52;
    if (rainFactor > 0.03) {
      const rArr = rainGeo.attributes.position.array as Float32Array;
      const fall = 26 * dt;
      for (let i = 0; i < rainCount; i++) {
        const idx = i * 6;
        rArr[idx + 1] -= fall;
        rArr[idx + 4] -= fall;
        if (rArr[idx + 1] < 0) {
          rArr[idx + 1] += 28;
          rArr[idx + 4] += 28;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Update zero-GC dust puff pool
    let anyDust = false;
    for (let i = 0; i < DUST_POOL_SIZE; i++) {
      const p = dustPool[i];
      if (!p.active) continue;
      anyDust = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
        dustMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const t = p.age / p.life;
      p.pos.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(0.92);
      const s = p.scale * (1.0 - t * 0.85);
      dummy.position.copy(p.pos);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      dustMesh.setMatrixAt(i, dummy.matrix);
    }
    if (anyDust) {
      dustMesh.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    skyDome,
    waterControllers,
    timeUniform,
    sunDirUniform,
    sketchUniforms,
    wettableMaterials,
    npcs,
    portals: portalRefs,
    runeMeshes: skyIsland.runeMeshes,
    floatingCrystals: skyIsland.floatingCrystals,
    fireflyPoints,
    petalPoints,
    rainLines,
    dustMesh,
    dustPool,
    spawnDust,
    setFocusTarget,
    setNpcOutlinesVisible,
    setWorldOutlinesVisible,
    setBeaconDiscovered,
    beaconPickMeshes,
    updateAmbient,
    dispose: () => {
      terrainGeo.dispose();
      terrainMat.dispose();
      cobbleMat.dispose();
      riverGeo.dispose();
      riverWater.material.dispose();
      trunkGeo.dispose();
      trunkMat.dispose();
      crownGeo.dispose();
      foliageMat.dispose();
      grassBladeGeo.dispose();
      grassInstMat.dispose();
      flowerGeo.dispose();
      flowerMat.dispose();
      rockGeo.dispose();
      rockMat.dispose();
      fireflyGeo.dispose();
      fireflyMat.dispose();
      petalGeo.dispose();
      petalMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      for (const d of extraDisposables) d.dispose();
      npcs.forEach((rig) => rig.dispose());
    },
  };
}

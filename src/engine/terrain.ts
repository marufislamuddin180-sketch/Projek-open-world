export type RegionId = 'village' | 'academy' | 'forest' | 'harbor' | 'sky';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PortalDef {
  id: 'ascent' | 'return';
  label: string;
  labelId: string;
  position: Vec3;
  destination: Vec3;
  destinationYaw: number;
  color: number;
}

export interface NpcPlacement {
  id: string;
  name: string;
  region: RegionId;
  position: Vec2;
  facingYaw: number;
  outfitColor: number;
  hairColor: number;
  accentColor: number;
}

export interface RegionInfo {
  id: RegionId;
  name: string;
  nameId: string;
  center: Vec3;
  spawnYaw: number;
  description: string;
}

export interface ColliderCircle {
  x: number;
  z: number;
  radius: number;
  onSkyIsland?: boolean;
}

export interface ColliderBox {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY?: number;
  onSkyIsland?: boolean;
}

// === EXPANDED MAINLAND WORLD BOUNDS ===
export const WORLD_RADIUS = 112;
export const MAINLAND_PLAY_RADIUS = 96;

// === UNTOUCHED SKY ISLAND & RAINBOW STAIRWAY CONSTANTS ===
export const SKY_ISLAND_CENTER: Vec2 = { x: 0, z: -58 };
export const SKY_ISLAND_Y = 18.2;
export const SKY_ISLAND_RADIUS = 21.5;
export const SKY_ISLAND_CLAMP_RADIUS = 20.5;
export const SKY_ISLAND_SLAB_THICKNESS = 1.6;

export const STAIR_COUNT = 24;
export const STAIR_START_Z = -13;
export const STAIR_END_Z = -37;
export const STAIR_HALF_WIDTH = 2.85;
export const STAIR_CLAMP_HALF_WIDTH = 2.4;

export const PORTALS: readonly PortalDef[] = [
  {
    id: 'ascent',
    label: 'Sky Island Portal',
    labelId: 'Portal Pulau Langit',
    position: { x: 6.2, y: 0, z: -13.2 },
    destination: { x: -4.2, y: SKY_ISLAND_Y, z: -43.5 },
    destinationYaw: Math.PI,
    color: 0x38bdf8,
  },
  {
    id: 'return',
    label: 'Village Return Portal',
    labelId: 'Portal Kembali ke Desa',
    position: { x: 5.5, y: SKY_ISLAND_Y, z: -43.2 },
    destination: { x: 0, y: 0, z: -9.0 },
    destinationYaw: 0,
    color: 0xf59e0b,
  },
];

// === MAINLAND LANDMARK CENTERS (single source of truth for world, colliders, maps) ===
export const HARMONY_VILLAGE_CENTER: Vec2 = { x: 0, z: 0 };
export const WINDMILL_KNOLL_CENTER: Vec2 = { x: 27.5, z: -18.5 };
export const ACADEMY_CENTER: Vec2 = { x: -49.5, z: -2.5 };
export const CITY_AVENUE_Z = 44.0;
export const CITY_CENTER: Vec2 = { x: -26.0, z: CITY_AVENUE_Z };
export const FOREST_BRIDGE_Z = 6.0;
export const FOREST_RUINS_CENTER: Vec2 = { x: 66.5, z: 6.0 };

export const REGIONS: Record<RegionId, RegionInfo> = {
  village: {
    id: 'village',
    name: 'Harmony Village',
    nameId: 'Desa Harmoni',
    center: { x: 0, y: 0, z: 10.5 },
    spawnYaw: Math.PI,
    description: 'Expanded cobblestone plaza, fountain, cottages, market store, windmill knoll, and friendly guide Luna.',
  },
  academy: {
    id: 'academy',
    name: 'Knowledge Academy',
    nameId: 'Akademi Pengetahuan',
    center: { x: -42.5, y: 0, z: -2.0 },
    spawnYaw: -Math.PI * 0.62,
    description: 'Walled campus quad with Grand Library Hall, Observatory, Study Cloister, and bronze armillary monument.',
  },
  forest: {
    id: 'forest',
    name: 'Mystic Forest',
    nameId: 'Hutan Mistik',
    center: { x: 39.5, y: 0, z: FOREST_BRIDGE_Z },
    spawnYaw: Math.PI * 0.5,
    description: 'Wide winding river, arched cobblestone bridge, ancient ruins sanctuary, giant hero tree, and fireflies.',
  },
  harbor: {
    id: 'harbor',
    name: 'Modern City',
    nameId: 'Kota Modern',
    center: { x: -16.5, y: 0, z: 43.2 },
    spawnYaw: -Math.PI * 0.5,
    description: 'Warm pastel sunlit avenue with multi-story storefronts, cafe terrace, crosswalks, bus shelter, and clock tower.',
  },
  sky: {
    id: 'sky',
    name: 'Sky Island',
    nameId: 'Pulau Langit',
    center: { x: 0, y: SKY_ISLAND_Y, z: -47 },
    spawnYaw: Math.PI,
    description: 'Floating marble sanctuary above the clouds connected by the Rainbow Stairway.',
  },
};

export interface StudyBeaconDef {
  id: string;
  region: RegionId;
  label: string;
  labelId: string;
  position: Vec2;
  color: number;
  vocabIds: string[];
}

/**
 * 10 interactive glowing study beacons (2 per region) linking 3D world props
 * directly to the 60-word bilingual vocabulary dataset.
 */
export const STUDY_BEACONS: readonly StudyBeaconDef[] = [
  {
    id: 'beacon-village-fountain',
    region: 'village',
    label: 'Fountain Greetings Stone',
    labelId: 'Batu Sapaan Air Mancur',
    position: { x: 5.8, z: 4.4 },
    color: 0xf59e0b,
    vocabIds: ['v-05', 'v-06', 'v-07', 'v-08'],
  },
  {
    id: 'beacon-village-windmill',
    region: 'village',
    label: 'Windmill Knoll Scroll',
    labelId: 'Gulungan Bukit Kincir',
    position: { x: 20.5, z: -13.2 },
    color: 0x38bdf8,
    vocabIds: ['v-09', 'v-10', 'v-11', 'v-12'],
  },
  {
    id: 'beacon-city-market',
    region: 'harbor',
    label: 'Cafe Menu Board',
    labelId: 'Papan Menu Kafe',
    position: { x: -7.2, z: 37.6 },
    color: 0xf97316,
    vocabIds: ['h-05', 'h-06', 'h-07', 'h-08'],
  },
  {
    id: 'beacon-city-pier',
    region: 'harbor',
    label: 'Bus Stop Direction Post',
    labelId: 'Tiang Penunjuk Halte',
    position: { x: -35.8, z: 50.4 },
    color: 0x06b6d4,
    vocabIds: ['h-09', 'h-10', 'h-11', 'h-12'],
  },
  {
    id: 'beacon-forest-bridge',
    region: 'forest',
    label: 'Mystic Bridge Lantern',
    labelId: 'Lentera Jembatan Mistik',
    position: { x: 40.0, z: 2.2 },
    color: 0x22c55e,
    vocabIds: ['f-05', 'f-06', 'f-07', 'f-08'],
  },
  {
    id: 'beacon-forest-glade',
    region: 'forest',
    label: 'Sanctuary Rune Totem',
    labelId: 'Totem Reruntuhan Suci',
    position: { x: 64.5, z: 11.4 },
    color: 0x84cc16,
    vocabIds: ['f-09', 'f-10', 'f-11', 'f-12'],
  },
  {
    id: 'beacon-academy-pillar',
    region: 'academy',
    label: 'Grammar Rune Pillar',
    labelId: 'Pilar Tata Bahasa',
    position: { x: -55.8, z: -6.2 },
    color: 0x8b5cf6,
    vocabIds: ['a-05', 'a-06', 'a-07', 'a-08'],
  },
  {
    id: 'beacon-academy-bench',
    region: 'academy',
    label: 'Cloister Reading Desk',
    labelId: 'Meja Baca Serambi',
    position: { x: -45.5, z: 4.4 },
    color: 0xa855f7,
    vocabIds: ['a-09', 'a-10', 'a-11', 'a-12'],
  },
  // Untouched Sky Island beacons
  {
    id: 'beacon-sky-gate',
    region: 'sky',
    label: 'Cloud Gate Tablet',
    labelId: 'Prasasti Gerbang Awan',
    position: { x: -5.8, z: -46.8 },
    color: 0x38bdf8,
    vocabIds: ['s-05', 's-06', 's-07', 's-08'],
  },
  {
    id: 'beacon-sky-altar',
    region: 'sky',
    label: 'Guardian Star Altar',
    labelId: 'Altar Bintang Penjaga',
    position: { x: 6.2, z: -53.2 },
    color: 0xfde047,
    vocabIds: ['s-09', 's-10', 's-11', 's-12'],
  },
];

export const NPC_PLACEMENTS: readonly NpcPlacement[] = [
  {
    id: 'budi',
    name: 'Luna',
    region: 'village',
    position: { x: -6.2, z: 5.2 },
    facingYaw: Math.PI * 0.35,
    outfitColor: 0x2b6cb0,
    hairColor: 0x5c3624,
    accentColor: 0xfbbf24,
  },
  {
    id: 'clara',
    name: 'Ethan',
    region: 'academy',
    position: { x: -49.5, z: -8.8 },
    facingYaw: 0,
    outfitColor: 0x6d4aff,
    hairColor: 0x3b2c4e,
    accentColor: 0xf8fafc,
  },
  {
    id: 'dina',
    name: 'Mira',
    region: 'harbor',
    position: { x: -14.2, z: 37.8 },
    facingYaw: 0,
    outfitColor: 0xe05d4f,
    hairColor: 0xd96b96,
    accentColor: 0xfde047,
  },
  {
    id: 'arif',
    name: 'Alden',
    region: 'forest',
    position: { x: 66.0, z: 6.0 },
    facingYaw: -Math.PI * 0.5,
    outfitColor: 0x2f855a,
    hairColor: 0x4b2f21,
    accentColor: 0xa3e635,
  },
  {
    id: 'sari',
    name: 'Lyra',
    region: 'harbor',
    position: { x: -21.2, z: 49.4 },
    facingYaw: Math.PI,
    outfitColor: 0x0e7490,
    hairColor: 0x26324d,
    accentColor: 0xfb923c,
  },
  // Untouched Sky Island guardian
  {
    id: 'kael',
    name: 'Alex',
    region: 'sky',
    position: { x: 0, z: -61.5 },
    facingYaw: 0,
    outfitColor: 0xf8fafc,
    hairColor: 0xd8dee9,
    accentColor: 0x38bdf8,
  },
];

// === SOLID CIRCULAR COLLIDERS (Fountain, Windmill, Trees/Columns, Sky Island Pillars) ===
export const WORLD_COLLIDERS: readonly ColliderCircle[] = [
  // Harmony Village Fountain & Well
  { x: 0, z: 0, radius: 3.35, onSkyIsland: false },
  { x: 7.2, z: 13.8, radius: 1.25, onSkyIsland: false },
  // Village Hillside Windmill
  { x: WINDMILL_KNOLL_CENTER.x, z: WINDMILL_KNOLL_CENTER.z, radius: 3.4, onSkyIsland: false },
  // Knowledge Academy central armillary basin
  { x: -49.5, z: -2.5, radius: 2.55, onSkyIsland: false },
  // Knowledge Academy Observatory round wing
  { x: -62.5, z: -2.5, radius: 4.5, onSkyIsland: false },
  // Knowledge Academy twin entrance gate pillars (wide 6.8m clear gap z = -7.4..-0.6)
  { x: -32.2, z: -8.2, radius: 0.9, onSkyIsland: false },
  { x: -32.2, z: 0.2, radius: 0.9, onSkyIsland: false },
  // Modern City West Clock Tower monument
  { x: -53.2, z: CITY_AVENUE_Z, radius: 2.35, onSkyIsland: false },
  // Modern City Welcome Arch pillars
  { x: -16.8, z: 26.8, radius: 0.72, onSkyIsland: false },
  { x: -9.8, z: 29.2, radius: 0.72, onSkyIsland: false },
  // Mystic Forest giant hero landmark tree trunk
  { x: 63.0, z: -10.5, radius: 2.15, onSkyIsland: false },
  // Mystic Forest rune obelisks around sanctuary clearing (clear of Alden & beacon)
  { x: 71.2, z: 1.5, radius: 0.85, onSkyIsland: false },
  { x: 71.2, z: 10.5, radius: 0.85, onSkyIsland: false },
  { x: 66.5, z: -1.8, radius: 0.85, onSkyIsland: false },
  // Untouched Sky Island temple pillars
  { x: -8.5, z: -53.0, radius: 1.0, onSkyIsland: true },
  { x: 8.5, z: -53.0, radius: 1.0, onSkyIsland: true },
  { x: -8.5, z: -63.0, radius: 1.0, onSkyIsland: true },
  { x: 8.5, z: -63.0, radius: 1.0, onSkyIsland: true },
];

// === SOLID BOX COLLIDERS (Synced tightly to architectural footprints) ===
export const WORLD_BOX_COLLIDERS: readonly ColliderBox[] = [
  // Harmony Village 5 cottages
  { x: 16.5, z: -8.0, halfW: 2.95, halfD: 2.7, rotY: -Math.PI * 0.3 },
  { x: -16.5, z: -13.5, halfW: 2.85, halfD: 2.6, rotY: Math.PI * 0.28 },
  { x: 16.5, z: 21.0, halfW: 2.9, halfD: 2.65, rotY: -Math.PI * 0.78 },
  { x: -4.5, z: 22.0, halfW: 2.85, halfD: 2.6, rotY: Math.PI * 0.92 },
  { x: 6.5, z: 21.5, halfW: 2.75, halfD: 2.5, rotY: -Math.PI * 0.9 },
  // Village Market & Grocery Store
  { x: 15.2, z: 12.2, halfW: 3.1, halfD: 2.25, rotY: -Math.PI * 0.65 },
  // Village Guide Kiosk / Notice Board (behind Luna)
  { x: -9.4, z: 7.4, halfW: 1.15, halfD: 1.0, rotY: Math.PI * 0.35 },

  // Knowledge Academy Grand Library Hall (north wing, steps stop south of z=-10.2)
  { x: -49.5, z: -15.8, halfW: 9.1, halfD: 4.9 },
  // Knowledge Academy Open-Air Study Cloister back colonnade wall
  { x: -41.5, z: 11.4, halfW: 5.5, halfD: 0.75 },
  // Knowledge Academy low stone-and-iron perimeter walls (east has open gate z = -7.4..-0.6)
  { x: -50.1, z: -22.2, halfW: 18.0, halfD: 0.55 }, // North wall
  { x: -50.1, z: 14.2, halfW: 18.0, halfD: 0.55 }, // South wall
  { x: -68.0, z: -4.0, halfW: 0.55, halfD: 18.2 }, // West wall
  { x: -32.2, z: -15.2, halfW: 0.55, halfD: 7.0 }, // East wall (north segment)
  { x: -32.2, z: 7.2, halfW: 0.55, halfD: 7.0 }, // East wall (south segment)

  // Modern City North Row (4 varied pastel 2-4F storefronts facing South)
  { x: -10.5, z: 31.4, halfW: 3.85, halfD: 3.45 }, // Butter-yellow Bakery & Cafe
  { x: -22.5, z: 31.4, halfW: 4.05, halfD: 3.45 }, // Dusty-rose Bookshop
  { x: -32.5, z: 31.2, halfW: 4.25, halfD: 3.65 }, // Warm-cream 4F Hotel
  { x: -43.0, z: 31.5, halfW: 3.95, halfD: 3.45 }, // Sage-green Florist & Market
  // Modern City South Row (3 varied pastel 2-3F storefronts facing North)
  { x: -12.5, z: 56.4, halfW: 3.95, halfD: 3.45 }, // Apricot Corner Grocer
  { x: -25.5, z: 56.6, halfW: 4.15, halfD: 3.55 }, // Sky-slate Post & Travel Office
  { x: -40.5, z: 56.4, halfW: 4.45, halfD: 3.55 }, // Warm-ivory Art Gallery & Cafe
  // Modern City street props (Bus Shelter, Parked City Shuttle Bus, Tourist Map Kiosk)
  { x: -31.5, z: 51.3, halfW: 2.35, halfD: 0.85 }, // Bus Shelter
  { x: -31.5, z: 46.8, halfW: 3.5, halfD: 1.25 }, // Parked Pastel City Bus
  { x: -18.8, z: 51.4, halfW: 0.85, halfD: 0.45 }, // Tourist Map Kiosk

  // Mystic Forest Bridge Parapets (keep players safely on the arched deck)
  { x: 50.0, z: FOREST_BRIDGE_Z - 2.65, halfW: 7.4, halfD: 0.4 },
  { x: 50.0, z: FOREST_BRIDGE_Z + 2.65, halfW: 7.4, halfD: 0.4 },
  // Mystic Forest Rune Archway side piers (wide 4.8m walk opening at z = 6.0)
  { x: 60.8, z: FOREST_BRIDGE_Z - 2.9, halfW: 0.75, halfD: 0.8 },
  { x: 60.8, z: FOREST_BRIDGE_Z + 2.9, halfW: 0.75, halfD: 0.8 },
];

/** Centerline X of the shifted, wider Mystic Forest River at a given Z coordinate. */
export function riverCenterX(z: number): number {
  return 46.5 + Math.sin(z * 0.055) * 4.8 + Math.cos(z * 0.025) * 2.0;
}

export function riverHalfWidth(z: number): number {
  return 5.0 + Math.sin(z * 0.08 + 1.1) * 0.55;
}

/** True when (x, z) lies on the arched cobblestone Mystic Bridge crossing around z = 6. */
export function isOnRiverBridge(x: number, z: number): boolean {
  const cx = riverCenterX(FOREST_BRIDGE_Z);
  return Math.abs(z - FOREST_BRIDGE_Z) <= 2.65 && Math.abs(x - cx) <= 7.8;
}

/**
 * Mainland-only ground height function.
 * Guaranteed flat (y = 0) across the central village plaza, stairway base,
 * directly beneath the elevated Sky Island, Academy quad, Modern City avenue,
 * and Mystic Forest ruins clearing; includes a raised grassy knoll beneath the
 * Harmony Village Windmill and rolling outer hills framing all horizons.
 */
export function mainlandGroundHeightAt(x: number, z: number): number {
  const rFromCenter = Math.hypot(x, z);
  const dSky = Math.hypot(x - SKY_ISLAND_CENTER.x, z - SKY_ISLAND_CENTER.z);

  // Strict flat clearance directly beneath Sky Island (UNTOUCHED)
  const skyFlat = smoothstep(SKY_ISLAND_RADIUS + 4, SKY_ISLAND_RADIUS + 20, dSky);
  if (skyFlat === 0) {
    return 0;
  }

  // Smoothly flatten playable district hubs & connecting approaches
  const villageFlat = smoothstep(19, 30, rFromCenter);
  const dAcademy = Math.hypot((x + 50) * 0.92, (z + 4) * 0.95);
  const academyFlat = smoothstep(20, 29, dAcademy);
  const dAcademyRoad = Math.hypot(Math.max(0, Math.max(-34 - x, x + 14)), z + 4);
  const academyRoadFlat = smoothstep(4.5, 9.5, dAcademyRoad);

  const dCity = Math.hypot((x + 28) * 0.68, z - CITY_AVENUE_Z);
  const cityFlat = smoothstep(16, 25, dCity);
  const dCityRoad = pointToSegmentDist(x, z, -8, 13, -13.5, 36);
  const cityRoadFlat = smoothstep(4.5, 9.5, dCityRoad);

  const dRuins = Math.hypot(x - FOREST_RUINS_CENTER.x, z - FOREST_RUINS_CENTER.z);
  const ruinsFlat = smoothstep(11, 20, dRuins);
  const dForestRoad = Math.hypot(Math.max(0, Math.max(12 - x, x - 62)), z - 5.5);
  const forestRoadFlat = smoothstep(5.5, 11, dForestRoad);

  const dStair = Math.hypot(x, Math.max(0, Math.max(STAIR_END_Z - z, z - STAIR_START_Z)));
  const stairFlat = smoothstep(4.5, 10, dStair);

  const flatMask =
    villageFlat *
    academyFlat *
    academyRoadFlat *
    cityFlat *
    cityRoadFlat *
    ruinsFlat *
    forestRoadFlat *
    stairFlat *
    skyFlat;

  // Raised grassy knoll beneath Harmony Village Windmill (clear of Sky Island & plaza)
  const dWindmill = Math.hypot(x - WINDMILL_KNOLL_CENTER.x, z - WINDMILL_KNOLL_CENTER.z);
  const windmillKnoll = (1 - smoothstep(4.6, 12.2, dWindmill)) * 2.4 * skyFlat;

  // River depression on the east side
  const rcx = riverCenterX(z);
  const rhw = riverHalfWidth(z);
  const dRiver = Math.abs(x - rcx);
  let riverCarve = 0;
  if (dRiver < rhw + 3.2) {
    riverCarve = -1.45 * (1 - smoothstep(rhw - 0.8, rhw + 3.2, dRiver));
  }

  // Gentle rolling hills framing the outer perimeter horizon
  const rimStart = smoothstep(74, 108, rFromCenter) * skyFlat;
  const ridge =
    (Math.sin(x * 0.055) * Math.cos(z * 0.052) * 1.9 +
      Math.sin((x + z) * 0.036) * 1.4) *
    flatMask;
  const perimeterHill = rimStart * (5.2 + Math.sin(Math.atan2(z, x) * 5) * 2.1);

  return Math.max(-1.55, ridge * 0.6 + perimeterHill + windmillKnoll + riverCarve);
}

/** True when (x, z) is inside the horizontal footprint of the Sky Island deck. */
export function isOverSkyIsland(x: number, z: number): boolean {
  const dx = x - SKY_ISLAND_CENTER.x;
  const dz = z - SKY_ISLAND_CENTER.z;
  return dx * dx + dz * dz <= SKY_ISLAND_RADIUS * SKY_ISLAND_RADIUS;
}

/** Returns top surface Y of Sky Island if within radius, otherwise null. */
export function skyIslandHeightAt(x: number, z: number): number | null {
  return isOverSkyIsland(x, z) ? SKY_ISLAND_Y : null;
}

/** True when (x, z) is within the 24-step Rainbow Sky Stairway horizontal bounds. */
export function isOnStairway(x: number, z: number): boolean {
  return (
    Math.abs(x) <= STAIR_HALF_WIDTH &&
    z <= STAIR_START_Z + 0.4 &&
    z >= STAIR_END_Z - 0.4
  );
}

/** Continuous/stepped height of the 24-step Rainbow Sky Stairway from z=-13 to z=-37. */
export function stairwayHeightAt(x: number, z: number): number | null {
  if (!isOnStairway(x, z)) return null;
  const t = clamp01((STAIR_START_Z - z) / (STAIR_START_Z - STAIR_END_Z));
  const stepIndex = Math.min(STAIR_COUNT, Math.max(0, Math.round(t * STAIR_COUNT)));
  return (stepIndex / STAIR_COUNT) * SKY_ISLAND_Y;
}

/** Smooth continuous ramp height used for silky player foot placement while climbing stairs. */
export function stairwaySmoothHeightAt(z: number): number {
  const t = clamp01((STAIR_START_Z - z) / (STAIR_START_Z - STAIR_END_Z));
  return t * SKY_ISLAND_Y;
}

/**
 * Unified ground query respecting player's current elevation so mainland stays
 * reachable underneath the elevated Sky Island.
 */
export function groundHeightAt(x: number, z: number, currentY = 0): number {
  // Arched cobblestone Mystic Bridge deck around z = 6
  if (isOnRiverBridge(x, z) && currentY > -0.6) {
    const cx = riverCenterX(FOREST_BRIDGE_Z);
    const t = clamp01((x - (cx - 7.4)) / 14.8);
    return 0.35 + Math.sin(t * Math.PI) * 0.92;
  }

  // Sky Island deck if player is elevated near/above island underside (UNTOUCHED)
  if (currentY >= SKY_ISLAND_Y - 2.6 && isOverSkyIsland(x, z)) {
    return SKY_ISLAND_Y;
  }

  // Rainbow Sky Stairway if player is near ramp height (UNTOUCHED)
  if (isOnStairway(x, z)) {
    const rampY = stairwaySmoothHeightAt(z);
    if (currentY >= rampY - 2.4 && currentY <= rampY + 4.5) {
      return rampY;
    }
  }

  return mainlandGroundHeightAt(x, z);
}

/**
 * Determines which named region the player is currently standing in.
 */
export function detectRegion(x: number, y: number, z: number): RegionId {
  if (y >= SKY_ISLAND_Y - 2.5 && isOverSkyIsland(x, z)) return 'sky';
  if (y >= 4.0 && isOnStairway(x, z)) return 'sky';
  if (x <= -29 && z >= -24 && z <= 17) return 'academy';
  if (z >= 26 && x <= 4 && x >= -62) return 'harbor';
  if (x >= 32) return 'forest';
  return 'village';
}

export interface ClampedPlayerResult {
  x: number;
  z: number;
  onSkyIsland: boolean;
  onStairs: boolean;
}

function pushOutOfBox(
  px: number,
  pz: number,
  box: ColliderBox,
  playerRadius: number,
): Vec2 {
  const rot = box.rotY ?? 0;
  const cos = Math.cos(-rot);
  const sin = Math.sin(-rot);
  const dx = px - box.x;
  const dz = pz - box.z;
  // Rotate point into box local space
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;

  const clampedX = Math.max(-box.halfW, Math.min(box.halfW, lx));
  const clampedZ = Math.max(-box.halfD, Math.min(box.halfD, lz));
  const ox = lx - clampedX;
  const oz = lz - clampedZ;
  const distSq = ox * ox + oz * oz;

  if (distSq >= playerRadius * playerRadius) {
    return { x: px, z: pz };
  }

  let nlx = lx;
  let nlz = lz;
  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    nlx = clampedX + (ox / dist) * playerRadius;
    nlz = clampedZ + (oz / dist) * playerRadius;
  } else {
    // Inside box: push out along nearest face
    const penX = box.halfW - Math.abs(lx) + playerRadius;
    const penZ = box.halfD - Math.abs(lz) + playerRadius;
    if (penX < penZ) {
      nlx = (lx >= 0 ? 1 : -1) * (box.halfW + playerRadius);
    } else {
      nlz = (lz >= 0 ? 1 : -1) * (box.halfD + playerRadius);
    }
  }

  // Rotate back to world space
  const cosW = Math.cos(rot);
  const sinW = Math.sin(rot);
  return {
    x: box.x + (nlx * cosW - nlz * sinW),
    z: box.z + (nlx * sinW + nlz * cosW),
  };
}

/**
 * Checks whether (x, z) lies strictly inside any solid collider or river water.
 */
export function isPointBlocked(x: number, z: number, onSkyIsland: boolean, margin = 0.25): boolean {
  if (!onSkyIsland) {
    if (Math.hypot(x, z) > MAINLAND_PLAY_RADIUS) return true;
    if (!isOnRiverBridge(x, z)) {
      const rcx = riverCenterX(z);
      const rhw = riverHalfWidth(z) - 0.6;
      if (Math.abs(x - rcx) < rhw) return true;
    }
  }
  for (let i = 0; i < WORLD_COLLIDERS.length; i++) {
    const col = WORLD_COLLIDERS[i];
    if (Boolean(col.onSkyIsland) !== onSkyIsland) continue;
    if (Math.hypot(x - col.x, z - col.z) < col.radius + margin) return true;
  }
  for (let i = 0; i < WORLD_BOX_COLLIDERS.length; i++) {
    const box = WORLD_BOX_COLLIDERS[i];
    if (Boolean(box.onSkyIsland) !== onSkyIsland) continue;
    const rot = box.rotY ?? 0;
    const cos = Math.cos(-rot);
    const sin = Math.sin(-rot);
    const dx = x - box.x;
    const dz = z - box.z;
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    if (Math.abs(lx) < box.halfW + margin && Math.abs(lz) < box.halfD + margin) return true;
  }
  return false;
}

/**
 * Clamps player position inside valid world bounds, enforcing:
 * - Sky Island radial clamp (r <= 20.5) when elevated on Sky Island (except stairway exit south)
 * - Stairway lateral clamp (|x| <= 2.4) while on the 24-step Rainbow Sky Stairway
 * - Tight push-out against both circular AND oriented box colliders
 * - Expanded mainland perimeter radius clamp (r <= 96) and river bank guard (except bridge)
 */
export function clampPlayerPosition(
  x: number,
  z: number,
  y: number,
  prevOnSkyIsland: boolean,
  playerRadius = 0.55,
): ClampedPlayerResult {
  let nx = x;
  let nz = z;

  const overStairZ = nz <= STAIR_START_Z + 0.15 && nz >= STAIR_END_Z - 0.15;
  const nearStairX = Math.abs(nx) <= STAIR_HALF_WIDTH + 0.35;
  const isAtStairEntryBottom = nz > STAIR_START_Z - 1.2 && Math.abs(nx) <= STAIR_CLAMP_HALF_WIDTH;
  const isAtStairEntryTop = nz < STAIR_END_Z + 1.2 && Math.abs(nx) <= STAIR_CLAMP_HALF_WIDTH;

  const onStairs =
    overStairZ &&
    nearStairX &&
    y >= stairwaySmoothHeightAt(nz) - 2.2 &&
    !(isAtStairEntryBottom && y < 0.8) &&
    !(isAtStairEntryTop && y >= SKY_ISLAND_Y - 1.2);

  let onSkyIsland = prevOnSkyIsland;
  if (y >= SKY_ISLAND_Y - 1.8 && isOverSkyIsland(nx, nz)) {
    onSkyIsland = true;
  } else if (y < SKY_ISLAND_Y - 3.5) {
    onSkyIsland = false;
  }

  if (onStairs) {
    nx = Math.max(-STAIR_CLAMP_HALF_WIDTH, Math.min(STAIR_CLAMP_HALF_WIDTH, nx));
  } else if (onSkyIsland) {
    const dx = nx - SKY_ISLAND_CENTER.x;
    const dz = nz - SKY_ISLAND_CENTER.z;
    const dist = Math.hypot(dx, dz);
    const allowingStairSouth = dz > 0 && Math.abs(dx) <= STAIR_CLAMP_HALF_WIDTH;
    if (dist > SKY_ISLAND_CLAMP_RADIUS && !allowingStairSouth) {
      const scale = SKY_ISLAND_CLAMP_RADIUS / dist;
      nx = SKY_ISLAND_CENTER.x + dx * scale;
      nz = SKY_ISLAND_CENTER.z + dz * scale;
    }
  } else {
    // Mainland perimeter
    const dCenter = Math.hypot(nx, nz);
    if (dCenter > MAINLAND_PLAY_RADIUS) {
      const scale = MAINLAND_PLAY_RADIUS / dCenter;
      nx *= scale;
      nz *= scale;
    }

    // Keep player out of deep river water unless on the Mystic bridge
    if (!isOnRiverBridge(nx, nz)) {
      const rcx = riverCenterX(nz);
      const rhw = riverHalfWidth(nz) - 0.6;
      const dRiver = nx - rcx;
      if (Math.abs(dRiver) < rhw) {
        nx = rcx + (dRiver < 0 ? -rhw : rhw);
      }
    }
  }

  // Push out of solid circular colliders
  for (let i = 0; i < WORLD_COLLIDERS.length; i++) {
    const col = WORLD_COLLIDERS[i];
    if (Boolean(col.onSkyIsland) !== onSkyIsland) continue;
    const dx = nx - col.x;
    const dz = nz - col.z;
    const minDist = col.radius + playerRadius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.001;
      nx = col.x + (dx / dist) * minDist;
      nz = col.z + (dz / dist) * minDist;
    }
  }

  // Push out of solid oriented box colliders
  for (let i = 0; i < WORLD_BOX_COLLIDERS.length; i++) {
    const box = WORLD_BOX_COLLIDERS[i];
    if (Boolean(box.onSkyIsland) !== onSkyIsland) continue;
    const pushed = pushOutOfBox(nx, nz, box, playerRadius);
    nx = pushed.x;
    nz = pushed.z;
  }

  return { x: nx, z: nz, onSkyIsland, onStairs };
}

/**
 * Safely restores a persisted player coordinate after mainland expansion:
 * keeps exact position when valid, gently nudges when brushing an edge, and
 * re-centers to Harmony Village plaza if trapped inside a new collider or border.
 */
export function resolveSafeSavedPosition(saved: Vec3): {
  x: number;
  y: number;
  z: number;
  onSkyIsland: boolean;
  recentered: boolean;
} {
  const wasSky = saved.y >= SKY_ISLAND_Y - 2;
  const blockedBefore = isPointBlocked(saved.x, saved.z, wasSky, 0.35);
  const clamped = clampPlayerPosition(saved.x, saved.z, saved.y, wasSky);
  const displacement = Math.hypot(clamped.x - saved.x, clamped.z - saved.z);

  if (!clamped.onSkyIsland && (blockedBefore && displacement > 1.8 || isPointBlocked(clamped.x, clamped.z, false, 0.15))) {
    const fallback = REGIONS.village.center;
    return {
      x: fallback.x,
      y: groundHeightAt(fallback.x, fallback.z, 0),
      z: fallback.z,
      onSkyIsland: false,
      recentered: true,
    };
  }

  return {
    x: clamped.x,
    y: groundHeightAt(clamped.x, clamped.z, saved.y),
    z: clamped.z,
    onSkyIsland: clamped.onSkyIsland,
    recentered: false,
  };
}

function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz || 1;
  const t = clamp01(((px - ax) * dx + (pz - az) * dz) / lenSq);
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

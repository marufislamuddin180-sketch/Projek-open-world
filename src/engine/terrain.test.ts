import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SKY_ISLAND_CENTER,
  SKY_ISLAND_Y,
  SKY_ISLAND_RADIUS,
  SKY_ISLAND_CLAMP_RADIUS,
  STAIR_COUNT,
  STAIR_START_Z,
  STAIR_END_Z,
  STAIR_HALF_WIDTH,
  STAIR_CLAMP_HALF_WIDTH,
  PORTALS,
  REGIONS,
  NPC_PLACEMENTS,
  STUDY_BEACONS,
  FOREST_BRIDGE_Z,
  mainlandGroundHeightAt,
  skyIslandHeightAt,
  stairwayHeightAt,
  groundHeightAt,
  riverCenterX,
  isOnRiverBridge,
  isPointBlocked,
  clampPlayerPosition,
  resolveSafeSavedPosition,
  detectRegion,
} from './terrain';

test('Sky Island, Rainbow Stairway, and Portal constants remain strictly locked', () => {
  assert.deepEqual(SKY_ISLAND_CENTER, { x: 0, z: -58 });
  assert.equal(SKY_ISLAND_Y, 18.2);
  assert.equal(SKY_ISLAND_RADIUS, 21.5);
  assert.equal(SKY_ISLAND_CLAMP_RADIUS, 20.5);
  assert.equal(STAIR_COUNT, 24);
  assert.equal(STAIR_START_Z, -13);
  assert.equal(STAIR_END_Z, -37);
  assert.equal(STAIR_HALF_WIDTH, 2.85);
  assert.equal(STAIR_CLAMP_HALF_WIDTH, 2.4);
  assert.deepEqual(PORTALS[0].position, { x: 6.2, y: 0, z: -13.2 });
  assert.deepEqual(PORTALS[1].position, { x: 5.5, y: 18.2, z: -43.2 });
});

test('mainland terrain remains strictly flat beneath the elevated Sky Island and village apron', () => {
  assert.equal(mainlandGroundHeightAt(SKY_ISLAND_CENTER.x, SKY_ISLAND_CENTER.z), 0);
  assert.equal(mainlandGroundHeightAt(SKY_ISLAND_CENTER.x + 12, SKY_ISLAND_CENTER.z - 8), 0);
  assert.equal(mainlandGroundHeightAt(0, 0), 0);
  assert.equal(mainlandGroundHeightAt(0, -12), 0);
  // Windmill knoll rises smoothly above ground
  assert.ok(mainlandGroundHeightAt(27.5, -18.5) > 1.5);
});

test('skyIslandHeightAt returns 18.2 on deck and null outside', () => {
  assert.equal(skyIslandHeightAt(0, -58), SKY_ISLAND_Y);
  assert.equal(skyIslandHeightAt(10, -58), SKY_ISLAND_Y);
  assert.equal(skyIslandHeightAt(0, 0), null);
});

test('24-step Rainbow Sky Stairway connects mainland cleanly to Sky Island', () => {
  assert.equal(stairwayHeightAt(0, STAIR_START_Z), 0);
  const mid = stairwayHeightAt(0, (STAIR_START_Z + STAIR_END_Z) * 0.5);
  assert.ok(mid !== null && Math.abs(mid - SKY_ISLAND_Y * 0.5) < 0.8);
  assert.equal(stairwayHeightAt(0, STAIR_END_Z), SKY_ISLAND_Y);
  assert.equal(stairwayHeightAt(6, -24), null);
});

test('groundHeightAt separates mainland below Sky Island from elevated deck and supports Mystic bridge', () => {
  assert.equal(groundHeightAt(0, -58, 0), 0);
  assert.equal(groundHeightAt(0, -58, SKY_ISLAND_Y), SKY_ISLAND_Y);
  const bx = riverCenterX(FOREST_BRIDGE_Z);
  assert.equal(isOnRiverBridge(bx, FOREST_BRIDGE_Z), true);
  assert.ok(groundHeightAt(bx, FOREST_BRIDGE_Z, 0.5) > 0.8);
});

test('clampPlayerPosition enforces Sky Island radius, stairway rails, and oriented box colliders', () => {
  const skyClamped = clampPlayerPosition(30, SKY_ISLAND_CENTER.z, SKY_ISLAND_Y, true);
  const dist = Math.hypot(skyClamped.x - SKY_ISLAND_CENTER.x, skyClamped.z - SKY_ISLAND_CENTER.z);
  assert.ok(dist <= SKY_ISLAND_CLAMP_RADIUS + 0.001);
  assert.equal(skyClamped.onSkyIsland, true);

  const stairClamped = clampPlayerPosition(2.8, -25, 9.1, false);
  assert.equal(stairClamped.onStairs, true);
  assert.ok(Math.abs(stairClamped.x) <= STAIR_CLAMP_HALF_WIDTH + 0.001);

  // Pushing into Modern City Grand Hotel box collider ejects cleanly outside
  const hotelPush = clampPlayerPosition(-32.5, 31.2, 0, false);
  assert.equal(isPointBlocked(hotelPush.x, hotelPush.z, false, 0.1), false);
});

test('all 6 NPCs, 10 study beacons, and 5 region spawns sit on unblocked valid ground', () => {
  for (const npc of NPC_PLACEMENTS) {
    const isSky = npc.region === 'sky';
    assert.equal(
      isPointBlocked(npc.position.x, npc.position.z, isSky, 0.2),
      false,
      `NPC ${npc.name} (${npc.id}) is blocked at (${npc.position.x}, ${npc.position.z})`,
    );
  }
  for (const b of STUDY_BEACONS) {
    const isSky = b.region === 'sky';
    assert.equal(
      isPointBlocked(b.position.x, b.position.z, isSky, 0.15),
      false,
      `Beacon ${b.id} is blocked at (${b.position.x}, ${b.position.z})`,
    );
  }
  for (const r of Object.values(REGIONS)) {
    const isSky = r.id === 'sky';
    assert.equal(
      isPointBlocked(r.center.x, r.center.z, isSky, 0.25),
      false,
      `Region spawn ${r.id} is blocked at (${r.center.x}, ${r.center.z})`,
    );
  }
});

test('resolveSafeSavedPosition preserves valid coords and safely re-centers trapped legacy saves', () => {
  const valid = resolveSafeSavedPosition({ x: -17, y: 0, z: 43.2 });
  assert.equal(valid.recentered, false);
  assert.ok(Math.abs(valid.x + 17) < 0.01);

  // Trapped deep inside Grand Library building collider
  const trapped = resolveSafeSavedPosition({ x: -49.5, y: 0, z: -15.8 });
  assert.equal(trapped.recentered, true);
  assert.equal(trapped.x, REGIONS.village.center.x);
  assert.equal(trapped.z, REGIONS.village.center.z);
});

test('detectRegion identifies all 5 expanded districts accurately', () => {
  assert.equal(detectRegion(0, 0, 8), 'village');
  assert.equal(detectRegion(-49.5, 0, -4), 'academy');
  assert.equal(detectRegion(-26, 0, 44), 'harbor');
  assert.equal(detectRegion(66, 0, 6), 'forest');
  assert.equal(detectRegion(0, SKY_ISLAND_Y, -58), 'sky');
});

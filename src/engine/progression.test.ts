import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLevelInfo, evaluateQuiz, LEVEL_THRESHOLDS, MAX_LEVEL } from './progression';
import {
  isSoftwareRendererName,
  wetnessToRoughness,
  createFpsMonitor,
  recordFrameTime,
} from './webglGuard';
import {
  FREE_STARTER_IDS,
  SHOP_COSMETICS,
  evaluateNewAchievements,
} from '../data/cosmeticsData';
import { NPC_PLACEMENTS, REGIONS, STUDY_BEACONS } from './terrain';
import { VOCABULARY_60, STARTER_DECK_IDS } from '../data/vocabData';
import {
  QUESTS_10,
  REGIONAL_CHALLENGES_9,
  SENTENCE_BUILDER_DRILLS,
  GRAMMAR_CHOICE_DRILLS,
  LISTENING_DRILLS,
  READING_DRILLS,
  SPEAKING_DRILLS,
  scoreSpokenMatch,
} from '../data/questsChallengesData';
import { getBranchingDialogue, getNpcCurriculum } from '../data/learningData';
import { selectSpeechVoice, MALE_NPC_IDS } from '../audio/speechEngine';
import { migrateVocabList, sanitizeSaveData } from '../store/gameStore';
import {
  CUTSCENES,
  VALID_CUTSCENE_IDS,
  easeInOutCubic,
  getReadingDurationMs,
} from '../data/cutscenes';
import { clampCutsceneCamera } from './cutsceneDirector';
import * as THREE from 'three';

test('computeLevelInfo matches calibrated 5-level curve [0, 100, 240, 430, 680]', () => {
  assert.deepEqual([...LEVEL_THRESHOLDS], [0, 100, 240, 430, 680]);
  assert.equal(MAX_LEVEL, 5);
  assert.equal(computeLevelInfo(0).level, 1);
  assert.equal(computeLevelInfo(99).level, 1);
  assert.equal(computeLevelInfo(100).level, 2);
  assert.equal(computeLevelInfo(240).level, 3);
  assert.equal(computeLevelInfo(430).level, 4);
  assert.equal(computeLevelInfo(680).level, 5);
  assert.equal(computeLevelInfo(680).isMaxLevel, true);
  assert.equal(computeLevelInfo(950).level, 5);
});

test('evaluateQuiz awards 3 stars for perfect answers and proportional XP', () => {
  const perfect = evaluateQuiz([0, 1, 2], [0, 1, 2], 120, 40);
  assert.equal(perfect.passed, true);
  assert.equal(perfect.stars, 3);
  assert.equal(perfect.xpEarned, 120);
  assert.equal(perfect.coinsEarned, 40);

  const partial = evaluateQuiz([0, 0, 0], [0, 1, 2], 120, 40);
  assert.equal(partial.passed, false);
  assert.equal(partial.stars, 0);
  assert.ok(partial.xpEarned > 0 && partial.xpEarned < 120);
});

test('60-word dictionary has 12 unique entries per region with complete bilingual fields', () => {
  assert.equal(VOCABULARY_60.length, 60);
  assert.equal(STARTER_DECK_IDS.length, 4);
  const seenIds = new Set<string>();
  const byRegion: Record<string, number> = {};
  for (const w of VOCABULARY_60) {
    assert.ok(!seenIds.has(w.id), `duplicate vocab id ${w.id}`);
    seenIds.add(w.id);
    assert.ok(w.en.trim().length > 0);
    assert.ok(w.idn.trim().length > 0);
    assert.ok(w.phonetic.trim().length > 0);
    assert.ok(w.example.trim().length > 0);
    assert.ok(w.exampleId.trim().length > 0);
    byRegion[w.region] = (byRegion[w.region] ?? 0) + 1;
  }
  for (const r of ['village', 'harbor', 'forest', 'academy', 'sky']) {
    assert.equal(byRegion[r], 12, `region ${r} should have 12 words`);
  }
});

test('10 quests, 9 regional challenges, 10 study beacons, and 5 drill banks are complete', () => {
  assert.equal(QUESTS_10.length, 10);
  assert.equal(QUESTS_10.filter((q) => q.kind === 'main').length, 6);
  assert.equal(QUESTS_10.filter((q) => q.kind === 'side').length, 2);
  assert.equal(QUESTS_10.filter((q) => q.kind === 'fluency').length, 1);
  assert.equal(QUESTS_10.filter((q) => q.kind === 'daily').length, 1);
  assert.equal(REGIONAL_CHALLENGES_9.length, 9);
  assert.equal(STUDY_BEACONS.length, 10);
  assert.ok(SENTENCE_BUILDER_DRILLS.length >= 5);
  assert.ok(GRAMMAR_CHOICE_DRILLS.length >= 5);
  assert.ok(LISTENING_DRILLS.length >= 5);
  assert.ok(READING_DRILLS.length >= 5);
  assert.ok(SPEAKING_DRILLS.length >= 5);
});

test('region display names align with curriculum while internal IDs remain intact', () => {
  assert.equal(REGIONS.village.name, 'Harmony Village');
  assert.equal(REGIONS.harbor.name, 'Modern City');
  assert.equal(REGIONS.forest.name, 'Mystic Forest');
  assert.equal(REGIONS.academy.name, 'Knowledge Academy');
  assert.equal(REGIONS.sky.name, 'Sky Island');
});

test('selectSpeechVoice strictly avoids female voices for male mentors', () => {
  assert.ok(MALE_NPC_IDS.has('clara')); // Ethan
  assert.ok(MALE_NPC_IDS.has('arif')); // Alden
  assert.ok(MALE_NPC_IDS.has('kael')); // Alex

  const femaleOnly = [
    { name: 'Google US English', lang: 'en-US' },
    { name: 'Samantha', lang: 'en-US' },
  ];
  const deniedMale = selectSpeechVoice(femaleOnly, 'en-US', 'male');
  assert.equal(deniedMale.voice, null);
  assert.ok(deniedMale.notice);

  const mixed = [
    { name: 'Samantha', lang: 'en-US' },
    { name: 'Daniel', lang: 'en-US' },
  ];
  const pickedMale = selectSpeechVoice(mixed, 'en-US', 'male');
  assert.equal(pickedMale.voice?.name, 'Daniel');
});

test('scoreSpokenMatch handles punctuation, case, and partial phrasing', () => {
  assert.equal(scoreSpokenMatch('Good morning, nice to meet you!', 'Good morning, nice to meet you').matched, true);
  assert.equal(scoreSpokenMatch('banana phone', 'Good morning nice to meet you').matched, false);
});

test('legacy localStorage save migrates cleanly without losing progress', () => {
  const migratedVocab = migrateVocabList(['budi-1', 'clara-2', 'kael-1', 'v-05', 'bogus-id']);
  assert.deepEqual(migratedVocab, ['v-01', 'a-02', 's-01', 'v-05']);

  const sanitized = sanitizeSaveData({
    xp: 260,
    coins: 90,
    completedNpcs: ['budi', 'dina'],
    learnedVocab: ['budi-1', 'dina-3'],
    visitedRegions: ['village', 'harbor'],
  });
  assert.equal(sanitized.xp, 260);
  assert.equal(sanitized.coins, 90);
  assert.deepEqual(sanitized.learnedVocab, ['v-01', 'h-03']);
  assert.ok(sanitized.completedQuests.includes('main-budi'));
  assert.ok(sanitized.completedQuests.includes('main-dina'));
});

test('Alex branching dialogue progresses through multi-stage Sky Guardian mastery arc', () => {
  const alex = getNpcCurriculum('kael')!;
  const s1 = getBranchingDialogue(alex, {
    completedNpcs: [],
    learnedVocabCount: 2,
    completedChallengesCount: 0,
    visitedRegionsCount: 2,
    discoveredBeaconsCount: 0,
  });
  assert.ok(s1.stageLabel.includes('Stage 1'));

  const s4 = getBranchingDialogue(alex, {
    completedNpcs: ['budi', 'clara', 'dina', 'arif', 'sari', 'kael'],
    learnedVocabCount: 40,
    completedChallengesCount: 5,
    visitedRegionsCount: 5,
    discoveredBeaconsCount: 6,
  });
  assert.ok(s4.stageLabel.includes('Stage 4'));
});

test('software rasterizer detection matches SwiftShader and llvmpipe', () => {
  assert.equal(isSoftwareRendererName('Google SwiftShader'), true);
  assert.equal(isSoftwareRendererName('llvmpipe (LLVM 15.0)'), true);
  assert.equal(isSoftwareRendererName('ANGLE (Apple M2 Max)'), false);
});

test('wetnessToRoughness lowers roughness during rain for wet specular sheen', () => {
  const dry = wetnessToRoughness(0.85, 0);
  const wet = wetnessToRoughness(0.85, 1);
  assert.equal(dry, 0.85);
  assert.ok(wet < 0.35);
});

test('FPS monitor automatically steps down bloom after sustained slow windows', () => {
  const monitor = createFpsMonitor();
  let disabled = false;
  for (let i = 0; i < 85; i++) {
    const res = recordFrameTime(monitor, 55, 1000, 42);
    if (res.disableBloom) disabled = true;
  }
  assert.equal(disabled, true);
});

test('shop cosmetics catalog has 7 items with 2 free starters and achievements unlock cleanly', () => {
  assert.equal(SHOP_COSMETICS.length, 7);
  assert.equal(FREE_STARTER_IDS.length, 2);
  for (const item of SHOP_COSMETICS) {
    if (item.starter) {
      assert.equal(item.price, 0);
    } else {
      assert.ok(item.price > 0 && item.price <= 100);
    }
  }
  const fresh = evaluateNewAchievements([], {
    learnedVocabCount: 1,
    completedNpcCount: 0,
    visitedRegionsCount: 1,
    customized: true,
  });
  const ids = fresh.map((a) => a.id);
  assert.ok(ids.includes('first_word'));
  assert.ok(ids.includes('fashion_explorer'));
});

test('all 6 NPCs preserve internal save IDs while renamed visually', () => {
  const byId = Object.fromEntries(NPC_PLACEMENTS.map((n) => [n.id, n.name]));
  assert.equal(byId.budi, 'Luna');
  assert.equal(byId.clara, 'Ethan');
  assert.equal(byId.dina, 'Mira');
  assert.equal(byId.arif, 'Alden');
  assert.equal(byId.sari, 'Lyra');
  assert.equal(byId.kael, 'Alex');
});

test('all 6 sketchbook cutscenes have bilingual beats, valid anchors, and safe reading timers', () => {
  assert.equal(CUTSCENES.length, 6);
  const expectedIds = [
    'cs_prologue',
    'cs_ch1_city',
    'cs_ch2_academy',
    'cs_ch3_forest',
    'cs_ch4_sky',
    'cs_ending',
  ];
  for (const id of expectedIds) {
    assert.ok(VALID_CUTSCENE_IDS.has(id), `missing cutscene ${id}`);
  }
  const npcIds = new Set(NPC_PLACEMENTS.map((n) => n.id));
  for (const cs of CUTSCENES) {
    assert.ok(cs.titleEn.trim().length > 0 && cs.titleId.trim().length > 0);
    assert.ok(npcIds.has(cs.anchorNpcId), `invalid anchorNpcId ${cs.anchorNpcId} on ${cs.id}`);
    assert.ok(cs.beats.length >= 2, `${cs.id} needs >= 2 beats`);
    for (const beat of cs.beats) {
      assert.ok(beat.en.trim().length > 0 && beat.id.trim().length > 0);
      const ms = getReadingDurationMs(beat.en, beat.durationMs);
      assert.ok(ms >= 3800 && ms <= 5500, `reading timer ${ms} out of bounds for ${cs.id}`);
    }
  }
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.equal(easeInOutCubic(1), 1);
});

test('legacy saves default seenCutscenes to [] and filter invalid cutscene IDs', () => {
  const legacy = sanitizeSaveData({ xp: 100, coins: 20 });
  assert.deepEqual(legacy.seenCutscenes, []);

  const migrated = sanitizeSaveData({
    xp: 120,
    seenCutscenes: ['cs_prologue', 'cs_ch1_city', 'cs_bogus', 'cs_prologue'],
  });
  assert.deepEqual(migrated.seenCutscenes, ['cs_prologue', 'cs_ch1_city']);
});

test('clampCutsceneCamera keeps camera above ground and outside solid pillars', () => {
  const pos = new THREE.Vector3(0.2, -3.0, 0.2); // Underground inside village fountain pillar
  const look = new THREE.Vector3(-6.2, 1.3, 5.2);
  clampCutsceneCamera(pos, look, 0);
  assert.ok(pos.y >= 1.2, `expected clamped y >= 1.2, got ${pos.y}`);
  assert.ok(Math.hypot(pos.x, pos.z) >= 3.3, 'camera must be pushed outside fountain collider');
});

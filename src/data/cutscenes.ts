import type { RegionId } from '../engine/terrain';
import type { SpeechGender } from '../audio/speechEngine';

export type CutsceneSpeakerId =
  | 'narrator'
  | 'luna'
  | 'ethan'
  | 'alden'
  | 'mira'
  | 'lyra'
  | 'alex';

export type CutsceneEmote = 'wave' | 'bow' | 'idle' | 'celebrate';

export type CutsceneLookAtMode = 'target' | 'target_high' | 'player_and_target' | 'landmark';

export interface Vec3Offset {
  x: number;
  y: number;
  z: number;
}

export interface CutsceneBeat {
  speakerId: CutsceneSpeakerId;
  en: string;
  id: string;
  /** Start camera offset relative to the live anchor (NPC, landmark, or player). */
  cameraOffsetFromTarget: Vec3Offset;
  /** Optional end offset for gentle dolly/orbit pan during this beat. */
  cameraOffsetEnd?: Vec3Offset;
  lookAtMode: CutsceneLookAtMode;
  lookAtOffset?: Vec3Offset;
  durationMs: number;
  emote?: CutsceneEmote;
  /** Optional burst of celebratory particles around the anchor & player. */
  sparkleBurst?: boolean;
}

export interface CutsceneTrigger {
  kind: 'new_game' | 'region_first_visit' | 'quest_complete';
  region?: RegionId;
  questId?: string;
}

export interface CutsceneDef {
  id: string;
  region: RegionId;
  /** Primary NPC id (internal save ID) anchored for live camera framing. */
  anchorNpcId: string;
  chapterLabel: string;
  chapterLabelId: string;
  titleEn: string;
  titleId: string;
  trigger: CutsceneTrigger;
  chapterCardMs: number;
  /** Optional landmark origin used on wide establishing beats (e.g. sky_stairway). */
  landmarkOffset?: Vec3Offset;
  /** Quest ID whose completion also unlocks this chapter in Story Replay. */
  replayUnlockQuestId?: string;
  beats: CutsceneBeat[];
}

export interface SpeakerMeta {
  id: CutsceneSpeakerId;
  name: string;
  titleEn: string;
  titleId: string;
  accentHex: string;
  gender: SpeechGender;
  npcId?: string;
}

export const SPEAKER_TO_NPC_ID: Partial<Record<CutsceneSpeakerId, string>> = {
  luna: 'budi',
  ethan: 'clara',
  mira: 'dina',
  alden: 'arif',
  lyra: 'sari',
  alex: 'kael',
};

export const SPEAKER_META: Record<CutsceneSpeakerId, SpeakerMeta> = {
  narrator: {
    id: 'narrator',
    name: 'Narrator',
    titleEn: 'Storybook Voice',
    titleId: 'Suara Buku Cerita',
    accentHex: '#6b5139',
    gender: 'neutral',
  },
  luna: {
    id: 'luna',
    name: 'Luna',
    titleEn: 'Village Guide',
    titleId: 'Pemandu Desa',
    accentHex: '#2563a8',
    gender: 'female',
    npcId: 'budi',
  },
  ethan: {
    id: 'ethan',
    name: 'Ethan',
    titleEn: 'Academy Headmaster',
    titleId: 'Kepala Akademi',
    accentHex: '#6d4aff',
    gender: 'male',
    npcId: 'clara',
  },
  alden: {
    id: 'alden',
    name: 'Alden',
    titleEn: 'Forest Ranger',
    titleId: 'Penjaga Hutan',
    accentHex: '#2d7a4f',
    gender: 'male',
    npcId: 'arif',
  },
  mira: {
    id: 'mira',
    name: 'Mira',
    titleEn: 'Market Merchant',
    titleId: 'Pedagang Pasar',
    accentHex: '#c74d3d',
    gender: 'female',
    npcId: 'dina',
  },
  lyra: {
    id: 'lyra',
    name: 'Lyra',
    titleEn: 'City Navigator',
    titleId: 'Navigator Kota',
    accentHex: '#0e7490',
    gender: 'female',
    npcId: 'sari',
  },
  alex: {
    id: 'alex',
    name: 'Alex',
    titleEn: 'Sky Guardian',
    titleId: 'Penjaga Langit',
    accentHex: '#0284c7',
    gender: 'male',
    npcId: 'kael',
  },
};

/**
 * 6 complete bilingual Sketchbook Story Cutscenes (short 15–25s arcs).
 * Camera offsets are computed dynamically relative to the live NPC / landmark coordinates.
 * Note: Modern City uses Lyra (sari), Academy uses Ethan (clara), Forest uses Alden (arif),
 * and Sky Island uses Alex (kael) to match each region's actual in-world mentor placement.
 */
export const CUTSCENES: readonly CutsceneDef[] = [
  {
    id: 'cs_prologue',
    region: 'village',
    anchorNpcId: 'budi',
    chapterLabel: 'Prologue',
    chapterLabelId: 'Prolog',
    titleEn: 'The Glowing Map',
    titleId: 'Peta Berkilau',
    trigger: { kind: 'new_game', region: 'village' },
    chapterCardMs: 2200,
    landmarkOffset: { x: 6.2, y: 1.5, z: -12.0 },
    beats: [
      {
        speakerId: 'narrator',
        en: 'High above the clouds stands the Sky Temple, keeper of forgotten words.',
        id: 'Di atas awan sana berdiri Kuil Langit, penjaga kata-kata yang terlupakan.',
        cameraOffsetFromTarget: { x: 11.5, y: 9.2, z: 22.0 },
        cameraOffsetEnd: { x: 5.2, y: 4.4, z: 12.6 },
        lookAtMode: 'target_high',
        lookAtOffset: { x: 4.5, y: 6.2, z: -24.0 },
        durationMs: 4800,
        emote: 'idle',
      },
      {
        speakerId: 'luna',
        en: 'Welcome to Harmony Village! Are you ready to begin your English adventure?',
        id: 'Selamat datang di Desa Harmoni! Siap memulai petualangan bahasa Inggrismu?',
        cameraOffsetFromTarget: { x: 4.2, y: 2.3, z: 4.6 },
        cameraOffsetEnd: { x: 3.1, y: 1.85, z: 3.8 },
        lookAtMode: 'player_and_target',
        lookAtOffset: { x: 0, y: 1.25, z: 0 },
        durationMs: 4600,
        emote: 'wave',
      },
      {
        speakerId: 'luna',
        en: "Let's learn your very first words together!",
        id: 'Ayo pelajari kata-kata pertamamu bersama!',
        cameraOffsetFromTarget: { x: 2.8, y: 1.75, z: 3.5 },
        cameraOffsetEnd: { x: 3.6, y: 2.0, z: 4.4 },
        lookAtMode: 'target',
        lookAtOffset: { x: 0, y: 1.35, z: 0 },
        durationMs: 3900,
        emote: 'wave',
      },
    ],
  },
  {
    id: 'cs_ch1_city',
    region: 'harbor',
    anchorNpcId: 'sari',
    chapterLabel: 'Chapter 1',
    chapterLabelId: 'Bab 1',
    titleEn: 'Roads to the City',
    titleId: 'Jalan ke Kota',
    trigger: { kind: 'region_first_visit', region: 'harbor', questId: 'main-sari' },
    chapterCardMs: 2200,
    replayUnlockQuestId: 'main-sari',
    beats: [
      {
        speakerId: 'narrator',
        en: 'Beyond the village lane lies a bustling avenue full of new directions.',
        id: 'Di balik jalan desa terbentang jalanan kota yang ramai penuh petunjuk baru.',
        cameraOffsetFromTarget: { x: 14.5, y: 4.8, z: -8.5 },
        cameraOffsetEnd: { x: 6.2, y: 2.9, z: -6.4 },
        lookAtMode: 'target',
        lookAtOffset: { x: -3.5, y: 2.2, z: -1.5 },
        durationMs: 4800,
        emote: 'idle',
      },
      {
        speakerId: 'lyra',
        en: 'Excuse me! I seem to be lost—could you help me find the library?',
        id: 'Permisi! Sepertinya aku tersesat—bisakah kamu membantuku mencari perpustakaan?',
        cameraOffsetFromTarget: { x: 3.2, y: 1.85, z: -3.9 },
        cameraOffsetEnd: { x: 2.1, y: 1.7, z: -3.3 },
        lookAtMode: 'player_and_target',
        lookAtOffset: { x: 0, y: 1.25, z: 0 },
        durationMs: 4600,
        emote: 'wave',
      },
    ],
  },
  {
    id: 'cs_ch2_academy',
    region: 'academy',
    anchorNpcId: 'clara',
    chapterLabel: 'Chapter 2',
    chapterLabelId: 'Bab 2',
    titleEn: 'The Grand Academy',
    titleId: 'Akademi Agung',
    trigger: { kind: 'region_first_visit', region: 'academy', questId: 'main-clara' },
    chapterCardMs: 2200,
    replayUnlockQuestId: 'main-clara',
    beats: [
      {
        speakerId: 'narrator',
        en: 'Marble halls and glowing runes guard the craft of clear sentences.',
        id: 'Aula marmer dan rune bercahaya menjaga seni merangkai kalimat yang jelas.',
        cameraOffsetFromTarget: { x: 12.2, y: 4.8, z: 9.8 },
        cameraOffsetEnd: { x: 4.8, y: 3.0, z: 6.6 },
        lookAtMode: 'landmark',
        lookAtOffset: { x: 0, y: 2.6, z: -2.2 },
        durationMs: 4800,
        emote: 'idle',
      },
      {
        speakerId: 'ethan',
        en: 'You made it! Every great explorer turns single words into strong sentences.',
        id: 'Kamu tiba juga! Setiap penjelajah hebat mengubah kata menjadi kalimat yang kuat.',
        cameraOffsetFromTarget: { x: 2.8, y: 1.8, z: 4.2 },
        cameraOffsetEnd: { x: -2.0, y: 1.7, z: 3.7 },
        lookAtMode: 'player_and_target',
        lookAtOffset: { x: 0, y: 1.28, z: 0 },
        durationMs: 4900,
        emote: 'wave',
      },
    ],
  },
  {
    id: 'cs_ch3_forest',
    region: 'forest',
    anchorNpcId: 'arif',
    chapterLabel: 'Chapter 3',
    chapterLabelId: 'Bab 3',
    titleEn: 'Whispers of the River',
    titleId: 'Bisikan Sungai',
    trigger: { kind: 'region_first_visit', region: 'forest', questId: 'main-arif' },
    chapterCardMs: 2200,
    replayUnlockQuestId: 'main-arif',
    beats: [
      {
        speakerId: 'narrator',
        en: 'Where glowing waters wind through ancient stone, the forest speaks softly.',
        id: 'Di tempat air bercahaya mengalir melewati batu kuno, hutan berbisik lembut.',
        cameraOffsetFromTarget: { x: -24.0, y: 4.6, z: 5.5 },
        cameraOffsetEnd: { x: -9.5, y: 2.8, z: 3.6 },
        lookAtMode: 'target',
        lookAtOffset: { x: -2.5, y: 1.6, z: 0 },
        durationMs: 4900,
        emote: 'idle',
      },
      {
        speakerId: 'alden',
        en: 'Listen closely, traveler. Describe this world with your heart, and the sky path opens.',
        id: 'Dengarkan baik-baik, pengembara. Gambarkan dunia ini dengan hatimu, maka jalan ke langit terbuka.',
        cameraOffsetFromTarget: { x: -4.1, y: 1.85, z: 2.9 },
        cameraOffsetEnd: { x: -3.2, y: 1.7, z: -2.2 },
        lookAtMode: 'player_and_target',
        lookAtOffset: { x: 0, y: 1.28, z: 0 },
        durationMs: 5300,
        emote: 'bow',
      },
    ],
  },
  {
    id: 'cs_ch4_sky',
    region: 'sky',
    anchorNpcId: 'kael',
    chapterLabel: 'Chapter 4',
    chapterLabelId: 'Bab 4',
    titleEn: 'Above the Clouds',
    titleId: 'Di Atas Awan',
    trigger: { kind: 'region_first_visit', region: 'sky', questId: 'main-kael' },
    chapterCardMs: 2200,
    replayUnlockQuestId: 'main-kael',
    beats: [
      {
        speakerId: 'narrator',
        en: "At last, the Rainbow Stairway leads beyond the clouds to the Guardian's sanctuary.",
        id: 'Akhirnya, Tangga Pelangi membawa langkahmu melampaui awan menuju kuil Sang Penjaga.',
        cameraOffsetFromTarget: { x: -5.2, y: 2.2, z: 16.5 },
        cameraOffsetEnd: { x: 2.8, y: 3.1, z: 9.2 },
        lookAtMode: 'target_high',
        lookAtOffset: { x: 0, y: 2.9, z: -1.0 },
        durationMs: 5100,
        emote: 'idle',
      },
      {
        speakerId: 'alex',
        en: 'Welcome, learner. Step forward and prove how far your voice has carried you.',
        id: 'Selamat datang, pembelajar. Majulah dan buktikan sejauh mana suaramu telah membawamu.',
        cameraOffsetFromTarget: { x: 3.2, y: 1.9, z: 4.5 },
        cameraOffsetEnd: { x: -2.1, y: 1.75, z: 3.9 },
        lookAtMode: 'player_and_target',
        lookAtOffset: { x: 0, y: 1.32, z: 0 },
        durationMs: 4900,
        emote: 'idle',
      },
    ],
  },
  {
    id: 'cs_ending',
    region: 'sky',
    anchorNpcId: 'kael',
    chapterLabel: 'Epilogue',
    chapterLabelId: 'Epilog',
    titleEn: 'Keeper of Words',
    titleId: 'Penjaga Kata',
    trigger: { kind: 'quest_complete', questId: 'main-kael', region: 'sky' },
    chapterCardMs: 2200,
    replayUnlockQuestId: 'main-kael',
    beats: [
      {
        speakerId: 'alex',
        en: 'Well done! You spoke, listened, and learned with courage across all five realms.',
        id: 'Luar biasa! Kamu telah berbicara, mendengar, dan belajar dengan berani di kelima wilayah.',
        cameraOffsetFromTarget: { x: 4.5, y: 2.1, z: 5.2 },
        cameraOffsetEnd: { x: -4.2, y: 2.6, z: 6.2 },
        lookAtMode: 'player_and_target',
        lookAtOffset: { x: 0, y: 1.35, z: 0 },
        durationMs: 5300,
        emote: 'celebrate',
        sparkleBurst: true,
      },
      {
        speakerId: 'narrator',
        en: 'Your sketchbook journey continues—every new word opens another door.',
        id: 'Perjalanan buku sketsamu terus berlanjut—setiap kata baru membuka pintu lainnya.',
        cameraOffsetFromTarget: { x: -12.5, y: 7.4, z: 18.0 },
        cameraOffsetEnd: { x: 14.5, y: 11.2, z: 24.5 },
        lookAtMode: 'target_high',
        lookAtOffset: { x: 0, y: -3.5, z: 16.0 },
        durationMs: 5200,
        emote: 'celebrate',
        sparkleBurst: true,
      },
    ],
  },
];

export const VALID_CUTSCENE_IDS = new Set(CUTSCENES.map((c) => c.id));

export function getCutsceneById(id: string | null | undefined): CutsceneDef | undefined {
  if (!id) return undefined;
  return CUTSCENES.find((c) => c.id === id);
}

/**
 * Pure reading-speed fallback timer (~3.8s–5.5s) used when TTS is muted,
 * unsupported, denied by voice filtering, or blocked by the browser.
 */
export function getReadingDurationMs(text: string, hintMs = 4200): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const computed = 2200 + words * 240;
  return Math.max(3800, Math.min(5500, Math.max(hintMs, computed)));
}

/** Smooth damped cubic easing used by CutsceneDirector camera paths. */
export function easeInOutCubic(t: number): number {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

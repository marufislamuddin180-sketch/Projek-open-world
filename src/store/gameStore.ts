import { create } from 'zustand';
import type { GraphicsPreset, WeatherMode } from '../engine/webglGuard';
import { REGIONS, STUDY_BEACONS, type RegionId } from '../engine/terrain';
import {
  DEFAULT_APPEARANCE,
  FREE_STARTER_IDS,
  SHOP_COSMETICS,
  evaluateNewAchievements,
  type PlayerAppearance,
} from '../data/cosmeticsData';
import { LEGACY_VOCAB_ALIASES, VALID_VOCAB_IDS } from '../data/vocabData';
import { QUESTS_10, REGIONAL_CHALLENGES_9 } from '../data/questsChallengesData';
import { VALID_CUTSCENE_IDS } from '../data/cutscenes';
import { soundEngine } from '../audio/soundEngine';

export const SAVE_STORAGE_KEY = 'english-world-save-v2';

export type GameScreen = 'title' | 'playing' | 'paused';
export type CutscenePhase = 'idle' | 'chapter_card' | 'playing';
export type WeatherChoice = WeatherMode | 'auto';
export type ToastKind = 'reward' | 'word' | 'region' | 'cosmetic' | 'achievement' | 'info';
export type HubTab = 'vocab' | 'flashcards' | 'match' | 'drills' | 'quests';

const VALID_REGION_IDS = new Set<RegionId>(['village', 'academy', 'forest', 'harbor', 'sky']);
const VALID_BEACON_IDS = new Set(STUDY_BEACONS.map((b) => b.id));
const VALID_CHALLENGE_IDS = new Set(REGIONAL_CHALLENGES_9.map((c) => c.id));
const VALID_QUEST_IDS = new Set(QUESTS_10.map((q) => q.id));

export interface SaveData {
  xp: number;
  coins: number;
  streak: number;
  completedNpcs: string[];
  npcStars: Record<string, number>;
  learnedVocab: string[];
  masteredVocab: string[];
  completedQuests: string[];
  completedChallenges: string[];
  challengeStars: Record<string, number>;
  discoveredBeacons: string[];
  dailyPracticeDate: string;
  dailyPracticeCount: number;
  savedPlayerPos: { x: number; y: number; z: number } | null;
  savedPlayerYaw: number | null;
  visitedRegions: RegionId[];
  weatherChoice: WeatherChoice;
  graphicsPreset: GraphicsPreset;
  muted: boolean;
  musicEnabled: boolean;
  volume: number;
  cloakColor: number;
  appearance: PlayerAppearance;
  unlockedCosmetics: string[];
  achievements: string[];
  seenCutscenes: string[];
  hasSave: boolean;
}

const DEFAULT_SAVE: SaveData = {
  xp: 0,
  coins: 0,
  streak: 1,
  completedNpcs: [],
  npcStars: {},
  learnedVocab: [],
  masteredVocab: [],
  completedQuests: [],
  completedChallenges: [],
  challengeStars: {},
  discoveredBeacons: [],
  dailyPracticeDate: '',
  dailyPracticeCount: 0,
  savedPlayerPos: null,
  savedPlayerYaw: null,
  visitedRegions: ['village'],
  weatherChoice: 'sunny',
  graphicsPreset: 'high',
  muted: false,
  musicEnabled: true,
  volume: 0.65,
  cloakColor: DEFAULT_APPEARANCE.cloakColor,
  appearance: { ...DEFAULT_APPEARANCE },
  unlockedCosmetics: [...FREE_STARTER_IDS],
  achievements: [],
  seenCutscenes: [],
  hasSave: false,
};

export function todayDateStamp(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function migrateVocabList(rawList: unknown): string[] {
  if (!Array.isArray(rawList)) return [];
  const out = new Set<string>();
  for (const item of rawList) {
    if (typeof item !== 'string') continue;
    const mapped = LEGACY_VOCAB_ALIASES[item] ?? item;
    if (VALID_VOCAB_IDS.has(mapped)) out.add(mapped);
  }
  return Array.from(out);
}

/**
 * Safe runtime schema validator & merger for legacy english-world-save-v2 payloads.
 */
export function sanitizeSaveData(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SAVE };
  const p = raw as Record<string, unknown>;

  const num = (v: unknown, fallback: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

  const strArr = (v: unknown, allow?: Set<string>) =>
    Array.isArray(v)
      ? Array.from(
          new Set(
            v.filter((x): x is string => typeof x === 'string' && (!allow || allow.has(x))),
          ),
        )
      : [];

  const starMap = (v: unknown, allow?: Set<string>): Record<string, number> => {
    const out: Record<string, number> = {};
    if (!v || typeof v !== 'object') return out;
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (allow && !allow.has(k)) continue;
      if (typeof val === 'number' && Number.isFinite(val)) {
        out[k] = Math.min(3, Math.max(1, Math.round(val)));
      }
    }
    return out;
  };

  const completedNpcs = strArr(p.completedNpcs);
  const completedQuests = new Set(strArr(p.completedQuests, VALID_QUEST_IDS));
  for (const npcId of completedNpcs) {
    const qId = `main-${npcId}`;
    if (VALID_QUEST_IDS.has(qId)) completedQuests.add(qId);
  }

  const visitedRegions = Array.from(
    new Set<RegionId>([
      'village',
      ...(Array.isArray(p.visitedRegions)
        ? p.visitedRegions.filter((r): r is RegionId => VALID_REGION_IDS.has(r as RegionId))
        : []),
    ]),
  );

  const weatherRaw = p.weatherChoice;
  const weatherChoice: WeatherChoice =
    weatherRaw === 'sunny' || weatherRaw === 'cloudy' || weatherRaw === 'rainy' || weatherRaw === 'auto'
      ? weatherRaw
      : 'sunny';

  const presetRaw = p.graphicsPreset;
  const graphicsPreset: GraphicsPreset =
    presetRaw === 'low' || presetRaw === 'medium' || presetRaw === 'high' ? presetRaw : 'high';

  const rawAppearance =
    p.appearance && typeof p.appearance === 'object' ? (p.appearance as Partial<PlayerAppearance>) : {};
  const mergedAppearance: PlayerAppearance = {
    ...DEFAULT_APPEARANCE,
    ...rawAppearance,
    cloakColor:
      typeof rawAppearance.cloakColor === 'number' && Number.isFinite(rawAppearance.cloakColor)
        ? rawAppearance.cloakColor
        : typeof p.cloakColor === 'number' && Number.isFinite(p.cloakColor)
          ? p.cloakColor
          : DEFAULT_APPEARANCE.cloakColor,
  };

  let savedPlayerPos: { x: number; y: number; z: number } | null = null;
  if (p.savedPlayerPos && typeof p.savedPlayerPos === 'object') {
    const sp = p.savedPlayerPos as Record<string, unknown>;
    if (
      typeof sp.x === 'number' &&
      Number.isFinite(sp.x) &&
      typeof sp.y === 'number' &&
      Number.isFinite(sp.y) &&
      typeof sp.z === 'number' &&
      Number.isFinite(sp.z)
    ) {
      savedPlayerPos = { x: sp.x, y: sp.y, z: sp.z };
    }
  }

  const savedPlayerYaw =
    typeof p.savedPlayerYaw === 'number' && Number.isFinite(p.savedPlayerYaw) ? p.savedPlayerYaw : null;

  const unlockedCosmetics = Array.from(
    new Set([...FREE_STARTER_IDS, ...strArr(p.unlockedCosmetics)]),
  );

  return {
    xp: Math.round(num(p.xp, 0, 0, 999999)),
    coins: Math.round(num(p.coins, 0, 0, 999999)),
    streak: Math.round(num(p.streak, 1, 1, 9999)),
    completedNpcs,
    npcStars: starMap(p.npcStars),
    learnedVocab: migrateVocabList(p.learnedVocab),
    masteredVocab: migrateVocabList(p.masteredVocab),
    completedQuests: Array.from(completedQuests),
    completedChallenges: strArr(p.completedChallenges, VALID_CHALLENGE_IDS),
    challengeStars: starMap(p.challengeStars, VALID_CHALLENGE_IDS),
    discoveredBeacons: strArr(p.discoveredBeacons, VALID_BEACON_IDS),
    dailyPracticeDate: typeof p.dailyPracticeDate === 'string' ? p.dailyPracticeDate : '',
    dailyPracticeCount: Math.round(num(p.dailyPracticeCount, 0, 0, 9999)),
    savedPlayerPos,
    savedPlayerYaw,
    visitedRegions,
    weatherChoice,
    graphicsPreset,
    muted: typeof p.muted === 'boolean' ? p.muted : false,
    musicEnabled: typeof p.musicEnabled === 'boolean' ? p.musicEnabled : true,
    volume: num(p.volume, 0.65, 0, 1),
    cloakColor: mergedAppearance.cloakColor,
    appearance: mergedAppearance,
    unlockedCosmetics,
    achievements: strArr(p.achievements),
    seenCutscenes: strArr(p.seenCutscenes, VALID_CUTSCENE_IDS),
    hasSave: true,
  };
}

function loadInitialSave(): SaveData {
  if (typeof window === 'undefined') return { ...DEFAULT_SAVE };
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed: unknown = JSON.parse(raw);
    return sanitizeSaveData(parsed);
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

function persistSave(data: SaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify({ ...data, hasSave: true }));
  } catch {
    // Storage quota unavailable
  }
}

export interface ActivePrompt {
  type: 'npc' | 'portal' | 'beacon';
  id: string;
  label: string;
  labelId: string;
}

export interface ToastNotice {
  id: number;
  title: string;
  subtitle: string;
  kind?: ToastKind;
}

export interface GameState extends SaveData {
  screen: GameScreen;
  activeNpcId: string | null;
  journalOpen: boolean;
  hubTab: HubTab;
  activeChallengeId: string | null;
  mapOpen: boolean;
  settingsOpen: boolean;
  wardrobeOpen: boolean;
  currentRegion: RegionId;
  activeWeather: WeatherMode;
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  nearbyPrompt: ActivePrompt | null;
  toast: ToastNotice | null;
  toasts: ToastNotice[];
  webglFallback: boolean;
  isSoftwareGl: boolean;
  autoBloomDisabled: boolean;

  // Sketchbook Cutscene & Story Playback State (transient; only seenCutscenes persists)
  activeCutsceneId: string | null;
  cutscenePhase: CutscenePhase;
  cutsceneBeatIndex: number;
  cutsceneAutoAdvance: boolean;
  cutsceneShowIdSub: boolean;
  cutsceneAdvanceSeq: number;
  cutsceneReplaySeq: number;
  cutsceneIsReplay: boolean;
  pendingCutsceneId: string | null;

  setScreen: (screen: GameScreen) => void;
  setActiveNpcId: (id: string | null) => void;
  setJournalOpen: (open: boolean) => void;
  setHubTab: (tab: HubTab) => void;
  openLearningHub: (tab?: HubTab, challengeId?: string | null) => void;
  clearActiveChallenge: () => void;
  setMapOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setWardrobeOpen: (open: boolean) => void;
  setNearbyPrompt: (prompt: ActivePrompt | null) => void;
  setPlayerTelemetry: (x: number, y: number, z: number, region: RegionId, yaw?: number) => void;
  savePlayerTransform: (x: number, y: number, z: number, yaw: number) => void;
  setActiveWeather: (weather: WeatherMode) => void;
  setWeatherChoice: (choice: WeatherChoice) => void;
  setGraphicsPreset: (preset: GraphicsPreset) => void;
  setAudio: (opts: Partial<{ muted: boolean; musicEnabled: boolean; volume: number }>) => void;
  setCloakColor: (color: number) => void;
  updateAppearance: (patch: Partial<PlayerAppearance>, markCustomized?: boolean) => void;
  purchaseCosmetic: (itemId: string) => { ok: boolean; reason?: string };
  setWebglFallback: (fallback: boolean) => void;
  setIsSoftwareGl: (software: boolean) => void;
  setAutoBloomDisabled: (disabled: boolean) => void;
  markVocabLearned: (vocabId: string) => void;
  toggleVocabMastered: (vocabId: string) => void;
  discoverBeacon: (beaconId: string, vocabIds: string[]) => { isNew: boolean; newWords: number };
  completeChallenge: (challengeId: string, stars: number, xpEarned: number, coinsEarned: number) => void;
  completeDailyPractice: () => void;
  completeNpcQuiz: (npcId: string, stars: number, xpEarned: number, coinsEarned: number) => void;
  startCutscene: (id: string, isReplay?: boolean) => void;
  setCutscenePhase: (phase: CutscenePhase) => void;
  setCutsceneBeatIndex: (index: number) => void;
  requestCutsceneNext: () => void;
  requestCutsceneReplay: () => void;
  toggleCutsceneAuto: () => void;
  toggleCutsceneIdSub: () => void;
  markCutsceneSeen: (id: string) => void;
  finishCutscene: (id?: string) => void;
  showToast: (title: string, subtitle: string, kind?: ToastKind) => void;
  dismissToast: (id: number) => void;
  clearToast: () => void;
  resetProgress: () => void;
}

let toastCounter = 1;

function extractSave(s: GameState): SaveData {
  return {
    xp: s.xp,
    coins: s.coins,
    streak: s.streak,
    completedNpcs: s.completedNpcs,
    npcStars: s.npcStars,
    learnedVocab: s.learnedVocab,
    masteredVocab: s.masteredVocab,
    completedQuests: s.completedQuests,
    completedChallenges: s.completedChallenges,
    challengeStars: s.challengeStars,
    discoveredBeacons: s.discoveredBeacons,
    dailyPracticeDate: s.dailyPracticeDate,
    dailyPracticeCount: s.dailyPracticeCount,
    savedPlayerPos: s.savedPlayerPos,
    savedPlayerYaw: s.savedPlayerYaw,
    visitedRegions: s.visitedRegions,
    weatherChoice: s.weatherChoice,
    graphicsPreset: s.graphicsPreset,
    muted: s.muted,
    musicEnabled: s.musicEnabled,
    volume: s.volume,
    cloakColor: s.appearance.cloakColor,
    appearance: s.appearance,
    unlockedCosmetics: s.unlockedCosmetics,
    achievements: s.achievements,
    seenCutscenes: s.seenCutscenes,
    hasSave: true,
  };
}

function pushToastItem(existing: ToastNotice[], title: string, subtitle: string, kind: ToastKind): ToastNotice[] {
  toastCounter += 1;
  const item: ToastNotice = { id: toastCounter, title, subtitle, kind };
  return [...existing.slice(-2), item];
}

function evaluateAutoQuests(
  currentQuests: string[],
  metrics: {
    discoveredBeacons: string[];
    learnedVocab: string[];
    visitedRegions: RegionId[];
    completedChallenges: string[];
  },
): { nextQuests: string[]; bonusXp: number; bonusCoins: number; toasts: Array<{ title: string; subtitle: string }> } {
  const next = new Set(currentQuests);
  let bonusXp = 0;
  let bonusCoins = 0;
  const toasts: Array<{ title: string; subtitle: string }> = [];

  const maybeComplete = (id: string, condition: boolean) => {
    if (!condition || next.has(id)) return;
    const def = QUESTS_10.find((q) => q.id === id);
    if (!def) return;
    next.add(id);
    bonusXp += def.xpReward;
    bonusCoins += def.coinReward;
    toasts.push({ title: `Quest Complete: ${def.title}`, subtitle: `+${def.xpReward} XP · +${def.coinReward} Gold` });
  };

  maybeComplete('side-beacons', metrics.discoveredBeacons.length >= 4);
  maybeComplete('side-collector', metrics.learnedVocab.length >= 20);
  maybeComplete(
    'fluency-arc',
    metrics.visitedRegions.length >= 5 && metrics.completedChallenges.length >= 5,
  );

  return { nextQuests: Array.from(next), bonusXp, bonusCoins, toasts };
}

const initial = loadInitialSave();

export const useGameStore = create<GameState>((set, get) => ({
  ...initial,
  screen: 'title',
  activeNpcId: null,
  journalOpen: false,
  hubTab: 'vocab',
  activeChallengeId: null,
  mapOpen: false,
  settingsOpen: false,
  wardrobeOpen: false,
  currentRegion: 'village',
  activeWeather: initial.weatherChoice === 'auto' ? 'sunny' : initial.weatherChoice,
  playerPos: initial.savedPlayerPos ?? { x: 0, y: 0, z: 10 },
  playerYaw: initial.savedPlayerYaw ?? Math.PI,
  nearbyPrompt: null,
  toast: null,
  toasts: [],
  webglFallback: false,
  isSoftwareGl: false,
  autoBloomDisabled: false,

  activeCutsceneId: null,
  cutscenePhase: 'idle',
  cutsceneBeatIndex: 0,
  cutsceneAutoAdvance: true,
  cutsceneShowIdSub: true,
  cutsceneAdvanceSeq: 0,
  cutsceneReplaySeq: 0,
  cutsceneIsReplay: false,
  pendingCutsceneId: null,

  setScreen: (screen) => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = screen;
    }
    const prev = get();
    set({ screen, wardrobeOpen: screen === 'playing' ? prev.wardrobeOpen : false });
    // Trigger Prologue automatically on first entry into gameplay
    if (
      screen === 'playing' &&
      prev.screen === 'title' &&
      !prev.seenCutscenes.includes('cs_prologue') &&
      !prev.activeCutsceneId
    ) {
      get().startCutscene('cs_prologue', false);
    }
  },

  setActiveNpcId: (activeNpcId) => {
    const prev = get();
    set({ activeNpcId, wardrobeOpen: activeNpcId ? false : prev.wardrobeOpen });
    // Play queued ending cutscene right after closing Alex's Sky Guardian reward summary
    if (!activeNpcId && prev.pendingCutsceneId && !prev.activeCutsceneId) {
      const nextId = prev.pendingCutsceneId;
      set({ pendingCutsceneId: null });
      get().startCutscene(nextId, false);
    }
  },
  setJournalOpen: (journalOpen) =>
    set({
      journalOpen,
      wardrobeOpen: journalOpen ? false : get().wardrobeOpen,
      activeChallengeId: journalOpen ? get().activeChallengeId : null,
    }),
  setHubTab: (hubTab) => set({ hubTab }),
  openLearningHub: (tab = 'vocab', challengeId = null) =>
    set({
      journalOpen: true,
      hubTab: tab,
      activeChallengeId: challengeId,
      activeNpcId: null,
      wardrobeOpen: false,
      mapOpen: false,
      settingsOpen: false,
    }),
  clearActiveChallenge: () => set({ activeChallengeId: null }),
  setMapOpen: (mapOpen) => set({ mapOpen, wardrobeOpen: mapOpen ? false : get().wardrobeOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen, wardrobeOpen: settingsOpen ? false : get().wardrobeOpen }),
  setWardrobeOpen: (wardrobeOpen) =>
    set((s) => ({
      wardrobeOpen,
      activeNpcId: wardrobeOpen ? null : s.activeNpcId,
      journalOpen: wardrobeOpen ? false : s.journalOpen,
      mapOpen: wardrobeOpen ? false : s.mapOpen,
      settingsOpen: wardrobeOpen ? false : s.settingsOpen,
    })),

  setNearbyPrompt: (nearbyPrompt) => set({ nearbyPrompt }),

  setPlayerTelemetry: (x, y, z, region, yaw) => {
    const state = get();
    const isNewRegion = !state.visitedRegions.includes(region);
    const visited = isNewRegion ? [...state.visitedRegions, region] : state.visitedRegions;

    let nextToasts = state.toasts;
    let nextAch = state.achievements;
    let nextQuests = state.completedQuests;
    let xpGain = 0;
    let coinGain = 0;

    if (isNewRegion) {
      const info = REGIONS[region];
      nextToasts = pushToastItem(nextToasts, `Discovered ${info.name}`, info.nameId, 'region');
      soundEngine.playCollect();

      const autoQ = evaluateAutoQuests(nextQuests, {
        discoveredBeacons: state.discoveredBeacons,
        learnedVocab: state.learnedVocab,
        visitedRegions: visited,
        completedChallenges: state.completedChallenges,
      });
      nextQuests = autoQ.nextQuests;
      xpGain += autoQ.bonusXp;
      coinGain += autoQ.bonusCoins;
      for (const qt of autoQ.toasts) {
        nextToasts = pushToastItem(nextToasts, qt.title, qt.subtitle, 'reward');
        soundEngine.playQuestComplete();
      }

      const fresh = evaluateNewAchievements(nextAch, {
        learnedVocabCount: state.learnedVocab.length,
        completedNpcCount: state.completedNpcs.length,
        visitedRegionsCount: visited.length,
        customized: false,
      });
      if (fresh.length > 0) {
        nextAch = [...nextAch, ...fresh.map((a) => a.id)];
        for (const a of fresh) {
          nextToasts = pushToastItem(nextToasts, `Achievement: ${a.title}`, a.titleId, 'achievement');
        }
      }
    }

    set({
      playerPos: { x, y, z },
      playerYaw: yaw ?? state.playerYaw,
      currentRegion: region,
      visitedRegions: visited,
      completedQuests: nextQuests,
      xp: state.xp + xpGain,
      coins: state.coins + coinGain,
      achievements: nextAch,
      toasts: nextToasts,
      toast: nextToasts[nextToasts.length - 1] ?? null,
    });
    if (isNewRegion) {
      persistSave(extractSave(get()));
    }

    // Auto-trigger regional chapter cutscenes on first arrival while freely exploring
    if (
      state.screen === 'playing' &&
      !state.activeCutsceneId &&
      !state.activeNpcId &&
      !state.journalOpen &&
      !state.mapOpen &&
      !state.wardrobeOpen &&
      !state.settingsOpen
    ) {
      const regionCutscene: Partial<Record<RegionId, string>> = {
        harbor: 'cs_ch1_city',
        academy: 'cs_ch2_academy',
        forest: 'cs_ch3_forest',
        sky: 'cs_ch4_sky',
      };
      const csId = regionCutscene[region];
      if (csId && !state.seenCutscenes.includes(csId)) {
        get().startCutscene(csId, false);
      }
    }
  },

  savePlayerTransform: (x, y, z, yaw) => {
    set({ savedPlayerPos: { x, y, z }, savedPlayerYaw: yaw });
    persistSave(extractSave(get()));
  },

  setActiveWeather: (activeWeather) => set({ activeWeather }),

  setWeatherChoice: (weatherChoice) => {
    set((s) => {
      const nextWeather = weatherChoice === 'auto' ? s.activeWeather : weatherChoice;
      return { weatherChoice, activeWeather: nextWeather };
    });
    persistSave(extractSave(get()));
  },

  setGraphicsPreset: (graphicsPreset) => {
    set({ graphicsPreset, autoBloomDisabled: false });
    persistSave(extractSave(get()));
  },

  setAudio: (opts) => {
    set((s) => ({
      muted: opts.muted ?? s.muted,
      musicEnabled: opts.musicEnabled ?? s.musicEnabled,
      volume: opts.volume ?? s.volume,
    }));
    persistSave(extractSave(get()));
  },

  setCloakColor: (cloakColor) => {
    get().updateAppearance({ cloakColor }, true);
  },

  updateAppearance: (patch, markCustomized = true) => {
    const state = get();
    const nextAppearance: PlayerAppearance = {
      ...state.appearance,
      ...patch,
    };
    let nextAch = state.achievements;
    let nextToasts = state.toasts;
    if (markCustomized) {
      const fresh = evaluateNewAchievements(nextAch, {
        learnedVocabCount: state.learnedVocab.length,
        completedNpcCount: state.completedNpcs.length,
        visitedRegionsCount: state.visitedRegions.length,
        customized: true,
      });
      if (fresh.length > 0) {
        nextAch = [...nextAch, ...fresh.map((a) => a.id)];
        for (const a of fresh) {
          nextToasts = pushToastItem(nextToasts, `Achievement: ${a.title}`, a.titleId, 'achievement');
        }
      }
    }
    set({
      appearance: nextAppearance,
      cloakColor: nextAppearance.cloakColor,
      achievements: nextAch,
      toasts: nextToasts,
      toast: nextToasts[nextToasts.length - 1] ?? null,
    });
    persistSave(extractSave(get()));
  },

  purchaseCosmetic: (itemId) => {
    const state = get();
    const item = SHOP_COSMETICS.find((c) => c.id === itemId);
    if (!item) return { ok: false, reason: 'Item not found' };

    const alreadyUnlocked = state.unlockedCosmetics.includes(itemId);
    if (!alreadyUnlocked && state.coins < item.price) {
      return { ok: false, reason: 'Not enough coins' };
    }

    const nextCoins = alreadyUnlocked ? state.coins : state.coins - item.price;
    const nextUnlocked = alreadyUnlocked
      ? state.unlockedCosmetics
      : [...state.unlockedCosmetics, itemId];
    const patch: Partial<PlayerAppearance> =
      item.slot === 'backpack'
        ? { backpackStyle: item.value as PlayerAppearance['backpackStyle'] }
        : { accessory: item.value as PlayerAppearance['accessory'] };
    const nextAppearance: PlayerAppearance = { ...state.appearance, ...patch };

    if (!alreadyUnlocked) soundEngine.playCoin();

    let nextToasts = pushToastItem(
      state.toasts,
      alreadyUnlocked ? `Equipped ${item.name}` : `Unlocked ${item.name}!`,
      alreadyUnlocked ? item.nameId : `-${item.price} Gold · ${item.nameId}`,
      'cosmetic',
    );
    let nextAch = state.achievements;
    const fresh = evaluateNewAchievements(nextAch, {
      learnedVocabCount: state.learnedVocab.length,
      completedNpcCount: state.completedNpcs.length,
      visitedRegionsCount: state.visitedRegions.length,
      customized: true,
    });
    if (fresh.length > 0) {
      nextAch = [...nextAch, ...fresh.map((a) => a.id)];
      for (const a of fresh) {
        nextToasts = pushToastItem(nextToasts, `Achievement: ${a.title}`, a.titleId, 'achievement');
      }
    }

    set({
      coins: nextCoins,
      unlockedCosmetics: nextUnlocked,
      appearance: nextAppearance,
      achievements: nextAch,
      toasts: nextToasts,
      toast: nextToasts[nextToasts.length - 1] ?? null,
    });
    persistSave(extractSave(get()));
    return { ok: true };
  },

  setWebglFallback: (webglFallback) => set({ webglFallback }),
  setIsSoftwareGl: (isSoftwareGl) => set({ isSoftwareGl }),
  setAutoBloomDisabled: (autoBloomDisabled) => set({ autoBloomDisabled }),

  markVocabLearned: (vocabId) => {
    const mapped = LEGACY_VOCAB_ALIASES[vocabId] ?? vocabId;
    if (!VALID_VOCAB_IDS.has(mapped)) return;
    const state = get();
    if (state.learnedVocab.includes(mapped)) return;
    const nextVocab = [...state.learnedVocab, mapped];
    soundEngine.playCollect();
    let nextToasts = pushToastItem(state.toasts, '+15 XP · +5 Gold', 'New phrase discovered!', 'word');

    const autoQ = evaluateAutoQuests(state.completedQuests, {
      discoveredBeacons: state.discoveredBeacons,
      learnedVocab: nextVocab,
      visitedRegions: state.visitedRegions,
      completedChallenges: state.completedChallenges,
    });
    for (const qt of autoQ.toasts) {
      nextToasts = pushToastItem(nextToasts, qt.title, qt.subtitle, 'reward');
      soundEngine.playQuestComplete();
    }

    let nextAch = state.achievements;
    const fresh = evaluateNewAchievements(nextAch, {
      learnedVocabCount: nextVocab.length,
      completedNpcCount: state.completedNpcs.length,
      visitedRegionsCount: state.visitedRegions.length,
      customized: false,
    });
    if (fresh.length > 0) {
      nextAch = [...nextAch, ...fresh.map((a) => a.id)];
      for (const a of fresh) {
        nextToasts = pushToastItem(nextToasts, `Achievement: ${a.title}`, a.titleId, 'achievement');
      }
    }
    set({
      learnedVocab: nextVocab,
      completedQuests: autoQ.nextQuests,
      xp: state.xp + 15 + autoQ.bonusXp,
      coins: state.coins + 5 + autoQ.bonusCoins,
      achievements: nextAch,
      toasts: nextToasts,
      toast: nextToasts[nextToasts.length - 1] ?? null,
    });
    persistSave(extractSave(get()));
  },

  toggleVocabMastered: (vocabId) => {
    const mapped = LEGACY_VOCAB_ALIASES[vocabId] ?? vocabId;
    if (!VALID_VOCAB_IDS.has(mapped)) return;
    const state = get();
    const isMastered = state.masteredVocab.includes(mapped);
    const nextMastered = isMastered
      ? state.masteredVocab.filter((id) => id !== mapped)
      : [...state.masteredVocab, mapped];
    const nextLearned =
      !isMastered && !state.learnedVocab.includes(mapped)
        ? [...state.learnedVocab, mapped]
        : state.learnedVocab;
    set({ masteredVocab: nextMastered, learnedVocab: nextLearned });
    persistSave(extractSave(get()));
  },

  discoverBeacon: (beaconId, vocabIds) => {
    const state = get();
    const isNewBeacon = !state.discoveredBeacons.includes(beaconId);
    const nextBeacons = isNewBeacon ? [...state.discoveredBeacons, beaconId] : state.discoveredBeacons;
    const freshVocab = vocabIds
      .map((id) => LEGACY_VOCAB_ALIASES[id] ?? id)
      .filter((id) => VALID_VOCAB_IDS.has(id) && !state.learnedVocab.includes(id));
    const nextVocab = freshVocab.length > 0 ? [...state.learnedVocab, ...freshVocab] : state.learnedVocab;

    let xpGain = (isNewBeacon ? 20 : 0) + freshVocab.length * 15;
    let coinGain = (isNewBeacon ? 10 : 0) + freshVocab.length * 5;
    let nextToasts = state.toasts;

    if (isNewBeacon || freshVocab.length > 0) {
      soundEngine.playCollect();
      soundEngine.playCoin();
      nextToasts = pushToastItem(
        nextToasts,
        `+${xpGain} XP · +${coinGain} Gold`,
        freshVocab.length > 0 ? `Beacon unlocked · ${freshVocab.length} new words!` : 'Study beacon revisited!',
        'word',
      );
    } else {
      nextToasts = pushToastItem(nextToasts, 'Study Beacon', 'All words already in your Vocab Book!', 'info');
    }

    const autoQ = evaluateAutoQuests(state.completedQuests, {
      discoveredBeacons: nextBeacons,
      learnedVocab: nextVocab,
      visitedRegions: state.visitedRegions,
      completedChallenges: state.completedChallenges,
    });
    xpGain += autoQ.bonusXp;
    coinGain += autoQ.bonusCoins;
    for (const qt of autoQ.toasts) {
      nextToasts = pushToastItem(nextToasts, qt.title, qt.subtitle, 'reward');
      soundEngine.playQuestComplete();
    }

    let nextAch = state.achievements;
    const fresh = evaluateNewAchievements(nextAch, {
      learnedVocabCount: nextVocab.length,
      completedNpcCount: state.completedNpcs.length,
      visitedRegionsCount: state.visitedRegions.length,
      customized: false,
    });
    if (fresh.length > 0) {
      nextAch = [...nextAch, ...fresh.map((a) => a.id)];
      for (const a of fresh) {
        nextToasts = pushToastItem(nextToasts, `Achievement: ${a.title}`, a.titleId, 'achievement');
      }
    }

    set({
      discoveredBeacons: nextBeacons,
      learnedVocab: nextVocab,
      completedQuests: autoQ.nextQuests,
      xp: state.xp + xpGain,
      coins: state.coins + coinGain,
      achievements: nextAch,
      toasts: nextToasts,
      toast: nextToasts[nextToasts.length - 1] ?? null,
    });
    persistSave(extractSave(get()));
    return { isNew: isNewBeacon, newWords: freshVocab.length };
  },

  completeChallenge: (challengeId, stars, xpEarned, coinsEarned) => {
    if (!VALID_CHALLENGE_IDS.has(challengeId)) return;
    const state = get();
    const isFirst = !state.completedChallenges.includes(challengeId);
    const nextChallenges = isFirst
      ? [...state.completedChallenges, challengeId]
      : state.completedChallenges;
    const prevStars = state.challengeStars[challengeId] ?? 0;
    const actualXp = isFirst ? xpEarned : Math.max(10, Math.round(xpEarned * 0.35));
    const actualCoins = isFirst ? coinsEarned : Math.max(5, Math.round(coinsEarned * 0.35));

    soundEngine.playQuestComplete();
    let nextToasts = pushToastItem(
      state.toasts,
      `+${actualXp} XP · +${actualCoins} Gold`,
      isFirst ? `${stars}★ Challenge Cleared!` : `${stars}★ Practice Replay!`,
      'reward',
    );

    const autoQ = evaluateAutoQuests(state.completedQuests, {
      discoveredBeacons: state.discoveredBeacons,
      learnedVocab: state.learnedVocab,
      visitedRegions: state.visitedRegions,
      completedChallenges: nextChallenges,
    });
    for (const qt of autoQ.toasts) {
      nextToasts = pushToastItem(nextToasts, qt.title, qt.subtitle, 'reward');
    }

    set({
      completedChallenges: nextChallenges,
      challengeStars: { ...state.challengeStars, [challengeId]: Math.max(prevStars, stars) },
      completedQuests: autoQ.nextQuests,
      xp: state.xp + actualXp + autoQ.bonusXp,
      coins: state.coins + actualCoins + autoQ.bonusCoins,
      toasts: nextToasts,
      toast: nextToasts[nextToasts.length - 1] ?? null,
    });
    persistSave(extractSave(get()));
  },

  completeDailyPractice: () => {
    const state = get();
    const today = todayDateStamp();
    const alreadyDoneToday = state.dailyPracticeDate === today;
    const xpEarned = alreadyDoneToday ? 10 : 35;
    const coinsEarned = alreadyDoneToday ? 5 : 20;
    soundEngine.playCoin();
    const nextToasts = pushToastItem(
      state.toasts,
      `+${xpEarned} XP · +${coinsEarned} Gold`,
      alreadyDoneToday ? 'Extra Practice Bonus!' : 'Daily Vocab Practice Complete!',
      'reward',
    );
    set({
      dailyPracticeDate: today,
      dailyPracticeCount: state.dailyPracticeCount + 1,
      xp: state.xp + xpEarned,
      coins: state.coins + coinsEarned,
      streak: alreadyDoneToday ? state.streak : state.streak + 1,
      toasts: nextToasts,
      toast: nextToasts[nextToasts.length - 1] ?? null,
    });
    persistSave(extractSave(get()));
  },

  completeNpcQuiz: (npcId, stars, xpEarned, coinsEarned) => {
    const state = get();
    const prevStars = state.npcStars[npcId] ?? 0;
    const isFirstClear = !state.completedNpcs.includes(npcId);
    const completedNpcs = isFirstClear
      ? [...state.completedNpcs, npcId]
      : state.completedNpcs;
    const questId = `main-${npcId}`;
    const completedQuests =
      VALID_QUEST_IDS.has(questId) && !state.completedQuests.includes(questId)
        ? [...state.completedQuests, questId]
        : state.completedQuests;

    soundEngine.playQuestComplete();
    let nextToasts = pushToastItem(
      state.toasts,
      `+${xpEarned} XP · +${coinsEarned} Gold`,
      `${stars}★ Quest Complete!`,
      'reward',
    );
    let nextAch = state.achievements;
    const fresh = evaluateNewAchievements(nextAch, {
      learnedVocabCount: state.learnedVocab.length,
      completedNpcCount: completedNpcs.length,
      visitedRegionsCount: state.visitedRegions.length,
      customized: false,
    });
    if (fresh.length > 0) {
      nextAch = [...nextAch, ...fresh.map((a) => a.id)];
      for (const a of fresh) {
        nextToasts = pushToastItem(nextToasts, `Achievement: ${a.title}`, a.titleId, 'achievement');
      }
    }
    const shouldQueueEnding =
      npcId === 'kael' && !state.seenCutscenes.includes('cs_ending');
    set({
      completedNpcs,
      completedQuests,
      npcStars: { ...state.npcStars, [npcId]: Math.max(prevStars, stars) },
      xp: state.xp + xpEarned,
      coins: state.coins + coinsEarned,
      streak: isFirstClear ? state.streak + 1 : state.streak,
      achievements: nextAch,
      pendingCutsceneId: shouldQueueEnding ? 'cs_ending' : state.pendingCutsceneId,
      toasts: nextToasts,
      toast: nextToasts[nextToasts.length - 1] ?? null,
    });
    persistSave(extractSave(get()));
  },

  startCutscene: (id, isReplay = false) => {
    if (!VALID_CUTSCENE_IDS.has(id)) return;
    set({
      activeCutsceneId: id,
      cutscenePhase: 'chapter_card',
      cutsceneBeatIndex: 0,
      cutsceneIsReplay: isReplay,
      activeNpcId: null,
      journalOpen: false,
      mapOpen: false,
      wardrobeOpen: false,
      settingsOpen: false,
      nearbyPrompt: null,
    });
  },

  setCutscenePhase: (cutscenePhase) => set({ cutscenePhase }),
  setCutsceneBeatIndex: (cutsceneBeatIndex) => set({ cutsceneBeatIndex }),
  requestCutsceneNext: () => set((s) => ({ cutsceneAdvanceSeq: s.cutsceneAdvanceSeq + 1 })),
  requestCutsceneReplay: () => set((s) => ({ cutsceneReplaySeq: s.cutsceneReplaySeq + 1 })),
  toggleCutsceneAuto: () => set((s) => ({ cutsceneAutoAdvance: !s.cutsceneAutoAdvance })),
  toggleCutsceneIdSub: () => set((s) => ({ cutsceneShowIdSub: !s.cutsceneShowIdSub })),

  markCutsceneSeen: (id) => {
    if (!VALID_CUTSCENE_IDS.has(id)) return;
    const state = get();
    if (state.seenCutscenes.includes(id)) return;
    set({ seenCutscenes: [...state.seenCutscenes, id] });
    persistSave(extractSave(get()));
  },

  finishCutscene: (id) => {
    const targetId = id ?? get().activeCutsceneId;
    if (targetId && VALID_CUTSCENE_IDS.has(targetId) && !get().seenCutscenes.includes(targetId)) {
      set((s) => ({ seenCutscenes: [...s.seenCutscenes, targetId] }));
      persistSave(extractSave(get()));
    }
    set({
      activeCutsceneId: null,
      cutscenePhase: 'idle',
      cutsceneBeatIndex: 0,
      cutsceneIsReplay: false,
    });
  },

  showToast: (title, subtitle, kind = 'info') => {
    set((s) => {
      const next = pushToastItem(s.toasts, title, subtitle, kind);
      return { toasts: next, toast: next[next.length - 1] ?? null };
    });
  },

  dismissToast: (id) => {
    set((s) => {
      const next = s.toasts.filter((t) => t.id !== id);
      return { toasts: next, toast: next[next.length - 1] ?? null };
    });
  },

  clearToast: () => set({ toast: null, toasts: [] }),

  resetProgress: () => {
    const next = {
      ...DEFAULT_SAVE,
      appearance: { ...DEFAULT_APPEARANCE },
      unlockedCosmetics: [...FREE_STARTER_IDS],
      achievements: [],
      seenCutscenes: [],
    };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(SAVE_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    set({
      ...next,
      activeNpcId: null,
      journalOpen: false,
      hubTab: 'vocab',
      activeChallengeId: null,
      mapOpen: false,
      settingsOpen: false,
      wardrobeOpen: false,
      activeCutsceneId: null,
      cutscenePhase: 'idle',
      cutsceneBeatIndex: 0,
      cutsceneIsReplay: false,
      pendingCutsceneId: null,
      playerPos: { x: 0, y: 0, z: 10 },
      playerYaw: Math.PI,
      toasts: [],
      toast: null,
      activeWeather: 'sunny',
    });
  },
}));

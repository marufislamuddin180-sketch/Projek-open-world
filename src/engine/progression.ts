export interface LevelInfo {
  level: number;
  title: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progress: number;
  isMaxLevel: boolean;
}

/**
 * Calibrated 5-level XP progression curve (0 to 680 XP):
 * - Level 1 (Beginner Explorer): 0 XP
 * - Level 2 (Word Seeker): 100 XP
 * - Level 3 (Sentence Builder): 240 XP
 * - Level 4 (Fluent Traveler): 430 XP
 * - Level 5 (Sky Master): 680 XP
 */
export const LEVEL_THRESHOLDS = [0, 100, 240, 430, 680] as const;
export const MAX_LEVEL = 5;

const LEVEL_TITLES = [
  'Beginner Explorer',
  'Word Seeker',
  'Sentence Builder',
  'Fluent Traveler',
  'Sky Master',
] as const;

export function computeLevelInfo(totalXp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  let level = 1;
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
    if (safeXp >= LEVEL_THRESHOLDS[i]) {
      level = i + 1;
    }
  }

  const isMaxLevel = level >= MAX_LEVEL;
  if (isMaxLevel) {
    return {
      level: MAX_LEVEL,
      title: LEVEL_TITLES[MAX_LEVEL - 1],
      xpIntoLevel: safeXp - LEVEL_THRESHOLDS[MAX_LEVEL - 1],
      xpForNextLevel: LEVEL_THRESHOLDS[MAX_LEVEL - 1],
      progress: 1,
      isMaxLevel: true,
    };
  }

  const floor = LEVEL_THRESHOLDS[level - 1];
  const next = LEVEL_THRESHOLDS[level];
  const span = next - floor;
  const into = safeXp - floor;

  return {
    level,
    title: LEVEL_TITLES[level - 1],
    xpIntoLevel: into,
    xpForNextLevel: span,
    progress: Math.max(0, Math.min(1, into / span)),
    isMaxLevel: false,
  };
}

export interface QuizScoreResult {
  correctCount: number;
  total: number;
  ratio: number;
  passed: boolean;
  stars: 0 | 1 | 2 | 3;
  xpEarned: number;
  coinsEarned: number;
}

export function evaluateQuiz(
  answers: number[],
  correctIndices: number[],
  baseXp: number,
  baseCoins: number,
): QuizScoreResult {
  const total = Math.max(1, correctIndices.length);
  let correctCount = 0;
  for (let i = 0; i < correctIndices.length; i++) {
    if (answers[i] === correctIndices[i]) correctCount++;
  }
  const ratio = correctCount / total;
  const passed = ratio >= 0.6;
  const stars: 0 | 1 | 2 | 3 =
    correctCount === total ? 3 : ratio >= 0.66 ? 2 : passed ? 1 : 0;
  const xpEarned = Math.round(baseXp * (0.35 + ratio * 0.65));
  const coinsEarned = Math.round(baseCoins * (0.3 + ratio * 0.7));

  return { correctCount, total, ratio, passed, stars, xpEarned, coinsEarned };
}

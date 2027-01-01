export type SpeechGender = 'female' | 'male' | 'neutral';

export interface SpeakOptions {
  text: string;
  lang?: 'en-US' | 'id-ID';
  slow?: boolean;
  gender?: SpeechGender;
  npcId?: string;
  volume?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

export interface SpeechResult {
  ok: boolean;
  usedVoiceName?: string;
  notice?: string;
}

export interface VoiceLike {
  name: string;
  lang: string;
  default?: boolean;
}

// Male mentor IDs strictly require non-female voice filtering
export const MALE_NPC_IDS = new Set(['clara', 'arif', 'kael']); // Ethan, Alden, Alex

const FEMALE_KEYWORDS = [
  'samantha',
  'victoria',
  'karen',
  'moira',
  'tessa',
  'fiona',
  'susan',
  'zira',
  'hazel',
  'heera',
  'sara',
  'sarah',
  'aria',
  'jenny',
  'michelle',
  'emily',
  'emma',
  'linda',
  'elizabeth',
  'catherine',
  'salli',
  'joanna',
  'kimberly',
  'ivy',
  'kendra',
  'raveena',
  'female',
  'woman',
  'girl',
  'siti',
  'gadis',
  'damayanti',
  'google us english', // Chrome default Google US English is female
  'google uk english female',
];

const MALE_KEYWORDS = [
  'daniel',
  'alex',
  'fred',
  'tom',
  'oliver',
  'arthur',
  'david',
  'mark',
  'george',
  'richard',
  'james',
  'ryan',
  'christopher',
  'guy',
  'eric',
  'andrew',
  'brian',
  'matthew',
  'justin',
  'joey',
  'russell',
  'male',
  'man',
  'boy',
  'ardi',
  'google uk english male',
];

function lowerIncludesAny(text: string, words: string[]): boolean {
  const lower = text.toLowerCase();
  return words.some((w) => lower.includes(w));
}

export function isLikelyFemaleVoice(name: string): boolean {
  const lower = name.toLowerCase();
  if (lower.includes('male') && !lower.includes('female')) return false;
  return lowerIncludesAny(lower, FEMALE_KEYWORDS);
}

export function isLikelyMaleVoice(name: string): boolean {
  const lower = name.toLowerCase();
  if (lower.includes('female')) return false;
  return lowerIncludesAny(lower, MALE_KEYWORDS);
}

/**
 * Pure deterministic voice picker (unit-testable).
 * Enforces strict non-female voice filtering when gender === 'male'.
 */
export function selectSpeechVoice<T extends VoiceLike>(
  voices: T[],
  lang: 'en-US' | 'id-ID',
  gender: SpeechGender = 'neutral',
): { voice: T | null; notice?: string } {
  if (!voices.length) {
    return {
      voice: null,
      notice:
        lang === 'id-ID'
          ? 'No Indonesian (id-ID) voice is installed on this browser.'
          : 'No English (en-US) voice is installed on this browser.',
    };
  }

  const targetPrefix = lang.slice(0, 2).toLowerCase();
  const exactLang = voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === lang.toLowerCase());
  const prefixLang = voices.filter((v) => v.lang.toLowerCase().startsWith(targetPrefix));
  const pool = exactLang.length > 0 ? exactLang : prefixLang;

  if (pool.length === 0) {
    return {
      voice: null,
      notice:
        lang === 'id-ID'
          ? 'Indonesian voice (id-ID) unavailable on this device — showing text translation.'
          : 'English voice (en-US) unavailable on this device.',
    };
  }

  if (gender === 'male') {
    const nonFemale = pool.filter((v) => !isLikelyFemaleVoice(v.name));
    const explicitlyMale = nonFemale.filter((v) => isLikelyMaleVoice(v.name));
    if (explicitlyMale.length > 0) {
      return { voice: explicitlyMale[0] };
    }
    if (nonFemale.length > 0) {
      return { voice: nonFemale[0] };
    }
    // Strict non-female policy: do not pick a known female voice for male NPCs
    return {
      voice: null,
      notice: 'No male/neutral voice available on this device for this mentor — read along below.',
    };
  }

  if (gender === 'female') {
    const preferredFemale = pool.filter((v) => isLikelyFemaleVoice(v.name));
    if (preferredFemale.length > 0) return { voice: preferredFemale[0] };
  }

  const def = pool.find((v) => v.default);
  return { voice: def ?? pool[0] };
}

class SpeechEngine {
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private listenersReady = false;
  private lastOptions: SpeakOptions | null = null;
  private statusListeners = new Set<(notice: string | null) => void>();

  private ensureVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const load = () => {
      try {
        this.cachedVoices = window.speechSynthesis.getVoices() || [];
      } catch {
        this.cachedVoices = [];
      }
    };
    if (!this.listenersReady) {
      this.listenersReady = true;
      window.speechSynthesis.addEventListener?.('voiceschanged', load);
    }
    if (this.cachedVoices.length === 0) load();
    return this.cachedVoices;
  }

  subscribeNotice(fn: (notice: string | null) => void): () => void {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  private emitNotice(notice: string | null): void {
    this.statusListeners.forEach((fn) => fn(notice));
  }

  getGenderForNpc(npcId?: string): SpeechGender {
    if (!npcId) return 'neutral';
    return MALE_NPC_IDS.has(npcId) ? 'male' : 'female';
  }

  getLastOptions(): SpeakOptions | null {
    return this.lastOptions;
  }

  speak(opts: SpeakOptions): SpeechResult {
    this.lastOptions = opts;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      const notice = 'Speech playback is not supported in this browser.';
      this.emitNotice(notice);
      return { ok: false, notice };
    }

    const lang = opts.lang ?? 'en-US';
    const gender = opts.gender ?? this.getGenderForNpc(opts.npcId);
    const voices = this.ensureVoices();
    const { voice, notice } = selectSpeechVoice(voices, lang, gender);

    if (gender === 'male' && !voice) {
      this.emitNotice(notice ?? 'No male voice available on this browser.');
      return { ok: false, notice };
    }

    if (notice && lang === 'id-ID' && !voice) {
      this.emitNotice(notice);
      return { ok: false, notice };
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(opts.text);
      utter.lang = lang;
      utter.rate = opts.slow ? 0.72 : lang === 'id-ID' ? 0.94 : 0.96;
      utter.pitch = gender === 'male' ? 0.92 : gender === 'female' ? 1.05 : 1.0;
      if (typeof opts.volume === 'number' && Number.isFinite(opts.volume)) {
        utter.volume = Math.max(0, Math.min(1, opts.volume));
      }
      if (opts.onStart) utter.onstart = () => opts.onStart?.();
      if (opts.onEnd) {
        let ended = false;
        const finish = () => {
          if (ended) return;
          ended = true;
          opts.onEnd?.();
        };
        utter.onend = finish;
        utter.onerror = finish;
      }
      if (voice) {
        utter.voice = voice;
        this.emitNotice(null);
      } else if (notice) {
        this.emitNotice(notice);
      }
      window.speechSynthesis.speak(utter);
      return { ok: true, usedVoiceName: voice?.name, notice };
    } catch {
      const err = 'Could not play speech right now. Please try again.';
      this.emitNotice(err);
      return { ok: false, notice: err };
    }
  }

  replayLast(): SpeechResult {
    if (!this.lastOptions) {
      return { ok: false, notice: 'Tap any audio button first to hear a phrase.' };
    }
    return this.speak(this.lastOptions);
  }

  stop(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export const speechEngine = new SpeechEngine();

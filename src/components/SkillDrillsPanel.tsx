import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Mic, MicOff, RotateCcw, CheckCircle2, Star, Keyboard } from 'lucide-react';
import {
  GRAMMAR_CHOICE_DRILLS,
  LISTENING_DRILLS,
  READING_DRILLS,
  REGIONAL_CHALLENGES_9,
  SENTENCE_BUILDER_DRILLS,
  SPEAKING_DRILLS,
  scoreSpokenMatch,
} from '../data/questsChallengesData';
import { speakEnglish, replayLastSpeech } from '../data/learningData';
import { speechEngine } from '../audio/speechEngine';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../store/gameStore';

export type DrillSkillTab =
  | 'sentence_builder'
  | 'grammar_choice'
  | 'listening'
  | 'reading'
  | 'speaking';

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecCtor = new () => BrowserSpeechRecognition;

function getSpeechRecCtor(): SpeechRecCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, SpeechRecCtor | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface SkillDrillsPanelProps {
  challengeId?: string | null;
  onChallengeDone?: () => void;
}

export function SkillDrillsPanel({ challengeId, onChallengeDone }: SkillDrillsPanelProps) {
  const completeChallenge = useGameStore((s) => s.completeChallenge);
  const completeDailyPractice = useGameStore((s) => s.completeDailyPractice);

  const activeChallenge = useMemo(
    () => (challengeId ? REGIONAL_CHALLENGES_9.find((c) => c.id === challengeId) ?? null : null),
    [challengeId],
  );

  const initialTab: DrillSkillTab =
    activeChallenge && activeChallenge.skill !== 'match'
      ? activeChallenge.skill
      : 'sentence_builder';

  const [skill, setSkill] = useState<DrillSkillTab>(initialTab);
  const [idx, setIdx] = useState(0);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  // Sentence Builder state
  const [pickedTiles, setPickedTiles] = useState<number[]>([]);
  const [sbResult, setSbResult] = useState<'ok' | 'bad' | null>(null);

  // Multiple-choice state (Grammar, Listening, Reading)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [showIdPassage, setShowIdPassage] = useState(false);

  // Speaking state (auto-fallback to typed answer immediately when SpeechRecognition unavailable)
  const hasSpeechRec = typeof window !== 'undefined' && getSpeechRecCtor() !== null;
  const [speechAvailable, setSpeechAvailable] = useState<boolean>(hasSpeechRec);
  const [listening, setListening] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [speakFeedback, setSpeakFeedback] = useState<{ matched: boolean; score: number; text: string } | null>(null);
  const recRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    const unsub = speechEngine.subscribeNotice(setTtsNotice);
    return () => {
      unsub();
      recRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (activeChallenge && activeChallenge.skill !== 'match') {
      setSkill(activeChallenge.skill);
      setIdx(0);
      resetItemState();
    }
  }, [activeChallenge]);

  const resetItemState = () => {
    setPickedTiles([]);
    setSbResult(null);
    setSelectedOpt(null);
    setShowIdPassage(false);
    setTypedAnswer('');
    setSpeakFeedback(null);
    setListening(false);
    recRef.current?.stop();
  };

  const awardCompletion = (correct: boolean) => {
    const stars = correct ? 3 : 2;
    if (activeChallenge) {
      completeChallenge(activeChallenge.id, stars, activeChallenge.xpReward, activeChallenge.coinReward);
    }
    completeDailyPractice();
  };

  const switchSkill = (next: DrillSkillTab) => {
    setSkill(next);
    setIdx(0);
    resetItemState();
  };

  const sbItems = useMemo(() => {
    if (!activeChallenge) return SENTENCE_BUILDER_DRILLS;
    const matched = SENTENCE_BUILDER_DRILLS.filter((d) => d.region === activeChallenge.region);
    return matched.length > 0 ? matched : SENTENCE_BUILDER_DRILLS;
  }, [activeChallenge]);

  const grItems = useMemo(() => {
    if (!activeChallenge) return GRAMMAR_CHOICE_DRILLS;
    const matched = GRAMMAR_CHOICE_DRILLS.filter((d) => d.region === activeChallenge.region);
    return matched.length > 0 ? matched : GRAMMAR_CHOICE_DRILLS;
  }, [activeChallenge]);

  const lsItems = useMemo(() => {
    if (!activeChallenge) return LISTENING_DRILLS;
    const matched = LISTENING_DRILLS.filter((d) => d.region === activeChallenge.region);
    return matched.length > 0 ? matched : LISTENING_DRILLS;
  }, [activeChallenge]);

  const rdItems = useMemo(() => {
    if (!activeChallenge) return READING_DRILLS;
    const matched = READING_DRILLS.filter((d) => d.region === activeChallenge.region);
    return matched.length > 0 ? matched : READING_DRILLS;
  }, [activeChallenge]);

  const spItems = useMemo(() => {
    if (!activeChallenge) return SPEAKING_DRILLS;
    const matched = SPEAKING_DRILLS.filter((d) => d.region === activeChallenge.region);
    return matched.length > 0 ? matched : SPEAKING_DRILLS;
  }, [activeChallenge]);

  const startVoiceCapture = (targetPhrase: string) => {
    const Ctor = getSpeechRecCtor();
    if (!Ctor) {
      setSpeechAvailable(false);
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recRef.current = rec;
      setListening(true);
      rec.onresult = (ev) => {
        const transcript = ev.results[0]?.[0]?.transcript ?? '';
        setTypedAnswer(transcript);
        const res = scoreSpokenMatch(transcript, targetPhrase);
        setSpeakFeedback({ ...res, text: transcript });
        if (res.matched) {
          soundEngine.playCorrect();
          awardCompletion(true);
        } else {
          soundEngine.playWrong();
        }
        setListening(false);
      };
      rec.onerror = () => {
        setListening(false);
        setSpeechAvailable(false);
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setSpeechAvailable(false);
    }
  };

  return (
    <div className="space-y-4">
      {activeChallenge && (
        <div className="px-3.5 py-2.5 rounded-lg bg-[#eef5fc] border border-[#9ec5ef] flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[#1c4b82] flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 fill-[#e8a825] text-[#b45309]" />
              Regional Challenge: {activeChallenge.title}
            </div>
            <div className="text-[11px] text-[#465a73]">{activeChallenge.promptId}</div>
          </div>
          {onChallengeDone && (
            <button
              type="button"
              onClick={onChallengeDone}
              className="px-2.5 py-1 rounded text-xs font-semibold text-[#1c4b82] hover:bg-white/70 cursor-pointer shrink-0"
            >
              All Quests
            </button>
          )}
        </div>
      )}

      {/* Skill selector pills */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['sentence_builder', 'Sentence Builder'],
            ['grammar_choice', 'Grammar'],
            ['listening', 'Listening'],
            ['reading', 'Reading'],
            ['speaking', 'Speaking'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => switchSkill(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
              skill === id
                ? 'bg-[#2563a8] text-white border-[#1c4b82]'
                : 'bg-white text-[#4b3e2a] border-[rgba(112,92,62,0.22)] hover:bg-[#f4eddc]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {ttsNotice && (
        <div className="px-3 py-1.5 rounded-lg bg-[#fff8e1] border border-[#e8a825]/45 text-[11px] text-[#6b4e11]">
          {ttsNotice}
        </div>
      )}

      {/* 1. SENTENCE BUILDER */}
      {skill === 'sentence_builder' && (() => {
        const item = sbItems[idx % sbItems.length];
        const built = pickedTiles.map((ti) => item.tiles[ti]).join(' ');
        const check = () => {
          const ok = scoreSpokenMatch(built, item.answer).score === 1;
          setSbResult(ok ? 'ok' : 'bad');
          if (ok) {
            soundEngine.playCorrect();
            awardCompletion(true);
          } else {
            soundEngine.playWrong();
          }
        };
        return (
          <div className="rounded-xl p-4 bg-white border border-[rgba(112,92,62,0.22)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#6e5a3c] tabular-nums">
                Sentence {(idx % sbItems.length) + 1}/{sbItems.length}
              </span>
              <button
                type="button"
                onClick={() => speakEnglish(item.answer)}
                className="px-2.5 py-1 rounded bg-[#eef4fb] text-[#1c4b82] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Hear Model
              </button>
            </div>
            <p className="font-display font-bold text-base text-[#1f2933]">{item.promptId}</p>

            {/* Built sentence tray */}
            <div className="min-h-[54px] p-2.5 rounded-lg bg-[#f6f0e2] border-2 border-dashed border-[#c8b896] flex flex-wrap gap-1.5">
              {pickedTiles.length === 0 ? (
                <span className="text-xs text-[#7d705c] self-center">
                  Tap word tiles below in the correct order...
                </span>
              ) : (
                pickedTiles.map((ti, pos) => (
                  <button
                    key={`${ti}-${pos}`}
                    type="button"
                    onClick={() => {
                      setPickedTiles((prev) => prev.filter((_, p) => p !== pos));
                      setSbResult(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#2563a8] text-white text-sm font-semibold cursor-pointer"
                  >
                    {item.tiles[ti]}
                  </button>
                ))
              )}
            </div>

            {/* Available word tiles */}
            <div className="flex flex-wrap gap-2">
              {item.tiles.map((word, ti) => {
                const used = pickedTiles.includes(ti);
                return (
                  <button
                    key={`${word}-${ti}`}
                    type="button"
                    disabled={used}
                    onClick={() => {
                      setPickedTiles((prev) => [...prev, ti]);
                      setSbResult(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-sm font-semibold cursor-pointer ${
                      used
                        ? 'opacity-35 bg-[#ece3ce] border-transparent cursor-default'
                        : 'bg-white border-[rgba(112,92,62,0.3)] text-[#1f2933] hover:border-[#2563a8]'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={check}
                  disabled={pickedTiles.length === 0}
                  className="px-4 py-2 rounded-lg bg-[#e8a825] text-[#1a222b] text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  Check Sentence
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPickedTiles([]);
                    setSbResult(null);
                  }}
                  className="px-3 py-2 rounded-lg bg-[#ece3ce] text-[#3a3123] text-xs font-bold cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIdx((n) => n + 1);
                  resetItemState();
                }}
                className="px-3 py-2 rounded-lg bg-[#2563a8] text-white text-xs font-bold cursor-pointer"
              >
                Next →
              </button>
            </div>

            {sbResult && (
              <div
                className={`p-3 rounded-lg text-xs font-medium border ${
                  sbResult === 'ok'
                    ? 'bg-[#e6f5ec] border-[#2d7a4f] text-[#174d2f]'
                    : 'bg-[#fce8e6] border-[#c74d3d] text-[#7a2318]'
                }`}
              >
                <strong>{sbResult === 'ok' ? 'Benar sekali! ' : 'Belum tepat. '}</strong>
                {sbResult === 'ok'
                  ? item.explanationId
                  : `Urutan yang tepat: "${item.answer}". ${item.explanationId}`}
              </div>
            )}
          </div>
        );
      })()}

      {/* 2. GRAMMAR CHOICE */}
      {skill === 'grammar_choice' && (() => {
        const item = grItems[idx % grItems.length];
        return (
          <div className="rounded-xl p-4 bg-white border border-[rgba(112,92,62,0.22)] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#6e5a3c] tabular-nums">
              <span>Grammar {(idx % grItems.length) + 1}/{grItems.length}</span>
              <button
                type="button"
                onClick={() => speakEnglish(item.promptEn.replace('___', item.options[item.correctIndex]))}
                className="px-2.5 py-1 rounded bg-[#eef4fb] text-[#1c4b82] flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Hear
              </button>
            </div>
            <p className="font-display font-bold text-base text-[#1f2933]">{item.promptEn}</p>
            <p className="text-xs text-[#5d5445]">{item.promptId}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {item.options.map((opt, oi) => {
                const chosen = selectedOpt === oi;
                const ok = oi === item.correctIndex;
                let cls = 'bg-[#fcf8ee] border-[rgba(112,92,62,0.25)] text-[#1f2933] hover:border-[#2563a8]';
                if (selectedOpt !== null) {
                  if (ok) cls = 'bg-[#e6f5ec] border-[#2d7a4f] text-[#174d2f]';
                  else if (chosen) cls = 'bg-[#fce8e6] border-[#c74d3d] text-[#7a2318]';
                  else cls = 'bg-white/60 border-[rgba(112,92,62,0.12)] text-[#6b7280]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      if (selectedOpt !== null) return;
                      setSelectedOpt(oi);
                      if (oi === item.correctIndex) {
                        soundEngine.playCorrect();
                        awardCompletion(true);
                      } else {
                        soundEngine.playWrong();
                      }
                    }}
                    className={`p-3 rounded-lg border-2 text-left text-sm font-semibold cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {selectedOpt !== null && (
              <div className="p-3 rounded-lg bg-[#eef5fc] border border-[#b9d4ee] flex items-center justify-between gap-2">
                <span className="text-xs text-[#1e3a5f]">
                  <strong>{selectedOpt === item.correctIndex ? 'Benar! ' : 'Kurang tepat. '}</strong>
                  {item.explanationId}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIdx((n) => n + 1);
                    resetItemState();
                  }}
                  className="px-3 py-1.5 rounded bg-[#2563a8] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {/* 3. LISTENING */}
      {skill === 'listening' && (() => {
        const item = lsItems[idx % lsItems.length];
        return (
          <div className="rounded-xl p-4 bg-white border border-[rgba(112,92,62,0.22)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#6e5a3c] tabular-nums">
                Listening {(idx % lsItems.length) + 1}/{lsItems.length}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => speakEnglish(item.spokenEn)}
                  className="px-3 py-1.5 rounded-lg bg-[#2563a8] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Play Audio
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglish(item.spokenEn, { slow: true })}
                  className="px-2.5 py-1.5 rounded-lg bg-[#eef4fb] text-[#1c4b82] text-xs font-bold border border-[#b9d4ee] cursor-pointer"
                >
                  Slow 0.72×
                </button>
                <button
                  type="button"
                  onClick={() => replayLastSpeech()}
                  className="px-2.5 py-1.5 rounded-lg bg-[#f3ebd8] text-[#4b3e2a] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Replay
                </button>
              </div>
            </div>
            <p className="font-display font-bold text-base text-[#1f2933]">{item.questionId}</p>
            <div className="space-y-2">
              {item.options.map((opt, oi) => {
                const chosen = selectedOpt === oi;
                const ok = oi === item.correctIndex;
                let cls = 'bg-[#fcf8ee] border-[rgba(112,92,62,0.25)] text-[#1f2933] hover:border-[#2563a8]';
                if (selectedOpt !== null) {
                  if (ok) cls = 'bg-[#e6f5ec] border-[#2d7a4f] text-[#174d2f]';
                  else if (chosen) cls = 'bg-[#fce8e6] border-[#c74d3d] text-[#7a2318]';
                  else cls = 'bg-white/60 border-[rgba(112,92,62,0.12)] text-[#6b7280]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      if (selectedOpt !== null) return;
                      setSelectedOpt(oi);
                      if (oi === item.correctIndex) {
                        soundEngine.playCorrect();
                        awardCompletion(true);
                      } else {
                        soundEngine.playWrong();
                      }
                    }}
                    className={`w-full p-3 rounded-lg border-2 text-left text-sm font-medium cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {selectedOpt !== null && (
              <div className="p-3 rounded-lg bg-[#eef5fc] border border-[#b9d4ee] space-y-2">
                <div className="text-xs text-[#1e3a5f]">
                  <strong>Transkrip:</strong> “{item.spokenEn}” — {item.explanationId}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setIdx((n) => n + 1);
                      resetItemState();
                    }}
                    className="px-3 py-1.5 rounded bg-[#2563a8] text-white text-xs font-bold cursor-pointer"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 4. READING */}
      {skill === 'reading' && (() => {
        const item = rdItems[idx % rdItems.length];
        return (
          <div className="rounded-xl p-4 bg-white border border-[rgba(112,92,62,0.22)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-sm text-[#1f2933]">
                {item.title} ({(idx % rdItems.length) + 1}/{rdItems.length})
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => speakEnglish(item.passageEn)}
                  className="px-2.5 py-1 rounded bg-[#eef4fb] text-[#1c4b82] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Read Aloud
                </button>
                <button
                  type="button"
                  onClick={() => setShowIdPassage((v) => !v)}
                  className="px-2.5 py-1 rounded bg-[#f3ebd8] text-[#4b3e2a] text-xs font-bold cursor-pointer"
                >
                  {showIdPassage ? 'Hide ID' : 'Show ID'}
                </button>
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#fcf8ee] border border-[rgba(112,92,62,0.18)] text-sm text-[#1f2933] leading-relaxed">
              {item.passageEn}
              {showIdPassage && (
                <p className="mt-2 pt-2 border-t border-[rgba(112,92,62,0.16)] text-xs text-[#5d5445] italic">
                  {item.passageId}
                </p>
              )}
            </div>
            <div>
              <p className="font-bold text-sm text-[#1f2933]">{item.questionEn}</p>
              <p className="text-xs text-[#5d5445]">{item.questionId}</p>
            </div>
            <div className="space-y-2">
              {item.options.map((opt, oi) => {
                const chosen = selectedOpt === oi;
                const ok = oi === item.correctIndex;
                let cls = 'bg-[#fcf8ee] border-[rgba(112,92,62,0.25)] text-[#1f2933] hover:border-[#2563a8]';
                if (selectedOpt !== null) {
                  if (ok) cls = 'bg-[#e6f5ec] border-[#2d7a4f] text-[#174d2f]';
                  else if (chosen) cls = 'bg-[#fce8e6] border-[#c74d3d] text-[#7a2318]';
                  else cls = 'bg-white/60 border-[rgba(112,92,62,0.12)] text-[#6b7280]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      if (selectedOpt !== null) return;
                      setSelectedOpt(oi);
                      if (oi === item.correctIndex) {
                        soundEngine.playCorrect();
                        awardCompletion(true);
                      } else {
                        soundEngine.playWrong();
                      }
                    }}
                    className={`w-full p-2.5 rounded-lg border-2 text-left text-sm font-medium cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {selectedOpt !== null && (
              <div className="p-3 rounded-lg bg-[#eef5fc] border border-[#b9d4ee] flex items-center justify-between gap-2">
                <span className="text-xs text-[#1e3a5f]">{item.explanationId}</span>
                <button
                  type="button"
                  onClick={() => {
                    setIdx((n) => n + 1);
                    resetItemState();
                  }}
                  className="px-3 py-1.5 rounded bg-[#2563a8] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {/* 5. SPEAKING (with IMMEDIATE auto-fallback to typed English answer) */}
      {skill === 'speaking' && (() => {
        const item = spItems[idx % spItems.length];
        const handleCheckTyped = () => {
          const res = scoreSpokenMatch(typedAnswer, item.targetPhrase);
          setSpeakFeedback({ ...res, text: typedAnswer });
          if (res.matched) {
            soundEngine.playCorrect();
            awardCompletion(true);
          } else {
            soundEngine.playWrong();
          }
        };
        return (
          <div className="rounded-xl p-4 bg-white border border-[rgba(112,92,62,0.22)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#6e5a3c] tabular-nums">
                Speaking {(idx % spItems.length) + 1}/{spItems.length}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => speakEnglish(item.targetPhrase)}
                  className="px-3 py-1.5 rounded-lg bg-[#2563a8] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Model Audio
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglish(item.targetPhrase, { slow: true })}
                  className="px-2.5 py-1.5 rounded-lg bg-[#eef4fb] text-[#1c4b82] text-xs font-bold border border-[#b9d4ee] cursor-pointer"
                >
                  Slow 0.72×
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#f3ebd8] border border-[rgba(112,92,62,0.2)] space-y-1">
              <div className="font-display font-bold text-lg text-[#1f2933]">
                “{item.targetPhrase}”
              </div>
              <div className="text-xs text-[#64748b]">{item.phonetic}</div>
              <div className="text-xs font-semibold text-[#2d7a4f]">{item.meaningId}</div>
              <div className="text-[11px] text-[#6d6251]">{item.hintId}</div>
            </div>

            {!speechAvailable && (
              <div className="px-3 py-2 rounded-lg bg-[#fff8e1] border border-[#e8a825]/45 text-xs text-[#6b4e11] flex items-center gap-2">
                <Keyboard className="w-4 h-4 shrink-0" />
                <span>
                  Microphone speech recognition is unavailable on this browser — switched automatically to <strong>typed English answer</strong> below!
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              {speechAvailable && (
                <button
                  type="button"
                  onClick={() => {
                    if (listening) {
                      recRef.current?.stop();
                      setListening(false);
                    } else {
                      startVoiceCapture(item.targetPhrase);
                    }
                  }}
                  className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer ${
                    listening
                      ? 'bg-[#c74d3d] text-white'
                      : 'bg-[#2d7a4f] text-white hover:bg-[#23613e]'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {listening ? 'Listening...' : 'Speak Now'}
                </button>
              )}
              <input
                type="text"
                value={typedAnswer}
                onChange={(e) => {
                  setTypedAnswer(e.target.value);
                  setSpeakFeedback(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && typedAnswer.trim()) handleCheckTyped();
                }}
                placeholder="Type the English phrase here..."
                aria-label="Typed English speaking answer"
                className="flex-1 px-3 py-2 rounded-lg bg-[#fcf8ee] border border-[rgba(112,92,62,0.3)] text-sm text-[#1f2933] focus:outline-none focus:border-[#2563a8]"
              />
              <button
                type="button"
                onClick={handleCheckTyped}
                disabled={!typedAnswer.trim()}
                className="px-4 py-2 rounded-lg bg-[#e8a825] text-[#1a222b] text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Check
              </button>
            </div>

            {speakFeedback && (
              <div
                className={`p-3 rounded-lg border flex items-center justify-between gap-2 text-xs ${
                  speakFeedback.matched
                    ? 'bg-[#e6f5ec] border-[#2d7a4f] text-[#174d2f]'
                    : 'bg-[#fce8e6] border-[#c74d3d] text-[#7a2318]'
                }`}
              >
                <span className="flex items-center gap-1.5 font-medium">
                  {speakFeedback.matched && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                  {speakFeedback.matched
                    ? `Hebat! Match score ${Math.round(speakFeedback.score * 100)}%.`
                    : `Match score ${Math.round(speakFeedback.score * 100)}% — try matching "${item.targetPhrase}".`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIdx((n) => n + 1);
                    resetItemState();
                  }}
                  className="px-3 py-1 rounded bg-[#2563a8] text-white font-bold shrink-0 cursor-pointer"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

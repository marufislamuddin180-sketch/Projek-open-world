import { useMemo, useState } from 'react';
import { Volume2, RotateCcw, CheckCircle2, Star, Shuffle, Sparkles } from 'lucide-react';
import { VOCABULARY_60, STARTER_DECK_IDS, type VocabItem } from '../data/vocabData';
import { speakEnglish, speakIndonesian, replayLastSpeech } from '../data/learningData';
import { REGIONS } from '../engine/terrain';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';

export type MatchMode = 'en_to_id' | 'id_to_en' | 'context_match';

interface VocabPracticePanelProps {
  mode: 'flashcards' | 'match';
  challengeId?: string | null;
  onChallengeDone?: () => void;
}

export function VocabPracticePanel({ mode, challengeId, onChallengeDone }: VocabPracticePanelProps) {
  const learnedVocab = useGameStore((s) => s.learnedVocab);
  const masteredVocab = useGameStore((s) => s.masteredVocab);
  const toggleVocabMastered = useGameStore((s) => s.toggleVocabMastered);
  const markVocabLearned = useGameStore((s) => s.markVocabLearned);
  const completeDailyPractice = useGameStore((s) => s.completeDailyPractice);
  const completeChallenge = useGameStore((s) => s.completeChallenge);

  // Automatic 4-word Starter Deck fallback when fewer than 4 words discovered
  const usingStarterFallback = learnedVocab.length < 4;
  const activeDeck = useMemo<VocabItem[]>(() => {
    if (challengeId === 'ch-village-match') {
      return VOCABULARY_60.filter((v) => v.region === 'village').slice(0, 6);
    }
    if (usingStarterFallback) {
      return VOCABULARY_60.filter((v) => STARTER_DECK_IDS.includes(v.id));
    }
    return VOCABULARY_60.filter((v) => learnedVocab.includes(v.id));
  }, [learnedVocab, usingStarterFallback, challengeId]);

  // ── Flashcard state ──
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [reviewedSet, setReviewedSet] = useState<Set<string>>(() => new Set());
  const [deckRewarded, setDeckRewarded] = useState(false);

  const orderedDeck = useMemo(() => {
    const arr = [...activeDeck];
    if (shuffleSeed === 0) return arr;
    let s = shuffleSeed * 9973;
    for (let i = arr.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const j = s % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [activeDeck, shuffleSeed]);

  // ── Match Quiz state ──
  const [matchMode, setMatchMode] = useState<MatchMode>('en_to_id');
  const [roundIdx, setRoundIdx] = useState(0);
  const [roundSeed, setRoundSeed] = useState(1);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [matchFinished, setMatchFinished] = useState(false);

  const roundQuestions = useMemo(() => {
    const pool = activeDeck.length >= 4 ? activeDeck : VOCABULARY_60.slice(0, 8);
    const total = Math.min(4, pool.length);
    const start = (roundSeed * 3) % pool.length;
    const picked: VocabItem[] = [];
    for (let i = 0; i < total; i++) {
      picked.push(pool[(start + i) % pool.length]);
    }
    return picked.map((target, qi) => {
      const distractors = VOCABULARY_60.filter((v) => v.id !== target.id)
        .filter((_, idx) => (idx + qi + roundSeed) % 5 === 0)
        .slice(0, 3);
      const opts = [target, ...distractors];
      // Deterministic shuffle per question
      const rot = (qi + roundSeed) % opts.length;
      const rotated = [...opts.slice(rot), ...opts.slice(0, rot)];
      return { target, options: rotated };
    });
  }, [activeDeck, roundSeed]);

  if (mode === 'flashcards') {
    const safeIdx = orderedDeck.length ? cardIdx % orderedDeck.length : 0;
    const card = orderedDeck[safeIdx];
    if (!card) return null;
    const isMastered = masteredVocab.includes(card.id);

    const handleFlip = () => {
      setFlipped((f) => !f);
      const nextSet = new Set(reviewedSet);
      nextSet.add(card.id);
      setReviewedSet(nextSet);
      if (!learnedVocab.includes(card.id)) {
        markVocabLearned(card.id);
      }
      if (!deckRewarded && nextSet.size >= Math.min(4, orderedDeck.length)) {
        setDeckRewarded(true);
        completeDailyPractice();
      }
    };

    const handleMove = (delta: number) => {
      setFlipped(false);
      setCardIdx((prev) => (prev + delta + orderedDeck.length) % orderedDeck.length);
    };

    return (
      <div className="space-y-4">
        {usingStarterFallback && (
          <div className="px-3.5 py-2 rounded-lg bg-[#fff8e1] border border-[#e8a825]/45 text-xs text-[#694a0e] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#d99b1e] shrink-0" />
            <span>
              Using the <strong>4-word Starter Deck</strong> so you can practice right away! Discover more words in the world to grow your deck.
            </span>
          </div>
        )}

        <div className="flex items-center justify-between text-xs font-semibold text-[#5e5240] tabular-nums">
          <span>
            Card {safeIdx + 1} / {orderedDeck.length} · Reviewed {reviewedSet.size}
          </span>
          <button
            type="button"
            onClick={() => {
              setShuffleSeed((s) => s + 1);
              setCardIdx(0);
              setFlipped(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#ece3ce] text-[#3f3526] hover:bg-[#e1d4b7] cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" /> Shuffle
          </button>
        </div>

        {/* Interactive Flip Card */}
        <button
          type="button"
          onClick={handleFlip}
          className="w-full min-h-[210px] rounded-xl p-6 bg-white border-2 border-[#c8b896] hover:border-[#2563a8] shadow-sm transition-colors text-center flex flex-col items-center justify-center gap-2 cursor-pointer"
          aria-label="Flip flashcard"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#6e5a3c]">
            {flipped ? 'Indonesian Meaning · Bahasa Indonesia' : `${REGIONS[card.region].name} · ${card.partOfSpeech}`}
          </span>
          {!flipped ? (
            <>
              <div className="font-display font-bold text-3xl text-[#1f2933]">{card.en}</div>
              <div className="text-sm text-[#64748b]">{card.phonetic}</div>
              <p className="mt-2 text-xs text-[#6e5a3c]">Tap card to flip &amp; reveal translation</p>
            </>
          ) : (
            <>
              <div className="font-display font-bold text-3xl text-[#2d7a4f]">{card.idn}</div>
              <div className="text-sm font-semibold text-[#1f2933] mt-1">“{card.example}”</div>
              <div className="text-xs text-[#5d5445] italic">{card.exampleId}</div>
            </>
          )}
        </button>

        {/* TTS & Mastery controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => speakEnglish(card.en, { npcId: card.npcId })}
              className="px-3 py-1.5 rounded-lg bg-[#2563a8] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#1d4f8a] cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" /> EN
            </button>
            <button
              type="button"
              onClick={() => speakEnglish(card.en, { slow: true, npcId: card.npcId })}
              className="px-2.5 py-1.5 rounded-lg bg-[#eef4fb] text-[#1c4b82] text-xs font-bold border border-[#b9d4ee] hover:bg-[#dbeafe] cursor-pointer"
            >
              Slow 0.72×
            </button>
            <button
              type="button"
              onClick={() => speakIndonesian(card.idn)}
              className="px-2.5 py-1.5 rounded-lg bg-[#e6f4ec] text-[#21633f] text-xs font-bold border border-[#b5dfc7] hover:bg-[#d1ecdd] cursor-pointer"
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => replayLastSpeech()}
              aria-label="Replay audio"
              className="px-2.5 py-1.5 rounded-lg bg-[#f3ebd8] text-[#4b3e2a] text-xs font-bold flex items-center gap-1 hover:bg-[#e8dab9] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Replay
            </button>
          </div>

          <button
            type="button"
            onClick={() => toggleVocabMastered(card.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
              isMastered
                ? 'bg-[#fef3c7] border-[#e8a825] text-[#92400e]'
                : 'bg-white border-[rgba(112,92,62,0.28)] text-[#4b3e2a] hover:bg-[#f6f0e2]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isMastered ? 'Mastered' : 'Mark Mastered'}
          </button>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => handleMove(-1)}
            className="px-4 py-2 rounded-lg bg-[#ece3ce] text-[#3a3123] text-xs font-bold hover:bg-[#dfd2b3] cursor-pointer"
          >
            ← Previous
          </button>
          <button
            type="button"
            onClick={() => handleMove(1)}
            className="px-4 py-2 rounded-lg bg-[#e8a825] text-[#1a222b] text-xs font-bold hover:bg-[#f2b83a] cursor-pointer"
          >
            Next Card →
          </button>
        </div>
      </div>
    );
  }

  // ── Match Quiz mode ──
  const currentQ = roundQuestions[roundIdx];
  const handleChoose = (optId: string) => {
    if (selectedOpt !== null || !currentQ) return;
    setSelectedOpt(optId);
    const ok = optId === currentQ.target.id;
    if (ok) {
      soundEngine.playCorrect();
      setCorrectCount((c) => c + 1);
    } else {
      soundEngine.playWrong();
    }
  };

  const handleNextRound = () => {
    if (roundIdx + 1 < roundQuestions.length) {
      setRoundIdx((i) => i + 1);
      setSelectedOpt(null);
    } else {
      setMatchFinished(true);
      const stars = correctCount === roundQuestions.length ? 3 : correctCount >= 2 ? 2 : 1;
      if (challengeId === 'ch-village-match') {
        completeChallenge(challengeId, stars, 30, 15);
      }
      completeDailyPractice();
    }
  };

  const restartMatch = (nextMode?: MatchMode) => {
    if (nextMode) setMatchMode(nextMode);
    setRoundIdx(0);
    setSelectedOpt(null);
    setCorrectCount(0);
    setMatchFinished(false);
    setRoundSeed((s) => s + 1);
  };

  return (
    <div className="space-y-4">
      {usingStarterFallback && challengeId !== 'ch-village-match' && (
        <div className="px-3.5 py-2 rounded-lg bg-[#fff8e1] border border-[#e8a825]/45 text-xs text-[#694a0e]">
          Practicing with the <strong>4-word Starter Deck</strong> — explore Harmony Village to unlock all 60 words!
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#ece3ce]">
          {(
            [
              ['en_to_id', 'EN → ID'],
              ['id_to_en', 'ID → EN'],
              ['context_match', 'Context'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => restartMatch(id)}
              className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                matchMode === id ? 'bg-white text-[#1f2933] shadow-sm' : 'text-[#5b5243]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-xs font-semibold text-[#5e5240] tabular-nums">
          Q{Math.min(roundIdx + 1, roundQuestions.length)}/{roundQuestions.length} · Score {correctCount}
        </span>
      </div>

      {matchFinished ? (
        <div className="py-8 rounded-xl bg-white border border-[rgba(112,92,62,0.22)] text-center space-y-3">
          <div className="flex justify-center gap-1">
            {[1, 2, 3].map((n) => {
              const stars = correctCount === roundQuestions.length ? 3 : correctCount >= 2 ? 2 : 1;
              return (
                <Star
                  key={n}
                  className={`w-7 h-7 ${n <= stars ? 'fill-[#e8a825] text-[#b45309]' : 'text-[#d4c7ac]'}`}
                />
              );
            })}
          </div>
          <h3 className="font-display font-bold text-xl text-[#1f2933]">
            Match Round Complete! ({correctCount}/{roundQuestions.length})
          </h3>
          <p className="text-xs text-[#5d5445]">
            Daily practice progress updated · Progres latihan harian tersimpan.
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => restartMatch()}
              className="px-4 py-2 rounded-lg bg-[#2563a8] text-white text-xs font-bold cursor-pointer"
            >
              Play Again
            </button>
            {onChallengeDone && (
              <button
                type="button"
                onClick={onChallengeDone}
                className="px-4 py-2 rounded-lg bg-[#e8a825] text-[#1a222b] text-xs font-bold cursor-pointer"
              >
                Back to Quests
              </button>
            )}
          </div>
        </div>
      ) : (
        currentQ && (
          <div className="space-y-3">
            <div className="rounded-xl p-4 bg-[#f3ebd8] border border-[rgba(112,92,62,0.22)] flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#6e5a3c] mb-1">
                  {matchMode === 'en_to_id'
                    ? 'Pick the Indonesian meaning'
                    : matchMode === 'id_to_en'
                      ? 'Pick the English word'
                      : 'Complete the context sentence'}
                </div>
                <div className="font-display font-bold text-lg text-[#1f2933]">
                  {matchMode === 'en_to_id'
                    ? currentQ.target.en
                    : matchMode === 'id_to_en'
                      ? currentQ.target.idn
                      : currentQ.target.example.replace(
                          new RegExp(currentQ.target.en, 'i'),
                          '_____',
                        )}
                </div>
                {matchMode === 'context_match' && (
                  <p className="text-xs text-[#5d5445] mt-1 italic">{currentQ.target.exampleId}</p>
                )}
              </div>
              {matchMode !== 'id_to_en' && (
                <button
                  type="button"
                  onClick={() => speakEnglish(currentQ.target.en, { npcId: currentQ.target.npcId })}
                  aria-label="Listen to phrase"
                  className="h-9 w-9 rounded-lg bg-[#2563a8] text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentQ.options.map((opt) => {
                const label = matchMode === 'en_to_id' ? opt.idn : opt.en;
                const chosen = selectedOpt === opt.id;
                const correct = opt.id === currentQ.target.id;
                let cls = 'bg-white border-[rgba(112,92,62,0.25)] text-[#1f2933] hover:border-[#2563a8]';
                if (selectedOpt !== null) {
                  if (correct) cls = 'bg-[#e6f5ec] border-[#2d7a4f] text-[#174d2f]';
                  else if (chosen) cls = 'bg-[#fce8e6] border-[#c74d3d] text-[#7a2318]';
                  else cls = 'bg-white/60 border-[rgba(112,92,62,0.14)] text-[#6b7280]';
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChoose(opt.id)}
                    className={`p-3 rounded-lg border-2 text-left text-sm font-semibold transition-colors cursor-pointer ${cls}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#eef5fc] border border-[#b9d4ee]">
                <span className="text-xs font-medium text-[#1e3a5f]">
                  <strong>{selectedOpt === currentQ.target.id ? 'Benar!' : 'Kurang tepat.'}</strong>{' '}
                  {currentQ.target.en} = {currentQ.target.idn}
                </span>
                <button
                  type="button"
                  onClick={handleNextRound}
                  className="px-4 py-1.5 rounded-lg bg-[#2563a8] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  {roundIdx + 1 < roundQuestions.length ? 'Next →' : 'Finish'}
                </button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}

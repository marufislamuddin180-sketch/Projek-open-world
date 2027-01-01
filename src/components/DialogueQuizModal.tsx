import { useEffect, useState } from 'react';
import { Volume2, X, CheckCircle2, Star, Award, RotateCcw, Compass } from 'lucide-react';
import {
  getBranchingDialogue,
  getNpcCurriculum,
  replayLastSpeech,
  speakEnglish,
  speakIndonesian,
} from '../data/learningData';
import { speechEngine } from '../audio/speechEngine';
import { evaluateQuiz } from '../engine/progression';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';

export function DialogueQuizModal() {
  const activeNpcId = useGameStore((s) => s.activeNpcId);
  const learnedVocab = useGameStore((s) => s.learnedVocab);
  const completedNpcs = useGameStore((s) => s.completedNpcs);
  const completedChallenges = useGameStore((s) => s.completedChallenges);
  const visitedRegions = useGameStore((s) => s.visitedRegions);
  const discoveredBeacons = useGameStore((s) => s.discoveredBeacons);
  const npcStars = useGameStore((s) => s.npcStars);
  const setActiveNpcId = useGameStore((s) => s.setActiveNpcId);
  const markVocabLearned = useGameStore((s) => s.markVocabLearned);
  const completeNpcQuiz = useGameStore((s) => s.completeNpcQuiz);
  const openLearningHub = useGameStore((s) => s.openLearningHub);
  const showToast = useGameStore((s) => s.showToast);

  const [tab, setTab] = useState<'lesson' | 'quiz'>('lesson');
  const [lineIdx, setLineIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [quizResult, setQuizResult] = useState<ReturnType<typeof evaluateQuiz> | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsub = speechEngine.subscribeNotice(setTtsNotice);
    return () => unsub();
  }, []);

  if (!activeNpcId) return null;
  const npc = getNpcCurriculum(activeNpcId);
  if (!npc) return null;

  const branch = getBranchingDialogue(npc, {
    completedNpcs,
    learnedVocabCount: learnedVocab.length,
    completedChallengesCount: completedChallenges.length,
    visitedRegionsCount: visitedRegions.length,
    discoveredBeaconsCount: discoveredBeacons.length,
  });

  const prevStars = npcStars[npc.id] ?? 0;
  const safeLineIdx = Math.min(lineIdx, Math.max(0, branch.lines.length - 1));
  const currentLine = branch.lines[safeLineIdx];
  const currentQ = npc.quiz[qIdx];

  const handleClose = () => {
    setActiveNpcId(null);
    setTab('lesson');
    setLineIdx(0);
    setQIdx(0);
    setAnswers([]);
    setSelectedOpt(null);
    setQuizResult(null);
    setTtsNotice(null);
  };

  const handleSelectOption = (optIdx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    const isCorrect = optIdx === currentQ.correctIndex;
    if (isCorrect) soundEngine.playCorrect();
    else soundEngine.playWrong();
  };

  const handleNextQuestion = () => {
    if (selectedOpt === null) return;
    const nextAnswers = [...answers, selectedOpt];
    if (qIdx + 1 < npc.quiz.length) {
      setAnswers(nextAnswers);
      setQIdx(qIdx + 1);
      setSelectedOpt(null);
    } else {
      const result = evaluateQuiz(
        nextAnswers,
        npc.quiz.map((q) => q.correctIndex),
        npc.xpReward,
        npc.coinReward,
      );
      setQuizResult(result);
      completeNpcQuiz(npc.id, result.stars, result.xpEarned, result.coinsEarned);
      showToast(
        `${npc.name}: +${result.xpEarned} XP`,
        `Earned ${result.coinsEarned} Gold (${result.correctCount}/${result.total} correct)`,
        'reward',
      );
    }
  };

  const handleRetake = () => {
    setQIdx(0);
    setAnswers([]);
    setSelectedOpt(null);
    setQuizResult(null);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2a201a]/48"
      role="dialog"
      aria-modal="true"
      aria-label={`Dialogue with ${npc.name}`}
    >
      <div className="hud-panel w-full max-w-2xl max-h-[90vh] rounded-xl overflow-hidden flex flex-col animate-ew-in">
        {/* Header */}
        <div
          className="shrink-0 px-5 py-4 flex items-center justify-between gap-4 border-b border-[rgba(42,32,26,0.18)]"
          style={{ backgroundColor: 'rgba(241, 232, 212, 0.96)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-lg flex items-center justify-center text-[#fff8ea] font-sketch font-bold text-lg border-2 border-[#2a201a]/55 shrink-0"
              style={{ backgroundColor: npc.accentHex }}
            >
              {npc.name.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-sketch font-bold text-lg text-[#2a201a] leading-tight truncate">
                  {npc.name}
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#2f6ea6]/12 text-[#235482] border border-[#2f6ea6]/20">
                  {branch.stageLabel}
                </span>
              </div>
              <p className="text-xs text-[#5c4938] truncate">
                {npc.title} · {npc.titleId} · Quest: {npc.questTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {prevStars > 0 && (
              <div className="hidden sm:flex items-center gap-0.5 text-[#c77d19]" aria-label={`${prevStars} stars earned`}>
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-4 h-4 ${n <= prevStars ? 'fill-[#e8a825] text-[#c77d19]' : 'text-[#c9bba0]'}`}
                  />
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close dialogue"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-[#3a424d] hover:bg-black/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="shrink-0 px-5 pt-3 flex items-center justify-between gap-2 border-b border-[rgba(112,92,62,0.16)] bg-[#f8f3e6]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('lesson')}
              className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                tab === 'lesson'
                  ? 'border-[#2563a8] text-[#1c4b82]'
                  : 'border-transparent text-[#665c4d] hover:text-[#1f2933]'
              }`}
            >
              Lesson &amp; Vocabulary
            </button>
            <button
              type="button"
              onClick={() => setTab('quiz')}
              className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                tab === 'quiz'
                  ? 'border-[#2563a8] text-[#1c4b82]'
                  : 'border-transparent text-[#665c4d] hover:text-[#1f2933]'
              }`}
            >
              Quest Quiz ({npc.quiz.length}Q)
            </button>
          </div>
          {branch.recommendedChallengeId && (
            <button
              type="button"
              onClick={() =>
                openLearningHub(
                  branch.recommendedChallengeId === 'ch-village-match' ? 'match' : 'drills',
                  branch.recommendedChallengeId,
                )
              }
              className="hidden sm:flex items-center gap-1.5 mb-2 px-3 py-1 rounded-lg bg-[#eef5fc] text-[#1c4b82] border border-[#b9d4ee] text-xs font-bold hover:bg-[#dbeafe] cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" /> Skill Challenge
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 bg-[#fcf8ee]">
          {ttsNotice && (
            <div className="px-3.5 py-2 rounded-lg bg-[#fff8e1] border border-[#e8a825]/45 text-xs text-[#6b4e11]">
              {ttsNotice}
            </div>
          )}

          {tab === 'lesson' && (
            <>
              {/* Context-aware Branching Dialogue Box */}
              <div className="rounded-lg p-4 bg-[#f3ebd8] border border-[rgba(112,92,62,0.2)] space-y-3">
                <div className="text-[11px] font-semibold text-[#6e5a3c] pb-2 border-b border-[rgba(112,92,62,0.14)]">
                  <div>{branch.greetingEn}</div>
                  <div className="italic text-[#756856]">{branch.greetingId}</div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-base font-semibold text-[#1f2933] leading-relaxed">
                    {currentLine.en}
                  </p>
                  <p className="text-sm text-[#585143] italic">{currentLine.id}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakEnglish(currentLine.en, { npcId: npc.id })}
                    className="px-2.5 py-1.5 rounded-md bg-[#2563a8] text-white text-xs font-bold flex items-center gap-1 hover:bg-[#1d4f8a] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Hear EN
                  </button>
                  <button
                    type="button"
                    onClick={() => speakEnglish(currentLine.en, { slow: true, npcId: npc.id })}
                    className="px-2.5 py-1.5 rounded-md bg-[#eef4fb] text-[#1c4b82] text-xs font-bold border border-[#b9d4ee] hover:bg-[#dbeafe] cursor-pointer"
                  >
                    Slow 0.72×
                  </button>
                  <button
                    type="button"
                    onClick={() => speakIndonesian(currentLine.id)}
                    className="px-2.5 py-1.5 rounded-md bg-[#e6f4ec] text-[#21633f] text-xs font-bold border border-[#b5dfc7] hover:bg-[#d1ecdd] cursor-pointer"
                  >
                    Hear ID
                  </button>
                  <button
                    type="button"
                    onClick={() => replayLastSpeech()}
                    className="px-2.5 py-1.5 rounded-md bg-white/80 text-[#4b3e2a] text-xs font-bold border border-[rgba(112,92,62,0.22)] flex items-center gap-1 hover:bg-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Replay
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#6d6251] tabular-nums">
                    Line {safeLineIdx + 1} of {branch.lines.length}
                  </span>
                  <div className="flex gap-2">
                    {safeLineIdx > 0 && (
                      <button
                        type="button"
                        onClick={() => setLineIdx(safeLineIdx - 1)}
                        className="px-3 py-1.5 rounded text-xs font-semibold text-[#334155] hover:bg-black/5 cursor-pointer"
                      >
                        Previous
                      </button>
                    )}
                    {safeLineIdx + 1 < branch.lines.length ? (
                      <button
                        type="button"
                        onClick={() => setLineIdx(safeLineIdx + 1)}
                        className="px-3 py-1.5 rounded bg-[#2563a8] text-white text-xs font-semibold hover:bg-[#1d4f8a] cursor-pointer"
                      >
                        Next Line
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setTab('quiz')}
                        className="px-3 py-1.5 rounded bg-[#e8a825] text-[#1a222b] text-xs font-bold hover:bg-[#f2b83a] cursor-pointer"
                      >
                        Start Quiz →
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Mentor Tip */}
              <div className="px-3.5 py-2.5 rounded-lg bg-[#eef5fc] border border-[#b9d4ee] text-xs text-[#1e3a5f]">
                <strong>Coach Tip:</strong> {branch.tipEn}{' '}
                <span className="italic text-[#466185]">({branch.tipId})</span>
              </div>

              {/* Vocabulary Deck */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6e5a3c] mb-2.5">
                  Core Mentor Vocabulary · Kosakata (+15 XP each)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {npc.vocab.map((item) => {
                    const isLearned = learnedVocab.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="rounded-lg p-3.5 bg-white/85 border border-[rgba(112,92,62,0.2)] flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-display font-bold text-base text-[#1f2933]">
                                {item.en}
                              </div>
                              <div className="text-[11px] text-[#6b7280]">{item.phonetic}</div>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => speakEnglish(item.en, { npcId: npc.id })}
                                aria-label={`Pronounce ${item.en}`}
                                className="h-7 w-7 rounded-md bg-[#eef4fb] text-[#2563a8] hover:bg-[#dbeafe] flex items-center justify-center cursor-pointer"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => speakEnglish(item.en, { slow: true, npcId: npc.id })}
                                title="Slow 0.72×"
                                className="px-1.5 h-7 rounded-md bg-[#f3ebd8] text-[#4b3e2a] text-[10px] font-bold hover:bg-[#e8dab9] cursor-pointer"
                              >
                                0.7×
                              </button>
                            </div>
                          </div>
                          <div className="mt-1 text-sm font-semibold text-[#2d7a4f]">
                            {item.idn}
                          </div>
                          <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">
                            “{item.example}”
                          </p>
                        </div>

                        <div className="pt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              if (!isLearned) {
                                soundEngine.playCorrect();
                                markVocabLearned(item.id);
                              }
                            }}
                            disabled={isLearned}
                            className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                              isLearned
                                ? 'bg-[#e6f4ec] text-[#21633f] cursor-default'
                                : 'bg-[#f1e7cf] text-[#4b3e2a] hover:bg-[#e8dab9]'
                            }`}
                          >
                            {isLearned ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Learned
                              </>
                            ) : (
                              'Mark Learned'
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'quiz' && !quizResult && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#6e5a3c] tabular-nums">
                <span>
                  Question {qIdx + 1} / {npc.quiz.length}
                </span>
                <span>
                  Reward up to {npc.xpReward} XP · {npc.coinReward} Gold
                </span>
              </div>

              <div className="rounded-lg p-4 bg-[#f3ebd8] border border-[rgba(112,92,62,0.2)] space-y-1">
                <p className="text-base font-bold text-[#1f2933]">{currentQ.promptEn}</p>
                <p className="text-sm text-[#585143]">{currentQ.promptId}</p>
              </div>

              <div className="space-y-2.5">
                {currentQ.options.map((opt, idx) => {
                  const chosen = selectedOpt === idx;
                  const isCorrect = idx === currentQ.correctIndex;
                  let styleClass =
                    'bg-white/90 border-[rgba(112,92,62,0.25)] text-[#1f2933] hover:border-[#2563a8]';
                  if (selectedOpt !== null) {
                    if (isCorrect) {
                      styleClass = 'bg-[#e6f5ec] border-[#2d7a4f] text-[#174d2f]';
                    } else if (chosen) {
                      styleClass = 'bg-[#fce8e6] border-[#c74d3d] text-[#7a2318]';
                    } else {
                      styleClass = 'bg-white/60 border-[rgba(112,92,62,0.14)] text-[#6b7280]';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full text-left px-4 py-3 rounded-lg border-2 font-medium text-sm transition-colors cursor-pointer ${styleClass}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="rounded-lg p-3.5 bg-[#eef5fc] border border-[#b9d4ee] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs sm:text-sm text-[#1e3a5f]">
                    <span className="font-bold">
                      {selectedOpt === currentQ.correctIndex ? 'Benar! ' : 'Kurang tepat. '}
                    </span>
                    {currentQ.explanationId}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="px-4 py-2 rounded-lg bg-[#2563a8] text-white text-xs font-bold hover:bg-[#1d4f8a] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {qIdx + 1 < npc.quiz.length ? 'Next Question' : 'Finish Quiz'}
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'quiz' && quizResult && (
            <div className="py-6 text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#fef3c7] border-2 border-[#e8a825]">
                <Award className="w-8 h-8 text-[#b45309]" />
              </div>
              <div>
                <h3 className="font-display font-bold text-2xl text-[#1f2933]">
                  {quizResult.passed ? 'Quest Complete!' : 'Keep Practicing!'}
                </h3>
                <p className="text-sm text-[#585143] mt-1 tabular-nums">
                  You answered {quizResult.correctCount} of {quizResult.total} correctly.
                </p>
              </div>
              <div className="flex items-center justify-center gap-1.5">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-7 h-7 ${n <= quizResult.stars ? 'fill-[#e8a825] text-[#b45309]' : 'text-[#d4c7ac]'}`}
                  />
                ))}
              </div>
              <div className="text-sm font-bold text-[#1c4b82] tabular-nums">
                +{quizResult.xpEarned} XP · +{quizResult.coinsEarned} Gold
              </div>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="px-4 py-2 rounded-lg border border-[rgba(112,92,62,0.3)] text-sm font-semibold text-[#1f2933] hover:bg-black/5 cursor-pointer"
                >
                  Practice Again
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2 rounded-lg bg-[#e8a825] text-[#1a222b] text-sm font-bold border border-[#1f2937]/40 hover:bg-[#f2b83a] cursor-pointer"
                >
                  Return to World
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

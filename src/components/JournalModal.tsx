import { useEffect, useState } from 'react';
import { Volume2, X, CheckCircle2, Star, RotateCcw, Trophy, Film, Lock } from 'lucide-react';
import { VOCABULARY_60, type PartOfSpeech } from '../data/vocabData';
import { QUESTS_10, REGIONAL_CHALLENGES_9 } from '../data/questsChallengesData';
import { CUTSCENES } from '../data/cutscenes';
import { ACHIEVEMENTS } from '../data/cosmeticsData';
import { replayLastSpeech, speakEnglish, speakIndonesian } from '../data/learningData';
import { speechEngine } from '../audio/speechEngine';
import { REGIONS, type RegionId } from '../engine/terrain';
import { todayDateStamp, useGameStore, type HubTab } from '../store/gameStore';
import { VocabPracticePanel } from './VocabPracticePanel';
import { SkillDrillsPanel } from './SkillDrillsPanel';

const TAB_LABELS: Array<{ id: HubTab; label: string }> = [
  { id: 'vocab', label: 'Vocab (60)' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'match', label: 'Match Quiz' },
  { id: 'drills', label: 'Skill Drills (5)' },
  { id: 'quests', label: 'Quests (10)' },
];

interface JournalModalProps {
  onReplayCutscene?: (id: string) => void;
}

export function JournalModal({ onReplayCutscene }: JournalModalProps) {
  const journalOpen = useGameStore((s) => s.journalOpen);
  const hubTab = useGameStore((s) => s.hubTab);
  const activeChallengeId = useGameStore((s) => s.activeChallengeId);
  const learnedVocab = useGameStore((s) => s.learnedVocab);
  const masteredVocab = useGameStore((s) => s.masteredVocab);
  const completedNpcs = useGameStore((s) => s.completedNpcs);
  const completedQuests = useGameStore((s) => s.completedQuests);
  const completedChallenges = useGameStore((s) => s.completedChallenges);
  const challengeStars = useGameStore((s) => s.challengeStars);
  const discoveredBeacons = useGameStore((s) => s.discoveredBeacons);
  const dailyPracticeDate = useGameStore((s) => s.dailyPracticeDate);
  const visitedRegions = useGameStore((s) => s.visitedRegions);
  const achievements = useGameStore((s) => s.achievements);
  const seenCutscenes = useGameStore((s) => s.seenCutscenes);
  const startCutscene = useGameStore((s) => s.startCutscene);

  const setJournalOpen = useGameStore((s) => s.setJournalOpen);
  const setHubTab = useGameStore((s) => s.setHubTab);
  const openLearningHub = useGameStore((s) => s.openLearningHub);
  const clearActiveChallenge = useGameStore((s) => s.clearActiveChallenge);
  const setActiveNpcId = useGameStore((s) => s.setActiveNpcId);
  const toggleVocabMastered = useGameStore((s) => s.toggleVocabMastered);
  const markVocabLearned = useGameStore((s) => s.markVocabLearned);

  const [statusFilter, setStatusFilter] = useState<'all' | 'learned' | 'mastered' | 'remaining'>('all');
  const [regionFilter, setRegionFilter] = useState<RegionId | 'all'>('all');
  const [posFilter, setPosFilter] = useState<PartOfSpeech | 'all'>('all');
  const [query, setQuery] = useState('');
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsub = speechEngine.subscribeNotice(setTtsNotice);
    return () => unsub();
  }, []);

  if (!journalOpen) return null;

  const today = todayDateStamp();
  const dailyDoneToday = dailyPracticeDate === today;

  const filtered = VOCABULARY_60.filter((entry) => {
    const isLearned = learnedVocab.includes(entry.id);
    const isMastered = masteredVocab.includes(entry.id);
    if (statusFilter === 'learned' && !isLearned) return false;
    if (statusFilter === 'mastered' && !isMastered) return false;
    if (statusFilter === 'remaining' && isLearned) return false;
    if (regionFilter !== 'all' && entry.region !== regionFilter) return false;
    if (posFilter !== 'all' && entry.partOfSpeech !== posFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        entry.en.toLowerCase().includes(q) ||
        entry.idn.toLowerCase().includes(q) ||
        entry.propTag.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const getQuestProgress = (questId: string): { cur: number; target: number; done: boolean } => {
    if (questId.startsWith('main-')) {
      const npcId = questId.replace('main-', '');
      const done = completedNpcs.includes(npcId) || completedQuests.includes(questId);
      return { cur: done ? 1 : 0, target: 1, done };
    }
    if (questId === 'side-beacons') {
      const cur = Math.min(4, discoveredBeacons.length);
      return { cur, target: 4, done: completedQuests.includes(questId) || discoveredBeacons.length >= 4 };
    }
    if (questId === 'side-collector') {
      const cur = Math.min(20, learnedVocab.length);
      return { cur, target: 20, done: completedQuests.includes(questId) || learnedVocab.length >= 20 };
    }
    if (questId === 'fluency-arc') {
      const cur = Math.min(5, completedChallenges.length);
      return { cur, target: 5, done: completedQuests.includes(questId) || (visitedRegions.length >= 5 && completedChallenges.length >= 5) };
    }
    if (questId === 'daily-vocab') {
      return { cur: dailyDoneToday ? 1 : 0, target: 1, done: dailyDoneToday };
    }
    return { cur: 0, target: 1, done: false };
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-[#2a201a]/48"
      role="dialog"
      aria-modal="true"
      aria-label="English World Learning Hub"
    >
      <div className="hud-panel w-full max-w-4xl max-h-[90vh] rounded-xl overflow-hidden flex flex-col animate-ew-in">
        {/* Header */}
        <div className="shrink-0 px-5 py-3.5 flex items-center justify-between border-b border-[rgba(42,32,26,0.18)] bg-[#f1e8d4]">
          <div>
            <h2 className="font-sketch font-bold text-lg text-[#2a201a]">
              Learning Hub · Pusat Belajar
            </h2>
            <p className="text-xs text-[#5c4938] tabular-nums">
              {learnedVocab.length}/60 Words · {discoveredBeacons.length}/10 Beacons · {completedQuests.length + (dailyDoneToday ? 1 : 0)}/10 Quests · {completedChallenges.length}/9 Challenges
            </p>
          </div>
          <button
            type="button"
            onClick={() => setJournalOpen(false)}
            aria-label="Close learning hub"
            className="h-9 w-9 rounded-lg flex items-center justify-center hover:bg-black/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="shrink-0 px-4 pt-2 flex items-center gap-1 overflow-x-auto border-b border-[rgba(112,92,62,0.16)] bg-[#f8f3e6]">
          {TAB_LABELS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                clearActiveChallenge();
                setHubTab(t.id);
              }}
              className={`px-3 py-2 text-xs sm:text-sm font-bold border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                hubTab === t.id
                  ? 'border-[#2563a8] text-[#1c4b82]'
                  : 'border-transparent text-[#665c4d] hover:text-[#1f2933]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 bg-[#fcf8ee] space-y-4">
          {ttsNotice && hubTab === 'vocab' && (
            <div className="px-3.5 py-2 rounded-lg bg-[#fff8e1] border border-[#e8a825]/45 text-xs text-[#6b4e11]">
              {ttsNotice}
            </div>
          )}

          {hubTab === 'vocab' && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search English, Indonesian, or landmark..."
                  aria-label="Search vocabulary"
                  className="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-white border border-[rgba(112,92,62,0.28)] text-sm text-[#1f2933] focus:outline-none focus:border-[#2563a8]"
                />
                <select
                  aria-label="Filter by region"
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value as RegionId | 'all')}
                  className="px-2.5 py-2 rounded-lg bg-white border border-[rgba(112,92,62,0.28)] text-xs font-semibold text-[#1f2933]"
                >
                  <option value="all">All Regions</option>
                  {(['village', 'harbor', 'forest', 'academy', 'sky'] as RegionId[]).map((r) => (
                    <option key={r} value={r}>{REGIONS[r].name}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by part of speech"
                  value={posFilter}
                  onChange={(e) => setPosFilter(e.target.value as PartOfSpeech | 'all')}
                  className="px-2.5 py-2 rounded-lg bg-white border border-[rgba(112,92,62,0.28)] text-xs font-semibold text-[#1f2933]"
                >
                  <option value="all">All Types</option>
                  {(['phrase', 'noun', 'verb', 'adjective', 'adverb', 'idiom'] as PartOfSpeech[]).map((pos) => (
                    <option key={pos} value={pos} className="capitalize">{pos}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => replayLastSpeech()}
                  className="px-2.5 py-2 rounded-lg bg-[#ece3ce] text-[#3a3123] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Replay
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#ece3ce]">
                  {(['all', 'learned', 'mastered', 'remaining'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setStatusFilter(f)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold capitalize cursor-pointer ${
                        statusFilter === f
                          ? 'bg-white text-[#1f2933] shadow-sm'
                          : 'text-[#5b5243] hover:text-[#1f2933]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-semibold text-[#6b6150] tabular-nums">
                  Showing {filtered.length} of {VOCABULARY_60.length}
                </span>
              </div>

              {filtered.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#6b6150]">
                  No vocabulary cards match your current filter.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filtered.map((item) => {
                    const learned = learnedVocab.includes(item.id);
                    const mastered = masteredVocab.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-lg bg-white/95 border border-[rgba(112,92,62,0.2)] flex flex-col justify-between gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-display font-bold text-sm text-[#1f2933]">
                                {item.en}
                              </span>
                              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#f1e7cf] text-[#5e4d33]">
                                {item.partOfSpeech}
                              </span>
                              {learned && <CheckCircle2 className="w-3.5 h-3.5 text-[#2d7a4f] shrink-0" />}
                            </div>
                            <div className="text-xs font-semibold text-[#2d7a4f]">{item.idn}</div>
                            <div className="text-[11px] text-[#6b7280] mt-0.5">
                              {REGIONS[item.region].name} · {item.phonetic}
                            </div>
                            <p className="text-[11px] text-[#475569] mt-1">“{item.example}”</p>
                          </div>
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => speakEnglish(item.en, { npcId: item.npcId })}
                              aria-label={`Pronounce ${item.en}`}
                              className="h-7 w-7 rounded-md bg-[#eef4fb] text-[#2563a8] hover:bg-[#dbeafe] flex items-center justify-center cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => speakEnglish(item.en, { slow: true, npcId: item.npcId })}
                              title="Slow 0.72×"
                              className="h-6 px-1.5 rounded bg-[#f3ebd8] text-[#4b3e2a] text-[10px] font-bold cursor-pointer"
                            >
                              0.7×
                            </button>
                            <button
                              type="button"
                              onClick={() => speakIndonesian(item.idn)}
                              title="Indonesian Audio"
                              className="h-6 px-1.5 rounded bg-[#e6f4ec] text-[#21633f] text-[10px] font-bold cursor-pointer"
                            >
                              ID
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-[rgba(112,92,62,0.12)]">
                          <span className="text-[10px] text-[#7c705d] truncate">{item.propTag}</span>
                          <div className="flex gap-1.5 shrink-0">
                            {!learned && (
                              <button
                                type="button"
                                onClick={() => markVocabLearned(item.id)}
                                className="px-2 py-0.5 rounded bg-[#eef5fc] text-[#1c4b82] text-[10px] font-bold cursor-pointer"
                              >
                                Learn
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleVocabMastered(item.id)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                mastered
                                  ? 'bg-[#fef3c7] text-[#92400e]'
                                  : 'bg-[#f1e7cf] text-[#4b3e2a]'
                              }`}
                            >
                              {mastered ? '★ Mastered' : 'Master'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {hubTab === 'flashcards' && <VocabPracticePanel mode="flashcards" />}

          {hubTab === 'match' && (
            <VocabPracticePanel
              mode="match"
              challengeId={activeChallengeId}
              onChallengeDone={() => {
                clearActiveChallenge();
                setHubTab('quests');
              }}
            />
          )}

          {hubTab === 'drills' && (
            <SkillDrillsPanel
              challengeId={activeChallengeId}
              onChallengeDone={() => {
                clearActiveChallenge();
                setHubTab('quests');
              }}
            />
          )}

          {hubTab === 'quests' && (
            <div className="space-y-6">
              {/* 10 Quests */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6e5a3c]">
                  10 Quests (6 Main · 2 Side · 1 Fluency · 1 Daily)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {QUESTS_10.map((q) => {
                    const prog = getQuestProgress(q.id);
                    const pct = Math.round((prog.cur / prog.target) * 100);
                    return (
                      <div
                        key={q.id}
                        className={`p-3.5 rounded-lg border flex flex-col justify-between gap-2 ${
                          prog.done
                            ? 'bg-[#eefaf3] border-[#2d7a4f]/40'
                            : 'bg-white border-[rgba(112,92,62,0.2)]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-bold text-sm text-[#1f2933]">
                              {q.title}
                            </span>
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#f1e7cf] text-[#5e4d33]">
                              {q.kind}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-[#5d5445]">{q.titleId}</div>
                          <p className="text-xs text-[#4b5563] mt-1">{q.description}</p>
                        </div>

                        <div className="space-y-1.5">
                          <div className="h-1.5 rounded-full bg-[#e6decb] overflow-hidden">
                            <div
                              className="h-full bg-[#2d7a4f] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[#5b5243] tabular-nums">
                              {prog.cur}/{prog.target} · {q.xpReward} XP · {q.coinReward}G
                            </span>
                            {q.npcId ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setJournalOpen(false);
                                  setActiveNpcId(q.npcId!);
                                }}
                                className="px-2.5 py-1 rounded bg-[#2563a8] text-white font-bold cursor-pointer"
                              >
                                {prog.done ? 'Replay' : 'Open'}
                              </button>
                            ) : q.id === 'daily-vocab' ? (
                              <button
                                type="button"
                                onClick={() => openLearningHub('flashcards')}
                                className="px-2.5 py-1 rounded bg-[#e8a825] text-[#1a222b] font-bold cursor-pointer"
                              >
                                {dailyDoneToday ? 'Extra Run' : 'Practice'}
                              </button>
                            ) : (
                              <span className="text-[#2d7a4f] font-bold">
                                {prog.done ? 'Done ✓' : 'Explore'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 9 Regional Multi-Skill Challenges */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6e5a3c]">
                  9 Regional Multi-Skill Challenges
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {REGIONAL_CHALLENGES_9.map((ch) => {
                    const done = completedChallenges.includes(ch.id);
                    const stars = challengeStars[ch.id] ?? 0;
                    return (
                      <div
                        key={ch.id}
                        className="p-3 rounded-lg bg-white border border-[rgba(112,92,62,0.2)] flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="text-[10px] font-bold uppercase text-[#1c4b82]">
                            {REGIONS[ch.region].name} · {ch.skill.replace('_', ' ')}
                          </div>
                          <div className="font-display font-bold text-sm text-[#1f2933]">
                            {ch.title}
                          </div>
                          <p className="text-[11px] text-[#5d5445] mt-0.5">{ch.promptId}</p>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-0.5">
                            {done ? (
                              [1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={`w-3.5 h-3.5 ${n <= stars ? 'fill-[#e8a825] text-[#b45309]' : 'text-[#d4c7ac]'}`}
                                />
                              ))
                            ) : (
                              <span className="text-[10px] font-semibold text-[#6e5a3c]">
                                +{ch.xpReward} XP
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              openLearningHub(ch.skill === 'match' ? 'match' : 'drills', ch.id)
                            }
                            className="px-2.5 py-1 rounded bg-[#2563a8] text-white text-[11px] font-bold cursor-pointer"
                          >
                            {done ? 'Replay' : 'Start'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 6 Milestone Achievements */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6e5a3c] flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#c77d19]" />
                  6 Milestone Achievements ({achievements.length}/{ACHIEVEMENTS.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const earned = achievements.includes(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`p-2.5 rounded-lg border text-xs ${
                          earned
                            ? 'bg-[#fef9e7] border-[#e8a825]/60 text-[#5c3e08]'
                            : 'bg-white/60 border-[rgba(112,92,62,0.16)] text-[#766a58]'
                        }`}
                      >
                        <div className="font-bold flex items-center justify-between gap-1">
                          <span>{ach.title}</span>
                          {earned && <CheckCircle2 className="w-3.5 h-3.5 text-[#2d7a4f] shrink-0" />}
                        </div>
                        <div className="text-[11px]">{ach.titleId}</div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Story Replay (Sketchbook Cutscenes) */}
              <section className="space-y-2.5" data-testid="story-replay-section">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6e5a3c] flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[#2563a8]" />
                  Story Replay · Putar Ulang Cerita ({CUTSCENES.filter((c) => seenCutscenes.includes(c.id) || Boolean(c.replayUnlockQuestId && completedQuests.includes(c.replayUnlockQuestId))).length}/{CUTSCENES.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {CUTSCENES.map((cs) => {
                    const unlocked =
                      seenCutscenes.includes(cs.id) ||
                      Boolean(cs.replayUnlockQuestId && completedQuests.includes(cs.replayUnlockQuestId));
                    return (
                      <div
                        key={cs.id}
                        className={`p-3 rounded-lg border flex flex-col justify-between gap-2 ${
                          unlocked
                            ? 'bg-[#f9f3e6] border-[rgba(42,32,26,0.28)]'
                            : 'bg-white/60 border-[rgba(112,92,62,0.16)] opacity-75'
                        }`}
                      >
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#6b5139]">
                            {cs.chapterLabel} · {REGIONS[cs.region].name}
                          </div>
                          <div className="font-sketch font-bold text-sm text-[#2a201a] mt-0.5">
                            {cs.titleEn}
                          </div>
                          <div className="text-[11px] text-[#5c4938]">{cs.titleId}</div>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-[#7b6752]">
                            {cs.beats.length} scenes
                          </span>
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => {
                                setJournalOpen(false);
                                if (onReplayCutscene) {
                                  onReplayCutscene(cs.id);
                                } else {
                                  startCutscene(cs.id, true);
                                }
                              }}
                              className="px-2.5 py-1 rounded bg-[#2563a8] hover:bg-[#1e528c] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" /> Replay
                            </button>
                          ) : (
                            <span className="text-[10px] font-semibold text-[#7b6752] flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Locked
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

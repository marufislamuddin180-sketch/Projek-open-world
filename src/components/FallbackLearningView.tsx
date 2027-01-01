import { BookOpen, Star } from 'lucide-react';
import { NPC_CURRICULUM } from '../data/learningData';
import { computeLevelInfo } from '../engine/progression';
import { useGameStore } from '../store/gameStore';

/**
 * Graceful fallback learning UI when WebGL is unavailable or context is lost.
 * Preserves 100% of NPC dialogues, vocabulary decks, quizzes, and localStorage progress.
 */
export function FallbackLearningView() {
  const xp = useGameStore((s) => s.xp);
  const coins = useGameStore((s) => s.coins);
  const completedNpcs = useGameStore((s) => s.completedNpcs);
  const npcStars = useGameStore((s) => s.npcStars);
  const setActiveNpcId = useGameStore((s) => s.setActiveNpcId);
  const openLearningHub = useGameStore((s) => s.openLearningHub);
  const levelInfo = computeLevelInfo(xp);

  return (
    <div
      className="fixed inset-0 z-10 overflow-y-auto p-6 md:p-10"
      style={{
        background: 'linear-gradient(180deg, #69a9df 0%, #b5daf5 45%, #8ec66b 45.2%, #5d9b44 100%)',
      }}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="hud-panel rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl md:text-3xl text-[#1f2933]">
              English World: The Learning Journey
            </h1>
            <p className="text-sm text-[#564d3f] mt-1">
              2D Study Mode is active — all 60 words, 10 quests, and 5 skill drills remain ready!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="text-right tabular-nums mr-1">
              <div className="font-display font-bold text-lg text-[#1f2933]">
                Lv {levelInfo.level} · {levelInfo.title}
              </div>
              <div className="text-xs text-[#615644]">
                {xp} XP · {coins} Gold
              </div>
            </div>
            <button
              type="button"
              onClick={() => openLearningHub('vocab')}
              className="px-3.5 py-2 rounded-lg bg-[#2563a8] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" /> Vocab (60)
            </button>
            <button
              type="button"
              onClick={() => openLearningHub('flashcards')}
              className="px-3 py-2 rounded-lg bg-[#e8a825] text-[#1a222b] text-xs font-bold cursor-pointer"
            >
              Flashcards
            </button>
            <button
              type="button"
              onClick={() => openLearningHub('drills')}
              className="px-3 py-2 rounded-lg bg-[#2d7a4f] text-white text-xs font-bold cursor-pointer"
            >
              Skill Drills
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {NPC_CURRICULUM.map((npc) => {
            const done = completedNpcs.includes(npc.id);
            const stars = npcStars[npc.id] ?? 0;
            return (
              <div key={npc.id} className="hud-panel rounded-xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg text-white font-display font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: npc.accentHex }}
                    >
                      {npc.name.slice(0, 1)}
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-base text-[#1f2933]">
                        {npc.name}
                      </h2>
                      <p className="text-xs text-[#615644]">{npc.title}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#1f2933]">{npc.questTitle}</p>
                  <p className="text-xs text-[#595042]">{npc.greetingId}</p>
                  {done && (
                    <div className="mt-2 flex items-center gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${n <= stars ? 'fill-[#e8a825] text-[#b45309]' : 'text-[#d4c7ac]'}`}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNpcId(npc.id)}
                  className="w-full py-2 rounded-lg bg-[#e8a825] text-[#1a222b] font-bold text-sm hover:bg-[#f2b83a] cursor-pointer"
                >
                  {done ? 'Practice Again' : 'Start Lesson'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

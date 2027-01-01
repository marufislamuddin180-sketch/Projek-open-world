import { useGameStore } from '../store/gameStore';
import { computeLevelInfo } from '../engine/progression';
import { soundEngine } from '../audio/soundEngine';

interface TitleScreenProps {
  onStart: () => void;
}

export function TitleScreen({ onStart }: TitleScreenProps) {
  const hasSave = useGameStore((s) => s.hasSave);
  const xp = useGameStore((s) => s.xp);
  const completedCount = useGameStore((s) => s.completedNpcs.length);
  const levelInfo = computeLevelInfo(xp);

  const handleStart = () => {
    soundEngine.unlock();
    soundEngine.playInteract();
    onStart();
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Subtle top warm-sepia watercolor scrim for crisp lettering without hiding Sky Island */}
      <div
        className="w-full px-6 pt-8 md:px-14 md:pt-12 flex flex-col items-center md:items-start"
        style={{
          background:
            'linear-gradient(180deg, rgba(42, 32, 26, 0.44) 0%, rgba(42, 32, 26, 0.14) 70%, rgba(42, 32, 26, 0) 100%)',
        }}
      >
        {/* Hand-inked sepia SVG Sketchbook Crest Lockup */}
        <div className="pointer-events-auto max-w-xl text-center md:text-left">
          <svg
            viewBox="0 0 470 116"
            className="w-[300px] sm:w-[408px] md:w-[470px] h-auto drop-shadow-[0_6px_14px_rgba(42,32,26,0.34)]"
            role="img"
            aria-label="English World: The Learning Journey"
          >
            {/* Ornamental hand-inked compass diamond */}
            <path
              d="M26 57 L57 32 L73 57 L57 82 Z"
              fill="#e9b957"
              stroke="#2a201a"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path
              d="M34 57 L57 39 L67 57 L57 75 Z"
              fill="none"
              stroke="#fff4dc"
              strokeWidth="1.2"
              opacity="0.72"
            />
            <circle cx="54" cy="57" r="7.5" fill="#5da9d6" stroke="#2a201a" strokeWidth="2.1" />
            <text
              x="88"
              y="62"
              fontFamily="Segoe Print, Bradley Hand, Chalkboard SE, Trebuchet MS, cursive"
              fontWeight="700"
              fontSize="43"
              fill="#fff8ea"
              stroke="#2a201a"
              strokeWidth="6"
              paintOrder="stroke fill"
              letterSpacing="0.4"
            >
              English World
            </text>
            <path
              d="M88 76 Q256 72 442 76"
              fill="none"
              stroke="#e9b957"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M90 79 Q256 76 436 79"
              fill="none"
              stroke="#2a201a"
              strokeWidth="1.1"
              strokeLinecap="round"
              opacity="0.55"
            />
            <text
              x="92"
              y="101"
              fontFamily="Segoe UI, sans-serif"
              fontWeight="700"
              fontSize="15.5"
              fill="#f9f3e6"
              stroke="#2a201a"
              strokeWidth="3.5"
              paintOrder="stroke fill"
              letterSpacing="2.3"
            >
              THE LEARNING JOURNEY · EN / ID
            </text>
          </svg>

          <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-4">
            <button
              type="button"
              data-start="true"
              onClick={handleStart}
              className="px-7 py-3 rounded-lg bg-[#e9b957] hover:bg-[#f0c76d] active:translate-y-[1px] text-[#2a201a] font-sketch font-bold text-base tracking-wide border-2 border-[#2a201a] shadow-[0_5px_0_#2a201a] transition-all cursor-pointer whitespace-nowrap"
            >
              {hasSave && xp > 0 ? 'Continue Journey' : 'Start Adventure'}
            </button>

            {hasSave && xp > 0 && (
              <div className="text-sm font-semibold text-[#fff8ea] drop-shadow-[0_2px_6px_rgba(42,32,26,0.75)] tabular-nums">
                Level {levelInfo.level} · {completedCount}/6 Quests Completed
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom calm control hint */}
      <div
        className="w-full px-6 pb-5 pt-10 flex items-center justify-center text-center"
        style={{
          background:
            'linear-gradient(0deg, rgba(42, 32, 26, 0.5) 0%, rgba(42, 32, 26, 0) 100%)',
        }}
      >
        <p className="text-xs sm:text-sm font-medium text-[#f9f3e6] tracking-wide drop-shadow-[0_1px_4px_rgba(42,32,26,0.75)]">
          WASD Move · Space Jump · Shift Sprint · E Talk · Drag Rotate · Esc Pause
        </p>
      </div>
    </div>
  );
}

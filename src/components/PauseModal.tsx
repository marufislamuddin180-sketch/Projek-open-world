import { useGameStore } from '../store/gameStore';

export function PauseModal() {
  const screen = useGameStore((s) => s.screen);
  const xp = useGameStore((s) => s.xp);
  const coins = useGameStore((s) => s.coins);
  const completedCount = useGameStore((s) => s.completedNpcs.length);
  const setScreen = useGameStore((s) => s.setScreen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);

  if (screen !== 'paused') return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2a201a]/48"
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
    >
      <div className="hud-panel w-full max-w-sm rounded-xl p-6 text-center space-y-5 animate-ew-in">
        <div>
          <h2 className="font-sketch font-bold text-2xl text-[#2a201a]">Paused</h2>
          <div className="sketch-rule my-2" aria-hidden="true" />
          <p className="text-xs text-[#5c4938] mt-1 tabular-nums">
            {xp} XP · {coins} Gold · {completedCount}/6 Quests
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setScreen('playing')}
            className="w-full py-2.5 rounded-lg bg-[#e9b957] text-[#2a201a] font-bold text-sm border-[1.5px] border-[#2a201a]/45 hover:bg-[#f0c76d] cursor-pointer"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={() => {
              setScreen('playing');
              setMapOpen(true);
            }}
            className="w-full py-2.5 rounded-lg bg-white/80 text-[#1f2933] font-semibold text-sm border border-[rgba(112,92,62,0.22)] hover:bg-white cursor-pointer"
          >
            World Map
          </button>
          <button
            type="button"
            onClick={() => {
              setScreen('playing');
              setSettingsOpen(true);
            }}
            className="w-full py-2.5 rounded-lg bg-white/80 text-[#1f2933] font-semibold text-sm border border-[rgba(112,92,62,0.22)] hover:bg-white cursor-pointer"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={() => setScreen('title')}
            className="w-full py-2 rounded-lg text-[#5b5243] font-semibold text-xs hover:bg-black/5 cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}

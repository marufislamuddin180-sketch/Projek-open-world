import { useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Cloud,
  CloudRain,
  Compass,
  Map as MapIcon,
  Pause,
  Settings,
  Shirt,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { todayDateStamp, useGameStore, type ToastKind } from '../store/gameStore';
import { computeLevelInfo } from '../engine/progression';
import { REGIONS } from '../engine/terrain';
import { soundEngine } from '../audio/soundEngine';
import { Minimap } from './Minimap';

interface HudOverlayProps {
  onInteract: () => void;
  onJump: () => void;
  onVirtualMove: (x: number, z: number) => void;
  onVirtualSprint: (active: boolean) => void;
}

function toastIcon(kind: ToastKind | undefined) {
  if (kind === 'achievement') return <Trophy className="w-4 h-4 text-[#fbbf24] shrink-0" />;
  if (kind === 'word') return <BookOpen className="w-4 h-4 text-[#38bdf8] shrink-0" />;
  if (kind === 'region') return <Compass className="w-4 h-4 text-[#4ade80] shrink-0" />;
  if (kind === 'cosmetic') return <Sparkles className="w-4 h-4 text-[#f472b6] shrink-0" />;
  if (kind === 'reward') return <Award className="w-4 h-4 text-[#fde047] shrink-0" />;
  return <Sparkles className="w-4 h-4 text-[#fde68a] shrink-0" />;
}

export function HudOverlay({
  onInteract,
  onJump,
  onVirtualMove,
  onVirtualSprint,
}: HudOverlayProps) {
  const xp = useGameStore((s) => s.xp);
  const coins = useGameStore((s) => s.coins);
  const currentRegion = useGameStore((s) => s.currentRegion);
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const completedQuestsCount = useGameStore(
    (s) => s.completedQuests.length + (s.dailyPracticeDate === todayDateStamp() ? 1 : 0),
  );
  const activeWeather = useGameStore((s) => s.activeWeather);
  const muted = useGameStore((s) => s.muted);
  const toasts = useGameStore((s) => s.toasts);
  const wardrobeOpen = useGameStore((s) => s.wardrobeOpen);
  const setScreen = useGameStore((s) => s.setScreen);
  const setJournalOpen = useGameStore((s) => s.setJournalOpen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setWardrobeOpen = useGameStore((s) => s.setWardrobeOpen);
  const setWeatherChoice = useGameStore((s) => s.setWeatherChoice);
  const setAudio = useGameStore((s) => s.setAudio);
  const dismissToast = useGameStore((s) => s.dismissToast);

  const levelInfo = computeLevelInfo(xp);
  const regionInfo = REGIONS[currentRegion];

  const joyRef = useRef<HTMLDivElement>(null);
  const joyActive = useRef(false);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);

  const handleWeatherCycle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    soundEngine.unlock();
    const order: Array<'sunny' | 'cloudy' | 'rainy'> = ['sunny', 'cloudy', 'rainy'];
    const next = order[(order.indexOf(activeWeather) + 1) % order.length];
    setWeatherChoice(next);
  };

  const handleJoystickMove = (clientX: number, clientY: number) => {
    if (!joyRef.current) return;
    const rect = joyRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.4;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setKnobOffset({ x: kx, y: ky });
    onVirtualMove(kx / maxR, ky / maxR);
  };

  const resetJoystick = () => {
    joyActive.current = false;
    setKnobOffset({ x: 0, y: 0 });
    onVirtualMove(0, 0);
  };

  const WeatherIcon =
    activeWeather === 'rainy' ? CloudRain : activeWeather === 'cloudy' ? Cloud : Sun;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Level, XP, Coins, Current Region & Live Minimap */}
        <div className="flex flex-col items-start">
          <div className="hud-panel rounded-xl px-3 py-2 pointer-events-auto min-w-[186px] sm:min-w-[232px]">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5c4938]">
                  Lv
                </span>
                <span
                  data-testid="hud-level"
                  className="font-display font-bold text-xl leading-none text-[#2a201a] tabular-nums"
                >
                  {levelInfo.level}
                </span>
              </div>
              <div
                data-testid="hud-coins"
                className="text-xs font-bold text-[#9a6312] tabular-nums"
              >
                {coins} Gold · {completedQuestsCount}/10 Quests
              </div>
            </div>

            <div
              className="mt-1.5 h-2 w-full rounded-sm bg-[#e4d7bd] overflow-hidden border border-[#2a201a]/28"
              role="progressbar"
              aria-label="Experience progress"
              aria-valuenow={levelInfo.xpIntoLevel}
              aria-valuemax={levelInfo.xpForNextLevel}
            >
              <div
                className="h-full bg-[#2f6ea6] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${Math.max(0.03, levelInfo.progress)})` }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#5c4938]">
              <span className="font-sketch font-bold text-[12px] text-[#2a201a] truncate">
                {regionInfo.name}
              </span>
              <span className="tabular-nums shrink-0 font-semibold" data-testid="hud-xp">
                {xp} XP
              </span>
            </div>
          </div>

          <Minimap />
        </div>

        {/* Top-Right: Compact Utility Icon Controls */}
        {!wardrobeOpen && (
          <div className="grid grid-cols-4 sm:flex items-center gap-1.5 pointer-events-auto justify-items-end">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                soundEngine.unlock();
                setWardrobeOpen(true);
              }}
              aria-label="Open Wardrobe"
              title="Wardrobe & Shop"
              data-testid="wardrobe-btn"
              className="hud-panel h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center text-[#2a201a] hover:bg-[#fffaf0] active:translate-y-[1px] cursor-pointer"
            >
              <Shirt className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setMapOpen(true);
              }}
              aria-label="Open World Map"
              title="World Map"
              className="hud-panel h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center text-[#2a201a] hover:bg-[#fffaf0] active:translate-y-[1px] cursor-pointer"
            >
              <MapIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setJournalOpen(true);
              }}
              aria-label="Open Learning Hub"
              title="Learning Hub"
              className="hud-panel h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center text-[#2a201a] hover:bg-[#fffaf0] active:translate-y-[1px] cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={handleWeatherCycle}
              aria-label={`Change weather (current: ${activeWeather})`}
              title={`Weather: ${activeWeather}`}
              className="hud-panel h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center text-[#2a201a] hover:bg-[#fffaf0] active:translate-y-[1px] cursor-pointer"
            >
              <WeatherIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setSettingsOpen(true);
              }}
              aria-label="Open Settings"
              title="Settings"
              className="hud-panel h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center text-[#2a201a] hover:bg-[#fffaf0] active:translate-y-[1px] cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setAudio({ muted: !muted });
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute [M]' : 'Mute [M]'}
              className="hud-panel h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center text-[#2a201a] hover:bg-[#fffaf0] active:translate-y-[1px] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setScreen('paused');
              }}
              aria-label="Pause game"
              title="Pause [Esc]"
              className="hud-panel h-9 w-9 sm:h-10 sm:w-10 rounded-xl flex items-center justify-center text-[#2a201a] hover:bg-[#fffaf0] active:translate-y-[1px] cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Stacked Reward / Achievement / Discovery Toasts */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-40 flex flex-col gap-2 items-center pointer-events-none max-w-[90vw]"
        >
          {toasts.map((t) => (
            <button
              key={t.id}
              type="button"
              role="status"
              onClick={() => dismissToast(t.id)}
              className="pointer-events-auto hud-dark-panel rounded-xl px-4 py-2 flex items-center gap-2.5 text-left animate-ew-in cursor-pointer"
            >
              {toastIcon(t.kind)}
              <span className="leading-tight">
                <span className="block font-display font-bold text-sm text-[#f5d27b]">
                  {t.title}
                </span>
                <span className="block text-[11px] text-[#ede3cf]">{t.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Bottom Area: Contextual Interact Prompt & Mobile Touch Controls */}
      {!wardrobeOpen && (
        <div className="flex items-end justify-between gap-3">
          {/* Mobile Virtual Joystick with live moving thumb knob */}
          <div
            ref={joyRef}
            data-testid="touch-joystick"
            onPointerDown={(e) => {
              joyActive.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              handleJoystickMove(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!joyActive.current) return;
              handleJoystickMove(e.clientX, e.clientY);
            }}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
            className="md:hidden pointer-events-auto w-24 h-24 rounded-full hud-panel flex items-center justify-center touch-none select-none"
            aria-label="Movement joystick"
          >
            <div
              className="w-10 h-10 rounded-full bg-[#2563a8]/90 border-2 border-white shadow-md transition-transform duration-75"
              style={{ transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)` }}
            />
          </div>

          {/* Floating Contextual Interact Prompt */}
          <div className="flex-1 flex justify-center">
            {nearbyPrompt && (
              <button
                type="button"
                data-testid="interact-prompt"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onInteract();
                }}
                className="pointer-events-auto hud-dark-panel rounded-xl px-4 py-2.5 flex items-center gap-2.5 hover:bg-[#3a2c22] active:translate-y-[1px] cursor-pointer animate-ew-in"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#e9b957] text-[#2a201a] font-bold text-xs shadow-sm border border-[#2a201a]/30">
                  E
                </span>
                <span className="text-left leading-tight">
                  <span className="block text-sm font-bold text-[#fff8ea] whitespace-nowrap">
                    {nearbyPrompt.label}
                  </span>
                  <span className="block text-[11px] text-[#e2d4bc] whitespace-nowrap">
                    {nearbyPrompt.labelId}
                  </span>
                </span>
              </button>
            )}
          </div>

          {/* Mobile Action Buttons: Talk, Run (Sprint), Jump */}
          <div className="md:hidden pointer-events-auto flex flex-col items-end gap-2 select-none">
            {nearbyPrompt && (
              <button
                type="button"
                onClick={onInteract}
                className="w-16 h-11 rounded-xl bg-[#e8a825] text-[#1a222b] font-bold text-xs border border-white/60 shadow-md active:scale-95"
              >
                {nearbyPrompt.type === 'beacon' ? 'Inspect' : nearbyPrompt.type === 'portal' ? 'Enter' : 'Talk'}
              </button>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={sprinting}
                onPointerDown={() => {
                  setSprinting(true);
                  onVirtualSprint(true);
                }}
                onPointerUp={() => {
                  setSprinting(false);
                  onVirtualSprint(false);
                }}
                onPointerCancel={() => {
                  setSprinting(false);
                  onVirtualSprint(false);
                }}
                onPointerLeave={() => {
                  if (sprinting) {
                    setSprinting(false);
                    onVirtualSprint(false);
                  }
                }}
                className={`w-14 h-12 rounded-xl font-bold text-xs shadow-md touch-none ${
                  sprinting ? 'bg-[#2563a8] text-white border border-white' : 'hud-panel text-[#1f2933]'
                }`}
              >
                Run
              </button>
              <button
                type="button"
                onClick={onJump}
                className="w-14 h-12 rounded-xl hud-panel text-[#1f2933] font-bold text-xs active:scale-95 shadow-md"
              >
                Jump
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { X } from 'lucide-react';
import { useGameStore, type WeatherChoice } from '../store/gameStore';
import type { GraphicsPreset } from '../engine/webglGuard';
import { soundEngine } from '../audio/soundEngine';

const CLOAK_SWATCHES = [
  { name: 'Crimson', hex: 0xe05d4f, css: '#e05d4f' },
  { name: 'Cobalt', hex: 0x2563eb, css: '#2563eb' },
  { name: 'Forest', hex: 0x2f855a, css: '#2f855a' },
  { name: 'Gold', hex: 0xd99b1e, css: '#d99b1e' },
  { name: 'Plum', hex: 0x7c3aed, css: '#7c3aed' },
];

export function SettingsModal() {
  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const graphicsPreset = useGameStore((s) => s.graphicsPreset);
  const weatherChoice = useGameStore((s) => s.weatherChoice);
  const muted = useGameStore((s) => s.muted);
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const volume = useGameStore((s) => s.volume);
  const cloakColor = useGameStore((s) => s.cloakColor);
  const autoBloomDisabled = useGameStore((s) => s.autoBloomDisabled);

  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setGraphicsPreset = useGameStore((s) => s.setGraphicsPreset);
  const setWeatherChoice = useGameStore((s) => s.setWeatherChoice);
  const setAudio = useGameStore((s) => s.setAudio);
  const setCloakColor = useGameStore((s) => s.setCloakColor);
  const resetProgress = useGameStore((s) => s.resetProgress);

  const [confirmReset, setConfirmReset] = useState(false);

  if (!settingsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2a201a]/48"
      role="dialog"
      aria-modal="true"
      aria-label="Game Settings"
    >
      <div className="hud-panel w-full max-w-md max-h-[90vh] rounded-xl overflow-hidden flex flex-col animate-ew-in">
        <div className="px-5 py-4 flex items-center justify-between border-b border-[rgba(42,32,26,0.18)] bg-[#f1e8d4]">
          <h2 className="font-sketch font-bold text-lg text-[#2a201a]">Settings</h2>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              setSettingsOpen(false);
            }}
            aria-label="Close settings"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-[#2a201a] hover:bg-black/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 bg-[#f9f3e6] text-sm">
          {/* 3-Tier Graphics Preset */}
          <div>
            <div className="font-bold text-[#1f2933] mb-2">Graphics Preset</div>
            <div className="grid grid-cols-3 gap-2">
              {(['high', 'medium', 'low'] as GraphicsPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setGraphicsPreset(preset)}
                  className={`py-2 rounded-lg font-semibold capitalize border cursor-pointer ${
                    graphicsPreset === preset
                      ? 'bg-[#2563a8] text-white border-[#1c4b82]'
                      : 'bg-white text-[#334155] border-[rgba(112,92,62,0.22)] hover:bg-[#f4eddc]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            {autoBloomDisabled && (
              <p className="mt-1.5 text-xs text-[#64748b]">
                Adaptive FPS stepped down bloom automatically to keep motion smooth.
              </p>
            )}
          </div>

          {/* Dynamic Weather */}
          <div>
            <div className="font-bold text-[#1f2933] mb-2">Weather</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['sunny', 'cloudy', 'rainy', 'auto'] as WeatherChoice[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWeatherChoice(w)}
                  className={`py-2 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                    weatherChoice === w
                      ? 'bg-[#e8a825] text-[#1a222b] border-[#b57e0f]'
                      : 'bg-white text-[#334155] border-[rgba(112,92,62,0.22)] hover:bg-[#f4eddc]'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Audio Controls */}
          <div className="space-y-3">
            <div className="font-bold text-[#1f2933]">Audio</div>
            <label className="flex items-center justify-between text-xs font-semibold text-[#4b5563]">
              <span>Volume ({Math.round(volume * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setAudio({ volume: Number(e.target.value) })}
                className="w-40 accent-[#2563a8]"
              />
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAudio({ muted: !muted })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  muted
                    ? 'bg-[#fce8e6] text-[#8b261b] border-[#e4aaa3]'
                    : 'bg-white text-[#1f2933] border-[rgba(112,92,62,0.22)]'
                }`}
              >
                {muted ? 'Audio Muted' : 'Audio On'}
              </button>
              <button
                type="button"
                onClick={() => setAudio({ musicEnabled: !musicEnabled })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  musicEnabled
                    ? 'bg-[#eef5fc] text-[#1c4b82] border-[#9ec5ef]'
                    : 'bg-white text-[#64748b] border-[rgba(112,92,62,0.22)]'
                }`}
              >
                {musicEnabled ? 'Music On' : 'Music Off'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playQuestComplete();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border bg-white text-[#1f2933] border-[rgba(112,92,62,0.22)] hover:bg-[#f4eddc] cursor-pointer"
              >
                Test Sound
              </button>
            </div>
          </div>

          {/* Adventurer Cloak Accent */}
          <div>
            <div className="font-bold text-[#1f2933] mb-2">Cloak Color</div>
            <div className="flex items-center gap-2.5">
              {CLOAK_SWATCHES.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  aria-label={`Set cloak color to ${s.name}`}
                  onClick={() => setCloakColor(s.hex)}
                  className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                    cloakColor === s.hex ? 'border-[#1f2933] scale-110' : 'border-white'
                  }`}
                  style={{ backgroundColor: s.css }}
                />
              ))}
            </div>
          </div>

          {/* Progress Reset */}
          <div className="pt-3 border-t border-[rgba(112,92,62,0.2)]">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs font-semibold text-[#a83226] hover:underline cursor-pointer"
              >
                Reset saved progress
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#fce8e6] border border-[#e5a8a1]">
                <span className="text-xs text-[#7a2318] font-medium">
                  Erase all XP, Gold, words, beacons &amp; quests?
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 rounded text-xs font-semibold text-[#334155] hover:bg-black/5 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetProgress();
                      setConfirmReset(false);
                    }}
                    className="px-2.5 py-1 rounded bg-[#c74d3d] text-white text-xs font-bold cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

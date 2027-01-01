import { useEffect, useRef } from 'react';
import {
  ChevronRight,
  Languages,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { getCutsceneById, SPEAKER_META } from '../data/cutscenes';
import { CutsceneDirector } from '../engine/cutsceneDirector';
import { useGameStore } from '../store/gameStore';

interface CutsceneOverlayProps {
  onSkip?: () => void;
}

/** Minimal inline SVG botanical/ink corner flourish (100% procedural, zero assets). */
function CornerFlourish({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`w-8 h-8 sm:w-10 sm:h-10 text-[#2a201a]/55 ${className}`}
    >
      <path
        d="M5 43V15C5 9.48 9.48 5 15 5H43"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M11 31C11 19 19 11 31 11"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        strokeDasharray="2 3"
      />
      <path
        d="M12 12C15 10.5 18 11.5 19.5 14C16.5 15.5 13.5 14.5 12 12Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="rgba(201,136,36,0.18)"
      />
      <circle cx="9.5" cy="9.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

/** Gentle illustrated SVG parchment backdrop used only when WebGL is unavailable. */
function StoryboardBackdrop({ region }: { region: string }) {
  const skyTop =
    region === 'sky' ? '#c8def4' : region === 'forest' ? '#cde2d5' : '#e6eef3';
  const hillBack =
    region === 'forest' ? '#86a690' : region === 'harbor' ? '#b8c4d1' : '#a8b7c4';
  const hillFront =
    region === 'forest' ? '#6c8d74' : region === 'sky' ? '#e5edf4' : '#96a98a';

  return (
    <svg
      viewBox="0 0 1200 720"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    >
      <defs>
        <linearGradient id="ewStorySky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="68%" stopColor="#f9f3e6" />
          <stop offset="100%" stopColor="#ede1c6" />
        </linearGradient>
      </defs>
      <rect width="1200" height="720" fill="url(#ewStorySky)" />
      <circle cx="930" cy="185" r="64" fill="#fff4dc" opacity="0.88" />
      <circle cx="930" cy="185" r="64" fill="none" stroke="#2a201a" strokeOpacity="0.18" strokeDasharray="6 6" />
      <path
        d="M0 440 Q220 350 480 410 T960 390 T1200 430 L1200 720 L0 720 Z"
        fill={hillBack}
        opacity="0.45"
      />
      <path
        d="M0 510 Q300 440 620 500 T1200 475 L1200 720 L0 720 Z"
        fill={hillFront}
        opacity="0.55"
      />
      <path
        d="M0 510 Q300 440 620 500 T1200 475"
        fill="none"
        stroke="#2a201a"
        strokeOpacity="0.22"
        strokeWidth="2"
      />
    </svg>
  );
}

export function CutsceneOverlay({ onSkip }: CutsceneOverlayProps) {
  const activeCutsceneId = useGameStore((s) => s.activeCutsceneId);
  const cutscenePhase = useGameStore((s) => s.cutscenePhase);
  const cutsceneBeatIndex = useGameStore((s) => s.cutsceneBeatIndex);
  const cutsceneAutoAdvance = useGameStore((s) => s.cutsceneAutoAdvance);
  const cutsceneShowIdSub = useGameStore((s) => s.cutsceneShowIdSub);
  const webglFallback = useGameStore((s) => s.webglFallback);

  const requestCutsceneNext = useGameStore((s) => s.requestCutsceneNext);
  const requestCutsceneReplay = useGameStore((s) => s.requestCutsceneReplay);
  const toggleCutsceneAuto = useGameStore((s) => s.toggleCutsceneAuto);
  const toggleCutsceneIdSub = useGameStore((s) => s.toggleCutsceneIdSub);
  const finishCutscene = useGameStore((s) => s.finishCutscene);

  const fallbackDirectorRef = useRef<CutsceneDirector | null>(null);

  // WebGL fallback runner so Story Mode still plays Chapter Card + bilingual beats + TTS without a 3D loop
  useEffect(() => {
    if (!webglFallback || !activeCutsceneId) return;
    const director = new CutsceneDirector();
    fallbackDirectorRef.current = director;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - last) / 1000, 0.001), 0.1);
      last = now;
      director.update(dt, null);
      if (director.isActive()) {
        rafId = requestAnimationFrame(tick);
      }
    };
    director.update(0.016, null);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      director.dispose();
      fallbackDirectorRef.current = null;
    };
  }, [webglFallback, activeCutsceneId]);

  // Keyboard shortcuts while WebGL is absent (engine handles them when WebGL is live)
  useEffect(() => {
    if (!webglFallback || !activeCutsceneId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        fallbackDirectorRef.current?.skip();
        finishCutscene(activeCutsceneId);
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        requestCutsceneNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [webglFallback, activeCutsceneId, finishCutscene, requestCutsceneNext]);

  const def = getCutsceneById(activeCutsceneId);
  if (!def || cutscenePhase === 'idle') return null;

  const beat = def.beats[Math.min(cutsceneBeatIndex, def.beats.length - 1)];
  const speaker = SPEAKER_META[beat.speakerId];

  const handleSkip = () => {
    if (webglFallback && fallbackDirectorRef.current) {
      fallbackDirectorRef.current.skip();
    } else if (onSkip) {
      onSkip();
    } else {
      finishCutscene(def.id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-35 flex flex-col justify-between pointer-events-auto select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${def.chapterLabel}: ${def.titleEn}`}
      data-testid="cutscene-overlay"
      data-cutscene-id={def.id}
      data-cutscene-phase={cutscenePhase}
    >
      {webglFallback && <StoryboardBackdrop region={def.region} />}

      {/* Top slim parchment/sepia letterbox bar with unobtrusive story controls */}
      <div className="relative z-10 h-12 sm:h-14 px-4 sm:px-6 flex items-center justify-between bg-[#2a201a]/78 border-b border-[#f9f3e6]/25 backdrop-blur-[4px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#e8a825] shrink-0" />
          <span className="font-sketch text-sm sm:text-base text-[#f9f3e6] truncate">
            {def.chapterLabel}
          </span>
          <span className="hidden sm:inline text-xs text-[#e8dcc5]/85 truncate">
            · {def.titleEn}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {cutscenePhase === 'playing' && (
            <>
              <button
                type="button"
                onClick={toggleCutsceneAuto}
                title={cutsceneAutoAdvance ? 'Pause auto-advance' : 'Enable auto-advance'}
                aria-label="Toggle auto-advance"
                className={`h-8 px-2.5 rounded-md border text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                  cutsceneAutoAdvance
                    ? 'bg-[#f9f3e6]/92 border-[#f9f3e6]/60 text-[#2a201a]'
                    : 'bg-[#2a201a]/55 border-[#f9f3e6]/30 text-[#f9f3e6]'
                }`}
              >
                {cutsceneAutoAdvance ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span className="hidden sm:inline">Auto</span>
              </button>

              <button
                type="button"
                onClick={toggleCutsceneIdSub}
                title={cutsceneShowIdSub ? 'Hide Indonesian subtitles' : 'Show Indonesian subtitles'}
                aria-label="Toggle Indonesian subtitles"
                className={`h-8 px-2.5 rounded-md border text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                  cutsceneShowIdSub
                    ? 'bg-[#f9f3e6]/92 border-[#f9f3e6]/60 text-[#2a201a]'
                    : 'bg-[#2a201a]/55 border-[#f9f3e6]/30 text-[#f9f3e6]'
                }`}
              >
                <Languages className="w-3 h-3" />
                <span>ID</span>
              </button>

              <button
                type="button"
                onClick={requestCutsceneReplay}
                title="Replay line audio"
                aria-label="Replay line audio"
                className="h-8 px-2.5 rounded-md bg-[#2a201a]/55 hover:bg-[#2a201a]/80 border border-[#f9f3e6]/30 text-[#f9f3e6] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Replay</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleSkip}
            aria-label="Skip cutscene"
            className="h-8 px-3 rounded-md bg-[#e8a825] hover:bg-[#f2b83a] text-[#2a201a] text-xs font-bold flex items-center gap-1 cursor-pointer shadow-sm"
          >
            <span>Skip</span>
            <SkipForward className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Center Stage: Opening Chapter Card OR open live 3D frame */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-4">
        {cutscenePhase === 'chapter_card' && (
          <button
            type="button"
            onClick={requestCutsceneNext}
            aria-label="Begin chapter scene"
            className="relative w-full max-w-md px-8 py-9 rounded-xl bg-[#f9f3e6]/94 border-[1.5px] border-[#2a201a]/55 shadow-[0_18px_48px_rgba(42,32,26,0.28)] text-center cursor-pointer animate-ew-in"
          >
            <CornerFlourish className="absolute top-2 left-2" />
            <CornerFlourish className="absolute top-2 right-2 -scale-x-100" />
            <CornerFlourish className="absolute bottom-2 left-2 -scale-y-100" />
            <CornerFlourish className="absolute bottom-2 right-2 scale-[-1]" />

            <div className="font-sketch text-xs sm:text-sm uppercase tracking-[0.18em] text-[#6b5139]">
              {def.chapterLabel} · {def.chapterLabelId}
            </div>
            <div className="sketch-rule my-3 mx-auto w-28" />
            <h2 className="font-sketch font-bold text-2xl sm:text-3xl text-[#2a201a] leading-snug">
              {def.titleEn}
            </h2>
            <p className="mt-1.5 text-sm font-medium text-[#5c4938]">
              {def.titleId}
            </p>
            <p className="mt-4 text-[11px] uppercase tracking-wider text-[#7b6752]">
              Tap or press Space to continue
            </p>
          </button>
        )}
      </div>

      {/* Bottom slim parchment/sepia letterbox bar + centered subtitle card */}
      <div className="relative z-10 pb-3 pt-2 px-4 sm:px-6 bg-[#2a201a]/78 border-t border-[#f9f3e6]/25 backdrop-blur-[4px]">
        {cutscenePhase === 'playing' ? (
          <div className="max-w-3xl mx-auto">
            <div
              role="button"
              tabIndex={0}
              onClick={requestCutsceneNext}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  requestCutsceneNext();
                }
              }}
              aria-label="Advance to next line"
              className="rounded-xl bg-[#f9f3e6]/95 border border-[#2a201a]/30 px-4 sm:px-5 py-3 shadow-[0_8px_24px_rgba(42,32,26,0.22)] cursor-pointer hover:bg-[#fdf9f0] transition-colors"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full shrink-0 border border-[#2a201a]/25"
                    style={{ backgroundColor: speaker.accentHex }}
                  />
                  <span className="text-xs font-bold text-[#2a201a]">
                    {speaker.name}
                  </span>
                  <span className="text-[11px] text-[#6b5139]">
                    · {speaker.titleEn}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {def.beats.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all ${
                        i === cutsceneBeatIndex
                          ? 'w-4 bg-[#2a201a]'
                          : i < cutsceneBeatIndex
                            ? 'w-1.5 bg-[#2a201a]/55'
                            : 'w-1.5 bg-[#2a201a]/20'
                      }`}
                    />
                  ))}
                  <ChevronRight className="w-4 h-4 text-[#5c4938] ml-0.5" />
                </div>
              </div>

              <p className="text-sm sm:text-base font-semibold text-[#2a201a] leading-snug">
                {beat.en}
              </p>
              {cutsceneShowIdSub && (
                <p className="mt-1 text-xs sm:text-sm text-[#5c4938] leading-snug">
                  {beat.id}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="h-6 flex items-center justify-center text-[11px] tracking-wider uppercase text-[#e8dcc5]/80">
            Sketchbook Story · Esc to Skip
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import { EnglishWorldEngine } from './engine/gameEngine';
import { REGIONS, type RegionId } from './engine/terrain';
import { createPaperGrainDataUrl } from './engine/textures';
import { useGameStore } from './store/gameStore';
import { TitleScreen } from './components/TitleScreen';
import { HudOverlay } from './components/HudOverlay';
import { DialogueQuizModal } from './components/DialogueQuizModal';
import { JournalModal } from './components/JournalModal';
import { WorldMapModal } from './components/WorldMapModal';
import { SettingsModal } from './components/SettingsModal';
import { PauseModal } from './components/PauseModal';
import { WardrobePanel } from './components/WardrobePanel';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { FallbackLearningView } from './components/FallbackLearningView';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<EnglishWorldEngine | null>(null);

  const screen = useGameStore((s) => s.screen);
  const toasts = useGameStore((s) => s.toasts);
  const webglFallback = useGameStore((s) => s.webglFallback);
  const activeCutsceneId = useGameStore((s) => s.activeCutsceneId);
  const setScreen = useGameStore((s) => s.setScreen);
  const dismissToast = useGameStore((s) => s.dismissToast);
  const setWebglFallback = useGameStore((s) => s.setWebglFallback);
  const paperGrainUrl = useMemo(() => createPaperGrainDataUrl(), []);

  // Respect ?autostart=1 for instant entry into gameplay
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setScreen('playing');
    } else {
      document.body.dataset.state = 'title';
    }
  }, [setScreen]);

  // Auto-dismiss oldest transient toast notification
  useEffect(() => {
    if (toasts.length === 0) return;
    const oldest = toasts[0];
    const id = window.setTimeout(() => dismissToast(oldest.id), 3400);
    return () => window.clearTimeout(id);
  }, [toasts, dismissToast]);

  // Mount WebGL renderer once inside isolated empty div ref
  useEffect(() => {
    if (!mountRef.current) return;
    try {
      const engine = new EnglishWorldEngine(mountRef.current);
      engineRef.current = engine;
      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch {
      setWebglFallback(true);
    }
  }, [setWebglFallback]);

  const handleStart = () => {
    setScreen('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const handleFastTravel = (region: RegionId) => {
    const info = REGIONS[region];
    engineRef.current?.teleportTo(info.center.x, info.center.y, info.center.z, info.spawnYaw);
  };

  const handleReplayCutscene = (id: string) => {
    if (engineRef.current) {
      engineRef.current.replayCutscene(id);
    } else {
      useGameStore.getState().startCutscene(id, true);
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-hidden={webglFallback}
      />

      {webglFallback ? (
        <FallbackLearningView />
      ) : (
        <>
          {screen === 'title' && <TitleScreen onStart={handleStart} />}
          {screen !== 'title' && !activeCutsceneId && (
            <HudOverlay
              onInteract={() => engineRef.current?.triggerInteract()}
              onJump={() => engineRef.current?.triggerJump()}
              onVirtualMove={(x, z) => engineRef.current?.setVirtualMove(x, z)}
              onVirtualSprint={(active) => engineRef.current?.setVirtualSprint(active)}
            />
          )}
        </>
      )}

      {/* Educational, Wardrobe & System Modals */}
      <WardrobePanel />
      <DialogueQuizModal />
      <JournalModal onReplayCutscene={handleReplayCutscene} />
      <WorldMapModal onFastTravel={handleFastTravel} />
      <SettingsModal />
      <PauseModal />
      <CutsceneOverlay onSkip={() => engineRef.current?.skipCutscene()} />

      {/* Subtle procedural cold-press sketchbook paper grain & soft sepia vignette */}
      <div className="sketch-vignette" aria-hidden="true" />
      {paperGrainUrl && (
        <div
          className="sketch-paper-overlay"
          style={{ backgroundImage: `url(${paperGrainUrl})` }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

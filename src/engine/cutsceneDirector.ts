import * as THREE from 'three';
import {
  groundHeightAt,
  isPointBlocked,
  NPC_PLACEMENTS,
  SKY_ISLAND_Y,
  WORLD_COLLIDERS,
} from './terrain';
import {
  easeInOutCubic,
  getCutsceneById,
  getReadingDurationMs,
  SPEAKER_META,
  type CutsceneBeat,
  type CutsceneDef,
  type CutsceneEmote,
} from '../data/cutscenes';
import { soundEngine } from '../audio/soundEngine';
import { speechEngine } from '../audio/speechEngine';
import { useGameStore } from '../store/gameStore';
import type { ChibiRig } from '../world/models';

// Module-scope zero-GC scratch vectors
const _anchor = new THREE.Vector3();
const _playerVec = new THREE.Vector3();
const _camStart = new THREE.Vector3();
const _camEnd = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();

const MIN_BEAT_DISPLAY_MS = 2500;
const DUCK_MUSIC_FACTOR = 0.35;

export interface CutsceneContext {
  playerPos: THREE.Vector3;
  getNpcRig: (npcId: string) => ChibiRig | undefined;
  spawnSparkles: (x: number, y: number, z: number, count: number, power?: number) => void;
}

/**
 * Pure camera ground & building-wall obstruction guard.
 * Clamps camera height above terrain and nudges it smoothly away from solid
 * walls/pillars so cutscene angles never clip underground or inside geometry.
 */
export function clampCutsceneCamera(
  pos: THREE.Vector3,
  lookAt: THREE.Vector3,
  refY: number,
): void {
  const onSky = refY >= SKY_ISLAND_Y - 2.5;

  // Keep camera above local ground (or Sky Island deck)
  const gY = groundHeightAt(pos.x, pos.z, Math.max(refY, pos.y - 2));
  const minY = gY + 1.35;
  if (pos.y < minY) {
    pos.y = minY;
  }

  // Push outside circular colliders (pillars, fountain, windmill, trees)
  for (let i = 0; i < WORLD_COLLIDERS.length; i++) {
    const col = WORLD_COLLIDERS[i];
    if (Boolean(col.onSkyIsland) !== onSky) continue;
    const dx = pos.x - col.x;
    const dz = pos.z - col.z;
    const minDist = col.radius + 0.9;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist && pos.y < refY + 7.5) {
      const d = Math.sqrt(dSq) || 0.001;
      pos.x = col.x + (dx / d) * minDist;
      pos.z = col.z + (dz / d) * minDist;
    }
  }

  // Gentle pull-in toward lookAt if camera sits inside a solid building box
  if (!onSky && pos.y < refY + 7.2 && isPointBlocked(pos.x, pos.z, false, 0.35)) {
    for (let step = 1; step <= 6; step++) {
      const f = 1 - step * 0.14;
      const testX = lookAt.x + (pos.x - lookAt.x) * f;
      const testZ = lookAt.z + (pos.z - lookAt.z) * f;
      if (!isPointBlocked(testX, testZ, false, 0.3)) {
        pos.x = testX;
        pos.z = testZ;
        break;
      }
    }
    // Elevate slightly above roofline if still tight
    if (isPointBlocked(pos.x, pos.z, false, 0.25)) {
      pos.y = Math.max(pos.y, refY + 4.8);
    }
  }
}

export class CutsceneDirector {
  private activeDef: CutsceneDef | null = null;
  private phase: 'idle' | 'chapter_card' | 'playing' = 'idle';
  private beatIndex = 0;
  private phaseElapsedMs = 0;
  private beatElapsedMs = 0;
  private ttsDone = false;
  private ttsActive = false;
  private fallbackMs = 4500;
  private lastAdvanceSeq = 0;
  private lastReplaySeq = 0;
  private activeEmoteNpc: ChibiRig | null = null;
  private activeEmote: CutsceneEmote = 'idle';
  private activeEmoteTime = 0;
  private sparkleCooldown = 0;
  private reducedMotion = false;
  private returnBlendTimer = 0;
  private lastSeenId: string | null = null;

  constructor() {
    this.detectReducedMotion();
  }

  private detectReducedMotion(): void {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    try {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      this.reducedMotion = false;
    }
  }

  public isActive(): boolean {
    return this.activeDef !== null;
  }

  public isReturning(): boolean {
    return this.returnBlendTimer > 0;
  }

  public syncWithStore(ctx: CutsceneContext | null): void {
    const store = useGameStore.getState();

    // Detect newly started cutscene
    if (store.activeCutsceneId && store.activeCutsceneId !== this.lastSeenId) {
      const def = getCutsceneById(store.activeCutsceneId);
      if (def) {
        this.begin(def, store.cutsceneAdvanceSeq, store.cutsceneReplaySeq);
      }
    }

    // Detect external close/skip/reset
    if (!store.activeCutsceneId && this.activeDef) {
      this.cleanup(true);
    }

    // Handle explicit user Next Line signal (Space / Enter / tap)
    if (this.activeDef && store.cutsceneAdvanceSeq !== this.lastAdvanceSeq) {
      this.lastAdvanceSeq = store.cutsceneAdvanceSeq;
      if (this.phase === 'chapter_card') {
        this.enterBeat(0, ctx);
      } else if (this.phase === 'playing') {
        this.advanceBeat(ctx);
      }
    }

    // Handle explicit user Replay Line audio signal
    if (this.activeDef && store.cutsceneReplaySeq !== this.lastReplaySeq) {
      this.lastReplaySeq = store.cutsceneReplaySeq;
      if (this.phase === 'playing') {
        const beat = this.activeDef.beats[this.beatIndex];
        if (beat) this.speakBeat(beat);
      }
    }
  }

  private begin(def: CutsceneDef, advanceSeq: number, replaySeq: number): void {
    this.detectReducedMotion();
    this.activeDef = def;
    this.lastSeenId = def.id;
    this.phase = 'chapter_card';
    this.beatIndex = 0;
    this.phaseElapsedMs = 0;
    this.beatElapsedMs = 0;
    this.lastAdvanceSeq = advanceSeq;
    this.lastReplaySeq = replaySeq;
    this.returnBlendTimer = 0;
    this.sparkleCooldown = 0;
    speechEngine.stop();
    soundEngine.setMusicDucking(DUCK_MUSIC_FACTOR);
    useGameStore.getState().setCutscenePhase('chapter_card');
    useGameStore.getState().setCutsceneBeatIndex(0);
  }

  private enterBeat(index: number, ctx: CutsceneContext | null): void {
    if (!this.activeDef) return;
    if (index >= this.activeDef.beats.length) {
      this.complete();
      return;
    }

    this.resetActiveEmote();
    this.phase = 'playing';
    this.beatIndex = index;
    this.beatElapsedMs = 0;
    this.sparkleCooldown = 0;

    const beat = this.activeDef.beats[index];
    this.fallbackMs = getReadingDurationMs(beat.en, beat.durationMs);
    this.ttsDone = false;
    this.ttsActive = false;

    const store = useGameStore.getState();
    store.setCutscenePhase('playing');
    store.setCutsceneBeatIndex(index);

    // Attach emote to speaking NPC (or fallback anchor NPC during celebration)
    if (ctx) {
      const meta = SPEAKER_META[beat.speakerId];
      const emoteNpcId = meta.npcId ?? (beat.emote === 'celebrate' ? this.activeDef.anchorNpcId : undefined);
      if (emoteNpcId && beat.emote) {
        this.activeEmoteNpc = ctx.getNpcRig(emoteNpcId) ?? null;
        this.activeEmote = beat.emote;
        this.activeEmoteTime = 0;
      }
      if (beat.sparkleBurst) {
        this.triggerSparkles(ctx);
      }
    }

    this.speakBeat(beat);
  }

  private speakBeat(beat: CutsceneBeat): void {
    speechEngine.stop();
    const store = useGameStore.getState();
    const meta = SPEAKER_META[beat.speakerId];

    // If muted or zero volume, immediately mark TTS done and let reading timer govern cleanly
    if (store.muted || store.volume <= 0.01) {
      this.ttsDone = true;
      this.ttsActive = false;
      return;
    }

    const expectedBeat = this.beatIndex;
    const expectedId = this.activeDef?.id ?? null;

    const res = speechEngine.speak({
      text: beat.en,
      lang: 'en-US',
      gender: meta.gender,
      npcId: meta.npcId,
      volume: Math.min(1, store.volume),
      onStart: () => {
        if (this.activeDef?.id === expectedId && this.beatIndex === expectedBeat) {
          this.ttsActive = true;
        }
      },
      onEnd: () => {
        if (this.activeDef?.id === expectedId && this.beatIndex === expectedBeat) {
          this.ttsActive = false;
          this.ttsDone = true;
        }
      },
    });

    if (!res.ok) {
      // Unsupported, blocked, or strict non-female filter declined: never stall
      this.ttsActive = false;
      this.ttsDone = true;
    }
  }

  private advanceBeat(ctx: CutsceneContext | null): void {
    if (!this.activeDef) return;
    this.enterBeat(this.beatIndex + 1, ctx);
  }

  private complete(): void {
    const id = this.activeDef?.id;
    this.cleanup(true);
    useGameStore.getState().finishCutscene(id);
  }

  public skip(): void {
    if (!this.activeDef) return;
    this.complete();
  }

  private cleanup(blendReturn: boolean): void {
    speechEngine.stop();
    soundEngine.setMusicDucking(1.0);
    this.resetActiveEmote();
    this.activeDef = null;
    this.lastSeenId = null;
    this.phase = 'idle';
    this.beatIndex = 0;
    this.phaseElapsedMs = 0;
    this.beatElapsedMs = 0;
    this.ttsDone = false;
    this.ttsActive = false;
    this.returnBlendTimer = blendReturn ? 0.9 : 0;
  }

  private resetActiveEmote(): void {
    if (this.activeEmoteNpc) {
      this.activeEmoteNpc.rightArm.rotation.x = 0;
      this.activeEmoteNpc.rightArm.rotation.z = 0;
      this.activeEmoteNpc.leftArm.rotation.x = 0;
      this.activeEmoteNpc.leftArm.rotation.z = 0;
      this.activeEmoteNpc.bodyPivot.rotation.x = 0;
    }
    this.activeEmoteNpc = null;
    this.activeEmote = 'idle';
    this.activeEmoteTime = 0;
  }

  private triggerSparkles(ctx: CutsceneContext): void {
    ctx.spawnSparkles(ctx.playerPos.x, ctx.playerPos.y + 1.4, ctx.playerPos.z, 12, 1.8);
    if (!this.activeDef) return;
    const npcRig = ctx.getNpcRig(this.activeDef.anchorNpcId);
    if (npcRig) {
      ctx.spawnSparkles(
        npcRig.root.position.x,
        npcRig.root.position.y + 1.5,
        npcRig.root.position.z,
        14,
        2.0,
      );
    }
  }

  private updateNpcEmote(dt: number): void {
    if (!this.activeEmoteNpc) return;
    this.activeEmoteTime += dt;
    const t = this.activeEmoteTime;
    const rig = this.activeEmoteNpc;

    if (this.activeEmote === 'wave') {
      rig.rightArm.rotation.x = -2.45;
      rig.rightArm.rotation.z = -0.35 + Math.sin(t * 7.5) * 0.28;
      rig.bodyPivot.position.y = Math.abs(Math.sin(t * 3.8)) * 0.04;
    } else if (this.activeEmote === 'bow') {
      const bowCurve = Math.sin(Math.min(1, t / 2.2) * Math.PI);
      rig.bodyPivot.rotation.x = bowCurve * 0.34;
      rig.leftArm.rotation.x = bowCurve * -0.35;
      rig.rightArm.rotation.x = bowCurve * -0.35;
    } else if (this.activeEmote === 'celebrate') {
      rig.leftArm.rotation.x = -2.75 + Math.sin(t * 8.0) * 0.18;
      rig.rightArm.rotation.x = -2.75 + Math.cos(t * 8.0) * 0.18;
      rig.leftArm.rotation.z = 0.28;
      rig.rightArm.rotation.z = -0.28;
      rig.bodyPivot.position.y = Math.abs(Math.sin(t * 6.2)) * 0.14;
    } else {
      rig.bodyPivot.rotation.x *= Math.max(0, 1 - 6 * dt);
    }
  }

  /** Advances timers, TTS fallback logic, emotes, and sparkles each frame. */
  public update(dt: number, ctx: CutsceneContext | null): void {
    if (this.returnBlendTimer > 0) {
      this.returnBlendTimer = Math.max(0, this.returnBlendTimer - dt);
    }

    this.syncWithStore(ctx);
    if (!this.activeDef) return;

    const dtMs = dt * 1000;
    const store = useGameStore.getState();

    if (this.phase === 'chapter_card') {
      this.phaseElapsedMs += dtMs;
      if (this.phaseElapsedMs >= this.activeDef.chapterCardMs) {
        this.enterBeat(0, ctx);
      }
      return;
    }

    this.beatElapsedMs += dtMs;
    this.updateNpcEmote(dt);

    const beat = this.activeDef.beats[this.beatIndex];
    if (!beat) {
      this.complete();
      return;
    }

    if (beat.sparkleBurst && ctx) {
      this.sparkleCooldown -= dt;
      if (this.sparkleCooldown <= 0) {
        this.sparkleCooldown = 1.45;
        this.triggerSparkles(ctx);
      }
    }

    if (store.cutsceneAutoAdvance) {
      const minMet = this.beatElapsedMs >= MIN_BEAT_DISPLAY_MS;
      const timerExpired = this.beatElapsedMs >= this.fallbackMs;
      // Advance once both min time + TTS end complete, or fallback reading timer expires (never hang)
      const safetyHardCap = this.beatElapsedMs >= Math.max(this.fallbackMs + 2800, 7500);
      if ((minMet && this.ttsDone && timerExpired) || (minMet && this.ttsDone && !this.ttsActive) || safetyHardCap) {
        // When TTS plays briskly (< fallbackMs), wait briefly for readability; when muted, wait fallbackMs
        if (store.muted || store.volume <= 0.01) {
          if (timerExpired) this.advanceBeat(ctx);
        } else if ((minMet && this.ttsDone) || safetyHardCap) {
          this.advanceBeat(ctx);
        }
      }
    }
  }

  /** Computes the live-anchored camera position & look-at target for the current beat. */
  public sampleCamera(
    ctx: CutsceneContext,
    outPos: THREE.Vector3,
    outLook: THREE.Vector3,
  ): boolean {
    if (!this.activeDef) return false;
    const beat =
      this.phase === 'playing'
        ? this.activeDef.beats[this.beatIndex]
        : this.activeDef.beats[0];
    if (!beat) return false;

    // Resolve live anchor coordinates directly from the speaking/primary NPC rig
    const meta = SPEAKER_META[beat.speakerId];
    const targetNpcId = meta.npcId ?? this.activeDef.anchorNpcId;
    const npcRig = ctx.getNpcRig(targetNpcId) ?? ctx.getNpcRig(this.activeDef.anchorNpcId);
    if (npcRig) {
      _anchor.copy(npcRig.root.position);
    } else {
      const placement = NPC_PLACEMENTS.find((n) => n.id === this.activeDef!.anchorNpcId);
      const y = placement?.region === 'sky' ? SKY_ISLAND_Y : 0;
      _anchor.set(placement?.position.x ?? 0, y, placement?.position.z ?? 0);
    }

    const totalMs = Math.max(MIN_BEAT_DISPLAY_MS, this.fallbackMs);
    const rawT =
      this.phase === 'chapter_card' ? 0 : Math.min(1, this.beatElapsedMs / totalMs);
    const easedT = easeInOutCubic(rawT);
    const motionScale = this.reducedMotion ? 0.2 : 1.0;

    const sOff = beat.cameraOffsetFromTarget;
    const eOff = beat.cameraOffsetEnd ?? sOff;

    _camStart.set(_anchor.x + sOff.x, _anchor.y + sOff.y, _anchor.z + sOff.z);
    _camEnd.set(
      _anchor.x + sOff.x + (eOff.x - sOff.x) * motionScale,
      _anchor.y + sOff.y + (eOff.y - sOff.y) * motionScale,
      _anchor.z + sOff.z + (eOff.z - sOff.z) * motionScale,
    );
    _desiredPos.lerpVectors(_camStart, _camEnd, easedT);

    // Compute look-at target based on mode
    const lOff = beat.lookAtOffset ?? { x: 0, y: 1.3, z: 0 };
    if (beat.lookAtMode === 'player_and_target') {
      _playerVec.copy(ctx.playerPos);
      const dist = _playerVec.distanceTo(_anchor);
      if (dist <= 16) {
        _desiredLook.lerpVectors(_anchor, _playerVec, 0.34);
        _desiredLook.y = Math.max(_anchor.y, _playerVec.y) + lOff.y;
      } else {
        _desiredLook.set(_anchor.x + lOff.x, _anchor.y + lOff.y, _anchor.z + lOff.z);
      }
    } else if (beat.lookAtMode === 'target_high' || beat.lookAtMode === 'landmark') {
      _desiredLook.set(_anchor.x + lOff.x, _anchor.y + lOff.y, _anchor.z + lOff.z);
    } else {
      _desiredLook.set(_anchor.x + lOff.x, _anchor.y + lOff.y, _anchor.z + lOff.z);
    }

    // Clamp cleanly against ground and solid world colliders
    clampCutsceneCamera(_desiredPos, _desiredLook, _anchor.y);

    outPos.copy(_desiredPos);
    outLook.copy(_desiredLook);
    return true;
  }

  public dispose(): void {
    this.cleanup(false);
  }
}

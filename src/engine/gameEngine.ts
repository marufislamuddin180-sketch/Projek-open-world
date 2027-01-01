import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  groundHeightAt,
  mainlandGroundHeightAt,
  clampPlayerPosition,
  resolveSafeSavedPosition,
  detectRegion,
  NPC_PLACEMENTS,
  PORTALS,
  STUDY_BEACONS,
  SKY_ISLAND_Y,
  type RegionId,
} from './terrain';
import {
  probeWebGL,
  GRAPHICS_PRESETS,
  createFpsMonitor,
  recordFrameTime,
  wetnessToRoughness,
  type GraphicsPreset,
  type WeatherMode,
} from './webglGuard';
import { createTextureLibrary } from './textures';
import { createSketchInkEdgePass } from './shaders';
import { buildWorld, type WorldRefs } from '../world/buildWorld';
import { buildChibiCharacter, type ChibiRig } from '../world/models';
import { soundEngine } from '../audio/soundEngine';
import { CutsceneDirector, type CutsceneContext } from './cutsceneDirector';
import { useGameStore, type ActivePrompt } from '../store/gameStore';
import type { PlayerAppearance } from '../data/cosmeticsData';

// Module-scope zero-GC scratch objects
const _moveDir = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _fogTarget = new THREE.Color();
// Sketchbook watercolor weather palette: warm cream sunny, pastel misty blue cloudy, slate wash rainy
const _fogSunny = new THREE.Color(0xdce8f0);
const _fogCloudy = new THREE.Color(0xb8cde3);
const _fogRainy = new THREE.Color(0x6c7c8d);
const _sunSunny = new THREE.Color(0xfff4dc);
const _sunCloudy = new THREE.Color(0xdbe8f7);
const _sunRainy = new THREE.Color(0xa2b6ca);

export class EnglishWorldEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private sobelPass: ShaderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;
  private texLib: ReturnType<typeof createTextureLibrary>;
  private world: WorldRefs;
  private player: ChibiRig;

  private isSoftwareGl: boolean;
  private frameId = 0;
  private isTimeoutFrame = false;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsed = 0;
  private telemetryTimer = 0;
  private savePosTimer = 0;
  private lastSavedX = 0;
  private lastSavedZ = 10;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private pmremTimer: number | null = null;
  private pmremRT: THREE.WebGLRenderTarget | null = null;
  private resizeObserver: ResizeObserver | null = null;

  // Player kinematics
  private px = 0;
  private py = 0;
  private pz = 10;
  private vx = 0;
  private vy = 0;
  private vz = 0;
  private yaw = Math.PI; // Facing north (-Z) toward fountain, stairway & Sky Island
  private onGround = true;
  private onSkyIsland = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private walkPhase = 0;
  private footstepAccum = 0;
  private squashX = 1;
  private squashY = 1;
  private jumpAnticipationTimer = 0;
  private prevBodyY = 0;
  private portalCooldown = 0;
  private lastAppearanceSig = '';

  // Camera rig
  private camYaw = 0;
  private camPitch = 0.34;
  private camDist = 11.2;
  private wardrobeOrbitYaw = 0.28;
  private currentCamPos = new THREE.Vector3(0, 6.2, 22);
  private currentLookAt = new THREE.Vector3(0, 2.2, -10);
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Weather & adaptive FPS
  private rainFactor = 0;
  private cloudCover = 0.22;
  private autoWeatherTimer = 0;
  private fpsMonitor = createFpsMonitor();
  private activePreset: GraphicsPreset = 'high';
  private lastPromptKey = '';

  // Unified Input State
  private keys = new Set<string>();
  private virtualMove = { x: 0, z: 0 };
  private virtualSprint = false;
  private unsubscribeStore: () => void;
  private cutsceneDirector = new CutsceneDirector();
  private cutsceneCtx: CutsceneContext | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    const caps = probeWebGL();
    this.isSoftwareGl = caps.isSoftwareGl;

    if (!caps.supported) {
      useGameStore.getState().setWebglFallback(true);
      throw new Error('WebGL unavailable');
    }

    const store = useGameStore.getState();
    this.activePreset = store.graphicsPreset;
    const presetCfg = GRAPHICS_PRESETS[this.activePreset];
    store.setIsSoftwareGl(this.isSoftwareGl);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('gpu-glass', !this.isSoftwareGl);
    }

    // 1. Renderer setup with ACESFilmicToneMapping & calibrated exposure
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, presetCfg.dprCap),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && presetCfg.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    container.appendChild(this.renderer.domElement);

    // 2. Scene, Horizon-Matched Fog & Camera
    this.scene = new THREE.Scene();
    this.scene.background = _fogSunny.clone();
    this.scene.environmentIntensity = 0.28;
    this.fog = new THREE.FogExp2(0xdce8f0, 0.0048);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.25, 340);
    this.camera.position.copy(this.currentCamPos);

    // 3. Watercolor Warm-Cream / Cool-Slate-Lavender Studio Outdoor Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xb8d4f0, 0x55647c, 0.66);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4dc, 1.56);
    this.sunLight.position.set(32, 40, -24);
    this.sunLight.castShadow = !this.isSoftwareGl && presetCfg.shadows;
    this.sunLight.shadow.mapSize.set(presetCfg.shadowMapSize, presetCfg.shadowMapSize);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 120;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xdce8fa, 0.34);
    this.rimLight.position.set(-22, 18, 28);
    this.scene.add(this.rimLight);

    // 4. Procedural PBR Texture Library (max anisotropy for sharp grazing angles)
    const maxAniso = this.isSoftwareGl ? 2 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.texLib = createTextureLibrary(maxAniso);

    // 5. Build Living World & sync discovered study beacons
    this.world = buildWorld(this.scene, this.texLib, this.isSoftwareGl);
    for (const bid of store.discoveredBeacons) {
      this.world.setBeaconDiscovered(bid, true);
    }

    // Restore saved player transform safely (re-centers if inside a new collider or border)
    if (store.savedPlayerPos) {
      const safe = resolveSafeSavedPosition(store.savedPlayerPos);
      this.px = safe.x;
      this.pz = safe.z;
      this.onSkyIsland = safe.onSkyIsland;
      this.py = safe.y;
      this.lastSavedX = this.px;
      this.lastSavedZ = this.pz;
      if (safe.recentered) {
        store.showToast('Returned safely to Harmony Village', 'Kembali aman ke Desa Harmoni');
      }
    }
    if (store.savedPlayerYaw !== null) {
      this.yaw = store.savedPlayerYaw;
      this.camYaw = store.savedPlayerYaw + Math.PI;
    }

    // 6. Build Anime Chibi Player from saved appearance & apply initial sketchbook tier
    this.world.sketchUniforms.sketchTierUniform.value = presetCfg.hatchTier;
    this.world.setNpcOutlinesVisible(true);
    this.world.setWorldOutlinesVisible(presetCfg.outlines === 'all');
    this.player = this.createPlayerRig(store.appearance, true);
    this.lastAppearanceSig = JSON.stringify(store.appearance);
    this.scene.add(this.player.root);
    this.cutsceneCtx = {
      playerPos: this.player.root.position,
      getNpcRig: (npcId) => this.world.npcs.get(npcId),
      spawnSparkles: (x, y, z, count, power) => this.world.spawnDust(x, y, z, count, power),
    };

    // 7. Post-Processing Pipeline (selective UnrealBloomPass + OutputPass on GPU)
    if (!this.isSoftwareGl) {
      this.setupComposer(width, height, presetCfg);
    }

    // 8. Deferred RoomEnvironment PMREM baked asynchronously after mount
    this.pmremTimer = window.setTimeout(() => {
      if (this.disposed) return;
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        this.pmremRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
        this.scene.environment = this.pmremRT.texture;
        pmrem.dispose();
      } catch {
        // Ignore if context lost
      }
    }, 120);

    // Pre-warm shaders once on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Sync initial audio settings & store listener
    soundEngine.setSettings(store.muted, store.volume, store.musicEnabled);
    this.unsubscribeStore = useGameStore.subscribe((state, prev) => {
      if (state.graphicsPreset !== prev.graphicsPreset) {
        this.applyGraphicsPreset(state.graphicsPreset);
      }
      if (state.appearance !== prev.appearance) {
        const sig = JSON.stringify(state.appearance);
        if (sig !== this.lastAppearanceSig) {
          this.lastAppearanceSig = sig;
          this.rebuildPlayerRig(state.appearance);
        }
      }
      if (state.wardrobeOpen && !prev.wardrobeOpen) {
        this.wardrobeOrbitYaw = 0.28;
        this.keys.clear();
        this.virtualMove.x = 0;
        this.virtualMove.z = 0;
        this.virtualSprint = false;
        this.snapWardrobeCamera();
      }
      if (
        state.muted !== prev.muted ||
        state.volume !== prev.volume ||
        state.musicEnabled !== prev.musicEnabled
      ) {
        soundEngine.setSettings(state.muted, state.volume, state.musicEnabled);
      }
      if (state.discoveredBeacons !== prev.discoveredBeacons) {
        const setNow = new Set(state.discoveredBeacons);
        for (const b of STUDY_BEACONS) {
          this.world.setBeaconDiscovered(b.id, setNow.has(b.id));
        }
      }
    });

    this.bindEvents();
    this.exposeDebugAttributes();
    this.lastTimestamp = performance.now();
    this.loop(this.lastTimestamp);
  }

  private setupComposer(width: number, height: number, cfg: (typeof GRAPHICS_PRESETS)[GraphicsPreset]): void {
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Guardrail 4: soft sepia Sobel corner-ink pass placed BEFORE UnrealBloomPass
    this.sobelPass = createSketchInkEdgePass(width, height);
    this.sobelPass.enabled = cfg.sobelInk;
    this.composer.addPass(this.sobelPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
      cfg.bloomStrength,
      0.42,
      0.86,
    );
    this.bloomPass.enabled = cfg.bloom && !useGameStore.getState().autoBloomDisabled;
    this.composer.addPass(this.bloomPass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);
  }

  private applyGraphicsPreset(preset: GraphicsPreset): void {
    this.activePreset = preset;
    const cfg = GRAPHICS_PRESETS[preset];
    const scale = this.fpsMonitor.dprScale;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, cfg.dprCap) * scale,
    );

    const shadowOn = !this.isSoftwareGl && cfg.shadows;
    this.renderer.shadowMap.enabled = shadowOn;
    this.sunLight.castShadow = shadowOn;
    if (shadowOn && this.sunLight.shadow.mapSize.x !== cfg.shadowMapSize) {
      this.sunLight.shadow.mapSize.set(cfg.shadowMapSize, cfg.shadowMapSize);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }

    if (this.sobelPass) {
      this.sobelPass.enabled = cfg.sobelInk;
    }
    if (this.bloomPass) {
      this.bloomPass.strength = cfg.bloomStrength;
      this.bloomPass.enabled = cfg.bloom && !this.fpsMonitor.steppedDownBloom;
    }

    this.world.sketchUniforms.sketchTierUniform.value = cfg.hatchTier;
    // Character sepia outlines stay crisp across High / Medium / Low; world outlines toggle on Low
    this.player.setOutlinesVisible(true);
    this.world.setNpcOutlinesVisible(true);
    this.world.setWorldOutlinesVisible(cfg.outlines === 'all');
    this.handleResize();
  }

  private createPlayerRig(appearance: PlayerAppearance, outlinesVisible: boolean): ChibiRig {
    const rig = buildChibiCharacter({
      outfitColor: appearance.outfitColor,
      hairColor: appearance.hairColor,
      accentColor: appearance.cloakColor,
      skinToneHex: appearance.skinTone,
      eyeColorHex: '#2e62b5',
      hairStyle: appearance.hairStyle,
      backpackStyle: appearance.backpackStyle,
      accessory: appearance.accessory,
      isPlayer: true,
      outlinesVisible,
      timeUniform: this.world.timeUniform,
      sunDirUniform: this.world.sunDirUniform,
      sketchUniforms: this.world.sketchUniforms,
      contactShadowTex: this.texLib.contactShadow,
    });
    rig.root.position.set(this.px, this.py, this.pz);
    rig.root.rotation.y = this.yaw;
    return rig;
  }

  private rebuildPlayerRig(appearance: PlayerAppearance): void {
    const oldRig = this.player;
    const prevPos = oldRig.root.position.clone();
    const prevRotY = oldRig.root.rotation.y;
    const prevScale = oldRig.bodyPivot.scale.clone();
    this.scene.remove(oldRig.root);
    oldRig.dispose();

    this.player = this.createPlayerRig(appearance, true);
    this.player.root.position.copy(prevPos);
    this.player.root.rotation.y = prevRotY;
    this.player.bodyPivot.scale.copy(prevScale);
    this.scene.add(this.player.root);
    if (this.cutsceneCtx) {
      this.cutsceneCtx.playerPos = this.player.root.position;
    }
    if (!useGameStore.getState().wardrobeOpen) {
      this.world.spawnDust(this.px, this.py + 0.4, this.pz, 6, 0.9);
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    // Prevent page scrolling for game keys
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    soundEngine.unlock();
    const store = useGameStore.getState();

    // Handle title screen Enter/Space start
    if (store.screen === 'title' && (code === 'Enter' || code === 'Space')) {
      store.setScreen('playing');
      return;
    }

    // Cutscene keyboard controls: Esc skips, Space/Enter advances line
    if (store.activeCutsceneId) {
      if (code === 'Escape') {
        this.cutsceneDirector.skip();
      } else if (code === 'Space' || code === 'Enter') {
        store.requestCutsceneNext();
      }
      return;
    }

    // Handle Pause toggle
    if (code === 'Escape' || code === 'KeyP') {
      if (store.activeNpcId) {
        store.setActiveNpcId(null);
      } else if (store.journalOpen) {
        store.setJournalOpen(false);
      } else if (store.mapOpen) {
        store.setMapOpen(false);
      } else if (store.wardrobeOpen) {
        store.setWardrobeOpen(false);
      } else if (store.settingsOpen) {
        store.setSettingsOpen(false);
      } else if (store.screen === 'playing') {
        store.setScreen('paused');
      } else if (store.screen === 'paused') {
        store.setScreen('playing');
      }
      return;
    }

    if (code === 'KeyM' && !store.activeNpcId) {
      store.setAudio({ muted: !store.muted });
      return;
    }

    // Ignore movement while modal or wardrobe is open
    const modalOpen =
      store.screen !== 'playing' ||
      Boolean(store.activeNpcId) ||
      Boolean(store.activeCutsceneId) ||
      store.journalOpen ||
      store.mapOpen ||
      store.wardrobeOpen ||
      store.settingsOpen;
    if (modalOpen) return;

    if (!this.keys.has(code)) {
      if (code === 'Space') {
        this.jumpBufferTimer = 0.13;
      } else if (code === 'KeyE' || code === 'Enter') {
        this.triggerInteract();
      }
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    // Variable jump cut when releasing Space early while ascending
    if (e.code === 'Space' && this.vy > 2.2) {
      this.vy *= 0.45;
    }
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.dragging = false;
    this.virtualMove.x = 0;
    this.virtualMove.z = 0;
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.dragging = false;
    }
  };

  private onBeforeUnload = (): void => {
    useGameStore.getState().savePlayerTransform(this.px, this.py, this.pz, this.yaw);
  };

  private onPointerDown = (e: PointerEvent): void => {
    soundEngine.unlock();
    this.dragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragging) return;
    const store = useGameStore.getState();
    if (store.screen !== 'playing' || store.activeCutsceneId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (store.wardrobeOpen) {
      this.wardrobeOrbitYaw -= dx * 0.01;
      return;
    }
    this.camYaw -= dx * 0.0055;
    this.camPitch = Math.max(0.16, Math.min(0.95, this.camPitch + dy * 0.004));
  };

  private onPointerUp = (e: PointerEvent): void => {
    const moved = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
    this.dragging = false;
    // Allow direct clicks on glowing 3D study beacons during gameplay
    const store = useGameStore.getState();
    if (
      moved < 7 &&
      store.screen === 'playing' &&
      !store.activeCutsceneId &&
      !store.wardrobeOpen &&
      !store.activeNpcId &&
      !store.journalOpen &&
      !store.mapOpen &&
      !store.settingsOpen
    ) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.world.beaconPickMeshes, false);
      if (hits.length > 0) {
        const beaconId = hits[0].object.userData.beaconId as string | undefined;
        const beacon = STUDY_BEACONS.find((b) => b.id === beaconId);
        if (beacon) {
          const by = beacon.region === 'sky' ? SKY_ISLAND_Y : 0;
          const dist = Math.hypot(this.px - beacon.position.x, this.pz - beacon.position.z);
          if (Math.abs(this.py - by) < 4.5 && dist < 12) {
            store.discoverBeacon(beacon.id, beacon.vocabIds);
            this.world.setBeaconDiscovered(beacon.id, true);
            this.world.spawnDust(beacon.position.x, by + 1.2, beacon.position.z, 10, 1.15);
          } else {
            store.showToast(beacon.label, 'Walk closer to inspect this study beacon!', 'info');
          }
        }
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    const store = useGameStore.getState();
    if (store.screen !== 'playing' || store.wardrobeOpen || store.activeCutsceneId) return;
    this.camDist = Math.max(6.2, Math.min(18.5, this.camDist + e.deltaY * 0.008));
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    useGameStore.getState().setWebglFallback(true);
  };

  private onContextRestored = (): void => {
    useGameStore.getState().setWebglFallback(false);
  };

  public handleResize(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width === 0 || height === 0) return;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.sobelPass?.material?.uniforms?.uResolution) {
      this.sobelPass.material.uniforms.uResolution.value.set(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(Math.floor(width / 2), Math.floor(height / 2));
    }
    if (this.isSoftwareGl) {
      this.renderScene();
    }
  }

  public setVirtualMove(x: number, z: number): void {
    this.virtualMove.x = x;
    this.virtualMove.z = z;
  }

  public setVirtualSprint(active: boolean): void {
    this.virtualSprint = active;
  }

  public triggerJump(): void {
    soundEngine.unlock();
    this.jumpBufferTimer = 0.14;
  }

  public skipCutscene(): void {
    this.cutsceneDirector.skip();
  }

  public replayCutscene(id: string): void {
    soundEngine.unlock();
    this.keys.clear();
    this.virtualMove.x = 0;
    this.virtualMove.z = 0;
    useGameStore.getState().startCutscene(id, true);
  }

  public triggerInteract(): void {
    const store = useGameStore.getState();
    if (store.activeCutsceneId) return;
    const prompt = store.nearbyPrompt;
    if (!prompt) return;
    soundEngine.unlock();

    if (prompt.type === 'npc') {
      soundEngine.playInteract();
      store.setActiveNpcId(prompt.id);
      this.keys.clear();
    } else if (prompt.type === 'portal') {
      const portal = PORTALS.find((p) => p.id === prompt.id);
      if (!portal || this.portalCooldown > 0) return;
      this.portalCooldown = 1.2;
      soundEngine.playPortal();
      this.teleportTo(
        portal.destination.x,
        portal.destination.y,
        portal.destination.z,
        portal.destinationYaw,
      );
      store.showToast(
        portal.id === 'ascent' ? 'Arrived at Sky Island!' : 'Returned to Harmony Village',
        portal.id === 'ascent' ? 'Tiba di Pulau Langit!' : 'Kembali ke Desa Harmoni',
      );
    } else if (prompt.type === 'beacon') {
      const beacon = STUDY_BEACONS.find((b) => b.id === prompt.id);
      if (!beacon) return;
      const by =
        beacon.region === 'sky'
          ? SKY_ISLAND_Y
          : mainlandGroundHeightAt(beacon.position.x, beacon.position.z);
      store.discoverBeacon(beacon.id, beacon.vocabIds);
      this.world.setBeaconDiscovered(beacon.id, true);
      this.world.spawnDust(beacon.position.x, by + 1.2, beacon.position.z, 10, 1.15);
    }
  }

  public teleportTo(x: number, y: number, z: number, facingYaw?: number): void {
    this.px = x;
    this.py = y;
    this.pz = z;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.onGround = true;
    this.onSkyIsland = y >= SKY_ISLAND_Y - 2;
    if (facingYaw !== undefined) {
      this.yaw = facingYaw;
      this.camYaw = facingYaw + Math.PI;
    }
    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;
    this.currentCamPos.set(
      this.px + Math.sin(this.camYaw) * horiz,
      this.py + 1.85 + vert,
      this.pz + Math.cos(this.camYaw) * horiz,
    );
    this.currentLookAt.set(this.px, this.py + 1.55, this.pz);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    this.player.root.position.set(this.px, this.py, this.pz);
    this.player.root.rotation.y = this.yaw;
    this.world.spawnDust(this.px, this.py + 0.2, this.pz, 10, 1.4);
    const region = detectRegion(this.px, this.py, this.pz);
    useGameStore.getState().setPlayerTelemetry(this.px, this.py, this.pz, region, this.yaw);
    this.exposeDebugAttributes();
  }

  private updateWeather(dt: number): void {
    const store = useGameStore.getState();
    let targetWeather: WeatherMode =
      store.weatherChoice === 'auto' ? store.activeWeather : store.weatherChoice;

    if (store.weatherChoice === 'auto') {
      this.autoWeatherTimer += dt;
      if (this.autoWeatherTimer > 48) {
        this.autoWeatherTimer = 0;
        const order: WeatherMode[] = ['sunny', 'cloudy', 'rainy'];
        const nextIdx = (order.indexOf(store.activeWeather) + 1) % order.length;
        targetWeather = order[nextIdx];
        store.setActiveWeather(targetWeather);
      }
    }

    const targetRain = targetWeather === 'rainy' ? 1.0 : 0.0;
    const targetCloud =
      targetWeather === 'rainy' ? 0.96 : targetWeather === 'cloudy' ? 0.72 : 0.22;

    const dampK = 1 - Math.exp(-1.4 * dt);
    this.rainFactor += (targetRain - this.rainFactor) * dampK;
    this.cloudCover += (targetCloud - this.cloudCover) * dampK;

    // Update sky fog and lighting temperatures
    _fogTarget.copy(_fogSunny).lerp(_fogCloudy, Math.min(1, this.cloudCover * 0.9));
    _fogTarget.lerp(_fogRainy, this.rainFactor);
    this.fog.color.copy(_fogTarget);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_fogTarget);
    }
    this.fog.density = 0.0046 + this.cloudCover * 0.0028 + this.rainFactor * 0.007;

    this.sunLight.color
      .copy(_sunSunny)
      .lerp(_sunCloudy, this.cloudCover * 0.65)
      .lerp(_sunRainy, this.rainFactor * 0.8);
    this.sunLight.intensity = 1.56 - this.cloudCover * 0.40 - this.rainFactor * 0.54;
    this.hemiLight.intensity = 0.66 - this.rainFactor * 0.14;

    // Sync sketchbook watercolor wash uniforms for cloudy misty blue & rainy slate
    this.world.sketchUniforms.cloudCoverUniform.value = this.cloudCover;
    this.world.sketchUniforms.rainFactorUniform.value = this.rainFactor;

    // Dynamic wet ground/cobble specular reflections during rain!
    for (let i = 0; i < this.world.wettableMaterials.length; i++) {
      const entry = this.world.wettableMaterials[i];
      entry.mat.roughness = wetnessToRoughness(entry.baseRoughness, this.rainFactor);
    }

    soundEngine.setRainIntensity(this.rainFactor);
  }

  private updatePlayer(dt: number): void {
    const store = useGameStore.getState();
    const frozen =
      store.screen !== 'playing' ||
      Boolean(store.activeCutsceneId) ||
      Boolean(store.activeNpcId) ||
      store.journalOpen ||
      store.mapOpen ||
      store.wardrobeOpen ||
      store.settingsOpen;

    if (this.portalCooldown > 0) this.portalCooldown -= dt;

    // Q / R keyboard camera yaw assist
    if (!frozen) {
      if (this.keys.has('KeyQ')) this.camYaw += 1.6 * dt;
      if (this.keys.has('KeyR')) this.camYaw -= 1.6 * dt;
    }

    let ix = 0;
    let iz = 0;
    let sprinting = false;

    if (!frozen) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

      if (Math.abs(this.virtualMove.x) > 0.08 || Math.abs(this.virtualMove.z) > 0.08) {
        ix = this.virtualMove.x;
        iz = this.virtualMove.z;
      }

      sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualSprint;
    }

    // Camera-relative movement direction
    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    _camForward.set(-sinY, 0, -cosY);
    _camRight.set(cosY, 0, -sinY);

    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_camForward, -iz);
    _moveDir.addScaledVector(_camRight, ix);
    const moveMag = _moveDir.length();
    if (moveMag > 0.01) {
      _moveDir.divideScalar(Math.max(1, moveMag));
    }

    const maxSpeed = sprinting ? 10.6 : 6.8;
    const accel = this.onGround ? 14.5 : 6.5;
    const damp = 1 - Math.exp(-accel * dt);
    this.vx += (_moveDir.x * maxSpeed - this.vx) * damp;
    this.vz += (_moveDir.z * maxSpeed - this.vz) * damp;

    // Facing rotation smoothly follows velocity
    const horizSpeed = Math.hypot(this.vx, this.vz);
    if (horizSpeed > 0.35) {
      const targetYaw = Math.atan2(this.vx, this.vz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * (1 - Math.exp(-12 * dt));
    }

    // Coyote time, jump buffer & brief jump anticipation dip
    if (this.onGround) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpAnticipationTimer > 0) {
      this.jumpAnticipationTimer -= dt;
      this.squashX = 1.14;
      this.squashY = 0.84;
      if (this.jumpAnticipationTimer <= 0 && this.coyoteTimer > 0) {
        this.vy = 9.4;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.squashX = 0.82;
        this.squashY = 1.22;
        soundEngine.playJump();
        this.world.spawnDust(this.px, this.py, this.pz, 5, 0.9);
      }
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.coyoteTimer > 0) {
        this.jumpAnticipationTimer = 0.055;
        this.jumpBufferTimer = 0;
      }
    }

    // Integrate & clamp position
    const nextX = this.px + this.vx * dt;
    const nextZ = this.pz + this.vz * dt;
    const clamped = clampPlayerPosition(nextX, nextZ, this.py, this.onSkyIsland);
    this.px = clamped.x;
    this.pz = clamped.z;
    this.onSkyIsland = clamped.onSkyIsland;

    // Gravity & ground snap
    const groundY = groundHeightAt(this.px, this.pz, this.py);
    this.vy -= 23.0 * dt;
    this.py += this.vy * dt;

    if (this.py <= groundY) {
      if (!this.onGround && this.vy < -5.5) {
        this.squashX = 1.22;
        this.squashY = 0.78;
        soundEngine.playLand();
        this.world.spawnDust(this.px, groundY, this.pz, 6, 1.15);
      }
      this.py = groundY;
      this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Exponentially damp squash & stretch back to (1, 1)
    const sqDamp = 1 - Math.exp(-14 * dt);
    this.squashX += (1 - this.squashX) * sqDamp;
    this.squashY += (1 - this.squashY) * sqDamp;

    this.player.root.position.set(this.px, this.py, this.pz);
    this.player.root.rotation.y = this.yaw;
    this.player.bodyPivot.scale.set(this.squashX, this.squashY, this.squashX);

    // Gait-synced chibi animation cycle + run forward-lean
    const leanTarget =
      this.onGround && horizSpeed > 0.35
        ? Math.min(0.24, (horizSpeed / 10.6) * (sprinting ? 0.24 : 0.15))
        : 0;
    this.player.bodyPivot.rotation.x += (leanTarget - this.player.bodyPivot.rotation.x) * (1 - Math.exp(-10 * dt));

    if (this.onGround && horizSpeed > 0.35) {
      this.walkPhase += horizSpeed * dt * 1.9;
      this.footstepAccum += horizSpeed * dt;
      const swing = Math.sin(this.walkPhase) * Math.min(0.92, horizSpeed * 0.105);
      this.player.leftLeg.rotation.x = swing;
      this.player.rightLeg.rotation.x = -swing;
      this.player.leftArm.rotation.x = -swing * 0.9;
      this.player.rightArm.rotation.x = swing * 0.9;
      this.player.bodyPivot.position.y = Math.abs(Math.sin(this.walkPhase)) * (sprinting ? 0.11 : 0.08);
      if (this.player.cloakMesh) {
        this.player.cloakMesh.rotation.x = 0.22 + Math.min(0.52, horizSpeed * 0.052);
      }

      if (this.footstepAccum > (sprinting ? 2.0 : 2.5)) {
        this.footstepAccum = 0;
        const surf = this.onSkyIsland || Math.hypot(this.px, this.pz) < 12 ? 'stone' : 'grass';
        soundEngine.playFootstep(surf);
        if (sprinting) {
          this.world.spawnDust(this.px, this.py, this.pz, 2, 0.65);
        }
      }
    } else if (!this.onGround) {
      const airDamp = 1 - Math.exp(-8 * dt);
      const jumpPose = this.vy > 0 ? -0.35 : 0.28;
      this.player.leftLeg.rotation.x += (jumpPose - this.player.leftLeg.rotation.x) * airDamp;
      this.player.rightLeg.rotation.x += (-jumpPose * 0.7 - this.player.rightLeg.rotation.x) * airDamp;
      this.player.leftArm.rotation.x += (-0.55 - this.player.leftArm.rotation.x) * airDamp;
      this.player.rightArm.rotation.x += (-0.55 - this.player.rightArm.rotation.x) * airDamp;
      if (this.player.cloakMesh) {
        this.player.cloakMesh.rotation.x = 0.35 + Math.min(0.4, Math.abs(this.vy) * 0.04);
      }
    } else {
      const idleDamp = 1 - Math.exp(-10 * dt);
      this.player.leftLeg.rotation.x *= 1 - idleDamp;
      this.player.rightLeg.rotation.x *= 1 - idleDamp;
      this.player.leftArm.rotation.x *= 1 - idleDamp;
      this.player.rightArm.rotation.x *= 1 - idleDamp;
      this.player.bodyPivot.position.y = Math.sin(this.elapsed * 2.4) * 0.028;
      if (this.player.cloakMesh) {
        this.player.cloakMesh.rotation.x = 0.14 + Math.sin(this.elapsed * 1.8) * 0.05;
      }
    }

    // Secondary spring physics on hair/accessories/backpack
    const bodyDeltaY = (this.player.bodyPivot.position.y + this.py) - this.prevBodyY;
    this.prevBodyY = this.player.bodyPivot.position.y + this.py;
    this.updateSpring(this.player, dt, bodyDeltaY, horizSpeed);
    this.updateBlink(this.player, dt);

    // Track tight directional shadow frustum on player
    this.sunLight.position.set(this.px + 26, this.py + 38, this.pz - 28);
    this.sunLight.target.position.set(this.px, this.py, this.pz);

    // Smooth head tracking & NPC idle breathing / blinking
    this.updateHeadTrackingAndNpcs(dt);

    // Proximity interaction detection + ground focus ring
    this.updateProximityPrompt();
  }

  private updateSpring(rig: ChibiRig, dt: number, bodyDeltaY: number, speed = 0): void {
    const k = 120;
    const c = 11;
    const impulse = Math.max(-0.4, Math.min(0.4, -bodyDeltaY * 14));
    rig.springVel += (impulse - rig.springY * k - rig.springVel * c) * dt;
    rig.springY = Math.max(-0.08, Math.min(0.08, rig.springY + rig.springVel * dt));
    const hairBaseY = (rig.hairSpringGroup.userData.baseY as number | undefined) ?? 0.42;
    rig.hairSpringGroup.position.y = hairBaseY + rig.springY * 0.14;
    rig.hairSpringGroup.rotation.x = Math.max(-0.12, Math.min(0.16, -rig.springY * 0.8 + speed * 0.01));
    if (rig.backpackGroup) {
      const bpBaseY = (rig.backpackGroup.userData.baseY as number | undefined) ?? 0.72;
      rig.backpackGroup.position.y = bpBaseY + rig.springY * 0.18;
      rig.backpackGroup.rotation.x = Math.max(-0.14, Math.min(0.18, -rig.springY * 0.9 + speed * 0.01));
    }
  }

  private updateBlink(rig: ChibiRig, dt: number): void {
    rig.blinkTimer -= dt;
    if (rig.blinkPhase === 0 && rig.blinkTimer <= 0) {
      rig.blinkPhase = 1;
      rig.blinkTimer = 0.055;
      rig.setBlinkState('half');
    } else if (rig.blinkPhase === 1 && rig.blinkTimer <= 0) {
      rig.blinkPhase = 2;
      rig.blinkTimer = 0.075;
      rig.setBlinkState('closed');
    } else if (rig.blinkPhase === 2 && rig.blinkTimer <= 0) {
      rig.blinkPhase = 3;
      rig.blinkTimer = 0.05;
      rig.setBlinkState('half');
    } else if (rig.blinkPhase === 3 && rig.blinkTimer <= 0) {
      rig.blinkPhase = 0;
      rig.blinkTimer = 2.6 + Math.random() * 3.8;
      rig.setBlinkState('open');
    }
  }

  private updateHeadTrackingAndNpcs(dt: number): void {
    const damp = 1 - Math.exp(-6.5 * dt);

    // Find nearest NPC within 6.5m for subtle player head-tracking
    let targetPlayerHeadYaw = 0;
    let bestNpcDist = 6.5;
    for (let i = 0; i < NPC_PLACEMENTS.length; i++) {
      const npc = NPC_PLACEMENTS[i];
      const ny = npc.region === 'sky' ? SKY_ISLAND_Y : 0;
      if (Math.abs(this.py - ny) > 3.5) continue;
      const dist = Math.hypot(npc.position.x - this.px, npc.position.z - this.pz);
      if (dist < bestNpcDist) {
        bestNpcDist = dist;
        const worldAngle = Math.atan2(npc.position.x - this.px, npc.position.z - this.pz);
        let rel = worldAngle - this.yaw;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        targetPlayerHeadYaw = Math.max(-0.55, Math.min(0.55, rel));
      }
    }
    this.player.headGroup.rotation.y += (targetPlayerHeadYaw - this.player.headGroup.rotation.y) * damp;

    // Update all 6 NPCs: idle breathing, blinking, spring settle & smooth head-tracking toward player
    for (let i = 0; i < NPC_PLACEMENTS.length; i++) {
      const npc = NPC_PLACEMENTS[i];
      const rig = this.world.npcs.get(npc.id);
      if (!rig) continue;

      rig.bodyPivot.position.y = Math.sin(this.elapsed * 2.1 + i * 1.15) * 0.025;
      this.updateBlink(rig, dt);
      this.updateSpring(rig, dt, Math.cos(this.elapsed * 2.1 + i * 1.15) * 0.001, 0);

      const ny = npc.region === 'sky' ? SKY_ISLAND_Y : 0;
      const dist = Math.hypot(this.px - npc.position.x, this.pz - npc.position.z);
      let headTarget = 0;
      if (Math.abs(this.py - ny) < 3.5 && dist < 7.5) {
        const toPlayer = Math.atan2(this.px - npc.position.x, this.pz - npc.position.z);
        let rel = toPlayer - npc.facingYaw;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        headTarget = Math.max(-0.62, Math.min(0.62, rel));
      }
      rig.headGroup.rotation.y += (headTarget - rig.headGroup.rotation.y) * damp;
    }
  }

  private updateProximityPrompt(): void {
    let bestPrompt: ActivePrompt | null = null;
    let bestDist = 4.1;
    let focusPos: { x: number; y: number; z: number; color: number } | null = null;

    for (let i = 0; i < NPC_PLACEMENTS.length; i++) {
      const npc = NPC_PLACEMENTS[i];
      const ny = npc.region === 'sky' ? SKY_ISLAND_Y : 0;
      const dist = Math.hypot(this.px - npc.position.x, this.pz - npc.position.z);
      if (Math.abs(this.py - ny) < 3.5 && dist < bestDist) {
        bestDist = dist;
        bestPrompt = {
          type: 'npc',
          id: npc.id,
          label: `Talk to ${npc.name}`,
          labelId: `Bicara dengan ${npc.name}`,
        };
        focusPos = { x: npc.position.x, y: ny, z: npc.position.z, color: 0xfde047 };
      }
    }

    for (let i = 0; i < PORTALS.length; i++) {
      const portal = PORTALS[i];
      const dist = Math.hypot(this.px - portal.position.x, this.pz - portal.position.z);
      if (Math.abs(this.py - portal.position.y) < 3.5 && dist < 3.2) {
        bestPrompt = {
          type: 'portal',
          id: portal.id,
          label: portal.label,
          labelId: portal.labelId,
        };
        focusPos = { x: portal.position.x, y: portal.position.y, z: portal.position.z, color: portal.color };
      }
    }

    for (let i = 0; i < STUDY_BEACONS.length; i++) {
      const beacon = STUDY_BEACONS[i];
      const by = beacon.region === 'sky' ? SKY_ISLAND_Y : 0;
      const dist = Math.hypot(this.px - beacon.position.x, this.pz - beacon.position.z);
      if (Math.abs(this.py - by) < 3.5 && dist < 3.6 && dist < bestDist) {
        bestDist = dist;
        const done = useGameStore.getState().discoveredBeacons.includes(beacon.id);
        bestPrompt = {
          type: 'beacon',
          id: beacon.id,
          label: done ? `${beacon.label} (Collected)` : `Inspect ${beacon.label}`,
          labelId: done ? `${beacon.labelId} (Terkumpul)` : `Periksa ${beacon.labelId}`,
        };
        focusPos = {
          x: beacon.position.x,
          y: by,
          z: beacon.position.z,
          color: done ? 0x10b981 : beacon.color,
        };
      }
    }

    const store = useGameStore.getState();
    if (focusPos && !store.wardrobeOpen && !store.activeCutsceneId && store.screen === 'playing') {
      this.world.setFocusTarget(focusPos.x, focusPos.y, focusPos.z, focusPos.color);
    } else {
      this.world.setFocusTarget(0, -100, 0, null);
    }

    const key = bestPrompt ? `${bestPrompt.type}:${bestPrompt.id}` : '';
    if (key !== this.lastPromptKey) {
      this.lastPromptKey = key;
      store.setNearbyPrompt(bestPrompt);
    }
  }

  private computeWardrobeCamera(outPos: THREE.Vector3, outTarget: THREE.Vector3): void {
    const isNarrow = this.camera.aspect < 0.85;
    const orbitAngle = this.yaw + this.wardrobeOrbitYaw;
    const portraitDist = isNarrow ? 5.4 : 4.35;
    const dirX = Math.sin(orbitAngle);
    const dirZ = Math.cos(orbitAngle);
    const rightX = Math.cos(orbitAngle);
    const rightZ = -Math.sin(orbitAngle);
    const rightOffset = isNarrow ? 0 : 0.78;
    const yOffset = isNarrow ? -0.78 : 0;
    outPos.set(
      this.px + dirX * portraitDist + rightX * rightOffset,
      this.py + 1.56 + yOffset * 0.45,
      this.pz + dirZ * portraitDist + rightZ * rightOffset,
    );
    outTarget.set(
      this.px + rightX * rightOffset,
      this.py + 1.05 + yOffset,
      this.pz + rightZ * rightOffset,
    );
  }

  private snapWardrobeCamera(): void {
    this.computeWardrobeCamera(this.currentCamPos, this.currentLookAt);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }

  private updateCamera(dt: number): void {
    const store = useGameStore.getState();
    const screen = store.screen;
    let dampRate = 8.5;
    if (this.cutsceneCtx && this.cutsceneDirector.sampleCamera(this.cutsceneCtx, _desiredCamPos, _lookTarget)) {
      dampRate = 3.8;
    } else if (screen === 'title') {
      // Angled scenic flyover showcasing the stepped 3D Rainbow Stairway, Sky Island, Fountain & cottages
      const t = this.elapsed * 0.12 + 0.62;
      _desiredCamPos.set(Math.sin(t) * 20.5, 9.2 + Math.sin(t * 1.3) * 1.1, 22.5 + Math.cos(t) * 3.8);
      _lookTarget.set(0, 4.8, -17);
      dampRate = 2.2;
    } else if (store.wardrobeOpen) {
      this.computeWardrobeCamera(_desiredCamPos, _lookTarget);
      dampRate = 14.0;
    } else {
      const horiz = Math.cos(this.camPitch) * this.camDist;
      const vert = Math.sin(this.camPitch) * this.camDist;
      _desiredCamPos.set(
        this.px + Math.sin(this.camYaw) * horiz,
        this.py + 1.85 + vert,
        this.pz + Math.cos(this.camYaw) * horiz,
      );
      // Keep camera gently above terrain
      const camGround = groundHeightAt(_desiredCamPos.x, _desiredCamPos.z, this.py);
      if (_desiredCamPos.y < camGround + 1.2) {
        _desiredCamPos.y = camGround + 1.2;
      }
      _lookTarget.set(this.px, this.py + 1.55, this.pz);
      if (this.cutsceneDirector.isReturning()) {
        dampRate = 3.2;
      }
    }

    const dampK = 1 - Math.exp(-dampRate * dt);
    this.currentCamPos.lerp(_desiredCamPos, dampK);
    this.currentLookAt.lerp(_lookTarget, dampK);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);
  }

  private exposeDebugAttributes(): void {
    if (typeof document === 'undefined') return;
    document.body.dataset.playerX = this.px.toFixed(1);
    document.body.dataset.playerY = this.py.toFixed(1);
    document.body.dataset.playerZ = this.pz.toFixed(1);
    document.body.dataset.region = detectRegion(this.px, this.py, this.pz);
  }

  private renderScene(): void {
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.isTimeoutFrame = true;
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.isTimeoutFrame = true;
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.isTimeoutFrame = true;
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.isTimeoutFrame = true;
    this.frameId = window.setTimeout(poll, 6);
  }

  private loop = (now: number): void => {
    if (this.disposed) return;

    const rawMs = now - this.lastTimestamp;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawMs / 1000, 0.001), 0.05);
    this.elapsed += dt;

    // Auto FPS step-down monitor on real GPUs
    if (!this.isSoftwareGl) {
      const step = recordFrameTime(this.fpsMonitor, rawMs);
      if (step.changed) {
        if (step.disableBloom && this.bloomPass) {
          this.bloomPass.enabled = false;
          useGameStore.getState().setAutoBloomDisabled(true);
        }
        const cfg = GRAPHICS_PRESETS[this.activePreset];
        this.renderer.setPixelRatio(
          Math.max(0.75, Math.min(window.devicePixelRatio || 1, cfg.dprCap) * step.dprScale),
        );
      }
    }

    this.updateWeather(dt);
    this.updatePlayer(dt);
    this.cutsceneDirector.update(dt, this.cutsceneCtx);
    this.updateCamera(dt);
    // Subtle stepped 4.5 FPS hand-drawn contour boil on hero characters & landmarks (High preset only)
    this.world.sketchUniforms.boilTimeUniform.value = GRAPHICS_PRESETS[this.activePreset].heroBoil
      ? Math.floor(this.elapsed * 4.5) / 4.5
      : 0;
    this.world.updateAmbient(dt, this.elapsed, this.rainFactor, this.cloudCover);

    // Throttled telemetry to React HUD (<= 4 Hz) & periodic position save
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.25) {
      this.telemetryTimer = 0;
      const region = detectRegion(this.px, this.py, this.pz);
      useGameStore.getState().setPlayerTelemetry(this.px, this.py, this.pz, region, this.yaw);
      this.exposeDebugAttributes();
    }
    this.savePosTimer += dt;
    if (this.savePosTimer >= 2.5) {
      this.savePosTimer = 0;
      if (Math.hypot(this.px - this.lastSavedX, this.pz - this.lastSavedZ) > 0.6) {
        this.lastSavedX = this.px;
        this.lastSavedZ = this.pz;
        useGameStore.getState().savePlayerTransform(this.px, this.py, this.pz, this.yaw);
      }
    }

    this.renderScene();

    if (this.isSoftwareGl) {
      this.afterDraw(() => this.loop(performance.now()));
    } else {
      this.isTimeoutFrame = false;
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  public dispose(): void {
    this.disposed = true;
    if (this.isTimeoutFrame) {
      window.clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    if (this.pmremTimer !== null) {
      window.clearTimeout(this.pmremTimer);
    }
    this.unsubscribeStore();
    this.resizeObserver?.disconnect();

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    useGameStore.getState().savePlayerTransform(this.px, this.py, this.pz, this.yaw);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.cutsceneDirector.dispose();
    this.world.dispose();
    this.player.dispose();
    this.texLib.dispose();
    this.pmremRT?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

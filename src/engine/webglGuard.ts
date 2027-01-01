export type GraphicsPreset = 'high' | 'medium' | 'low';
export type WeatherMode = 'sunny' | 'cloudy' | 'rainy';

export interface WebGLCapabilitiesReport {
  supported: boolean;
  webgl2: boolean;
  isSoftwareGl: boolean;
  rendererName: string;
  maxTextureSize: number;
}

export interface PresetConfig {
  dprCap: number;
  shadows: boolean;
  shadowMapSize: number;
  bloom: boolean;
  bloomStrength: number;
  rainDensity: number;
  sobelInk: boolean;
  hatchTier: 0 | 1 | 2;
  heroBoil: boolean;
  outlines: 'all' | 'characters';
}

export const GRAPHICS_PRESETS: Record<GraphicsPreset, PresetConfig> = {
  high: {
    dprCap: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    bloom: true,
    bloomStrength: 0.34,
    rainDensity: 1.0,
    sobelInk: true,
    hatchTier: 2,
    heroBoil: true,
    outlines: 'all',
  },
  medium: {
    dprCap: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    bloom: true,
    bloomStrength: 0.24,
    rainDensity: 0.7,
    sobelInk: false,
    hatchTier: 1,
    heroBoil: false,
    outlines: 'all',
  },
  low: {
    dprCap: 1.0,
    shadows: false,
    shadowMapSize: 512,
    bloom: false,
    bloomStrength: 0.0,
    rainDensity: 0.45,
    sobelInk: false,
    hatchTier: 0,
    heroBoil: false,
    outlines: 'characters',
  },
};

const SOFTWARE_GL_REGEX = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

export function isSoftwareRendererName(name: string): boolean {
  return SOFTWARE_GL_REGEX.test(name);
}

/**
 * Probes WebGL2/WebGL availability and detects software rasterizers from the
 * GPU renderer string (never from User-Agent). Releases probe context cleanly.
 */
export function probeWebGL(): WebGLCapabilitiesReport {
  if (typeof document === 'undefined') {
    return {
      supported: false,
      webgl2: false,
      isSoftwareGl: true,
      rendererName: 'none',
      maxTextureSize: 0,
    };
  }

  try {
    const canvas = document.createElement('canvas');
    let webgl2 = true;
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = canvas.getContext('webgl2');
    if (!gl) {
      webgl2 = false;
      gl = canvas.getContext('webgl') || (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    }
    if (!gl) {
      return {
        supported: false,
        webgl2: false,
        isSoftwareGl: true,
        rendererName: 'unavailable',
        maxTextureSize: 0,
      };
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererName = String(gl.getParameter(param) || 'unknown');
    const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048);
    const isSoftwareGl = isSoftwareRendererName(rendererName);
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    return {
      supported: true,
      webgl2,
      isSoftwareGl,
      rendererName,
      maxTextureSize,
    };
  } catch {
    return {
      supported: false,
      webgl2: false,
      isSoftwareGl: true,
      rendererName: 'error',
      maxTextureSize: 0,
    };
  }
}

/**
 * Pure state machine monitoring rolling frame durations to automatically step
 * down rendering cost (disabling bloom or scaling DPR) if frames stay slow.
 */
export interface FpsMonitorState {
  accumMs: number;
  frames: number;
  slowWindows: number;
  steppedDownBloom: boolean;
  dprScale: number;
}

export function createFpsMonitor(): FpsMonitorState {
  return {
    accumMs: 0,
    frames: 0,
    slowWindows: 0,
    steppedDownBloom: false,
    dprScale: 1.0,
  };
}

export interface FpsStepResult {
  changed: boolean;
  disableBloom: boolean;
  dprScale: number;
}

export function recordFrameTime(
  state: FpsMonitorState,
  frameMs: number,
  windowMs = 2000,
  slowThresholdMs = 42,
): FpsStepResult {
  // Ignore huge pause/tab-switch spikes
  if (frameMs <= 0 || frameMs > 250) {
    return { changed: false, disableBloom: state.steppedDownBloom, dprScale: state.dprScale };
  }

  state.accumMs += frameMs;
  state.frames += 1;

  if (state.accumMs < windowMs) {
    return { changed: false, disableBloom: state.steppedDownBloom, dprScale: state.dprScale };
  }

  const avgMs = state.accumMs / Math.max(1, state.frames);
  state.accumMs = 0;
  state.frames = 0;

  if (avgMs > slowThresholdMs) {
    state.slowWindows += 1;
    if (state.slowWindows >= 2 && !state.steppedDownBloom) {
      state.steppedDownBloom = true;
      return { changed: true, disableBloom: true, dprScale: state.dprScale };
    }
    if (state.slowWindows >= 4 && state.dprScale > 0.7) {
      state.dprScale = 0.7;
      return { changed: true, disableBloom: state.steppedDownBloom, dprScale: state.dprScale };
    }
  } else if (avgMs < 24) {
    state.slowWindows = Math.max(0, state.slowWindows - 1);
  }

  return { changed: false, disableBloom: state.steppedDownBloom, dprScale: state.dprScale };
}

/**
 * Returns the ground/cobblestone roughness multiplier for a given weather wetness (0..1).
 * Rainy weather lowers roughness for crisp wet specular reflections.
 */
export function wetnessToRoughness(baseRoughness: number, wetness: number): number {
  const clamped = Math.max(0, Math.min(1, wetness));
  const wetTarget = Math.min(baseRoughness, 0.22);
  return baseRoughness + (wetTarget - baseRoughness) * clamped * 0.82;
}

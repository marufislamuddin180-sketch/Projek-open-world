import * as THREE from 'three';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

export const SEPIA_INK_HEX = 0x2a201a;
export const WARM_CREAM_HEX = 0xfff4dc;
export const COOL_SHADOW_HEX = 0x6a7696;
export const DEEP_SHADOW_HEX = 0x4d5778;

/**
 * Shared zero-GC uniform bundle updated once per frame by EnglishWorldEngine.
 */
export interface SketchSharedUniforms {
  timeUniform: { value: number };
  boilTimeUniform: { value: number };
  sunDirUniform: { value: THREE.Vector3 };
  /** 2 = High (dual hatch + boil + Sobel), 1 = Medium (single hatch), 0 = Low (clean ramp) */
  sketchTierUniform: { value: number };
  cloudCoverUniform: { value: number };
  rainFactorUniform: { value: number };
}

export function createSketchSharedUniforms(): SketchSharedUniforms {
  return {
    timeUniform: { value: 0 },
    boilTimeUniform: { value: 0 },
    sunDirUniform: { value: new THREE.Vector3(0.42, 0.65, -0.62).normalize() },
    sketchTierUniform: { value: 2 },
    cloudCoverUniform: { value: 0.22 },
    rainFactorUniform: { value: 0.0 },
  };
}

export interface AnimeShaderOptions {
  rimColor?: number;
  rimIntensity?: number;
  rimPower?: number;
  warmTint?: number;
  coolShadowTint?: number;
  deepShadowTint?: number;
  subsurface?: number;
  windStrength?: number;
  windSpeed?: number;
  useInstancedWind?: boolean;
  /** Cross-hatching strength (0 = suppressed, e.g., chibi face/skin). */
  hatchStrength?: number;
  /** Hatching stroke frequency in world or object units. */
  hatchScale?: number;
  /** If true, hatch strokes use local/object space so strokes stay pinned to animated limbs/outfits. */
  useLocalHatch?: boolean;
  /** Strength of stepped 4-band watercolor cel-shading ramp (0 = smooth, 1 = crisp painterly bands). */
  toonStrength?: number;
  /** Shared uniform refs updated once per frame */
  timeUniform: { value: number };
  sunDirUniform: { value: THREE.Vector3 };
  sketchUniforms?: SketchSharedUniforms;
}

/**
 * Enhances a MeshStandardMaterial via onBeforeCompile with a warm-cream / cool-slate-lavender
 * watercolor cel-shading ramp, soft Fresnel rim illumination, optional foliage subsurface glow
 * & wind sway, and luminance-driven pen cross-hatching (world-space triplanar for static scenery
 * or object-space for moving chibi characters, attenuated cleanly on faces/skin).
 */
export function enhanceAnimeStandardMaterial(
  material: THREE.MeshStandardMaterial,
  options: AnimeShaderOptions,
): THREE.MeshStandardMaterial {
  if (material.userData.__sketchEnhanced) {
    return material;
  }
  material.userData.__sketchEnhanced = true;

  const rimCol = new THREE.Color(options.rimColor ?? WARM_CREAM_HEX);
  const warmCol = new THREE.Color(options.warmTint ?? WARM_CREAM_HEX);
  const coolCol = new THREE.Color(options.coolShadowTint ?? COOL_SHADOW_HEX);
  const deepCol = new THREE.Color(options.deepShadowTint ?? DEEP_SHADOW_HEX);
  const rimIntensity = options.rimIntensity ?? 0.24;
  const rimPower = options.rimPower ?? 2.8;
  const subsurface = options.subsurface ?? 0.0;
  const windStrength = options.windStrength ?? 0.0;
  const windSpeed = options.windSpeed ?? 1.4;
  const useInstancedWind = Boolean(options.useInstancedWind);
  const hatchStrength = options.hatchStrength ?? 0.36;
  const hatchScale = options.hatchScale ?? 5.2;
  const useLocalHatch = Boolean(options.useLocalHatch);
  const toonStrength = options.toonStrength ?? 0.68;

  const shared = options.sketchUniforms;
  const tierUniform = shared ? shared.sketchTierUniform : { value: 2 };
  const cloudUniform = shared ? shared.cloudCoverUniform : { value: 0.22 };
  const rainUniform = shared ? shared.rainFactorUniform : { value: 0.0 };

  material.customProgramCacheKey = () =>
    `sketch_wc_${rimIntensity.toFixed(2)}_${subsurface.toFixed(2)}_${windStrength.toFixed(2)}_${useInstancedWind ? 1 : 0}_${hatchStrength.toFixed(2)}_${hatchScale.toFixed(1)}_${useLocalHatch ? 1 : 0}_${toonStrength.toFixed(2)}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uAnimeTime = options.timeUniform;
    shader.uniforms.uAnimeSunDir = options.sunDirUniform;
    shader.uniforms.uSketchTier = tierUniform;
    shader.uniforms.uSketchCloud = cloudUniform;
    shader.uniforms.uSketchRain = rainUniform;
    shader.uniforms.uAnimeRimColor = { value: rimCol };
    shader.uniforms.uAnimeRimIntensity = { value: rimIntensity };
    shader.uniforms.uAnimeRimPower = { value: rimPower };
    shader.uniforms.uAnimeWarmTint = { value: warmCol };
    shader.uniforms.uAnimeCoolTint = { value: coolCol };
    shader.uniforms.uAnimeDeepTint = { value: deepCol };
    shader.uniforms.uAnimeSubsurface = { value: subsurface };
    shader.uniforms.uAnimeWindStrength = { value: windStrength };
    shader.uniforms.uAnimeWindSpeed = { value: windSpeed };
    shader.uniforms.uHatchStrength = { value: hatchStrength };
    shader.uniforms.uHatchScale = { value: hatchScale };
    shader.uniforms.uToonStrength = { value: toonStrength };

    // Vertex shader additions
    shader.vertexShader =
      `
      uniform float uAnimeTime;
      uniform float uAnimeWindStrength;
      uniform float uAnimeWindSpeed;
      varying vec3 vAnimeWorldNormal;
      varying vec3 vAnimeWorldPos;
      varying vec3 vAnimeLocalPos;
      varying vec3 vAnimeLocalNormal;
      ` + shader.vertexShader;

    if (windStrength > 0.001) {
      const windAnchor = useInstancedWind
        ? `
          #ifdef USE_INSTANCING
            float windPhase = instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.43;
          #else
            float windPhase = position.x * 0.4 + position.z * 0.35;
          #endif
        `
        : `float windPhase = position.x * 0.35 + position.z * 0.35;`;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        ${windAnchor}
        float windHeight = clamp(position.y * 0.85, 0.0, 1.8);
        float swayX = sin(uAnimeTime * uAnimeWindSpeed + windPhase) * uAnimeWindStrength * windHeight;
        float swayZ = cos(uAnimeTime * (uAnimeWindSpeed * 0.78) + windPhase * 1.3) * uAnimeWindStrength * 0.55 * windHeight;
        transformed.x += swayX;
        transformed.z += swayZ;
        `,
      );
    }

    shader.vertexShader = shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      `
      #include <worldpos_vertex>
      vAnimeLocalPos = transformed;
      vAnimeLocalNormal = normalize( objectNormal );
      vec4 animeWp = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        animeWp = instanceMatrix * animeWp;
      #endif
      animeWp = modelMatrix * animeWp;
      vAnimeWorldPos = animeWp.xyz;
      vec3 animeWn = objectNormal;
      #ifdef USE_INSTANCING
        animeWn = mat3( instanceMatrix ) * animeWn;
      #endif
      vAnimeWorldNormal = normalize( mat3( modelMatrix ) * animeWn );
      `,
    );

    // Fragment shader additions
    shader.fragmentShader =
      `
      uniform vec3 uAnimeSunDir;
      uniform float uSketchTier;
      uniform float uSketchCloud;
      uniform float uSketchRain;
      uniform vec3 uAnimeRimColor;
      uniform float uAnimeRimIntensity;
      uniform float uAnimeRimPower;
      uniform vec3 uAnimeWarmTint;
      uniform vec3 uAnimeCoolTint;
      uniform vec3 uAnimeDeepTint;
      uniform float uAnimeSubsurface;
      uniform float uHatchStrength;
      uniform float uHatchScale;
      uniform float uToonStrength;
      varying vec3 vAnimeWorldNormal;
      varying vec3 vAnimeWorldPos;
      varying vec3 vAnimeLocalPos;
      varying vec3 vAnimeLocalNormal;

      // Soft anti-aliased fountain-pen diagonal stroke helper
      float sketchStrokeLine(vec2 p, float freq, float thickness) {
        float diag = (p.x + p.y) * freq;
        float wobble = sin(p.x * freq * 0.27 - p.y * freq * 0.19) * 0.08;
        float wave = abs(fract(diag + wobble) - 0.5) * 2.0;
        return 1.0 - smoothstep(thickness - 0.14, thickness + 0.18, wave);
      }

      float sketchTriplanarHatch(vec3 pos, vec3 nrm, float scale, float density, bool cross) {
        vec3 blend = abs(nrm);
        blend = pow(blend, vec3(3.0));
        blend /= max(blend.x + blend.y + blend.z, 0.0001);

        float thick = mix(0.14, 0.34, density);
        float hx = sketchStrokeLine(pos.zy, scale, thick);
        float hy = sketchStrokeLine(pos.xz, scale, thick);
        float hz = sketchStrokeLine(pos.xy, scale, thick);
        float stroke = hx * blend.x + hy * blend.y + hz * blend.z;

        if (cross) {
          float cx = sketchStrokeLine(vec2(pos.z, -pos.y), scale * 1.12, thick * 0.92);
          float cy = sketchStrokeLine(vec2(pos.x, -pos.z), scale * 1.12, thick * 0.92);
          float cz = sketchStrokeLine(vec2(pos.x, -pos.y), scale * 1.12, thick * 0.92);
          float stroke2 = cx * blend.x + cy * blend.y + cz * blend.z;
          stroke = max(stroke, stroke2 * 0.85);
        }
        return stroke;
      }
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 animeN = normalize( vAnimeWorldNormal );
      vec3 animeV = normalize( cameraPosition - vAnimeWorldPos );
      float animeNdotV = max( dot( animeN, animeV ), 0.0 );
      float animeFresnel = pow( 1.0 - animeNdotV, uAnimeRimPower );
      float rawSunDot = dot( animeN, normalize( uAnimeSunDir ) ) * 0.5 + 0.5;

      // 4-step soft watercolor cel-shading band curve
      float lum = dot( outgoingLight, vec3( 0.299, 0.587, 0.114 ) );
      float lightFactor = mix( rawSunDot, clamp( rawSunDot * 0.65 + lum * 0.45, 0.0, 1.0 ), 0.45 );
      float band1 = smoothstep( 0.20, 0.29, lightFactor );
      float band2 = smoothstep( 0.44, 0.53, lightFactor );
      float band3 = smoothstep( 0.72, 0.82, lightFactor );
      float wcStep = 0.48 + band1 * 0.20 + band2 * 0.20 + band3 * 0.18;

      // Preserve base hue while gently stepping light into watercolor bands
      float smoothRatio = mix( 1.0, wcStep / max( 0.32, lightFactor * 0.95 + 0.24 ), uToonStrength * 0.58 );
      outgoingLight *= clamp( smoothRatio, 0.72, 1.24 );

      // Warm cream sunlit highlights vs cool slate-lavender / indigo shadows
      // Cloudy weather shifts washes gently toward soft pastel misty blue
      float mistyBlend = clamp( uSketchCloud * (1.0 - uSketchRain) * 0.65, 0.0, 0.65 );
      vec3 warmWash = mix( uAnimeWarmTint, vec3( 0.88, 0.93, 0.99 ), mistyBlend );
      vec3 coolWash = mix( uAnimeCoolTint, vec3( 0.54, 0.64, 0.79 ), mistyBlend * 0.6 + uSketchRain * 0.35 );
      vec3 shadowColor = mix( uAnimeDeepTint, coolWash, band1 );
      vec3 washTint = mix( shadowColor, warmWash, band2 * 0.65 + band3 * 0.35 );
      outgoingLight = mix( outgoingLight, outgoingLight * washTint * 1.12, 0.30 );

      // Subtle cool lavender lift inside darkest crevices so shadows stay airy, never pure black
      outgoingLight = mix( outgoingLight, max( outgoingLight, diffuseColor.rgb * uAnimeCoolTint * 0.42 ), (1.0 - band1) * 0.28 );

      // Procedural fountain-pen cross-hatching in shadows (tier-gated & distance-faded)
      if ( uSketchTier > 0.5 && uHatchStrength > 0.005 ) {
        float camDist = distance( cameraPosition, vAnimeWorldPos );
        float distFade = 1.0 - smoothstep( 26.0, 68.0, camDist );
        float midMask = 1.0 - smoothstep( 0.38, 0.62, lightFactor );
        float deepMask = 1.0 - smoothstep( 0.16, 0.36, lightFactor );

        if ( midMask > 0.01 && distFade > 0.01 ) {
          vec3 hPos = ${useLocalHatch ? 'vAnimeLocalPos' : 'vAnimeWorldPos'};
          vec3 hNrm = ${useLocalHatch ? 'normalize( vAnimeLocalNormal )' : 'animeN'};
          bool useCross = ( uSketchTier > 1.5 ) && ( deepMask > 0.15 );
          float hPattern = sketchTriplanarHatch( hPos, hNrm, uHatchScale, deepMask, useCross );
          float hWeight = ( midMask * 0.48 + deepMask * 0.52 ) * uHatchStrength * distFade;
          vec3 sepiaInk = vec3( 0.165, 0.125, 0.102 ); // #2a201a
          outgoingLight = mix( outgoingLight, sepiaInk, clamp( hPattern * hWeight, 0.0, 0.30 ) );
        }
      }

      // Soft view-dependent Fresnel rim light (stronger on sunlit silhouette edge)
      float animeSunLit = smoothstep( 0.22, 0.80, rawSunDot );
      float animeRimMask = 0.35 + 0.65 * animeSunLit;
      outgoingLight += uAnimeRimColor * ( animeFresnel * uAnimeRimIntensity * animeRimMask );

      // Subtle subsurface backlight glow for foliage canopies and grass
      if ( uAnimeSubsurface > 0.001 ) {
        float backLight = pow( max( dot( animeV, -normalize( uAnimeSunDir ) ), 0.0 ), 2.2 );
        outgoingLight += diffuseColor.rgb * vec3( 0.96, 1.0, 0.62 ) * ( backLight * uAnimeSubsurface + 0.04 * uAnimeSubsurface );
      }
      #include <opaque_fragment>
      `,
    );
  };

  material.needsUpdate = true;
  return material;
}

export interface ToonOutlineOptions {
  thickness?: number;
  color?: number;
  boil?: boolean;
  boilAmplitude?: number;
  sketchUniforms?: SketchSharedUniforms;
}

/**
 * Creates a crisp warm sepia-ink inverted-hull outline mesh (#2a201a).
 * Hero characters and landmarks can enable subtle stepped 4.5 FPS line boil.
 */
export function createToonOutlineMesh(
  geometry: THREE.BufferGeometry,
  thickness = 1.045,
  color = SEPIA_INK_HEX,
  options?: Pick<ToonOutlineOptions, 'boil' | 'boilAmplitude' | 'sketchUniforms'>,
): THREE.Mesh {
  let outlineMat: THREE.Material;
  const useBoil = Boolean(options?.boil && options.sketchUniforms);

  if (useBoil && options?.sketchUniforms) {
    const shared = options.sketchUniforms;
    outlineMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uBoilTime: shared.boilTimeUniform,
        uSketchTier: shared.sketchTierUniform,
        uBoilAmp: { value: options.boilAmplitude ?? 0.012 },
      },
      vertexShader: /* glsl */ `
        uniform float uBoilTime;
        uniform float uSketchTier;
        uniform float uBoilAmp;
        void main() {
          vec3 pos = position;
          if (uSketchTier > 1.5) {
            float seed = dot(floor(position * 14.0), vec3(12.9898, 78.233, 37.719));
            float frameHash = sin(seed + uBoilTime * 19.37) * 43758.5453;
            float jitter = (fract(frameHash) - 0.5) * 2.0 * uBoilAmp;
            pos += normalize(normal + vec3(0.0001)) * jitter;
          }
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        void main() {
          gl_FragColor = vec4(uColor, 1.0);
        }
      `,
    });
  } else {
    outlineMat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.BackSide,
    });
  }

  const mesh = new THREE.Mesh(geometry, outlineMat);
  mesh.scale.setScalar(thickness);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.__isInkOutline = true;
  return mesh;
}

export interface SketchbookPassOptions {
  /** Whether to attach inverted-hull sepia outlines on qualifying solid opaque meshes */
  addOutlines?: boolean;
  outlineThickness?: number;
  /** Enables subtle 4.5 FPS contour boil on hero landmarks */
  heroBoil?: boolean;
  boilAmplitude?: number;
  hatchStrength?: number;
  hatchScale?: number;
  toonStrength?: number;
  rimIntensity?: number;
  /** Minimum bounding radius to qualify for world architectural outline */
  minOutlineRadius?: number;
}

/**
 * Traverses a static architectural/landmark Group and upgrades opaque MeshStandardMaterials
 * into the watercolor + triplanar hatching pipeline, optionally attaching sepia inverted-hull
 * outlines strictly to solid opaque meshes (never water, decals, emissives, or foliage cards).
 */
export function applySketchbookToObject3D(
  root: THREE.Object3D,
  sketchUniforms: SketchSharedUniforms,
  disposables: Array<{ dispose: () => void }>,
  outlineBucket?: THREE.Mesh[],
  options: SketchbookPassOptions = {},
): void {
  const addOutlines = options.addOutlines ?? false;
  const outlineThickness = options.outlineThickness ?? 1.022;
  const minOutlineRadius = options.minOutlineRadius ?? 0.55;
  const enhancedMats = new Set<THREE.MeshStandardMaterial>();
  const outlineTargets: THREE.Mesh[] = [];

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData.__isInkOutline) return;
    if (Array.isArray(obj.material)) return;
    const mat = obj.material;

    // Skip transparent decals, water, additive glow cones, focus rings, sky dome
    if (mat.transparent || mat.polygonOffset || mat.depthWrite === false) return;
    if (!(mat instanceof THREE.MeshStandardMaterial)) return;

    // Skip bright emissive runes, crystals, lantern cores, window panes
    const isBrightEmissive = mat.emissiveIntensity > 0.65;
    if (!isBrightEmissive && !enhancedMats.has(mat)) {
      enhanceAnimeStandardMaterial(mat, {
        timeUniform: sketchUniforms.timeUniform,
        sunDirUniform: sketchUniforms.sunDirUniform,
        sketchUniforms,
        hatchStrength: options.hatchStrength ?? 0.34,
        hatchScale: options.hatchScale ?? 1.45,
        toonStrength: options.toonStrength ?? 0.65,
        rimIntensity: options.rimIntensity ?? 0.2,
        useLocalHatch: false,
      });
      enhancedMats.add(mat);
    }

    // Strict outline whitelist: solid opaque meshes only, excluding open double-sided planes & emissives
    if (
      addOutlines &&
      !isBrightEmissive &&
      mat.side !== THREE.DoubleSide &&
      obj.geometry instanceof THREE.BufferGeometry
    ) {
      if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
      const rad = obj.geometry.boundingSphere?.radius ?? 0;
      if (rad >= minOutlineRadius && rad <= 26) {
        outlineTargets.push(obj);
      }
    }
  });

  // Attach outlines after traversal to avoid mutating child arrays mid-traverse
  for (let i = 0; i < outlineTargets.length; i++) {
    const mesh = outlineTargets[i];
    if (mesh.children.some((c) => c.userData.__isInkOutline)) continue;
    const out = createToonOutlineMesh(mesh.geometry, outlineThickness, SEPIA_INK_HEX, {
      boil: options.heroBoil,
      boilAmplitude: options.boilAmplitude ?? 0.015,
      sketchUniforms,
    });
    mesh.add(out);
    if (outlineBucket) outlineBucket.push(out);
    disposables.push(out.material as THREE.Material);
  }
}

/**
 * Custom soft sepia Sobel luminance edge-detection pass for EffectComposer (High preset only).
 * Placed BEFORE UnrealBloomPass (Guardrail 4) and masks high-luminance/emissive/sky pixels
 * with a gentle threshold so it inks crisp architectural edges rather than watercolor brush blotches.
 */
export function createSketchInkEdgePass(width: number, height: number): ShaderPass {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uResolution: { value: new THREE.Vector2(Math.max(1, width), Math.max(1, height)) },
      uInkColor: { value: new THREE.Color(SEPIA_INK_HEX) },
      uStrength: { value: 0.42 },
      uThreshold: { value: 0.145 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 uResolution;
      uniform vec3 uInkColor;
      uniform float uStrength;
      uniform float uThreshold;
      varying vec2 vUv;

      float lumOf(vec3 c) {
        return dot(c, vec3(0.299, 0.587, 0.114));
      }

      void main() {
        vec4 center = texture2D(tDiffuse, vUv);
        float cLum = lumOf(center.rgb);

        // Mask very bright emissive crystals, portals, and sky glow so bloom stays luminous
        float brightMask = 1.0 - smoothstep(0.92, 1.35, cLum);
        if (brightMask < 0.05) {
          gl_FragColor = center;
          return;
        }

        vec2 px = vec2(1.0) / uResolution;
        float tl = lumOf(texture2D(tDiffuse, vUv + vec2(-px.x,  px.y)).rgb);
        float tc = lumOf(texture2D(tDiffuse, vUv + vec2( 0.0,   px.y)).rgb);
        float tr = lumOf(texture2D(tDiffuse, vUv + vec2( px.x,  px.y)).rgb);
        float ml = lumOf(texture2D(tDiffuse, vUv + vec2(-px.x,  0.0 )).rgb);
        float mr = lumOf(texture2D(tDiffuse, vUv + vec2( px.x,  0.0 )).rgb);
        float bl = lumOf(texture2D(tDiffuse, vUv + vec2(-px.x, -px.y)).rgb);
        float bc = lumOf(texture2D(tDiffuse, vUv + vec2( 0.0,  -px.y)).rgb);
        float br = lumOf(texture2D(tDiffuse, vUv + vec2( px.x, -px.y)).rgb);

        float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
        float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
        float edge = sqrt(gx * gx + gy * gy);

        // Gentle threshold avoids inking soft watercolor brush mottling
        float inkMask = smoothstep(uThreshold, uThreshold + 0.24, edge) * uStrength * brightMask;
        vec3 result = mix(center.rgb, uInkColor, clamp(inkMask, 0.0, 0.62));
        gl_FragColor = vec4(result, center.a);
      }
    `,
  });
  return pass;
}

export interface SkyDomeController {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  uniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uCloudCover: { value: number };
    uRainFactor: { value: number };
  };
}

/**
 * Pastel watercolor-wash GLSL sky dome with painted puffy cloud clusters carrying
 * warm undersides and faint sepia-inked top rims. Cloudy shifts to misty pastel blue.
 */
export function createSkyDome(): SkyDomeController {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.45, 0.62, -0.58).normalize() },
    uCloudCover: { value: 0.25 },
    uRainFactor: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uCloudCover;
      uniform float uRainFactor;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise2(p);
          p = rot * p * 2.05 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.25, 1.0);
        float skyT = smoothstep(0.0, 0.88, max(h, 0.0));

        // Subtle watercolor paper pigment wash variation across sky
        float wash = fbm(dir.xz * 2.4 + vec2(dir.y * 1.8, -dir.y * 1.1));

        // Sunny palette: watercolor cerulean zenith + warm cream horizon (#fff4dc)
        vec3 sunnyZenith = vec3(0.24, 0.48, 0.78);
        vec3 sunnyMid = vec3(0.50, 0.72, 0.90);
        vec3 sunnyHorizon = vec3(0.96, 0.93, 0.84);

        // Cloudy palette: soft pastel misty blue washes
        vec3 cloudyZenith = vec3(0.42, 0.53, 0.68);
        vec3 cloudyHorizon = vec3(0.76, 0.83, 0.90);

        // Rainy palette: cool moody watercolor blue-grey
        vec3 rainZenith = vec3(0.22, 0.28, 0.37);
        vec3 rainHorizon = vec3(0.46, 0.54, 0.63);

        float cloudT = clamp(uCloudCover * 0.88, 0.0, 1.0);
        vec3 zenith = mix(sunnyZenith, cloudyZenith, cloudT);
        zenith = mix(zenith, rainZenith, uRainFactor);

        vec3 horizon = mix(sunnyHorizon, cloudyHorizon, cloudT);
        horizon = mix(horizon, rainHorizon, uRainFactor);

        vec3 mid = mix(sunnyMid, mix(cloudyZenith, cloudyHorizon, 0.58), cloudT * 0.82);
        mid = mix(mid, mix(rainZenith, rainHorizon, 0.52), uRainFactor);

        vec3 skyCol = mix(horizon, mid, smoothstep(0.0, 0.34, skyT));
        skyCol = mix(skyCol, zenith, smoothstep(0.26, 0.96, skyT));
        skyCol *= 0.95 + wash * 0.10;

        // Warm watercolor cream horizon glow
        float horizonGlow = exp(-abs(dir.y) * 8.5) * (1.0 - uRainFactor * 0.78);
        skyCol += vec3(0.18, 0.14, 0.06) * horizonGlow * (0.48 - cloudT * 0.22);

        // Sun disc painted softly like gouache on cream paper
        vec3 sDir = normalize(uSunDir);
        float sunDot = max(dot(dir, sDir), 0.0);
        float sunVis = (1.0 - uRainFactor * 0.92) * (1.0 - uCloudCover * 0.52);
        float sunHalo = pow(sunDot, 10.0) * 0.36 + pow(sunDot, 68.0) * 0.52;
        float sunDisc = smoothstep(0.9960, 0.9985, sunDot);
        skyCol += vec3(1.0, 0.93, 0.76) * sunHalo * sunVis;
        skyCol += vec3(1.0, 0.97, 0.88) * sunDisc * sunVis * 1.15;

        // Painted puffy clouds with warm undersides and faint inked top rims
        if (dir.y > 0.02) {
          vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.32;
          cloudUv += vec2(uTime * 0.015, uTime * 0.006);
          float cBase = fbm(cloudUv);
          float cDetail = fbm(cloudUv * 2.2 - vec2(uTime * 0.018, 0.0));
          float density = cBase * 0.72 + cDetail * 0.28;

          float threshold = mix(0.55, 0.27, clamp(uCloudCover * 0.72 + uRainFactor * 0.34, 0.0, 1.0));
          float cloudMask = smoothstep(threshold, threshold + 0.20, density);
          cloudMask *= smoothstep(0.02, 0.17, dir.y);

          // Delicate hand-drawn rim stroke along cloud silhouette top edge
          float rimBand = smoothstep(threshold - 0.02, threshold + 0.03, density)
            * (1.0 - smoothstep(threshold + 0.03, threshold + 0.08, density));
          rimBand *= smoothstep(0.05, 0.22, dir.y);

          float lightSide = smoothstep(0.32, 0.74, fbm(cloudUv + sDir.xz * 0.14));
          vec3 cloudCream = mix(vec3(0.99, 0.96, 0.90), vec3(0.74, 0.80, 0.87), uRainFactor * 0.85);
          vec3 cloudWarmUnder = mix(vec3(0.84, 0.80, 0.78), vec3(0.42, 0.49, 0.60), clamp(uCloudCover * 0.45 + uRainFactor * 0.65, 0.0, 1.0));
          vec3 cloudCol = mix(cloudWarmUnder, cloudCream, lightSide * (1.0 - uRainFactor * 0.45) + 0.24);

          cloudCol += vec3(1.0, 0.94, 0.80) * pow(sunDot, 8.0) * 0.28 * (1.0 - uRainFactor);
          skyCol = mix(skyCol, cloudCol, cloudMask * mix(0.88, 0.94, uRainFactor));

          // Soft sepia/slate inked contour along painted cloud edge
          vec3 cloudInk = mix(vec3(0.46, 0.44, 0.48), vec3(0.28, 0.32, 0.40), uRainFactor);
          skyCol = mix(skyCol, cloudInk, rimBand * mix(0.18, 0.25, uRainFactor));
        }

        // Below-horizon soft pastel mist wash
        if (dir.y < 0.0) {
          vec3 lowerMist = mix(horizon * 0.94, vec3(0.42, 0.50, 0.58), uRainFactor * 0.52);
          skyCol = mix(skyCol, lowerMist, smoothstep(0.0, -0.2, dir.y));
        }

        gl_FragColor = vec4(skyCol, 1.0);
      }
    `,
  });

  const geo = new THREE.SphereGeometry(240, 32, 20);
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, material, uniforms };
}

export interface WaterMaterialController {
  material: THREE.ShaderMaterial;
  uniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uRainFactor: { value: number };
    uShallowColor: { value: THREE.Color };
    uDeepColor: { value: THREE.Color };
  };
}

/**
 * Stylized cerulean/teal watercolor water shader with sketchy white gouache ripple lines,
 * crisp inked shoreline foam strokes, and concentric rain ring ripples.
 */
export function createWaterMaterial(options?: {
  shallowColor?: number;
  deepColor?: number;
  isFountain?: boolean;
}): WaterMaterialController {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.45, 0.62, -0.58).normalize() },
    uRainFactor: { value: 0.0 },
    uShallowColor: { value: new THREE.Color(options?.shallowColor ?? 0x62c9d4) },
    uDeepColor: { value: new THREE.Color(options?.deepColor ?? 0x2d6d96) },
    uIsFountain: { value: options?.isFountain ? 1.0 : 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uIsFountain;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(pos.x * 1.4 + uTime * 1.9) * cos(pos.z * 1.1 - uTime * 1.4) * 0.045;
        if (uIsFountain > 0.5) {
          wave *= 0.35;
        }
        pos.y += wave;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uRainFactor;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform float uIsFountain;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormal;

      float wavePattern(vec2 p, float t) {
        float w1 = sin(p.x * 3.1 + t * 1.2) * cos(p.y * 2.7 - t * 1.0);
        float w2 = sin(p.x * 5.7 - p.y * 4.3 + t * 1.7) * 0.5;
        float w3 = cos(p.x * 2.3 + p.y * 6.1 - t * 1.1) * 0.35;
        return (w1 + w2 + w3) * 0.5 + 0.5;
      }

      void main() {
        vec2 uvA = vWorldPos.xz * 0.36 + vec2(uTime * 0.06, uTime * 0.19);
        vec2 uvB = vWorldPos.xz * 0.52 + vec2(-uTime * 0.12, uTime * 0.14);
        float rippleA = wavePattern(uvA, uTime);
        float rippleB = wavePattern(uvB, uTime * 1.15);
        float ripple = (rippleA + rippleB) * 0.5;

        // Rain concentric ink-white ring shimmer
        float rainRing = 0.0;
        if (uRainFactor > 0.05) {
          vec2 cell = fract(vWorldPos.xz * 0.9) - 0.5;
          float phase = fract(uTime * 1.8 + sin(dot(floor(vWorldPos.xz * 0.9), vec2(12.9, 78.2))) * 4.3);
          float ring = abs(length(cell) - phase * 0.45);
          rainRing = smoothstep(0.055, 0.0, ring) * (1.0 - phase) * uRainFactor * 0.65;
        }

        // Edge factor for shoreline foam & ink border
        float edgeDist = uIsFountain > 0.5
          ? length(vUv - vec2(0.5)) * 2.0
          : abs(vUv.x - 0.5) * 2.0;

        // Soft 3-band watercolor depth wash
        float rawDepth = smoothstep(0.95, 0.20, edgeDist);
        float wcDepth = mix(rawDepth, floor(rawDepth * 3.0 + 0.35) / 3.0, 0.45);
        vec3 waterCol = mix(uShallowColor, uDeepColor, wcDepth * 0.82);

        // Soft watercolor sky reflection wash
        vec3 n = normalize(vec3((rippleA - 0.5) * 0.22, 1.0, (rippleB - 0.5) * 0.22));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
        vec3 skyRefl = mix(vec3(0.84, 0.91, 0.96), vec3(0.50, 0.58, 0.67), uRainFactor);
        waterCol = mix(waterCol, skyRefl, fresnel * 0.48);

        // Sketchy white gouache ripple lines across the surface
        float gouacheLine = smoothstep(0.76, 0.83, ripple) * (1.0 - smoothstep(0.85, 0.91, ripple));
        float gouacheFine = smoothstep(0.80, 0.86, rippleA * rippleB * 1.48);
        vec3 gouacheCol = mix(vec3(0.98, 0.96, 0.91), vec3(0.85, 0.90, 0.95), uRainFactor);
        waterCol = mix(waterCol, gouacheCol, clamp((gouacheLine * 0.65 + gouacheFine * 0.45) * (1.0 - uRainFactor * 0.35), 0.0, 0.8));

        // Crisp shoreline foam strokes + faint sepia outer bank contour
        float foamNoise = sin(vWorldPos.z * 2.5 + uTime * 2.4) * 0.04 + cos(vWorldPos.x * 3.1 - uTime * 1.8) * 0.03;
        float foamMask = smoothstep(0.75 + foamNoise, 0.91 + foamNoise, edgeDist);
        float shoreInk = smoothstep(0.91 + foamNoise, 0.95 + foamNoise, edgeDist);
        waterCol = mix(waterCol, gouacheCol, clamp(foamMask * 0.88 + rainRing * 0.6, 0.0, 1.0));
        waterCol = mix(waterCol, vec3(0.18, 0.15, 0.14), shoreInk * 0.35);

        // Warm cream sun glint
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = smoothstep(0.72, 0.92, pow(max(dot(n, halfVec), 0.0), 32.0)) * (1.0 - uRainFactor * 0.85);
        waterCol += vec3(1.0, 0.95, 0.84) * spec * 0.72;

        float alpha = mix(0.76, 0.94, clamp(wcDepth + foamMask * 0.5, 0.0, 1.0));
        gl_FragColor = vec4(waterCol, alpha);
      }
    `,
  });

  return { material, uniforms };
}

export interface GodRayMaterialController {
  material: THREE.ShaderMaterial;
  uniforms: {
    uTime: { value: number };
    uOpacity: { value: number };
    uColor: { value: THREE.Color };
  };
}

/**
 * Soft translucent sunlit god-ray cone shader fading smoothly along height and grazing angles.
 */
export function createGodRayMaterial(color = 0xfff3d4): GodRayMaterialController {
  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0.22 },
    uColor: { value: new THREE.Color(color) },
  };

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 v = normalize(vViewPos);
        float edgeFade = pow(abs(dot(vNormalView, v)), 1.65);
        float vertFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float shimmer = 0.84 + 0.16 * sin(vUv.x * 18.8495 + uTime * 0.7);
        float alpha = edgeFade * vertFade * shimmer * uOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  return { material, uniforms };
}

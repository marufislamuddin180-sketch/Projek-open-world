import * as THREE from 'three';
import {
  enhanceAnimeStandardMaterial,
  createToonOutlineMesh,
  createWaterMaterial,
  SEPIA_INK_HEX,
  type WaterMaterialController,
  type SketchSharedUniforms,
} from '../engine/shaders';
import {
  createChibiFaceTexture,
  drawChibiFaceCanvas,
  type EyeBlinkState,
  type TextureLibrary,
} from '../engine/textures';
import { SKY_ISLAND_RADIUS, SKY_ISLAND_SLAB_THICKNESS } from '../engine/terrain';
import type { AccessoryStyle, BackpackStyle, HairStyle } from '../data/cosmeticsData';

export interface ChibiRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  scarf?: THREE.Mesh;
  cloakMesh?: THREE.Mesh;
  backpackGroup?: THREE.Group;
  hairSpringGroup: THREE.Group;
  accessoryGroup: THREE.Group;
  outfitMat?: THREE.MeshStandardMaterial;
  hairMat?: THREE.MeshStandardMaterial;
  skinMat?: THREE.MeshStandardMaterial;
  accentMat?: THREE.MeshStandardMaterial;
  questMarker?: THREE.Group;
  outlineMeshes: THREE.Mesh[];
  // Procedural blinking state
  blinkTimer: number;
  blinkPhase: number;
  currentBlink: EyeBlinkState;
  setBlinkState: (state: EyeBlinkState) => void;
  setOutlinesVisible: (visible: boolean) => void;
  // Secondary spring bounce state
  springY: number;
  springVel: number;
  dispose: () => void;
}

export interface ChibiOptions {
  outfitColor: number;
  hairColor: number;
  accentColor: number;
  skinToneHex?: string;
  eyeColorHex?: string;
  hairStyle?: HairStyle;
  hatStyle?: 'none' | 'wizard' | 'straw' | 'sailor' | 'ranger' | 'crown';
  backpackStyle?: BackpackStyle;
  accessory?: AccessoryStyle;
  hasBackpack?: boolean;
  hasStaff?: boolean;
  isPlayer?: boolean;
  outlinesVisible?: boolean;
  timeUniform: { value: number };
  sunDirUniform: { value: THREE.Vector3 };
  sketchUniforms?: SketchSharedUniforms;
  contactShadowTex: THREE.CanvasTexture;
}

export function buildChibiCharacter(opts: ChibiOptions): ChibiRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const outlineMeshes: THREE.Mesh[] = [];
  const outlinesVisible = opts.outlinesVisible ?? true;
  const skinHex = opts.skinToneHex ?? '#ffe2cb';
  const eyeHex = opts.eyeColorHex ?? '#2e5da8';

  const trackOutline = (mesh: THREE.Mesh, geo: THREE.BufferGeometry, thickness: number) => {
    const out = createToonOutlineMesh(geo, thickness, SEPIA_INK_HEX, {
      boil: true,
      boilAmplitude: 0.0085,
      sketchUniforms: opts.sketchUniforms,
    });
    out.visible = outlinesVisible;
    mesh.add(out);
    outlineMeshes.push(out);
    disposables.push(out.material as THREE.Material);
    return out;
  };

  // Guardrail 2: keep anime chibi skin clean & expressive (hatchStrength: 0.0)
  const skinMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(skinHex),
      roughness: 0.72,
      metalness: 0.0,
    }),
    {
      rimColor: 0xfff4dc,
      rimIntensity: 0.34,
      timeUniform: opts.timeUniform,
      sunDirUniform: opts.sunDirUniform,
      sketchUniforms: opts.sketchUniforms,
      useLocalHatch: true,
      hatchStrength: 0.0,
      toonStrength: 0.52,
    },
  );
  // Guardrail 1: object/local-space cross-hatching pinned to moving character outfits
  const outfitMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: opts.outfitColor,
      roughness: 0.62,
      metalness: 0.04,
    }),
    {
      rimColor: 0xfff4dc,
      rimIntensity: 0.38,
      timeUniform: opts.timeUniform,
      sunDirUniform: opts.sunDirUniform,
      sketchUniforms: opts.sketchUniforms,
      useLocalHatch: true,
      hatchStrength: 0.24,
      hatchScale: 8.5,
    },
  );
  const accentMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: opts.accentColor,
      roughness: 0.38,
      metalness: 0.16,
    }),
    {
      rimColor: 0xfff4dc,
      rimIntensity: 0.4,
      timeUniform: opts.timeUniform,
      sunDirUniform: opts.sunDirUniform,
      sketchUniforms: opts.sketchUniforms,
      useLocalHatch: true,
      hatchStrength: 0.22,
      hatchScale: 8.5,
    },
  );
  const hairMat = enhanceAnimeStandardMaterial(
    new THREE.MeshStandardMaterial({
      color: opts.hairColor,
      roughness: 0.46,
      metalness: 0.05,
    }),
    {
      rimColor: 0xfff4dc,
      rimIntensity: 0.42,
      timeUniform: opts.timeUniform,
      sunDirUniform: opts.sunDirUniform,
      sketchUniforms: opts.sketchUniforms,
      useLocalHatch: true,
      hatchStrength: 0.11,
      hatchScale: 10.5,
    },
  );
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c25,
    roughness: 0.58,
    metalness: 0.08,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.72,
    metalness: 0.06,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c44e,
    roughness: 0.24,
    metalness: 0.85,
  });

  disposables.push(skinMat, outfitMat, accentMat, hairMat, shoeMat, leatherMat, goldMat);

  // Soft radial contact shadow disc with polygonOffset to eliminate z-fighting
  const shadowGeo = new THREE.CircleGeometry(0.66, 20);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: opts.contactShadowTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);
  disposables.push(shadowGeo, shadowMat);

  // Legs (pivot at hip height 0.42)
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.22, 6, 10);
  const shoeGeo = new THREE.BoxGeometry(0.23, 0.14, 0.31);
  const cuffGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.06, 10);
  disposables.push(legGeo, shoeGeo, cuffGeo);

  const buildLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, 0.42, 0);
    const lMesh = new THREE.Mesh(legGeo, outfitMat);
    lMesh.position.y = -0.15;
    lMesh.castShadow = true;
    trackOutline(lMesh, legGeo, 1.07);
    const cuff = new THREE.Mesh(cuffGeo, accentMat);
    cuff.position.set(0, -0.27, 0);
    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.35, 0.05);
    shoe.castShadow = true;
    trackOutline(shoe, shoeGeo, 1.06);
    leg.add(lMesh, cuff, shoe);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Sculpted Tunic / Torso with flared skirt hem
  const torsoGeo = new THREE.CylinderGeometry(0.24, 0.36, 0.62, 14);
  const torso = new THREE.Mesh(torsoGeo, outfitMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  torso.receiveShadow = true;
  trackOutline(torso, torsoGeo, 1.055);
  bodyPivot.add(torso);

  const hemGeo = new THREE.TorusGeometry(0.355, 0.045, 8, 18);
  hemGeo.rotateX(Math.PI / 2);
  const hem = new THREE.Mesh(hemGeo, accentMat);
  hem.position.y = 0.43;
  bodyPivot.add(hem);
  disposables.push(torsoGeo, hemGeo);

  // Belt & brass buckle
  const beltGeo = new THREE.CylinderGeometry(0.305, 0.315, 0.09, 14);
  const belt = new THREE.Mesh(beltGeo, shoeMat);
  belt.position.y = 0.56;
  const buckleGeo = new THREE.BoxGeometry(0.12, 0.11, 0.06);
  const buckle = new THREE.Mesh(buckleGeo, goldMat);
  buckle.position.set(0, 0.56, 0.3);
  bodyPivot.add(belt, buckle);
  disposables.push(beltGeo, buckleGeo);

  // Scarf / collar accent
  const scarfGeo = new THREE.TorusGeometry(0.265, 0.075, 8, 16);
  scarfGeo.rotateX(Math.PI / 2);
  const scarf = new THREE.Mesh(scarfGeo, accentMat);
  scarf.position.y = 1.0;
  scarf.castShadow = true;
  trackOutline(scarf, scarfGeo, 1.06);
  bodyPivot.add(scarf);
  disposables.push(scarfGeo);

  // Optional player cloak / adventurer cape
  let cloakMesh: THREE.Mesh | undefined;
  if (opts.isPlayer || opts.hasBackpack) {
    const capeGeo = new THREE.BoxGeometry(0.46, 0.5, 0.06);
    capeGeo.translate(0, -0.23, 0);
    cloakMesh = new THREE.Mesh(capeGeo, accentMat);
    cloakMesh.position.set(0, 0.96, -0.22);
    cloakMesh.rotation.x = 0.18;
    cloakMesh.castShadow = true;
    trackOutline(cloakMesh, capeGeo, 1.05);
    bodyPivot.add(cloakMesh);
    disposables.push(capeGeo);
  }

  // Sculpted Backpack slot (supports explorer, satchel, wings)
  const backpackStyle: BackpackStyle =
    opts.backpackStyle ?? (opts.hasBackpack ? 'explorer' : 'none');
  let backpackGroup: THREE.Group | undefined;
  if (backpackStyle !== 'none') {
    backpackGroup = new THREE.Group();
    backpackGroup.position.set(0, 0.72, -0.34);
    backpackGroup.userData.baseY = 0.72;
    if (backpackStyle === 'explorer') {
      const bagGeo = new THREE.BoxGeometry(0.42, 0.44, 0.24);
      const bag = new THREE.Mesh(bagGeo, leatherMat);
      bag.castShadow = true;
      trackOutline(bag, bagGeo, 1.055);
      const flapGeo = new THREE.BoxGeometry(0.44, 0.14, 0.26);
      const flap = new THREE.Mesh(flapGeo, shoeMat);
      flap.position.y = 0.18;
      const claspGeo = new THREE.BoxGeometry(0.1, 0.1, 0.06);
      const clasp = new THREE.Mesh(claspGeo, goldMat);
      clasp.position.set(0, 0.14, -0.14);
      const rollGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.44, 10);
      rollGeo.rotateZ(Math.PI / 2);
      const roll = new THREE.Mesh(rollGeo, accentMat);
      roll.position.set(0, 0.28, 0);
      backpackGroup.add(bag, flap, clasp, roll);
      disposables.push(bagGeo, flapGeo, claspGeo, rollGeo);
    } else if (backpackStyle === 'satchel') {
      const bagGeo = new THREE.BoxGeometry(0.38, 0.3, 0.18);
      const bag = new THREE.Mesh(bagGeo, leatherMat);
      bag.rotation.z = -0.12;
      trackOutline(bag, bagGeo, 1.055);
      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldMat);
      badge.position.set(0, 0, -0.11);
      backpackGroup.add(bag, badge);
      disposables.push(bagGeo, badge.geometry);
    } else if (backpackStyle === 'wings') {
      const wingMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xbae6fd,
        emissiveIntensity: 0.28,
        roughness: 0.4,
      });
      const wingGeo = new THREE.BoxGeometry(0.54, 0.22, 0.06);
      disposables.push(wingMat, wingGeo);
      for (const s of [-1, 1]) {
        const w = new THREE.Mesh(wingGeo, wingMat);
        w.position.set(s * 0.36, 0.16, -0.04);
        w.rotation.set(0.15, s * -0.25, s * 0.42);
        trackOutline(w, wingGeo, 1.05);
        backpackGroup.add(w);
      }
    }
    bodyPivot.add(backpackGroup);
  }

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.26, 6, 8);
  const handGeo = new THREE.SphereGeometry(0.085, 8, 8);
  const sleeveGeo = new THREE.CylinderGeometry(0.11, 0.105, 0.08, 10);
  disposables.push(armGeo, handGeo, sleeveGeo);

  const buildArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, 0.94, 0);
    const aMesh = new THREE.Mesh(armGeo, outfitMat);
    aMesh.position.y = -0.14;
    aMesh.castShadow = true;
    trackOutline(aMesh, armGeo, 1.08);
    const sleeve = new THREE.Mesh(sleeveGeo, accentMat);
    sleeve.position.y = -0.24;
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.32;
    arm.add(aMesh, sleeve, hand);
    return arm;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Optional sage/academy staff in right hand
  if (opts.hasStaff) {
    const staffGeo = new THREE.CylinderGeometry(0.032, 0.036, 1.65, 8);
    const orbGeo = new THREE.OctahedronGeometry(0.15, 1);
    const staffMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.7 });
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.6,
      roughness: 0.15,
      metalness: 0.3,
    });
    const staff = new THREE.Mesh(staffGeo, staffMat);
    staff.position.set(0.08, -0.02, 0.16);
    staff.rotation.x = 0.2;
    const orb = new THREE.Mesh(orbGeo, orbMat);
    orb.position.set(0, 0.9, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 16), goldMat);
    ring.rotation.x = Math.PI * 0.35;
    orb.add(ring);
    staff.add(orb);
    rightArm.add(staff);
    disposables.push(staffGeo, orbGeo, staffMat, orbMat, ring.geometry);
  }

  // Head Group (chibi proportions: expressive large head)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.08, 0);
  bodyPivot.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.46, 20, 16);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.position.y = 0.4;
  headMesh.scale.set(1.04, 0.96, 1.0);
  headMesh.castShadow = true;
  trackOutline(headMesh, headGeo, 1.05);
  headGroup.add(headMesh);
  disposables.push(headGeo);

  // Expressive anime face canvas texture with live blink support
  const faceTex = createChibiFaceTexture(eyeHex, skinHex);
  const faceCanvas = faceTex.image as HTMLCanvasElement;
  const faceCtx = faceCanvas.getContext('2d')!;
  const faceGeo = new THREE.SphereGeometry(
    0.468,
    16,
    12,
    Math.PI * 0.24,
    Math.PI * 0.52,
    Math.PI * 0.26,
    Math.PI * 0.46,
  );
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.72,
    metalness: 0.0,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const facePlane = new THREE.Mesh(faceGeo, faceMat);
  // SphereGeometry center of phi=[0.24PI..0.76PI] already points toward +Z (front)
  facePlane.rotation.y = 0;
  facePlane.position.y = 0.4;
  facePlane.scale.set(1.04, 0.96, 1.0);
  headGroup.add(facePlane);
  disposables.push(faceTex, faceGeo, faceMat);

  // Hair cap (covering crown cleanly above eyes)
  const hairCapGeo = new THREE.SphereGeometry(0.495, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.45, -0.02);
  hairCap.scale.set(1.04, 0.96, 1.04);
  hairCap.castShadow = true;
  trackOutline(hairCap, hairCapGeo, 1.042);
  headGroup.add(hairCap);
  disposables.push(hairCapGeo);

  // Soft sculpted anime bangs draped gently over forehead rim above the eyes
  const bangGeo = new THREE.CapsuleGeometry(0.092, 0.16, 6, 10);
  disposables.push(bangGeo);
  for (let i = -2; i <= 2; i++) {
    const bang = new THREE.Mesh(bangGeo, hairMat);
    const absI = Math.abs(i);
    bang.position.set(i * 0.145, 0.62 - absI * 0.028, 0.415 - absI * 0.048);
    bang.rotation.z = -i * 0.16;
    bang.rotation.x = -0.26;
    bang.scale.set(1.12, 1.0, 0.66);
    headGroup.add(bang);
  }

  // Secondary spring-animated hair group (layering varies cleanly by hairStyle!)
  const hairSpringGroup = new THREE.Group();
  hairSpringGroup.position.set(0, 0.42, 0);
  hairSpringGroup.userData.baseY = 0.42;
  headGroup.add(hairSpringGroup);

  const hairStyle: HairStyle = opts.hairStyle ?? 'spiky';
  // Strictly back hemisphere (-Z): phi from 0.92PI (+X) through 1.5PI (-Z) to 2.08PI (-X)
  const backHairGeo = new THREE.SphereGeometry(
    0.49,
    18,
    12,
    Math.PI * 0.92,
    Math.PI * 1.16,
    Math.PI * 0.24,
    Math.PI * 0.54,
  );
  const backHair = new THREE.Mesh(backHairGeo, hairMat);
  backHair.position.set(0, -0.02, -0.04);
  backHair.scale.set(1.04, 0.98, 1.05);
  backHair.castShadow = true;
  trackOutline(backHair, backHairGeo, 1.042);
  hairSpringGroup.add(backHair);
  disposables.push(backHairGeo);

  if (hairStyle === 'spiky') {
    const spikeGeo = new THREE.ConeGeometry(0.14, 0.38, 6);
    disposables.push(spikeGeo);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const sp = new THREE.Mesh(spikeGeo, hairMat);
      sp.position.set(Math.cos(a) * 0.28, 0.42, Math.sin(a) * 0.24 - 0.08);
      sp.rotation.z = -Math.cos(a) * 0.55;
      sp.rotation.x = Math.sin(a) * 0.45 - 0.2;
      hairSpringGroup.add(sp);
    }
  } else if (hairStyle === 'bob') {
    const lobeGeo = new THREE.CapsuleGeometry(0.16, 0.28, 6, 10);
    disposables.push(lobeGeo);
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(lobeGeo, hairMat);
      l.position.set(s * 0.4, -0.06, -0.02);
      l.rotation.z = s * 0.14;
      trackOutline(l, lobeGeo, 1.045);
      hairSpringGroup.add(l);
    }
  } else if (hairStyle === 'ponytail') {
    const tailGeo = new THREE.ConeGeometry(0.18, 0.72, 10);
    const tail = new THREE.Mesh(tailGeo, hairMat);
    tail.position.set(0, 0.04, -0.58);
    tail.rotation.x = -0.65;
    trackOutline(tail, tailGeo, 1.05);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 6, 14), accentMat);
    tie.position.set(0, 0.22, -0.44);
    hairSpringGroup.add(tail, tie);
    disposables.push(tailGeo, tie.geometry);
  } else if (hairStyle === 'twintails') {
    const tailGeo = new THREE.CapsuleGeometry(0.11, 0.48, 6, 12);
    const tieGeo = new THREE.TorusGeometry(0.115, 0.04, 6, 12);
    disposables.push(tailGeo, tieGeo);
    for (const s of [-1, 1]) {
      const tail = new THREE.Mesh(tailGeo, hairMat);
      tail.position.set(s * 0.58, -0.06, -0.12);
      tail.rotation.z = s * 0.34;
      tail.rotation.x = -0.14;
      trackOutline(tail, tailGeo, 1.05);
      const tie = new THREE.Mesh(tieGeo, accentMat);
      tie.position.set(s * 0.49, 0.2, -0.08);
      tie.rotation.y = Math.PI * 0.5;
      hairSpringGroup.add(tail, tie);
    }
  } else if (hairStyle === 'wavy') {
    const waveGeo = new THREE.SphereGeometry(0.24, 12, 10);
    disposables.push(waveGeo);
    for (const s of [-1, 1]) {
      const w1 = new THREE.Mesh(waveGeo, hairMat);
      w1.position.set(s * 0.38, -0.1, -0.12);
      w1.scale.set(0.75, 1.35, 0.8);
      const w2 = new THREE.Mesh(waveGeo, hairMat);
      w2.position.set(s * 0.24, -0.28, -0.26);
      w2.scale.set(0.85, 1.15, 0.78);
      hairSpringGroup.add(w1, w2);
    }
  }

  // Accessory / Hat Group
  const accessoryGroup = new THREE.Group();
  headGroup.add(accessoryGroup);

  // NPC signature hats (preserved & sculpted cleanly)
  const hatStyle = opts.hatStyle ?? 'none';
  if (hatStyle === 'wizard' || opts.accessory === 'wizard_hat') {
    const brimGeo = new THREE.CylinderGeometry(0.68, 0.7, 0.06, 18);
    const coneGeo = new THREE.ConeGeometry(0.42, 0.74, 12);
    const brim = new THREE.Mesh(brimGeo, accentMat);
    brim.position.y = 0.8;
    brim.castShadow = true;
    const cone = new THREE.Mesh(coneGeo, opts.accessory === 'wizard_hat' ? new THREE.MeshStandardMaterial({ color: 0x6d4aff, roughness: 0.55 }) : outfitMat);
    cone.position.set(0, 1.16, -0.05);
    cone.rotation.x = -0.15;
    cone.castShadow = true;
    trackOutline(cone, coneGeo, 1.045);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.045, 6, 18), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.86, 0);
    accessoryGroup.add(brim, cone, band);
    disposables.push(brimGeo, coneGeo, band.geometry);
    if (opts.accessory === 'wizard_hat') disposables.push(cone.material as THREE.Material);
  } else if (hatStyle === 'straw') {
    const strawMat = new THREE.MeshStandardMaterial({ color: 0xe6c36e, roughness: 0.88 });
    const brimGeo = new THREE.CylinderGeometry(0.7, 0.72, 0.05, 18);
    const topGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.24, 14);
    const brim = new THREE.Mesh(brimGeo, strawMat);
    brim.position.y = 0.8;
    const top = new THREE.Mesh(topGeo, strawMat);
    top.position.y = 0.92;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.08, 14), accentMat);
    ribbon.position.y = 0.86;
    accessoryGroup.add(brim, top, ribbon);
    disposables.push(strawMat, brimGeo, topGeo, ribbon.geometry);
  } else if (hatStyle === 'sailor') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const capGeo = new THREE.CylinderGeometry(0.36, 0.42, 0.22, 16);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, 0.84, -0.02);
    cap.rotation.x = -0.1;
    const visorGeo = new THREE.BoxGeometry(0.5, 0.05, 0.28);
    const visor = new THREE.Mesh(visorGeo, outfitMat);
    visor.position.set(0, 0.76, 0.34);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldMat);
    crest.position.set(0, 0.86, 0.37);
    accessoryGroup.add(cap, visor, crest);
    disposables.push(capMat, capGeo, visorGeo, crest.geometry);
  } else if (hatStyle === 'ranger') {
    const beretGeo = new THREE.SphereGeometry(0.42, 14, 10);
    const beret = new THREE.Mesh(beretGeo, accentMat);
    beret.scale.set(1.1, 0.42, 1.05);
    beret.position.set(0.08, 0.82, -0.03);
    beret.rotation.z = -0.22;
    const featherGeo = new THREE.ConeGeometry(0.06, 0.44, 6);
    const feather = new THREE.Mesh(
      featherGeo,
      new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.5 }),
    );
    feather.position.set(0.42, 0.98, -0.08);
    feather.rotation.z = -0.65;
    accessoryGroup.add(beret, feather);
    disposables.push(beretGeo, featherGeo, feather.material as THREE.Material);
  } else if (hatStyle === 'crown') {
    const ringGeo = new THREE.TorusGeometry(0.28, 0.045, 8, 16);
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, goldMat);
    ring.position.y = 0.88;
    const gemGeo = new THREE.OctahedronGeometry(0.09, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.8,
      roughness: 0.1,
    });
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.set(0, 1.0, 0.28);
    accessoryGroup.add(ring, gem);
    disposables.push(ringGeo, gemGeo, gemMat);
  }

  // Player Unlockable Shop Accessories
  const acc = opts.accessory ?? 'none';
  if (acc === 'glasses') {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x2a3140,
      roughness: 0.3,
      metalness: 0.78,
    });
    const rimGeo = new THREE.TorusGeometry(0.115, 0.016, 6, 18);
    const bridgeGeo = new THREE.BoxGeometry(0.09, 0.018, 0.018);
    const leftRim = new THREE.Mesh(rimGeo, frameMat);
    leftRim.position.set(-0.155, 0.44, 0.465);
    const rightRim = new THREE.Mesh(rimGeo, frameMat);
    rightRim.position.set(0.155, 0.44, 0.465);
    const bridge = new THREE.Mesh(bridgeGeo, frameMat);
    bridge.position.set(0, 0.44, 0.478);
    accessoryGroup.add(leftRim, rightRim, bridge);
    disposables.push(frameMat, rimGeo, bridgeGeo);
  } else if (acc === 'scarf_star') {
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.75,
    });
    const starGeo = new THREE.OctahedronGeometry(0.13, 0);
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.set(0.32, 0.72, 0.3);
    star.scale.set(1.0, 1.0, 0.45);
    accessoryGroup.add(star);
    disposables.push(starMat, starGeo);
  } else if (acc === 'cat_ears') {
    const earGeo = new THREE.ConeGeometry(0.15, 0.32, 6);
    const innerGeo = new THREE.ConeGeometry(0.085, 0.2, 6);
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.75 });
    disposables.push(earGeo, innerGeo, innerMat);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, hairMat);
      ear.position.set(s * 0.28, 0.9, 0.04);
      ear.rotation.z = s * -0.28;
      trackOutline(ear, earGeo, 1.06);
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.position.set(s * 0.28, 0.89, 0.09);
      inner.rotation.z = s * -0.28;
      accessoryGroup.add(ear, inner);
    }
  } else if (acc === 'headphones') {
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.32,
      metalness: 0.42,
    });
    const cupGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 14);
    cupGeo.rotateZ(Math.PI / 2);
    const archGeo = new THREE.TorusGeometry(0.51, 0.045, 8, 22, Math.PI);
    const arch = new THREE.Mesh(archGeo, bandMat);
    arch.position.set(0, 0.44, 0);
    const cupL = new THREE.Mesh(cupGeo, shoeMat);
    cupL.position.set(-0.5, 0.42, 0);
    const cupR = new THREE.Mesh(cupGeo, shoeMat);
    cupR.position.set(0.5, 0.42, 0);
    accessoryGroup.add(arch, cupL, cupR);
    disposables.push(bandMat, cupGeo, archGeo);
  } else if (acc === 'halo') {
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.9,
      roughness: 0.15,
      metalness: 0.4,
    });
    const haloGeo = new THREE.TorusGeometry(0.38, 0.042, 10, 28);
    haloGeo.rotateX(Math.PI / 2);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.set(0, 1.08, 0);
    accessoryGroup.add(halo);
    disposables.push(haloMat, haloGeo);
  }

  // Optional glowing floating quest diamond marker for NPCs
  let questMarker: THREE.Group | undefined;
  if (!opts.isPlayer) {
    questMarker = new THREE.Group();
    questMarker.position.y = 2.66;
    const diamondGeo = new THREE.OctahedronGeometry(0.2, 0);
    const diamondMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.4,
    });
    const diamond = new THREE.Mesh(diamondGeo, diamondMat);
    diamond.scale.set(0.75, 1.25, 0.75);
    questMarker.add(diamond);
    root.add(questMarker);
    disposables.push(diamondGeo, diamondMat);
  }

  const rig: ChibiRig = {
    root,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    scarf,
    cloakMesh,
    backpackGroup,
    hairSpringGroup,
    accessoryGroup,
    outfitMat,
    hairMat,
    skinMat,
    accentMat,
    questMarker,
    outlineMeshes,
    blinkTimer: 1.8 + Math.random() * 2.8,
    blinkPhase: 0,
    currentBlink: 'open',
    springY: 0,
    springVel: 0,
    setBlinkState: (state: EyeBlinkState) => {
      if (rig.currentBlink === state) return;
      rig.currentBlink = state;
      drawChibiFaceCanvas(faceCtx, eyeHex, skinHex, state);
      faceTex.needsUpdate = true;
    },
    setOutlinesVisible: (visible: boolean) => {
      for (let i = 0; i < outlineMeshes.length; i++) {
        outlineMeshes[i].visible = visible;
      }
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };

  return rig;
}

/**
 * Half-timbered Ghibli village cottage with stone plinth, plaster walls,
 * overhanging terracotta tile roof, chimney, framed door, and warm glowing windows.
 */
export function buildCottage(tex: TextureLibrary, scale = 1.0): THREE.Group {
  const g = new THREE.Group();

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.cobble.map,
    normalMap: tex.cobble.normalMap,
    roughnessMap: tex.cobble.roughnessMap,
    roughness: 0.85,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plaster.map,
    normalMap: tex.plaster.normalMap,
    roughnessMap: tex.plaster.roughnessMap,
    aoMap: tex.plaster.aoMap,
    roughness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.roof.map,
    normalMap: tex.roof.normalMap,
    roughnessMap: tex.roof.roughnessMap,
    roughness: 0.65,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.wood.map,
    normalMap: tex.wood.normalMap,
    roughness: 0.78,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe29a,
    emissive: 0xffb347,
    emissiveIntensity: 0.9,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Stone plinth foundation
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.8, 5.2), plinthMat);
  plinth.position.y = 0.4;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Main plaster house body
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.6, 4.8), wallMat);
  body.position.y = 2.6;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Timber corner posts
  for (const sx of [-2.6, 2.6]) {
    for (const sz of [-2.4, 2.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.7, 0.28), timberMat);
      post.position.set(sx, 2.6, sz);
      post.castShadow = true;
      g.add(post);
    }
  }

  // Overhanging gabled terracotta roof (ExtrudeGeometry with bevel)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.45, 0);
  roofShape.lineTo(0, 2.55);
  roofShape.lineTo(3.45, 0);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 5.8,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -2.9);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 4.25;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.2, 0.85), plinthMat);
  chimney.position.set(1.7, 5.7, -0.8);
  chimney.castShadow = true;
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.1), timberMat);
  chimneyCap.position.set(1.7, 6.82, -0.8);
  g.add(chimney, chimneyCap);

  // Framed Door (with solid jambs on both sides)
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.05, 0.18), timberMat);
  door.position.set(0, 1.45, 2.42);
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.25, 0.28), plinthMat);
  jambL.position.set(-0.7, 1.5, 2.44);
  const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.25, 0.28), plinthMat);
  jambR.position.set(0.7, 1.5, 2.44);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.25, 0.34), timberMat);
  lintel.position.set(0, 2.65, 2.46);
  g.add(door, jambL, jambR, lintel);

  // Front & side warm windows
  for (const wx of [-1.65, 1.65]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.18), timberMat);
    winFrame.position.set(wx, 2.85, 2.42);
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.82, 0.22), winMat);
    winPane.position.set(wx, 2.85, 2.43);
    const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.24, 0.36), timberMat);
    flowerBox.position.set(wx, 2.24, 2.55);
    g.add(winFrame, winPane, flowerBox);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Village Fountain with octagonal stone basin, central spout, and animated GLSL water.
 */
export function buildVillageFountain(tex: TextureLibrary): {
  group: THREE.Group;
  water: WaterMaterialController;
} {
  const group = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.marble.map,
    normalMap: tex.marble.normalMap,
    roughnessMap: tex.marble.roughnessMap,
    roughness: 0.38,
    metalness: 0.06,
  });

  // Stepped base podium
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.7, 0.32, 8), marbleMat);
  base.position.y = 0.16;
  base.receiveShadow = true;
  group.add(base);

  // Outer basin rim
  const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.75, 0.85, 12, 1, true), marbleMat);
  basinWall.position.y = 0.72;
  basinWall.material.side = THREE.DoubleSide;
  basinWall.castShadow = true;
  basinWall.receiveShadow = true;
  group.add(basinWall);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.22, 10, 24), marbleMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.12;
  rim.castShadow = true;
  group.add(rim);

  // Central pedestal & upper dish
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 2.0, 12), marbleMat);
  ped.position.y = 1.2;
  ped.castShadow = true;
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.35, 0.42, 16), marbleMat);
  dish.position.y = 2.15;
  dish.castShadow = true;
  const finial = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 1),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.4,
      roughness: 0.12,
      metalness: 0.25,
    }),
  );
  finial.position.y = 2.75;
  group.add(ped, dish, finial);

  // Animated stylized water disc
  const water = createWaterMaterial({
    shallowColor: 0x67e8f9,
    deepColor: 0x0284c7,
    isFountain: true,
  });
  const waterGeo = new THREE.CircleGeometry(2.74, 24);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, water.material);
  waterMesh.position.y = 0.96;
  group.add(waterMesh);

  // Subtle arching water spray jets from upper dish
  const sprayMat = new THREE.MeshBasicMaterial({
    color: 0xdff8ff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(a) * 0.25, 2.38, Math.sin(a) * 0.25),
      new THREE.Vector3(Math.cos(a) * 1.15, 2.95, Math.sin(a) * 1.15),
      new THREE.Vector3(Math.cos(a) * 1.65, 1.0, Math.sin(a) * 1.65),
    );
    const jet = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.045, 6, false), sprayMat);
    group.add(jet);
  }

  return { group, water };
}

/**
 * Grand carved marble English Academy pavilion with stepped podium, 6 fluted columns,
 * peaked pediment, and brass crest.
 */
export function buildAcademyPavilion(tex: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.marble.map,
    normalMap: tex.marble.normalMap,
    roughnessMap: tex.marble.roughnessMap,
    roughness: 0.34,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x3b63a8,
    roughness: 0.45,
    metalness: 0.15,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c44e,
    roughness: 0.24,
    metalness: 0.88,
  });

  // 2-step marble podium
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.35, 13.0), marbleMat);
  step1.position.y = 0.175;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.35, 12.0), marbleMat);
  step2.position.y = 0.525;
  step2.receiveShadow = true;
  g.add(step1, step2);

  // Back sanctuary wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 5.2, 10.6), marbleMat);
  backWall.position.set(-4.0, 3.3, 0);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  g.add(backWall);

  // 6 columns framing open front courtyard
  const colGeo = new THREE.CylinderGeometry(0.42, 0.48, 5.0, 14);
  const capGeo = new THREE.BoxGeometry(1.15, 0.32, 1.15);
  for (const cz of [-4.6, 0, 4.6]) {
    for (const cx of [-0.5, 3.8]) {
      const col = new THREE.Mesh(colGeo, marbleMat);
      col.position.set(cx, 3.2, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      const cap = new THREE.Mesh(capGeo, marbleMat);
      cap.position.set(cx, 5.75, cz);
      const base = new THREE.Mesh(capGeo, marbleMat);
      base.position.set(cx, 0.85, cz);
      g.add(col, cap, base);
    }
  }

  // Entablature beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.85, 11.8), marbleMat);
  beam.position.set(-0.2, 6.25, 0);
  beam.castShadow = true;
  g.add(beam);

  // Peaked Academy Roof
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-6.3, 0);
  pedShape.lineTo(0, 2.75);
  pedShape.lineTo(6.3, 0);
  pedShape.closePath();
  const pedGeo = new THREE.ExtrudeGeometry(pedShape, {
    depth: 10.2,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  pedGeo.rotateY(Math.PI / 2);
  pedGeo.translate(-5.3, 0, 0);
  const pedMesh = new THREE.Mesh(pedGeo, roofMat);
  pedMesh.position.y = 6.65;
  pedMesh.castShadow = true;
  g.add(pedMesh);

  // Golden academy crest on east front pediment
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 10, 20), goldMat);
  crest.rotation.y = Math.PI / 2;
  crest.position.set(5.1, 7.8, 0);
  g.add(crest);

  return g;
}

/**
 * Harbor market stall with timber frame, striped cloth awning, counter, and crates.
 */
export function buildMarketStall(tex: TextureLibrary, awningColor = 0xe05d4f): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.wood.map,
    normalMap: tex.wood.normalMap,
    roughness: 0.78,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    color: awningColor,
    roughness: 0.85,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e4,
    roughness: 0.85,
  });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 1.25), woodMat);
  counter.position.y = 0.525;
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  for (const sx of [-1.45, 1.45]) {
    for (const sz of [-0.52, 0.52]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.8, 0.16), woodMat);
      post.position.set(sx, 1.4, sz);
      post.castShadow = true;
      g.add(post);
    }
  }

  const stripes = 6;
  const sw = 3.6 / stripes;
  for (let i = 0; i < stripes; i++) {
    const s = new THREE.Mesh(
      new THREE.BoxGeometry(sw, 0.1, 2.2),
      i % 2 === 0 ? awningMat : creamMat,
    );
    s.position.set(-1.8 + sw * (i + 0.5), 2.75, 0.1);
    s.rotation.x = 0.2;
    s.castShadow = true;
    g.add(s);
  }

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe4a1,
      emissive: 0xffa73b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  lantern.position.set(1.35, 2.35, 0.85);
  g.add(lantern);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 0.55), woodMat);
  crate.position.set(-0.85, 1.3, 0);
  const fruit = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.55 }),
  );
  fruit.position.set(-0.78, 1.62, 0);
  g.add(crate, fruit);

  return g;
}

/**
 * Animated glowing Ascent/Return portal archway.
 */
export function buildPortalArch(color: number, tex: TextureLibrary): {
  group: THREE.Group;
  ring: THREE.Mesh;
  core: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.skyStone.map,
    normalMap: tex.skyStone.normalMap,
    roughness: 0.35,
    metalness: 0.15,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.28, 16), stoneMat);
  base.position.y = 0.14;
  base.receiveShadow = true;
  group.add(base);

  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.24, 10, 28, Math.PI * 1.15),
    stoneMat,
  );
  arch.position.y = 1.95;
  arch.rotation.z = -Math.PI * 0.075;
  arch.castShadow = true;
  group.add(arch);

  const ringMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.2,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.085, 8, 32), ringMat);
  ring.position.y = 1.95;
  group.add(ring);

  const coreMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const core = new THREE.Mesh(new THREE.CircleGeometry(1.32, 24), coreMat);
  core.position.y = 1.95;
  group.add(core);

  return { group, ring, core };
}

/**
 * Sky Island Sanctuary:
 * - Solid beveled 3D marble walkway slab (NEVER a coplanar plane!)
 * - Sculpted tapered rocky underside with glowing floating crystals
 * - 4 glowing rune pillars & celestial sanctuary arch
 */
export function buildSkyIslandSanctuary(tex: TextureLibrary): {
  group: THREE.Group;
  runeMeshes: THREE.Mesh[];
  floatingCrystals: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const runeMeshes: THREE.Mesh[] = [];
  const floatingCrystals: THREE.Mesh[] = [];

  const skyStoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.skyStone.map,
    normalMap: tex.skyStone.normalMap,
    roughnessMap: tex.skyStone.roughnessMap,
    aoMap: tex.skyStone.aoMap,
    roughness: 0.34,
    metalness: 0.08,
  });

  const slabShape = new THREE.Shape();
  slabShape.absarc(0, 0, SKY_ISLAND_RADIUS, 0, Math.PI * 2, false);
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: SKY_ISLAND_SLAB_THICKNESS - 0.24,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.24,
    bevelSegments: 2,
    curveSegments: 36,
  });
  slabGeo.rotateX(Math.PI / 2);
  slabGeo.translate(0, -0.12, 0);
  const slab = new THREE.Mesh(slabGeo, skyStoneMat);
  slab.receiveShadow = true;
  slab.castShadow = true;
  group.add(slab);

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.6, 0.22, 24), skyStoneMat);
  dais.position.y = 0.08;
  dais.receiveShadow = true;
  group.add(dais);

  const runeRingGeo = new THREE.RingGeometry(6.8, 7.25, 36);
  runeRingGeo.rotateX(-Math.PI / 2);
  const runeRingMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const runeRing = new THREE.Mesh(runeRingGeo, runeRingMat);
  runeRing.position.y = 0.205;
  group.add(runeRing);
  runeMeshes.push(runeRing);

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5d728a,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
  });
  const underCone = new THREE.Mesh(
    new THREE.ConeGeometry(SKY_ISLAND_RADIUS * 0.94, 12.8, 12),
    rockMat,
  );
  underCone.rotation.x = Math.PI;
  underCone.position.y = -SKY_ISLAND_SLAB_THICKNESS - 6.3;
  group.add(underCone);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const rad = 10.2 + (i % 2) * 3.2;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 8.8, 6), rockMat);
    spire.rotation.x = Math.PI;
    spire.position.set(Math.cos(a) * rad, -SKY_ISLAND_SLAB_THICKNESS - 3.8, Math.sin(a) * rad);
    group.add(spire);
  }

  const pillarPositions: Array<[number, number]> = [
    [-8.5, 5.0],
    [8.5, 5.0],
    [-8.5, -5.0],
    [8.5, -5.0],
  ];
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.1,
    roughness: 0.15,
  });
  for (const [px, pz] of pillarPositions) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 1.5), skyStoneMat);
    base.position.set(px, 0.35, pz);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 5.8, 8), skyStoneMat);
    shaft.position.set(px, 3.6, pz);
    shaft.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.4), skyStoneMat);
    cap.position.set(px, 6.7, pz);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.08, 8, 18), runeMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(px, 4.4, pz);
    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), runeMat);
    crown.position.set(px, 7.65, pz);
    group.add(base, shaft, cap, band, crown);
    runeMeshes.push(band, crown);
  }

  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(7.2, 0.55, 12, 32, Math.PI),
    skyStoneMat,
  );
  arch.position.set(0, 0.2, -9.2);
  arch.castShadow = true;
  group.add(arch);

  const crystalGeo = new THREE.OctahedronGeometry(0.8, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.9,
    roughness: 0.12,
    metalness: 0.25,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cr = new THREE.Mesh(crystalGeo, crystalMat);
    cr.scale.set(0.7, 1.6, 0.7);
    cr.position.set(
      Math.cos(a) * (SKY_ISLAND_RADIUS + 2.8),
      -1.8 + (i % 3) * 1.6,
      Math.sin(a) * (SKY_ISLAND_RADIUS + 2.8),
    );
    cr.userData.baseY = cr.position.y;
    cr.userData.phase = i * 0.9;
    group.add(cr);
    floatingCrystals.push(cr);
  }

  return { group, runeMeshes, floatingCrystals };
}

/**
 * Arched Mystic Stone Bridge with carved masonry parapets, lantern finials,
 * mossy stone curbs, and plank deck matching isOnRiverBridge bounds.
 */
export function buildMysticStoneBridge(tex: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.cobble.map,
    normalMap: tex.cobble.normalMap,
    roughnessMap: tex.cobble.roughnessMap,
    roughness: 0.78,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.wood.map,
    normalMap: tex.wood.normalMap,
    roughness: 0.72,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const deckCount = 13;
  const span = 12.2;
  for (let i = 0; i < deckCount; i++) {
    const t = i / (deckCount - 1);
    const x = -span * 0.5 + t * span;
    const archY = 0.45 + Math.sin(t * Math.PI) * 0.65;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 4.4), woodMat);
    plank.position.set(x, archY, 0);
    plank.rotation.z = Math.cos(t * Math.PI) * 0.14;
    plank.receiveShadow = true;
    plank.castShadow = true;
    g.add(plank);
  }

  // Carved stone side arch rings & low parapet walls
  for (const sz of [-2.22, 2.22]) {
    const archWall = new THREE.Mesh(
      new THREE.TorusGeometry(6.1, 0.36, 8, 22, Math.PI),
      stoneMat,
    );
    archWall.scale.set(1.0, 0.26, 1.0);
    archWall.position.set(0, 0.32, sz);
    archWall.castShadow = true;
    g.add(archWall);

    for (let i = 0; i <= 4; i++) {
      const t = i / 4;
      const x = -span * 0.5 + t * span;
      const archY = 0.45 + Math.sin(t * Math.PI) * 0.65;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.45, 0.46), stoneMat);
      post.position.set(x, archY + 0.62, sz);
      post.castShadow = true;
      g.add(post);

      // Corner glowing stone lanterns
      if (i === 0 || i === 4) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.26, 4), stoneMat);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(x, archY + 1.68, sz);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lanternMat);
        orb.position.set(x, archY + 1.42, sz);
        g.add(cap, orb);
      }
    }
  }

  return g;
}

/**
 * Ghibli hillside Windmill with stone base, tapered plaster tower, wooden gallery,
 * terracotta dome roof cap, and 4 rotating latticed cloth-sail blades.
 */
export function buildWindmill(tex: TextureLibrary): {
  group: THREE.Group;
  bladePivot: THREE.Group;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.cobble.map,
    normalMap: tex.cobble.normalMap,
    roughness: 0.85,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.plaster.map,
    normalMap: tex.plaster.normalMap,
    roughness: 0.84,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.roof.map,
    normalMap: tex.roof.normalMap,
    roughness: 0.66,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.wood.map,
    normalMap: tex.wood.normalMap,
    roughness: 0.78,
  });
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });

  // Stone base plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.3, 2.2, 12), stoneMat);
  base.position.y = 1.1;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Tapered plaster tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.8, 7.6, 12), wallMat);
  tower.position.y = 6.0;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Wooden gallery collar
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.55, 0.35, 12), woodMat);
  gallery.position.y = 3.2;
  gallery.castShadow = true;
  group.add(gallery);

  // Terracotta conical cap
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.55, 3.2, 12), roofMat);
  cap.position.y = 11.4;
  cap.castShadow = true;
  group.add(cap);

  // Rotating 4-blade sail hub
  const bladePivot = new THREE.Group();
  bladePivot.position.set(0, 8.95, 2.38);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 10), woodMat);
  hub.rotation.x = Math.PI / 2;
  bladePivot.add(hub);

  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.2, 0.16), woodMat);
    spar.position.y = 2.6;
    spar.castShadow = true;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 4.1), sailMat);
    sail.position.set(0.68, 3.05, 0.04);
    sail.rotation.y = 0.18;
    arm.add(spar, sail);
    bladePivot.add(arm);
  }
  group.add(bladePivot);

  return { group, bladePivot };
}

/**
 * Grounded wood-slat park bench with wrought-iron side frames.
 */
export function buildParkBench(tex: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.wood.map,
    roughness: 0.72,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2e353f,
    roughness: 0.45,
    metalness: 0.75,
  });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.56), woodMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 0.09), woodMat);
  back.position.set(0, 0.82, -0.24);
  back.rotation.x = -0.18;
  back.castShadow = true;
  g.add(seat, back);

  for (const sx of [-0.88, 0.88]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.58), ironMat);
    leg.position.set(sx, 0.26, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  return g;
}

/**
 * Curved wrought-iron street lantern with warm glowing housing.
 */
export function buildStreetLantern(): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2a333d,
    roughness: 0.42,
    metalness: 0.78,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0xffab38,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.36, 8), ironMat);
  base.position.y = 0.18;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.1, 8), ironMat);
  post.position.y = 1.75;
  post.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.07, 0.07), ironMat);
  arm.position.set(0.28, 3.25, 0);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.34, 6), glowMat);
  lamp.position.set(0.55, 2.98, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 6), ironMat);
  cap.position.set(0.55, 3.22, 0);
  g.add(base, post, arm, lamp, cap);
  return g;
}

/**
 * Grounded harbor crate & wooden barrel cluster.
 */
export function buildCrateBarrelCluster(tex: TextureLibrary): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.wood.map,
    normalMap: tex.wood.normalMap,
    roughness: 0.78,
  });
  const hoopMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    roughness: 0.48,
    metalness: 0.65,
  });

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.76, 0.86), woodMat);
  crate.position.set(-0.35, 0.38, 0.15);
  crate.castShadow = true;
  crate.receiveShadow = true;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.92, 12), woodMat);
  barrel.position.set(0.42, 0.46, -0.1);
  barrel.castShadow = true;
  const hoop1 = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.03, 6, 16), hoopMat);
  hoop1.rotation.x = Math.PI / 2;
  hoop1.position.set(0.42, 0.25, -0.1);
  const hoop2 = hoop1.clone();
  hoop2.position.y = 0.68;
  g.add(crate, barrel, hoop1, hoop2);
  return g;
}

/**
 * Floating luminous rune tablets & central crystal orbiting above the English Academy.
 */
export function buildAcademyRunes(): {
  group: THREE.Group;
  orbiters: THREE.Mesh[];
  core: THREE.Mesh;
} {
  const group = new THREE.Group();
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x3b82f6,
    emissiveIntensity: 1.9,
    roughness: 0.16,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xd97706,
    emissiveIntensity: 1.1,
    roughness: 0.22,
    metalness: 0.65,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), goldMat);
  core.position.y = 3.2;
  group.add(core);

  const orbiters: THREE.Mesh[] = [];
  const tabletGeo = new THREE.BoxGeometry(0.36, 0.62, 0.09);
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(tabletGeo, runeMat);
    const a = (i / 6) * Math.PI * 2;
    m.position.set(Math.cos(a) * 1.9, 3.2, Math.sin(a) * 1.9);
    m.userData.angle = a;
    group.add(m);
    orbiters.push(m);
  }
  return { group, orbiters, core };
}

/**
 * Tall ceremonial twin gate pylons flanking the Rainbow Sky Stairway landing on Sky Island.
 */
export function buildSkyTempleGatePylons(tex: TextureLibrary): {
  group: THREE.Group;
  capstones: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const capstones: THREE.Mesh[] = [];
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.skyStone.map,
    normalMap: tex.skyStone.normalMap,
    roughness: 0.34,
    metalness: 0.1,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.2,
    roughness: 0.14,
  });

  for (const sx of [-4.2, 4.2]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4), stoneMat);
    base.position.set(sx, 0.3, 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.2, 0.95), stoneMat);
    body.position.set(sx, 3.2, 0);
    body.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 1.12), runeMat);
    band.position.set(sx, 4.1, 0);
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), runeMat);
    cap.position.set(sx, 6.65, 0);
    cap.userData.baseY = 6.65;
    group.add(base, body, band, cap);
    capstones.push(cap);
  }
  return { group, capstones };
}

/**
 * Soft polygonOffset-calibrated contact AO decal placed directly beneath landmarks/props.
 */
export function createContactAO(
  contactShadowTex: THREE.CanvasTexture,
  radius: number,
  opacity = 0.45,
): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  return mesh;
}

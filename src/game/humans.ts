import * as THREE from 'three';
import { createClothingFabricPbr, createHumanFaceTexture } from './textures';

export interface HumanSkinOpts {
  uniformHex?: number;
  armorHex?: number;
  visorHex?: number;
  packHex?: number;
  pantsHex?: number;
  skinHex?: string;
  hairHex?: number;
  hairCss?: string;
  gender?: 'male' | 'female';
  armed?: boolean;
  showPack?: boolean;
  hatStyle?: 'none' | 'helmet' | 'police_cap' | 'guard_cap';
  facialHair?: boolean;
  bareArms?: boolean;
  bareChest?: boolean;
  bareLegs?: boolean;
  shortsHex?: number;
}

export interface RealisticHumanRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Group;
  muzzlePoint: THREE.Object3D;
  vestMesh: THREE.Mesh;
  helmetMesh: THREE.Mesh;
  teamRing: THREE.Mesh;
  uniformMat: THREE.MeshStandardMaterial;
  armorMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  packMat: THREE.MeshStandardMaterial;
  headGroup: THREE.Group;
  weaponGroup?: THREE.Group;
  packMesh?: THREE.Mesh;
}

// Custom high-resolution sculpted anatomical BufferGeometry torso with natural human musculature, bust & waist curves
function buildSculptedAnatomicalTorsoGeo(isFemale: boolean): THREE.BufferGeometry {
  const segV = 48;
  const segU = 56;
  const height = 0.67;

  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const lerp = THREE.MathUtils.lerp;
  const smoothstep = (edge0: number, edge1: number, x: number) => {
    const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const gauss = (x: number, mu: number, sigma: number) => {
    const d = (x - mu) / sigma;
    return Math.exp(-0.5 * d * d);
  };

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const y = v * height;

    // Cross-section width (X) and base depth (Z) along vertical height v
    let rx: number;
    let rz: number;
    if (isFemale) {
      if (v < 0.14) {
        const t = v / 0.14;
        rx = lerp(0.188, 0.194, t);
        rz = lerp(0.126, 0.132, t);
      } else if (v < 0.36) {
        const t = smoothstep(0.14, 0.36, v);
        rx = lerp(0.194, 0.144, t); // slim hourglass waist
        rz = lerp(0.132, 0.104, t);
      } else if (v < 0.54) {
        const t = smoothstep(0.36, 0.54, v);
        rx = lerp(0.144, 0.174, t); // ribcage
        rz = lerp(0.104, 0.122, t);
      } else if (v < 0.78) {
        const t = smoothstep(0.54, 0.78, v);
        rx = lerp(0.174, 0.194, t); // upper chest / shoulders
        rz = lerp(0.122, 0.126, t);
      } else if (v < 0.91) {
        const t = smoothstep(0.78, 0.91, v);
        rx = lerp(0.194, 0.122, t); // smooth collarbone slope
        rz = lerp(0.126, 0.088, t);
      } else {
        const t = smoothstep(0.91, 1.0, v);
        rx = lerp(0.122, 0.056, t); // neck base
        rz = lerp(0.088, 0.056, t);
      }
    } else {
      if (v < 0.14) {
        const t = v / 0.14;
        rx = lerp(0.19, 0.194, t);
        rz = lerp(0.13, 0.134, t);
      } else if (v < 0.33) {
        const t = smoothstep(0.14, 0.33, v);
        rx = lerp(0.194, 0.172, t); // tight athletic waist (কোমর)
        rz = lerp(0.134, 0.118, t);
      } else if (v < 0.62) {
        const t = smoothstep(0.33, 0.62, v);
        rx = lerp(0.172, 0.23, t); // V-taper lats & ribcage
        rz = lerp(0.118, 0.144, t);
      } else if (v < 0.82) {
        const t = smoothstep(0.62, 0.82, v);
        rx = lerp(0.23, 0.246, t); // broad chest & shoulder shelf
        rz = lerp(0.144, 0.146, t);
      } else if (v < 0.92) {
        const t = smoothstep(0.82, 0.92, v);
        rx = lerp(0.246, 0.142, t); // trapezius & collarbone
        rz = lerp(0.146, 0.1, t);
      } else {
        const t = smoothstep(0.92, 1.0, v);
        rx = lerp(0.142, 0.068, t); // neck base
        rz = lerp(0.1, 0.068, t);
      }
    }

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = u * Math.PI * 2; // 0 = Front (-Z), PI = Back (+Z)
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const absTheta = Math.abs(sinT);
      const backTheta = Math.atan2(sinT, -cosT); // 0 right at Spine (+Z)

      let px = rx * sinT;
      let pz = -rz * cosT;
      let ao = 1.0;

      if (v > 0.04 && v < 0.95) {
        if (!isFemale) {
          // --- MALE ATHLETIC SCULPTING ---
          if (cosT > 0) {
            // Twin Pectoral Muscles (ভুকের শেপ সামনে)
            const pecEnvV = gauss(v, 0.71, 0.11);
            const pecLobe = gauss(Math.abs(theta > Math.PI ? theta - 2 * Math.PI : theta), 0.44, 0.34);
            const sternumDip = gauss(Math.abs(theta > Math.PI ? theta - 2 * Math.PI : theta), 0.0, 0.13);
            const pecPush = pecEnvV * (0.032 * pecLobe - 0.014 * sternumDip);
            pz -= pecPush * cosT;
            px += Math.sign(sinT) * pecEnvV * pecLobe * 0.008;

            // Lower Pectoral Shelf Crease + Center Sternum AO
            const underPec = gauss(v, 0.59, 0.025) * pecLobe;
            ao -= underPec * 0.12 + pecEnvV * sternumDip * 0.13;

            // 6-Pack Abdominal Definition + V-line
            const abEnvV = smoothstep(0.12, 0.22, v) * (1 - smoothstep(0.48, 0.58, v));
            const abPair = gauss(absTheta, 0.25, 0.14);
            const abLinea = gauss(absTheta, 0.0, 0.07);
            const abBands = 0.5 + 0.5 * Math.cos((v - 0.2) * Math.PI * 15);
            pz -= abEnvV * (0.012 * abPair * abBands - 0.009 * abLinea) * cosT;
            ao -= abEnvV * (abLinea * 0.09 + abPair * (1 - abBands) * 0.06);
          } else {
            // Sculpted Back: V-taper Lats, Shoulder Blades & Central Spinal Furrow (পেছনে পিঠ)
            const backEnvV = smoothstep(0.14, 0.25, v) * (1 - smoothstep(0.84, 0.94, v));
            const spineGroove = gauss(Math.abs(backTheta), 0.0, 0.16);
            const erectorRidge = gauss(Math.abs(backTheta), 0.34, 0.2);
            const scapula = gauss(v, 0.72, 0.11) * gauss(Math.abs(backTheta), 0.56, 0.24);

            pz += backEnvV * (-0.019 * spineGroove + 0.012 * erectorRidge + 0.015 * scapula);
            ao -= backEnvV * spineGroove * 0.16;
          }
          ao -= gauss(v, 0.31, 0.08) * Math.pow(absTheta, 2) * 0.06;
        } else {
          // --- FEMALE NATURAL SLOPED SPHERICAL BUST (Gentle collarbone slope 'dhalu' + two smooth rounded orange domes) ---
          if (cosT > 0) {
            const tRel = theta > Math.PI ? theta - 2 * Math.PI : theta;
            const tDist = (Math.abs(tRel) - 0.40) / 0.34;
            const vSpan = v >= 0.61 ? 0.24 : 0.145;
            const vDist = (v - 0.61) / vSpan;
            const r2 = tDist * tDist + vDist * vDist;
            // Smooth spherical dome (0 slope at peak = plump & round, zero pointy cone!)
            const dome = r2 < 1.0 ? Math.pow(1.0 - r2, 0.58) : 0.0;
            // Smooth upper-chest incline flowing softly from collarbone into upper curve
            const upperDhalu = smoothstep(0.86, 0.62, v) * smoothstep(0.45, 0.62, v) * gauss(Math.abs(tRel), 0.38, 0.36);
            const centerValley = gauss(Math.abs(tRel), 0.0, 0.13) * gauss(v, 0.61, 0.11);

            const bustOut = 0.072 * dome + 0.014 * upperDhalu - 0.01 * centerValley;
            pz -= bustOut * cosT;
            px += Math.sign(sinT) * dome * 0.008;
            ao -= centerValley * 0.15 + gauss(v, 0.475, 0.022) * gauss(Math.abs(tRel), 0.40, 0.24) * 0.12;

            // Smooth natural stomach & waist curve
            const bellyV = gauss(v, 0.25, 0.12) * gauss(absTheta, 0.0, 0.45);
            pz -= bellyV * 0.009;
          } else {
            // Feminine small of the back & delicate central spine groove
            const backV = smoothstep(0.14, 0.26, v) * (1 - smoothstep(0.84, 0.94, v));
            const lumbarDip = gauss(v, 0.34, 0.12);
            const spineGroove = gauss(Math.abs(backTheta), 0.0, 0.14);
            pz += backV * (-0.014 * spineGroove - 0.016 * lumbarDip);
            ao -= backV * spineGroove * 0.13;
          }
        }
      }

      positions.push(px, y, pz);
      uvs.push(u, v);
      const shade = THREE.MathUtils.clamp(ao, 0.78, 1.04);
      colors.push(shade, shade * 0.985, shade * 0.97);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Smooth anatomical leg LatheGeometry (hip joint -> thigh muscle -> knee -> calf swell -> ankle)
function buildAnatomicalLegGeo(isFemale: boolean): THREE.LatheGeometry {
  const s = isFemale ? 0.88 : 1.0;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -0.76),
    new THREE.Vector2(0.044 * s, -0.75), // ankle
    new THREE.Vector2(0.056 * s, -0.60), // lower shin
    new THREE.Vector2(0.074 * s, -0.49), // calf muscle swell
    new THREE.Vector2(0.066 * s, -0.39), // knee
    new THREE.Vector2(0.092 * s, -0.22), // mid thigh
    new THREE.Vector2(0.114 * s, -0.06), // upper thigh
    new THREE.Vector2(0.102 * s, 0.02),
    new THREE.Vector2(0.01, 0.04),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

// Smooth anatomical arm LatheGeometry (shoulder cap -> bicep -> elbow -> forearm -> wrist)
function buildAnatomicalArmGeo(isFemale: boolean): THREE.LatheGeometry {
  const s = isFemale ? 0.84 : 1.0;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -0.46),
    new THREE.Vector2(0.033 * s, -0.44), // wrist
    new THREE.Vector2(0.046 * s, -0.32), // forearm bulge
    new THREE.Vector2(0.042 * s, -0.23), // elbow
    new THREE.Vector2(0.056 * s, -0.12), // bicep
    new THREE.Vector2(0.064 * s, -0.02), // deltoid
    new THREE.Vector2(0.01, 0.03),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

function buildContouredShoe(shoeMat: THREE.Material): THREE.Group {
  const sg = new THREE.Group();
  const sole = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.056, 0.14, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0xe8eaed, roughness: 0.65 }),
  );
  sole.rotation.x = Math.PI / 2;
  sole.scale.set(1.05, 1.0, 0.48);
  sole.position.set(0, -0.76, -0.04);

  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.12, 8, 12), shoeMat);
  upper.rotation.x = Math.PI / 2;
  upper.scale.set(1.0, 1.0, 0.72);
  upper.position.set(0, -0.735, -0.035);
  sg.add(sole, upper);
  return sg;
}

function buildAnatomicalHand(skinMat: THREE.Material, isFemale: boolean): THREE.Group {
  const hg = new THREE.Group();
  const s = isFemale ? 0.9 : 1.0;
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.04 * s, 10, 10), skinMat);
  palm.scale.set(0.78, 1.25, 0.54);
  hg.add(palm);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011 * s, 0.038 * s, 4, 6), skinMat);
  thumb.position.set(0, -0.01, -0.03 * s);
  thumb.rotation.x = 0.55;
  hg.add(thumb);
  for (let f = -1.5; f <= 1.5; f += 1) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0082 * s, 0.044 * s, 4, 6), skinMat);
    finger.position.set(f * 0.012 * s, -0.054 * s, -0.004);
    hg.add(finger);
  }
  return hg;
}

export function createRealisticHumanMesh(
  teamColor: number,
  isPlayer: boolean,
  opts?: HumanSkinOpts,
): RealisticHumanRig {
  const gender = opts?.gender ?? 'male';
  const armed = opts?.armed ?? true;
  const showPack = opts?.showPack ?? armed;
  const bareArms = Boolean(opts?.bareArms);
  const bareChest = Boolean(opts?.bareChest);
  const bareLegs = Boolean(opts?.bareLegs);
  const skinCss = opts?.skinHex ?? (gender === 'female' ? '#deb190' : '#cfa07c');
  const skinNum = Number.parseInt(skinCss.replace('#', ''), 16) || 0xd1a27e;
  const hairHex = opts?.hairHex ?? 0x1e1815;
  const hairCss = opts?.hairCss ?? `#${hairHex.toString(16).padStart(6, '0')}`;

  const group = new THREE.Group();

  const shirtFabric = createClothingFabricPbr(4, {
    baseHex: '#f4f6f8',
    accentHex: gender === 'female' ? '#f0c49a' : '#d2d7dc',
    style: armed ? 'uniform' : gender === 'female' ? 'kurti' : 'shirt',
  });
  const denimFabric = createClothingFabricPbr(4, {
    baseHex: '#eef1f4',
    style: 'denim',
  });

  const uniformMat = new THREE.MeshStandardMaterial({
    color: opts?.uniformHex ?? (isPlayer ? 0x3b4d3e : teamColor),
    map: shirtFabric.map,
    bumpMap: shirtFabric.bumpMap,
    bumpScale: 0.04,
    roughness: 0.78,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: opts?.pantsHex ?? (gender === 'female' ? 0x2a3342 : 0x272c33),
    map: denimFabric.map,
    bumpMap: denimFabric.bumpMap,
    bumpScale: 0.05,
    roughness: 0.85,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: opts?.armorHex ?? 0x252a28,
    roughness: 0.45,
    metalness: 0.35,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinNum,
    roughness: 0.5,
    metalness: 0.02,
  });
  const bareTorsoMat = new THREE.MeshStandardMaterial({
    color: skinNum,
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.03,
  });
  const faceTex = createHumanFaceTexture({
    skinHex: skinCss,
    gender,
    hairHex: hairCss,
    facialHair: opts?.facialHair ?? (gender === 'male' && isPlayer),
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.48,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairHex,
    roughness: 0.65,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c1f,
    roughness: 0.44,
    metalness: 0.16,
  });
  const gunMat = new THREE.MeshStandardMaterial({
    color: 0x232729,
    roughness: 0.32,
    metalness: 0.82,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: opts?.visorHex ?? 0xd98a2b,
    roughness: 0.48,
    metalness: 0.2,
  });
  const packMat = new THREE.MeshStandardMaterial({
    color: opts?.packHex ?? 0x5c5340,
    roughness: 0.86,
  });

  // Ground team indicator ring
  const teamRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.58, 18),
    new THREE.MeshBasicMaterial({
      color: isPlayer ? 0x4b8bbe : teamColor,
      transparent: true,
      opacity: isPlayer ? 0.4 : armed ? 0.55 : 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  teamRing.rotation.x = -Math.PI / 2;
  teamRing.position.y = 0.04;
  group.add(teamRing);

  const shortsMat = new THREE.MeshStandardMaterial({
    color: opts?.shortsHex ?? 0x1b2434,
    roughness: 0.72,
  });

  const buildBareFoot = () => {
    const fg = new THREE.Group();
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.125, 6, 10), skinMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(0.95, 1.0, 0.56);
    foot.position.set(0, -0.755, -0.045);
    fg.add(foot);
    return fg;
  };

  // Anatomical Thigh + Knee + Calf + Contoured Sneakers (or bare legs + boxer trunks when bareLegs=true)
  const legGeo = buildAnatomicalLegGeo(gender === 'female');
  const legMat = bareLegs ? skinMat : pantsMat;
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(gender === 'female' ? -0.105 : -0.125, 0.78, 0);
  leftLeg.castShadow = true;
  leftLeg.add(bareLegs ? buildBareFoot() : buildContouredShoe(shoeMat));

  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(gender === 'female' ? 0.105 : 0.125, 0.78, 0);
  rightLeg.castShadow = true;
  rightLeg.add(bareLegs ? buildBareFoot() : buildContouredShoe(shoeMat));
  group.add(leftLeg, rightLeg);

  if (bareLegs) {
    [-1, 1].forEach((side) => {
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.104, 0.25, 16), shortsMat);
      cuff.position.set(side * (gender === 'female' ? 0.105 : 0.125), 0.70, 0);
      cuff.castShadow = true;
      group.add(cuff);
    });
  }

  // Sculpted Anatomical Pelvis + Waist Belt (or Boxer Waistband) + Organic Sculpted Torso
  const pelvis = new THREE.Mesh(
    new THREE.SphereGeometry(gender === 'female' ? 0.178 : 0.186, 16, 12),
    bareLegs ? shortsMat : pantsMat,
  );
  pelvis.scale.set(1.14, 0.78, 0.76);
  pelvis.position.y = 0.83;
  pelvis.castShadow = true;
  group.add(pelvis);

  if (bareLegs) {
    const waistband = new THREE.Mesh(
      new THREE.TorusGeometry(gender === 'female' ? 0.168 : 0.178, 0.02, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0x2f3b52, roughness: 0.55 }),
    );
    waistband.rotation.x = Math.PI / 2;
    waistband.scale.set(1.14, 0.76, 1);
    waistband.position.y = 0.905;
    group.add(waistband);
  } else {
    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(gender === 'female' ? 0.165 : 0.176, 0.022, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.45 }),
    );
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.14, 0.75, 1);
    belt.position.y = 0.91;
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.045, 0.022),
      new THREE.MeshStandardMaterial({ color: 0xd9b25f, roughness: 0.25, metalness: 0.86 }),
    );
    buckle.position.set(0, 0.91, gender === 'female' ? -0.136 : -0.15);
    group.add(belt, buckle);
  }

  const torsoGeo = buildSculptedAnatomicalTorsoGeo(gender === 'female');
  const torso = new THREE.Mesh(torsoGeo, bareChest ? bareTorsoMat : uniformMat);
  torso.position.y = 0.86;
  torso.castShadow = true;
  group.add(torso);

  // Subtle realistic anatomical male chest areola & papilla detail when shirtless (visible in wardrobe & morning scenes)
  if (bareChest && gender === 'male') {
    const areolaColor = new THREE.Color(skinNum).lerp(new THREE.Color(0x6e3f32), 0.52);
    const areolaMat = new THREE.MeshStandardMaterial({
      color: areolaColor,
      roughness: 0.55,
      metalness: 0.02,
    });
    const papillaColor = areolaColor.clone().lerp(new THREE.Color(0x4f2a20), 0.35);
    const papillaMat = new THREE.MeshStandardMaterial({
      color: papillaColor,
      roughness: 0.48,
      metalness: 0.02,
    });
    [-1, 1].forEach((side) => {
      const pecPatch = new THREE.Group();
      pecPatch.position.set(side * 0.122, 1.284, -0.144);
      pecPatch.rotation.set(0.15, -side * 0.46, 0);

      const areola = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 14, 10), areolaMat);
      areola.scale.set(1.0, 0.92, 0.24);
      const papilla = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 10, 8), papillaMat);
      papilla.scale.set(1.0, 1.0, 0.82);
      papilla.position.z = -0.0036;

      pecPatch.add(areola, papilla);
      group.add(pecPatch);
    });
  }

  // Female lower kurti flare / stylish dress tunic silhouette when dressed civilian
  if (gender === 'female' && !armed && !bareChest) {
    const hem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.215, 0.22, 18),
      uniformMat,
    );
    hem.position.y = 0.85;
    hem.scale.set(1.14, 1, 0.76);
    hem.castShadow = true;
    group.add(hem);
  }

  // Natural Rounded Deltoid Shoulders & Tailored Collar
  if (!bareChest) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.022, 8, 18),
      bareArms ? skinMat : uniformMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.485, -0.01);
    group.add(collar);
  }

  [-1, 1].forEach((side) => {
    const shoulderCap = new THREE.Mesh(
      new THREE.SphereGeometry(gender === 'female' ? 0.064 : 0.082, 14, 12),
      bareArms || bareChest ? skinMat : uniformMat,
    );
    shoulderCap.scale.set(0.95, 1.05, 0.9);
    shoulderCap.position.set(side * (gender === 'female' ? 0.212 : 0.262), 1.405, 0);
    shoulderCap.castShadow = true;
    group.add(shoulderCap);
  });

  // Vest (visible only when armed)
  const vestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.39, 0.29), armorMat);
  vestMesh.position.y = 1.24;
  vestMesh.castShadow = true;
  vestMesh.visible = armed;
  group.add(vestMesh);

  // Backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.19), packMat);
  pack.position.set(0, 1.24, 0.21);
  pack.castShadow = true;
  pack.visible = showPack;
  group.add(pack);

  // Sculpted Human Neck & Clavicle Slope
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.17, 14), skinMat);
  neck.position.y = 1.535;
  group.add(neck);

  // Sculpted Realistic Human Head with Crisp 3D Eyes, Brows, Nose, Lips & Hair!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.71, 0);

  const headGeo = new THREE.SphereGeometry(0.16, 28, 24);
  headGeo.rotateY(Math.PI / 2);
  const headMesh = new THREE.Mesh(headGeo, faceMat);
  headMesh.scale.set(0.84, 1.06, 0.94);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Smooth tapered human chin & jawline tucked cleanly behind/below the lips (never clips mouth!)
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.098, 16, 12), skinMat);
  jaw.scale.set(0.76, 0.78, 0.7);
  jaw.position.set(0, -0.096, -0.028);
  headGroup.add(jaw);

  // Crisp 3D Sculpted Eyes (Sclera, Colored Iris, Pupil, Bright Catchlight, Eyelids & Eyebrows)
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x261912, roughness: 0.18 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050507 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.72 });

  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.044, 0.018, -0.138);
    eyeGroup.rotation.y = -side * 0.22;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), scleraMat);
    sclera.scale.set(1.25, 0.78, 0.55);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), irisMat);
    iris.scale.set(1, 1, 0.48);
    iris.position.set(0, 0, -0.0065);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 8, 8), pupilMat);
    pupil.scale.set(1, 1, 0.45);
    pupil.position.set(0, 0, -0.0095);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 6), catchMat);
    glint.position.set(0.0038, 0.0035, -0.0115);

    const upperLid = new THREE.Mesh(
      new THREE.TorusGeometry(0.019, 0.0032, 6, 12, Math.PI),
      browMat,
    );
    upperLid.scale.set(1.18, 0.72, 0.7);
    upperLid.position.set(0, 0.003, -0.006);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.036, 4, 8), browMat);
    brow.rotation.z = Math.PI / 2 - side * 0.11;
    brow.position.set(side * 0.004, 0.025, -0.007);

    eyeGroup.add(sclera, iris, pupil, glint, upperLid, brow);
    headGroup.add(eyeGroup);
  });

  // Natural 3D Nose Bridge & Rounded Nasal Tip
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.044, 4, 8), skinMat);
  noseBridge.position.set(0, -0.006, -0.152);
  noseBridge.rotation.x = 0.24;
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), skinMat);
  noseTip.position.set(0, -0.026, -0.163);
  headGroup.add(noseBridge, noseTip);

  // Crisp 3D Sculpted Upper & Lower Lips (ঠোঁট)
  const lipMat = new THREE.MeshStandardMaterial({
    color: gender === 'female' ? 0xb84c56 : 0x9b5a52,
    roughness: 0.34,
    metalness: 0.04,
  });
  const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0065, 0.03, 5, 8), lipMat);
  upperLip.rotation.z = Math.PI / 2;
  upperLip.scale.set(0.95, 1.0, 0.7);
  upperLip.position.set(0, -0.063, -0.139);
  const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0078, 0.024, 5, 8), lipMat);
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.scale.set(1.0, 1.0, 0.75);
  lowerLip.position.set(0, -0.072, -0.137);
  headGroup.add(upperLip, lowerLip);

  // Left & Right Sculpted Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), skinMat);
    ear.scale.set(0.38, 1.25, 0.68);
    ear.position.set(side * 0.138, -0.015, 0.01);
    headGroup.add(ear);
  });

  // Natural Sculpted Hair (Zero blocky boxes!)
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.166, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCrown.scale.set(0.89, 1.04, 0.97);
  hairCrown.position.set(0, 0.022, 0.014);
  hairCrown.castShadow = true;
  headGroup.add(hairCrown);

  if (gender === 'female') {
    // Soft curved front waves + flowing sculpted back hair cascade + shoulder locks
    [-1, 1].forEach((side) => {
      const wave = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), hairMat);
      wave.scale.set(0.88, 0.52, 0.8);
      wave.position.set(side * 0.072, 0.096, -0.068);
      headGroup.add(wave);

      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.26, 6, 10), hairMat);
      lock.position.set(side * 0.125, -0.09, -0.01);
      lock.rotation.z = side * 0.1;
      headGroup.add(lock);
    });
    const backCascade = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.24, 8, 14), hairMat);
    backCascade.scale.set(1.08, 1.05, 0.62);
    backCascade.position.set(0, -0.11, 0.088);
    backCascade.castShadow = true;
    headGroup.add(backCascade);
  } else {
    // Organic swept male hair layers (zero BoxGeometry!)
    const topSweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.11, 6, 12), hairMat);
    topSweep.rotation.x = Math.PI * 0.44;
    topSweep.rotation.z = -0.18;
    topSweep.scale.set(1.18, 1, 0.72);
    topSweep.position.set(-0.01, 0.132, -0.025);
    const backTaper = new THREE.Mesh(new THREE.SphereGeometry(0.138, 14, 12), hairMat);
    backTaper.scale.set(0.92, 0.95, 0.78);
    backTaper.position.set(0, 0.008, 0.056);
    headGroup.add(topSweep, backTaper);
  }

  // Helmet or Police/Guard Peaked Cap
  const hatStyle = opts?.hatStyle ?? (armed ? 'helmet' : 'none');
  const helmetMesh = new THREE.Mesh(
    hatStyle === 'police_cap' || hatStyle === 'guard_cap'
      ? new THREE.CylinderGeometry(0.18, 0.16, 0.105, 16)
      : new THREE.SphereGeometry(0.182, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hatStyle === 'police_cap'
      ? new THREE.MeshStandardMaterial({ color: 0x16273d, roughness: 0.48 })
      : hatStyle === 'guard_cap'
        ? new THREE.MeshStandardMaterial({ color: 0x222926, roughness: 0.55 })
        : armorMat,
  );
  helmetMesh.position.set(0, hatStyle === 'helmet' ? 0.03 : 0.12, 0);
  if (hatStyle === 'police_cap' || hatStyle === 'guard_cap') {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.018, 12, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      new THREE.MeshStandardMaterial({ color: 0x111315, roughness: 0.35 }),
    );
    brim.rotation.y = Math.PI;
    brim.position.set(0, -0.045, -0.08);
    helmetMesh.add(brim);
  }
  helmetMesh.visible = hatStyle !== 'none';
  headGroup.add(helmetMesh);

  group.add(headGroup);

  // Sculpted Upper Arms + Forearms + Anatomical Hands
  const armGeo = buildAnatomicalArmGeo(gender === 'female');
  const buildArmGroup = (isLeft: boolean) => {
    const arm = new THREE.Mesh(armGeo, bareArms || bareChest ? skinMat : uniformMat);
    const hand = buildAnatomicalHand(skinMat, gender === 'female');
    hand.position.y = -0.49;
    arm.add(hand);
    arm.castShadow = true;
    if (isLeft) {
      arm.position.set(gender === 'female' ? -0.235 : -0.285, 1.40, 0);
    }
    return arm;
  };

  const leftArm = buildArmGroup(true);
  leftArm.rotation.x = armed ? 0.65 : 0.05;
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(gender === 'female' ? 0.235 : 0.285, 1.40, armed ? -0.04 : 0);
  const rightArmMesh = buildArmGroup(false);
  rightArmMesh.rotation.x = armed ? Math.PI * 0.45 : -0.05;
  rightArm.add(rightArmMesh);

  // Optional Weapon inside toggleable weaponGroup so holstering leaves hands completely empty
  const weaponGroup = new THREE.Group();
  const muzzlePoint = new THREE.Object3D();
  if (armed) {
    const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.125, 0.56), gunMat);
    gunBody.position.set(-0.04, -0.04, -0.44);
    gunBody.castShadow = true;
    weaponGroup.add(gunBody);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.4, 6), gunMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(-0.04, -0.01, -0.88);
    weaponGroup.add(barrel);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.085), accentMat);
    mag.position.set(-0.04, -0.17, -0.41);
    mag.rotation.x = 0.24;
    weaponGroup.add(mag);

    muzzlePoint.position.set(-0.04, -0.01, -1.12);
    weaponGroup.add(muzzlePoint);
  } else {
    muzzlePoint.position.set(0, 0, -0.5);
    weaponGroup.add(muzzlePoint);
  }
  rightArm.add(weaponGroup);
  group.add(rightArm);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    muzzlePoint,
    vestMesh,
    helmetMesh,
    teamRing,
    uniformMat,
    armorMat,
    accentMat,
    packMat,
    headGroup,
    weaponGroup,
    packMesh: pack,
  };
}

export interface WardrobeCutsceneRig {
  group: THREE.Group;
  guyRig: RealisticHumanRig;
  partnerRig: RealisticHumanRig;
  oldShirtGroup: THREE.Group;
  newShirtGroup: THREE.Group;
  newLeftPanel: THREE.Mesh;
  newRightPanel: THREE.Mesh;
}

/**
 * Living Wardrobe-Change Video Scene inside Safe House:
 * - Protagonist slips off his outdoor shirt exposing his realistic bare athletic upper torso,
 *   turns & hangs it onto the wooden Hanger Stand, opens the Almirah doors, pulls out a fresh
 *   casual sky-blue shirt, and slips it onto his body!
 * - Female partner stands beside watching him attentively with subtle breathing & head movements.
 */
export function buildWardrobeChangeCutscene(
  wardrobeX: number,
  floorY: number,
  wardrobeZ: number,
  partnerSkinCss = '#deb190',
  partnerHairHex = 0x1a1514,
): WardrobeCutsceneRig {
  const group = new THREE.Group();

  // Protagonist standing near wardrobe/hanger with bare sculpted torso beneath removable shirt!
  const guyRig = createRealisticHumanMesh(0x4b8bbe, true, {
    gender: 'male',
    armed: false,
    showPack: false,
    hatStyle: 'none',
    skinHex: '#cfa07c',
    pantsHex: 0x222936,
    facialHair: true,
    bareChest: true,
    bareArms: true,
  });
  guyRig.teamRing.visible = false;
  guyRig.group.position.set(wardrobeX - 0.65, floorY, wardrobeZ - 0.15);
  guyRig.group.rotation.y = Math.PI * 0.72;
  group.add(guyRig.group);

  // Female partner standing nearby watching him change clothes!
  const partnerRig = createRealisticHumanMesh(0xe07a8f, false, {
    gender: 'female',
    armed: false,
    showPack: false,
    hatStyle: 'none',
    skinHex: partnerSkinCss,
    hairHex: partnerHairHex,
    uniformHex: 0xd9667e,
    pantsHex: 0x1e2532,
  });
  partnerRig.teamRing.visible = false;
  partnerRig.group.position.set(wardrobeX - 2.65, floorY, wardrobeZ - 0.65);
  partnerRig.group.rotation.y = -Math.PI * 0.42;
  group.add(partnerRig.group);

  // Helper to build a wearable/hangable tailored 3D shirt jacket shell
  const makeShirtShell = (hexStr: string, colorNum: number) => {
    const sg = new THREE.Group();
    const fab = createClothingFabricPbr(4, { baseHex: hexStr, accentHex: '#cfd6dc', style: 'shirt' });
    const mat = new THREE.MeshStandardMaterial({
      color: colorNum,
      map: fab.map,
      bumpMap: fab.bumpMap,
      bumpScale: 0.04,
      roughness: 0.72,
    });
    const back = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.21, 0.56, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      mat,
    );
    back.scale.set(1.18, 1, 0.78);
    back.position.set(0, 1.21, 0.04);
    const leftP = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.54, 0.22), mat);
    leftP.position.set(-0.14, 1.21, -0.02);
    const rightP = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.54, 0.22), mat);
    rightP.position.set(0.14, 1.21, -0.02);
    const slL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.28, 10), mat);
    slL.position.set(-0.29, 1.28, 0);
    const slR = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.28, 10), mat);
    slR.position.set(0.29, 1.28, 0);
    sg.add(back, leftP, rightP, slL, slR);
    return { sg, leftP, rightP };
  };

  // Outdoor Olive Tactical Shirt (worn at t=0, taken off & hung on hanger!)
  const oldBuilt = makeShirtShell('#e8ece8', 0x455c4a);
  oldBuilt.sg.position.copy(guyRig.group.position);
  oldBuilt.sg.rotation.copy(guyRig.group.rotation);
  group.add(oldBuilt.sg);

  // Fresh Sky-Blue Shirt starting inside the Almirah & moving onto protagonist!
  const newBuilt = makeShirtShell('#eff6fc', 0x4b8bbe);
  newBuilt.sg.position.set(wardrobeX + 1.55, floorY + 0.1, wardrobeZ - 0.55);
  newBuilt.sg.rotation.y = Math.PI * 0.5;
  newBuilt.leftP.position.x = -0.24;
  newBuilt.rightP.position.x = 0.24;
  group.add(newBuilt.sg);

  // Warm interior studio light illuminating hero's face, chest, back & partner's eyes/lips
  const keyLight = new THREE.PointLight(0xffe6cc, 3.6, 10);
  keyLight.position.set(wardrobeX - 1.55, floorY + 2.35, wardrobeZ + 1.75);
  const rimLight = new THREE.PointLight(0xfff0dd, 2.2, 8);
  rimLight.position.set(wardrobeX + 0.35, floorY + 2.1, wardrobeZ - 1.35);
  group.add(keyLight, rimLight);

  return {
    group,
    guyRig,
    partnerRig,
    oldShirtGroup: oldBuilt.sg,
    newShirtGroup: newBuilt.sg,
    newLeftPanel: newBuilt.leftP,
    newRightPanel: newBuilt.rightP,
  };
}

export interface MorningLimbRig {
  upper: THREE.Mesh;
  elbow: THREE.Mesh;
  fore: THREE.Mesh;
  hand: THREE.Group;
}

export interface MorningCutsceneRig {
  group: THREE.Group;
  guyRig: RealisticHumanRig;
  partnerRig: RealisticHumanRig;
  trouserGroup: THREE.Group;
  shirtGroup: THREE.Group;
  shirtLeftPanel: THREE.Mesh;
  shirtRightPanel: THREE.Mesh;
  blanketWrap: THREE.Mesh;
  lapDrape: THREE.Mesh;
  yawnMouth: THREE.Mesh;
  femaleLeftLimb: MorningLimbRig;
  femaleRightLimb: MorningLimbRig;
  sunBeam: THREE.Mesh;
}

/**
 * Nighttime sleeping scene: both partners resting side-by-side in the same double bed
 * under a shared cozy blanket, with warm bedside lamp light.
 */
export function buildSleepingNightCutscene(
  bedX: number,
  bedFloorY: number,
  bedZ: number,
  partnerSkinCss = '#deb190',
  partnerHairHex = 0x1a1514,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(bedX, bedFloorY, bedZ);

  const partnerRig = createRealisticHumanMesh(0xe07a8f, false, {
    gender: 'female',
    armed: false,
    showPack: false,
    hatStyle: 'none',
    skinHex: partnerSkinCss,
    hairHex: partnerHairHex,
    uniformHex: Number.parseInt(partnerSkinCss.replace('#', ''), 16) || 0xdeb190,
    pantsHex: 0x1e2532,
    bareArms: true,
    bareChest: true,
  });
  partnerRig.teamRing.visible = false;
  partnerRig.group.position.set(-0.48, 0.88, 0.92);
  partnerRig.group.rotation.x = -Math.PI * 0.49;
  partnerRig.group.rotation.z = -0.06;
  group.add(partnerRig.group);

  const guyRig = createRealisticHumanMesh(0x4b8bbe, true, {
    gender: 'male',
    armed: false,
    showPack: false,
    hatStyle: 'none',
    skinHex: '#cfa07c',
    uniformHex: 0x4b8bbe,
    pantsHex: 0x1f2633,
    facialHair: true,
  });
  guyRig.teamRing.visible = false;
  guyRig.group.position.set(0.48, 0.88, 0.92);
  guyRig.group.rotation.x = -Math.PI * 0.49;
  guyRig.group.rotation.z = 0.06;
  group.add(guyRig.group);

  // Shared plush bed quilt pulled up gently across both chests
  const quiltFabric = createClothingFabricPbr(4, { baseHex: '#b84f58', style: 'kurti' });
  const quiltMat = new THREE.MeshStandardMaterial({
    map: quiltFabric.map,
    bumpMap: quiltFabric.bumpMap,
    bumpScale: 0.08,
    roughness: 0.9,
  });
  const sharedQuilt = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.28, 2.02), quiltMat);
  sharedQuilt.position.set(0, 0.92, 0.34);
  sharedQuilt.castShadow = true;
  group.add(sharedQuilt);

  const whiteHem = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xf4f0ea, roughness: 0.85 }),
  );
  whiteHem.position.set(0, 1.03, -0.62);
  group.add(whiteHem);

  const lampLight = new THREE.PointLight(0xffb469, 2.6, 11);
  lampLight.position.set(1.65, 1.85, -0.8);
  group.add(lampLight);

  return group;
}

// Custom contoured chador cloth hugging snugly OVER both breasts & torso (zero doll-cut gap!) while preserving natural feminine chest elevation & center valley
function buildDrapedChadorGeo(): THREE.BufferGeometry {
  const segV = 34;
  const segU = 56;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const lerp = THREE.MathUtils.lerp;
  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const gauss = (x: number, mu: number, sigma: number) => {
    const d = (x - mu) / sigma;
    return Math.exp(-0.5 * d * d);
  };

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = bottom on bed/lap, 1 = rolled top hem tucked smoothly into upper chest
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = u * Math.PI * 2; // 0 = front (-Z), PI = back (+Z)
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const frontFactor = Math.max(0, cosT);
      const tRel = theta > Math.PI ? theta - 2 * Math.PI : theta;

      // Top rim covers BOTH breasts completely (rising to y=1.375 over bust curves) & forms a cozy center fold (y=1.325) where her hands meet!
      const bustCoverDome = gauss(Math.abs(tRel), 0.44, 0.34);
      const centerNotch = gauss(Math.abs(tRel), 0.0, 0.16);
      const yTop = 1.315 + 0.062 * bustCoverDome * frontFactor - 0.015 * centerNotch * frontFactor;
      const yBottom = 0.68;
      const y = lerp(yBottom, yTop, v);
      const vBody = THREE.MathUtils.clamp((y - 0.86) / 0.67, 0.0, 0.9);

      // Exact matching base torso width/depth + +0.016m snug cloth wrap + draped bust elevation!
      let rx: number;
      let rz: number;
      if (vBody < 0.14) {
        rx = lerp(0.196, 0.204, vBody / 0.14);
        rz = lerp(0.134, 0.142, vBody / 0.14);
      } else if (vBody < 0.36) {
        const t = smoothstep(0.14, 0.36, vBody);
        rx = lerp(0.204, 0.158, t);
        rz = lerp(0.142, 0.118, t);
      } else if (vBody < 0.54) {
        const t = smoothstep(0.36, 0.54, vBody);
        rx = lerp(0.158, 0.188, t);
        rz = lerp(0.118, 0.136, t);
      } else {
        const t = smoothstep(0.54, 0.78, vBody);
        rx = lerp(0.188, 0.208, t);
        rz = lerp(0.136, 0.14, t);
      }

      // Preserve the smooth upper slope & two round spherical domes under the draped chador
      const tDist = (Math.abs(tRel) - 0.40) / 0.345;
      const vSpan = vBody >= 0.61 ? 0.24 : 0.145;
      const vDist = (vBody - 0.61) / vSpan;
      const r2 = tDist * tDist + vDist * vDist;
      const dome = r2 < 1.0 ? Math.pow(1.0 - r2, 0.58) : 0.0;
      const upperDhalu = smoothstep(0.86, 0.62, vBody) * smoothstep(0.45, 0.62, vBody) * gauss(Math.abs(tRel), 0.38, 0.36);
      const centerValley = gauss(Math.abs(tRel), 0.0, 0.13) * gauss(vBody, 0.61, 0.11);
      const bustBump = frontFactor > 0 ? (0.076 * dome + 0.014 * upperDhalu - 0.01 * centerValley) * frontFactor : 0;

      // Taper top rim gently inward just enough to meet chest skin (+0.003m clearance, zero clipping!)
      const topTuck = v > 0.94 ? smoothstep(0.94, 1.0, v) * 0.011 : 0;
      const lapFlare = Math.pow(1 - v, 1.6) * 0.25 * frontFactor;
      const clothFold = 0.004 * Math.sin(theta * 8 + v * 4) * (1 - topTuck * 45);

      const px = (rx + clothFold - topTuck * 0.5 + (frontFactor > 0 ? dome * 0.008 : 0)) * sinT;
      const pz = -(rz + bustBump + lapFlare + clothFold - topTuck) * cosT;

      positions.push(px, y, pz);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Reusable math helpers for zero-allocation morning frame updates
const _upY = new THREE.Vector3(0, 1, 0);
const _shL = new THREE.Vector3(-0.212, 1.4, 0);
const _shR = new THREE.Vector3(0.212, 1.4, 0);
const _elL = new THREE.Vector3();
const _wrL = new THREE.Vector3();
const _elR = new THREE.Vector3();
const _wrR = new THREE.Vector3();
const _segDir = new THREE.Vector3();

function poseMorningLimb(
  limb: MorningLimbRig,
  sh: THREE.Vector3,
  el: THREE.Vector3,
  wr: THREE.Vector3,
  handEuler: [number, number, number],
) {
  limb.upper.position.copy(sh).add(el).multiplyScalar(0.5);
  _segDir.copy(el).sub(sh);
  const lenU = Math.max(0.05, _segDir.length());
  _segDir.divideScalar(lenU);
  limb.upper.quaternion.setFromUnitVectors(_upY, _segDir);
  limb.upper.scale.set(1, lenU / 0.23, 1);

  limb.elbow.position.copy(el);

  limb.fore.position.copy(el).add(wr).multiplyScalar(0.5);
  _segDir.copy(wr).sub(el);
  const lenF = Math.max(0.05, _segDir.length());
  _segDir.divideScalar(lenF);
  limb.fore.quaternion.setFromUnitVectors(_upY, _segDir);
  limb.fore.scale.set(1, lenF / 0.24, 1);

  limb.hand.position.copy(wr);
  limb.hand.rotation.set(handEuler[0], handEuler[1], handEuler[2]);
}

function buildMorningLimb(parent: THREE.Group, skinMat: THREE.Material): MorningLimbRig {
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.031, 0.16, 6, 10), skinMat);
  upper.castShadow = true;
  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.029, 8, 8), skinMat);
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.18, 6, 10), skinMat);
  fore.castShadow = true;
  const hand = buildAnatomicalHand(skinMat, true);
  parent.add(upper, elbow, fore, hand);
  return { upper, elbow, fore, hand };
}

/**
 * Golden-hour morning-after scene inside the Safe House bedroom (4-Beat Realism):
 * 1. Heroine wakes up sitting & stretches/yawns ("হাই তোলা") while hero stands in fitted dark boxers pulling pants up.
 * 2. Chador slips down onto her lap while her crossed forearms & sculpted hands immediately shield her chest cleanly.
 * 3. Hero puts on & begins buttoning his white dress shirt while heroine keeps chest covered & reaches for fallen chador.
 * 4. Heroine pulls the chador smoothly back UP over both breasts & holds it cleanly while hero finishes dressing.
 */
export function buildMorningBedroomCutscene(
  bedX: number,
  bedFloorY: number,
  bedZ: number,
  partnerSkinCss = '#deb190',
  partnerHairHex = 0x1a1514,
): MorningCutsceneRig {
  const group = new THREE.Group();
  group.position.set(bedX, bedFloorY, bedZ);

  const partnerSkinNum = Number.parseInt(partnerSkinCss.replace('#', ''), 16) || 0xdeb190;
  const skinMat = new THREE.MeshStandardMaterial({ color: partnerSkinNum, roughness: 0.48, metalness: 0.02 });

  // Female partner sitting up on the bed facing forward (+Z) toward camera & hero
  const partnerRig = createRealisticHumanMesh(0xe07a8f, false, {
    gender: 'female',
    armed: false,
    showPack: false,
    hatStyle: 'none',
    skinHex: partnerSkinCss,
    hairHex: partnerHairHex,
    uniformHex: partnerSkinNum,
    pantsHex: 0x1f2836,
    bareArms: true,
    bareChest: true,
  });
  partnerRig.teamRing.visible = false;
  partnerRig.group.position.set(-0.08, 0.28, -0.35);
  partnerRig.group.rotation.y = Math.PI - 0.16;
  partnerRig.leftLeg.rotation.x = Math.PI * 0.47;
  partnerRig.rightLeg.rotation.x = Math.PI * 0.47;
  partnerRig.leftArm.visible = false;
  partnerRig.rightArm.visible = false;
  group.add(partnerRig.group);

  // Subtle yawn mouth cavity tucked cleanly behind sculpted lips (only scales open during morning yawn!)
  const yawnMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x451d21 }),
  );
  yawnMouth.position.set(0, -0.067, -0.136);
  yawnMouth.scale.set(1.0, 0.01, 0.45);
  yawnMouth.visible = false;
  partnerRig.headGroup.add(yawnMouth);

  // Plush woven chador/sheet wrapped snugly over BOTH breasts & torso (capable of slipping & lifting smoothly)
  const chadorFabric = createClothingFabricPbr(4, { baseHex: '#c7525c', accentHex: '#f5e7da', style: 'kurti' });
  const chadorMat = new THREE.MeshStandardMaterial({
    map: chadorFabric.map,
    bumpMap: chadorFabric.bumpMap,
    bumpScale: 0.08,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const blanketWrap = new THREE.Mesh(buildDrapedChadorGeo(), chadorMat);
  blanketWrap.castShadow = true;
  partnerRig.group.add(blanketWrap);

  // Soft cloth extension draping down over her knees/legs onto the mattress
  const lapDrape = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.85), chadorMat);
  lapDrape.position.set(0, 0.72, -0.45);
  lapDrape.castShadow = true;
  partnerRig.group.add(lapDrape);

  const femaleLeftLimb = buildMorningLimb(partnerRig.group, skinMat);
  const femaleRightLimb = buildMorningLimb(partnerRig.group, skinMat);

  // Protagonist standing beside the bed in dark boxer briefs + bare legs + athletic bare torso
  const guyRig = createRealisticHumanMesh(0x4b8bbe, true, {
    gender: 'male',
    armed: false,
    showPack: false,
    hatStyle: 'none',
    skinHex: '#cfa07c',
    uniformHex: 0xf4f7fa,
    pantsHex: 0x222936,
    facialHair: true,
    bareChest: true,
    bareArms: true,
    bareLegs: true,
    shortsHex: 0x1b2434,
  });
  guyRig.teamRing.visible = false;
  guyRig.group.position.set(1.22, 0, 0.32);
  guyRig.group.rotation.y = Math.PI * 0.78;

  // Tailored Trousers pulled smoothly up from lower thighs/knees onto waist
  const denimFab = createClothingFabricPbr(4, { baseHex: '#eef1f4', style: 'denim' });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x222936,
    map: denimFab.map,
    bumpMap: denimFab.bumpMap,
    bumpScale: 0.05,
    roughness: 0.85,
  });
  const trouserGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const pantLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.088, 0.74, 16), trouserMat);
    pantLeg.position.set(side * 0.125, 0.48, 0);
    pantLeg.castShadow = true;
    trouserGroup.add(pantLeg);
  });
  const pantHip = new THREE.Mesh(new THREE.SphereGeometry(0.194, 16, 12), trouserMat);
  pantHip.scale.set(1.16, 0.8, 0.79);
  pantHip.position.y = 0.83;
  pantHip.castShadow = true;
  const pantBelt = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.021, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.45 }),
  );
  pantBelt.rotation.x = Math.PI / 2;
  pantBelt.scale.set(1.14, 0.76, 1);
  pantBelt.position.y = 0.91;
  const pantBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.045, 0.022),
    new THREE.MeshStandardMaterial({ color: 0xd9b25f, roughness: 0.25, metalness: 0.86 }),
  );
  pantBuckle.position.set(0, 0.91, -0.154);
  trouserGroup.add(pantHip, pantBelt, pantBuckle);
  trouserGroup.scale.set(1.04, 0.54, 1.05);
  guyRig.group.add(trouserGroup);

  // Removable Crisp White Dress Shirt (initially off while pulling pants up, then put on & buttoned!)
  const whiteShirtPbr = createClothingFabricPbr(4, { baseHex: '#f4f7fa', accentHex: '#c6cdd4', style: 'shirt' });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: whiteShirtPbr.map,
    bumpMap: whiteShirtPbr.bumpMap,
    bumpScale: 0.04,
    roughness: 0.68,
  });
  const shirtGroup = new THREE.Group();
  shirtGroup.visible = false;

  const shirtBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.14), shirtMat);
  shirtBack.position.set(0, 1.21, 0.12);
  const shirtCollar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.025, 8, 16), shirtMat);
  shirtCollar.rotation.x = Math.PI / 2;
  shirtCollar.position.set(0, 1.48, -0.01);
  const shirtLeftPanel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.25), shirtMat);
  shirtLeftPanel.position.set(-0.24, 1.21, -0.02);
  const shirtRightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.25), shirtMat);
  shirtRightPanel.position.set(0.24, 1.21, -0.02);
  const slL = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.28, 10), shirtMat);
  slL.position.set(-0.3, 1.29, 0);
  const slR = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.28, 10), shirtMat);
  slR.position.set(0.3, 1.29, 0);
  shirtGroup.add(shirtBack, shirtCollar, shirtLeftPanel, shirtRightPanel, slL, slR);
  guyRig.group.add(shirtGroup);

  group.add(guyRig.group);

  const sunBeam = new THREE.Mesh(
    new THREE.ConeGeometry(2.8, 5.8, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd782,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  sunBeam.position.set(-0.3, 2.25, 0.1);
  sunBeam.rotation.z = -0.45;
  group.add(sunBeam);

  const faceKeyLight = new THREE.PointLight(0xffe1b5, 3.8, 10);
  faceKeyLight.position.set(1.25, 2.55, 1.75);
  const softFillLight = new THREE.PointLight(0xd9e6ff, 1.35, 8);
  softFillLight.position.set(-1.55, 1.95, 1.45);
  group.add(faceKeyLight, softFillLight);

  const rig: MorningCutsceneRig = {
    group,
    guyRig,
    partnerRig,
    trouserGroup,
    shirtGroup,
    shirtLeftPanel,
    shirtRightPanel,
    blanketWrap,
    lapDrape,
    yawnMouth,
    femaleLeftLimb,
    femaleRightLimb,
    sunBeam,
  };
  updateMorningBedroomCutscene(rig, 0);
  return rig;
}

export function updateMorningBedroomCutscene(rig: MorningCutsceneRig, st: number): void {
  const ss = (e0: number, e1: number, x: number) => {
    const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const lerp = THREE.MathUtils.lerp;
  const breath = Math.sin(st * 2.2);

  // --- HERO ANIMATION: Boxers -> Pull Pants Up (0..3.6s) -> Slip Shirt On (4.1..5.6s) -> Button Shirt (5.6..9.6s) ---
  const pantsT = ss(0.25, 3.6, st);
  rig.trouserGroup.scale.set(
    lerp(1.04, 1.0, pantsT),
    lerp(0.54, 1.0, pantsT),
    lerp(1.05, 1.0, pantsT),
  );

  if (st < 4.1) {
    rig.shirtGroup.visible = false;
    const tugOsc = Math.sin(st * 7.2) * 0.08 * (1 - pantsT);
    rig.guyRig.group.rotation.x = lerp(0.14, 0.0, pantsT);
    rig.guyRig.leftArm.rotation.set(lerp(0.68, 0.25, pantsT) + tugOsc, 0, lerp(0.22, 0.08, pantsT));
    rig.guyRig.rightArm.rotation.set(lerp(0.68, 0.25, pantsT) - tugOsc, 0, lerp(-0.22, -0.08, pantsT));
    rig.guyRig.headGroup.rotation.set(lerp(-0.18, 0.0, pantsT), lerp(0.0, 0.14, pantsT), 0);
  } else {
    rig.guyRig.group.rotation.x = 0;
    rig.shirtGroup.visible = true;
    const putOnT = ss(4.1, 5.6, st);
    const buttonT = ss(5.6, 9.6, st);
    rig.shirtGroup.position.set(
      lerp(0.28, 0, putOnT),
      lerp(0.18, 0, putOnT),
      lerp(0.16, 0, putOnT),
    );
    rig.shirtLeftPanel.position.x = lerp(-0.24, -0.105, buttonT);
    rig.shirtRightPanel.position.x = lerp(0.24, 0.105, buttonT);

    if (st < 5.6) {
      const armSweep = Math.sin(putOnT * Math.PI);
      rig.guyRig.leftArm.rotation.set(lerp(0.35, 0.78, putOnT) + armSweep * 0.45, 0, lerp(-0.15, 0.28, putOnT));
      rig.guyRig.rightArm.rotation.set(lerp(0.35, 0.78, putOnT) + armSweep * 0.45, 0, lerp(0.15, -0.28, putOnT));
    } else {
      const fin = 1 - buttonT;
      rig.guyRig.leftArm.rotation.set(0.74 + Math.cos(st * 4.0) * 0.16 * fin, 0, 0.26 * fin + 0.08);
      rig.guyRig.rightArm.rotation.set(0.78 + Math.sin(st * 4.2) * 0.18 * fin, 0, -0.26 * fin - 0.08);
    }
    rig.guyRig.headGroup.rotation.set(-0.08 * (1 - buttonT), 0.18 * Math.sin(st * 0.6), 0);
  }

  // --- HEROINE ANIMATION: Calm seated pose holding folded chador steadily across chest ---
  rig.yawnMouth.visible = false;
  rig.blanketWrap.scale.set(1, 1.0 + breath * 0.006, 1 + breath * 0.012);
  rig.blanketWrap.position.y = 0;
  rig.lapDrape.position.y = 0.72;

  // Gentle head tilt & glance toward the hero with calm breathing
  const gentleLook = Math.sin(st * 0.55) * 0.14 + 0.16;
  rig.partnerRig.headGroup.rotation.set(0.03 * breath, gentleLook, 0.04 * Math.sin(st * 0.4));

  // Calmly holding folded chador securely over chest
  _elL.set(-0.258, 1.195 + breath * 0.006, -0.105);
  _wrL.set(-0.072, 1.335 + breath * 0.008, -0.195);
  _elR.set(0.258, 1.195 + breath * 0.006, -0.105);
  _wrR.set(0.072, 1.335 + breath * 0.008, -0.195);

  poseMorningLimb(rig.femaleLeftLimb, _shL, _elL, _wrL, [0.25, -0.22, Math.PI * 0.44]);
  poseMorningLimb(rig.femaleRightLimb, _shR, _elR, _wrR, [0.25, 0.22, -Math.PI * 0.44]);
}

export interface MaternityCutsceneRig {
  group: THREE.Group;
  ambulance: THREE.Group;
  redBeacon: THREE.Mesh;
  blueBeacon: THREE.Mesh;
  stretcher: THREE.Group;
  doctor: RealisticHumanRig;
  nurse: RealisticHumanRig;
  babyBundle: THREE.Group;
  originX: number;
  originY: number;
  originZ: number;
}

/**
 * Tasteful Hospital Maternity Trailer Cutscene:
 * Ambulance arrives -> Stretcher rushed into hospital reception/OT -> Doctor & Nurse coordinate ->
 * Warm final beat presenting the newborn safely wrapped in a soft white blanket.
 */
export function buildMaternityHospitalCutscene(
  originX: number,
  originY: number,
  originZ: number,
): MaternityCutsceneRig {
  const group = new THREE.Group();

  // Stylized rescue ambulance arriving at hospital entrance
  const ambulance = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.35, metalness: 0.12 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.6 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.9, 4.6), bodyMat);
  box.position.y = 1.25;
  box.castShadow = true;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.45, 1.6), bodyMat);
  cab.position.set(0, 1.0, 2.75);
  cab.castShadow = true;
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 0.1), glassMat);
  ws.position.set(0, 1.38, 3.55);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.24, 4.65), redMat);
  stripe.position.y = 1.1;
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 0.65), redMat);
  crossH.position.set(0, 1.68, -0.4);
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.65, 0.16), redMat);
  crossV.position.set(0, 1.68, -0.4);
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  [
    [-1.08, 0.42, 2.2],
    [1.08, 0.42, 2.2],
    [-1.08, 0.42, -1.5],
    [1.08, 0.42, -1.5],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    ambulance.add(w);
  });
  const redBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.18, 0.28),
    new THREE.MeshBasicMaterial({ color: 0xff2222 }),
  );
  redBeacon.position.set(-0.45, 2.3, 1.9);
  const blueBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.18, 0.28),
    new THREE.MeshBasicMaterial({ color: 0x2563eb }),
  );
  blueBeacon.position.set(0.45, 2.3, 1.9);
  ambulance.add(box, cab, ws, stripe, crossH, crossV, redBeacon, blueBeacon);
  group.add(ambulance);

  // Rolling stretcher with blanket-covered patient
  const stretcher = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.7 });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 2.05), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }));
  bed.position.y = 0.82;
  const patientBlanket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.26, 1.38), new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.9 }));
  patientBlanket.position.set(0, 0.96, -0.18);
  const patientHead = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), new THREE.MeshStandardMaterial({ color: 0xdca884, roughness: 0.65 }));
  patientHead.position.set(0, 1.0, 0.72);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.34), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
  pillow.position.set(0, 0.9, 0.72);
  [
    [-0.36, 0.4, -0.82],
    [0.36, 0.4, -0.82],
    [-0.36, 0.4, 0.82],
    [0.36, 0.4, 0.82],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), frameMat);
    leg.position.set(lx, ly, lz);
    stretcher.add(leg);
  });
  stretcher.add(bed, patientBlanket, patientHead, pillow);
  group.add(stretcher);

  // Doctor & Nurse rigs
  const doctor = createRealisticHumanMesh(0xf8fafc, false, {
    gender: 'male',
    armed: false,
    showPack: false,
    hatStyle: 'none',
    uniformHex: 0xf1f5f9,
    pantsHex: 0x334155,
    skinHex: '#d1a380',
  });
  doctor.teamRing.visible = false;
  group.add(doctor.group);

  const nurse = createRealisticHumanMesh(0x38bdf8, false, {
    gender: 'female',
    armed: false,
    showPack: false,
    hatStyle: 'none',
    uniformHex: 0x7dd3fc,
    pantsHex: 0xe2e8f0,
    skinHex: '#deb190',
  });
  nurse.teamRing.visible = false;
  group.add(nurse.group);

  // Tasteful newborn baby swaddled in a soft white blanket
  const babyBundle = new THREE.Group();
  const swaddle = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.24, 10, 14),
    new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.9 }),
  );
  swaddle.rotation.x = Math.PI / 2;
  const ribbon = new THREE.Mesh(
    new THREE.TorusGeometry(0.112, 0.016, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 }),
  );
  const babyHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xe7b999, roughness: 0.65 }),
  );
  babyHead.position.set(0, 0.04, 0.16);
  babyBundle.add(swaddle, ribbon, babyHead);
  babyBundle.visible = false;
  group.add(babyBundle);

  // Warm soft light for scene clarity
  const warmLight = new THREE.PointLight(0xfff4e0, 3.0, 18);
  warmLight.position.set(originX, originY + 3.4, originZ + 4.5);
  group.add(warmLight);

  const rig: MaternityCutsceneRig = {
    group,
    ambulance,
    redBeacon,
    blueBeacon,
    stretcher,
    doctor,
    nurse,
    babyBundle,
    originX,
    originY,
    originZ,
  };
  updateMaternityHospitalCutscene(rig, 0);
  return rig;
}

export function updateMaternityHospitalCutscene(rig: MaternityCutsceneRig, t: number): void {
  const { originX: ox, originY: oy, originZ: oz } = rig;
  const flash = Math.sin(t * 14) > 0;
  (rig.redBeacon.material as THREE.MeshBasicMaterial).color.setHex(flash ? 0xff2222 : 0x551111);
  (rig.blueBeacon.material as THREE.MeshBasicMaterial).color.setHex(flash ? 0x112255 : 0x3b82f6);

  // Beat 1 (0..4.5s): Ambulance arrives at hospital entrance
  const arrT = THREE.MathUtils.clamp(t / 4.5, 0, 1);
  const easeArr = 1 - Math.pow(1 - arrT, 3);
  rig.ambulance.position.set(ox - 5.2, oy, oz + 22 - easeArr * 11.5);
  rig.ambulance.rotation.y = Math.PI;

  // Beat 2 (4.5..9.5s): Stretcher rolled inside past reception toward OT
  if (t < 4.5) {
    rig.stretcher.visible = false;
    rig.doctor.group.position.set(ox - 1.2, oy, oz + 7.2);
    rig.doctor.group.rotation.y = 0;
    rig.nurse.group.position.set(ox + 1.0, oy, oz + 7.5);
    rig.nurse.group.rotation.y = 0;
    rig.babyBundle.visible = false;
  } else if (t < 9.5) {
    const p = (t - 4.5) / 5.0;
    rig.stretcher.visible = true;
    const sz = oz + 9.2 - p * 8.4;
    rig.stretcher.position.set(ox - 0.8 + Math.sin(p * Math.PI) * 0.6, oy, sz);
    rig.stretcher.rotation.y = Math.PI;
    rig.doctor.group.position.set(ox - 1.7 + Math.sin(p * Math.PI) * 0.5, oy, sz - 0.5);
    rig.doctor.group.rotation.y = Math.PI;
    rig.nurse.group.position.set(ox + 0.1 + Math.sin(p * Math.PI) * 0.5, oy, sz + 1.1);
    rig.nurse.group.rotation.y = Math.PI;
    const swing = Math.sin(t * 9) * 0.35;
    rig.doctor.leftLeg.rotation.x = swing;
    rig.doctor.rightLeg.rotation.x = -swing;
    rig.nurse.leftLeg.rotation.x = -swing;
    rig.nurse.rightLeg.rotation.x = swing;
    rig.babyBundle.visible = false;
  } else {
    // Beat 3 (9.5..15s): Warm joyful ending presenting swaddled newborn at reception
    rig.stretcher.visible = true;
    rig.stretcher.position.set(ox - 2.6, oy, oz + 0.6);
    rig.doctor.group.position.set(ox - 0.8, oy, oz + 2.8);
    rig.doctor.group.rotation.y = 0.25;
    rig.doctor.leftLeg.rotation.x = 0;
    rig.doctor.rightLeg.rotation.x = 0;

    rig.nurse.group.position.set(ox + 0.55, oy, oz + 2.9);
    rig.nurse.group.rotation.y = -0.25;
    rig.nurse.leftLeg.rotation.x = 0;
    rig.nurse.rightLeg.rotation.x = 0;
    rig.nurse.leftArm.rotation.set(0.85, 0, 0.28);
    rig.nurse.rightArm.rotation.set(0.85, 0, -0.28);

    rig.babyBundle.visible = true;
    rig.babyBundle.position.set(ox + 0.52, oy + 1.24 + Math.sin(t * 2.4) * 0.02, oz + 2.52);
    rig.babyBundle.rotation.set(0, -0.25, Math.sin(t * 2.0) * 0.06);
  }
}

import * as THREE from 'three';
import { MAPS } from './constants';
import {
  createAsphaltPbr,
  createCoolingTowerPbr,
  createCorrugatedRoofPbr,
  createHazardStripePbr,
  createIndustrialCladdingPbr,
  createPlasterWallPbr,
  createReactorWallPbr,
  createSciFiPanelPbr,
  createTerrainPbr,
  createUrbanFacadePbr,
  createWaterTextures,
  createWoodPbr,
} from './textures';
import { MapConfig } from './types';
import { createRealisticHumanMesh } from './humans';
import { ViceCityRuntimeData, buildViceCityEnvironment } from './viceCityWorld';

export interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  minY?: number;
}

export interface BuildingInterior {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  roofY: number;
  centerX: number;
  centerZ: number;
}

export interface BridgeZone {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  deckY: number;
}

export interface BridgeDef {
  x: number;
  zCenter: number;
  halfW: number;
  spanHalfLen: number;
  rampLen: number;
  baseY: number;
  archRise: number;
}

export interface FlyoverDef {
  zCenter: number;
  halfW: number;
  flatHalfLen: number;
  rampLen: number;
  baseY: number;
  deckY: number;
}

export interface WalkableDeck {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  slopeAxis?: 'x' | 'z';
}

export interface InteractiveDoor {
  id: number;
  x: number;
  y: number;
  z: number;
  hinge: THREE.Group;
  open: boolean;
  angle: number;
  openAngle: number;
  obstacleIndex: number;
  label: string;
}

export interface InteractiveFurniture {
  id: number;
  kind: 'almirah' | 'bed';
  x: number;
  y: number;
  z: number;
  opened: boolean;
  leftDoor?: THREE.Group;
  rightDoor?: THREE.Group;
  doorAngle: number;
  label: string;
}

export interface SoldierRig {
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

export interface VehicleRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlights: THREE.Mesh[];
  brakeLights?: THREE.Mesh[];
}

export interface AirdropRig {
  group: THREE.Group;
  chute: THREE.Group;
  beacon: THREE.Mesh;
  smokePuffs: THREE.Mesh[];
}

const ROAD_BASE_Y = 2.65;

let activeMap: MapConfig = MAPS.delta;
let activeBridgeDefs: BridgeDef[] = [];
let activeBridges: BridgeZone[] = [];
let activeFlyovers: FlyoverDef[] = [];
let activeWalkableDecks: WalkableDeck[] = [];
let nextInteractiveId = 1;

export function riverCenterZ(x: number, cfg: MapConfig = activeMap): number {
  return Math.sin(x * cfg.riverFreq + 0.4) * cfg.riverAmp - 36;
}

function buildBridgeDefs(cfg: MapConfig): BridgeDef[] {
  if (!cfg.riverEnabled) return [];
  if (cfg.id === 'rooppur') {
    // Twin authentic bridges over the Padma River: Hardinge Bridge (steel-truss) + Lalon Shah Bridge (concrete)
    return [
      {
        x: -12,
        zCenter: riverCenterZ(-12, cfg),
        halfW: 7.4,
        spanHalfLen: cfg.riverWidth + 9.0,
        rampLen: 22.0,
        baseY: ROAD_BASE_Y,
        archRise: 5.0,
      },
      {
        x: 84,
        zCenter: riverCenterZ(84, cfg),
        halfW: 7.4,
        spanHalfLen: cfg.riverWidth + 9.0,
        rampLen: 22.0,
        baseY: ROAD_BASE_Y,
        archRise: 3.8,
      },
    ];
  }
  if (cfg.id === 'hatirjheel') {
    // Iconic Hatirjheel bridges: Begunbari-Gulshan White Twin-Arch Bridge + Madhubagh/Merul Bridge
    return [
      {
        x: -10,
        zCenter: riverCenterZ(-10, cfg),
        halfW: 7.8,
        spanHalfLen: cfg.riverWidth + 10.5,
        rampLen: 24.0,
        baseY: ROAD_BASE_Y,
        archRise: 5.8,
      },
      {
        x: 88,
        zCenter: riverCenterZ(88, cfg),
        halfW: 7.4,
        spanHalfLen: cfg.riverWidth + 10.0,
        rampLen: 22.0,
        baseY: ROAD_BASE_Y,
        archRise: 4.8,
      },
    ];
  }
  if (cfg.id === 'vice_city') {
    return [
      {
        x: -12,
        zCenter: riverCenterZ(-12, cfg),
        halfW: 8.2,
        spanHalfLen: cfg.riverWidth + 11.5,
        rampLen: 24.0,
        baseY: ROAD_BASE_Y,
        archRise: 5.4,
      },
      {
        x: 92,
        zCenter: riverCenterZ(92, cfg),
        halfW: 7.8,
        spanHalfLen: cfg.riverWidth + 11.0,
        rampLen: 22.0,
        baseY: ROAD_BASE_Y,
        archRise: 4.8,
      },
    ];
  }
  const rz = riverCenterZ(0, cfg);
  const archRise = cfg.id === 'desert' ? 4.8 : cfg.id === 'alpine' ? 3.5 : 4.4;
  return [
    {
      x: 0,
      zCenter: rz,
      halfW: 7.4,
      spanHalfLen: cfg.riverWidth + 8.5,
      rampLen: 22.0,
      baseY: ROAD_BASE_Y,
      archRise,
    },
  ];
}

function buildFlyoverDefs(cfg: MapConfig): FlyoverDef[] {
  if (cfg.id !== 'alpine') return [];
  return [
    {
      zCenter: 26,
      halfW: 6.2,
      flatHalfLen: 108,
      rampLen: 46,
      baseY: ROAD_BASE_Y,
      deckY: 8.6,
    },
  ];
}

export function setActiveWorldMap(cfg: MapConfig): void {
  activeMap = cfg;
  activeBridgeDefs = buildBridgeDefs(cfg);
  activeFlyovers = buildFlyoverDefs(cfg);
  activeBridges = activeBridgeDefs.map((br) => ({
    x: br.x,
    z: br.zCenter,
    halfW: br.halfW,
    halfD: br.spanHalfLen + br.rampLen,
    deckY: br.baseY + br.archRise,
  }));
}

export function getActiveBridges(): BridgeZone[] {
  return activeBridges;
}

export function getActiveBridgeDefs(): BridgeDef[] {
  return activeBridgeDefs;
}

export function getActiveFlyovers(): FlyoverDef[] {
  return activeFlyovers;
}

export function bridgeDeckYAt(br: BridgeDef, z: number): number {
  const totalHalf = br.spanHalfLen + br.rampLen;
  const d = Math.abs(z - br.zCenter);
  if (d >= totalHalf) return br.baseY;
  const t = Math.cos((d / totalHalf) * (Math.PI * 0.5));
  return br.baseY + br.archRise * t * t;
}

export function flyoverDeckYAt(fo: FlyoverDef, x: number): number {
  const ax = Math.abs(x);
  if (ax <= fo.flatHalfLen) return fo.deckY;
  const totalHalf = fo.flatHalfLen + fo.rampLen;
  if (ax >= totalHalf) return fo.baseY;
  const u = (ax - fo.flatHalfLen) / fo.rampLen;
  const s = 0.5 * (1 + Math.cos(u * Math.PI));
  return fo.baseY + (fo.deckY - fo.baseY) * s;
}

export function rawTerrainHeightAt(x: number, z: number, cfg: MapConfig = activeMap): number {
  const dist = Math.hypot(x, z);
  const edgeT = THREE.MathUtils.clamp((dist - (cfg.worldRadius - 42)) / 56, 0, 1);
  const islandDrop = edgeT * edgeT * 19.0;

  // Determine flat road corridor proximity per world
  let roadDist = 999;
  if (cfg.id === 'alpine') {
    const distNS = Math.min(Math.abs(x), Math.abs(x + 92), Math.abs(x - 92));
    const distEW = Math.min(Math.abs(z - 26), Math.abs(z - 102), Math.abs(z + 108));
    roadDist = Math.min(distNS, distEW);
  } else if (cfg.id === 'rooppur') {
    const distNS = Math.min(Math.abs(x + 12), Math.abs(x - 84));
    const distEW = Math.min(Math.abs(z - 26), Math.abs(z - 112), Math.abs(z + 104));
    roadDist = Math.min(distNS, distEW);
  } else if (cfg.id === 'hatirjheel') {
    const distNS = Math.min(Math.abs(x + 10), Math.abs(x - 88));
    const distEW = Math.min(Math.abs(z - 42), Math.abs(z - 118), Math.abs(z + 110));
    roadDist = Math.min(distNS, distEW);
  } else if (cfg.id === 'vice_city') {
    const distNS = Math.min(Math.abs(x + 12), Math.abs(x - 92), Math.abs(x + 124));
    const distEW = Math.min(Math.abs(z - 44), Math.abs(z - 122), Math.abs(z + 114), Math.abs(z - 178));
    roadDist = Math.min(distNS, distEW);
  } else if (cfg.id === 'desert') {
    const distNS = Math.min(Math.abs(x), Math.abs(x + 105), Math.abs(x - 105));
    const distEW = Math.min(Math.abs(z - 42), Math.abs(z + 112));
    roadDist = Math.min(distNS, distEW);
  } else {
    const curveEW = 40 + Math.sin(x * 0.015) * 10;
    const curveS = 115 + Math.cos(x * 0.014) * 8;
    const distNS = Math.abs(x);
    const distEW = Math.min(Math.abs(z - curveEW), Math.abs(z + 108), Math.abs(z - curveS));
    roadDist = Math.min(distNS, distEW);
  }

  const roadFade = THREE.MathUtils.smoothstep(roadDist, 7.5, 24.0);
  const flatCore =
    cfg.id === 'alpine'
      ? THREE.MathUtils.smoothstep(dist, 125, 190)
      : cfg.id === 'rooppur' || cfg.id === 'hatirjheel'
        ? THREE.MathUtils.smoothstep(dist, 158, 215)
        : cfg.id === 'vice_city'
          ? THREE.MathUtils.smoothstep(dist, 200, 258)
          : 1.0;

  const hillAmp = cfg.id === 'alpine' ? 0.5 : cfg.id === 'rooppur' || cfg.id === 'hatirjheel' || cfg.id === 'vice_city' ? 0.48 : cfg.id === 'desert' ? 1.55 : 1.05;
  const hillA = Math.sin(x * 0.014 + 0.5) * Math.cos(z * 0.013 - 0.3) * 5.6 * hillAmp;
  const hillB = Math.sin((x + z) * 0.03) * 1.9 * hillAmp;
  const hillC = Math.cos(x * 0.056 - z * 0.048) * 0.65;
  const rim = Math.exp(-Math.pow((dist - cfg.worldRadius * 0.78) / 34, 2)) * (cfg.id === 'desert' ? 10.5 : cfg.id === 'alpine' || cfg.id === 'hatirjheel' || cfg.id === 'vice_city' ? 2.4 : cfg.id === 'rooppur' ? 3.8 : 5.4);

  let h = ROAD_BASE_Y + (hillA + hillB + hillC) * (0.06 + 0.94 * roadFade) * flatCore + rim * roadFade - islandDrop;

  // Slightly level central plazas for buildings & landmarks
  const centerFlat = 1 - THREE.MathUtils.smoothstep(dist, 22, 68);
  h = THREE.MathUtils.lerp(h, ROAD_BASE_Y, centerFlat * (cfg.id === 'alpine' || cfg.id === 'rooppur' || cfg.id === 'hatirjheel' || cfg.id === 'vice_city' ? 0.96 : 0.65));

  // Keep Metro City, Rooppur, Hatirjheel & Vice City urban/airport foundations crisp and flat
  if ((cfg.id === 'alpine' || cfg.id === 'rooppur' || cfg.id === 'hatirjheel' || cfg.id === 'vice_city') && dist < cfg.playableHalf * 0.9) {
    const urbanBlend = 1 - THREE.MathUtils.smoothstep(dist, cfg.playableHalf * 0.72, cfg.playableHalf * 0.9);
    h = THREE.MathUtils.lerp(h, ROAD_BASE_Y, urbanBlend * 0.96);
  }

  // Smooth bridge abutment pads on both banks so terrain NEVER pokes through bridge ramps
  const bridges = cfg.id === activeMap.id ? activeBridgeDefs : buildBridgeDefs(cfg);
  for (const br of bridges) {
    const dx = Math.abs(x - br.x);
    const dz = Math.abs(z - br.zCenter);
    const totalHalf = br.spanHalfLen + br.rampLen;
    if (dx < br.halfW + 14 && dz > br.spanHalfLen - 1.0 && dz < totalHalf + 18) {
      const fx = 1 - THREE.MathUtils.smoothstep(dx, br.halfW + 2, br.halfW + 14);
      const fzOut = 1 - THREE.MathUtils.smoothstep(dz, totalHalf + 2, totalHalf + 18);
      const fzIn = THREE.MathUtils.smoothstep(dz, br.spanHalfLen - 1.0, br.spanHalfLen + 4.5);
      h = THREE.MathUtils.lerp(h, br.baseY, fx * fzOut * fzIn);
    }
  }

  // Carve winding river/canal across the basin
  if (cfg.riverEnabled) {
    const rz = riverCenterZ(x, cfg);
    const dRiver = Math.abs(z - rz);
    const bankOuter = cfg.riverWidth + (cfg.id === 'alpine' || cfg.id === 'vice_city' ? 4.8 : 11.0);
    if (dRiver < bankOuter) {
      const t = 1 - THREE.MathUtils.smoothstep(dRiver, cfg.riverWidth * 0.54, bankOuter);
      const riverBedY = cfg.waterY - 3.6;
      h = THREE.MathUtils.lerp(h, riverBedY, t);
    }
  }

  return h;
}

export function highestSurfaceAt(x: number, z: number, cfg: MapConfig = activeMap): number {
  let h = rawTerrainHeightAt(x, z, cfg);
  const bridges = cfg.id === activeMap.id ? activeBridgeDefs : buildBridgeDefs(cfg);
  for (const br of bridges) {
    if (Math.abs(x - br.x) <= br.halfW && Math.abs(z - br.zCenter) <= br.spanHalfLen + br.rampLen) {
      h = Math.max(h, bridgeDeckYAt(br, z));
    }
  }
  return h;
}

export function groundHeightAt(x: number, z: number, cfg: MapConfig = activeMap): number {
  return rawTerrainHeightAt(x, z, cfg);
}

// Multi-layer surface height solver:
// 1. Lets players swim/walk cleanly UNDER high bridges without EVER snapping up onto the deck!
// 2. Supports elevated Metro City flyovers cleanly underneath AND on top!
// 3. Supports walkable multi-floor slabs & sloped staircases up to building rooftops!
export function getSurfaceHeightAt(x: number, z: number, currentY: number, cfg: MapConfig = activeMap): number {
  let h = rawTerrainHeightAt(x, z, cfg);

  const bridges = cfg.id === activeMap.id ? activeBridgeDefs : buildBridgeDefs(cfg);
  for (const br of bridges) {
    if (Math.abs(x - br.x) <= br.halfW && Math.abs(z - br.zCenter) <= br.spanHalfLen + br.rampLen) {
      const by = bridgeDeckYAt(br, z);
      // Only snap onto bridge deck if already near/above it OR on the low approach ramp touching ground
      if (currentY >= by - 1.9 || by <= br.baseY + 1.8) {
        h = Math.max(h, by);
      }
    }
  }

  const flyovers = cfg.id === activeMap.id ? activeFlyovers : buildFlyoverDefs(cfg);
  for (const fo of flyovers) {
    const totalHalf = fo.flatHalfLen + fo.rampLen;
    if (Math.abs(z - fo.zCenter) <= fo.halfW && Math.abs(x) <= totalHalf) {
      const fy = flyoverDeckYAt(fo, x);
      if (currentY >= fy - 2.4 || fy <= fo.baseY + 2.2) {
        h = Math.max(h, fy);
      }
    }
  }

  if (cfg.id === activeMap.id) {
    for (const d of activeWalkableDecks) {
      if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
        let dy = d.yStart;
        if (d.slopeAxis === 'z') {
          const t = THREE.MathUtils.clamp((z - d.minZ) / Math.max(0.01, d.maxZ - d.minZ), 0, 1);
          dy = d.yStart + (d.yEnd - d.yStart) * t;
        } else if (d.slopeAxis === 'x') {
          const t = THREE.MathUtils.clamp((x - d.minX) / Math.max(0.01, d.maxX - d.minX), 0, 1);
          dy = d.yStart + (d.yEnd - d.yStart) * t;
        }
        // Only stand on deck/stair if player feet are within smooth step height or above it
        if (currentY >= dy - 1.55) {
          h = Math.max(h, dy);
        }
      }
    }
  }

  return h;
}

export function isPointInWater(x: number, z: number, cfg: MapConfig = activeMap): boolean {
  // Check raw terrain so swimming under a bridge still counts as water!
  const surface = rawTerrainHeightAt(x, z, cfg);
  return surface < cfg.waterY - 0.15;
}

// --------------- Shared procedural material helpers ---------------
function makeSkyDome(cfg: MapConfig): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (cfg.id === 'desert') {
    g.addColorStop(0, '#302854');
    g.addColorStop(0.32, '#8b4d63');
    g.addColorStop(0.56, '#df8857');
    g.addColorStop(0.75, '#f2bd7c');
    g.addColorStop(1, '#c9885b');
  } else if (cfg.id === 'alpine') {
    g.addColorStop(0, '#4a7ea8');
    g.addColorStop(0.42, '#8bb4cf');
    g.addColorStop(0.68, '#d4e2ea');
    g.addColorStop(1, '#b7c7d2');
  } else {
    g.addColorStop(0, '#3876a8');
    g.addColorStop(0.42, '#7ab4d6');
    g.addColorStop(0.66, '#d9e8dc');
    g.addColorStop(1, '#b7cdd1');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Soft layered painted clouds
  for (let i = 0; i < 48; i++) {
    const cx = Math.random() * 512;
    const cy = 54 + Math.random() * 88;
    const rx = 18 + Math.random() * 52;
    const ry = 5 + Math.random() * 14;
    ctx.fillStyle =
      cfg.id === 'desert'
        ? `rgba(255, 210, 165, ${0.14 + Math.random() * 0.2})`
        : `rgba(255, 255, 252, ${0.18 + Math.random() * 0.28})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sun disk glow
  const sx = 350;
  const sy = cfg.id === 'desert' ? 128 : 88;
  const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 52);
  sg.addColorStop(0, 'rgba(255,250,224,0.95)');
  sg.addColorStop(0.3, cfg.id === 'desert' ? 'rgba(255,176,102,0.52)' : 'rgba(255,235,190,0.45)');
  sg.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sx, sy, 52, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(760, 28, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  return mesh;
}

function makeDistantHorizon(group: THREE.Group, cfg: MapConfig): void {
  const ringR = cfg.worldRadius + 135;
  if (cfg.id === 'alpine') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x748899, roughness: 0.72, metalness: 0.28 });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xa9c5d9, transparent: true, opacity: 0.35 });
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const h = 34 + (i % 5) * 18 + Math.random() * 24;
      const w = 16 + Math.random() * 20;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
      b.position.set(Math.cos(a) * ringR, h * 0.5 - 8, Math.sin(a) * ringR);
      b.rotation.y = a;
      group.add(b);
      if (i % 2 === 0) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, h * 0.14, w * 0.6), glassMat);
        cap.position.set(Math.cos(a) * ringR, h - 4, Math.sin(a) * ringR);
        group.add(cap);
      }
    }
  } else {
    const mat = new THREE.MeshStandardMaterial({
      color: cfg.id === 'desert' ? 0x8f5342 : 0x5c756c,
      roughness: 0.96,
      flatShading: true,
    });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const h = 38 + Math.random() * 48;
      const r = 46 + Math.random() * 34;
      const peak =
        cfg.id === 'desert'
          ? new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r, h, 7), mat)
          : new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat);
      peak.position.set(Math.cos(a) * (ringR + 28), h * 0.4 - 12, Math.sin(a) * (ringR + 28));
      peak.rotation.y = Math.random() * Math.PI;
      group.add(peak);
    }
  }
}

// --------------- Terrain-conforming continuous ribbon road ---------------
function buildRibbonRoad(
  pts: Array<[number, number]>,
  width: number,
  mat: THREE.Material,
  curbMat: THREE.Material,
  cfg: MapConfig,
  skipRiver: boolean,
): THREE.Group {
  const grp = new THREE.Group();
  if (pts.length < 2) return grp;

  // Subdivide into smooth ~3.2m steps
  const sampled: THREE.Vector3[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.ceil(len / 3.2));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const x = THREE.MathUtils.lerp(ax, bx, t);
      const z = THREE.MathUtils.lerp(az, bz, t);
      sampled.push(new THREE.Vector3(x, rawTerrainHeightAt(x, z, cfg), z));
    }
  }
  const [lx, lz] = pts[pts.length - 1];
  sampled.push(new THREE.Vector3(lx, rawTerrainHeightAt(lx, lz, cfg), lz));

  // Break into contiguous runs skipping the wet river channel if bridge crosses it
  const runs: THREE.Vector3[][] = [];
  let current: THREE.Vector3[] = [];
  for (const p of sampled) {
    const inRiverGap =
      skipRiver && cfg.riverEnabled && Math.abs(p.z - riverCenterZ(p.x, cfg)) < cfg.riverWidth + 8.0;
    if (inRiverGap) {
      if (current.length >= 2) runs.push(current);
      current = [];
    } else {
      current.push(p);
    }
  }
  if (current.length >= 2) runs.push(current);

  const halfW = width * 0.5;
  for (const run of runs) {
    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const cPos: number[] = [];
    const cIdx: number[] = [];
    let distAcc = 0;

    for (let i = 0; i < run.length; i++) {
      const prev = run[Math.max(0, i - 1)];
      const next = run[Math.min(run.length - 1, i + 1)];
      const tx = next.x - prev.x;
      const tz = next.z - prev.z;
      const tLen = Math.hypot(tx, tz) || 1;
      const nx = -tz / tLen;
      const nz = tx / tLen;
      if (i > 0) distAcc += Math.hypot(run[i].x - run[i - 1].x, run[i].z - run[i - 1].z);

      const p = run[i];
      const ry = p.y + 0.14;
      pos.push(p.x - nx * halfW, ry, p.z - nz * halfW);
      pos.push(p.x + nx * halfW, ry, p.z + nz * halfW);
      uvs.push(0, distAcc / 16);
      uvs.push(1, distAcc / 16);

      // Left and right concrete curb shoulders
      cPos.push(p.x - nx * (halfW + 0.65), ry + 0.08, p.z - nz * (halfW + 0.65));
      cPos.push(p.x - nx * (halfW - 0.05), ry + 0.08, p.z - nz * (halfW - 0.05));
      cPos.push(p.x + nx * (halfW - 0.05), ry + 0.08, p.z + nz * (halfW - 0.05));
      cPos.push(p.x + nx * (halfW + 0.65), ry + 0.08, p.z + nz * (halfW + 0.65));

      if (i < run.length - 1) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        const cb = i * 4;
        cIdx.push(cb, cb + 1, cb + 4, cb + 1, cb + 5, cb + 4);
        cIdx.push(cb + 2, cb + 3, cb + 6, cb + 3, cb + 7, cb + 6);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    grp.add(m);

    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    cGeo.setIndex(cIdx);
    cGeo.computeVertexNormals();
    const cm = new THREE.Mesh(cGeo, curbMat);
    cm.receiveShadow = true;
    grp.add(cm);

    // Urban Vice City upgrades: wide concrete sidewalks + crisp dashed center lane divider
    if (cfg.id === 'vice_city' && width >= 9.5) {
      const swPos: number[] = [];
      const swIdx: number[] = [];
      const swOuter = halfW + 2.85;
      const swInner = halfW + 0.55;
      for (let i = 0; i < run.length; i++) {
        const prev = run[Math.max(0, i - 1)];
        const next = run[Math.min(run.length - 1, i + 1)];
        const tx = next.x - prev.x;
        const tz = next.z - prev.z;
        const tLen = Math.hypot(tx, tz) || 1;
        const nx = -tz / tLen;
        const nz = tx / tLen;
        const p = run[i];
        const sy = p.y + 0.24;
        swPos.push(p.x - nx * swOuter, sy, p.z - nz * swOuter);
        swPos.push(p.x - nx * swInner, sy, p.z - nz * swInner);
        swPos.push(p.x + nx * swInner, sy, p.z + nz * swInner);
        swPos.push(p.x + nx * swOuter, sy, p.z + nz * swOuter);
        if (i < run.length - 1) {
          const sb = i * 4;
          swIdx.push(sb, sb + 1, sb + 4, sb + 1, sb + 5, sb + 4);
          swIdx.push(sb + 2, sb + 3, sb + 6, sb + 3, sb + 7, sb + 6);
        }
      }
      const swGeo = new THREE.BufferGeometry();
      swGeo.setAttribute('position', new THREE.Float32BufferAttribute(swPos, 3));
      swGeo.setIndex(swIdx);
      swGeo.computeVertexNormals();
      const swMesh = new THREE.Mesh(
        swGeo,
        new THREE.MeshStandardMaterial({ color: 0xb7bcc0, roughness: 0.9 }),
      );
      swMesh.receiveShadow = true;
      grp.add(swMesh);

      // Dashed white/yellow center lane stripe
      const dashMat = new THREE.MeshBasicMaterial({ color: 0xf4dc84 });
      const dashGeo = new THREE.PlaneGeometry(0.24, 3.0);
      dashGeo.rotateX(-Math.PI / 2);
      let acc = 0;
      for (let i = 1; i < run.length; i++) {
        const a = run[i - 1];
        const b = run[i];
        const segLen = Math.hypot(b.x - a.x, b.z - a.z);
        acc += segLen;
        if (acc >= 6.4) {
          acc = 0;
          const mx = (a.x + b.x) * 0.5;
          const mz = (a.z + b.z) * 0.5;
          const my = (a.y + b.y) * 0.5 + 0.175;
          const dash = new THREE.Mesh(dashGeo, dashMat);
          dash.position.set(mx, my, mz);
          dash.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
          grp.add(dash);
        }
      }
    }
  }
  return grp;
}

// --------------- Exact-Match Grand Arch Bridge Builder ---------------
function buildGrandBridge(
  br: BridgeDef,
  cfg: MapConfig,
  roadMat: THREE.Material,
  obstacles: ObstacleBox[],
): THREE.Group {
  const grp = new THREE.Group();
  const totalHalf = br.spanHalfLen + br.rampLen;
  const segs = 40;

  // 1. Curved deck built DIRECTLY from bridgeDeckYAt(br, z) so physics == mesh to 0.001m!
  const pos: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const skirtPos: number[] = [];
  const skirtIdx: number[] = [];
  const deckThick = 0.85;

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const z = br.zCenter - totalHalf + u * totalHalf * 2;
    const y = bridgeDeckYAt(br, z);
    pos.push(br.x - br.halfW, y, z);
    pos.push(br.x + br.halfW, y, z);
    uvs.push(0, u * 6.5);
    uvs.push(1, u * 6.5);

    // Underside structural girder fascia skirts (prevents floating paper look!)
    skirtPos.push(br.x - br.halfW, y, z);
    skirtPos.push(br.x - br.halfW, y - deckThick, z);
    skirtPos.push(br.x + br.halfW, y, z);
    skirtPos.push(br.x + br.halfW, y - deckThick, z);

    if (i < segs) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      const sb = i * 4;
      skirtIdx.push(sb, sb + 1, sb + 4, sb + 1, sb + 5, sb + 4);
      skirtIdx.push(sb + 2, sb + 6, sb + 3, sb + 3, sb + 6, sb + 7);
    }
  }

  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  deckGeo.setIndex(idx);
  deckGeo.computeVertexNormals();
  const deckMesh = new THREE.Mesh(deckGeo, roadMat);
  deckMesh.receiveShadow = true;
  deckMesh.castShadow = true;
  grp.add(deckMesh);

  const isDesert = cfg.id === 'desert';
  const isAlpine = cfg.id === 'alpine';
  const isHatirjheel = cfg.id === 'hatirjheel';
  const isLalonShah = cfg.id === 'rooppur' && br.x > 20;
  const steelMat = new THREE.MeshStandardMaterial({
    color: isHatirjheel ? 0xf2f4f5 : isDesert ? 0x627380 : isAlpine || isLalonShah ? 0xc2c8cc : 0x9c382c,
    roughness: isHatirjheel ? 0.36 : isDesert ? 0.32 : 0.48,
    metalness: isHatirjheel ? 0.42 : isDesert ? 0.72 : isAlpine || isLalonShah ? 0.28 : 0.62,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: isDesert ? 0x856654 : isHatirjheel ? 0xbec3c4 : 0x9e9c95,
    roughness: 0.88,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: isDesert ? 0x54e8ff : isHatirjheel ? 0xffdf88 : 0xffd58a,
  });

  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
  skirtGeo.setIndex(skirtIdx);
  skirtGeo.computeVertexNormals();
  const skirtMesh = new THREE.Mesh(skirtGeo, concreteMat);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  grp.add(skirtMesh);

  // 2. Massive concrete river piers and stone abutments seated deeply into riverbed
  [-br.spanHalfLen * 0.96, -br.spanHalfLen * 0.42, br.spanHalfLen * 0.42, br.spanHalfLen * 0.96].forEach((dz) => {
    const pz = br.zCenter + dz;
    const pyTop = bridgeDeckYAt(br, pz) - 0.3;
    const pyBot = cfg.waterY - 5.2;
    const ph = pyTop - pyBot;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(br.halfW * 2.08, ph, 2.8), concreteMat);
    pier.position.set(br.x, pyBot + ph * 0.5, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    grp.add(pier);
  });

  // 3. Side walkways, safety railings & guardrail collision boxes
  [-1, 1].forEach((side) => {
    const rx = br.x + side * (br.halfW - 0.25);
    for (let i = 0; i < segs; i += 2) {
      const z0 = br.zCenter - totalHalf + (i / segs) * totalHalf * 2;
      const z1 = br.zCenter - totalHalf + ((i + 2) / segs) * totalHalf * 2;
      const y0 = bridgeDeckYAt(br, z0);
      const y1 = bridgeDeckYAt(br, z1);
      const midZ = (z0 + z1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const segLen = Math.hypot(z1 - z0, y1 - y0);
      const slope = Math.atan2(y1 - y0, z1 - z0);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.25, 0.28), steelMat);
      post.position.set(rx, y0 + 0.62, z0);
      post.castShadow = true;
      grp.add(post);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, segLen + 0.08), isDesert ? glowMat : steelMat);
      rail.position.set(rx, midY + 1.15, midZ);
      rail.rotation.x = -slope;
      grp.add(rail);

      const lowRail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, segLen + 0.08), concreteMat);
      lowRail.position.set(rx, midY + 0.42, midZ);
      lowRail.rotation.x = -slope;
      grp.add(lowRail);
    }

    // Add light poles along deck span
    for (let zOff = -br.spanHalfLen * 0.8; zOff <= br.spanHalfLen * 0.8; zOff += 14) {
      const lz = br.zCenter + zOff;
      const ly = bridgeDeckYAt(br, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 6), steelMat);
      pole.position.set(rx, ly + 2.6, lz);
      grp.add(pole);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), glowMat);
      lamp.position.set(rx - side * 0.45, ly + 5.15, lz);
      grp.add(lamp);
    }

    // Guardrail collision box (elevated minY over water span so players can swim/walk freely underneath!)
    obstacles.push({
      minX: rx - 0.35,
      maxX: rx + 0.35,
      minZ: br.zCenter - totalHalf + 3,
      maxZ: br.zCenter + totalHalf - 3,
      topY: br.baseY + br.archRise + 1.5,
      minY: br.baseY + 1.2,
    });
  });

  // 4. Overhead grand parabolic arches + vertical hangers + X-truss cross-bracing
  const archSpan = br.spanHalfLen * 1.92;
  const archHeight = isAlpine ? 8.2 : isDesert ? 13.5 : 12.2;
  [-1, 1].forEach((side) => {
    const ax = br.x + side * (br.halfW - 0.2);
    const curvePts: THREE.Vector3[] = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const z = br.zCenter - archSpan * 0.5 + u * archSpan;
      const base = bridgeDeckYAt(br, z);
      const archY = base + Math.sin(u * Math.PI) * archHeight;
      curvePts.push(new THREE.Vector3(ax, archY, z));
      if (i > 0 && i < steps && i % 2 === 0) {
        const hLen = archY - base;
        const hanger = new THREE.Mesh(
          new THREE.CylinderGeometry(isDesert ? 0.14 : 0.11, isDesert ? 0.14 : 0.11, hLen, 6),
          isDesert ? glowMat : steelMat,
        );
        hanger.position.set(ax, base + hLen * 0.5, z);
        hanger.castShadow = true;
        grp.add(hanger);
      }
    }
    const archCurve = new THREE.CatmullRomCurve3(curvePts);
    const tubeGeo = new THREE.TubeGeometry(archCurve, 28, isAlpine ? 0.42 : 0.56, 8, false);
    const archMesh = new THREE.Mesh(tubeGeo, steelMat);
    archMesh.castShadow = true;
    grp.add(archMesh);
  });

  // Overhead cross-beams connecting the twin arches (high clearance > 9m!)
  for (let i = 3; i <= 15; i += 3) {
    const u = i / 18;
    const z = br.zCenter - archSpan * 0.5 + u * archSpan;
    const base = bridgeDeckYAt(br, z);
    const archY = base + Math.sin(u * Math.PI) * archHeight;
    if (archY - base < 6.8) continue;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(br.halfW * 2.0, 0.45, 0.45), isDesert ? glowMat : steelMat);
    beam.position.set(br.x, archY, z);
    beam.castShadow = true;
    grp.add(beam);
  }

  return grp;
}

// --------------- Metro City Elevated Flyover Overpass ---------------
function buildFlyover(
  fo: FlyoverDef,
  roadMat: THREE.Material,
  obstacles: ObstacleBox[],
): THREE.Group {
  const grp = new THREE.Group();
  const totalHalf = fo.flatHalfLen + fo.rampLen;
  const segs = 64;
  const pos: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const skirtPos: number[] = [];
  const skirtIdx: number[] = [];
  const thick = 0.95;

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = -totalHalf + u * totalHalf * 2;
    const y = flyoverDeckYAt(fo, x);
    pos.push(x, y, fo.zCenter - fo.halfW);
    pos.push(x, y, fo.zCenter + fo.halfW);
    uvs.push(0, u * 16);
    uvs.push(1, u * 16);

    skirtPos.push(x, y, fo.zCenter - fo.halfW);
    skirtPos.push(x, y - thick, fo.zCenter - fo.halfW);
    skirtPos.push(x, y, fo.zCenter + fo.halfW);
    skirtPos.push(x, y - thick, fo.zCenter + fo.halfW);

    if (i < segs) {
      const b = i * 2;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      const sb = i * 4;
      skirtIdx.push(sb, sb + 4, sb + 1, sb + 1, sb + 4, sb + 5);
      skirtIdx.push(sb + 2, sb + 3, sb + 6, sb + 3, sb + 7, sb + 6);
    }
  }

  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  deckGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  deckGeo.setIndex(idx);
  deckGeo.computeVertexNormals();
  const deckMesh = new THREE.Mesh(deckGeo, roadMat);
  deckMesh.receiveShadow = true;
  deckMesh.castShadow = true;
  grp.add(deckMesh);

  const concMat = new THREE.MeshStandardMaterial({ color: 0xa4aab0, roughness: 0.88 });
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0xd0d4d6, roughness: 0.82 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe4ad });

  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
  sGeo.setIndex(skirtIdx);
  sGeo.computeVertexNormals();
  const sMesh = new THREE.Mesh(sGeo, concMat);
  sMesh.castShadow = true;
  sMesh.receiveShadow = true;
  grp.add(sMesh);

  // Soffit underside cover so looking up from underneath looks like solid concrete
  const under = new THREE.Mesh(
    new THREE.BoxGeometry(fo.flatHalfLen * 2, 0.35, fo.halfW * 2),
    concMat,
  );
  under.position.set(0, fo.deckY - thick, fo.zCenter);
  grp.add(under);

  // Jersey barriers + overhead streetlamps
  [-1, 1].forEach((side) => {
    const bz = fo.zCenter + side * (fo.halfW - 0.25);
    for (let i = 0; i < segs; i += 2) {
      const x0 = -totalHalf + (i / segs) * totalHalf * 2;
      const x1 = -totalHalf + ((i + 2) / segs) * totalHalf * 2;
      const y0 = flyoverDeckYAt(fo, x0);
      const y1 = flyoverDeckYAt(fo, x1);
      const segLen = Math.hypot(x1 - x0, y1 - y0);
      const slope = Math.atan2(y1 - y0, x1 - x0);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.08, 0.92, 0.34), barrierMat);
      wall.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.46, bz);
      wall.rotation.z = slope;
      wall.castShadow = true;
      grp.add(wall);
    }

    for (let x = -fo.flatHalfLen; x <= fo.flatHalfLen; x += 28) {
      const ly = flyoverDeckYAt(fo, x);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 6), concMat);
      pole.position.set(x, ly + 2.3, bz);
      grp.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), lampMat);
      bulb.position.set(x, ly + 4.55, bz - side * 0.5);
      grp.add(bulb);
    }
  });

  // Sturdy cylindrical support piers (offset away from x = 0 N-S highway!)
  const pierXs = [-102, -74, -46, -18, 18, 46, 74, 102];
  for (const px of pierXs) {
    const pyBot = fo.baseY - 1.5;
    const h = fo.deckY - thick - pyBot;
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, h, 14), concMat);
    pier.position.set(px, pyBot + h * 0.5, fo.zCenter);
    pier.castShadow = true;
    pier.receiveShadow = true;
    grp.add(pier);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, fo.halfW * 1.9), concMat);
    cap.position.set(px, fo.deckY - thick - 0.35, fo.zCenter);
    cap.castShadow = true;
    grp.add(cap);

    // Pier collision box ONLY (underneath deck remains completely drivable!)
    obstacles.push({
      minX: px - 1.25,
      maxX: px + 1.25,
      minZ: fo.zCenter - 1.25,
      maxZ: fo.zCenter + 1.25,
      topY: fo.deckY - thick,
      minY: fo.baseY - 1,
    });
  }

  return grp;
}

// --------------- Organic Multi-Branch Trees & Palms ---------------
function createOrganicTree(
  cfg: MapConfig,
  scale: number,
  seed: number,
  woodMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const isPalm = cfg.id === 'desert' || ((cfg.id === 'delta' || cfg.id === 'vice_city') && seed % 3 === 0);

  if (isPalm) {
    const segs = 5;
    const segH = 1.65 * scale;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    const leanX = Math.sin(seed * 3.1) * 0.24;
    const leanZ = Math.cos(seed * 2.7) * 0.24;
    for (let i = 0; i < segs; i++) {
      const rTop = (0.28 - i * 0.03) * scale;
      const rBot = (0.35 - i * 0.03) * scale;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.12, 7), woodMat);
      seg.position.set(cx, cy + segH * 0.5, cz);
      seg.rotation.set(leanZ * 0.45, 0, -leanX * 0.45);
      seg.castShadow = true;
      g.add(seg);
      cx += leanX * segH * 0.45;
      cz += leanZ * segH * 0.45;
      cy += segH * 0.96;
    }
    const frondMat = new THREE.MeshStandardMaterial({
      color: cfg.id === 'desert' ? 0x4b7850 : 0x3b6e32,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    for (let f = 0; f < 7; f++) {
      const a = (f / 7) * Math.PI * 2 + seed;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45 * scale, 0.08 * scale, 3.2 * scale), frondMat);
      const pivot = new THREE.Group();
      pivot.position.set(cx, cy, cz);
      pivot.rotation.y = a;
      blade.position.set(0, 0.22 * scale, 1.5 * scale);
      blade.rotation.x = 0.42 + (f % 2) * 0.16;
      blade.castShadow = true;
      pivot.add(blade);
      g.add(pivot);
    }
    return g;
  }

  // Broadleaf Mango / Banyan / Park tree with secondary branches & irregular foliage clusters
  const h = 4.2 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.46 * scale, h, 7), woodMat);
  trunk.position.y = h * 0.5;
  trunk.rotation.z = Math.sin(seed * 1.9) * 0.08;
  trunk.castShadow = true;
  g.add(trunk);

  const leafColors =
    cfg.id === 'alpine'
      ? [0x3d6e3a, 0x4a7f42, 0x325b31]
      : [0x2e6128, 0x3d7330, 0x4a8234, 0x265222];

  const branchOffsets: Array<[number, number, number]> = [
    [0.95, 3.7, 0.4],
    [-0.9, 3.9, -0.5],
    [0.2, 4.3, -0.95],
    [-0.35, 3.6, 0.9],
  ];
  branchOffsets.forEach(([bx, by, bz], idx) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.17 * scale, 2.2 * scale, 5), woodMat);
    br.position.set(bx * 0.45 * scale, (by - 0.35) * scale, bz * 0.45 * scale);
    br.rotation.set(bz * 0.55, 0, -bx * 0.55);
    br.castShadow = true;
    g.add(br);

    const leafMat = new THREE.MeshStandardMaterial({
      color: leafColors[(idx + Math.floor(seed)) % leafColors.length],
      roughness: 0.9,
      flatShading: true,
    });
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry((1.55 + (idx % 2) * 0.42) * scale, 1), leafMat);
    puff.scale.set(1.25, 0.78, 1.15);
    puff.position.set(bx * 1.05 * scale, (by + 0.55) * scale, bz * 1.05 * scale);
    puff.rotation.set(seed + idx, seed * 2, 0);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  });

  // Crown cap cluster
  const capMat = new THREE.MeshStandardMaterial({ color: leafColors[0], roughness: 0.92, flatShading: true });
  const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(1.95 * scale, 1), capMat);
  cap.scale.set(1.22, 0.72, 1.18);
  cap.position.set(0, 5.1 * scale, 0);
  cap.castShadow = true;
  cap.receiveShadow = true;
  g.add(cap);

  return g;
}

// --------------- Enterable Detailed Buildings per Biome ---------------
function addEnterableVillageHouse(
  group: THREE.Group,
  obstacles: ObstacleBox[],
  interiors: BuildingInterior[],
  lootPts: Array<{ x: number; y: number; z: number; label: string }>,
  x: number,
  z: number,
  rotY: number,
  w: number,
  d: number,
  h: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  woodMat: THREE.Material,
  cfg: MapConfig,
  label: string,
): void {
  const floorY = rawTerrainHeightAt(x, z, cfg) + 0.45;
  const bGrp = new THREE.Group();
  bGrp.position.set(x, floorY, z);
  bGrp.rotation.y = rotY;

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x8d867a, roughness: 0.92 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 1.1, d + 2.8), plinthMat);
  plinth.position.set(0, -0.55, 0.9);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  bGrp.add(plinth);

  // Front entrance stairs on verandah side (+Z)
  for (let s = 0; s < 2; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.55), plinthMat);
    step.position.set(0, -0.11 - s * 0.22, d * 0.5 + 2.45 + s * 0.45);
    step.receiveShadow = true;
    bGrp.add(step);
  }

  // Hollow enterable walls (open front doorway centered on +Z)
  const t = 0.34;
  const doorW = 2.1;
  const sideW = (w - doorW) * 0.5;
  const addWall = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wallMat);
    m.position.set(lx, ly, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    bGrp.add(m);
  };
  addWall(0, h * 0.5, -d * 0.5, w, h, t); // back
  addWall(-w * 0.5, h * 0.5, 0, t, h, d); // left
  addWall(w * 0.5, h * 0.5, 0, t, h, d); // right
  addWall(-w * 0.5 + sideW * 0.5, h * 0.5, d * 0.5, sideW, h, t); // front L
  addWall(w * 0.5 - sideW * 0.5, h * 0.5, d * 0.5, sideW, h, t); // front R
  addWall(0, h - 0.55, d * 0.5, doorW + 0.1, 1.1, t); // lintel

  // Recessed framed windows
  const winMat = new THREE.MeshStandardMaterial({ color: 0x263842, roughness: 0.25, metalness: 0.65 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x4d3a2c, roughness: 0.85 });
  [-1, 1].forEach((side) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 1.4), winMat);
    win.position.set(side * (w * 0.5 + 0.08), h * 0.56, 0);
    bGrp.add(win);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.28, 1.56), frameMat);
    frame.position.set(side * (w * 0.5 + 0.04), h * 0.56, 0);
    bGrp.add(frame);
  });

  // Verandah pillars supporting extended front eave
  [-w * 0.45, -1.5, 1.5, w * 0.45].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, h, 8), woodMat);
    post.position.set(px, h * 0.5, d * 0.5 + 1.9);
    post.castShadow = true;
    bGrp.add(post);
  });

  // Pitched corrugated tin roof with overhanging eaves (2 sloped planes!)
  const slopeAngle = 0.34;
  const roofHalf = (d * 0.5 + 1.9) / Math.cos(slopeAngle);
  const frontRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 0.2, roofHalf + 0.9), roofMat);
  frontRoof.position.set(0, h + 1.18, (d * 0.5 + 1.0) * 0.42);
  frontRoof.rotation.x = slopeAngle;
  frontRoof.castShadow = true;
  frontRoof.receiveShadow = true;
  bGrp.add(frontRoof);

  const backRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.8, 0.2, roofHalf * 0.88), roofMat);
  backRoof.position.set(0, h + 1.24, -d * 0.28);
  backRoof.rotation.x = -slopeAngle;
  backRoof.castShadow = true;
  backRoof.receiveShadow = true;
  bGrp.add(backRoof);

  // Simple interior furniture (wooden table + cot)
  const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 0.9), woodMat);
  tbl.position.set(-w * 0.25, 0.36, -d * 0.18);
  bGrp.add(tbl);
  const cot = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 0.95), frameMat);
  cot.position.set(w * 0.24, 0.24, -d * 0.22);
  bGrp.add(cot);

  group.add(bGrp);

  // Register simplified axis-aligned wall collision (world-aligned or rotated 0/PI/PI/2)
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const toWorld = (lx: number, lz: number): [number, number] => [
    x + lx * cos + lz * sin,
    z - lx * sin + lz * cos,
  ];
  const pushWallBox = (lx: number, lz: number, sx: number, sz: number) => {
    const [wx, wz] = toWorld(lx, lz);
    const rx = Math.abs(sx * cos) + Math.abs(sz * sin);
    const rz = Math.abs(sx * sin) + Math.abs(sz * cos);
    obstacles.push({
      minX: wx - rx * 0.5,
      maxX: wx + rx * 0.5,
      minZ: wz - rz * 0.5,
      maxZ: wz + rz * 0.5,
      topY: floorY + h,
      minY: floorY - 0.5,
    });
  };
  pushWallBox(0, -d * 0.5, w, t);
  pushWallBox(-w * 0.5, 0, t, d);
  pushWallBox(w * 0.5, 0, t, d);
  pushWallBox(-w * 0.5 + sideW * 0.5, d * 0.5, sideW, t);
  pushWallBox(w * 0.5 - sideW * 0.5, d * 0.5, sideW, t);

  const rxAll = Math.abs(w * cos) + Math.abs(d * sin);
  const rzAll = Math.abs(w * sin) + Math.abs(d * cos);
  interiors.push({
    minX: x - rxAll * 0.5,
    maxX: x + rxAll * 0.5,
    minZ: z - rzAll * 0.5,
    maxZ: z + rzAll * 0.5,
    floorY,
    roofY: floorY + h + 1.8,
    centerX: x,
    centerZ: z,
  });

  const [lx1, lz1] = toWorld(0, -0.4);
  lootPts.push({ x: lx1, y: floorY, z: lz1, label });
}

function addUrbanTower(
  group: THREE.Group,
  obstacles: ObstacleBox[],
  interiors: BuildingInterior[],
  lootPts: Array<{ x: number; y: number; z: number; label: string }>,
  x: number,
  z: number,
  w: number,
  d: number,
  floors: number,
  facadeMat: THREE.Material,
  trimMat: THREE.Material,
  cfg: MapConfig,
  label: string,
): void {
  const floorY = rawTerrainHeightAt(x, z, cfg);
  const lobbyH = 4.4;
  const fH = 3.8;
  const upperFloors = Math.max(1, floors - 1);
  const upperH = upperFloors * fH;
  const totalH = lobbyH + upperH;

  const g = new THREE.Group();
  g.position.set(x, floorY, z);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2c353d, roughness: 0.45, metalness: 0.5 });
  const winGlassMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e8c,
    emissive: 0xffd58a,
    emissiveIntensity: 0.08,
    roughness: 0.14,
    metalness: 0.65,
  });
  const balconyRailMat = new THREE.MeshStandardMaterial({ color: 0x9ec5e6, transparent: true, opacity: 0.48, roughness: 0.15 });
  const doorGlassMat = new THREE.MeshStandardMaterial({ color: 0x6ba5c9, transparent: true, opacity: 0.62, roughness: 0.12 });

  // Enterable ground-floor lobby (open south +Z entrance with glass storefront flanks)
  const doorW = 3.6;
  const sideW = (w - doorW) * 0.5;
  const t = 0.45;
  const addW = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(lx, ly, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };
  addW(0, lobbyH * 0.5, -d * 0.5, w, lobbyH, t, trimMat);
  addW(-w * 0.5, lobbyH * 0.5, 0, t, lobbyH, d, trimMat);
  addW(w * 0.5, lobbyH * 0.5, 0, t, lobbyH, d, trimMat);
  addW(-w * 0.5 + sideW * 0.5, lobbyH * 0.5, d * 0.5, sideW, lobbyH, t, trimMat);
  addW(w * 0.5 - sideW * 0.5, lobbyH * 0.5, d * 0.5, sideW, lobbyH, t, trimMat);

  // Storefront glass showcase panels + metal doorway frame
  [-1, 1].forEach((s) => {
    const glassW = Math.max(1.8, sideW - 1.4);
    const sg = new THREE.Mesh(new THREE.BoxGeometry(glassW, 2.35, 0.12), winGlassMat);
    sg.name = 'nightWindow';
    sg.position.set(s * (doorW * 0.5 + sideW * 0.5), 1.9, d * 0.5 + 0.25);
    g.add(sg);
    const sf = new THREE.Mesh(new THREE.BoxGeometry(glassW + 0.2, 0.14, 0.26), frameMat);
    sf.position.set(s * (doorW * 0.5 + sideW * 0.5), 0.72, d * 0.5 + 0.26);
    g.add(sf);
    // Entrance jamb pillar
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.28, lobbyH, 0.58), frameMat);
    jamb.position.set(s * (doorW * 0.5 + 0.08), lobbyH * 0.5, d * 0.5 + 0.08);
    g.add(jamb);
    // Partially opened double glass entrance leaf
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.85, 0.08), doorGlassMat);
    leaf.position.set(s * (doorW * 0.5 - 0.15), 1.45, d * 0.5 + 0.45);
    leaf.rotation.y = s * -0.95;
    g.add(leaf);
  });
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.55, 0.36, 0.62), frameMat);
  doorHeader.position.set(0, 3.05, d * 0.5 + 0.1);
  g.add(doorHeader);

  // Storefront projecting awning canopy with underside light
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(w + 1.0, 0.28, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x2a5670, roughness: 0.55 }),
  );
  awning.position.set(0, lobbyH - 0.32, d * 0.5 + 1.02);
  awning.castShadow = true;
  g.add(awning);

  // Upper concrete/glass tower mass
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d), facadeMat);
  upper.position.set(0, lobbyH + upperH * 0.5, 0);
  upper.castShadow = true;
  upper.receiveShadow = true;
  g.add(upper);

  // Vertical corner pilasters for crisp architectural silhouette
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.62, totalH, 0.62), trimMat);
      pil.position.set(sx * (w * 0.5 + 0.04), totalH * 0.5, sz * (d * 0.5 + 0.04));
      g.add(pil);
    });
  });

  // Floor cornice ledges + 3D framed windows + projecting balconies on all 4 facades
  const colsX = Math.max(2, Math.floor((w - 2.6) / 3.8));
  const colsZ = Math.max(2, Math.floor((d - 2.6) / 3.8));
  const ledgeGeo = new THREE.BoxGeometry(w + 0.68, 0.26, d + 0.68);
  const winGeoF = new THREE.BoxGeometry(1.75, 1.85, 0.14);
  const frameGeoF = new THREE.BoxGeometry(2.0, 0.14, 0.32);
  const winGeoS = new THREE.BoxGeometry(0.14, 1.85, 1.75);
  const frameGeoS = new THREE.BoxGeometry(0.32, 0.14, 2.0);
  const balcSlabGeo = new THREE.BoxGeometry(2.35, 0.16, 1.05);
  const balcRailGeo = new THREE.BoxGeometry(2.3, 0.92, 0.08);

  for (let f = 0; f < upperFloors; f++) {
    const fy = lobbyH + f * fH;
    const ledge = new THREE.Mesh(ledgeGeo, trimMat);
    ledge.position.set(0, fy, 0);
    g.add(ledge);

    const wy = fy + fH * 0.52;
    // Front (+Z) & Back (-Z) windows (and balconies on front alternating columns)
    for (let c = 0; c < colsX; c++) {
      const wx = -w * 0.5 + 2.4 + (colsX === 1 ? (w - 4.8) * 0.5 : (c / (colsX - 1)) * (w - 4.8));
      [1, -1].forEach((side) => {
        const win = new THREE.Mesh(winGeoF, winGlassMat);
        win.name = 'nightWindow';
        win.position.set(wx, wy, side * (d * 0.5 + 0.06));
        g.add(win);
        const sill = new THREE.Mesh(frameGeoF, frameMat);
        sill.position.set(wx, wy - 0.98, side * (d * 0.5 + 0.12));
        g.add(sill);
        const head = new THREE.Mesh(frameGeoF, frameMat);
        head.position.set(wx, wy + 0.98, side * (d * 0.5 + 0.1));
        g.add(head);
      });
      if ((c + f) % 2 === 0 && d >= 12) {
        const bSlab = new THREE.Mesh(balcSlabGeo, trimMat);
        bSlab.position.set(wx, fy + 0.25, d * 0.5 + 0.54);
        bSlab.castShadow = true;
        const bRail = new THREE.Mesh(balcRailGeo, balconyRailMat);
        bRail.position.set(wx, fy + 0.78, d * 0.5 + 1.0);
        g.add(bSlab, bRail);
      }
    }
    // Left (-X) & Right (+X) windows
    for (let c = 0; c < colsZ; c++) {
      const wz = -d * 0.5 + 2.4 + (colsZ === 1 ? (d - 4.8) * 0.5 : (c / (colsZ - 1)) * (d - 4.8));
      [1, -1].forEach((side) => {
        const win = new THREE.Mesh(winGeoS, winGlassMat);
        win.name = 'nightWindow';
        win.position.set(side * (w * 0.5 + 0.06), wy, wz);
        g.add(win);
        const sill = new THREE.Mesh(frameGeoS, frameMat);
        sill.position.set(side * (w * 0.5 + 0.12), wy - 0.98, wz);
        g.add(sill);
      });
    }
  }

  // Hollow rooftop parapet + water tank + dual AC chillers + telecom antenna
  const parapetH = 0.85;
  addW(0, totalH + parapetH * 0.5, d * 0.5, w + 0.5, parapetH, 0.38, trimMat);
  addW(0, totalH + parapetH * 0.5, -d * 0.5, w + 0.5, parapetH, 0.38, trimMat);
  addW(-w * 0.5, totalH + parapetH * 0.5, 0, 0.38, parapetH, d + 0.5, trimMat);
  addW(w * 0.5, totalH + parapetH * 0.5, 0, 0.38, parapetH, d + 0.5, trimMat);

  const ac1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.25, 1.9), frameMat);
  ac1.position.set(w * 0.22, totalH + 0.65, -d * 0.16);
  const ac2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.95, 1.6), frameMat);
  ac2.position.set(w * 0.22 - 2.6, totalH + 0.5, -d * 0.16);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.65, 12), new THREE.MeshStandardMaterial({ color: 0x2b3e50, roughness: 0.45 }));
  tank.position.set(-w * 0.24, totalH + 1.35, -d * 0.18);
  const tankLegs = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.6), frameMat);
  tankLegs.position.set(-w * 0.24, totalH + 0.35, -d * 0.18);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.8, 6), frameMat);
  mast.position.set(-w * 0.35, totalH + 2.4, d * 0.22);
  g.add(ac1, ac2, tank, tankLegs, mast);

  // Lobby floor slab & reception counter
  const lFloor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), new THREE.MeshStandardMaterial({ color: 0xc2c6c9, roughness: 0.62 }));
  lFloor.position.set(0, 0.07, 0);
  lFloor.receiveShadow = true;
  g.add(lFloor);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.02, 0.85), trimMat);
  counter.position.set(0, 0.51, -d * 0.25);
  g.add(counter);

  group.add(g);

  obstacles.push({ minX: x - w * 0.5, maxX: x + w * 0.5, minZ: z - d * 0.5 - t * 0.5, maxZ: z - d * 0.5 + t * 0.5, topY: floorY + totalH });
  obstacles.push({ minX: x - w * 0.5 - t * 0.5, maxX: x - w * 0.5 + t * 0.5, minZ: z - d * 0.5, maxZ: z + d * 0.5, topY: floorY + totalH });
  obstacles.push({ minX: x + w * 0.5 - t * 0.5, maxX: x + w * 0.5 + t * 0.5, minZ: z - d * 0.5, maxZ: z + d * 0.5, topY: floorY + totalH });
  obstacles.push({ minX: x - w * 0.5, maxX: x - w * 0.5 + sideW, minZ: z + d * 0.5 - t * 0.5, maxZ: z + d * 0.5 + t * 0.5, topY: floorY + lobbyH });
  obstacles.push({ minX: x + w * 0.5 - sideW, maxX: x + w * 0.5, minZ: z + d * 0.5 - t * 0.5, maxZ: z + d * 0.5 + t * 0.5, topY: floorY + lobbyH });
  // Upper-story solid volume so helicopters/planes collide cleanly above the lobby AND can land on topY!
  obstacles.push({
    minX: x - w * 0.5,
    maxX: x + w * 0.5,
    minZ: z - d * 0.5,
    maxZ: z + d * 0.5,
    minY: floorY + lobbyH,
    topY: floorY + totalH,
  });

  interiors.push({ minX: x - w * 0.5, maxX: x + w * 0.5, minZ: z - d * 0.5, maxZ: z + d * 0.5, floorY, roofY: floorY + lobbyH, centerX: x, centerZ: z });
  lootPts.push({ x, y: floorY + 0.12, z: z + 0.8, label });
}

function addSciFiDomeBase(
  group: THREE.Group,
  obstacles: ObstacleBox[],
  interiors: BuildingInterior[],
  lootPts: Array<{ x: number; y: number; z: number; label: string }>,
  x: number,
  z: number,
  radius: number,
  panelMat: THREE.Material,
  glowMat: THREE.Material,
  cfg: MapConfig,
  label: string,
): void {
  const floorY = rawTerrainHeightAt(x, z, cfg);
  const g = new THREE.Group();
  g.position.set(x, floorY, z);

  const wallH = 3.8;
  const ringWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius + 0.5, wallH, 12, 1, true, 0.38, Math.PI * 2 - 0.76),
    panelMat,
  );
  ringWall.position.y = wallH * 0.5;
  ringWall.castShadow = true;
  ringWall.receiveShadow = true;
  g.add(ringWall);

  // Inner solid shell so wall looks thick inside
  const innerMat = panelMat.clone();
  if (innerMat instanceof THREE.MeshStandardMaterial) innerMat.side = THREE.BackSide;
  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 0.25, radius + 0.25, wallH, 12, 1, true, 0.38, Math.PI * 2 - 0.76),
    innerMat,
  );
  innerWall.position.y = wallH * 0.5;
  g.add(innerWall);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(radius + 0.35, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    panelMat,
  );
  dome.position.y = wallH - 0.1;
  dome.castShadow = true;
  g.add(dome);

  const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.3, 0.14, 8, 24), glowMat);
  ringGlow.rotation.x = Math.PI / 2;
  ringGlow.position.y = wallH;
  g.add(ringGlow);

  // Entrance frame aligned toward +Z
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.4, wallH, 1.4), panelMat);
  frameL.position.set(-1.9, wallH * 0.5, radius - 0.1);
  const frameR = frameL.clone();
  frameR.position.x = 1.9;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, 1.4), glowMat);
  lintel.position.set(0, wallH - 0.2, radius - 0.1);
  g.add(frameL, frameR, lintel);

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.3, radius + 0.5, 0.25, 12), new THREE.MeshStandardMaterial({ color: 0x3b444c, roughness: 0.5 }));
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  g.add(floor);

  group.add(g);

  // Leave +Z doorway clear while blocking side/back quadrants
  obstacles.push({ minX: x - radius, maxX: x + radius, minZ: z - radius, maxZ: z - radius * 0.45, topY: floorY + wallH + 2 });
  obstacles.push({ minX: x - radius, maxX: x - radius * 0.55, minZ: z - radius * 0.45, maxZ: z + radius * 0.7, topY: floorY + wallH + 2 });
  obstacles.push({ minX: x + radius * 0.55, maxX: x + radius, minZ: z - radius * 0.45, maxZ: z + radius * 0.7, topY: floorY + wallH + 2 });

  interiors.push({ minX: x - radius, maxX: x + radius, minZ: z - radius, maxZ: z + radius, floorY, roofY: floorY + wallH + radius, centerX: x, centerZ: z });
  lootPts.push({ x, y: floorY + 0.2, z, label });
}

export interface SteamPlume {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
}

const activeSteamPlumes: SteamPlume[] = [];

export function updateWorldAnimations(elapsed: number): void {
  for (const st of activeSteamPlumes) {
    const t = ((elapsed * st.speed + st.phase) % 1 + 1) % 1;
    st.mesh.position.set(
      st.baseX + Math.sin(elapsed * 0.45 + st.phase * 6) * (2.5 + t * 8.5),
      st.baseY + t * 28,
      st.baseZ + t * 7.5,
    );
    const sc = 0.75 + t * 2.25;
    st.mesh.scale.set(sc, sc * 0.75, sc);
    const m = st.mesh.material as THREE.MeshBasicMaterial;
    m.opacity = Math.sin(t * Math.PI) * 0.34;
  }
}

// --------------- Rooppur NPP Specialized Industrial Landmark Builders ---------------
function buildHyperbolicCoolingTower(
  group: THREE.Group,
  obstacles: ObstacleBox[],
  x: number,
  z: number,
  cfg: MapConfig,
  towerMat: THREE.Material,
  concMat: THREE.Material,
  beaconMat: THREE.Material,
): void {
  const groundY = rawTerrainHeightAt(x, z, cfg);
  const g = new THREE.Group();
  g.position.set(x, groundY, z);

  // Cold-water basin pool rim at ground level
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 13.0, 1.8, 28), concMat);
  basin.position.y = 0.9;
  basin.receiveShadow = true;
  basin.castShadow = true;
  g.add(basin);

  // Diagonal V-column support stilts ring supporting the hyperbolic shell
  const stilts = 14;
  for (let i = 0; i < stilts; i++) {
    const a = (i / stilts) * Math.PI * 2;
    const sx = Math.cos(a) * 10.6;
    const sz = Math.sin(a) * 10.6;
    const stL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.2, 0.65), concMat);
    stL.position.set(sx, 3.6, sz);
    stL.rotation.y = -a;
    stL.rotation.x = 0.28;
    stL.castShadow = true;
    g.add(stL);
    const stR = stL.clone();
    stR.rotation.x = -0.28;
    g.add(stR);
  }

  // True mathematical hyperbolic shell via LatheGeometry!
  const pts: THREE.Vector2[] = [];
  const baseH = 5.4;
  const totalH = 42.0;
  const waistY = 29.0;
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const py = baseH + u * (totalH - baseH);
    const dy = (py - waistY) / 14.5;
    const radius = 6.2 * Math.sqrt(1 + dy * dy * 0.85);
    pts.push(new THREE.Vector2(radius, py));
  }
  const shellGeo = new THREE.LatheGeometry(pts, 32);
  const shell = new THREE.Mesh(shellGeo, towerMat);
  shell.castShadow = true;
  shell.receiveShadow = true;
  g.add(shell);

  // Thick top stiffening ring + aviation warning beacons
  const topR = pts[pts.length - 1].x;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(topR, 0.45, 8, 32), concMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = totalH;
  g.add(rim);
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), beaconMat);
    lamp.position.set(Math.cos(a) * topR, totalH + 0.8, Math.sin(a) * topR);
    g.add(lamp);
  }

  // Rising white steam vapor puffs above the crown
  for (let s = 0; s < 5; s++) {
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xf4f8fa,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.8, 1), pMat);
    puff.position.set(x, groundY + totalH + 1.5, z);
    group.add(puff);
    activeSteamPlumes.push({
      mesh: puff,
      baseX: x,
      baseY: groundY + totalH + 0.8,
      baseZ: z,
      phase: s * 0.2 + Math.random() * 0.15,
      speed: 0.08 + Math.random() * 0.025,
    });
  }

  group.add(g);
  obstacles.push({
    minX: x - 11.8,
    maxX: x + 11.8,
    minZ: z - 11.8,
    maxZ: z + 11.8,
    topY: groundY + totalH,
  });
}

function buildReactorUnit(
  group: THREE.Group,
  obstacles: ObstacleBox[],
  interiors: BuildingInterior[],
  lootPts: Array<{ x: number; y: number; z: number; label: string }>,
  x: number,
  z: number,
  cfg: MapConfig,
  reactorMat: THREE.Material,
  domeMat: THREE.Material,
  concMat: THREE.Material,
  beaconMat: THREE.Material,
  label: string,
): void {
  const groundY = rawTerrainHeightAt(x, z, cfg);
  const g = new THREE.Group();
  g.position.set(x, groundY, z);

  // Heavy concrete seismic base plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(13.8, 14.2, 2.2, 24), concMat);
  base.position.y = 1.1;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  // Cylindrical VVER-1200 Double Containment Shell
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.2, 24.0, 28), reactorMat);
  cyl.position.y = 14.0;
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  g.add(cyl);

  // Hemispherical Containment Dome + Aviation Beacon + Lightning Spire
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(12.25, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    domeMat,
  );
  dome.position.y = 26.0;
  dome.castShadow = true;
  g.add(dome);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(12.3, 0.52, 8, 32), concMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 26.0;
  g.add(ring);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 6.2, 8), concMat);
  spire.position.y = 40.8;
  g.add(spire);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), beaconMat);
  beacon.position.y = 44.0;
  g.add(beacon);

  // Enterable Front Equipment Airlock Vestibule (+Z side facing courtyard)
  const vW = 8.4;
  const vD = 6.2;
  const vH = 4.6;
  const doorW = 3.2;
  const sideW = (vW - doorW) * 0.5;
  const vz = 14.2;
  const addW = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), concMat);
    m.position.set(lx, ly, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };
  addW(-vW * 0.5, vH * 0.5, vz, 0.45, vH, vD);
  addW(vW * 0.5, vH * 0.5, vz, 0.45, vH, vD);
  addW(-vW * 0.5 + sideW * 0.5, vH * 0.5, vz + vD * 0.5, sideW, vH, 0.45);
  addW(vW * 0.5 - sideW * 0.5, vH * 0.5, vz + vD * 0.5, sideW, vH, 0.45);
  addW(0, vH, vz, vW + 0.6, 0.55, vD + 0.6);

  // Side steam piping rack linking reactor to turbine hall
  [-4.2, 4.2].forEach((px) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 16, 10), new THREE.MeshStandardMaterial({ color: 0x8d9aa3, roughness: 0.4, metalness: 0.65 }));
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(px, 8.2, 16.5);
    pipe.castShadow = true;
    g.add(pipe);
  });

  group.add(g);

  // Main cylinder collision (leaves +Z vestibule open to walk inside for loot!)
  obstacles.push({ minX: x - 11.4, maxX: x + 11.4, minZ: z - 11.4, maxZ: z + 10.6, topY: groundY + 38 });
  interiors.push({ minX: x - vW * 0.5, maxX: x + vW * 0.5, minZ: z + vz - vD * 0.5, maxZ: z + vz + vD * 0.5, floorY: groundY, roofY: groundY + vH, centerX: x, centerZ: z + vz });
  lootPts.push({ x, y: groundY + 0.12, z: z + vz, label });
}

function buildTurbineHall(
  group: THREE.Group,
  obstacles: ObstacleBox[],
  interiors: BuildingInterior[],
  lootPts: Array<{ x: number; y: number; z: number; label: string }>,
  x: number,
  z: number,
  cfg: MapConfig,
  claddingMat: THREE.Material,
  roofMat: THREE.Material,
  label: string,
): void {
  const groundY = rawTerrainHeightAt(x, z, cfg);
  const w = 24;
  const d = 14;
  const h = 11.2;
  const doorW = 4.4;
  const sideW = (w - doorW) * 0.5;
  const t = 0.5;

  const g = new THREE.Group();
  g.position.set(x, groundY, z);

  const addW = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(lx, ly, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };
  addW(0, h * 0.5, -d * 0.5, w, h, t, claddingMat);
  addW(-w * 0.5, h * 0.5, 0, t, h, d, claddingMat);
  addW(w * 0.5, h * 0.5, 0, t, h, d, claddingMat);
  addW(-w * 0.5 + sideW * 0.5, h * 0.5, d * 0.5, sideW, h, t, claddingMat);
  addW(w * 0.5 - sideW * 0.5, h * 0.5, d * 0.5, sideW, h, t, claddingMat);
  addW(0, h - 3.0, d * 0.5, doorW, 6.0, t, claddingMat);
  addW(0, h, 0, w + 1.0, 0.7, d + 1.0, roofMat);

  // Roof vent monitors
  [-6, 0, 6].forEach((vx) => {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 3.8), roofMat);
    vent.position.set(vx, h + 1.0, 0);
    g.add(vent);
  });

  // Interior floor + turbine generator rotor drum prop
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), new THREE.MeshStandardMaterial({ color: 0x626b6e, roughness: 0.7 }));
  floor.position.y = 0.07;
  floor.receiveShadow = true;
  g.add(floor);
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.7, 11.5, 16),
    new THREE.MeshStandardMaterial({ color: 0x2c638c, roughness: 0.35, metalness: 0.65 }),
  );
  rotor.rotation.z = Math.PI / 2;
  rotor.position.set(0, 1.9, -2.5);
  rotor.castShadow = true;
  g.add(rotor);

  group.add(g);

  obstacles.push({ minX: x - w * 0.5, maxX: x + w * 0.5, minZ: z - d * 0.5 - t, maxZ: z - d * 0.5 + t, topY: groundY + h });
  obstacles.push({ minX: x - w * 0.5 - t, maxX: x - w * 0.5 + t, minZ: z - d * 0.5, maxZ: z + d * 0.5, topY: groundY + h });
  obstacles.push({ minX: x + w * 0.5 - t, maxX: x + w * 0.5 + t, minZ: z - d * 0.5, maxZ: z + d * 0.5, topY: groundY + h });
  obstacles.push({ minX: x - w * 0.5, maxX: x - w * 0.5 + sideW, minZ: z + d * 0.5 - t, maxZ: z + d * 0.5 + t, topY: groundY + h });
  obstacles.push({ minX: x + w * 0.5 - sideW, maxX: x + w * 0.5, minZ: z + d * 0.5 - t, maxZ: z + d * 0.5 + t, topY: groundY + h });

  interiors.push({ minX: x - w * 0.5, maxX: x + w * 0.5, minZ: z - d * 0.5, maxZ: z + d * 0.5, floorY: groundY, roofY: groundY + h, centerX: x, centerZ: z });
  lootPts.push({ x, y: groundY + 0.14, z: z + 2.2, label });
}

function buildTransmissionPylon(group: THREE.Group, x: number, y: number, z: number): THREE.Group {
  const mat = new THREE.MeshStandardMaterial({ color: 0x626b70, roughness: 0.48, metalness: 0.72 });
  const p = new THREE.Group();
  p.position.set(x, y, z);

  // Tapered 4-leg lattice steel tower
  [
    [-2.4, -2.4],
    [2.4, -2.4],
    [-2.4, 2.4],
    [2.4, 2.4],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 30, 5), mat);
    leg.position.set(lx * 0.6, 14.5, lz * 0.6);
    leg.rotation.set(-lz * 0.032, 0, lx * 0.032);
    leg.castShadow = true;
    p.add(leg);
  });

  // Cross-arms holding insulators
  [18, 25].forEach((hy, idx) => {
    const armW = idx === 0 ? 15 : 12;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(armW, 0.42, 0.55), mat);
    arm.position.y = hy;
    arm.castShadow = true;
    p.add(arm);
  });
  group.add(p);
  return p;
}

// --------------- Multi-Floor Enterable Hatirjheel House (Door + Bed + Almirah + Rooftop Stairs!) ---------------
function buildHatirjheelInteractiveHouse(
  group: THREE.Group,
  obstacles: ObstacleBox[],
  interiors: BuildingInterior[],
  lootPts: Array<{ x: number; y: number; z: number; label: string }>,
  doors: InteractiveDoor[],
  furniture: InteractiveFurniture[],
  x: number,
  z: number,
  wallMat: THREE.Material,
  trimMat: THREE.Material,
  woodMat: THREE.Material,
  cfg: MapConfig,
  label: string,
): void {
  const floorY = rawTerrainHeightAt(x, z, cfg);
  const w = 13.6;
  const d = 11.4;
  const f1H = 4.5;
  const f2H = 4.5; // Total rooftop = floorY + 9.0m -> stepping off roof kills player!
  const roofY = floorY + f1H + f2H;
  const t = 0.42;
  const doorW = 2.4;

  const g = new THREE.Group();
  g.position.set(x, floorY, z);

  const addWall = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, mat: THREE.Material, col = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(lx, ly, lz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    if (col) {
      obstacles.push({
        minX: x + lx - sx * 0.5,
        maxX: x + lx + sx * 0.5,
        minZ: z + lz - sz * 0.5,
        maxZ: z + lz + sz * 0.5,
        minY: floorY + ly - sy * 0.5,
        topY: floorY + ly + sy * 0.5,
      });
    }
  };

  // Floor slabs (ground, 2nd floor, rooftop)
  addWall(0, 0.08, 0, w, 0.16, d, trimMat, false);
  const f2Slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, d), trimMat);
  f2Slab.position.set(0, f1H, 0);
  f2Slab.castShadow = true;
  f2Slab.receiveShadow = true;
  g.add(f2Slab);
  activeWalkableDecks.push({ minX: x - w * 0.5, maxX: x + w * 0.5, minZ: z - d * 0.5, maxZ: z + d * 0.5, yStart: floorY + f1H + 0.18, yEnd: floorY + f1H + 0.18 });

  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.36, d + 0.6), trimMat);
  roofSlab.position.set(0, f1H + f2H, 0);
  roofSlab.castShadow = true;
  roofSlab.receiveShadow = true;
  g.add(roofSlab);
  activeWalkableDecks.push({ minX: x - w * 0.5 - 0.3, maxX: x + w * 0.5 + 0.3, minZ: z - d * 0.5 - 0.3, maxZ: z + d * 0.5 + 0.3, yStart: roofY + 0.18, yEnd: roofY + 0.18 });

  // Ground floor walls with south (+Z) doorway
  const sideW = (w - doorW) * 0.5;
  addWall(0, f1H * 0.5, -d * 0.5, w, f1H, t, wallMat);
  addWall(-w * 0.5, f1H * 0.5, 0, t, f1H, d, wallMat);
  addWall(w * 0.5, f1H * 0.5, 0, t, f1H, d, wallMat);
  addWall(-w * 0.5 + sideW * 0.5, f1H * 0.5, d * 0.5, sideW, f1H, t, wallMat);
  addWall(w * 0.5 - sideW * 0.5, f1H * 0.5, d * 0.5, sideW, f1H, t, wallMat);

  // Hinged Front Door (CLOSED at start — press E to swing open!)
  const doorHinge = new THREE.Group();
  doorHinge.position.set(-doorW * 0.5, 0.16, d * 0.5);
  const doorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(doorW - 0.08, 3.1, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x6b4125, roughness: 0.72 }),
  );
  doorLeaf.position.set(doorW * 0.5, 1.55, 0);
  doorLeaf.castShadow = true;
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xe3b857, roughness: 0.25, metalness: 0.85 }),
  );
  knob.position.set(doorW - 0.32, 1.48, 0.14);
  doorHinge.add(doorLeaf, knob);
  g.add(doorHinge);

  const doorObIdx = obstacles.length;
  obstacles.push({
    minX: x - doorW * 0.5,
    maxX: x + doorW * 0.5,
    minZ: z + d * 0.5 - 0.35,
    maxZ: z + d * 0.5 + 0.35,
    minY: floorY,
    topY: floorY + 3.4,
  });
  doors.push({
    id: nextInteractiveId++,
    x,
    y: floorY + 1.5,
    z: z + d * 0.5,
    hinge: doorHinge,
    open: false,
    angle: 0,
    openAngle: -Math.PI * 0.56,
    obstacleIndex: doorObIdx,
    label: 'দরজা',
  });

  // 2nd Floor Walls (open balcony/terrace entrance on East side so stairs flow smoothly inside!)
  const f2CenterY = f1H + f2H * 0.5;
  addWall(0, f2CenterY, -d * 0.5, w, f2H, t, wallMat);
  addWall(-w * 0.5, f2CenterY, 0, t, f2H, d, wallMat);
  addWall(0, f2CenterY, d * 0.5, w, f2H, t, wallMat);

  // Decorative windows on 2nd floor front
  const winMat = new THREE.MeshStandardMaterial({ color: 0x3b6378, roughness: 0.14, metalness: 0.82 });
  [-3.8, 3.8].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 0.12), winMat);
    win.position.set(wx, f1H + 2.4, d * 0.5 + 0.24);
    g.add(win);
  });

  // Rooftop partial parapet (low front edge so players can jump/fall off rooftop!)
  addWall(0, f1H + f2H + 0.48, -d * 0.5, w + 0.4, 0.72, 0.35, trimMat, false);
  addWall(-w * 0.5, f1H + f2H + 0.48, 0, 0.35, 0.72, d + 0.4, trimMat, false);
  // Roof water tank + dish antenna for authentic Dhaka skyline detail
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 2.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x1c2833, roughness: 0.55 }),
  );
  tank.position.set(-w * 0.3, f1H + f2H + 1.28, -d * 0.28);
  tank.castShadow = true;
  g.add(tank);

  // ---- Exterior Walkable Staircase Flight 1 (Ground -> 2nd Floor, along East wall) ----
  const stairX = x + w * 0.5 + 1.45;
  const stairW = 2.4;
  const s1MinZ = z - 4.2;
  const s1MaxZ = z + 4.8;
  const steps1 = 12;
  for (let i = 0; i < steps1; i++) {
    const u = (i + 0.5) / steps1;
    const step = new THREE.Mesh(new THREE.BoxGeometry(stairW, 0.32, (s1MaxZ - s1MinZ) / steps1 + 0.15), trimMat);
    step.position.set(w * 0.5 + 1.45, u * (f1H + 0.18), -4.2 + u * (s1MaxZ - s1MinZ));
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }
  activeWalkableDecks.push({
    minX: stairX - stairW * 0.55,
    maxX: stairX + stairW * 0.55,
    minZ: s1MinZ,
    maxZ: s1MaxZ,
    yStart: floorY + 0.15,
    yEnd: floorY + f1H + 0.2,
    slopeAxis: 'z',
  });
  // Landing platform at 2nd floor East side
  const land1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 3.4), trimMat);
  land1.position.set(w * 0.5 + 1.5, f1H, 4.9);
  g.add(land1);
  activeWalkableDecks.push({ minX: x + w * 0.5 - 0.3, maxX: x + w * 0.5 + 3.2, minZ: z + 3.1, maxZ: z + 6.6, yStart: floorY + f1H + 0.18, yEnd: floorY + f1H + 0.18 });

  // ---- Exterior Walkable Staircase Flight 2 (2nd Floor -> Rooftop, along East outer rail!) ----
  const stair2X = x + w * 0.5 + 4.0;
  const s2MinZ = z - 4.4;
  const s2MaxZ = z + 4.8;
  for (let i = 0; i < steps1; i++) {
    const u = (i + 0.5) / steps1;
    const step = new THREE.Mesh(new THREE.BoxGeometry(stairW, 0.32, (s2MaxZ - s2MinZ) / steps1 + 0.15), trimMat);
    step.position.set(w * 0.5 + 4.0, f1H + u * (f2H + 0.18), 4.8 - u * (s2MaxZ - s2MinZ));
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }
  activeWalkableDecks.push({
    minX: stair2X - stairW * 0.55,
    maxX: stair2X + stairW * 0.55,
    minZ: s2MinZ,
    maxZ: s2MaxZ,
    yStart: roofY + 0.2,
    yEnd: floorY + f1H + 0.2,
    slopeAxis: 'z',
  });
  // Rooftop bridge landing joining Flight 2 straight onto the open roof!
  const land2 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.34, 3.0), trimMat);
  land2.position.set(w * 0.5 + 2.6, f1H + f2H, -4.4);
  g.add(land2);
  activeWalkableDecks.push({ minX: x + w * 0.5 - 0.5, maxX: x + w * 0.5 + 5.5, minZ: z - 5.9, maxZ: z - 2.8, yStart: roofY + 0.18, yEnd: roofY + 0.18 });

  // ---- Interactive Interior Furniture (Ground Floor + 2nd Floor Beds & Almirahs!) ----
  const addFurniture = (flY: number, localX: number, localZ: number, kind: 'bed' | 'almirah') => {
    const baseY = flY;
    const relY = flY - floorY;
    if (kind === 'bed') {
      const bedGrp = new THREE.Group();
      bedGrp.position.set(localX, relY + 0.16, localZ);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 2.7), woodMat);
      frame.position.y = 0.21;
      frame.castShadow = true;
      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.28, 2.5),
        new THREE.MeshStandardMaterial({ color: 0xe8edf0, roughness: 0.9 }),
      );
      mattress.position.y = 0.55;
      const blanket = new THREE.Mesh(
        new THREE.BoxGeometry(1.94, 0.14, 1.45),
        new THREE.MeshStandardMaterial({ color: 0x3b6e8c, roughness: 0.88 }),
      );
      blanket.position.set(0, 0.72, 0.52);
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.18, 0.48),
        new THREE.MeshStandardMaterial({ color: 0xf4ece1, roughness: 0.92 }),
      );
      pillow.position.set(0, 0.76, -0.82);
      bedGrp.add(frame, mattress, blanket, pillow);
      g.add(bedGrp);
      furniture.push({
        id: nextInteractiveId++,
        kind: 'bed',
        x: x + localX,
        y: baseY + 0.8,
        z: z + localZ,
        opened: false,
        doorAngle: 0,
        label: 'বিছানা সার্চ করুন (লুট)',
      });
    } else {
      const almGrp = new THREE.Group();
      almGrp.position.set(localX, relY + 0.16, localZ);
      const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.62 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.55, 0.9), cabinetMat);
      body.position.y = 1.28;
      body.castShadow = true;
      const interior = new THREE.Mesh(
        new THREE.BoxGeometry(1.92, 2.25, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x2a1f16, roughness: 0.95 }),
      );
      interior.position.set(0, 1.28, 0.36);

      const leftHinge = new THREE.Group();
      leftHinge.position.set(-1.05, 0, 0.46);
      const lLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.38, 0.1), new THREE.MeshStandardMaterial({ color: 0x734a2b, roughness: 0.55 }));
      lLeaf.position.set(0.51, 1.28, 0);
      leftHinge.add(lLeaf);

      const rightHinge = new THREE.Group();
      rightHinge.position.set(1.05, 0, 0.46);
      const rLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.38, 0.1), new THREE.MeshStandardMaterial({ color: 0x734a2b, roughness: 0.55 }));
      rLeaf.position.set(-0.51, 1.28, 0);
      rightHinge.add(rLeaf);

      almGrp.add(body, interior, leftHinge, rightHinge);
      g.add(almGrp);
      furniture.push({
        id: nextInteractiveId++,
        kind: 'almirah',
        x: x + localX,
        y: baseY + 1.2,
        z: z + localZ,
        opened: false,
        leftDoor: leftHinge,
        rightDoor: rightHinge,
        doorAngle: 0,
        label: 'আলমারি খুলুন (লুট)',
      });
    }
  };

  addFurniture(floorY, -3.6, -2.5, 'bed');
  addFurniture(floorY, 3.6, -3.9, 'almirah');
  addFurniture(floorY + f1H, -3.6, -2.4, 'bed');
  addFurniture(floorY + f1H, 3.4, -3.8, 'almirah');

  group.add(g);

  interiors.push({
    minX: x - w * 0.5,
    maxX: x + w * 0.5,
    minZ: z - d * 0.5,
    maxZ: z + d * 0.5,
    floorY,
    roofY,
    centerX: x,
    centerZ: z,
  });
  lootPts.push({ x, y: floorY + 0.16, z: z - 0.8, label });
  lootPts.push({ x: x - 1.5, y: floorY + f1H + 0.18, z: z + 0.6, label: `${label} (২য় তলা)` });
  lootPts.push({ x, y: roofY + 0.18, z, label: `${label} (ছাদ)` });
}

// --------------- Main World Builder ---------------
export function buildIslandEnvironment(
  scene: THREE.Object3D,
  cfg: MapConfig,
  maxAnisotropy: number,
  obstacles: ObstacleBox[],
  interiors: BuildingInterior[],
): {
  waterMesh: THREE.Mesh;
  waterTexture: THREE.CanvasTexture;
  terrainMesh: THREE.Mesh;
  interiorLootPoints: Array<{ x: number; y: number; z: number; label: string }>;
  doors: InteractiveDoor[];
  furniture: InteractiveFurniture[];
  viceData?: ViceCityRuntimeData;
} {
  setActiveWorldMap(cfg);
  activeSteamPlumes.length = 0;
  activeWalkableDecks = [];
  nextInteractiveId = 1;
  const doors: InteractiveDoor[] = [];
  const furniture: InteractiveFurniture[] = [];
  let viceData: ViceCityRuntimeData | undefined;
  const envGroup = new THREE.Group();
  const interiorLootPoints: Array<{ x: number; y: number; z: number; label: string }> = [];

  // 1. Sky Dome + Distant Horizon Ring
  envGroup.add(makeSkyDome(cfg));
  makeDistantHorizon(envGroup, cfg);

  // 2. High-Resolution Sculpted Terrain with 512x512 PBR Map + BumpMap + Biome Vertex Color Blending
  const terrainPbr = createTerrainPbr(maxAnisotropy, cfg.id);
  const segs = 128;
  const terrainSize = cfg.worldRadius * 2.22;
  const geo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color(cfg.grassHex);
  const cUpland = new THREE.Color(cfg.uplandHex);
  const cRidge = new THREE.Color(cfg.ridgeHex);
  const cSand = new THREE.Color(cfg.sandHex);
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = rawTerrainHeightAt(x, z, cfg);
    posAttr.setY(i, y);

    if (y < cfg.waterY + 1.05) {
      tmp.copy(cSand);
    } else if (y < ROAD_BASE_Y + 2.4) {
      tmp.copy(cGrass).lerp(cUpland, THREE.MathUtils.clamp((y - ROAD_BASE_Y) / 3.2, 0, 1));
    } else {
      tmp.copy(cUpland).lerp(cRidge, THREE.MathUtils.clamp((y - (ROAD_BASE_Y + 2.4)) / 6.5, 0, 1));
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: terrainPbr.map,
      bumpMap: terrainPbr.bumpMap,
      bumpScale: 0.28,
      roughness: 0.94,
      metalness: 0.02,
    }),
  );
  terrainMesh.receiveShadow = true;
  envGroup.add(terrainMesh);

  // 3. Textured Flowing Water Plane (River + Surrounding Sea)
  const waterPbr = createWaterTextures(maxAnisotropy);
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400, 24, 24),
    new THREE.MeshStandardMaterial({
      color: cfg.waterHex,
      map: waterPbr.map,
      bumpMap: waterPbr.bumpMap,
      bumpScale: 0.22,
      roughness: 0.16,
      metalness: 0.52,
      transparent: true,
      opacity: 0.88,
    }),
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = cfg.waterY;
  waterMesh.receiveShadow = true;
  envGroup.add(waterMesh);

  // Shared road & building PBR materials
  const asphaltPbr = createAsphaltPbr(maxAnisotropy, 1);
  const roadMat = new THREE.MeshStandardMaterial({
    color: cfg.id === 'desert' ? 0xc2b2a4 : 0xd6d9da,
    map: asphaltPbr.map,
    bumpMap: asphaltPbr.bumpMap,
    bumpScale: 0.14,
    roughness: 0.86,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: cfg.id === 'desert' ? 0xa38c76 : 0xa6a9a6, roughness: 0.92 });
  const woodPbr = createWoodPbr(maxAnisotropy);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodPbr.map, bumpMap: woodPbr.bumpMap, bumpScale: 0.18, roughness: 0.9 });

  // 4. Grand Arch Bridge (single unified bridge per map, zero gaps, exact deck match!)
  for (const br of activeBridgeDefs) {
    envGroup.add(buildGrandBridge(br, cfg, roadMat, obstacles));
  }

  // 5. Biome-specific Living Architecture, Roads, Flyovers & Landmarks
  const keepClear: Array<[number, number, number]> = [];
  const registerClear = (cx: number, cz: number, r: number) => keepClear.push([cx, cz, r]);

  if (cfg.id === 'delta') {
    // ===== পদ্মা ভ্যালি (Realistic River Village & Bazaar) =====
    envGroup.add(buildRibbonRoad([[0, -172], [0, 175]], 10.2, roadMat, curbMat, cfg, true));
    const ewPts: Array<[number, number]> = [];
    for (let x = -170; x <= 170; x += 20) ewPts.push([x, 40 + Math.sin(x * 0.015) * 10]);
    envGroup.add(buildRibbonRoad(ewPts, 8.6, roadMat, curbMat, cfg, false));
    envGroup.add(buildRibbonRoad([[-150, -108], [150, -108]], 7.8, roadMat, curbMat, cfg, false));
    const sPts: Array<[number, number]> = [];
    for (let x = -140; x <= 140; x += 20) sPts.push([x, 115 + Math.cos(x * 0.014) * 8]);
    envGroup.add(buildRibbonRoad(sPts, 7.6, roadMat, curbMat, cfg, false));

    const wallCream = createPlasterWallPbr(maxAnisotropy, '#e0d6c0');
    const wallTerr = createPlasterWallPbr(maxAnisotropy, '#d9c2a8');
    const wallMint = createPlasterWallPbr(maxAnisotropy, '#c6d6c8');
    const roofRed = createCorrugatedRoofPbr(maxAnisotropy, '#9e3e2d');
    const roofBlue = createCorrugatedRoofPbr(maxAnisotropy, '#38627a');
    const roofZinc = createCorrugatedRoofPbr(maxAnisotropy, '#7c858a');
    const mCream = new THREE.MeshStandardMaterial({ map: wallCream.map, bumpMap: wallCream.bumpMap, bumpScale: 0.16, roughness: 0.88 });
    const mTerr = new THREE.MeshStandardMaterial({ map: wallTerr.map, bumpMap: wallTerr.bumpMap, bumpScale: 0.16, roughness: 0.88 });
    const mMint = new THREE.MeshStandardMaterial({ map: wallMint.map, bumpMap: wallMint.bumpMap, bumpScale: 0.16, roughness: 0.88 });
    const rRed = new THREE.MeshStandardMaterial({ map: roofRed.map, bumpMap: roofRed.bumpMap, bumpScale: 0.24, roughness: 0.62, metalness: 0.35 });
    const rBlue = new THREE.MeshStandardMaterial({ map: roofBlue.map, bumpMap: roofBlue.bumpMap, bumpScale: 0.24, roughness: 0.58, metalness: 0.38 });
    const rZinc = new THREE.MeshStandardMaterial({ map: roofZinc.map, bumpMap: roofZinc.bumpMap, bumpScale: 0.22, roughness: 0.54, metalness: 0.45 });

    const houses: Array<[number, number, number, number, number, THREE.Material, THREE.Material, string]> = [
      [-26, 20, 0, 10, 8, mCream, rRed, 'গ্রামের টিনের বাড়ি'],
      [26, 18, Math.PI, 10.5, 8.2, mTerr, rBlue, 'নদীপাড়ের ঘর'],
      [-32, 66, Math.PI * 0.5, 11, 8.5, mMint, rZinc, 'বাজারের বাড়ি'],
      [30, 68, -Math.PI * 0.5, 10, 8, mCream, rRed, 'পুবপাড়া বাড়ি'],
      [-82, 22, 0.2, 10, 8, mTerr, rRed, 'পশ্চিম পাড়া ঘর'],
      [82, 24, -0.2, 10.5, 8, mCream, rBlue, 'পূর্ব পাড়া ঘর'],
      [-28, -90, Math.PI, 10.5, 8, mMint, rZinc, 'উত্তর পাড়া বাড়ি'],
      [28, -90, 0, 10.5, 8, mCream, rRed, 'স্কুল বাড়ি'],
      [-84, -92, 0, 10, 8, mTerr, rBlue, 'খামারের ঘর'],
      [84, -92, Math.PI, 10, 8, mCream, rRed, 'বাগানের ঘর'],
      [-38, 136, 0, 10, 8, mTerr, rZinc, 'দক্ষিণ পাড়া ঘর'],
      [38, 136, Math.PI, 10.5, 8, mMint, rRed, 'দক্ষিণ কুটির'],
    ];
    houses.forEach(([hx, hz, rot, w, d, wm, rm, label]) => {
      addEnterableVillageHouse(envGroup, obstacles, interiors, interiorLootPoints, hx, hz, rot, w, d, 3.6, wm, rm, woodMat, cfg, label);
      registerClear(hx, hz, 12);
    });

    // Colorful rural Bazaar stalls + tea stall awnings near central crossroads
    const awningCols = [0xc94235, 0x2c6e91, 0xd49635, 0x3b7a4f];
    for (let i = 0; i < 6; i++) {
      const sx = -26 + i * 10.5;
      const sz = i < 3 ? 52 : 52;
      if (Math.abs(sx) < 9) continue;
      const sy = rawTerrainHeightAt(sx, sz, cfg);
      const stall = new THREE.Group();
      stall.position.set(sx, sy, sz);
      const table = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 2.0), woodMat);
      table.position.y = 0.45;
      table.castShadow = true;
      stall.add(table);
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.16, 2.8),
        new THREE.MeshStandardMaterial({ color: awningCols[i % awningCols.length], roughness: 0.85 }),
      );
      awning.position.set(0, 2.5, 0);
      awning.rotation.x = 0.18;
      awning.castShadow = true;
      stall.add(awning);
      [-2.1, 2.1].forEach((px) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), woodMat);
        p.position.set(px, 1.25, 0);
        stall.add(p);
      });
      envGroup.add(stall);
      registerClear(sx, sz, 5);
    }

    // Landmark Village Mosque / Clock Tower Dome
    const mx = 0;
    const mz = -148;
    const my = rawTerrainHeightAt(mx, mz, cfg);
    const mosque = new THREE.Group();
    mosque.position.set(mx, my, mz);
    const mBase = new THREE.Mesh(new THREE.BoxGeometry(16, 6.2, 13), mCream);
    mBase.position.y = 3.1;
    mBase.castShadow = true;
    mosque.add(mBase);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x3b7a5e, roughness: 0.42, metalness: 0.2 }));
    dome.position.y = 6.2;
    dome.castShadow = true;
    mosque.add(dome);
    const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 16, 10), mCream);
    minaret.position.set(8.6, 8, 5);
    minaret.castShadow = true;
    mosque.add(minaret);
    const minCap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 10), new THREE.MeshStandardMaterial({ color: 0x3b7a5e, roughness: 0.45 }));
    minCap.position.set(8.6, 17.2, 5);
    mosque.add(minCap);
    envGroup.add(mosque);
    obstacles.push({ minX: mx - 8, maxX: mx + 8, minZ: mz - 6.5, maxZ: mz + 6.5, topY: my + 12 });
    registerClear(mx, mz, 16);

    // Wooden River Ghat / Pier + Moored Country Boat (নৌকা)
    const gx = 48;
    const gzRiver = riverCenterZ(gx, cfg);
    const pierZ = gzRiver + cfg.riverWidth * 0.85;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 17), woodMat);
    pier.position.set(gx, cfg.waterY + 0.85, pierZ - 2);
    pier.castShadow = true;
    pier.receiveShadow = true;
    envGroup.add(pier);
    [-2.4, 2.4].forEach((px) => {
      for (let dz = -9; dz <= 5; dz += 4.5) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.4, 7), woodMat);
        post.position.set(gx + px, cfg.waterY - 0.5, pierZ + dz);
        envGroup.add(post);
      }
    });
    const boat = new THREE.Group();
    boat.position.set(gx - 5.5, cfg.waterY + 0.18, gzRiver + 4);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 7.6), new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: 0.9 }));
    hull.castShadow = true;
    boat.add(hull);
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 3.2, 8, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc29b56, roughness: 0.92 }));
    canopy.rotation.z = Math.PI / 2;
    canopy.rotation.y = Math.PI / 2;
    canopy.position.y = 0.4;
    boat.add(canopy);
    envGroup.add(boat);
  } else if (cfg.id === 'alpine') {
    // ===== মেট্রো সিটি (Modern Urban City & Drivable Flyovers) =====
    envGroup.add(buildRibbonRoad([[0, -175], [0, 178]], 11.4, roadMat, curbMat, cfg, true));
    envGroup.add(buildRibbonRoad([[-92, -145], [-92, 152]], 9.2, roadMat, curbMat, cfg, true));
    envGroup.add(buildRibbonRoad([[92, -145], [92, 152]], 9.2, roadMat, curbMat, cfg, true));
    envGroup.add(buildRibbonRoad([[-170, 26], [170, 26]], 11.0, roadMat, curbMat, cfg, false));
    envGroup.add(buildRibbonRoad([[-160, 102], [160, 102]], 9.6, roadMat, curbMat, cfg, false));
    envGroup.add(buildRibbonRoad([[-155, -108], [155, -108]], 9.2, roadMat, curbMat, cfg, false));

    // Elevated Concrete Flyover Overpass running E-W along z=26!
    for (const fo of activeFlyovers) {
      envGroup.add(buildFlyover(fo, roadMat, obstacles));
    }

    const fBlue = createUrbanFacadePbr(maxAnisotropy, '#c6d1d9');
    const fWarm = createUrbanFacadePbr(maxAnisotropy, '#d4cdc2');
    const fDark = createUrbanFacadePbr(maxAnisotropy, '#9ca8b3');
    const mBlue = new THREE.MeshStandardMaterial({ map: fBlue.map, bumpMap: fBlue.bumpMap, bumpScale: 0.2, roughness: 0.42, metalness: 0.28 });
    const mWarm = new THREE.MeshStandardMaterial({ map: fWarm.map, bumpMap: fWarm.bumpMap, bumpScale: 0.2, roughness: 0.56, metalness: 0.16 });
    const mDark = new THREE.MeshStandardMaterial({ map: fDark.map, bumpMap: fDark.bumpMap, bumpScale: 0.2, roughness: 0.36, metalness: 0.42 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xbac0c4, roughness: 0.78 });

    const towers: Array<[number, number, number, number, number, THREE.Material, string]> = [
      [-36, 66, 18, 15, 5, mBlue, 'মেট্রো প্লাজা'],
      [-64, 66, 15, 14, 4, mWarm, 'সিটি অফিস'],
      [36, 66, 18, 15, 6, mDark, 'স্কাই টাওয়ার'],
      [66, 66, 15, 14, 4, mBlue, 'ব্যাংক ভবন'],
      [-36, -80, 18, 14, 5, mWarm, 'নর্থ অ্যাপার্টমেন্ট'],
      [36, -80, 18, 14, 6, mBlue, 'নর্থ টাওয়ার'],
      [-126, 64, 16, 15, 4, mDark, 'ওয়েস্ট মল'],
      [126, 64, 16, 15, 5, mWarm, 'ইস্ট টাওয়ার'],
      [-36, 134, 17, 14, 4, mBlue, 'সাউথ মার্কেট'],
      [36, 134, 17, 14, 5, mDark, 'হোটেল মেট্রো'],
      [-126, -78, 16, 14, 4, mWarm, 'পশ্চিম ব্লক'],
      [126, -78, 16, 14, 4, mBlue, 'পূর্ব ব্লক'],
    ];
    towers.forEach(([tx, tz, w, d, fl, mat, label]) => {
      addUrbanTower(envGroup, obstacles, interiors, interiorLootPoints, tx, tz, w, d, fl, mat, trimMat, cfg, label);
      registerClear(tx, tz, 18);
    });

    // Urban Park with fountain & benches south-west of intersection
    const fx = 0;
    const fz = 102;
    const fy = rawTerrainHeightAt(fx, fz, cfg);
    const fountain = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.9, 16), trimMat);
    fountain.position.set(fx + 22, fy + 0.45, fz - 18);
    envGroup.add(fountain);
    const fWater = new THREE.Mesh(new THREE.CircleGeometry(3.6, 16), new THREE.MeshStandardMaterial({ color: 0x3ba8c4, roughness: 0.15, metalness: 0.5 }));
    fWater.rotation.x = -Math.PI / 2;
    fWater.position.set(fx + 22, fy + 0.92, fz - 18);
    envGroup.add(fWater);

    // Streetlights along main avenues & zebra crosswalks
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xeaece8 });
    [-12, 12].forEach((cz) => {
      for (let i = -2; i <= 2; i++) {
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.6), stripeMat);
        bar.rotation.x = -Math.PI / 2;
        bar.position.set(i * 1.9, rawTerrainHeightAt(0, 102 + cz, cfg) + 0.18, 102 + cz);
        envGroup.add(bar);
      }
    });
  } else if (cfg.id === 'desert') {
    // ===== মিরাজ ক্যানিয়ন (Fantasy / Sci-Fi Canyon Outpost) =====
    envGroup.add(buildRibbonRoad([[0, -185], [0, 188]], 10.6, roadMat, curbMat, cfg, true));
    envGroup.add(buildRibbonRoad([[-165, 42], [165, 42]], 9.0, roadMat, curbMat, cfg, false));
    envGroup.add(buildRibbonRoad([[-155, -112], [155, -112]], 8.4, roadMat, curbMat, cfg, false));

    const panelMatPbr = createSciFiPanelPbr(maxAnisotropy, '#cad6de');
    const panelMatDark = createSciFiPanelPbr(maxAnisotropy, '#74828f');
    const mSciLight = new THREE.MeshStandardMaterial({ map: panelMatPbr.map, bumpMap: panelMatPbr.bumpMap, bumpScale: 0.18, roughness: 0.34, metalness: 0.58 });
    const mSciDark = new THREE.MeshStandardMaterial({ map: panelMatDark.map, bumpMap: panelMatDark.bumpMap, bumpScale: 0.18, roughness: 0.38, metalness: 0.65 });
    const glowCyan = new THREE.MeshBasicMaterial({ color: 0x48e8ff });
    const glowAmber = new THREE.MeshBasicMaterial({ color: 0xffa642 });

    const domes: Array<[number, number, number, THREE.Material, THREE.Material, string]> = [
      [-32, 20, 7.6, mSciLight, glowCyan, 'কমান্ড ডোম'],
      [34, 22, 8.2, mSciDark, glowAmber, 'রিসার্চ বেস'],
      [-36, 78, 7.4, mSciDark, glowCyan, 'ওয়েসিস ল্যাব'],
      [36, 78, 7.4, mSciLight, glowCyan, 'সাপ্লাই ডোম'],
      [-92, 16, 7.8, mSciLight, glowAmber, 'ওয়েস্ট আউটপোস্ট'],
      [94, 18, 7.8, mSciDark, glowCyan, 'ইস্ট আউটপোস্ট'],
      [-34, -88, 8.0, mSciLight, glowCyan, 'নর্থ রিলে বেস'],
      [34, -88, 8.0, mSciDark, glowAmber, 'এনার্জি হাব'],
      [0, 146, 9.2, mSciLight, glowCyan, 'সিটাডেল ডোম'],
    ];
    domes.forEach(([dx, dz, rad, pm, gm, label]) => {
      addSciFiDomeBase(envGroup, obstacles, interiors, interiorLootPoints, dx, dz, rad, pm, gm, cfg, label);
      registerClear(dx, dz, rad + 8);
    });

    // Ancient Monolithic Canyon Rock Arches framing the basin
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x9c5b40, roughness: 0.94, flatShading: true });
    [
      [-78, -6, 0.4],
      [78, 108, -0.5],
    ].forEach(([ax, az, rot]) => {
      const ay = rawTerrainHeightAt(ax, az, cfg);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(16, 3.6, 8, 18, Math.PI), rockMat);
      arch.position.set(ax, ay - 2, az);
      arch.rotation.y = rot;
      arch.castShadow = true;
      envGroup.add(arch);
      registerClear(ax, az, 12);
    });

    // Glowing Crystal Spires near the turquoise oasis river
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x45e3ff,
      emissive: 0x168ea6,
      emissiveIntensity: 0.72,
      roughness: 0.16,
      metalness: 0.3,
    });
    for (let i = 0; i < 18; i++) {
      const cx = (Math.random() - 0.5) * 260;
      if (Math.abs(cx) < 22) continue;
      const cz = riverCenterZ(cx, cfg) + (Math.random() > 0.5 ? 1 : -1) * (cfg.riverWidth + 5 + Math.random() * 14);
      const cy = rawTerrainHeightAt(cx, cz, cfg);
      const h = 4 + Math.random() * 7.5;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9 + Math.random() * 0.9, h, 5), crystalMat);
      spire.position.set(cx, cy + h * 0.42, cz);
      spire.rotation.set((Math.random() - 0.5) * 0.28, Math.random() * Math.PI, (Math.random() - 0.5) * 0.28);
      spire.castShadow = true;
      envGroup.add(spire);
    }
  } else if (cfg.id === 'rooppur') {
    // ===== রূপপুর পারমাণবিক বিদ্যুৎ কেন্দ্র (Rooppur Nuclear Power Plant, Ishwardi, Pabna) =====
    // Internal asphalt boulevard network connecting Hardinge Bridge, Lalon Shah Bridge, Reactor Island, Switchyard & Green City
    envGroup.add(buildRibbonRoad([[-12, -196], [-12, 198]], 11.4, roadMat, curbMat, cfg, true));
    envGroup.add(buildRibbonRoad([[84, -182], [84, 192]], 10.6, roadMat, curbMat, cfg, true));
    envGroup.add(buildRibbonRoad([[-168, 26], [168, 26]], 10.2, roadMat, curbMat, cfg, false));
    envGroup.add(buildRibbonRoad([[-168, 112], [168, 112]], 10.4, roadMat, curbMat, cfg, false));
    envGroup.add(buildRibbonRoad([[-156, -104], [156, -104]], 9.0, roadMat, curbMat, cfg, false));

    const coolingPbr = createCoolingTowerPbr(maxAnisotropy);
    const reactorPbr = createReactorWallPbr(maxAnisotropy);
    const cladPbr = createIndustrialCladdingPbr(maxAnisotropy, '#cfd6da', '#1b6d48');
    const hazardPbr = createHazardStripePbr(maxAnisotropy);
    const towerMat = new THREE.MeshStandardMaterial({ map: coolingPbr.map, bumpMap: coolingPbr.bumpMap, bumpScale: 0.24, roughness: 0.88, side: THREE.DoubleSide });
    const reactorMat = new THREE.MeshStandardMaterial({ map: reactorPbr.map, bumpMap: reactorPbr.bumpMap, bumpScale: 0.18, roughness: 0.72 });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0xe6eae8, roughness: 0.62, metalness: 0.12 });
    const claddingMat = new THREE.MeshStandardMaterial({ map: cladPbr.map, bumpMap: cladPbr.bumpMap, bumpScale: 0.22, roughness: 0.48, metalness: 0.36 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: hazardPbr.map, roughness: 0.72 });
    const concMat = new THREE.MeshStandardMaterial({ color: 0xa2a7a5, roughness: 0.9 });
    const roofSteelMat = new THREE.MeshStandardMaterial({ color: 0x52616b, roughness: 0.54, metalness: 0.52 });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

    // 1. Padma River Stone Riprap Embankment (ব্লক বাঁধ) along south bank protecting the plant
    for (let x = -175; x <= 175; x += 22) {
      if (Math.abs(x + 12) < 14 || Math.abs(x - 84) < 14) continue;
      const rz = riverCenterZ(x, cfg) + cfg.riverWidth * 0.96;
      const block = new THREE.Mesh(new THREE.BoxGeometry(22.5, 4.4, 5.2), concMat);
      block.position.set(x, cfg.waterY + 1.2, rz);
      block.rotation.x = 0.28;
      block.receiveShadow = true;
      envGroup.add(block);
    }

    // 2. Twin VVER-1200 Reactor Units (ইউনিট-১ ও ইউনিট-২)
    buildReactorUnit(envGroup, obstacles, interiors, interiorLootPoints, -36, 56, cfg, reactorMat, domeMat, concMat, beaconMat, 'রিয়্যাক্টর ইউনিট-১');
    buildReactorUnit(envGroup, obstacles, interiors, interiorLootPoints, 26, 56, cfg, reactorMat, domeMat, concMat, beaconMat, 'রিয়্যাক্টর ইউনিট-২');
    registerClear(-36, 56, 22);
    registerClear(26, 56, 22);

    // 3. Twin Turbine Generator Halls (টারবাইন হল)
    buildTurbineHall(envGroup, obstacles, interiors, interiorLootPoints, -36, 90, cfg, claddingMat, roofSteelMat, 'টারবাইন হল-১');
    buildTurbineHall(envGroup, obstacles, interiors, interiorLootPoints, 26, 90, cfg, claddingMat, roofSteelMat, 'টারবাইন হল-২');
    registerClear(-36, 90, 20);
    registerClear(26, 90, 20);

    // 4. Four Towering Hyperbolic Cooling Towers with animated drifting steam vapor!
    [
      [-92, 48],
      [-92, 86],
      [-136, 48],
      [-136, 86],
    ].forEach(([tx, tz]) => {
      buildHyperbolicCoolingTower(envGroup, obstacles, tx, tz, cfg, towerMat, concMat, beaconMat);
      registerClear(tx, tz, 18);
    });

    // 5. High-Voltage 400kV Switchyard + Transformers + Lattice Transmission Pylons
    const syX = 132;
    const syZ = 68;
    const syY = rawTerrainHeightAt(syX, syZ, cfg);
    const gravel = new THREE.Mesh(
      new THREE.BoxGeometry(52, 0.25, 48),
      new THREE.MeshStandardMaterial({ color: 0x7a7870, roughness: 0.96 }),
    );
    gravel.position.set(syX, syY + 0.08, syZ);
    gravel.receiveShadow = true;
    envGroup.add(gravel);
    const tfoMat = new THREE.MeshStandardMaterial({ color: 0x455259, roughness: 0.45, metalness: 0.65 });
    for (let i = -1; i <= 1; i++) {
      const tx = syX - 10 + i * 10;
      const tfo = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.8, 5.8), tfoMat);
      tfo.position.set(tx, syY + 1.9, syZ - 6);
      tfo.castShadow = true;
      envGroup.add(tfo);
      obstacles.push({ minX: tx - 2.3, maxX: tx + 2.3, minZ: syZ - 9, maxZ: syZ - 3, topY: syY + 4 });
    }
    const p1 = buildTransmissionPylon(envGroup, syX, syY, 22);
    const p2 = buildTransmissionPylon(envGroup, syX, rawTerrainHeightAt(syX, -14, cfg), -14);
    const p3 = buildTransmissionPylon(envGroup, syX, rawTerrainHeightAt(syX, -88, cfg), -88);
    registerClear(syX, syZ, 30);
    registerClear(syX, -14, 10);
    registerClear(syX, -88, 10);

    // Overhead power lines sweeping across Padma River between pylons
    const wireMat = new THREE.LineBasicMaterial({ color: 0x202426 });
    [-6.5, 0, 6.5].forEach((ox) => {
      const linePts = [
        new THREE.Vector3(p1.position.x + ox, p1.position.y + 24.5, p1.position.z),
        new THREE.Vector3(p2.position.x + ox, p2.position.y + 20.5, p2.position.z),
        new THREE.Vector3(p3.position.x + ox, p3.position.y + 24.5, p3.position.z),
      ];
      envGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), wireMat));
    });

    // 6. Main Security Control Gate spanning primary N-S road at (-12, 16)
    const gateY = rawTerrainHeightAt(-12, 16, cfg);
    const gate = new THREE.Group();
    gate.position.set(-12, gateY, 16);
    const gL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.6, 3.6), concMat);
    gL.position.set(-8.6, 3.8, 0);
    gL.castShadow = true;
    const gR = gL.clone();
    gR.position.x = 8.6;
    const gTop = new THREE.Mesh(new THREE.BoxGeometry(21.2, 2.2, 3.8), new THREE.MeshStandardMaterial({ color: 0x1b6d48, roughness: 0.55 }));
    gTop.position.set(0, 7.8, 0);
    gTop.castShadow = true;
    const gStripe = new THREE.Mesh(new THREE.BoxGeometry(21.3, 0.55, 3.9), hazardMat);
    gStripe.position.set(0, 6.7, 0);
    gate.add(gL, gR, gTop, gStripe);
    envGroup.add(gate);
    obstacles.push({ minX: -22.2, maxX: -19, minZ: 14.2, maxZ: 17.8, topY: gateY + 8 });
    obstacles.push({ minX: -5, maxX: -1.8, minZ: 14.2, maxZ: 17.8, topY: gateY + 8 });
    registerClear(-12, 16, 12);

    // 7. Green City Residential Towers & Admin Center (South of z=112 boulevard)
    const gcGreen = createUrbanFacadePbr(maxAnisotropy, '#c8dacb');
    const gcCream = createUrbanFacadePbr(maxAnisotropy, '#ded8c8');
    const gcCoral = createUrbanFacadePbr(maxAnisotropy, '#d9c6bc');
    const mGcGreen = new THREE.MeshStandardMaterial({ map: gcGreen.map, bumpMap: gcGreen.bumpMap, bumpScale: 0.18, roughness: 0.56 });
    const mGcCream = new THREE.MeshStandardMaterial({ map: gcCream.map, bumpMap: gcCream.bumpMap, bumpScale: 0.18, roughness: 0.6 });
    const mGcCoral = new THREE.MeshStandardMaterial({ map: gcCoral.map, bumpMap: gcCoral.bumpMap, bumpScale: 0.18, roughness: 0.58 });
    [
      [-58, 152, 16, 14, 5, mGcGreen, 'গ্রিন সিটি টাওয়ার-এ'],
      [-24, 152, 16, 14, 6, mGcCream, 'গ্রিন সিটি টাওয়ার-বি'],
      [24, 152, 16, 14, 5, mGcCoral, 'গ্রিন সিটি টাওয়ার-সি'],
      [58, 152, 16, 14, 4, mGcGreen, 'গ্রিন সিটি টাওয়ার-ডি'],
      [-118, 148, 20, 14, 3, mGcCream, 'প্রশাসনিক ও মেডিকেল ভবন'],
      [118, 148, 18, 14, 2, claddingMat, 'লজিস্টিকস ওয়্যারহাউস'],
    ].forEach(([tx, tz, w, d, fl, mat, label]) => {
      addUrbanTower(envGroup, obstacles, interiors, interiorLootPoints, tx as number, tz as number, w as number, d as number, fl as number, mat as THREE.Material, concMat, cfg, label as string);
      registerClear(tx as number, tz as number, 18);
    });

    // 8. North Bank Command Helipad, Horton Storage Spheres & Padma Patrol Ghat
    const hx = -12;
    const hz = -142;
    const hy = rawTerrainHeightAt(hx, hz, cfg);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 13.0, 0.35, 24), new THREE.MeshStandardMaterial({ color: 0x3b4042, roughness: 0.85 }));
    pad.position.set(hx, hy + 0.15, hz);
    pad.receiveShadow = true;
    envGroup.add(pad);
    const hRing = new THREE.Mesh(new THREE.RingGeometry(9.2, 10.2, 24), new THREE.MeshBasicMaterial({ color: 0xe3b448, side: THREE.DoubleSide }));
    hRing.rotation.x = -Math.PI / 2;
    hRing.position.set(hx, hy + 0.36, hz);
    envGroup.add(hRing);
    registerClear(hx, hz, 16);

    // North side Site Command building & white spherical containment/water tanks
    addUrbanTower(envGroup, obstacles, interiors, interiorLootPoints, 34, -142, 16, 14, 3, mGcCream, concMat, cfg, 'নর্থ কমান্ড সেন্টার');
    registerClear(34, -142, 18);
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xedf0ee, roughness: 0.32, metalness: 0.25 });
    [[-62, -138], [-78, -138]].forEach(([sx, sz]) => {
      const sy = rawTerrainHeightAt(sx, sz, cfg);
      const sp = new THREE.Mesh(new THREE.SphereGeometry(5.6, 18, 14), tankMat);
      sp.position.set(sx, sy + 7.2, sz);
      sp.castShadow = true;
      envGroup.add(sp);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 4.0, 12), concMat);
      leg.position.set(sx, sy + 2.0, sz);
      envGroup.add(leg);
      obstacles.push({ minX: sx - 5.2, maxX: sx + 5.2, minZ: sz - 5.2, maxZ: sz + 5.2, topY: sy + 12 });
      registerClear(sx, sz, 10);
    });

    // Security Watchtowers around perimeter
    [
      [-158, 22],
      [158, 22],
      [-158, 118],
      [158, 118],
    ].forEach(([wx, wz]) => {
      const wy = rawTerrainHeightAt(wx, wz, cfg);
      const wt = new THREE.Group();
      wt.position.set(wx, wy, wz);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.8, 9.5, 2.8), concMat);
      tower.position.y = 4.75;
      tower.castShadow = true;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 4.2), roofSteelMat);
      cab.position.y = 10.6;
      wt.add(tower, cab);
      envGroup.add(wt);
      obstacles.push({ minX: wx - 1.6, maxX: wx + 1.6, minZ: wz - 1.6, maxZ: wz + 1.6, topY: wy + 12 });
      registerClear(wx, wz, 7);
    });

    // Padma River Security Patrol Ghat + Moored Boat between the two bridges
    const gx = 36;
    const gzR = riverCenterZ(gx, cfg);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.4, 15), concMat);
    pier.position.set(gx, cfg.waterY + 0.85, gzR + cfg.riverWidth * 0.8);
    envGroup.add(pier);
    const boat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 8.2), new THREE.MeshStandardMaterial({ color: 0x264b66, roughness: 0.55 }));
    boat.position.set(gx - 6, cfg.waterY + 0.35, gzR + 4.5);
    boat.castShadow = true;
    envGroup.add(boat);
  } else if (cfg.id === 'hatirjheel') {
    // ===== হাতিরঝিল, ঢাকা (Iconic Lake, White Arch Bridges, Amphitheater, Water Taxi Ghat & Enterable Rooftop Houses) =====
    envGroup.add(buildRibbonRoad([[-10, -196], [-10, 198]], 11.4, roadMat, curbMat, cfg, true));
    envGroup.add(buildRibbonRoad([[88, -182], [88, 192]], 10.6, roadMat, curbMat, cfg, true));
    envGroup.add(buildRibbonRoad([[-170, 42], [170, 42]], 10.6, roadMat, curbMat, cfg, false));
    envGroup.add(buildRibbonRoad([[-168, 118], [168, 118]], 10.2, roadMat, curbMat, cfg, false));
    envGroup.add(buildRibbonRoad([[-160, -110], [160, -110]], 9.6, roadMat, curbMat, cfg, false));

    const concMat = new THREE.MeshStandardMaterial({ color: 0xbac0c2, roughness: 0.86 });
    const darkConc = new THREE.MeshStandardMaterial({ color: 0x5c6469, roughness: 0.9 });
    const lampGlow = new THREE.MeshBasicMaterial({ color: 0xffe49c });

    // 1. Continuous concrete lakeside embankments & promenade walkways flanking Hatirjheel Lake
    for (let x = -176; x <= 176; x += 20) {
      if (Math.abs(x + 10) < 14 || Math.abs(x - 88) < 14) continue;
      const rz = riverCenterZ(x, cfg);
      const southWall = new THREE.Mesh(new THREE.BoxGeometry(20.5, 3.6, 3.2), concMat);
      southWall.position.set(x, cfg.waterY + 1.4, rz + cfg.riverWidth * 0.92);
      southWall.receiveShadow = true;
      envGroup.add(southWall);

      const northWall = new THREE.Mesh(new THREE.BoxGeometry(20.5, 3.6, 3.2), concMat);
      northWall.position.set(x, cfg.waterY + 1.4, rz - cfg.riverWidth * 0.92);
      northWall.receiveShadow = true;
      envGroup.add(northWall);

      // Decorative boulevard lamps lighting the lakeside promenade
      if (Math.abs(x) % 40 === 0) {
        const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 6), darkConc);
        lp.position.set(x, cfg.waterY + 5.6, rz + cfg.riverWidth * 0.92);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), lampGlow);
        bulb.position.set(x, cfg.waterY + 8.3, rz + cfg.riverWidth * 0.92);
        envGroup.add(lp, bulb);
      }
    }

    // 2. Hatirjheel Amphitheater (curved stepped seating facing water stage!)
    const amX = 36;
    const amZ = riverCenterZ(amX, cfg) + cfg.riverWidth + 14;
    const amY = rawTerrainHeightAt(amX, amZ, cfg);
    const ampGrp = new THREE.Group();
    ampGrp.position.set(amX, amY, amZ);
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 12.2, 1.1, 20, 1, false, Math.PI, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x3b6e8c, roughness: 0.55 }),
    );
    stage.position.set(0, 0.55, -2.5);
    stage.receiveShadow = true;
    ampGrp.add(stage);
    for (let step = 0; step < 5; step++) {
      const r = 13 + step * 2.5;
      const tier = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r + 0.5, 0.8 + step * 0.65, 22, 1, false, -0.1, Math.PI + 0.2),
        concMat,
      );
      tier.position.set(0, 0.4 + step * 0.32, 0);
      tier.receiveShadow = true;
      tier.castShadow = true;
      ampGrp.add(tier);
    }
    // Iconic curved white tensile canopy sails above amphitheater
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f5, roughness: 0.45, side: THREE.DoubleSide });
    [-6.5, 6.5].forEach((sx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.5, 8), darkConc);
      pole.position.set(sx, 4.75, 4.2);
      const sail = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.2, 3), sailMat);
      sail.position.set(sx, 8.8, 2.2);
      sail.rotation.x = 0.28;
      sail.castShadow = true;
      ampGrp.add(pole, sail);
    });
    envGroup.add(ampGrp);
    registerClear(amX, amZ, 26);

    // 3. Water Taxi Terminal Ghat + 3 Colorful Dhaka Water Taxis moored on the lake!
    const wtX = -56;
    const wtZ = riverCenterZ(wtX, cfg);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.55, 16), concMat);
    pier.position.set(wtX, cfg.waterY + 1.0, wtZ + cfg.riverWidth * 0.72);
    pier.receiveShadow = true;
    envGroup.add(pier);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(11.2, 0.35, 8.5),
      new THREE.MeshStandardMaterial({ color: 0x1e7e68, roughness: 0.5 }),
    );
    roof.position.set(wtX, cfg.waterY + 4.4, wtZ + cfg.riverWidth * 0.72 + 2);
    roof.castShadow = true;
    envGroup.add(roof);
    [-12, 0, 12].forEach((dx, idx) => {
      const boat = new THREE.Group();
      boat.position.set(wtX + dx, cfg.waterY + 0.35, wtZ + (idx === 1 ? 1.8 : 5.2));
      boat.rotation.y = idx === 1 ? 0.14 : -0.18;
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.9, 8.8),
        new THREE.MeshStandardMaterial({ color: 0xe6a825, roughness: 0.48 }),
      );
      hull.castShadow = true;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.35, 5.4),
        new THREE.MeshStandardMaterial({ color: 0x1c754d, roughness: 0.45 }),
      );
      cabin.position.y = 1.05;
      cabin.castShadow = true;
      boat.add(hull, cabin);
      envGroup.add(boat);
    });
    registerClear(wtX, wtZ + cfg.riverWidth * 0.72, 14);

    // 4. Multi-Floor Enterable Dhaka Houses (Closed Doors + Beds + Almirahs + Stairs to Lethal Rooftop!)
    const hCream = createPlasterWallPbr(maxAnisotropy, '#e6decb');
    const hTerr = createPlasterWallPbr(maxAnisotropy, '#d8b79c');
    const hBlue = createPlasterWallPbr(maxAnisotropy, '#c3d4dc');
    const mH1 = new THREE.MeshStandardMaterial({ map: hCream.map, bumpMap: hCream.bumpMap, bumpScale: 0.16, roughness: 0.8 });
    const mH2 = new THREE.MeshStandardMaterial({ map: hTerr.map, bumpMap: hTerr.bumpMap, bumpScale: 0.16, roughness: 0.82 });
    const mH3 = new THREE.MeshStandardMaterial({ map: hBlue.map, bumpMap: hBlue.bumpMap, bumpScale: 0.16, roughness: 0.78 });

    [
      [-38, 76, mH1, 'বেগুনবাড়ি ভিলা'],
      [18, 82, mH2, 'মধুবাগ বাসভবন'],
      [-86, 78, mH3, 'তেজগাঁও রেসিডেন্স'],
      [126, 78, mH1, 'মেরুল বাড্ডা বাড়ি'],
      [-46, 152, mH2, 'মগবাজার হাউস'],
      [34, 152, mH3, 'রামপুরা কটেজ'],
      [-42, -142, mH1, 'গুলশান লজ'],
      [36, -142, mH2, 'নিকেতন বাড়ি'],
    ].forEach(([hx, hz, mat, label]) => {
      buildHatirjheelInteractiveHouse(
        envGroup,
        obstacles,
        interiors,
        interiorLootPoints,
        doors,
        furniture,
        hx as number,
        hz as number,
        mat as THREE.Material,
        concMat,
        woodMat,
        cfg,
        label as string,
      );
      registerClear(hx as number, hz as number, 19);
    });

    // 5. Iconic Police Plaza / Gulshan Glass High-Rise Towers framing the skyline
    const glassBlue = createUrbanFacadePbr(maxAnisotropy, '#9dc0d6');
    const glassDark = createUrbanFacadePbr(maxAnisotropy, '#71899c');
    const mGlassB = new THREE.MeshStandardMaterial({ map: glassBlue.map, bumpMap: glassBlue.bumpMap, bumpScale: 0.18, roughness: 0.28, metalness: 0.56 });
    const mGlassD = new THREE.MeshStandardMaterial({ map: glassDark.map, bumpMap: glassDark.bumpMap, bumpScale: 0.18, roughness: 0.26, metalness: 0.62 });
    [
      [-92, -144, 22, 16, 6, mGlassB, 'পুলিশ প্লাজা কনকর্ড'],
      [122, -140, 20, 16, 7, mGlassD, 'গুলশান লেকভিউ টাওয়ার'],
      [128, 152, 18, 15, 5, mGlassB, 'মেরুল টাওয়ার'],
      [-118, 148, 18, 15, 5, mGlassD, 'কারওয়ান প্লাজা'],
    ].forEach(([tx, tz, w, d, fl, mat, label]) => {
      addUrbanTower(envGroup, obstacles, interiors, interiorLootPoints, tx as number, tz as number, w as number, d as number, fl as number, mat as THREE.Material, concMat, cfg, label as string);
      registerClear(tx as number, tz as number, 20);
    });
  } else if (cfg.id === 'vice_city') {
    viceData = buildViceCityEnvironment(
      envGroup,
      cfg,
      maxAnisotropy,
      obstacles,
      interiors,
      doors,
      rawTerrainHeightAt,
      riverCenterZ,
      buildRibbonRoad,
      addUrbanTower,
      roadMat,
      curbMat,
      woodMat,
      interiorLootPoints,
      registerClear,
      activeWalkableDecks,
    );
  }

  // 6. Populate Organic Multi-Branch Trees & Palms away from roads/river/buildings
  // Keep Vice City distinctly urban (30 park/outer trees instead of a 124-tree village forest!)
  const treeCount = cfg.id === 'alpine' ? 72 : cfg.id === 'desert' ? 54 : cfg.id === 'rooppur' ? 96 : cfg.id === 'hatirjheel' ? 112 : cfg.id === 'vice_city' ? 30 : 138;
  const maxR = cfg.playableHalf * 0.92;
  let placed = 0;
  let tries = 0;
  while (placed < treeCount && tries < treeCount * 8) {
    tries++;
    const x = (Math.random() - 0.5) * maxR * 2;
    const z = (Math.random() - 0.5) * maxR * 2;
    if (Math.hypot(x, z) > maxR) continue;
    const y = rawTerrainHeightAt(x, z, cfg);
    if (y < cfg.waterY + 1.4) continue;
    // Keep clear of main NS road & flyover & river banks
    if (Math.abs(x) < 12) continue;
    if (cfg.id === 'alpine' && (Math.abs(z - 26) < 14 || Math.abs(z - 102) < 10 || Math.abs(z + 108) < 10 || Math.abs(x - 92) < 10 || Math.abs(x + 92) < 10)) continue;
    if (cfg.id === 'rooppur' && (Math.abs(x + 12) < 14 || Math.abs(x - 84) < 14 || Math.abs(z - 26) < 12 || Math.abs(z - 112) < 12 || Math.abs(z + 104) < 12)) continue;
    if (cfg.id === 'hatirjheel' && (Math.abs(x + 10) < 14 || Math.abs(x - 88) < 14 || Math.abs(z - 42) < 12 || Math.abs(z - 118) < 12 || Math.abs(z + 110) < 12)) continue;
    if (cfg.id === 'vice_city' && (Math.abs(x + 12) < 16 || Math.abs(x - 92) < 16 || Math.abs(x + 124) < 15 || Math.abs(z - 44) < 15 || Math.abs(z - 122) < 15 || Math.abs(z + 114) < 15 || (x > 40 && z > 138) || (x > -100 && x < 170 && z > -20 && z < 135))) continue;
    if (cfg.id === 'delta' && Math.abs(z - (40 + Math.sin(x * 0.015) * 10)) < 9) continue;
    if (keepClear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) continue;
    if (cfg.id === 'desert' && Math.abs(z - riverCenterZ(x, cfg)) > cfg.riverWidth + 32) continue;

    const sc = 0.85 + Math.random() * 0.65;
    const tree = createOrganicTree(cfg, sc, placed + 1, woodMat);
    tree.position.set(x, y - 0.15, z);
    tree.rotation.y = Math.random() * Math.PI * 2;
    envGroup.add(tree);
    obstacles.push({ minX: x - 0.45 * sc, maxX: x + 0.45 * sc, minZ: z - 0.45 * sc, maxZ: z + 0.45 * sc, topY: y + 4.2 * sc });
    placed++;
  }

  scene.add(envGroup);
  return {
    waterMesh,
    waterTexture: waterPbr.map,
    terrainMesh,
    interiorLootPoints,
    doors,
    furniture,
    viceData,
  };
}

// --------------- Character, Vehicle, Airdrop & Loot Meshes ---------------
export function createSoldierMesh(
  teamColor: number,
  isPlayer: boolean,
  skin?: { uniformHex: number; armorHex: number; visorHex: number; packHex: number },
): SoldierRig {
  return createRealisticHumanMesh(teamColor, isPlayer, {
    uniformHex: skin?.uniformHex,
    armorHex: skin?.armorHex,
    visorHex: skin?.visorHex,
    packHex: skin?.packHex,
    armed: true,
    showPack: true,
    hatStyle: isPlayer ? 'none' : 'helmet',
    facialHair: isPlayer,
  });
}

export function createVehicleMesh(paintHex = 0x5c6850): VehicleRig {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: paintHex, roughness: 0.42, metalness: 0.38 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x222625, roughness: 0.68, metalness: 0.48 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7da4b8, roughness: 0.12, metalness: 0.88, transparent: true, opacity: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1b, roughness: 0.94, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x7a807c, roughness: 0.32, metalness: 0.78 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffd07a, emissiveIntensity: 0.85, roughness: 0.2 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.65, 4.4), darkMat);
  chassis.position.y = 0.75;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.78, 4.2), bodyMat);
  body.position.y = 1.28;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.9, 2.25), bodyMat);
  cab.position.set(0, 2.02, 0.25);
  cab.castShadow = true;
  group.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.68, 0.14), glassMat);
  windshield.position.set(0, 2.0, -0.88);
  windshield.rotation.x = 0.22;
  group.add(windshield);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, 0.32), darkMat);
  bumper.position.set(0, 0.92, -2.25);
  group.add(bumper);

  const headlights: THREE.Mesh[] = [];
  [-0.78, 0.78].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.12), lightMat);
    hl.position.set(hx, 1.32, -2.14);
    group.add(hl);
    headlights.push(hl);
  });

  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.32, 12), tireMat);
  spare.rotation.x = Math.PI / 2;
  spare.position.set(0, 1.45, 2.22);
  group.add(spare);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 1.85), darkMat);
  rack.position.set(0, 2.52, 0.28);
  group.add(rack);

  const wheelGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.4, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.44, 8);
  rimGeo.rotateZ(Math.PI / 2);

  const wheels: THREE.Mesh[] = [];
  [
    [-1.22, -1.38],
    [1.22, -1.38],
    [-1.22, 1.38],
    [1.22, 1.38],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.56, wz);
    w.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    w.add(rim);
    group.add(w);
    wheels.push(w);
  });

  return { group, wheels, headlights };
}

export function createAirdropMesh(): AirdropRig {
  const group = new THREE.Group();
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x28567a, roughness: 0.45, metalness: 0.4 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc23e32, roughness: 0.48, metalness: 0.28 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x23292a, roughness: 0.4, metalness: 0.72 });

  const crate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.9, 2.1), blueMat);
  crate.position.y = 0.95;
  crate.castShadow = true;
  group.add(crate);

  const topLid = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.36, 2.22), redMat);
  topLid.position.y = 1.98;
  topLid.castShadow = true;
  group.add(topLid);

  [-1.02, 1.02].forEach((x) => {
    [-1.02, 1.02].forEach((z) => {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.05, 0.18), frameMat);
      brace.position.set(x, 1.02, z);
      group.add(brace);
    });
  });

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff5a36 }),
  );
  beacon.position.y = 2.3;
  group.add(beacon);

  const chute = new THREE.Group();
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({ color: 0xe8e0cf, roughness: 0.85, side: THREE.DoubleSide }),
  );
  canopy.position.y = 8.4;
  chute.add(canopy);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const pts = [new THREE.Vector3(sx * 0.9, 2.0, sz * 0.9), new THREE.Vector3(sx * 3.1, 8.6, sz * 3.1)];
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xd9d2c4 }));
      chute.add(line);
    });
  });
  group.add(chute);

  const smokePuffs: THREE.Mesh[] = [];
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xd9483b, transparent: true, opacity: 0.42, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + i * 0.32, 0), smokeMat);
    puff.position.set(0, 2.8 + i * 3.1, 0);
    puff.visible = false;
    group.add(puff);
    smokePuffs.push(puff);
  }

  return { group, chute, beacon, smokePuffs };
}

export function createLootCrateMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.54, 0.7),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.44, metalness: 0.32 }),
  );
  base.position.y = 0.27;
  base.castShadow = true;
  g.add(base);

  const strap = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.14, 0.74),
    new THREE.MeshStandardMaterial({ color: 0x212422, roughness: 0.38, metalness: 0.65 }),
  );
  strap.position.y = 0.33;
  g.add(strap);

  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.08, 0.16),
    new THREE.MeshBasicMaterial({ color: 0xffe49a }),
  );
  glow.position.set(0, 0.55, 0);
  g.add(glow);

  return g;
}

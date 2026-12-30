import * as THREE from 'three';
import {
  createIndustrialCladdingPbr,
  createPlasterWallPbr,
  createUrbanFacadePbr,
} from './textures';
import { MapConfig, VehicleKind } from './types';

export interface ViceObstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  minY?: number;
}

export interface ViceInterior {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
  roofY: number;
  centerX: number;
  centerZ: number;
}

export interface ViceDoor {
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

export interface ViceCashNode {
  id: number;
  x: number;
  y: number;
  z: number;
  amount: number;
  taken: boolean;
  mesh: THREE.Group;
}

export interface ViceNpcSpawn {
  x: number;
  z: number;
  gender: 'male' | 'female';
  name: string;
  role: 'citizen' | 'vendor' | 'guard' | 'manager' | 'police';
}

export interface ViceVehicleSpawn {
  kind: VehicleKind;
  x: number;
  z: number;
  yaw: number;
  paintHex: number;
  aiTraffic?: boolean;
}

export interface ViceCityRuntimeData {
  safeHousePos: { x: number; y: number; z: number; yaw: number };
  safeHouseBedPos: { x: number; y: number; z: number };
  safeHouseDoorId: number | null;
  depositPoints: Array<{ x: number; y: number; z: number; label: string }>;
  policeStations: Array<{ x: number; z: number }>;
  bankCenter: { x: number; z: number };
  cashNodes: ViceCashNode[];
  npcSpawns: ViceNpcSpawn[];
  vehicleSpawns: ViceVehicleSpawn[];
  trafficWaypoints: Array<{ x: number; z: number }>;
  rotorMeshes: Array<{ obj: THREE.Object3D; axis: 'y' | 'x' | 'z'; speed: number }>;
  sunriseSun: THREE.Group;
  safeHouseWardrobePos: { x: number; y: number; z: number };
  safeHouseAlmirahDoors: { left: THREE.Group; right: THREE.Group } | null;
}

export interface DetailedVehicleRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlights: THREE.Mesh[];
  rotors: Array<{ obj: THREE.Object3D; axis: 'y' | 'x' | 'z'; speed: number }>;
}

const FEMALE_NAMES = [
  'নীলা', 'তানিয়া', 'মেহজাবীন', 'অরুণিমা', 'রাইসা', 'নাদিয়া', 'ফারহানা', 'সুমাইয়া',
];
const MALE_NAMES = [
  'রাফি', 'সাকিব', 'তানভীর', 'ইমরান', 'জাহিদ', 'নাফিস', 'আরিফ', 'সোহেল',
];

export function createDetailedVehicleRig(kind: VehicleKind, paintHex = 0x2b6cb0): DetailedVehicleRig {
  const group = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const headlights: THREE.Mesh[] = [];
  const rotors: Array<{ obj: THREE.Object3D; axis: 'y' | 'x' | 'z'; speed: number }> = [];

  const bodyMat = new THREE.MeshStandardMaterial({ color: paintHex, roughness: 0.34, metalness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d2022, roughness: 0.65, metalness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7eb0c9, roughness: 0.1, metalness: 0.88, transparent: true, opacity: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x171819, roughness: 0.92, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc2c8cc, roughness: 0.25, metalness: 0.85 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff4c9, emissive: 0xffd782, emissiveIntensity: 0.9, roughness: 0.2 });

  if (kind === 'helicopter') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 4.6), bodyMat);
    hull.position.set(0, 1.45, 0);
    hull.castShadow = true;
    group.add(hull);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 10), glassMat);
    nose.scale.set(0.95, 0.78, 1.25);
    nose.position.set(0, 1.4, -2.0);
    group.add(nose);

    const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 4.8), bodyMat);
    tailBoom.position.set(0, 1.65, 4.1);
    tailBoom.castShadow = true;
    group.add(tailBoom);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.45, 0.9), bodyMat);
    tailFin.position.set(0, 2.25, 6.2);
    group.add(tailFin);

    // Landing skids
    [-0.95, 0.95].forEach((sx) => {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.6, 8), darkMat);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, 0.14, -0.1);
      group.add(skid);
      [-1.0, 1.0].forEach((sz) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), darkMat);
        strut.position.set(sx * 0.85, 0.55, sz);
        group.add(strut);
      });
    });

    // Main spinning rotor
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.6, 8), darkMat);
    mast.position.set(0, 2.45, -0.1);
    group.add(mast);

    const rotorHub = new THREE.Group();
    rotorHub.position.set(0, 2.78, -0.1);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.06, 0.28), darkMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 8.6), darkMat);
    blade1.castShadow = true;
    blade2.castShadow = true;
    rotorHub.add(blade1, blade2);
    group.add(rotorHub);
    rotors.push({ obj: rotorHub, axis: 'y', speed: 12 });

    // Tail rotor
    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.22, 2.45, 6.3);
    const trBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.16), darkMat);
    tailRotor.add(trBlade);
    group.add(tailRotor);
    rotors.push({ obj: tailRotor, axis: 'x', speed: 18 });

    return { group, wheels, headlights, rotors };
  }

  if (kind === 'plane') {
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.58, 6.4, 14), bodyMat);
    fuse.rotation.x = Math.PI / 2;
    fuse.position.set(0, 1.45, 0.2);
    fuse.castShadow = true;
    group.add(fuse);

    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.74, 12, 10), glassMat);
    cockpit.scale.set(0.95, 0.75, 1.65);
    cockpit.position.set(0, 2.02, -0.5);
    group.add(cockpit);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.18, 1.9), bodyMat);
    wing.position.set(0, 1.55, -0.4);
    wing.castShadow = true;
    group.add(wing);

    const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 1.0), bodyMat);
    hTail.position.set(0, 1.65, 3.1);
    group.add(hTail);

    const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 1.25), bodyMat);
    vTail.position.set(0, 2.35, 3.05);
    group.add(vTail);

    const propGrp = new THREE.Group();
    propGrp.position.set(0, 1.45, -3.15);
    const propB = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.06), darkMat);
    propGrp.add(propB);
    group.add(propGrp);
    rotors.push({ obj: propGrp, axis: 'z', speed: 20 });

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    [[-1.3, 0.2], [1.3, 0.2], [0, -2.3]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.34, wz);
      group.add(w);
      wheels.push(w);
    });
    return { group, wheels, headlights, rotors };
  }

  if (kind === 'boat') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 7.2), bodyMat);
    hull.position.set(0, 0.55, 0);
    hull.castShadow = true;
    group.add(hull);

    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.2, 4), bodyMat);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.scale.set(1.25, 1, 0.48);
    bow.position.set(0, 0.65, -4.4);
    group.add(bow);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.25, 5.4), new THREE.MeshStandardMaterial({ color: 0xebe6da, roughness: 0.5 }));
    deck.position.set(0, 1.05, 0.2);
    group.add(deck);

    const shield = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.68, 0.14), glassMat);
    shield.position.set(0, 1.48, -1.3);
    shield.rotation.x = 0.45;
    group.add(shield);

    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.8), darkMat);
    engine.position.set(0, 1.05, 3.6);
    group.add(engine);
    return { group, wheels, headlights, rotors };
  }

  // Sedans, Sports Cars & Police Patrol Cars
  const isPolice = kind === 'police_car';
  const isSport = kind === 'sport';
  const carPaint = isPolice ? 0xf2f4f7 : paintHex;
  const carBodyMat = new THREE.MeshStandardMaterial({ color: carPaint, roughness: 0.26, metalness: 0.55 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.52, 4.45), darkMat);
  chassis.position.y = 0.62;
  chassis.castShadow = true;
  group.add(chassis);

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, isSport ? 0.62 : 0.72, 4.3), carBodyMat);
  body.position.y = isSport ? 1.02 : 1.08;
  body.castShadow = true;
  group.add(body);

  if (isPolice) {
    const doorStripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.14, 0.74, 1.75),
      new THREE.MeshStandardMaterial({ color: 0x162a45, roughness: 0.35 }),
    );
    doorStripe.position.set(0, 1.08, 0.1);
    group.add(doorStripe);

    const sirenBar = new THREE.Group();
    sirenBar.position.set(0, 2.02, 0.15);
    const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.26), new THREE.MeshBasicMaterial({ color: 0x2e9aff }));
    blueLamp.position.x = -0.35;
    const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.26), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    redLamp.position.x = 0.35;
    sirenBar.add(blueLamp, redLamp);
    group.add(sirenBar);
  }

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.86, isSport ? 0.58 : 0.68, 2.15), carBodyMat);
  cab.position.set(0, isSport ? 1.54 : 1.66, 0.18);
  cab.castShadow = true;
  group.add(cab);

  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.52, 0.12), glassMat);
  wind.position.set(0, isSport ? 1.52 : 1.62, -0.88);
  wind.rotation.x = 0.42;
  group.add(wind);

  [-0.72, 0.72].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), lightMat);
    hl.position.set(hx, 1.05, -2.18);
    group.add(hl);
    headlights.push(hl);
  });

  const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.34, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.38, 8);
  rimGeo.rotateZ(Math.PI / 2);
  [[-1.08, -1.35], [1.08, -1.35], [-1.08, 1.35], [1.08, 1.35]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.45, wz);
    w.castShadow = true;
    w.add(new THREE.Mesh(rimGeo, rimMat));
    group.add(w);
    wheels.push(w);
  });

  return { group, wheels, headlights, rotors };
}

export function buildViceCityEnvironment(
  envGroup: THREE.Group,
  cfg: MapConfig,
  maxAnisotropy: number,
  obstacles: ViceObstacle[],
  interiors: ViceInterior[],
  doors: ViceDoor[],
  rawHeightFn: (x: number, z: number, cfg: MapConfig) => number,
  riverZFn: (x: number, cfg: MapConfig) => number,
  buildRoadFn: (pts: Array<[number, number]>, width: number, rMat: THREE.Material, cMat: THREE.Material, cfg: MapConfig, skipRiver: boolean) => THREE.Group,
  addTowerFn: (
    group: THREE.Group,
    obstacles: ViceObstacle[],
    interiors: ViceInterior[],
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
  ) => void,
  roadMat: THREE.Material,
  curbMat: THREE.Material,
  woodMat: THREE.Material,
  interiorLootPoints: Array<{ x: number; y: number; z: number; label: string }>,
  registerClear: (cx: number, cz: number, r: number) => void,
): ViceCityRuntimeData {
  // 1. Wide Vice-City Boulevard Grid
  envGroup.add(buildRoadFn([[-12, -238], [-12, 232]], 12.6, roadMat, curbMat, cfg, true));
  envGroup.add(buildRoadFn([[92, -232], [92, 232]], 11.4, roadMat, curbMat, cfg, true));
  envGroup.add(buildRoadFn([[-124, 38], [-124, 212]], 10.6, roadMat, curbMat, cfg, false));
  envGroup.add(buildRoadFn([[-220, 44], [220, 44]], 11.6, roadMat, curbMat, cfg, false));
  envGroup.add(buildRoadFn([[-220, 122], [220, 122]], 11.4, roadMat, curbMat, cfg, false));
  envGroup.add(buildRoadFn([[-210, -114], [210, -114]], 10.6, roadMat, curbMat, cfg, false));

  const concMat = new THREE.MeshStandardMaterial({ color: 0xc2c7c9, roughness: 0.84 });
  const darkConc = new THREE.MeshStandardMaterial({ color: 0x52595e, roughness: 0.88 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.45, metalness: 0.1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebb944, roughness: 0.25, metalness: 0.78 });
  const cashGreenMat = new THREE.MeshStandardMaterial({ color: 0x2a854b, roughness: 0.65 });
  const neonPink = new THREE.MeshBasicMaterial({ color: 0xff5eb8 });
  const neonCyan = new THREE.MeshBasicMaterial({ color: 0x3ef0ff });
  const policeBlue = new THREE.MeshStandardMaterial({ color: 0x1d4d82, roughness: 0.55 });
  const beaconBlue = new THREE.MeshBasicMaterial({ color: 0x3399ff });

  const rotorMeshes: Array<{ obj: THREE.Object3D; axis: 'y' | 'x' | 'z'; speed: number }> = [];
  const cashNodes: ViceCashNode[] = [];
  const npcSpawns: ViceNpcSpawn[] = [];
  const vehicleSpawns: ViceVehicleSpawn[] = [];
  const depositPoints: Array<{ x: number; y: number; z: number; label: string }> = [];
  const policeStations: Array<{ x: number; z: number }> = [];

  // 2. CENTRAL BANK ("কেন্দ্রীয় ব্যাংক") at (34, 80) — Open marble lobby + Teller counters + Vault with Cash!
  const bankX = 34;
  const bankZ = 80;
  const bankY = rawHeightFn(bankX, bankZ, cfg);
  {
    const bw = 24;
    const bd = 18;
    const bh = 8.4;
    const g = new THREE.Group();
    g.position.set(bankX, bankY, bankZ);

    const addW = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, mat: THREE.Material, col = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      if (col) {
        obstacles.push({
          minX: bankX + lx - sx * 0.5,
          maxX: bankX + lx + sx * 0.5,
          minZ: bankZ + lz - sz * 0.5,
          maxZ: bankZ + lz + sz * 0.5,
          minY: bankY + ly - sy * 0.5,
          topY: bankY + ly + sy * 0.5,
        });
      }
    };

    // Marble floor & flat roof
    addW(0, 0.1, 0, bw, 0.2, bd, marbleMat, false);
    addW(0, bh + 0.25, 0, bw + 1.2, 0.5, bd + 1.2, marbleMat, false);
    // Back, left, right walls + wide south (+Z) entrance opening (6m open!)
    addW(0, bh * 0.5, -bd * 0.5, bw, bh, 0.55, marbleMat);
    addW(-bw * 0.5, bh * 0.5, 0, 0.55, bh, bd, marbleMat);
    addW(bw * 0.5, bh * 0.5, 0, 0.55, bh, bd, marbleMat);
    addW(-bw * 0.5 + 4.5, bh * 0.5, bd * 0.5, 9.0, bh, 0.55, marbleMat);
    addW(bw * 0.5 - 4.5, bh * 0.5, bd * 0.5, 9.0, bh, 0.55, marbleMat);

    // Grand Front Columns & Golden "BANK" Fascia
    [-4.2, -2.1, 2.1, 4.2].forEach((cx) => {
      const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, bh, 12), marbleMat);
      colMesh.position.set(cx, bh * 0.5, bd * 0.5 + 1.1);
      colMesh.castShadow = true;
      g.add(colMesh);
    });
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.4, 0.4), goldMat);
    signBoard.position.set(0, bh + 0.9, bd * 0.5 + 0.6);
    g.add(signBoard);

    // Interior Teller Desk + Steel Vault Ring
    const desk = new THREE.Mesh(new THREE.BoxGeometry(14, 1.1, 1.1), darkConc);
    desk.position.set(0, 0.55, -1.5);
    g.add(desk);
    const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.35, 16), goldMat);
    vaultDoor.rotation.x = Math.PI / 2;
    vaultDoor.position.set(0, 2.1, -bd * 0.5 + 0.55);
    g.add(vaultDoor);

    envGroup.add(g);
    interiors.push({
      minX: bankX - bw * 0.5,
      maxX: bankX + bw * 0.5,
      minZ: bankZ - bd * 0.5,
      maxZ: bankZ + bd * 0.5,
      floorY: bankY,
      roofY: bankY + bh,
      centerX: bankX,
      centerZ: bankZ,
    });
    registerClear(bankX, bankZ, 22);

    // Spawn 5 Cash Stacks inside the Bank Vault & Counters (Total 125,000 Taka available!)
    [
      [-5.5, -5.2, 25000],
      [-1.8, -6.2, 25000],
      [1.8, -6.2, 25000],
      [5.5, -5.2, 25000],
      [0, -3.5, 25000],
    ].forEach(([lx, lz, amt], idx) => {
      const cg = new THREE.Group();
      const stack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.65), cashGreenMat);
      stack.position.y = 0.24;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.5, 0.68), goldMat);
      band.position.y = 0.25;
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.2), neonCyan);
      glow.position.y = 0.62;
      cg.add(stack, band, glow);
      cg.position.set(bankX + lx, bankY + 0.2, bankZ + lz);
      envGroup.add(cg);
      cashNodes.push({
        id: idx + 1,
        x: bankX + lx,
        y: bankY + 0.2,
        z: bankZ + lz,
        amount: amt,
        taken: false,
        mesh: cg,
      });
    });

    // Bank Security Guards + Bank Manager!
    npcSpawns.push({ x: bankX - 4.5, z: bankZ + 2.5, gender: 'male', name: 'সিকিউরিটি গার্ড-১', role: 'guard' });
    npcSpawns.push({ x: bankX + 4.5, z: bankZ + 2.5, gender: 'male', name: 'সিকিউরিটি গার্ড-২', role: 'guard' });
    npcSpawns.push({ x: bankX - 6.0, z: bankZ - 4.0, gender: 'male', name: 'সিকিউরিটি গার্ড-৩', role: 'guard' });
    npcSpawns.push({ x: bankX, z: bankZ - 3.2, gender: 'male', name: 'ব্যাংক ম্যানেজার', role: 'manager' });
  }

  // 3. SECOND DEPOSIT BANK ("মেরিনা কমার্শিয়াল ব্যাংক") at (144, 80)
  {
    const dbX = 144;
    const dbZ = 80;
    const dbY = rawHeightFn(dbX, dbZ, cfg);
    const fGreen = createUrbanFacadePbr(maxAnisotropy, '#b5d6c5');
    const mDb = new THREE.MeshStandardMaterial({ map: fGreen.map, bumpMap: fGreen.bumpMap, bumpScale: 0.16, roughness: 0.48 });
    addTowerFn(envGroup, obstacles, interiors, interiorLootPoints, dbX, dbZ, 18, 15, 3, mDb, concMat, cfg, 'মেরিনা ব্যাংক (ডিপোজিট)');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(8, 1.0, 0.35), cashGreenMat);
    sign.position.set(dbX, dbY + 5.1, dbZ + 7.7);
    envGroup.add(sign);
    depositPoints.push({ x: dbX, y: dbY + 0.2, z: dbZ, label: 'মেরিনা ব্যাংক কাউন্টারে টাকা জমা দিন' });
    registerClear(dbX, dbZ, 20);
  }

  // 4. PLAYER'S SAFE HOUSE ("নিজের বাড়ি") at (-68, 80) — Lockable Door, Fridge, TV, Sofa, Kitchen, Bed & Blanket!
  const shX = -68;
  const shZ = 80;
  const shY = rawHeightFn(shX, shZ, cfg);
  let safeHouseDoorId: number | null = null;
  let safeHouseAlmirahDoors: { left: THREE.Group; right: THREE.Group } | null = null;
  {
    const w = 16;
    const d = 14;
    const h = 4.6;
    const t = 0.42;
    const doorW = 2.6;
    const wallPbr = createPlasterWallPbr(maxAnisotropy, '#efe5d3');
    const houseWallMat = new THREE.MeshStandardMaterial({ map: wallPbr.map, bumpMap: wallPbr.bumpMap, bumpScale: 0.16, roughness: 0.78 });

    const hg = new THREE.Group();
    hg.position.set(shX, shY, shZ);
    const addW = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, mat: THREE.Material, col = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = true;
      m.receiveShadow = true;
      hg.add(m);
      if (col) {
        obstacles.push({
          minX: shX + lx - sx * 0.5,
          maxX: shX + lx + sx * 0.5,
          minZ: shZ + lz - sz * 0.5,
          maxZ: shZ + lz + sz * 0.5,
          minY: shY + ly - sy * 0.5,
          topY: shY + ly + sy * 0.5,
        });
      }
    };

    // Warm wood-tile floor + roof slab
    addW(0, 0.09, 0, w, 0.18, d, new THREE.MeshStandardMaterial({ color: 0xab8660, roughness: 0.65 }), false);
    addW(0, h + 0.18, 0, w + 0.8, 0.36, d + 0.8, concMat, false);

    // Walls with south entrance
    const sideW = (w - doorW) * 0.5;
    addW(0, h * 0.5, -d * 0.5, w, h, t, houseWallMat);
    addW(-w * 0.5, h * 0.5, 0, t, h, d, houseWallMat);
    addW(w * 0.5, h * 0.5, 0, t, h, d, houseWallMat);
    addW(-w * 0.5 + sideW * 0.5, h * 0.5, d * 0.5, sideW, h, t, houseWallMat);
    addW(w * 0.5 - sideW * 0.5, h * 0.5, d * 0.5, sideW, h, t, houseWallMat);

    // Lockable Front Door
    const dHinge = new THREE.Group();
    dHinge.position.set(-doorW * 0.5, 0.18, d * 0.5);
    const dLeaf = new THREE.Mesh(
      new THREE.BoxGeometry(doorW - 0.08, 3.3, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.68 }),
    );
    dLeaf.position.set(doorW * 0.5, 1.65, 0);
    dLeaf.castShadow = true;
    dHinge.add(dLeaf);
    hg.add(dHinge);

    const doorObIdx = obstacles.length;
    obstacles.push({
      minX: shX - doorW * 0.5,
      maxX: shX + doorW * 0.5,
      minZ: shZ + d * 0.5 - 0.35,
      maxZ: shZ + d * 0.5 + 0.35,
      minY: shY,
      topY: shY + 3.6,
    });
    safeHouseDoorId = 9001;
    doors.push({
      id: safeHouseDoorId,
      x: shX,
      y: shY + 1.5,
      z: shZ + d * 0.5,
      hinge: dHinge,
      open: false,
      angle: 0,
      openAngle: -Math.PI * 0.56,
      obstacleIndex: doorObIdx,
      label: 'বাড়ির দরজা',
    });

    // Interior Props:
    // A. Refrigerator (ফ্রিজ)
    const fridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.35, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xdce3e6, roughness: 0.28, metalness: 0.55 }),
    );
    fridge.position.set(5.6, 1.25, -5.6);
    fridge.castShadow = true;
    hg.add(fridge);

    // B. Kitchen Counter + Stove + Cooking Pot (রান্নাঘর)
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 1.15), darkConc);
    counter.position.set(2.8, 0.55, -5.6);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.28, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: 0xc24c38, roughness: 0.38, metalness: 0.4 }),
    );
    pot.position.set(2.4, 1.25, -5.55);
    hg.add(counter, pot);

    // C. Television (টিভি) on Living Stand + Glowing Screen
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 0.75), woodMat);
    tvStand.position.set(-1.5, 0.4, -5.8);
    const tvScreen = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.25, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x1e4d6b, emissive: 0x2f8bc4, emissiveIntensity: 0.55, roughness: 0.2 }),
    );
    tvScreen.position.set(-1.5, 1.45, -5.85);
    hg.add(tvStand, tvScreen);

    // D. Cozy Sofa facing TV
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.9, 1.25),
      new THREE.MeshStandardMaterial({ color: 0x8f4338, roughness: 0.85 }),
    );
    sofa.position.set(-1.5, 0.5, -2.0);
    hg.add(sofa);

    // E. Double Bed in Bedroom corner (West side: shX - 4.6, shZ + 1.6) + Bedside Table + Window
    const bedLx = -4.6;
    const bedLz = 1.6;
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 3.0), woodMat);
    bedFrame.position.set(bedLx, 0.3, bedLz);
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.32, 2.8),
      new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.9 }),
    );
    mattress.position.set(bedLx, 0.65, bedLz);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.22, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    );
    pillow.position.set(bedLx, 0.88, bedLz - 0.98);
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(2.44, 0.16, 1.65),
      new THREE.MeshStandardMaterial({ color: 0xb85258, roughness: 0.88 }),
    );
    blanket.position.set(bedLx, 0.84, bedLz + 0.52);
    const nightStand = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.75), woodMat);
    nightStand.position.set(bedLx + 1.85, 0.42, bedLz - 1.0);
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 0.32, 10),
      new THREE.MeshStandardMaterial({ color: 0xfbe5b0, emissive: 0xffb357, emissiveIntensity: 0.6 }),
    );
    lampShade.position.set(bedLx + 1.85, 1.02, bedLz - 1.0);
    // Framed glass bedroom window on West wall letting morning light in
    const winGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.85, 2.8),
      new THREE.MeshStandardMaterial({ color: 0xffdf9e, emissive: 0xffb24a, emissiveIntensity: 0.35, roughness: 0.12 }),
    );
    winGlass.position.set(-w * 0.5 + 0.22, 2.45, bedLz);
    hg.add(bedFrame, mattress, pillow, blanket, nightStand, lampShade, winGlass);

    // F. Wooden Almirah / Wardrobe (আলমারি) with opening doors & fresh shirts + Standing Hanger Rack (হ্যাঙ্গার)!
    const almirahBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 2.55, 0.92),
      new THREE.MeshStandardMaterial({ color: 0x5d3921, roughness: 0.65 }),
    );
    almirahBody.position.set(5.9, 1.38, -2.0);
    almirahBody.castShadow = true;
    const almirahCavity = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, 2.25, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.85 }),
    );
    almirahCavity.position.set(5.38, 1.38, -2.0);
    // Fresh clothes hanging visibly inside Almirah
    const freshShirt1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.21, 0.65, 12),
      new THREE.MeshStandardMaterial({ color: 0x4b8bbe, roughness: 0.72 }),
    );
    freshShirt1.position.set(5.52, 1.72, -2.25);
    freshShirt1.scale.set(0.55, 1, 1.25);
    const freshShirt2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.21, 0.65, 12),
      new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.72 }),
    );
    freshShirt2.position.set(5.52, 1.72, -1.72);
    freshShirt2.scale.set(0.55, 1, 1.25);

    const doorMat = new THREE.MeshStandardMaterial({ color: 0x734729, roughness: 0.62 });
    const almirahLeftHinge = new THREE.Group();
    almirahLeftHinge.position.set(5.42, 1.38, -2.96);
    const almirahDoorLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.32, 0.94), doorMat);
    almirahDoorLMesh.position.set(0, 0, 0.47);
    almirahLeftHinge.add(almirahDoorLMesh);

    const almirahRightHinge = new THREE.Group();
    almirahRightHinge.position.set(5.42, 1.38, -1.04);
    const almirahDoorRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.32, 0.94), doorMat);
    almirahDoorRMesh.position.set(0, 0, -0.47);
    almirahRightHinge.add(almirahDoorRMesh);
    safeHouseAlmirahDoors = { left: almirahLeftHinge, right: almirahRightHinge };
    hg.add(almirahBody, almirahCavity, freshShirt1, freshShirt2, almirahLeftHinge, almirahRightHinge);

    // Standing Wooden Coat/Shirt Hanger Rack right beside the Almirah
    const hangerStand = new THREE.Group();
    hangerStand.position.set(3.9, 0.18, -0.75);
    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 12), woodMat);
    const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.92, 10), woodMat);
    standPole.position.y = 0.96;
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.85, 8), woodMat);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.y = 1.82;
    // Wooden shoulder hanger triangle
    const hangerTriangle = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.018, 6, 3),
      new THREE.MeshStandardMaterial({ color: 0xba8b56, roughness: 0.55 }),
    );
    hangerTriangle.position.set(-0.22, 1.66, 0);
    hangerStand.add(standBase, standPole, crossBar, hangerTriangle);
    hg.add(hangerStand);

    // G. Cash Safe Box (টাকা জমা রাখার সিন্দুক)
    const safeBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 1.0), darkConc);
    safeBox.position.set(5.8, 0.85, 2.2);
    const safeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 12), goldMat);
    safeDial.rotation.x = Math.PI / 2;
    safeDial.position.set(5.8, 0.95, 1.68);
    hg.add(safeBox, safeDial);

    envGroup.add(hg);
    interiors.push({
      minX: shX - w * 0.5,
      maxX: shX + w * 0.5,
      minZ: shZ - d * 0.5,
      maxZ: shZ + d * 0.5,
      floorY: shY,
      roofY: shY + h,
      centerX: shX,
      centerZ: shZ,
    });
    depositPoints.push({ x: shX + 5.6, y: shY + 0.2, z: shZ + 1.5, label: 'নিজের বাড়ির সিন্দুকে টাকা জমা দিন' });
    registerClear(shX, shZ, 19);
  }

  // 5. THREE POLICE STATIONS ("পুলিশ স্টেশন ১, ২, ৩") around the city
  [
    [-68, -148, 'সেন্ট্রাল থানা'],
    [142, -148, 'হারবার থানা'],
    [-68, 158, 'এয়ারপোর্ট থানা'],
  ].forEach(([px, pz, label]) => {
    const py = rawHeightFn(px as number, pz as number, cfg);
    addTowerFn(envGroup, obstacles, interiors, interiorLootPoints, px as number, pz as number, 16, 14, 2, policeBlue, concMat, cfg, label as string);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), beaconBlue);
    beacon.position.set(px as number, py + 9.2, pz as number);
    envGroup.add(beacon);
    policeStations.push({ x: px as number, z: pz as number });
    vehicleSpawns.push({ kind: 'police_car', x: (px as number) + 12, z: (pz as number) + 8, yaw: 0, paintHex: 0xf2f4f7 });
    npcSpawns.push({ x: (px as number) - 4, z: (pz as number) + 10, gender: 'male', name: 'পুলিশ অফিসার', role: 'police' });
    registerClear(px as number, pz as number, 19);
  });

  // 6. AIRPORT DISTRICT (South-East: x=44..220, z=146..210) — Runway, ATC Tower, Hangar, Flyable Helicopter & Plane!
  {
    const airY = rawHeightFn(130, 178, cfg);
    const runway = new THREE.Mesh(new THREE.BoxGeometry(176, 0.22, 22), darkConc);
    runway.position.set(130, airY + 0.12, 178);
    runway.receiveShadow = true;
    envGroup.add(runway);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf2f4f5 });
    for (let x = 52; x <= 208; x += 14) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 0.9), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, airY + 0.26, 178);
      envGroup.add(dash);
    }

    // ATC Control Tower
    const atc = new THREE.Group();
    atc.position.set(56, airY, 150);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.0, 16, 10), concMat);
    shaft.position.y = 8;
    shaft.castShadow = true;
    const cab = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 3.2, 3.4, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b6e8c, roughness: 0.2, metalness: 0.7 }),
    );
    cab.position.y = 17.5;
    atc.add(shaft, cab);
    envGroup.add(atc);
    obstacles.push({ minX: 53, maxX: 59, minZ: 147, maxZ: 153, topY: airY + 19 });

    // Open Aircraft Hangar
    const cladPbr = createIndustrialCladdingPbr(maxAnisotropy, '#c8d1d6', '#d98a2b');
    const hMat = new THREE.MeshStandardMaterial({ map: cladPbr.map, roughness: 0.5, metalness: 0.35 });
    const hRoof = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 22, 14, 1, true, 0, Math.PI), hMat);
    hRoof.rotation.z = Math.PI / 2;
    hRoof.rotation.y = Math.PI / 2;
    hRoof.position.set(112, airY + 2.5, 150);
    envGroup.add(hRoof);

    // Helipad Pad
    const hPad = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9, 0.25, 20), darkConc);
    hPad.position.set(162, airY + 0.14, 154);
    envGroup.add(hPad);
    registerClear(130, 174, 96);

    // Spawn Flyable Helicopter + Airplane!
    vehicleSpawns.push({ kind: 'helicopter', x: 162, z: 154, yaw: -Math.PI * 0.5, paintHex: 0x26547c });
    vehicleSpawns.push({ kind: 'plane', x: 78, z: 178, yaw: -Math.PI * 0.5, paintHex: 0xe6edf2 });
  }

  // 7. COASTAL MARINA PIERS & SPEEDBOATS / BOATS on the Water
  [
    [-58, riverZFn(-58, cfg) + cfg.riverWidth * 0.68],
    [42, riverZFn(42, cfg) + cfg.riverWidth * 0.68],
  ].forEach(([bx, bz], idx) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.45, 15), woodMat);
    pier.position.set(bx, cfg.waterY + 0.9, bz);
    pier.receiveShadow = true;
    envGroup.add(pier);
    vehicleSpawns.push({
      kind: 'boat',
      x: bx + (idx === 0 ? 7 : -7),
      z: riverZFn(bx, cfg) + (idx === 0 ? 2 : -2),
      yaw: idx === 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
      paintHex: idx === 0 ? 0xe05244 : 0x2e86de,
    });
    registerClear(bx, bz, 12);
  });

  // 8. HAWKER STALLS ("ফেরিওয়ালার দোকান") + BUSY CITIZENS & HIGH-RISE SKYLINE
  const stallColors = [0xd94c38, 0xe8a82e, 0x2e86ab, 0x3b8c58];
  [
    [-34, 58],
    [6, 58],
    [62, 58],
    [-38, 106],
    [68, 106],
  ].forEach(([sx, sz], idx) => {
    const sy = rawHeightFn(sx, sz, cfg);
    const st = new THREE.Group();
    st.position.set(sx, sy, sz);
    const cart = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 1.6), woodMat);
    cart.position.y = 0.55;
    cart.castShadow = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.7, 6), darkConc);
    pole.position.y = 1.45;
    const umbrella = new THREE.Mesh(
      new THREE.ConeGeometry(2.3, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: stallColors[idx % stallColors.length], roughness: 0.72 }),
    );
    umbrella.position.y = 2.85;
    umbrella.castShadow = true;
    st.add(cart, pole, umbrella);
    envGroup.add(st);
    obstacles.push({ minX: sx - 1.5, maxX: sx + 1.5, minZ: sz - 0.9, maxZ: sz + 0.9, topY: sy + 2.5 });
    npcSpawns.push({ x: sx, z: sz - 1.5, gender: 'male', name: `দোকানদার ${MALE_NAMES[idx % MALE_NAMES.length]}`, role: 'vendor' });
    registerClear(sx, sz, 6);
  });

  // Downtown Hotels, Neon Towers & Residential Buildings
  const fPink = createUrbanFacadePbr(maxAnisotropy, '#e8c4cf');
  const fCyan = createUrbanFacadePbr(maxAnisotropy, '#bddbe6');
  const fWarm = createUrbanFacadePbr(maxAnisotropy, '#e5d8c3');
  const mPink = new THREE.MeshStandardMaterial({ map: fPink.map, bumpMap: fPink.bumpMap, bumpScale: 0.16, roughness: 0.45 });
  const mCyan = new THREE.MeshStandardMaterial({ map: fCyan.map, bumpMap: fCyan.bumpMap, bumpScale: 0.16, roughness: 0.35, metalness: 0.3 });
  const mWarm = new THREE.MeshStandardMaterial({ map: fWarm.map, bumpMap: fWarm.bumpMap, bumpScale: 0.16, roughness: 0.56 });

  [
    [-156, 78, 20, 16, 6, mPink, 'ওশান ভিউ হোটেল'],
    [-156, 156, 18, 15, 5, mCyan, 'বিচ রেসিডেন্স'],
    [-156, -148, 20, 16, 6, mWarm, 'পাম প্লাজা'],
    [34, -148, 20, 16, 6, mCyan, 'স্কাইলাইন টাওয়ার'],
    [-162, 10, 18, 15, 5, mPink, 'সানসেট মল'],
    [152, 10, 18, 15, 5, mWarm, 'হারবার টাওয়ার'],
  ].forEach(([tx, tz, w, d, fl, mat, label], i) => {
    addTowerFn(envGroup, obstacles, interiors, interiorLootPoints, tx as number, tz as number, w as number, d as number, fl as number, mat as THREE.Material, concMat, cfg, label as string);
    const ty = rawHeightFn(tx as number, tz as number, cfg);
    const neonStrip = new THREE.Mesh(
      new THREE.BoxGeometry((w as number) * 0.7, 0.32, 0.3),
      i % 2 === 0 ? neonPink : neonCyan,
    );
    neonStrip.position.set(tx as number, ty + 4.4, (tz as number) + (d as number) * 0.5 + 0.3);
    envGroup.add(neonStrip);
    registerClear(tx as number, tz as number, 22);
  });

  // 9. Bustling Sidewalk Male & Female Citizens around downtown & beaches!
  const citizenSpots: Array<[number, number]> = [
    [-22, 52], [-44, 52], [4, 52], [42, 52], [72, 52], [-22, 114], [18, 114],
    [62, 114], [-98, 62], [-98, 98], [108, 64], [108, 108], [-32, -106], [42, -106],
    [12, 66], [-48, 72], [78, 74], [116, 48],
  ];
  citizenSpots.forEach(([cx, cz], idx) => {
    const isFemale = idx % 2 === 0;
    npcSpawns.push({
      x: cx,
      z: cz,
      gender: isFemale ? 'female' : 'male',
      name: isFemale ? FEMALE_NAMES[(idx >> 1) % FEMALE_NAMES.length] : MALE_NAMES[(idx >> 1) % MALE_NAMES.length],
      role: 'citizen',
    });
  });

  // 10. Parked & AI Traffic Vehicles cruising the city avenues (all hijackable!)
  const trafficWaypoints = [
    { x: -12, z: 122 },
    { x: 92, z: 122 },
    { x: 92, z: -114 },
    { x: -12, z: -114 },
  ];
  vehicleSpawns.push({ kind: 'sport', x: -12, z: 88, yaw: 0, paintHex: 0xd9383a, aiTraffic: true });
  vehicleSpawns.push({ kind: 'sedan', x: 92, z: -30, yaw: Math.PI, paintHex: 0x3b7dd8, aiTraffic: true });
  vehicleSpawns.push({ kind: 'sedan', x: 40, z: 122, yaw: -Math.PI * 0.5, paintHex: 0xe3a832, aiTraffic: true });
  vehicleSpawns.push({ kind: 'sport', x: 40, z: -114, yaw: Math.PI * 0.5, paintHex: 0x2ea86f, aiTraffic: true });
  vehicleSpawns.push({ kind: 'sport', x: -54, z: 62, yaw: Math.PI * 0.5, paintHex: 0xe05297 }); // Parked near Safe House!
  vehicleSpawns.push({ kind: 'sedan', x: 20, z: 58, yaw: 0, paintHex: 0x455a64 }); // Parked near Central Bank!

  // 11. Rising Golden Sun Orb + Halo on the Eastern Skyline for Sunrise Sequence
  const sunriseSun = new THREE.Group();
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(14, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xffd573, fog: false }),
  );
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(24, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.32, fog: false, depthWrite: false }),
  );
  sunriseSun.add(sunCore, sunHalo);
  sunriseSun.position.set(220, 48, 25);
  sunriseSun.visible = false;
  envGroup.add(sunriseSun);

  return {
    safeHousePos: { x: shX, y: shY + 0.2, z: shZ + 2.5, yaw: 0 },
    safeHouseBedPos: { x: shX - 4.6, y: shY + 0.2, z: shZ + 1.6 },
    safeHouseDoorId,
    depositPoints,
    policeStations,
    bankCenter: { x: bankX, z: bankZ },
    cashNodes,
    npcSpawns,
    vehicleSpawns,
    trafficWaypoints,
    rotorMeshes,
    sunriseSun,
    safeHouseWardrobePos: { x: shX + 3.9, y: shY + 0.2, z: shZ - 1.5 },
    safeHouseAlmirahDoors,
  };
}

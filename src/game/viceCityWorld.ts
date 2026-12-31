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

export interface ViceWalkableDeck {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  slopeAxis?: 'x' | 'z';
}

export interface ViceNpcSpawn {
  x: number;
  z: number;
  y?: number;
  gender: 'male' | 'female';
  name: string;
  role: 'citizen' | 'vendor' | 'guard' | 'manager' | 'police' | 'doctor' | 'nurse' | 'patient';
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
  safeHouseSafePos: { x: number; y: number; z: number };
  safeHouseDoorId: number | null;
  depositPoints: Array<{ x: number; y: number; z: number; label: string }>;
  policeStations: Array<{ x: number; z: number }>;
  bankCenter: { x: number; z: number };
  bankOfficerPos: { x: number; y: number; z: number };
  hospitalCenter: { x: number; y: number; z: number };
  hospitalReceptionPos: { x: number; y: number; z: number };
  hospitalBedRespawnPos: { x: number; y: number; z: number; yaw: number };
  mobileShopPos: { x: number; y: number; z: number };
  gunShopPos: { x: number; y: number; z: number };
  atmPoints: Array<{ x: number; y: number; z: number; label: string }>;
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

  // Ambulance Rescue Van (white box body, red cross, flashing red/blue light bar)
  if (kind === 'ambulance') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.3, metalness: 0.15 });
    const ambRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.56, 5.2), darkMat);
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    const rearBox = new THREE.Mesh(new THREE.BoxGeometry(2.32, 1.85, 3.55), whiteMat);
    rearBox.position.set(0, 1.65, 0.72);
    rearBox.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.48, 1.58), whiteMat);
    cab.position.set(0, 1.42, -1.78);
    cab.castShadow = true;
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.66, 0.12), glassMat);
    ws.position.set(0, 1.66, -2.55);
    ws.rotation.x = 0.16;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.24, 5.12), ambRed);
    stripe.position.set(0, 1.18, 0.0);
    // Side red cross signs
    const ch = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.2, 0.72), ambRed);
    ch.position.set(0, 1.88, 0.72);
    const cv = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.72, 0.2), ambRed);
    cv.position.set(0, 1.88, 0.72);
    // Flashing light bar
    const sirenBar = new THREE.Group();
    sirenBar.name = 'sirenBar';
    sirenBar.position.set(0, 2.66, -1.1);
    const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.28), new THREE.MeshBasicMaterial({ color: 0xff2b2b }));
    redLamp.position.x = -0.38;
    const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.28), new THREE.MeshBasicMaterial({ color: 0x2563eb }));
    blueLamp.position.x = 0.38;
    sirenBar.add(redLamp, blueLamp);
    group.add(chassis, rearBox, cab, ws, stripe, ch, cv, sirenBar);

    [-0.76, 0.76].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.12), lightMat);
      hl.position.set(hx, 1.02, -2.6);
      group.add(hl);
      headlights.push(hl);
    });
    const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.36, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.4, 8);
    rimGeo.rotateZ(Math.PI / 2);
    [[-1.12, -1.65], [1.12, -1.65], [-1.12, 1.48], [1.12, 1.48]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.46, wz);
      w.castShadow = true;
      w.add(new THREE.Mesh(rimGeo, rimMat));
      group.add(w);
      wheels.push(w);
    });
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
  walkableDecks: ViceWalkableDeck[] = [],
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
  const atmPoints: Array<{ x: number; y: number; z: number; label: string }> = [];
  const policeStations: Array<{ x: number; z: number }> = [];

  const buildAtmBooth = (ax: number, az: number, yaw: number, label: string) => {
    const ay = rawHeightFn(ax, az, cfg);
    const booth = new THREE.Group();
    booth.position.set(ax, ay, az);
    booth.rotation.y = yaw;
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 0.85), new THREE.MeshStandardMaterial({ color: 0x0f2c59, roughness: 0.35, metalness: 0.35 }));
    kiosk.position.y = 1.1;
    kiosk.castShadow = true;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    screen.position.set(0, 1.48, 0.43);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.28), darkConc);
    pad.position.set(0, 1.05, 0.44);
    const header = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.9), goldMat);
    header.position.y = 2.24;
    booth.add(kiosk, screen, pad, header);
    envGroup.add(booth);
    obstacles.push({ minX: ax - 0.6, maxX: ax + 0.6, minZ: az - 0.5, maxZ: az + 0.5, minY: ay, topY: ay + 2.4 });
    atmPoints.push({ x: ax, y: ay + 0.2, z: az, label });
  };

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

    // Interior Teller Desk + Bulletproof Glass Partition + Waiting Sofa + CCTV + Steel Vault Ring
    const desk = new THREE.Mesh(new THREE.BoxGeometry(14, 1.1, 1.1), darkConc);
    desk.position.set(0, 0.55, -1.5);
    const glassPartition = new THREE.Mesh(
      new THREE.BoxGeometry(13.6, 1.45, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0.6 }),
    );
    glassPartition.position.set(0, 1.82, -1.2);
    const bankSofa = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.86, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.78 }),
    );
    bankSofa.position.set(-7.6, 0.48, 3.8);
    bankSofa.rotation.y = Math.PI * 0.5;
    const bankSofa2 = bankSofa.clone();
    bankSofa2.position.set(7.6, 0.48, 3.8);
    bankSofa2.rotation.y = -Math.PI * 0.5;
    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.05, 8.8),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.92 }),
    );
    carpet.position.set(0, 0.22, 3.2);
    // CCTV cameras on front corners
    [-bw * 0.44, bw * 0.44].forEach((cx) => {
      const cam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.48), darkConc);
      cam.position.set(cx, bh - 0.65, bd * 0.42);
      cam.rotation.x = 0.4;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
      led.position.set(cx, bh - 0.62, bd * 0.39);
      g.add(cam, led);
    });
    // Security alarm bar above entrance
    const alarmBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.26), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    alarmBar.position.set(0, 4.9, bd * 0.5 - 0.4);
    const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.35, 16), goldMat);
    vaultDoor.rotation.x = Math.PI / 2;
    vaultDoor.position.set(0, 2.1, -bd * 0.5 + 0.55);
    g.add(desk, glassPartition, bankSofa, bankSofa2, carpet, alarmBar, vaultDoor);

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

    // Bank Security Guards + Bank Manager / Officer!
    npcSpawns.push({ x: bankX - 4.5, z: bankZ + 2.5, gender: 'male', name: 'সিকিউরিটি গার্ড-১', role: 'guard' });
    npcSpawns.push({ x: bankX + 4.5, z: bankZ + 2.5, gender: 'male', name: 'সিকিউরিটি গার্ড-২', role: 'guard' });
    npcSpawns.push({ x: bankX - 6.0, z: bankZ - 4.0, gender: 'male', name: 'সিকিউরিটি গার্ড-৩', role: 'guard' });
    npcSpawns.push({ x: bankX, z: bankZ - 0.1, gender: 'male', name: 'ব্যাংক অফিসার', role: 'manager' });
    buildAtmBooth(bankX + 12.6, bankZ + 9.4, 0, 'কেন্দ্রীয় ব্যাংক এটিএম বুথ');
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
    buildAtmBooth(dbX - 11.2, dbZ + 8.6, 0, 'মেরিনা ব্যাংক এটিএম বুথ');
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

    // H. Full Attached Washroom (ওয়াশরুম: টাইলস, বেসিন, আয়না, টয়লেট ও শাওয়ার) in North-West corner
    const tileMat = new THREE.MeshStandardMaterial({ color: 0xe2eef2, roughness: 0.35, metalness: 0.08 });
    const glassShowerMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.35, roughness: 0.1 });
    const bathFloor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.06, 3.8), tileMat);
    bathFloor.position.set(-5.8, 0.21, -4.8);
    // Partition wall with open doorway
    const bathWallE = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 2.4), tileMat);
    bathWallE.position.set(-3.9, 1.9, -5.5);
    const bathWallS = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.6, 0.18), tileMat);
    bathWallS.position.set(-5.8, 1.9, -2.9);
    // Basin + Mirror
    const basinPed = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.82, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));
    basinPed.position.set(-7.1, 0.62, -4.4);
    const basinBowl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.68), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }));
    basinBowl.position.set(-7.1, 1.05, -4.4);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.72), new THREE.MeshStandardMaterial({ color: 0xcceeff, roughness: 0.05, metalness: 0.9 }));
    mirror.position.set(-7.62, 1.75, -4.4);
    // Commode / Toilet
    const wcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.44, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }));
    wcBase.position.set(-5.6, 0.44, -6.15);
    const wcTank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.22), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }));
    wcTank.position.set(-5.6, 0.74, -6.48);
    // Shower Enclosure + Chrome Showerhead
    const showerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 1.45), glassShowerMat);
    showerGlass.position.set(-4.65, 1.32, -5.9);
    const showerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 8), darkConc);
    showerPipe.position.set(-4.15, 1.35, -6.45);
    const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 }));
    showerHead.position.set(-4.25, 2.38, -6.28);
    hg.add(bathFloor, bathWallE, bathWallS, basinPed, basinBowl, mirror, wcBase, wcTank, showerGlass, showerPipe, showerHead);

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
    depositPoints.push({ x: shX + 5.6, y: shY + 0.2, z: shZ + 1.5, label: 'নিজের বাড়ির সিন্দুক (পিন ও ক্যাশ)' });
    buildAtmBooth(shX + 10.2, shZ + 9.0, 0, 'নিরাপদ এলাকার এটিএম');
    registerClear(shX, shZ, 19);
  }

  // 4B. LARGE 2-STORY HOSPITAL ("ভাইস সিটি মেমোরিয়াল হাসপাতাল") at (34, -68)
  const hospX = 34;
  const hospZ = -68;
  const hospY = rawHeightFn(hospX, hospZ, cfg);
  {
    const hw = 28;
    const hd = 20;
    const f1H = 4.4;
    const f2H = 4.2;
    const totalH = f1H + f2H;
    const hospWallMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.52, metalness: 0.06 });
    const hospTrimMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 });
    const redCrossMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const otMat = new THREE.MeshStandardMaterial({ color: 0xcffafe, roughness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.36, roughness: 0.1, metalness: 0.55 });

    const hg = new THREE.Group();
    hg.position.set(hospX, hospY, hospZ);

    const addH = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, mat: THREE.Material, col = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = true;
      m.receiveShadow = true;
      hg.add(m);
      if (col) {
        obstacles.push({
          minX: hospX + lx - sx * 0.5,
          maxX: hospX + lx + sx * 0.5,
          minZ: hospZ + lz - sz * 0.5,
          maxZ: hospZ + lz + sz * 0.5,
          minY: hospY + ly - sy * 0.5,
          topY: hospY + ly + sy * 0.5,
        });
      }
    };

    // Ground Floor Slab + 2nd Floor Slab (with stairwell opening on east side) + Roof Slab
    addH(0, 0.1, 0, hw, 0.2, hd, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }), false);
    addH(-3.2, f1H, 0, hw - 6.4, 0.26, hd, hospWallMat, false);
    walkableDecks.push({
      minX: hospX - hw * 0.5,
      maxX: hospX + hw * 0.5 - 6.4,
      minZ: hospZ - hd * 0.5,
      maxZ: hospZ + hd * 0.5,
      yStart: hospY + f1H + 0.13,
      yEnd: hospY + f1H + 0.13,
    });
    // Landing deck at top of stairs on 2nd floor
    addH(10.8, f1H, -7.2, 6.4, 0.26, 5.6, hospWallMat, false);
    walkableDecks.push({
      minX: hospX + 7.6,
      maxX: hospX + 14.0,
      minZ: hospZ - 10.0,
      maxZ: hospZ - 4.4,
      yStart: hospY + f1H + 0.13,
      yEnd: hospY + f1H + 0.13,
    });
    // Roof + cyan architectural trim band
    addH(0, totalH + 0.2, 0, hw + 1.0, 0.42, hd + 1.0, hospWallMat, false);
    addH(0, f1H + 0.05, hd * 0.5 + 0.28, hw + 0.6, 0.45, 0.24, hospTrimMat, false);
    addH(0, totalH + 0.05, hd * 0.5 + 0.35, hw + 0.8, 0.48, 0.28, hospTrimMat, false);

    // Outer Walls (South +Z has wide 7m Emergency Entrance!)
    addH(0, totalH * 0.5, -hd * 0.5, hw, totalH, 0.5, hospWallMat);
    addH(-hw * 0.5, totalH * 0.5, 0, 0.5, totalH, hd, hospWallMat);
    addH(hw * 0.5, totalH * 0.5, 0, 0.5, totalH, hd, hospWallMat);
    addH(-hw * 0.5 + 5.2, totalH * 0.5, hd * 0.5, 10.4, totalH, 0.5, hospWallMat);
    addH(hw * 0.5 - 5.2, totalH * 0.5, hd * 0.5, 10.4, totalH, 0.5, hospWallMat);

    // Big Red Cross Signboard on Roof + Front Canopy
    const signBox = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
    signBox.position.set(0, totalH + 1.8, hd * 0.5 + 0.2);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.56, 0.62), redCrossMat);
    crossH.position.set(0, totalH + 1.8, hd * 0.5 + 0.22);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.1, 0.62), redCrossMat);
    crossV.position.set(0, totalH + 1.8, hd * 0.5 + 0.22);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.34, 4.6), hospTrimMat);
    canopy.position.set(0, 3.85, hd * 0.5 + 2.3);
    hg.add(signBox, crossH, crossV, canopy);

    // Ground Floor Reception / Billing Desk + Waiting Benches + ER Stretcher
    const recDesk = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.05, 1.2), hospTrimMat);
    recDesk.position.set(-1.5, 0.62, 1.4);
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const bench1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.56, 0.72), benchMat);
    bench1.position.set(-8.6, 0.42, 4.5);
    const bench2 = bench1.clone();
    bench2.position.set(-8.6, 0.42, 1.2);
    // Ground floor emergency stretcher
    const erBed = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 2.2), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 }));
    erBed.position.set(-7.2, 0.55, -5.2);
    hg.add(recDesk, bench1, bench2, erBed);

    // Walkable Wide Staircase (East side: z=4.2 -> -4.4 rising from y=0.1 -> y=f1H+0.13)
    const steps = 14;
    const stairMinX = 8.4;
    const stairMaxX = 12.8;
    const stairStartZ = 4.2;
    const stairEndZ = -4.4;
    for (let i = 0; i < steps; i++) {
      const p = i / (steps - 1);
      const sy = 0.25 + p * (f1H - 0.12);
      const sz = stairStartZ + p * (stairEndZ - stairStartZ);
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 0.72), concMat);
      stepMesh.position.set(10.6, sy, sz);
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      hg.add(stepMesh);
    }
    walkableDecks.push({
      minX: hospX + stairMinX,
      maxX: hospX + stairMaxX,
      minZ: hospZ + stairEndZ,
      maxZ: hospZ + stairStartZ,
      yStart: hospY + f1H + 0.13,
      yEnd: hospY + 0.2,
      slopeAxis: 'z',
    });

    // 2nd Floor: Operation Theater (OT) (West-North room) + Surgical Table + Bright OT Lamp + 3 Ward/Cabin Beds!
    const otFloor = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.08, 8.8), otMat);
    otFloor.position.set(-7.8, f1H + 0.18, -5.0);
    const otGlassWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 8.6), glassMat);
    otGlassWall.position.set(-2.5, f1H + 1.9, -5.0);
    const otTable = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 2.35), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.3 }));
    otTable.position.set(-7.6, f1H + 0.65, -5.2);
    const otLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.18, 16), new THREE.MeshBasicMaterial({ color: 0xfefce8 }));
    otLamp.position.set(-7.6, f1H + 3.45, -5.2);
    hg.add(otFloor, otGlassWall, otTable, otLamp);

    // 2nd Floor Private Ward Beds
    [-7.5, -2.5, 2.5].forEach((bx) => {
      const wBed = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 2.4), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
      wBed.position.set(bx, f1H + 0.52, 5.2);
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.18, 1.4), hospTrimMat);
      blanket.position.set(bx, f1H + 0.9, 5.6);
      hg.add(wBed, blanket);
    });

    envGroup.add(hg);
    interiors.push({
      minX: hospX - hw * 0.5,
      maxX: hospX + hw * 0.5,
      minZ: hospZ - hd * 0.5,
      maxZ: hospZ + hd * 0.5,
      floorY: hospY,
      roofY: hospY + totalH,
      centerX: hospX,
      centerZ: hospZ,
    });
    // Hospital ambulance bay & parked drivable ambulance
    vehicleSpawns.push({ kind: 'ambulance', x: hospX - 7.5, z: hospZ + hd * 0.5 + 8.5, yaw: Math.PI * 0.5, paintHex: 0xf4f7fb });
    // Hospital Bots: Doctor, Nurse, Patient
    npcSpawns.push({ x: hospX - 1.5, z: hospZ + 0.2, y: hospY + 0.2, gender: 'male', name: 'ডা. তানভীর', role: 'doctor' });
    npcSpawns.push({ x: hospX - 6.8, z: hospZ - 4.4, y: hospY + f1H + 0.15, gender: 'male', name: 'সার্জন রাফি', role: 'doctor' });
    npcSpawns.push({ x: hospX + 1.8, z: hospZ + 2.8, y: hospY + 0.2, gender: 'female', name: 'নার্স সুমাইয়া', role: 'nurse' });
    npcSpawns.push({ x: hospX - 4.5, z: hospZ + 5.2, y: hospY + f1H + 0.15, gender: 'female', name: 'রোগী মেহজাবীন', role: 'patient' });
    buildAtmBooth(hospX + 16.0, hospZ + 12.2, 0, 'হাসপাতাল এটিএম বুথ');
    registerClear(hospX, hospZ, 28);
  }

  // 4C. LARGE MOBILE SHOP ("গ্যাজেট ও মোবাইল শপ") at (-36, 80)
  const mobX = -36;
  const mobZ = 80;
  const mobY = rawHeightFn(mobX, mobZ, cfg);
  {
    const mw = 16;
    const md = 13;
    const mh = 5.4;
    const mg = new THREE.Group();
    mg.position.set(mobX, mobY, mobZ);
    const shopWall = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
    const addM = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, mat: THREE.Material, col = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = true;
      m.receiveShadow = true;
      mg.add(m);
      if (col) {
        obstacles.push({ minX: mobX + lx - sx * 0.5, maxX: mobX + lx + sx * 0.5, minZ: mobZ + lz - sz * 0.5, maxZ: mobZ + lz + sz * 0.5, minY: mobY + ly - sy * 0.5, topY: mobY + ly + sy * 0.5 });
      }
    };
    addM(0, 0.1, 0, mw, 0.2, md, marbleMat, false);
    addM(0, mh + 0.2, 0, mw + 0.8, 0.4, md + 0.8, darkConc, false);
    addM(0, mh * 0.5, -md * 0.5, mw, mh, 0.45, shopWall);
    addM(-mw * 0.5, mh * 0.5, 0, 0.45, mh, md, shopWall);
    addM(mw * 0.5, mh * 0.5, 0, 0.45, mh, md, shopWall);
    addM(-mw * 0.5 + 2.8, mh * 0.5, md * 0.5, 5.6, mh, 0.45, shopWall);
    addM(mw * 0.5 - 2.8, mh * 0.5, md * 0.5, 5.6, mh, 0.45, shopWall);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.0, 0.35), cyanGlow);
    sign.position.set(0, mh + 0.8, md * 0.5 + 0.4);
    mg.add(sign);
    // Display counters & glowing phone mockups inside
    [-4.2, 0, 4.2].forEach((cx) => {
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 1.0), darkConc);
      counter.position.set(cx, 0.6, -2.5);
      const phoneProp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.52, 0.06), cyanGlow);
      phoneProp.position.set(cx, 1.38, -2.5);
      mg.add(counter, phoneProp);
    });
    envGroup.add(mg);
    interiors.push({ minX: mobX - mw * 0.5, maxX: mobX + mw * 0.5, minZ: mobZ - md * 0.5, maxZ: mobZ + md * 0.5, floorY: mobY, roofY: mobY + mh, centerX: mobX, centerZ: mobZ });
    npcSpawns.push({ x: mobX, z: mobZ - 4.0, y: mobY + 0.2, gender: 'female', name: 'মোবাইল শপ ম্যানেজার', role: 'vendor' });
    buildAtmBooth(mobX + 9.5, mobZ + 8.6, 0, 'মোবাইল শপ এটিএম বুথ');
    registerClear(mobX, mobZ, 15);
  }

  // 4D. LARGE GUN SHOP / ARMORY ("রয়্যাল আর্মারি ও গান শপ") at (68, 80)
  const gunX = 68;
  const gunZ = 80;
  const gunY = rawHeightFn(gunX, gunZ, cfg);
  {
    const gw = 16;
    const gd = 13;
    const gh = 5.4;
    const gg = new THREE.Group();
    gg.position.set(gunX, gunY, gunZ);
    const armoryWall = new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.72 });
    const amberGlow = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const addG = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, mat: THREE.Material, col = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      m.position.set(lx, ly, lz);
      m.castShadow = true;
      m.receiveShadow = true;
      gg.add(m);
      if (col) {
        obstacles.push({ minX: gunX + lx - sx * 0.5, maxX: gunX + lx + sx * 0.5, minZ: gunZ + lz - sz * 0.5, maxZ: gunZ + lz + sz * 0.5, minY: gunY + ly - sy * 0.5, topY: gunY + ly + sy * 0.5 });
      }
    };
    addG(0, 0.1, 0, gw, 0.2, gd, darkConc, false);
    addG(0, gh + 0.2, 0, gw + 0.8, 0.4, gd + 0.8, darkConc, false);
    addG(0, gh * 0.5, -gd * 0.5, gw, gh, 0.45, armoryWall);
    addG(-gw * 0.5, gh * 0.5, 0, 0.45, gh, gd, armoryWall);
    addG(gw * 0.5, gh * 0.5, 0, 0.45, gh, gd, armoryWall);
    addG(-gw * 0.5 + 2.8, gh * 0.5, gd * 0.5, 5.6, gh, 0.45, armoryWall);
    addG(gw * 0.5 - 2.8, gh * 0.5, gd * 0.5, 5.6, gh, 0.45, armoryWall);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.0, 0.35), amberGlow);
    sign.position.set(0, gh + 0.8, gd * 0.5 + 0.4);
    gg.add(sign);
    // Display counter & Weapon wall racks
    const gCounter = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.05, 1.15), woodMat);
    gCounter.position.set(0, 0.62, -1.6);
    gg.add(gCounter);
    [-4.5, -1.5, 1.5, 4.5].forEach((rx) => {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.3), darkConc);
      rack.position.set(rx, 2.2, -gd * 0.5 + 0.55);
      const rifleBar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.14), goldMat);
      rifleBar.position.set(rx, 2.4, -gd * 0.5 + 0.72);
      gg.add(rack, rifleBar);
    });
    envGroup.add(gg);
    interiors.push({ minX: gunX - gw * 0.5, maxX: gunX + gw * 0.5, minZ: gunZ - gd * 0.5, maxZ: gunZ + gd * 0.5, floorY: gunY, roofY: gunY + gh, centerX: gunX, centerZ: gunZ });
    npcSpawns.push({ x: gunX, z: gunZ - 3.6, y: gunY + 0.2, gender: 'male', name: 'আর্মারি ডিলার', role: 'vendor' });
    buildAtmBooth(gunX - 9.5, gunZ + 8.6, 0, 'আর্মারি এটিএম বুথ');
    registerClear(gunX, gunZ, 15);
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
    safeHouseSafePos: { x: shX + 5.6, y: shY + 0.2, z: shZ + 1.5 },
    safeHouseDoorId,
    depositPoints,
    policeStations,
    bankCenter: { x: bankX, z: bankZ },
    bankOfficerPos: { x: bankX, y: bankY + 0.2, z: bankZ + 0.4 },
    hospitalCenter: { x: hospX, y: hospY + 0.2, z: hospZ },
    hospitalReceptionPos: { x: hospX - 1.5, y: hospY + 0.2, z: hospZ + 3.0 },
    hospitalBedRespawnPos: { x: hospX - 7.2, y: hospY + 0.2, z: hospZ - 3.6, yaw: 0 },
    mobileShopPos: { x: mobX, y: mobY + 0.2, z: mobZ + 0.6 },
    gunShopPos: { x: gunX, y: gunY + 0.2, z: gunZ + 0.8 },
    atmPoints,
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

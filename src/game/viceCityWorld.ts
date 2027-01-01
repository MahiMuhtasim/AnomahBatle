import * as THREE from 'three';
import {
  createIndustrialCladdingPbr,
  createPlasterWallPbr,
  createUrbanFacadePbr,
} from './textures';
import { MapConfig, VehicleKind } from './types';
import { buildFiveStarHotel, FiveStarHotelData, HotelSuiteInfo } from './viceHotel';

export type { HotelSuiteInfo };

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
  trafficLoop?: number;
  trafficWpIndex?: number;
  cruiseSpeed?: number;
}

export interface ViceCityRuntimeData {
  safeHousePos: { x: number; y: number; z: number; yaw: number };
  safeHouseBedPos: { x: number; y: number; z: number };
  safeHouseSafePos: { x: number; y: number; z: number };
  safeHouseDoorId: number | null;
  safeHouseBackDoorId: number | null;
  safeHouseBackDoorPos: { x: number; y: number; z: number };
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
  safeHouseCookPos: { x: number; y: number; z: number };
  safeHouseDiningPos: { x: number; y: number; z: number };
  safeHouseShowerPos: { x: number; y: number; z: number };
  safeHouseKitchenFx: {
    flame: THREE.Mesh;
    steam: THREE.Mesh[];
    foodPlate: THREE.Group;
    pot: THREE.Mesh;
  } | null;
  safeHouseShowerFx: {
    drops: THREE.Mesh[];
    activeGlow: THREE.Mesh;
  } | null;
  hotelCenter: FiveStarHotelData['hotelCenter'];
  hotelReceptionPos: FiveStarHotelData['hotelReceptionPos'];
  hotelElevatorPos: FiveStarHotelData['hotelElevatorPos'];
  hotelFloorYs: FiveStarHotelData['hotelFloorYs'];
  hotelElevatorCar: FiveStarHotelData['hotelElevatorCar'];
  hotelSuites: HotelSuiteInfo[];
}

export interface DetailedVehicleRig {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlights: THREE.Mesh[];
  brakeLights: THREE.Mesh[];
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
  const brakeLights: THREE.Mesh[] = [];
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

    return { group, wheels, headlights, brakeLights, rotors };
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
    return { group, wheels, headlights, brakeLights, rotors };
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
    return { group, wheels, headlights, brakeLights, rotors };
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
    [-0.86, 0.86].forEach((bx) => {
      const bl = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.24, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x5c0c0c }),
      );
      bl.position.set(bx, 1.04, 2.55);
      group.add(bl);
      brakeLights.push(bl);
    });
    return { group, wheels, headlights, brakeLights, rotors };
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
    sirenBar.name = 'sirenBar';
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

  [-0.72, 0.72].forEach((bx) => {
    const bl = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.19, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x5c0c0c }),
    );
    bl.position.set(bx, isSport ? 1.02 : 1.06, 2.18);
    group.add(bl);
    brakeLights.push(bl);
  });

  return { group, wheels, headlights, brakeLights, rotors };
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
  const concMat = new THREE.MeshStandardMaterial({ color: 0xc2c7c9, roughness: 0.84 });
  const darkConc = new THREE.MeshStandardMaterial({ color: 0x52595e, roughness: 0.88 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.45, metalness: 0.1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebb944, roughness: 0.25, metalness: 0.78 });
  const cashGreenMat = new THREE.MeshStandardMaterial({ color: 0x2a854b, roughness: 0.65 });
  const neonPink = new THREE.MeshBasicMaterial({ color: 0xff5eb8 });
  const neonCyan = new THREE.MeshBasicMaterial({ color: 0x3ef0ff });
  const policeBlue = new THREE.MeshStandardMaterial({ color: 0x1d4d82, roughness: 0.55 });
  const beaconBlue = new THREE.MeshBasicMaterial({ color: 0x3399ff });
  const plazaPaveMat = new THREE.MeshStandardMaterial({ color: 0xaab0b5, roughness: 0.9 });
  const stripeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });

  // Helper: smooth quadratic curved road polyline
  const sampleQuadCurve = (
    p0: [number, number],
    pc: [number, number],
    p1: [number, number],
    steps = 14,
  ): Array<[number, number]> => {
    const out: Array<[number, number]> = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      out.push([
        u * u * p0[0] + 2 * u * t * pc[0] + t * t * p1[0],
        u * u * p0[1] + 2 * u * t * pc[1] + t * t * p1[1],
      ]);
    }
    return out;
  };

  // 1. Vice City Main Boulevards + Organic Curved Outer Ring Connectors
  envGroup.add(buildRoadFn([[-12, -238], [-12, 232]], 12.6, roadMat, curbMat, cfg, true));
  envGroup.add(buildRoadFn([[92, -232], [92, 232]], 11.4, roadMat, curbMat, cfg, true));
  envGroup.add(buildRoadFn([[-124, 52], [-124, 212]], 10.6, roadMat, curbMat, cfg, false));
  envGroup.add(buildRoadFn([[-220, 44], [-134, 44]], 11.6, roadMat, curbMat, cfg, false));
  envGroup.add(buildRoadFn([[-112, 44], [220, 44]], 11.6, roadMat, curbMat, cfg, false));
  envGroup.add(buildRoadFn([[-220, 122], [220, 122]], 11.4, roadMat, curbMat, cfg, false));
  envGroup.add(buildRoadFn([[-210, -114], [210, -114]], 10.6, roadMat, curbMat, cfg, false));

  // Curved Coastal & District Ring Roads (breaks up the rigid checkerboard!)
  envGroup.add(buildRoadFn(sampleQuadCurve([182, 44], [218, 84], [182, 122], 14), 10.2, roadMat, curbMat, cfg, false));
  envGroup.add(buildRoadFn(sampleQuadCurve([-188, 44], [-212, -38], [-186, -114], 16), 9.6, roadMat, curbMat, cfg, true));
  envGroup.add(buildRoadFn(sampleQuadCurve([-124, 188], [-192, 178], [-196, 122], 14), 9.8, roadMat, curbMat, cfg, false));
  envGroup.add(buildRoadFn(sampleQuadCurve([176, -114], [212, -34], [182, 44], 16), 9.6, roadMat, curbMat, cfg, true));

  // 1B. Grand Central Fountain Roundabout at (-124, 44) (clear of main traffic loops!)
  {
    const rbX = -124;
    const rbZ = 44;
    const rbY = rawHeightFn(rbX, rbZ, cfg);
    const rbGrp = new THREE.Group();
    rbGrp.position.set(rbX, rbY, rbZ);

    // Outer circular asphalt apron
    const ringGeo = new THREE.CylinderGeometry(16.8, 17.0, 0.24, 32);
    const ringMesh = new THREE.Mesh(ringGeo, roadMat);
    ringMesh.position.y = 0.08;
    ringMesh.receiveShadow = true;
    rbGrp.add(ringMesh);

    // Raised circular curb + manicured green island
    const curbIsland = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.48, 28), concMat);
    curbIsland.position.y = 0.26;
    curbIsland.receiveShadow = true;
    rbGrp.add(curbIsland);
    const grassCap = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 6.5, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: 0x3b8c52, roughness: 0.9 }),
    );
    grassCap.position.y = 0.5;
    rbGrp.add(grassCap);

    // Sculpted Tiered City Fountain + Golden Finial
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.0, 0.72, 20), marbleMat);
    basin.position.y = 0.85;
    const waterPool = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.0, 0.12, 20),
      new THREE.MeshStandardMaterial({ color: 0x22a6d4, roughness: 0.15, metalness: 0.25 }),
    );
    waterPool.position.y = 1.18;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 2.2, 12), marbleMat);
    pillar.position.y = 1.9;
    const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 0.7, 0.45, 16), marbleMat);
    upperBowl.position.y = 2.65;
    const goldTop = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), goldMat);
    goldTop.position.y = 3.25;
    rbGrp.add(basin, waterPool, pillar, upperBowl, goldTop);

    // Roundabout directional dashed ring stripes
    const dashGeo = new THREE.BoxGeometry(0.26, 0.04, 1.8);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dMesh = new THREE.Mesh(dashGeo, stripeWhiteMat);
      dMesh.position.set(Math.sin(a) * 11.8, 0.21, Math.cos(a) * 11.8);
      dMesh.rotation.y = a + Math.PI / 2;
      rbGrp.add(dMesh);
    }

    envGroup.add(rbGrp);
    obstacles.push({ minX: rbX - 7.1, maxX: rbX + 7.1, minZ: rbZ - 7.1, maxZ: rbZ + 7.1, topY: rbY + 3.4 });
    registerClear(rbX, rbZ, 19);
  }

  // 1C. Crisp Zebra Crosswalks at Major Downtown Intersections
  const addCrosswalk = (cx: number, cz: number, axis: 'x' | 'z', span = 10.6) => {
    const cy = rawHeightFn(cx, cz, cfg) + 0.185;
    const stripes = 6;
    for (let i = 0; i < stripes; i++) {
      const off = (i - (stripes - 1) * 0.5) * (span / stripes);
      const geo = axis === 'x' ? new THREE.PlaneGeometry(0.75, 2.7) : new THREE.PlaneGeometry(2.7, 0.75);
      geo.rotateX(-Math.PI / 2);
      const st = new THREE.Mesh(geo, stripeWhiteMat);
      st.position.set(axis === 'x' ? cx + off : cx, cy, axis === 'z' ? cz + off : cz);
      envGroup.add(st);
    }
  };
  [
    [-12, 44], [92, 44], [-12, 122], [92, 122], [-12, -114], [92, -114], [-124, 122],
  ].forEach(([ix, iz]) => {
    addCrosswalk(ix, iz - 8.2, 'x', 9.6);
    addCrosswalk(ix, iz + 8.2, 'x', 9.6);
    addCrosswalk(ix - 8.4, iz, 'z', 9.6);
    addCrosswalk(ix + 8.4, iz, 'z', 9.6);
  });

  // 1D. Wide Paved Urban Block Plazas (concrete metropolis base under downtown lots)
  [
    [-68, 80, 62, 54],
    [34, 80, 74, 54],
    [144, 80, 56, 54],
    [34, -68, 56, 38],
  ].forEach(([px, pz, pw, pd]) => {
    const py = rawHeightFn(px, pz, cfg);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.14, pd), plazaPaveMat);
    pad.position.set(px, py + 0.04, pz);
    pad.receiveShadow = true;
    envGroup.add(pad);
  });

  // 1E. Concrete Urban Canal Seawalls & Promenade Railings (leaves bridge & pier gaps open)
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3b444c, roughness: 0.55, metalness: 0.45 });
  for (let wx = -210; wx <= 210; wx += 14) {
    // Leave openings for the two main bridges & two marina piers
    if (Math.abs(wx + 12) < 12 || Math.abs(wx - 92) < 12 || Math.abs(wx + 58) < 8 || Math.abs(wx - 42) < 8) continue;
    const rz = riverZFn(wx, cfg);
    const halfCanal = cfg.riverWidth * 0.62;
    [-halfCanal, halfCanal].forEach((side) => {
      const sz = rz + side;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(14.2, 2.2, 1.15), concMat);
      wall.position.set(wx, cfg.waterY + 1.15, sz);
      wall.receiveShadow = true;
      envGroup.add(wall);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.14, 0.14), railMat);
      rail.position.set(wx, cfg.waterY + 2.9, sz);
      envGroup.add(rail);
    });
  }

  // 1F. Boulevard Streetlight Poles (tagged 'streetLampBulb' for Step 5 night illumination!) & Planters
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2f373e, roughness: 0.5, metalness: 0.6 });
  const lampBulbOffMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xffe4a0, emissiveIntensity: 0.18, roughness: 0.25 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2f7d47, roughness: 0.9 });
  const addStreetLight = (lx: number, lz: number, armDirX: number, armDirZ: number) => {
    const ly = rawHeightFn(lx, lz, cfg);
    if (ly < cfg.waterY + 1.0) return;
    const poleGrp = new THREE.Group();
    poleGrp.position.set(lx, ly + 0.2, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.2, 7), poleMat);
    pole.position.y = 3.1;
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(armDirX !== 0 ? 1.6 : 0.12, 0.12, armDirZ !== 0 ? 1.6 : 0.12), poleMat);
    arm.position.set(armDirX * 0.72, 6.15, armDirZ * 0.72);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), lampBulbOffMat);
    bulb.name = 'streetLampBulb';
    bulb.position.set(armDirX * 1.38, 6.02, armDirZ * 1.38);
    poleGrp.add(pole, arm, bulb);
    envGroup.add(poleGrp);
  };
  const addSidewalkPlanter = (px: number, pz: number) => {
    const py = rawHeightFn(px, pz, cfg);
    if (py < cfg.waterY + 1.0) return;
    const pg = new THREE.Group();
    pg.position.set(px, py + 0.22, pz);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 1.5), concMat);
    box.position.y = 0.3;
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), shrubMat);
    bush.position.y = 0.95;
    pg.add(box, bush);
    envGroup.add(pg);
  };

  for (let lz = -100; lz <= 180; lz += 34) {
    if (Math.abs(lz - 44) < 15 || Math.abs(lz - 122) < 15 || Math.abs(lz - riverZFn(-12, cfg)) < cfg.riverWidth + 10) continue;
    addStreetLight(-12 - 7.6, lz, 1, 0);
    addStreetLight(-12 + 7.6, lz, -1, 0);
    addStreetLight(92 - 7.6, lz, 1, 0);
    addStreetLight(92 + 7.6, lz, -1, 0);
    addSidewalkPlanter(-12 + 8.6, lz + 15);
    addSidewalkPlanter(92 - 8.6, lz + 15);
  }
  for (let lx = -96; lx <= 160; lx += 36) {
    if (Math.abs(lx + 12) < 15 || Math.abs(lx - 92) < 15 || Math.abs(lx + 124) < 18) continue;
    addStreetLight(lx, 44 - 7.2, 0, 1);
    addStreetLight(lx, 44 + 7.2, 0, -1);
    addStreetLight(lx, 122 - 7.2, 0, 1);
    addStreetLight(lx, 122 + 7.2, 0, -1);
  }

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
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.36, 15.6), goldMat);
    goldBand.position.set(dbX, dbY + 12.15, dbZ);
    envGroup.add(sign, goldBand);
    // Classical bank entrance marble columns flanking front doorway
    [-3.1, 3.1].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 4.3, 12), marbleMat);
      col.position.set(dbX + cx, dbY + 2.15, dbZ + 8.45);
      col.castShadow = true;
      envGroup.add(col);
    });
    depositPoints.push({ x: dbX, y: dbY + 0.2, z: dbZ, label: 'মেরিনা ব্যাংক কাউন্টারে টাকা জমা দিন' });
    buildAtmBooth(dbX - 11.2, dbZ + 8.6, 0, 'মেরিনা ব্যাংক এটিএম বুথ');
    registerClear(dbX, dbZ, 20);
  }

  // 4. PLAYER'S COLORFUL 2-STORY DUPLEX VILLA ("নিজের ডুপ্লেক্স বাড়ি") at (-68, 80)
  // Ground Floor: Porch, Drawing Room, Dining Room, Separate Kitchen (Cook -> Dine!), Staircase
  // Upper Floor: Master Bedroom (Bed + Almirah + Safe + Balcony), Attached Bathroom (Shower!), Reading Nook
  const shX = -68;
  const shZ = 80;
  const shY = rawHeightFn(shX, shZ, cfg);
  const duplexF1H = 4.2;
  const duplexF2H = 4.0;
  const duplexFloor2Y = shY + duplexF1H + 0.13;
  let safeHouseDoorId: number | null = null;
  let safeHouseBackDoorId: number | null = null;
  let safeHouseAlmirahDoors: { left: THREE.Group; right: THREE.Group } | null = null;
  let safeHouseKitchenFx: ViceCityRuntimeData['safeHouseKitchenFx'] = null;
  let safeHouseShowerFx: ViceCityRuntimeData['safeHouseShowerFx'] = null;
  {
    const w = 22;
    const d = 16;
    const totalH = duplexF1H + duplexF2H;
    const t = 0.38;
    const wallPbr = createPlasterWallPbr(maxAnisotropy, '#faf2e4');
    const extWallMat = new THREE.MeshStandardMaterial({ map: wallPbr.map, bumpMap: wallPbr.bumpMap, bumpScale: 0.14, roughness: 0.72 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc96c4c, roughness: 0.65 });
    const sageMat = new THREE.MeshStandardMaterial({ color: 0x6c9a82, roughness: 0.7 });
    const tealAccentMat = new THREE.MeshStandardMaterial({ color: 0x2c7a7b, roughness: 0.65 });
    const skyAccentMat = new THREE.MeshStandardMaterial({ color: 0x7aaed6, roughness: 0.7 });
    const creamFloorMat = new THREE.MeshStandardMaterial({ color: 0xe6dac6, roughness: 0.45 });
    const oakFloorMat = new THREE.MeshStandardMaterial({ color: 0xb08456, roughness: 0.58 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.62 });
    const doorWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b3d20, roughness: 0.58 });
    const warmGoldMat = new THREE.MeshStandardMaterial({ color: 0xd9a243, roughness: 0.3, metalness: 0.78 });
    const glassRailMat = new THREE.MeshStandardMaterial({ color: 0xaedcf2, transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0.4 });
    const winGlassMat = new THREE.MeshStandardMaterial({ color: 0xdaf1ff, emissive: 0xffd38a, emissiveIntensity: 0.22, transparent: true, opacity: 0.62, roughness: 0.12, metalness: 0.35 });
    const mintTileMat = new THREE.MeshStandardMaterial({ color: 0xd8f3ec, roughness: 0.35, metalness: 0.08 });
    const aquaTileMat = new THREE.MeshStandardMaterial({ color: 0xdaf0f8, roughness: 0.3, metalness: 0.1 });
    const whiteCeramicMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 });
    const graniteMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.35, metalness: 0.25 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.88 });
    const glowLampMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffb84d, emissiveIntensity: 0.85, roughness: 0.2 });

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
      return m;
    };

    const addHingedDoor = (
      doorId: number,
      hingeLx: number,
      hingeLy: number,
      hingeLz: number,
      width: number,
      height: number,
      axis: 'x' | 'z',
      openAngle: number,
      label: string,
      doubleLeaf = false,
    ) => {
      const hinge = new THREE.Group();
      hinge.position.set(hingeLx, hingeLy, hingeLz);
      const sx = axis === 'x' ? width - 0.08 : 0.14;
      const sz = axis === 'z' ? width - 0.08 : 0.14;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(sx, height, sz), doorWoodMat);
      if (axis === 'x') leaf.position.set(width * 0.5, height * 0.5, 0);
      else leaf.position.set(0, height * 0.5, width * 0.5);
      leaf.castShadow = true;
      hinge.add(leaf);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), warmGoldMat);
      if (axis === 'x') knob.position.set(doubleLeaf ? width - 0.3 : width - 0.25, height * 0.48, 0.1);
      else knob.position.set(0.1, height * 0.48, width - 0.25);
      hinge.add(knob);
      if (doubleLeaf && axis === 'x') {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.06, height - 0.2, 0.18), warmGoldMat);
        trim.position.set(width * 0.5, height * 0.5, 0);
        hinge.add(trim);
      }
      hg.add(hinge);

      const cx = axis === 'x' ? shX + hingeLx + width * 0.5 : shX + hingeLx;
      const cz = axis === 'z' ? shZ + hingeLz + width * 0.5 : shZ + hingeLz;
      const obIdx = obstacles.length;
      obstacles.push({
        minX: cx - (axis === 'x' ? width * 0.5 : 0.3),
        maxX: cx + (axis === 'x' ? width * 0.5 : 0.3),
        minZ: cz - (axis === 'z' ? width * 0.5 : 0.3),
        maxZ: cz + (axis === 'z' ? width * 0.5 : 0.3),
        minY: shY + hingeLy - 0.1,
        topY: shY + hingeLy + height + 0.15,
      });
      doors.push({
        id: doorId,
        x: cx,
        y: shY + hingeLy + height * 0.45,
        z: cz,
        hinge,
        open: false,
        angle: 0,
        openAngle,
        obstacleIndex: obIdx,
        label,
      });
    };

    const addWindowFrame = (lx: number, ly: number, lz: number, len: number, ht: number, axis: 'x' | 'z') => {
      const fThick = 0.16;
      const sx = axis === 'x' ? len : fThick;
      const sz = axis === 'z' ? len : fThick;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(sx, ht, sz), darkWoodMat);
      frame.position.set(lx, ly, lz);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'x' ? len - 0.28 : 0.22, ht - 0.28, axis === 'z' ? len - 0.28 : 0.22),
        winGlassMat,
      );
      glass.position.set(lx, ly, lz);
      hg.add(frame, glass);
    };

    // === 1. FLOOR SLABS, PORCH, BALCONY & ROOF ===
    // Ground floor slab + front veranda porch
    addW(0, 0.09, 0, w, 0.18, d, creamFloorMat, false);
    addW(0, 0.07, d * 0.5 + 1.3, w * 0.65, 0.14, 2.6, new THREE.MeshStandardMaterial({ color: 0xcabaa2, roughness: 0.72 }), false);
    // Veranda columns & warm lanterns
    [-6.6, -2.6, 2.6, 6.6].forEach((px) => {
      addW(px, 2.1, d * 0.5 + 2.35, 0.42, 4.1, 0.42, extWallMat, true);
      if (Math.abs(px) === 2.6) {
        const lan = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.28), glowLampMat);
        lan.position.set(px, 2.6, d * 0.5 + 2.08);
        hg.add(lan);
      }
    });
    // Decorative planter boxes flanking front entrance
    [-4.6, 4.6].forEach((px) => {
      addW(px, 0.38, d * 0.5 + 2.1, 2.2, 0.55, 0.7, terracottaMat, true);
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3b8c47, roughness: 0.85 }));
      bush.position.set(px, 0.85, d * 0.5 + 2.1);
      bush.scale.set(1.5, 0.75, 0.85);
      hg.add(bush);
    });

    // Upper floor slab with clean stairwell opening (x: +7.4..+10.6, z: -0.2..+6.4)
    addW(-1.8, duplexF1H, 0, 18.4, 0.26, d, oakFloorMat, false);
    walkableDecks.push({
      minX: shX - 11.0,
      maxX: shX + 7.4,
      minZ: shZ - 8.0,
      maxZ: shZ + 8.0,
      yStart: duplexFloor2Y,
      yEnd: duplexFloor2Y,
    });
    // NE upper landing slab connecting top of stairs to Bathroom & Bedroom corridor
    addW(9.1, duplexF1H, -4.1, 3.4, 0.26, 7.8, oakFloorMat, false);
    walkableDecks.push({
      minX: shX + 7.4,
      maxX: shX + 10.8,
      minZ: shZ - 8.0,
      maxZ: shZ - 0.2,
      yStart: duplexFloor2Y,
      yEnd: duplexFloor2Y,
    });
    // Front Balcony deck (accessible from Master Bedroom door on south wall)
    addW(-2.2, duplexF1H, d * 0.5 + 1.35, 14.8, 0.26, 2.7, new THREE.MeshStandardMaterial({ color: 0xc29b70, roughness: 0.6 }), false);
    walkableDecks.push({
      minX: shX - 9.6,
      maxX: shX + 5.2,
      minZ: shZ + 8.0,
      maxZ: shZ + 10.7,
      yStart: duplexFloor2Y,
      yEnd: duplexFloor2Y,
    });
    // Balcony glass railing & handrail
    addW(-2.2, duplexF1H + 0.58, d * 0.5 + 2.6, 14.8, 0.95, 0.1, glassRailMat, true);
    addW(-2.2, duplexF1H + 1.08, d * 0.5 + 2.6, 14.9, 0.1, 0.18, darkWoodMat, false);
    addW(-9.55, duplexF1H + 0.58, d * 0.5 + 1.35, 0.1, 0.95, 2.6, glassRailMat, true);
    addW(5.15, duplexF1H + 0.58, d * 0.5 + 1.35, 0.1, 0.95, 2.6, glassRailMat, true);

    // Decorative Roof + Terracotta Trim Bands + Parapet + Water Tank & Solar Panel
    addW(0, totalH + 0.22, 0, w + 1.2, 0.42, d + 1.2, extWallMat, false);
    addW(0, duplexF1H + 0.04, d * 0.5 + 0.22, w + 0.6, 0.36, 0.26, terracottaMat, false);
    addW(0, duplexF1H + 0.04, -d * 0.5 - 0.22, w + 0.6, 0.36, 0.26, terracottaMat, false);
    addW(0, totalH + 0.52, d * 0.5 + 0.35, w + 1.0, 0.55, 0.28, terracottaMat, false);
    addW(0, totalH + 0.52, -d * 0.5 - 0.35, w + 1.0, 0.55, 0.28, terracottaMat, false);
    addW(-w * 0.5 - 0.35, totalH + 0.52, 0, 0.28, 0.55, d + 1.0, sageMat, false);
    addW(w * 0.5 + 0.35, totalH + 0.52, 0, 0.28, 0.55, d + 1.0, sageMat, false);
    const roofTank = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.8, 12), new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.4 }));
    roofTank.position.set(7.5, totalH + 1.35, -4.5);
    const solarPanel = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 2.2), new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.22, metalness: 0.72 }));
    solarPanel.position.set(-4.5, totalH + 0.9, -2.5);
    solarPanel.rotation.x = 0.28;
    hg.add(roofTank, solarPanel);

    // === 2. OUTER WALLS (Ground & Upper) + WINDOWS ===
    // North outer wall: Upper floor full width + Ground floor split for 2nd exterior back door at x: +7.6..+9.8
    addW(0, duplexF1H + duplexF2H * 0.5, -d * 0.5, w, duplexF2H, t, extWallMat);
    addW(-1.7, duplexF1H * 0.5, -d * 0.5, 18.6, duplexF1H, t, extWallMat);
    addW(10.4, duplexF1H * 0.5, -d * 0.5, 1.2, duplexF1H, t, extWallMat);
    addW(8.7, duplexF1H - 0.48, -d * 0.5, 2.4, 0.96, t, terracottaMat);
    safeHouseBackDoorId = 9006;
    addHingedDoor(safeHouseBackDoorId, 7.6, 0.18, -d * 0.5, 2.2, 3.07, 'x', Math.PI * 0.58, 'পেছনের দরজা (ডুপ্লেক্স বাড়ি)');
    addW(8.7, 0.07, -d * 0.5 - 0.95, 2.8, 0.14, 1.9, new THREE.MeshStandardMaterial({ color: 0xcabaa2, roughness: 0.72 }), false);
    const backLantern = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.24), glowLampMat);
    backLantern.position.set(8.7, duplexF1H - 0.55, -d * 0.5 - 0.32);
    hg.add(backLantern);
    // West outer wall
    addW(-w * 0.5, totalH * 0.5, 0, t, totalH, d, extWallMat);
    // East outer wall
    addW(w * 0.5, totalH * 0.5, 0, t, totalH, d, extWallMat);

    // South Ground Wall with grand 3.0m Double-Leaf Entrance centered at x = 0
    addW(-6.25, duplexF1H * 0.5, d * 0.5, 9.5, duplexF1H, t, extWallMat);
    addW(6.25, duplexF1H * 0.5, d * 0.5, 9.5, duplexF1H, t, extWallMat);
    addW(0, duplexF1H - 0.38, d * 0.5, 3.2, 0.76, t, terracottaMat);
    safeHouseDoorId = 9001;
    addHingedDoor(safeHouseDoorId, -1.5, 0.18, d * 0.5, 3.0, 3.35, 'x', -Math.PI * 0.58, 'প্রধান দরজা (ডুপ্লেক্স বাড়ি)', true);

    // South Upper Wall with Balcony Doorway at x: -5.6..-3.2
    addW(-8.3, duplexF1H + duplexF2H * 0.5, d * 0.5, 5.4, duplexF2H, t, extWallMat);
    addW(3.9, duplexF1H + duplexF2H * 0.5, d * 0.5, 14.2, duplexF2H, t, extWallMat);
    addW(-4.4, duplexF1H + duplexF2H - 0.35, d * 0.5, 2.6, 0.7, t, sageMat);
    addHingedDoor(9005, -5.6, duplexF1H + 0.13, d * 0.5, 2.4, 3.1, 'x', -Math.PI * 0.55, 'ব্যালকনির দরজা');

    // Architectural Windows on all sides
    addWindowFrame(-6.2, 2.25, d * 0.5 + 0.22, 3.2, 1.8, 'x');
    addWindowFrame(6.2, 2.25, d * 0.5 + 0.22, 3.2, 1.8, 'x');
    addWindowFrame(3.2, duplexF1H + 2.15, d * 0.5 + 0.22, 3.6, 1.8, 'x');
    addWindowFrame(-11.2, 2.25, 3.8, 3.2, 1.8, 'z');
    addWindowFrame(-11.2, 2.25, -4.0, 3.0, 1.8, 'z');
    addWindowFrame(-11.2, duplexF1H + 2.15, -0.5, 3.8, 1.9, 'z');
    addWindowFrame(11.2, 2.25, 2.5, 2.8, 1.8, 'z');
    addWindowFrame(11.2, duplexF1H + 2.15, -3.5, 2.6, 1.6, 'z');
    addWindowFrame(-5.8, 2.25, -8.22, 3.2, 1.8, 'x');
    addWindowFrame(3.2, 2.25, -8.22, 2.6, 1.6, 'x');

    // Exterior colorful accent signboard above porch
    const nameSign = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 0.18), sageMat);
    nameSign.position.set(0, duplexF1H + 0.72, d * 0.5 + 2.5);
    hg.add(nameSign);

    // === 3. GROUND FLOOR ROOM PARTITIONS & DOORS ===
    // Decorative open archway pillars between Drawing Room (SW) and Dining Room (NW)
    addW(-10.5, duplexF1H * 0.5, 0.0, 0.55, duplexF1H, 0.55, terracottaMat);
    addW(-1.3, duplexF1H * 0.5, 0.0, 0.55, duplexF1H, 0.55, terracottaMat);
    addW(-5.9, duplexF1H - 0.35, 0.0, 9.6, 0.65, 0.42, darkWoodMat, false);

    // Kitchen Partition Walls (NE: x: -0.2..+6.8, z: -7.8..-0.2) with hinged door at z = -0.2 (x: +2.0..+4.2)
    addW(-0.2, duplexF1H * 0.5, -4.0, 0.28, duplexF1H, 7.6, extWallMat);
    addW(6.8, duplexF1H * 0.5, -4.0, 0.28, duplexF1H, 7.6, extWallMat);
    addW(0.9, duplexF1H * 0.5, -0.2, 2.2, duplexF1H, 0.28, extWallMat);
    addW(5.5, duplexF1H * 0.5, -0.2, 2.6, duplexF1H, 0.28, extWallMat);
    addW(3.1, duplexF1H - 0.45, -0.2, 2.4, 0.85, 0.28, extWallMat);
    addHingedDoor(9002, 2.0, 0.18, -0.2, 2.2, 3.05, 'x', -Math.PI * 0.58, 'কিচেনের দরজা');

    // === 4. GROUND FLOOR: DRAWING ROOM (ড্রয়িং রুম — SW) ===
    const drawAccent = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.4, 6.2), tealAccentMat);
    drawAccent.position.set(-10.75, 2.0, 3.8);
    const drawRug = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, 4.4), new THREE.MeshStandardMaterial({ color: 0xb9534f, roughness: 0.92 }));
    drawRug.position.set(-6.4, 0.2, 3.8);
    // TV Console & Big Glowing Smart TV on West wall
    const tvStand = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.68, 3.2), darkWoodMat);
    tvStand.position.set(-10.2, 0.52, 3.8);
    const tvScreen = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 2.6), new THREE.MeshStandardMaterial({ color: 0x164e63, emissive: 0x38bdf8, emissiveIntensity: 0.45, roughness: 0.18 }));
    tvScreen.position.set(-10.35, 1.8, 3.8);
    // Glass Coffee Table
    const cTableLeg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 1.6), darkWoodMat);
    cTableLeg.position.set(-7.1, 0.4, 3.8);
    const cTableTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 2.0), glassRailMat);
    cTableTop.position.set(-7.1, 0.64, 3.8);
    // L-Shaped Plush Sofa facing West TV
    const sofaMain = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 3.6), new THREE.MeshStandardMaterial({ color: 0xc24f42, roughness: 0.86 }));
    sofaMain.position.set(-4.6, 0.6, 3.8);
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 3.6), new THREE.MeshStandardMaterial({ color: 0x9b3b30, roughness: 0.86 }));
    sofaBack.position.set(-4.15, 0.92, 3.8);
    const sofaWing = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 1.1), new THREE.MeshStandardMaterial({ color: 0xc24f42, roughness: 0.86 }));
    sofaWing.position.set(-5.8, 0.6, 6.0);
    // Floor lamp & indoor plant
    const fLampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 1.85, 8), warmGoldMat);
    fLampPole.position.set(-9.6, 1.1, 6.5);
    const fLampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.4, 10), glowLampMat);
    fLampShade.position.set(-9.6, 2.15, 6.5);
    const potBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.55, 10), terracottaMat);
    potBase.position.set(-2.3, 0.45, 6.8);
    const potPlant = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2f7a3e, roughness: 0.8 }));
    potPlant.position.set(-2.3, 1.12, 6.8);
    hg.add(drawAccent, drawRug, tvStand, tvScreen, cTableLeg, cTableTop, sofaMain, sofaBack, sofaWing, fLampPole, fLampShade, potBase, potPlant);

    // === 5. GROUND FLOOR: DINING ROOM (ডাইনিং রুম — NW) ===
    const diningAccent = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.2, 0.12), sageMat);
    diningAccent.position.set(-5.6, 1.9, -7.72);
    const diningRug = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.04, 3.8), new THREE.MeshStandardMaterial({ color: 0xd9a760, roughness: 0.9 }));
    diningRug.position.set(-5.8, 0.2, -4.0);
    const dTableTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.75), oakFloorMat);
    dTableTop.position.set(-5.8, 1.0, -4.0);
    const dTableLeg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.82, 0.55), darkWoodMat);
    dTableLeg.position.set(-7.0, 0.58, -4.0);
    const dTableLeg2 = dTableLeg.clone();
    dTableLeg2.position.set(-4.6, 0.58, -4.0);
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x2f6f68, roughness: 0.78 });
    [[-6.7, -5.25], [-4.9, -5.25], [-6.7, -2.75], [-4.9, -2.75]].forEach(([cx, cz]) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.68), chairMat);
      seat.position.set(cx, 0.62, cz);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.1), chairMat);
      back.position.set(cx, 0.98, cz < -4 ? cz - 0.29 : cz + 0.29);
      hg.add(seat, back);
    });
    // Fruit bowl on table + Hanging chandelier
    const fruitBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.16, 10), whiteCeramicMat);
    fruitBowl.position.set(-5.8, 1.15, -4.0);
    const chandRod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), warmGoldMat);
    chandRod.position.set(-5.8, 3.65, -4.0);
    const chandOrb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), glowLampMat);
    chandOrb.position.set(-5.8, 3.12, -4.0);
    // Cooked Meal Plate (shown automatically after cooking during Eat phase!)
    const foodPlate = new THREE.Group();
    foodPlate.position.set(-5.8, 1.1, -3.55);
    const plateMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.05, 14), whiteCeramicMat);
    const riceMound = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }));
    riceMound.scale.set(1, 0.55, 1);
    riceMound.position.y = 0.06;
    const curryDot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.6 }));
    curryDot.position.set(0.09, 0.09, 0.04);
    foodPlate.add(plateMesh, riceMound, curryDot);
    foodPlate.visible = false;
    hg.add(diningAccent, diningRug, dTableTop, dTableLeg, dTableLeg2, fruitBowl, chandRod, chandOrb, foodPlate);

    // === 6. GROUND FLOOR: KITCHEN (কিচেন — NE) WITH ANIMATED FLAME & STEAM ===
    const kFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.05, 7.6), mintTileMat);
    kFloor.position.set(3.3, 0.2, -4.0);
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.55, 1.05), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.6 }));
    fridge.position.set(0.95, 1.45, -6.95);
    const kCounterN = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.08, 1.15), graniteMat);
    kCounterN.position.set(4.1, 0.72, -6.95);
    const kCounterE = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.08, 4.2), graniteMat);
    kCounterE.position.set(6.0, 0.72, -4.3);
    const upperCab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 0.6), sageMat);
    upperCab.position.set(4.1, 2.85, -7.25);
    const sinkBowl = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.65), chromeMat);
    sinkBowl.position.set(5.95, 1.28, -4.2);
    // Gas Stove + Cooking Pot + Flame + Steam
    const stoveBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.9), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.7 }));
    stoveBase.position.set(3.4, 1.28, -6.9);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.38, 14), new THREE.MeshStandardMaterial({ color: 0xd94832, roughness: 0.34, metalness: 0.45 }));
    pot.position.set(3.4, 1.54, -6.9);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.28, 10),
      new THREE.MeshBasicMaterial({ color: 0xff7b1f, transparent: true, opacity: 0.9 }),
    );
    flame.position.set(3.4, 1.38, -6.9);
    flame.visible = false;
    const steam: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.14 + i * 0.03, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }),
      );
      puff.position.set(3.4, 1.85 + i * 0.28, -6.9);
      puff.visible = false;
      hg.add(puff);
      steam.push(puff);
    }
    safeHouseKitchenFx = { flame, steam, foodPlate, pot };
    hg.add(kFloor, fridge, kCounterN, kCounterE, upperCab, sinkBowl, stoveBase, pot, flame);

    // === 7. WIDE WOODEN STAIRCASE (East side: x: +7.4..+10.4, z: +6.4 up to -0.2) ===
    const stairSteps = 16;
    for (let i = 0; i < stairSteps; i++) {
      const t = i / stairSteps;
      const stepY = 0.18 + t * (duplexF1H - 0.05);
      const stepZ = 6.4 - t * 6.6;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 0.52), oakFloorMat);
      tread.position.set(8.9, stepY + 0.08, stepZ);
      tread.castShadow = true;
      tread.receiveShadow = true;
      hg.add(tread);
    }
    // Smooth sloped walkable deck matching staircase direction (minZ = top, maxZ = bottom)
    walkableDecks.push({
      minX: shX + 7.2,
      maxX: shX + 10.6,
      minZ: shZ - 0.6,
      maxZ: shZ + 6.6,
      yStart: duplexFloor2Y,
      yEnd: shY + 0.18,
      slopeAxis: 'z',
    });
    // Glass stair guard rail along upstairs opening
    addW(7.35, duplexF1H + 0.58, 3.1, 0.1, 0.95, 6.6, glassRailMat, true);
    addW(9.1, duplexF1H + 0.58, 6.4, 3.4, 0.95, 0.1, glassRailMat, true);

    // === 8. UPPER FLOOR ROOM PARTITIONS & DOORS ===
    // Master Bedroom Wall (x = 0.0, doorway at z: +0.2..+2.2)
    addW(0.0, duplexF1H + duplexF2H * 0.5, -3.9, 0.28, duplexF2H, 8.2, extWallMat);
    addW(0.0, duplexF1H + duplexF2H * 0.5, 5.1, 0.28, duplexF2H, 5.8, extWallMat);
    addW(0.0, duplexF1H + duplexF2H - 0.45, 1.2, 0.28, 0.9, 2.1, extWallMat);
    addHingedDoor(9003, 0.0, duplexF1H + 0.13, 0.2, 2.0, 2.95, 'z', -Math.PI * 0.58, 'বেডরুমের দরজা');

    // Upstairs Bathroom (x: +0.2..+6.8, z: -7.8..-2.4, straight corridor z: -2.4..-0.2 from stairs!)
    addW(3.5, duplexF1H + duplexF2H * 0.5, -2.4, 6.6, duplexF2H, 0.26, aquaTileMat);
    addW(6.8, duplexF1H + duplexF2H * 0.5, -6.1, 0.26, duplexF2H, 3.4, aquaTileMat);
    addW(6.8, duplexF1H + duplexF2H - 0.45, -3.4, 0.26, 0.9, 2.1, aquaTileMat);
    addHingedDoor(9004, 6.8, duplexF1H + 0.13, -4.4, 2.0, 2.95, 'z', Math.PI * 0.56, 'বাথরুমের দরজা');

    // === 9. UPPER FLOOR: MASTER BEDROOM (বেডরুম — West) ===
    const bedAccent = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.4, 7.6), skyAccentMat);
    bedAccent.position.set(-10.72, duplexF1H + 2.0, -0.8);
    const bedRug = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.04, 4.8), new THREE.MeshStandardMaterial({ color: 0xe2c6c9, roughness: 0.92 }));
    bedRug.position.set(-6.0, duplexF1H + 0.15, -0.8);
    // King-size upholstered bed
    const bedLx = -6.8;
    const bedLz = -0.8;
    const bedHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.55, 3.2), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
    bedHead.position.set(bedLx - 1.55, duplexF1H + 0.9, bedLz);
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.45, 3.0), darkWoodMat);
    bedFrame.position.set(bedLx, duplexF1H + 0.35, bedLz);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.32, 2.8), whiteCeramicMat);
    mattress.position.set(bedLx, duplexF1H + 0.68, bedLz);
    const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 1.1), whiteCeramicMat);
    pillow1.position.set(bedLx - 1.0, duplexF1H + 0.9, bedLz - 0.68);
    const pillow2 = pillow1.clone();
    pillow2.position.set(bedLx - 1.0, duplexF1H + 0.9, bedLz + 0.68);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.18, 2.84), new THREE.MeshStandardMaterial({ color: 0xa63a50, roughness: 0.88 }));
    blanket.position.set(bedLx + 0.45, duplexF1H + 0.86, bedLz);
    // Twin Nightstands + Lamps
    [-2.0, 2.0].forEach((dz) => {
      const ns = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.68, 0.72), darkWoodMat);
      ns.position.set(bedLx - 1.1, duplexF1H + 0.46, bedLz + dz);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.32, 10), glowLampMat);
      shade.position.set(bedLx - 1.1, duplexF1H + 1.02, bedLz + dz);
      hg.add(ns, shade);
    });
    // Sunset wall art above bed
    const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 2.0), warmGoldMat);
    artFrame.position.set(-10.65, duplexF1H + 2.55, -0.8);
    const artCanvas = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 1.8), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.25 }));
    artCanvas.position.set(-10.63, duplexF1H + 2.55, -0.8);

    // Wooden Almirah / Wardrobe (with animated double doors for morning cutscene) along North wall
    const almirahBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 0.92), darkWoodMat);
    almirahBody.position.set(-2.4, duplexF1H + 1.42, -6.9);
    const almirahCavity = new THREE.Mesh(new THREE.BoxGeometry(1.92, 2.3, 0.14), new THREE.MeshStandardMaterial({ color: 0x2a180d, roughness: 0.85 }));
    almirahCavity.position.set(-2.4, duplexF1H + 1.42, -6.42);
    const shirt1 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.65, 10), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 }));
    shirt1.position.set(-2.72, duplexF1H + 1.78, -6.58);
    shirt1.scale.set(1.2, 1, 0.5);
    const shirt2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.65, 10), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 }));
    shirt2.position.set(-2.08, duplexF1H + 1.78, -6.58);
    shirt2.scale.set(1.2, 1, 0.5);
    const almirahLeftHinge = new THREE.Group();
    almirahLeftHinge.position.set(-3.36, duplexF1H + 1.42, -6.42);
    const aDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.35, 0.08), doorWoodMat);
    aDoorL.position.set(0.47, 0, 0);
    almirahLeftHinge.add(aDoorL);
    const almirahRightHinge = new THREE.Group();
    almirahRightHinge.position.set(-1.44, duplexF1H + 1.42, -6.42);
    const aDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.35, 0.08), doorWoodMat);
    aDoorR.position.set(-0.47, 0, 0);
    almirahRightHinge.add(aDoorR);
    safeHouseAlmirahDoors = { left: almirahLeftHinge, right: almirahRightHinge };

    // Cash Safe Box securely inside Bedroom SW corner
    const safeBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.55, 1.0), graniteMat);
    safeBox.position.set(-9.4, duplexF1H + 0.9, 5.4);
    const safeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 12), warmGoldMat);
    safeDial.rotation.x = Math.PI / 2;
    safeDial.position.set(-9.4, duplexF1H + 1.0, 4.86);
    hg.add(bedAccent, bedRug, bedHead, bedFrame, mattress, pillow1, pillow2, blanket, artFrame, artCanvas, almirahBody, almirahCavity, shirt1, shirt2, almirahLeftHinge, almirahRightHinge, safeBox, safeDial);

    // === 10. UPPER FLOOR: ATTACHED BATHROOM (বাথরুম — NE) WITH ANIMATED RAIN SHOWER ===
    const bathFloor = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.05, 5.2), aquaTileMat);
    bathFloor.position.set(3.4, duplexF1H + 0.15, -5.0);
    const basinPed = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.85, 10), whiteCeramicMat);
    basinPed.position.set(3.6, duplexF1H + 0.56, -6.9);
    const basinBowl = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.56), whiteCeramicMat);
    basinBowl.position.set(3.6, duplexF1H + 1.0, -6.9);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.88, 0.06), new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.05, metalness: 0.92 }));
    mirror.position.set(3.6, duplexF1H + 1.72, -7.65);
    const wcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.44, 12), whiteCeramicMat);
    wcBase.position.set(5.4, duplexF1H + 0.36, -6.6);
    const wcTank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.22), whiteCeramicMat);
    wcTank.position.set(5.4, duplexF1H + 0.72, -7.1);
    // Glass Rain-Shower Cabin in NW corner of bathroom
    const showerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 1.9), glassRailMat);
    showerGlass.position.set(2.55, duplexF1H + 1.32, -6.3);
    const showerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.2, 8), chromeMat);
    showerPipe.position.set(1.2, duplexF1H + 1.25, -7.2);
    const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), chromeMat);
    showerHead.position.set(1.48, duplexF1H + 2.35, -6.8);
    const activeGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.7, 0.04, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 }),
    );
    activeGlow.position.set(1.5, duplexF1H + 0.19, -6.6);
    activeGlow.visible = false;
    const drops: THREE.Mesh[] = [];
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 14; i++) {
      const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 6), dropMat);
      dr.position.set(1.25 + (i % 4) * 0.16, duplexF1H + 0.6 + (i % 5) * 0.35, -7.0 + Math.floor(i / 4) * 0.16);
      dr.visible = false;
      hg.add(dr);
      drops.push(dr);
    }
    safeHouseShowerFx = { drops, activeGlow };
    hg.add(bathFloor, basinPed, basinBowl, mirror, wcBase, wcTank, showerGlass, showerPipe, showerHead, activeGlow);

    // === 11. UPPER FLOOR: READING NOOK / HALLWAY (SE) ===
    const nookRug = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 3.8), new THREE.MeshStandardMaterial({ color: 0x5c8b78, roughness: 0.9 }));
    nookRug.position.set(3.4, duplexF1H + 0.15, 3.6);
    const bookshelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 0.55), darkWoodMat);
    bookshelf.position.set(3.4, duplexF1H + 1.25, 7.2);
    const armchair = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.82, 1.0), new THREE.MeshStandardMaterial({ color: 0xd98a2b, roughness: 0.85 }));
    armchair.position.set(2.8, duplexF1H + 0.55, 3.6);
    hg.add(nookRug, bookshelf, armchair);

    envGroup.add(hg);
    interiors.push({
      minX: shX - w * 0.5,
      maxX: shX + w * 0.5,
      minZ: shZ - d * 0.5,
      maxZ: shZ + d * 0.5,
      floorY: shY,
      roofY: shY + totalH,
      centerX: shX,
      centerZ: shZ,
    });
    depositPoints.push({ x: shX - 9.4, y: duplexFloor2Y, z: shZ + 5.4, label: 'বেডরুমের সিন্দুক (পিন ও ক্যাশ)' });
    buildAtmBooth(shX + 12.8, shZ + 9.2, 0, 'নিরাপদ এলাকার এটিএম');
    registerClear(shX, shZ, 23);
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
    const redBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    redBeacon.position.set((px as number) + 1.6, py + 9.0, pz as number);
    const stationSign = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 0.28), new THREE.MeshBasicMaterial({ color: 0x2563eb }));
    stationSign.position.set(px as number, py + 4.95, (pz as number) + 7.5);
    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.4, 6), concMat);
    flagPole.position.set((px as number) - 6.8, py + 3.2, (pz as number) + 9.2);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 0.08), new THREE.MeshStandardMaterial({ color: 0x1d4d82, roughness: 0.7 }));
    flag.position.set((px as number) - 5.9, py + 5.7, (pz as number) + 9.2);
    envGroup.add(beacon, redBeacon, stationSign, flagPole, flag);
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

  // 8A. FULL 5-STORY FIVE-STAR LUXURY HOTEL ("ওশান ভিউ গ্র্যান্ড ৫-স্টার হোটেল") at (-156, 78)
  const hotelData = buildFiveStarHotel(
    envGroup,
    obstacles,
    interiors,
    doors,
    walkableDecks,
    npcSpawns,
    interiorLootPoints,
    -156,
    78,
    rawHeightFn(-156, 78, cfg),
  );
  registerClear(-156, 78, 25);

  [
    [-156, 156, 18, 15, 5, mCyan, 'বিচ রেসিডেন্স'],
    [-156, -148, 20, 16, 6, mWarm, 'পাম প্লাজা'],
    [34, -148, 20, 16, 6, mCyan, 'স্কাইলাইন টাওয়ার'],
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

  // 8B. FULL 2-STORY ENTERABLE LUXURY SHOPPING MALL ("সানসেট মল") at (-162, 10)
  // Atrium with fountain, 4 colorful boutiques (Fashion, Electronics, Cafe, Jewelers),
  // walkable sloped escalator/stairs to Floor 2 gallery with glass balustrades!
  {
    const mx = -162;
    const mz = 10;
    const my = rawHeightFn(mx, mz, cfg);
    const mw = 28;
    const md = 20;
    const f1H = 4.6;
    const f2H = 4.4;
    const totalH = f1H + f2H;
    const mallGrp = new THREE.Group();
    mallGrp.position.set(mx, my, mz);

    const wallCream = new THREE.MeshStandardMaterial({ color: 0xf6efe6, roughness: 0.65 });
    const wallTeal = new THREE.MeshStandardMaterial({ color: 0x246a73, roughness: 0.55 });
    const trimDark = new THREE.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.45, metalness: 0.5 });
    const atriumGlass = new THREE.MeshStandardMaterial({
      color: 0x7ec8e3,
      emissive: 0xffe4a8,
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.44,
      roughness: 0.12,
    });
    const mallFloorMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.38, metalness: 0.08 });
    const mallTileAlt = new THREE.MeshStandardMaterial({ color: 0xcbd5dc, roughness: 0.36 });

    const addBox = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, mat: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      mesh.position.set(lx, ly, lz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mallGrp.add(mesh);
      return mesh;
    };

    // Paved outdoor front plaza apron
    const mallApron = new THREE.Mesh(new THREE.BoxGeometry(mw + 10, 0.14, md + 10), plazaPaveMat);
    mallApron.position.set(0, 0.05, 1.5);
    mallApron.receiveShadow = true;
    mallGrp.add(mallApron);

    // Checkerboard Marble Atrium Ground Floor
    const gFloor = addBox(0, 0.09, 0, mw, 0.18, md, mallFloorMat);
    gFloor.castShadow = false;
    for (let ix = -10; ix <= 10; ix += 4) {
      for (let iz = -6; iz <= 6; iz += 4) {
        if ((ix + iz) % 8 === 0) {
          const tile = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.02, 3.8), mallTileAlt);
          tile.position.set(ix, 0.19, iz);
          mallGrp.add(tile);
        }
      }
    }

    // Outer walls (wide 6.4m grand open entrance facing South +Z)
    const wt = 0.5;
    const doorW = 6.4;
    const sideW = (mw - doorW) * 0.5;
    addBox(0, totalH * 0.5, -md * 0.5, mw, totalH, wt, wallCream); // North back
    addBox(-mw * 0.5, totalH * 0.5, 0, wt, totalH, md, wallCream); // West
    addBox(mw * 0.5, totalH * 0.5, 0, wt, totalH, md, wallCream); // East
    addBox(-mw * 0.5 + sideW * 0.5, totalH * 0.5, md * 0.5, sideW, totalH, wt, wallCream); // Front left
    addBox(mw * 0.5 - sideW * 0.5, totalH * 0.5, md * 0.5, sideW, totalH, wt, wallCream); // Front right
    addBox(0, f1H + f2H * 0.5, md * 0.5, doorW, f2H, 0.2, atriumGlass); // Panoramic upper glass curtain wall

    // Front grand portico canopy + columns + glowing neon fascia sign
    addBox(0, f1H - 0.15, md * 0.5 + 2.1, mw + 1.2, 0.42, 4.0, wallTeal);
    [-doorW * 0.5 - 0.3, doorW * 0.5 + 0.3].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, f1H, 10), marbleMat);
      col.position.set(cx, f1H * 0.5, md * 0.5 + 3.4);
      col.castShadow = true;
      mallGrp.add(col);
    });
    const mallSignBack = addBox(0, totalH + 0.9, md * 0.5 + 0.35, 13.5, 1.55, 0.35, trimDark);
    mallSignBack.castShadow = false;
    const mallNeonTop = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.3, 0.18), neonPink);
    mallNeonTop.position.set(0, totalH + 1.45, md * 0.5 + 0.56);
    const mallNeonBot = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.3, 0.18), neonCyan);
    mallNeonBot.position.set(0, totalH + 0.35, md * 0.5 + 0.56);
    mallGrp.add(mallNeonTop, mallNeonBot);

    // Side & front upper glass display windows (tagged 'nightWindow')
    [-9.5, 9.5].forEach((wx) => {
      const wPane = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.8, 0.16), atriumGlass);
      wPane.name = 'nightWindow';
      wPane.position.set(wx, 2.2, md * 0.5 + 0.28);
      mallGrp.add(wPane);
      const uPane = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 0.16), atriumGlass);
      uPane.name = 'nightWindow';
      uPane.position.set(wx, f1H + 2.2, md * 0.5 + 0.28);
      mallGrp.add(uPane);
    });

    // Central Atrium Raised Planter Fountain
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.6, 16), marbleMat);
    fBase.position.set(0, 0.48, 2.2);
    const fPool = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x22b8cf, roughness: 0.12 }));
    fPool.position.set(0, 0.78, 2.2);
    const fSculpt = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), goldMat);
    fSculpt.position.set(0, 1.65, 2.2);
    mallGrp.add(fBase, fPool, fSculpt);

    // 4 Colorful Ground-Floor Boutique Counters (Fashion, Electronics, Cafe, Jewelers)
    const boutiques: Array<[number, number, number, number]> = [
      [-9.2, -5.2, 0xe85d9e, 0], // Fashion Pink
      [9.2, -5.2, 0x3b82f6, 1],  // Electronics Blue
      [-9.2, 2.6, 0xd97706, 2],  // Cafe Amber
      [9.2, 2.6, 0x10b981, 3],   // Jewelers Emerald
    ];
    boutiques.forEach(([bx, bz, accentHex, idx]) => {
      const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.2 });
      const counter = addBox(bx, 0.7, bz, 5.4, 1.05, 1.2, marbleMat);
      counter.receiveShadow = true;
      const glassTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 1.05), atriumGlass);
      glassTop.position.set(bx, 1.38, bz);
      mallGrp.add(glassTop);
      const backShelf = addBox(bx, 1.85, bz - (bz < 0 ? 2.6 : -2.6), 5.6, 2.8, 0.65, accentMat);
      backShelf.castShadow = false;
      const shopBar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 0.25), new THREE.MeshBasicMaterial({ color: accentHex }));
      shopBar.position.set(bx, 3.6, bz + (bz < 0 ? 0.6 : -0.6));
      mallGrp.add(shopBar);

      // Spawn vendor NPC behind each boutique counter
      npcSpawns.push({
        x: mx + bx,
        z: mz + bz + (bz < 0 ? -1.4 : 1.4),
        y: my + 0.18,
        gender: idx % 2 === 0 ? 'female' : 'male',
        name: idx === 0 ? 'ফ্যাশন ম্যানেজার' : idx === 1 ? 'গ্যাজেট বিক্রেতা' : idx === 2 ? 'ক্যাফে বারিস্তা' : 'জুয়েলার্স ম্যানেজার',
        role: 'vendor',
      });
    });

    // Central Sloped Walkable Staircase / Escalator to Floor 2 Mezzanine Gallery
    const stX = 0;
    const stSteps = 12;
    for (let i = 0; i < stSteps; i++) {
      const frac = i / stSteps;
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.36, 0.68), trimDark);
      step.position.set(stX, 0.2 + frac * f1H, -2.0 - frac * 5.8);
      mallGrp.add(step);
    }
    walkableDecks.push({
      minX: mx - 1.75,
      maxX: mx + 1.75,
      minZ: mz - 8.2,
      maxZ: mz - 1.6,
      yStart: my + f1H + 0.14,
      yEnd: my + 0.18,
      slopeAxis: 'z',
    });

    // Second-Floor Mezzanine Gallery with open front atrium view & glass safety railings
    const deckY = f1H;
    addBox(0, deckY, -6.2, mw - 1.0, 0.28, 7.0, mallFloorMat); // North gallery
    addBox(-9.5, deckY, 2.8, 8.2, 0.28, 12.2, mallFloorMat); // West wing
    addBox(9.5, deckY, 2.8, 8.2, 0.28, 12.2, mallFloorMat);  // East wing
    // Walkable Floor 2 decks
    walkableDecks.push({ minX: mx - mw * 0.5 + 0.4, maxX: mx + mw * 0.5 - 0.4, minZ: mz - 9.7, maxZ: mz - 2.7, yStart: my + f1H + 0.14, yEnd: my + f1H + 0.14 });
    walkableDecks.push({ minX: mx - 13.6, maxX: mx - 5.4, minZ: mz - 3.3, maxZ: mz + 8.9, yStart: my + f1H + 0.14, yEnd: my + f1H + 0.14 });
    walkableDecks.push({ minX: mx + 5.4, maxX: mx + 13.6, minZ: mz - 3.3, maxZ: mz + 8.9, yStart: my + f1H + 0.14, yEnd: my + f1H + 0.14 });

    // Atrium glass guardrails along Floor 2 overlooks
    const addRail = (rx: number, rz: number, sx: number, sz: number) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.95, sz), atriumGlass);
      r.position.set(rx, deckY + 0.62, rz);
      mallGrp.add(r);
    };
    addRail(-4.6, -2.7, 3.6, 0.1);
    addRail(4.6, -2.7, 3.6, 0.1);
    addRail(-5.4, 2.8, 0.1, 11.4);
    addRail(5.4, 2.8, 0.1, 11.4);

    // Roof Slab + Parapet Rim (flat roof allows helicopter landing!)
    addBox(0, totalH + 0.2, 0, mw + 0.6, 0.4, md + 0.6, concMat);
    addBox(0, totalH + 0.85, md * 0.5, mw + 0.6, 0.9, 0.35, wallTeal);
    addBox(0, totalH + 0.85, -md * 0.5, mw + 0.6, 0.9, 0.35, wallTeal);
    addBox(-mw * 0.5, totalH + 0.85, 0, 0.35, 0.9, md + 0.6, wallTeal);
    addBox(mw * 0.5, totalH + 0.85, 0, 0.35, 0.9, md + 0.6, wallTeal);

    envGroup.add(mallGrp);

    // Exterior wall collision boxes + solid roof slab for helicopters
    obstacles.push({ minX: mx - mw * 0.5, maxX: mx + mw * 0.5, minZ: mz - md * 0.5 - wt * 0.5, maxZ: mz - md * 0.5 + wt * 0.5, topY: my + totalH });
    obstacles.push({ minX: mx - mw * 0.5 - wt * 0.5, maxX: mx - mw * 0.5 + wt * 0.5, minZ: mz - md * 0.5, maxZ: mz + md * 0.5, topY: my + totalH });
    obstacles.push({ minX: mx + mw * 0.5 - wt * 0.5, maxX: mx + mw * 0.5 + wt * 0.5, minZ: mz - md * 0.5, maxZ: mz + md * 0.5, topY: my + totalH });
    obstacles.push({ minX: mx - mw * 0.5, maxX: mx - mw * 0.5 + sideW, minZ: mz + md * 0.5 - wt * 0.5, maxZ: mz + md * 0.5 + wt * 0.5, topY: my + totalH });
    obstacles.push({ minX: mx + mw * 0.5 - sideW, maxX: mx + mw * 0.5, minZ: mz + md * 0.5 - wt * 0.5, maxZ: mz + md * 0.5 + wt * 0.5, topY: my + totalH });
    obstacles.push({ minX: mx - mw * 0.5, maxX: mx + mw * 0.5, minZ: mz - md * 0.5, maxZ: mz + md * 0.5, minY: my + totalH - 0.1, topY: my + totalH + 0.4 });
    // Central fountain collision box
    obstacles.push({ minX: mx - 2.2, maxX: mx + 2.2, minZ: mz + 0.0, maxZ: mz + 4.4, topY: my + 1.8 });

    interiors.push({ minX: mx - mw * 0.5, maxX: mx + mw * 0.5, minZ: mz - md * 0.5, maxZ: mz + md * 0.5, floorY: my, roofY: my + totalH, centerX: mx, centerZ: mz });
    interiorLootPoints.push({ x: mx, y: my + f1H + 0.2, z: mz - 6.5, label: 'সানসেট মল (২য় তলা)' });
    registerClear(mx, mz, 26);
  }

  // 9. Bustling Sidewalk, Mall, Plaza & Promenade Male/Female Citizens (34 lively pedestrians!)
  const citizenSpots: Array<[number, number, number?]> = [
    // South & North edges of Downtown Ave (z = 44)
    [-26, 52.5], [-48, 52.5], [-84, 52.5], [4, 52.5], [38, 52.5], [68, 52.5], [116, 52.5], [148, 52.5],
    [-42, 35.5], [18, 35.5], [56, 35.5], [122, 35.5],
    // Central NS Boulevard sidewalks (x = -12)
    [-20.5, 68], [-20.5, 96], [-3.5, 76], [-3.5, 102], [-20.5, -88], [-3.5, -94],
    // East Boulevard sidewalks (x = 92)
    [83.5, 68], [83.5, 96], [100.5, 64], [100.5, 104], [83.5, -90],
    // South Ave sidewalks (z = 122) & North Ave sidewalks (z = -114)
    [-26, 113.5], [18, 113.5], [62, 113.5], [118, 130.5], [-34, -105.5], [42, -105.5],
    // Fountain Roundabout plaza (-124, 44)
    [-112, 32], [-136, 54],
    // Sunset Mall shoppers (ground floor & Floor 2 overlook)
    [-159, 13.5], [-166, 9.5], [-162, 3.8, rawHeightFn(-162, 10, cfg) + 4.74],
  ];
  citizenSpots.forEach(([cx, cz, cy], idx) => {
    const isFemale = idx % 2 === 0;
    npcSpawns.push({
      x: cx,
      z: cz,
      y: cy,
      gender: isFemale ? 'female' : 'male',
      name: isFemale ? FEMALE_NAMES[(idx >> 1) % FEMALE_NAMES.length] : MALE_NAMES[(idx >> 1) % MALE_NAMES.length],
      role: 'citizen',
    });
  });

  // 10. Parked & AI Traffic Vehicles cruising two-way right-hand city boulevard lanes (all hijackable!)
  // Loop 0 (Inner Counter-Clockwise, right-hand lane) — stored in trafficWaypoints[0..3]
  // Loop 1 (Outer Clockwise, opposite right-hand lane) — stored in trafficWaypoints[4..7]
  const trafficWaypoints = [
    // Loop 0: North on x=-12 -> East on z=-114 -> South on x=92 -> West on z=122
    { x: -9.3, z: -111.3 },
    { x: 89.3, z: -111.3 },
    { x: 89.3, z: 119.3 },
    { x: -9.3, z: 119.3 },
    // Loop 1: South on x=-12 -> East on z=122 -> North on x=92 -> West on z=-114
    { x: -14.7, z: 124.7 },
    { x: 94.7, z: 124.7 },
    { x: 94.7, z: -116.7 },
    { x: -14.7, z: -116.7 },
  ];
  // Inner Loop (6 vehicles)
  vehicleSpawns.push({ kind: 'sport', x: -9.3, z: 95, yaw: 0, paintHex: 0xd9383a, aiTraffic: true, trafficLoop: 0, trafficWpIndex: 0, cruiseSpeed: 12.2 });
  vehicleSpawns.push({ kind: 'sedan', x: -9.3, z: 18, yaw: 0, paintHex: 0x3b7dd8, aiTraffic: true, trafficLoop: 0, trafficWpIndex: 0, cruiseSpeed: 10.4 });
  vehicleSpawns.push({ kind: 'sedan', x: 42, z: -111.3, yaw: -Math.PI * 0.5, paintHex: 0xf59e0b, aiTraffic: true, trafficLoop: 0, trafficWpIndex: 1, cruiseSpeed: 9.8 });
  vehicleSpawns.push({ kind: 'police_car', x: 89.3, z: -68, yaw: Math.PI, paintHex: 0xf2f4f7, aiTraffic: true, trafficLoop: 0, trafficWpIndex: 2, cruiseSpeed: 11.5 });
  vehicleSpawns.push({ kind: 'sedan', x: 89.3, z: 55, yaw: Math.PI, paintHex: 0x64748b, aiTraffic: true, trafficLoop: 0, trafficWpIndex: 2, cruiseSpeed: 9.6 });
  vehicleSpawns.push({ kind: 'sport', x: 44, z: 119.3, yaw: Math.PI * 0.5, paintHex: 0x10b981, aiTraffic: true, trafficLoop: 0, trafficWpIndex: 3, cruiseSpeed: 12.6 });
  // Outer Opposite Loop (6 vehicles)
  vehicleSpawns.push({ kind: 'sedan', x: -14.7, z: 50, yaw: Math.PI, paintHex: 0xe3a832, aiTraffic: true, trafficLoop: 1, trafficWpIndex: 0, cruiseSpeed: 9.2 });
  vehicleSpawns.push({ kind: 'sport', x: 18, z: 124.7, yaw: -Math.PI * 0.5, paintHex: 0x8b5cf6, aiTraffic: true, trafficLoop: 1, trafficWpIndex: 1, cruiseSpeed: 11.8 });
  vehicleSpawns.push({ kind: 'sedan', x: 72, z: 124.7, yaw: -Math.PI * 0.5, paintHex: 0xe11d48, aiTraffic: true, trafficLoop: 1, trafficWpIndex: 1, cruiseSpeed: 9.0 });
  vehicleSpawns.push({ kind: 'ambulance', x: 94.7, z: 8, yaw: 0, paintHex: 0xf4f7fb, aiTraffic: true, trafficLoop: 1, trafficWpIndex: 2, cruiseSpeed: 11.0 });
  vehicleSpawns.push({ kind: 'sedan', x: 94.7, z: -84, yaw: 0, paintHex: 0x06b6d4, aiTraffic: true, trafficLoop: 1, trafficWpIndex: 2, cruiseSpeed: 10.2 });
  vehicleSpawns.push({ kind: 'sport', x: 35, z: -116.7, yaw: Math.PI * 0.5, paintHex: 0x2ea86f, aiTraffic: true, trafficLoop: 1, trafficWpIndex: 3, cruiseSpeed: 12.0 });
  // Parked getaway cars near Safe House & Central Bank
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
    safeHousePos: { x: shX - 1.0, y: shY + 0.18, z: shZ + 4.8, yaw: 0 },
    safeHouseBedPos: { x: shX - 6.8, y: duplexFloor2Y, z: shZ - 0.8 },
    safeHouseSafePos: { x: shX - 9.4, y: duplexFloor2Y, z: shZ + 5.4 },
    safeHouseDoorId,
    safeHouseBackDoorId,
    safeHouseBackDoorPos: { x: shX + 8.7, y: shY + 0.18, z: shZ - 8.9 },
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
    safeHouseWardrobePos: { x: shX - 2.4, y: duplexFloor2Y, z: shZ - 5.4 },
    safeHouseAlmirahDoors,
    safeHouseCookPos: { x: shX + 3.4, y: shY + 0.18, z: shZ - 5.5 },
    safeHouseDiningPos: { x: shX - 5.8, y: shY + 0.18, z: shZ - 2.75 },
    safeHouseShowerPos: { x: shX + 1.5, y: duplexFloor2Y, z: shZ - 6.4 },
    safeHouseKitchenFx,
    safeHouseShowerFx,
    ...hotelData,
  };
}

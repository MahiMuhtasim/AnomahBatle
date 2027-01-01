import * as THREE from 'three';
import type {
  ViceDoor,
  ViceInterior,
  ViceNpcSpawn,
  ViceObstacle,
  ViceWalkableDeck,
} from './viceCityWorld';

export interface HotelSuiteInfo {
  roomNo: string;
  floor: 2 | 3 | 4;
  tier: 'standard' | 'deluxe' | 'vip';
  price: number;
  label: string;
  doorId: number;
  centerX: number;
  floorY: number;
  centerZ: number;
  bedPos: { x: number; y: number; z: number; yaw: number };
  sofaPos: { x: number; y: number; z: number; yaw: number };
  wardrobePos: { x: number; y: number; z: number };
  showerPos: { x: number; y: number; z: number };
  tvPos: { x: number; y: number; z: number };
  tvMesh: THREE.Mesh;
  showerFx: { drops: THREE.Mesh[]; activeGlow: THREE.Mesh };
}

export interface FiveStarHotelData {
  hotelCenter: { x: number; y: number; z: number };
  hotelReceptionPos: { x: number; y: number; z: number };
  hotelElevatorPos: { x: number; y: number; z: number };
  hotelFloorYs: number[];
  hotelElevatorCar: THREE.Group;
  hotelSuites: HotelSuiteInfo[];
}

export function buildFiveStarHotel(
  envGroup: THREE.Group,
  obstacles: ViceObstacle[],
  interiors: ViceInterior[],
  doors: ViceDoor[],
  walkableDecks: ViceWalkableDeck[],
  npcSpawns: ViceNpcSpawn[],
  interiorLootPoints: Array<{ x: number; y: number; z: number; label: string }>,
  hx: number,
  hz: number,
  hy: number,
): FiveStarHotelData {
  const hw = 30;
  const hd = 22;
  const f1H = 4.6;
  const fH = 4.2;
  const roofRelY = f1H + fH * 3; // 17.2m above ground
  const floorYs = [
    hy + 0.18,
    hy + f1H + 0.14,
    hy + f1H + fH + 0.14,
    hy + f1H + fH * 2 + 0.14,
    hy + roofRelY + 0.16,
  ];

  const hg = new THREE.Group();
  hg.position.set(hx, hy, hz);

  // Shared high-craft PBR materials (reused across all 5 floors & 12 suites for crisp FPS)
  const marbleCreamMat = new THREE.MeshStandardMaterial({ color: 0xf4ede2, roughness: 0.3, metalness: 0.08 });
  const marbleDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.32, metalness: 0.12 });
  const extCreamMat = new THREE.MeshStandardMaterial({ color: 0xf6efe5, roughness: 0.52, metalness: 0.06 });
  const facadeTrimMat = new THREE.MeshStandardMaterial({ color: 0x2a2422, roughness: 0.4, metalness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab34b, roughness: 0.24, metalness: 0.85 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.18, metalness: 0.9 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b2a19, roughness: 0.52 });
  const mahoganyMat = new THREE.MeshStandardMaterial({ color: 0x6b2824, roughness: 0.48 });
  const lobbyCarpetMat = new THREE.MeshStandardMaterial({ color: 0x8c1d35, roughness: 0.88 });
  const lobbyGoldCarpetMat = new THREE.MeshStandardMaterial({ color: 0xc28e3a, roughness: 0.82 });
  const nightGlassMat = new THREE.MeshStandardMaterial({
    color: 0xaadff7,
    emissive: 0xffd594,
    emissiveIntensity: 0.26,
    transparent: true,
    opacity: 0.58,
    roughness: 0.1,
    metalness: 0.4,
  });
  const frostedGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdcf4ff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.1,
    transparent: true,
    opacity: 0.52,
    roughness: 0.35,
    metalness: 0.15,
  });
  const clearRailGlassMat = new THREE.MeshStandardMaterial({
    color: 0x99d9f2,
    transparent: true,
    opacity: 0.35,
    roughness: 0.08,
    metalness: 0.35,
  });
  const whiteCeramicMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.28 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcce8f8, roughness: 0.05, metalness: 0.94 });
  const warmGlowMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffc66e, emissiveIntensity: 0.95, roughness: 0.2 });
  const neonPinkMat = new THREE.MeshBasicMaterial({ color: 0xff5eb8 });
  const neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x3ef0ff });
  const neonGoldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const greenLeafMat = new THREE.MeshStandardMaterial({ color: 0x2f8549, roughness: 0.8 });
  const poolWaterMat = new THREE.MeshStandardMaterial({
    color: 0x14b8d4,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.28,
    roughness: 0.1,
    metalness: 0.25,
    transparent: true,
    opacity: 0.86,
  });

  // Theme palettes for Floors 2 (Standard), 3 (Deluxe), 4 (Royal VIP)
  const tierThemes = [
    {
      tier: 'standard' as const,
      price: 600,
      label: 'স্ট্যান্ডার্ড স্যুইট',
      accentMat: new THREE.MeshStandardMaterial({ color: 0xc0395b, roughness: 0.65 }),
      bedSheetMat: new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.8 }),
      rugMat: new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.92 }),
      sofaMat: new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.82 }),
      ledMat: new THREE.MeshStandardMaterial({ color: 0xff80ab, emissive: 0xff4081, emissiveIntensity: 0.85 }),
      petalHex: 0xf43f5e,
    },
    {
      tier: 'deluxe' as const,
      price: 1000,
      label: 'ডিলাক্স স্যুইট',
      accentMat: new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.6 }),
      bedSheetMat: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.78 }),
      rugMat: new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: 0.92 }),
      sofaMat: new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8 }),
      ledMat: new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 0.85 }),
      petalHex: 0xfbbf24,
    },
    {
      tier: 'vip' as const,
      price: 1600,
      label: 'রয়্যাল ভিআইপি স্যুইট',
      accentMat: new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.56 }),
      bedSheetMat: new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.75 }),
      rugMat: new THREE.MeshStandardMaterial({ color: 0xe9d5ff, roughness: 0.9 }),
      sofaMat: new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.78 }),
      ledMat: new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.9 }),
      petalHex: 0xe879f9,
    },
  ];

  // Shared geometries for floral, lamps & props
  const vaseGeo = new THREE.CylinderGeometry(0.14, 0.1, 0.28, 8);
  const bloomGeo = new THREE.SphereGeometry(0.11, 7, 6);
  const petalGeo = new THREE.BoxGeometry(0.14, 0.02, 0.14);
  const lampShadeGeo = new THREE.CylinderGeometry(0.16, 0.24, 0.28, 10);
  const lampStemGeo = new THREE.CylinderGeometry(0.035, 0.09, 0.25, 8);
  const dropGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.22, 6);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 });

  const addBox = (
    lx: number,
    ly: number,
    lz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    col = true,
    castShadow = true,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(lx, ly, lz);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    hg.add(m);
    if (col) {
      obstacles.push({
        minX: hx + lx - sx * 0.5,
        maxX: hx + lx + sx * 0.5,
        minZ: hz + lz - sz * 0.5,
        maxZ: hz + lz + sz * 0.5,
        minY: hy + ly - sy * 0.5,
        topY: hy + ly + sy * 0.5,
      });
    }
    return m;
  };

  const addDoor = (
    doorId: number,
    hingeLx: number,
    hingeLy: number,
    hingeLz: number,
    width: number,
    height: number,
    axis: 'x' | 'z',
    openAngle: number,
    label: string,
  ) => {
    const hinge = new THREE.Group();
    hinge.position.set(hingeLx, hingeLy, hingeLz);
    const sx = axis === 'x' ? width - 0.08 : 0.14;
    const sz = axis === 'z' ? width - 0.08 : 0.14;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(sx, height, sz), mahoganyMat);
    if (axis === 'x') leaf.position.set(width * 0.5, height * 0.5, 0);
    else leaf.position.set(0, height * 0.5, width * 0.5);
    hinge.add(leaf);
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'x' ? 0.5 : 0.16, 0.22, axis === 'z' ? 0.5 : 0.16),
      goldMat,
    );
    if (axis === 'x') plaque.position.set(width * 0.5, height * 0.7, 0);
    else plaque.position.set(0, height * 0.7, width * 0.5);
    hinge.add(plaque);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), goldMat);
    if (axis === 'x') knob.position.set(width - 0.24, height * 0.46, 0.09);
    else knob.position.set(0.09, height * 0.46, width - 0.24);
    hinge.add(knob);
    hg.add(hinge);

    const cx = axis === 'x' ? hx + hingeLx + width * 0.5 : hx + hingeLx;
    const cz = axis === 'z' ? hz + hingeLz + width * 0.5 : hz + hingeLz;
    const obIdx = obstacles.length;
    obstacles.push({
      minX: cx - (axis === 'x' ? width * 0.5 : 0.28),
      maxX: cx + (axis === 'x' ? width * 0.5 : 0.28),
      minZ: cz - (axis === 'z' ? width * 0.5 : 0.28),
      maxZ: cz + (axis === 'z' ? width * 0.5 : 0.28),
      minY: hy + hingeLy - 0.1,
      topY: hy + hingeLy + height + 0.12,
    });
    doors.push({
      id: doorId,
      x: cx,
      y: hy + hingeLy + height * 0.45,
      z: cz,
      hinge,
      open: false,
      angle: 0,
      openAngle,
      obstacleIndex: obIdx,
      label,
    });
  };

  const addFlowerVase = (lx: number, ly: number, lz: number, petalHex: number) => {
    const vase = new THREE.Mesh(vaseGeo, whiteCeramicMat);
    vase.position.set(lx, ly + 0.14, lz);
    hg.add(vase);
    const petalMat = new THREE.MeshStandardMaterial({ color: petalHex, roughness: 0.55 });
    const leaf = new THREE.Mesh(bloomGeo, greenLeafMat);
    leaf.position.set(lx, ly + 0.3, lz);
    leaf.scale.set(1.2, 0.7, 1.2);
    hg.add(leaf);
    [[-0.08, 0.39, -0.05], [0.08, 0.41, 0.04], [0, 0.44, -0.06]].forEach(([dx, dy, dz]) => {
      const fl = new THREE.Mesh(bloomGeo, petalMat);
      fl.position.set(lx + dx, ly + dy, lz + dz);
      hg.add(fl);
    });
  };

  // === 1. ARRIVAL PLAZA, GRAND PORTE-COCHERE & EXTERIOR FACADE BANDS ===
  addBox(0, 0.05, 1.8, hw + 6, 0.1, hd + 7, new THREE.MeshStandardMaterial({ color: 0xd5ccc0, roughness: 0.8 }), false, false);
  // Porte-cochere drive canopy at front entrance (South +Z)
  addBox(0, f1H - 0.15, hd * 0.5 + 2.4, 11.0, 0.36, 4.6, facadeTrimMat, false);
  addBox(0, f1H + 0.1, hd * 0.5 + 4.6, 11.2, 0.24, 0.24, goldMat, false);
  [-4.6, 4.6].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, f1H, 12), marbleCreamMat);
    col.position.set(cx, f1H * 0.5, hd * 0.5 + 4.2);
    col.castShadow = true;
    hg.add(col);
    // Decorative gold-trimmed entrance palm planters
    addBox(cx * 1.45, 0.35, hd * 0.5 + 3.6, 1.5, 0.7, 1.5, marbleDarkMat, true);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.5, 8), darkWoodMat);
    trunk.position.set(cx * 1.45, 1.4, hd * 0.5 + 3.6);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), greenLeafMat);
    crown.position.set(cx * 1.45, 2.35, hd * 0.5 + 3.6);
    hg.add(trunk, crown);
  });

  // Grand 5-Star Marquee Sign & Illuminated Stars
  addBox(0, f1H + 1.05, hd * 0.5 + 0.35, 12.6, 1.45, 0.38, facadeTrimMat, false);
  addBox(0, f1H + 1.65, hd * 0.5 + 0.56, 12.0, 0.22, 0.14, neonGoldMat, false, false);
  addBox(0, f1H + 0.45, hd * 0.5 + 0.56, 12.0, 0.22, 0.14, neonCyanMat, false, false);
  for (let s = -2; s <= 2; s++) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), neonGoldMat);
    star.position.set(s * 1.45, f1H + 1.05, hd * 0.5 + 0.62);
    hg.add(star);
  }
  // Crown penthouse neon halo at roof parapet
  addBox(0, roofRelY + 1.35, hd * 0.5 + 0.25, hw + 0.6, 0.28, 0.2, neonPinkMat, false, false);
  addBox(0, roofRelY + 1.35, -hd * 0.5 - 0.25, hw + 0.6, 0.28, 0.2, neonCyanMat, false, false);

  // Exterior Architectural Floor Slabs & Band Cornices (Floors 2..5)
  const wt = 0.42;
  for (let fl = 0; fl < 4; fl++) {
    const base = fl === 0 ? 0 : f1H + (fl - 1) * fH;
    const h = fl === 0 ? f1H : fH;
    const yc = base + h * 0.5;
    // South wall (Ground floor has wide 6.4m grand open entrance; upper floors have glass curtain windows)
    if (fl === 0) {
      const sideW = (hw - 6.4) * 0.5; // 11.8
      addBox(-hw * 0.5 + sideW * 0.5, yc, hd * 0.5, sideW, h, wt, extCreamMat);
      addBox(hw * 0.5 - sideW * 0.5, yc, hd * 0.5, sideW, h, wt, extCreamMat);
      addBox(0, f1H - 0.5, hd * 0.5, 6.4, 1.0, wt, facadeTrimMat);
    } else {
      addBox(0, yc, hd * 0.5, hw, h, wt, extCreamMat);
    }
    // North, West, East outer walls
    addBox(0, yc, -hd * 0.5, hw, h, wt, extCreamMat);
    addBox(-hw * 0.5, yc, 0, wt, h, hd, extCreamMat);
    addBox(hw * 0.5, yc, 0, wt, h, hd, extCreamMat);

    // Architectural cornice bands & panoramic 'nightWindow' glass panels
    addBox(0, base + h, 0, hw + 0.65, 0.22, hd + 0.65, facadeTrimMat, false);
    [-10, -3.5, 3.5, 10].forEach((wx) => {
      if (fl === 0 && Math.abs(wx) < 4) return;
      const winS = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 0.16), nightGlassMat);
      winS.name = 'nightWindow';
      winS.position.set(wx, base + h * 0.52, hd * 0.5 + 0.22);
      const winN = winS.clone();
      winN.name = 'nightWindow';
      winN.position.set(wx, base + h * 0.52, -hd * 0.5 - 0.22);
      hg.add(winS, winN);
    });
    [-6.2, 6.2].forEach((wz) => {
      const winW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 4.4), nightGlassMat);
      winW.name = 'nightWindow';
      winW.position.set(-hw * 0.5 - 0.22, base + h * 0.52, wz);
      const winE = winW.clone();
      winE.name = 'nightWindow';
      winE.position.set(hw * 0.5 + 0.22, base + h * 0.52, wz);
      hg.add(winW, winE);
    });
  }

  // === 2. GROUND FLOOR LOBBY, RECEPTION DESK & LOUNGE (Floor 1) ===
  addBox(0, 0.09, 0, hw, 0.18, hd, marbleCreamMat, false, false);
  // Checkerboard marble diamonds + red VIP carpet runner
  for (let ix = -12; ix <= 8; ix += 4) {
    for (let iz = -8; iz <= 8; iz += 4) {
      if ((ix + iz) % 8 === 0) {
        addBox(ix, 0.19, iz, 1.9, 0.02, 1.9, marbleDarkMat, false, false);
      }
    }
  }
  addBox(0, 0.195, 3.8, 4.2, 0.03, 13.6, lobbyCarpetMat, false, false);
  addBox(0, 0.2, 3.8, 3.6, 0.02, 13.2, lobbyGoldCarpetMat, false, false);

  // Grand Crystal Lobby Chandelier
  const chanRod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), goldMat);
  chanRod.position.set(0, f1H - 0.55, 2.2);
  const chanRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.09, 8, 22), warmGlowMat);
  chanRing1.rotation.x = Math.PI * 0.5;
  chanRing1.position.set(0, f1H - 1.05, 2.2);
  const chanRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 8, 18), goldMat);
  chanRing2.rotation.x = Math.PI * 0.5;
  chanRing2.position.set(0, f1H - 1.35, 2.2);
  hg.add(chanRod, chanRing1, chanRing2);

  // Reception Desk (West Lobby: lx = -8.6, lz = -3.4)
  addBox(-8.6, 0.72, -3.4, 6.2, 1.15, 1.2, marbleDarkMat);
  addBox(-8.6, 1.32, -3.4, 6.4, 0.1, 1.32, goldMat, false);
  addBox(-8.6, 2.4, -7.8, 5.4, 2.2, 0.18, mahoganyMat, false);
  addBox(-8.6, 2.4, -7.65, 4.6, 1.4, 0.08, neonGoldMat, false, false);
  // Reception terminal monitors & bell
  [-10.1, -7.1].forEach((mx) => {
    addBox(mx, 1.65, -3.4, 0.75, 0.48, 0.08, graniteMat, false);
    addBox(mx, 1.65, -3.34, 0.66, 0.38, 0.04, neonCyanMat, false, false);
  });
  addFlowerVase(-8.6, 1.37, -3.15, 0xf43f5e);
  npcSpawns.push({ x: hx - 8.6, z: hz - 4.7, y: floorYs[0], gender: 'female', name: 'রিসেপশনিস্ট সাদিয়া', role: 'manager' });

  // Lobby Lounge Seating & Espresso Bar (West-South & East-South)
  addBox(-8.6, 0.55, 5.2, 4.2, 0.75, 1.3, tierThemes[0].sofaMat);
  addBox(-8.6, 0.5, 7.6, 2.4, 0.45, 1.3, marbleCreamMat);
  addFlowerVase(-8.6, 0.73, 7.6, 0xfbbf24);
  // East Lobby Espresso & Welcome Counter
  addBox(4.8, 0.7, 6.8, 1.3, 1.1, 5.2, mahoganyMat);
  addBox(4.8, 1.28, 6.8, 1.4, 0.08, 5.4, goldMat, false);
  npcSpawns.push({ x: hx + 6.3, z: hz + 6.8, y: floorYs[0], gender: 'male', name: 'হোটেল বারিস্তা', role: 'vendor' });

  // === 3. SCENIC GLASS ELEVATOR CORE + ANIMATED CAR + SWITCHBACK STAIRS (Floors 1..5) ===
  // Elevator shaft centered at lx = +7.0, lz = -3.8 (3.0m x 3.0m), doorway opens South (lz = -2.3) onto Elevator Hall!
  addBox(5.5, roofRelY * 0.5, -3.8, 0.24, roofRelY, 3.0, frostedGlassMat);
  addBox(8.5, roofRelY * 0.5, -3.8, 0.24, roofRelY, 3.0, frostedGlassMat);
  addBox(7.0, roofRelY * 0.5, -5.3, 3.0, roofRelY, 0.24, facadeTrimMat);
  // Elevator Door Frame columns & Brass Call Console on every floor
  for (let fl = 0; fl < 5; fl++) {
    const fy = fl === 0 ? 0 : fl === 4 ? roofRelY : f1H + (fl - 1) * fH;
    addBox(5.85, fy + 1.5, -2.3, 0.6, 3.0, 0.2, goldMat);
    addBox(8.15, fy + 1.5, -2.3, 0.6, 3.0, 0.2, goldMat);
    addBox(7.0, fy + 3.4, -2.3, 3.0, 0.8, 0.22, facadeTrimMat, false);
    // Glowing call button pad
    const btnPad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 0.08), neonGoldMat);
    btnPad.position.set(8.35, fy + 1.45, -2.16);
    hg.add(btnPad);
  }
  // Animated Elevator Car Cabin (moves vertically between hotelFloorYs!)
  const hotelElevatorCar = new THREE.Group();
  hotelElevatorCar.position.set(hx + 7.0, floorYs[0], hz - 3.8);
  const carFloor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 2.6), marbleDarkMat);
  carFloor.position.y = 0.07;
  const carCeil = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.6), warmGlowMat);
  carCeil.position.y = 2.95;
  const carBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.8, 0.1), goldMat);
  carBack.position.set(0, 1.45, -1.22);
  hotelElevatorCar.add(carFloor, carCeil, carBack);
  envGroup.add(hotelElevatorCar);

  // Switchback Grand Staircases:
  // Stair A (Floor 1->2 & Floor 3->4): lx = +13.1, runs lz = +5.2 (bottom) -> -5.2 (top)
  // Stair B (Floor 2->3 & Floor 4->5): lx = +10.2, runs lz = -5.2 (bottom) -> +5.2 (top)
  const buildStairFlight = (
    lx: number,
    zStart: number,
    zEnd: number,
    yLow: number,
    yHigh: number,
  ) => {
    const steps = 14;
    const stepDepth = Math.abs(zEnd - zStart) / steps + 0.12;
    for (let s = 0; s < steps; s++) {
      const frac = s / steps;
      const sy = yLow + frac * (yHigh - yLow);
      const sz = zStart + frac * (zEnd - zStart);
      const tread = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.18, stepDepth), marbleCreamMat);
      tread.position.set(lx, sy + 0.09, sz);
      tread.castShadow = true;
      tread.receiveShadow = true;
      hg.add(tread);
    }
    const minZ = Math.min(zStart, zEnd);
    const maxZ = Math.max(zStart, zEnd);
    // Walkable slope: if ascending as Z decreases (zStart > zEnd), yStart (at minZ) = hy + yHigh!
    const yAtMinZ = zEnd < zStart ? hy + yHigh : hy + yLow;
    const yAtMaxZ = zEnd < zStart ? hy + yLow : hy + yHigh;
    walkableDecks.push({
      minX: hx + lx - 1.35,
      maxX: hx + lx + 1.35,
      minZ: hz + minZ - 0.35,
      maxZ: hz + maxZ + 0.35,
      yStart: yAtMinZ,
      yEnd: yAtMaxZ,
      slopeAxis: 'z',
    });
  };
  buildStairFlight(13.1, 5.2, -5.2, 0.18, f1H + 0.14);
  buildStairFlight(10.2, -5.2, 5.2, f1H + 0.14, f1H + fH + 0.14);
  buildStairFlight(13.1, 5.2, -5.2, f1H + fH + 0.14, f1H + fH * 2 + 0.14);
  buildStairFlight(10.2, -5.2, 5.2, f1H + fH * 2 + 0.14, roofRelY + 0.16);

  // === 4. GUEST FLOORS 2, 3, 4 (12 COLORFUL LUXURY SUITES: 201..404) ===
  const hotelSuites: HotelSuiteInfo[] = [];

  for (let fl = 2; fl <= 4; fl++) {
    const baseY = f1H + (fl - 2) * fH;
    const worldFloorY = hy + baseY + 0.14;
    const theme = tierThemes[fl - 2];
    const stairAOpen = fl === 2 || fl === 4;

    // Floor slabs for Guest Wing + Elevator Lobby + Stair Landings (leaving ONLY the incoming stair cutout open!)
    addBox(-3.0, baseY, 0, 23.6, 0.28, hd - 0.4, marbleCreamMat, false, false);
    walkableDecks.push({ minX: hx - 14.8, maxX: hx + 8.8, minZ: hz - 10.8, maxZ: hz + 10.8, yStart: worldFloorY, yEnd: worldFloorY });
    // Stairwell landings: North (-10.8..-5.2) & South (+5.2..+10.8) always solid
    addBox(11.7, baseY, -8.0, 5.8, 0.28, 5.6, marbleCreamMat, false, false);
    addBox(11.7, baseY, 8.0, 5.8, 0.28, 5.6, marbleCreamMat, false, false);
    walkableDecks.push({ minX: hx + 8.8, maxX: hx + 14.6, minZ: hz - 10.8, maxZ: hz - 5.2, yStart: worldFloorY, yEnd: worldFloorY });
    walkableDecks.push({ minX: hx + 8.8, maxX: hx + 14.6, minZ: hz + 5.2, maxZ: hz + 10.8, yStart: worldFloorY, yEnd: worldFloorY });
    if (stairAOpen) {
      // Stair B side solid (lx: +8.8..+11.7), Stair A side open
      addBox(10.25, baseY, 0, 2.9, 0.28, 10.4, marbleCreamMat, false, false);
      walkableDecks.push({ minX: hx + 8.8, maxX: hx + 11.7, minZ: hz - 5.2, maxZ: hz + 5.2, yStart: worldFloorY, yEnd: worldFloorY });
      // Glass guard rail along Stair A cutout
      addBox(11.72, baseY + 0.65, 0, 0.08, 1.0, 10.2, clearRailGlassMat, true, false);
    } else {
      // Stair A side solid (lx: +11.7..+14.6), Stair B side open
      addBox(13.15, baseY, 0, 2.9, 0.28, 10.4, marbleCreamMat, false, false);
      walkableDecks.push({ minX: hx + 11.7, maxX: hx + 14.6, minZ: hz - 5.2, maxZ: hz + 5.2, yStart: worldFloorY, yEnd: worldFloorY });
      addBox(11.68, baseY + 0.65, 0, 0.08, 1.0, 10.2, clearRailGlassMat, true, false);
    }

    // Central Hallway Carpet & LED Ceiling Strips
    addBox(-4.6, baseY + 0.16, 0, 19.6, 0.03, 2.6, lobbyCarpetMat, false, false);
    addBox(-4.6, baseY + fH - 0.22, 0, 18.8, 0.08, 0.3, theme.ledMat, false, false);

    // Suite Corridor Walls along lz = +1.6 (South suites) & lz = -1.6 (North suites)
    // West Suite Doors at lx: -10.5..-8.5, East Suite Doors at lx: -0.7..+1.3
    const buildCorridorWallWithTwoDoors = (zLine: number) => {
      // Segments: [-14.8..-10.5]=4.3, [-8.5..-0.7]=7.8, [+1.3..+5.0]=3.7
      addBox(-12.65, baseY + fH * 0.5, zLine, 4.3, fH, 0.24, extCreamMat);
      addBox(-4.6, baseY + fH * 0.5, zLine, 7.8, fH, 0.24, extCreamMat);
      addBox(3.15, baseY + fH * 0.5, zLine, 3.7, fH, 0.24, extCreamMat);
      // Door lintels
      addBox(-9.5, baseY + fH - 0.55, zLine, 2.0, 1.1, 0.24, theme.accentMat);
      addBox(0.3, baseY + fH - 0.55, zLine, 2.0, 1.1, 0.24, theme.accentMat);
    };
    buildCorridorWallWithTwoDoors(1.6);
    buildCorridorWallWithTwoDoors(-1.6);
    // Dividing wall between West & East suites (lx = -4.8)
    addBox(-4.8, baseY + fH * 0.5, 6.2, 0.24, fH, 9.0, extCreamMat);
    addBox(-4.8, baseY + fH * 0.5, -6.2, 0.24, fH, 9.0, extCreamMat);
    // East divider wall separating suites from Elevator/Stair Hall (lx = +5.0)
    addBox(5.0, baseY + fH * 0.5, 6.2, 0.24, fH, 9.0, extCreamMat);
    addBox(5.0, baseY + fH * 0.5, -6.2, 0.24, fH, 9.0, extCreamMat);

    // Build 4 richly detailed suites on this floor
    const suiteSpecs: Array<{ slot: number; cx: number; cz: number; isNorth: boolean; doorLx: number }> = [
      { slot: 1, cx: -9.7, cz: 6.1, isNorth: false, doorLx: -10.5 },
      { slot: 2, cx: 0.1, cz: 6.1, isNorth: false, doorLx: -0.7 },
      { slot: 3, cx: -9.7, cz: -6.1, isNorth: true, doorLx: -10.5 },
      { slot: 4, cx: 0.1, cz: -6.1, isNorth: true, doorLx: -0.7 },
    ];

    suiteSpecs.forEach(({ slot, cx, cz, isNorth, doorLx }) => {
      const roomNo = `${fl}0${slot}`;
      const doorId = 9100 + fl * 10 + slot;
      const doorLz = isNorth ? -1.6 : 1.6;
      const openAng = isNorth ? -Math.PI * 0.56 : Math.PI * 0.56;
      addDoor(doorId, doorLx, baseY + 0.14, doorLz, 2.0, 2.95, 'x', openAng, `হোটেল স্যুইট ${roomNo} (${theme.label})`);

      // Direction multiplier: outer window wall is at z = cz + outDir * 4.4
      const outDir = isNorth ? -1 : 1;

      // 1. Suite Designer Floor Rug & Ceiling Lighting Cove
      addBox(cx - 1.2, baseY + 0.16, cz + outDir * 0.4, 5.2, 0.03, 4.4, theme.rugMat, false, false);
      addBox(cx, baseY + fH - 0.2, cz, 5.8, 0.08, 0.18, theme.ledMat, false, false);
      addBox(cx, baseY + fH - 0.2, cz, 0.18, 0.08, 5.2, theme.ledMat, false, false);
      const suiteOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), warmGlowMat);
      suiteOrb.position.set(cx, baseY + fH - 0.48, cz);
      hg.add(suiteOrb);

      // 2. Colorful Accent Feature Wall & Plush King Bed with Tall Tufted Headboard (West side of suite: x = cx - 2.3)
      const bedLx = cx - 2.2;
      const bedLz = cz + outDir * 2.2;
      addBox(bedLx, baseY + 2.0, cz + outDir * 4.25, 4.6, 3.2, 0.1, theme.accentMat, false, false);
      addBox(bedLx, baseY + 2.7, cz + outDir * 4.18, 4.4, 0.12, 0.08, theme.ledMat, false, false);
      // Tall plush padded headboard (built for comfortable leaning back!)
      addBox(bedLx, baseY + 1.05, bedLz + outDir * 1.48, 3.2, 1.75, 0.28, mahoganyMat);
      addBox(bedLx, baseY + 1.1, bedLz + outDir * 1.32, 3.0, 1.4, 0.16, theme.sofaMat, false);
      // King bed frame, mattress, silk duvet & 4 plump leaning pillows
      addBox(bedLx, baseY + 0.36, bedLz, 3.1, 0.42, 2.9, darkWoodMat);
      addBox(bedLx, baseY + 0.68, bedLz, 2.9, 0.28, 2.75, whiteCeramicMat, false);
      addBox(bedLx, baseY + 0.84, bedLz - outDir * 0.35, 2.94, 0.16, 1.85, theme.bedSheetMat, false);
      [-0.72, 0.72].forEach((px) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.56), whiteCeramicMat);
        pil.position.set(bedLx + px, baseY + 0.94, bedLz + outDir * 0.92);
        pil.rotation.x = outDir * 0.32;
        hg.add(pil);
      });
      // Twin Bedside Tables, Warm Lamps & Flower Vases
      [-2.05, 2.05].forEach((dx) => {
        addBox(bedLx + dx, baseY + 0.46, bedLz + outDir * 1.1, 0.7, 0.64, 0.68, darkWoodMat, false);
        const stem = new THREE.Mesh(lampStemGeo, goldMat);
        stem.position.set(bedLx + dx, baseY + 0.9, bedLz + outDir * 1.1);
        const shade = new THREE.Mesh(lampShadeGeo, warmGlowMat);
        shade.position.set(bedLx + dx, baseY + 1.15, bedLz + outDir * 1.1);
        hg.add(stem, shade);
      });
      addFlowerVase(bedLx + 2.05, baseY + 0.78, bedLz + outDir * 0.85, theme.petalHex);

      // Scattered colorful flower petals around bed rug
      const petalMat = new THREE.MeshStandardMaterial({ color: theme.petalHex, roughness: 0.6 });
      [[-0.8, 0], [0.6, -0.4], [-0.2, 0.5], [1.1, 0.3], [-1.3, -0.3]].forEach(([px, pz]) => {
        const pet = new THREE.Mesh(petalGeo, petalMat);
        pet.position.set(bedLx + px, baseY + 0.18, bedLz - outDir * 1.85 + pz);
        pet.rotation.y = px * 1.4;
        hg.add(pet);
      });

      // 3. Couple Velvet Sofa + Marble Coffee Table w/ Roses + Wall-Mounted Smart TV
      const sofaLx = cx + 0.8;
      const sofaLz = cz - outDir * 0.3;
      // Sofa faces West (-X) or outer window wall: let's mount Smart TV on the West-side partition (cx - 4.55) or East divider!
      // Put Smart TV on West partition (lx = cx - 4.65, lz = cz - outDir * 1.2) and Sofa facing West at (lx = cx - 1.5, lz = cz - outDir * 1.2)!
      const tvLx = cx - 4.62;
      const tvLz = cz - outDir * 1.3;
      addBox(tvLx, baseY + 1.85, tvLz, 0.14, 1.35, 2.35, graniteMat, false);
      const tvScreen = addBox(tvLx + 0.08, baseY + 1.85, tvLz, 0.05, 1.15, 2.1, new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.55,
        roughness: 0.15,
      }), false, false);
      addBox(tvLx + 0.3, baseY + 0.48, tvLz, 0.65, 0.64, 2.4, darkWoodMat);

      const loungeSofaLx = cx - 1.45;
      const loungeSofaLz = tvLz;
      addBox(loungeSofaLx, baseY + 0.52, loungeSofaLz, 0.95, 0.68, 2.45, theme.sofaMat);
      addBox(loungeSofaLx + 0.38, baseY + 0.88, loungeSofaLz, 0.24, 0.72, 2.45, theme.sofaMat, false);
      // Coffee table with crystal flower centerpiece
      addBox(loungeSofaLx - 1.15, baseY + 0.38, loungeSofaLz, 0.85, 0.42, 1.4, marbleCreamMat);
      addFlowerVase(loungeSofaLx - 1.15, baseY + 0.59, loungeSofaLz, theme.petalHex);

      // 4. Compact In-Suite Kitchenette (SE/NE near-corridor corner: x = cx + 3.0, z = cz - outDir * 3.1)
      const kitLx = cx + 2.95;
      const kitLz = cz - outDir * 3.35;
      addBox(kitLx, baseY + 0.64, kitLz, 2.9, 0.98, 0.95, graniteMat);
      addBox(kitLx - 0.6, baseY + 1.16, kitLz, 0.75, 0.1, 0.62, chromeMat, false); // sink
      addBox(kitLx + 0.65, baseY + 1.38, kitLz, 0.46, 0.48, 0.44, mahoganyMat, false); // espresso maker
      addBox(kitLx, baseY + 2.55, kitLz, 2.8, 0.78, 0.55, darkWoodMat, false); // upper cabinet
      addBox(kitLx + 1.85, baseY + 1.25, kitLz, 0.85, 2.2, 0.9, chromeMat); // mini-fridge

      // 5. Boutique Illuminated Wardrobe Closet (with colorful male & female hanging outfits)
      const wardLx = cx + 4.35;
      const wardLz = cz - outDir * 0.4;
      addBox(wardLx, baseY + 1.4, wardLz, 0.72, 2.5, 2.2, darkWoodMat);
      addBox(wardLx - 0.34, baseY + 1.4, wardLz, 0.08, 2.25, 1.9, new THREE.MeshStandardMaterial({ color: 0x261710, roughness: 0.85 }), false);
      addBox(wardLx - 0.35, baseY + 2.48, wardLz, 0.12, 0.08, 1.85, warmGlowMat, false, false);
      [0x3b82f6, 0xec4899, 0xf59e0b, 0x10b981].forEach((cHex, oIdx) => {
        const cloth = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.2, 0.75, 8),
          new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.65 }),
        );
        cloth.scale.set(0.45, 1, 1.15);
        cloth.position.set(wardLx - 0.22, baseY + 1.65, wardLz - 0.56 + oIdx * 0.38);
        hg.add(cloth);
      });

      // 6. Attached Frosted-Glass Shower & Spa Bathroom (x = cx + 2.95, outer corner z = cz + outDir * 2.55)
      const bathCx = cx + 3.0;
      const bathCz = cz + outDir * 2.75;
      // Sleek bathroom partition wall on West side (x = bathCx - 1.55) with wide 1.4m doorway entrance
      addBox(bathCx - 1.55, baseY + fH * 0.5, bathCz + outDir * 0.6, 0.18, fH, 1.8, marbleCreamMat);
      addBox(bathCx + 0.5, baseY + 0.16, bathCz, 2.6, 0.04, 3.0, new THREE.MeshStandardMaterial({ color: 0xdff6fc, roughness: 0.25 }), false, false);
      // Vanity basin + illuminated mirror
      addBox(bathCx - 0.4, baseY + 0.58, bathCz + outDir * 1.15, 1.15, 0.88, 0.58, whiteCeramicMat, false);
      addBox(bathCx - 0.4, baseY + 1.65, bathCz + outDir * 1.42, 1.05, 0.9, 0.06, mirrorMat, false);
      // WC
      addBox(bathCx - 1.05, baseY + 0.38, bathCz - outDir * 0.95, 0.5, 0.48, 0.62, whiteCeramicMat, false);
      // Frosted-Glass Rain-Shower Cabin (x = bathCx + 0.95, z = bathCz + outDir * 0.6)
      const shLx = bathCx + 0.95;
      const shLz = bathCz + outDir * 0.6;
      addBox(shLx - 0.72, baseY + 1.3, shLz, 0.08, 2.3, 1.75, frostedGlassMat, false, false);
      const sPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.15, 8), chromeMat);
      sPipe.position.set(shLx + 0.45, baseY + 1.25, shLz + outDir * 0.55);
      const sHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 12), chromeMat);
      sHead.position.set(shLx + 0.1, baseY + 2.32, shLz);
      const activeGlow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 0.04, 14),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.38 }),
      );
      activeGlow.position.set(shLx, baseY + 0.2, shLz);
      activeGlow.visible = false;
      const drops: THREE.Mesh[] = [];
      for (let dIdx = 0; dIdx < 12; dIdx++) {
        const dr = new THREE.Mesh(dropGeo, dropMat);
        dr.position.set(shLx - 0.22 + (dIdx % 3) * 0.22, baseY + 0.6 + (dIdx % 4) * 0.38, shLz - 0.2 + Math.floor(dIdx / 4) * 0.2);
        dr.visible = false;
        hg.add(dr);
        drops.push(dr);
      }
      hg.add(sPipe, sHead, activeGlow);

      hotelSuites.push({
        roomNo,
        floor: fl as 2 | 3 | 4,
        tier: theme.tier,
        price: theme.price,
        label: `রুম ${roomNo} (${theme.label})`,
        doorId,
        centerX: hx + cx,
        floorY: worldFloorY,
        centerZ: hz + cz,
        bedPos: { x: hx + bedLx, y: worldFloorY, z: hz + bedLz, yaw: isNorth ? 0 : Math.PI },
        sofaPos: { x: hx + loungeSofaLx, y: worldFloorY, z: hz + loungeSofaLz, yaw: Math.PI * 0.5 },
        wardrobePos: { x: hx + wardLx - 1.1, y: worldFloorY, z: hz + wardLz },
        showerPos: { x: hx + shLx, y: worldFloorY, z: hz + shLz },
        tvPos: { x: hx + tvLx + 1.0, y: worldFloorY, z: hz + tvLz },
        tvMesh: tvScreen,
        showerFx: { drops, activeGlow },
      });
    });
  }

  // === 5. FLOOR 5 ROOFTOP SKY-POOL, SUN LOUNGERS & HELIPAD (y = roofRelY) ===
  const roofWorldY = floorYs[4];
  // Main Rooftop Deck Slab (leaving Stair B opening at lx: +8.8..+11.7, lz: -5.2..+5.2)
  addBox(-3.0, roofRelY, 0, 23.6, 0.32, hd - 0.2, marbleCreamMat, false, false);
  walkableDecks.push({ minX: hx - 14.8, maxX: hx + 8.8, minZ: hz - 10.9, maxZ: hz + 10.9, yStart: roofWorldY, yEnd: roofWorldY });
  addBox(11.7, roofRelY, -8.0, 5.8, 0.32, 5.6, marbleCreamMat, false, false);
  addBox(11.7, roofRelY, 8.0, 5.8, 0.32, 5.6, marbleCreamMat, false, false);
  addBox(13.15, roofRelY, 0, 2.9, 0.32, 10.4, marbleCreamMat, false, false);
  walkableDecks.push({ minX: hx + 8.8, maxX: hx + 14.6, minZ: hz - 10.8, maxZ: hz - 5.2, yStart: roofWorldY, yEnd: roofWorldY });
  walkableDecks.push({ minX: hx + 8.8, maxX: hx + 14.6, minZ: hz + 5.2, maxZ: hz + 10.8, yStart: roofWorldY, yEnd: roofWorldY });
  walkableDecks.push({ minX: hx + 11.7, maxX: hx + 14.6, minZ: hz - 5.2, maxZ: hz + 5.2, yStart: roofWorldY, yEnd: roofWorldY });
  // Stair B guard rail on Floor 5
  addBox(11.68, roofRelY + 0.65, 0, 0.08, 1.0, 10.2, clearRailGlassMat, true, false);
  addBox(10.25, roofRelY + 0.65, -5.22, 2.8, 1.0, 0.08, clearRailGlassMat, true, false);

  // Rooftop Perimeter Glass Balustrades (solid col so player stays safe 5 stories up!)
  addBox(0, roofRelY + 0.65, hd * 0.5 - 0.15, hw, 1.1, 0.14, clearRailGlassMat, true, false);
  addBox(0, roofRelY + 0.65, -hd * 0.5 + 0.15, hw, 1.1, 0.14, clearRailGlassMat, true, false);
  addBox(-hw * 0.5 + 0.15, roofRelY + 0.65, 0, 0.14, 1.1, hd, clearRailGlassMat, true, false);
  addBox(hw * 0.5 - 0.15, roofRelY + 0.65, 0, 0.14, 1.1, hd, clearRailGlassMat, true, false);

  // Rooftop Helipad on West Wing (lx = -9.5, lz = 0)
  const heliCircle = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.06, 24), facadeTrimMat);
  heliCircle.position.set(-9.5, roofRelY + 0.18, 0);
  const hBar1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 2.6), neonGoldMat);
  hBar1.position.set(-10.3, roofRelY + 0.19, 0);
  const hBar2 = hBar1.clone();
  hBar2.position.set(-8.7, roofRelY + 0.19, 0);
  const hCross = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.07, 0.45), neonGoldMat);
  hCross.position.set(-9.5, roofRelY + 0.19, 0);
  hg.add(heliCircle, hBar1, hBar2, hCross);

  // Rooftop Infinity Sky-Pool (lx: -1.5 .. +5.5, lz: -5.5 .. +5.5)
  addBox(2.0, roofRelY + 0.34, 0, 7.2, 0.42, 11.4, marbleDarkMat, false);
  const skyPool = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 10.6), poolWaterMat);
  skyPool.position.set(2.0, roofRelY + 0.52, 0);
  hg.add(skyPool);
  // Poolside loungers & potted palm trees
  [-7.8, 7.8].forEach((pz) => {
    addBox(2.0, roofRelY + 0.32, pz, 2.2, 0.28, 1.0, tierThemes[1].bedSheetMat, false);
    addBox(-2.8, roofRelY + 0.38, pz, 1.0, 0.55, 1.0, marbleDarkMat, false);
    const pLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), greenLeafMat);
    pLeaf.position.set(-2.8, roofRelY + 1.25, pz);
    hg.add(pLeaf);
  });

  envGroup.add(hg);

  interiors.push({
    minX: hx - hw * 0.5,
    maxX: hx + hw * 0.5,
    minZ: hz - hd * 0.5,
    maxZ: hz + hd * 0.5,
    floorY: hy,
    roofY: hy + roofRelY,
    centerX: hx,
    centerZ: hz,
  });
  interiorLootPoints.push({ x: hx, y: floorYs[4], z: hz + 7.5, label: '৫-স্টার হোটেল রুফটপ স্কাই-পুল' });

  return {
    hotelCenter: { x: hx, y: floorYs[0], z: hz },
    hotelReceptionPos: { x: hx - 8.6, y: floorYs[0], z: hz - 1.5 },
    hotelElevatorPos: { x: hx + 7.0, y: floorYs[0], z: hz - 1.2 },
    hotelFloorYs: floorYs,
    hotelElevatorCar,
    hotelSuites,
  };
}

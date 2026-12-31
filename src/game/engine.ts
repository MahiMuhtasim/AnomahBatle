import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TacticalAudio } from './audio';
import { CHARACTERS, DEFAULT_SETTINGS, MAPS, WEAPON_ORDER, WEAPONS } from './constants';
import {
  CharacterId,
  GameMode,
  GamePhase,
  GameSettings,
  HudSnapshot,
  KillFeedEntry,
  MapConfig,
  MapId,
  MatchSummary,
  MinimapEntity,
  PingType,
  ProjectedPing,
  RemotePlayerUpdate,
  TeamId,
  TouchInput,
  VehicleKind,
  ViceMarker,
  ViceModalKind,
  WeaponId,
} from './types';
import type { MultiplayerClient } from './multiplayer';
import {
  MaternityCutsceneRig,
  MorningCutsceneRig,
  WardrobeCutsceneRig,
  buildMaternityHospitalCutscene,
  buildMorningBedroomCutscene,
  buildSleepingNightCutscene,
  buildWardrobeChangeCutscene,
  createRealisticHumanMesh,
  updateMaternityHospitalCutscene,
  updateMorningBedroomCutscene,
} from './humans';
import { ViceCityRuntimeData, createDetailedVehicleRig } from './viceCityWorld';
import {
  AMBULANCE_CALL_FEE,
  BankAccountState,
  DEFAULT_POCKET_CAP,
  GUN_CATALOG,
  GunBrandTier,
  HOSPITAL_HEAL_BASE_COST,
  HOSPITAL_RESPAWN_BILL,
  PHONE_CATALOG,
  STORY_COOLDOWN_MS,
  VICE_TARGET_CASH,
  WALLET_UPGRADES,
  createDefaultBankAccount,
  createDefaultViceSave,
  exportViceSaveCode,
  formatTaka,
  generateAccountNumber,
  getGunItem,
  importViceSaveCode,
  loadViceSave,
  pushTransaction,
  saveViceSave,
} from './viceEconomy';
import {
  AirdropRig,
  BuildingInterior,
  InteractiveDoor,
  InteractiveFurniture,
  ObstacleBox,
  SoldierRig,
  VehicleRig,
  buildIslandEnvironment,
  createAirdropMesh,
  createLootCrateMesh,
  createSoldierMesh,
  createVehicleMesh,
  getActiveBridgeDefs,
  getSurfaceHeightAt,
  groundHeightAt,
  highestSurfaceAt,
  isPointInWater,
  riverCenterZ,
  setActiveWorldMap,
  updateWorldAnimations,
} from './world';

interface Combatant {
  id: number;
  name: string;
  teamId: number;
  isPlayer: boolean;
  isAlly: boolean;
  alive: boolean;
  rig: SoldierRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  crouching: boolean;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  armor: number;
  armorLevel: number;
  helmet: number;
  helmetLevel: number;
  isBleeding: boolean;
  bleedRate: number;
  weaponId: WeaponId;
  mag: Record<WeaponId, number>;
  reserve: Record<WeaponId, number>;
  fireCooldown: number;
  reloadTimer: number;
  healTimer: number;
  healKind: 'bandage' | 'medkit' | null;
  bandages: number;
  medkits: number;
  walkCycle: number;
  inVehicleId: number | null;
  aiGoalX: number;
  aiGoalZ: number;
  aiTimer: number;
  aiStrafeDir: number;
  aiSkill: number;
}

interface Vehicle {
  id: number;
  kind: VehicleKind;
  rig: VehicleRig;
  rotors?: Array<{ obj: THREE.Object3D; axis: 'y' | 'x' | 'z'; speed: number }>;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  vy: number;
  steer: number;
  fuel: number;
  hp: number;
  driverId: number | null;
  aiTraffic?: boolean;
  trafficWpIndex?: number;
}

interface AmbientNpc {
  id: number;
  rig: SoldierRig;
  name: string;
  gender: 'male' | 'female';
  role: 'citizen' | 'vendor' | 'guard' | 'manager' | 'police' | 'doctor' | 'nurse' | 'patient';
  skinHex: string;
  hairHex: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  goalX: number;
  goalZ: number;
  hp: number;
  alive: boolean;
  alerted: boolean;
  hostile?: boolean;
  callingPhone?: boolean;
  callTimer?: number;
  punchCooldown?: number;
  fireCooldown: number;
  walkCycle: number;
  waitTimer: number;
}

interface Projectile {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  ownerId: number;
  ownerTeam: number;
  weaponId: WeaponId;
}

interface LootDrop {
  id: number;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  kind: 'armor' | 'meds' | 'ammo';
  label: string;
  picked: boolean;
}

interface PingWorld {
  id: number;
  type: PingType;
  label: string;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  expiresAt: number;
}

interface SparkPuff {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();

const BOT_NAMES = [
  'Viper-01', 'Raptor-07', 'Ghost-12', 'Kestrel-04', 'Jackal-09',
  'Nomad-15', 'Talon-22', 'Falcon-03', 'Specter-11', 'Cobra-18',
  'Ranger-05', 'Wolf-14', 'Atlas-08', 'Orion-19', 'Delta-06', 'Bravo-13',
];

const ZONE_PHASES = [
  { wait: 16, radius: 138, dps: 2 },
  { wait: 16, radius: 88, dps: 5 },
  { wait: 15, radius: 46, dps: 9 },
  { wait: 14, radius: 16, dps: 16 },
];

export class BattleRoyaleEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onContextLost: () => void;
  private onLoadProgress?: (percent: number, label: string) => void;
  private initialized = false;
  private firstFrameReported = false;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private audio = new TacticalAudio();

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private worldGroup = new THREE.Group();
  private obstacles: ObstacleBox[] = [];
  private interiors: BuildingInterior[] = [];
  private doors: InteractiveDoor[] = [];
  private furniture: InteractiveFurniture[] = [];
  private openDoorObsSet = new Set<number>();
  private timeSinceDamage = 0;
  private playerFallPeakY = 0;
  private interiorLootCoords: { x: number; z: number; y: number; label: string }[] = [];
  private waterMesh: THREE.Mesh | null = null;
  private waterTexture: THREE.CanvasTexture | null = null;
  private practiceMode = false;
  private viceData: ViceCityRuntimeData | null = null;
  private ambientNpcs: AmbientNpc[] = [];
  private carriedCash = 0;
  private depositedCash = 0;
  private targetCash = VICE_TARGET_CASH;
  private pocketCap = DEFAULT_POCKET_CAP;
  private walletLevel = 1;
  private safeCash = 1500;
  private bankAccount: BankAccountState = createDefaultBankAccount();
  private ownedPhoneTier = 0;
  private ownedWeaponTiers: Partial<Record<WeaponId, GunBrandTier>> = { ak47: 1 };
  private weaponHolstered = true;
  private injuryPct = 0;
  private frustrationPct = 12;
  private energyPct = 92;
  private storyCooldownUntil = 0;
  private activeModal: ViceModalKind = null;
  private phoneOpen = false;
  private viceSaveTimer = 0;
  private rescueAmbulanceId: number | null = null;
  private ambulanceActive = false;
  private maternityRig: MaternityCutsceneRig | null = null;
  private maternityActive = false;
  private maternityTimer = 0;
  private wantedStars = 0;
  private wantedCooldownPct = 0;
  private policeSeenTimer = 0;
  private policeSpawnTimer = 0;
  private taskCompleted = false;
  private oxygenPct = 100;
  private flyVerticalInput: -1 | 0 | 1 = 0;
  private storyActive = false;
  private storyStep = 0;
  private storyTimer = 0;
  private storyStepDuration = 0;
  private storyPartner: AmbientNpc | null = null;
  private nightSleepRig: THREE.Group | null = null;
  private wardrobeRig: WardrobeCutsceneRig | null = null;
  private morningRig: MorningCutsceneRig | null = null;
  private zoneWallMesh!: THREE.Mesh;
  private zoneGroundRing!: THREE.Mesh;
  private nextZoneRingMesh!: THREE.Mesh;
  private muzzleLight!: THREE.PointLight;
  private muzzleLightTimer = 0;

  private mapConfig: MapConfig = MAPS.vice_city;
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private characterId: CharacterId = 'ranger';

  private combatants: Combatant[] = [];
  private vehicles: Vehicle[] = [];
  private projectiles: Projectile[] = [];
  private loots: LootDrop[] = [];
  private pings: PingWorld[] = [];
  private sparks: SparkPuff[] = [];

  private mp: MultiplayerClient | null = null;
  private isMultiplayer = false;
  private localTeam: TeamId = 0;
  private mpIncludeBots = false;
  private mpTargetKills = 15;
  private teamBlueScore = 0;
  private teamRedScore = 0;
  private respawnTimer = 0;
  private remoteAvatars = new Map<
    string,
    {
      rig: SoldierRig;
      nameSprite: THREE.Sprite;
      x: number;
      y: number;
      z: number;
      tx: number;
      ty: number;
      tz: number;
      yaw: number;
      tyaw: number;
      team: TeamId;
      name: string;
      alive: boolean;
      walkCycle: number;
      inVehicle: boolean;
    }
  >();

  private airdrop: {
    active: boolean;
    landed: boolean;
    looted: boolean;
    x: number;
    y: number;
    z: number;
    rig: AirdropRig;
  } | null = null;

  private phase: GamePhase = 'lobby';
  private mode: GameMode = 'squad';
  private botCount = 11;
  private totalAliveStart = 12;

  private zonePhase = 0;
  private zoneTimer = ZONE_PHASES[0].wait;
  private zoneShrinking = false;
  private zoneCenterX = 0;
  private zoneCenterZ = 0;
  private zoneRadius = 210;
  private nextZoneCenterX = 12;
  private nextZoneCenterZ = -18;
  private nextZoneRadius = ZONE_PHASES[0].radius;

  private airdropTimer = 15;
  private elapsedMatch = 0;
  private kills = 0;
  private headshots = 0;
  private damageDealt = 0;
  private damageBlocked = 0;
  private distanceTraveled = 0;
  private summary: MatchSummary | null = null;

  private recoilPitchOffset = 0;
  private recoilYawOffset = 0;
  private hitFlash = 0;
  private killFlash = 0;
  private headshotHit = false;
  private damageVignette = 0;
  private statusNote: string | null = null;
  private statusNoteTimer = 0;
  private killFeed: KillFeedEntry[] = [];
  private nextId = 1;

  private keys = new Set<string>();
  private mouseDown = false;
  private rightMouseDown = false;
  private isDraggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private pointerLocked = false;
  private pttActive = false;
  private rotatedViewport = false;
  private playerSprinting = false;
  private touch: TouchInput = {
    moveX: 0, moveZ: 0, lookDx: 0, lookDy: 0, firing: false, ads: false, sprint: false, crouch: false, jumpQueued: false,
  };

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private paused = false;
  private hudThrottle = 0;
  private lobbyAngle = 0;
  private lobbyYawOffset = 0;

  private tracerGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.45, 5);
  private tracerMatPlayer = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  private tracerMatEnemy = new THREE.MeshBasicMaterial({ color: 0xff6b52 });
  private sparkGeo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  private sparkMat = new THREE.MeshBasicMaterial({ color: 0xd9c29c });

  constructor(
    container: HTMLElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onContextLost: () => void,
    onLoadProgress?: (percent: number, label: string) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextLost = onContextLost;
    this.onLoadProgress = onLoadProgress;

    this.reportLoad(8, 'WebGL কনটেক্সট পরীক্ষা ও তৈরি হচ্ছে...');

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.scene = new THREE.Scene();
    this.scene.add(this.worldGroup);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.25, 2000);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.tracerGeo.rotateX(Math.PI / 2);
    void this.runStartup();
  }

  private reportLoad(percent: number, label: string): void {
    if (this.disposed) return;
    this.onLoadProgress?.(Math.max(0, Math.min(100, Math.round(percent))), label);
  }

  private yieldForPaint(): Promise<void> {
    return new Promise((resolve) => {
      requestAnimationFrame(() => {
        window.setTimeout(resolve, 0);
      });
    });
  }

  private async runStartup(): Promise<void> {
    try {
      await this.yieldForPaint();
      if (this.disposed) return;

      this.reportLoad(22, 'আলো, পরিবেশ ও সেফ জোন তৈরি হচ্ছে...');
      await this.yieldForPaint();
      if (this.disposed) return;

      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      this.setupLighting();
      this.setupZoneVisuals();

      this.reportLoad(40, 'ম্যাপের ভবন, রাস্তা ও পরিবেশ তৈরি হচ্ছে...');
      await this.yieldForPaint();
      if (this.disposed) return;

      await this.rebuildWorldStaged(this.mapConfig.id);
      if (this.disposed) return;

      this.reportLoad(84, 'থ্রিডি শেডার ও গ্রাফিক্স কম্পাইল হচ্ছে...');
      await this.yieldForPaint();
      if (this.disposed) return;

      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }

      this.reportLoad(94, 'কন্ট্রোল ও প্রথম ফ্রেম প্রস্তুত হচ্ছে...');
      await this.yieldForPaint();
      if (this.disposed) return;

      this.bindEvents();
      this.clock.start();
      this.initialized = true;
      this.stepSimulation(0);
      this.renderer.render(this.scene, this.camera);
      this.firstFrameReported = true;
      this.reportLoad(100, 'প্রস্তুত! লবিতে প্রবেশ করা হচ্ছে...');
      this.emitHud();
      this.tick();
    } catch (err) {
      console.error('Engine startup error:', err);
      if (!this.disposed) this.onContextLost();
    }
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0xb6d8e6, 0x564e38, 0.88);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffecd0, 2.05);
    this.sunLight.position.set(125, 165, 92);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 25;
    this.sunLight.shadow.camera.far = 480;
    const d = 180;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rim = new THREE.DirectionalLight(0x88b4cc, 0.42);
    rim.position.set(-80, 55, -90);
    this.scene.add(rim);

    this.muzzleLight = new THREE.PointLight(0xffc966, 0, 14, 2);
    this.scene.add(this.muzzleLight);
  }

  private setupZoneVisuals(): void {
    // Tall visible shrinking blue storm barrier
    const wallGeo = new THREE.CylinderGeometry(1, 1, 95, 64, 1, true);
    const wallMat = new THREE.MeshBasicMaterial({
      color: 0x3b86c4,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.zoneWallMesh = new THREE.Mesh(wallGeo, wallMat);
    this.zoneWallMesh.position.y = 42;
    this.scene.add(this.zoneWallMesh);

    const gRingGeo = new THREE.RingGeometry(0.99, 1.0, 64);
    gRingGeo.rotateX(-Math.PI / 2);
    this.zoneGroundRing = new THREE.Mesh(
      gRingGeo,
      new THREE.MeshBasicMaterial({ color: 0x56b4f0, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.zoneGroundRing.position.y = 3.2;
    this.scene.add(this.zoneGroundRing);

    const ringGeo = new THREE.RingGeometry(0.988, 1.0, 64);
    ringGeo.rotateX(-Math.PI / 2);
    this.nextZoneRingMesh = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xf5f9fc, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.nextZoneRingMesh.position.y = 3.6;
    this.scene.add(this.nextZoneRingMesh);
  }

  private async rebuildWorldStaged(mapId: MapId): Promise<void> {
    this.mapConfig = MAPS[mapId];
    setActiveWorldMap(this.mapConfig);

    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
    }
    this.obstacles = [];
    this.interiors = [];
    this.doors = [];
    this.furniture = [];
    this.openDoorObsSet.clear();
    this.timeSinceDamage = 0;
    this.playerFallPeakY = 0;
    this.interiorLootCoords = [];

    this.scene.background = new THREE.Color(this.mapConfig.skyHex);
    const fogScale = this.settings.graphics === 'low' ? 1.35 : this.settings.graphics === 'high' ? 0.82 : 1.0;
    this.scene.fog = new THREE.FogExp2(this.mapConfig.fogHex, this.mapConfig.fogDensity * fogScale);
    this.sunLight.color.setHex(this.mapConfig.sunHex);
    this.sunLight.intensity = this.mapConfig.sunIntensity;
    this.hemiLight.color.setHex(this.mapConfig.hemiSkyHex);
    this.hemiLight.groundColor.setHex(this.mapConfig.hemiGroundHex);

    const built = buildIslandEnvironment(
      this.worldGroup,
      this.mapConfig,
      this.renderer.capabilities.getMaxAnisotropy(),
      this.obstacles,
      this.interiors,
    );
    this.waterMesh = built.waterMesh;
    this.waterTexture = built.waterTexture;
    this.interiorLootCoords = built.interiorLootPoints;
    this.doors = built.doors;
    this.furniture = built.furniture;
    this.viceData = built.viceData ?? null;

    this.reportLoad(64, 'গাড়ি, লুট ও ক্যারেক্টার স্পন হচ্ছে...');
    await this.yieldForPaint();
    if (this.disposed) return;

    this.resetZoneForMap();
    this.spawnInitialShowcase();
  }

  private rebuildWorld(mapId: MapId): void {
    this.mapConfig = MAPS[mapId];
    setActiveWorldMap(this.mapConfig);

    // Clear previous world geometry safely
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
    }
    this.obstacles = [];
    this.interiors = [];
    this.doors = [];
    this.furniture = [];
    this.openDoorObsSet.clear();
    this.timeSinceDamage = 0;
    this.playerFallPeakY = 0;
    this.interiorLootCoords = [];

    // Update sky, fog & lighting mood for selected map
    this.scene.background = new THREE.Color(this.mapConfig.skyHex);
    const fogScale = this.settings.graphics === 'low' ? 1.35 : this.settings.graphics === 'high' ? 0.82 : 1.0;
    this.scene.fog = new THREE.FogExp2(this.mapConfig.fogHex, this.mapConfig.fogDensity * fogScale);
    this.sunLight.color.setHex(this.mapConfig.sunHex);
    this.sunLight.intensity = this.mapConfig.sunIntensity;
    this.hemiLight.color.setHex(this.mapConfig.hemiSkyHex);
    this.hemiLight.groundColor.setHex(this.mapConfig.hemiGroundHex);

    const built = buildIslandEnvironment(
      this.worldGroup,
      this.mapConfig,
      this.renderer.capabilities.getMaxAnisotropy(),
      this.obstacles,
      this.interiors,
    );
    this.waterMesh = built.waterMesh;
    this.waterTexture = built.waterTexture;
    this.interiorLootCoords = built.interiorLootPoints;
    this.doors = built.doors;
    this.furniture = built.furniture;
    this.viceData = built.viceData ?? null;

    this.resetZoneForMap();
    this.spawnInitialShowcase();
  }

  private resetZoneForMap(): void {
    this.zonePhase = 0;
    this.zoneTimer = ZONE_PHASES[0].wait;
    this.zoneShrinking = false;
    this.zoneCenterX = 0;
    this.zoneCenterZ = 0;
    this.zoneRadius = this.mapConfig.playableHalf * 0.98;
    this.nextZoneCenterX = (Math.random() - 0.5) * 44;
    this.nextZoneCenterZ = (Math.random() - 0.5) * 44;
    this.nextZoneRadius = Math.round(this.mapConfig.playableHalf * 0.62);
    this.updateZoneMeshes();
  }

  private spawnInitialShowcase(): void {
    this.clearEntities();
    this.resetViceCityState();
    this.spawnVehicles();
    this.spawnLootDrops();
    this.spawnCombatants();
    this.spawnViceCityNpcs();
    this.updateZoneMeshes();
  }

  private resetViceCityState(): void {
    const saved = loadViceSave();
    const base = saved ?? createDefaultViceSave();
    this.carriedCash = base.carriedCash;
    this.safeCash = base.safeCash;
    this.pocketCap = base.pocketCap || DEFAULT_POCKET_CAP;
    this.walletLevel = base.walletLevel || 1;
    this.bankAccount = base.bankAccount ?? createDefaultBankAccount();
    this.ownedPhoneTier = base.ownedPhoneTier ?? 0;
    this.ownedWeaponTiers = base.ownedWeaponTiers ?? { ak47: 1 };
    this.weaponHolstered = true; // Always start empty-handed naturally in Vice City
    this.injuryPct = base.injuryPct ?? 0;
    this.frustrationPct = base.frustrationPct ?? 12;
    this.energyPct = base.energyPct ?? 92;
    this.storyCooldownUntil = base.storyCooldownUntil ?? 0;
    this.depositedCash = this.safeCash + (this.bankAccount.opened ? this.bankAccount.balance : 0);
    this.wantedStars = 0;
    this.wantedCooldownPct = 0;
    this.policeSeenTimer = 0;
    this.policeSpawnTimer = 0;
    this.taskCompleted = Boolean(base.taskCompleted || this.depositedCash >= this.targetCash);
    this.oxygenPct = 100;
    this.flyVerticalInput = 0;
    this.activeModal = null;
    this.phoneOpen = false;
    this.ambulanceActive = false;
    this.rescueAmbulanceId = null;
    this.exitMaternityCutscene(true);
    this.exitStory(true);
    if (this.viceData) {
      for (const cn of this.viceData.cashNodes) {
        cn.taken = false;
        cn.mesh.visible = true;
      }
    }
  }

  private persistViceSave(): void {
    if (this.mapConfig.id !== 'vice_city' || this.isMultiplayer) return;
    const p = this.getPlayer();
    const save = createDefaultViceSave();
    save.playerX = p ? p.x : -62;
    save.playerZ = p ? p.z : 96;
    save.playerYaw = p ? p.yaw : 0;
    save.carriedCash = Math.round(this.carriedCash);
    save.safeCash = Math.round(this.safeCash);
    save.pocketCap = this.pocketCap;
    save.walletLevel = this.walletLevel;
    save.bankAccount = this.bankAccount;
    save.ownedPhoneTier = this.ownedPhoneTier;
    save.ownedWeaponTiers = this.ownedWeaponTiers;
    save.weaponReserveAmmo = p ? { ...p.reserve } : save.weaponReserveAmmo;
    save.activeWeaponId = p ? p.weaponId : 'ak47';
    save.weaponHolstered = this.weaponHolstered;
    save.hp = p ? Math.round(p.hp) : 100;
    save.injuryPct = Math.round(this.injuryPct);
    save.frustrationPct = Math.round(this.frustrationPct);
    save.energyPct = Math.round(this.energyPct);
    save.storyCooldownUntil = this.storyCooldownUntil;
    save.taskCompleted = this.taskCompleted;
    saveViceSave(save);
  }

  private syncTotalProgress(): void {
    this.depositedCash = this.safeCash + (this.bankAccount.opened ? this.bankAccount.balance : 0);
    if (!this.taskCompleted && this.depositedCash >= this.targetCash) {
      this.taskCompleted = true;
      this.showNote('অভিনন্দন! লক্ষ্য পূরণ হয়েছে: ৳১,০০,০০০+ সঞ্চিত!');
    }
  }

  private spendFromAccountOrPocket(amount: number, label: string, source: 'shop' | 'hospital' | 'phone'): boolean {
    if (this.bankAccount.opened && this.bankAccount.balance >= amount) {
      this.bankAccount.balance -= amount;
      this.bankAccount = pushTransaction(this.bankAccount, label, -amount, source);
      this.syncTotalProgress();
      this.persistViceSave();
      return true;
    }
    if (this.carriedCash >= amount) {
      this.carriedCash -= amount;
      this.persistViceSave();
      return true;
    }
    if (this.safeCash >= amount) {
      this.safeCash -= amount;
      this.syncTotalProgress();
      this.persistViceSave();
      return true;
    }
    this.showNote(`পর্যাপ্ত টাকা নেই! প্রয়োজন ${formatTaka(amount)} (ব্যাংক বা পকেট চেক করুন)`);
    return false;
  }

  private addPocketCash(amount: number, reason: string): number {
    const space = Math.max(0, this.pocketCap - this.carriedCash);
    if (space <= 0) {
      this.showNote(`পকেট ভর্তি! (সর্বোচ্চ ${formatTaka(this.pocketCap)}) আগে ব্যাংকে বা সিন্দুকে জমা দিন!`);
      return 0;
    }
    const gained = Math.min(amount, space);
    this.carriedCash += gained;
    if (gained < amount) {
      this.showNote(`${reason}: +${formatTaka(gained)} নেওয়া গেছে (পকেট ভর্তি! বাকি টাকা নিতে আগে জমা দিন)`);
    } else {
      this.showNote(`${reason}: +${formatTaka(gained)}`);
    }
    this.persistViceSave();
    return gained;
  }

  private clearEntities(): void {
    this.combatants.forEach((c) => this.scene.remove(c.rig.group));
    this.combatants = [];
    this.ambientNpcs.forEach((n) => this.scene.remove(n.rig.group));
    this.ambientNpcs = [];
    if (this.morningRig) {
      this.scene.remove(this.morningRig.group);
      this.morningRig = null;
    }
    this.vehicles.forEach((v) => this.scene.remove(v.rig.group));
    this.vehicles = [];
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles = [];
    this.loots.forEach((l) => this.scene.remove(l.mesh));
    this.loots = [];
    this.pings.forEach((p) => this.scene.remove(p.mesh));
    this.pings = [];
    this.sparks.forEach((s) => this.scene.remove(s.mesh));
    this.sparks = [];
    if (this.airdrop) {
      this.scene.remove(this.airdrop.rig.group);
      this.airdrop = null;
    }
    this.remoteAvatars.forEach((av) => {
      this.scene.remove(av.rig.group);
      this.scene.remove(av.nameSprite);
    });
    this.remoteAvatars.clear();
  }

  private spawnVehicles(): void {
    if (this.mapConfig.id === 'vice_city' && this.viceData) {
      this.viceData.vehicleSpawns.forEach((sp, i) => {
        const detailed = createDetailedVehicleRig(sp.kind, sp.paintHex);
        const y = sp.kind === 'boat' ? this.mapConfig.waterY + 0.15 : groundHeightAt(sp.x, sp.z, this.mapConfig);
        detailed.group.position.set(sp.x, y, sp.z);
        detailed.group.rotation.y = sp.yaw;
        this.scene.add(detailed.group);
        this.vehicles.push({
          id: i + 1,
          kind: sp.kind,
          rig: detailed,
          rotors: detailed.rotors,
          x: sp.x,
          y,
          z: sp.z,
          yaw: sp.yaw,
          speed: sp.aiTraffic ? 10 : 0,
          vy: 0,
          steer: 0,
          fuel: 100,
          hp: 100,
          driverId: null,
          aiTraffic: Boolean(sp.aiTraffic),
          trafficWpIndex: i % Math.max(1, this.viceData!.trafficWaypoints.length),
        });
      });
      return;
    }
    const spots =
      this.mapConfig.id === 'alpine'
        ? [
            { x: 6, z: 42, yaw: 0, color: 0x3b6e9c },
            { x: -38, z: 26, yaw: Math.PI / 2, color: 0xc24336 },
            { x: 42, z: 26, yaw: -Math.PI / 2, color: 0x5c6850 },
            { x: -92, z: 62, yaw: 0, color: 0xd98a2b },
            { x: 92, z: 62, yaw: Math.PI, color: 0x4b5d69 },
            { x: 0, z: 102, yaw: Math.PI / 2, color: 0x8f7e58 },
            { x: 0, z: -108, yaw: Math.PI / 2, color: 0x5a6e66 },
            { x: -92, z: -108, yaw: 0, color: 0x735244 },
            { x: 92, z: -108, yaw: 0, color: 0x3b4d3e },
          ]
        : this.mapConfig.id === 'rooppur'
          ? [
              { x: -12, z: 36, yaw: 0, color: 0x1b6d48 },
              { x: -12, z: 112, yaw: Math.PI / 2, color: 0xd98a2b },
              { x: 84, z: 36, yaw: 0, color: 0x3b6e9c },
              { x: 84, z: 112, yaw: -Math.PI / 2, color: 0xc24336 },
              { x: -64, z: 112, yaw: Math.PI / 2, color: 0x5c6850 },
              { x: 12, z: -104, yaw: Math.PI / 2, color: 0x5a6e66 },
              { x: -12, z: -124, yaw: 0, color: 0x4b5d69 },
              { x: 84, z: -104, yaw: -Math.PI / 2, color: 0x8f7e58 },
              { x: 124, z: 112, yaw: Math.PI, color: 0x735244 },
            ]
        : this.mapConfig.id === 'desert'
          ? [
              { x: 6, z: 42, yaw: Math.PI / 2, color: 0xd98a2b },
              { x: -58, z: 42, yaw: Math.PI / 2, color: 0x8f7e58 },
              { x: 62, z: 42, yaw: -Math.PI / 2, color: 0x3b6e9c },
              { x: 0, z: 98, yaw: 0, color: 0xc24336 },
              { x: 0, z: -112, yaw: Math.PI / 2, color: 0x5a6e66 },
              { x: -90, z: -112, yaw: 0, color: 0x735244 },
              { x: 90, z: -112, yaw: 0, color: 0x54635d },
              { x: -12, z: 162, yaw: 0, color: 0x4b5d69 },
            ]
          : [
              { x: 6, z: 40, yaw: Math.PI / 2, color: 0x5c6850 },
              { x: 8, z: 86, yaw: 0, color: 0xc24336 },
              { x: -64, z: 40, yaw: Math.PI / 2, color: 0x8f7e58 },
              { x: 64, z: 40, yaw: -Math.PI / 2, color: 0x4b5d69 },
              { x: 0, z: -108, yaw: Math.PI / 2, color: 0xd98a2b },
              { x: -72, z: -108, yaw: Math.PI / 2, color: 0x5a6e66 },
              { x: 72, z: -108, yaw: -Math.PI / 2, color: 0x735244 },
              { x: -52, z: 118, yaw: Math.PI / 2, color: 0x3b4d3e },
              { x: 52, z: 118, yaw: -Math.PI / 2, color: 0x54635d },
            ];
    spots.forEach((sp, i) => {
      const rig = createVehicleMesh(sp.color);
      const y = groundHeightAt(sp.x, sp.z, this.mapConfig);
      rig.group.position.set(sp.x, y, sp.z);
      rig.group.rotation.y = sp.yaw;
      this.scene.add(rig.group);
      this.vehicles.push({
        id: i + 1,
        kind: 'jeep',
        rig,
        x: sp.x,
        y,
        z: sp.z,
        yaw: sp.yaw,
        speed: 0,
        vy: 0,
        steer: 0,
        fuel: 100,
        hp: 100,
        driverId: null,
      });
    });
  }

  private spawnViceCityNpcs(): void {
    if (this.mapConfig.id !== 'vice_city' || !this.viceData || this.isMultiplayer) return;
    const casualShirts = [0xd9534f, 0x3b82c4, 0x3ba87a, 0xe09f3e, 0xb85ca3, 0x546e7a, 0xe37b92, 0x5e72e4];
    const hairPalette = [0x1c1614, 0x2b1d16, 0x452b1d, 0x181718];
    const skinPalette = ['#deb190', '#cfa07c', '#e6be9e', '#be8c67'];
    let nid = 1;

    for (const sp of this.viceData.npcSpawns) {
      const isArmed = sp.role === 'guard' || sp.role === 'police';
      const shirtHex =
        sp.role === 'police'
          ? 0x1d4d82
          : sp.role === 'guard'
            ? 0x2b332e
            : sp.role === 'manager'
              ? 0x1e293b
              : sp.role === 'doctor'
                ? 0xf8fafc
                : sp.role === 'nurse'
                  ? 0x7dd3fc
                  : sp.role === 'patient'
                    ? 0x93c5fd
                    : casualShirts[nid % casualShirts.length];
      const pantsHex =
        sp.role === 'police'
          ? 0x162438
          : sp.role === 'doctor'
            ? 0x334155
            : sp.role === 'nurse'
              ? 0xe2e8f0
              : sp.gender === 'female'
                ? 0x2b3648
                : 0x252a32;
      const skinHex = skinPalette[nid % skinPalette.length];
      const hairHex = hairPalette[nid % hairPalette.length];

      const rig = createRealisticHumanMesh(shirtHex, false, {
        gender: sp.gender,
        armed: isArmed,
        showPack: false,
        hatStyle: sp.role === 'police' ? 'police_cap' : sp.role === 'guard' ? 'guard_cap' : 'none',
        uniformHex: shirtHex,
        pantsHex,
        skinHex,
        hairHex,
        facialHair: sp.gender === 'male' && sp.role !== 'guard' && sp.role !== 'doctor' && nid % 2 === 0,
      });
      rig.teamRing.visible = isArmed;
      const y = sp.y !== undefined ? sp.y : groundHeightAt(sp.x, sp.z, this.mapConfig);
      rig.group.position.set(sp.x, y, sp.z);
      rig.group.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(rig.group);

      this.ambientNpcs.push({
        id: nid++,
        rig,
        name: sp.name,
        gender: sp.gender,
        role: sp.role,
        skinHex,
        hairHex,
        x: sp.x,
        y,
        z: sp.z,
        yaw: rig.group.rotation.y,
        goalX: sp.x + (Math.random() - 0.5) * 28,
        goalZ: sp.z + (Math.random() - 0.5) * 28,
        hp: sp.role === 'police' || sp.role === 'guard' ? 110 : 75,
        alive: true,
        alerted: false,
        fireCooldown: Math.random() * 0.6,
        walkCycle: Math.random() * 6,
        waitTimer: Math.random() * 2.5,
      });
    }
  }

  private spawnLootDrops(): void {
    let id = 1;
    // Place real loot INSIDE every enterable building!
    this.interiorLootCoords.forEach((pt, idx) => {
      const kind: LootDrop['kind'] = idx % 3 === 0 ? 'armor' : idx % 3 === 1 ? 'meds' : 'ammo';
      const color = kind === 'armor' ? 0x3b6e9c : kind === 'meds' ? 0x4f9160 : 0xc99636;
      const mesh = createLootCrateMesh(color);
      mesh.position.set(pt.x, pt.y, pt.z);
      this.scene.add(mesh);
      this.loots.push({
        id: id++,
        mesh,
        x: pt.x,
        y: pt.y,
        z: pt.z,
        kind,
        label: pt.label,
        picked: false,
      });
    });

    // Extra outdoor roadside loot crates
    [
      { x: -4, z: 6, kind: 'ammo' as const, color: 0xc99636, label: 'অ্যামো বক্স (+৬০)' },
      { x: 10, z: 36, kind: 'meds' as const, color: 0x4f9160, label: 'মেডকিট ও ব্যান্ডেজ' },
    ].forEach((pt) => {
      const mesh = createLootCrateMesh(pt.color);
      const y = groundHeightAt(pt.x, pt.z, this.mapConfig);
      mesh.position.set(pt.x, y, pt.z);
      this.scene.add(mesh);
      this.loots.push({ id: id++, mesh, x: pt.x, y, z: pt.z, kind: pt.kind, label: pt.label, picked: false });
    });
  }

  private createCombatant(
    id: number,
    name: string,
    teamId: number,
    isPlayer: boolean,
    isAlly: boolean,
    x: number,
    z: number,
    weaponId: WeaponId,
  ): Combatant {
    const color = isPlayer ? CHARACTERS[this.characterId].uniformHex : isAlly ? 0x3a6e8c : 0x7a3a35;
    const rig = createSoldierMesh(color, isPlayer, isPlayer ? CHARACTERS[this.characterId] : undefined);
    const y = groundHeightAt(x, z, this.mapConfig);
    rig.group.position.set(x, y, z);
    this.scene.add(rig.group);
    return {
      id,
      name,
      teamId,
      isPlayer,
      isAlly,
      alive: true,
      rig,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      grounded: true,
      crouching: false,
      yaw: isPlayer ? 0 : Math.random() * Math.PI * 2,
      pitch: 0,
      hp: 100,
      maxHp: 100,
      armor: isPlayer ? 65 : 40,
      armorLevel: isPlayer ? 2 : 1,
      helmet: isPlayer ? 55 : 35,
      helmetLevel: isPlayer ? 2 : 1,
      isBleeding: false,
      bleedRate: 0,
      weaponId,
      mag: { ak47: 30, mp5: 32, m24: 6, m870: 6 },
      reserve: { ak47: 120, mp5: 128, m24: 24, m870: 30 },
      fireCooldown: 0,
      reloadTimer: 0,
      healTimer: 0,
      healKind: null,
      bandages: isPlayer ? 4 : 2,
      medkits: isPlayer ? 2 : 1,
      walkCycle: 0,
      inVehicleId: null,
      aiGoalX: x + (Math.random() - 0.5) * 45,
      aiGoalZ: z + (Math.random() - 0.5) * 45,
      aiTimer: 1 + Math.random() * 2,
      aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
      aiSkill: 0.46 + Math.random() * 0.4,
    };
  }

  private spawnCombatants(): void {
    const isVice = this.mapConfig.id === 'vice_city' && !this.isMultiplayer;
    const spawnX = isVice ? -34 : 0;
    const spawnZ = isVice ? 64 : 22;
    const player = this.createCombatant(1, 'আপনি (Host)', 0, true, false, spawnX, spawnZ, 'ak47');
    player.yaw = 0;
    this.combatants.push(player);

    if (isVice) {
      // Vice City is an open-world story map: no Battle Royale shrinking zone bots!
      this.practiceMode = true;
      this.totalAliveStart = 1;
      return;
    }

    const exactBots = Math.max(0, Math.min(30, Math.round(this.botCount)));
    const alliesNeeded = this.mode === 'squad' ? 2 : this.mode === 'duo' ? 1 : 0;
    // In Solo with 0 bots, spawn ZERO bots for pure free exploration / practice
    const totalAllies = this.phase === 'playing' && this.mode === 'solo' ? 0 : alliesNeeded;
    const totalEnemies = exactBots;

    let idCounter = 2;
    for (let i = 0; i < totalAllies; i++) {
      const sx = i === 0 ? -2.2 : 2.2;
      const sz = 23.6;
      const weapon = WEAPON_ORDER[i % WEAPON_ORDER.length];
      const ally = this.createCombatant(idCounter++, `স্কোয়াড-${i + 1}`, 0, false, true, sx, sz, weapon);
      ally.yaw = 0;
      this.combatants.push(ally);
    }

    let nextTeamId = 1;
    for (let i = 0; i < totalEnemies; i++) {
      const angle = (i / Math.max(1, totalEnemies)) * Math.PI * 2 + Math.random() * 0.35;
      const dist = 48 + Math.random() * (this.mapConfig.playableHalf * 0.65);
      let sx = Math.cos(angle) * dist;
      let sz = Math.sin(angle) * dist;
      const clamped = this.pushOutOfObstacles(sx, sz, 1.2);
      sx = clamped.x;
      sz = clamped.z;
      const weapon = WEAPON_ORDER[i % WEAPON_ORDER.length];
      const name = BOT_NAMES[i % BOT_NAMES.length];
      this.combatants.push(
        this.createCombatant(idCounter++, name, nextTeamId++, false, false, sx, sz, weapon),
      );
    }

    this.practiceMode = totalEnemies === 0;
    this.totalAliveStart = this.combatants.length;

    // Apply Vice City saved player state (position, ammo, holster, HP) cleanly
    if (this.mapConfig.id === 'vice_city' && !this.isMultiplayer) {
      const p = this.getPlayer();
      const saved = loadViceSave();
      if (p) {
        if (saved) {
          p.x = saved.playerX;
          p.z = saved.playerZ;
          p.y = Math.max(this.mapConfig.waterY, groundHeightAt(p.x, p.z, this.mapConfig));
          p.yaw = saved.playerYaw;
          p.hp = THREE.MathUtils.clamp(saved.hp || 100, 25, p.maxHp);
          if (saved.weaponReserveAmmo) {
            p.reserve = { ...p.reserve, ...saved.weaponReserveAmmo };
          }
          if (saved.activeWeaponId) p.weaponId = saved.activeWeaponId;
        }
        if (p.rig.weaponGroup) p.rig.weaponGroup.visible = !this.weaponHolstered;
      }
    }
  }

  public setMap(mapId: MapId): void {
    if (!this.initialized || this.mapConfig.id === mapId) return;
    this.rebuildWorld(mapId);
    this.showNote(`ম্যাপ পরিবর্তন হয়েছে: ${this.mapConfig.name} (${this.mapConfig.sizeLabel})`);
    this.emitHud();
  }

  public applySettings(next: GameSettings): void {
    this.settings = { ...next };
    this.audio.setVolume(next.volume);
    if (!this.isSoftwareGl) {
      const pr = next.graphics === 'low' ? 0.85 : next.graphics === 'high' ? Math.min(window.devicePixelRatio, 2) : Math.min(window.devicePixelRatio, 1.4);
      this.renderer.setPixelRatio(pr);
      this.renderer.shadowMap.enabled = next.graphics !== 'low';
    }
    const fogScale = next.graphics === 'low' ? 1.35 : next.graphics === 'high' ? 0.82 : 1.0;
    this.scene.fog = new THREE.FogExp2(this.mapConfig.fogHex, this.mapConfig.fogDensity * fogScale);
    if (this.initialized) this.emitHud();
  }

  public setCharacter(id: CharacterId): void {
    this.characterId = id;
    const skin = CHARACTERS[id];
    const p = this.getPlayer();
    if (p) {
      p.rig.uniformMat.color.setHex(skin.uniformHex);
      p.rig.armorMat.color.setHex(skin.armorHex);
      p.rig.accentMat.color.setHex(skin.visorHex);
      p.rig.packMat.color.setHex(skin.packHex);
    }
    if (!this.initialized) return;
    this.showNote(`ক্যারেক্টার পরিবর্তিত: ${skin.name}`);
    this.emitHud();
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    if (!this.initialized) return;
    if (this.phase === 'lobby') this.spawnInitialShowcase();
    this.emitHud();
  }

  public setBotCount(count: number): void {
    this.botCount = Math.max(0, Math.min(30, Math.round(count)));
    if (!this.initialized) return;
    if (this.phase === 'lobby') this.spawnInitialShowcase();
    this.emitHud();
  }

  public startMatch(): void {
    if (!this.initialized) return;
    this.audio.unlock();
    this.phase = 'playing';
    this.resetZoneForMap();
    this.airdropTimer = 14;
    this.elapsedMatch = 0;
    this.kills = 0;
    this.headshots = 0;
    this.damageDealt = 0;
    this.damageBlocked = 0;
    this.distanceTraveled = 0;
    this.killFeed = [];
    this.summary = null;
    this.recoilPitchOffset = 0;
    this.recoilYawOffset = 0;
    this.hitFlash = 0;
    this.killFlash = 0;
    this.damageVignette = 0;
    this.spawnInitialShowcase();
    const isVice = this.mapConfig.id === 'vice_city' && !this.isMultiplayer;
    this.showNote(
      isVice
        ? 'টাস্ক-১: কেন্দ্রীয় ব্যাংক থেকে ৳১,০০,০০০ সংগ্রহ করে নিজের বাড়ি বা ব্যাংকে জমা দিন!'
        : this.practiceMode
          ? `${this.mapConfig.name} — একা প্র্যাকটিস মোড (০ বট): রাস্তা, বিল্ডিং, লুট ও গাড়ি পরীক্ষা করুন!`
          : `${this.mapConfig.name} — ${this.botCount} জন বটের সাথে ম্যাচ শুরু হয়েছে, বিল্ডিংয়ে লুট নিন!`,
    );
    this.emitHud();
  }

  public returnToLobby(): void {
    this.phase = 'lobby';
    this.isMultiplayer = false;
    this.respawnTimer = 0;
    this.remoteAvatars.forEach((av) => {
      this.scene.remove(av.rig.group);
      this.scene.remove(av.nameSprite);
    });
    this.remoteAvatars.clear();
    this.audio.updateVehicleEngine(false, 0);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.emitHud();
  }

  public setMultiplayerClient(mp: MultiplayerClient | null): void {
    this.mp = mp;
  }

  private makeNameSprite(name: string, isAlly: boolean): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 52;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = isAlly ? 'rgba(30, 74, 128, 0.88)' : 'rgba(138, 34, 30, 0.88)';
    ctx.fillRect(10, 6, 236, 40);
    ctx.strokeStyle = isAlly ? '#6fb3ff' : '#ff7b70';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 6, 236, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name.slice(0, 14), 128, 27);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(2.4, 0.48, 1);
    return sp;
  }

  public startMultiplayerMatch(opts: {
    mapId: MapId;
    localTeam: TeamId;
    includeBots: boolean;
    targetKills: number;
    spawn: { x: number; z: number; yaw: number };
  }): void {
    this.audio.unlock();
    this.isMultiplayer = true;
    this.localTeam = opts.localTeam;
    this.mpIncludeBots = opts.includeBots;
    this.mpTargetKills = opts.targetKills;
    this.teamBlueScore = 0;
    this.teamRedScore = 0;
    this.respawnTimer = 0;
    this.practiceMode = true; // no shrinking storm in 2-team custom deathmatch
    if (this.mapConfig.id !== opts.mapId) {
      this.rebuildWorld(opts.mapId);
    }
    this.phase = 'playing';
    this.botCount = opts.includeBots ? 6 : 0;
    this.elapsedMatch = 0;
    this.kills = 0;
    this.headshots = 0;
    this.damageDealt = 0;
    this.damageBlocked = 0;
    this.distanceTraveled = 0;
    this.killFeed = [];
    this.summary = null;
    this.clearEntities();
    this.spawnVehicles();
    this.spawnLootDrops();

    const p = this.createCombatant(1, 'আপনি', opts.localTeam, true, false, opts.spawn.x, opts.spawn.z, 'ak47');
    p.yaw = opts.spawn.yaw;
    p.y = getSurfaceHeightAt(p.x, p.z, 3, this.mapConfig);
    this.combatants.push(p);

    if (opts.includeBots) {
      let idC = 100;
      for (let i = 0; i < 6; i++) {
        const bTeam: TeamId = i % 2 === 0 ? 0 : 1;
        const bx = (i - 2.5) * 14;
        const bz = bTeam === 0 ? 80 : -80;
        const isAlly = bTeam === opts.localTeam;
        this.combatants.push(this.createCombatant(idC++, BOT_NAMES[i % BOT_NAMES.length], bTeam, false, isAlly, bx, bz, WEAPON_ORDER[i % WEAPON_ORDER.length]));
      }
    }
    this.showNote(`${this.mapConfig.name} — কাস্টম ২-দল ম্যাচ শুরু! (${opts.localTeam === 0 ? 'টিম নীল' : 'টিম লাল'})`);
    this.emitHud();
  }

  public updateRemotePlayer(st: RemotePlayerUpdate): void {
    if (!this.isMultiplayer) return;
    let av = this.remoteAvatars.get(st.id);
    if (!av) {
      const isAlly = st.team === this.localTeam;
      const skin = CHARACTERS[st.characterId] ?? CHARACTERS.desert_fox;
      const rig = createSoldierMesh(isAlly ? 0x3b82f6 : 0xdc4c3e, false, {
        uniformHex: isAlly ? 0x245c9e : 0x9e2c26,
        armorHex: skin.armorHex,
        visorHex: isAlly ? 0x7dd3fc : 0xff8a7a,
        packHex: skin.packHex,
      });
      const nameSprite = this.makeNameSprite(st.name, isAlly);
      rig.group.position.set(st.x, st.y, st.z);
      nameSprite.position.set(st.x, st.y + 2.55, st.z);
      this.scene.add(rig.group);
      this.scene.add(nameSprite);
      av = {
        rig,
        nameSprite,
        x: st.x,
        y: st.y,
        z: st.z,
        tx: st.x,
        ty: st.y,
        tz: st.z,
        yaw: st.yaw,
        tyaw: st.yaw,
        team: st.team,
        name: st.name,
        alive: st.alive,
        walkCycle: 0,
        inVehicle: st.inVehicle,
      };
      this.remoteAvatars.set(st.id, av);
    }
    av.tx = st.x;
    av.ty = st.y;
    av.tz = st.z;
    av.tyaw = st.yaw;
    av.alive = st.alive;
    av.inVehicle = st.inVehicle;
    av.rig.group.visible = st.alive && !st.inVehicle;
    av.nameSprite.visible = st.alive;
    av.rig.group.scale.y = st.crouching ? 0.78 : 1.0;
  }

  public removeRemotePlayer(id: string): void {
    const av = this.remoteAvatars.get(id);
    if (!av) return;
    this.scene.remove(av.rig.group);
    this.scene.remove(av.nameSprite);
    this.remoteAvatars.delete(id);
  }

  public spawnRemoteTracer(data: {
    id: string;
    x: number;
    y: number;
    z: number;
    dx: number;
    dy: number;
    dz: number;
    weaponId: WeaponId;
  }): void {
    const def = WEAPONS[data.weaponId] ?? WEAPONS.ak47;
    const p = this.getPlayer();
    const dist = p ? Math.hypot(data.x - p.x, data.z - p.z) : 0;
    this.audio.playGunshot(data.weaponId, THREE.MathUtils.clamp(dist / 150, 0, 1));
    const mesh = new THREE.Mesh(this.tracerGeo, this.tracerMatEnemy);
    mesh.position.set(data.x, data.y, data.z);
    _vecB.set(data.x + data.dx, data.y + data.dy, data.z + data.dz);
    mesh.lookAt(_vecB);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      x: data.x,
      y: data.y,
      z: data.z,
      vx: data.dx * def.bulletSpeed,
      vy: data.dy * def.bulletSpeed,
      vz: data.dz * def.bulletSpeed,
      life: def.range / def.bulletSpeed,
      ownerId: -999,
      ownerTeam: this.localTeam, // visual only; server handles authoritative hit!
      weaponId: data.weaponId,
    });
  }

  public handleLocalHit(hp: number, fromName: string, isHeadshot: boolean): void {
    const p = this.getPlayer();
    if (!p) return;
    p.hp = hp;
    this.damageVignette = Math.min(1, this.damageVignette + (isHeadshot ? 0.85 : 0.55));
    this.audio.playDamageTaken();
    if (hp <= 0) {
      p.alive = false;
      p.rig.group.visible = false;
      this.respawnTimer = 3.5;
      this.showNote(`${fromName} আপনাকে এলিমিনেট করেছেন! ৩.৫ সেকেন্ডে রিস্পন...`);
    }
    this.emitHud();
  }

  public handleRemoteKill(data: {
    killerId: string;
    killerName: string;
    killerTeam: TeamId;
    victimId: string;
    victimName: string;
    weaponId: WeaponId;
    isHeadshot: boolean;
    teamBlueScore: number;
    teamRedScore: number;
  }): void {
    this.teamBlueScore = data.teamBlueScore;
    this.teamRedScore = data.teamRedScore;
    const iKilled = this.mp?.playerId === data.killerId;
    const iDied = this.mp?.playerId === data.victimId;
    if (iKilled) {
      this.kills += 1;
      if (data.isHeadshot) this.headshots += 1;
      this.killFlash = 1;
      this.showNote(`এলিমিনেট: ${data.victimName}${data.isHeadshot ? ' (হেডশট)' : ''}`);
    }
    this.killFeed.unshift({
      id: this.nextId++,
      killer: data.killerName,
      victim: data.victimName,
      weapon: WEAPONS[data.weaponId]?.name ?? data.weaponId,
      isHeadshot: data.isHeadshot,
      isPlayerInvolved: iKilled || iDied,
    });
    if (this.killFeed.length > 5) this.killFeed.pop();
    this.emitHud();
  }

  public handleRemoteRespawn(id: string, spawn: { x: number; z: number; yaw: number }): void {
    if (this.mp?.playerId === id) {
      const p = this.getPlayer();
      if (p) {
        p.alive = true;
        p.hp = p.maxHp;
        p.x = spawn.x;
        p.z = spawn.z;
        p.y = getSurfaceHeightAt(p.x, p.z, 3, this.mapConfig);
        p.yaw = spawn.yaw;
        p.inVehicleId = null;
        p.rig.group.visible = true;
        this.respawnTimer = 0;
        this.showNote('আপনি আবার রিস্পন হয়েছেন — যুদ্ধ চালিয়ে যান!');
      }
    } else {
      const av = this.remoteAvatars.get(id);
      if (av) {
        av.alive = true;
        av.x = spawn.x;
        av.tx = spawn.x;
        av.z = spawn.z;
        av.tz = spawn.z;
        av.ty = getSurfaceHeightAt(spawn.x, spawn.z, 3, this.mapConfig);
        av.rig.group.visible = true;
        av.nameSprite.visible = true;
      }
    }
    this.emitHud();
  }

  public handleMultiplayerMatchEnd(winnerTeam: TeamId): void {
    const won = winnerTeam === this.localTeam;
    this.phase = won ? 'victory' : 'eliminated';
    this.summary = {
      won,
      placement: won ? 1 : 2,
      totalAliveStart: Math.max(2, this.remoteAvatars.size + 1),
      kills: this.kills,
      headshots: this.headshots,
      damageDealt: this.damageDealt,
      damageBlocked: this.damageBlocked,
      survivalSeconds: Math.round(this.elapsedMatch),
      distanceTraveled: Math.round(this.distanceTraveled),
    };
    this.audio.updateVehicleEngine(false, 0);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.audio.updateVehicleEngine(false, 0);
      this.keys.clear();
      this.mouseDown = false;
      this.rightMouseDown = false;
    }
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud();
  }

  public selectWeapon(id: WeaponId): void {
    const p = this.getPlayer();
    if (!p || !p.alive) return;
    if (this.mapConfig.id === 'vice_city' && !this.isMultiplayer) {
      if (!this.ownedWeaponTiers[id]) {
        this.showNote('এই অস্ত্রটি আগে গান শপ থেকে কিনে নিন!');
        return;
      }
      this.weaponHolstered = false;
      if (p.rig.weaponGroup) p.rig.weaponGroup.visible = true;
    }
    if (p.weaponId === id) {
      this.emitHud();
      return;
    }
    p.weaponId = id;
    p.reloadTimer = 0;
    this.audio.playReloadClick();
    this.emitHud();
  }

  public toggleHolster(): void {
    const p = this.getPlayer();
    if (!p || !p.alive) return;
    this.weaponHolstered = !this.weaponHolstered;
    if (p.rig.weaponGroup) p.rig.weaponGroup.visible = !this.weaponHolstered;
    this.showNote(this.weaponHolstered ? 'অস্ত্র খাপে রাখা হয়েছে — এখন হাত খালি' : `হাতে নেওয়া হয়েছে: ${WEAPONS[p.weaponId].name}`);
    this.persistViceSave();
    this.emitHud();
  }

  public setPhoneOpen(open: boolean): void {
    if (open && this.ownedPhoneTier <= 0) {
      this.showNote('প্রথমে মোবাইল শপ থেকে একটি ফোন কিনুন!');
      return;
    }
    this.phoneOpen = open;
    if (open && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.emitHud();
  }

  public closeViceModal(): void {
    this.activeModal = null;
    this.emitHud();
  }

  public openBankAccount(name: string, pin: string, initialDeposit: number): boolean {
    const cleanName = name.trim();
    const cleanPin = pin.replace(/\D/g, '').slice(0, 4);
    if (cleanName.length < 2) {
      this.showNote('অনুগ্রহ করে সঠিক নাম লিখুন');
      return false;
    }
    if (cleanPin.length !== 4) {
      this.showNote('৪ সংখ্যার একটি PIN সেট করুন');
      return false;
    }
    const dep = Math.max(0, Math.min(Math.round(initialDeposit), this.carriedCash));
    const accNo = generateAccountNumber();
    this.carriedCash -= dep;
    this.bankAccount = {
      opened: true,
      accountName: cleanName,
      accountNumber: accNo,
      pin: cleanPin,
      balance: dep,
      cardLast4: accNo.slice(-4),
      transactions: [],
    };
    if (dep > 0) {
      this.bankAccount = pushTransaction(this.bankAccount, 'প্রাথমিক জমা (ব্যাংক)', dep, 'bank');
    }
    this.syncTotalProgress();
    this.persistViceSave();
    this.audio.playHealComplete();
    this.showNote(`অভিনন্দন! ব্যাংক অ্যাকাউন্ট চালু হয়েছে (${accNo})`);
    this.emitHud();
    return true;
  }

  public bankDeposit(amount: number, source: 'bank' | 'atm' = 'bank'): boolean {
    if (!this.bankAccount.opened) {
      this.showNote('আগে ব্যাংক অফিসারের কাছ থেকে অ্যাকাউন্ট খুলুন!');
      return false;
    }
    const amt = Math.min(Math.round(amount), this.carriedCash);
    if (amt <= 0) {
      this.showNote('পকেটে জমা দেওয়ার মতো টাকা নেই');
      return false;
    }
    this.carriedCash -= amt;
    this.bankAccount.balance += amt;
    this.bankAccount = pushTransaction(
      this.bankAccount,
      source === 'atm' ? 'এটিএম জমা' : 'ব্যাংক কাউন্টার জমা',
      amt,
      source,
    );
    this.syncTotalProgress();
    this.persistViceSave();
    this.audio.playHealComplete();
    this.showNote(`${formatTaka(amt)} ব্যাংকে জমা হয়েছে!`);
    this.emitHud();
    return true;
  }

  public bankWithdraw(amount: number, pin?: string): boolean {
    if (!this.bankAccount.opened) return false;
    if (pin !== undefined && pin !== this.bankAccount.pin) {
      this.showNote('ভুল PIN নম্বর!');
      return false;
    }
    const space = Math.max(0, this.pocketCap - this.carriedCash);
    if (space <= 0) {
      this.showNote(`পকেট ভর্তি! (সর্বোচ্চ ${formatTaka(this.pocketCap)})`);
      return false;
    }
    const amt = Math.min(Math.round(amount), this.bankAccount.balance, space);
    if (amt <= 0) {
      this.showNote('ব্যাংকে পর্যাপ্ত ব্যালেন্স নেই');
      return false;
    }
    this.bankAccount.balance -= amt;
    this.carriedCash += amt;
    this.bankAccount = pushTransaction(this.bankAccount, 'এটিএম উত্তোলন', -amt, 'atm');
    this.syncTotalProgress();
    this.persistViceSave();
    this.audio.playReloadClick();
    this.showNote(`${formatTaka(amt)} পকেটে উত্তোলন হয়েছে`);
    this.emitHud();
    return true;
  }

  public safeDeposit(amount: number): boolean {
    const amt = Math.min(Math.round(amount), this.carriedCash);
    if (amt <= 0) {
      this.showNote('পকেটে জমা দেওয়ার মতো টাকা নেই');
      return false;
    }
    this.carriedCash -= amt;
    this.safeCash += amt;
    this.syncTotalProgress();
    this.persistViceSave();
    this.audio.playHealComplete();
    this.showNote(`বাড়ির সিন্দুকে ${formatTaka(amt)} নিরাপদে জমা হয়েছে!`);
    this.emitHud();
    return true;
  }

  public safeWithdraw(amount: number): boolean {
    const space = Math.max(0, this.pocketCap - this.carriedCash);
    if (space <= 0) {
      this.showNote(`পকেট ভর্তি! (সর্বোচ্চ ${formatTaka(this.pocketCap)})`);
      return false;
    }
    const amt = Math.min(Math.round(amount), this.safeCash, space);
    if (amt <= 0) {
      this.showNote('সিন্দুকে পর্যাপ্ত টাকা নেই');
      return false;
    }
    this.safeCash -= amt;
    this.carriedCash += amt;
    this.syncTotalProgress();
    this.persistViceSave();
    this.showNote(`সিন্দুক থেকে ${formatTaka(amt)} নেওয়া হয়েছে`);
    this.emitHud();
    return true;
  }

  public buyPhone(tier: number): boolean {
    const def = PHONE_CATALOG.find((x) => x.tier === tier);
    if (!def) return false;
    if (this.ownedPhoneTier >= tier) {
      this.showNote('এই ফোন বা এর চেয়ে উন্নত মডেল ইতিমধ্যে আপনার কাছে আছে');
      return false;
    }
    if (!this.spendFromAccountOrPocket(def.price, `মোবাইল: ${def.name}`, 'shop')) return false;
    this.ownedPhoneTier = tier;
    this.audio.playHealComplete();
    this.showNote(`${def.name} কেনা হয়েছে! এখন 'ফোন' বাটন দিয়ে কল ও ব্যাংকিং করুন।`);
    this.persistViceSave();
    this.emitHud();
    return true;
  }

  public buyWalletUpgrade(level: number): boolean {
    const def = WALLET_UPGRADES.find((w) => w.level === level);
    if (!def || this.walletLevel >= level) return false;
    if (!this.spendFromAccountOrPocket(def.price, `ওয়ালেট আপগ্রেড: ${def.label}`, 'shop')) return false;
    this.walletLevel = level;
    this.pocketCap = def.cap;
    this.audio.playHealComplete();
    this.showNote(`পকেট লিমিট বেড়ে এখন ${formatTaka(def.cap)}!`);
    this.persistViceSave();
    this.emitHud();
    return true;
  }

  public buyGun(weaponId: WeaponId, tier: GunBrandTier): boolean {
    const item = getGunItem(weaponId, tier);
    if (!item) return false;
    const owned = this.ownedWeaponTiers[weaponId] ?? 0;
    if (owned >= tier) {
      this.selectWeapon(weaponId);
      return true;
    }
    if (!this.spendFromAccountOrPocket(item.price, `অস্ত্র: ${item.name}`, 'shop')) return false;
    this.ownedWeaponTiers[weaponId] = tier;
    const p = this.getPlayer();
    if (p) {
      p.reserve[weaponId] += item.ammoBundleQty;
      p.weaponId = weaponId;
      this.weaponHolstered = false;
      if (p.rig.weaponGroup) p.rig.weaponGroup.visible = true;
    }
    this.audio.playHealComplete();
    this.showNote(`${item.name} (${item.qualityLabel}) কেনা হয়েছে!`);
    this.persistViceSave();
    this.emitHud();
    return true;
  }

  public buyAmmo(weaponId: WeaponId): boolean {
    const ownedTier = this.ownedWeaponTiers[weaponId] ?? 1;
    const item = getGunItem(weaponId, ownedTier) ?? GUN_CATALOG.find((g) => g.weaponId === weaponId);
    if (!item) return false;
    if (!this.spendFromAccountOrPocket(item.ammoBundlePrice, `গুলি: ${item.name}`, 'shop')) return false;
    const p = this.getPlayer();
    if (p) p.reserve[weaponId] += item.ammoBundleQty;
    this.audio.playReloadClick();
    this.showNote(`+${item.ammoBundleQty} গুলি যোগ হয়েছে (${WEAPONS[weaponId].name})`);
    this.persistViceSave();
    this.emitHud();
    return true;
  }

  public getHospitalBillCost(): number {
    const base = HOSPITAL_HEAL_BASE_COST + Math.round(this.injuryPct * 6);
    return this.ownedPhoneTier >= 4 ? Math.round(base * 0.8) : base;
  }

  public healAtHospital(): boolean {
    const p = this.getPlayer();
    if (!p) return false;
    const cost = this.getHospitalBillCost();
    if (!this.spendFromAccountOrPocket(cost, 'হাসপাতাল চিকিৎসা বিল', 'hospital')) return false;
    p.hp = p.maxHp;
    p.isBleeding = false;
    p.bleedRate = 0;
    this.injuryPct = 0;
    this.frustrationPct = Math.max(0, this.frustrationPct - 40);
    this.energyPct = Math.min(100, this.energyPct + 35);
    this.audio.playHealComplete();
    this.showNote(`চিকিৎসা সম্পন্ন! (${formatTaka(cost)}) সব গভীর ইনজুরি সেরে গেছে।`);
    this.activeModal = null;
    this.persistViceSave();
    this.emitHud();
    return true;
  }

  public callEmergencyService(service: 'ambulance' | 'police' | 'bank'): void {
    const p = this.getPlayer();
    if (!p || !this.viceData) return;
    if (service === 'bank') {
      const bal = this.bankAccount.opened ? formatTaka(this.bankAccount.balance) : 'অ্যাকাউন্ট খোলা হয়নি';
      this.showNote(`ব্যাংক হেল্পলাইন: ব্যালেন্স ${bal} | সিন্দুক ${formatTaka(this.safeCash)}`);
      return;
    }
    if (service === 'police') {
      this.showNote('পুলিশ কন্ট্রোল রুম: আপনার লোকেশন নথিভুক্ত হয়েছে। শান্ত থাকুন।');
      return;
    }
    if (AMBULANCE_CALL_FEE > 0 && (this.bankAccount.balance >= AMBULANCE_CALL_FEE || this.carriedCash >= AMBULANCE_CALL_FEE)) {
      this.spendFromAccountOrPocket(AMBULANCE_CALL_FEE, 'অ্যাম্বুলেন্স সার্ভিস কল', 'phone');
    }
    this.dispatchAmbulanceTo(p.x, p.z);
    this.phoneOpen = false;
    this.emitHud();
  }

  private dispatchAmbulanceTo(tx: number, tz: number): void {
    const amb = this.vehicles.find((v) => v.kind === 'ambulance' && v.driverId === null);
    if (!amb) {
      this.showNote('সব অ্যাম্বুলেন্স এখন ব্যস্ত — কিছুক্ষণ পর চেষ্টা করুন');
      return;
    }
    this.rescueAmbulanceId = amb.id;
    this.ambulanceActive = true;
    amb.aiTraffic = false;
    const dist = Math.hypot(amb.x - tx, amb.z - tz);
    if (dist > 95) {
      const ang = Math.atan2(amb.z - tz, amb.x - tx);
      amb.x = tx + Math.cos(ang) * 48;
      amb.z = tz + Math.sin(ang) * 48;
      amb.y = groundHeightAt(amb.x, amb.z, this.mapConfig);
    }
    this.audio.playAirdropHorn();
    this.showNote('অ্যাম্বুলেন্স সাইরেন বাজিয়ে আপনার লোকেশনে আসছে!');
  }

  public sleepAtSafeHouseBed(): void {
    const p = this.getPlayer();
    if (!p) return;
    p.hp = Math.min(p.maxHp - this.injuryPct * 0.55, p.hp + 35);
    this.frustrationPct = Math.max(0, this.frustrationPct - 55);
    this.energyPct = 100;
    this.audio.playHealComplete();
    this.showNote('আরামদায়ক বিশ্রাম শেষ — এনার্জি ১০০% ও স্ট্রেস কমেছে!');
    this.persistViceSave();
    this.emitHud();
  }

  public startMaternityCutscene(): void {
    if (!this.viceData) return;
    this.activeModal = null;
    this.phoneOpen = false;
    this.maternityActive = true;
    this.maternityTimer = 0;
    if (this.maternityRig) this.scene.remove(this.maternityRig.group);
    const h = this.viceData.hospitalReceptionPos;
    this.maternityRig = buildMaternityHospitalCutscene(h.x + 1.5, h.y, h.z + 2.5);
    this.scene.add(this.maternityRig.group);
    this.emitHud();
  }

  public exitMaternityCutscene(silent = false): void {
    this.maternityActive = false;
    this.maternityTimer = 0;
    if (this.maternityRig) {
      this.scene.remove(this.maternityRig.group);
      this.maternityRig = null;
    }
    if (!silent) {
      this.showNote('হাসপাতালের বিশেষ দৃশ্য শেষ হয়েছে');
      this.emitHud();
    }
  }

  public exportSaveBackupString(): string {
    this.persistViceSave();
    const cur = loadViceSave() ?? createDefaultViceSave();
    return exportViceSaveCode(cur);
  }

  public importSaveBackupString(code: string): boolean {
    const parsed = importViceSaveCode(code);
    if (!parsed) {
      this.showNote('ব্যাকআপ কোড সঠিক নয়!');
      return false;
    }
    saveViceSave(parsed);
    this.resetViceCityState();
    const p = this.getPlayer();
    if (p) {
      p.x = parsed.playerX;
      p.z = parsed.playerZ;
      p.y = groundHeightAt(p.x, p.z, this.mapConfig);
      p.yaw = parsed.playerYaw;
      p.hp = parsed.hp;
      if (parsed.weaponReserveAmmo) p.reserve = { ...p.reserve, ...parsed.weaponReserveAmmo };
    }
    this.showNote('ব্যাকআপ সেভ সফলভাবে রিস্টোর হয়েছে!');
    this.emitHud();
    return true;
  }

  public triggerReload(): void {
    const p = this.getPlayer();
    if (!p || !p.alive || p.inVehicleId !== null) return;
    this.startReload(p);
  }

  public triggerHeal(kind: 'bandage' | 'medkit'): void {
    const p = this.getPlayer();
    if (!p || !p.alive || p.inVehicleId !== null) return;
    if (kind === 'bandage' && p.bandages <= 0) return void this.showNote('ব্যান্ডেজ শেষ হয়ে গেছে');
    if (kind === 'medkit' && p.medkits <= 0) return void this.showNote('মেডকিট শেষ হয়ে গেছে');
    if (p.hp >= p.maxHp && !p.isBleeding) return void this.showNote('স্বাস্থ্য সম্পূর্ণ ঠিক আছে');
    p.healKind = kind;
    p.healTimer = kind === 'bandage' ? 1.8 : 3.0;
    this.showNote(kind === 'bandage' ? 'ব্যান্ডেজ লাগানো হচ্ছে...' : 'মেডকিট ব্যবহার হচ্ছে...');
  }

  public setFlyVerticalInput(dir: -1 | 0 | 1): void {
    this.flyVerticalInput = dir;
  }

  public advanceStory(): void {
    if (!this.storyActive) return;
    if (this.storyStep >= 8) {
      this.exitStory(false);
      return;
    }
    this.applyStoryStage(this.storyStep + 1);
    this.emitHud();
  }

  public exitStory(silent = false): void {
    if (!this.storyActive && !this.morningRig && !this.nightSleepRig && !this.wardrobeRig) return;
    this.storyActive = false;
    this.storyStep = 0;
    this.storyTimer = 0;
    this.storyStepDuration = 0;
    if (this.nightSleepRig) {
      this.scene.remove(this.nightSleepRig);
      this.nightSleepRig = null;
    }
    if (this.wardrobeRig) {
      this.scene.remove(this.wardrobeRig.group);
      this.wardrobeRig = null;
    }
    if (this.morningRig) {
      this.scene.remove(this.morningRig.group);
      this.morningRig = null;
    }
    if (this.viceData?.safeHouseAlmirahDoors) {
      this.viceData.safeHouseAlmirahDoors.left.rotation.y = 0;
      this.viceData.safeHouseAlmirahDoors.right.rotation.y = 0;
    }
    if (this.viceData?.sunriseSun) {
      this.viceData.sunriseSun.visible = false;
    }
    if (this.storyPartner) {
      this.storyPartner.rig.group.visible = true;
      this.storyPartner.rig.leftArm.rotation.set(0.05, 0, 0);
      this.storyPartner.rig.rightArm.rotation.set(0, 0, 0);
      this.storyPartner.rig.leftLeg.rotation.set(0, 0, 0);
      this.storyPartner.rig.rightLeg.rotation.set(0, 0, 0);
      this.storyPartner.rig.headGroup.rotation.set(0, 0, 0);
      this.storyPartner = null;
    }
    const p = this.getPlayer();
    if (p) {
      p.rig.group.visible = p.inVehicleId === null;
      p.rig.headGroup.rotation.set(0, 0, 0);
      p.rig.leftArm.rotation.set(0.65, 0, 0);
      p.rig.rightArm.rotation.set(0, 0, 0);
      p.rig.leftLeg.rotation.set(0, 0, 0);
      p.rig.rightLeg.rotation.set(0, 0, 0);
    }
    // Restore Vice City bright morning sunlight
    this.scene.background = new THREE.Color(this.mapConfig.skyHex);
    this.sunLight.color.setHex(this.mapConfig.sunHex);
    this.sunLight.intensity = this.mapConfig.sunIntensity;
    this.hemiLight.intensity = 0.88;
    if (!silent) {
      // Completing companion recovery heals deep injury, relieves frustration, boosts energy & sets 5-min cooldown
      const pHeal = this.getPlayer();
      if (pHeal) {
        pHeal.hp = pHeal.maxHp;
        pHeal.isBleeding = false;
        pHeal.bleedRate = 0;
      }
      this.injuryPct = 0;
      this.frustrationPct = 0;
      this.energyPct = 100;
      this.storyCooldownUntil = Date.now() + STORY_COOLDOWN_MS;
      this.persistViceSave();
      this.showNote('গভীর ইনজুরি সেরেছে, স্ট্রেস দূর হয়েছে ও এনার্জি ১০০%! (পরবর্তী ৫ মিনিট পর)');
      this.emitHud();
    }
  }

  private getStoryDialogues(name: string): Array<{ speaker: string; line: string; timeLabel: string; duration: number }> {
    return [
      {
        speaker: name,
        line: `"অ্যাই! রাস্তায় এভাবে দাঁড়িয়ে আছো কেন? সারাদিন দেখি শহরের এক প্রান্ত থেকে আরেক প্রান্তে ছুটে বেড়াও!"`,
        timeLabel: 'বিকেল ৪:৩০ — শহরের রাস্তা',
        duration: 0,
      },
      {
        speaker: 'আপনি',
        line: `"সত্যি বলতে কী ${name}, ব্যস্ততার মাঝেও তোমার কথাই মনে হচ্ছিল... চলো না, আজ আমার বাড়িতে গিয়ে একটু নিরিবিলিতে সময় কাটাই?"`,
        timeLabel: 'বিকেল ৫:১৫ — অভিমান ও মানভঞ্জন',
        duration: 0,
      },
      {
        speaker: name,
        line: `"বাহ! তোমার ঘরটা তো বেশ গোছানো—বড় টিভি, সোফা, ফ্রিজ, আলমারি সবই আছে! দরজাটা বন্ধ করে দাও।"`,
        timeLabel: 'সন্ধ্যা ৬:৫০ — নিজের বাড়িতে প্রবেশ',
        duration: 4.2,
      },
      {
        speaker: `আপনি ও ${name}`,
        line: `"আমি একটু ঘামের জামাটা বদলে আসি... হ্যাঙ্গারে ঝুলিয়ে আলমারি থেকে ফ্রেশ শার্টটা পরে নিই।" — "ঠিক আছে, আমি এখানে দাঁড়িয়ে দেখছি।"`,
        timeLabel: 'সন্ধ্যা ৭:০৫ — পোশাক বদলানো ও আলমারি',
        duration: 8.4,
      },
      {
        speaker: 'আপনি',
        line: `"এখন একটু ক্ষুধা পেয়েছে—তুমি কী খাবে বলো? তুমি রান্না করবে, নাকি আজ আমিই তোমার জন্য রান্না করবো?"`,
        timeLabel: 'সন্ধ্যা ৭:৩০ — রান্নাঘরের পাশে',
        duration: 4.4,
      },
      {
        speaker: `আপনি ও ${name}`,
        line: `"দুজনে মিলে রান্না ও খাওয়া সেরে সোফায় বসে অনেক গল্প হলো... বাইরে নিস্তব্ধ রাত, আর ঘরের ভেতর শুধুই আপন সময়।"`,
        timeLabel: 'রাত ৯:৪৫ — খাওয়া ও আড্ডা',
        duration: 4.6,
      },
      {
        speaker: 'গল্প',
        line: `"গভীর রাত... সারাদিনের ব্যস্ততার পর দুজনে একই বিছানায় পাশাপাশি শুয়ে ঘুমিয়ে পড়ে।"`,
        timeLabel: 'রাত ১২:১৫ — একই বিছানায় ঘুম',
        duration: 4.6,
      },
      {
        speaker: 'সকালের সূর্যোদয়',
        line: `"ভোর হলো... শহরের নদীর ওপার থেকে সোনালি সূর্য উঠছে, ভোরের আলো জানালার কাঁচ ভেদ করে ঘরের ভেতর ঢুকে পড়ছে!"`,
        timeLabel: 'সকাল ৬:০৫ — বাইরের সূর্যোদয়',
        duration: 4.6,
      },
      {
        speaker: name,
        line: `"উফ, সকাল হয়ে গেছে! আড়মোড়া ভাঙতেই চাদর সরে গেল... তুমি প্যান্ট আর শার্ট পরো, আমি চাদরটা বুকে তুলে জড়িয়ে নিচ্ছি!"`,
        timeLabel: 'সকাল ৬:২০ — বিছানায় সকাল',
        duration: 10.0,
      },
    ];
  }

  private startCompanionStory(npc: AmbientNpc): void {
    const p = this.getPlayer();
    if (!p || !this.viceData) return;
    const remMs = this.storyCooldownUntil - Date.now();
    if (remMs > 0) {
      const remSec = Math.ceil(remMs / 1000);
      const mins = Math.floor(remSec / 60);
      const secs = remSec % 60;
      this.showNote(`একটু বিশ্রাম নিন! পরবর্তী রিকভারি দৃশ্য ${mins}:${secs.toString().padStart(2, '0')} পরে চালু হবে।`);
      return;
    }
    this.storyActive = true;
    this.storyPartner = npc;
    this.mouseDown = false;
    this.rightMouseDown = false;
    this.touch.firing = false;
    this.touch.moveX = 0;
    this.touch.moveZ = 0;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.applyStoryStage(0);
    this.emitHud();
  }

  private applyStoryStage(step: number): void {
    this.storyStep = step;
    this.storyTimer = 0;
    const p = this.getPlayer();
    const npc = this.storyPartner;
    if (!p || !npc || !this.viceData) return;

    const dialogues = this.getStoryDialogues(npc.name);
    this.storyStepDuration = dialogues[step]?.duration ?? 0;

    if (this.nightSleepRig) {
      this.scene.remove(this.nightSleepRig);
      this.nightSleepRig = null;
    }
    if (this.wardrobeRig) {
      this.scene.remove(this.wardrobeRig.group);
      this.wardrobeRig = null;
    }
    if (this.morningRig) {
      this.scene.remove(this.morningRig.group);
      this.morningRig = null;
    }
    if (this.viceData.safeHouseAlmirahDoors) {
      this.viceData.safeHouseAlmirahDoors.left.rotation.y = 0;
      this.viceData.safeHouseAlmirahDoors.right.rotation.y = 0;
    }
    this.viceData.sunriseSun.visible = step === 7;

    if (step === 0 || step === 1) {
      // Street meeting / persuasion facing each other (manual Next!)
      const dx = npc.x - p.x;
      const dz = npc.z - p.z;
      p.yaw = Math.atan2(-dx, -dz);
      p.rig.group.rotation.y = p.yaw;
      p.rig.group.visible = true;
      npc.yaw = Math.atan2(dx, dz);
      npc.rig.group.rotation.y = npc.yaw;
      npc.rig.group.visible = true;
      this.scene.background = new THREE.Color(step === 1 ? 0xd99b6d : this.mapConfig.skyHex);
      this.sunLight.color.setHex(step === 1 ? 0xffb878 : this.mapConfig.sunHex);
      this.sunLight.intensity = step === 1 ? 1.85 : this.mapConfig.sunIntensity;
    } else if (step === 2) {
      // Auto Step 2: Walk into Safe House living room & lock front door!
      const sh = this.viceData.safeHousePos;
      p.x = sh.x - 2.4;
      p.y = sh.y;
      p.z = sh.z - 0.6;
      p.yaw = -Math.PI * 0.25;
      p.rig.group.position.set(p.x, p.y, p.z);
      p.rig.group.rotation.y = p.yaw;
      p.rig.group.visible = true;

      npc.x = sh.x - 1.2;
      npc.y = sh.y;
      npc.z = sh.z - 1.2;
      npc.yaw = Math.PI * 0.75;
      npc.rig.group.position.set(npc.x, npc.y, npc.z);
      npc.rig.group.rotation.y = npc.yaw;
      npc.rig.group.visible = true;

      const shDoor = this.doors.find((d) => d.id === this.viceData?.safeHouseDoorId);
      if (shDoor) {
        shDoor.open = false;
        this.openDoorObsSet.delete(shDoor.obstacleIndex);
      }
      this.scene.background = new THREE.Color(0x526488);
      this.sunLight.color.setHex(0xffc99e);
      this.sunLight.intensity = 1.25;
    } else if (step === 3) {
      // Auto Step 3: Continuous Wardrobe-Change Video (take off shirt -> bare torso -> hang on hanger -> open Almirah -> wear new shirt while partner watches!)
      p.rig.group.visible = false;
      npc.rig.group.visible = false;
      const wp = this.viceData.safeHouseWardrobePos;
      this.wardrobeRig = buildWardrobeChangeCutscene(wp.x, wp.y, wp.z, npc.skinHex, npc.hairHex);
      this.scene.add(this.wardrobeRig.group);

      this.scene.background = new THREE.Color(0x455373);
      this.sunLight.color.setHex(0xffcca0);
      this.sunLight.intensity = 1.22;
      this.hemiLight.intensity = 0.78;
    } else if (step === 4) {
      // Auto Step 4: Standing & walking by Kitchen & Fridge asking what to cook/eat
      const sh = this.viceData.safeHousePos;
      p.x = sh.x + 1.0;
      p.y = sh.y;
      p.z = sh.z - 5.2;
      p.yaw = -Math.PI * 0.48;
      p.rig.group.position.set(p.x, p.y, p.z);
      p.rig.group.rotation.y = p.yaw;
      p.rig.group.visible = true;
      p.rig.uniformMat.color.setHex(0x4b8bbe);

      npc.x = sh.x + 3.4;
      npc.y = sh.y;
      npc.z = sh.z - 6.2;
      npc.yaw = Math.PI * 0.52;
      npc.rig.group.position.set(npc.x, npc.y, npc.z);
      npc.rig.group.rotation.y = npc.yaw;
      npc.rig.group.visible = true;

      this.scene.background = new THREE.Color(0x3a4768);
      this.sunLight.color.setHex(0xffc288);
      this.sunLight.intensity = 1.08;
      this.hemiLight.intensity = 0.7;
    } else if (step === 5) {
      // Auto Step 5: Evening dining & chatting cozily in living room
      const sh = this.viceData.safeHousePos;
      p.x = sh.x - 1.9;
      p.y = sh.y;
      p.z = sh.z - 4.2;
      p.yaw = -Math.PI * 0.45;
      p.rig.group.position.set(p.x, p.y, p.z);
      p.rig.group.rotation.y = p.yaw;
      p.rig.group.visible = true;

      npc.x = sh.x - 0.6;
      npc.y = sh.y;
      npc.z = sh.z - 4.3;
      npc.yaw = Math.PI * 0.55;
      npc.rig.group.position.set(npc.x, npc.y, npc.z);
      npc.rig.group.rotation.y = npc.yaw;
      npc.rig.group.visible = true;

      this.scene.background = new THREE.Color(0x162238);
      this.sunLight.color.setHex(0x8ea6da);
      this.sunLight.intensity = 0.72;
      this.hemiLight.intensity = 0.5;
    } else if (step === 6) {
      // Auto Step 6: Nighttime sleeping together side-by-side in the same double bed!
      p.rig.group.visible = false;
      npc.rig.group.visible = false;
      const bed = this.viceData.safeHouseBedPos;
      this.nightSleepRig = buildSleepingNightCutscene(bed.x, bed.y, bed.z, npc.skinHex, npc.hairHex);
      this.scene.add(this.nightSleepRig);

      this.scene.background = new THREE.Color(0x0b1222);
      this.sunLight.color.setHex(0x6b84be);
      this.sunLight.intensity = 0.35;
      this.hemiLight.intensity = 0.38;
    } else if (step === 7) {
      // Auto Step 7: Outside morning sunrise pan overlooking the river & rising golden sun!
      p.rig.group.visible = false;
      npc.rig.group.visible = false;
      this.viceData.sunriseSun.position.set(220, 6, 25);
      this.scene.background = new THREE.Color(0xd47856);
      this.sunLight.color.setHex(0xffb463);
      this.sunLight.intensity = 1.65;
      this.hemiLight.intensity = 0.78;
    } else if (step === 8) {
      // Auto Step 8: Morning inside sunlit bedroom:
      // Guy rises beside the bed putting on his shirt; partner sits wrapped in chador up to her neck!
      p.rig.group.visible = false;
      npc.rig.group.visible = false;
      const bed = this.viceData.safeHouseBedPos;
      this.morningRig = buildMorningBedroomCutscene(bed.x, bed.y, bed.z, npc.skinHex, npc.hairHex);
      this.scene.add(this.morningRig.group);

      this.scene.background = new THREE.Color(0xf6be83);
      this.sunLight.color.setHex(0xffd58f);
      this.sunLight.intensity = 2.1;
      this.hemiLight.intensity = 0.96;
    }
  }

  public triggerVehicleToggle(): void {
    const p = this.getPlayer();
    if (!p || !p.alive || this.storyActive) return;
    this.audio.unlock();
    if (p.inVehicleId !== null) {
      const v = this.vehicles.find((vh) => vh.id === p.inVehicleId);
      if (v) {
        v.driverId = null;
        p.x = v.x + Math.cos(v.yaw) * 2.8;
        p.z = v.z - Math.sin(v.yaw) * 2.8;
        p.y = groundHeightAt(p.x, p.z, this.mapConfig);
        p.rig.group.visible = true;
      }
      p.inVehicleId = null;
      this.flyVerticalInput = 0;
      this.audio.updateVehicleEngine(false, 0);
      this.showNote('যানবাহন থেকে নেমেছেন');
      return;
    }
    const near = this.findNearestVehicle(p.x, p.z, 6.4);
    if (near && near.hp > 0) {
      near.driverId = p.id;
      near.aiTraffic = false;
      p.inVehicleId = near.id;
      p.healTimer = 0;
      p.rig.group.visible = false;
      const msg =
        near.kind === 'helicopter'
          ? 'হেলিকপ্টার উড়াচ্ছেন! [Space] উপরে উঠুন, [C] নিচে নামুন'
          : near.kind === 'plane'
            ? 'এয়ারপ্লেন চালাচ্ছেন! গতি তুলে [Space] দিয়ে আকাশে উড়ুন'
            : near.kind === 'boat'
              ? 'স্পিডবোট চালাচ্ছেন — নদীর ঢেউয়ের ওপর দ্রুত চলুন!'
              : near.kind === 'police_car'
                ? 'পুলিশ প্যাট্রোল কার চালাচ্ছেন!'
                : 'গাড়ি চালাচ্ছেন — শহরের রাস্তায় ঘুরে বেড়ান';
      this.showNote(msg);
    }
  }

  private findNearestDoor(x: number, y: number, z: number, maxDist: number): InteractiveDoor | null {
    let best: InteractiveDoor | null = null;
    let bestD = maxDist;
    for (const d of this.doors) {
      if (Math.abs(y + 1.1 - d.y) > 2.6) continue;
      const dist = Math.hypot(x - d.x, z - d.z);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    return best;
  }

  private findNearestFurniture(x: number, y: number, z: number, maxDist: number): InteractiveFurniture | null {
    let best: InteractiveFurniture | null = null;
    let bestD = maxDist;
    for (const f of this.furniture) {
      if (f.opened) continue;
      if (Math.abs(y + 0.9 - f.y) > 2.2) continue;
      const dist = Math.hypot(x - f.x, z - f.z);
      if (dist < bestD) {
        bestD = dist;
        best = f;
      }
    }
    return best;
  }

  private findNearestCompanion(x: number, z: number, maxDist: number): AmbientNpc | null {
    let best: AmbientNpc | null = null;
    let bestD = maxDist;
    for (const n of this.ambientNpcs) {
      if (!n.alive || n.gender !== 'female' || n.role !== 'citizen') continue;
      const d = Math.hypot(x - n.x, z - n.z);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  public triggerLoot(): void {
    const p = this.getPlayer();
    if (!p || !p.alive || p.inVehicleId !== null || this.storyActive) return;

    // 0. Vice City Interactions (Bank Cash, Safe, Bank Officer, ATM, Shops, Hospital, Bed, Pickpocket, Companion)
    if (this.mapConfig.id === 'vice_city' && this.viceData) {
      // 0a. Loot cash stacks inside Central Bank (respects pocketCap!)
      for (const cn of this.viceData.cashNodes) {
        if (!cn.taken && Math.hypot(p.x - cn.x, p.z - cn.z) < 3.4) {
          const space = Math.max(0, this.pocketCap - this.carriedCash);
          if (space <= 0) {
            this.showNote(`পকেট ভর্তি! (সর্বোচ্চ ${formatTaka(this.pocketCap)}) আগে ব্যাংকে বা সিন্দুকে জমা দিন!`);
            this.emitHud();
            return;
          }
          cn.taken = true;
          cn.mesh.visible = false;
          this.carriedCash += cn.amount;
          this.wantedStars = Math.max(this.wantedStars, 2);
          this.wantedCooldownPct = 0;
          this.policeSeenTimer = 0;
          this.frustrationPct = Math.min(100, this.frustrationPct + 12);
          for (const n of this.ambientNpcs) {
            if (n.role === 'guard' || n.role === 'manager' || n.role === 'police') n.alerted = true;
          }
          this.audio.playAirdropHorn();
          this.showNote(`+${formatTaka(cn.amount)} ব্যাংক থেকে লুট! দ্রুত পালিয়ে নিরাপদে জমা দিন!`);
          this.persistViceSave();
          this.emitHud();
          return;
        }
      }

      // 0b. Bank Officer Account Opening / Banking Desk
      if (Math.hypot(p.x - this.viceData.bankOfficerPos.x, p.z - this.viceData.bankOfficerPos.z) < 4.0) {
        this.activeModal = 'bank_account';
        if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
        this.emitHud();
        return;
      }

      // 0c. ATM Booths
      for (const atm of this.viceData.atmPoints) {
        if (Math.hypot(p.x - atm.x, p.z - atm.z) < 3.4) {
          this.activeModal = 'atm';
          if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
          this.emitHud();
          return;
        }
      }

      // 0d. Safe House Safe Box / Vault
      if (Math.hypot(p.x - this.viceData.safeHouseSafePos.x, p.z - this.viceData.safeHouseSafePos.z) < 3.6) {
        this.activeModal = 'safehouse_safe';
        if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
        this.emitHud();
        return;
      }

      // 0e. Safe House Bed Quick Sleep
      if (Math.hypot(p.x - this.viceData.safeHouseBedPos.x, p.z - this.viceData.safeHouseBedPos.z) < 3.2) {
        this.sleepAtSafeHouseBed();
        return;
      }

      // 0f. Mobile Shop
      if (Math.hypot(p.x - this.viceData.mobileShopPos.x, p.z - this.viceData.mobileShopPos.z) < 4.2) {
        this.activeModal = 'mobile_shop';
        if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
        this.emitHud();
        return;
      }

      // 0g. Gun Shop / Armory
      if (Math.hypot(p.x - this.viceData.gunShopPos.x, p.z - this.viceData.gunShopPos.z) < 4.2) {
        this.activeModal = 'gun_shop';
        if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
        this.emitHud();
        return;
      }

      // 0h. Hospital Reception & Billing
      if (Math.hypot(p.x - this.viceData.hospitalReceptionPos.x, p.z - this.viceData.hospitalReceptionPos.z) < 4.5) {
        this.activeModal = 'hospital_reception';
        if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
        this.emitHud();
        return;
      }

      // 0i. Second Deposit Bank (quick deposit)
      if (this.carriedCash > 0) {
        for (const dp of this.viceData.depositPoints) {
          if (Math.hypot(p.x - dp.x, p.z - dp.z) < 4.5) {
            this.bankAccount.opened ? this.bankDeposit(this.carriedCash, 'bank') : this.safeDeposit(this.carriedCash);
            return;
          }
        }
      }

      // 0j. Pickpocket nearby citizen (male/vendor/non-police)
      let nearCitizen: AmbientNpc | null = null;
      let bestCD = 2.9;
      for (const n of this.ambientNpcs) {
        if (!n.alive || (n.role !== 'citizen' && n.role !== 'vendor')) continue;
        const d = Math.hypot(p.x - n.x, p.z - n.z);
        if (d < bestCD) {
          bestCD = d;
          nearCitizen = n;
        }
      }
      if (nearCitizen && nearCitizen.gender === 'male') {
        const gain = 180 + Math.floor(Math.random() * 290);
        this.addPocketCash(gain, `${nearCitizen.name}-এর পকেট থেকে`);
        if (Math.random() < 0.45) {
          nearCitizen.hostile = true;
          nearCitizen.alerted = true;
          this.showNote(`${nearCitizen.name} টের পেয়ে গেছে! সে তেড়ে আসছে!`);
        }
        this.frustrationPct = Math.min(100, this.frustrationPct + 6);
        this.emitHud();
        return;
      }

      // 0k. Talk to any nearby female companion -> launch visual story recovery cutscene (5-min cooldown)!
      const partner = this.findNearestCompanion(p.x, p.z, 3.8);
      if (partner) {
        this.startCompanionStory(partner);
        return;
      }
    }

    // 1. Landed Airdrop (Top-tier weapon + instant HP boost + Level-3 Armor!)
    if (this.airdrop && this.airdrop.landed && !this.airdrop.looted) {
      if (Math.hypot(p.x - this.airdrop.x, p.z - this.airdrop.z) < 4.8) {
        this.airdrop.looted = true;
        p.armor = 100;
        p.armorLevel = 3;
        p.helmet = 100;
        p.helmetLevel = 3;
        p.hp = Math.min(p.maxHp, p.hp + 50);
        p.isBleeding = false;
        p.bleedRate = 0;
        p.medkits += 2;
        p.bandages += 3;
        p.reserve.m24 += 18;
        p.reserve.ak47 += 60;
        p.weaponId = 'm24';
        p.mag.m24 = WEAPONS.m24.magSize;
        this.audio.playHealComplete();
        this.showNote('এয়ারড্রপ লুট: M24-TAC, লেভেল-৩ আর্মার ও +৫০ HP!');
        this.emitHud();
        return;
      }
    }

    // 2. Openable Almirah / Searchable Bed inside buildings
    const furn = this.findNearestFurniture(p.x, p.y, p.z, 3.6);
    if (furn) {
      furn.opened = true;
      p.hp = Math.min(p.maxHp, p.hp + 20);
      p.bandages += 2;
      if (furn.kind === 'almirah') {
        p.reserve.ak47 += 45;
        p.reserve.mp5 += 40;
        p.armor = Math.min(100, p.armor + 35);
        p.armorLevel = Math.max(p.armorLevel, 2);
        this.showNote('আলমারি খোলা হয়েছে: অ্যামো, আর্মার ও +২০ HP পাওয়া গেছে!');
      } else {
        p.medkits += 1;
        p.reserve.m24 += 6;
        p.reserve.m870 += 8;
        this.showNote('বিছানা সার্চ সম্পন্ন: মেডকিট, ব্যান্ডেজ ও +২০ HP!');
      }
      this.audio.playReloadClick();
      this.emitHud();
      return;
    }

    // 3. Open / Close Hinged Building Door
    const door = this.findNearestDoor(p.x, p.y, p.z, 3.8);
    if (door) {
      door.open = !door.open;
      if (door.open) this.openDoorObsSet.add(door.obstacleIndex);
      else this.openDoorObsSet.delete(door.obstacleIndex);
      this.audio.playReloadClick();
      this.showNote(door.open ? 'দরজা খোলা হয়েছে' : 'দরজা বন্ধ করা হয়েছে');
      this.emitHud();
      return;
    }

    // 4. Ground / Interior Loot Crate
    const drop = this.findNearestLoot(p.x, p.z, 4.2);
    if (!drop) return;
    drop.picked = true;
    drop.mesh.visible = false;
    if (drop.kind === 'armor') {
      p.armor = 95;
      p.armorLevel = Math.max(p.armorLevel, 3);
      p.helmet = 90;
      p.helmetLevel = Math.max(p.helmetLevel, 3);
    } else if (drop.kind === 'meds') {
      p.medkits += 1;
      p.bandages += 3;
      p.hp = Math.min(p.maxHp, p.hp + 15);
    } else {
      p.reserve.ak47 += 60;
      p.reserve.mp5 += 64;
      p.reserve.m24 += 10;
      p.reserve.m870 += 12;
    }
    this.audio.playReloadClick();
    this.showNote(`লুট নেওয়া হয়েছে: ${drop.label}`);
    this.emitHud();
  }

  public triggerPing(type: PingType = 'enemy'): void {
    const p = this.getPlayer();
    if (!p || !p.alive || this.phase !== 'playing') return;
    this.audio.unlock();
    const dirX = -Math.sin(p.yaw);
    const dirZ = -Math.cos(p.yaw);
    const dist = 36;
    const half = this.mapConfig.playableHalf;
    const px = THREE.MathUtils.clamp(p.x + dirX * dist, -half, half);
    const pz = THREE.MathUtils.clamp(p.z + dirZ * dist, -half, half);
    const py = groundHeightAt(px, pz, this.mapConfig);

    const group = new THREE.Group();
    const color = type === 'enemy' ? 0xdc4c3e : type === 'loot' ? 0xd98a2b : type === 'vehicle' ? 0x4b8bbe : 0x5aa66c;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.22, 11, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    beam.position.y = 5.5;
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), new THREE.MeshBasicMaterial({ color }));
    diamond.position.y = 11.4;
    group.add(beam, diamond);
    group.position.set(px, py, pz);
    this.scene.add(group);

    const label = type === 'enemy' ? 'শত্রু' : type === 'loot' ? 'লুট' : type === 'vehicle' ? 'গাড়ি' : 'এখানে যাও';
    this.pings.push({ id: this.nextId++, type, label, x: px, y: py + 11.8, z: pz, mesh: group, expiresAt: this.elapsedMatch + 10 });
    if (this.pings.length > 5) {
      const old = this.pings.shift();
      if (old) this.scene.remove(old.mesh);
    }
    this.audio.playPing(type === 'enemy');
    this.showNote(`ট্যাকটিক্যাল পিং: ${label} (${Math.round(dist)}m)`);
  }

  public setPtt(active: boolean): void {
    this.pttActive = active;
    if (active) {
      this.audio.unlock();
      this.audio.playPing(false);
    }
    this.emitHud();
  }

  public setTouchInput(partial: Partial<TouchInput>): void {
    Object.assign(this.touch, partial);
  }

  public addTouchLook(dx: number, dy: number): void {
    this.touch.lookDx += dx;
    this.touch.lookDy += dy;
  }

  public triggerJump(): void {
    if (this.phase !== 'playing') return;
    this.touch.jumpQueued = true;
  }

  public toggleCrouch(): void {
    if (this.phase !== 'playing') return;
    this.touch.crouch = !this.touch.crouch;
    this.emitHud();
  }

  public toggleSprint(): void {
    if (this.phase !== 'playing') return;
    this.touch.sprint = !this.touch.sprint;
    this.emitHud();
  }

  public setRotatedViewport(rotated: boolean): void {
    this.rotatedViewport = rotated;
    this.handleResize();
  }

  public resize(): void {
    this.handleResize();
  }

  public addLobbyYaw(delta: number): void {
    this.lobbyYawOffset += delta;
  }

  public requestPointerLock(): void {
    if (this.phase === 'playing' && !this.pointerLocked) {
      try {
        this.renderer.domElement.requestPointerLock();
      } catch {
        // Drag look fallback remains active
      }
    }
  }

  private getPlayer(): Combatant | undefined {
    return this.combatants.find((c) => c.isPlayer);
  }

  private isInsideBuilding(x: number, z: number): boolean {
    return this.interiors.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
  }

  private showNote(text: string): void {
    this.statusNote = text;
    this.statusNoteTimer = 3.0;
  }

  private startReload(c: Combatant): void {
    const def = WEAPONS[c.weaponId];
    if (c.reloadTimer > 0 || c.mag[c.weaponId] >= def.magSize) return;
    if (c.reserve[c.weaponId] <= 0) {
      if (c.isPlayer) this.showNote('রিজার্ভ অ্যামো শেষ');
      return;
    }
    c.reloadTimer = def.reloadTime;
    c.healTimer = 0;
    if (c.isPlayer) this.audio.playReloadClick();
  }

  private findNearestVehicle(x: number, z: number, maxDist: number): Vehicle | null {
    let best: Vehicle | null = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = Math.hypot(x - v.x, z - v.z);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private findNearestLoot(x: number, z: number, maxDist: number): LootDrop | null {
    let best: LootDrop | null = null;
    let bestD = maxDist;
    for (const l of this.loots) {
      if (l.picked) continue;
      const d = Math.hypot(x - l.x, z - l.z);
      if (d < bestD) {
        bestD = d;
        best = l;
      }
    }
    return best;
  }

  private pushOutOfObstacles(x: number, z: number, radius: number, currentY?: number): { x: number; z: number } {
    const half = this.mapConfig.playableHalf;
    let rx = THREE.MathUtils.clamp(x, -half, half);
    let rz = THREE.MathUtils.clamp(z, -half, half);
    for (let i = 0; i < this.obstacles.length; i++) {
      if (this.openDoorObsSet.has(i)) continue;
      const ob = this.obstacles[i];
      if (currentY !== undefined) {
        if (currentY + 0.35 > ob.topY) continue;
        if (ob.minY !== undefined && currentY + 1.8 < ob.minY) continue;
      }
      const cx = THREE.MathUtils.clamp(rx, ob.minX, ob.maxX);
      const cz = THREE.MathUtils.clamp(rz, ob.minZ, ob.maxZ);
      const dx = rx - cx;
      const dz = rz - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          rx = cx + (dx / dist) * radius;
          rz = cz + (dz / dist) * radius;
        } else {
          const left = Math.abs(rx - ob.minX);
          const right = Math.abs(ob.maxX - rx);
          const back = Math.abs(rz - ob.minZ);
          const front = Math.abs(ob.maxZ - rz);
          const m = Math.min(left, right, back, front);
          if (m === left) rx = ob.minX - radius;
          else if (m === right) rx = ob.maxX + radius;
          else if (m === back) rz = ob.minZ - radius;
          else rz = ob.maxZ + radius;
        }
      }
    }
    return { x: rx, z: rz };
  }

  private fireWeapon(shooter: Combatant, aimDirX: number, aimDirY: number, aimDirZ: number): void {
    const def = WEAPONS[shooter.weaponId];
    if (shooter.fireCooldown > 0 || shooter.reloadTimer > 0 || shooter.inVehicleId !== null) return;
    if (shooter.isPlayer && this.mapConfig.id === 'vice_city' && !this.isMultiplayer && this.weaponHolstered) {
      this.showNote('হাত খালি! গুলি করতে আগে অস্ত্র বের করুন (G বা হোলস্টার বাটন)');
      return;
    }
    if (shooter.mag[shooter.weaponId] <= 0) {
      this.startReload(shooter);
      return;
    }

    shooter.mag[shooter.weaponId] -= 1;
    shooter.fireCooldown = 1 / def.fireRate;
    shooter.healTimer = 0;

    shooter.rig.muzzlePoint.getWorldPosition(_vecA);
    const player = this.getPlayer();
    const distToPlayer = player ? Math.hypot(shooter.x - player.x, shooter.z - player.z) : 0;
    this.audio.playGunshot(shooter.weaponId, THREE.MathUtils.clamp(distToPlayer / 150, 0, 1));

    this.muzzleLight.position.copy(_vecA);
    this.muzzleLight.intensity = shooter.isPlayer ? 4.2 : 2.5;
    this.muzzleLightTimer = 0.05;

    const speed = Math.hypot(shooter.vx, shooter.vz);
    const isAds = shooter.isPlayer && (this.rightMouseDown || this.touch.ads);
    const spread = (def.spreadBase + (speed > 2 ? def.spreadMove : 0)) * (isAds ? 0.42 : 1);

    for (let i = 0; i < def.pellets; i++) {
      const dx = aimDirX + (Math.random() - 0.5) * spread;
      const dy = aimDirY + (Math.random() - 0.5) * spread;
      const dz = aimDirZ + (Math.random() - 0.5) * spread;
      const len = Math.hypot(dx, dy, dz) || 1;
      const nx = dx / len;
      const ny = dy / len;
      const nz = dz / len;

      const mesh = new THREE.Mesh(this.tracerGeo, shooter.isPlayer || shooter.isAlly ? this.tracerMatPlayer : this.tracerMatEnemy);
      mesh.position.copy(_vecA);
      _vecB.set(_vecA.x + nx, _vecA.y + ny, _vecA.z + nz);
      mesh.lookAt(_vecB);
      this.scene.add(mesh);

      this.projectiles.push({
        mesh,
        x: _vecA.x,
        y: _vecA.y,
        z: _vecA.z,
        vx: nx * def.bulletSpeed,
        vy: ny * def.bulletSpeed,
        vz: nz * def.bulletSpeed,
        life: def.range / def.bulletSpeed,
        ownerId: shooter.id,
        ownerTeam: shooter.teamId,
        weaponId: shooter.weaponId,
      });
    }

    if (shooter.isPlayer && this.isMultiplayer) {
      this.mp?.sendFire({
        x: _vecA.x,
        y: _vecA.y,
        z: _vecA.z,
        dx: aimDirX,
        dy: aimDirY,
        dz: aimDirZ,
        weaponId: shooter.weaponId,
      });
    }

    if (shooter.isPlayer) {
      const kickMult = isAds ? 0.7 : 1.0;
      this.recoilPitchOffset += def.recoilPitch * kickMult;
      this.recoilYawOffset += (Math.random() - 0.5) * def.recoilYaw * 2 * kickMult;
      if (this.mapConfig.id === 'vice_city') {
        for (const n of this.ambientNpcs) {
          if (!n.alive) continue;
          const d = Math.hypot(n.x - shooter.x, n.z - shooter.z);
          if (d < 42) {
            n.alerted = true;
            if (n.role === 'police' || n.role === 'guard') {
              this.wantedStars = Math.max(this.wantedStars, 1);
              this.wantedCooldownPct = 0;
              this.policeSeenTimer = 0;
            }
          }
        }
      }
    }

    if (shooter.mag[shooter.weaponId] === 0 && shooter.reserve[shooter.weaponId] > 0) {
      this.startReload(shooter);
    }
  }

  private spawnSparks(x: number, y: number, z: number, count = 4): void {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, this.sparkMat);
      m.position.set(x, y, z);
      this.scene.add(m);
      this.sparks.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 6,
        vy: 1.5 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 6,
        life: 0.25 + Math.random() * 0.2,
      });
    }
  }

  private applyDamage(victim: Combatant, attacker: Combatant | null, weaponId: WeaponId, isHeadshot: boolean): void {
    if (!victim.alive) return;
    const def = WEAPONS[weaponId];
    const raw = def.damage * (isHeadshot ? def.headshotMult : 1.0);
    let absorbed = 0;

    if (isHeadshot && victim.helmet > 0) {
      const blockRatio = 0.22 * victim.helmetLevel * (1 - def.armorPen * 0.45);
      absorbed = Math.min(victim.helmet, raw * blockRatio);
      victim.helmet = Math.max(0, victim.helmet - absorbed * 0.9);
      if (victim.helmet <= 0) victim.helmetLevel = 0;
    } else if (!isHeadshot && victim.armor > 0) {
      const blockRatio = 0.2 * victim.armorLevel * (1 - def.armorPen * 0.4);
      absorbed = Math.min(victim.armor, raw * blockRatio);
      victim.armor = Math.max(0, victim.armor - absorbed * 0.85);
      if (victim.armor <= 0) victim.armorLevel = 0;
    }

    const finalDmg = Math.max(3, raw - absorbed);
    victim.hp = Math.max(0, victim.hp - finalDmg);

    if (Math.random() < def.bleedChance && victim.hp > 0) {
      victim.isBleeding = true;
      victim.bleedRate = Math.min(5.5, victim.bleedRate + 1.8);
    }

    if (attacker?.isPlayer) {
      this.damageDealt += Math.round(finalDmg);
      this.hitFlash = 1;
      this.headshotHit = isHeadshot;
      this.audio.playHitMarker(isHeadshot, absorbed > 4);
    }
    if (victim.isPlayer) {
      this.timeSinceDamage = 0;
      this.damageBlocked += Math.round(absorbed);
      this.damageVignette = Math.min(1, this.damageVignette + 0.65);
      if (this.mapConfig.id === 'vice_city' && !this.isMultiplayer) {
        this.injuryPct = Math.min(85, this.injuryPct + finalDmg * 0.48);
        this.frustrationPct = Math.min(100, this.frustrationPct + 5);
        this.energyPct = Math.max(10, this.energyPct - 2.5);
      }
    }

    if (victim.hp <= 0) this.eliminate(victim, attacker, def.name, isHeadshot);
  }

  private eliminate(victim: Combatant, killer: Combatant | null, weaponName: string, isHeadshot: boolean): void {
    // In Vice City story map, player is rescued by ambulance & wakes up at Hospital Bed instead of match over
    if (victim.isPlayer && this.mapConfig.id === 'vice_city' && !this.isMultiplayer && this.viceData) {
      if (victim.inVehicleId !== null) {
        const v = this.vehicles.find((vh) => vh.id === victim.inVehicleId);
        if (v) v.driverId = null;
        victim.inVehicleId = null;
      }
      const hb = this.viceData.hospitalBedRespawnPos;
      victim.x = hb.x;
      victim.y = hb.y;
      victim.z = hb.z;
      victim.yaw = hb.yaw;
      victim.hp = 85;
      victim.isBleeding = false;
      victim.bleedRate = 0;
      this.wantedStars = 0;
      this.wantedCooldownPct = 0;
      for (const n of this.ambientNpcs) n.alerted = false;
      this.injuryPct = Math.min(45, Math.max(18, this.injuryPct * 0.6));
      this.energyPct = 70;
      const paid = Math.min(HOSPITAL_RESPAWN_BILL, this.bankAccount.balance + this.carriedCash + this.safeCash);
      if (paid > 0) this.spendFromAccountOrPocket(paid, 'জরুরি অ্যাম্বুলেন্স ও হাসপাতাল বিল', 'hospital');
      this.audio.playHealComplete();
      this.showNote(`অ্যাম্বুলেন্স আপনাকে হাসপাতালে এনেছে! জরুরি বিল ${formatTaka(paid)}`);
      this.persistViceSave();
      this.emitHud();
      return;
    }
    victim.alive = false;
    victim.rig.group.visible = false;
    if (victim.inVehicleId !== null) {
      const v = this.vehicles.find((vh) => vh.id === victim.inVehicleId);
      if (v) v.driverId = null;
      victim.inVehicleId = null;
    }

    if (killer?.isPlayer && victim.teamId !== killer.teamId) {
      this.kills += 1;
      if (isHeadshot) this.headshots += 1;
      this.killFlash = 1;
      this.showNote(`এলিমিনেট: ${victim.name}${isHeadshot ? ' (হেডশট)' : ''}`);
    }

    this.killFeed.unshift({
      id: this.nextId++,
      killer: killer ? killer.name : 'স্টর্ম জোন',
      victim: victim.name,
      weapon: weaponName,
      isHeadshot,
      isPlayerInvolved: Boolean(killer?.isPlayer || victim.isPlayer),
    });
    if (this.killFeed.length > 5) this.killFeed.pop();
    this.checkMatchEnd();
  }

  private checkMatchEnd(): void {
    if (this.phase !== 'playing') return;
    const player = this.getPlayer();
    const alive = this.combatants.filter((c) => c.alive);
    const enemyAlive = alive.filter((c) => c.teamId !== 0);

    if (player && !player.alive) {
      this.phase = 'eliminated';
      this.audio.updateVehicleEngine(false, 0);
      this.summary = {
        won: false,
        placement: alive.length + 1,
        totalAliveStart: this.totalAliveStart,
        kills: this.kills,
        headshots: this.headshots,
        damageDealt: this.damageDealt,
        damageBlocked: this.damageBlocked,
        survivalSeconds: Math.round(this.elapsedMatch),
        distanceTraveled: Math.round(this.distanceTraveled),
      };
      if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
      this.emitHud();
    } else if (!this.practiceMode && enemyAlive.length === 0) {
      this.phase = 'victory';
      this.audio.updateVehicleEngine(false, 0);
      this.summary = {
        won: true,
        placement: 1,
        totalAliveStart: this.totalAliveStart,
        kills: this.kills,
        headshots: this.headshots,
        damageDealt: this.damageDealt,
        damageBlocked: this.damageBlocked,
        survivalSeconds: Math.round(this.elapsedMatch),
        distanceTraveled: Math.round(this.distanceTraveled),
      };
      if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
      this.emitHud();
    }
  }

  private spawnAirdrop(): void {
    if (this.airdrop) this.scene.remove(this.airdrop.rig.group);
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * Math.max(8, this.nextZoneRadius * 0.55);
    const x = THREE.MathUtils.clamp(this.nextZoneCenterX + Math.cos(angle) * dist, -110, 110);
    const z = THREE.MathUtils.clamp(this.nextZoneCenterZ + Math.sin(angle) * dist, -110, 110);
    const rig = createAirdropMesh();
    const startY = 85;
    rig.group.position.set(x, startY, z);
    this.scene.add(rig.group);

    this.airdrop = { active: true, landed: false, looted: false, x, y: startY, z, rig };
    this.audio.playAirdropHorn();
    this.showNote('সতর্কতা: আকাশ থেকে এয়ারড্রপ সাপ্লাই নামছে!');
  }

  private updateZoneMeshes(): void {
    const hideStorm = this.mapConfig.id === 'vice_city' || this.isMultiplayer;
    this.zoneWallMesh.visible = !hideStorm;
    this.zoneGroundRing.visible = !hideStorm;
    this.nextZoneRingMesh.visible = !hideStorm;

    this.zoneWallMesh.position.x = this.zoneCenterX;
    this.zoneWallMesh.position.z = this.zoneCenterZ;
    this.zoneWallMesh.scale.set(this.zoneRadius, 1, this.zoneRadius);

    this.zoneGroundRing.position.x = this.zoneCenterX;
    this.zoneGroundRing.position.z = this.zoneCenterZ;
    this.zoneGroundRing.scale.set(this.zoneRadius, this.zoneRadius, 1);

    this.nextZoneRingMesh.position.x = this.nextZoneCenterX;
    this.nextZoneRingMesh.position.z = this.nextZoneCenterZ;
    this.nextZoneRingMesh.scale.set(this.nextZoneRadius, this.nextZoneRadius, 1);
  }

  private stepSimulation(dt: number): void {
    // Heroic wide-landscape Lobby framing around player & squadmates
    if (this.phase === 'lobby') {
      this.lobbyAngle += dt * 0.14;
      const p = this.getPlayer();
      const px = p ? p.x : 0;
      const pz = p ? p.z : 18;
      const py = p ? p.y : groundHeightAt(px, pz, this.mapConfig);
      const orbitAngle = this.lobbyYawOffset + Math.sin(this.lobbyAngle) * 0.22;
      const camDist = 6.9;
      const camY = py + 2.35 + Math.sin(this.lobbyAngle * 0.6) * 0.18;
      this.camera.position.set(px + Math.sin(orbitAngle) * camDist, camY, pz + Math.cos(orbitAngle) * camDist);
      this.camera.lookAt(px, py + 1.25, pz - 1.5);
      if (this.waterMesh) {
        this.waterMesh.position.y = this.mapConfig.waterY + Math.sin(performance.now() * 0.001) * 0.1;
      }
      if (this.waterTexture) {
        this.waterTexture.offset.x = (performance.now() * 0.00003) % 1;
        this.waterTexture.offset.y = (performance.now() * 0.000018) % 1;
      }
      updateWorldAnimations(performance.now() * 0.001);
      return;
    }

    if (this.phase !== 'playing') return;
    this.elapsedMatch += dt;

    this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
    this.killFlash = Math.max(0, this.killFlash - dt * 2.1);
    this.damageVignette = Math.max(0, this.damageVignette - dt * 1.8);
    if (this.statusNoteTimer > 0) {
      this.statusNoteTimer -= dt;
      if (this.statusNoteTimer <= 0) this.statusNote = null;
    }
    if (this.muzzleLightTimer > 0) {
      this.muzzleLightTimer -= dt;
      if (this.muzzleLightTimer <= 0) this.muzzleLight.intensity = 0;
    }

    this.recoilPitchOffset = THREE.MathUtils.damp(this.recoilPitchOffset, 0, 8, dt);
    this.recoilYawOffset = THREE.MathUtils.damp(this.recoilYawOffset, 0, 8, dt);

    // Smoothly interpolate real human remote avatars + emit local state at 20Hz
    if (this.isMultiplayer) {
      if (this.respawnTimer > 0) {
        this.respawnTimer = Math.max(0, this.respawnTimer - dt);
      }
      const pMe = this.getPlayer();
      if (pMe && pMe.alive) {
        this.mp?.sendState({
          x: pMe.x,
          y: pMe.y,
          z: pMe.z,
          yaw: pMe.yaw,
          crouching: pMe.crouching,
          weaponId: pMe.weaponId,
          inVehicle: pMe.inVehicleId !== null,
        });
      }
      this.remoteAvatars.forEach((av) => {
        if (!av.alive) return;
        const moveDist = Math.hypot(av.tx - av.x, av.tz - av.z);
        av.x = THREE.MathUtils.damp(av.x, av.tx, 14, dt);
        av.y = THREE.MathUtils.damp(av.y, av.ty, 14, dt);
        av.z = THREE.MathUtils.damp(av.z, av.tz, 14, dt);
        av.yaw = THREE.MathUtils.damp(av.yaw, av.tyaw, 14, dt);
        av.rig.group.position.set(av.x, av.y, av.z);
        av.rig.group.rotation.y = av.yaw;
        av.nameSprite.position.set(av.x, av.y + 2.55, av.z);
        if (moveDist > 0.08 && !av.inVehicle) {
          av.walkCycle += dt * 10;
          const sw = Math.sin(av.walkCycle) * 0.52;
          av.rig.leftLeg.rotation.x = sw;
          av.rig.rightLeg.rotation.x = -sw;
        } else {
          av.rig.leftLeg.rotation.x = THREE.MathUtils.damp(av.rig.leftLeg.rotation.x, 0, 10, dt);
          av.rig.rightLeg.rotation.x = THREE.MathUtils.damp(av.rig.rightLeg.rotation.x, 0, 10, dt);
        }
      });
    }

    // Clear, steady Safe Zone shrinking lifecycle (gentle pause in 0-bot solo free-explore mode or 2-team TDM)
    const currentPhaseCfg = ZONE_PHASES[Math.min(this.zonePhase, ZONE_PHASES.length - 1)];
    if (!this.practiceMode && !this.isMultiplayer) {
      if (!this.zoneShrinking) {
        this.zoneTimer -= dt;
        if (this.zoneTimer <= 0) {
          this.zoneShrinking = true;
          this.showNote(`সেফ-জোন সংকুচিত হচ্ছে (ফেজ ${this.zonePhase + 1})!`);
        }
      } else {
      const shrinkSpeed = Math.max(3.6, (this.zoneRadius - this.nextZoneRadius) * 0.14);
      this.zoneRadius = Math.max(this.nextZoneRadius, this.zoneRadius - shrinkSpeed * dt);
      this.zoneCenterX = THREE.MathUtils.lerp(this.zoneCenterX, this.nextZoneCenterX, dt * 0.22);
      this.zoneCenterZ = THREE.MathUtils.lerp(this.zoneCenterZ, this.nextZoneCenterZ, dt * 0.22);

      if (Math.abs(this.zoneRadius - this.nextZoneRadius) < 0.8) {
        this.zoneShrinking = false;
        if (this.zonePhase < ZONE_PHASES.length - 1) {
          this.zonePhase += 1;
          const np = ZONE_PHASES[this.zonePhase];
          this.zoneTimer = np.wait;
          this.nextZoneRadius = Math.min(this.zoneRadius * 0.65, np.radius);
          this.nextZoneCenterX += (Math.random() - 0.5) * 18;
          this.nextZoneCenterZ += (Math.random() - 0.5) * 18;
          this.showNote(`নতুন সেফ-জোন ফেজ ${this.zonePhase + 1} ঘোষিত হয়েছে`);
        } else {
          this.zoneTimer = 0;
        }
      }
      }
    }
    this.updateZoneMeshes();

    // Airdrop cycle (Battle Royale / non-Vice-City maps)
    if (this.mapConfig.id !== 'vice_city') {
      this.airdropTimer -= dt;
      if (this.airdropTimer <= 0 && !this.airdrop) this.spawnAirdrop();
    }
    if (this.airdrop) {
      const groundY = highestSurfaceAt(this.airdrop.x, this.airdrop.z, this.mapConfig);
      if (!this.airdrop.landed) {
        this.airdrop.y = Math.max(groundY, this.airdrop.y - dt * 11.5);
        this.airdrop.rig.group.position.y = this.airdrop.y;
        this.airdrop.rig.group.rotation.y += dt * 0.35;
        if (this.airdrop.y <= groundY + 0.05) {
          this.airdrop.landed = true;
          this.airdrop.rig.chute.visible = false;
          this.airdrop.rig.smokePuffs.forEach((sf) => (sf.visible = true));
          this.showNote('এয়ারড্রপ মাটিতে নেমেছে — লাল ধোঁয়া অনুসরণ করুন');
        }
      } else {
        this.airdrop.rig.smokePuffs.forEach((sf, idx) => {
          sf.position.y = 2.8 + ((this.elapsedMatch * 2.2 + idx * 3.1) % 19);
          sf.rotation.y += dt * 0.6;
        });
      }
    }

    // Vice City Continuous Living Video Cutscene Playback (Street manual; Inside House 100% Automatic!)
    if (this.storyActive && this.viceData) {
      this.storyTimer += dt;
      const st = this.storyTimer;
      const pCut = this.getPlayer();
      const npcCut = this.storyPartner;

      if ((this.storyStep === 0 || this.storyStep === 1) && pCut && npcCut) {
        // Living conversational gestures & natural breathing on the street
        pCut.rig.leftArm.rotation.x = 0.25 + Math.sin(st * 2.6) * 0.22;
        pCut.rig.headGroup.rotation.y = Math.sin(st * 1.4) * 0.1;
        npcCut.rig.leftArm.rotation.x = 0.18 + Math.cos(st * 2.9) * 0.24;
        npcCut.rig.rightArm.rotation.x = -0.18 + Math.sin(st * 2.4) * 0.2;
        npcCut.rig.headGroup.rotation.y = Math.sin(st * 1.6) * 0.12;
      } else if (this.storyStep === 2 && pCut && npcCut) {
        // Continuous walk inside Safe House living room toward sofa/TV
        const walkPct = THREE.MathUtils.clamp(st / 2.6, 0, 1);
        const sh = this.viceData.safeHousePos;
        pCut.x = THREE.MathUtils.lerp(sh.x - 2.4, sh.x - 1.1, walkPct);
        pCut.z = THREE.MathUtils.lerp(sh.z - 0.6, sh.z - 2.9, walkPct);
        pCut.rig.group.position.set(pCut.x, pCut.y, pCut.z);
        npcCut.x = THREE.MathUtils.lerp(sh.x - 1.2, sh.x + 0.1, walkPct);
        npcCut.z = THREE.MathUtils.lerp(sh.z - 1.2, sh.z - 3.6, walkPct);
        npcCut.rig.group.position.set(npcCut.x, npcCut.y, npcCut.z);
        const stride = walkPct < 1 ? Math.sin(st * 7.2) * 0.48 : 0;
        pCut.rig.leftLeg.rotation.x = stride;
        pCut.rig.rightLeg.rotation.x = -stride;
        npcCut.rig.leftLeg.rotation.x = -stride;
        npcCut.rig.rightLeg.rotation.x = stride;
        pCut.rig.leftArm.rotation.x = walkPct < 1 ? -stride * 0.65 : 0.22 + Math.sin(st * 2.5) * 0.2;
        npcCut.rig.leftArm.rotation.x = walkPct < 1 ? stride * 0.65 : 0.28 + Math.cos(st * 3.1) * 0.24;
        npcCut.rig.headGroup.rotation.y = Math.sin(st * 1.8) * 0.15;
      } else if (this.storyStep === 3 && this.wardrobeRig) {
        // Continuous 8.4s Wardrobe-Change Video:
        // 0.0..2.8s: Slip off old olive shirt exposing sculpted bare chest
        // 2.8..4.8s: Turn & hang old shirt cleanly onto wooden Hanger Stand
        // 4.8..6.4s: Open Almirah doors & draw out fresh sky-blue shirt
        // 6.4..8.4s: Put on & button fresh shirt while partner stands watching!
        const wr = this.wardrobeRig;
        const wp = this.viceData.safeHouseWardrobePos;
        const doors = this.viceData.safeHouseAlmirahDoors;
        const guy = wr.guyRig;
        const girl = wr.partnerRig;

        // Female partner breathing & attentive watching tracking his movement
        girl.leftArm.rotation.x = 0.08 + Math.sin(st * 1.9) * 0.05;
        girl.rightArm.rotation.x = 0.06 - Math.sin(st * 1.9) * 0.05;
        girl.headGroup.rotation.y = THREE.MathUtils.clamp((st - 3.0) * 0.08, -0.18, 0.24) + Math.sin(st * 1.3) * 0.04;
        girl.headGroup.rotation.x = Math.sin(st * 1.7) * 0.04;

        if (st < 2.8) {
          const t = THREE.MathUtils.clamp(st / 2.8, 0, 1);
          const armRaise = Math.sin(t * Math.PI) * 1.45;
          guy.leftArm.rotation.x = -armRaise;
          guy.rightArm.rotation.x = -armRaise;
          guy.group.position.set(wp.x - 0.65, wp.y, wp.z - 0.15);
          guy.group.rotation.y = Math.PI * 0.72;
          // Lift old shirt off chest & forward off shoulders
          wr.oldShirtGroup.position.set(
            wp.x - 0.65 - t * 0.18,
            wp.y + Math.sin(t * Math.PI * 0.65) * 0.34,
            wp.z - 0.15 + t * 0.28,
          );
          wr.oldShirtGroup.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.72, Math.PI * 0.2, t);
        } else if (st < 4.8) {
          const t = THREE.MathUtils.clamp((st - 2.8) / 2.0, 0, 1);
          // Turn & step slightly toward hanger stand, extending right arm to hang old shirt
          guy.group.position.set(
            THREE.MathUtils.lerp(wp.x - 0.65, wp.x - 0.52, t),
            wp.y,
            THREE.MathUtils.lerp(wp.z - 0.15, wp.z + 0.18, t),
          );
          guy.group.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.72, Math.PI * 0.06, t);
          guy.leftLeg.rotation.x = Math.sin(t * Math.PI * 2) * 0.25;
          guy.rightLeg.rotation.x = -Math.sin(t * Math.PI * 2) * 0.25;
          guy.rightArm.rotation.x = THREE.MathUtils.lerp(-0.9, -1.15 * (1 - t), t);
          guy.leftArm.rotation.x = 0.05;
          // Glide old shirt seamlessly onto the wooden hanger hook & keep it hanging there!
          wr.oldShirtGroup.position.set(
            THREE.MathUtils.lerp(wp.x - 0.83, wp.x - 0.22, t),
            THREE.MathUtils.lerp(wp.y + 0.28, wp.y + 0.16, t),
            THREE.MathUtils.lerp(wp.z + 0.13, wp.z + 0.75, t),
          );
          wr.oldShirtGroup.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.2, 0, t);
        } else if (st < 6.4) {
          const t = THREE.MathUtils.clamp((st - 4.8) / 1.6, 0, 1);
          // Old shirt stays hung on hanger
          wr.oldShirtGroup.position.set(wp.x - 0.22, wp.y + 0.16, wp.z + 0.75);
          wr.oldShirtGroup.rotation.y = 0;

          // Swing Almirah doors wide open!
          if (doors) {
            doors.left.rotation.y = THREE.MathUtils.lerp(0, -1.7, Math.min(1, t * 1.4));
            doors.right.rotation.y = THREE.MathUtils.lerp(0, 1.7, Math.min(1, t * 1.4));
          }

          // Hero faces Almirah (+X), cleanly showing sculpted back, spinal groove & tapered waist to camera!
          guy.group.position.set(
            THREE.MathUtils.lerp(wp.x - 0.52, wp.x + 0.25, t),
            wp.y,
            THREE.MathUtils.lerp(wp.z + 0.18, wp.z - 0.35, t),
          );
          guy.group.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.06, -Math.PI * 0.48, t);
          guy.leftLeg.rotation.x = Math.sin(t * Math.PI * 2) * 0.25;
          guy.rightLeg.rotation.x = -Math.sin(t * Math.PI * 2) * 0.25;
          guy.rightArm.rotation.x = -Math.sin(t * Math.PI) * 1.05;
          guy.leftArm.rotation.x = -Math.sin(t * Math.PI) * 0.75;

          // Fresh shirt glides out of Almirah onto his torso
          wr.newShirtGroup.position.set(
            THREE.MathUtils.lerp(wp.x + 1.55, guy.group.position.x, t),
            THREE.MathUtils.lerp(wp.y + 0.1, wp.y, t),
            THREE.MathUtils.lerp(wp.z - 0.55, guy.group.position.z, t),
          );
          wr.newShirtGroup.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.5, guy.group.rotation.y, t);
        } else {
          const t = THREE.MathUtils.clamp((st - 6.4) / 2.0, 0, 1);
          if (doors) {
            doors.left.rotation.y = -1.7;
            doors.right.rotation.y = 1.7;
          }
          // Hero turns back toward partner & camera & buttons up fresh shirt panels seamlessly!
          guy.group.position.set(
            THREE.MathUtils.lerp(wp.x + 0.25, wp.x - 0.35, t),
            wp.y,
            wp.z - 0.35,
          );
          guy.group.rotation.y = THREE.MathUtils.lerp(-Math.PI * 0.48, Math.PI * 0.65, Math.min(1, t * 1.3));
          guy.leftLeg.rotation.x = 0;
          guy.rightLeg.rotation.x = 0;
          wr.newShirtGroup.position.copy(guy.group.position);
          wr.newShirtGroup.rotation.copy(guy.group.rotation);
          wr.newLeftPanel.position.x = THREE.MathUtils.lerp(-0.24, -0.105, t);
          wr.newRightPanel.position.x = THREE.MathUtils.lerp(0.24, 0.105, t);
          guy.rightArm.rotation.x = 0.65 + Math.sin(st * 4.2) * 0.22 * (1 - t);
          guy.leftArm.rotation.x = 0.55 + Math.cos(st * 3.8) * 0.2 * (1 - t);
        }
      } else if (this.storyStep === 4 && pCut && npcCut) {
        // Walk near Kitchen & expressive dialogue
        const wpct = THREE.MathUtils.clamp(st / 1.8, 0, 1);
        const sh = this.viceData.safeHousePos;
        pCut.x = THREE.MathUtils.lerp(sh.x + 1.0, sh.x + 1.85, wpct);
        pCut.z = THREE.MathUtils.lerp(sh.z - 5.2, sh.z - 6.3, wpct);
        pCut.rig.group.position.set(pCut.x, pCut.y, pCut.z);
        const sw = wpct < 1 ? Math.sin(st * 6.8) * 0.42 : 0;
        pCut.rig.leftLeg.rotation.x = sw;
        pCut.rig.rightLeg.rotation.x = -sw;
        pCut.rig.leftArm.rotation.x = 0.35 + Math.sin(st * 3.0) * 0.24;
        npcCut.rig.leftArm.rotation.x = 0.2 + Math.cos(st * 2.5) * 0.22;
        npcCut.rig.headGroup.rotation.y = Math.sin(st * 1.5) * 0.12;
      } else if (this.storyStep === 5 && pCut && npcCut) {
        // Cozy evening chat gestures in living room
        pCut.rig.leftArm.rotation.x = 0.25 + Math.sin(st * 2.2) * 0.2;
        pCut.rig.headGroup.rotation.y = Math.sin(st * 1.3) * 0.1;
        npcCut.rig.leftArm.rotation.x = 0.3 + Math.cos(st * 2.6) * 0.22;
        npcCut.rig.headGroup.rotation.y = Math.sin(st * 1.6) * 0.12;
      } else if (this.storyStep === 6 && this.nightSleepRig) {
        // Gentle subtle breathing motion while sleeping together
        this.nightSleepRig.scale.y = 1 + Math.sin(st * 1.8) * 0.006;
      } else if (this.storyStep === 7) {
        // Rising golden morning sun over river & Vice City horizon
        const t = THREE.MathUtils.clamp(st / Math.max(1, this.storyStepDuration), 0, 1);
        this.viceData.sunriseSun.position.y = THREE.MathUtils.lerp(4, 44, t);
        this.sunLight.intensity = THREE.MathUtils.lerp(1.3, 2.2, t);
      } else if (this.storyStep === 8 && this.morningRig) {
        updateMorningBedroomCutscene(this.morningRig, st);
      }

      if (this.storyStep >= 2 && this.storyStepDuration > 0 && this.storyTimer >= this.storyStepDuration) {
        if (this.storyStep < 8) {
          this.applyStoryStage(this.storyStep + 1);
          this.emitHud();
        } else {
          this.exitStory(false);
        }
      }
    }

    const player = this.getPlayer();
    if (this.maternityActive && this.maternityRig) {
      this.maternityTimer += dt;
      updateMaternityHospitalCutscene(this.maternityRig, this.maternityTimer);
      if (this.maternityTimer >= 15.0) this.exitMaternityCutscene(false);
    }
    if (player && player.alive && !this.storyActive && !this.maternityActive && !this.activeModal && !this.phoneOpen) {
      this.updatePlayer(player, dt);
    }

    // Vice City Living Traffic, Citizen AI, Police Pursuit, Ambulance AI, Auto-Save & Swimming Oxygen
    if (this.mapConfig.id === 'vice_city' && !this.isMultiplayer && player && player.alive) {
      this.updateViceCitySimulation(player, dt);
      this.viceSaveTimer += dt;
      if (this.viceSaveTimer >= 5.0) {
        this.viceSaveTimer = 0;
        this.persistViceSave();
      }
    }

    for (const c of this.combatants) {
      if (!c.alive || c.isPlayer) continue;
      this.updateBot(c, dt);
    }

    for (const c of this.combatants) {
      if (!c.alive) continue;
      c.fireCooldown = Math.max(0, c.fireCooldown - dt);

      if (c.reloadTimer > 0) {
        c.reloadTimer -= dt;
        if (c.reloadTimer <= 0) {
          const def = WEAPONS[c.weaponId];
          const needed = def.magSize - c.mag[c.weaponId];
          const take = Math.min(needed, c.reserve[c.weaponId]);
          c.mag[c.weaponId] += take;
          c.reserve[c.weaponId] -= take;
        }
      }

      if (c.healTimer > 0) {
        c.healTimer -= dt;
        if (c.healTimer <= 0 && c.healKind) {
          if (c.healKind === 'bandage' && c.bandages > 0) {
            c.bandages -= 1;
            c.hp = Math.min(c.maxHp, c.hp + 25);
          } else if (c.healKind === 'medkit' && c.medkits > 0) {
            c.medkits -= 1;
            c.hp = Math.min(c.maxHp, c.hp + 75);
          }
          c.isBleeding = false;
          c.bleedRate = 0;
          c.healKind = null;
          if (c.isPlayer) {
            this.audio.playHealComplete();
            this.showNote('রক্তপাত বন্ধ হয়েছে ও স্বাস্থ্য পুনরুদ্ধার হয়েছে');
          }
        }
      }

      if (c.isBleeding) {
        c.hp = Math.max(0, c.hp - c.bleedRate * dt);
        if (c.isPlayer) this.timeSinceDamage = 0;
        if (c.hp <= 0) {
          this.eliminate(c, null, 'ব্লিডিং', false);
          continue;
        }
      }

      const distZone = Math.hypot(c.x - this.zoneCenterX, c.z - this.zoneCenterZ);
      const inStormNow = distZone > this.zoneRadius;
      if (inStormNow) {
        c.hp = Math.max(0, c.hp - currentPhaseCfg.dps * dt);
        if (c.isPlayer) {
          this.timeSinceDamage = 0;
          this.damageVignette = Math.max(this.damageVignette, 0.35);
        }
        if (c.hp <= 0) {
          this.eliminate(c, null, 'স্টর্ম জোন', false);
          continue;
        }
      }

      // Gradual passive Health Regeneration after avoiding damage for 4.5s (capped by deep injury in Vice City!)
      if (c.isPlayer) {
        this.timeSinceDamage += dt;
        const injuryCap =
          this.mapConfig.id === 'vice_city' && !this.isMultiplayer
            ? Math.max(32, c.maxHp - this.injuryPct * 0.55)
            : c.maxHp;
        if (!c.isBleeding && !inStormNow && this.timeSinceDamage >= 4.5 && c.hp < injuryCap) {
          c.hp = Math.min(injuryCap, c.hp + 2.5 * dt);
        }
      }

      const spd = Math.hypot(c.vx, c.vz);
      if (spd > 0.4 && c.inVehicleId === null) {
        c.walkCycle += dt * spd * 1.4;
        const swing = Math.sin(c.walkCycle) * 0.55;
        c.rig.leftLeg.rotation.x = swing;
        c.rig.rightLeg.rotation.x = -swing;
        const isEmptyHand = c.isPlayer && this.mapConfig.id === 'vice_city' && !this.isMultiplayer && this.weaponHolstered;
        if (isEmptyHand) {
          c.rig.leftArm.rotation.x = -swing * 0.72;
          c.rig.rightArm.rotation.x = swing * 0.72;
        }
        // Physics-driven hip bob & slight forward lean
        c.rig.group.rotation.x = THREE.MathUtils.damp(c.rig.group.rotation.x, Math.min(0.09, spd * 0.011), 10, dt);
        c.rig.headGroup.rotation.x = -c.rig.group.rotation.x * 0.65;
      } else {
        c.rig.leftLeg.rotation.x = THREE.MathUtils.damp(c.rig.leftLeg.rotation.x, 0, 10, dt);
        c.rig.rightLeg.rotation.x = THREE.MathUtils.damp(c.rig.rightLeg.rotation.x, 0, 10, dt);
        if (c.isPlayer && this.mapConfig.id === 'vice_city' && !this.isMultiplayer && this.weaponHolstered) {
          c.rig.leftArm.rotation.x = THREE.MathUtils.damp(c.rig.leftArm.rotation.x, 0.04, 10, dt);
          c.rig.rightArm.rotation.x = THREE.MathUtils.damp(c.rig.rightArm.rotation.x, -0.04, 10, dt);
        }
        c.rig.group.rotation.x = THREE.MathUtils.damp(c.rig.group.rotation.x, 0, 10, dt);
        c.rig.headGroup.rotation.x = THREE.MathUtils.damp(c.rig.headGroup.rotation.x, 0, 10, dt);
      }

      if (c.inVehicleId === null) {
        const surfY = Math.max(this.mapConfig.waterY - 0.55, getSurfaceHeightAt(c.x, c.z, c.y, this.mapConfig));
        if (c.isPlayer) {
          // Stepping off a high rooftop immediately starts gravity drop (no floating!)
          if (c.grounded && c.y - surfY > 1.25) {
            c.grounded = false;
            c.vy = 0;
            this.playerFallPeakY = c.y;
          }
          if (!c.grounded || c.vy > 0) {
            this.playerFallPeakY = Math.max(this.playerFallPeakY, c.y);
            c.vy -= 24 * dt;
            c.y += c.vy * dt;
            if (c.y <= surfY) {
              const dropHeight = this.playerFallPeakY - surfY;
              c.y = surfY;
              c.vy = 0;
              c.grounded = true;
              this.playerFallPeakY = surfY;
              // Lethal rooftop fall damage!
              if (dropHeight >= 8.6) {
                c.hp = 0;
                this.audio.playDamageTaken();
                this.damageVignette = 1;
                this.showNote('ছাদ থেকে পড়ে মৃত্যু হয়েছে!');
                this.eliminate(c, null, 'ছাদ থেকে পড়ে মৃত্যু', false);
                continue;
              } else if (dropHeight >= 4.5) {
                const fDmg = Math.round((dropHeight - 3.2) * 11);
                c.hp = Math.max(0, c.hp - fDmg);
                this.timeSinceDamage = 0;
                this.damageVignette = Math.min(1, this.damageVignette + 0.6);
                this.audio.playDamageTaken();
                this.showNote(`উঁচু থেকে পড়ায় -${fDmg} HP!`);
                if (c.hp <= 0) {
                  this.eliminate(c, null, 'পতনজনিত আঘাত', false);
                  continue;
                }
              }
            }
          } else {
            c.y = surfY;
            c.vy = 0;
            this.playerFallPeakY = surfY;
          }
        } else {
          c.y = surfY;
          c.vy = 0;
          c.grounded = true;
        }
        const targetScaleY = c.crouching ? 0.78 : 1.0;
        c.rig.group.scale.y = THREE.MathUtils.damp(c.rig.group.scale.y, targetScaleY, 12, dt);
        c.rig.group.position.set(c.x, c.y, c.z);
        c.rig.group.rotation.y = c.yaw;
      }
      c.rig.vestMesh.visible = c.armor > 0;
      c.rig.helmetMesh.visible = c.helmet > 0;
    }

    this.updateProjectiles(dt);

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      s.vy -= 14 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      }
    }

    for (let i = this.pings.length - 1; i >= 0; i--) {
      const pg = this.pings[i];
      pg.mesh.children[1].rotation.y += dt * 2.2;
      if (this.elapsedMatch > pg.expiresAt) {
        this.scene.remove(pg.mesh);
        this.pings.splice(i, 1);
      }
    }

    if (this.waterMesh) {
      this.waterMesh.position.y = this.mapConfig.waterY + Math.sin(this.elapsedMatch * 1.1) * 0.12;
    }
    if (this.waterTexture) {
      this.waterTexture.offset.x = (this.elapsedMatch * 0.025) % 1;
      this.waterTexture.offset.y = (this.elapsedMatch * 0.015) % 1;
    }
    // Smoothly animate swinging building doors & opening almirah double doors
    for (const d of this.doors) {
      const target = d.open ? d.openAngle : 0;
      d.angle = THREE.MathUtils.damp(d.angle, target, 10, dt);
      d.hinge.rotation.y = d.angle;
    }
    for (const f of this.furniture) {
      if (f.kind === 'almirah' && f.leftDoor && f.rightDoor) {
        const target = f.opened ? 1.85 : 0;
        f.doorAngle = THREE.MathUtils.damp(f.doorAngle, target, 8, dt);
        f.leftDoor.rotation.y = -f.doorAngle;
        f.rightDoor.rotation.y = f.doorAngle;
      }
    }
    updateWorldAnimations(this.elapsedMatch);

    const pNow = this.getPlayer();
    if (pNow) {
      this.sunLight.position.set(pNow.x + 125, 165, pNow.z + 92);
      this.sunLight.target.position.set(pNow.x, 0, pNow.z);
    }

    this.updateCamera(dt);
  }

  private updatePlayer(p: Combatant, dt: number): void {
    const tSens = this.settings.touchSensitivity;
    const ySign = this.settings.invertY ? -1 : 1;
    if (this.touch.lookDx !== 0 || this.touch.lookDy !== 0) {
      p.yaw -= this.touch.lookDx * 0.005 * tSens;
      p.pitch = THREE.MathUtils.clamp(p.pitch - this.touch.lookDy * 0.004 * tSens * ySign, -0.58, 0.55);
      this.touch.lookDx = 0;
      this.touch.lookDy = 0;
    }

    if (p.inVehicleId !== null) {
      const v = this.vehicles.find((vh) => vh.id === p.inVehicleId);
      if (!v) {
        p.inVehicleId = null;
        return;
      }
      const fwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0)
        - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0)
        - this.touch.moveZ;
      const steerIn = (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0)
        - (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0)
        - this.touch.moveX;

      const isBoat = v.kind === 'boat';
      const isHeli = v.kind === 'helicopter';
      const isPlane = v.kind === 'plane';

      // Spin helicopter rotors or plane propeller when driven
      if (v.rotors) {
        for (const r of v.rotors) {
          if (r.axis === 'y') r.obj.rotation.y += r.speed * dt;
          else if (r.axis === 'x') r.obj.rotation.x += r.speed * dt;
          else r.obj.rotation.z += r.speed * dt;
        }
      }

      if (v.fuel > 0 && Math.abs(fwd) > 0.05) {
        const maxFwd = isPlane ? 46 : isHeli ? 32 : isBoat ? 28 : isPointInWater(v.x, v.z, this.mapConfig) ? 10 : 32;
        const accel = isPlane ? 24 : isHeli ? 20 : 22;
        v.speed = THREE.MathUtils.clamp(v.speed + fwd * accel * dt, isPlane ? -6 : -11, maxFwd);
        v.fuel = Math.max(0, v.fuel - dt * 0.45);
      } else {
        v.speed = THREE.MathUtils.damp(v.speed, 0, isPlane ? 0.85 : 2.2, dt);
      }
      v.steer = THREE.MathUtils.damp(v.steer, steerIn * 0.45 * this.settings.vehicleSensitivity, 7, dt);
      if (isHeli || Math.abs(v.speed) > 0.4) {
        const dirSign = v.speed >= -0.2 ? 1 : -1;
        const turnFactor = isHeli ? 0.9 : Math.min(1, Math.abs(v.speed) / 8);
        v.yaw += v.steer * dirSign * turnFactor * dt * 2.8;
      }

      const prevX = v.x;
      const prevZ = v.z;
      let nx = v.x - Math.sin(v.yaw) * v.speed * dt;
      let nz = v.z - Math.cos(v.yaw) * v.speed * dt;

      if (isBoat) {
        // Boats stay smoothly on the water channel
        const groundAtNext = groundHeightAt(nx, nz, this.mapConfig);
        if (groundAtNext > this.mapConfig.waterY + 0.35 && v.speed > 0) {
          nx = v.x;
          nz = v.z;
          v.speed *= 0.25;
        }
        v.x = nx;
        v.z = nz;
        v.y = this.mapConfig.waterY + 0.16 + Math.sin(this.elapsedMatch * 2.2) * 0.08;
      } else if (isHeli || isPlane) {
        // Flight vertical controls (Space / Shift / HUD ascend vs KeyC / HUD descend)
        const upKey = this.keys.has('Space') || this.keys.has('ShiftLeft') || this.flyVerticalInput === 1 ? 1 : 0;
        const dnKey = this.keys.has('KeyC') || this.flyVerticalInput === -1 ? 1 : 0;
        const vCmd = upKey - dnKey;
        const gY = Math.max(this.mapConfig.waterY + 0.2, getSurfaceHeightAt(nx, nz, v.y, this.mapConfig));

        if (isHeli) {
          v.vy = THREE.MathUtils.damp(v.vy, vCmd * 13, 6, dt);
        } else {
          // Plane lifts cleanly once moving forward, or descends slowly if very slow
          const canClimb = Math.abs(v.speed) > 10;
          const targetVy = vCmd > 0 ? (canClimb ? 12 : 0) : vCmd < 0 ? -12 : v.y > gY + 1 && Math.abs(v.speed) < 9 ? -5 : 0;
          v.vy = THREE.MathUtils.damp(v.vy, targetVy, 5, dt);
        }
        const half = this.mapConfig.playableHalf + 24;
        v.x = THREE.MathUtils.clamp(nx, -half, half);
        v.z = THREE.MathUtils.clamp(nz, -half, half);
        v.y = Math.min(95, Math.max(gY, v.y + v.vy * dt));
        if (v.y <= gY + 0.05 && v.vy < 0) v.vy = 0;
        v.rig.group.rotation.x = THREE.MathUtils.damp(v.rig.group.rotation.x, v.vy * 0.022 - (isHeli ? v.speed * 0.008 : 0), 6, dt);
        v.rig.group.rotation.z = THREE.MathUtils.damp(v.rig.group.rotation.z, -v.steer * 0.35, 6, dt);
      } else {
        const pushed = this.pushOutOfObstacles(nx, nz, 1.9, v.y);
        const impactDist = Math.hypot(pushed.x - nx, pushed.z - nz);
        if (impactDist > 0.14) {
          const impactSpeed = Math.abs(v.speed);
          if (impactSpeed > 8.5) {
            const crashDmg = Math.min(36, Math.round((impactSpeed - 6.5) * 1.45));
            v.hp = Math.max(0, v.hp - crashDmg * 1.3);
            p.hp = Math.max(0, p.hp - crashDmg);
            this.timeSinceDamage = 0;
            this.damageVignette = Math.min(1, this.damageVignette + 0.65);
            this.audio.playDamageTaken();
            this.spawnSparks(v.x - Math.sin(v.yaw) * 2.1, v.y + 1.1, v.z - Math.cos(v.yaw) * 2.1, 8);
            this.showNote(`বিল্ডিংয়ে ধাক্কা! -${crashDmg} HP`);
            if (p.hp <= 0) {
              this.eliminate(p, null, 'গাড়ি দুর্ঘটনা', false);
              return;
            }
          }
          v.speed *= 0.22;
        }
        v.x = pushed.x;
        v.z = pushed.z;
        v.y = Math.max(this.mapConfig.waterY - 0.35, getSurfaceHeightAt(v.x, v.z, v.y, this.mapConfig));
      }

      v.rig.group.position.set(v.x, v.y, v.z);
      v.rig.group.rotation.y = v.yaw;
      v.rig.wheels.forEach((w, idx) => {
        w.rotation.x -= v.speed * dt * 1.4;
        if (idx < 2) w.rotation.y = v.steer;
      });

      this.distanceTraveled += Math.hypot(v.x - prevX, v.z - prevZ);
      p.x = v.x;
      p.y = v.y;
      p.z = v.z;
      p.yaw = v.yaw;
      this.audio.updateVehicleEngine(true, Math.abs(v.speed) / (isPlane ? 46 : 29));
      return;
    }

    this.audio.updateVehicleEngine(false, 0);

    let mx = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0)
      - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0)
      + this.touch.moveX;
    let mz = (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0)
      - (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0)
      + this.touch.moveZ;

    const rawLen = Math.hypot(mx, mz);
    if (rawLen < 0.08) {
      mx = 0;
      mz = 0;
    } else if (rawLen > 1) {
      mx /= rawLen;
      mz /= rawLen;
    }

    // Handle Jump impulse
    if ((this.keys.has('Space') || this.touch.jumpQueued) && p.grounded) {
      p.vy = 9.2;
      p.grounded = false;
      this.touch.crouch = false;
      this.touch.jumpQueued = false;
    } else if (this.touch.jumpQueued) {
      this.touch.jumpQueued = false;
    }

    p.crouching = (this.keys.has('KeyC') || this.touch.crouch) && p.grounded;
    const isAds = this.rightMouseDown || this.touch.ads;
    const inWater = isPointInWater(p.x, p.z, this.mapConfig);
    const fullPushForward = this.touch.moveZ < -0.82;
    const wantSprint = (this.keys.has('ShiftLeft') || this.touch.sprint || fullPushForward || (this.settings.autoSprint && mz < -0.5)) && !isAds && !p.crouching && mz < -0.15;
    this.playerSprinting = wantSprint;
    // Allow locked sprint to keep pushing forward smoothly when no joystick input is held
    if (this.touch.sprint && rawLen < 0.08 && !isAds && !p.crouching) {
      mz = -1;
      this.playerSprinting = true;
    }
    const baseSpeed = isAds ? 4.5 : p.crouching ? 4.1 : this.playerSprinting ? 10.2 : 7.3;
    const speed = baseSpeed * (p.healTimer > 0 ? 0.58 : 1) * (inWater ? 0.6 : 1);

    const sinY = Math.sin(p.yaw);
    const cosY = Math.cos(p.yaw);
    const targetVx = (mx * cosY + mz * sinY) * speed;
    const targetVz = (-mx * sinY + mz * cosY) * speed;
    p.vx = THREE.MathUtils.damp(p.vx, targetVx, 14, dt);
    p.vz = THREE.MathUtils.damp(p.vz, targetVz, 14, dt);

    const prevX = p.x;
    const prevZ = p.z;
    const moved = this.pushOutOfObstacles(p.x + p.vx * dt, p.z + p.vz * dt, 0.68, p.y);
    p.x = moved.x;
    p.z = moved.z;
    this.distanceTraveled += Math.hypot(p.x - prevX, p.z - prevZ);

    if (this.mouseDown || this.touch.firing) {
      const pitch = p.pitch + this.recoilPitchOffset;
      const yaw = p.yaw + this.recoilYawOffset;
      const cosP = Math.cos(pitch);
      this.fireWeapon(p, -Math.sin(yaw) * cosP, Math.sin(pitch), -Math.cos(yaw) * cosP);
    }
  }

  private updateBot(bot: Combatant, dt: number): void {
    let nearestEnemy: Combatant | null = null;
    let nearestDist = 96;
    for (const other of this.combatants) {
      if (!other.alive || other.teamId === bot.teamId) continue;
      const d = Math.hypot(other.x - bot.x, other.z - bot.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestEnemy = other;
      }
    }

    if (bot.hp < 50 && bot.healTimer <= 0 && (!nearestEnemy || nearestDist > 26)) {
      if (bot.medkits > 0) {
        bot.healKind = 'medkit';
        bot.healTimer = 3.0;
      } else if (bot.bandages > 0) {
        bot.healKind = 'bandage';
        bot.healTimer = 1.8;
      }
    }

    const distZone = Math.hypot(bot.x - this.zoneCenterX, bot.z - this.zoneCenterZ);
    bot.aiTimer -= dt;

    // --- Autonomous Enemy AI Vehicle Driving & Bridge Routing ---
    if (bot.inVehicleId !== null) {
      const v = this.vehicles.find((vh) => vh.id === bot.inVehicleId);
      if (!v || v.fuel <= 1) {
        bot.inVehicleId = null;
        bot.rig.group.visible = true;
      } else if ((nearestEnemy && nearestDist < 48) || (distZone < this.zoneRadius * 0.42 && !this.zoneShrinking)) {
        // Dismount to fight on foot when close to an enemy or safely inside zone
        v.driverId = null;
        v.speed *= 0.2;
        bot.inVehicleId = null;
        bot.x = v.x + 2.4;
        bot.z = v.z;
        bot.y = getSurfaceHeightAt(bot.x, bot.z, v.y, this.mapConfig);
        bot.rig.group.visible = true;
      } else {
        // Route over the grand arch bridge if crossing the river
        let goalX = this.zoneCenterX;
        let goalZ = this.zoneCenterZ;
        if (this.mapConfig.riverEnabled) {
          const rzBot = riverCenterZ(bot.x, this.mapConfig);
          const rzGoal = riverCenterZ(goalX, this.mapConfig);
          const oppositeSides = (bot.z - rzBot) * (goalZ - rzGoal) < 0;
          if (oppositeSides) {
            const bridges = getActiveBridgeDefs();
            let nearestBx = 0;
            let bestBDist = Infinity;
            for (const b of bridges) {
              const d = Math.abs(bot.x - b.x);
              if (d < bestBDist) {
                bestBDist = d;
                nearestBx = b.x;
              }
            }
            if (Math.abs(bot.x - nearestBx) > 10) {
              goalX = nearestBx;
              goalZ = riverCenterZ(nearestBx, this.mapConfig) + (bot.z > rzBot ? 34 : -34);
            }
          }
        }
        const dx = goalX - v.x;
        const dz = goalZ - v.z;
        const targetYaw = Math.atan2(-dx, -dz);
        let diff = targetYaw - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.steer = THREE.MathUtils.clamp(diff * 0.9, -0.45, 0.45);
        v.speed = THREE.MathUtils.clamp(v.speed + 14 * dt, 0, 19);
        v.yaw += v.steer * Math.min(1, v.speed / 7) * dt * 2.5;
        v.fuel = Math.max(0, v.fuel - dt * 0.7);
        const nx = v.x - Math.sin(v.yaw) * v.speed * dt;
        const nz = v.z - Math.cos(v.yaw) * v.speed * dt;
        const pushed = this.pushOutOfObstacles(nx, nz, 1.9, v.y);
        if (Math.hypot(pushed.x - nx, pushed.z - nz) > 0.15) {
          v.yaw += 0.85 * dt;
          v.speed *= 0.45;
        }
        v.x = pushed.x;
        v.z = pushed.z;
        v.y = Math.max(this.mapConfig.waterY - 0.35, getSurfaceHeightAt(v.x, v.z, v.y, this.mapConfig));
        v.rig.group.position.set(v.x, v.y, v.z);
        v.rig.group.rotation.y = v.yaw;
        v.rig.wheels.forEach((w, idx) => {
          w.rotation.x -= v.speed * dt * 1.4;
          if (idx < 2) w.rotation.y = v.steer;
        });
        bot.x = v.x;
        bot.y = v.y;
        bot.z = v.z;
        bot.yaw = v.yaw;
        return;
      }
    }

    // Bots far from safe zone autonomously seek a nearby parked vehicle!
    let seekingVehicle = false;
    if (!bot.isAlly && distZone > this.zoneRadius * 0.68 && (!nearestEnemy || nearestDist > 42)) {
      let bestVeh: Vehicle | null = null;
      let bestD = 72;
      for (const v of this.vehicles) {
        if (v.driverId !== null || v.fuel < 15) continue;
        const d = Math.hypot(v.x - bot.x, v.z - bot.z);
        if (d < bestD) {
          bestD = d;
          bestVeh = v;
        }
      }
      if (bestVeh) {
        if (bestD < 4.2) {
          bestVeh.driverId = bot.id;
          bot.inVehicleId = bestVeh.id;
          bot.rig.group.visible = false;
          return;
        }
        bot.aiGoalX = bestVeh.x;
        bot.aiGoalZ = bestVeh.z;
        seekingVehicle = true;
      }
    }

    if (!seekingVehicle && distZone > this.zoneRadius * 0.85) {
      bot.aiGoalX = this.zoneCenterX + (Math.random() - 0.5) * 18;
      bot.aiGoalZ = this.zoneCenterZ + (Math.random() - 0.5) * 18;
    } else if (!seekingVehicle && bot.isAlly) {
      const p = this.getPlayer();
      if (p && p.alive && Math.hypot(p.x - bot.x, p.z - bot.z) > 14) {
        bot.aiGoalX = p.x + (Math.random() - 0.5) * 8;
        bot.aiGoalZ = p.z + (Math.random() - 0.5) * 8;
      }
    } else if (!seekingVehicle && bot.aiTimer <= 0) {
      bot.aiTimer = 2.4 + Math.random() * 2.6;
      bot.aiStrafeDir = Math.random() > 0.5 ? 1 : -1;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * Math.max(12, this.zoneRadius * 0.72);
      bot.aiGoalX = this.zoneCenterX + Math.cos(angle) * r;
      bot.aiGoalZ = this.zoneCenterZ + Math.sin(angle) * r;
    }

    let moveX = 0;
    let moveZ = 0;
    if (nearestEnemy && !seekingVehicle) {
      const dx = nearestEnemy.x - bot.x;
      const dz = nearestEnemy.z - bot.z;
      const targetYaw = Math.atan2(-dx, -dz);
      bot.yaw = THREE.MathUtils.damp(bot.yaw, targetYaw, 6, dt);
      if (nearestDist > 16 && nearestDist < 55) {
        moveX = (-dz / nearestDist) * bot.aiStrafeDir * 0.7 + (dx / nearestDist) * 0.25;
        moveZ = (dx / nearestDist) * bot.aiStrafeDir * 0.7 + (dz / nearestDist) * 0.25;
      } else if (nearestDist >= 55) {
        moveX = dx / nearestDist;
        moveZ = dz / nearestDist;
      }
      if (bot.fireCooldown <= 0 && bot.reloadTimer <= 0 && Math.random() < bot.aiSkill * dt * 3.8) {
        const dy = (nearestEnemy.y + 1.25) - (bot.y + 1.35);
        const len = Math.hypot(dx, dy, dz) || 1;
        const err = (1 - bot.aiSkill) * 0.14;
        this.fireWeapon(
          bot,
          dx / len + (Math.random() - 0.5) * err,
          dy / len + (Math.random() - 0.5) * err * 0.5,
          dz / len + (Math.random() - 0.5) * err,
        );
      }
    } else {
      const dx = bot.aiGoalX - bot.x;
      const dz = bot.aiGoalZ - bot.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.5) {
        moveX = dx / d;
        moveZ = dz / d;
        bot.yaw = Math.atan2(-moveX, -moveZ);
      }
    }

    const spd = (seekingVehicle ? 6.4 : 4.9) * (bot.healTimer > 0 ? 0.5 : 1);
    bot.vx = moveX * spd;
    bot.vz = moveZ * spd;
    const pushed = this.pushOutOfObstacles(bot.x + bot.vx * dt, bot.z + bot.vz * dt, 0.7, bot.y);
    bot.x = pushed.x;
    bot.z = pushed.z;
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      const def = WEAPONS[pr.weaponId];
      pr.life -= dt;
      pr.vy -= def.bulletDrop * dt;

      const nx = pr.x + pr.vx * dt;
      const ny = pr.y + pr.vy * dt;
      const nz = pr.z + pr.vz * dt;

      let remove = pr.life <= 0;
      if (!remove && ny <= groundHeightAt(nx, nz, this.mapConfig)) {
        this.spawnSparks(nx, groundHeightAt(nx, nz, this.mapConfig) + 0.1, nz, 3);
        remove = true;
      }
      if (!remove) {
        for (const ob of this.obstacles) {
          if (nx >= ob.minX && nx <= ob.maxX && nz >= ob.minZ && nz <= ob.maxZ && ny <= ob.topY) {
            this.spawnSparks(nx, ny, nz, 4);
            remove = true;
            break;
          }
        }
      }
      if (!remove) {
        for (const c of this.combatants) {
          if (!c.alive || c.id === pr.ownerId || c.teamId === pr.ownerTeam) continue;
          const hitRadius = c.inVehicleId !== null ? 1.85 : 0.78;
          if (Math.hypot(nx - c.x, nz - c.z) < hitRadius && ny >= c.y && ny <= c.y + 2.05) {
            const isHeadshot = ny >= c.y + 1.48;
            const attacker = this.combatants.find((a) => a.id === pr.ownerId) ?? null;
            this.applyDamage(c, attacker, pr.weaponId, isHeadshot);
            this.spawnSparks(nx, ny, nz, 5);
            remove = true;
            break;
          }
        }
      }
      if (!remove && this.mapConfig.id === 'vice_city' && pr.ownerId === 1) {
        for (const npc of this.ambientNpcs) {
          if (!npc.alive) continue;
          if (Math.hypot(nx - npc.x, nz - npc.z) < 0.78 && ny >= npc.y && ny <= npc.y + 2.08) {
            const isHeadshot = ny >= npc.y + 1.48;
            const tierMult = (this.ownedWeaponTiers[pr.weaponId] ?? 1) === 3 ? 1.35 : (this.ownedWeaponTiers[pr.weaponId] ?? 1) === 2 ? 1.15 : 1.0;
            npc.hp -= (isHeadshot ? 85 : 38) * tierMult;
            npc.alerted = true;
            this.hitFlash = 1;
            this.headshotHit = isHeadshot;
            this.audio.playHitMarker(isHeadshot, false);
            this.spawnSparks(nx, ny, nz, 5);
            this.wantedStars = Math.min(4, Math.max(this.wantedStars, npc.role === 'police' ? 3 : 2));
            this.wantedCooldownPct = 0;
            this.policeSeenTimer = 0;
            // Nearby witness NPC pulls out a phone & calls emergency services
            const witness = this.ambientNpcs.find(
              (w) => w.alive && w.id !== npc.id && w.role === 'citizen' && Math.hypot(w.x - npc.x, w.z - npc.z) < 28,
            );
            if (witness && !witness.callingPhone) {
              witness.callingPhone = true;
              witness.callTimer = 4.0;
              this.showNote(`${witness.name} ফোন করে পুলিশ ও অ্যাম্বুলেন্সে খবর দিচ্ছে!`);
            }
            if (npc.role === 'citizen' || npc.role === 'vendor') {
              if (npc.hp > 0) {
                npc.hostile = true;
                this.dispatchAmbulanceTo(npc.x, npc.z);
              }
            }
            if (npc.hp <= 0) {
              npc.alive = false;
              npc.rig.group.visible = false;
              this.kills += 1;
              if (npc.role === 'citizen' || npc.role === 'vendor') {
                this.dispatchAmbulanceTo(npc.x, npc.z);
              }
              this.killFeed.unshift({
                id: this.nextId++,
                killer: 'আপনি',
                victim: npc.name,
                weapon: def.name,
                isHeadshot,
                isPlayerInvolved: true,
              });
              if (this.killFeed.length > 5) this.killFeed.pop();
            }
            remove = true;
            break;
          }
        }
      }
      if (!remove && this.isMultiplayer && pr.ownerId === 1) {
        for (const [rid, av] of this.remoteAvatars.entries()) {
          if (!av.alive || av.team === this.localTeam) continue;
          const hitRadius = av.inVehicle ? 1.9 : 0.92;
          if (Math.hypot(nx - av.x, nz - av.z) < hitRadius && ny >= av.y && ny <= av.y + 2.15) {
            const isHeadshot = ny >= av.y + 1.5;
            this.mp?.sendHit(rid, pr.weaponId, isHeadshot);
            this.hitFlash = 1;
            this.headshotHit = isHeadshot;
            this.audio.playHitMarker(isHeadshot, false);
            this.spawnSparks(nx, ny, nz, 6);
            remove = true;
            break;
          }
        }
      }
      if (remove) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      } else {
        pr.x = nx;
        pr.y = ny;
        pr.z = nz;
        pr.mesh.position.set(nx, ny, nz);
      }
    }
  }

  private updateViceCitySimulation(player: Combatant, dt: number): void {
    // 1. Swimming Oxygen & Drowning
    const inDeepWater =
      player.inVehicleId === null &&
      isPointInWater(player.x, player.z, this.mapConfig) &&
      player.y <= this.mapConfig.waterY + 0.35;
    if (inDeepWater) {
      this.oxygenPct = Math.max(0, this.oxygenPct - 8.5 * dt);
      if (this.oxygenPct <= 0) {
        player.hp = Math.max(0, player.hp - 12 * dt);
        this.timeSinceDamage = 0;
        this.damageVignette = Math.max(this.damageVignette, 0.55);
        if (player.hp <= 0) {
          this.showNote('পানিতে ডুবে মৃত্যু হয়েছে!');
          this.eliminate(player, null, 'পানিতে ডুবে মৃত্যু', false);
          return;
        }
      }
    } else {
      this.oxygenPct = Math.min(100, this.oxygenPct + 24 * dt);
    }

    // 2. AI Traffic Cars cruising city avenues (stop if driver enters!)
    const wps = this.viceData?.trafficWaypoints ?? [];
    for (const v of this.vehicles) {
      if (!v.aiTraffic || v.driverId !== null || v.hp <= 0 || wps.length === 0) continue;
      const wpIdx = v.trafficWpIndex ?? 0;
      const wp = wps[wpIdx % wps.length];
      const dx = wp.x - v.x;
      const dz = wp.z - v.z;
      const d = Math.hypot(dx, dz);
      if (d < 8) {
        v.trafficWpIndex = (wpIdx + 1) % wps.length;
      } else {
        const targetYaw = Math.atan2(-dx, -dz);
        let diff = targetYaw - v.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        v.steer = THREE.MathUtils.clamp(diff * 0.85, -0.45, 0.45);
        v.speed = 10.5;
        v.yaw += v.steer * dt * 2.2;
        const nx = v.x - Math.sin(v.yaw) * v.speed * dt;
        const nz = v.z - Math.cos(v.yaw) * v.speed * dt;
        const pushed = this.pushOutOfObstacles(nx, nz, 1.9, v.y);
        v.x = pushed.x;
        v.z = pushed.z;
        v.y = Math.max(this.mapConfig.waterY - 0.35, getSurfaceHeightAt(v.x, v.z, v.y, this.mapConfig));
        v.rig.group.position.set(v.x, v.y, v.z);
        v.rig.group.rotation.y = v.yaw;
        v.rig.wheels.forEach((w, idx) => {
          w.rotation.x -= v.speed * dt * 1.4;
          if (idx < 2) w.rotation.y = v.steer;
        });
      }
    }

    // 3. Dynamic Police Spawn when Wanted Stars > 0
    if (this.wantedStars > 0 && this.viceData) {
      this.policeSpawnTimer -= dt;
      const activePolice = this.ambientNpcs.filter((n) => n.alive && n.role === 'police').length;
      const targetPolice = Math.min(7, 2 + this.wantedStars * 2);
      if (this.policeSpawnTimer <= 0 && activePolice < targetPolice) {
        this.policeSpawnTimer = 4.5;
        // Pick closest police station > 25m away
        const st =
          this.viceData.policeStations.find((s) => Math.hypot(s.x - player.x, s.z - player.z) > 25) ??
          this.viceData.policeStations[0];
        if (st) {
          const rig = createRealisticHumanMesh(0x1d4d82, false, {
            gender: 'male',
            armed: true,
            showPack: false,
            hatStyle: 'police_cap',
            uniformHex: 0x1d4d82,
            pantsHex: 0x162438,
            skinHex: '#cfa07c',
            hairHex: 0x1a1513,
          });
          const sy = groundHeightAt(st.x, st.z + 10, this.mapConfig);
          rig.group.position.set(st.x, sy, st.z + 10);
          this.scene.add(rig.group);
          this.ambientNpcs.push({
            id: 5000 + this.nextId++,
            rig,
            name: 'পুলিশ অফিসার',
            gender: 'male',
            role: 'police',
            skinHex: '#cfa07c',
            hairHex: 0x1a1513,
            x: st.x,
            y: sy,
            z: st.z + 10,
            yaw: 0,
            goalX: player.x,
            goalZ: player.z,
            hp: 105,
            alive: true,
            alerted: true,
            fireCooldown: 1.0,
            walkCycle: 0,
            waitTimer: 0,
          });
        }
      }
    }

    // 3B. Dispatched Ambulance Rescue AI (flashing red/blue bar + drives straight to player!)
    if (this.ambulanceActive && this.rescueAmbulanceId !== null) {
      const amb = this.vehicles.find((v) => v.id === this.rescueAmbulanceId);
      if (!amb || amb.driverId !== null) {
        this.ambulanceActive = false;
        this.rescueAmbulanceId = null;
      } else {
        const dx = player.x - amb.x;
        const dz = player.z - amb.z;
        const dist = Math.hypot(dx, dz);
        const siren = amb.rig.group.getObjectByName('sirenBar');
        if (siren) {
          const flash = Math.sin(performance.now() * 0.015) > 0;
          const rLamp = siren.children[0] as THREE.Mesh | undefined;
          const bLamp = siren.children[1] as THREE.Mesh | undefined;
          if (rLamp) (rLamp.material as THREE.MeshBasicMaterial).color.setHex(flash ? 0xff2222 : 0x450a0a);
          if (bLamp) (bLamp.material as THREE.MeshBasicMaterial).color.setHex(flash ? 0x172554 : 0x3b82f6);
        }
        if (dist > 8.5) {
          const targetYaw = Math.atan2(-dx, -dz);
          let diff = targetYaw - amb.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          amb.steer = THREE.MathUtils.clamp(diff * 0.9, -0.5, 0.5);
          amb.speed = 13.5;
          amb.yaw += amb.steer * dt * 2.5;
          const nx = amb.x - Math.sin(amb.yaw) * amb.speed * dt;
          const nz = amb.z - Math.cos(amb.yaw) * amb.speed * dt;
          const pushed = this.pushOutOfObstacles(nx, nz, 2.0, amb.y);
          amb.x = pushed.x;
          amb.z = pushed.z;
          amb.y = Math.max(this.mapConfig.waterY, getSurfaceHeightAt(amb.x, amb.z, amb.y, this.mapConfig));
          amb.rig.group.position.set(amb.x, amb.y, amb.z);
          amb.rig.group.rotation.y = amb.yaw;
          amb.rig.wheels.forEach((w, idx) => {
            w.rotation.x -= amb.speed * dt * 1.4;
            if (idx < 2) w.rotation.y = amb.steer;
          });
        } else {
          this.ambulanceActive = false;
          this.rescueAmbulanceId = null;
          amb.speed = 0;
          if (player.hp < player.maxHp || this.injuryPct > 0) {
            player.hp = Math.min(player.maxHp, player.hp + 45);
            player.isBleeding = false;
            this.injuryPct = Math.max(0, this.injuryPct - 30);
            this.audio.playHealComplete();
            this.showNote('অ্যাম্বুলেন্স পৌঁছেছে! প্রাথমিক চিকিৎসা দেওয়া হয়েছে (সম্পূর্ণ চিকিৎসার জন্য হাসপাতালে যান)।');
          } else {
            this.showNote('অ্যাম্বুলেন্স আপনার কাছে পৌঁছে গেছে! চাইলে (F) চেপে চালাতেও পারেন।');
          }
        }
      }
    }

    // 4. Update Ambient NPCs, Vendors, Bank Guards, Police, Hospital Bots & Witness Calls
    let anyPoliceClose = false;
    const playerInsideClosed = this.isInsideBuilding(player.x, player.z);
    for (const npc of this.ambientNpcs) {
      if (!npc.alive) continue;
      if (this.storyActive && this.storyPartner?.id === npc.id) continue;

      npc.fireCooldown = Math.max(0, npc.fireCooldown - dt);
      npc.punchCooldown = Math.max(0, (npc.punchCooldown ?? 0) - dt);
      const distPlayer = Math.hypot(player.x - npc.x, player.z - npc.z);

      if (npc.callingPhone) {
        npc.callTimer = (npc.callTimer ?? 0) - dt;
        npc.rig.rightArm.rotation.x = 1.65;
        if ((npc.callTimer ?? 0) <= 0) {
          npc.callingPhone = false;
          npc.rig.rightArm.rotation.x = 0;
        }
      }

      if ((npc.role === 'guard' || npc.role === 'police') && (npc.alerted || this.wantedStars > 0)) {
        if (distPlayer < 62) anyPoliceClose = true;
        // Realism Fix: Police stop shooting blindly into the sky (plane/heli > 14m high) or through closed building walls!
        const playerAirborneHigh = player.y - npc.y > 14;
        const npcInsideSame = this.isInsideBuilding(npc.x, npc.z);
        const occludedInBuilding = playerInsideClosed && !npcInsideSame;

        if (distPlayer < 75 && !playerAirborneHigh) {
          const dx = player.x - npc.x;
          const dz = player.z - npc.z;
          npc.yaw = Math.atan2(-dx, -dz);
          if (distPlayer > 14 && !occludedInBuilding) {
            const spd = npc.role === 'police' ? 5.6 : 4.6;
            const pushed = this.pushOutOfObstacles(
              npc.x + (dx / distPlayer) * spd * dt,
              npc.z + (dz / distPlayer) * spd * dt,
              0.6,
              npc.y,
            );
            npc.x = pushed.x;
            npc.z = pushed.z;
            npc.walkCycle += dt * spd * 1.4;
          }
          if (npc.fireCooldown <= 0 && distPlayer < 50 && !occludedInBuilding && !playerAirborneHigh) {
            npc.fireCooldown = 1.15 + Math.random() * 0.65;
            const dy = player.y + 1.2 - (npc.y + 1.35);
            const len = Math.hypot(dx, dy, dz) || 1;
            const spread = 0.085;
            const sx = dx / len + (Math.random() - 0.5) * spread;
            const sy = dy / len + (Math.random() - 0.5) * spread * 0.5;
            const sz = dz / len + (Math.random() - 0.5) * spread;
            const mesh = new THREE.Mesh(this.tracerGeo, this.tracerMatEnemy);
            mesh.position.set(npc.x, npc.y + 1.38, npc.z);
            _vecB.set(npc.x + sx, npc.y + 1.38 + sy, npc.z + sz);
            mesh.lookAt(_vecB);
            this.scene.add(mesh);
            this.projectiles.push({
              mesh,
              x: npc.x,
              y: npc.y + 1.38,
              z: npc.z,
              vx: sx * 155,
              vy: sy * 155,
              vz: sz * 155,
              life: 0.9,
              ownerId: -npc.id,
              ownerTeam: 99,
              weaponId: 'mp5',
            });
            this.audio.playGunshot('mp5', THREE.MathUtils.clamp(distPlayer / 130, 0, 1));
          }
        }
      } else if (npc.hostile && (npc.role === 'citizen' || npc.role === 'vendor')) {
        // Attacked or caught pickpocketing: chase & punch player back!
        const dx = player.x - npc.x;
        const dz = player.z - npc.z;
        npc.yaw = Math.atan2(-dx, -dz);
        if (distPlayer > 1.8 && distPlayer < 42) {
          const spd = 4.5;
          const pushed = this.pushOutOfObstacles(npc.x + (dx / distPlayer) * spd * dt, npc.z + (dz / distPlayer) * spd * dt, 0.55, npc.y);
          npc.x = pushed.x;
          npc.z = pushed.z;
          npc.walkCycle += dt * spd * 1.5;
        } else if (distPlayer <= 2.1 && (npc.punchCooldown ?? 0) <= 0) {
          npc.punchCooldown = 1.25;
          player.hp = Math.max(0, player.hp - 7);
          this.injuryPct = Math.min(85, this.injuryPct + 2.5);
          this.damageVignette = Math.min(1, this.damageVignette + 0.4);
          this.timeSinceDamage = 0;
          this.showNote(`${npc.name} আপনাকে ঘুষি মেরেছে!`);
          if (player.hp <= 0) this.eliminate(player, null, npc.name, false);
        }
      } else if (npc.role === 'citizen') {
        // Sidewalk roaming
        if (npc.waitTimer > 0) {
          npc.waitTimer -= dt;
        } else {
          const dx = npc.goalX - npc.x;
          const dz = npc.goalZ - npc.z;
          const d = Math.hypot(dx, dz);
          if (d < 1.8) {
            npc.waitTimer = 1.5 + Math.random() * 2.5;
            npc.goalX = npc.x + (Math.random() - 0.5) * 44;
            npc.goalZ = npc.z + (Math.random() - 0.5) * 44;
          } else {
            const spd = npc.alerted ? 5.8 : 2.15;
            npc.yaw = Math.atan2(-dx, -dz);
            const pushed = this.pushOutOfObstacles(npc.x + (dx / d) * spd * dt, npc.z + (dz / d) * spd * dt, 0.55, npc.y);
            npc.x = pushed.x;
            npc.z = pushed.z;
            npc.walkCycle += dt * spd * 1.5;
          }
        }
      }

      if (npc.role !== 'doctor' && npc.role !== 'nurse' && npc.role !== 'patient') {
        npc.y = Math.max(this.mapConfig.waterY, getSurfaceHeightAt(npc.x, npc.z, npc.y, this.mapConfig));
      }
      npc.rig.group.position.set(npc.x, npc.y, npc.z);
      npc.rig.group.rotation.y = npc.yaw;
      const moving = (npc.role === 'citizen' && npc.waitTimer <= 0) || (npc.hostile && distPlayer > 2.0) || ((npc.role === 'guard' || npc.role === 'police') && npc.alerted && distPlayer > 14);
      const swing = moving ? Math.sin(npc.walkCycle) * 0.48 : 0;
      npc.rig.leftLeg.rotation.x = swing;
      npc.rig.rightLeg.rotation.x = -swing;
      if (!npc.callingPhone && npc.role !== 'guard' && npc.role !== 'police') {
        npc.rig.leftArm.rotation.x = -swing * 0.72;
        npc.rig.rightArm.rotation.x = swing * 0.72;
      }
    }

    // 5. Police Evasion & Hiding Cooldown
    if (this.wantedStars > 0) {
      const shDoor = this.doors.find((d) => d.id === this.viceData?.safeHouseDoorId);
      const hiddenSafe = Boolean(this.isInsideBuilding(player.x, player.z) && shDoor && !shDoor.open);
      if (hiddenSafe || !anyPoliceClose) {
        this.policeSeenTimer += dt;
        if (this.policeSeenTimer > 1.8) {
          this.wantedCooldownPct = Math.min(100, this.wantedCooldownPct + (hiddenSafe ? 22 : 12) * dt);
          if (this.wantedCooldownPct >= 100) {
            this.wantedStars = 0;
            this.wantedCooldownPct = 0;
            for (const n of this.ambientNpcs) n.alerted = false;
            this.showNote('পুলিশের চোখ ফাঁকি দিয়েছেন — আপনি এখন নিরাপদ!');
          }
        }
      } else {
        this.policeSeenTimer = 0;
        this.wantedCooldownPct = Math.max(0, this.wantedCooldownPct - 15 * dt);
      }
    }
  }

  private updateCamera(dt: number): void {
    const p = this.getPlayer();
    if (!p) return;

    if (this.maternityActive && this.maternityRig && this.viceData) {
      const { originX: ox, originY: oy, originZ: oz } = this.maternityRig;
      const mt = this.maternityTimer;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 50, 6, dt);
      this.camera.updateProjectionMatrix();
      if (mt < 4.5) {
        _camPos.set(ox + 6.5, oy + 3.6, oz + 20.5);
        _camTarget.set(ox - 4.2, oy + 1.5, oz + 14.0);
      } else if (mt < 9.5) {
        _camPos.set(ox + 4.8, oy + 2.6, oz + 9.2 - (mt - 4.5) * 1.1);
        _camTarget.set(ox - 0.8, oy + 1.25, oz + 8.5 - (mt - 4.5) * 1.4);
      } else {
        _camPos.set(ox + 0.1, oy + 1.85, oz + 6.1);
        _camTarget.set(ox + 0.2, oy + 1.28, oz + 2.6);
      }
      this.camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
      this.camera.lookAt(_camTarget);
      return;
    }

    if (this.storyActive && this.storyPartner && this.viceData) {
      const st = this.storyTimer;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.storyStep === 7 ? 56 : 47, 6, dt);
      this.camera.updateProjectionMatrix();
      if (this.storyStep === 8) {
        // Morning-after sunlit bedroom: wide medium two-shot showing hero in boxers pulling pants/shirt on & partner yawning, covering chest, then lifting chador cleanly
        const bed = this.viceData.safeHouseBedPos;
        const p8 = THREE.MathUtils.clamp(st / 10.0, 0, 1);
        _camPos.set(bed.x + 0.34 - p8 * 0.14, bed.y + 1.62 - p8 * 0.04, bed.z + 2.75 - p8 * 0.45);
        this.camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
        _camTarget.set(bed.x + 0.36 - p8 * 0.16, bed.y + 1.24, bed.z - 0.12);
        this.camera.lookAt(_camTarget);
      } else if (this.storyStep === 7) {
        // Outside Sunrise Video Pan overlooking Safe House, river & glowing rising sun!
        const sh = this.viceData.safeHousePos;
        const pan = THREE.MathUtils.clamp(st / Math.max(1, this.storyStepDuration), 0, 1);
        _camPos.set(sh.x - 16 + pan * 12, sh.y + 8.5, sh.z + 18 - pan * 6);
        this.camera.position.lerp(_camPos, 1 - Math.exp(-4 * dt));
        const sun = this.viceData.sunriseSun.position;
        _camTarget.set(sun.x * 0.45, Math.max(8, sun.y * 0.72), sun.z);
        this.camera.lookAt(_camTarget);
      } else if (this.storyStep === 6) {
        // Night sleeping side-by-side inside the double bed with drifting overhead camera
        const bed = this.viceData.safeHouseBedPos;
        const p6 = THREE.MathUtils.clamp(st / 4.6, 0, 1);
        _camPos.set(bed.x + 0.9 - p6 * 0.5, bed.y + 2.55 - p6 * 0.25, bed.z + 2.55);
        this.camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
        _camTarget.set(bed.x, bed.y + 0.9, bed.z - 0.15);
        this.camera.lookAt(_camTarget);
      } else if (this.storyStep === 5) {
        // Cozy evening dining & sofa chat with smooth orbit arc
        const sh = this.viceData.safeHousePos;
        const p5 = THREE.MathUtils.clamp(st / 4.6, 0, 1);
        _camPos.set(sh.x - 4.4 + p5 * 1.1, sh.y + 2.05, sh.z + 1.2 - p5 * 0.7);
        this.camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
        _camTarget.set(sh.x - 1.1, sh.y + 1.22, sh.z - 4.25);
        this.camera.lookAt(_camTarget);
      } else if (this.storyStep === 4) {
        // Kitchen & fridge tracking shot
        const sh = this.viceData.safeHousePos;
        const p4 = THREE.MathUtils.clamp(st / 4.4, 0, 1);
        _camPos.set(sh.x - 0.4 + p4 * 0.9, sh.y + 1.9, sh.z - 2.2 - p4 * 0.4);
        this.camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
        _camTarget.set(sh.x + 2.5, sh.y + 1.28, sh.z - 6.3);
        this.camera.lookAt(_camTarget);
      } else if (this.storyStep === 3) {
        // Continuous medium-close camera framing hero's bare front chest/back/waist, face, hanger & open Almirah + watching partner!
        const wp = this.viceData.safeHouseWardrobePos;
        const p3 = THREE.MathUtils.clamp(st / 8.4, 0, 1);
        _camPos.set(
          wp.x - 2.35 - Math.sin(p3 * Math.PI) * 0.45,
          wp.y + 1.78 + Math.cos(p3 * Math.PI) * 0.08,
          wp.z + 2.85 - p3 * 0.45,
        );
        this.camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
        _camTarget.set(wp.x - 0.85 + p3 * 0.45, wp.y + 1.38, wp.z - 0.2);
        this.camera.lookAt(_camTarget);
      } else if (this.storyStep === 2) {
        // Safe House arrival tracking walk across living room
        const sh = this.viceData.safeHousePos;
        const p2 = THREE.MathUtils.clamp(st / 4.2, 0, 1);
        _camPos.set(sh.x - 4.3 + p2 * 0.8, sh.y + 2.1, sh.z + 1.6 - p2 * 0.9);
        this.camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
        _camTarget.set(sh.x - 0.6, sh.y + 1.25, sh.z - 3.0);
        this.camera.lookAt(_camTarget);
      } else {
        // Street drama medium two-shot camera with smooth gentle orbit
        const npc = this.storyPartner;
        const midX = (p.x + npc.x) * 0.5;
        const midZ = (p.z + npc.z) * 0.5;
        const ang = Math.atan2(npc.z - p.z, npc.x - p.x) + Math.PI * 0.5 + Math.sin(st * 0.35) * 0.16;
        _camPos.set(midX + Math.cos(ang) * 3.1, p.y + 1.65, midZ + Math.sin(ang) * 3.1);
        this.camera.position.lerp(_camPos, 1 - Math.exp(-6 * dt));
        _camTarget.set(midX, p.y + 1.42, midZ);
        this.camera.lookAt(_camTarget);
      }
      return;
    }

    const indoors = this.isInsideBuilding(p.x, p.z);
    const isAds = p.inVehicleId === null && (this.rightMouseDown || this.touch.ads);
    const inVeh = p.inVehicleId !== null;
    const veh = inVeh ? this.vehicles.find((v) => v.id === p.inVehicleId) : null;
    const isAir = veh && (veh.kind === 'helicopter' || veh.kind === 'plane');
    const vehSpeedRatio = veh ? Math.min(1, Math.abs(veh.speed) / 29) : 0;

    const targetFov = isAds ? 40 : isAir ? 70 + vehSpeedRatio * 8 : inVeh ? 66 + vehSpeedRatio * 10 : indoors ? 68 : 62;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 9, dt);
    this.camera.updateProjectionMatrix();

    const yaw = p.yaw + this.recoilYawOffset;
    const pitch = p.pitch + this.recoilPitchOffset;
    // Pull camera slightly tighter inside buildings so roof/walls never block view
    const camDist = isAds ? 2.2 : isAir ? 15.0 : inVeh ? 9.5 : indoors ? 2.6 : 5.4;
    const shoulder = isAds ? 0.6 : inVeh ? 0 : indoors ? 0.52 : 0.88;
    const heightOff = isAds ? 1.8 : isAir ? 6.2 : inVeh ? 4.3 : indoors ? 1.85 : 2.35;

    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    const targetX = p.x + cosY * shoulder;
    const targetZ = p.z - sinY * shoulder;
    const targetY = p.y + (inVeh ? 1.8 : p.crouching ? 1.05 : 1.55);

    _camPos.set(
      targetX + sinY * Math.cos(pitch) * camDist,
      targetY + heightOff * 0.45 - Math.sin(pitch) * camDist * 0.65,
      targetZ + cosY * Math.cos(pitch) * camDist,
    );
    const terrainAtCam = groundHeightAt(_camPos.x, _camPos.z, this.mapConfig) + 0.85;
    if (_camPos.y < terrainAtCam) _camPos.y = terrainAtCam;

    this.camera.position.lerp(_camPos, 1 - Math.exp(-12 * dt));
    _camTarget.set(targetX - sinY * 18, targetY + Math.sin(pitch) * 14, targetZ - cosY * 18);
    this.camera.lookAt(_camTarget);
  }

  private emitHud(): void {
    const p = this.getPlayer();
    if (!p) return;

    const currentPhaseCfg = ZONE_PHASES[Math.min(this.zonePhase, ZONE_PHASES.length - 1)];
    const alive = this.combatants.filter((c) => c.alive);
    const squadAlive = alive.filter((c) => c.teamId === 0).length;
    const distZone = Math.hypot(p.x - this.zoneCenterX, p.z - this.zoneCenterZ);
    const distNext = Math.max(0, Math.round(Math.hypot(p.x - this.nextZoneCenterX, p.z - this.nextZoneCenterZ) - this.nextZoneRadius));
    const inVeh = p.inVehicleId !== null;
    const veh = inVeh ? this.vehicles.find((v) => v.id === p.inVehicleId) : null;
    const nearVeh = !inVeh && Boolean(this.findNearestVehicle(p.x, p.z, 6.4));

    let nearLootLabel: string | null = null;
    let nearInteractLabel: string | null = null;
    let nearCompanionName: string | null = null;

    let canPickpocket = false;
    if (!inVeh && !this.storyActive && !this.maternityActive && this.mapConfig.id === 'vice_city' && this.viceData) {
      for (const cn of this.viceData.cashNodes) {
        if (!cn.taken && Math.hypot(p.x - cn.x, p.z - cn.z) < 3.4) {
          nearLootLabel = `টাকা লুট (${formatTaka(cn.amount)})`;
          break;
        }
      }
      if (!nearLootLabel && Math.hypot(p.x - this.viceData.bankOfficerPos.x, p.z - this.viceData.bankOfficerPos.z) < 4.0) {
        nearInteractLabel = this.bankAccount.opened ? 'ব্যাংক কাউন্টার (জমা/তথ্য)' : 'ব্যাংক অফিসার (অ্যাকাউন্ট খুলুন)';
      }
      if (!nearLootLabel && !nearInteractLabel) {
        for (const atm of this.viceData.atmPoints) {
          if (Math.hypot(p.x - atm.x, p.z - atm.z) < 3.4) {
            nearInteractLabel = atm.label;
            break;
          }
        }
      }
      if (!nearLootLabel && !nearInteractLabel && Math.hypot(p.x - this.viceData.safeHouseSafePos.x, p.z - this.viceData.safeHouseSafePos.z) < 3.6) {
        nearInteractLabel = 'বাড়ির সিন্দুক (টাকা জমা/উত্তোলন)';
      }
      if (!nearLootLabel && !nearInteractLabel && Math.hypot(p.x - this.viceData.safeHouseBedPos.x, p.z - this.viceData.safeHouseBedPos.z) < 3.2) {
        nearInteractLabel = 'বিছানায় বিশ্রাম নিন (এনার্জি +১০০%)';
      }
      if (!nearLootLabel && !nearInteractLabel && Math.hypot(p.x - this.viceData.mobileShopPos.x, p.z - this.viceData.mobileShopPos.z) < 4.2) {
        nearInteractLabel = 'মোবাইল শপ (ফোন কিনুন)';
      }
      if (!nearLootLabel && !nearInteractLabel && Math.hypot(p.x - this.viceData.gunShopPos.x, p.z - this.viceData.gunShopPos.z) < 4.2) {
        nearInteractLabel = 'আর্মারি ও গান শপ (অস্ত্র ও গুলি)';
      }
      if (!nearLootLabel && !nearInteractLabel && Math.hypot(p.x - this.viceData.hospitalReceptionPos.x, p.z - this.viceData.hospitalReceptionPos.z) < 4.5) {
        nearInteractLabel = 'হাসপাতাল রিসেপশন (চিকিৎসা ও সিন)';
      }
      if (!nearLootLabel && !nearInteractLabel) {
        const comp = this.findNearestCompanion(p.x, p.z, 3.8);
        if (comp) {
          nearCompanionName = comp.name;
          const rem = Math.max(0, Math.ceil((this.storyCooldownUntil - Date.now()) / 1000));
          nearInteractLabel = rem > 0 ? `${comp.name} (অপেক্ষা ${Math.floor(rem / 60)}:${(rem % 60).toString().padStart(2, '0')})` : `কথা বলুন — ${comp.name}`;
        }
      }
      if (!nearLootLabel && !nearInteractLabel) {
        const nearMale = this.ambientNpcs.find(
          (n) => n.alive && n.role === 'citizen' && n.gender === 'male' && Math.hypot(p.x - n.x, p.z - n.z) < 2.9,
        );
        if (nearMale) {
          canPickpocket = true;
          nearInteractLabel = `পকেট মারুন (${nearMale.name})`;
        }
      }
    }

    if (!nearLootLabel && !inVeh && this.airdrop && this.airdrop.landed && !this.airdrop.looted) {
      if (Math.hypot(p.x - this.airdrop.x, p.z - this.airdrop.z) < 4.8) {
        nearLootLabel = 'এয়ারড্রপ (+৫০ HP ও M24)';
      }
    }
    if (!nearLootLabel && !nearInteractLabel && !inVeh) {
      const nf = this.findNearestFurniture(p.x, p.y, p.z, 3.6);
      if (nf) nearInteractLabel = nf.label;
      else {
        const nd = this.findNearestDoor(p.x, p.y, p.z, 3.8);
        if (nd) nearInteractLabel = nd.open ? 'দরজা বন্ধ করুন' : 'দরজা খুলুন';
      }
    }
    if (!nearLootLabel && !nearInteractLabel && !inVeh) {
      const nl = this.findNearestLoot(p.x, p.z, 4.2);
      if (nl) nearLootLabel = nl.label;
    }

    const minimapEntities: MinimapEntity[] = [];
    for (const c of alive) {
      minimapEntities.push({ x: c.x, z: c.z, yaw: c.yaw, kind: c.isPlayer ? 'player' : c.isAlly ? 'ally' : 'enemy' });
    }
    this.remoteAvatars.forEach((av) => {
      if (!av.alive) return;
      minimapEntities.push({ x: av.x, z: av.z, yaw: av.yaw, kind: av.team === this.localTeam ? 'ally' : 'enemy' });
    });
    for (const v of this.vehicles) {
      minimapEntities.push({ x: v.x, z: v.z, kind: v.kind === 'ambulance' ? 'ambulance' : 'vehicle' });
    }
    const viceMarkers: ViceMarker[] = [];
    if (this.mapConfig.id === 'vice_city' && this.viceData) {
      const addM = (id: string, label: string, kind: ViceMarker['kind'], x: number, z: number) => {
        minimapEntities.push({ x, z, kind });
        viceMarkers.push({ id, label, kind, x, z });
      };
      addM('hospital', 'ভাইস সিটি হাসপাতাল', 'hospital', this.viceData.hospitalCenter.x, this.viceData.hospitalCenter.z);
      addM('bank', 'কেন্দ্রীয় ব্যাংক', 'bank', this.viceData.bankCenter.x, this.viceData.bankCenter.z);
      addM('mobile_shop', 'মোবাইল শপ', 'mobile_shop', this.viceData.mobileShopPos.x, this.viceData.mobileShopPos.z);
      addM('gun_shop', 'গান শপ (আর্মারি)', 'gun_shop', this.viceData.gunShopPos.x, this.viceData.gunShopPos.z);
      addM('safehouse', 'নিজের বাড়ি', 'safehouse', this.viceData.safeHousePos.x, this.viceData.safeHousePos.z);
      this.viceData.atmPoints.forEach((a, idx) => {
        addM(`atm_${idx}`, a.label, 'atm', a.x, a.z);
      });
    }
    if (this.airdrop && !this.airdrop.looted) minimapEntities.push({ x: this.airdrop.x, z: this.airdrop.z, kind: 'airdrop' });
    for (const pg of this.pings) minimapEntities.push({ x: pg.x, z: pg.z, kind: 'ping', pingType: pg.type });

    const width = this.container.clientWidth || 1;
    const height = this.container.clientHeight || 1;
    const projectedPings: ProjectedPing[] = this.pings.map((pg) => {
      _vecC.set(pg.x, pg.y, pg.z);
      _vecC.project(this.camera);
      return {
        id: pg.id,
        type: pg.type,
        label: pg.label,
        distance: Math.round(Math.hypot(pg.x - p.x, pg.z - p.z)),
        screenX: (_vecC.x * 0.5 + 0.5) * width,
        screenY: (-_vecC.y * 0.5 + 0.5) * height,
        visible: _vecC.z >= -1 && _vecC.z <= 1,
      };
    });

    const def = WEAPONS[p.weaponId];
    const isAds = this.rightMouseDown || this.touch.ads;
    const spreadVisual = (def.spreadBase + (Math.hypot(p.vx, p.vz) > 2 ? def.spreadMove : 0)) * (isAds ? 0.5 : 1) + this.recoilPitchOffset * 0.8;

    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      mapId: this.mapConfig.id,
      mapName: this.mapConfig.name,
      worldRadius: this.mapConfig.worldRadius,
      botCount: this.botCount,
      hp: Math.round(p.hp),
      maxHp: p.maxHp,
      armor: Math.round(p.armor),
      armorLevel: p.armorLevel,
      helmet: Math.round(p.helmet),
      helmetLevel: p.helmetLevel,
      isBleeding: p.isBleeding,
      bleedRate: p.bleedRate,
      isHealing: p.healTimer > 0,
      healProgress: p.healKind ? 1 - p.healTimer / (p.healKind === 'bandage' ? 1.8 : 3.0) : 0,
      healKind: p.healKind,
      bandages: p.bandages,
      medkits: p.medkits,
      weaponId: p.weaponId,
      weaponName: def.name,
      ammoInMag: p.mag[p.weaponId],
      magSize: def.magSize,
      reserveAmmo: p.reserve[p.weaponId],
      isReloading: p.reloadTimer > 0,
      reloadProgress: p.reloadTimer > 0 ? 1 - p.reloadTimer / def.reloadTime : 0,
      isAds,
      isCrouching: p.crouching,
      isSprinting: this.playerSprinting,
      isGrounded: p.grounded,
      inVehicle: inVeh,
      vehicleSpeedKmh: veh ? Math.round(Math.abs(veh.speed) * 3.6) : 0,
      vehicleFuel: veh ? Math.round(veh.fuel) : 0,
      vehicleHp: veh ? Math.round(veh.hp) : 0,
      nearVehicle: nearVeh,
      nearLootLabel,
      nearInteractLabel,
      inWater: isPointInWater(p.x, p.z, this.mapConfig),
      insideBuilding: this.isInsideBuilding(p.x, p.z),
      aliveCount: alive.length,
      squadAliveCount: squadAlive,
      kills: this.kills,
      zonePhase: this.zonePhase + 1,
      zoneTimer: Math.max(0, Math.round(this.zoneTimer)),
      zoneShrinking: this.zoneShrinking,
      distanceToSafeZone: distNext,
      inStorm: distZone > this.zoneRadius,
      stormDps: currentPhaseCfg.dps,
      airdropTimer: Math.max(0, Math.round(this.airdropTimer)),
      airdropActive: Boolean(this.airdrop && !this.airdrop.looted),
      headingDeg: Math.round((((-p.yaw * 180) / Math.PI) % 360 + 360) % 360),
      pttActive: this.pttActive,
      muted: this.audio.isMuted(),
      spreadVisual,
      hitFlash: this.hitFlash,
      killFlash: this.killFlash,
      headshotHit: this.headshotHit,
      damageVignette: this.damageVignette,
      pointerLocked: this.pointerLocked,
      playerX: p.x,
      playerZ: p.z,
      playerYaw: p.yaw,
      zoneCenterX: this.zoneCenterX,
      zoneCenterZ: this.zoneCenterZ,
      zoneRadius: this.zoneRadius,
      nextZoneCenterX: this.nextZoneCenterX,
      nextZoneCenterZ: this.nextZoneCenterZ,
      nextZoneRadius: this.nextZoneRadius,
      minimapEntities,
      projectedPings,
      killFeed: [...this.killFeed],
      summary: this.summary,
      statusNote: this.statusNote,
      isMultiplayer: this.isMultiplayer,
      localTeam: this.localTeam,
      teamBlueScore: this.teamBlueScore,
      teamRedScore: this.teamRedScore,
      targetKills: this.mpTargetKills,
      respawnTimer: this.respawnTimer,
      isViceCity: this.mapConfig.id === 'vice_city' && !this.isMultiplayer,
      carriedCash: this.carriedCash,
      depositedCash: this.depositedCash,
      targetCash: this.targetCash,
      wantedStars: this.wantedStars,
      wantedCooldownPct: Math.round(this.wantedCooldownPct),
      oxygenPct: Math.round(this.oxygenPct),
      vehicleKind: veh?.kind,
      vehicleLabel:
        veh?.kind === 'helicopter'
          ? 'হেলিকপ্টার'
          : veh?.kind === 'plane'
            ? 'এয়ারপ্লেন'
            : veh?.kind === 'boat'
              ? 'স্পিডবোট'
              : veh?.kind === 'police_car'
                ? 'পুলিশ কার'
                : veh?.kind === 'ambulance'
                  ? 'অ্যাম্বুলেন্স'
                  : veh?.kind === 'sport'
                    ? 'স্পোর্টস কার'
                    : veh?.kind === 'sedan'
                      ? 'সিটি কার'
                      : '৪x৪ জিপ',
      taskCompleted: this.taskCompleted,
      nearCompanionName,
      storyActive: this.storyActive,
      storyStep: this.storyStep,
      storyTotalSteps: 9,
      storySpeaker: this.storyActive && this.storyPartner ? this.getStoryDialogues(this.storyPartner.name)[this.storyStep]?.speaker : undefined,
      storyLine: this.storyActive && this.storyPartner ? this.getStoryDialogues(this.storyPartner.name)[this.storyStep]?.line : undefined,
      storyTimeLabel: this.storyActive && this.storyPartner ? this.getStoryDialogues(this.storyPartner.name)[this.storyStep]?.timeLabel : undefined,
      storyAutoMode: this.storyActive && this.storyStep >= 2,
      storyProgressPct:
        this.storyActive && this.storyStep >= 2 && this.storyStepDuration > 0
          ? Math.min(100, Math.round((this.storyTimer / this.storyStepDuration) * 100))
          : 0,
      weaponHolstered: this.weaponHolstered,
      injuryPct: Math.round(this.injuryPct),
      frustrationPct: Math.round(this.frustrationPct),
      energyPct: Math.round(this.energyPct),
      pocketCap: this.pocketCap,
      walletLevel: this.walletLevel,
      safeCash: Math.round(this.safeCash),
      bankOpened: this.bankAccount.opened,
      bankName: this.bankAccount.accountName,
      bankAccountNumber: this.bankAccount.accountNumber,
      bankBalance: Math.round(this.bankAccount.balance),
      bankCardLast4: this.bankAccount.cardLast4,
      bankTransactions: this.bankAccount.transactions,
      ownedPhoneTier: this.ownedPhoneTier,
      ownedWeaponTiers: { ...this.ownedWeaponTiers },
      weaponReserveMap: { ...p.reserve },
      storyCooldownSec: Math.max(0, Math.ceil((this.storyCooldownUntil - Date.now()) / 1000)),
      activeModal: this.activeModal,
      phoneOpen: this.phoneOpen,
      ambulanceActive: this.ambulanceActive,
      maternityCutsceneActive: this.maternityActive,
      maternityProgressPct: this.maternityActive ? Math.min(100, Math.round((this.maternityTimer / 15.0) * 100)) : 0,
      maternitySpeaker: this.maternityActive
        ? this.maternityTimer < 4.5
          ? 'জরুরি অ্যাম্বুলেন্স'
          : this.maternityTimer < 9.5
            ? 'ডা. তানভীর ও নার্স'
            : 'নার্স সুমাইয়া'
        : undefined,
      maternityLine: this.maternityActive
        ? this.maternityTimer < 4.5
          ? 'সাইরেন বাজিয়ে গর্ভবতী রোগীকে নিয়ে অ্যাম্বুলেন্স হাসপাতালের জরুরি গেটে পৌঁছেছে।'
          : this.maternityTimer < 9.5
            ? 'রিসেপশন ও ডাক্তার-নার্স মিলে দ্রুত স্ট্রেচারে করে রোগীকে অপারেশন থিয়েটারে নিয়ে যাচ্ছেন।'
            : 'আলহামদুলিল্লাহ! সাদা চাদরে মোড়ানো সুস্থ নবজাতককে নিয়ে ডাক্তার ও নার্স হাসিমুখে বেরিয়ে এলেন।'
        : undefined,
      viceMarkers,
      canPickpocket,
      hospitalBillCost: this.getHospitalBillCost(),
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, this.clock.getDelta());

    if (!this.paused) {
      this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);
      if (!this.firstFrameReported) {
        this.firstFrameReported = true;
        this.reportLoad(100, 'প্রস্তুত! লবিতে প্রবেশ করা হচ্ছে...');
      }
      this.hudThrottle += dt;
      if (this.hudThrottle >= 0.06) {
        this.hudThrottle = 0;
        this.emitHud();
      }
    }

    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  };

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.paused) return;
    this.keys.add(e.code);
    if (this.phase !== 'playing') return;
    if (this.storyActive) {
      if (this.storyStep < 2 && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE')) {
        e.preventDefault();
        this.advanceStory();
      } else if (e.code === 'Escape') {
        this.exitStory();
      }
      return;
    }
    this.audio.unlock();
    if (e.code === 'Digit1') this.selectWeapon('ak47');
    else if (e.code === 'Digit2') this.selectWeapon('mp5');
    else if (e.code === 'Digit3') this.selectWeapon('m24');
    else if (e.code === 'Digit4') this.selectWeapon('m870');
    else if (e.code === 'KeyR') this.triggerReload();
    else if (e.code === 'KeyF') this.triggerVehicleToggle();
    else if (e.code === 'KeyE') this.triggerLoot();
    else if (e.code === 'KeyP') this.triggerPing('enemy');
    else if (e.code === 'KeyH') this.triggerHeal('bandage');
    else if (e.code === 'KeyJ') this.triggerHeal('medkit');
    else if (e.code === 'KeyG') this.toggleHolster();
    else if (e.code === 'KeyM' && this.mapConfig.id === 'vice_city') this.setPhoneOpen(!this.phoneOpen);
    else if (e.code === 'KeyC') this.toggleCrouch();
    else if (e.code === 'Space') this.triggerJump();
    else if (e.code === 'KeyV') this.setPtt(true);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'KeyV') this.setPtt(false);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    const p = this.getPlayer();
    if (!p || !p.alive || this.phase !== 'playing' || this.paused) return;
    const isAds = this.rightMouseDown || this.touch.ads;
    const sens = isAds ? this.settings.adsSensitivity : this.settings.cameraSensitivity;
    const ySign = this.settings.invertY ? -1 : 1;

    if (this.pointerLocked) {
      p.yaw -= e.movementX * 0.0026 * sens;
      p.pitch = THREE.MathUtils.clamp(p.pitch - e.movementY * 0.0021 * sens * ySign, -0.58, 0.55);
    } else if (this.isDraggingLook) {
      const rawDx = e.clientX - this.lastDragX;
      const rawDy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      const dx = this.rotatedViewport ? rawDy : rawDx;
      const dy = this.rotatedViewport ? -rawDx : rawDy;
      p.yaw -= dx * 0.0038 * sens;
      p.pitch = THREE.MathUtils.clamp(p.pitch - dy * 0.003 * sens * ySign, -0.58, 0.55);
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing' || this.paused) return;
    this.audio.unlock();
    if (e.button === 0) {
      this.mouseDown = true;
      this.isDraggingLook = true;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
    } else if (e.button === 2) {
      this.rightMouseDown = true;
    } else if (e.button === 1) {
      e.preventDefault();
      this.triggerPing('enemy');
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseDown = false;
      this.isDraggingLook = false;
    } else if (e.button === 2) {
      this.rightMouseDown = false;
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.phase === 'playing') e.preventDefault();
  };

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private handleWebglContextLost = (e: Event): void => {
    e.preventDefault();
    this.onContextLost();
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    dom.addEventListener('mousedown', this.handleMouseDown);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    dom.addEventListener('webglcontextlost', this.handleWebglContextLost);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    dom.removeEventListener('mousedown', this.handleMouseDown);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    dom.removeEventListener('webglcontextlost', this.handleWebglContextLost);

    this.audio.dispose();
    this.tracerGeo.dispose();
    this.tracerMatPlayer.dispose();
    this.tracerMatEnemy.dispose();
    this.sparkGeo.dispose();
    this.sparkMat.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) this.container.removeChild(dom);
  }
}

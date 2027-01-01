export type GameMode = 'solo' | 'duo' | 'squad';
export type GamePhase = 'lobby' | 'playing' | 'victory' | 'eliminated';
export type WeaponId = 'ak47' | 'mp5' | 'm24' | 'm870';
export type PingType = 'enemy' | 'loot' | 'move' | 'vehicle';
export type ConnectionMode = 'wifi_lan' | 'hotspot' | 'wifi_direct' | 'bluetooth_ble';
export type AppView = 'game' | 'blueprint';
export type MapId = 'delta' | 'desert' | 'alpine' | 'rooppur' | 'hatirjheel' | 'vice_city';
export type VehicleKind = 'jeep' | 'sedan' | 'sport' | 'police_car' | 'ambulance' | 'boat' | 'helicopter' | 'plane';
export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface MapConfig {
  id: MapId;
  name: string;
  subtitle: string;
  sizeLabel: string;
  worldRadius: number;
  playableHalf: number;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  waterHex: number;
  waterY: number;
  grassHex: number;
  uplandHex: number;
  ridgeHex: number;
  sandHex: number;
  roadHex: number;
  foliageBase: [number, number, number];
  riverEnabled: boolean;
  riverAmp: number;
  riverFreq: number;
  riverWidth: number;
}

export interface GameSettings {
  cameraSensitivity: number; // 0.3 .. 2.5
  adsSensitivity: number; // 0.2 .. 2.0
  touchSensitivity: number; // 0.3 .. 2.5
  vehicleSensitivity: number; // 0.5 .. 2.0
  invertY: boolean;
  graphics: GraphicsQuality;
  volume: number; // 0 .. 1
  autoSprint: boolean;
}

export type CharacterId = 'ranger' | 'desert_fox' | 'arctic' | 'striker';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  role: string;
  uniformHex: number;
  armorHex: number;
  visorHex: number;
  packHex: number;
  swatchHex: string;
}

export type HudButtonId =
  | 'joystick'
  | 'sprint'
  | 'fire'
  | 'ads'
  | 'jump'
  | 'crouch'
  | 'reload'
  | 'drive'
  | 'ping'
  | 'heal';

export interface HudButtonConfig {
  id: HudButtonId;
  label: string;
  xPct: number; // 4..96 horizontal %
  yPct: number; // 12..94 vertical %
  scale: number; // 0.7..1.4
  opacity: number; // 0.35..1.0
}

export type CustomHudLayout = Record<HudButtonId, HudButtonConfig>;

export interface WeaponDef {
  id: WeaponId;
  name: string;
  bnCategory: string;
  damage: number;
  headshotMult: number;
  armorPen: number;
  fireRate: number; // shots per second
  recoilPitch: number; // radians per shot
  recoilYaw: number;
  spreadBase: number;
  spreadMove: number;
  bulletSpeed: number;
  bulletDrop: number;
  magSize: number;
  reloadTime: number; // seconds
  pellets: number;
  range: number;
  bleedChance: number;
}

export interface MinimapEntity {
  x: number;
  z: number;
  yaw?: number;
  kind:
    | 'player'
    | 'ally'
    | 'enemy'
    | 'vehicle'
    | 'airdrop'
    | 'ping'
    | 'hospital'
    | 'bank'
    | 'atm'
    | 'mobile_shop'
    | 'gun_shop'
    | 'safehouse'
    | 'hotel'
    | 'ambulance';
  pingType?: PingType;
}

export type ViceModalKind =
  | 'bank_account'
  | 'atm'
  | 'safehouse_safe'
  | 'mobile_shop'
  | 'gun_shop'
  | 'hospital_reception'
  | 'hotel_reception'
  | 'hotel_elevator'
  | null;

export interface HotelSuiteSummary {
  roomNo: string;
  floor: 2 | 3 | 4;
  tier: 'standard' | 'deluxe' | 'vip';
  price: number;
  label: string;
}

export interface ViceMarker {
  id: string;
  label: string;
  kind: 'hospital' | 'bank' | 'atm' | 'mobile_shop' | 'gun_shop' | 'safehouse' | 'hotel';
  x: number;
  z: number;
}

export type CompanionInvitePhase =
  | 'idle'
  | 'negotiating'
  | 'agreed'
  | 'traveling'
  | 'knocking_old'
  | 'calling_relocate'
  | 'knocking'
  | 'inside';

export type CompanionTargetDoor = 'house_front' | 'house_back' | 'hotel_suite';

export interface CompanionChatMsg {
  id: number;
  sender: 'player' | 'her' | 'system';
  text: string;
  ts: number;
}

export interface CompanionInviteSnapshot {
  phase: CompanionInvitePhase;
  companionId: string;
  companionName: string;
  styleLabel: string;
  askingPrice: number;
  minAcceptPrice: number;
  agreedPrice: number | null;
  haggleRounds: number;
  paid: boolean;
  paymentMethod: 'cash' | 'mobile_banking' | null;
  targetKind: CompanionTargetDoor;
  targetSuiteNo: string | null;
  distanceM: number;
  chat: CompanionChatMsg[];
  lastCompanionIds: string[];
}

export type SuiteGatherStage =
  | 'sofa_chat'
  | 'player_shower'
  | 'partner_shower'
  | 'wardrobe_change'
  | 'bed_stand'
  | 'bed_lean';

export interface SuiteGatherSnapshot {
  active: boolean;
  stage: SuiteGatherStage;
  locationLabel: string;
  partnerName: string;
  speaker: string;
  line: string;
  firstShower: 'player' | 'partner' | null;
  playerShowered: boolean;
  partnerShowered: boolean;
  selectedOutfitIdx: number;
  progressPct: number;
  stageDuration: number;
}

export interface ProjectedPing {
  id: number;
  type: PingType;
  label: string;
  distance: number;
  screenX: number;
  screenY: number;
  visible: boolean;
}

export interface KillFeedEntry {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  isHeadshot: boolean;
  isPlayerInvolved: boolean;
}

export interface MatchSummary {
  won: boolean;
  placement: number;
  totalAliveStart: number;
  kills: number;
  headshots: number;
  damageDealt: number;
  damageBlocked: number;
  survivalSeconds: number;
  distanceTraveled: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  mapId: MapId;
  mapName: string;
  worldRadius: number;
  botCount: number;
  hp: number;
  maxHp: number;
  armor: number;
  armorLevel: number;
  helmet: number;
  helmetLevel: number;
  isBleeding: boolean;
  bleedRate: number;
  isHealing: boolean;
  healProgress: number; // 0..1
  healKind: 'bandage' | 'medkit' | null;
  bandages: number;
  medkits: number;
  weaponId: WeaponId;
  weaponName: string;
  ammoInMag: number;
  magSize: number;
  reserveAmmo: number;
  isReloading: boolean;
  reloadProgress: number;
  isAds: boolean;
  isCrouching: boolean;
  isSprinting: boolean;
  isGrounded: boolean;
  inVehicle: boolean;
  vehicleSpeedKmh: number;
  vehicleFuel: number;
  vehicleHp: number;
  nearVehicle: boolean;
  nearLootLabel: string | null;
  nearInteractLabel?: string | null;
  inWater: boolean;
  insideBuilding: boolean;
  aliveCount: number;
  squadAliveCount: number;
  kills: number;
  zonePhase: number;
  zoneTimer: number;
  zoneShrinking: boolean;
  distanceToSafeZone: number;
  inStorm: boolean;
  stormDps: number;
  airdropTimer: number;
  airdropActive: boolean;
  headingDeg: number;
  pttActive: boolean;
  muted: boolean;
  spreadVisual: number;
  hitFlash: number; // 0..1
  killFlash: number; // 0..1
  headshotHit: boolean;
  damageVignette: number; // 0..1
  pointerLocked: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  zoneCenterX: number;
  zoneCenterZ: number;
  zoneRadius: number;
  nextZoneCenterX: number;
  nextZoneCenterZ: number;
  nextZoneRadius: number;
  minimapEntities: MinimapEntity[];
  projectedPings: ProjectedPing[];
  killFeed: KillFeedEntry[];
  summary: MatchSummary | null;
  statusNote: string | null;
  isMultiplayer?: boolean;
  localTeam?: 0 | 1;
  teamBlueScore?: number;
  teamRedScore?: number;
  targetKills?: number;
  respawnTimer?: number;
  isViceCity?: boolean;
  carriedCash?: number;
  depositedCash?: number;
  targetCash?: number;
  wantedStars?: number;
  wantedCooldownPct?: number;
  oxygenPct?: number;
  vehicleKind?: VehicleKind;
  vehicleLabel?: string;
  taskCompleted?: boolean;
  nearCompanionName?: string | null;
  storyActive?: boolean;
  storyStep?: number;
  storyTotalSteps?: number;
  storySpeaker?: string;
  storyLine?: string;
  storyTimeLabel?: string;
  storyAutoMode?: boolean;
  storyProgressPct?: number;
  weaponHolstered?: boolean;
  injuryPct?: number;
  frustrationPct?: number;
  energyPct?: number;
  pocketCap?: number;
  walletLevel?: number;
  safeCash?: number;
  bankOpened?: boolean;
  bankName?: string;
  bankAccountNumber?: string;
  bankBalance?: number;
  bankCardLast4?: string;
  bankTransactions?: Array<{
    id: number;
    label: string;
    amount: number;
    ts: number;
    source: string;
  }>;
  ownedPhoneTier?: number;
  ownedWeaponTiers?: Partial<Record<WeaponId, 1 | 2 | 3>>;
  weaponReserveMap?: Partial<Record<WeaponId, number>>;
  storyCooldownSec?: number;
  activeModal?: ViceModalKind;
  phoneOpen?: boolean;
  ambulanceActive?: boolean;
  maternityCutsceneActive?: boolean;
  maternityProgressPct?: number;
  maternitySpeaker?: string;
  maternityLine?: string;
  viceMarkers?: ViceMarker[];
  canPickpocket?: boolean;
  hospitalBillCost?: number;
  immunityPct?: number;
  homeActivity?: 'sleeping' | 'cooking' | 'walking_to_dine' | 'eating' | 'showering' | null;
  homeActivityLabel?: string;
  homeActivityProgressPct?: number;
  bookedHotelRoom?: string | null;
  hotelSuites?: HotelSuiteSummary[];
  currentHotelFloor?: number | null;
  pickpocketChaseSec?: number;
  pickpocketChaserName?: string | null;
  pickpocketDoorBlocked?: boolean;
  companionInvite?: CompanionInviteSnapshot;
  suiteGather?: SuiteGatherSnapshot;
}

export type RoomStatus = 'lobby' | 'playing' | 'ended';
export type TeamId = 0 | 1; // 0 = টিম নীল (Blue), 1 = টিম লাল (Red)

export interface MultiplayerMember {
  id: string;
  name: string;
  team: TeamId;
  characterId: CharacterId;
  ready: boolean;
  isHost: boolean;
  kills: number;
  deaths: number;
  hp: number;
  alive: boolean;
}

export interface RoomChatMsg {
  id: number;
  sender: string;
  team: TeamId;
  text: string;
  ts: number;
}

export interface RoomSummary {
  code: string;
  hostName: string;
  mapId: MapId;
  playerCount: number;
  maxPlayers: number;
  hasPassword: boolean;
  status: RoomStatus;
  includeBots: boolean;
  targetKills: number;
}

export interface RoomState {
  code: string;
  hostId: string;
  mapId: MapId;
  includeBots: boolean;
  targetKills: number;
  maxPlayers: number;
  hasPassword: boolean;
  status: RoomStatus;
  members: MultiplayerMember[];
  teamBlueScore: number;
  teamRedScore: number;
  winnerTeam: TeamId | null;
  chat: RoomChatMsg[];
}

export interface RemotePlayerUpdate {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  crouching: boolean;
  weaponId: WeaponId;
  inVehicle: boolean;
  hp: number;
  alive: boolean;
  team: TeamId;
  name: string;
  characterId: CharacterId;
}

export interface TouchInput {
  moveX: number;
  moveZ: number;
  lookDx: number;
  lookDy: number;
  firing: boolean;
  ads: boolean;
  sprint: boolean;
  crouch: boolean;
  jumpQueued: boolean;
}

export interface ConnectionSpec {
  id: ConnectionMode;
  title: string;
  shortTitle: string;
  subnet: string;
  recommendedMaxPlayers: number;
  tickRateHz: number;
  expectedPingMs: string;
  bandwidthPerClientKbps: number;
  voiceSupport: string;
  batteryImpact: string;
  roleInHybrid: string;
  setupSteps: string[];
  limitations: string[];
  transportProtocol: string;
}

export interface CodeBlueprint {
  id: string;
  title: string;
  engine: string;
  language: string;
  summary: string;
  code: string;
}

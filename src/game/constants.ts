import {
  CharacterDef,
  CharacterId,
  CodeBlueprint,
  ConnectionSpec,
  CustomHudLayout,
  GameSettings,
  MapConfig,
  MapId,
  WeaponDef,
  WeaponId,
} from './types';

export const GAME_TITLE = 'Anomah War';
export const GAME_CREATOR = 'Mahi Muhtasim';

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  ranger: {
    id: 'ranger',
    name: 'রেঞ্জার',
    role: 'জঙ্গল অপারেটর',
    uniformHex: 0x3b4d3e,
    armorHex: 0x262c29,
    visorHex: 0xd98a2b,
    packHex: 0x5c5340,
    swatchHex: '#3b4d3e',
  },
  desert_fox: {
    id: 'desert_fox',
    name: 'ডেজার্ট ফক্স',
    role: 'মরু স্কাউট',
    uniformHex: 0xa68963,
    armorHex: 0x3d3328,
    visorHex: 0xe3b859,
    packHex: 0x6e5940,
    swatchHex: '#a68963',
  },
  arctic: {
    id: 'arctic',
    name: 'আর্কটিক শ্যাডো',
    role: 'স্নো স্নাইপার',
    uniformHex: 0x9aa9b5,
    armorHex: 0x2f3b44,
    visorHex: 0x4ba3d9,
    packHex: 0x5c6973,
    swatchHex: '#9aa9b5',
  },
  striker: {
    id: 'striker',
    name: 'নাইট স্ট্রাইকার',
    role: 'অ্যাসল্ট কমান্ডো',
    uniformHex: 0x25282c,
    armorHex: 0x17191c,
    visorHex: 0xdc4c3e,
    packHex: 0x3a3232,
    swatchHex: '#25282c',
  },
};

export const CHARACTER_ORDER: CharacterId[] = ['ranger', 'desert_fox', 'arctic', 'striker'];

export const DEFAULT_HUD_LAYOUT: CustomHudLayout = {
  joystick: { id: 'joystick', label: 'মুভ', xPct: 12, yPct: 72, scale: 0.96, opacity: 0.9 },
  sprint: { id: 'sprint', label: 'দৌড়', xPct: 12, yPct: 45, scale: 0.88, opacity: 0.88 },
  fire: { id: 'fire', label: 'ফায়ার', xPct: 89, yPct: 70, scale: 1.04, opacity: 0.94 },
  ads: { id: 'ads', label: 'এইম', xPct: 89, yPct: 45, scale: 0.9, opacity: 0.9 },
  jump: { id: 'jump', label: 'লাফ', xPct: 77, yPct: 58, scale: 0.88, opacity: 0.9 },
  crouch: { id: 'crouch', label: 'বসুন', xPct: 77, yPct: 77, scale: 0.86, opacity: 0.88 },
  reload: { id: 'reload', label: 'রিলোড', xPct: 78, yPct: 43, scale: 0.84, opacity: 0.88 },
  drive: { id: 'drive', label: 'গাড়ি', xPct: 67, yPct: 67, scale: 0.84, opacity: 0.88 },
  ping: { id: 'ping', label: 'পিং', xPct: 68, yPct: 41, scale: 0.8, opacity: 0.84 },
  heal: { id: 'heal', label: 'হিল', xPct: 24, yPct: 58, scale: 0.84, opacity: 0.88 },
};

export const WORLD_RADIUS = 230;
export const PLAYABLE_HALF = 205;

export const MAPS: Record<MapId, MapConfig> = {
  delta: {
    id: 'delta',
    name: 'পদ্মা ভ্যালি',
    subtitle: 'নদী, স্টিল-ট্রাস ব্রিজ, টিনের বাড়ি ও বাজার',
    sizeLabel: '৬৮০m × ৬৮০m',
    worldRadius: 230,
    playableHalf: 205,
    skyHex: 0xa8c8d4,
    fogHex: 0xbfd4d6,
    fogDensity: 0.0024,
    sunHex: 0xffe6bd,
    sunIntensity: 2.15,
    hemiSkyHex: 0xc2e2f0,
    hemiGroundHex: 0x5c5339,
    waterHex: 0x1e6078,
    waterY: -1.4,
    grassHex: 0x4b6e35,
    uplandHex: 0x5d7c3f,
    ridgeHex: 0x6f7565,
    sandHex: 0xc8b382,
    roadHex: 0x5e5a50,
    foliageBase: [0.18, 0.38, 0.14],
    riverEnabled: true,
    riverAmp: 22,
    riverFreq: 0.016,
    riverWidth: 16.5,
  },
  alpine: {
    id: 'alpine',
    name: 'মেট্রো সিটি',
    subtitle: 'বহুতল ভবন, ফ্লাইওভার, পার্ক ও ক্যানাল ব্রিজ',
    sizeLabel: '৬৮০m × ৬৮০m',
    worldRadius: 235,
    playableHalf: 210,
    skyHex: 0x9fb8cc,
    fogHex: 0xb7c7d2,
    fogDensity: 0.0022,
    sunHex: 0xf6ebd8,
    sunIntensity: 2.0,
    hemiSkyHex: 0xd0e2f0,
    hemiGroundHex: 0x52575c,
    waterHex: 0x255a70,
    waterY: -1.5,
    grassHex: 0x536947,
    uplandHex: 0x66727a,
    ridgeHex: 0x7b838a,
    sandHex: 0x94989c,
    roadHex: 0x3b3f42,
    foliageBase: [0.22, 0.39, 0.19],
    riverEnabled: true,
    riverAmp: 10,
    riverFreq: 0.014,
    riverWidth: 15.0,
  },
  desert: {
    id: 'desert',
    name: 'মিরাজ ক্যানিয়ন',
    subtitle: 'কাল্পনিক ডোম বেস, ক্রিস্টাল স্পায়ার ও আর্চ ব্রিজ',
    sizeLabel: '৭২০m × ৭২০m',
    worldRadius: 250,
    playableHalf: 224,
    skyHex: 0xd99b6d,
    fogHex: 0xd4a182,
    fogDensity: 0.0021,
    sunHex: 0xffd09c,
    sunIntensity: 2.25,
    hemiSkyHex: 0xf0be9c,
    hemiGroundHex: 0x6e4738,
    waterHex: 0x1d8a9c,
    waterY: -1.6,
    grassHex: 0xb57b52,
    uplandHex: 0xa16242,
    ridgeHex: 0x7c4636,
    sandHex: 0xd6a674,
    roadHex: 0x5c4b47,
    foliageBase: [0.28, 0.44, 0.34],
    riverEnabled: true,
    riverAmp: 24,
    riverFreq: 0.015,
    riverWidth: 15.5,
  },
  rooppur: {
    id: 'rooppur',
    name: 'রূপপুর এনপিপি',
    subtitle: 'রিয়্যাক্টর ডোম, কুলিং টাওয়ার, হার্ডিঞ্জ ও লালন শাহ সেতু',
    sizeLabel: '৭৮০m × ৭৮০m',
    worldRadius: 270,
    playableHalf: 242,
    skyHex: 0x99bdd4,
    fogHex: 0xbdd1db,
    fogDensity: 0.0019,
    sunHex: 0xffe9c7,
    sunIntensity: 2.2,
    hemiSkyHex: 0xcbe3f0,
    hemiGroundHex: 0x565c53,
    waterHex: 0x20687d,
    waterY: -1.6,
    grassHex: 0x4f6e40,
    uplandHex: 0x67726a,
    ridgeHex: 0x7c827e,
    sandHex: 0xc8b892,
    roadHex: 0x3b3f42,
    foliageBase: [0.2, 0.39, 0.16],
    riverEnabled: true,
    riverAmp: 12,
    riverFreq: 0.013,
    riverWidth: 18.0,
  },
  hatirjheel: {
    id: 'hatirjheel',
    name: 'হাতিরঝিল (ঢাকা)',
    subtitle: 'আইকনিক আর্চ ব্রিজ, অ্যাম্ফিথিয়েটার, ওয়াটার ট্যাক্সি ও ছাদসহ বাড়ি',
    sizeLabel: '৭৮০m × ৭৮০m',
    worldRadius: 270,
    playableHalf: 242,
    skyHex: 0x8fb8d6,
    fogHex: 0xbcd3df,
    fogDensity: 0.0018,
    sunHex: 0xffebd0,
    sunIntensity: 2.25,
    hemiSkyHex: 0xc8e4f5,
    hemiGroundHex: 0x4b5548,
    waterHex: 0x19697a,
    waterY: -1.65,
    grassHex: 0x416e3a,
    uplandHex: 0x5c6f58,
    ridgeHex: 0x72787d,
    sandHex: 0xaba28d,
    roadHex: 0x33373b,
    foliageBase: [0.16, 0.42, 0.14],
    riverEnabled: true,
    riverAmp: 19,
    riverFreq: 0.014,
    riverWidth: 23.0,
  },
  vice_city: {
    id: 'vice_city',
    name: 'ভাইস সিটি (স্টোরি)',
    subtitle: 'বড় শহর, ব্যাংক ডাকাতি, পুলিশ চেজ, এয়ারপোর্ট, নৌকা ও গল্প',
    sizeLabel: '৯৮০m × ৯৮০m',
    worldRadius: 340,
    playableHalf: 300,
    skyHex: 0x7cb8dc,
    fogHex: 0xb7d4e6,
    fogDensity: 0.0014,
    sunHex: 0xffe4b8,
    sunIntensity: 2.3,
    hemiSkyHex: 0xd0e9fa,
    hemiGroundHex: 0x52574f,
    waterHex: 0x157d94,
    waterY: -1.65,
    grassHex: 0x4b7d42,
    uplandHex: 0x67756a,
    ridgeHex: 0x7c8287,
    sandHex: 0xe2cc98,
    roadHex: 0x33373b,
    foliageBase: [0.16, 0.45, 0.16],
    riverEnabled: true,
    riverAmp: 6.5,
    riverFreq: 0.01,
    riverWidth: 17.5,
  },
};

export const MAP_ORDER: MapId[] = ['vice_city', 'hatirjheel', 'rooppur', 'delta', 'alpine', 'desert'];

export const DEFAULT_SETTINGS: GameSettings = {
  cameraSensitivity: 1.0,
  adsSensitivity: 0.72,
  touchSensitivity: 1.0,
  vehicleSensitivity: 1.0,
  invertY: false,
  graphics: 'high',
  volume: 0.85,
  autoSprint: false,
};

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  ak47: {
    id: 'ak47',
    name: 'AK-74M',
    bnCategory: 'অ্যাসল্ট রাইফেল',
    damage: 27,
    headshotMult: 2.1,
    armorPen: 0.42,
    fireRate: 7.2,
    recoilPitch: 0.024,
    recoilYaw: 0.011,
    spreadBase: 0.008,
    spreadMove: 0.032,
    bulletSpeed: 210,
    bulletDrop: 9.8,
    magSize: 30,
    reloadTime: 2.1,
    pellets: 1,
    range: 195,
    bleedChance: 0.34,
  },
  mp5: {
    id: 'mp5',
    name: 'MP5-K',
    bnCategory: 'এসএমজি',
    damage: 19,
    headshotMult: 1.85,
    armorPen: 0.25,
    fireRate: 10.5,
    recoilPitch: 0.014,
    recoilYaw: 0.009,
    spreadBase: 0.016,
    spreadMove: 0.025,
    bulletSpeed: 165,
    bulletDrop: 12.2,
    magSize: 32,
    reloadTime: 1.65,
    pellets: 1,
    range: 110,
    bleedChance: 0.22,
  },
  m24: {
    id: 'm24',
    name: 'M24-TAC',
    bnCategory: 'মার্কসম্যান রাইফেল',
    damage: 72,
    headshotMult: 2.45,
    armorPen: 0.68,
    fireRate: 0.95,
    recoilPitch: 0.068,
    recoilYaw: 0.018,
    spreadBase: 0.002,
    spreadMove: 0.04,
    bulletSpeed: 280,
    bulletDrop: 6.4,
    magSize: 6,
    reloadTime: 2.55,
    pellets: 1,
    range: 255,
    bleedChance: 0.72,
  },
  m870: {
    id: 'm870',
    name: 'M870-CQB',
    bnCategory: 'শটগান',
    damage: 16,
    headshotMult: 1.65,
    armorPen: 0.18,
    fireRate: 1.25,
    recoilPitch: 0.056,
    recoilYaw: 0.022,
    spreadBase: 0.075,
    spreadMove: 0.09,
    bulletSpeed: 130,
    bulletDrop: 14,
    magSize: 6,
    reloadTime: 2.2,
    pellets: 6,
    range: 52,
    bleedChance: 0.45,
  },
};

export const WEAPON_ORDER: WeaponId[] = ['ak47', 'mp5', 'm24', 'm870'];

export const CONNECTION_SPECS: ConnectionSpec[] = [
  {
    id: 'hotspot',
    title: 'মোবাইল হটস্পট (Local AP)',
    shortTitle: 'হটস্পট',
    subnet: '192.168.43.1 (Android) / 172.20.10.1 (iOS)',
    recommendedMaxPlayers: 24,
    tickRateHz: 25,
    expectedPingMs: '4–14 ms',
    bandwidthPerClientKbps: 13,
    voiceSupport: 'পূর্ণ সমর্থন (Opus 12–16 kbps PTT)',
    batteryImpact: 'মাঝারি–বেশি (হোস্ট ফোনে রেডিও চালু থাকে)',
    roleInHybrid: 'প্রাইমারি অফলাইন ম্যাচ মোড — রাউটার বা ইন্টারনেট ছাড়াই সবচেয়ে স্থিতিশীল।',
    transportProtocol: 'ENet / LiteNetLib (UDP Port 7777)',
    setupSteps: [
      'হোস্ট ফোনে ইন্টারনেট ডেটা বন্ধ রেখেই মোবাইল হটস্পট চালু করুন।',
      'হোস্ট অ্যাপের লবি থেকে একটি ৪ সংখ্যার রুম PIN ও QR টোকেন তৈরি হবে।',
      'বন্ধুরা হটস্পটে যুক্ত হয়ে QR স্ক্যান অথবা UDP অটো-ডিসকভারিতে জয়েন করবে।',
      'ম্যাচ শুরুর আগে লবিতে সবার পিং ও স্কোয়াড টিম যাচাই করুন।',
    ],
    limitations: [
      'কিছু পুরনো অ্যান্ড্রয়েড ফোনে একসাথে ১০–১২টির বেশি হটস্পট ক্লায়েন্ট সংযোগের হার্ডওয়্যার সীমা থাকে।',
      'ব্যাটারি অপটিমাইজেশন হোস্ট সার্ভারের ব্যাকগ্রাউন্ড সকেট বন্ধ করতে পারে—ফোরগ্রাউন্ড সার্ভিস জরুরি।',
    ],
  },
  {
    id: 'wifi_lan',
    title: 'একই ওয়াইফাই রাউটার (LAN)',
    shortTitle: 'ওয়াইফাই LAN',
    subnet: '192.168.0.0/24 বা 192.168.1.0/24',
    recommendedMaxPlayers: 32,
    tickRateHz: 30,
    expectedPingMs: '2–9 ms',
    bandwidthPerClientKbps: 15,
    voiceSupport: 'পূর্ণ সমর্থন (মাল্টি-স্কোয়াড PTT)',
    batteryImpact: 'কম (সবচেয়ে দক্ষ ও ঠান্ডা চলে)',
    roleInHybrid: 'বড় টুর্নামেন্ট/হোস্টেল/বাড়ির ম্যাচের জন্য সেরা — সর্বোচ্চ ৩২ প্লেয়ার ও ৬০ FPS সিঙ্ক।',
    transportProtocol: 'UDP Multicast (239.255.77.77:7778) + ENet UDP',
    setupSteps: [
      'সবগুলো মোবাইল ফোন একই ওয়াইফাই রাউটারে (ইন্টারনেট ছাড়াই চলে) যুক্ত করুন।',
      'হোস্ট গেমে "Create Match" চাপলে mDNS ও UDP ব্রডকাস্ট শুরু হবে।',
      'বাকি ফোনগুলোতে "Nearby Matches" তালিকায় রুমটি স্বয়ংক্রিয়ভাবে দেখা যাবে।',
      'এক ক্লিকে জয়েন করে ভয়েস PTT ও স্কোয়াড সিলেক্ট করুন।',
    ],
    limitations: [
      'পাবলিক বা কলেজ ওয়াইফাইয়ে AP Isolation চালু থাকলে ডিভাইসগুলো পরস্পরকে দেখতে পাবে না।',
      '2.4 GHz ভিড়যুক্ত ব্যান্ডে ল্যাটেন্সি বাড়তে পারে—5 GHz রাউটার সবচেয়ে ভালো।',
    ],
  },
  {
    id: 'wifi_direct',
    title: 'ওয়াইফাই ডিরেক্ট (Android P2P)',
    shortTitle: 'WiFi Direct',
    subnet: '192.168.49.1 (Group Owner)',
    recommendedMaxPlayers: 12,
    tickRateHz: 20,
    expectedPingMs: '6–18 ms',
    bandwidthPerClientKbps: 11,
    voiceSupport: 'স্কোয়াড PTT সমর্থিত (৮–১২ প্লেয়ার)',
    batteryImpact: 'মাঝারি–বেশি (নেটিভ P2P স্ক্যান)',
    roleInHybrid: 'হটস্পট পাসওয়ার্ড বা রাউটার ছাড়াই সরাসরি ফোন-টু-ফোন সংযোগ (অ্যান্ড্রয়েড নেটিভ প্লাগইন)।',
    transportProtocol: 'Android WifiP2pManager + UDP Socket (Port 7777)',
    setupSteps: [
      'হোস্ট ফোনে লোকেশন ও Nearby Wi-Fi Devices পারমিশন দিন।',
      'অ্যাপের নেটিভ প্লাগইন Group Owner হিসেবে 192.168.49.1 ইন্টারফেস চালু করবে।',
      'ক্লায়েন্টরা Peer Discovery তালিকা থেকে হোস্ট ডিভাইসে ট্যাপ করে অনুমোদন দেবে।',
      'সংযোগ প্রতিষ্ঠা হলেই গেমের UDP নেটকোড স্বয়ংক্রিয়ভাবে চালু হবে।',
    ],
    limitations: [
      'iOS এবং Android-এর মধ্যে সরাসরি WiFi Direct ইন্টারঅপারেবিলিটি নেই (ক্রস-প্ল্যাটফর্মে Hotspot ব্যবহার করুন)।',
      'Android 13+ সংস্করণে NEARBY_WIFI_DEVICES রানটাইম পারমিশন বাধ্যতামূলক।',
    ],
  },
  {
    id: 'bluetooth_ble',
    title: 'ব্লুটুথ (BLE হ্যান্ডশেক ও ফলব্যাক)',
    shortTitle: 'ব্লুটুথ',
    subnet: 'GATT / RFCOMM চ্যানেল (IP-হীন)',
    recommendedMaxPlayers: 4,
    tickRateHz: 10,
    expectedPingMs: '28–75 ms',
    bandwidthPerClientKbps: 4,
    voiceSupport: 'সমর্থিত নয় (ব্যান্ডউইথ সীমিত)',
    batteryImpact: 'খুব কম (BLE বিজ্ঞাপন মোড)',
    roleInHybrid: 'অটো-ডিসকভারি, QR ছাড়াই হটস্পট/পিন হ্যান্ডশেক ও ২–৪ জনের মিনি-ফাইট ফলব্যাক।',
    transportProtocol: 'BLE Advertising (GATT UUID) + RFCOMM Fallback',
    setupSteps: [
      'হোস্ট BLE অ্যাক্টিভ করলে একটি ক্ষুদ্র UUID সার্ভিস প্যাকেটে রুম PIN ও IP প্রকাশ করে।',
      'কাছাকাছি থাকা বন্ধুদের ফোন স্ক্যান করে সাথে সাথে লবির নাম ও প্লেয়ার সংখ্যা দেখায়।',
      'হ্যান্ডশেক শেষে অ্যাপ স্বয়ংক্রিয়ভাবে Hotspot/WiFi Direct-এ আপগ্রেড করে নেয়।',
      'ওয়াইফাই রেডিও সম্পূর্ণ বন্ধ থাকলে কেবল ২–৪ জনের হালকা স্কোয়াড মোড চলে।',
    ],
    limitations: [
      '১–২ Mbps বাস্তব থ্রুপুট ও বেশি জিটারের কারণে বড় ২০–৩২ জনের থ্রিডি ম্যাচ বা ভয়েস চ্যাট চালানো সম্ভব নয়।',
      'রেঞ্জ সাধারণত ১০–২০ মিটার (দেয়াল থাকলে আরও কম)।',
    ],
  },
];

export const CODE_BLUEPRINTS: CodeBlueprint[] = [
  {
    id: 'godot_enet',
    title: 'Godot 4 — ENet অফলাইন হোস্ট ও ক্লায়েন্ট (GDScript)',
    engine: 'Godot 4.x',
    language: 'GDScript',
    summary: 'রাউটার বা হটস্পটে জিরো-ইন্টারনেট UDP সার্ভার চালু ও অটো-ডিসকভারির কোর স্ট্রাকচার।',
    code: `extends Node
const GAME_PORT := 7777
const DISCOVERY_PORT := 7778
var peer := ENetMultiplayerPeer.new()
var udp_broadcast := PacketPeerUDP.new()

func host_offline_match(max_players: int = 24) -> Error:
\tvar err := peer.create_server(GAME_PORT, max_players)
\tif err != OK:
\t\treturn err
\t# কম ব্যাটারি ও ফাস্ট ট্রাফিকের জন্য কম্প্রেশন চালু
\tpeer.host.compress(ENetConnection.COMPRESS_RANGE_CODER)
\tmultiplayer.multiplayer_peer = peer
\tudp_broadcast.set_broadcast_enabled(true)
\treturn OK

func join_host(host_ip: String) -> Error:
\tvar err := peer.create_client(host_ip, GAME_PORT)
\tif err != OK:
\t\treturn err
\tpeer.host.compress(ENetConnection.COMPRESS_RANGE_CODER)
\tmultiplayer.multiplayer_peer = peer
\treturn OK

# হোস্ট-অথরিটেটিভ ইনপুট গ্রহণ (২০–৩০ Hz)
@rpc("any_peer", "unreliable_ordered")
func submit_input(seq: int, move: Vector2, yaw: float, buttons: int) -> void:
\tif not multiplayer.is_server():
\t\treturn
\tvar sender_id := multiplayer.get_remote_sender_id()
\tGameSim.queue_player_input(sender_id, seq, move, yaw, buttons)`,
  },
  {
    id: 'unity_litenet',
    title: 'Unity 6 — LiteNetLib ডেল্টা স্ন্যাপশট (C#)',
    engine: 'Unity 6 URP',
    language: 'C#',
    summary: 'হালকা বাইনারি UDP প্যাকেট ও আনরিলায়েবল পজিশন সিঙ্কের প্রোডাকশন প্যাটার্ন।',
    code: `using LiteNetLib;
using LiteNetLib.Utils;
using UnityEngine;

public class OfflineHostNetwork : MonoBehaviour, INetEventListener {
    private NetManager _net;
    private readonly NetDataWriter _writer = new();

    public void StartHost(int port = 7777) {
        _net = new NetManager(this) {
            UpdateTime = 15,
            UnconnectedMessagesEnabled = true, // LAN Discovery
            BroadcastReceiveEnabled = true
        };
        _net.Start(port);
    }

    public void SendSnapshot(int entityId, Vector3 pos, float yaw, byte hp, byte flags) {
        _writer.Reset();
        _writer.Put((byte)0x02); // PacketType.SnapshotDelta
        _writer.Put((ushort)entityId);
        // Quantized short (2 bytes per axis instead of 4 bytes float)
        _writer.Put((short)(pos.x * 16f));
        _writer.Put((short)(pos.y * 16f));
        _writer.Put((short)(pos.z * 16f));
        _writer.Put((short)(yaw * 100f));
        _writer.Put(hp);
        _writer.Put(flags); // bit0=bleeding, bit1=ads, bit2=inVehicle
        _net.SendToAll(_writer, DeliveryMethod.Sequenced);
    }

    public void OnNetworkReceiveUnconnected(System.Net.IPEndPoint ep, NetPacketReader r, UnconnectedMessageType t) {
        if (t == UnconnectedMessageType.Broadcast && r.GetString() == "DEADZONE_PING") {
            _writer.Reset();
            _writer.Put("DEADZONE_ROOM|4821|24");
            _net.SendUnconnectedMessage(_writer, ep);
        }
    }
    public void OnPeerConnected(NetPeer peer) {}
    public void OnPeerDisconnected(NetPeer peer, DisconnectInfo info) {}
    public void OnNetworkError(System.Net.IPEndPoint ep, System.Net.Sockets.SocketError err) {}
    public void OnNetworkReceive(NetPeer peer, NetPacketReader r, byte ch, DeliveryMethod m) {}
    public void OnNetworkLatencyUpdate(NetPeer peer, int latency) {}
}`,
  },
  {
    id: 'android_wifidirect',
    title: 'Android নেটিভ WiFi Direct প্লাগইন (Kotlin)',
    engine: 'Android Bridge',
    language: 'Kotlin',
    summary: 'রাউটার ছাড়াই Group Owner তৈরি করে 192.168.49.1 সাবনেটে সরাসরি গেম নেটওয়ার্ক চালু।',
    code: `class DeadzoneP2pBridge(private val ctx: Context) {
    private val manager = ctx.getSystemService(Context.WIFI_P2P_SERVICE) as WifiP2pManager
    private var channel: WifiP2pManager.Channel? = null

    fun createGroupOwner(onReady: (hostIp: String) -> Unit) {
        channel = manager.initialize(ctx, ctx.mainLooper, null)
        manager.createGroup(channel, object : WifiP2pManager.ActionListener {
            override fun onSuccess() {
                manager.requestConnectionInfo(channel) { info ->
                    val ip = info.groupOwnerAddress?.hostAddress ?: "192.168.49.1"
                    onReady(ip) // Unity/Godot ENet-এ এই IP পাঠান
                }
            }
            override fun onFailure(reason: Int) {
                // Hotspot মোডে অটো-ফলব্যাক ট্রিগার করুন
            }
        })
    }
}`,
  },
  {
    id: 'android_ble',
    title: 'BLE অটো-ডিসকভারি ও হটস্পট হ্যান্ডশেক (Kotlin)',
    engine: 'Android BLE',
    language: 'Kotlin',
    summary: 'QR কোড স্ক্যান না করেই কাছাকাছি বন্ধুদের রুম PIN ও সংযোগ তথ্য বিনিময়।',
    code: `val DEADZONE_SERVICE_UUID = ParcelUuid.fromString("0000DEAD-0000-1000-8000-00805F9B34FB")

fun advertiseLobbyPin(advertiser: BluetoothLeAdvertiser, roomPin: String, modeByte: Byte) {
    val payload = byteArrayOf(modeByte) + roomPin.toByteArray(Charsets.UTF_8)
    val data = AdvertiseData.Builder()
        .addServiceUuid(DEADZONE_SERVICE_UUID)
        .addServiceData(DEADZONE_SERVICE_UUID, payload)
        .setIncludeDeviceName(false)
        .build()
    val settings = AdvertiseSettings.Builder()
        .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
        .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
        .setConnectable(true)
        .build()
    advertiser.startAdvertising(settings, data, callback)
}`,
  },
];

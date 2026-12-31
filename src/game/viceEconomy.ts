import { WeaponId } from './types';

export const VICE_SAVE_KEY = 'anomah_war_vice_save_v1';
export const STORY_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes
export const DEFAULT_POCKET_CAP = 1000;
export const VICE_TARGET_CASH = 100_000;
export const HOSPITAL_HEAL_BASE_COST = 450;
export const HOSPITAL_RESPAWN_BILL = 600;
export const AMBULANCE_CALL_FEE = 150;

export interface PhoneDef {
  tier: number;
  id: string;
  brand: string;
  name: string;
  price: number;
  features: string;
  color: string;
}

export const PHONE_CATALOG: PhoneDef[] = [
  {
    tier: 1,
    id: 'basic_phone',
    brand: 'বাটন টেক',
    name: 'নকিয়া-স্টাইল বেসিক',
    price: 1200,
    features: 'জরুরি কল (অ্যাম্বুলেন্স, পুলিশ, ব্যাংক) + ব্যালেন্স দেখা',
    color: '#64748b',
  },
  {
    tier: 2,
    id: 'smart_phone',
    brand: 'গ্যালাক্সি লাইট',
    name: 'স্মার্টফোন V2',
    price: 4500,
    features: 'মোবাইল ব্যাংকিং + লেনদেন ইতিহাস + জিপিএস ম্যাপ',
    color: '#0ea5e9',
  },
  {
    tier: 3,
    id: 'pro_phone',
    brand: 'অ্যাক্সিস প্রো',
    name: 'ফ্ল্যাগশিপ Pro Max',
    price: 11500,
    features: 'ওয়ালেট আপগ্রেড + দ্রুত অ্যাম্বুলেন্স + ফুল ব্যাংক কন্ট্রোল',
    color: '#8b5cf6',
  },
  {
    tier: 4,
    id: 'exec_phone',
    brand: 'রয়্যাল ক্রাউন',
    name: 'এক্সিকিউটিভ গোল্ড',
    price: 24000,
    features: 'ভিআইপি ব্যাকআপ + ডিসকাউন্ট মেডিকেল + প্রিমিয়াম স্ট্যাটাস',
    color: '#f59e0b',
  },
];

export interface WalletUpgradeDef {
  level: number;
  cap: number;
  price: number;
  label: string;
}

export const WALLET_UPGRADES: WalletUpgradeDef[] = [
  { level: 1, cap: 1000, price: 0, label: 'সাধারণ পকেট (৳১,০০০)' },
  { level: 2, cap: 2500, price: 2200, label: 'লেদার ওয়ালেট (৳২,৫০০)' },
  { level: 3, cap: 5000, price: 5800, label: 'ট্যাকটিক্যাল পাউচ (৳৫,০০০)' },
  { level: 4, cap: 12000, price: 13500, label: 'ব্রিফকেস স্লট (৳১২,০০০)' },
];

export type GunBrandTier = 1 | 2 | 3;

export interface GunCatalogItem {
  weaponId: WeaponId;
  tier: GunBrandTier;
  brand: string;
  name: string;
  qualityLabel: string;
  price: number;
  damageMult: number;
  recoilMult: number;
  ammoBundlePrice: number;
  ammoBundleQty: number;
}

export const GUN_CATALOG: GunCatalogItem[] = [
  // MP5 SMG
  { weaponId: 'mp5', tier: 1, brand: 'লোকাল আর্মস', name: 'MP5-K স্ট্যান্ডার্ড', qualityLabel: 'স্ট্যান্ডার্ড', price: 2800, damageMult: 1.0, recoilMult: 1.0, ammoBundlePrice: 320, ammoBundleQty: 60 },
  { weaponId: 'mp5', tier: 2, brand: 'হেকলার প্রো', name: 'MP5-SD প্রো', qualityLabel: 'প্রো', price: 6400, damageMult: 1.15, recoilMult: 0.85, ammoBundlePrice: 380, ammoBundleQty: 75 },
  { weaponId: 'mp5', tier: 3, brand: 'টাইটান ট্যাক', name: 'MP5-X মিলিটারি', qualityLabel: 'মিলিটারি', price: 12500, damageMult: 1.32, recoilMult: 0.7, ammoBundlePrice: 460, ammoBundleQty: 90 },

  // M870 Shotgun
  { weaponId: 'm870', tier: 1, brand: 'ভলকান', name: 'M870 পাম্প', qualityLabel: 'স্ট্যান্ডার্ড', price: 3600, damageMult: 1.0, recoilMult: 1.0, ammoBundlePrice: 350, ammoBundleQty: 24 },
  { weaponId: 'm870', tier: 2, brand: 'ব্রাভো ডিফেন্স', name: 'M870 ব্রিচার প্রো', qualityLabel: 'প্রো', price: 7800, damageMult: 1.18, recoilMult: 0.85, ammoBundlePrice: 420, ammoBundleQty: 30 },
  { weaponId: 'm870', tier: 3, brand: 'এপেক্স আর্মারি', name: 'M870 স্নাইপ শট', qualityLabel: 'মিলিটারি', price: 14800, damageMult: 1.35, recoilMult: 0.72, ammoBundlePrice: 520, ammoBundleQty: 36 },

  // AK-74M
  { weaponId: 'ak47', tier: 1, brand: 'ইস্টার্ন ফোর্জ', name: 'AK-74M ক্লাসিক', qualityLabel: 'স্ট্যান্ডার্ড', price: 4800, damageMult: 1.0, recoilMult: 1.0, ammoBundlePrice: 400, ammoBundleQty: 60 },
  { weaponId: 'ak47', tier: 2, brand: 'কালিশ প্রো', name: 'AK-74M ট্যাকটিক্যাল', qualityLabel: 'প্রো', price: 10500, damageMult: 1.18, recoilMult: 0.82, ammoBundlePrice: 480, ammoBundleQty: 75 },
  { weaponId: 'ak47', tier: 3, brand: 'ভ্যালকিউরি', name: 'AK-74M স্পেশাল অপস', qualityLabel: 'মিলিটারি', price: 19500, damageMult: 1.38, recoilMult: 0.68, ammoBundlePrice: 590, ammoBundleQty: 90 },

  // M24 Sniper
  { weaponId: 'm24', tier: 1, brand: 'হান্টার অপটিক্স', name: 'M24 সিভিলিয়ান', qualityLabel: 'স্ট্যান্ডার্ড', price: 6500, damageMult: 1.0, recoilMult: 1.0, ammoBundlePrice: 450, ammoBundleQty: 20 },
  { weaponId: 'm24', tier: 2, brand: 'নাইটহক', name: 'M24 প্রো লং-রেঞ্জ', qualityLabel: 'প্রো', price: 13200, damageMult: 1.2, recoilMult: 0.84, ammoBundlePrice: 540, ammoBundleQty: 25 },
  { weaponId: 'm24', tier: 3, brand: 'ফ্যান্টম সিস্টেম', name: 'M24 মিলিটারি মার্কসম্যান', qualityLabel: 'মিলিটারি', price: 24500, damageMult: 1.42, recoilMult: 0.7, ammoBundlePrice: 660, ammoBundleQty: 30 },
];

export interface BankTransaction {
  id: number;
  label: string;
  amount: number; // + deposit, - spend/withdraw
  ts: number;
  source: 'bank' | 'atm' | 'shop' | 'hospital' | 'safe' | 'heist' | 'pickpocket' | 'phone';
}

export interface BankAccountState {
  opened: boolean;
  accountName: string;
  accountNumber: string;
  pin: string;
  balance: number;
  cardLast4: string;
  transactions: BankTransaction[];
}

export interface ViceSaveState {
  version: 1;
  savedAt: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  carriedCash: number;
  safeCash: number;
  pocketCap: number;
  walletLevel: number;
  bankAccount: BankAccountState;
  ownedPhoneTier: number;
  ownedWeaponTiers: Partial<Record<WeaponId, GunBrandTier>>;
  weaponReserveAmmo: Partial<Record<WeaponId, number>>;
  activeWeaponId: WeaponId;
  weaponHolstered: boolean;
  hp: number;
  injuryPct: number;
  frustrationPct: number;
  energyPct: number;
  storyCooldownUntil: number;
  taskCompleted: boolean;
}

export function createDefaultBankAccount(): BankAccountState {
  return {
    opened: false,
    accountName: '',
    accountNumber: '',
    pin: '',
    balance: 0,
    cardLast4: '',
    transactions: [],
  };
}

export function generateAccountNumber(): string {
  const part1 = 1040 + Math.floor(Math.random() * 8900);
  const part2 = 1000 + Math.floor(Math.random() * 8999);
  return `VC-${part1}-${part2}`;
}

export function pushTransaction(
  acc: BankAccountState,
  label: string,
  amount: number,
  source: BankTransaction['source'],
): BankAccountState {
  const tx: BankTransaction = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    label,
    amount,
    ts: Date.now(),
    source,
  };
  return {
    ...acc,
    transactions: [tx, ...acc.transactions].slice(0, 20),
  };
}

export function createDefaultViceSave(): ViceSaveState {
  return {
    version: 1,
    savedAt: Date.now(),
    playerX: -62,
    playerZ: 96,
    playerYaw: 0,
    carriedCash: 650,
    safeCash: 1500,
    pocketCap: DEFAULT_POCKET_CAP,
    walletLevel: 1,
    bankAccount: createDefaultBankAccount(),
    ownedPhoneTier: 0,
    ownedWeaponTiers: { ak47: 1 },
    weaponReserveAmmo: { ak47: 45, mp5: 0, m24: 0, m870: 0 },
    activeWeaponId: 'ak47',
    weaponHolstered: true,
    hp: 100,
    injuryPct: 0,
    frustrationPct: 12,
    energyPct: 92,
    storyCooldownUntil: 0,
    taskCompleted: false,
  };
}

export function loadViceSave(): ViceSaveState | null {
  try {
    const raw = localStorage.getItem(VICE_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ViceSaveState>;
    if (!parsed || parsed.version !== 1) return null;
    const base = createDefaultViceSave();
    return {
      ...base,
      ...parsed,
      bankAccount: {
        ...base.bankAccount,
        ...(parsed.bankAccount || {}),
        transactions: Array.isArray(parsed.bankAccount?.transactions)
          ? parsed.bankAccount!.transactions.slice(0, 20)
          : [],
      },
      ownedWeaponTiers: {
        ...base.ownedWeaponTiers,
        ...(parsed.ownedWeaponTiers || {}),
      },
      weaponReserveAmmo: {
        ...base.weaponReserveAmmo,
        ...(parsed.weaponReserveAmmo || {}),
      },
    };
  } catch {
    return null;
  }
}

export function saveViceSave(data: ViceSaveState): boolean {
  try {
    localStorage.setItem(
      VICE_SAVE_KEY,
      JSON.stringify({
        ...data,
        version: 1,
        savedAt: Date.now(),
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function exportViceSaveCode(data: ViceSaveState): string {
  const json = JSON.stringify({ ...data, version: 1, savedAt: Date.now() });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return `AWVC1:${btoa(bin)}`;
}

export function importViceSaveCode(code: string): ViceSaveState | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith('AWVC1:')) return null;
    const bin = atob(trimmed.slice(6));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<ViceSaveState>;
    if (!parsed || parsed.version !== 1) return null;
    const base = createDefaultViceSave();
    return {
      ...base,
      ...parsed,
      bankAccount: {
        ...base.bankAccount,
        ...(parsed.bankAccount || {}),
        transactions: Array.isArray(parsed.bankAccount?.transactions)
          ? parsed.bankAccount!.transactions.slice(0, 20)
          : [],
      },
      ownedWeaponTiers: {
        ...base.ownedWeaponTiers,
        ...(parsed.ownedWeaponTiers || {}),
      },
      weaponReserveAmmo: {
        ...base.weaponReserveAmmo,
        ...(parsed.weaponReserveAmmo || {}),
      },
    };
  } catch {
    return null;
  }
}

export function getGunItem(weaponId: WeaponId, tier: GunBrandTier): GunCatalogItem | undefined {
  return GUN_CATALOG.find((g) => g.weaponId === weaponId && g.tier === tier);
}

export function formatTaka(n: number): string {
  const v = Math.max(0, Math.round(n));
  return `৳${v.toLocaleString('en-IN')}`;
}

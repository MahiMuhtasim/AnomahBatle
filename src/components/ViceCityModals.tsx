import { useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  Copy,
  CreditCard,
  Crosshair,
  Heart,
  HeartPulse,
  Home,
  Hotel,
  Layers,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  Vault,
  X,
} from 'lucide-react';
import { CompanionTargetDoor, HudSnapshot, WeaponId } from '../game/types';
import {
  COMPANION_PROFILES,
  GUN_CATALOG,
  GunBrandTier,
  PHONE_CATALOG,
  VICE_TARGET_CASH,
  WALLET_UPGRADES,
  formatTaka,
} from '../game/viceEconomy';

interface ViceCityModalsProps {
  snap: HudSnapshot;
  onCloseModal: () => void;
  onClosePhone: () => void;
  onOpenBankAccount: (name: string, pin: string, initialDeposit: number) => boolean;
  onBankDeposit: (amount: number, source: 'bank' | 'atm') => boolean;
  onBankWithdraw: (amount: number, pin?: string) => boolean;
  onSafeDeposit: (amount: number) => boolean;
  onSafeWithdraw: (amount: number) => boolean;
  onBuyPhone: (tier: number) => boolean;
  onBuyWalletUpgrade: (level: number) => boolean;
  onBuyGun: (weaponId: WeaponId, tier: GunBrandTier) => boolean;
  onBuyAmmo: (weaponId: WeaponId) => boolean;
  onHealAtHospital: () => boolean;
  onStartMaternityCutscene: () => void;
  onExitMaternityCutscene: () => void;
  onCallService: (service: 'ambulance' | 'police' | 'bank') => void;
  onExportBackup: () => string;
  onImportBackup: (code: string) => boolean;
  onBookHotelSuite: (roomNo: string) => boolean;
  onSelectHotelFloor: (floor: number) => void;
  onStartCompanionCall: (companionId?: string) => void;
  onSendCompanionOffer: (offer: number) => void;
  onAcceptCompanionAsk: () => void;
  onSetCompanionDoor: (kind: CompanionTargetDoor) => void;
  onPayCompanion: (method: 'cash' | 'mobile_banking') => boolean;
  onRelocateCompanionHere: () => void;
  onLetCompanionInside: () => void;
  onResetCompanionInvite: () => void;
}

export function ViceCityModals({
  snap,
  onCloseModal,
  onClosePhone,
  onOpenBankAccount,
  onBankDeposit,
  onBankWithdraw,
  onSafeDeposit,
  onSafeWithdraw,
  onBuyPhone,
  onBuyWalletUpgrade,
  onBuyGun,
  onBuyAmmo,
  onHealAtHospital,
  onStartMaternityCutscene,
  onExitMaternityCutscene,
  onCallService,
  onExportBackup,
  onImportBackup,
  onBookHotelSuite,
  onSelectHotelFloor,
  onStartCompanionCall,
  onSendCompanionOffer,
  onAcceptCompanionAsk,
  onSetCompanionDoor,
  onPayCompanion,
  onRelocateCompanionHere,
  onLetCompanionInside,
  onResetCompanionInvite,
}: ViceCityModalsProps) {
  const [accName, setAccName] = useState(snap.bankName || 'মাহি');
  const [accPin, setAccPin] = useState('1234');
  const [amountInput, setAmountInput] = useState('500');
  const [atmPin, setAtmPin] = useState('');
  const [atmUnlocked, setAtmUnlocked] = useState(false);
  const [phoneTab, setPhoneTab] = useState<'dial' | 'companion' | 'bank' | 'gps' | 'status'>('dial');
  const [haggleInput, setHaggleInput] = useState('100');
  const [backupCode, setBackupCode] = useState('');
  const [backupStatus, setBackupStatus] = useState('');

  const pocket = snap.carriedCash ?? 0;
  const pocketCap = snap.pocketCap ?? 1000;
  const safeCash = snap.safeCash ?? 0;
  const bankBal = snap.bankBalance ?? 0;
  const totalSaved = safeCash + (snap.bankOpened ? bankBal : 0);
  const goalPct = Math.min(100, Math.round((totalSaved / VICE_TARGET_CASH) * 100));

  const parsedAmt = Math.max(0, Math.round(Number(amountInput) || 0));

  const closeCurrentModal = () => {
    setAtmUnlocked(false);
    setAtmPin('');
    onCloseModal();
  };

  useEffect(() => {
    if (!snap.activeModal && !snap.phoneOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (snap.activeModal) closeCurrentModal();
        else if (snap.phoneOpen) onClosePhone();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      {/* 1. Maternity Hospital Cutscene Caption Bar */}
      {snap.maternityCutsceneActive && (
        <div className="absolute inset-x-0 bottom-4 z-40 flex flex-col items-center gap-2 px-4 pointer-events-auto">
          <div className="w-full max-w-xl bg-black/72 backdrop-blur-sm border border-sky-400/35 rounded-lg px-4 py-2.5 text-center space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-sky-300">
              <span className="font-semibold">{snap.maternitySpeaker || 'হাসপাতাল দৃশ্য'}</span>
              <button
                type="button"
                onClick={onExitMaternityCutscene}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white text-[10px] cursor-pointer"
              >
                দৃশ্য বন্ধ করুন
              </button>
            </div>
            <p className="text-xs sm:text-sm text-white/95 leading-snug">{snap.maternityLine}</p>
            <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-all duration-200"
                style={{ width: `${snap.maternityProgressPct ?? 0}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. Contextual Modals (Bank, ATM, Safe, Mobile Shop, Gun Shop, Hospital Reception) */}
      {snap.activeModal && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-2.5 bg-black/68 backdrop-blur-xs pointer-events-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCurrentModal();
          }}
        >
          <div className="w-full max-w-lg max-h-[92%] flex flex-col overflow-hidden bg-[#121714] border border-white/15 rounded-xl shadow-2xl text-[#edf0ec]">
            {/* Fixed Non-Scrolling Modal Header with prominent Close button */}
            <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#161e19] border-b border-white/12">
              <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm min-w-0 truncate">
                {snap.activeModal === 'bank_account' && <><Building2 className="w-4 h-4 text-amber-400 shrink-0" /><span className="truncate">কেন্দ্রীয় ব্যাংক — অফিসার ডেস্ক</span></>}
                {snap.activeModal === 'atm' && <><CreditCard className="w-4 h-4 text-sky-400 shrink-0" /><span className="truncate">এটিএম বুথ (PIN কিপ্যাড)</span></>}
                {snap.activeModal === 'safehouse_safe' && <><Vault className="w-4 h-4 text-emerald-400 shrink-0" /><span className="truncate">বাড়ির নিরাপদ সিন্দুক</span></>}
                {snap.activeModal === 'mobile_shop' && <><Smartphone className="w-4 h-4 text-cyan-400 shrink-0" /><span className="truncate">গ্যাজেট ও মোবাইল শপ</span></>}
                {snap.activeModal === 'gun_shop' && <><Crosshair className="w-4 h-4 text-amber-500 shrink-0" /><span className="truncate">রয়্যাল আর্মারি ও গান শপ</span></>}
                {snap.activeModal === 'hospital_reception' && <><HeartPulse className="w-4 h-4 text-rose-400 shrink-0" /><span className="truncate">ভাইস সিটি মেমোরিয়াল হাসপাতাল</span></>}
                {snap.activeModal === 'hotel_reception' && <><Hotel className="w-4 h-4 text-purple-400 shrink-0" /><span className="truncate">ওশান ভিউ গ্র্যান্ড ৫-স্টার হোটেল</span></>}
                {snap.activeModal === 'hotel_elevator' && <><Layers className="w-4 h-4 text-amber-400 shrink-0" /><span className="truncate">হোটেল লিফট — তলা নির্বাচন করুন</span></>}
              </div>
              <button
                type="button"
                onClick={closeCurrentModal}
                className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-600/85 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                aria-label="বন্ধ করুন"
              >
                <X className="w-3.5 h-3.5" />
                <span>বন্ধ</span>
              </button>
            </div>

            {/* Fixed Balance summary strip */}
            <div className="shrink-0 grid grid-cols-3 gap-2 px-3.5 py-2 bg-black/30 border-b border-white/10 text-[10px] sm:text-[11px]">
              <div>
                <div className="text-[#98a69e] truncate">পকেট (সর্বোচ্চ {formatTaka(pocketCap)})</div>
                <div className="font-bold text-amber-300">{formatTaka(pocket)}</div>
              </div>
              <div>
                <div className="text-[#98a69e] truncate">ব্যাংক ব্যালেন্স</div>
                <div className="font-bold text-sky-300">{snap.bankOpened ? formatTaka(bankBal) : 'অ্যাকাউন্ট নেই'}</div>
              </div>
              <div>
                <div className="text-[#98a69e] truncate">সিন্দুক</div>
                <div className="font-bold text-emerald-300">{formatTaka(safeCash)}</div>
              </div>
            </div>

            {/* Scrollable Body only */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5 text-xs">
              {/* BANK ACCOUNT FORM */}
              {snap.activeModal === 'bank_account' && !snap.bankOpened && (
                <div className="space-y-3">
                  <p className="text-[#c5d0c9] leading-relaxed">
                    স্বাগতম! বড় কেনাকাটা, মোবাইল ব্যাংকিং ও এটিএম কার্ড ব্যবহার করতে প্রথমে একটি ব্যাংক অ্যাকাউন্ট খুলুন।
                  </p>
                  <div className="space-y-2">
                    <label className="block text-[11px] text-[#a3b1a8]">অ্যাকাউন্ট হোল্ডারের নাম</label>
                    <input
                      type="text"
                      value={accName}
                      onChange={(e) => setAccName(e.target.value)}
                      className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 text-white outline-none focus:border-amber-400"
                      placeholder="আপনার নাম"
                    />
                    <label className="block text-[11px] text-[#a3b1a8]">৪ সংখ্যার গোপন PIN</label>
                    <input
                      type="password"
                      maxLength={4}
                      value={accPin}
                      onChange={(e) => setAccPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 text-white outline-none focus:border-amber-400 tracking-widest"
                      placeholder="1234"
                    />
                    <label className="block text-[11px] text-[#a3b1a8]">প্রাথমিক জমা (পকেট থেকে)</label>
                    <input
                      type="number"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 text-white outline-none focus:border-amber-400"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenBankAccount(accName, accPin, parsedAmt)}
                    className="w-full py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#111613] font-bold cursor-pointer"
                  >
                    অ্যাকাউন্ট ও এটিএম কার্ড চালু করুন
                  </button>
                </div>
              )}

              {/* BANK ACCOUNT OPENED */}
              {snap.activeModal === 'bank_account' && snap.bankOpened && (
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-gradient-to-br from-[#1b365d] to-[#0f1f38] border border-sky-400/25 space-y-1">
                    <div className="text-[10px] text-sky-200">ভিসা/ভাইস ব্যাংকিং কার্ড</div>
                    <div className="text-sm font-bold tracking-wider">{snap.bankAccountNumber}</div>
                    <div className="flex justify-between text-[11px] text-sky-100/80 pt-1">
                      <span>{snap.bankName}</span>
                      <span>কার্ড **** {snap.bankCardLast4}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-md bg-black/40 border border-white/15 text-white"
                      placeholder="টাকার পরিমাণ"
                    />
                    <button
                      type="button"
                      onClick={() => onBankDeposit(parsedAmt, 'bank')}
                      className="px-3 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 font-semibold cursor-pointer"
                    >
                      জমা দিন
                    </button>
                    <button
                      type="button"
                      onClick={() => onBankDeposit(pocket, 'bank')}
                      className="px-3 py-2 rounded-md bg-amber-500 text-[#111613] font-bold cursor-pointer"
                    >
                      সব জমা
                    </button>
                  </div>
                </div>
              )}

              {/* ATM PIN KEYPAD */}
              {snap.activeModal === 'atm' && (
                !snap.bankOpened ? (
                  <p className="text-amber-300 text-center py-4">
                    এটিএম ব্যবহার করতে আগে কেন্দ্রীয় ব্যাংকে গিয়ে ব্যাংক অফিসারের কাছ থেকে অ্যাকাউন্ট খুলুন।
                  </p>
                ) : !atmUnlocked ? (
                  <div className="space-y-3 max-w-xs mx-auto">
                    <div className="text-center text-[#c5d0c9]">আপনার ৪ সংখ্যার এটিএম PIN লিখুন</div>
                    <div className="py-2.5 text-center text-lg font-mono tracking-[0.5em] bg-black/50 border border-sky-400/30 rounded-md">
                      {'•'.repeat(atmPin.length).padEnd(4, '○')}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => {
                            if (k === 'C') setAtmPin('');
                            else if (k === 'OK') {
                              if (atmPin.length === 4) {
                                // Validate by attempting a harmless check via withdraw or local unlock
                                setAtmUnlocked(true);
                              }
                            } else if (atmPin.length < 4) setAtmPin((p) => p + k);
                          }}
                          className={`py-2.5 rounded-md font-bold text-sm cursor-pointer ${
                            k === 'OK' ? 'bg-sky-500 text-[#09121a]' : k === 'C' ? 'bg-rose-600/80 text-white' : 'bg-white/10 hover:bg-white/20'
                          }`}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-md bg-black/40 border border-white/15 text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onBankDeposit(parsedAmt, 'atm')}
                        className="py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 font-semibold cursor-pointer"
                      >
                        পকেট → ব্যাংকে জমা
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!onBankWithdraw(parsedAmt, atmPin)) setAtmUnlocked(false);
                        }}
                        className="py-2.5 rounded-md bg-sky-600 hover:bg-sky-500 font-semibold cursor-pointer"
                      >
                        ব্যাংক → পকেটে উত্তোলন
                      </button>
                    </div>
                  </div>
                )
              )}

              {/* SAFE HOUSE SAFE/VAULT */}
              {snap.activeModal === 'safehouse_safe' && (
                <div className="space-y-3">
                  <p className="text-[#c5d0c9]">বাড়ির নিরাপদ সিন্দুকে টাকা রাখলে পকেট খালি থাকে ও ৳১,০০,০০০ লক্ষ্যে যোগ হয়।</p>
                  <input
                    type="number"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-black/40 border border-white/15 text-white"
                    placeholder="টাকার পরিমাণ"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onSafeDeposit(parsedAmt)}
                      className="py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 font-semibold cursor-pointer"
                    >
                      সিন্দুকে জমা
                    </button>
                    <button
                      type="button"
                      onClick={() => onSafeDeposit(pocket)}
                      className="py-2 rounded-md bg-amber-500 text-[#111613] font-bold cursor-pointer"
                    >
                      সব জমা
                    </button>
                    <button
                      type="button"
                      onClick={() => onSafeWithdraw(parsedAmt)}
                      className="py-2 rounded-md bg-sky-600 hover:bg-sky-500 font-semibold cursor-pointer"
                    >
                      উত্তোলন
                    </button>
                  </div>
                </div>
              )}

              {/* MOBILE SHOP */}
              {snap.activeModal === 'mobile_shop' && (
                <div className="space-y-2.5">
                  <p className="text-[#b8c4bc]">ব্যাংক অ্যাকাউন্ট বা পকেট থেকে ফোন কিনুন। ফোন কিনলেই জরুরি কল, মোবাইল ব্যাংকিং ও GPS চালু হবে।</p>
                  {PHONE_CATALOG.map((ph) => {
                    const owned = (snap.ownedPhoneTier ?? 0) >= ph.tier;
                    return (
                      <div key={ph.id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white/5 border border-white/10">
                        <div className="space-y-0.5">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ph.color }} />
                            {ph.name} <span className="text-[10px] text-[#98a69e]">({ph.brand})</span>
                          </div>
                          <div className="text-[11px] text-[#b4c2b9]">{ph.features}</div>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => onBuyPhone(ph.tier)}
                          className={`shrink-0 px-3 py-1.5 rounded-md font-bold cursor-pointer ${
                            owned ? 'bg-emerald-700/50 text-emerald-200 cursor-default' : 'bg-cyan-500 text-[#07161a] hover:bg-cyan-400'
                          }`}
                        >
                          {owned ? 'কেনা হয়েছে' : formatTaka(ph.price)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* GUN SHOP / ARMORY */}
              {snap.activeModal === 'gun_shop' && (
                <div className="space-y-2.5">
                  <p className="text-[#b8c4bc]">ব্র্যান্ড ও কোয়ালিটি (স্ট্যান্ডার্ড / প্রো / মিলিটারি) অনুযায়ী অস্ত্রের ক্ষমতা ও দাম বেশি।</p>
                  {GUN_CATALOG.map((g) => {
                    const ownedTier = snap.ownedWeaponTiers?.[g.weaponId] ?? 0;
                    const isOwned = ownedTier >= g.tier;
                    return (
                      <div key={`${g.weaponId}_${g.tier}`} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white/5 border border-white/10">
                        <div className="space-y-0.5">
                          <div className="font-bold text-white">
                            {g.name}{' '}
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">{g.qualityLabel}</span>
                          </div>
                          <div className="text-[10px] text-[#a5b3aa]">
                            ব্র্যান্ড: {g.brand} • ড্যামেজ ×{g.damageMult.toFixed(2)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isOwned && (
                            <button
                              type="button"
                              onClick={() => onBuyAmmo(g.weaponId)}
                              className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-[10px] cursor-pointer"
                            >
                              +{g.ammoBundleQty} গুলি ({formatTaka(g.ammoBundlePrice)})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onBuyGun(g.weaponId, g.tier)}
                            className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                              isOwned ? 'bg-emerald-700/60 text-emerald-100' : 'bg-amber-500 text-[#111613] hover:bg-amber-400'
                            }`}
                          >
                            {isOwned ? 'হাতে নিন' : formatTaka(g.price)}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* HOSPITAL RECEPTION */}
              {snap.activeModal === 'hospital_reception' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded bg-white/5 border border-white/10">
                      <div className="text-[10px] text-[#98a69e]">স্বাস্থ্য (HP)</div>
                      <div className="font-bold text-emerald-300">{snap.hp}%</div>
                    </div>
                    <div className="p-2 rounded bg-white/5 border border-white/10">
                      <div className="text-[10px] text-[#98a69e]">গভীর ইনজুরি</div>
                      <div className="font-bold text-rose-300">{snap.injuryPct ?? 0}%</div>
                    </div>
                    <div className="p-2 rounded bg-white/5 border border-white/10">
                      <div className="text-[10px] text-[#98a69e]">চিকিৎসা বিল</div>
                      <div className="font-bold text-amber-300">{formatTaka(snap.hospitalBillCost ?? 450)}</div>
                    </div>
                  </div>
                  <p className="text-[#c5d0c9]">
                    গুলিতে বা দুর্ঘটনায় হওয়া গভীর ইনজুরি এমনি এমনি পুরো সারে না। রিসেপশনে বিল পরিশোধ করে পূর্ণ চিকিৎসা নিন অথবা ২য় তলার অপারেশন থিয়েটার ও কেবিন ঘুরে দেখুন।
                  </p>
                  <button
                    type="button"
                    onClick={onHealAtHospital}
                    className="w-full py-2.5 rounded-md bg-rose-500 hover:bg-rose-400 text-white font-bold cursor-pointer"
                  >
                    বিল পরিশোধ করে সম্পূর্ণ চিকিৎসা নিন ({formatTaka(snap.hospitalBillCost ?? 450)})
                  </button>
                  <button
                    type="button"
                    onClick={onStartMaternityCutscene}
                    className="w-full py-2 rounded-md bg-sky-600/90 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                  >
                    হাসপাতাল বিশেষ ট্রেলার দৃশ্য দেখুন (অ্যাম্বুলেন্স → নবজাতক)
                  </button>
                </div>
              )}

              {/* FIVE-STAR HOTEL RECEPTION */}
              {snap.activeModal === 'hotel_reception' && (
                <div className="space-y-3">
                  <div className="p-2.5 rounded-lg bg-gradient-to-r from-purple-950/70 to-amber-950/40 border border-purple-400/25 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-amber-300">৫-স্টার বিলাসবহুল স্যুইট বুকিং</div>
                      <div className="text-[10px] text-[#c5d0c9]">প্রতিটি রুমে স্মার্ট টিভি, কিচেন, ফুলের ডেকোর, ওয়ার্ডরোব ও স্পা শাওয়ার</div>
                    </div>
                    {snap.bookedHotelRoom && (
                      <div className="shrink-0 px-2 py-1 rounded bg-emerald-600/30 border border-emerald-400/40 text-emerald-300 font-bold text-[10px]">
                        বুকড: রুম {snap.bookedHotelRoom}
                      </div>
                    )}
                  </div>

                  {([2, 3, 4] as const).map((floorNum) => {
                    const suitesOnFloor = (snap.hotelSuites ?? []).filter((s) => s.floor === floorNum);
                    if (suitesOnFloor.length === 0) return null;
                    const tierInfo = suitesOnFloor[0];
                    return (
                      <div key={floorNum} className="p-2.5 rounded-lg bg-white/5 border border-white/10 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">
                            {floorNum === 2 ? '২য় তলা' : floorNum === 3 ? '৩য় তলা' : '৪র্থ তলা'} — {tierInfo.tier === 'standard' ? 'স্ট্যান্ডার্ড' : tierInfo.tier === 'deluxe' ? 'ডিলাক্স' : 'রয়্যাল ভিআইপি'}
                          </span>
                          <span className="font-bold text-amber-300">{formatTaka(tierInfo.price)}</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                          {suitesOnFloor.map((s) => {
                            const isBooked = snap.bookedHotelRoom === s.roomNo;
                            return (
                              <button
                                key={s.roomNo}
                                type="button"
                                onClick={() => onBookHotelSuite(s.roomNo)}
                                className={`py-2 px-2 rounded-md font-bold text-[11px] border cursor-pointer transition ${
                                  isBooked
                                    ? 'bg-emerald-600/80 border-emerald-300 text-white'
                                    : 'bg-purple-700/75 hover:bg-purple-600 border-purple-400/30 text-white'
                                }`}
                              >
                                রুম {s.roomNo} {isBooked ? '✓' : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* FIVE-STAR HOTEL ELEVATOR */}
              {snap.activeModal === 'hotel_elevator' && (
                <div className="space-y-2.5">
                  <p className="text-[#c5d0c9]">
                    আপনি এখন <b className="text-amber-300">{snap.currentHotelFloor ?? 1}ম তলায়</b> আছেন। যে তলায় যেতে চান সেখানে ট্যাপ করুন:
                  </p>
                  <div className="space-y-1.5">
                    {[
                      { f: 5, title: '৫ম তলা — রুফটপ স্কাই-পুল ও হেলিপ্যাড' },
                      { f: 4, title: '৪র্থ তলা — রয়্যাল ভিআইপি স্যুইট (৪০১–৪০৪)' },
                      { f: 3, title: '৩য় তলা — ডিলাক্স স্যুইট (৩০১–৩০৪)' },
                      { f: 2, title: '২য় তলা — স্ট্যান্ডার্ড স্যুইট (২০১–২০৪)' },
                      { f: 1, title: '১ম তলা — গ্র্যান্ড লবি ও রিসেপশন' },
                    ].map((row) => {
                      const here = (snap.currentHotelFloor ?? 1) === row.f;
                      return (
                        <button
                          key={row.f}
                          type="button"
                          onClick={() => onSelectHotelFloor(row.f)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg font-semibold border cursor-pointer ${
                            here
                              ? 'bg-amber-500 text-[#111613] border-amber-300 font-bold'
                              : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
                          }`}
                        >
                          <span>{row.title}</span>
                          <span className="text-[10px]">{here ? 'বর্তমান তলা' : 'যান →'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. In-Game Smartphone Overlay (Sized safely for rotated mobile landscape!) */}
      {snap.phoneOpen && (
        <div className="absolute right-2.5 bottom-2.5 z-40 w-[274px] max-h-[92%] flex flex-col bg-[#0e1318]/96 border border-white/20 rounded-2xl shadow-2xl overflow-hidden text-[#edf0ec] pointer-events-auto">
          <div className="shrink-0 flex items-center justify-between px-3 py-2 bg-[#161e26] border-b border-white/10">
            <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 truncate">
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{PHONE_CATALOG.find((p) => p.tier === snap.ownedPhoneTier)?.name ?? 'স্মার্টফোন'}</span>
            </div>
            <button
              type="button"
              onClick={onClosePhone}
              className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded bg-rose-600/80 hover:bg-rose-500 text-[10px] font-bold cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>বন্ধ</span>
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5 text-[11px]">
            {phoneTab === 'dial' && (
              <div className="space-y-2">
                <div className="text-[#9fb0bc]">জরুরি ও সেবা নম্বর — ট্যাপ করে কল করুন</div>
                <button
                  type="button"
                  onClick={() => onCallService('ambulance')}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-rose-600/85 hover:bg-rose-500 text-white font-bold cursor-pointer"
                >
                  <span className="flex items-center gap-2"><HeartPulse className="w-4 h-4" /> অ্যাম্বুলেন্স (৯৯৯)</span>
                  <span className="text-[10px]">কল</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCallService('police')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-blue-700/80 hover:bg-blue-600 text-white font-semibold cursor-pointer"
                >
                  <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> পুলিশ কন্ট্রোল (১০০)</span>
                  <span className="text-[10px]">কল</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCallService('bank')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-amber-600/80 hover:bg-amber-500 text-white font-semibold cursor-pointer"
                >
                  <span className="flex items-center gap-2"><Phone className="w-4 h-4" /> ব্যাংক হেল্পলাইন (১৬২)</span>
                  <span className="text-[10px]">তথ্য</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhoneTab('companion')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-pink-600/85 hover:bg-pink-500 text-white font-bold cursor-pointer"
                >
                  <span className="flex items-center gap-2"><Heart className="w-4 h-4" /> সঙ্গিনী মেসেজ ও আমন্ত্রণ</span>
                  <span className="text-[10px]">খুলুন</span>
                </button>
              </div>
            )}

            {phoneTab === 'companion' && (() => {
              const inv = snap.companionInvite;
              const phase = inv?.phase ?? 'idle';
              const recent = inv?.lastCompanionIds ?? [];
              const parsedOffer = Math.max(50, Math.round(Number(haggleInput) || 100));

              return (
                <div className="space-y-2">
                  {phase === 'idle' ? (
                    <>
                      <div className="text-[#b8c7d4] text-[10px]">
                        প্রতিবার আলাদা সঙ্গিনী বেছে মেসেজ/কল ও দামাদামি করুন:
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartCompanionCall('random')}
                        className="w-full flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>নতুন সঙ্গিনীকে কল করুন (র‍্যান্ডম)</span>
                      </button>
                      <div className="space-y-1.5">
                        {COMPANION_PROFILES.map((cp) => {
                          const recentlyCalled = recent.includes(cp.id);
                          return (
                            <div
                              key={cp.id}
                              className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white/5 border border-white/10"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-white flex items-center gap-1.5 truncate">
                                  <span
                                    className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: `#${cp.shirtHex.toString(16).padStart(6, '0')}` }}
                                  />
                                  <span>{cp.name}</span>
                                  {recentlyCalled && (
                                    <span className="text-[9px] px-1 rounded bg-white/10 text-[#9cb0c0]">আগে ডাকা</span>
                                  )}
                                </div>
                                <div className="text-[9px] text-[#9fb0bc] truncate">{cp.styleLabel}</div>
                                <div className="text-[9px] text-amber-300 font-semibold">শুরু: {formatTaka(cp.askPrice)} (দামাদামিযোগ্য)</div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onStartCompanionCall(cp.id)}
                                className="shrink-0 px-2.5 py-1.5 rounded bg-pink-600 hover:bg-pink-500 text-white font-bold text-[10px] cursor-pointer"
                              >
                                মেসেজ
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Active Companion Header */}
                      <div className="flex items-center justify-between p-2 rounded-lg bg-gradient-to-r from-pink-950/75 to-purple-950/70 border border-pink-400/30">
                        <div className="min-w-0">
                          <div className="font-bold text-pink-200 truncate">{inv?.companionName}</div>
                          <div className="text-[9px] text-pink-100/75 truncate">{inv?.styleLabel}</div>
                        </div>
                        <button
                          type="button"
                          onClick={onResetCompanionInvite}
                          className="shrink-0 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[9px] text-white cursor-pointer"
                        >
                          বাতিল
                        </button>
                      </div>

                      {/* Destination Door Picker before travel */}
                      {(phase === 'negotiating' || phase === 'agreed') && (
                        <div className="space-y-1">
                          <div className="text-[9px] text-[#9fb0bc]">কোথায় আসবে (দরজা বা হোটেল):</div>
                          <div className="grid grid-cols-3 gap-1 text-[9px]">
                            <button
                              type="button"
                              onClick={() => onSetCompanionDoor('house_front')}
                              className={`py-1 px-1 rounded border font-semibold cursor-pointer ${
                                inv?.targetKind === 'house_front'
                                  ? 'bg-emerald-600 border-emerald-300 text-white'
                                  : 'bg-white/5 border-white/10 text-[#b7c5d1]'
                              }`}
                            >
                              সামনের দরজা
                            </button>
                            <button
                              type="button"
                              onClick={() => onSetCompanionDoor('house_back')}
                              className={`py-1 px-1 rounded border font-semibold cursor-pointer ${
                                inv?.targetKind === 'house_back'
                                  ? 'bg-emerald-600 border-emerald-300 text-white'
                                  : 'bg-white/5 border-white/10 text-[#b7c5d1]'
                              }`}
                            >
                              ২য় দরজা
                            </button>
                            <button
                              type="button"
                              onClick={() => onSetCompanionDoor('hotel_suite')}
                              className={`py-1 px-1 rounded border font-semibold cursor-pointer ${
                                inv?.targetKind === 'hotel_suite'
                                  ? 'bg-purple-600 border-purple-300 text-white'
                                  : 'bg-white/5 border-white/10 text-[#b7c5d1]'
                              }`}
                            >
                              {snap.bookedHotelRoom ? `হোটেল ${snap.bookedHotelRoom}` : '৫★ হোটেল'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Chat Bubbles */}
                      <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 rounded-lg bg-black/45 border border-white/10">
                        {(inv?.chat ?? []).map((msg) => (
                          <div
                            key={msg.id}
                            className={`text-[10px] leading-snug px-2 py-1 rounded-md max-w-[92%] ${
                              msg.sender === 'player'
                                ? 'ml-auto bg-sky-700/80 text-white'
                                : msg.sender === 'her'
                                  ? 'mr-auto bg-pink-900/75 border border-pink-400/25 text-pink-50'
                                  : 'mx-auto bg-white/10 text-amber-200 text-center text-[9px]'
                            }`}
                          >
                            {msg.text}
                          </div>
                        ))}
                      </div>

                      {/* Haggling Controls */}
                      {phase === 'negotiating' && inv && (
                        <div className="space-y-1.5 p-2 rounded-lg bg-white/5 border border-white/10">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-[#a5b5c3]">তার দাবি:</span>
                            <b className="text-amber-300">{formatTaka(inv.askingPrice)}</b>
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {[100, Math.max(100, Math.round((inv.askingPrice * 0.75) / 10) * 10), inv.askingPrice].map(
                              (amt, idx) => (
                                <button
                                  key={`${amt}_${idx}`}
                                  type="button"
                                  onClick={() => onSendCompanionOffer(amt)}
                                  className={`py-1 rounded font-bold text-[10px] cursor-pointer ${
                                    idx === 2
                                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                      : 'bg-amber-600/80 hover:bg-amber-500 text-white'
                                  }`}
                                >
                                  {idx === 2 ? `মেনে নিন ${formatTaka(amt)}` : formatTaka(amt)}
                                </button>
                              ),
                            )}
                          </div>
                          <div className="flex gap-1">
                            <input
                              type="number"
                              value={haggleInput}
                              onChange={(e) => setHaggleInput(e.target.value)}
                              className="flex-1 min-w-0 px-2 py-1 rounded bg-black/50 border border-white/15 text-white text-[10px]"
                              placeholder="অফার ৳"
                            />
                            <button
                              type="button"
                              onClick={() => onSendCompanionOffer(parsedOffer)}
                              className="px-2.5 py-1 rounded bg-pink-600 hover:bg-pink-500 text-white font-bold text-[10px] cursor-pointer"
                            >
                              দামাদামি
                            </button>
                            <button
                              type="button"
                              onClick={onAcceptCompanionAsk}
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] cursor-pointer"
                            >
                              রাজি
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Payment Choice */}
                      {phase === 'agreed' && inv && (
                        <div className="space-y-1.5 p-2 rounded-lg bg-emerald-950/40 border border-emerald-400/30">
                          <div className="text-[10px] text-emerald-200 font-semibold">
                            চূড়ান্ত ভাড়া: <b className="text-amber-300">{formatTaka(inv.agreedPrice ?? inv.askingPrice)}</b> — কীভাবে পে করবেন?
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPayCompanion('cash')}
                              className="py-1.5 px-2 rounded bg-amber-500 hover:bg-amber-400 text-[#111613] font-bold text-[10px] cursor-pointer"
                            >
                              ক্যাশ পে করুন
                            </button>
                            <button
                              type="button"
                              onClick={() => onPayCompanion('mobile_banking')}
                              className="py-1.5 px-2 rounded bg-sky-500 hover:bg-sky-400 text-[#07151f] font-bold text-[10px] cursor-pointer"
                            >
                              মোবাইল ব্যাংকিং
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Live Tracking, Door Knock & Relocation Controls */}
                      {(phase === 'traveling' ||
                        phase === 'knocking' ||
                        phase === 'knocking_old' ||
                        phase === 'calling_relocate' ||
                        phase === 'inside') &&
                        inv && (
                          <div className="space-y-1.5 p-2 rounded-lg bg-white/5 border border-white/15">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-[#a5b5c3]">
                                {phase === 'traveling' && 'রাস্তায় আসছে...'}
                                {phase === 'knocking' && 'বাইরে দরজায় নক করছে!'}
                                {phase === 'knocking_old' && 'আগের ঠিকানায় নক করছে...'}
                                {phase === 'calling_relocate' && 'ফোন করছে — লোকেশন দিন!'}
                                {phase === 'inside' && 'ভিতরে পৌঁছেছে!'}
                              </span>
                              <b className="text-cyan-300">{inv.distanceM}m</b>
                            </div>

                            {phase === 'knocking' && (
                              <button
                                type="button"
                                onClick={onLetCompanionInside}
                                className="w-full py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] cursor-pointer"
                              >
                                দরজা খুলে ভিতরে আনুন
                              </button>
                            )}

                            {(phase === 'traveling' || phase === 'knocking_old' || phase === 'calling_relocate') && (
                              <button
                                type="button"
                                onClick={onRelocateCompanionHere}
                                className="w-full py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-[#111613] font-bold text-[10px] cursor-pointer"
                              >
                                আমার বর্তমান ঠিকানা/হোটেলে আসতে বলুন
                              </button>
                            )}

                            {phase === 'inside' && (
                              <div className="text-[10px] text-emerald-300 font-semibold text-center py-1">
                                পাশে গিয়ে [E / কথা বলুন] চাপুন
                              </div>
                            )}
                          </div>
                        )}
                    </>
                  )}
                </div>
              );
            })()}

            {phoneTab === 'bank' && (
              <div className="space-y-2">
                <div className="p-2.5 rounded-lg bg-[#162742] border border-sky-400/20 space-y-0.5">
                  <div className="text-[10px] text-sky-200">মোট সঞ্চয় (লক্ষ্য ৳১,০০,০০০)</div>
                  <div className="text-sm font-bold text-white">{formatTaka(totalSaved)} ({goalPct}%)</div>
                  <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden mt-1">
                    <div className="h-full bg-amber-400" style={{ width: `${goalPct}%` }} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="p-2 rounded bg-white/5">পকেট: <b className="text-amber-300">{formatTaka(pocket)}</b></div>
                  <div className="p-2 rounded bg-white/5">ব্যাংক: <b className="text-sky-300">{formatTaka(bankBal)}</b></div>
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] text-[#9fb0bc]">ওয়ালেট / পকেট লিমিট আপগ্রেড</div>
                  {WALLET_UPGRADES.filter((w) => w.level > (snap.walletLevel ?? 1)).slice(0, 1).map((w) => (
                    <button
                      key={w.level}
                      type="button"
                      onClick={() => onBuyWalletUpgrade(w.level)}
                      className="w-full py-1.5 px-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                    >
                      আপগ্রেড: {w.label} ({formatTaka(w.price)})
                    </button>
                  ))}
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] text-[#9fb0bc]">সাম্প্রতিক লেনদেন</div>
                  {(snap.bankTransactions ?? []).length === 0 ? (
                    <div className="text-[10px] text-[#7f8e99]">কোনো লেনদেন নেই</div>
                  ) : (
                    (snap.bankTransactions ?? []).slice(0, 5).map((tx) => (
                      <div key={tx.id} className="flex justify-between text-[10px] border-b border-white/5 py-0.5">
                        <span className="truncate max-w-[140px]">{tx.label}</span>
                        <span className={tx.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                          {tx.amount >= 0 ? '+' : '-'}{formatTaka(Math.abs(tx.amount))}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {phoneTab === 'gps' && (
              <div className="space-y-1.5">
                <div className="text-[#9fb0bc]">শহরের গুরুত্বপূর্ণ লোকেশন (ম্যাপে দেখুন)</div>
                {(snap.viceMarkers ?? []).slice(0, 8).map((m) => (
                  <div key={m.id} className="flex items-center justify-between px-2 py-1.5 rounded bg-white/5">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-cyan-300" />
                      {m.label}
                    </span>
                    <span className="text-[10px] text-[#8fa0ad]">
                      {Math.round(Math.hypot(m.x - snap.playerX, m.z - snap.playerZ))}m
                    </span>
                  </div>
                ))}
              </div>
            )}

            {phoneTab === 'status' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="p-2 rounded bg-white/5">ইনজুরি: <b className="text-rose-300">{snap.injuryPct ?? 0}%</b></div>
                  <div className="p-2 rounded bg-white/5">স্ট্রেস: <b className="text-amber-300">{snap.frustrationPct ?? 0}%</b></div>
                  <div className="p-2 rounded bg-white/5">এনার্জি: <b className="text-emerald-300">{snap.energyPct ?? 100}%</b></div>
                  <div className="p-2 rounded bg-white/5">রিকভারি: <b className="text-sky-300">{(snap.storyCooldownSec ?? 0) > 0 ? `${Math.floor((snap.storyCooldownSec ?? 0) / 60)}:${((snap.storyCooldownSec ?? 0) % 60).toString().padStart(2, '0')}` : 'রেডি'}</b></div>
                </div>
                <div className="border-t border-white/10 pt-2 space-y-1.5">
                  <div className="text-[10px] text-[#9fb0bc]">সেভ ব্যাকআপ (ক্যাশ ক্লিয়ার হলেও নিরাপদ)</div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const code = onExportBackup();
                        setBackupCode(code);
                        navigator.clipboard?.writeText(code).catch(() => {});
                        setBackupStatus('ব্যাকআপ কোড তৈরি ও কপি হয়েছে!');
                      }}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> এক্সপোর্ট
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ok = onImportBackup(backupCode);
                        setBackupStatus(ok ? 'রিস্টোর সফল!' : 'কোড সঠিক নয়');
                      }}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                    >
                      <Upload className="w-3 h-3" /> রিস্টোর
                    </button>
                  </div>
                  <input
                    type="text"
                    value={backupCode}
                    onChange={(e) => setBackupCode(e.target.value)}
                    placeholder="ব্যাকআপ কোড পেস্ট করুন..."
                    className="w-full px-2 py-1 rounded bg-black/40 border border-white/15 text-[10px] text-white"
                  />
                  {backupStatus && <div className="text-[10px] text-emerald-300">{backupStatus}</div>}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-5 border-t border-white/10 bg-[#141c23] text-[9px]">
            {[
              { id: 'dial', label: 'কল', icon: Phone },
              { id: 'companion', label: 'সঙ্গিনী', icon: Heart },
              { id: 'bank', label: 'ব্যাংক', icon: CreditCard },
              { id: 'gps', label: 'GPS', icon: Home },
              { id: 'status', label: 'স্ট্যাটাস', icon: Activity },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPhoneTab(t.id as typeof phoneTab)}
                  className={`flex flex-col items-center gap-0.5 py-2 cursor-pointer ${
                    phoneTab === t.id ? 'text-cyan-300 bg-white/5' : 'text-[#8c9aa6]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

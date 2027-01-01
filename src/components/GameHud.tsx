import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Banknote,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Droplets,
  Eye,
  EyeOff,
  Flag,
  Heart,
  HeartPulse,
  Home,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Menu,
  Mic,
  MicOff,
  Package,
  Play,
  RotateCcw,
  RotateCw,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Star,
  Users,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import {
  CHARACTER_ORDER,
  CHARACTERS,
  GAME_CREATOR,
  GAME_TITLE,
  MAP_ORDER,
  MAPS,
  WEAPON_ORDER,
  WEAPONS,
} from '../game/constants';
import { clientToStage, getElementStageCenter } from '../game/stageCoords';
import {
  CharacterId,
  CustomHudLayout,
  GameMode,
  HudSnapshot,
  MapId,
  TouchInput,
  WeaponId,
} from '../game/types';
import logoImg from '../assets/images/anomah_logo_1798734345961.jpg';
import { Minimap } from './Minimap';

interface GameHudProps {
  snap: HudSnapshot;
  characterId: CharacterId;
  touchEnabled: boolean;
  hudLayout: CustomHudLayout;
  matchmakingActive: boolean;
  matchmakingSeconds: number;
  rotatedStage: boolean;
  onRequestLandscape: () => void;
  onToggleTouch: () => void;
  onStartMatch: () => void;
  onCancelMatchmaking: () => void;
  onInstantDeploy: () => void;
  onReturnLobby: () => void;
  onSetMode: (mode: GameMode) => void;
  onSetMap: (mapId: MapId) => void;
  onSetCharacter: (id: CharacterId) => void;
  onSetBotCount: (count: number) => void;
  onOpenSettings: () => void;
  onOpenHudCustomizer: () => void;
  onOpenCustomRoom: () => void;
  onOpenBlueprint: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onReload: () => void;
  onHeal: (kind: 'bandage' | 'medkit') => void;
  onVehicleToggle: () => void;
  onLoot: () => void;
  onPing: () => void;
  onToggleMute: () => void;
  onSetPtt: (active: boolean) => void;
  onTouchInput: (partial: Partial<TouchInput>) => void;
  onAddTouchLook: (dx: number, dy: number) => void;
  onJump: () => void;
  onToggleCrouch: () => void;
  onToggleSprint: () => void;
  onLobbyYaw: (delta: number) => void;
  onLockPointer: () => void;
  onAdvanceStory: () => void;
  onExitStory: () => void;
  onFlyVertical: (dir: -1 | 0 | 1) => void;
  onToggleHolster?: () => void;
  onTogglePhone?: () => void;
  onLetCompanionInside?: () => void;
  onRelocateCompanionHere?: () => void;
  onStartSuiteGather?: () => void;
  onChooseSuiteFirstShower?: (who: 'player' | 'partner') => void;
  onCycleSuiteSofaLine?: () => void;
  onSelectSuiteOutfit?: (idx: number) => void;
  onAdvanceSuiteGather?: () => void;
  onExitSuiteGather?: () => void;
  onVehicleHorn?: () => void;
}

export function GameHud({
  snap,
  characterId,
  touchEnabled,
  hudLayout,
  matchmakingActive,
  matchmakingSeconds,
  rotatedStage,
  onRequestLandscape,
  onToggleTouch,
  onStartMatch,
  onCancelMatchmaking,
  onInstantDeploy,
  onReturnLobby,
  onSetMode,
  onSetMap,
  onSetCharacter,
  onSetBotCount,
  onOpenSettings,
  onOpenHudCustomizer,
  onOpenCustomRoom,
  onOpenBlueprint,
  onSelectWeapon,
  onReload,
  onHeal,
  onVehicleToggle,
  onLoot,
  onPing,
  onToggleMute,
  onSetPtt,
  onTouchInput,
  onAddTouchLook,
  onJump,
  onToggleCrouch,
  onToggleSprint,
  onLobbyYaw,
  onLockPointer,
  onAdvanceStory,
  onExitStory,
  onFlyVertical,
  onToggleHolster,
  onTogglePhone,
  onLetCompanionInside,
  onRelocateCompanionHere,
  onStartSuiteGather,
  onChooseSuiteFirstShower,
  onCycleSuiteSofaLine,
  onSelectSuiteOutfit,
  onAdvanceSuiteGather,
  onExitSuiteGather,
  onVehicleHorn,
}: GameHudProps) {
  // Multi-touch pointer IDs so left & right thumbs never collide
  const joyRingRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const joyCenter = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joySprintGlow, setJoySprintGlow] = useState(false);

  const lookPointerId = useRef<number | null>(null);
  const lookLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const firePointerId = useRef<number | null>(null);
  const fireLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const lobbyDragId = useRef<number | null>(null);
  const lobbyLastX = useRef<number>(0);

  const [adsLocked, setAdsLocked] = useState(false);
  const [hideSubtitles, setHideSubtitles] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Smooth zero-rerender Joystick update using Pointer Events (works on Touch AND Mouse!)
  const updateJoystickAt = (clientX: number, clientY: number) => {
    const pos = clientToStage(clientX, clientY, rotatedStage);
    const maxR = 42;
    let dx = pos.x - joyCenter.current.x;
    let dy = pos.y - joyCenter.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    const nx = dx / maxR;
    const ny = dy / maxR;
    const sprintActive = ny < -0.82;
    if (sprintActive !== joySprintGlow) setJoySprintGlow(sprintActive);

    onTouchInput({ moveX: nx, moveZ: ny });
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerId.current !== null || !joyRingRef.current) return;
    joyPointerId.current = e.pointerId;
    joyCenter.current = getElementStageCenter(joyRingRef.current, rotatedStage);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    updateJoystickAt(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystickAt(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setJoySprintGlow(false);
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate(0px, 0px)';
    }
    onTouchInput({ moveX: 0, moveZ: 0 });
  };

  // Multi-touch Look / Camera swipe pad (works on Touch AND Mouse!)
  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    lookPointerId.current = e.pointerId;
    lookLastPos.current = clientToStage(e.clientX, e.clientY, rotatedStage);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const cur = clientToStage(e.clientX, e.clientY, rotatedStage);
    const dx = cur.x - lookLastPos.current.x;
    const dy = cur.y - lookLastPos.current.y;
    lookLastPos.current = cur;
    onAddTouchLook(dx * 1.45, dy * 1.35);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  // Fire button with simultaneous drag-to-aim & recoil tracking
  const handleFireDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    firePointerId.current = e.pointerId;
    fireLastPos.current = clientToStage(e.clientX, e.clientY, rotatedStage);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onTouchInput({ firing: true });
  };

  const handleFireMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (firePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    const cur = clientToStage(e.clientX, e.clientY, rotatedStage);
    const dx = cur.x - fireLastPos.current.x;
    const dy = cur.y - fireLastPos.current.y;
    fireLastPos.current = cur;
    onAddTouchLook(dx * 1.25, dy * 1.15);
  };

  const handleFireUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (firePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    firePointerId.current = null;
    onTouchInput({ firing: false });
  };

  const handleToggleAds = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = !adsLocked;
    setAdsLocked(next);
    onTouchInput({ ads: next });
  };

  // Lobby 3D hero drag-to-spin
  const handleLobbyDragDown = (e: React.PointerEvent<HTMLDivElement>) => {
    lobbyDragId.current = e.pointerId;
    lobbyLastX.current = clientToStage(e.clientX, e.clientY, rotatedStage).x;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };
  const handleLobbyDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lobbyDragId.current !== e.pointerId) return;
    const x = clientToStage(e.clientX, e.clientY, rotatedStage).x;
    const dx = x - lobbyLastX.current;
    lobbyLastX.current = x;
    onLobbyYaw(-dx * 0.008);
  };
  const handleLobbyDragUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lobbyDragId.current !== e.pointerId) return;
    lobbyDragId.current = null;
  };

  // MATCHMAKING OVERLAY
  if (matchmakingActive) {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#111613]/82">
        <div className="w-full max-w-sm bg-[#161c18] border border-[#d98a2b]/65 rounded-md p-4 text-center space-y-2.5">
          <div className="text-[11px] font-semibold text-[#d98a2b]">
            {GAME_TITLE} · {snap.mode === 'solo' ? 'সোলো ম্যাচমেকিং' : snap.mode === 'duo' ? 'ডুয়ো ম্যাচমেকিং' : 'স্কোয়াড ম্যাচমেকিং'}
          </div>
          <h2 className="font-display text-2xl font-bold text-[#edf0ec]">
            ম্যাচ প্রস্তুত হচ্ছে... ({matchmakingSeconds}s)
          </h2>
          <p className="text-[11px] text-[#c0c8c2]">
            ম্যাপ: {snap.mapName} · {CHARACTERS[characterId].name} · মোট যোদ্ধা: {snap.botCount + 1} জন
          </p>
          <div className="flex items-center gap-2 pt-1.5">
            <button
              type="button"
              onClick={onInstantDeploy}
              className="flex-1 py-2 text-xs font-bold bg-[#d98a2b] hover:bg-[#e59a3e] text-[#111613] rounded cursor-pointer"
            >
              এখনই নামুন
            </button>
            <button
              type="button"
              onClick={onCancelMatchmaking}
              className="px-3.5 py-2 text-xs font-medium bg-white/10 hover:bg-white/16 text-[#edf0ec] rounded cursor-pointer"
            >
              বাতিল
            </button>
          </div>
        </div>
      </div>
    );
  }

  // CLEAN, UNOBSTRUCTED LANDSCAPE LOBBY + SEPARATE MENU SELECTION WINDOW
  if (snap.phase === 'lobby') {
    const activeMap = MAPS[snap.mapId];
    const modeLabel =
      snap.mode === 'solo' ? 'সোলো' : snap.mode === 'duo' ? 'ডুয়ো' : 'স্কোয়াড';
    const botLabel = snap.botCount === 0 ? 'একা (০ বট)' : `${snap.botCount} বট`;

    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-2.5 md:p-4 select-none">
        {/* Interactive center drag zone to spin lobby hero camera */}
        <div
          className="pointer-events-auto absolute inset-0 z-0 touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={handleLobbyDragDown}
          onPointerMove={handleLobbyDragMove}
          onPointerUp={handleLobbyDragUp}
          onPointerCancel={handleLobbyDragUp}
        />

        {/* Slim Top Lobby Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="pointer-events-auto bg-[#111613]/88 border border-[#d98a2b]/40 rounded-lg px-2.5 py-1.5 flex items-center gap-2.5 shadow-lg">
            <img
              src={logoImg}
              alt={GAME_TITLE}
              className="w-8 h-8 md:w-9 md:h-9 rounded-md object-cover border border-[#d98a2b]/60 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-display text-xs md:text-sm font-bold text-[#edf0ec] leading-none tracking-wide">
                {GAME_TITLE}
              </div>
              <div className="text-[10px] text-[#d98a2b] leading-tight mt-0.5 truncate">
                Built by {GAME_CREATOR}
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold bg-[#1a221d]/95 hover:bg-[#243028] border border-[#d98a2b]/75 rounded-lg text-[#f4c06c] cursor-pointer whitespace-nowrap shadow-md"
            >
              <Menu className="w-3.5 h-3.5" />
              <span>মেনু</span>
            </button>
            <button
              type="button"
              onClick={onOpenCustomRoom}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold bg-[#2a5c8a]/95 hover:bg-[#3470a6] border border-[#6fb3ff]/70 rounded-lg text-white cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">২-দল PvP</span>
              <span className="sm:hidden">PvP</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#111613]/90 hover:bg-[#1a221d] border border-white/15 rounded-lg text-[#edf0ec] cursor-pointer whitespace-nowrap"
              title="সেটিংস"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#d98a2b]" />
              <span className="hidden sm:inline">সেটিংস</span>
            </button>
            <button
              type="button"
              onClick={onRequestLandscape}
              className="p-1.5 bg-[#111613]/90 hover:bg-[#1a221d] border border-white/15 rounded-lg text-[#6fb3ff] cursor-pointer"
              title="ফুলস্ক্রিন পাতালি মোড"
              aria-label="ফুলস্ক্রিন পাতালি"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="p-1.5 bg-[#111613]/90 hover:bg-[#1a221d] border border-white/15 rounded-lg text-[#edf0ec] cursor-pointer"
              aria-label="অডিও টগল"
            >
              {snap.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Clean Uncluttered Bottom Bar */}
        <div className="relative z-10 flex items-end justify-between gap-3">
          {/* Clickable Summary Chip → opens Menu Window */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="pointer-events-auto flex items-center gap-2.5 bg-[#111613]/88 hover:bg-[#1a221d]/95 border border-white/20 hover:border-[#d98a2b]/65 rounded-lg px-3 py-2 text-left cursor-pointer transition-colors shadow-lg max-w-[60%]"
          >
            <span
              className="w-4 h-4 rounded-sm border border-white/40 shrink-0"
              style={{ backgroundColor: CHARACTERS[characterId].swatchHex }}
            />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#edf0ec] truncate">
                {activeMap.name} · {modeLabel}
              </div>
              <div className="text-[10px] text-[#b8c4bc] truncate">
                {CHARACTERS[characterId].name} · {botLabel} · <span className="text-[#d98a2b]">বদলাতে ট্যাপ করুন</span>
              </div>
            </div>
          </button>

          <div className="hidden md:block pointer-events-none px-2.5 py-1 rounded-md bg-black/40 border border-white/10 text-[10px] text-[#c0c8c2]">
            ক্যারেক্টার ঘোরাতে ড্র্যাগ করুন
          </div>

          {/* Primary Start Button */}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onStartMatch();
            }}
            className="pointer-events-auto flex items-center gap-2 px-6 md:px-8 py-2.5 md:py-3 font-display text-sm md:text-base font-bold tracking-wider text-[#111613] bg-[#d98a2b] hover:bg-[#e89d42] active:scale-[0.98] rounded-lg shadow-[0_6px_24px_rgba(217,138,43,0.38)] border border-[#f5c77e]/60 transition cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-[#111613]" />
            <span>START · শুরু করুন</span>
          </button>
        </div>

        {/* SEPARATE MENU SELECTION WINDOW (Mobile-landscape safe with max-h-[92%]) */}
        {menuOpen && (
          <div
            className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-2.5 md:p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          >
            <div
              className="w-full max-w-2xl max-h-[92%] flex flex-col overflow-hidden bg-[#141a16] border border-[#d98a2b]/55 rounded-xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Fixed Header */}
              <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#0f1411] border-b border-white/12">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={logoImg}
                    alt={GAME_TITLE}
                    className="w-8 h-8 rounded object-cover border border-[#d98a2b]/60 shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-sm md:text-base font-bold text-[#edf0ec] leading-tight truncate">
                      মেনু ও ম্যাচ নির্বাচন
                    </h2>
                    <p className="text-[10px] text-[#a3aca6] truncate">
                      ম্যাপ, ক্যারেক্টার, মোড ও বট সংখ্যা বেছে লবিতে ফিরে যান
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold bg-[#b33229] hover:bg-[#cc3c32] border border-red-300/40 rounded-md text-white cursor-pointer"
                >
                  <span>বন্ধ</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-4">
                {/* 1. Map Selection */}
                <section>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#d98a2b] mb-2">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>ম্যাপ নির্বাচন</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {MAP_ORDER.map((mid) => {
                      const m = MAPS[mid];
                      const active = snap.mapId === mid;
                      return (
                        <button
                          key={mid}
                          type="button"
                          onClick={() => onSetMap(mid)}
                          className={`relative text-left px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#d98a2b]/20 border-[#d98a2b] text-[#edf0ec]'
                              : 'bg-white/5 border-white/10 text-[#b7c0ba] hover:text-white hover:border-white/25'
                          }`}
                        >
                          {active && (
                            <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#d98a2b] flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 text-[#111613] stroke-[3]" />
                            </span>
                          )}
                          <div className="font-display text-xs font-bold leading-tight pr-5 truncate">
                            {m.name}
                          </div>
                          <div className="text-[10px] opacity-80 tabular-nums mt-0.5">
                            {m.sizeLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 2. Character Selection */}
                <section>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#d98a2b] mb-2">
                    <Shield className="w-3.5 h-3.5" />
                    <span>ক্যারেক্টার নির্বাচন</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CHARACTER_ORDER.map((cid) => {
                      const ch = CHARACTERS[cid];
                      const active = characterId === cid;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => onSetCharacter(cid)}
                          className={`relative px-2.5 py-2 rounded-lg border text-left cursor-pointer flex items-center gap-2 transition-colors ${
                            active
                              ? 'border-[#d98a2b] bg-[#d98a2b]/20 text-white'
                              : 'border-white/10 bg-white/5 text-[#b7c0ba] hover:text-white hover:border-white/25'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded border border-white/40 shrink-0"
                            style={{ backgroundColor: ch.swatchHex }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold leading-tight truncate">
                              {ch.name}
                            </div>
                            <div className="text-[9px] opacity-75 truncate">{ch.role}</div>
                          </div>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-[#d98a2b] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 3. Mode, Bot Count & Touch Controls */}
                <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-black/25 border border-white/10 rounded-lg p-2.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#8ec8f0]">
                      <Users className="w-3.5 h-3.5" />
                      <span>গেম মোড</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['solo', 'duo', 'squad'] as GameMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onSetMode(m)}
                          className={`py-1.5 text-[11px] font-bold rounded-md border cursor-pointer transition-colors ${
                            snap.mode === m
                              ? 'bg-[#d98a2b] border-[#f5c77e]/60 text-[#111613]'
                              : 'bg-white/5 border-white/10 text-[#c7cfc9] hover:text-white'
                          }`}
                        >
                          {m === 'solo' ? 'সোলো' : m === 'duo' ? 'ডুয়ো' : 'স্কোয়াড'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-black/25 border border-white/10 rounded-lg p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#c7cfc9]">
                        {snap.botCount === 0 ? 'বট সংখ্যা: ০ (একা)' : `বট সংখ্যা: ${snap.botCount}`}
                      </span>
                      <button
                        type="button"
                        onClick={onToggleTouch}
                        className={`px-2 py-0.5 rounded border text-[10px] cursor-pointer flex items-center gap-1 ${
                          touchEnabled
                            ? 'bg-[#4b8bbe]/30 border-[#4b8bbe]/70 text-white'
                            : 'bg-white/5 border-white/15 text-[#b7c0ba]'
                        }`}
                      >
                        <Smartphone className="w-3 h-3" />
                        <span>টাচ: {touchEnabled ? 'চালু' : 'বন্ধ'}</span>
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      step={1}
                      value={snap.botCount}
                      onChange={(e) => onSetBotCount(Number(e.target.value))}
                      className="w-full accent-[#d98a2b] cursor-pointer"
                    />
                  </div>
                </section>

                {/* 4. Quick Tools */}
                <section>
                  <div className="text-[11px] font-bold text-[#a3aca6] mb-2">
                    অতিরিক্ত অপশন
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenHudCustomizer();
                      }}
                      className="px-2.5 py-2 text-[11px] font-semibold bg-white/5 hover:bg-white/12 border border-white/12 rounded-lg text-[#edf0ec] cursor-pointer"
                    >
                      বাটন HUD কাস্টম
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenBlueprint();
                      }}
                      className="flex items-center justify-center gap-1 px-2.5 py-2 text-[11px] font-semibold bg-white/5 hover:bg-white/12 border border-[#4b8bbe]/45 rounded-lg text-[#8ec8f0] cursor-pointer"
                    >
                      <MapIcon className="w-3.5 h-3.5" />
                      <span>ব্লুপ্রিন্ট</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenCustomRoom();
                      }}
                      className="flex items-center justify-center gap-1 px-2.5 py-2 text-[11px] font-semibold bg-[#2a5c8a]/70 hover:bg-[#3470a6] border border-[#6fb3ff]/50 rounded-lg text-white cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>কাস্টম ২-দল</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenSettings();
                      }}
                      className="flex items-center justify-center gap-1 px-2.5 py-2 text-[11px] font-semibold bg-white/5 hover:bg-white/12 border border-white/12 rounded-lg text-[#edf0ec] cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#d98a2b]" />
                      <span>গেম সেটিংস</span>
                    </button>
                  </div>
                </section>
              </div>

              {/* Fixed Footer */}
              <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#0f1411] border-t border-white/12">
                <div className="text-[11px] text-[#b8c4bc] truncate">
                  নির্বাচিত: <span className="text-white font-semibold">{activeMap.name}</span> ·{' '}
                  {CHARACTERS[characterId].name} · {modeLabel} ({botLabel})
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="shrink-0 px-4 py-1.5 text-xs font-bold bg-[#d98a2b] hover:bg-[#e89d42] text-[#111613] rounded-md cursor-pointer"
                >
                  নিশ্চিত করুন ও লবিতে ফিরুন
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // MATCH SUMMARY OVERLAY
  if (snap.phase === 'victory' || snap.phase === 'eliminated') {
    const s = snap.summary;
    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#111613]/84">
        <div className="w-full max-w-md bg-[#161c18] border border-white/15 rounded-md p-4">
          <div className={`text-xs font-semibold mb-1 ${snap.phase === 'victory' ? 'text-[#d98a2b]' : 'text-[#dc4c3e]'}`}>
            {GAME_TITLE} · {snap.mapName} · তৈরি: {GAME_CREATOR}
          </div>
          <h2 className="font-display text-2xl font-bold text-[#edf0ec]">
            {snap.phase === 'victory' ? 'শেষ সারভাইভার!' : `স্থান #${s?.placement ?? '-'}`}
          </h2>

          {s && (
            <div className="mt-3 grid grid-cols-3 gap-2.5 border-t border-b border-white/10 py-2.5 text-xs tabular-nums">
              <div><div className="text-[#a3aca6]">কিল</div><div className="font-display text-lg font-bold text-[#edf0ec]">{s.kills}</div></div>
              <div><div className="text-[#a3aca6]">হেডশট</div><div className="font-display text-lg font-bold text-[#d98a2b]">{s.headshots}</div></div>
              <div><div className="text-[#a3aca6]">ড্যামেজ</div><div className="font-display text-lg font-bold text-[#edf0ec]">{s.damageDealt}</div></div>
              <div><div className="text-[#a3aca6]">আর্মার ব্লক</div><div className="font-display text-base font-bold text-[#4b8bbe]">{s.damageBlocked}</div></div>
              <div><div className="text-[#a3aca6]">সময়</div><div className="font-display text-base font-bold text-[#edf0ec]">{s.survivalSeconds}s</div></div>
              <div><div className="text-[#a3aca6]">দূরত্ব</div><div className="font-display text-base font-bold text-[#edf0ec]">{s.distanceTraveled}m</div></div>
            </div>
          )}

          <div className="mt-3 flex items-center gap-2.5">
            <button type="button" onClick={onStartMatch} className="flex-1 py-2 text-sm font-bold text-[#111613] bg-[#d98a2b] hover:bg-[#e59a3e] rounded-md cursor-pointer">
              আবার খেলুন
            </button>
            <button type="button" onClick={onReturnLobby} className="px-4 py-2 text-sm font-medium text-[#edf0ec] bg-white/10 hover:bg-white/16 border border-white/15 rounded-md cursor-pointer">
              লবি
            </button>
          </div>
        </div>
      </div>
    );
  }

  // SUITE / HOME GATHER INTERACTIVE OVERLAY (Sofa Chat -> Shower -> Wardrobe -> Standing -> Reclining Bed)
  if (snap.suiteGather?.active) {
    const sg = snap.suiteGather;
    const stageTitles: Record<typeof sg.stage, string> = {
      sofa_chat: 'সোফায় আড্ডা',
      player_shower: 'আপনার শাওয়ার',
      partner_shower: 'সঙ্গিনীর শাওয়ার',
      wardrobe_change: 'পোশাক বদল',
      bed_stand: 'বিছানার পাশে',
      bed_lean: 'বিছানায় হেলান দিয়ে বিশ্রাম',
    };
    const isTimed =
      sg.stage === 'player_shower' ||
      sg.stage === 'partner_shower' ||
      sg.stage === 'bed_lean';
    const outfitNames = [
      'রয়্যাল নীল ও গোলাপি',
      'ক্লাসিক ডার্ক ও গোল্ডেন',
      'পার্পল নাইট ও এমারেল্ড',
    ];
    return (
      <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between select-none">
        {/* Compact Top Cinema Bar */}
        <div className="pointer-events-auto bg-gradient-to-b from-black/70 to-transparent px-3 py-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-pink-500 text-white text-[10px] font-bold">
              {stageTitles[sg.stage]}
            </span>
            <span className="text-[11px] font-medium text-[#e5e9e6]/90 drop-shadow truncate max-w-[200px]">
              {sg.locationLabel}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHideSubtitles((v) => !v)}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/45 hover:bg-black/70 border border-white/15 text-[10px] font-medium text-white/90 cursor-pointer"
              title={hideSubtitles ? 'লেখা দেখুন' : 'লেখা লুকান'}
            >
              {hideSubtitles ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              <span>{hideSubtitles ? 'লেখা দেখুন' : 'লেখা লুকান'}</span>
            </button>
            <button
              type="button"
              onClick={() => onExitSuiteGather?.()}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/45 hover:bg-black/70 border border-white/15 text-[10px] font-semibold text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>বের হন</span>
            </button>
          </div>
        </div>

        {/* Bottom Interactive Subtitle & Action Bar */}
        {(!hideSubtitles || !isTimed) && (
          <div className="pointer-events-auto px-3 pb-2.5 flex justify-center">
            <div className="w-full max-w-2xl bg-black/62 backdrop-blur-sm border border-white/15 rounded-lg px-3 py-2 shadow-xl space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#f3b05a]">
                  <Heart className="w-3 h-3 text-[#ef7b90]" />
                  <span>{sg.speaker || sg.partnerName}</span>
                </div>
                {sg.stage === 'sofa_chat' && onCycleSuiteSofaLine && (
                  <button
                    type="button"
                    onClick={onCycleSuiteSofaLine}
                    className="px-2 py-0.5 rounded bg-white/12 hover:bg-white/22 text-[#f5f7f5] text-[10px] font-semibold border border-white/15 cursor-pointer"
                  >
                    কথা বলুন 💬
                  </button>
                )}
              </div>

              <p className="text-[11px] sm:text-xs text-[#f5f7f5] leading-snug">
                {sg.line}
              </p>

              {isTimed && (
                <div className="h-[3px] w-full bg-white/15 rounded overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-pink-400 to-[#d98a2b] transition-all duration-100"
                    style={{ width: `${sg.progressPct}%` }}
                  />
                </div>
              )}

              {sg.stage === 'sofa_chat' && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onChooseSuiteFirstShower?.('player')}
                    className="flex-1 min-w-[140px] px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-[#0c141c] text-[11px] font-bold cursor-pointer"
                  >
                    আমি আগে গোসল করবো
                  </button>
                  <button
                    type="button"
                    onClick={() => onChooseSuiteFirstShower?.('partner')}
                    className="flex-1 min-w-[140px] px-2.5 py-1 rounded bg-pink-500 hover:bg-pink-400 text-white text-[11px] font-bold cursor-pointer"
                  >
                    তুমি আগে গোসল করো
                  </button>
                </div>
              )}

              {(sg.stage === 'player_shower' || sg.stage === 'partner_shower') && (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onAdvanceSuiteGather?.()}
                    className="px-3 py-1 rounded bg-[#d98a2b] hover:bg-[#e89d3e] text-[#111613] text-[11px] font-bold cursor-pointer"
                  >
                    পরবর্তী ধাপ ▶
                  </button>
                </div>
              )}

              {sg.stage === 'wardrobe_change' && (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-3 gap-1.5">
                    {outfitNames.map((label, idx) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => onSelectSuiteOutfit?.(idx)}
                        className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer transition ${
                          sg.selectedOutfitIdx === idx
                            ? 'bg-pink-500/85 border-pink-300 text-white'
                            : 'bg-white/10 hover:bg-white/20 border-white/15 text-[#edf0ec]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onAdvanceSuiteGather?.()}
                      className="px-3 py-1 rounded bg-[#d98a2b] hover:bg-[#e89d3e] text-[#111613] text-[11px] font-bold cursor-pointer"
                    >
                      বিছানার কাছে যান ▶
                    </button>
                  </div>
                </div>
              )}

              {sg.stage === 'bed_stand' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onAdvanceSuiteGather?.()}
                    className="px-3 py-1 rounded bg-pink-500 hover:bg-pink-400 text-white text-[11px] font-bold cursor-pointer"
                  >
                    বিছানায় হেলান দিয়ে শুয়ে পড়ুন
                  </button>
                </div>
              )}

              {sg.stage === 'bed_lean' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onAdvanceSuiteGather?.()}
                    className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-[#0c141c] text-[11px] font-bold cursor-pointer"
                  >
                    বিশ্রাম সম্পন্ন করুন ✓
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // CINEMATIC STORY CUTSCENE OVERLAY (Ultra-compact translucent subtitle strip for clear 3D scene visibility!)
  if (snap.storyActive) {
    const step = (snap.storyStep ?? 0) + 1;
    const total = snap.storyTotalSteps ?? 9;
    const isAuto = Boolean(snap.storyAutoMode);
    const pct = snap.storyProgressPct ?? 0;
    return (
      <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between select-none">
        {/* Compact Top Cinema Bar */}
        <div className="pointer-events-auto bg-gradient-to-b from-black/65 to-transparent px-3 py-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded bg-[#d98a2b] text-[#111613] text-[10px] font-bold">
              {isAuto ? 'স্বয়ংক্রিয় দৃশ্য' : 'স্টোরি'} {step}/{total}
            </span>
            {snap.storyTimeLabel && (
              <span className="text-[11px] font-medium text-[#e5e9e6]/90 drop-shadow">
                {snap.storyTimeLabel}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHideSubtitles((v) => !v)}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/45 hover:bg-black/70 border border-white/15 text-[10px] font-medium text-white/90 cursor-pointer"
              title={hideSubtitles ? 'লেখা দেখুন' : 'লেখা লুকান'}
            >
              {hideSubtitles ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              <span>{hideSubtitles ? 'লেখা দেখুন' : 'লেখা লুকান'}</span>
            </button>
            <button
              type="button"
              onClick={onExitStory}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/45 hover:bg-black/70 border border-white/15 text-[10px] font-semibold text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>বের হন</span>
            </button>
          </div>
        </div>

        {/* Sleek Translucent Bottom Subtitle Strip (leaves full bed/characters unobstructed!) */}
        {(!hideSubtitles || !isAuto) && (
          <div className="pointer-events-auto px-3 pb-2 flex justify-center">
            <div className="w-full max-w-xl bg-black/52 backdrop-blur-sm border border-white/15 rounded-md px-3 py-1.5 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#f3b05a]">
                  <Heart className="w-3 h-3 text-[#ef7b90]" />
                  <span>{snap.storySpeaker ?? 'সঙ্গী'}</span>
                </div>
                {!isAuto && (
                  <button
                    type="button"
                    onClick={onAdvanceStory}
                    className="px-2.5 py-0.5 rounded bg-[#d98a2b] hover:bg-[#e89d3e] text-[#111613] text-[11px] font-bold cursor-pointer"
                  >
                    {step === 2 ? 'বাড়িতে চলুন ▶' : 'পরবর্তী ▶'}
                  </button>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-[#f5f7f5] leading-snug mt-0.5">
                {snap.storyLine}
              </p>
              {isAuto && (
                <div className="h-[2px] w-full bg-white/15 rounded overflow-hidden mt-1">
                  <div className="h-full bg-[#d98a2b] transition-all duration-100" style={{ width: `${pct}%` }} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // PLAYING HUD (Full-screen landscape, unobstructed thumb zones, silky multi-touch pointer controls!)
  const spreadPx = Math.round(9 + snap.spreadVisual * 180);
  const jCfg = hudLayout.joystick;
  const spCfg = hudLayout.sprint;
  const fCfg = hudLayout.fire;
  const aCfg = hudLayout.ads;
  const jmpCfg = hudLayout.jump;
  const crCfg = hudLayout.crouch;
  const rCfg = hudLayout.reload;
  const dCfg = hudLayout.drive;
  const pCfg = hudLayout.ping;
  const hCfg = hudLayout.heal;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
      {/* Damage / Bleeding Vignette */}
      {(snap.damageVignette > 0.02 || snap.isBleeding) && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            boxShadow: `inset 0 0 110px rgba(220, 76, 62, ${Math.min(0.7, snap.damageVignette * 0.65 + (snap.isBleeding ? 0.25 : 0))})`,
          }}
        />
      )}

      {/* Full right-middle Look/Aim Swipe Pad (behind buttons & panels) */}
      {touchEnabled && (
        <div
          className="pointer-events-auto absolute right-0 top-0 bottom-0 left-[30%] z-0 touch-none"
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookUp}
          onPointerCancel={handleLookUp}
        />
      )}

      {/* Projected 3D pings */}
      {snap.projectedPings.map((pg) =>
        pg.visible ? (
          <div
            key={pg.id}
            className="absolute -translate-x-1/2 -translate-y-full pointer-events-none flex flex-col items-center z-10"
            style={{ left: `${pg.screenX}px`, top: `${pg.screenY}px` }}
          >
            <div className="px-2 py-0.5 text-[10px] font-semibold bg-[#111613]/90 border border-[#dc4c3e]/70 text-[#edf0ec] rounded whitespace-nowrap tabular-nums">
              {pg.label} · {pg.distance}m
            </div>
            <div className="w-2 h-2 bg-[#dc4c3e] rotate-45 -mt-1" />
          </div>
        ) : null,
      )}

      {/* Dynamic Crosshair */}
      {!snap.inVehicle && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10">
          <div className="w-0.5 h-3 bg-white/90 absolute left-1/2 -translate-x-1/2" style={{ bottom: `${spreadPx}px` }} />
          <div className="w-0.5 h-3 bg-white/90 absolute left-1/2 -translate-x-1/2" style={{ top: `${spreadPx}px` }} />
          <div className="h-0.5 w-3 bg-white/90 absolute top-1/2 -translate-y-1/2" style={{ right: `${spreadPx}px` }} />
          <div className="h-0.5 w-3 bg-white/90 absolute top-1/2 -translate-y-1/2" style={{ left: `${spreadPx}px` }} />
          <div className="w-1 h-1 rounded-full bg-[#d98a2b] absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
          {snap.hitFlash > 0.05 && (
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rotate-45 border-2 rounded-xs"
              style={{ borderColor: snap.headshotHit ? '#dc4c3e' : '#edf0ec', opacity: snap.hitFlash }}
            />
          )}
        </div>
      )}

      {/* Top Row: Compact Match Counters (left) | Controls + Minimap (right) */}
      <div className="relative z-10 flex items-start justify-between p-2 gap-2">
        <div className="flex flex-col gap-1">
          {snap.isMultiplayer ? (
            <div className="flex items-center gap-2 px-2.5 py-1 bg-[#111613]/92 border border-white/20 rounded-md font-display tabular-nums text-xs">
              <span className="font-bold text-[#6fb3ff]">নীল {snap.teamBlueScore ?? 0}</span>
              <span className="text-white/35">/ {snap.targetKills ?? 15} /</span>
              <span className="font-bold text-[#ff8075]">{snap.teamRedScore ?? 0} লাল</span>
              <span className="text-white/20">|</span>
              <span className="text-[#d98a2b] font-bold text-[11px]">কিল {snap.kills}</span>
            </div>
          ) : snap.isViceCity ? (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1.5 px-2 py-0.5 bg-[#111613]/90 border border-[#d98a2b]/35 rounded-md font-display tabular-nums text-[10px] md:text-[11px]">
                <div className="flex items-center gap-1">
                  <Banknote className="w-3 h-3 text-[#5aa66c]" />
                  {snap.taskCompleted ? (
                    <span className="font-bold text-[#6be088]">টাস্ক-১ সম্পন্ন ✓</span>
                  ) : (
                    <span className="font-bold text-[#edf0ec]">
                      ৳{(snap.depositedCash ?? 0).toLocaleString()} / ৳{(snap.targetCash ?? 100000).toLocaleString()}
                    </span>
                  )}
                </div>
                <span className="text-white/20">|</span>
                <div className="text-[#f2c15a] font-bold">
                  পকেট ৳{(snap.carriedCash ?? 0).toLocaleString()}/{(snap.pocketCap ?? 1000).toLocaleString()}
                </div>
                {(snap.wantedStars ?? 0) > 0 && (
                  <>
                    <span className="text-white/20">|</span>
                    <div className="flex items-center gap-0.5 text-[#ff5c4d]">
                      {[1, 2, 3, 4].map((st) => (
                        <Star
                          key={st}
                          className={`w-2.5 h-2.5 ${st <= (snap.wantedStars ?? 0) ? 'fill-[#ff5c4d] text-[#ff5c4d]' : 'text-white/20'}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 px-2 py-0.5 bg-[#111613]/82 border border-white/12 rounded-md text-[9px] tabular-nums">
                <span className="text-rose-300 font-semibold">ইনজুরি {snap.injuryPct ?? 0}%</span>
                <span className="text-white/20">·</span>
                <span className="text-emerald-300 font-semibold">এনার্জি {snap.energyPct ?? 100}%</span>
                <span className="text-white/20">·</span>
                <span className="text-sky-300 font-semibold">ইমিউনিটি {snap.immunityPct ?? 78}%</span>
                {snap.ambulanceActive && (
                  <span className="text-red-400 font-bold animate-pulse ml-1">অ্যাম্বুলেন্স আসছে</span>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 px-2.5 py-1 bg-[#111613]/88 border border-white/15 rounded-md font-display tabular-nums text-[11px] md:text-xs">
              <div><span className="text-[#a3aca6] text-[9px] mr-1">জীবিত</span><span className="font-bold text-[#edf0ec]">{snap.aliveCount}</span></div>
              <span className="text-white/20">|</span>
              <div><span className="text-[#a3aca6] text-[9px] mr-1">কিল</span><span className="font-bold text-[#d98a2b]">{snap.kills}</span></div>
              <span className="text-white/20">|</span>
              <div>
                <span className="text-[#a3aca6] text-[9px] mr-1">জোন {snap.zonePhase}</span>
                <span className={`font-bold ${snap.zoneShrinking || snap.inStorm ? 'text-[#58c4ff]' : 'text-[#4b8bbe]'}`}>
                  {snap.zoneShrinking ? 'ছোট হচ্ছে' : `${snap.zoneTimer}s`}
                </span>
              </div>
            </div>
          )}
          {(snap.respawnTimer ?? 0) > 0 && (
            <div className="px-2.5 py-1 bg-[#5c1e1b]/95 border border-[#dc4c3e] rounded text-[11px] font-bold text-white tabular-nums">
              রিস্পন হচ্ছে: {Math.ceil(snap.respawnTimer ?? 0)}s...
            </div>
          )}

          {snap.isViceCity && (snap.wantedStars ?? 0) > 0 && (snap.wantedCooldownPct ?? 0) > 0 && (
            <div className="w-44 bg-[#111613]/90 border border-[#4b8bbe]/45 rounded px-2 py-1">
              <div className="flex items-center justify-between text-[9px] text-[#9ecff0] mb-0.5 tabular-nums">
                <span>পুলিশ ফাঁকি দিচ্ছেন...</span>
                <span>{snap.wantedCooldownPct}%</span>
              </div>
              <div className="h-1 bg-white/15 rounded overflow-hidden">
                <div className="h-full bg-[#4b8bbe]" style={{ width: `${snap.wantedCooldownPct ?? 0}%` }} />
              </div>
            </div>
          )}

          {snap.isViceCity && (snap.pickpocketChaseSec ?? 0) > 0 && (
            <div
              className={`w-52 bg-[#111613]/92 border rounded px-2 py-1 text-[9px] tabular-nums ${
                snap.pickpocketDoorBlocked ? 'border-emerald-400/55' : 'border-rose-500/70'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span className={snap.pickpocketDoorBlocked ? 'text-emerald-300 truncate max-w-[140px]' : 'text-rose-300 truncate max-w-[140px]'}>
                  ধাওয়া: {snap.pickpocketChaserName || 'ভুক্তভোগী'}
                </span>
                <span className="text-amber-300">
                  {Math.floor((snap.pickpocketChaseSec ?? 0) / 60)}:
                  {((snap.pickpocketChaseSec ?? 0) % 60).toString().padStart(2, '0')}
                </span>
              </div>
              <div className={snap.pickpocketDoorBlocked ? 'text-emerald-200/90 mt-0.5' : 'text-rose-200/90 mt-0.5'}>
                {snap.pickpocketDoorBlocked ? 'দরজা বন্ধ — ধাওয়াকারী বাইরে অপেক্ষা করছে' : 'দরজা খোলা / রাস্তায় আছেন — দরজা বন্ধ করুন!'}
              </div>
            </div>
          )}

          {snap.isViceCity &&
            snap.companionInvite &&
            snap.companionInvite.phase !== 'idle' &&
            snap.companionInvite.phase !== 'negotiating' &&
            snap.companionInvite.phase !== 'agreed' && (
              <div className="pointer-events-auto w-56 bg-[#14101c]/92 border border-pink-400/55 rounded px-2 py-1 text-[9px] space-y-1">
                <div className="flex items-center justify-between font-bold text-pink-200">
                  <span className="truncate">{snap.companionInvite.companionName}</span>
                  <span className="text-cyan-300 tabular-nums">{snap.companionInvite.distanceM}m</span>
                </div>
                <div className="text-pink-100/90 leading-tight">
                  {snap.companionInvite.phase === 'traveling' && 'আপনার ঠিকানায় রওনা হয়েছে...'}
                  {snap.companionInvite.phase === 'knocking' && 'দরজায় নক করছে! দরজা খুলে দিন।'}
                  {snap.companionInvite.phase === 'knocking_old' && 'আগের দরজায় নক করে আপনাকে পাচ্ছে না...'}
                  {snap.companionInvite.phase === 'calling_relocate' && 'ফোন করছে: "তুমি এখন কোথায়? লোকেশন দাও!"'}
                  {snap.companionInvite.phase === 'inside' && 'ঘরের ভিতরে আছে — পাশে গিয়ে কথা বলুন!'}
                </div>
                <div className="flex gap-1">
                  {snap.companionInvite.phase === 'knocking' && onLetCompanionInside && (
                    <button
                      type="button"
                      onClick={onLetCompanionInside}
                      className="flex-1 py-0.5 px-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                    >
                      দরজা খুলে দিন
                    </button>
                  )}
                  {(snap.companionInvite.phase === 'calling_relocate' ||
                    snap.companionInvite.phase === 'knocking_old') &&
                    onRelocateCompanionHere && (
                      <button
                        type="button"
                        onClick={onRelocateCompanionHere}
                        className="flex-1 py-0.5 px-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#111613] font-bold cursor-pointer"
                      >
                        এখানে আসতে বলুন
                      </button>
                    )}
                  {snap.companionInvite.phase === 'inside' && onStartSuiteGather && (
                    <button
                      type="button"
                      onClick={onStartSuiteGather}
                      className="flex-1 py-0.5 px-1.5 rounded bg-pink-500 hover:bg-pink-400 text-white font-bold cursor-pointer"
                    >
                      রুম আড্ডা ও শাওয়ার শুরু করুন
                    </button>
                  )}
                </div>
              </div>
            )}

          <div className="flex flex-wrap items-center gap-1 text-[9px]">
            {!snap.isViceCity && snap.distanceToSafeZone > 0 && (
              <div className="px-1.5 py-0.5 bg-[#111613]/86 border border-white/15 rounded text-[#e2eef5] tabular-nums">
                সেফ-জোন: {snap.distanceToSafeZone}m
              </div>
            )}
            {snap.insideBuilding && (
              <div className="flex items-center gap-1 px-1.5 py-0.5 bg-[#111613]/86 border border-[#d98a2b]/45 rounded text-[#d98a2b]">
                <Home className="w-2.5 h-2.5" /><span>বিল্ডিং</span>
              </div>
            )}
            {(snap.inWater || (snap.oxygenPct ?? 100) < 100) && (
              <div className="flex items-center gap-1 px-1.5 py-0.5 bg-[#111613]/86 border border-[#4b8bbe]/60 rounded text-[#7ac3f0] tabular-nums">
                <Waves className="w-2.5 h-2.5" />
                <span>পানিতে · অক্সিজেন {snap.oxygenPct ?? 100}%</span>
              </div>
            )}
            {!snap.isViceCity && snap.inStorm && (
              <div className="px-1.5 py-0.5 font-semibold bg-[#dc4c3e]/90 text-white rounded">
                স্টর্ম −{snap.stormDps}/s
              </div>
            )}
            {snap.airdropActive && (
              <div className="flex items-center gap-1 px-1.5 py-0.5 bg-[#111613]/86 border border-[#d98a2b]/40 text-[#d98a2b] rounded">
                <Package className="w-2.5 h-2.5" /><span>এয়ারড্রপ</span>
              </div>
            )}
          </div>

          {snap.statusNote && (
            <div className="max-w-[205px] px-2 py-0.5 text-[9px] font-medium bg-[#111613]/90 border border-[#d98a2b]/45 text-[#edf0ec] rounded leading-tight">
              {snap.statusNote}
            </div>
          )}
        </div>

        <div className="flex items-start gap-1.5 shrink-0">
          <div className="pointer-events-auto flex flex-wrap justify-end items-center gap-1 max-w-[210px] sm:max-w-none">
            {snap.isViceCity && onToggleHolster && (
              <button
                type="button"
                onClick={onToggleHolster}
                className={`px-1.5 py-1 rounded border text-[9px] font-bold cursor-pointer whitespace-nowrap ${
                  snap.weaponHolstered
                    ? 'bg-[#141d17]/90 border-emerald-400/40 text-emerald-200'
                    : 'bg-amber-500/90 border-amber-300 text-[#111613]'
                }`}
                title="হাত খালি / অস্ত্র (G)"
              >
                {snap.weaponHolstered ? 'খালি হাত' : 'অস্ত্র'}
              </button>
            )}
            {snap.isViceCity && onTogglePhone && (
              <button
                type="button"
                onClick={onTogglePhone}
                className="px-1.5 py-1 rounded border border-cyan-400/40 bg-[#0f1d24]/90 text-cyan-200 text-[9px] font-bold cursor-pointer whitespace-nowrap"
                title="ফোন (M)"
              >
                ফোন
              </button>
            )}
            <button type="button" onClick={onOpenSettings} className="p-1.5 bg-[#111613]/88 border border-white/15 rounded text-[#d98a2b] cursor-pointer" aria-label="সেটিংস">
              <SlidersHorizontal className="w-3 h-3" />
            </button>
            <button type="button" onClick={onOpenHudCustomizer} className="px-1.5 py-1 bg-[#111613]/88 border border-white/15 rounded text-[9px] font-bold text-[#edf0ec] cursor-pointer">
              HUD
            </button>
            <button type="button" onClick={onToggleTouch} className={`p-1.5 border rounded cursor-pointer ${touchEnabled ? 'bg-[#4b8bbe]/30 border-[#4b8bbe]/70 text-white' : 'bg-[#111613]/88 border-white/15 text-[#b7c0ba]'}`} aria-label="টাচ টগল">
              <Smartphone className="w-3 h-3" />
            </button>
            <button type="button" onClick={onRequestLandscape} className="p-1.5 bg-[#111613]/88 border border-white/15 rounded text-[#6fb3ff] cursor-pointer" title="ফুলস্ক্রিন" aria-label="ফুলস্ক্রিন">
              <Maximize2 className="w-3 h-3" />
            </button>
            <button type="button" onClick={onToggleMute} className="p-1.5 bg-[#111613]/88 border border-white/15 rounded text-[#edf0ec] cursor-pointer" aria-label="অডিও">
              {snap.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            </button>
            <button type="button" onClick={onReturnLobby} className="px-1.5 py-1 bg-[#111613]/88 border border-white/15 rounded text-[9px] text-[#c7cfc9] hover:text-white cursor-pointer">
              লবি
            </button>
          </div>
          <Minimap snap={snap} />
        </div>
      </div>

      {/* Contextual World Prompts */}
      <div className="absolute left-1/2 bottom-[78px] -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-auto z-20">
        {snap.nearLootLabel && (
          <button type="button" onClick={onLoot} className="flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-[#d98a2b] text-[#111613] rounded cursor-pointer shadow">
            <Package className="w-3.5 h-3.5" /><span>{snap.nearLootLabel} নিন (E)</span>
          </button>
        )}
        {!snap.nearLootLabel && snap.nearInteractLabel && (
          <button
            type="button"
            onClick={onLoot}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded cursor-pointer shadow ${
              snap.nearCompanionName
                ? 'bg-[#e36488] text-white border border-white/40'
                : 'bg-[#5aa66c] text-[#0f1612]'
            }`}
          >
            {snap.nearCompanionName ? <Heart className="w-3.5 h-3.5 fill-white" /> : <Package className="w-3.5 h-3.5" />}
            <span>{snap.nearInteractLabel} (E)</span>
          </button>
        )}
        {snap.nearVehicle && !snap.inVehicle && (
          <button type="button" onClick={onVehicleToggle} className="flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-[#4b8bbe] text-white rounded cursor-pointer shadow">
            <Car className="w-3.5 h-3.5" /><span>যানবাহন চালান (F)</span>
          </button>
        )}
        {snap.isHealing && (
          <div className="w-36 bg-[#111613]/92 border border-white/15 rounded p-1.5">
            <div className="text-[10px] text-[#edf0ec] text-center mb-1">
              {snap.healKind === 'bandage' ? 'ব্যান্ডেজ...' : 'মেডকিট...'}
            </div>
            <div className="h-1 bg-white/15 rounded overflow-hidden">
              <div className="h-full bg-[#5aa66c]" style={{ width: `${Math.round(snap.healProgress * 100)}%` }} />
            </div>
          </div>
        )}
        {!snap.pointerLocked && !touchEnabled && (
          <button type="button" onClick={onLockPointer} className="px-2.5 py-0.5 text-[10px] text-[#c7cfc9] bg-[#111613]/82 border border-white/12 rounded cursor-pointer">
            মাউস লক করুন (ড্র্যাগেও ঘুরবে)
          </button>
        )}
      </div>

      {/* Bottom-CENTER Slim Combined Vitals + Weapon Strip (Leaves BOTH Left & Right Thumb Zones 100% OPEN!) */}
      <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 pointer-events-auto max-w-[66%] sm:max-w-[72%]">
        {/* Compact Vitals */}
        <div className="bg-[#111613]/90 border border-white/15 rounded-md px-2 py-1 w-[136px] sm:w-[178px]">
          <div className="flex items-center justify-between text-[10px] mb-0.5 tabular-nums">
            <span className="flex items-center gap-1 text-[#edf0ec] font-bold">
              <HeartPulse className="w-3 h-3 text-[#5aa66c]" /> {snap.hp}
            </span>
            <span className="flex items-center gap-1 text-[#b7c0ba]">
              <Shield className="w-2.5 h-2.5 text-[#4b8bbe]" />{snap.armor}
            </span>
            {snap.isBleeding && (
              <span className="flex items-center text-[#dc4c3e] font-bold">
                <Droplets className="w-2.5 h-2.5" />
              </span>
            )}
          </div>
          <div className="h-1.5 w-full bg-white/12 rounded-sm overflow-hidden mb-1">
            <div className={`h-full ${snap.hp < 35 ? 'bg-[#dc4c3e]' : 'bg-[#5aa66c]'}`} style={{ width: `${Math.max(0, Math.min(100, snap.hp))}%` }} />
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => onHeal('bandage')} className="flex-1 py-0.5 text-[9px] bg-white/8 hover:bg-white/14 border border-white/12 rounded text-[#edf0ec] cursor-pointer tabular-nums">
              ব্যান্ড ({snap.bandages})
            </button>
            <button type="button" onClick={() => onHeal('medkit')} className="flex-1 py-0.5 text-[9px] bg-white/8 hover:bg-white/14 border border-white/12 rounded text-[#edf0ec] cursor-pointer tabular-nums">
              মেড ({snap.medkits})
            </button>
          </div>
        </div>

        {/* Desktop PTT/Ping shortcut chip */}
        <div className="hidden lg:flex items-center gap-1 bg-[#111613]/88 border border-white/15 rounded-md px-2 py-1.5 text-[10px]">
          <button type="button" onClick={onPing} className="flex items-center gap-1 px-1.5 py-0.5 bg-white/8 rounded text-[#edf0ec] cursor-pointer">
            <Flag className="w-3 h-3 text-[#dc4c3e]" /><span>পিং</span>
          </button>
          <button
            type="button"
            onMouseDown={() => onSetPtt(true)}
            onMouseUp={() => onSetPtt(false)}
            onMouseLeave={() => onSetPtt(false)}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded cursor-pointer ${snap.pttActive ? 'bg-[#d98a2b] text-[#111613]' : 'bg-white/8 text-[#edf0ec]'}`}
          >
            {snap.pttActive ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
            <span>ভয়েস</span>
          </button>
        </div>

        {/* Compact Weapon / Vehicle Readout */}
        <div className="bg-[#111613]/90 border border-white/15 rounded-md px-2 py-1 w-[148px] sm:w-[192px]">
          {snap.inVehicle ? (
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[9px] text-[#d98a2b] font-semibold">{snap.vehicleLabel ?? '৪x৪ জিপ'}</div>
                <div className="font-display text-lg font-bold text-[#edf0ec] leading-none tabular-nums">
                  {snap.vehicleSpeedKmh} <span className="text-[10px] text-[#a3aca6]">km/h</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {(snap.vehicleKind === 'helicopter' || snap.vehicleKind === 'plane') && (
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onPointerDown={() => onFlyVertical(1)}
                      onPointerUp={() => onFlyVertical(0)}
                      onPointerCancel={() => onFlyVertical(0)}
                      onPointerLeave={() => onFlyVertical(0)}
                      className="px-1.5 py-0.5 text-[9px] font-bold bg-[#4b8bbe] text-white rounded cursor-pointer touch-none flex items-center gap-0.5"
                      aria-label="উপরে উঠুন"
                    >
                      <ChevronUp className="w-3 h-3" /><span>উপরে</span>
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => onFlyVertical(-1)}
                      onPointerUp={() => onFlyVertical(0)}
                      onPointerCancel={() => onFlyVertical(0)}
                      onPointerLeave={() => onFlyVertical(0)}
                      className="px-1.5 py-0.5 text-[9px] font-bold bg-[#2f4b63] text-white rounded cursor-pointer touch-none flex items-center gap-0.5"
                      aria-label="নিচে নামুন"
                    >
                      <ChevronDown className="w-3 h-3" /><span>নিচে</span>
                    </button>
                  </div>
                )}
                {snap.vehicleKind !== 'boat' &&
                  snap.vehicleKind !== 'helicopter' &&
                  snap.vehicleKind !== 'plane' &&
                  onVehicleHorn && (
                    <button
                      type="button"
                      onClick={onVehicleHorn}
                      className="px-2 py-1.5 text-[10px] font-bold bg-[#d98a2b] hover:bg-[#e59a3e] rounded text-[#111613] cursor-pointer"
                      title="হর্ন বাজান (H)"
                    >
                      হর্ন
                    </button>
                  )}
                <button type="button" onClick={onVehicleToggle} className="px-2.5 py-1.5 text-[10px] font-bold bg-[#dc4c3e] rounded text-white cursor-pointer">
                  নামুন
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between leading-none mb-1">
                <span className="font-display text-[11px] font-bold text-[#edf0ec]">{snap.weaponName}</span>
                <span className="font-display tabular-nums text-xs font-bold text-[#d98a2b]">
                  {snap.ammoInMag}<span className="text-[10px] text-[#a3aca6]">/{snap.reserveAmmo}</span>
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {WEAPON_ORDER.map((wid) => (
                  <button
                    key={wid}
                    type="button"
                    onClick={() => onSelectWeapon(wid)}
                    className={`py-0.5 text-[9px] font-display font-bold rounded border cursor-pointer ${
                      snap.weaponId === wid ? 'bg-[#d98a2b] text-[#111613] border-[#d98a2b]' : 'bg-white/6 text-[#b7c0ba] border-white/10'
                    }`}
                  >
                    {WEAPONS[wid].name.split('-')[0]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TOUCH CONTROLS (Multi-touch Pointer Events — works seamlessly on mobile & mouse!) */}
      {touchEnabled && snap.inVehicle && (
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* Steering Left / Right */}
          <div className="pointer-events-auto absolute left-3 bottom-3 flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => onTouchInput({ moveX: -1 })}
              onPointerUp={() => onTouchInput({ moveX: 0 })}
              onPointerCancel={() => onTouchInput({ moveX: 0 })}
              onPointerLeave={() => onTouchInput({ moveX: 0 })}
              className="w-13 h-13 sm:w-15 sm:h-15 rounded-full bg-[#111613]/82 border-2 border-white/30 text-white flex items-center justify-center touch-none active:bg-[#d98a2b]/60"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput({ moveX: 1 })}
              onPointerUp={() => onTouchInput({ moveX: 0 })}
              onPointerCancel={() => onTouchInput({ moveX: 0 })}
              onPointerLeave={() => onTouchInput({ moveX: 0 })}
              className="w-13 h-13 sm:w-15 sm:h-15 rounded-full bg-[#111613]/82 border-2 border-white/30 text-white flex items-center justify-center touch-none active:bg-[#d98a2b]/60"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
          {/* Brake / Gas */}
          <div className="pointer-events-auto absolute right-3 bottom-3 flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => onTouchInput({ moveZ: 1 })}
              onPointerUp={() => onTouchInput({ moveZ: 0 })}
              onPointerCancel={() => onTouchInput({ moveZ: 0 })}
              onPointerLeave={() => onTouchInput({ moveZ: 0 })}
              className="w-12 h-13 sm:w-14 sm:h-15 rounded-xl bg-[#dc4c3e]/80 border-2 border-white/30 text-white text-[11px] font-bold flex items-center justify-center touch-none"
            >
              ব্রেক
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchInput({ moveZ: -1 })}
              onPointerUp={() => onTouchInput({ moveZ: 0 })}
              onPointerCancel={() => onTouchInput({ moveZ: 0 })}
              onPointerLeave={() => onTouchInput({ moveZ: 0 })}
              className="w-13 h-16 sm:w-15 sm:h-18 rounded-xl bg-[#5aa66c]/85 border-2 border-white/30 text-white text-[11px] font-bold flex items-center justify-center touch-none"
            >
              গ্যাস
            </button>
          </div>
        </div>
      )}

      {touchEnabled && !snap.inVehicle && (
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* Forgiving Multi-Touch Joystick Hitbox + Live Moving Thumb Knob */}
          <div
            onPointerDown={handleJoyDown}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyUp}
            onPointerCancel={handleJoyUp}
            className="pointer-events-auto absolute flex items-center justify-center touch-none cursor-pointer"
            style={{
              left: `${jCfg.xPct}%`,
              top: `${jCfg.yPct}%`,
              width: '148px',
              height: '148px',
              transform: `translate(-50%, -50%) scale(${jCfg.scale})`,
              opacity: jCfg.opacity,
            }}
          >
            <div
              ref={joyRingRef}
              className={`relative w-[108px] h-[108px] rounded-full border-2 flex items-center justify-center transition-colors ${
                joySprintGlow ? 'bg-[#d98a2b]/18 border-[#d98a2b]/85' : 'bg-black/38 border-white/30'
              }`}
            >
              {/* Sprint lock chevron at top edge */}
              <ChevronUp
                className={`absolute -top-5 w-5 h-5 transition-colors ${
                  joySprintGlow ? 'text-[#d98a2b]' : 'text-white/40'
                }`}
              />
              {/* Directional ticks */}
              <span className="absolute top-1.5 w-1 h-1 rounded-full bg-white/45" />
              <span className="absolute bottom-1.5 w-1 h-1 rounded-full bg-white/45" />
              <span className="absolute left-1.5 w-1 h-1 rounded-full bg-white/45" />
              <span className="absolute right-1.5 w-1 h-1 rounded-full bg-white/45" />
              {/* Live Moving Thumb Knob */}
              <div
                ref={joyKnobRef}
                className={`w-11 h-11 rounded-full border-2 shadow-md transition-colors ${
                  joySprintGlow ? 'bg-[#d98a2b]/75 border-white' : 'bg-white/35 border-white/70'
                }`}
              />
            </div>
          </div>

          {/* Sprint Toggle */}
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); onToggleSprint(); }}
            className={`pointer-events-auto absolute rounded-full border flex flex-col items-center justify-center touch-none cursor-pointer ${
              snap.isSprinting ? 'bg-[#d98a2b] border-white text-[#111613]' : 'bg-[#111613]/82 border-white/25 text-[#d98a2b]'
            }`}
            style={{
              left: `${spCfg.xPct}%`,
              top: `${spCfg.yPct}%`,
              width: '44px',
              height: '44px',
              transform: `translate(-50%, -50%) scale(${spCfg.scale})`,
              opacity: spCfg.opacity,
            }}
            aria-label="দৌড়"
          >
            <Zap className="w-4 h-4" />
          </button>

          {/* Fire (with drag-to-aim!) */}
          <button
            type="button"
            onPointerDown={handleFireDown}
            onPointerMove={handleFireMove}
            onPointerUp={handleFireUp}
            onPointerCancel={handleFireUp}
            className="pointer-events-auto absolute rounded-full bg-[#dc4c3e]/88 active:bg-[#ef5f52] border-2 border-white/50 text-white flex items-center justify-center text-xs font-bold shadow-lg touch-none cursor-pointer"
            style={{
              left: `${fCfg.xPct}%`,
              top: `${fCfg.yPct}%`,
              width: '72px',
              height: '72px',
              transform: `translate(-50%, -50%) scale(${fCfg.scale})`,
              opacity: fCfg.opacity,
            }}
          >
            ফায়ার
          </button>

          {/* ADS Toggle */}
          <button
            type="button"
            onPointerDown={handleToggleAds}
            className={`pointer-events-auto absolute rounded-full border-2 flex items-center justify-center touch-none cursor-pointer ${
              snap.isAds ? 'bg-[#d98a2b] border-white text-[#111613]' : 'bg-[#111613]/84 border-white/30 text-white'
            }`}
            style={{
              left: `${aCfg.xPct}%`,
              top: `${aCfg.yPct}%`,
              width: '50px',
              height: '50px',
              transform: `translate(-50%, -50%) scale(${aCfg.scale})`,
              opacity: aCfg.opacity,
            }}
            aria-label="এইম"
          >
            <Crosshair className="w-5 h-5" />
          </button>

          {/* Jump */}
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); onJump(); }}
            className="pointer-events-auto absolute rounded-full bg-[#111613]/84 active:bg-white/25 border border-white/30 text-white flex items-center justify-center touch-none cursor-pointer"
            style={{
              left: `${jmpCfg.xPct}%`,
              top: `${jmpCfg.yPct}%`,
              width: '48px',
              height: '48px',
              transform: `translate(-50%, -50%) scale(${jmpCfg.scale})`,
              opacity: jmpCfg.opacity,
            }}
            aria-label="লাফ"
          >
            <ArrowUp className="w-5 h-5" />
          </button>

          {/* Crouch Toggle */}
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); onToggleCrouch(); }}
            className={`pointer-events-auto absolute rounded-full border flex items-center justify-center touch-none cursor-pointer ${
              snap.isCrouching ? 'bg-[#d98a2b] border-white text-[#111613]' : 'bg-[#111613]/84 border-white/30 text-white'
            }`}
            style={{
              left: `${crCfg.xPct}%`,
              top: `${crCfg.yPct}%`,
              width: '46px',
              height: '46px',
              transform: `translate(-50%, -50%) scale(${crCfg.scale})`,
              opacity: crCfg.opacity,
            }}
            aria-label="বসুন"
          >
            <ArrowDown className="w-5 h-5" />
          </button>

          {/* Reload */}
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); onReload(); }}
            className="pointer-events-auto absolute rounded-full bg-[#111613]/84 active:bg-white/25 border border-white/25 text-white flex items-center justify-center touch-none cursor-pointer"
            style={{
              left: `${rCfg.xPct}%`,
              top: `${rCfg.yPct}%`,
              width: '44px',
              height: '44px',
              transform: `translate(-50%, -50%) scale(${rCfg.scale})`,
              opacity: rCfg.opacity,
            }}
            aria-label="রিলোড"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {/* Drive */}
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); onVehicleToggle(); }}
            className={`pointer-events-auto absolute rounded-full border flex items-center justify-center touch-none cursor-pointer ${
              snap.nearVehicle ? 'bg-[#4b8bbe] border-white text-white' : 'bg-[#111613]/78 border-white/20 text-[#4b8bbe]'
            }`}
            style={{
              left: `${dCfg.xPct}%`,
              top: `${dCfg.yPct}%`,
              width: '44px',
              height: '44px',
              transform: `translate(-50%, -50%) scale(${dCfg.scale})`,
              opacity: dCfg.opacity,
            }}
            aria-label="গাড়ি"
          >
            <Car className="w-4 h-4" />
          </button>

          {/* Ping */}
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); onPing(); }}
            className="pointer-events-auto absolute rounded-full bg-[#111613]/82 border border-white/25 text-[#dc4c3e] flex items-center justify-center touch-none cursor-pointer"
            style={{
              left: `${pCfg.xPct}%`,
              top: `${pCfg.yPct}%`,
              width: '42px',
              height: '42px',
              transform: `translate(-50%, -50%) scale(${pCfg.scale})`,
              opacity: pCfg.opacity,
            }}
            aria-label="পিং"
          >
            <Flag className="w-4 h-4" />
          </button>

          {/* Heal */}
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); onHeal('bandage'); }}
            className="pointer-events-auto absolute rounded-full bg-[#111613]/82 border border-white/25 text-[#5aa66c] flex items-center justify-center touch-none cursor-pointer"
            style={{
              left: `${hCfg.xPct}%`,
              top: `${hCfg.yPct}%`,
              width: '42px',
              height: '42px',
              transform: `translate(-50%, -50%) scale(${hCfg.scale})`,
              opacity: hCfg.opacity,
            }}
            aria-label="হিল"
          >
            <HeartPulse className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

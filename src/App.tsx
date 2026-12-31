import { useEffect, useRef, useState } from 'react';
import { BlueprintHub } from './components/BlueprintHub';
import { CustomRoomModal } from './components/CustomRoomModal';
import { GameHud } from './components/GameHud';
import { HudCustomizer } from './components/HudCustomizer';
import { SettingsModal } from './components/SettingsModal';
import { SplashScreen } from './components/SplashScreen';
import { TopBar } from './components/TopBar';
import { ViceCityModals } from './components/ViceCityModals';
import { DEFAULT_HUD_LAYOUT, DEFAULT_SETTINGS } from './game/constants';
import { BattleRoyaleEngine } from './game/engine';
import { MultiplayerClient } from './game/multiplayer';
import {
  AppView,
  CharacterId,
  CustomHudLayout,
  GameMode,
  GameSettings,
  HudButtonId,
  HudSnapshot,
  MapId,
  RoomState,
  TouchInput,
  WeaponId,
} from './game/types';

const SETTINGS_KEY = 'anomah_war_settings_v1';
const CHAR_KEY = 'anomah_war_character_v1';
const HUD_LAYOUT_KEY = 'anomah_war_hud_layout_v2';

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function loadSavedCharacter(): CharacterId {
  try {
    const raw = localStorage.getItem(CHAR_KEY) as CharacterId | null;
    if (raw === 'ranger' || raw === 'desert_fox' || raw === 'arctic' || raw === 'striker') {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'ranger';
}

function loadSavedHudLayout(): CustomHudLayout {
  const merged: CustomHudLayout = { ...DEFAULT_HUD_LAYOUT };
  try {
    const raw = localStorage.getItem(HUD_LAYOUT_KEY);
    if (!raw) return merged;
    const parsed = JSON.parse(raw) as Partial<CustomHudLayout>;
    (Object.keys(DEFAULT_HUD_LAYOUT) as HudButtonId[]).forEach((id) => {
      if (parsed[id]) {
        merged[id] = { ...DEFAULT_HUD_LAYOUT[id], ...parsed[id] };
      }
    });
  } catch {
    // ignore
  }
  return merged;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BattleRoyaleEngine | null>(null);

  const [view, setView] = useState<AppView>('game');
  const [snap, setSnap] = useState<HudSnapshot | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [customRoomOpen, setCustomRoomOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [loadState, setLoadState] = useState<{ percent: number; label: string }>({
    percent: 4,
    label: 'Anomah War ইঞ্জিন চালু হচ্ছে...',
  });
  const [mpRoom, setMpRoom] = useState<RoomState | null>(null);
  const [mpPlayerId, setMpPlayerId] = useState<string | null>(null);
  const [mpError, setMpError] = useState<string | null>(null);
  const [initialRoomCode, setInitialRoomCode] = useState('');
  const mpRef = useRef<MultiplayerClient | null>(null);
  const [settings, setSettings] = useState<GameSettings>(loadSavedSettings);
  const [characterId, setCharacterId] = useState<CharacterId>(loadSavedCharacter);
  const [hudLayout, setHudLayout] = useState<CustomHudLayout>(loadSavedHudLayout);
  const [matchmakingActive, setMatchmakingActive] = useState(false);
  const [matchmakingSeconds, setMatchmakingSeconds] = useState(2);
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  );
  const [touchEnabled, setTouchEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      Math.min(window.innerWidth, window.innerHeight) <= 640
    );
  });

  // Automatically present both Lobby & Gameplay in true horizontal Landscape on portrait viewports
  const rotatedStage = view === 'game' && isPortrait;

  useEffect(() => {
    const onResize = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new BattleRoyaleEngine(
      el,
      (nextSnap) => setSnap(nextSnap),
      () => setContextLost(true),
      (percent, label) => setLoadState({ percent, label }),
    );
    engine.applySettings(settings);
    engine.setCharacter(characterId);
    engine.setRotatedViewport(view === 'game' && window.innerHeight > window.innerWidth);
    engineRef.current = engine;

    const mp = new MultiplayerClient({
      onError: (msg) => setMpError(msg),
      onRoomUpdate: (room, pid) => {
        setMpRoom(room);
        setMpPlayerId(pid);
      },
      onMatchStarted: (room, spawn) => {
        const me = room.members.find((m) => m.id === mp.playerId);
        setCustomRoomOpen(false);
        setView('game');
        engine.startMultiplayerMatch({
          mapId: room.mapId,
          localTeam: me?.team ?? 0,
          includeBots: room.includeBots,
          targetKills: room.targetKills,
          spawn,
        });
      },
      onReturnedLobby: () => {
        engine.returnToLobby();
      },
      onRemoteState: (st) => engine.updateRemotePlayer(st),
      onPlayerLeft: (id) => engine.removeRemotePlayer(id),
      onRemoteFire: (data) => engine.spawnRemoteTracer(data),
      onYouWereHit: (d) => engine.handleLocalHit(d.hp, d.fromName, d.isHeadshot),
      onPlayerKilled: (d) => engine.handleRemoteKill(d),
      onPlayerRespawned: (d) => engine.handleRemoteRespawn(d.id, d.spawn),
      onMatchEnded: (winner) => engine.handleMultiplayerMatchEnd(winner),
    });
    engine.setMultiplayerClient(mp);
    mpRef.current = mp;

    // Auto-open Custom Room join screen if opened via friend's ?room=XXXX invite link
    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('room');
    if (inviteCode) {
      setInitialRoomCode(inviteCode.toUpperCase().slice(0, 8));
      setCustomRoomOpen(true);
    }

    return () => {
      mp.dispose();
      mpRef.current = null;
      engine.setMultiplayerClient(null);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setPaused(view === 'blueprint' || customizerOpen || customRoomOpen);
  }, [view, customizerOpen, customRoomOpen]);

  // Keep Three.js camera aspect & drag direction synced whenever landscape rotation toggles
  useEffect(() => {
    engineRef.current?.setRotatedViewport(rotatedStage);
    const id = window.setTimeout(() => {
      engineRef.current?.resize();
    }, 60);
    return () => window.clearTimeout(id);
  }, [rotatedStage, view]);

  // Brief Solo/Duo/Squad matchmaking countdown before deployment
  useEffect(() => {
    if (!matchmakingActive) return;
    if (matchmakingSeconds <= 0) {
      setMatchmakingActive(false);
      engineRef.current?.startMatch();
      return;
    }
    const timer = window.setTimeout(() => {
      setMatchmakingSeconds((s) => s - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [matchmakingActive, matchmakingSeconds]);

  const handleRequestLandscape = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      const orient = screen.orientation as unknown as { lock?: (mode: string) => Promise<void> };
      if (orient && typeof orient.lock === 'function') {
        await orient.lock('landscape');
      }
    } catch {
      // Browser/iframe may restrict fullscreen/orientation lock; rotated stage stays active automatically
    }
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    engineRef.current?.applySettings(next);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSetCharacter = (id: CharacterId) => {
    setCharacterId(id);
    engineRef.current?.setCharacter(id);
    try {
      localStorage.setItem(CHAR_KEY, id);
    } catch {
      // ignore
    }
  };

  const handleUpdateHudLayout = (next: CustomHudLayout) => {
    setHudLayout(next);
    try {
      localStorage.setItem(HUD_LAYOUT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleBeginMatchmaking = () => {
    setMatchmakingSeconds(2);
    setMatchmakingActive(true);
  };

  const handleInstantDeploy = () => {
    setMatchmakingActive(false);
    engineRef.current?.startMatch();
  };

  const handlePrimaryAction = () => {
    if (view === 'blueprint') {
      setView('game');
      return;
    }
    if (snap?.phase === 'playing') {
      engineRef.current?.returnToLobby();
    } else {
      handleBeginMatchmaking();
    }
  };

  // Full-screen rotated landscape container style for portrait devices
  const gameStageClass = rotatedStage
    ? 'fixed left-1/2 top-1/2 overflow-hidden bg-[#111613]'
    : 'relative flex-1 min-h-0 overflow-hidden bg-[#111613]';

  const gameStageStyle: React.CSSProperties | undefined = rotatedStage
    ? {
        width: '100dvh',
        height: '100dvw',
        transform: 'translate(-50%, -50%) rotate(90deg)',
        transformOrigin: 'center center',
      }
    : undefined;

  return (
    <div className="h-[100dvh] w-[100dvw] flex flex-col bg-[#111613] text-[#edf0ec] overflow-hidden">
      {/* Show website TopBar only in Blueprint documentation view — full-screen 3D Lobby & Gameplay get 100% of the screen! */}
      {view === 'blueprint' && (
        <TopBar
          view={view}
          phase={snap?.phase ?? 'lobby'}
          onChangeView={setView}
          onPrimaryAction={handlePrimaryAction}
        />
      )}

      {view === 'blueprint' && (
        <main className="relative flex-1 min-h-0 overflow-hidden">
          <BlueprintHub />
        </main>
      )}

      {/* Keep single Three.js canvas mounted & rendered inside true landscape stage */}
      <main
        className={`${gameStageClass} ${view === 'game' ? 'block' : 'hidden'}`}
        style={gameStageStyle}
      >
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {view === 'game' && contextLost && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-[#111613]">
            <div className="max-w-md bg-[#161c18] border border-white/15 rounded-md p-6 text-center space-y-4">
              <h2 className="font-display text-xl font-bold text-[#edf0ec]">
                থ্রিডি গ্রাফিক্স রেন্ডারিং বন্ধ হয়ে গেছে
              </h2>
              <p className="text-sm text-[#c0c8c2]">
                পুনরায় লোড করুন অথবা অফলাইন নেটওয়ার্ক ব্লুপ্রিন্ট দেখুন।
              </p>
              <button
                type="button"
                onClick={() => setView('blueprint')}
                className="px-4 py-2 text-sm font-semibold text-[#111613] bg-[#d98a2b] rounded-md cursor-pointer"
              >
                ব্লুপ্রিন্ট খুলুন
              </button>
            </div>
          </div>
        )}

        {view === 'game' && !contextLost && snap && (
          <GameHud
            snap={snap}
            characterId={characterId}
            touchEnabled={touchEnabled}
            hudLayout={hudLayout}
            matchmakingActive={matchmakingActive}
            matchmakingSeconds={matchmakingSeconds}
            rotatedStage={rotatedStage}
            onRequestLandscape={() => void handleRequestLandscape()}
            onToggleTouch={() => setTouchEnabled((t) => !t)}
            onStartMatch={handleBeginMatchmaking}
            onCancelMatchmaking={() => setMatchmakingActive(false)}
            onInstantDeploy={handleInstantDeploy}
            onReturnLobby={() => engineRef.current?.returnToLobby()}
            onSetMode={(m: GameMode) => engineRef.current?.setMode(m)}
            onSetMap={(mapId: MapId) => engineRef.current?.setMap(mapId)}
            onSetCharacter={handleSetCharacter}
            onSetBotCount={(n: number) => engineRef.current?.setBotCount(n)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenHudCustomizer={() => setCustomizerOpen(true)}
            onOpenCustomRoom={() => setCustomRoomOpen(true)}
            onOpenBlueprint={() => setView('blueprint')}
            onSelectWeapon={(id: WeaponId) => engineRef.current?.selectWeapon(id)}
            onReload={() => engineRef.current?.triggerReload()}
            onHeal={(k) => engineRef.current?.triggerHeal(k)}
            onVehicleToggle={() => engineRef.current?.triggerVehicleToggle()}
            onLoot={() => engineRef.current?.triggerLoot()}
            onPing={() => engineRef.current?.triggerPing('enemy')}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onSetPtt={(a: boolean) => engineRef.current?.setPtt(a)}
            onTouchInput={(partial: Partial<TouchInput>) => engineRef.current?.setTouchInput(partial)}
            onAddTouchLook={(dx: number, dy: number) => engineRef.current?.addTouchLook(dx, dy)}
            onJump={() => engineRef.current?.triggerJump()}
            onToggleCrouch={() => engineRef.current?.toggleCrouch()}
            onToggleSprint={() => engineRef.current?.toggleSprint()}
            onLobbyYaw={(delta: number) => engineRef.current?.addLobbyYaw(delta)}
            onLockPointer={() => engineRef.current?.requestPointerLock()}
            onAdvanceStory={() => engineRef.current?.advanceStory()}
            onExitStory={() => engineRef.current?.exitStory()}
            onFlyVertical={(dir) => engineRef.current?.setFlyVerticalInput(dir)}
          />
        )}

        {view === 'game' && !contextLost && snap && snap.isViceCity && snap.phase === 'playing' && !snap.storyActive && !snap.maternityCutsceneActive && (
          <>
            <div className="absolute left-3 bottom-3 z-30 flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={() => engineRef.current?.toggleHolster()}
                className={`px-2.5 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer backdrop-blur-sm ${
                  snap.weaponHolstered
                    ? 'bg-[#141d17]/85 border-emerald-400/35 text-emerald-200'
                    : 'bg-amber-500/90 border-amber-300 text-[#111613]'
                }`}
              >
                {snap.weaponHolstered ? 'হাত খালি (G)' : 'অস্ত্র রাখুন (G)'}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setPhoneOpen(!snap.phoneOpen)}
                className="px-2.5 py-1.5 rounded-md border border-cyan-400/35 bg-[#0f1d24]/85 text-cyan-200 text-[11px] font-semibold cursor-pointer backdrop-blur-sm"
              >
                {(snap.ownedPhoneTier ?? 0) > 0 ? 'ফোন (M)' : 'ফোন (দোকানে কিনুন)'}
              </button>
              <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-black/55 border border-white/15 text-[10px] text-[#e2ebe5] backdrop-blur-sm tabular-nums">
                <span className="text-amber-300">পকেট ৳{(snap.carriedCash ?? 0).toLocaleString()}/{(snap.pocketCap ?? 1000).toLocaleString()}</span>
                <span className="text-rose-300">ইনজুরি {snap.injuryPct ?? 0}%</span>
                <span className="text-emerald-300">এনার্জি {snap.energyPct ?? 100}%</span>
                {snap.ambulanceActive && <span className="text-red-400 font-bold animate-pulse">অ্যাম্বুলেন্স আসছে</span>}
              </div>
            </div>
          </>
        )}

        {view === 'game' && !contextLost && snap && snap.isViceCity && (
          <ViceCityModals
            snap={snap}
            onCloseModal={() => engineRef.current?.closeViceModal()}
            onClosePhone={() => engineRef.current?.setPhoneOpen(false)}
            onOpenBankAccount={(n, p, d) => engineRef.current?.openBankAccount(n, p, d) ?? false}
            onBankDeposit={(a, s) => engineRef.current?.bankDeposit(a, s) ?? false}
            onBankWithdraw={(a, p) => engineRef.current?.bankWithdraw(a, p) ?? false}
            onSafeDeposit={(a) => engineRef.current?.safeDeposit(a) ?? false}
            onSafeWithdraw={(a) => engineRef.current?.safeWithdraw(a) ?? false}
            onBuyPhone={(t) => engineRef.current?.buyPhone(t) ?? false}
            onBuyWalletUpgrade={(l) => engineRef.current?.buyWalletUpgrade(l) ?? false}
            onBuyGun={(w, t) => engineRef.current?.buyGun(w, t) ?? false}
            onBuyAmmo={(w) => engineRef.current?.buyAmmo(w) ?? false}
            onHealAtHospital={() => engineRef.current?.healAtHospital() ?? false}
            onStartMaternityCutscene={() => engineRef.current?.startMaternityCutscene()}
            onExitMaternityCutscene={() => engineRef.current?.exitMaternityCutscene()}
            onCallService={(s) => engineRef.current?.callEmergencyService(s)}
            onExportBackup={() => engineRef.current?.exportSaveBackupString() ?? ''}
            onImportBackup={(c) => engineRef.current?.importSaveBackupString(c) ?? false}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            settings={settings}
            onChange={handleUpdateSettings}
            onOpenHudCustomizer={() => setCustomizerOpen(true)}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {customizerOpen && (
          <HudCustomizer
            layout={hudLayout}
            rotated={rotatedStage}
            onChange={handleUpdateHudLayout}
            onClose={() => setCustomizerOpen(false)}
          />
        )}

        {mpRef.current && (
          <CustomRoomModal
            open={customRoomOpen}
            onClose={() => setCustomRoomOpen(false)}
            mp={mpRef.current}
            room={mpRoom}
            playerId={mpPlayerId}
            characterId={characterId}
            defaultMapId={snap?.mapId ?? 'rooppur'}
            initialJoinCode={initialRoomCode}
            errorMsg={mpError}
            onClearError={() => setMpError(null)}
          />
        )}

        {showSplash && (
          <SplashScreen
            progress={loadState.percent}
            statusText={loadState.label}
            ready={(loadState.percent >= 100 && Boolean(snap)) || contextLost}
            onFinish={() => setShowSplash(false)}
          />
        )}
      </main>
    </div>
  );
}

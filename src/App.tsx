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
const HUD_LAYOUT_KEY = 'anomah_war_hud_layout_v3';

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
      const rootEl = document.documentElement as HTMLElement & {
        requestFullscreen?: (opts?: { navigationUI?: 'hide' | 'show' | 'auto' }) => Promise<void>;
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (typeof rootEl.requestFullscreen === 'function') {
          await rootEl.requestFullscreen({ navigationUI: 'hide' });
        } else if (typeof rootEl.webkitRequestFullscreen === 'function') {
          await rootEl.webkitRequestFullscreen();
        }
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
    if (touchEnabled || isPortrait) {
      void handleRequestLandscape();
    }
    setMatchmakingSeconds(2);
    setMatchmakingActive(true);
  };

  const handleInstantDeploy = () => {
    if (touchEnabled || isPortrait) {
      void handleRequestLandscape();
    }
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
            onToggleHolster={() => engineRef.current?.toggleHolster()}
            onTogglePhone={() => engineRef.current?.setPhoneOpen(!snap.phoneOpen)}
            onLetCompanionInside={() => engineRef.current?.letInvitedCompanionInside()}
            onRelocateCompanionHere={() => engineRef.current?.relocateInvitedCompanionHere()}
            onStartSuiteGather={() => engineRef.current?.startSuiteGatherSequence()}
            onChooseSuiteFirstShower={(who) => engineRef.current?.chooseSuiteFirstShower(who)}
            onCycleSuiteSofaLine={() => engineRef.current?.cycleSuiteSofaLine()}
            onSelectSuiteOutfit={(idx) => engineRef.current?.selectSuiteOutfit(idx)}
            onAdvanceSuiteGather={() => engineRef.current?.advanceSuiteGatherStage()}
            onExitSuiteGather={() => engineRef.current?.exitSuiteGather(false)}
            onVehicleHorn={() => engineRef.current?.triggerVehicleHorn()}
          />
        )}

        {view === 'game' && !contextLost && snap && snap.isViceCity && snap.homeActivity && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-40 flex justify-center px-3">
            <div className="pointer-events-auto w-full max-w-md bg-[#111613]/88 border border-[#d98a2b]/55 rounded-xl px-4 py-2.5 backdrop-blur-md shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#f4d08c] truncate">
                  {snap.homeActivityLabel}
                </div>
                <button
                  type="button"
                  onClick={() => engineRef.current?.exitHomeActivity(false)}
                  className="shrink-0 px-2.5 py-1 text-[10px] font-bold bg-white/10 hover:bg-white/20 border border-white/20 rounded-md text-[#edf0ec] cursor-pointer"
                >
                  শেষ করুন
                </button>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#d98a2b] via-[#f5c77e] to-[#4ade80] transition-all duration-150"
                  style={{ width: `${snap.homeActivityProgressPct ?? 0}%` }}
                />
              </div>
            </div>
          </div>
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
            onBookHotelSuite={(r) => engineRef.current?.bookHotelSuite(r) ?? false}
            onSelectHotelFloor={(f) => engineRef.current?.selectHotelFloor(f)}
            onStartCompanionCall={(id) => engineRef.current?.startCompanionCall(id)}
            onSendCompanionOffer={(amt) => engineRef.current?.sendCompanionHaggleOffer(amt)}
            onAcceptCompanionAsk={() => engineRef.current?.acceptCompanionCurrentAsk()}
            onSetCompanionDoor={(k) => engineRef.current?.setCompanionTargetDoor(k)}
            onPayCompanion={(m) => engineRef.current?.confirmCompanionPayAndCome(m) ?? false}
            onRelocateCompanionHere={() => engineRef.current?.relocateInvitedCompanionHere()}
            onLetCompanionInside={() => engineRef.current?.letInvitedCompanionInside()}
            onResetCompanionInvite={() => engineRef.current?.resetCompanionInvite()}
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

import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { BookOpen, Compass, Store, Trophy } from 'lucide-react';
import { ArenaCoopLobbyModal } from './components/ArenaCoopLobbyModal';
import { ArenaUpgradeModal } from './components/ArenaUpgradeModal';
import { BestiaryPanel } from './components/BestiaryPanel';
import { BossRewardModal } from './components/BossRewardModal';
import { ControlLayoutEditor } from './components/ControlLayoutEditor';
import { DisplaySettingsModal } from './components/DisplaySettingsModal';
import { GameHud } from './components/GameHud';
import { LoadingTipsOverlay } from './components/GameplayTipsLayer';
import { LevelUpModal } from './components/LevelUpModal';
import { GameOverModal, PauseModal } from './components/PauseAndGameOverModal';
import { OfflineIndicator, PWAUpdateBanner } from './components/PWAInstallUI';
import { RankingPanel } from './components/RankingPanel';
import { ShopPanel, type ShopSection } from './components/ShopPanel';
import { SkillTreeModal } from './components/SkillTreeModal';
import { StoryChaptersModal } from './components/StoryChaptersModal';
import { StoryDialogueModal } from './components/StoryDialogueModal';
import { StoryPokeballModal } from './components/StoryPokeballModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TowerDefenseHud } from './components/TowerDefenseHud';
import {
  applyTesterFullUnlocks,
  auth,
  getEmailNickname,
  isTesterFullUnlockUser,
  loadAndSyncCloudProfile,
  saveCloudProfile,
  signInWithGoogle,
  signOutPlayer,
  submitPvpVictoryEntry,
  submitRankingEntry,
  subscribePublicArenaRankings,
  subscribePublicPvpRankings,
  subscribePublicRankings,
  subscribePublicTdRankings,
} from './firebase';
import { soundEngine } from './game/audio';
import { arenaCoopClient } from './game/coopClient';
import type {
  CoopPlayerProfile,
  CoopRoomMode,
  CoopRoomState,
  CoopSpawnAssignment,
} from './game/coopTypes';
import { MAX_GAME_WAVE, STARTERS } from './game/constants';
import {
  DisplaySettings,
  loadDisplaySettings,
  resolveStageRotation,
  saveDisplaySettings,
} from './game/displaySettings';
import { DungeonWaveEngine } from './game/engine';
import { AppLanguage, I18nProvider, translateString } from './game/i18n';
import { warmEssentialOfflineAssetsQuietly } from './game/offlineCache';
import type { SkillTreeNodeId, SkillTreePayload } from './game/skillTree';
import { spriteCollab } from './game/spriteLoader';
import {
  DEFAULT_PROGRESS,
  type GachaRollOutcome,
  buyGuildUpgrade,
  clearEquippedSkin,
  convertScoreToCoins,
  loadProgress,
  recordRunResult,
  resolveStarterVisual,
  rollGacha,
  saveProgress,
  unlockOrEquipSkin,
  unlockOrSelectStarter,
  unlockOrToggleShiny,
} from './game/storage';
import { TD_BASE_EGG_HP, TD_EGG_ACTION_COST, TD_STARTING_GOLD } from './game/tdConstants';
import { TowerDefenseEngine } from './game/tdEngine';
import {
  ArenaUpgradeId,
  ArenaUpgradePayload,
  BossAttributeChoice,
  BossRewardPayload,
  GachaBannerId,
  GameDifficulty,
  GameMode,
  GameState,
  GuildUpgradeId,
  HudSnapshot,
  LevelUpChoice,
  PlayerProgress,
  PokemonTypeId,
  PvpVictoryEntry,
  RankingEntry,
  RunSummary,
  StarterId,
  StoryDialoguePayload,
  TdHudSnapshot,
} from './game/types';

type SideTab = 'shop' | 'ranking' | 'bestiary';
type MobileTab = 'play' | 'shop' | 'ranking' | 'bestiary';

const INITIAL_TD_HUD: TdHudSnapshot = {
  wave: 1,
  maxWave: MAX_GAME_WAVE,
  eggHp: TD_BASE_EGG_HP,
  maxEggHp: TD_BASE_EGG_HP,
  eggShield: 0,
  tdGold: TD_STARTING_GOLD,
  score: 0,
  koCount: 0,
  bossesDefeated: 0,
  coinsRun: 0,
  elapsedSec: 0,
  waveActive: false,
  enemiesRemaining: 0,
  autoWave: false,
  speedMultiplier: 1,
  placingStarterId: null,
  hasPlacementPreview: false,
  placementPreviewValid: false,
  selectedTower: null,
  unlockedStarters: ['pikachu', 'charmander', 'bulbasaur', 'squirtle'],
  activeBoss: null,
  waveModifierHint: null,
  eggActionCooldownRatio: 1,
  eggActionReady: true,
  eggActionCost: TD_EGG_ACTION_COST,
};

const INITIAL_HUD: HudSnapshot = {
  mode: 'dungeon',
  hp: 105,
  maxHp: 105,
  xp: 0,
  xpToNext: 95,
  level: 1,
  score: 0,
  wave: 1,
  waveProgress: 0,
  zoneName: 'Bosque Nebuloso',
  koCount: 0,
  coinsRun: 0,
  elapsedSec: 0,
  dashCooldownRatio: 1,
  dashReady: true,
  superCharge: 0,
  superReady: false,
  superActiveRatio: 0,
  playerStatuses: [],
  bosses: [],
  buildSlots: [],
  attributeSlots: [],
  spriteStatsLoaded: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<DungeonWaveEngine | null>(null);
  const tdCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tdEngineRef = useRef<TowerDefenseEngine | null>(null);
  const bannerTimeoutRef = useRef<number | null>(null);

  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const rawLoaded = loadProgress();
    const loaded = isTesterFullUnlockUser(null, rawLoaded.displayName)
      ? applyTesterFullUnlocks(rawLoaded)
      : rawLoaded;
    if (loaded !== rawLoaded) {
      saveProgress(loaded);
    }
    soundEngine.configure(loaded.soundEnabled, loaded.hapticsEnabled);
    return loaded;
  });
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // Firebase Auth & Live Rankings state
  const [user, setUser] = useState<User | null>(null);
  const userRef = useRef<User | null>(null);
  userRef.current = user;
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const [rankingsLoading, setRankingsLoading] = useState(true);
  const [rankingsError, setRankingsError] = useState<string | null>(null);
  const [arenaRankings, setArenaRankings] = useState<RankingEntry[]>([]);
  const [arenaRankingsLoading, setArenaRankingsLoading] = useState(true);
  const [arenaRankingsError, setArenaRankingsError] = useState<string | null>(null);
  const [tdRankings, setTdRankings] = useState<RankingEntry[]>([]);
  const [tdRankingsLoading, setTdRankingsLoading] = useState(true);
  const [tdRankingsError, setTdRankingsError] = useState<string | null>(null);
  const [pvpRankings, setPvpRankings] = useState<PvpVictoryEntry[]>([]);
  const [pvpRankingsLoading, setPvpRankingsLoading] = useState(true);
  const [pvpRankingsError, setPvpRankingsError] = useState<string | null>(null);
  const [publishingRanking, setPublishingRanking] = useState(false);

  const [selectedMode, setSelectedMode] = useState<GameMode>('dungeon');
  const selectedModeRef = useRef<GameMode>('dungeon');
  selectedModeRef.current = selectedMode;
  const [selectedDifficulty, setSelectedDifficulty] = useState<GameDifficulty>(() => {
    try {
      const saved = window.localStorage.getItem('pokemon_dungeon_difficulty_v1');
      if (saved === 'easy' || saved === 'normal' || saved === 'hard') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'normal';
  });
  const selectedDifficultyRef = useRef<GameDifficulty>(selectedDifficulty);
  selectedDifficultyRef.current = selectedDifficulty;
  const [activeRunMode, setActiveRunMode] = useState<GameMode>('dungeon');
  const activeRunModeRef = useRef<GameMode>('dungeon');
  activeRunModeRef.current = activeRunMode;
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [tdHud, setTdHud] = useState<TdHudSnapshot>(INITIAL_TD_HUD);
  const tdHudRef = useRef(tdHud);
  tdHudRef.current = tdHud;
  const [levelUpData, setLevelUpData] = useState<{
    level: number;
    choices: LevelUpChoice[];
  } | null>(null);
  const [bossRewardData, setBossRewardData] = useState<BossRewardPayload | null>(null);
  const [arenaUpgradeData, setArenaUpgradeData] = useState<ArenaUpgradePayload | null>(null);
  const [skillTreeData, setSkillTreeData] = useState<SkillTreePayload | null>(null);
  const [storyDialogueData, setStoryDialogueData] = useState<StoryDialoguePayload | null>(null);
  const [storyStarterId, setStoryStarterId] = useState<StarterId>('pikachu');
  const [storyIsShiny, setStoryIsShiny] = useState(false);
  const [showStoryChapters, setShowStoryChapters] = useState(false);
  const storyStartChapterIndexRef = useRef<number>(0);
  const [waveBanner, setWaveBanner] = useState<{
    wave: number;
    zoneName: string;
    bossName?: string;
    isMegaBoss?: boolean;
  } | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [loadingRunMode, setLoadingRunMode] = useState<GameMode | null>(null);

  const [desktopTab, setDesktopTab] = useState<SideTab>('shop');
  const [mobileTab, setMobileTab] = useState<MobileTab>('play');
  const [displaySettings, setDisplaySettings] = useState<DisplaySettings>(() =>
    loadDisplaySettings()
  );
  const displaySettingsRef = useRef(displaySettings);
  displaySettingsRef.current = displaySettings;
  const [showDisplaySettings, setShowDisplaySettings] = useState(false);
  const [showControlEditor, setShowControlEditor] = useState(false);
  const [showArenaCoopLobby, setShowArenaCoopLobby] = useState(false);
  const [lobbyMode, setLobbyMode] = useState<CoopRoomMode>('coop');
  const pausedByDisplaySettingsRef = useRef(false);

  const [isMobilePortrait, setIsMobilePortrait] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const isTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    return isTouch && window.innerHeight > window.innerWidth && window.innerWidth < 900;
  });

  const stageRotation = resolveStageRotation(
    displaySettings.rotation,
    isMobilePortrait
  );

  useEffect(() => {
    const syncOrientationStage = () => {
      const isTouch =
        window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0;
      const shouldForce =
        isTouch && window.innerHeight > window.innerWidth && window.innerWidth < 900;
      setIsMobilePortrait(shouldForce);
      requestAnimationFrame(() => {
        engineRef.current?.resize();
        tdEngineRef.current?.resize();
      });
    };

    syncOrientationStage();
    window.addEventListener('resize', syncOrientationStage);
    window.addEventListener('orientationchange', syncOrientationStage);

    // Progressive enhancement: ask browser to lock landscape if supported (silently ignored otherwise)
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {
          // Forced CSS landscape stage handles portrait phones seamlessly
        });
      }
    } catch {
      // Ignore unsupported orientation lock APIs
    }

    return () => {
      window.removeEventListener('resize', syncOrientationStage);
      window.removeEventListener('orientationchange', syncOrientationStage);
    };
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      engineRef.current?.resize();
      tdEngineRef.current?.resize();
    });
    return () => cancelAnimationFrame(raf);
  }, [stageRotation]);

  useEffect(() => {
    saveDisplaySettings(displaySettings);
    engineRef.current?.setDisplayOptions(
      displaySettings.screenZoom,
      displaySettings.hudOpacity,
      displaySettings.controlsLayout,
      displaySettings.colorblindMode,
      displaySettings.language
    );
    tdEngineRef.current?.setDisplayZoom(displaySettings.screenZoom);
  }, [displaySettings]);

  const handleChangeLanguage = useCallback((language: AppLanguage) => {
    setDisplaySettings((prev) => ({ ...prev, language }));
  }, []);

  // Quietly warm essential offline assets (local backdrops, icon sheets & core sprites) when online
  useEffect(() => {
    const starter = STARTERS.find((s) => s.id === progressRef.current.selectedStarter) ?? STARTERS[0];
    warmEssentialOfflineAssetsQuietly(starter.dexId);
  }, []);

  const [shopSectionRequest, setShopSectionRequest] = useState<{
    section: ShopSection;
    nonce: number;
  } | null>(null);
  const [rankingModeRequest, setRankingModeRequest] = useState<{
    mode: GameMode;
    difficulty?: GameDifficulty;
    nonce: number;
  } | null>(null);

  const activeStarter =
    STARTERS.find((s) => s.id === progress.selectedStarter) ?? STARTERS[0];
  const activeIsShiny =
    progress.selectedShiny && progress.unlockedShinies.includes(activeStarter.id);
  const activeVisual = resolveStarterVisual(
    progress,
    activeStarter.id,
    activeIsShiny
  );

  const runStarter =
    activeRunMode === 'story'
      ? STARTERS.find((s) => s.id === storyStarterId) ?? STARTERS[0]
      : activeStarter;
  const runIsShiny = activeRunMode === 'story' ? storyIsShiny : activeIsShiny;
  const runVisual =
    activeRunMode === 'story'
      ? resolveStarterVisual(progress, runStarter.id, runIsShiny)
      : activeVisual;

  const pikachuStarter = STARTERS.find((s) => s.id === 'pikachu') ?? STARTERS[0];
  const loadingStarter = loadingRunMode === 'story' ? pikachuStarter : activeStarter;
  const loadingIsShiny = loadingRunMode === 'story' ? false : activeIsShiny;
  const loadingVisual =
    loadingRunMode === 'story'
      ? {
          displayName: pikachuStarter.name,
          dexId: pikachuStarter.dexId,
          pokeApiSpriteId: pikachuStarter.pokeApiSpriteId,
          fallbackColor: pikachuStarter.fallbackColor,
          shinyFallbackColor: pikachuStarter.shinyFallbackColor,
        }
      : activeVisual;

  const persistCloudProfile = useCallback((nextProgress: PlayerProgress) => {
    const currentUser = userRef.current;
    if (!currentUser || !currentUser.emailVerified) return;
    void saveCloudProfile(currentUser.uid, nextProgress).catch((err) => {
      console.error('Erro ao salvar perfil na nuvem:', err);
    });
  }, []);

  // Listen for Firebase Auth state changes & merge cloud profile (offline-safe)
  useEffect(() => {
    const isOfflineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (isOfflineNow) {
      setAuthReady(true);
    }
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      userRef.current = nextUser;
      setAuthReady(true);

      if (
        nextUser &&
        nextUser.emailVerified &&
        (typeof navigator === 'undefined' || navigator.onLine)
      ) {
        try {
          const merged = await loadAndSyncCloudProfile(nextUser, progressRef.current);
          saveProgress(merged);
          setProgress(merged);
        } catch (err) {
          console.error('Falha ao sincronizar perfil na nuvem:', err);
        }
      }
    });

    // When reconnecting after offline play, sync latest local progress to cloud automatically
    const handleReconnect = () => {
      const currentUser = userRef.current;
      if (currentUser && currentUser.emailVerified) {
        void loadAndSyncCloudProfile(currentUser, progressRef.current)
          .then((merged) => {
            saveProgress(merged);
            setProgress(merged);
          })
          .catch(() => {});
      }
    };
    window.addEventListener('online', handleReconnect);
    return () => {
      unsub();
      window.removeEventListener('online', handleReconnect);
    };
  }, []);

  // Subscribe to public Dungeon, Arena, Tower Defense & PvP Rankings once Auth is ready
  useEffect(() => {
    if (!authReady) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const offlineMsg = 'Modo Offline — o ranking online sincroniza quando você reconectar.';
      setRankingsLoading(false);
      setArenaRankingsLoading(false);
      setTdRankingsLoading(false);
      setPvpRankingsLoading(false);
      setRankingsError(offlineMsg);
      setArenaRankingsError(offlineMsg);
      setTdRankingsError(offlineMsg);
      setPvpRankingsError(offlineMsg);
      return;
    }
    setRankingsLoading(true);
    setArenaRankingsLoading(true);
    setTdRankingsLoading(true);
    setPvpRankingsLoading(true);
    const unsubDungeon = subscribePublicRankings(
      (entries) => {
        setRankings(entries);
        setRankingsLoading(false);
        setRankingsError(null);
      },
      (msg) => {
        setRankingsError(msg);
        setRankingsLoading(false);
      }
    );
    const unsubArena = subscribePublicArenaRankings(
      (entries) => {
        setArenaRankings(entries);
        setArenaRankingsLoading(false);
        setArenaRankingsError(null);
      },
      (msg) => {
        setArenaRankingsError(msg);
        setArenaRankingsLoading(false);
      }
    );
    const unsubTd = subscribePublicTdRankings(
      (entries) => {
        setTdRankings(entries);
        setTdRankingsLoading(false);
        setTdRankingsError(null);
      },
      (msg) => {
        setTdRankingsError(msg);
        setTdRankingsLoading(false);
      }
    );
    const unsubPvp = subscribePublicPvpRankings(
      (entries) => {
        setPvpRankings(entries);
        setPvpRankingsLoading(false);
        setPvpRankingsError(null);
      },
      (msg) => {
        setPvpRankingsError(msg);
        setPvpRankingsLoading(false);
      }
    );
    return () => {
      unsubDungeon();
      unsubArena();
      unsubTd();
      unsubPvp();
    };
  }, [authReady]);

  // Mount Canvas 2D Wave-Survival Engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new DungeonWaveEngine(canvas, progressRef.current, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onLevelUpReady: (level, choices) => {
        setLevelUpData({ level, choices });
        setGameState('LEVEL_UP');
      },
      onBossRewardReady: (payload) => {
        setBossRewardData(payload);
        setGameState('BOSS_REWARD');
      },
      onArenaUpgradeReady: (payload) => {
        setArenaUpgradeData(payload);
        setGameState('WAVE_UPGRADE');
      },
      onSkillTreeReady: (payload) => {
        setSkillTreeData(payload);
        setGameState('SKILL_TREE');
      },
      onStoryDialogue: (payload) => {
        setStoryDialogueData(payload);
        setGameState('STORY_DIALOGUE');
      },
      onStoryPokeballChoice: () => {
        setStoryDialogueData(null);
        setGameState('STORY_POKEBALL_CHOICE');
      },
      onStoryChapterReached: (chapterNumber) => {
        const prevHighest = progressRef.current.storyHighestChapter ?? 0;
        if (chapterNumber > prevHighest) {
          const nextProgress: PlayerProgress = {
            ...progressRef.current,
            storyHighestChapter: chapterNumber,
          };
          saveProgress(nextProgress);
          setProgress(nextProgress);
        }
      },
      onWaveBanner: (wave, zoneName, bossName, isMegaBoss) => {
        setWaveBanner({ wave, zoneName, bossName, isMegaBoss });
        if (bannerTimeoutRef.current !== null) {
          window.clearTimeout(bannerTimeoutRef.current);
        }
        bannerTimeoutRef.current = window.setTimeout(() => {
          setWaveBanner(null);
        }, isMegaBoss ? 4600 : bossName ? 3200 : 2200);
      },
      onRunOver: (payload) => {
        const result = recordRunResult(progressRef.current, payload);
        setProgress(result.updated);
        persistCloudProfile(result.updated);

        const initialSummary: RunSummary = {
          mode: payload.mode,
          difficulty: payload.difficulty,
          scoreMultiplier: payload.scoreMultiplier,
          starterId: payload.starterId,
          isShiny: payload.isShiny,
          pokemonType: payload.pokemonType,
          score: payload.score,
          wave: payload.wave,
          koCount: payload.koCount,
          level: payload.level,
          durationSec: payload.durationSec,
          coinsEarned: payload.coinsEarned,
          bossesDefeated: payload.bossesDefeated,
          isNewScoreRecord: result.isNewScoreRecord,
          isNewWaveRecord: result.isNewWaveRecord,
          submittedToRanking: false,
          skinId: progressRef.current.selectedSkins?.[payload.starterId] ?? null,
          justUnlockedSkinsForStarter: result.justUnlockedSkinsForStarter,
          starterAccumulatedScore: result.starterAccumulatedScore,
          endReason: payload.endReason,
          newlyUnlockedAchievements: result.newlyUnlockedAchievements,
          achievementCoinsEarned: result.achievementCoinsEarned,
          totalUnlockedAchievements: result.updated.unlockedAchievements.length,
          pvpWinnerName: payload.pvpWinnerName,
          pvpWon: payload.pvpWon,
          pvpRoundWins: payload.pvpRoundWins,
          pvpTotalRounds: payload.pvpTotalRounds,
          storyChapterReached: payload.storyChapterReached,
          storyMapName: payload.storyMapName,
          storyCompleted: payload.storyCompleted,
          storyUnlockedStarterId: result.storyUnlockedStarterId,
        };
        setRunSummary(initialSummary);
        setGameState('GAME_OVER');

        // Auto-submit score or PvP victory to public Firestore rankings if authenticated
        const currentUser = userRef.current;
        if (
          currentUser &&
          currentUser.emailVerified &&
          payload.mode !== 'story' &&
          payload.mode !== 'skill_tree'
        ) {
          const starterDef =
            STARTERS.find((s) => s.id === payload.starterId) ?? STARTERS[0];
          if (payload.mode === 'pvp' && payload.pvpWon) {
            const totalRounds = Math.max(1, Math.min(7, payload.pvpTotalRounds ?? 3));
            const roundWins = Math.max(
              1,
              Math.min(totalRounds, payload.pvpRoundWins ?? 2)
            );
            setPublishingRanking(true);
            void submitPvpVictoryEntry(currentUser, result.updated.displayName, {
              roundWins,
              totalRounds,
              koCount: payload.koCount,
              durationSec: payload.durationSec,
              starterId: payload.starterId,
              starterDexId: starterDef.dexId,
              pokemonType: payload.pokemonType,
              isShiny: payload.isShiny,
            })
              .then(() => {
                setRunSummary((prev) =>
                  prev ? { ...prev, submittedToRanking: true } : prev
                );
              })
              .catch((err) => {
                console.error('Erro ao registrar vitória no ranking PvP:', err);
              })
              .finally(() => {
                setPublishingRanking(false);
              });
          } else if (payload.mode !== 'pvp' && payload.score > 0) {
            setPublishingRanking(true);
            void submitRankingEntry(
              currentUser,
              result.updated.displayName,
              {
                score: payload.score,
                wave: payload.wave,
                koCount: payload.koCount,
                durationSec: payload.durationSec,
                starterId: payload.starterId,
                starterDexId: starterDef.dexId,
                pokemonType: payload.pokemonType,
                isShiny: payload.isShiny,
                difficulty: payload.difficulty ?? selectedDifficultyRef.current,
              },
              payload.mode
            )
              .then(() => {
                setRunSummary((prev) =>
                  prev ? { ...prev, submittedToRanking: true } : prev
                );
              })
              .catch((err) => {
                console.error('Erro ao publicar no ranking:', err);
              })
              .finally(() => {
                setPublishingRanking(false);
              });
          }
        }
      },
    });

    engine.setDisplayOptions(
      displaySettingsRef.current.screenZoom,
      displaySettingsRef.current.hudOpacity,
      displaySettingsRef.current.controlsLayout,
      displaySettingsRef.current.colorblindMode,
      displaySettingsRef.current.language
    );
    engineRef.current = engine;

    return () => {
      if (bannerTimeoutRef.current !== null) {
        window.clearTimeout(bannerTimeoutRef.current);
      }
      engine.destroy();
      engineRef.current = null;
    };
  }, [persistCloudProfile]);

  const handleRunOverShared = useCallback(
    (payload: {
      mode: GameMode;
      starterId: StarterId;
      isShiny: boolean;
      pokemonType: PokemonTypeId;
      score: number;
      wave: number;
      koCount: number;
      level: number;
      durationSec: number;
      coinsEarned: number;
      bossesDefeated: number;
      encounteredDexIds: string[];
      endReason: 'defeat' | 'victory' | 'extracted';
    }) => {
      const result = recordRunResult(progressRef.current, payload);
      setProgress(result.updated);
      persistCloudProfile(result.updated);

      const initialSummary: RunSummary = {
        mode: payload.mode,
        difficulty: selectedDifficultyRef.current,
        starterId: payload.starterId,
        isShiny: payload.isShiny,
        pokemonType: payload.pokemonType,
        score: payload.score,
        wave: payload.wave,
        koCount: payload.koCount,
        level: payload.level,
        durationSec: payload.durationSec,
        coinsEarned: payload.coinsEarned,
        bossesDefeated: payload.bossesDefeated,
        isNewScoreRecord: result.isNewScoreRecord,
        isNewWaveRecord: result.isNewWaveRecord,
        submittedToRanking: false,
        skinId: progressRef.current.selectedSkins?.[payload.starterId] ?? null,
        justUnlockedSkinsForStarter: result.justUnlockedSkinsForStarter,
        starterAccumulatedScore: result.starterAccumulatedScore,
        endReason: payload.endReason,
        newlyUnlockedAchievements: result.newlyUnlockedAchievements,
        achievementCoinsEarned: result.achievementCoinsEarned,
        totalUnlockedAchievements: result.updated.unlockedAchievements.length,
      };
      setRunSummary(initialSummary);
      setGameState('GAME_OVER');

      const currentUser = userRef.current;
      if (currentUser && currentUser.emailVerified && payload.score > 0) {
        const starterDef =
          STARTERS.find((s) => s.id === payload.starterId) ?? STARTERS[0];
        setPublishingRanking(true);
        void submitRankingEntry(
          currentUser,
          result.updated.displayName,
          {
            score: payload.score,
            wave: payload.wave,
            koCount: payload.koCount,
            durationSec: payload.durationSec,
            starterId: payload.starterId,
            starterDexId: starterDef.dexId,
            pokemonType: payload.pokemonType,
            isShiny: payload.isShiny,
            difficulty: selectedDifficultyRef.current,
          },
          payload.mode
        )
          .then(() => {
            setRunSummary((prev) =>
              prev ? { ...prev, submittedToRanking: true } : prev
            );
          })
          .catch((err) => {
            console.error('Erro ao publicar no ranking:', err);
          })
          .finally(() => {
            setPublishingRanking(false);
          });
      }
    },
    [persistCloudProfile]
  );

  // Mount Canvas 2D Tower Defense Engine once
  useEffect(() => {
    const canvas = tdCanvasRef.current;
    if (!canvas) return;

    const tdEngine = new TowerDefenseEngine(canvas, progressRef.current, {
      onHudUpdate: (snapshot) => {
        setTdHud(snapshot);
      },
      onWaveBanner: (wave, zoneName, bossName, isMegaBoss) => {
        setWaveBanner({ wave, zoneName, bossName, isMegaBoss });
        if (bannerTimeoutRef.current !== null) {
          window.clearTimeout(bannerTimeoutRef.current);
        }
        bannerTimeoutRef.current = window.setTimeout(() => {
          setWaveBanner(null);
        }, isMegaBoss ? 4400 : bossName ? 3100 : 2100);
      },
      onRunOver: handleRunOverShared,
    });

    tdEngine.setDisplayZoom(displaySettingsRef.current.screenZoom);
    tdEngineRef.current = tdEngine;
    return () => {
      tdEngine.destroy();
      tdEngineRef.current = null;
    };
  }, [handleRunOverShared]);

  // Sync updated progress into running engines
  useEffect(() => {
    engineRef.current?.updateProgress(progress);
    tdEngineRef.current?.updateProgress(progress);
  }, [progress]);

  // Sync procedural ambient soundscape with the current HUD zone name and run state
  useEffect(() => {
    const isAmbientActive =
      gameState !== 'TITLE_MENU' && gameState !== 'PAUSED' && gameState !== 'GAME_OVER';
    const isAmbientDucked = isAmbientActive && gameState !== 'PLAYING';
    const ambientZone =
      activeRunMode === 'tower_defense' ? 'Defesa do Ovo' : hud.zoneName;
    soundEngine.setAmbientZone(isAmbientActive ? ambientZone : null, {
      active: isAmbientActive,
      ducked: isAmbientDucked,
    });
  }, [gameState, activeRunMode, hud.zoneName, progress.soundEnabled]);

  useEffect(() => {
    return () => {
      soundEngine.setAmbientZone(null, { active: false });
    };
  }, []);

  const handleOpenDisplaySettings = useCallback(() => {
    soundEngine.playUi('modal_open');
    if (gameState === 'PLAYING') {
      pausedByDisplaySettingsRef.current = true;
      if (activeRunModeRef.current === 'tower_defense') {
        tdEngineRef.current?.setState('PAUSED');
      } else {
        engineRef.current?.setState('PAUSED');
      }
      setGameState('PAUSED');
    } else {
      pausedByDisplaySettingsRef.current = false;
    }
    setShowDisplaySettings(true);
  }, [gameState]);

  const handleCloseDisplaySettings = useCallback(() => {
    soundEngine.playUi('modal_close');
    setShowControlEditor(false);
    setShowDisplaySettings(false);
    if (pausedByDisplaySettingsRef.current) {
      pausedByDisplaySettingsRef.current = false;
      if (activeRunModeRef.current === 'tower_defense') {
        tdEngineRef.current?.setState('PLAYING');
      } else {
        engineRef.current?.setState('PLAYING');
      }
      setGameState('PLAYING');
    }
  }, []);

  // Global keyboard shortcuts (Pause / Resume / Cancel TD placement)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (loadingRunMode !== null || showControlEditor) return;
      if (showDisplaySettings && e.code === 'Escape') {
        handleCloseDisplaySettings();
        return;
      }
      if (showStoryChapters && e.code === 'Escape') {
        soundEngine.playUi('modal_close');
        setShowStoryChapters(false);
        return;
      }
      if (showDisplaySettings || showArenaCoopLobby || showStoryChapters) return;
      if (
        e.code === 'Escape' &&
        activeRunModeRef.current === 'tower_defense' &&
        gameState === 'PLAYING'
      ) {
        if (tdHudRef.current.placingStarterId) {
          tdEngineRef.current?.selectTowerToPlace(null);
          return;
        }
        if (tdHudRef.current.selectedTower) {
          tdEngineRef.current?.clearSelectedTower();
          return;
        }
      }
      if (
        e.code === 'KeyT' &&
        activeRunModeRef.current === 'skill_tree' &&
        gameState === 'PLAYING'
      ) {
        e.preventDefault();
        engineRef.current?.openSkillTree('manual');
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (gameState === 'PLAYING') {
          soundEngine.playUi('modal_open');
          if (activeRunModeRef.current === 'tower_defense') {
            tdEngineRef.current?.setState('PAUSED');
          } else {
            engineRef.current?.setState('PAUSED');
          }
          setGameState('PAUSED');
        } else if (gameState === 'PAUSED') {
          soundEngine.playUi('modal_close');
          if (activeRunModeRef.current === 'tower_defense') {
            tdEngineRef.current?.setState('PLAYING');
          } else {
            engineRef.current?.setState('PLAYING');
          }
          setGameState('PLAYING');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    loadingRunMode,
    showControlEditor,
    showDisplaySettings,
    showArenaCoopLobby,
    showStoryChapters,
    handleCloseDisplaySettings,
  ]);

  const handleSignIn = useCallback(async (): Promise<User | null> => {
    soundEngine.playUi('button_click');
    setAuthLoading(true);
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        soundEngine.playUi('shop_equip');
      }
      return signedIn;
    } catch (err) {
      console.error('Login cancelado ou falhou:', err);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    soundEngine.playUi('modal_close');
    const wasTesterAccount = isTesterFullUnlockUser(
      userRef.current,
      progressRef.current.displayName
    );
    try {
      await signOutPlayer();
      if (wasTesterAccount) {
        const fresh = structuredClone(DEFAULT_PROGRESS);
        saveProgress(fresh);
        setProgress(fresh);
      }
    } catch (err) {
      console.error('Falha ao sair:', err);
    }
  }, []);

  const handleSignInAndPublish = useCallback(async () => {
    if (
      !runSummary ||
      runSummary.submittedToRanking ||
      runSummary.mode === 'story' ||
      runSummary.mode === 'skill_tree'
    ) {
      return;
    }
    soundEngine.playUi('button_click');
    setPublishingRanking(true);
    try {
      const signedIn = userRef.current ?? (await handleSignIn());
      if (!signedIn || !signedIn.emailVerified) return;

      const starterDef =
        STARTERS.find((s) => s.id === runSummary.starterId) ?? STARTERS[0];
      const currentName = progressRef.current.displayName;
      const googleName = signedIn.displayName?.trim();
      const nameToUse =
        currentName !== 'Explorador' &&
        (!googleName || currentName !== googleName)
          ? currentName
          : getEmailNickname(signedIn);

      if (runSummary.mode === 'pvp') {
        if (!runSummary.pvpWon) return;
        const totalRounds = Math.max(1, Math.min(7, runSummary.pvpTotalRounds ?? 3));
        const roundWins = Math.max(
          1,
          Math.min(totalRounds, runSummary.pvpRoundWins ?? 2)
        );
        await submitPvpVictoryEntry(signedIn, nameToUse, {
          roundWins,
          totalRounds,
          koCount: runSummary.koCount,
          durationSec: runSummary.durationSec,
          starterId: runSummary.starterId,
          starterDexId: starterDef.dexId,
          pokemonType: runSummary.pokemonType,
          isShiny: runSummary.isShiny,
        });
      } else {
        await submitRankingEntry(
          signedIn,
          nameToUse,
          {
            score: runSummary.score,
            wave: runSummary.wave,
            koCount: runSummary.koCount,
            durationSec: runSummary.durationSec,
            starterId: runSummary.starterId,
            starterDexId: starterDef.dexId,
            pokemonType: runSummary.pokemonType,
            isShiny: runSummary.isShiny,
            difficulty: runSummary.difficulty ?? selectedDifficultyRef.current,
          },
          runSummary.mode
        );
      }

      setRunSummary((prev) =>
        prev ? { ...prev, submittedToRanking: true } : prev
      );
      soundEngine.playUi('shop_purchase');
    } catch (err) {
      console.error('Falha ao publicar placar:', err);
      soundEngine.playUi('error_denied');
    } finally {
      setPublishingRanking(false);
    }
  }, [handleSignIn, runSummary]);

  const handleSelectMode = useCallback((mode: GameMode) => {
    if (mode === 'tower_defense') {
      soundEngine.playUi('error_denied');
      return;
    }
    soundEngine.playUi('filter_select');
    setSelectedMode(mode);
  }, []);

  const handleSelectDifficulty = useCallback((difficulty: GameDifficulty) => {
    soundEngine.playUi('filter_select');
    setSelectedDifficulty(difficulty);
    selectedDifficultyRef.current = difficulty;
    try {
      window.localStorage.setItem('pokemon_dungeon_difficulty_v1', difficulty);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const launchRunNow = useCallback((modeToRun: GameMode) => {
    setLoadingRunMode((current) => {
      if (current === null) return null;
      return null;
    });
    if (modeToRun === 'tower_defense') {
      setGameState('TITLE_MENU');
      return;
    }
    setActiveRunMode(modeToRun);
    setGameState('PLAYING');
    tdEngineRef.current?.setState('TITLE_MENU');
    engineRef.current?.startRun(
      progressRef.current.selectedStarter,
      progressRef.current.selectedShiny,
      progressRef.current,
      modeToRun,
      false,
      undefined,
      modeToRun === 'story' ? storyStartChapterIndexRef.current : 0,
      selectedDifficultyRef.current
    );
  }, []);

  const handleOpenArenaCoop = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUi('modal_open');
    setLobbyMode('coop');
    setSelectedMode('arena');
    setShowArenaCoopLobby(true);
  }, []);

  const handleOpenPvpLobby = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUi('modal_open');
    setLobbyMode('pvp');
    setSelectedMode('pvp');
    setRunSummary(null);
    setGameState('TITLE_MENU');
    setMobileTab('play');
    setShowArenaCoopLobby(true);
  }, []);

  const launchStoryFromChapter = useCallback((chapterIndex: number) => {
    storyStartChapterIndexRef.current = Math.max(0, chapterIndex);
    setShowStoryChapters(false);
    setSelectedMode('story');
    selectedModeRef.current = 'story';
    soundEngine.unlock();
    soundEngine.playUi('expedition_start');
    setRunSummary(null);
    setLevelUpData(null);
    setBossRewardData(null);
    setArenaUpgradeData(null);
    setSkillTreeData(null);
    setStoryDialogueData(null);
    setStoryStarterId('pikachu');
    setStoryIsShiny(false);
    setMobileTab('play');
    const pikachuDef = STARTERS.find((s) => s.id === 'pikachu') ?? STARTERS[0];
    const visual = resolveStarterVisual(progressRef.current, pikachuDef.id, false);
    spriteCollab.preload([pikachuDef.dexId, visual.dexId], false);
    engineRef.current?.setState('PAUSED');
    tdEngineRef.current?.setState('PAUSED');
    setActiveRunMode('story');
    setGameState('PLAYING');
    setLoadingRunMode('story');
  }, []);

  const handleOpenStoryChapters = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUi('modal_open');
    setSelectedMode('story');
    setShowStoryChapters(true);
  }, []);

  const handleStartGame = useCallback(() => {
    if (selectedModeRef.current === 'tower_defense') {
      soundEngine.playUi('error_denied');
      setSelectedMode('dungeon');
      return;
    }
    if (selectedModeRef.current === 'pvp') {
      handleOpenPvpLobby();
      return;
    }
    if (selectedModeRef.current === 'story') {
      launchStoryFromChapter(0);
      return;
    }
    soundEngine.unlock();
    soundEngine.playUi('expedition_start');
    setRunSummary(null);
    setLevelUpData(null);
    setBossRewardData(null);
    setArenaUpgradeData(null);
    setSkillTreeData(null);
    setStoryDialogueData(null);
    setMobileTab('play');
    const starterDef =
      STARTERS.find((s) => s.id === progressRef.current.selectedStarter) ?? STARTERS[0];
    const visual = resolveStarterVisual(
      progressRef.current,
      starterDef.id,
      progressRef.current.selectedShiny
    );
    spriteCollab.preload(
      [starterDef.dexId, visual.dexId],
      progressRef.current.selectedShiny
    );
    engineRef.current?.setState('PAUSED');
    tdEngineRef.current?.setState('PAUSED');
    setActiveRunMode(selectedModeRef.current);
    setGameState('PLAYING');
    setLoadingRunMode(selectedModeRef.current);
  }, [handleOpenPvpLobby, launchStoryFromChapter]);

  const handlePause = useCallback(() => {
    if (gameState !== 'PLAYING' || loadingRunMode !== null) return;
    soundEngine.playUi('modal_open');
    if (activeRunModeRef.current === 'tower_defense') {
      tdEngineRef.current?.setState('PAUSED');
    } else {
      engineRef.current?.setState('PAUSED');
    }
    setGameState('PAUSED');
  }, [gameState, loadingRunMode]);

  const handleResume = useCallback(() => {
    if (gameState !== 'PAUSED') return;
    soundEngine.playUi('modal_close');
    if (activeRunModeRef.current === 'tower_defense') {
      tdEngineRef.current?.setState('PLAYING');
    } else {
      engineRef.current?.setState('PLAYING');
    }
    setGameState('PLAYING');
  }, [gameState]);

  const handleCoopMatchStart = useCallback(
    (
      room: CoopRoomState,
      localPlayerId: string,
      spawns: CoopSpawnAssignment[]
    ) => {
      soundEngine.unlock();
      soundEngine.playUi('expedition_start');
      setShowArenaCoopLobby(false);
      setLoadingRunMode(null);
      setRunSummary(null);
      setLevelUpData(null);
      setBossRewardData(null);
      setArenaUpgradeData(null);
      setSkillTreeData(null);
      setMobileTab('play');
      const targetMode: GameMode = room.roomMode === 'pvp' ? 'pvp' : 'arena';
      setActiveRunMode(targetMode);
      setGameState('PLAYING');
      tdEngineRef.current?.setState('TITLE_MENU');

      const starterDef =
        STARTERS.find((s) => s.id === progressRef.current.selectedStarter) ?? STARTERS[0];
      const visual = resolveStarterVisual(
        progressRef.current,
        starterDef.id,
        progressRef.current.selectedShiny
      );
      spriteCollab.preload(
        [starterDef.dexId, visual.dexId, ...room.players.map((p) => p.visualDexId)],
        progressRef.current.selectedShiny
      );

      engineRef.current?.startCoopArenaRun(
        progressRef.current.selectedStarter,
        progressRef.current.selectedShiny,
        progressRef.current,
        room,
        localPlayerId,
        spawns
      );
    },
    []
  );

  const handleFinishAndClaimRun = useCallback(() => {
    soundEngine.playUi('modal_close');
    setLoadingRunMode(null);
    setWaveBanner(null);
    setLevelUpData(null);
    setBossRewardData(null);
    setArenaUpgradeData(null);
    setSkillTreeData(null);
    setStoryDialogueData(null);
    if (engineRef.current?.isCoopActive()) {
      arenaCoopClient.leaveRoom();
    }
    if (activeRunModeRef.current === 'tower_defense') {
      tdEngineRef.current?.endRunEarly();
    } else {
      engineRef.current?.endRunEarly();
    }
  }, []);

  const handleQuitToTitle = useCallback(() => {
    soundEngine.playUi('modal_close');
    setLoadingRunMode(null);
    setWaveBanner(null);
    setLevelUpData(null);
    setBossRewardData(null);
    setArenaUpgradeData(null);
    setSkillTreeData(null);
    setStoryDialogueData(null);
    setRunSummary(null);
    if (engineRef.current?.isCoopActive()) {
      arenaCoopClient.leaveRoom();
    }
    engineRef.current?.setState('TITLE_MENU');
    tdEngineRef.current?.setState('TITLE_MENU');
    setGameState('TITLE_MENU');
    setMobileTab('play');
  }, []);

  const handleOpenShopSection = useCallback((section?: ShopSection) => {
    soundEngine.playUi('tab_switch');
    setDesktopTab('shop');
    setMobileTab('shop');
    if (section) {
      setShopSectionRequest((prev) => ({
        section,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    }
  }, []);

  const handleOpenShopAfterRun = useCallback((section?: ShopSection) => {
    soundEngine.playUi('tab_switch');
    setRunSummary(null);
    engineRef.current?.setState('TITLE_MENU');
    tdEngineRef.current?.setState('TITLE_MENU');
    setGameState('TITLE_MENU');
    setDesktopTab('shop');
    setMobileTab('shop');
    if (section) {
      setShopSectionRequest((prev) => ({
        section,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    }
  }, []);

  const handleOpenRankingAfterRun = useCallback(() => {
    soundEngine.playUi('tab_switch');
    const finishedMode = runSummary?.mode ?? selectedModeRef.current;
    const finishedDifficulty = runSummary?.difficulty ?? selectedDifficultyRef.current;
    setRunSummary(null);
    engineRef.current?.setState('TITLE_MENU');
    tdEngineRef.current?.setState('TITLE_MENU');
    setGameState('TITLE_MENU');
    setDesktopTab('ranking');
    setMobileTab('ranking');
    setRankingModeRequest((prev) => ({
      mode: finishedMode,
      difficulty: finishedDifficulty,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, [runSummary]);

  const handleSelectDesktopTab = useCallback(
    (tab: SideTab) => {
      if (desktopTab === tab) return;
      soundEngine.playUi('tab_switch');
      setDesktopTab(tab);
    },
    [desktopTab]
  );

  const handleSelectMobileTab = useCallback(
    (tab: MobileTab) => {
      if (mobileTab === tab) return;
      soundEngine.playUi('tab_switch');
      setMobileTab(tab);
    },
    [mobileTab]
  );

  const handleLevelUpSelect = useCallback((choice: LevelUpChoice) => {
    setLevelUpData(null);
    setGameState('PLAYING');
    engineRef.current?.applyLevelUpChoice(choice);
  }, []);

  const handleBossAttributeSelect = useCallback((choice: BossAttributeChoice) => {
    setBossRewardData(null);
    setGameState('PLAYING');
    engineRef.current?.applyBossAttributeChoice(choice);
  }, []);

  const handleArenaUpgradeSelect = useCallback((choiceId: ArenaUpgradeId) => {
    setArenaUpgradeData(null);
    setGameState('PLAYING');
    engineRef.current?.applyArenaUpgradeChoice(choiceId);
  }, []);

  const handleOpenSkillTree = useCallback(() => {
    if (
      activeRunModeRef.current !== 'skill_tree' ||
      gameState !== 'PLAYING' ||
      loadingRunMode !== null
    ) {
      return;
    }
    engineRef.current?.openSkillTree('manual');
  }, [gameState, loadingRunMode]);

  const handleUnlockSkillTreeNode = useCallback((nodeId: SkillTreeNodeId) => {
    engineRef.current?.unlockSkillTreeNode(nodeId);
  }, []);

  const handleCloseSkillTree = useCallback(() => {
    setSkillTreeData(null);
    setGameState('PLAYING');
    engineRef.current?.closeSkillTree();
  }, []);

  const handleStoryDialogueComplete = useCallback(() => {
    setStoryDialogueData(null);
    setGameState('PLAYING');
    engineRef.current?.resumeAfterStoryDialogue();
  }, []);

  const handleChooseStoryPartner = useCallback((starterId: StarterId, useShiny: boolean) => {
    setStoryStarterId(starterId);
    setStoryIsShiny(useShiny);
    setGameState('PLAYING');
    engineRef.current?.selectStoryPartner(starterId, useShiny);
  }, []);

  const handleDash = useCallback(() => {
    engineRef.current?.triggerDash();
  }, []);

  const handleSuper = useCallback(() => {
    engineRef.current?.triggerSuperAttack();
  }, []);

  const handleToggleSound = useCallback(() => {
    const prev = progressRef.current;
    const nextEnabled = !prev.soundEnabled;
    const next = { ...prev, soundEnabled: nextEnabled };
    if (nextEnabled) {
      soundEngine.configure(true, next.hapticsEnabled);
      soundEngine.playUi('toggle_on');
    } else {
      soundEngine.playUi('toggle_off');
      soundEngine.configure(false, next.hapticsEnabled);
    }
    saveProgress(next);
    setProgress(next);
  }, []);

  const handleConvertScore = useCallback(
    (scorePoints: number) => {
      const res = convertScoreToCoins(progressRef.current, scorePoints);
      if (res) {
        soundEngine.playUi('shop_convert');
        persistCloudProfile(res.progress);
        setProgress(res.progress);
      } else {
        soundEngine.playUi('error_denied');
      }
    },
    [persistCloudProfile]
  );

  const handleRollGacha = useCallback(
    (count: 1 | 5, banner: GachaBannerId = 'classic'): GachaRollOutcome | null => {
      const outcome = rollGacha(progressRef.current, count, banner);
      if (!outcome) {
        soundEngine.playUi('error_denied');
        return null;
      }
      const hasHighRarity = outcome.results.some(
        (r) => r.rarity === 'legendary' || r.rarity === 'mythic' || r.rarity === 'epic'
      );
      soundEngine.playUi(hasHighRarity ? 'shop_shiny_unlock' : 'shop_purchase');
      persistCloudProfile(outcome.progress);
      setProgress(outcome.progress);
      return outcome;
    },
    [persistCloudProfile]
  );

  const handleBuyUpgrade = useCallback(
    (starterId: StarterId, id: GuildUpgradeId) => {
      const updated = buyGuildUpgrade(progressRef.current, starterId, id);
      if (updated) {
        soundEngine.playUi('shop_purchase');
        persistCloudProfile(updated);
        setProgress(updated);
      } else {
        soundEngine.playUi('error_denied');
      }
    },
    [persistCloudProfile]
  );

  const handleSelectOrUnlockStarter = useCallback(
    (id: StarterId, preferShiny?: boolean) => {
      const prev = progressRef.current;
      const result = unlockOrSelectStarter(prev, id, preferShiny);
      if (result) {
        if (result.unlockedNow) {
          soundEngine.playUi('shop_purchase');
        } else if (prev.selectedStarter !== id) {
          soundEngine.playUi('shop_equip');
        } else {
          soundEngine.playUi('filter_select');
        }
        persistCloudProfile(result.progress);
        setProgress(result.progress);
      } else {
        soundEngine.playUi('error_denied');
      }
    },
    [persistCloudProfile]
  );

  const handleUnlockOrToggleShiny = useCallback(
    (id: StarterId) => {
      const result = unlockOrToggleShiny(progressRef.current, id);
      if (result) {
        if (result.unlockedNow) {
          soundEngine.playUi('shop_shiny_unlock');
        } else if (result.progress.selectedShiny) {
          soundEngine.playUi('toggle_on');
        } else {
          soundEngine.playUi('toggle_off');
        }
        persistCloudProfile(result.progress);
        setProgress(result.progress);
      } else {
        soundEngine.playUi('error_denied');
      }
    },
    [persistCloudProfile]
  );

  const handleToggleSelectedShiny = useCallback(() => {
    handleUnlockOrToggleShiny(progressRef.current.selectedStarter);
  }, [handleUnlockOrToggleShiny]);

  const handleUnlockOrEquipSkin = useCallback(
    (skinId: string, preferShiny?: boolean) => {
      const result = unlockOrEquipSkin(progressRef.current, skinId, preferShiny);
      if (result) {
        if (result.unlockedNow) {
          soundEngine.playUi('shop_shiny_unlock');
        } else if (result.equippedNow) {
          soundEngine.playUi('shop_equip');
        } else {
          soundEngine.playUi('toggle_off');
        }
        persistCloudProfile(result.progress);
        setProgress(result.progress);
      } else {
        soundEngine.playUi('error_denied');
      }
    },
    [persistCloudProfile]
  );

  const handleClearSkin = useCallback(
    (starterId: StarterId) => {
      const updated = clearEquippedSkin(progressRef.current, starterId);
      if (updated) {
        soundEngine.playUi('toggle_off');
        persistCloudProfile(updated);
        setProgress(updated);
      }
    },
    [persistCloudProfile]
  );

  const handleUpdateDisplayName = useCallback(
    (nextName: string) => {
      const cleaned = nextName.trim().slice(0, 32);
      if (!cleaned) {
        soundEngine.playUi('error_denied');
        return;
      }
      soundEngine.playUi('shop_equip');
      const baseUpdated = { ...progressRef.current, displayName: cleaned };
      const updated = isTesterFullUnlockUser(userRef.current, cleaned)
        ? applyTesterFullUnlocks(baseUpdated)
        : baseUpdated;
      saveProgress(updated);
      persistCloudProfile(updated);
      setProgress(updated);
    },
    [persistCloudProfile]
  );

  const isMenuOpen = gameState === 'TITLE_MENU';
  const isTdViewActive = activeRunMode === 'tower_defense' && !isMenuOpen;
  const stageRotationClass =
    stageRotation === 90
      ? 'stage-rotate-90'
      : stageRotation === 270
        ? 'stage-rotate-270'
        : stageRotation === 180
          ? 'stage-rotate-180'
          : 'h-[100dvh] w-full';

  const tNav = (key: string) => translateString(displaySettings.language, key);

  return (
    <I18nProvider lang={displaySettings.language} onChangeLang={handleChangeLanguage}>
    <div
      data-stage-rotation={stageRotation}
      data-colorblind={displaySettings.colorblindMode ? 'true' : undefined}
      className={`${stageRotationClass} bg-[#0E191B] text-[#F2F6F4] flex flex-col lg:flex-row overflow-hidden select-none`}
    >
      {/* Primary Interactive Arena Viewport (Full-bleed on mobile, Expansive Flex-1 on Desktop) */}
      <main className="relative flex-1 h-full min-w-0 overflow-hidden bg-[#101D1A]">
        <canvas
          ref={canvasRef}
          className={
            isTdViewActive ? 'hidden' : 'block w-full h-full touch-none'
          }
          aria-label="Arena da Masmorra de Ondas"
        />
        <canvas
          ref={tdCanvasRef}
          className={
            isTdViewActive ? 'block w-full h-full touch-none' : 'hidden'
          }
          aria-label="Campo de Defesa do Ovo Pokémon"
        />

        {/* Active Play HUD & Thumb-Zone Dash Control (Dungeon, Arena, PvP, Story & Skill Tree) */}
        {loadingRunMode === null &&
          activeRunMode !== 'tower_defense' &&
          (gameState === 'PLAYING' ||
            gameState === 'PAUSED' ||
            gameState === 'LEVEL_UP' ||
            gameState === 'BOSS_REWARD' ||
            gameState === 'WAVE_UPGRADE' ||
            gameState === 'SKILL_TREE' ||
            gameState === 'STORY_DIALOGUE' ||
            gameState === 'STORY_POKEBALL_CHOICE') && (
          <GameHud
            hud={hud}
            starter={runStarter}
            visualDexId={hud.visualDexId ?? runVisual.dexId}
            visualPokeApiSpriteId={
              hud.visualPokeApiSpriteId ?? runVisual.pokeApiSpriteId
            }
            visualName={hud.activeDisplayName ?? runVisual.displayName}
            visualColor={
              hud.visualColor ??
              (runIsShiny
                ? runVisual.shinyFallbackColor
                : runVisual.fallbackColor)
            }
            isShiny={runIsShiny}
            soundEnabled={progress.soundEnabled}
            hudOpacity={displaySettings.hudOpacity}
            controlsLayout={displaySettings.controlsLayout}
            colorblindMode={displaySettings.colorblindMode}
            waveBanner={waveBanner}
            onToggleSound={handleToggleSound}
            onOpenDisplaySettings={handleOpenDisplaySettings}
            onOpenSkillTree={
              activeRunMode === 'skill_tree' ? handleOpenSkillTree : undefined
            }
            onPause={handlePause}
            onDash={handleDash}
            onSuper={handleSuper}
          />
        )}

        {/* Active Play HUD for Defesa do Ovo (Bloons TD Mode) */}
        {loadingRunMode === null &&
          activeRunMode === 'tower_defense' &&
          (gameState === 'PLAYING' || gameState === 'PAUSED') && (
          <TowerDefenseHud
            hud={tdHud}
            soundEnabled={progress.soundEnabled}
            hudOpacity={displaySettings.hudOpacity}
            waveBanner={waveBanner}
            onToggleSound={handleToggleSound}
            onOpenDisplaySettings={handleOpenDisplaySettings}
            onPause={handlePause}
            onSelectTowerToPlace={(id) =>
              tdEngineRef.current?.selectTowerToPlace(id)
            }
            onConfirmTouchPlacement={() => {
              tdEngineRef.current?.confirmPlacementAtHover();
            }}
            onStartNextWave={() => tdEngineRef.current?.startNextWave()}
            onToggleAutoWave={() => tdEngineRef.current?.toggleAutoWave()}
            onToggleSpeed={() => tdEngineRef.current?.toggleSpeed()}
            onTriggerEggShield={() => tdEngineRef.current?.triggerEggShieldSkill()}
            onUpgradeTower={() => {
              tdEngineRef.current?.upgradeSelectedTower();
            }}
            onSellTower={() => {
              tdEngineRef.current?.sellSelectedTower();
            }}
            onSetTargeting={(mode) =>
              tdEngineRef.current?.setSelectedTowerTargeting(mode)
            }
            onClearSelectedTower={() => tdEngineRef.current?.clearSelectedTower()}
          />
        )}

        {/* Title Screen Overlay (shown when in TITLE_MENU, and on mobile when mobileTab === 'play') */}
        {isMenuOpen && (
          <div className={mobileTab === 'play' ? 'block' : 'hidden lg:block'}>
            <TitleOverlay
              progress={progress}
              selectedMode={selectedMode}
              selectedDifficulty={selectedDifficulty}
              user={user}
              authLoading={authLoading}
              onSelectStarter={handleSelectOrUnlockStarter}
              onSelectMode={handleSelectMode}
              onSelectDifficulty={handleSelectDifficulty}
              onToggleSelectedShiny={handleToggleSelectedShiny}
              onStartGame={handleStartGame}
              onOpenStoryChapters={handleOpenStoryChapters}
              onOpenArenaCoop={handleOpenArenaCoop}
              onOpenPvpLobby={handleOpenPvpLobby}
              onToggleSound={handleToggleSound}
              onOpenDisplaySettings={handleOpenDisplaySettings}
              onSignIn={() => {
                void handleSignIn();
              }}
              onOpenShop={handleOpenShopSection}
            />
          </div>
        )}

        {/* Mobile Full-Height Shop / Ranking / Bestiary Panel when browsing menu tabs (< lg) */}
        {isMenuOpen && mobileTab !== 'play' && (
          <div className="lg:hidden absolute inset-0 z-[25] bg-[#101C1F] flex flex-col pb-[64px]">
            <div className="flex-1 overflow-y-auto panel-scroll pt-safe">
              {mobileTab === 'shop' ? (
                <ShopPanel
                  progress={progress}
                  requestedSection={shopSectionRequest?.section}
                  sectionRequestNonce={shopSectionRequest?.nonce}
                  onConvertScore={handleConvertScore}
                  onRollGacha={handleRollGacha}
                  onBuyUpgrade={handleBuyUpgrade}
                  onSelectOrUnlockStarter={handleSelectOrUnlockStarter}
                  onUnlockOrToggleShiny={handleUnlockOrToggleShiny}
                  onUnlockOrEquipSkin={handleUnlockOrEquipSkin}
                  onClearSkin={handleClearSkin}
                />
              ) : mobileTab === 'ranking' ? (
                <RankingPanel
                  user={user}
                  authLoading={authLoading}
                  displayName={progress.displayName}
                  entries={rankings}
                  rankingsLoading={rankingsLoading}
                  rankingsError={rankingsError}
                  arenaEntries={arenaRankings}
                  arenaRankingsLoading={arenaRankingsLoading}
                  arenaRankingsError={arenaRankingsError}
                  tdEntries={tdRankings}
                  tdRankingsLoading={tdRankingsLoading}
                  tdRankingsError={tdRankingsError}
                  pvpEntries={pvpRankings}
                  pvpRankingsLoading={pvpRankingsLoading}
                  pvpRankingsError={pvpRankingsError}
                  requestedBoardMode={rankingModeRequest?.mode}
                  requestedDifficulty={rankingModeRequest?.difficulty}
                  selectedDifficulty={selectedDifficulty}
                  boardModeRequestNonce={rankingModeRequest?.nonce}
                  onSignIn={() => {
                    void handleSignIn();
                  }}
                  onSignOut={() => {
                    void handleSignOut();
                  }}
                  onUpdateDisplayName={handleUpdateDisplayName}
                />
              ) : (
                <BestiaryPanel
                  progress={progress}
                  activeBuild={hud.buildSlots}
                  isPlaying={false}
                />
              )}
            </div>
          </div>
        )}

        {/* Mobile Thumb-Zone Bottom Navigation Bar (only on TITLE_MENU — hidden during active play!) */}
        {isMenuOpen && (
          <nav
            aria-label="Navegação principal"
            className="lg:hidden absolute bottom-0 left-0 right-0 z-30 h-[56px] pb-safe bg-[#0D1719]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 items-center"
          >
            <button
              type="button"
              onClick={() => handleSelectMobileTab('play')}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                mobileTab === 'play'
                  ? 'text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Compass className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-tight leading-none">
                {tNav('Jogar')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMobileTab('shop')}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                mobileTab === 'shop'
                  ? 'text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Store className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-tight leading-none">
                {tNav('Loja')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMobileTab('ranking')}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                mobileTab === 'ranking'
                  ? 'text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Trophy className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-tight leading-none">
                {tNav('Ranking')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMobileTab('bestiary')}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                mobileTab === 'bestiary'
                  ? 'text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-semibold tracking-tight leading-none">
                {tNav('Bestiário')}
              </span>
            </button>
          </nav>
        )}

        {/* Level-Up Roguelite 1-of-3 Choice Modal (TMs & Utility Items only) */}
        {gameState === 'LEVEL_UP' && levelUpData && (
          <LevelUpModal
            level={levelUpData.level}
            starter={runStarter}
            visualDexId={hud.visualDexId ?? runVisual.dexId}
            visualPokeApiSpriteId={
              hud.visualPokeApiSpriteId ?? runVisual.pokeApiSpriteId
            }
            visualName={hud.activeDisplayName ?? runVisual.displayName}
            visualColor={
              hud.visualColor ??
              (runIsShiny
                ? runVisual.shinyFallbackColor
                : runVisual.fallbackColor)
            }
            isShiny={runIsShiny}
            choices={levelUpData.choices}
            onSelect={handleLevelUpSelect}
          />
        )}

        {/* Story Mode Dialogue Box */}
        {gameState === 'STORY_DIALOGUE' && storyDialogueData && (
          <StoryDialogueModal
            payload={storyDialogueData}
            onComplete={handleStoryDialogueComplete}
          />
        )}

        {/* Story Mode Lost Pokéball Partner Choice Modal */}
        {gameState === 'STORY_POKEBALL_CHOICE' && (
          <StoryPokeballModal
            progress={progress}
            onChoosePartner={handleChooseStoryPartner}
          />
        )}

        {/* Boss Defeat 1-of-3 Combat Attribute Choice Modal */}
        {gameState === 'BOSS_REWARD' && bossRewardData && (
          <BossRewardModal
            payload={bossRewardData}
            onSelect={handleBossAttributeSelect}
          />
        )}

        {/* Arena Wave-Clear 1-of-4 Upgrade Modal */}
        {gameState === 'WAVE_UPGRADE' && arenaUpgradeData && (
          <ArenaUpgradeModal
            payload={arenaUpgradeData}
            starter={activeStarter}
            visualDexId={hud.visualDexId ?? activeVisual.dexId}
            visualPokeApiSpriteId={
              hud.visualPokeApiSpriteId ?? activeVisual.pokeApiSpriteId
            }
            visualName={hud.activeDisplayName ?? activeVisual.displayName}
            visualColor={
              hud.visualColor ??
              (activeIsShiny
                ? activeVisual.shinyFallbackColor
                : activeVisual.fallbackColor)
            }
            isShiny={activeIsShiny}
            hp={hud.hp}
            maxHp={hud.maxHp}
            onSelect={handleArenaUpgradeSelect}
          />
        )}

        {/* Skill Tree 3-Branch Constellation Modal */}
        {gameState === 'SKILL_TREE' && skillTreeData && (
          <SkillTreeModal
            payload={skillTreeData}
            starter={activeStarter}
            visualDexId={hud.visualDexId ?? activeVisual.dexId}
            visualPokeApiSpriteId={
              hud.visualPokeApiSpriteId ?? activeVisual.pokeApiSpriteId
            }
            visualName={hud.activeDisplayName ?? activeVisual.displayName}
            visualColor={
              hud.visualColor ??
              (activeIsShiny
                ? activeVisual.shinyFallbackColor
                : activeVisual.fallbackColor)
            }
            isShiny={activeIsShiny}
            hp={hud.hp}
            maxHp={hud.maxHp}
            colorblindMode={displaySettings.colorblindMode}
            onUnlockNode={handleUnlockSkillTreeNode}
            onClose={handleCloseSkillTree}
          />
        )}

        {/* Pause Modal */}
        {gameState === 'PAUSED' && !showDisplaySettings && (
          <PauseModal
            mode={activeRunMode}
            wave={activeRunMode === 'tower_defense' ? tdHud.wave : hud.wave}
            score={activeRunMode === 'tower_defense' ? tdHud.score : hud.score}
            koCount={activeRunMode === 'tower_defense' ? tdHud.koCount : hud.koCount}
            soundEnabled={progress.soundEnabled}
            onResume={handleResume}
            onFinishAndClaimRun={handleFinishAndClaimRun}
            onRestart={
              activeRunMode === 'pvp'
                ? () => {
                    handleQuitToTitle();
                    handleOpenPvpLobby();
                  }
                : handleStartGame
            }
            onQuitToTitle={handleQuitToTitle}
            onToggleSound={handleToggleSound}
            onOpenDisplaySettings={handleOpenDisplaySettings}
          />
        )}

        {/* Live Display Settings Modal (Screen Size / Zoom, Rotation, Controls & HUD Opacity) */}
        {showDisplaySettings && !showControlEditor && (
          <DisplaySettingsModal
            settings={displaySettings}
            isInRun={!isMenuOpen}
            onChange={setDisplaySettings}
            onOpenControlEditor={() => {
              soundEngine.playUi('modal_open');
              setShowControlEditor(true);
            }}
            onClose={handleCloseDisplaySettings}
          />
        )}

        {/* Full-Viewport Interactive Drag & Resize Controls Layout Editor */}
        {showControlEditor && (
          <ControlLayoutEditor
            layout={displaySettings.controlsLayout}
            hudOpacity={displaySettings.hudOpacity}
            colorblindMode={displaySettings.colorblindMode}
            onChange={(nextLayout) =>
              setDisplaySettings((prev) => ({
                ...prev,
                controlsLayout: nextLayout,
              }))
            }
            onClose={() => {
              soundEngine.playUi('modal_close');
              setShowControlEditor(false);
            }}
          />
        )}

        {/* Story Mode 20-Chapter Campaign Map & Chapter Selector Modal */}
        <StoryChaptersModal
          open={showStoryChapters}
          progress={progress}
          unlockAllChapters={isTesterFullUnlockUser(user, progress.displayName)}
          onSelectChapter={launchStoryFromChapter}
          onClose={() => setShowStoryChapters(false)}
        />

        {/* Arena Co-op & PvP (2-3 Players) Public & Private Room Lobby Modal */}
        <ArenaCoopLobbyModal
          open={showArenaCoopLobby}
          lobbyMode={lobbyMode}
          profile={
            {
              name: progress.displayName,
              starterId: activeStarter.id,
              visualDexId: activeVisual.dexId,
              visualPokeApiSpriteId: activeVisual.pokeApiSpriteId,
              visualColor: activeIsShiny
                ? activeVisual.shinyFallbackColor
                : activeVisual.fallbackColor,
              visualName: activeVisual.displayName,
              isShiny: activeIsShiny,
            } satisfies CoopPlayerProfile
          }
          onUpdateDisplayName={handleUpdateDisplayName}
          onMatchStart={handleCoopMatchStart}
          onClose={() => setShowArenaCoopLobby(false)}
        />

        {/* Game Over Summary Modal */}
        {gameState === 'GAME_OVER' && runSummary && (
          <GameOverModal
            summary={runSummary}
            user={user}
            publishingRanking={publishingRanking}
            onPlayAgain={
              runSummary.mode === 'pvp' ? handleOpenPvpLobby : handleStartGame
            }
            onOpenShop={handleOpenShopAfterRun}
            onOpenRanking={handleOpenRankingAfterRun}
            onSignInAndPublish={() => {
              void handleSignInAndPublish();
            }}
            onBackToTitle={handleQuitToTitle}
          />
        )}

        {/* Loading Transition Layer with Random Gameplay Tips */}
        {loadingRunMode !== null && (
          <LoadingTipsOverlay
            mode={loadingRunMode}
            starter={loadingStarter}
            visualDexId={loadingVisual.dexId}
            visualPokeApiSpriteId={loadingVisual.pokeApiSpriteId}
            visualName={loadingVisual.displayName}
            visualColor={
              loadingIsShiny
                ? loadingVisual.shinyFallbackColor
                : loadingVisual.fallbackColor
            }
            isShiny={loadingIsShiny}
            isNewPlayer={progress.totalRuns < 3 || progress.bestScore < 1200}
            onComplete={() => launchRunNow(loadingRunMode)}
          />
        )}
      </main>

      {/* Persistent Desktop Companion Rail (Full 1440px Studio Presence) */}
      <aside className="hidden lg:flex w-[390px] xl:w-[416px] shrink-0 h-full bg-[#101C1F] border-l border-white/10 flex-col">
        <div className="p-3 border-b border-white/10 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B1416] border border-white/8">
            <button
              type="button"
              onClick={() => handleSelectDesktopTab('shop')}
              className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                desktopTab === 'shop'
                  ? 'bg-[#192D32] text-amber-300 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tNav('Loja')}
            </button>
            <button
              type="button"
              onClick={() => handleSelectDesktopTab('ranking')}
              className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                desktopTab === 'ranking'
                  ? 'bg-[#192D32] text-amber-300 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tNav('Ranking')}
            </button>
            <button
              type="button"
              onClick={() => handleSelectDesktopTab('bestiary')}
              className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                desktopTab === 'bestiary'
                  ? 'bg-[#192D32] text-amber-300 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {gameState === 'PLAYING' || gameState === 'WAVE_UPGRADE'
                ? tNav('Build')
                : tNav('Bestiário')}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto panel-scroll">
          {desktopTab === 'shop' ? (
            <ShopPanel
              progress={progress}
              requestedSection={shopSectionRequest?.section}
              sectionRequestNonce={shopSectionRequest?.nonce}
              onConvertScore={handleConvertScore}
              onRollGacha={handleRollGacha}
              onBuyUpgrade={handleBuyUpgrade}
              onSelectOrUnlockStarter={handleSelectOrUnlockStarter}
              onUnlockOrToggleShiny={handleUnlockOrToggleShiny}
              onUnlockOrEquipSkin={handleUnlockOrEquipSkin}
              onClearSkin={handleClearSkin}
            />
          ) : desktopTab === 'ranking' ? (
            <RankingPanel
              user={user}
              authLoading={authLoading}
              displayName={progress.displayName}
              entries={rankings}
              rankingsLoading={rankingsLoading}
              rankingsError={rankingsError}
              arenaEntries={arenaRankings}
              arenaRankingsLoading={arenaRankingsLoading}
              arenaRankingsError={arenaRankingsError}
              tdEntries={tdRankings}
              tdRankingsLoading={tdRankingsLoading}
              tdRankingsError={tdRankingsError}
              pvpEntries={pvpRankings}
              pvpRankingsLoading={pvpRankingsLoading}
              pvpRankingsError={pvpRankingsError}
              requestedBoardMode={rankingModeRequest?.mode}
              requestedDifficulty={rankingModeRequest?.difficulty}
              selectedDifficulty={selectedDifficulty}
              boardModeRequestNonce={rankingModeRequest?.nonce}
              onSignIn={() => {
                void handleSignIn();
              }}
              onSignOut={() => {
                void handleSignOut();
              }}
              onUpdateDisplayName={handleUpdateDisplayName}
            />
          ) : (
            <BestiaryPanel
              progress={progress}
              mode={activeRunMode}
              arenaAttributeCap={hud.arenaAttributeCap}
              activeBuild={hud.buildSlots}
              activeAttributes={hud.attributeSlots}
              isPlaying={
                gameState === 'PLAYING' ||
                gameState === 'LEVEL_UP' ||
                gameState === 'BOSS_REWARD' ||
                gameState === 'WAVE_UPGRADE' ||
                gameState === 'SKILL_TREE' ||
                gameState === 'STORY_DIALOGUE' ||
                gameState === 'STORY_POKEBALL_CHOICE' ||
                gameState === 'PAUSED'
              }
            />
          )}
        </div>
      </aside>

      <OfflineIndicator />
      <PWAUpdateBanner />
    </div>
    </I18nProvider>
  );
}

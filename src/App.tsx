import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  deleteCloudSaveState,
  saveGameStateToCloud,
  signInWithGoogle,
  signOutGoogle,
  subscribeCloudSave,
  syncUserProfileToCloud,
} from './firebase';
import {
  createInitialSaveState,
  getChapterCutscene,
  getStepDialog,
  reconcileStoryStep,
  STORY_STEPS,
} from './data/storyData';
import { SCHOOL_RETURN, TILE_SIZE, WHOLESALE_MAP } from './world/mapData';
import { WorldBridge } from './world/simulation';
import {
  ChallengeOutcomeMeta,
  ChallengePanel,
} from './components/ChallengePanel';
import { ChapterCutscene } from './components/ChapterCutscene';
import { DialogBox } from './components/DialogBox';
import { StepChallengePanel } from './components/StepChallengePanel';
import { EndingScreenModal } from './components/EndingScreenModal';
import { GameHUD } from './components/GameHUD';
import { PauseMenuModal } from './components/PauseMenuModal';
import { QuestLogModal } from './components/QuestLogModal';
import { UpgradeShopModal } from './components/UpgradeShopModal';
import { TitleScreen } from './components/TitleScreen';
import { VirtualControls } from './components/VirtualControls';
import {
  ChallengeData,
  CutsceneData,
  DialogLine,
  DisplayPreference,
  GameSaveState,
  GradeLevel,
  InteractableInfo,
  InteractableType,
  PlayerGender,
  TimePhase,
  UniformId,
} from './types/game';
import {
  loadDisplayPreference,
  saveDisplayPreference,
  toggleFullscreenSafe,
  useViewportDisplay,
} from './utils/displayMode';
import {
  generateBab4AuditChallenge,
  generateBab6ShuChallenge,
  generateGrosirChallenge,
  generateHppMarginChallenge,
  generateKasirChallenge,
  generateKedaluwarsaChallenge,
  generatePapanHargaChallenge,
  generateRandomEventChallenge,
  generateSimpananChallenge,
  generateStokOpnameChallenge,
  generateTitipanChallenge,
} from './utils/numeracyEngine';
import {
  generateBukuUtang,
  generateDataPengunjung,
  generateDiskonBertingkat,
  generateKasirLengkap,
  generateKemasUlang,
  generatePanenKebun,
  generatePesanStok,
  generateResepKantin,
  generateStrategiHarga,
} from './utils/shopChallenges';
import {
  applyCashierSale,
  restockShelves,
  saleEarnings,
  satisfactionMultiplier,
} from './utils/shopStock';
import {
  UpgradeKey,
  buyUpgrade,
  earningsMultiplier,
  restockTopUp,
  saleDraw,
  shelfCapacity,
} from './utils/upgrades';
import { satisfactionAfterWalkout } from './utils/queue';
import { soundFX } from './utils/sound';
import {
  clearSaveState,
  loadSaveState,
  persistSaveState,
} from './utils/storage';

// three.js is most of the download; the title screen should not wait for it
const GameCanvas3D = lazy(() => import('./world/GameCanvas3D'));

function getTimePhase(minutes: number): TimePhase {
  if (minutes < 570) return 'PAGI';
  if (minutes < 630) return 'ISTIRAHAT';
  if (minutes < 810) return 'SIANG';
  return 'PULANG';
}

/** Places that always have a job going, whatever the story is up to. */
const STATION_JOBS: Partial<
  Record<InteractableType, (grade: GradeLevel) => ChallengeData>
> = {
  npc_bu_tini: generateResepKantin,
  npc_pak_budi: generateDataPengunjung,
  npc_bu_ijah: generateStrategiHarga,
  npc_bang_jali: generateDiskonBertingkat,
  obj_buku_utang: generateBukuUtang,
  obj_gudang: generatePesanStok,
  obj_kebun: generatePanenKebun,
  obj_timbangan: generateKemasUlang,
};

function buildStoryChallenge(
  challengeId: string,
  save: GameSaveState
): ChallengeData {
  const grade = save.profile.gradeLevel;
  switch (challengeId) {
    case 'challenge_b1_grosir':
      return generateGrosirChallenge(grade, save.cash, 'bab1');
    case 'challenge_b2_hpp':
      return generateHppMarginChallenge(grade);
    case 'challenge_b3_kedaluwarsa':
      return generateKedaluwarsaChallenge(grade);
    case 'challenge_b4_opname':
      return generateStokOpnameChallenge(grade);
    case 'challenge_b5_titipan':
      return generateTitipanChallenge(grade);
    case 'challenge_b6_simpanan':
      return generateSimpananChallenge(grade);
    case 'challenge_b2_harga':
      return generatePapanHargaChallenge(grade, 'bab2');
    case 'challenge_b3_istirahat':
      return generateKasirLengkap(grade, 'bab3', 'Riko (8B)');
    case 'challenge_b2_warung':
      return generateStrategiHarga(grade);
    case 'challenge_b3_resep':
      return generateResepKantin(grade);
    case 'challenge_b4_utang':
      return generateBukuUtang(grade);
    case 'challenge_b5_kebun':
      return generatePanenKebun(grade);
    case 'challenge_b6_data':
      return generateDataPengunjung(grade);
    case 'challenge_b4_bukukas':
      return generateBab4AuditChallenge(grade);
    case 'challenge_b5_osis':
      return generateGrosirChallenge(grade, save.cash, 'bab5');
    case 'challenge_b6_shu':
    default:
      return generateBab6ShuChallenge(grade, save.profile.name);
  }
}

export default function App() {
  const [savedOnDisk, setSavedOnDisk] = useState<GameSaveState | null>(() =>
    loadSaveState()
  );
  const [save, setSave] = useState<GameSaveState | null>(null);
  const [screen, setScreen] = useState<'TITLE' | 'PLAYING'>('TITLE');

  const [nearest, setNearest] = useState<InteractableInfo | null>(null);
  const [dialogLines, setDialogLines] = useState<DialogLine[] | null>(null);
  const [pendingChallengeAfterDialog, setPendingChallengeAfterDialog] =
    useState<ChallengeData | null>(null);
  const [pendingAdvanceAfterDialog, setPendingAdvanceAfterDialog] =
    useState(false);

  const [cutsceneQueue, setCutsceneQueue] = useState<CutsceneData[]>([]);
  const [pendingWelcomeDialog, setPendingWelcomeDialog] = useState<
    DialogLine[] | null
  >(null);
  const [pendingEndingAfterCutscene, setPendingEndingAfterCutscene] =
    useState(false);
  const [endingModalOpen, setEndingModalOpen] = useState(false);
  const [upgradeShopOpen, setUpgradeShopOpen] = useState(false);

  const [activeChallenge, setActiveChallenge] = useState<{
    data: ChallengeData;
    advancesStoryStep: boolean;
  } | null>(null);

  const [questLogOpen, setQuestLogOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [cashierFeedback, setCashierFeedback] = useState<{
    seq: number;
    type: 'correct' | 'wrong' | null;
  }>({ seq: 0, type: null });
  const [deliveryAnimSeq, setDeliveryAnimSeq] = useState(0);
  const [coinBurstSeq, setCoinBurstSeq] = useState(0);
  const [priceBoardTransitioning, setPriceBoardTransitioning] = useState(false);
  const priceBoardTimerRef = useRef<number | null>(null);

  const [displayPreference, setDisplayPreference] = useState<DisplayPreference>(
    () => loadDisplayPreference()
  );
  const {
    device: displayDevice,
    hasTouch,
    isCompactHeight,
  } = useViewportDisplay(displayPreference);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  const [showTouchControls, setShowTouchControls] = useState<boolean>(
    () => hasTouch || displayDevice === 'mobile' || displayDevice === 'tablet'
  );
  const [joystickVector, setJoystickVector] = useState({ x: 0, y: 0 });
  const [actionTriggerCount, setActionTriggerCount] = useState(0);

  const handleChangeDisplayPreference = useCallback(
    (pref: DisplayPreference) => {
      setDisplayPreference(pref);
      saveDisplayPreference(pref);
      if (pref === 'mobile' || pref === 'tablet' || pref === 'ifp') {
        setShowTouchControls(true);
      } else {
        setShowTouchControls(hasTouch);
      }
    },
    [hasTouch]
  );

  const handleToggleFullscreen = useCallback(async () => {
    const next = await toggleFullscreenSafe();
    setIsFullscreen(next);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'idle' | 'saving' | 'synced' | 'error'
  >('idle');
  const [authError, setAuthError] = useState<string | null>(null);

  const cloudTimerRef = useRef<number | null>(null);
  const lastMajorKeyRef = useRef<string>('');
  const latestSaveRef = useRef<GameSaveState | null>(null);
  const screenRef = useRef<'TITLE' | 'PLAYING'>(screen);
  const activeAuthUidRef = useRef<string | null>(null);

  useEffect(() => {
    latestSaveRef.current = save;
  }, [save]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  const flushCloudSave = useCallback(
    async (uid: string, state: GameSaveState) => {
      if (cloudTimerRef.current !== null) {
        window.clearTimeout(cloudTimerRef.current);
        cloudTimerRef.current = null;
      }
      setCloudSyncStatus('saving');
      try {
        await saveGameStateToCloud(uid, state);
        setCloudSyncStatus('synced');
      } catch (err) {
        console.error('Cloud save error:', err);
        setCloudSyncStatus('error');
      }
    },
    []
  );

  // Firebase Authentication listener + Firestore Cloud Save subscription
  useEffect(() => {
    let unsubCloud: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubCloud) {
        unsubCloud();
        unsubCloud = null;
      }

      setAuthUser(user);
      setAuthReady(true);
      activeAuthUidRef.current = user?.uid ?? null;

      if (!user) {
        setCloudLoading(false);
        setCloudSyncStatus('idle');
        setSavedOnDisk(loadSaveState(null));
        return;
      }

      setCloudLoading(true);
      setSavedOnDisk(loadSaveState(user.uid));

      if (user.emailVerified !== false) {
        void syncUserProfileToCloud(user).catch((err) => {
          console.error('Failed to sync profile:', err);
        });
      }

      unsubCloud = subscribeCloudSave(
        user.uid,
        (cloudSave) => {
          setCloudLoading(false);
          if (cloudSave) {
            persistSaveState(cloudSave, user.uid);
            setSavedOnDisk(cloudSave);
            setCloudSyncStatus('synced');
          } else if (
            screenRef.current === 'PLAYING' &&
            latestSaveRef.current
          ) {
            void flushCloudSave(user.uid, latestSaveRef.current);
          } else {
            setSavedOnDisk(loadSaveState(user.uid));
          }
        },
        (err) => {
          console.error('Cloud subscription error:', err);
          setCloudLoading(false);
          setCloudSyncStatus('error');
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubCloud) unsubCloud();
    };
  }, [flushCloudSave]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setAuthError('Login Google dibatalkan.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Popup login diblokir oleh browser. Izinkan popup lalu coba lagi.'
        );
      } else {
        setAuthError('Gagal masuk dengan Google. Silakan coba lagi.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleGoogleSignOut = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authUser && latestSaveRef.current && screenRef.current === 'PLAYING') {
        await flushCloudSave(authUser.uid, latestSaveRef.current);
      }
      await signOutGoogle();
      setMenuOpen(false);
      setQuestLogOpen(false);
      setEndingModalOpen(false);
      setCutsceneQueue([]);
      setDialogLines(null);
      setActiveChallenge(null);
      setSave(null);
      setScreen('TITLE');
    } catch {
      setAuthError('Gagal keluar dari akun Google.');
    } finally {
      setAuthLoading(false);
    }
  }, [authUser, flushCloudSave]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (
        document.visibilityState === 'hidden' &&
        activeAuthUidRef.current &&
        latestSaveRef.current
      ) {
        void flushCloudSave(activeAuthUidRef.current, latestSaveRef.current);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (cloudTimerRef.current !== null) {
        window.clearTimeout(cloudTimerRef.current);
      }
    };
  }, [flushCloudSave]);

  // Sync sound, BGM volume & save to localStorage + throttled Firestore cloud sync
  useEffect(() => {
    if (!save) return;
    soundFX.setEnabled(save.soundEnabled);
    soundFX.setBgmVolume(save.bgmVolume);
    const uid = authUser?.uid ?? null;
    persistSaveState(save, uid);
    setSavedOnDisk(save);

    if (!uid) return;

    const majorKey = `${save.chapter}|${save.stepIndex}|${save.storyCompleted}|${save.challengesSolved}|${save.currentMap}|${save.pricesSet}|${save.cash}|${save.numeracyPoints}|${save.soundEnabled}|${save.bgmVolume}|${save.queueTimerEnabled}|${save.pendingDeliveryBoxes}`;

    if (majorKey !== lastMajorKeyRef.current) {
      lastMajorKeyRef.current = majorKey;
      void flushCloudSave(uid, save);
    } else if (cloudTimerRef.current === null) {
      cloudTimerRef.current = window.setTimeout(() => {
        cloudTimerRef.current = null;
        if (latestSaveRef.current && activeAuthUidRef.current === uid) {
          void flushCloudSave(uid, latestSaveRef.current);
        }
      }, 15000);
    }
  }, [save, authUser, flushCloudSave]);

  // Sync BGM with screen and current map
  useEffect(() => {
    if (screen === 'PLAYING' && save) {
      soundFX.startBgm(save.currentMap);
      soundFX.setBgmTheme(save.currentMap);
    } else {
      soundFX.stopBgm();
    }
    return () => {
      // Stop only when unmounting root
    };
  }, [screen, save?.currentMap]);

  const activeStep = useMemo(() => {
    if (!save || save.storyCompleted) return null;
    return STORY_STEPS[save.stepIndex] ?? null;
  }, [save]);

  const timePhase = useMemo(
    () => (save ? getTimePhase(save.timeMinutes) : 'PAGI'),
    [save]
  );

  const activeCutscene = cutsceneQueue[0] ?? null;

  useEffect(() => {
    return () => {
      if (priceBoardTimerRef.current !== null) {
        window.clearTimeout(priceBoardTimerRef.current);
      }
    };
  }, []);

  const openChallenge = useCallback(
    (data: ChallengeData, advancesStoryStep: boolean) => {
      if (priceBoardTimerRef.current !== null) {
        window.clearTimeout(priceBoardTimerRef.current);
        priceBoardTimerRef.current = null;
      }

      if (data.stationKind === 'papan_harga') {
        soundFX.playPriceBoardOpen();
        setPriceBoardTransitioning(true);
        priceBoardTimerRef.current = window.setTimeout(() => {
          priceBoardTimerRef.current = null;
          setPriceBoardTransitioning(false);
          setActiveChallenge({ data, advancesStoryStep });
        }, 160);
      } else {
        setActiveChallenge({ data, advancesStoryStep });
      }
    },
    []
  );

  const isOverlayPaused = Boolean(
    dialogLines ||
      activeChallenge ||
      priceBoardTransitioning ||
      questLogOpen ||
      upgradeShopOpen ||
      menuOpen ||
      activeCutscene ||
      endingModalOpen
  );

  // Passive clock progression
  useEffect(() => {
    if (screen !== 'PLAYING' || !save || isOverlayPaused) return;

    const timer = window.setInterval(() => {
      setSave((prev) => {
        if (!prev) return prev;
        let nextMinutes = prev.timeMinutes + 1;
        let nextDay = prev.day;
        if (nextMinutes >= 930) {
          nextMinutes = 435;
          nextDay += 1;
        }
        return {
          ...prev,
          timeMinutes: nextMinutes,
          day: nextDay,
        };
      });
    }, 1200);

    return () => window.clearInterval(timer);
  }, [screen, save !== null, isOverlayPaused]);

  const handleStartNew = (
    name: string,
    uniform: UniformId,
    gradeLevel: GradeLevel,
    gender: PlayerGender
  ) => {
    soundFX.unlock();
    const fresh = createInitialSaveState(name, uniform, gradeLevel, gender);
    const uid = authUser?.uid ?? null;
    soundFX.setEnabled(fresh.soundEnabled);
    soundFX.setBgmVolume(fresh.bgmVolume);
    soundFX.startBgm('school');
    setSave(fresh);
    persistSaveState(fresh, uid);
    setSavedOnDisk(fresh);
    if (uid) {
      lastMajorKeyRef.current = '';
      void flushCloudSave(uid, fresh);
    }
    setEndingModalOpen(false);
    setScreen('PLAYING');

    // Play Bab 1 start cutscene, followed by Bu Rahma's welcome dialog
    setCutsceneQueue([getChapterCutscene(1, 'start', fresh.profile.name)]);
    setPendingWelcomeDialog([
      {
        speakerId: 'bu_rahma',
        speakerName: 'Bu Rahma',
        speakerRole: 'Guru Pembina Koperasi',
        expression: 'happy',
        text: `Selamat datang di SMP Harapan Nusantara, ${fresh.profile.name} (Level Kelas ${gradeLevel})! Temui Ibu di depan Koperasi Sekolah sebelah utara lapangan ya.`,
      },
    ]);
  };

  const handleContinue = () => {
    soundFX.unlock();
    const stored = savedOnDisk ?? loadSaveState(authUser?.uid ?? null);
    if (!stored) return;
    const existing = reconcileStoryStep(stored);
    soundFX.setEnabled(existing.soundEnabled);
    soundFX.setBgmVolume(existing.bgmVolume);
    soundFX.startBgm(existing.currentMap);
    setSave(existing);
    setScreen('PLAYING');
    soundFX.playNotification();
  };

  const advanceStoryStep = useCallback(() => {
    if (!save) return;
    const prevChapter = save.chapter;
    const nextIndex = save.stepIndex + 1;

    if (nextIndex >= STORY_STEPS.length) {
      setSave((prev) => (prev ? { ...prev, storyCompleted: true } : prev));
      setCutsceneQueue([
        getChapterCutscene(6, 'end', save.profile.name),
      ]);
      setPendingEndingAfterCutscene(true);
      return;
    }

    const nextStep = STORY_STEPS[nextIndex];
    let nextTime = save.timeMinutes;
    if (nextStep.id === 'b3_talk_rahma') {
      nextTime = 575; // 09:35 (Istirahat)
    } else if (nextStep.id === 'b4_sari_panic') {
      nextTime = 665; // 11:05 (Siang)
    } else if (nextStep.id === 'b6_rahma_final') {
      nextTime = 825; // 13:45 (Pulang / Pentas Seni)
    }

    setSave((prev) =>
      prev
        ? {
            ...prev,
            stepIndex: nextIndex,
            chapter: nextStep.chapter,
            timeMinutes: nextTime,
          }
        : prev
    );

    if (nextStep.chapter > prevChapter) {
      // Chapter end -> next chapter start cutscene!
      setCutsceneQueue([
        getChapterCutscene(prevChapter, 'end', save.profile.name),
        getChapterCutscene(nextStep.chapter, 'start', save.profile.name),
      ]);
    } else {
      soundFX.playNotification();
    }
  }, [save]);

  const handleCutsceneContinue = useCallback(() => {
    setCutsceneQueue((prev) => {
      const rest = prev.slice(1);
      if (rest.length === 0) {
        if (pendingWelcomeDialog) {
          setDialogLines(pendingWelcomeDialog);
          setPendingWelcomeDialog(null);
        }
        if (pendingEndingAfterCutscene) {
          setPendingEndingAfterCutscene(false);
          setEndingModalOpen(true);
          soundFX.playSuccess();
        }
      }
      return rest;
    });
  }, [pendingWelcomeDialog, pendingEndingAfterCutscene]);

  const triggerRandomEvent = useCallback(() => {
    if (!save) return;
    soundFX.playNotification();
    const ev = generateRandomEventChallenge(save.profile.gradeLevel);
    setActiveChallenge({
      data: ev,
      advancesStoryStep: false,
    });
  }, [save]);

  const handleInteract = useCallback(
    (id: InteractableType) => {
      if (!save || isOverlayPaused) return;

      // 1. Portals
      if (id === 'portal_to_wholesale') {
        soundFX.playPortal();
        setNearest(null);
        setSave((prev) =>
          prev
            ? {
                ...prev,
                currentMap: 'wholesale',
                playerX: WHOLESALE_MAP.spawn.x * TILE_SIZE,
                playerY: WHOLESALE_MAP.spawn.y * TILE_SIZE,
              }
            : prev
        );
        return;
      }

      if (id === 'portal_to_school') {
        soundFX.playPortal();
        setNearest(null);
        if (save.pendingDeliveryBoxes) {
          setDeliveryAnimSeq((s) => s + 1);
        }
        setSave((prev) =>
          prev
            ? {
                ...prev,
                currentMap: 'school',
                playerX: Math.round(SCHOOL_RETURN.x * TILE_SIZE),
                playerY: SCHOOL_RETURN.y * TILE_SIZE,
              }
            : prev
        );
        return;
      }

      soundFX.playBlip(560, 0.05, 0.04);

      // 2. Active Story Step Match
      if (activeStep && activeStep.targetId === id) {
        const lines = getStepDialog(activeStep.id, save.profile.name);
        const ch =
          activeStep.requiresChallenge && activeStep.challengeId
            ? buildStoryChallenge(activeStep.challengeId, save)
            : null;

        // A step with nothing to say must not open an empty dialog: DialogBox
        // renders nothing for it, yet the world stays paused behind it and
        // the player is stuck for good.
        if (lines.length === 0) {
          if (ch) openChallenge(ch, true);
          else advanceStoryStep();
          return;
        }
        setDialogLines(lines);

        if (ch) {
          setPendingChallengeAfterDialog(ch);
          setPendingAdvanceAfterDialog(false);
        } else {
          setPendingChallengeAfterDialog(null);
          setPendingAdvanceAfterDialog(true);
        }
        return;
      }

      // 3. Direct Station Challenges
      const grade = save.profile.gradeLevel;
      if (id === 'obj_kasir') {
        // The prompt names whoever is at the front: "Layani Riko (Puas)"
        const buyer = nearest?.actionLabel.match(/^Layani (.+) \(/)?.[1];
        openChallenge(
          Math.random() < 0.7
            ? generateKasirLengkap(grade, 'free', buyer)
            : generateKasirChallenge(grade, 'free', buyer ?? 'Siswa Antrean'),
          false
        );
        return;
      }
      if (id === 'obj_papan_harga') {
        openChallenge(generatePapanHargaChallenge(grade, 'free'), false);
        return;
      }
      if (
        id === 'obj_rak_tulis' ||
        id === 'obj_rak_snack' ||
        id === 'obj_rak_atribut'
      ) {
        if (save.chapter >= 2 && Math.random() < 0.45) {
          soundFX.playNotification();
          openChallenge(generateRandomEventChallenge(grade), false);
        } else {
          openChallenge(generatePapanHargaChallenge(grade, 'free'), false);
        }
        return;
      }
      if (id === 'npc_pak_darto') {
        openChallenge(
          generateGrosirChallenge(grade, save.cash, 'free'),
          false
        );
        return;
      }

      const job = STATION_JOBS[id];
      if (job) {
        openChallenge(job(grade), false);
        return;
      }

      // 4. Casual NPC Chats with expressions
      const hintLine = save.storyCompleted
        ? 'Koperasi kita sudah sehat dan ramai! Kamu bisa melayani antrean atau cek Rekap CSV.'
        : `Jangan lupa tujuan kita sekarang: ${activeStep?.objective ?? ''}`;

      if (id === 'npc_bu_rahma') {
        setDialogLines([
          {
            speakerId: 'bu_rahma',
            speakerName: 'Bu Rahma',
            speakerRole: 'Guru Pembina Koperasi',
            expression: save.satisfaction >= 3.5 ? 'happy' : 'annoyed',
            text: `Semangat terus, ${save.profile.name}! ${hintLine}`,
          },
        ]);
      } else if (id === 'npc_sari') {
        setDialogLines([
          {
            speakerId: 'sari',
            speakerName: 'Sari',
            speakerRole: 'Bendahara Koperasi',
            expression: save.chapter === 4 ? 'annoyed' : 'happy',
            text: `Hai ${save.profile.name}! Aku lagi merapikan nota koperasi nih. ${hintLine}`,
          },
        ]);
      } else if (id === 'npc_dimas') {
        setDialogLines([
          {
            speakerId: 'dimas',
            speakerName: 'Dimas',
            speakerRole: 'Ketua OSIS',
            expression: 'happy',
            text: `Halo ${save.profile.name}! OSIS selalu siap dukung koperasi sekolah. ${hintLine}`,
          },
        ]);
      }
    },
    [
      save,
      isOverlayPaused,
      activeStep,
      nearest,
      openChallenge,
      advanceStoryStep,
    ]
  );

  const handleDialogFinish = () => {
    setDialogLines(null);
    if (pendingChallengeAfterDialog) {
      const ch = pendingChallengeAfterDialog;
      setPendingChallengeAfterDialog(null);
      openChallenge(ch, true);
      return;
    }
    if (pendingAdvanceAfterDialog) {
      setPendingAdvanceAfterDialog(false);
      advanceStoryStep();
    }
  };

  const handleCustomerWalkout = useCallback(() => {
    // An abandoned customer costs the co-op its reputation, and reputation
    // multiplies the takings -- so ignoring the counter during break now
    // reaches the till and, through it, the ending.
    soundFX.playError();
    setSave((prev) =>
      prev
        ? { ...prev, satisfaction: satisfactionAfterWalkout(prev.satisfaction) }
        : prev
    );
  }, []);

  const handleBuyUpgrade = (key: UpgradeKey) => {
    setSave((prev) => {
      if (!prev) return prev;
      const result = buyUpgrade(prev.cash, prev.upgrades, key);
      if (!result.ok) return prev;
      soundFX.playSuccess();
      return { ...prev, cash: result.cash, upgrades: result.upgrades };
    });
  };

  const handleWrongAttempt = (challenge: ChallengeData) => {
    if (!save) return;
    if (challenge.stationKind === 'kasir') {
      setCashierFeedback((prev) => ({ seq: prev.seq + 1, type: 'wrong' }));
    }
    setSave((prev) => {
      if (!prev) return prev;
      const cat = challenge.category;
      const curCat = prev.categoryStats[cat];
      return {
        ...prev,
        cash: Math.max(0, prev.cash + challenge.cashDeltaWrong),
        satisfaction: Math.max(
          1.0,
          Math.min(5.0, prev.satisfaction + challenge.satisfactionDeltaWrong)
        ),
        categoryStats: {
          ...prev.categoryStats,
          [cat]: {
            ...curCat,
            attempts: curCat.attempts + 1,
          },
        },
      };
    });
  };

  const handleChallengeComplete = (
    benar: boolean,
    meta?: ChallengeOutcomeMeta
  ) => {
    if (!benar || !activeChallenge || !save) return;

    const { data, advancesStoryStep } = activeChallenge;
    setActiveChallenge(null);

    const pointsEarned = meta?.pointsEarned ?? 100;
    const cat = data.category;

    // Trigger coin particle burst + coin Web Audio SFX on every solved transaction!
    setCoinBurstSeq((s) => s + 1);

    if (data.stationKind === 'kasir') {
      setCashierFeedback((prev) => ({ seq: prev.seq + 1, type: 'correct' }));
    }

    if (data.triggersDeliveryBox && save.currentMap === 'school') {
      setDeliveryAnimSeq((s) => s + 1);
    }

    setSave((prev) => {
      if (!prev) return prev;
      let nextStock = { ...prev.stock };
      let nextPricesSet = prev.pricesSet;
      let nextPendingBoxes = prev.pendingDeliveryBoxes;
      let earned = data.cashDeltaCorrect;

      // Serving a customer takes goods off the shelves. A shelf that was
      // already empty costs the takings rather than the sale itself, so the
      // story can never be blocked by the state of the stock -- and the
      // grosir challenge that refills it is repeatable at will.
      const capacity = shelfCapacity(prev.upgrades);

      if (data.stationKind === 'kasir') {
        const sale = applyCashierSale(
          prev.stock,
          saleDraw(prev.upgrades),
          capacity
        );
        nextStock = sale.stock;
        earned = saleEarnings(
          data.cashDeltaCorrect *
            earningsMultiplier(prev.upgrades) *
            satisfactionMultiplier(prev.satisfaction),
          sale.earningsFactor
        );
      }

      if (data.triggersDeliveryBox) {
        nextStock = restockShelves(
          nextStock,
          restockTopUp(prev.upgrades),
          capacity
        );
        if (prev.currentMap === 'wholesale') {
          nextPendingBoxes = true;
        }
      }
      if (data.stationKind === 'papan_harga') {
        nextPricesSet = true;
      }

      const curCat = prev.categoryStats[cat];

      return {
        ...prev,
        cash: Math.max(0, prev.cash + earned),
        satisfaction: Math.max(
          1.0,
          Math.min(5.0, prev.satisfaction + data.satisfactionDeltaCorrect)
        ),
        numeracyPoints: prev.numeracyPoints + pointsEarned,
        categoryStats: {
          ...prev.categoryStats,
          [cat]: {
            attempts: curCat.attempts + 1,
            correct: curCat.correct + 1,
            points: curCat.points + pointsEarned,
          },
        },
        stock: nextStock,
        pricesSet: nextPricesSet,
        pendingDeliveryBoxes: nextPendingBoxes,
        challengesSolved: prev.challengesSolved + 1,
      };
    });

    if (advancesStoryStep && activeStep) {
      const closingMap: Record<string, string> = {
        b1_go_wholesale: 'b1_complete_after',
        b2_price_board: 'b2_complete_after',
        b3_cashier_rush: 'b3_complete_after',
        b4_audit_kasir: 'b4_complete_after',
        b5_plan_order: 'b5_complete_after',
        b6_shu_kasir: 'b6_epilogue',
      };
      const closingKey = closingMap[activeStep.id];
      if (closingKey) {
        setDialogLines(getStepDialog(closingKey, save.profile.name));
        setPendingAdvanceAfterDialog(true);
      } else {
        advanceStoryStep();
      }
    } else if (data.stationKind !== 'event' && Math.random() < 0.25) {
      window.setTimeout(() => {
        soundFX.playNotification();
        setActiveChallenge({
          data: generateRandomEventChallenge(save.profile.gradeLevel),
          advancesStoryStep: false,
        });
      }, 650);
    }
  };

  const handlePlayerMove = useCallback((x: number, y: number) => {
    setSave((prev) => (prev ? { ...prev, playerX: x, playerY: y } : prev));
  }, []);

  const handleDeliveryAnimPlayed = useCallback(() => {
    setSave((prev) =>
      prev ? { ...prev, pendingDeliveryBoxes: false } : prev
    );
  }, []);

  const handleSetTimePhase = (phase: TimePhase) => {
    const mapClock: Record<TimePhase, number> = {
      PAGI: 450,
      ISTIRAHAT: 580,
      SIANG: 690,
      PULANG: 855,
    };
    soundFX.playNotification();
    setSave((prev) =>
      prev ? { ...prev, timeMinutes: mapClock[phase] } : prev
    );
  };

  const handleResetGame = () => {
    if (priceBoardTimerRef.current !== null) {
      window.clearTimeout(priceBoardTimerRef.current);
      priceBoardTimerRef.current = null;
    }
    if (cloudTimerRef.current !== null) {
      window.clearTimeout(cloudTimerRef.current);
      cloudTimerRef.current = null;
    }
    const uid = authUser?.uid ?? null;
    clearSaveState(uid);
    if (uid) {
      void deleteCloudSaveState(uid).catch((err) => {
        console.error('Failed to delete cloud save:', err);
      });
    }
    setSavedOnDisk(null);
    setSave(null);
    setMenuOpen(false);
    setQuestLogOpen(false);
    setEndingModalOpen(false);
    setCutsceneQueue([]);
    setDialogLines(null);
    setPriceBoardTransitioning(false);
    setActiveChallenge(null);
    setScreen('TITLE');
  };

  const bridgeState: WorldBridge | null = useMemo(() => {
    if (!save) return null;
    return {
      mapId: save.currentMap,
      playerX: save.playerX,
      playerY: save.playerY,
      uniform: save.profile.uniform,
      gender: save.profile.gender,
      displayDevice,
      playerName: save.profile.name,
      timePhase,
      day: save.day,
      stock: save.stock,
      shelfCapacity: shelfCapacity(save.upgrades),
      satisfaction: save.satisfaction,
      activeTargetId: activeStep?.targetId ?? null,
      activeTargetMap: activeStep?.targetMap ?? null,
      paused: isOverlayPaused,
      queueTimerEnabled: save.queueTimerEnabled,
      cashierFeedbackSeq: cashierFeedback.seq,
      cashierFeedbackType: cashierFeedback.type,
      deliveryAnimSeq,
      coinBurstSeq,
    };
  }, [
    save,
    displayDevice,
    timePhase,
    activeStep,
    isOverlayPaused,
    cashierFeedback,
    deliveryAnimSeq,
    coinBurstSeq,
  ]);

  if (screen === 'TITLE' || !save || !bridgeState) {
    return (
      <TitleScreen
        existingSave={savedOnDisk}
        authUser={authUser}
        authReady={authReady}
        authLoading={authLoading}
        cloudLoading={cloudLoading}
        authError={authError}
        displayPreference={displayPreference}
        displayDevice={displayDevice}
        onGoogleSignIn={() => {
          void handleGoogleSignIn();
        }}
        onGoogleSignOut={() => {
          void handleGoogleSignOut();
        }}
        onChangeDisplayPreference={handleChangeDisplayPreference}
        onStartNew={handleStartNew}
        onContinue={handleContinue}
      />
    );
  }

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-[#1C1411]">
      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center bg-[#BFE3F2] font-display font-bold text-[#3E2723]">
            Menyiapkan sekolah…
          </div>
        }
      >
        <GameCanvas3D
          bridgeState={bridgeState}
          joystickVector={joystickVector}
          actionTriggerCount={actionTriggerCount}
          onNearestChange={setNearest}
          onInteract={handleInteract}
          onPlayerMove={handlePlayerMove}
          onDeliveryAnimPlayed={handleDeliveryAnimPlayed}
          onCustomerWalkout={handleCustomerWalkout}
        />
      </Suspense>

      <GameHUD
        day={save.day}
        timeMinutes={save.timeMinutes}
        timePhase={timePhase}
        cash={save.cash}
        satisfaction={save.satisfaction}
        numeracyPoints={save.numeracyPoints}
        stock={save.stock}
        shelfCapacity={shelfCapacity(save.upgrades)}
        chapter={save.chapter}
        currentMap={save.currentMap}
        activeStep={activeStep}
        storyCompleted={save.storyCompleted}
        soundEnabled={save.soundEnabled}
        showTouchControls={showTouchControls}
        queueTimerEnabled={save.queueTimerEnabled}
        displayDevice={displayDevice}
        isCompactHeight={isCompactHeight}
        isFullscreen={isFullscreen}
        onOpenQuestLog={() => setQuestLogOpen(true)}
        onOpenUpgradeShop={() => setUpgradeShopOpen(true)}
        onOpenMenu={() => setMenuOpen(true)}
        onToggleSound={() => {
          const nextEnabled = !save.soundEnabled;
          soundFX.setEnabled(nextEnabled);
          if (nextEnabled) {
            soundFX.playBlip(660, 0.08, 0.18);
          }
          setSave((prev) =>
            prev ? { ...prev, soundEnabled: nextEnabled } : prev
          );
        }}
        onToggleTouchControls={() => setShowTouchControls((v) => !v)}
        onToggleQueueTimer={() =>
          setSave((prev) =>
            prev
              ? { ...prev, queueTimerEnabled: !prev.queueTimerEnabled }
              : prev
          )
        }
        onToggleFullscreen={handleToggleFullscreen}
      />

      {/* Desktop / Smartboard Action Prompt */}
      {nearest && !isOverlayPaused && !showTouchControls && (
        <div className="pointer-events-none fixed bottom-6 inset-x-0 z-20 safe-pb flex justify-center px-4">
          <button
            type="button"
            onClick={() => handleInteract(nearest.id)}
            className={`pointer-events-auto ${
              displayDevice === 'ifp'
                ? 'min-h-[52px] px-5 py-2.5 text-base'
                : 'min-h-[44px] px-4 py-2 text-sm'
            } rounded-xl bg-[#2C1E18]/95 hover:bg-[#3E2723] border-2 border-amber-400 text-[#FFFBF2] font-bold shadow-lg flex items-center gap-2.5 cursor-pointer transition-transform active:scale-95`}
          >
            <span className="px-2 py-0.5 rounded bg-amber-400 text-[#2C1E18] font-mono-num text-xs font-extrabold">
              {displayDevice === 'ifp' ? 'KETUK' : 'E'}
            </span>
            <span>{nearest.actionLabel}</span>
          </button>
        </div>
      )}

      {/* Mobile / Tablet / IFP Virtual Controls */}
      {!isOverlayPaused && (
        <VirtualControls
          visible={showTouchControls}
          nearest={nearest}
          displayDevice={displayDevice}
          isCompactHeight={isCompactHeight}
          onJoystickMove={(x, y) => setJoystickVector({ x, y })}
          onActionPress={() => setActionTriggerCount((c) => c + 1)}
        />
      )}

      {/* Chapter Start/End Cutscene */}
      <ChapterCutscene
        cutscene={activeCutscene}
        playerUniform={save.profile.uniform}
        playerGender={save.profile.gender}
        displayDevice={displayDevice}
        onContinue={handleCutsceneContinue}
      />

      {/* Visual Novel Dialog */}
      {dialogLines && !activeCutscene && (
        <DialogBox
          lines={dialogLines}
          playerUniform={save.profile.uniform}
          playerGender={save.profile.gender}
          displayDevice={displayDevice}
          onFinish={handleDialogFinish}
        />
      )}

      {activeChallenge?.data.steps && (
        <StepChallengePanel
          challenge={activeChallenge.data}
          displayDevice={displayDevice}
          onChallengeComplete={handleChallengeComplete}
          onWrongAttempt={handleWrongAttempt}
          onClose={() => setActiveChallenge(null)}
        />
      )}

      {/* Deterministic Numeracy Challenge Panel */}
      <ChallengePanel
        challenge={activeChallenge?.data.steps ? null : activeChallenge?.data ?? null}
        displayDevice={displayDevice}
        onChallengeComplete={handleChallengeComplete}
        onWrongAttempt={handleWrongAttempt}
        onClose={() => {
          if (activeChallenge?.data.stationKind === 'papan_harga') {
            soundFX.playPriceBoardClose();
          }
          setActiveChallenge(null);
        }}
      />

      {/* 3-Tier Ending Screen based on cash health */}
      <EndingScreenModal
        open={endingModalOpen}
        save={save}
        displayDevice={displayDevice}
        onFreeRoam={() => setEndingModalOpen(false)}
        onRestart={handleResetGame}
      />

      <UpgradeShopModal
        open={upgradeShopOpen}
        save={save}
        displayDevice={displayDevice}
        onBuy={handleBuyUpgrade}
        onClose={() => setUpgradeShopOpen(false)}
      />

      {/* Quest Log & Rekap CSV */}
      <QuestLogModal
        open={questLogOpen}
        onClose={() => setQuestLogOpen(false)}
        save={save}
        activeStep={activeStep}
        displayDevice={displayDevice}
      />

      {/* Pause & Settings Menu */}
      <PauseMenuModal
        open={menuOpen}
        authUser={authUser}
        authLoading={authLoading}
        cloudSyncStatus={cloudSyncStatus}
        authError={authError}
        queueTimerEnabled={save.queueTimerEnabled}
        showTouchControls={showTouchControls}
        soundEnabled={save.soundEnabled}
        bgmVolume={save.bgmVolume}
        currentMap={save.currentMap}
        displayPreference={displayPreference}
        displayDevice={displayDevice}
        isFullscreen={isFullscreen}
        onGoogleSignIn={() => {
          void handleGoogleSignIn();
        }}
        onGoogleSignOut={() => {
          void handleGoogleSignOut();
        }}
        onClose={() => setMenuOpen(false)}
        onSetTimePhase={handleSetTimePhase}
        onToggleQueueTimer={() =>
          setSave((prev) =>
            prev
              ? { ...prev, queueTimerEnabled: !prev.queueTimerEnabled }
              : prev
          )
        }
        onToggleTouchControls={() => setShowTouchControls((v) => !v)}
        onToggleSound={() => {
          const nextEnabled = !save.soundEnabled;
          soundFX.setEnabled(nextEnabled);
          if (nextEnabled) {
            soundFX.playBlip(660, 0.08, 0.18);
          }
          setSave((prev) =>
            prev ? { ...prev, soundEnabled: nextEnabled } : prev
          );
        }}
        onChangeBgmVolume={(nextVol) => {
          soundFX.setBgmVolume(nextVol);
          setSave((prev) =>
            prev ? { ...prev, bgmVolume: nextVol } : prev
          );
        }}
        onChangeDisplayPreference={handleChangeDisplayPreference}
        onToggleFullscreen={handleToggleFullscreen}
        onTriggerRandomEvent={triggerRandomEvent}
        onResetGame={handleResetGame}
        onBackToTitle={() => {
          if (authUser && save) {
            void flushCloudSave(authUser.uid, save);
          }
          setMenuOpen(false);
          setScreen('TITLE');
        }}
      />
    </div>
  );
}

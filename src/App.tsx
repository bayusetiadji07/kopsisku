import { RotateCw } from 'lucide-react';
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
  confirmIdentity,
  deleteAccount,
  deleteCloudData,
  deleteCloudSaveState,
  leaveLeaderboard,
  saveGameStateToCloud,
  signInWithGoogle,
  signOutGoogle,
  submitLeaderboard,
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
import {
  HOME_WAKE,
  SCHOOL_RETURN,
  TILE_SIZE,
  WHOLESALE_MAP,
  NpcSpawn,
  getWorldMap,
  placeName,
  roofOver,
} from './world/mapData';
import { WorldBridge, WorldSim } from './world/simulation';
import {
  ChallengeOutcomeMeta,
  ChallengePanel,
  Given,
} from './components/ChallengePanel';
import { BelanjaModal } from './components/BelanjaModal';
import { Choice, ChoiceModal } from './components/ChoiceModal';
import { CreditAsk, CreditModal, DebtBookModal } from './components/DebtModals';
import { DiriModal } from './components/DiriModal';
import { MapModal } from './components/MiniMap';
import { ChapterCutscene } from './components/ChapterCutscene';
import { DialogBox } from './components/DialogBox';
import { StepChallengePanel } from './components/StepChallengePanel';
import { ImpianModal } from './components/ImpianModal';
import { SprintModal } from './components/SprintModal';
import { EndingScreenModal } from './components/EndingScreenModal';
import { GameHUD } from './components/GameHUD';
import { HabitJournalModal, NightModal } from './components/HabitJournalModal';
import { HapusAkunModal } from './components/HapusAkunModal';
import { PauseMenuModal } from './components/PauseMenuModal';
import { BonusReward, Reward } from './components/BonusReward';
import { QuestLogModal, QuestTab } from './components/QuestLogModal';
import { UpgradeShopModal } from './components/UpgradeShopModal';
import { TitleScreen } from './components/TitleScreen';
import { lupakanPermintaan, mintaHapusAkun, pesanMasuk } from './utils/akun';
import { FRAME, askUpright, isPhone, leaveLandscape, loadLayar, persistLayar } from './utils/layar';
import { GERAK_BERSAMA, GerakId } from './world/gerak';
import { VirtualControls } from './components/VirtualControls';
import {
  ChallengeData,
  CutsceneData,
  DialogLine,
  DisplayPreference,
  GameSaveState,
  GradeLevel,
  HabitId,
  InteractableInfo,
  InteractableType,
  MapId,
  PlayerGender,
  ShelfStock,
  TimePhase,
  UniformId,
  NumeracyCategory,
} from './types/game';
import {
  loadDisplayPreference,
  playLandscape,
  saveDisplayPreference,
  toggleFullscreenSafe,
  useViewportDisplay,
} from './utils/displayMode';
import {
  generateBab4AuditChallenge,
  generateBab6ShuChallenge,
  generateGrosirChallenge,
  generateHppMarginChallenge,
  generateKedaluwarsaChallenge,
  generatePapanHargaChallenge,
  generateRandomEventChallenge,
  generateSimpananChallenge,
  generateStokOpnameChallenge,
  generateTitipanChallenge,
} from './utils/numeracyEngine';
import {
  generateBukuUtang,
  generateDataCuaca,
  generateDataPengunjung,
  generateDiskonBertingkat,
  generateKemasUlang,
  generatePanenKebun,
  generatePesanStok,
  generateResepKantin,
  generateStrategiHarga,
  shuffled,
} from './utils/shopChallenges';
import {
  DAY_ENDS,
  SCHOOL_ENDS,
  SCHOOL_OPENS,
  SLEEP_BY,
  WAKE_EARLY,
  WAKE_LATE,
  BEDTIME_FROM,
  atLeast,
  getTimePhase,
  jam,
  nextBreak,
  spend,
} from './utils/dayCycle';
import { coopStage, levelCap, nextStage, targetsFor } from './utils/coop';
import { WEATHER_LABEL, advice, demand, forecast, isRain, weatherAt, withDemand } from './utils/weather';
import { hasJoined, rememberJoined, toLeaderEntry } from './utils/leaderboard';
import {
  generateAnggaran,
  generateHitungLaci,
  generateImpas,
  generateJadwalPiket,
  generateKuorum,
  generateLabaRugi,
  generatePoster,
  generateStanBazar,
  generateSurvei,
} from './utils/coopChallenges';
import {
  BonusLog,
  BonusMission,
  BONUS,
  EMPTY_BONUS,
  PEOPLE,
  Person,
  askers,
  bonusById,
  bonusDone,
  bonusStop,
  clearBonus,
  dropBonus,
  finishBonus,
  loadBonus,
  persistBonus,
  rewardOf,
  takeBonus,
} from './utils/bonus';
import {
  EMPTY_STORIES,
  PARTS,
  PART_PAY,
  STORIES,
  Saran,
  Story,
  StoryLog,
  clearStories,
  finishPart,
  loadStories,
  nextPart,
  partsDone,
  persistStories,
  signs,
  storiesTold,
  storyOf,
  tellers,
} from './utils/cerita';
import { MAX_HINT_LEVEL } from './utils/hints';
import { NEW_PANDUAN, NO_PANDUAN, PANDUAN, PANDUAN_PAY, Panduan, clearPanduan, loadPanduan, panduanStep, persistPanduan } from './utils/panduan';
import {
  EMPTY_PRACTICE,
  OPENS_AFTER,
  PLAN_PAY,
  Practice,
  addSlip,
  clearPractice,
  dueOn,
  finishSheet,
  isDrill,
  loadPractice,
  makeDrill,
  nextItem,
  persistPractice,
  planDone,
  planFor,
} from './utils/latihan';
import {
  DebtBook,
  EMPTY_BOOK,
  Terms,
  addDebt,
  askDebt,
  canAsk,
  checkRules,
  clearDebts,
  loadDebts,
  owedBy,
  persistDebts,
  settleDebts,
} from './utils/debt';
import { BUYERS, drawFor, generateLayani } from './utils/serve';
import {
  Conduct,
  EMPTY_CONDUCT,
  clearConduct,
  decide,
  loadConduct,
  nextIncident,
  persistConduct,
  settleConduct,
} from './utils/conduct';
import { koperasiValue } from './utils/endingTier';
import {
  DreamId,
  EMPTY_FUND,
  FULFIL_SCORE,
  Fund,
  built,
  clearFund,
  closeDay,
  dreamById,
  ease,
  fulfil,
  give,
  isDone,
  loadFund,
  persistFund,
  startPlan,
} from './utils/impian';
import { EMPTY_SPRINT, SprintId, SprintLog, clearSprint, finishSprint, loadSprint, persistSprint } from './utils/sprint';
import { INCIDENTS, Incident, NILAI_SCORE, Option } from './utils/incidents';
import { generateAmanah } from './utils/habitChallenges';
import {
  EMPTY_LOG,
  HABITS,
  HABIT_JOBS,
  HOURS,
  HabitLog,
  clearHabitLog,
  doneOn,
  healthyDayBonus,
  isOpen,
  loadHabitLog,
  nextHabit,
  persistHabitLog,
  recordHabit,
  recordReading,
} from './utils/habits';
import { generateTanyaTeman, smallTalk } from './utils/crowdTalk';
import {
  Diri,
  GOALS,
  NEEDS,
  NeedId,
  REST,
  SHOPS,
  ShopId,
  afterJob,
  affect,
  earn,
  bathe,
  buy,
  buyGoal,
  clearDiri,
  daySummary,
  didToday,
  exert,
  homeMeal,
  HOME_MEAL,
  isTired,
  loadDiri,
  makePlan,
  markToday,
  newDiri,
  nextDay,
  passTime,
  persistDiri,
  servesWell,
} from './utils/needs';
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

/** Places that always have a job going, whatever the story is up to. */
const STATION_JOBS: Partial<
  Record<InteractableType, (grade: GradeLevel) => ChallengeData>
> = {
  npc_bu_tini: generateResepKantin,
  npc_pak_budi: (grade) => (Math.random() < 0.5 ? generateDataCuaca(grade) : generateDataPengunjung(grade)),
  npc_bu_ijah: generateStrategiHarga,
  npc_bang_jali: generateDiskonBertingkat,
  obj_gudang: generatePesanStok,
  obj_kebun: generatePanenKebun,
  obj_timbangan: generateKemasUlang,
};

/** Sellers who will also serve a hungry student. */
const SELLERS: Partial<Record<InteractableType, { shop: ShopId; job: string }>> = {
  npc_bu_tini: { shop: 'kantin', job: 'Hitung kebutuhan bahan untuk resep kantin.' },
  npc_bu_ijah: { shop: 'warung', job: 'Bandingkan strategi harga di warung.' },
  npc_bang_jali: { shop: 'pasar', job: 'Hitung diskon bertingkat di lapaknya.' },
};

function buildStoryChallenge(
  challengeId: string,
  save: GameSaveState
): ChallengeData {
  const grade = save.profile.gradeLevel;
  switch (challengeId) {
    case 'challenge_b1_anggaran':
      return generateAnggaran(grade);
    case 'challenge_b1_kemas':
      return generateKemasUlang(grade);
    case 'challenge_b2_pasar':
      return generateDiskonBertingkat(grade);
    case 'challenge_b2_poster':
      return generatePoster(grade);
    case 'challenge_b3_piket':
      return generateJadwalPiket(grade);
    case 'challenge_b3_stok':
      return generatePesanStok(grade);
    case 'challenge_b4_laci':
      return generateHitungLaci(grade);
    case 'challenge_b4_survei':
      return generateSurvei(grade);
    case 'challenge_b5_impas':
      return generateImpas(grade);
    case 'challenge_b5_stan':
      return generateStanBazar(grade);
    case 'challenge_b6_laba':
      return generateLabaRugi(grade);
    case 'challenge_b6_kuorum':
      return generateKuorum(grade);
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
      return generateLayani(grade, { mode: 'bab3', buyer: 'Riko (8B)' });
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

/** How often a job at the co-op leads to something that calls for a choice. */
const INCIDENT_CHANCE = 0.45;

/** For a decision on credit that keeps to the co-op's rules. */
const CREDIT_SCORE = 25;

/** Pocket money gained or given up over something that happened; never below zero. */
/** A trip takes the rest of the afternoon. */
const TRIP_LEAVES_BY = 14 * 60;

const DREAM_THANKS: Record<DreamId, Omit<DialogLine, 'expression'>> = {
  kipas: { speakerId: 'bu_nila', speakerName: 'Bu Nila', speakerRole: 'Guru Bahasa Indonesia', text: 'Kipasnya sudah berputar di 7A dan 7B! Siang ini anak-anak tidak lagi mengipas pakai buku tulis.' },
  bacaan: { speakerId: 'pak_budi', speakerName: 'Pak Budi', speakerRole: 'Penjaga Perpustakaan', text: 'Rak barunya sudah berdiri, dan bukunya langsung dikerubungi. Silakan jadi pembaca pertama di Pojok Baca.' },
  cuci: { speakerId: 'bu_tini', speakerName: 'Bu Tini', speakerRole: 'Penjaga Kantin', text: 'Wastafelnya sudah mengalir di depan kantin. Sekarang semua cuci tangan dulu sebelum makan.' },
  wisata: { speakerId: 'dimas', speakerName: 'Dimas', speakerRole: 'Ketua OSIS', text: 'Seru sekali di Pasir Putih! Kita melihat perahu nelayan dan mencatat harga di warung pantai. Fotonya sudah kupasang di papan.' },
};

const pocket = (d: Diri, amount = 0): Diri =>
  amount ? earn(d, 'Kejadian di koperasi', Math.max(-d.dompet, amount)) : d;

const bonusLine = (p: Person, text: string): DialogLine => ({
  speakerId: p.speaker,
  speakerName: p.name,
  speakerRole: p.role,
  expression: 'happy',
  text,
});

interface AppProps {
  /** Go straight on with the save: the player only turned the screen. */
  lanjut: boolean;
  /** Draw the game on its side, for a phone that will not turn by itself. */
  onMendatar: (playing: boolean) => void;
}

export default function App({ lanjut, onMendatar }: AppProps) {
  const [savedOnDisk, setSavedOnDisk] = useState<GameSaveState | null>(() =>
    loadSaveState()
  );
  const [save, setSave] = useState<GameSaveState | null>(null);
  const [screen, setScreen] = useState<'TITLE' | 'PLAYING'>('TITLE');

  const [nearest, setNearest] = useState<InteractableInfo | null>(null);
  const [dialogLines, setDialogLines] = useState<DialogLine[] | null>(null);
  const [pendingChallengeAfterDialog, setPendingChallengeAfterDialog] =
    useState<{ data: ChallengeData; advancesStoryStep: boolean } | null>(null);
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
  const [journalOpen, setJournalOpen] = useState(false);
  const [bedOpen, setBedOpen] = useState(false);
  const [habitLog, setHabitLog] = useState<HabitLog>(EMPTY_LOG);
  /** The player asked to be shown the way to a habit instead of the quest. */
  const [guide, setGuide] = useState<{ id: InteractableType; label: string; map?: MapId } | null>(null);
  const [bonus, setBonus] = useState<BonusLog>(EMPTY_BONUS);
  const [stories, setStories] = useState<StoryLog>(EMPTY_STORIES);
  /** Null until read from the device, so an empty book never overwrites a full one. */
  const [practice, setPractice] = useState<Practice | null>(null);
  const [panduan, setPanduan] = useState<Panduan>(NO_PANDUAN);
  const [questTab, setQuestTab] = useState<QuestTab>('misi');
  const [reward, setReward] = useState<Reward | null>(null);
  const [debts, setDebts] = useState<DebtBook>(EMPTY_BOOK);
  /** A buyer waiting to hear whether they may owe the rest. */
  const [credit, setCredit] = useState<(CreditAsk & { goods: ShelfStock }) | null>(null);
  const [debtsOpen, setDebtsOpen] = useState(false);
  const [sprints, setSprints] = useState<SprintLog>(EMPTY_SPRINT);
  const [sprintOpen, setSprintOpen] = useState(false);
  const [fund, setFund] = useState<Fund>(EMPTY_FUND);
  const [impianOpen, setImpianOpen] = useState(false);
  const [conduct, setConduct] = useState<Conduct>(EMPTY_CONDUCT);
  /** What is happening now: its sums come first, the choice after. */
  const incidentRef = useRef<Incident | null>(null);
  const [diri, setDiri] = useState<Diri>(() => newDiri(1));
  const [tired, setTired] = useState(false);
  const [diriOpen, setDiriOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState<ShopId | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const simRef = useRef<WorldSim | null>(null);
  /** The clock as the body last felt it. */
  const feltRef = useRef<{ day: number; time: number } | null>(null);
  const lowRef = useRef<NeedId[]>([]);
  const [warpSeq, setWarpSeq] = useState(0);
  const [gerak, setGerak] = useState<{ seq: number; id: GerakId } | null>(null);
  const afterGerak = useRef<{ seq: number; then: (() => void) | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [joinedBoard, setJoinedBoard] = useState(false);
  const [boardVersion, setBoardVersion] = useState(0);
  const overlayRef = useRef(false);
  const [pendingEndingAfterDialog, setPendingEndingAfterDialog] = useState(false);
  /** The highest stage already announced; null until a save is open. */
  const stageRef = useRef<number | null>(null);
  const demandRef = useRef('');
  const skyRef = useRef<string | null>(null);
  /** The dark between one day and the next. */
  const [dawn, setDawn] = useState<{ day: number; time: string; text: string; sky: string; kabar: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hapusAkun, setHapusAkun] = useState<'tanya' | 'selesai' | null>(() => (mintaHapusAkun(window.location.search) ? 'tanya' : null));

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
  // While an account is being deleted nothing may be sent, or its data returns
  const leavingRef = useRef(false);
  const flushingRef = useRef<Promise<void> | null>(null);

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
      if (leavingRef.current) return;
      setCloudSyncStatus('saving');
      try {
        const sending = saveGameStateToCloud(uid, state);
        flushingRef.current = sending;
        await sending;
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
      setAuthError(pesanMasuk(err));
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
      // Put the game away first. Still open once the account is gone, it would be
      // saved as the game of whoever plays here without one.
      setMenuOpen(false);
      setQuestLogOpen(false);
      setEndingModalOpen(false);
      setCutsceneQueue([]);
      setDialogLines(null);
      setActiveChallenge(null);
      setSave(null);
      setScreen('TITLE');
      await signOutGoogle();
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

  // The journal sits beside the save, one for each account on this device
  const playing = save !== null;
  useEffect(() => {
    if (!playing) return;
    const uid = authUser?.uid ?? null;
    setHabitLog(loadHabitLog(uid));
    setBonus(loadBonus(uid));
    setStories(loadStories(uid));
    setPractice(loadPractice(uid));
    setPanduan(loadPanduan(uid));
    setDebts(loadDebts(uid));
    setConduct(loadConduct(uid));
    setSprints(loadSprint(uid));
    const tin = loadFund(uid);
    const at = latestSaveRef.current;
    // A tin that has not seen this morning counts today's profit from now on
    setFund(at && tin.morning?.day !== at.day ? { ...tin, morning: { day: at.day, value: koperasiValue(at) } } : tin);
    setDiri(loadDiri(uid, latestSaveRef.current?.day ?? 1));
  }, [playing, authUser]);

  const updateDebts = useCallback(
    (next: DebtBook) => {
      setDebts(next);
      persistDebts(next, authUser?.uid ?? null);
    },
    [authUser]
  );

  const updateConduct = useCallback(
    (next: Conduct) => {
      setConduct(next);
      persistConduct(next, authUser?.uid ?? null);
    },
    [authUser]
  );

  const updateFund = useCallback(
    (next: Fund) => {
      setFund(next);
      persistFund(next, authUser?.uid ?? null);
    },
    [authUser]
  );

  const updateDiri = useCallback(
    (change: (d: Diri) => Diri) => {
      setDiri((prev) => {
        const next = change(prev);
        if (next !== prev) persistDiri(next, authUser?.uid ?? null);
        return next;
      });
    },
    [authUser]
  );

  // Every way the clock can move, the body feels: waiting, working, walking in
  const clockDay = save?.day;
  const clockTime = save?.timeMinutes;
  useEffect(() => {
    if (clockDay === undefined || clockTime === undefined) {
      feltRef.current = null;
      return;
    }
    const felt = feltRef.current;
    feltRef.current = { day: clockDay, time: clockTime };
    if (felt?.day !== clockDay || clockTime <= felt.time) return;
    const at = latestSaveRef.current;
    const sky = {
      weather: weatherAt(clockDay, clockTime),
      outside: Boolean(at) && !roofOver(getWorldMap(at!.currentMap), at!.playerX, at!.playerY),
    };
    updateDiri((d) => passTime(d, clockTime - felt.time, sky, ease(fund)));
  }, [clockDay, clockTime, updateDiri, fund]);

  // Say it once when something runs low, not on every tick after
  useEffect(() => {
    if (!playing) return;
    setTired((was) => isTired(diri, was));
    const low = NEEDS.filter((n) => diri.needs[n.id] < 25);
    const fresh = low.find((n) => !lowRef.current.includes(n.id));
    lowRef.current = low.map((n) => n.id);
    if (fresh) setNotice(fresh.id === 'stamina' && diri.needs.stamina > 12 ? 'Staminamu menipis. Duduk di bangku atau makan dulu.' : fresh.warn);
  }, [diri, playing]);

  const updateLog = useCallback(
    (change: (log: HabitLog) => HabitLog) => {
      setHabitLog((prev) => {
        const next = change(prev);
        if (next !== prev) persistHabitLog(next, authUser?.uid ?? null);
        return next;
      });
    },
    [authUser]
  );

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!dawn) return;
    // News of what was decided earlier takes longer to read
    const timer = window.setTimeout(() => setDawn(null), 6000 + dawn.kabar.length * 50);
    return () => window.clearTimeout(timer);
  }, [dawn]);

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
      journalOpen ||
      bedOpen ||
      diriOpen ||
      mapOpen ||
      shopOpen ||
      choice ||
      reward ||
      credit ||
      debtsOpen ||
      sprintOpen ||
      impianOpen ||
      dawn ||
      upgradeShopOpen ||
      menuOpen ||
      hapusAkun ||
      activeCutscene ||
      endingModalOpen
  );

  overlayRef.current = isOverlayPaused;

  useEffect(() => {
    if (screen !== 'PLAYING' || isOverlayPaused) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey) return;
      if (e.code === 'KeyM') setMapOpen(true);
      if (e.code === 'KeyT') setDiriOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, isOverlayPaused]);

  // Passive clock progression
  useEffect(() => {
    if (screen !== 'PLAYING' || !save || isOverlayPaused) return;

    const timer = window.setInterval(() => {
      setSave((prev) => {
        if (!prev) return prev;
        return { ...prev, timeMinutes: Math.min(DAY_ENDS, prev.timeMinutes + 1) };
      });
    }, 1200);

    return () => window.clearInterval(timer);
  }, [screen, save !== null, isOverlayPaused]);

  /** End the day in bed, by choice or by nodding off. */
  const endDay = useCallback(
    (asleepOnTime: boolean) => {
      if (!save) return;
      const { day } = save;
      const log = asleepOnTime ? recordHabit(habitLog, day, 'tidur_cepat') : habitLog;
      updateLog(() => log);
      const done = doneOn(log, day).length;
      const bonus = healthyDayBonus(done);
      const wake = asleepOnTime ? WAKE_EARLY : WAKE_LATE;
      const settled = settleDebts(debts, day + 1);
      updateDebts(settled.book);
      const after = settleConduct(conduct, day + 1);
      updateConduct(after.conduct);
      const tin = closeDay(fund, day, koperasiValue(save), save.cash);
      updateFund(tin.fund);
      updateDiri((d) => pocket(nextDay(d, day + 1, asleepOnTime), after.saku));
      setBedOpen(false);
      setNearest(null);
      setGuide(null);
      setWarpSeq((s) => s + 1);
      setSave((prev) =>
        prev
          ? {
              ...prev,
              day: Math.min(3650, prev.day + 1),
              timeMinutes: wake,
              currentMap: 'school',
              playerX: Math.round(HOME_WAKE.x * TILE_SIZE),
              playerY: Math.round(HOME_WAKE.y * TILE_SIZE),
              cash: Math.max(0, prev.cash - tin.fromShop + settled.paid + after.cash),
              satisfaction: Math.max(1, Math.min(5, prev.satisfaction + bonus + after.mood)),
            }
          : prev
      );
      setDawn({
        day: day + 1,
        time: jam(wake),
        text: `${
          asleepOnTime
            ? bonus
              ? `Kemarin ${done} dari 7 kebiasaan selesai. Badanmu bugar, kepuasan pembeli naik.`
              : `Kemarin ${done} dari 7 kebiasaan selesai. Hari baru, kesempatan baru.`
            : 'Kamu tidur terlalu larut dan bangun kesiangan. Malam ini coba tidur lebih awal.'
        } ${daySummary(diri)}`,
        sky: [forecast(day + 1), advice(day + 1, diri.owned.includes('payung'))].filter(Boolean).join(' '),
        kabar: [...after.news, ...settled.news, tin.news, practice && dueOn(practice, day + 1).length ? 'Bu Rahma menyiapkan soal ulangan dari Buku Kesalahanmu.' : '']
          .filter(Boolean)
          .join(' '),
      });
      soundFX.playNotification();
    },
    [save, habitLog, updateLog, diri, updateDiri, debts, updateDebts, conduct, updateConduct, fund, updateFund, practice]
  );

  useEffect(() => {
    if (screen === 'PLAYING' && save && save.timeMinutes >= DAY_ENDS && !isOverlayPaused) endDay(false);
  }, [screen, save, isOverlayPaused, endDay]);

  // School opens at 06.45. Walking in before that means waiting at the gate.
  const place = save ? placeName(save.currentMap, save.playerX, save.playerY) : '';
  useEffect(() => {
    if (place !== 'Sekolah' || !save || save.timeMinutes >= SCHOOL_OPENS) return;
    setSave((prev) => (prev ? { ...prev, timeMinutes: atLeast(prev.timeMinutes, SCHOOL_OPENS) } : prev));
    setNotice('Kamu tiba di sekolah. Sekarang pukul 06.45, koperasi siap dibuka.');
  }, [place, save]);

  const weather = save ? weatherAt(save.day, save.timeMinutes) : 'cerah';
  const stage = save ? coopStage(save) : null;

  // Say so when it starts to rain, and when it stops
  useEffect(() => {
    if (!playing) {
      skyRef.current = null;
      return;
    }
    const was = skyRef.current;
    skyRef.current = weather;
    if (was === null || was === weather) return;
    if (isRain(weather) && !isRain(was as typeof weather)) {
      setNotice(diri.owned.includes('payung') ? `${WEATHER_LABEL[weather]} turun. Payungmu siap dipakai.` : `${WEATHER_LABEL[weather]} turun. Berteduhlah supaya bajumu tidak basah.`);
    } else if (isRain(was as typeof weather) && !isRain(weather)) setNotice('Hujan sudah reda.');
    else if (weather === 'panas') setNotice('Matahari terik. Kamu lebih cepat haus di luar.');
  }, [weather, playing, diri]);

  // A new stage is news. Slipping back is not, and neither is climbing again.
  useEffect(() => {
    if (!playing || !stage) {
      stageRef.current = null;
      return;
    }
    if (stageRef.current === null || endingModalOpen) stageRef.current = Math.max(stageRef.current ?? 0, stage.id);
    if (isOverlayPaused || stage.id <= stageRef.current) return;
    stageRef.current = stage.id;
    const next = nextStage(stage);
    soundFX.playSuccess();
    setDialogLines([
      { speakerId: 'bu_rahma', speakerName: 'Bu Rahma', speakerRole: 'Guru Pembina Koperasi', expression: 'happy', text: `Koperasi kita naik ke tahap ${stage.name}! ${stage.about}` },
      {
        speakerId: 'bu_rahma', speakerName: 'Bu Rahma', speakerRole: 'Guru Pembina Koperasi', expression: 'happy',
        text: next ? `${stage.opens} Berikutnya kita menuju tahap ${next.name}. Syaratnya ada di tombol Kembangkan.` : `${stage.opens} Tim penilai kabupaten sudah menunggu untuk membacakan hasilnya!`,
      },
    ]);
    setPendingAdvanceAfterDialog(false);
    setPendingChallengeAfterDialog(null);
    setPendingEndingAfterDialog(!next);
  }, [playing, stage, isOverlayPaused, endingModalOpen]);

  // Sent at natural stopping points, not after every answer
  const boardUid = authUser && authUser.emailVerified !== false ? authUser.uid : null;
  useEffect(() => setJoinedBoard(boardUid ? hasJoined(boardUid) : false), [boardUid]);
  const savedRef = useRef(savedOnDisk);
  savedRef.current = savedOnDisk;
  const boardDay = (save ?? savedOnDisk)?.day;
  useEffect(() => {
    const now = latestSaveRef.current ?? savedRef.current;
    if (!boardUid || !joinedBoard || cloudLoading || !now || leavingRef.current) return;
    submitLeaderboard(boardUid, toLeaderEntry(now))
      .then(() => setBoardVersion((v) => v + 1))
      .catch((err) => console.warn('Score not sent:', err));
  }, [boardUid, joinedBoard, cloudLoading, boardDay, screen, endingModalOpen]);

  const handleJoinBoard = (joined: boolean) => {
    if (!boardUid) return;
    rememberJoined(boardUid, joined);
    setJoinedBoard(joined);
    if (!joined) {
      leaveLeaderboard(boardUid)
        .then(() => setBoardVersion((v) => v + 1))
        .catch((err) => {
          // The name is still public, so the box must not claim otherwise
          console.warn('Could not leave the board:', err);
          rememberJoined(boardUid, true);
          setJoinedBoard(true);
          setAuthError('Namamu belum bisa dihapus dari papan peringkat. Coba lagi sebentar.');
        });
    }
  };

  const phone = isPhone(window.innerWidth, window.innerHeight, hasTouch);
  const upright = window.innerHeight > window.innerWidth;

  /** Turn between upright and sideways, keeping the game where it is. */
  const putarLayar = async () => {
    const playing = screen === 'PLAYING';
    // A turn may start the game afresh, so the cloud gets the very latest first
    const keep = async () => {
      if (!playing || !authUser || !save) return;
      await Promise.race([flushCloudSave(authUser.uid, save), new Promise((done) => setTimeout(done, 2000))]);
    };
    if (FRAME.framed) {
      persistLayar(null);
      await keep();
      askUpright(playing);
    } else if (!upright) {
      persistLayar(null);
      await leaveLandscape();
    } else if (await playLandscape()) {
      persistLayar('kunci');
    } else {
      persistLayar('bingkai');
      await keep();
      onMendatar(playing);
    }
  };

  const handleStartNew = (
    name: string,
    uniform: UniformId,
    gradeLevel: GradeLevel,
    gender: PlayerGender
  ) => {
    soundFX.unlock();
    if (phone && upright && loadLayar() === 'kunci') void playLandscape();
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
    clearHabitLog(uid);
    setHabitLog(EMPTY_LOG);
    clearBonus(uid);
    setBonus(EMPTY_BONUS);
    clearDebts(uid);
    setDebts(EMPTY_BOOK);
    clearConduct(uid);
    setConduct(EMPTY_CONDUCT);
    clearSprint(uid);
    setSprints(EMPTY_SPRINT);
    clearPractice(uid);
    setPractice(EMPTY_PRACTICE);
    persistPanduan(NEW_PANDUAN, uid);
    setPanduan(NEW_PANDUAN);
    clearStories(uid);
    setStories(EMPTY_STORIES);
    clearFund(uid);
    setFund({ ...EMPTY_FUND, morning: { day: fresh.day, value: koperasiValue(fresh) } });
    setImpianOpen(false);
    incidentRef.current = null;
    setCredit(null);
    setDebtsOpen(false);
    setReward(null);
    clearDiri(uid);
    setDiri(newDiri(1));
    setGuide(null);
    setEndingModalOpen(false);
    setScreen('PLAYING');

    // Play Bab 1 start cutscene, followed by the first morning at home
    setCutsceneQueue([getChapterCutscene(1, 'start', fresh.profile.name)]);
    setPendingWelcomeDialog([
      {
        speakerId: 'ibu',
        speakerName: 'Ibu',
        speakerRole: 'Di rumah',
        expression: 'happy',
        text: `Selamat pagi, ${fresh.profile.name}! Hebat, kamu sudah bangun. Hari ini hari pertamamu menjadi pengurus koperasi sekolah, ya.`,
      },
      {
        speakerId: 'ibu',
        speakerName: 'Ibu',
        speakerRole: 'Di rumah',
        expression: 'normal',
        text: 'Ini uang sakumu hari ini, Rp15.000. Jaga juga badanmu, jangan sampai lapar atau kelelahan.',
      },
      {
        speakerId: 'ibu',
        speakerName: 'Ibu',
        speakerRole: 'Di rumah',
        expression: 'happy',
        text: 'Tidak perlu menghafal semuanya. Kartu Panduan di kiri atas menunjukkan satu hal setiap kali. Ikuti panah kuningnya, ya!',
      },
    ]);
  };

  const handleContinue = () => {
    soundFX.unlock();
    if (phone && upright && loadLayar() === 'kunci') void playLandscape();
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

  const wantsOn = useRef(lanjut);
  useEffect(() => {
    if (!wantsOn.current || !authReady) return;
    wantsOn.current = false;
    handleContinue();
  });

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
      nextTime = nextBreak(save.timeMinutes);
    } else if (nextStep.id === 'b4_sari_panic') {
      nextTime = atLeast(save.timeMinutes, 665);
    } else if (nextStep.id === 'b6_rahma_final') {
      nextTime = atLeast(save.timeMinutes, 825);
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

  const markHabit = useCallback(
    (id: HabitId, minutes: number) => {
      if (!save) return;
      const first = !doneOn(habitLog, save.day).includes(id);
      updateLog((log) => recordHabit(log, save.day, id));
      setSave((prev) => (prev ? { ...prev, timeMinutes: spend(prev.timeMinutes, minutes) } : prev));
      if (first) {
        const label = HABITS.find((h) => h.id === id)!.label;
        setGuide((g) => (g?.label === label ? null : g));
        setNotice(`${label} tercatat di jurnal (${doneOn(habitLog, save.day).length + 1}/7).`);
      }
    },
    [save, habitLog, updateLog]
  );

  /** Let the player be seen doing something, and only then have its effect. */
  const lakukan = useCallback((id: GerakId, then: () => void = () => {}) => {
    const seq = (afterGerak.current?.seq ?? 0) + 1;
    afterGerak.current = { seq, then };
    setGerak({ seq, id });
  }, []);

  const handleGerakSeen = useCallback((seq: number) => {
    const wait = afterGerak.current;
    if (wait?.seq !== seq || !wait.then) return;
    afterGerak.current = { seq, then: null };
    wait.then();
  }, []);

  /** Spend some minutes and feel the good of it. */
  const care = useCallback(
    (minutes: number, text: string, change: (d: Diri) => Diri) => {
      setSave((prev) => (prev ? { ...prev, timeMinutes: spend(prev.timeMinutes, minutes) } : prev));
      updateDiri(change);
      setNotice(text);
      soundFX.playNotification();
    },
    [updateDiri]
  );

  const updateBonus = useCallback(
    (next: BonusLog) => {
      setBonus(next);
      persistBonus(next, authUser?.uid ?? null);
    },
    [authUser]
  );

  const updateStories = useCallback(
    (next: StoryLog) => {
      setStories(next);
      persistStories(next, authUser?.uid ?? null);
    },
    [authUser]
  );

  const updatePractice = useCallback(
    (next: Practice) => {
      setPractice(next);
      persistPractice(next, authUser?.uid ?? null);
    },
    [authUser]
  );

  // Bu Rahma sets out two worksheets each morning, once there is something to go on
  useEffect(() => {
    if (!save || !practice || isOverlayPaused || save.challengesSolved < OPENS_AFTER || practice.plan?.day === save.day) return;
    if (!practice.plan && !panduan.on) setNotice('Latihan hari ini sudah siap. Temui Bu Rahma, atau buka Buku Misi bagian Latihan.');
    updatePractice(planFor(practice, save.categoryStats, save.day));
  }, [save, practice, panduan.on, isOverlayPaused, updatePractice]);

  const updatePanduan = useCallback(
    (next: Panduan) => {
      setPanduan(next);
      persistPanduan(next, authUser?.uid ?? null);
    },
    [authUser]
  );

  // The first night ends the introduction
  useEffect(() => {
    if (!save || !panduan.on || save.day === 1 || isOverlayPaused) return;
    updatePanduan({ ...panduan, on: false });
    setSave((prev) => (prev ? { ...prev, numeracyPoints: prev.numeracyPoints + PANDUAN_PAY.score } : prev));
    updateDiri((d) => affect(earn(d, 'Hadiah hari pertama', PANDUAN_PAY.saku), { ceria: 6 }));
    setReward({ heading: 'Hari Pertama Selesai!', title: 'Panduan pemain baru', from: 'Ibu', ...PANDUAN_PAY, note: 'Mulai hari ini kamu mengatur harimu sendiri. Tujuan berikutnya selalu tertulis di kiri atas.' });
  }, [save, panduan, isOverlayPaused, updatePanduan, updateDiri]);

  useEffect(() => {
    if (questLogOpen && panduan.on && !panduan.buku) updatePanduan({ ...panduan, buku: true });
  }, [questLogOpen, panduan, updatePanduan]);

  const startDrill = useCallback(
    (key: string, category: NumeracyCategory) => {
      if (!save) return;
      setQuestLogOpen(false);
      openChallenge(makeDrill(key, category, save.profile.gradeLevel), false);
    },
    [save, openChallenge]
  );

  const decideCredit = (terms: Terms | null) => {
    if (!credit || !save) return;
    const { who, short, paid, goods } = credit;
    const broken = checkRules(debts, who, short).filter((r) => !r.ok);
    const wise = terms ? broken.length === 0 : broken.length > 0;
    setCredit(null);
    updateDebts(terms ? addDebt(debts, who, short, terms, save.day) : { ...debts, askedDay: save.day });
    // Goods the buyer could not pay for go back on the shelf
    const share = terms ? 0 : short / (short + paid);
    const mood = terms ? 0.15 : wise ? 0 : -0.1;
    setSave((prev) => {
      if (!prev) return prev;
      const cap = shelfCapacity(prev.upgrades);
      const took = drawFor(goods, saleDraw(prev.upgrades));
      const back = (k: keyof ShelfStock) => Math.min(cap, prev.stock[k] + Math.round(took[k] * share));
      return {
        ...prev,
        numeracyPoints: prev.numeracyPoints + (wise ? CREDIT_SCORE : 0),
        satisfaction: Math.max(1, Math.min(5, prev.satisfaction + mood)),
        stock: { alatTulis: back('alatTulis'), snack: back('snack'), atribut: back('atribut') },
      };
    });
    const why = broken.map((r) => r.why).join(', dan ');
    setDialogLines([
      {
        speakerId: 'bu_rahma',
        speakerName: 'Bu Rahma',
        speakerRole: 'Pembina Koperasi',
        expression: wise ? 'happy' : 'normal',
        text: terms
          ? wise
            ? `Keputusan yang tepat, +${CREDIT_SCORE} skor. ${who} memenuhi ketiga aturan. Janji bayarnya sudah tercatat di Buku Utang.`
            : `Hati-hati. Ini melanggar aturan karena ${why}. Kalau nanti telat, tagih lewat Buku Utang.`
          : wise
          ? `Keputusan yang tepat, +${CREDIT_SCORE} skor. ${who} belum boleh berutang karena ${why}.`
          : `Tidak apa-apa. Sebenarnya ${who} memenuhi ketiga aturan, jadi lain kali boleh kamu percaya.`,
      },
    ]);
  };

  const remindDebtor = (id: number, tone: Parameters<typeof askDebt>[2]): string => {
    if (!save) return '';
    const { book, paid, mood, says } = askDebt(debts, id, tone, save.day);
    updateDebts(book);
    if (paid) soundFX.playSuccess();
    setSave((prev) =>
      prev ? { ...prev, cash: prev.cash + paid, satisfaction: Math.max(1, Math.min(5, prev.satisfaction + mood)) } : prev
    );
    return says;
  };

  const decideIncident = (incident: Incident, option: Option) => {
    if (!save) return;
    const score = NILAI_SCORE[option.nilai];
    const { cash = 0, mood = 0, saku } = option.now;
    updateConduct(decide(conduct, incident, option, save.day));
    updateDiri((d) => pocket(d, saku));
    setSave((prev) =>
      prev
        ? {
            ...prev,
            cash: Math.max(0, prev.cash + cash),
            satisfaction: Math.max(1, Math.min(5, prev.satisfaction + mood)),
            numeracyPoints: prev.numeracyPoints + score,
          }
        : prev
    );
    const { speaker, name, role } = incident.who;
    const expression = option.nilai === 'baik' ? 'happy' : 'normal';
    setDialogLines([
      { speakerId: speaker, speakerName: name, speakerRole: role, expression, text: option.says },
      { speakerId: 'bu_rahma', speakerName: 'Bu Rahma', speakerRole: 'Pembina Koperasi', expression, text: `${score ? `+${score} skor. ` : ''}${option.rahma}` },
    ]);
  };

  /** A round on the quick-sum board: five minutes of the day, and score for stars not yet earned today. */
  const endSprint = (id: SprintId, result: { right: number; wrong: number; timed: boolean }) => {
    const { log, ...outcome } = finishSprint(sprints, id, save?.day ?? 1, result);
    setSprints(log);
    persistSprint(log, authUser?.uid ?? null);
    updateDiri((d) => affect(d, { ceria: 4 }));
    setSave((prev) => (prev ? { ...prev, numeracyPoints: prev.numeracyPoints + outcome.score, timeMinutes: spend(prev.timeMinutes, 5) } : prev));
    if (outcome.stars) soundFX.playSuccess();
    else soundFX.playNotification();
    return outcome;
  };

  const planDream = (id: DreamId, share: number, tries: number) => {
    if (!save) return;
    const { fund: next, score } = startPlan(fund, id, share, save.day, tries);
    updateFund(next);
    if (score) setSave((prev) => (prev ? { ...prev, numeracyPoints: prev.numeracyPoints + score } : prev));
    setNotice(`Hitunganmu tepat.${score ? ` +${score} skor.` : ''} Menabung untuk ${dreamById(id).title.toLowerCase()} dimulai.`);
  };

  const giveToDream = (amount: number) => {
    if (!save || diri.dompet < amount || didToday(diri, 'impian')) return;
    updateDiri((d) => affect(earn(markToday(d, 'impian'), 'Iuran impian bersama', -amount), { ceria: 4 }));
    updateFund(give(fund, save.day, amount));
    soundFX.playCoin();
  };

  /** The tin is spent, the thing is there, and whoever gains from it says so. */
  const fulfilDream = () => {
    if (!save || !fund.plan) return;
    const { id } = fund.plan;
    if (id === 'wisata' && save.timeMinutes > TRIP_LEAVES_BY) {
      setImpianOpen(false);
      setNotice('Sudah terlalu sore untuk berangkat. Wujudkan besok sebelum pukul 14.00.');
      return;
    }
    const next = fulfil(fund, save.day);
    if (!next) return;
    updateFund(next);
    setImpianOpen(false);
    updateDiri((d) => affect(d, { ceria: id === 'wisata' ? 100 : 15 }));
    setSave((prev) =>
      prev
        ? {
            ...prev,
            numeracyPoints: prev.numeracyPoints + FULFIL_SCORE,
            satisfaction: Math.min(5, prev.satisfaction + 0.2),
            timeMinutes: id === 'wisata' ? spend(prev.timeMinutes, 180) : prev.timeMinutes,
          }
        : prev
    );
    soundFX.playSuccess();
    setDialogLines([
      { ...DREAM_THANKS[id], expression: 'happy' },
      {
        speakerId: 'bu_rahma', speakerName: 'Bu Rahma', speakerRole: 'Pembina Koperasi', expression: 'happy',
        text: `+${FULFIL_SCORE} skor. Uangnya dari iuran anggota, untung koperasi, dan bantuan sekolah. Kalian menghitung, menabung, lalu menepatinya.`,
      },
    ]);
  };

  const guideBonus = (m: BonusMission) => {
    const at = bonusStop(bonus)?.at ?? m.from;
    setGuide({ id: at.id, label: at.name, map: at.map });
    setQuestLogOpen(false);
  };

  /** Pay for a favour. The score stands apart from the points for answers. */
  const payBonus = useCallback(
    (m: BonusMission) => {
      if (!save) return;
      const pay = rewardOf(bonus, m);
      const next = finishBonus(bonus, save.day);
      updateBonus(next);
      setSave((prev) => (prev ? { ...prev, numeracyPoints: prev.numeracyPoints + pay.score } : prev));
      updateDiri((d) => affect(earn(d, `Upah: ${m.title}`, pay.saku), { ceria: 8 }));
      const done = bonusDone(next);
      setReward({
        heading: 'Misi Bonus Selesai!', title: m.title, from: m.from.name, ...pay,
        note: bonus.done[m.id]
          ? 'Misi yang diulang memberi setengah hadiah.'
          : done === BONUS.length
            ? 'Semua misi bonus sudah selesai. Seluruh warga berterima kasih kepadamu!'
            : `${done} dari ${BONUS.length} misi bonus sudah selesai.`,
      });
    },
    [save, bonus, updateBonus, updateDiri]
  );

  const guideStory = (s: Story) => {
    setGuide({ id: s.from.id, label: s.from.name, map: s.from.map });
    setQuestLogOpen(false);
  };

  /** One part of a neighbour's story is over: what they say, what it pays, and when it goes on. */
  const closePart = (s: Story, says: string, choice?: Saran) => {
    if (!save) return;
    const part = partsDone(stories, s);
    const { title } = nextPart(stories, s, save.profile.gradeLevel)!;
    const pay = PART_PAY[part];
    const next = finishPart(stories, s.id, save.day, choice);
    const last = part + 1 === PARTS;
    updateStories(next);
    setSave((prev) => (prev ? { ...prev, numeracyPoints: prev.numeracyPoints + pay.score } : prev));
    updateDiri((d) => affect(earn(d, `Upah: ${title}`, pay.saku), { ceria: 8 }));
    setDialogLines([bonusLine(s.from, says)]);
    setReward({
      heading: last ? 'Cerita Tamat!' : `Bagian ${part + 1} Selesai!`, title: s.title, from: s.from.name, ...pay,
      note: last
        ? storiesTold(next) === STORIES.length
          ? 'Semua cerita warga sudah tamat. Kampung ini berubah karena hitunganmu.'
          : `${storiesTold(next)} dari ${STORIES.length} cerita warga sudah tamat.`
        : `Cerita ini berlanjut besok. Temui lagi ${s.from.name}.`,
    });
  };

  const handleInteract = useCallback(
    (id: InteractableType, who?: NpcSpawn) => {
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
      if (guide?.id === id) setGuide(null);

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
          setPendingChallengeAfterDialog({ data: ch, advancesStoryStep: true });
          setPendingAdvanceAfterDialog(false);
        } else {
          setPendingChallengeAfterDialog(null);
          setPendingAdvanceAfterDialog(true);
        }
        return;
      }

      // 3. A favour in hand, or one this person would like to ask
      const routine = () => {
        // 3. The student's own day
        const grade = save.profile.gradeLevel;
        const { day, timeMinutes } = save;
        const home = (text: string): DialogLine => ({
          speakerId: 'ibu',
          speakerName: 'Ibu',
          speakerRole: 'Di rumah',
          expression: 'normal',
          text,
        });
        if (id === 'obj_kasur') {
          if (timeMinutes < SCHOOL_ENDS) setDialogLines([home('Masih siang, Nak. Kasurnya nanti malam saja. Ayo beraktivitas dulu.')]);
          else setBedOpen(true);
          return;
        }
        const hours = HOURS[id];
        if (hours && !isOpen(id, timeMinutes)) {
          setDialogLines([
            { speakerId: hours.who, speakerName: hours.name, speakerRole: `Pukul ${jam(timeMinutes)}`, expression: 'normal', text: hours.closed },
          ]);
          return;
        }
        if (id === 'obj_ibadah' || id === 'obj_musala') {
          if (doneOn(habitLog, day).includes('beribadah')) {
            setDialogLines([
              {
                speakerId: 'player',
                speakerName: save.profile.name,
                speakerRole: 'Dalam hati',
                expression: 'happy',
                text: 'Aku berhenti sejenak, menenangkan diri, dan berdoa.',
              },
            ]);
            return;
          }
          // Worship counts in itself; the story after it is an extra
          markHabit('beribadah', 15);
          setDialogLines([
            {
              speakerId: 'player',
              speakerName: save.profile.name,
              speakerRole: 'Dalam hati',
              expression: 'happy',
              text: 'Aku beribadah menurut agama dan kepercayaanku. Semoga hari ini aku jujur dan amanah menjaga uang teman-teman di koperasi.',
            },
          ]);
          setPendingAdvanceAfterDialog(false);
          setPendingChallengeAfterDialog({ data: generateAmanah(grade), advancesStoryStep: false });
          return;
        }
        if (id === 'npc_ibu') {
          const next = nextHabit(habitLog, day, timeMinutes);
          const tip = advice(day, diri.owned.includes('payung'));
          setDialogLines([
            home(
              next
                ? `Sudah pukul ${jam(timeMinutes)}. Kamu belum ${next.label.toLowerCase()} hari ini. Tempatnya: ${next.where.charAt(0).toLowerCase()}${next.where.slice(1)}.`
                : timeMinutes >= BEDTIME_FROM
                ? 'Kebiasaan hari ini sudah lengkap. Ibu bangga padamu. Selamat beristirahat!'
                : 'Kebiasaanmu sudah bagus hari ini. Nanti malam jangan tidur terlalu larut, ya.'
            ),
            ...(!diri.plan && diri.dompet > 0
              ? [home('Uang sakumu sudah dibagi belum? Ketuk fotomu di pojok kiri atas, lalu tentukan untuk makan, keperluan, dan tabungan.')]
              : []),
            home(`Kata radio, cuaca hari ini: ${forecast(day).charAt(0).toLowerCase()}${forecast(day).slice(1)}${tip ? ` ${tip}` : ''}`),
          ]);
          return;
        }
        if (id === 'obj_sofa' || id === 'obj_bangku_sekolah' || id === 'obj_bangku_lapangan') {
          if (diri.needs.stamina > 92) setNotice('Kamu duduk santai. Badanmu masih segar, jadi stamina tidak bertambah.');
          else care(REST.minutes, `Kamu duduk ${REST.minutes} menit. Stamina naik ${REST.gives.stamina}.`, (d) => affect(d, REST.gives));
          return;
        }
        if (id === 'obj_kamar_mandi') {
          if (diri.needs.bersih > 90) setNotice('Kamu baru saja mandi. Badanmu masih bersih.');
          else lakukan('mandi', () => care(10, diri.items.sabun ? `Segar! Sabun tersisa untuk ${diri.items.sabun - 1} kali mandi.` : 'Kamu mandi tanpa sabun. Beli sabun di Warung Bu Ijah, ya.', bathe));
          return;
        }
        if (id === 'obj_dispenser') {
          const { price } = GOALS.find((g) => g.id === 'botol')!;
          if (!diri.owned.includes('botol')) setNotice(`Kamu belum punya botol minum. Tabung Rp${price.toLocaleString('id-ID')} di celengan untuk membelinya.`);
          else if (diri.needs.minum > 92) setNotice('Botolmu masih penuh.');
          else lakukan('minum', () => care(1, 'Botolmu terisi penuh, gratis. Minum naik 50.', (d) => affect(d, { minum: 50 })));
          return;
        }
        if (id === 'obj_meja_makan') {
          const meal = homeMeal(timeMinutes);
          const hot = meal && !didToday(diri, meal) ? meal : null;
          setChoice({
            title: 'Meja Makan',
            subtitle: hot ? `Ibu sudah menyiapkan ${hot}.` : 'Makanan rumah tersedia saat sarapan dan makan malam.',
            options: [
              {
                label: hot ? `Siapkan ${hot} bergizi` : 'Belajar membaca label gizi',
                about: `Baca label gizi dan hitung takarannya${hot ? ', lalu makan' : ''}. Tercatat di jurnal.`,
                run: () => openChallenge(HABIT_JOBS.obj_meja_makan!(grade), false),
              },
              ...(hot
                ? [{ label: 'Langsung makan', about: 'Mengenyangkan, tetapi tidak tercatat di jurnal.', run: () => lakukan('makan_rumah', () => care(15, `Nikmat! Kamu sudah ${hot}.`, (d) => affect(markToday(d, hot), HOME_MEAL))) }]
                : []),
              { label: 'Minum air putih', about: 'Gratis di rumah. Minum naik 50.', run: () => lakukan('minum_rumah', () => care(1, 'Segelas besar air putih. Minum naik 50.', (d) => affect(d, { minum: 50 }))) },
            ],
          });
          return;
        }
        if (who) {
          const pupil = who.roams === 'siswa';
          const met = didToday(diri, `sapa_${who.name}`);
          setDialogLines([
            {
              speakerId: 'acak',
              speakerName: who.name,
              speakerRole: pupil ? 'Siswa SMPN 3 Besuki' : 'Warga kampung',
              expression: met ? 'normal' : 'happy',
              text: smallTalk(pupil, timePhase),
              look: who.look,
            },
          ]);
          if (!met) {
            updateDiri((d) => affect(markToday(d, `sapa_${who.name}`), { ceria: 6 }));
            setSave((prev) => (prev ? { ...prev, timeMinutes: spend(prev.timeMinutes, 2) } : prev));
            if (pupil && Math.random() < 0.35) {
              setPendingAdvanceAfterDialog(false);
              setPendingChallengeAfterDialog({ data: generateTanyaTeman(who.name.split(' (')[0], grade), advancesStoryStep: false });
            }
          }
          return;
        }
        const habitJob = HABIT_JOBS[id];
        if (habitJob) {
          const bersama = GERAK_BERSAMA[id];
          if (bersama) lakukan(bersama, () => openChallenge(habitJob(grade), false));
          else openChallenge(habitJob(grade), false);
          return;
        }

        // 4. Direct Station Challenges
        if (id === 'obj_kasir') {
          // The prompt names whoever is at the front: "Layani Riko (Puas)"
          const front = nearest?.actionLabel.match(/^Layani (.+) \(/)?.[1];
          const buyer = front ?? BUYERS[Math.floor(Math.random() * BUYERS.length)];
          const asks = save.chapter >= 3 && canAsk(debts, save.day) && Math.random() < 0.45;
          openChallenge(
            generateLayani(grade, {
              buyer,
              stock: save.stock,
              credit: asks ? { owed: owedBy(debts, buyer) } : undefined,
            }),
            false
          );
          return;
        }
        if (id === 'obj_papan_impian') {
          setImpianOpen(true);
          return;
        }
        if (id === 'obj_papan_hitung') {
          setSprintOpen(true);
          return;
        }
        if (id === 'obj_buku_utang') {
          setDebtsOpen(true);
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
        const seller = SELLERS[id];
        if (job && seller) {
          const { name, seller: person, open, items } = SHOPS[seller.shop];
          if (timeMinutes >= open[0] && timeMinutes < open[1]) {
            setChoice({
              title: name,
              subtitle: 'Ada yang bisa dibantu?',
              options: [
                { label: 'Belanja untuk diri sendiri', about: `${items.slice(0, 3).map((i) => i.label).join(', ')}, dan lainnya. Memakai uang sakumu.`, run: () => setShopOpen(seller.shop) },
                { label: `Bantu ${person}`, about: seller.job, run: () => openChallenge(job(grade), false) },
              ],
            });
            return;
          }
        }
        if (job) {
          openChallenge(job(grade), false);
          return;
        }

        // 5. Casual NPC Chats with expressions
        const hintLine = save.storyCompleted
          ? 'Ayo terus kembangkan koperasi kita. Bu Rahma bisa menilainya lagi kapan saja.'
          : `Jangan lupa tujuan kita sekarang: ${activeStep?.objective ?? ''}`;

        if (id === 'npc_bu_rahma' && save.storyCompleted) {
          const next = nextStage(coopStage(save));
          setChoice({
            title: 'Bu Rahma',
            subtitle: 'Guru Pembina Koperasi',
            options: [
              { label: 'Minta koperasi dinilai lagi', about: 'Rapat Anggota menilai keadaan koperasi sekarang.', run: () => setEndingModalOpen(true) },
              {
                label: next ? `Lihat syarat tahap ${next.name}` : 'Lihat tahap koperasi',
                about: 'Membuka papan Kembangkan Koperasi.',
                run: () => setUpgradeShopOpen(true),
              },
            ],
          });
        } else if (id === 'npc_bu_rahma') {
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
              text: `Hai ${save.profile.name}! Aku lagi merapikan nota koperasi nih. Teman-teman menunggu rencanamu di Papan Impian, di depan koperasi. ${hintLine}`,
            },
          ]);
        } else if (id === 'npc_dimas') {
          setDialogLines([
            {
              speakerId: 'dimas',
              speakerName: 'Dimas',
              speakerRole: 'Ketua OSIS',
              expression: 'happy',
              text: `Halo ${save.profile.name}! OSIS baru memasang Papan Hitung Cepat di sebelah koperasi. Berani pecahkan rekormu? ${hintLine}`,
            },
          ]);
        }
      };
      const stop = bonusStop(bonus);
      if (stop?.at.id === id && isOpen(id, save.timeMinutes)) {
        const { mission } = stop;
        if (bonus.active!.solved) {
          setDialogLines([bonusLine(stop.at, mission.then!.says), bonusLine(stop.at, mission.thanks)]);
          payBonus(mission);
        } else openChallenge(mission.make(save.profile.gradeLevel), false);
        return;
      }
      const wish = who ? undefined : askers(bonus, save.day, save).find((m) => m.from.id === id);
      const tale = who ? undefined : tellers(stories, save.day, save).find((s) => s.from.id === id);
      const drill = id === 'npc_bu_rahma' && !who && practice ? nextItem(practice, save.day) : null;
      if ((wish || tale || drill) && isOpen(id, save.timeMinutes)) {
        const options: Choice['options'] = [];
        const part = tale && nextPart(stories, tale, save.profile.gradeLevel);
        if (tale && part) {
          const n = partsDone(stories, tale);
          options.push({
            label: `${n ? 'Lanjutkan' : 'Ikuti'} cerita: ${tale.title}`,
            about: `Bagian ${n + 1} dari ${PARTS}, “${part.title}”. Hadiah ${PART_PAY[n].score} skor dan Rp${PART_PAY[n].saku.toLocaleString('id-ID')} uang saku.`,
            run: () => openChallenge(part.make(), false),
          });
        }
        if (wish) {
          const pay = rewardOf(bonus, wish);
          options.push({
            label: `Terima misi bonus: ${wish.title}`,
            about: `Hadiah ${pay.score} skor dan Rp${pay.saku.toLocaleString('id-ID')} uang saku.${wish.then ? ` Setelah dihitung, hasilnya diantar ke ${wish.then.to.name}.` : ''}`,
            run: () => {
              updateBonus(takeBonus(bonus, wish.id));
              openChallenge(wish.make(save.profile.gradeLevel), false);
            },
          });
        }
        if (drill) {
          options.push({
            label: `Latihan hari ini: ${drill.title}`,
            about: `${drill.category}, ${drill.why === 'ulang' ? 'mengulang soal yang pernah salah' : 'topik yang perlu diperkuat'}. Sisa ${practice!.plan!.items.filter((i) => !i.done).length} soal.`,
            run: () => startDrill(drill.key, drill.category),
          });
        }
        const from = (tale ?? wish)?.from ?? PEOPLE.rahma;
        options.push({ label: 'Nanti saja, ada keperluan lain', about: `Lanjut ke urusan biasa dengan ${from.name}.`, run: routine });
        setChoice({ title: from.name, subtitle: `“${(part ?? wish)?.ask ?? 'Ibu sudah memilih soal dari catatan belajarmu. Mau dikerjakan sekarang?'}”`, options });
        return;
      }
      routine();
    },
    [
      save,
      isOverlayPaused,
      activeStep,
      nearest,
      openChallenge,
      advanceStoryStep,
      guide,
      habitLog,
      markHabit,
      timePhase,
      diri,
      updateDiri,
      care,
      bonus,
      updateBonus,
      payBonus,
      stories,
      practice,
      startDrill,
      debts,
    ]
  );

  const handleDialogFinish = () => {
    setDialogLines(null);
    if (pendingChallengeAfterDialog) {
      const ch = pendingChallengeAfterDialog;
      setPendingChallengeAfterDialog(null);
      openChallenge(ch.data, ch.advancesStoryStep);
      return;
    }
    if (pendingAdvanceAfterDialog) {
      setPendingAdvanceAfterDialog(false);
      advanceStoryStep();
      return;
    }
    if (pendingEndingAfterDialog) {
      setPendingEndingAfterDialog(false);
      setEndingModalOpen(true);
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

  const handleShopping = (shop: ShopId, cart: Record<string, number>, firstTry: boolean) => {
    if (!save || !buy(diri, shop, cart)) return;
    updateDiri((d) => buy(d, shop, cart) ?? d);
    setShopOpen(null);
    const treats = SHOPS[shop].items.filter((i) => cart[i.id] && i.pos === 'makan');
    if (treats.length) {
      const food = treats.some((i) => i.gives?.kenyang);
      if (shop === 'kantin') lakukan(food ? 'makan_kantin' : 'minum_kantin');
      else lakukan(food ? 'jajan' : 'minum');
    }
    soundFX.playSuccess();
    setNotice(firstTry ? 'Hitunganmu tepat! +100 poin numerasi.' : 'Belanja selesai. +40 poin numerasi.');
    setSave((prev) => {
      if (!prev) return prev;
      const s = prev.categoryStats.Bilangan;
      // Counted as one solved question, so the average stays an honest one
      const points = firstTry ? 100 : 40;
      return {
        ...prev,
        timeMinutes: spend(prev.timeMinutes, 5),
        numeracyPoints: prev.numeracyPoints + points,
        challengesSolved: prev.challengesSolved + 1,
        categoryStats: { ...prev.categoryStats, Bilangan: { attempts: s.attempts + (firstTry ? 1 : 2), correct: s.correct + 1, points: s.points + points } },
      };
    });
  };

  const handleBuyUpgrade = (key: UpgradeKey) => {
    setSave((prev) => {
      if (!prev) return prev;
      const result = buyUpgrade(prev.cash, prev.upgrades, key, levelCap(prev));
      if (!result.ok) return prev;
      soundFX.playSuccess();
      return { ...prev, cash: result.cash, upgrades: result.upgrades };
    });
  };

  const handleWrongAttempt = (challenge: ChallengeData, given: Given) => {
    if (!save) return;
    if (practice) updatePractice(addSlip(practice, challenge, given, save.day));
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
    const { reading } = meta ?? {};
    if (reading) updateLog((log) => recordReading(log, reading.asked, reading.firstTry));
    if (practice) {
      const next = finishSheet(practice, data.id, !meta?.hadWrongAttempt && (meta?.hintsUsed ?? 0) < MAX_HINT_LEVEL, save.day);
      updatePractice(next);
      if (planDone(next) && !planDone(practice)) {
        setSave((prev) => (prev ? { ...prev, numeracyPoints: prev.numeracyPoints + PLAN_PAY.score } : prev));
        updateDiri((d) => affect(earn(d, 'Hadiah latihan', PLAN_PAY.saku), { ceria: 6 }));
        setReward({ heading: 'Latihan Selesai!', title: 'Latihan hari ini', from: 'Bu Rahma', ...PLAN_PAY, note: 'Besok Bu Rahma memilih soal lagi dari catatan belajarmu.' });
      } else if (isDrill(data.id)) {
        // Back to the list, where the next one is waiting
        setQuestTab('latihan');
        setQuestLogOpen(true);
      }
    }
    if (data.habit) markHabit(data.habit, data.minutes ?? 0);
    else if (data.minutes) {
      const { minutes } = data;
      setSave((prev) => (prev ? { ...prev, timeMinutes: spend(prev.timeMinutes, minutes) } : prev));
    }
    if (data.stationKind === 'kebiasaan') {
      const meal = homeMeal(save.timeMinutes);
      const sold = data.id === 'habit_bank_sampah' && !didToday(diri, 'bank_sampah');
      updateDiri((d) => afterJob(d, data.id, meal));
      if (data.id === 'habit_pojok_baca' && isDone(fund, 'bacaan')) updateDiri((d) => affect(d, { ceria: 8 }));
      if (sold) setNotice('Botol bekasmu laku Rp4.000. Uangnya masuk ke dompetmu.');
    }
    // A buyer notices who is serving: worn, grubby or glum halves the goodwill
    const smile = data.stationKind === 'kasir' && !servesWell(diri) ? 0.5 : 1;
    if (smile < 1) setNotice('Pembeli melihatmu lesu. Mandi atau bersantai dulu agar pelayananmu ramah.');
    const cat = data.category;
    const market = demand(weather, save.upgrades.kulkas);
    if (data.stationKind === 'kasir' && market.note && demandRef.current !== `${save.day}${weather}`) {
      demandRef.current = `${save.day}${weather}`;
      if (smile === 1) setNotice(market.note);
    }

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
          data.goods ? drawFor(data.goods, withDemand(saleDraw(prev.upgrades), market)) : withDemand(saleDraw(prev.upgrades), market),
          capacity
        );
        nextStock = sale.stock;
        earned = saleEarnings(
          data.cashDeltaCorrect *
            earningsMultiplier(prev.upgrades) *
            market.factor *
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
          Math.min(5.0, prev.satisfaction + data.satisfactionDeltaCorrect * smile)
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
        b1_kemas: 'b1_complete_after',
        b2_price_board: 'b2_complete_after',
        b3_pesan_stok: 'b3_complete_after',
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
    } else if (storyOf(stories, data.id)) {
      const tale = storyOf(stories, data.id)!;
      const { decide, thanks } = nextPart(stories, tale, save.profile.gradeLevel)!;
      if (!decide) closePart(tale, thanks);
      else
        setChoice({
          title: decide.ask,
          subtitle: 'Tidak ada pilihan yang salah. Pikirkan alasannya, lalu lihat hasilnya besok.',
          must: true,
          options: (['a', 'b'] as const).map((k) => ({
            label: decide.options[k].label,
            about: decide.options[k].about,
            run: () => closePart(tale, decide.options[k].says, k),
          })),
        });
    } else if (bonus.active && data.id === `bonus_${bonus.active.id}`) {
      const mission = bonusById(bonus.active.id)!;
      if (mission.then) {
        const { to, task } = mission.then;
        updateBonus({ ...bonus, active: { id: mission.id, solved: true } });
        setGuide({ id: to.id, label: to.name, map: to.map });
        setDialogLines([bonusLine(mission.from, `Hitunganmu tepat, terima kasih! Satu hal lagi: ${task.charAt(0).toLowerCase()}${task.slice(1)}. Ikuti panah kuning, ya.`)]);
      } else {
        setDialogLines([bonusLine(mission.from, mission.thanks)]);
        payBonus(mission);
      }
    } else if (incidentRef.current?.challenge.id === data.id) {
      const incident = incidentRef.current;
      incidentRef.current = null;
      setChoice({
        title: incident.ask,
        subtitle: incident.recap,
        must: true,
        options: shuffled(incident.options).map((o) => ({ label: o.label, about: o.about, run: () => decideIncident(incident, o) })),
      });
    } else if (data.credit) {
      setCredit({ ...data.credit, goods: data.goods! });
    } else if (data.stationKind !== 'event' && data.stationKind !== 'kebiasaan') {
      const { gradeLevel } = save.profile;
      const id = save.chapter >= 2 && Math.random() < INCIDENT_CHANCE ? nextIncident(conduct, save.day) : null;
      if (!id && Math.random() >= 0.25) return;
      window.setTimeout(() => {
        // Something else may have come up meanwhile, such as a new stage
        if (overlayRef.current) return;
        soundFX.playNotification();
        const incident = id ? INCIDENTS[id](gradeLevel) : null;
        incidentRef.current = incident;
        setActiveChallenge({
          data: incident?.challenge ?? generateRandomEventChallenge(gradeLevel),
          advancesStoryStep: false,
        });
      }, 650);
    }
  };

  const handlePlayerMove = useCallback((x: number, y: number, effort: number) => {
    setSave((prev) => (prev ? { ...prev, playerX: x, playerY: y } : prev));
    updateDiri((d) => exert(d, effort));
  }, [updateDiri]);

  const handleDeliveryAnimPlayed = useCallback(() => {
    setSave((prev) =>
      prev ? { ...prev, pendingDeliveryBoxes: false } : prev
    );
  }, []);

  const handleSetTimePhase = (phase: TimePhase) => {
    const mapClock: Record<TimePhase, number> = {
      SUBUH: 300,
      PAGI: 450,
      ISTIRAHAT: 580,
      SIANG: 690,
      PULANG: 855,
      MALAM: 1145,
    };
    soundFX.playNotification();
    setSave((prev) =>
      prev ? { ...prev, timeMinutes: mapClock[phase] } : prev
    );
  };

  const clearProgress = (uid: string | null) => {
    if (priceBoardTimerRef.current !== null) {
      window.clearTimeout(priceBoardTimerRef.current);
      priceBoardTimerRef.current = null;
    }
    if (cloudTimerRef.current !== null) {
      window.clearTimeout(cloudTimerRef.current);
      cloudTimerRef.current = null;
    }
    clearSaveState(uid);
    clearHabitLog(uid);
    setHabitLog(EMPTY_LOG);
    clearBonus(uid);
    setBonus(EMPTY_BONUS);
    clearDebts(uid);
    setDebts(EMPTY_BOOK);
    clearConduct(uid);
    setConduct(EMPTY_CONDUCT);
    clearSprint(uid);
    setSprints(EMPTY_SPRINT);
    clearPractice(uid);
    setPractice(EMPTY_PRACTICE);
    clearPanduan(uid);
    setPanduan(NO_PANDUAN);
    clearStories(uid);
    setStories(EMPTY_STORIES);
    clearFund(uid);
    setFund(EMPTY_FUND);
    setImpianOpen(false);
    incidentRef.current = null;
    setCredit(null);
    setDebtsOpen(false);
    setReward(null);
    clearDiri(uid);
    setDiri(newDiri(1));
    setGuide(null);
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

  const handleResetGame = () => {
    const uid = authUser?.uid ?? null;
    clearProgress(uid);
    if (uid) {
      void deleteCloudSaveState(uid).catch((err) => {
        console.error('Failed to delete cloud save:', err);
      });
    }
  };

  const handleDeleteAccount = async () => {
    if (!authUser) return;
    const { uid } = authUser;
    setAuthError(null);
    setAuthLoading(true);
    try {
      await confirmIdentity();
    } catch (err) {
      setAuthError(pesanMasuk(err));
      setAuthLoading(false);
      return;
    }
    leavingRef.current = true;
    try {
      // A save already on its way would otherwise land after the deletion
      await flushingRef.current?.catch(() => {});
      await deleteCloudData(uid);
      // Before the account goes: signing out hands the open game to the next player
      clearProgress(uid);
      rememberJoined(uid, false);
      setJoinedBoard(false);
      setBoardVersion((v) => v + 1);
      await deleteAccount();
      setHapusAkun('selesai');
    } catch (err) {
      console.error('Account not deleted:', err);
      setAuthError('Akun belum terhapus sepenuhnya. Periksa internetmu, lalu coba lagi.');
    } finally {
      leavingRef.current = false;
      setAuthLoading(false);
    }
  };

  // An errand the player picked for themself comes before the lesson
  const lesson = save && !guide ? panduanStep({ save, habits: doneOn(habitLog, save.day), planned: Boolean(diri.plan) || diri.dompet <= 0, seen: panduan }) : null;
  const lessonTarget = lesson?.target;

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
      activeTargetId: guide?.id ?? lessonTarget ?? activeStep?.targetId ?? null,
      activeTargetMap: guide ? guide.map ?? 'school' : lessonTarget ? 'school' : activeStep?.targetMap ?? null,
      askers: askers(bonus, save.day, save).map((m) => m.from.id),
      tellers: tellers(stories, save.day, save).map((s) => s.from.id),
      paused: isOverlayPaused,
      queueTimerEnabled: save.queueTimerEnabled,
      cashierFeedbackSeq: cashierFeedback.seq,
      cashierFeedbackType: cashierFeedback.type,
      deliveryAnimSeq,
      coinBurstSeq,
      warpSeq,
      gerak,
      tired,
      weather,
      umbrella: diri.owned.includes('payung'),
      fittings: { ...save.upgrades, stage: coopStage(save).id, ...built(fund), ...signs(stories, save.day) },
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
    warpSeq,
    gerak,
    guide,
    lessonTarget,
    tired,
    weather,
    diri.owned,
    bonus,
    stories,
    fund,
  ]);

  const hapusModal = hapusAkun && (
    <HapusAkunModal
      authUser={authUser}
      authReady={authReady}
      busy={authLoading}
      error={authError}
      done={hapusAkun === 'selesai'}
      displayDevice={displayDevice}
      onSignIn={() => void handleGoogleSignIn()}
      onDelete={() => void handleDeleteAccount()}
      onClose={() => {
        lupakanPermintaan();
        setAuthError(null);
        setHapusAkun(null);
      }}
    />
  );

  if (screen === 'TITLE' || !save || !bridgeState) {
    return (
      <>
      <TitleScreen
        existingSave={savedOnDisk}
        authUser={authUser}
        authReady={authReady}
        authLoading={authLoading}
        cloudLoading={cloudLoading}
        authError={authError}
        joinedBoard={joinedBoard}
        boardVersion={boardVersion}
        onJoinBoard={handleJoinBoard}
        displayPreference={displayPreference}
        displayDevice={displayDevice}
        hasTouch={hasTouch}
        framed={FRAME.framed}
        onPutar={() => void putarLayar()}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => {
          void handleToggleFullscreen();
        }}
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
      {hapusModal}
      </>
    );
  }

  const ahead = stage && nextStage(stage);
  const missing = ahead && targetsFor(ahead.id, save).find((t) => !t.met);
  const nextGoal = ahead && missing ? `${missing.now} dari ${missing.goal}. ${missing.label} untuk tahap ${ahead.name}` : 'Semua tahap tercapai. Pertahankan koperasimu.';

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
          simRef={simRef}
          joystickVector={joystickVector}
          actionTriggerCount={actionTriggerCount}
          onNearestChange={setNearest}
          onInteract={handleInteract}
          onPlayerMove={handlePlayerMove}
          onDeliveryAnimPlayed={handleDeliveryAnimPlayed}
          onCustomerWalkout={handleCustomerWalkout}
          onGerakSeen={handleGerakSeen}
        />
      </Suspense>

      <GameHUD
        profile={save.profile}
        diri={diri}
        simRef={simRef}
        day={save.day}
        timeMinutes={save.timeMinutes}
        timePhase={timePhase}
        cash={save.cash}
        satisfaction={save.satisfaction}
        numeracyPoints={save.numeracyPoints}
        stock={save.stock}
        shelfCapacity={shelfCapacity(save.upgrades)}
        chapter={save.chapter}
        place={place}
        weather={weather}
        stageName={stage?.name ?? ''}
        nextGoal={nextGoal}
        habitsDone={doneOn(habitLog, save.day).length}
        guideLabel={guide?.label ?? null}
        panduan={lesson && { no: lesson.no, total: PANDUAN.length, title: lesson.title, how: lesson.how(showTouchControls), spot: lesson.spot }}
        onHidePanduan={() => {
          updatePanduan({ ...panduan, on: false });
          setNotice('Panduan ditutup. Tampilkan lagi lewat tombol Menu.');
        }}
        bonusTask={bonusStop(bonus)?.task ?? null}
        bonusOpen={askers(bonus, save.day, save).filter((m) => !bonus.done[m.id]).length + tellers(stories, save.day, save).length}
        activeStep={activeStep}
        storyCompleted={save.storyCompleted}
        displayDevice={displayDevice}
        isCompactHeight={isCompactHeight}
        onOpenDiri={() => setDiriOpen(true)}
        onOpenMap={() => setMapOpen(true)}
        onOpenQuestLog={() => setQuestLogOpen(true)}
        onOpenJournal={() => setJournalOpen(true)}
        onOpenUpgradeShop={() => setUpgradeShopOpen(true)}
        onOpenMenu={() => setMenuOpen(true)}
      />

      {diriOpen && (
        <DiriModal
          diri={diri}
          name={save.profile.name}
          displayDevice={displayDevice}
          onPlan={(plan) => {
            updateDiri((d) => makePlan(d, plan) ?? d);
            soundFX.playSuccess();
          }}
          onBuyGoal={(id) => {
            updateDiri((d) => buyGoal(d, id) ?? d);
            soundFX.playSuccess();
          }}
          onClose={() => setDiriOpen(false)}
        />
      )}

      {mapOpen && (
        <MapModal
          simRef={simRef}
          mapId={save.currentMap}
          guideId={guide?.id ?? null}
          displayDevice={displayDevice}
          onPick={(p) => {
            setGuide(guide?.id === p.id ? null : { id: p.id, label: p.label, map: save.currentMap });
            setMapOpen(false);
          }}
          onClose={() => setMapOpen(false)}
        />
      )}

      {credit && save && <CreditModal ask={credit} book={debts} day={save.day} displayDevice={displayDevice} onDecide={decideCredit} />}
      {impianOpen && save && (
        <ImpianModal
          fund={fund}
          grade={save.profile.gradeLevel}
          dompet={diri.dompet}
          gaveToday={didToday(diri, 'impian')}
          displayDevice={displayDevice}
          onPlan={planDream}
          onGive={giveToDream}
          onFulfil={fulfilDream}
          onClose={() => setImpianOpen(false)}
        />
      )}
      {sprintOpen && save && (
        <SprintModal
          log={sprints}
          grade={save.profile.gradeLevel}
          day={save.day}
          calmFirst={!save.queueTimerEnabled}
          displayDevice={displayDevice}
          onFinish={endSprint}
          onClose={() => setSprintOpen(false)}
        />
      )}

      {debtsOpen && save && (
        <DebtBookModal
          book={debts}
          day={save.day}
          displayDevice={displayDevice}
          onAsk={remindDebtor}
          onPractice={() => {
            setDebtsOpen(false);
            openChallenge(generateBukuUtang(save.profile.gradeLevel), false);
          }}
          onClose={() => setDebtsOpen(false)}
        />
      )}
      {choice && <ChoiceModal choice={choice} displayDevice={displayDevice} onClose={() => setChoice(null)} />}

      {reward && !dialogLines && <BonusReward reward={reward} displayDevice={displayDevice} onClose={() => { setReward(null); soundFX.playSuccess(); setCoinBurstSeq((n) => n + 1); }} />}

      {shopOpen && (
        <BelanjaModal
          shop={shopOpen}
          diri={diri}
          displayDevice={displayDevice}
          onBuy={(cart, firstTry) => handleShopping(shopOpen, cart, firstTry)}
          onWrong={() => soundFX.playError()}
          onClose={() => setShopOpen(null)}
        />
      )}

      {notice && !isOverlayPaused && (
        <div role="status" className="pointer-events-none fixed inset-x-0 bottom-44 sm:bottom-24 [@media(max-height:480px)]:bottom-5 [@media(max-height:480px)]:px-48 z-20 flex justify-center px-4">
          <p className="max-w-md rounded-xl bg-[#0F766E] text-white text-sm font-bold px-4 py-2.5 shadow-lg text-center">{notice}</p>
        </div>
      )}

      {journalOpen && (
        <HabitJournalModal
          log={habitLog}
          day={save.day}
          timeMinutes={save.timeMinutes}
          guideId={guide?.id ?? null}
          displayDevice={displayDevice}
          onGuide={(h, target) => {
            setGuide(guide?.id === target ? null : { id: target, label: h.label });
            setJournalOpen(false);
          }}
          onClose={() => setJournalOpen(false)}
        />
      )}

      {bedOpen && (
        <NightModal
          log={habitLog}
          day={save.day}
          timeMinutes={save.timeMinutes}
          onSleep={() => endDay(save.timeMinutes <= SLEEP_BY)}
          onRest={() => {
            setBedOpen(false);
            setSave((prev) => (prev ? { ...prev, timeMinutes: atLeast(prev.timeMinutes, BEDTIME_FROM) } : prev));
          }}
          onClose={() => setBedOpen(false)}
        />
      )}

      {dawn && (
        <button
          type="button"
          onClick={() => setDawn(null)}
          className="fixed inset-0 z-50 bg-[#0E1738] text-[#FFFBF2] flex flex-col items-center justify-center gap-2 px-6 text-center cursor-pointer"
        >
          <span className="font-display text-4xl font-bold">Hari ke-{dawn.day}</span>
          <span className="font-mono-num text-2xl text-amber-300">{dawn.time}</span>
          <span className="max-w-md [@media(max-height:480px)]:max-w-2xl text-base">{dawn.text}</span>
          <span className="mt-2 max-w-md [@media(max-height:480px)]:max-w-2xl text-base text-[#BFDBFE]">{dawn.sky}</span>
          {dawn.kabar && <span className="mt-2 max-w-md [@media(max-height:480px)]:max-w-2xl text-base text-[#FDE68A]">{dawn.kabar}</span>}
        </button>
      )}

      {/* Desktop / Smartboard Action Prompt */}
      {nearest && !isOverlayPaused && !showTouchControls && (
        <div className="pointer-events-none fixed bottom-6 inset-x-0 z-20 safe-pb flex justify-center px-4">
          <button
            type="button"
            onClick={() => setActionTriggerCount((c) => c + 1)}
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

      {phone && upright && !isOverlayPaused && (
        <button
          type="button"
          onClick={() => void putarLayar()}
          className="absolute left-3 top-[calc(50%+52px)] z-20 min-h-[44px] rounded-xl border-2 border-[#FFFBF2]/80 bg-[#0F766E]/90 px-3 text-[#FFFBF2] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
        >
          <RotateCw className="w-4 h-4" aria-hidden="true" />
          Mendatar
        </button>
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
          tip={panduan.on && save.challengesSolved === 0 ? 'Soal pertamamu: baca ceritanya, jawab satu langkah, lalu tekan Periksa Jawaban.' : undefined}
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

      {/* Rapat Anggota: the result, which can be asked for again later */}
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
        onReview={() => {
          setUpgradeShopOpen(false);
          setEndingModalOpen(true);
        }}
        onClose={() => setUpgradeShopOpen(false)}
      />

      {/* Quest Log & Rekap CSV */}
      <QuestLogModal
        open={questLogOpen}
        tab={questTab}
        onTab={setQuestTab}
        practice={practice ?? EMPTY_PRACTICE}
        onDrill={startDrill}
        onClose={() => setQuestLogOpen(false)}
        save={save}
        activeStep={activeStep}
        literasi={habitLog.literasi}
        bonus={bonus}
        conduct={conduct}
        sprints={sprints}
        fund={fund}
        stories={stories}
        onGuideBonus={guideBonus}
        onGuideStory={guideStory}
        onDropBonus={() => {
          updateBonus(dropBonus(bonus));
          setGuide(null);
        }}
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
        layar={!phone || (!upright && !FRAME.framed && !isFullscreen) ? null : upright ? 'Tegak' : 'Mendatar'}
        onPutar={() => {
          setMenuOpen(false);
          void putarLayar();
        }}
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
        panduanOn={save.day === 1 ? panduan.on : null}
        onTogglePanduan={() => updatePanduan({ ...panduan, on: !panduan.on })}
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
        onDeleteAccount={() => {
          setMenuOpen(false);
          setAuthError(null);
          setHapusAkun('tanya');
        }}
        onBackToTitle={() => {
          if (authUser && save) {
            void flushCloudSave(authUser.uid, save);
          }
          setMenuOpen(false);
          setScreen('TITLE');
        }}
      />
      {hapusModal}
    </div>
  );
}

import type { Look } from '../world/crowd';

export type UniformId = 'smp-biru' | 'pramuka' | 'batik-hijau' | 'osis-merah';

export type GradeLevel = 7 | 8 | 9;

export type NumeracyCategory =
  | 'Bilangan'
  | 'Konversi Satuan'
  | 'Persentase'
  | 'Data'
  | 'Proporsi';

export interface UniformOption {
  id: UniformId;
  label: string;
  description: string;
  shirtHex: string;
  bottomHex: string;
  accentHex: string;
  shirtNum: number;
  bottomNum: number;
  accentNum: number;
}

export type MapId = 'school' | 'wholesale';

export type TimePhase =
  | 'SUBUH'
  | 'PAGI'
  | 'ISTIRAHAT'
  | 'SIANG'
  | 'PULANG'
  | 'MALAM';

/** Tujuh Kebiasaan Anak Indonesia Hebat (Kemendikdasmen). */
export type HabitId =
  | 'bangun_pagi'
  | 'beribadah'
  | 'berolahraga'
  | 'makan_sehat'
  | 'gemar_belajar'
  | 'bermasyarakat'
  | 'tidur_cepat';

export type CharacterId =
  | 'player'
  | 'bu_rahma'
  | 'pak_darto'
  | 'dimas'
  | 'sari'
  | 'siswa'
  | 'bu_tini'
  | 'pak_budi'
  | 'bu_ijah'
  | 'bang_jali'
  | 'ibu'
  | 'pak_joko'
  | 'pak_rt'
  | 'bu_nila'
  | 'acak';

export type InteractableType =
  | 'npc_bu_rahma'
  | 'npc_pak_darto'
  | 'npc_dimas'
  | 'npc_sari'
  | 'obj_kasir'
  | 'obj_rak_tulis'
  | 'obj_rak_snack'
  | 'obj_rak_atribut'
  | 'obj_papan_harga'
  | 'npc_bu_tini'
  | 'npc_pak_budi'
  | 'npc_bu_ijah'
  | 'npc_bang_jali'
  | 'obj_buku_utang'
  | 'obj_gudang'
  | 'obj_kebun'
  | 'obj_timbangan'
  | 'obj_alarm'
  | 'obj_kasur'
  | 'obj_meja_belajar'
  | 'obj_meja_makan'
  | 'obj_ibadah'
  | 'obj_musala'
  | 'npc_ibu'
  | 'npc_pak_joko'
  | 'npc_pak_rt'
  | 'obj_bank_sampah'
  | 'npc_bu_nila'
  | 'obj_pojok_baca'
  | 'obj_sofa'
  | 'obj_kamar_mandi'
  | 'obj_dispenser'
  | 'obj_bangku_sekolah'
  | 'obj_bangku_lapangan'
  | 'obj_papan_hitung'
  | 'obj_papan_impian'
  /** Someone from the day's random crowd. */
  | `acak_${number}`
  | 'portal_to_wholesale'
  | 'portal_to_school';

export interface InteractableInfo {
  id: InteractableType;
  label: string;
  actionLabel: string;
  map: MapId;
  x: number;
  y: number;
}

export type CharacterExpression = 'normal' | 'happy' | 'annoyed';

export interface DialogLine {
  speakerId: CharacterId;
  speakerName: string;
  speakerRole: string;
  text: string;
  expression?: CharacterExpression;
  /** Colours for someone from the random crowd. */
  look?: Look;
}

export type ChapterNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface CutsceneData {
  chapter: ChapterNumber;
  kind: 'start' | 'end';
  title: string;
  subtitle: string;
  narration: string;
  speakerId: CharacterId;
  expression: CharacterExpression;
}

export type EndingTier = 'juara' | 'baik' | 'cukup' | 'pas_pasan';

export interface QuestStep {
  id: string;
  chapter: ChapterNumber;
  chapterTitle: string;
  objective: string;
  hint: string;
  targetId: InteractableType | null;
  targetMap: MapId | null;
  requiresChallenge?: boolean;
  challengeId?: string;
}

export interface ShelfStock {
  alatTulis: number; // 0..100
  snack: number; // 0..100
  atribut: number; // 0..100
}

export interface LedgerRow {
  day: string;
  note: string;
  recordedIncome: number;
  actualSales: number;
  isErrorRow: boolean;
}

export interface ShuMemberRow {
  name: string;
  simpanan: number;
  belanja: number;
}

export interface PromoCompareOption {
  id: string;
  title: string;
  packDescription: string;
  packPrice: number;
  unitCount: number;
  isTrapPromo?: boolean;
}

/**
 * One link of a multi-step problem. Each step's answer feeds the next, the way
 * a real shop sum does: what they owe, then what they paid, then the change.
 */
export interface ShelfItem {
  id: string;
  name: string;
  price: number;
  shelf: keyof ShelfStock;
  /** Sold out: shown on the shelf, but cannot be taken. */
  out?: boolean;
}

export interface ChallengeStep {
  title: string;
  prompt: string;
  /**
   * `cash` is answered by handing over notes and coins from the drawer,
   * `basket` by taking the right goods off the shelf.
   */
  inputType: 'currency' | 'percent' | 'number' | 'cash' | 'choice' | 'basket';
  inputLabel: string;
  inputPlaceholder?: string;
  unitSuffix?: string;
  expectedAnswer: number;
  choices?: { id: string; label: string; detail?: string }[];
  expectedChoiceId?: string;
  drawer?: { value: number; count: number }[];
  shelf?: ShelfItem[];
  /** How many of each, by id. */
  wanted?: Record<string, number>;
  /** Figures that only appear from this step on; the reading text makes way. */
  table?: { head: string[]; rows: string[][] };
  /** A reading step: scored apart from the arithmetic in the journal. */
  skill?: 'literasi';
  hints: { konsep: string; langkah: string; pembahasan: string };
  /** Shown once solved, and kept on the pupil's worksheet. */
  explanation: string;
}

export interface ChallengeData {
  id: string;
  category: NumeracyCategory;
  stationTitle: string;
  chapterLabel: string;
  prompt: string;
  contextData: { label: string; value: string }[];
  inputType: 'currency' | 'percent' | 'number';
  inputLabel: string;
  inputPlaceholder: string;
  expectedAnswer: number;
  unitSuffix?: string;
  // Optional Choice/Comparison before or alongside typed answer
  compareOptions?: PromoCompareOption[];
  expectedChoiceId?: string;
  comparePrompt?: string;
  // Bab 4: Ledger + Bar Chart
  ledgerRows?: LedgerRow[];
  ledgerQuestionPrompt?: string;
  // Bab 6: Proportional SHU Table
  shuTable?: {
    totalShu: number;
    modalSharePct: number;
    usahaSharePct: number;
    totalModal: number;
    totalUsaha: number;
    targetMember: string;
    members: ShuMemberRow[];
  };
  // Soal bertingkat: bila ada, StepChallengePanel yang menampilkannya
  steps?: ChallengeStep[];
  chart?: { title: string; unit: string; bars: { label: string; value: number }[] };
  table?: { head: string[]; rows: string[][] };
  /** Teks untuk dibaca sebelum menjawab. */
  passage?: { title: string; byline: string; paragraphs: string[] };
  /** Units sold from each shelf, when the buyer's list is known. */
  goods?: ShelfStock;
  /** The buyer could not pay it all: decide on the rest afterwards. */
  credit?: { who: string; short: number; paid: number };
  /** Kebiasaan yang tercatat bila tugas ini selesai, dan lama tugasnya. */
  habit?: HabitId;
  minutes?: number;
  // 3-tier progressive hints from Bu Rahma
  hints: {
    konsep: string;
    langkah: string;
    pembahasan: string;
  };
  explanationCorrect: string;
  cashDeltaCorrect: number;
  cashDeltaWrong: number;
  satisfactionDeltaCorrect: number;
  satisfactionDeltaWrong: number;
  triggersDeliveryBox?: boolean;
  stationKind: 'grosir' | 'papan_harga' | 'kasir' | 'audit' | 'shu' | 'event' | 'kebiasaan';
}

export interface CategoryStats {
  attempts: number;
  correct: number;
  points: number;
}

export type CategoryStatsMap = Record<NumeracyCategory, CategoryStats>;

export type PlayerGender = 'male' | 'female';

export type DisplayPreference = 'auto' | 'mobile' | 'tablet' | 'ifp';

export type ResolvedDevice = 'mobile' | 'tablet' | 'desktop' | 'ifp';

export interface PlayerProfile {
  name: string;
  uniform: UniformId;
  gradeLevel: GradeLevel;
  gender: PlayerGender;
}

/** Levels 0..3 per track. See src/utils/upgrades.ts for what each one buys. */
export interface KoperasiUpgrades {
  rak: number;
  kulkas: number;
  etalase: number;
  gudang: number;
}

export interface GameSaveState {
  profile: PlayerProfile;
  currentMap: MapId;
  playerX: number;
  playerY: number;
  chapter: ChapterNumber;
  stepIndex: number;
  storyCompleted: boolean;
  cash: number;
  satisfaction: number; // 0..5.0 (bintang kepuasan)
  numeracyPoints: number;
  categoryStats: CategoryStatsMap;
  day: number;
  timeMinutes: number;
  stock: ShelfStock;
  upgrades: KoperasiUpgrades;
  pricesSet: boolean;
  challengesSolved: number;
  soundEnabled: boolean;
  bgmVolume: number;
  queueTimerEnabled: boolean;
  pendingDeliveryBoxes: boolean;
}

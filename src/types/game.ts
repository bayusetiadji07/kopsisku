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

export type TimePhase = 'PAGI' | 'ISTIRAHAT' | 'SIANG' | 'PULANG';

export type CharacterId =
  | 'player'
  | 'bu_rahma'
  | 'pak_darto'
  | 'dimas'
  | 'sari'
  | 'siswa';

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

export type EndingTier = 'baik' | 'cukup' | 'pas_pasan';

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
  stationKind: 'grosir' | 'papan_harga' | 'kasir' | 'audit' | 'shu' | 'event';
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

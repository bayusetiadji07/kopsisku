import {
  BookOpen,
  HeartPulse,
  Gamepad2,
  Maximize2,
  Menu,
  Minimize2,
  Package,
  Store,
  Star,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ChapterNumber,
  QuestStep,
  ResolvedDevice,
  ShelfStock,
  TimePhase,
} from '../types/game';
import { formatRupiah } from '../utils/storage';
import {
  SHELF_LABELS,
  lowShelves,
  satisfactionMultiplier,
  stockPercent,
} from '../utils/shopStock';

interface GameHUDProps {
  day: number;
  timeMinutes: number;
  timePhase: TimePhase;
  cash: number;
  satisfaction: number;
  numeracyPoints: number;
  stock: ShelfStock;
  shelfCapacity: number;
  chapter: ChapterNumber;
  place: string;
  habitsDone: number;
  /** Where the arrow is leading, when it is not the story. */
  guideLabel: string | null;
  activeStep: QuestStep | null;
  storyCompleted: boolean;
  soundEnabled: boolean;
  showTouchControls: boolean;
  queueTimerEnabled: boolean;
  displayDevice: ResolvedDevice;
  isCompactHeight: boolean;
  isFullscreen: boolean;
  onOpenQuestLog: () => void;
  onOpenJournal: () => void;
  onOpenUpgradeShop: () => void;
  onOpenMenu: () => void;
  onToggleSound: () => void;
  onToggleTouchControls: () => void;
  onToggleQueueTimer: () => void;
  onToggleFullscreen: () => void;
}

function formatClock(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = Math.floor(totalMinutes % 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

const PHASE_LABELS: Record<TimePhase, string> = {
  SUBUH: 'Subuh',
  PAGI: 'Pagi',
  ISTIRAHAT: 'Istirahat · Ramai',
  SIANG: 'Siang',
  PULANG: 'Sore',
  MALAM: 'Malam',
};

export function GameHUD({
  day,
  timeMinutes,
  timePhase,
  cash,
  satisfaction,
  numeracyPoints,
  stock,
  shelfCapacity,
  chapter,
  place,
  habitsDone,
  guideLabel,
  activeStep,
  storyCompleted,
  soundEnabled,
  showTouchControls,
  queueTimerEnabled,
  displayDevice,
  isCompactHeight,
  isFullscreen,
  onOpenQuestLog,
  onOpenJournal,
  onOpenUpgradeShop,
  onOpenMenu,
  onToggleSound,
  onToggleTouchControls,
  onToggleQueueTimer,
  onToggleFullscreen,
}: GameHUDProps) {
  const isIfp = displayDevice === 'ifp';
  const isMobile = displayDevice === 'mobile';

  // The shelves can now run down, so the player has to be able to see them
  // coming: a resource that only bites after it is gone is a trap.
  const warnShelves = lowShelves(stock, shelfCapacity);
  const stockLow = warnShelves.length > 0;
  const stockEmpty = warnShelves.some((key) => stock[key] <= 0);
  const stockWarnLabel = warnShelves
    .map((key) => SHELF_LABELS[key])
    .join(', ');

  const btnSizeClass = isIfp
    ? 'min-h-[50px] min-w-[50px]'
    : 'min-h-[44px] min-w-[44px]';

  return (
    <header
      className={`pointer-events-none absolute top-0 left-0 right-0 z-20 safe-pt safe-px flex flex-col ${
        isCompactHeight ? 'gap-1' : 'gap-2'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        {/* Left: Cash, Satisfaction Star, Numeracy Points, Chapter, Clock */}
        <div
          className={`pointer-events-auto bg-[#FFFBF2]/95 border border-[#3E2723] rounded-xl shadow-sm flex flex-wrap items-center text-[#2C1E18] ${
            isIfp
              ? 'px-4 py-2.5 gap-x-3.5 gap-y-1 text-base'
              : isMobile
              ? 'px-2.5 py-1.5 gap-x-2 gap-y-0.5 text-xs'
              : 'px-3 py-2 gap-x-2.5 gap-y-1 text-xs sm:text-sm'
          }`}
        >
          <span className="font-mono-num font-bold text-[#0F766E] whitespace-nowrap">
            Kas {formatRupiah(cash)}
          </span>
          <span className="text-[#8C715D]" aria-hidden="true">
            ·
          </span>
          <span
            className="font-mono-num font-bold text-[#B45309] inline-flex items-center gap-1 whitespace-nowrap"
            title={`Bintang Kepuasan Siswa - pembeli yang puas belanja lebih banyak (pendapatan x${satisfactionMultiplier(satisfaction).toFixed(2)})`}
          >
            <Star
              className={`${
                isIfp ? 'w-4 h-4' : 'w-3.5 h-3.5'
              } fill-[#F59E0B] text-[#D97706]`}
            />
            <span>{satisfaction.toFixed(1)}</span>
          </span>
          <span className="text-[#8C715D]" aria-hidden="true">
            ·
          </span>
          <span className="font-mono-num font-bold text-[#1E3A8A] whitespace-nowrap">
            {numeracyPoints} Poin
          </span>
          <span className="text-[#8C715D]" aria-hidden="true">
            ·
          </span>
          <span
            className={`font-mono-num font-bold inline-flex items-center gap-1 whitespace-nowrap ${
              stockEmpty
                ? 'text-[#B91C1C]'
                : stockLow
                ? 'text-[#C2410C]'
                : 'text-[#4D7C0F]'
            }`}
            title={
              stockEmpty
                ? `Rak kosong: ${stockWarnLabel}. Pembeli pulang dengan tangan kosong -- belanja ke Pak Darto!`
                : stockLow
                ? `Stok menipis: ${stockWarnLabel}. Saatnya belanja ke Pak Darto.`
                : 'Stok rak koperasi'
            }
          >
            <Package
              className={`${isIfp ? 'w-4 h-4' : 'w-3.5 h-3.5'} shrink-0`}
            />
            <span>Stok {Math.round(stockPercent(stock, shelfCapacity))}%</span>
          </span>
          <span className="text-[#8C715D]" aria-hidden="true">
            ·
          </span>
          <span className="font-semibold text-[#2C1E18] whitespace-nowrap">
            {storyCompleted ? 'Tamat' : `Bab ${chapter}`}
          </span>
          {!isMobile && (
            <>
              <span
                className="hidden md:inline text-[#8C715D]"
                aria-hidden="true"
              >
                ·
              </span>
              <span className="hidden md:inline font-mono-num text-[#5D473A] whitespace-nowrap">
                {formatClock(timeMinutes)} · H{day} ({PHASE_LABELS[timePhase]}) ·{' '}
                {place}
              </span>
            </>
          )}
        </div>

        {/* Right: Quick Action Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenUpgradeShop}
            className={`${btnSizeClass} px-3 py-2 rounded-xl bg-[#FFFBF2]/95 hover:bg-[#CCFBF1] border border-[#3E2723] text-[#2C1E18] ${
              isIfp ? 'text-sm sm:text-base px-4' : 'text-xs sm:text-sm'
            } font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0`}
            title="Pengembangan Koperasi"
          >
            <Store className={`${isIfp ? 'w-5 h-5' : 'w-4 h-4'} text-[#0F766E]`} />
            {!isMobile && (
              <span className="hidden sm:inline">Kembangkan</span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenQuestLog}
            className={`${btnSizeClass} px-3 py-2 rounded-xl bg-[#FFFBF2]/95 hover:bg-[#FEF3C7] border border-[#3E2723] text-[#2C1E18] ${
              isIfp ? 'text-sm sm:text-base px-4' : 'text-xs sm:text-sm'
            } font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0`}
            title="Buku Misi & Rekap Numerasi"
          >
            <BookOpen className={`${isIfp ? 'w-5 h-5' : 'w-4 h-4'} text-[#D97706]`} />
            {!isMobile && (
              <span className="hidden sm:inline">Misi & Rekap</span>
            )}
          </button>

          {!isMobile && (
            <>
              <button
                type="button"
                onClick={onToggleQueueTimer}
                className={`${btnSizeClass} px-2.5 py-2 rounded-xl border border-[#3E2723] ${
                  isIfp ? 'text-sm px-3.5' : 'text-xs'
                } font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  queueTimerEnabled
                    ? 'bg-[#FFFBF2]/95 text-[#2C1E18] hover:bg-[#F5ECD8]'
                    : 'bg-[#ECFDF5] text-[#065F46]'
                }`}
                title="Matikan/Nyalakan Timer Pertumbuhan Antrean"
              >
                <Timer className={isIfp ? 'w-5 h-5' : 'w-4 h-4'} />
                <span className={isIfp ? 'inline' : 'hidden 2xl:inline'}>
                  {queueTimerEnabled ? 'Timer Antre: Aktif' : 'Timer Antre: Mati'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleTouchControls}
                className={`${btnSizeClass} p-2 rounded-xl border border-[#3E2723] flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
                  showTouchControls
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : 'bg-[#FFFBF2]/95 text-[#2C1E18] hover:bg-[#F5ECD8]'
                }`}
                title="Tampilkan / Sembunyikan Kontrol Sentuh"
                aria-label="Kontrol Sentuh"
              >
                <Gamepad2 className={isIfp ? 'w-5 h-5' : 'w-4 h-4'} />
              </button>

              <button
                type="button"
                onClick={onToggleFullscreen}
                className={`${btnSizeClass} p-2 rounded-xl bg-[#FFFBF2]/95 hover:bg-[#F5ECD8] border border-[#3E2723] text-[#2C1E18] flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer`}
                title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                aria-label="Layar Penuh"
              >
                {isFullscreen ? (
                  <Minimize2 className={isIfp ? 'w-5 h-5' : 'w-4 h-4'} />
                ) : (
                  <Maximize2 className={isIfp ? 'w-5 h-5' : 'w-4 h-4'} />
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            className={`${btnSizeClass} p-2 rounded-xl bg-[#FFFBF2]/95 hover:bg-[#F5ECD8] border border-[#3E2723] text-[#2C1E18] flex items-center justify-center shadow-sm transition-colors cursor-pointer`}
            title={soundEnabled ? 'Matikan Suara' : 'Nyalakan Suara'}
            aria-label="Suara"
          >
            {soundEnabled ? (
              <Volume2 className={isIfp ? 'w-5 h-5' : 'w-4 h-4'} />
            ) : (
              <VolumeX
                className={`${isIfp ? 'w-5 h-5' : 'w-4 h-4'} text-[#8C715D]`}
              />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenMenu}
            className={`${btnSizeClass} p-2 rounded-xl bg-[#FFFBF2]/95 hover:bg-[#F5ECD8] border border-[#3E2723] text-[#2C1E18] flex items-center justify-center shadow-sm transition-colors cursor-pointer`}
            title="Menu Permainan"
            aria-label="Menu"
          >
            <Menu className={isIfp ? 'w-5 h-5' : 'w-4 h-4'} />
          </button>
        </div>
      </div>

      {/* Active Quest Objective Strip, and the day's habits */}
      <div className="flex items-stretch gap-2 self-start max-w-full">
      <button
        type="button"
        onClick={onOpenQuestLog}
        className={`pointer-events-auto min-w-0 bg-[#2C1E18]/92 hover:bg-[#2C1E18] text-[#FFFBF2] border border-[#5D473A] rounded-xl text-left shadow-sm transition-colors cursor-pointer ${
          isIfp
            ? 'max-w-xl px-4 py-2.5'
            : isCompactHeight
            ? 'max-w-sm px-3 py-1.5'
            : 'max-w-md px-3.5 py-2'
        }`}
      >
        <p
          className={`font-medium text-amber-300 leading-tight ${
            isIfp ? 'text-xs sm:text-sm' : 'text-[11px]'
          }`}
        >
          {storyCompleted
            ? 'Semua Bab Selesai · Mode Bebas'
            : activeStep?.chapterTitle ?? 'Misi Aktif'}
          <span className={isMobile ? 'inline' : 'md:hidden'}>
            {' '}
            · {formatClock(timeMinutes)} ({PHASE_LABELS[timePhase]}) · {place}
          </span>
        </p>
        {!isCompactHeight && (
          <p
            className={`font-semibold text-[#FFFBF2] leading-snug mt-0.5 ${
              isIfp ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
            }`}
          >
            {storyCompleted
              ? 'Koperasi Juara telah terselamatkan! Terus berlatih atau unduh rekap CSV.'
              : activeStep?.objective}
          </p>
        )}
        {guideLabel && (
          <p className={`font-semibold text-[#A7F3D0] leading-snug mt-0.5 ${isIfp ? 'text-sm' : 'text-xs'}`}>
            Panah menuju: {guideLabel}
          </p>
        )}
      </button>
      <button
        type="button"
        onClick={onOpenJournal}
        title="Jurnal 7 Kebiasaan"
        aria-label={`Jurnal 7 Kebiasaan, ${habitsDone} dari 7 selesai`}
        className={`pointer-events-auto shrink-0 ${btnSizeClass} px-3 rounded-xl bg-[#FFFBF2]/95 hover:bg-[#D1FAE5] border border-[#3E2723] text-[#2C1E18] font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer ${isIfp ? 'text-base' : 'text-xs sm:text-sm'}`}
      >
        <HeartPulse className={`${isIfp ? 'w-5 h-5' : 'w-4 h-4'} text-[#0F766E]`} />
        {!isMobile && <span>Kebiasaan</span>}
        <span className="font-mono-num">{habitsDone}/7</span>
      </button>
      </div>
    </header>
  );
}

import { ReactNode } from 'react';
import { BookOpen, Cloud, CloudDrizzle, CloudRain, HeartPulse, LucideIcon, Menu, Moon, Package, Star, Store, Sun, ThermometerSun, Wallet } from 'lucide-react';
import {
  ChapterNumber,
  PlayerProfile,
  QuestStep,
  ResolvedDevice,
  ShelfStock,
  TimePhase,
} from '../types/game';
import { Diri, NEEDS } from '../utils/needs';
import { Spot } from '../utils/panduan';
import { formatRupiah } from '../utils/storage';
import {
  SHELF_LABELS,
  lowShelves,
  satisfactionMultiplier,
  stockPercent,
} from '../utils/shopStock';
import { WEATHER_LABEL, Weather } from '../utils/weather';
import { MiniMap, SimRef } from './MiniMap';
import { PanduanCard } from './PanduanCard';
import { StudentFacePortrait } from './TitleArtwork';
import { LOW, NEED_ICON, needColor } from './needIcons';

interface GameHUDProps {
  profile: PlayerProfile;
  diri: Diri;
  simRef: SimRef;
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
  weather: Weather;
  /** How far the co-op has come, and what the next stage still asks. */
  stageName: string;
  nextGoal: string;
  habitsDone: number;
  /** Where the arrow is leading, when it is not the story. */
  guideLabel: string | null;
  /** The favour in hand, and how many are waiting to be asked for. */
  bonusTask: string | null;
  bonusOpen: number;
  activeStep: QuestStep | null;
  /** The first day's lesson, in place of the quest. */
  panduan: { no: number; total: number; title: string; how: string; spot?: Spot } | null;
  onHidePanduan: () => void;
  storyCompleted: boolean;
  displayDevice: ResolvedDevice;
  isCompactHeight: boolean;
  onOpenDiri: () => void;
  onOpenMap: () => void;
  onOpenQuestLog: () => void;
  onOpenJournal: () => void;
  onOpenUpgradeShop: () => void;
  onOpenMenu: () => void;
}

function formatClock(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = Math.floor(totalMinutes % 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

const PHASE_LABELS: Record<TimePhase, string> = {
  SUBUH: 'Subuh',
  PAGI: 'Pagi',
  ISTIRAHAT: 'Istirahat',
  SIANG: 'Siang',
  PULANG: 'Sore',
  MALAM: 'Malam',
};

const SKY: Record<Weather, LucideIcon> = { cerah: Sun, panas: ThermometerSun, berawan: Cloud, gerimis: CloudDrizzle, hujan: CloudRain };

/** A ring that empties round its icon: five of them fit where one bar would. */
function NeedRing({ id, label, value, size }: { id: (typeof NEEDS)[number]['id']; label: string; value: number; size: number }) {
  const Icon = NEED_ICON[id];
  const color = needColor(id, value);
  const v = Math.round(value);
  const r = size / 2 - 2.5;
  const around = 2 * Math.PI * r;
  return (
    <span className={`relative inline-flex items-center justify-center ${v < LOW ? 'motion-safe:animate-pulse' : ''}`} style={{ width: size, height: size }} title={`${label} ${v}`}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EADBC0" strokeWidth="4" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(around * v) / 100} ${around}`} />
      </svg>
      <Icon style={{ color, width: size * 0.44, height: size * 0.44 }} aria-hidden="true" />
      <span className="sr-only">{label} {v} persen</span>
    </span>
  );
}

/** Drawn round whatever the guide is talking about. */
const LIT = 'ring-4 ring-[#F59E0B]';

function HudButton({ icon: Icon, label, badge, tint, wide, big, onClick, aria, lit }: {
  icon: LucideIcon;
  label: string;
  badge?: string;
  tint: string;
  wide: boolean;
  big: boolean;
  onClick: () => void;
  aria?: string;
  lit?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={aria ?? label}
      className={`relative rounded-xl bg-[#FFFBF2]/95 hover:bg-[#FEF3C7] border border-[#3E2723] text-[#2C1E18] font-bold flex items-center shadow-sm transition-colors cursor-pointer ${
        big ? 'min-h-[52px] text-base' : 'min-h-[44px] text-sm'
      } ${wide ? 'w-full px-3 gap-2.5' : 'min-w-[44px] justify-center'} ${lit ? LIT : ''}`}
    >
      <Icon className={`${big ? 'w-6 h-6' : 'w-5 h-5'} shrink-0`} style={{ color: tint }} />
      {wide && <span className="flex-1 text-left">{label}</span>}
      {badge && (
        <span className={wide ? 'font-mono-num text-xs text-[#5D473A]' : 'absolute -top-1.5 -right-1.5 px-1 rounded-full bg-[#0F766E] text-white font-mono-num text-[11px] leading-[18px]'}>
          {badge}
        </span>
      )}
    </button>
  );
}

const Fact = ({ children, color, title }: { children: ReactNode; color: string; title?: string }) => (
  <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono-num font-bold" style={{ color }} title={title}>
    {children}
  </span>
);

export function GameHUD({
  profile,
  diri,
  simRef,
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
  weather,
  stageName,
  nextGoal,
  habitsDone,
  guideLabel,
  bonusTask,
  bonusOpen,
  activeStep,
  panduan,
  onHidePanduan,
  storyCompleted,
  displayDevice,
  isCompactHeight,
  onOpenDiri,
  onOpenMap,
  onOpenQuestLog,
  onOpenJournal,
  onOpenUpgradeShop,
  onOpenMenu,
}: GameHUDProps) {
  const isIfp = displayDevice === 'ifp';
  const small = displayDevice === 'mobile' || isCompactHeight;
  const wide = !small;
  const Sky = weather === 'cerah' && (timePhase === 'MALAM' || timePhase === 'SUBUH') ? Moon : SKY[weather];
  const mapWidth = small ? (isCompactHeight ? 88 : 96) : isIfp ? 208 : 168;

  // The shelves can now run down, so the player has to be able to see them
  // coming: a resource that only bites after it is gone is a trap.
  const warnShelves = lowShelves(stock, shelfCapacity);
  const stockEmpty = warnShelves.some((key) => stock[key] <= 0);
  const stockNames = warnShelves.map((key) => SHELF_LABELS[key]).join(', ');
  const stockColor = stockEmpty ? '#B91C1C' : warnShelves.length ? '#C2410C' : '#4D7C0F';
  const stockTitle = stockEmpty
    ? `Rak kosong: ${stockNames}. Pembeli pulang dengan tangan kosong. Belanja ke Pak Darto!`
    : warnShelves.length
      ? `Stok menipis: ${stockNames}. Saatnya belanja ke Pak Darto.`
      : 'Stok rak koperasi';

  const buttons = (
    <>
      <HudButton icon={BookOpen} label="Misi" badge={bonusOpen ? (wide ? `${bonusOpen} bonus` : `${bonusOpen}`) : undefined} tint="#B45309" wide={wide} big={isIfp} onClick={onOpenQuestLog} aria={`Buku misi dan rekap${bonusOpen ? `, ${bonusOpen} misi bonus tersedia` : ''}`} lit={panduan?.spot === 'misi'} />
      <HudButton icon={HeartPulse} label="Kebiasaan" badge={`${habitsDone}/7`} tint="#0F766E" wide={wide} big={isIfp} onClick={onOpenJournal} aria={`Jurnal 7 Kebiasaan, ${habitsDone} dari 7 selesai`} />
      <HudButton icon={Store} label="Kembangkan" tint="#1D4ED8" wide={wide} big={isIfp} onClick={onOpenUpgradeShop} aria="Kembangkan koperasi" />
      <HudButton icon={Menu} label="Menu" tint="#5D473A" wide={wide} big={isIfp} onClick={onOpenMenu} />
    </>
  );

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 safe-pt safe-px flex items-start justify-between gap-2">
      <div className={`min-w-0 flex flex-col items-start ${small ? 'gap-1.5' : 'gap-2'}`}>
        {/* Diri sendiri: kondisi dan dompet */}
        <button
          type="button"
          onClick={onOpenDiri}
          title="Kondisi dan uang saku"
          aria-label={`Kondisi dan uang saku. Dompet ${formatRupiah(diri.dompet)}`}
          className={`pointer-events-auto flex items-center rounded-2xl bg-[#FFFBF2]/95 hover:bg-[#FFFBF2] border border-[#3E2723] shadow-md text-left text-[#2C1E18] cursor-pointer ${small ? 'gap-2 p-1.5 pr-2.5' : 'gap-3 p-2 pr-4'} ${panduan?.spot === 'diri' ? LIT : ''}`}
        >
          <StudentFacePortrait uniform={profile.uniform} gender={profile.gender} size={small ? 46 : isIfp ? 76 : 62} />
          <span className="min-w-0">
            <span className={`flex items-center justify-between gap-3 ${isIfp ? 'text-lg' : small ? 'text-xs' : 'text-sm'}`}>
              <span className="font-bold truncate max-w-[9ch] sm:max-w-[14ch]">{profile.name}</span>
              <span className="relative inline-flex items-center gap-1 font-mono-num font-bold text-[#92400E] whitespace-nowrap">
                <Wallet className="w-4 h-4" aria-hidden="true" />
                {formatRupiah(diri.dompet)}
              </span>
            </span>
            <span className={`mt-1 flex ${small ? 'gap-1' : 'gap-1.5'}`}>
              {NEEDS.map((n) => (
                <NeedRing key={n.id} id={n.id} label={n.label} value={diri.needs[n.id]} size={small ? 27 : isIfp ? 44 : 34} />
              ))}
            </span>
            {!diri.plan && diri.dompet > 0 && !isCompactHeight && (
              <span className={`mt-1 block font-semibold text-[#B45309] ${isIfp ? 'text-sm' : 'text-xs'}`}>Uang saku belum dibagi</span>
            )}
          </span>
        </button>

        {/* Koperasi: di tengah atas saat lapang, di bawah kartu saat sempit */}
        <div
          className={`pointer-events-auto rounded-xl bg-[#FFFBF2]/95 border border-[#3E2723] shadow-sm flex items-center ${
            isIfp ? 'px-4 py-2 gap-4 text-base' : small ? 'px-2.5 py-1 gap-2.5 text-xs' : 'px-3 py-1.5 gap-3.5 text-sm'
          } ${small ? '' : 'xl:absolute xl:left-1/2 xl:-translate-x-1/2'} ${panduan?.spot === 'koperasi' ? LIT : ''}`}
        >
          <Fact color="#0F766E" title="Kas koperasi">Kas {formatRupiah(cash)}</Fact>
          <Fact color="#B45309" title={`Kepuasan pembeli. Pendapatan dikali ${satisfactionMultiplier(satisfaction).toFixed(2)}`}>
            <Star className="w-4 h-4 fill-[#F59E0B] text-[#D97706]" aria-hidden="true" />
            {satisfaction.toFixed(1)}
          </Fact>
          <Fact color={stockColor} title={stockTitle}>
            <Package className="w-4 h-4" aria-hidden="true" />
            {!small && 'Stok '}{Math.round(stockPercent(stock, shelfCapacity))}%
          </Fact>
          {!small && <Fact color="#1E3A8A">{numeracyPoints} Poin</Fact>}
        </div>

        {/* Tujuan sekarang */}
        {panduan ? (
          <PanduanCard key={panduan.no} {...panduan} small={small} isIfp={isIfp} onHide={onHidePanduan} />
        ) : <button
          type="button"
          onClick={onOpenQuestLog}
          className={`pointer-events-auto min-w-0 rounded-xl bg-[#2C1E18]/90 hover:bg-[#2C1E18] text-[#FFFBF2] text-left shadow-sm transition-colors cursor-pointer ${
            isIfp ? 'max-w-md px-4 py-2.5' : small ? 'max-w-[15.5rem] px-3 py-1.5' : 'max-w-xs px-3.5 py-2'
          }`}
        >
          <span className={`block font-semibold text-amber-300 leading-tight ${isIfp ? 'text-sm' : 'text-xs'}`}>
            {storyCompleted ? 'Tamat' : `Bab ${chapter}`} · Tahap {stageName}
          </span>
          {guideLabel ? (
            <span className={`block font-semibold leading-snug text-[#A7F3D0] ${isIfp ? 'text-base' : small ? 'text-xs' : 'text-sm'}`}>Menuju {guideLabel}</span>
          ) : (
            <span className={`font-semibold leading-snug ${isIfp ? 'block text-base' : small ? `text-xs ${isCompactHeight ? 'line-clamp-1' : 'line-clamp-2'}` : 'block text-sm'}`}>
              {storyCompleted ? nextGoal : activeStep?.objective}
            </span>
          )}
          {bonusTask && !guideLabel && (
            <span className={`block font-semibold leading-snug text-[#FDE68A] line-clamp-1 ${isIfp ? 'text-sm' : 'text-xs'}`}>Bonus: {bonusTask}</span>
          )}
        </button>}
      </div>

      {/* Kanan: peta, jam, dan tombol */}
      <div className={`pointer-events-auto shrink-0 flex ${isCompactHeight ? 'flex-row-reverse items-start gap-2' : 'flex-col items-end gap-2'}`}>
        <div style={{ width: mapWidth }}>
          <MiniMap simRef={simRef} size={mapWidth} onOpen={onOpenMap} />
          <p className={`mt-1 rounded-lg bg-[#2C1E18]/90 text-[#FFFBF2] text-center font-semibold leading-tight ${isIfp ? 'py-1.5 text-base' : small ? 'py-1 text-[11px]' : 'py-1.5 text-sm'}`}>
            <span className="font-mono-num text-amber-300">{formatClock(timeMinutes)}</span> {PHASE_LABELS[timePhase]}
            <span className={small ? 'block' : ''}>{small ? '' : ' · '}Hari {day}</span>
            <span className={`flex items-center justify-center gap-1 font-medium ${small ? 'text-[11px]' : isIfp ? 'text-sm' : 'text-xs'}`}>
              <Sky className={isIfp ? 'w-5 h-5' : 'w-4 h-4'} aria-hidden="true" />
              {WEATHER_LABEL[weather]}
            </span>
            {!small && <span className="block text-xs font-medium">{place}</span>}
          </p>
        </div>
        <div className={isCompactHeight ? 'flex gap-1.5' : 'flex flex-col gap-1.5'} style={wide ? { width: mapWidth } : undefined}>
          {buttons}
        </div>
      </div>
    </header>
  );
}

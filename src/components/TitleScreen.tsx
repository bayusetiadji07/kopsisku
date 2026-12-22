import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  Check,
  ClipboardList,
  CloudCheck,
  Gamepad2,
  Hand,
  Keyboard,
  Loader2,
  LogOut,
  LucideIcon,
  Maximize,
  Minimize,
  Monitor,
  MousePointerClick,
  Move,
  Pencil,
  Play,
  Presentation,
  Rotate3d,
  RotateCw,
  Shirt,
  Smartphone,
  Tablet,
  Trophy,
  UserRound,
  X,
} from 'lucide-react';
import {
  CHAPTER_TITLES,
  GRADE_LEVEL_OPTIONS,
  UNIFORM_OPTIONS,
} from '../data/storyData';
import {
  DisplayPreference,
  GameSaveState,
  GradeLevel,
  PlayerGender,
  ResolvedDevice,
  UniformId,
} from '../types/game';
import { DISPLAY_MODE_OPTIONS, playLandscape } from '../utils/displayMode';
import { formatRupiah } from '../utils/storage';
import { LeaderboardPanel } from './LeaderboardPanel';
import { Modal } from './Modal';
import {
  KoperasiJuaraLogo,
  KoperasiStallSvg,
  SchoolBackdropSvg,
  StudentFacePortrait,
  StudentMascotsIllustration,
  UniformIcon,
} from './TitleArtwork';
import '../title.css';

/** Whether a media query holds, kept up to date as the window turns or grows. */
function useMedia(query: string) {
  return useSyncExternalStore(
    (changed) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', changed);
      return () => mq.removeEventListener('change', changed);
    },
    () => window.matchMedia(query).matches
  );
}

/** Room enough for the leaderboard beside or below the form. */
const ROOMY = '(min-width: 1180px) and (min-height: 640px) and (orientation: landscape), (min-width: 700px) and (min-height: 1000px)';

const UNIFORM_SHORT: Record<UniformId, string> = {
  'smp-biru': 'Putih Biru',
  'batik-hijau': 'Batik',
  pramuka: 'Pramuka',
  'osis-merah': 'Rompi',
};

const TOUCH_KEYS: [LucideIcon, string, string][] = [
  [Move, 'Berjalan', 'Geser bantalan bulat di kiri bawah. Dorong penuh untuk berlari.'],
  [MousePointerClick, 'Jalan ke suatu tempat', 'Ketuk tempatnya di layar.'],
  [Hand, 'Bicara dan bekerja', 'Dekati orang atau meja, lalu tekan tombol di kanan bawah.'],
  [Rotate3d, 'Putar kamera', 'Geser layar dengan satu jari.'],
];
const BOARD_KEYS: [LucideIcon, string, string][] = [
  [Move, 'Berjalan', 'Tombol WASD atau panah. Tahan Shift untuk berlari.'],
  [MousePointerClick, 'Jalan ke suatu tempat', 'Klik tempatnya di layar.'],
  [Keyboard, 'Bicara dan bekerja', 'Dekati orang atau meja, lalu tekan E atau Spasi.'],
  [Rotate3d, 'Putar kamera', 'Tahan klik lalu geser.'],
  [Gamepad2, 'Jalan pintas', 'M untuk peta, T untuk kondisi dan uang saku.'],
];

interface TitleScreenProps {
  existingSave: GameSaveState | null;
  authUser: User | null;
  authReady: boolean;
  authLoading: boolean;
  cloudLoading: boolean;
  authError: string | null;
  joinedBoard: boolean;
  boardVersion: number;
  onJoinBoard: (joined: boolean) => void;
  displayPreference: DisplayPreference;
  displayDevice: ResolvedDevice;
  hasTouch: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onChangeDisplayPreference: (pref: DisplayPreference) => void;
  onStartNew: (
    name: string,
    uniform: UniformId,
    gradeLevel: GradeLevel,
    gender: PlayerGender
  ) => void;
  onContinue: () => void;
}

function GoogleGIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function DisplayModeIcon({ id }: { id: DisplayPreference }) {
  switch (id) {
    case 'mobile':
      return <Smartphone className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />;
    case 'tablet':
      return <Tablet className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />;
    case 'ifp':
      return <Presentation className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />;
    case 'auto':
    default:
      return <Monitor className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />;
  }
}

function SectionRibbon({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <span className="title-ribbon">
      <Icon className="w-4 h-4 shrink-0 text-[#78350F]" aria-hidden="true" />
      {label}
    </span>
  );
}

function ToolButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-glossy-navy min-h-[2.75rem] min-w-0 rounded-2xl px-1 py-1 flex flex-col items-center justify-center gap-0.5 text-white text-xs font-bold leading-tight cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
    >
      <Icon className="w-[1.125rem] h-[1.125rem] shrink-0 text-amber-300" aria-hidden="true" />
      <span className="text-center">{label}</span>
    </button>
  );
}

function SelectedCheckBadge() {
  return (
    <span
      className="title-tick absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#16A34A] border-2 border-white text-white shadow-md flex items-center justify-center z-10"
      aria-hidden="true"
    >
      <Check className="w-3 h-3 stroke-[3]" />
    </span>
  );
}

export function TitleScreen({
  existingSave,
  authUser,
  authReady,
  authLoading,
  cloudLoading,
  authError,
  joinedBoard,
  boardVersion,
  onJoinBoard,
  displayPreference,
  displayDevice,
  hasTouch,
  isFullscreen,
  onToggleFullscreen,
  onGoogleSignIn,
  onGoogleSignOut,
  onChangeDisplayPreference,
  onStartNew,
  onContinue,
}: TitleScreenProps) {
  const [gender, setGender] = useState<PlayerGender>(
    existingSave?.profile.gender ?? 'female'
  );
  const [name, setName] = useState(existingSave?.profile.name ?? 'Alya');
  const [nameTouched, setNameTouched] = useState(Boolean(existingSave));
  const [uniform, setUniform] = useState<UniformId>(
    existingSave?.profile.uniform ?? 'smp-biru'
  );
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(
    existingSave?.profile.gradeLevel ?? 7
  );
  const [showNewForm, setShowNewForm] = useState(!existingSave);
  const [panel, setPanel] = useState<'papan' | 'tampilan' | 'kontrol' | null>(null);
  const [turnHint, setTurnHint] = useState(false);
  const prevAuthUidRef = useRef<string | null>(authUser?.uid ?? null);
  const prevHasSaveRef = useRef<boolean>(Boolean(existingSave));

  // Sync continue vs new form when user signs in/out or cloud save finishes loading
  useEffect(() => {
    const uid = authUser?.uid ?? null;
    const authChanged = uid !== prevAuthUidRef.current;
    const saveAppeared = !prevHasSaveRef.current && Boolean(existingSave);

    if (authChanged) {
      prevAuthUidRef.current = uid;
      setShowNewForm(!existingSave);
      if (authUser?.displayName && !nameTouched && !existingSave) {
        setName(authUser.displayName.split(' ')[0].slice(0, 18));
      }
    } else if (saveAppeared) {
      setShowNewForm(false);
    }

    if (!existingSave && authUser?.displayName && !nameTouched) {
      setName(authUser.displayName.split(' ')[0].slice(0, 18));
    }

    prevHasSaveRef.current = Boolean(existingSave);
  }, [authUser, existingSave, nameTouched]);

  const handleSelectGender = (nextGender: PlayerGender) => {
    setGender(nextGender);
    if (!nameTouched || name.trim() === 'Alya' || name.trim() === 'Bima') {
      setName(nextGender === 'male' ? 'Bima' : 'Alya');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackName = gender === 'male' ? 'Bima' : 'Alya';
    onStartNew(name.trim() || fallbackName, uniform, gradeLevel, gender);
  };

  const roomy = useMedia(ROOMY);
  const upright = useMedia('(orientation: portrait)');
  const phoneUpright = hasTouch && upright && !roomy;
  const making = !existingSave || showNewForm;
  useEffect(() => {
    if (!upright) setTurnHint(false);
  }, [upright]);

  const board = (untitled: boolean) => (
    <LeaderboardPanel
      save={existingSave}
      uid={authUser && authUser.emailVerified !== false ? authUser.uid : null}
      joined={joinedBoard}
      version={boardVersion}
      onJoin={onJoinBoard}
      untitled={untitled}
    />
  );

  const choiceCard = (active: boolean, gold = false) =>
    `relative min-h-[2.75rem] rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
      active
        ? gold
          ? 'border-2 border-[#CA8A04] bg-gradient-to-b from-[#FEF08A] to-[#FFFBEB]'
          : 'border-2 border-[#16A34A] bg-gradient-to-b from-[#DCFCE7] to-[#FFFFFF]'
        : 'border-2 border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9]'
    }`;

  const mainButton =
    'flex-1 min-h-[2.875rem] px-3 sm:px-4 py-1.5 rounded-full btn-glossy-orange text-white font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 sm:gap-2.5 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600';
  const sideButton =
    'min-h-[2.875rem] px-3 sm:px-4 py-1.5 rounded-full bg-gradient-to-b from-[#EFF6FF] to-[#BFDBFE] hover:from-[#DBEAFE] hover:to-[#93C5FD] border-2 border-[#475569] shadow-[0_3px_0_#475569] text-[#1E293B] font-bold text-sm leading-tight flex items-center justify-center gap-1.5 transition-transform active:translate-y-0.5 cursor-pointer';
  const playIcon = (
    <span className="max-[389px]:hidden w-7 h-7 rounded-full bg-white text-[#EA580C] flex items-center justify-center shrink-0">
      <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
    </span>
  );

  const account = (
    <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5">
      <div className="flex items-center justify-between gap-2.5">
        {authUser ? (
          <>
            <div className="flex items-center gap-2.5 min-w-0">
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName ?? 'Foto profil Google'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full border border-[#CBD5E1] object-cover shrink-0 bg-white"
                />
              ) : (
                <span className="w-8 h-8 rounded-full bg-[#1D4ED8] text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {(authUser.displayName?.[0] || authUser.email?.[0] || 'G').toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[0.8125rem] font-extrabold text-[#1E293B] flex items-center gap-1.5">
                  <span className="truncate">{authUser.displayName || authUser.email}</span>
                  {cloudLoading ? (
                    <Loader2 className="w-3.5 h-3.5 text-[#2563EB] animate-spin shrink-0" />
                  ) : (
                    <CloudCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  )}
                </p>
                <p className="text-xs text-[#5D473A] truncate">
                  {cloudLoading ? 'Memeriksa simpanan…' : 'Tersimpan di akun Google'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoogleSignOut}
              disabled={authLoading}
              className="min-h-[2.5rem] px-3 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#FEE2E2] hover:border-[#FCA5A5] text-[#334155] hover:text-[#991B1B] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Keluar
            </button>
          </>
        ) : (
          <>
            <p className="min-w-0 text-xs leading-tight text-[#5D473A]">
              Simpan progresmu agar bisa dilanjutkan di perangkat lain.
            </p>
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={!authReady || authLoading}
              className="min-h-[2.5rem] px-3 rounded-xl bg-white hover:bg-[#EFF6FF] border border-[#94A3B8] text-[#1E293B] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-60"
            >
              {authLoading ? <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" /> : <GoogleGIcon />}
              {authLoading ? 'Menghubungkan…' : <span>Masuk <span className="max-sm:hidden">dengan </span>Google</span>}
            </button>
          </>
        )}
      </div>
      {authError && <p className="mt-1.5 text-xs font-semibold text-[#B91C1C]">{authError}</p>}
    </div>
  );

  const scrollPart = 'min-h-0 overflow-y-auto scroll-touch px-3 sm:px-4 pt-2 pb-2 space-y-2.5';
  const footPart = 'shrink-0 flex gap-2.5 px-3 sm:px-4 pt-1.5 pb-3';

  return (
    <div className="title-root relative w-full h-dvh overflow-hidden bg-[#60B4F7] text-[#2C1E18] safe-pt safe-pb safe-px">
      {/* The drawn SVG paints instantly and stays as the fallback; the painted
          plate layers over it once decoded. */}
      <SchoolBackdropSvg />
      <img
        src="/assets/title/schoolyard-bg.webp"
        alt=""
        aria-hidden="true"
        decoding="async"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover"
      />
      <KoperasiStallSvg />

      <div className="title-stage">
        <div className="title-brand">
          <div className="title-brand-in">
            <KoperasiJuaraLogo />
            <StudentMascotsIllustration selectedUniform={uniform} selectedGender={gender} />
          </div>
        </div>

        <div className="title-card clipboard-board rounded-[1.5rem] p-2 sm:p-2.5">
          <div className="min-h-0 flex flex-col bg-[#FFFDF7] rounded-[1.125rem] border-2 border-[#7C4722]/35 overflow-hidden">
            <h2 className="shrink-0 flex items-center justify-center gap-2.5 px-4 py-1.5 bg-gradient-to-b from-[#2563EB] to-[#1E3A8A] font-display font-extrabold text-white text-xl tracking-tight">
              <ClipboardList className="w-5 h-5 text-[#BFDBFE]" aria-hidden="true" />
              {making ? 'Daftar Pengurus Baru' : 'Lanjutkan Perjalanan'}
            </h2>

            {existingSave && !making ? (
              <>
                <div className={scrollPart}>
                  <div className="flex items-center gap-3.5 p-3 rounded-2xl border-2 border-[#16A34A] bg-gradient-to-b from-[#DCFCE7] to-[#FFFFFF]">
                    <StudentFacePortrait
                      uniform={existingSave.profile.uniform}
                      gender={existingSave.profile.gender}
                      size="4rem"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-xl font-extrabold leading-tight truncate">
                        {existingSave.profile.name} · Kelas {existingSave.profile.gradeLevel}
                      </p>
                      <p className="text-sm font-medium text-[#5D473A] leading-snug">
                        {existingSave.storyCompleted ? 'Cerita tamat' : CHAPTER_TITLES[existingSave.chapter]} · Hari ke-{existingSave.day}
                      </p>
                      <p className="text-sm font-mono-num font-bold text-[#0F766E] leading-snug">
                        Kas {formatRupiah(existingSave.cash)} · ★ {existingSave.satisfaction.toFixed(1)} · {existingSave.numeracyPoints} poin
                      </p>
                    </div>
                  </div>
                  {account}
                </div>
                <div className={footPart}>
                  <button type="button" onClick={onContinue} className={mainButton}>
                    {playIcon}
                    Lanjutkan Bermain
                  </button>
                  <button type="button" onClick={() => setShowNewForm(true)} className={sideButton}>
                    Pengurus Baru
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSubmit} className="min-h-0 flex flex-col">
                <div className={scrollPart}>
                  <div className="title-form">
                    <fieldset className="min-w-0">
                      <legend><SectionRibbon icon={UserRound} label="Pilih Karakter" /></legend>
                      <div className="grid grid-cols-2 gap-2">
                        {([['female', 'Perempuan'], ['male', 'Laki-laki']] as const).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={gender === id}
                            onClick={() => handleSelectGender(id)}
                            className={`${choiceCard(gender === id)} title-who flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2 py-1 text-left text-[0.8125rem] sm:text-sm font-extrabold text-[#1E293B] whitespace-nowrap`}
                          >
                            {gender === id && <SelectedCheckBadge />}
                            <StudentFacePortrait uniform={uniform} gender={id} size="2.25rem" />
                            <span className="title-who-name">{label}</span>
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    <div className="min-w-0">
                      <label htmlFor="player-name" className="block cursor-pointer">
                        <SectionRibbon icon={Pencil} label="Nama Pengurus" />
                      </label>
                      <input
                        id="player-name"
                        type="text"
                        maxLength={18}
                        value={name}
                        autoComplete="off"
                        onChange={(e) => {
                          setNameTouched(true);
                          setName(e.target.value);
                        }}
                        placeholder={gender === 'male' ? 'Contoh: Bima' : 'Contoh: Alya'}
                        className="w-full min-h-[2.75rem] px-4 rounded-xl bg-white border-2 border-[#CBD5E1] text-[#1E293B] text-base font-bold focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#93C5FD]"
                      />
                    </div>

                    <fieldset className="min-w-0">
                      <legend><SectionRibbon icon={BarChart3} label="Tingkat Numerasi" /></legend>
                      <div className="grid grid-cols-3 gap-2">
                        {GRADE_LEVEL_OPTIONS.map((g) => (
                          <button
                            key={g.grade}
                            type="button"
                            aria-pressed={gradeLevel === g.grade}
                            onClick={() => setGradeLevel(g.grade)}
                            className={`${choiceCard(gradeLevel === g.grade, true)} px-1 py-1 text-center leading-tight`}
                          >
                            {gradeLevel === g.grade && <SelectedCheckBadge />}
                            <span className="block text-sm font-extrabold text-[#1E293B]">Kelas {g.grade}</span>
                            <small className="block text-xs text-[#5D473A]">{g.label.match(/\((.+)\)/)?.[1]}</small>
                          </button>
                        ))}
                      </div>
                      <p className="mt-1 text-xs leading-snug text-[#5D473A]">
                        {GRADE_LEVEL_OPTIONS.find((g) => g.grade === gradeLevel)?.subtitle}
                      </p>
                    </fieldset>

                    <fieldset className="min-w-0">
                      <legend><SectionRibbon icon={Shirt} label="Seragam" /></legend>
                      <div className="grid grid-cols-4 gap-2">
                        {UNIFORM_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={uniform === opt.id}
                            title={opt.description}
                            onClick={() => setUniform(opt.id)}
                            className={`${choiceCard(uniform === opt.id)} px-0.5 py-1 flex flex-col items-center text-xs font-bold text-[#1E293B] leading-tight`}
                          >
                            {uniform === opt.id && <SelectedCheckBadge />}
                            <UniformIcon uniformId={opt.id} />
                            <small className="text-xs">{UNIFORM_SHORT[opt.id]}</small>
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                  {account}
                </div>
                <div className={footPart}>
                  <button type="submit" className={mainButton}>
                    {playIcon}
                    Mulai Hari Pertama
                  </button>
                  {existingSave && (
                    <button type="button" onClick={() => setShowNewForm(false)} className={sideButton}>
                      <X className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                      Batal
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>

        <div className="title-side">
          {roomy && board(false)}
          <nav aria-label="Pengaturan awal" className="title-tools">
            {!roomy && <ToolButton icon={Trophy} label="Peringkat" onClick={() => setPanel('papan')} />}
            <ToolButton icon={Monitor} label="Tampilan" onClick={() => setPanel('tampilan')} />
            <ToolButton icon={Gamepad2} label="Cara Main" onClick={() => setPanel('kontrol')} />
            {phoneUpright ? (
              <ToolButton icon={RotateCw} label="Mendatar" onClick={() => void playLandscape().then((turned) => setTurnHint(!turned))} />
            ) : (
              <ToolButton icon={isFullscreen ? Minimize : Maximize} label={isFullscreen ? 'Kecilkan' : 'Layar Penuh'} onClick={onToggleFullscreen} />
            )}
          </nav>
        </div>
      </div>

      {turnHint && (
        <button
          type="button"
          onClick={() => setTurnHint(false)}
          className="fixed inset-x-4 bottom-24 z-30 mx-auto max-w-sm rounded-xl bg-[#0F766E] text-white text-sm font-bold px-4 py-3 shadow-lg text-center cursor-pointer"
        >
          Matikan kunci rotasi HP-mu, lalu putar ke posisi mendatar. Permainannya menyesuaikan sendiri.
        </button>
      )}

      {panel === 'papan' && (
        <Modal id="papan-awal" title="Papan Peringkat" displayDevice={displayDevice} onClose={() => setPanel(null)}>
          {board(true)}
        </Modal>
      )}
      {panel === 'tampilan' && (
        <Modal id="tampilan-awal" title="Mode Tampilan" subtitle="Otomatis cocok untuk hampir semua perangkat." displayDevice={displayDevice} onClose={() => setPanel(null)}>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {DISPLAY_MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={displayPreference === opt.id}
                onClick={() => onChangeDisplayPreference(opt.id)}
                className={`${choiceCard(displayPreference === opt.id, true)} p-3 flex items-center gap-3 text-left`}
              >
                {displayPreference === opt.id && <SelectedCheckBadge />}
                <DisplayModeIcon id={opt.id} />
                <span>
                  <span className="block font-bold">{opt.label}</span>
                  <span className="block text-sm text-[#5D473A]">{opt.description}</span>
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {panel === 'kontrol' && (
        <Modal id="kontrol-awal" title="Cara Main" displayDevice={displayDevice} onClose={() => setPanel(null)}>
          <ul className="space-y-3">
            {(hasTouch ? TOUCH_KEYS : BOARD_KEYS).map(([Icon, what, how]) => (
              <li key={what} className="flex items-start gap-3">
                <Icon className="w-6 h-6 shrink-0 text-[#0F766E]" aria-hidden="true" />
                <span>
                  <span className="block font-bold">{what}</span>
                  <span className="block text-sm text-[#5D473A]">{how}</span>
                </span>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}

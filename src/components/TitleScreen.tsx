import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  Check,
  ClipboardList,
  CloudCheck,
  Gamepad2,
  Keyboard,
  Loader2,
  LogOut,
  Monitor,
  MousePointerClick,
  Pencil,
  Play,
  Presentation,
  Shirt,
  Smartphone,
  Tablet,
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
import { DISPLAY_MODE_OPTIONS } from '../utils/displayMode';
import { formatRupiah } from '../utils/storage';
import { LeaderboardPanel } from './LeaderboardPanel';
import {
  KoperasiJuaraLogo,
  KoperasiStallSvg,
  SchoolBackdropSvg,
  StudentFacePortrait,
  StudentMascotsIllustration,
  UniformIcon,
} from './TitleArtwork';

const WIDE = '(min-width: 1024px)';
const watchWide = (changed: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener('change', changed);
  return () => mq.removeEventListener('change', changed);
};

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

function SectionRibbon({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-r-full rounded-l-md bg-gradient-to-r from-[#FDE047] via-[#FEF08A] to-[#FEF9C3] border border-[#CA8A04]/45 shadow-xs mb-2">
      <span className="text-[#78350F] shrink-0" aria-hidden="true">
        {icon}
      </span>
      <span className="text-[13px] sm:text-[15px] font-extrabold text-[#3E2723] tracking-tight">
        {label}
      </span>
    </div>
  );
}

function SelectedCheckBadge() {
  return (
    <span
      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#16A34A] border-2 border-white text-white shadow-md flex items-center justify-center z-10"
      aria-hidden="true"
    >
      <Check className="w-3.5 h-3.5 stroke-[3]" />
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

  const isIfp = displayDevice === 'ifp';
  // The panels sit in one of two places; mounting both would load the board twice
  const wide = useSyncExternalStore(watchWide, () => window.matchMedia(WIDE).matches);

  const woodenSidebarPanels = (
    <div className="space-y-2.5 w-full">
      <LeaderboardPanel
        save={existingSave}
        uid={authUser && authUser.emailVerified !== false ? authUser.uid : null}
        joined={joinedBoard}
        version={boardVersion}
        onJoin={onJoinBoard}
      />
      {/* Mode Tampilan Wooden Card */}
      <div className="wood-panel rounded-2xl p-3 text-white">
        <div className="wood-header-pill rounded-full px-3.5 py-1.5 text-center mb-2.5">
          <span className="text-[13px] sm:text-[15px] font-bold text-[#FEF3C7] tracking-wide">
            Mode Tampilan
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {DISPLAY_MODE_OPTIONS.map((opt) => {
            const active = displayPreference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeDisplayPreference(opt.id)}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-full flex items-center gap-1.5 text-[13px] transition-transform active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                  active
                    ? 'btn-glossy-gold text-[#2C1E18] font-extrabold'
                    : 'btn-glossy-navy text-white font-semibold'
                }`}
              >
                <DisplayModeIcon id={opt.id} />
                <span className="min-w-0 text-left leading-tight">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kontrol Permainan Wooden Card */}
      <div className="wood-panel rounded-2xl p-3 text-white">
        <div className="wood-header-pill rounded-full px-3.5 py-1.5 text-center mb-2.5">
          <span className="text-[13px] sm:text-[15px] font-bold text-[#FEF3C7] tracking-wide">
            Kontrol Permainan
          </span>
        </div>
        <ul className="space-y-2 text-xs sm:text-[13px] text-[#FEF3C7] px-1">
          <li className="flex items-center gap-2">
            <Gamepad2 className="w-[18px] h-[18px] text-amber-300 shrink-0" aria-hidden="true" />
            <span className="leading-snug">WASD / Panah : Bergerak, Shift : Lari</span>
          </li>
          <li className="flex items-center gap-2">
            <MousePointerClick className="w-[18px] h-[18px] text-amber-300 shrink-0" aria-hidden="true" />
            <span className="leading-snug">Klik : Jalan ke sana, Geser : Putar kamera</span>
          </li>
          <li className="flex items-center gap-2">
            <Keyboard className="w-[18px] h-[18px] text-amber-300 shrink-0" aria-hidden="true" />
            <span className="leading-snug">E / Spasi : Aksi, M : Peta, T : Uang saku</span>
          </li>
        </ul>
      </div>
    </div>
  );

  return (
    <div className="relative w-full h-dvh overflow-y-auto scroll-touch bg-[#60B4F7] text-[#2C1E18] safe-pt safe-pb safe-px">
      {/* Sunny Schoolyard & Koperasi Backdrop.
          The drawn SVG paints instantly and stays as the fallback; the painted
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

      {/* Main Responsive Stage */}
      <div
        className={`relative z-10 min-h-full w-full ${
          isIfp ? 'max-w-[1400px]' : 'max-w-[1320px]'
        } mx-auto px-3 sm:px-5 lg:px-6 py-3 sm:py-4 flex items-center`}
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-center">
          {/* LEFT STAGE: Emblem + Wooden Side Panels + Student Mascots */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-3 lg:min-h-[600px]">
            {/* Top Logo */}
            <div className="pt-1 sm:pt-2 flex justify-center lg:justify-center">
              <KoperasiJuaraLogo compact={displayDevice === 'mobile'} />
            </div>

            {/* Mobile/Tablet Mascot Preview strip */}
            <div className="flex lg:hidden justify-center -my-2">
              <div className="w-[210px] sm:w-[250px]">
                <StudentMascotsIllustration
                  selectedUniform={uniform}
                  selectedGender={gender}
                />
              </div>
            </div>

            {/* Desktop/IFP Bottom Split: Wooden Cards (Left) + Mascots (Right) */}
            <div className="hidden lg:flex items-end gap-3 xl:gap-4 mt-auto pt-2">
              <div className="w-[256px] xl:w-[288px] shrink-0">
                {wide && woodenSidebarPanels}
              </div>
              <div className="sticky bottom-0 flex-1 min-w-0 flex justify-center items-end">
                <StudentMascotsIllustration
                  selectedUniform={uniform}
                  selectedGender={gender}
                />
              </div>
            </div>
          </div>

          {/* RIGHT STAGE: Wooden Clipboard Form */}
          <div className="lg:col-span-6">
            <div className="clipboard-board rounded-[26px] p-2.5 sm:p-3.5 relative mt-4 lg:mt-3">
              {/* Two Silver Binder Clamps at Top */}
              <div
                className="pointer-events-none absolute -top-3.5 inset-x-10 hidden sm:flex justify-between px-4 sm:px-8 z-20"
                aria-hidden="true"
              >
                {[0, 1].map((ring) => (
                  <div
                    key={ring}
                    className="w-11 h-8 rounded-t-xl rounded-b-md bg-gradient-to-b from-[#F1F5F9] via-[#CBD5E1] to-[#64748B] border-2 border-[#334155] shadow-md flex items-center justify-center"
                  >
                    <div className="w-4 h-4 rounded-full bg-[#475569] border border-[#F8FAFC]" />
                  </div>
                ))}
              </div>

              {/* Cream Paper Sheet */}
              <div className="relative bg-[#FFFDF7] rounded-[18px] border-2 border-[#7C4722]/35 px-3.5 sm:px-5 pt-4 pb-3 shadow-[inset_0_2px_8px_rgba(124,71,34,0.12)]">
                {/* Royal Blue Header Banner */}
                <div className="-mt-9 mb-2.5 flex justify-center">
                  <div className="inline-flex items-center gap-3 px-6 sm:px-8 py-2.5 rounded-full bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] border-2 border-[#172554] shadow-[0_4px_0_#172554,0_8px_14px_rgba(30,58,138,0.3)]">
                    <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] border border-[#93C5FD] text-[#1D4ED8] flex items-center justify-center shrink-0">
                      <ClipboardList className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <h2
                      className={`font-display font-extrabold text-white tracking-tight whitespace-nowrap ${
                        isIfp ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                      }`}
                    >
                      {existingSave && !showNewForm
                        ? 'Lanjutkan Perjalanan'
                        : 'Daftar Pengurus Baru'}
                    </h2>
                  </div>
                </div>

                {/* Google Account Bar */}
                <div className="mb-2 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5">
                  {authUser ? (
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {authUser.photoURL ? (
                          <img
                            src={authUser.photoURL}
                            alt={authUser.displayName ?? 'Foto profil Google'}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 rounded-full border border-[#CBD5E1] object-cover shrink-0 bg-white"
                          />
                        ) : (
                          <span className="w-9 h-9 rounded-full bg-[#1D4ED8] text-white font-bold text-sm flex items-center justify-center shrink-0">
                            {(authUser.displayName?.[0] || authUser.email?.[0] || 'G').toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs sm:text-[13px] font-extrabold text-[#1E293B] truncate flex items-center gap-1.5">
                            <span className="truncate">
                              {authUser.displayName || authUser.email}
                            </span>
                            {cloudLoading ? (
                              <Loader2 className="w-3.5 h-3.5 text-[#2563EB] animate-spin shrink-0" />
                            ) : (
                              <CloudCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                            )}
                          </p>
                          <p className="text-[11px] text-[#5D473A] truncate">
                            {cloudLoading
                              ? 'Memeriksa data tersimpan di Cloud...'
                              : 'Progres tersinkron ke akun Google'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onGoogleSignOut}
                        disabled={authLoading}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#FEE2E2] hover:border-[#FCA5A5] text-[#334155] hover:text-[#991B1B] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#1E293B]">
                          Simpan Progres dengan Akun Google
                        </p>
                        <p className="text-xs text-[#5D473A] leading-tight">
                          Masuk agar progres koperasi bisa dilanjutkan dari perangkat mana saja.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onGoogleSignIn}
                        disabled={!authReady || authLoading}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#EFF6FF] border border-[#94A3B8] shadow-xs text-[#1E293B] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-60"
                      >
                        {authLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                        ) : (
                          <GoogleGIcon />
                        )}
                        <span>
                          {authLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}
                        </span>
                      </button>
                    </div>
                  )}

                  {authError && (
                    <p className="mt-1.5 text-[11px] font-semibold text-[#B91C1C]">
                      {authError}
                    </p>
                  )}
                </div>

                {existingSave && !showNewForm ? (
                  <div className="space-y-4 pt-1">
                    <p className="text-center text-xs sm:text-sm text-[#6D5647]">
                      {authUser
                        ? 'Data koperasi tersimpan di akun Google dan perangkat ini.'
                        : 'Data permainan tersimpan lokal di perangkat ini.'}
                    </p>

                    <div className="relative flex items-center gap-4 p-4 rounded-2xl border-2 border-[#16A34A] bg-gradient-to-b from-[#DCFCE7] to-[#FFFFFF] shadow-sm">
                      <SelectedCheckBadge />
                      <StudentFacePortrait
                        uniform={existingSave.profile.uniform}
                        gender={existingSave.profile.gender}
                        size={74}
                      />
                      <div className="min-w-0">
                        <p className="font-display text-lg sm:text-xl font-extrabold text-[#2C1E18] truncate">
                          {existingSave.profile.name} · Kelas{' '}
                          {existingSave.profile.gradeLevel}
                        </p>
                        <p className="text-xs sm:text-sm font-medium text-[#5D473A] mt-0.5">
                          {CHAPTER_TITLES[existingSave.chapter]} · Poin Numerasi:{' '}
                          <span className="font-mono-num font-bold">
                            {existingSave.numeracyPoints}
                          </span>
                        </p>
                        <p className="text-sm sm:text-base font-mono-num font-extrabold text-[#0F766E] mt-1">
                          Kas {formatRupiah(existingSave.cash)} · ★{' '}
                          {existingSave.satisfaction.toFixed(1)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={onContinue}
                        className="flex-1 min-h-[48px] px-5 py-2.5 rounded-full btn-glossy-orange text-white font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                      >
                        <span className="w-7 h-7 rounded-full bg-white text-[#EA580C] flex items-center justify-center shadow-xs shrink-0">
                          <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                        </span>
                        <span>Lanjutkan Bermain</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNewForm(true)}
                        className="min-h-[48px] px-5 py-2.5 rounded-full bg-gradient-to-b from-[#EFF6FF] to-[#BFDBFE] hover:from-[#DBEAFE] hover:to-[#93C5FD] border-2 border-[#475569] shadow-[0_3px_0_#475569] text-[#1E293B] font-bold text-sm transition-transform active:translate-y-0.5 cursor-pointer whitespace-nowrap"
                      >
                        Buat Pengurus Baru
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-2">
                    <p className="text-center text-xs sm:text-[13px] font-medium text-[#6D5647]">
                      Pilih karakter, isi nama, tingkat kelas, dan seragammu.
                    </p>

                    {/* 1. Pilih Karakter */}
                    <div>
                      <SectionRibbon
                        icon={<Pencil className="w-4 h-4" />}
                        label="Pilih Karakter"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {[
                          {
                            id: 'female' as const,
                            label: 'Perempuan',
                            subtitle: 'Berjilbab & rok panjang',
                          },
                          {
                            id: 'male' as const,
                            label: 'Laki-laki',
                            subtitle: 'Rambut pendek & celana panjang',
                          },
                        ].map((opt) => {
                          const active = gender === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSelectGender(opt.id)}
                              className={`relative min-h-[58px] flex items-center gap-3 px-3.5 py-2 rounded-2xl text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                                active
                                  ? 'border-2 border-[#16A34A] bg-gradient-to-b from-[#DCFCE7] to-[#FFFFFF] shadow-sm'
                                  : 'border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9]'
                              }`}
                            >
                              {active && <SelectedCheckBadge />}
                              <StudentFacePortrait
                                uniform={uniform}
                                gender={opt.id}
                                size={46}
                              />
                              <span className="min-w-0">
                                <span className="block text-sm sm:text-[15px] font-extrabold text-[#1E293B] truncate">
                                  {opt.label}
                                </span>
                                <span className="block text-xs text-[#5D473A] leading-tight">
                                  {opt.subtitle}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Nama Pengurus */}
                    <div>
                      <label htmlFor="player-name" className="inline-block cursor-pointer">
                        <SectionRibbon
                          icon={<Pencil className="w-4 h-4" />}
                          label="Nama Pengurus"
                        />
                      </label>
                      <input
                        id="player-name"
                        type="text"
                        maxLength={18}
                        value={name}
                        onChange={(e) => {
                          setNameTouched(true);
                          setName(e.target.value);
                        }}
                        placeholder={
                          gender === 'male' ? 'Contoh: Bima' : 'Contoh: Alya'
                        }
                        className="w-full min-h-[46px] px-4 py-2 rounded-full bg-white border-2 border-[#CBD5E1] shadow-inner text-[#1E293B] text-[15px] sm:text-base font-bold focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#93C5FD]"
                      />
                    </div>

                    {/* 3. Tingkat Kesulitan Numerasi */}
                    <div>
                      <SectionRibbon
                        icon={<BarChart3 className="w-4 h-4" />}
                        label="Tingkat Kesulitan Numerasi"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {GRADE_LEVEL_OPTIONS.map((g) => {
                          const active = gradeLevel === g.grade;
                          return (
                            <button
                              key={g.grade}
                              type="button"
                              onClick={() => setGradeLevel(g.grade)}
                              className={`relative p-3 rounded-2xl text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                                active
                                  ? 'border-2 border-[#CA8A04] bg-gradient-to-b from-[#FEF08A] to-[#FFFBEB] shadow-sm'
                                  : 'border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9]'
                              }`}
                            >
                              {active && <SelectedCheckBadge />}
                              <span className="block text-[13px] sm:text-sm font-extrabold text-[#1E293B]">
                                {g.label}
                              </span>
                              <span className="block text-xs text-[#5D473A] leading-snug mt-0.5">
                                {g.subtitle}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 4. Warna Seragam */}
                    <div>
                      <SectionRibbon
                        icon={<Shirt className="w-4 h-4" />}
                        label="Warna Seragam"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {UNIFORM_OPTIONS.map((opt) => {
                          const active = uniform === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setUniform(opt.id)}
                              className={`relative flex items-center gap-2.5 px-3 py-1.5 rounded-2xl text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                                active
                                  ? 'border-2 border-[#16A34A] bg-gradient-to-b from-[#DCFCE7] to-[#FFFFFF] shadow-sm'
                                  : 'border border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9]'
                              }`}
                            >
                              {active && <SelectedCheckBadge />}
                              <UniformIcon uniformId={opt.id} />
                              <span className="min-w-0">
                                <span className="block text-[13px] sm:text-sm font-extrabold text-[#1E293B] truncate">
                                  {opt.label}
                                </span>
                                <span className="block text-xs text-[#5D473A] leading-tight line-clamp-2">
                                  {opt.description}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Bottom CTA Row */}
                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      <button
                        type="submit"
                        className="flex-1 min-h-[46px] px-5 py-2 rounded-full btn-glossy-orange text-white font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                      >
                        <span className="w-7 h-7 rounded-full bg-white text-[#EA580C] flex items-center justify-center shadow-xs shrink-0">
                          <Play
                            className="w-4 h-4 fill-current ml-0.5"
                            aria-hidden="true"
                          />
                        </span>
                        <span>Mulai Hari Pertama</span>
                      </button>

                      {existingSave && (
                        <button
                          type="button"
                          onClick={() => setShowNewForm(false)}
                          className="min-h-[46px] px-5 py-2 rounded-full bg-gradient-to-b from-[#EFF6FF] to-[#BFDBFE] hover:from-[#DBEAFE] hover:to-[#93C5FD] border-2 border-[#475569] shadow-[0_3px_0_#475569] text-[#1E293B] font-bold text-sm flex items-center justify-center gap-1.5 transition-transform active:translate-y-0.5 cursor-pointer whitespace-nowrap"
                        >
                          <X className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                          <span>Batal</span>
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Mobile/Tablet Wooden Panels below Clipboard */}
          {!wide && <div>{woodenSidebarPanels}</div>}
        </div>
      </div>
    </div>
  );
}

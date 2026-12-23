import type { User } from 'firebase/auth';
import {
  Clock,
  CloudCheck,
  Compass,
  Gamepad2,
  Loader2,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Monitor,
  Music,
  RotateCcw,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  X,
  RotateCw,
} from 'lucide-react';
import {
  DisplayPreference,
  MapId,
  ResolvedDevice,
  TimePhase,
} from '../types/game';
import { DISPLAY_MODE_OPTIONS } from '../utils/displayMode';

interface PauseMenuModalProps {
  open: boolean;
  authUser: User | null;
  authLoading: boolean;
  cloudSyncStatus: 'idle' | 'saving' | 'synced' | 'error';
  authError: string | null;
  queueTimerEnabled: boolean;
  showTouchControls: boolean;
  soundEnabled: boolean;
  bgmVolume: number;
  currentMap: MapId;
  displayPreference: DisplayPreference;
  displayDevice: ResolvedDevice;
  isFullscreen: boolean;
  /** How a phone is held right now; null where turning means nothing. */
  layar: 'Tegak' | 'Mendatar' | null;
  onPutar: () => void;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onClose: () => void;
  onSetTimePhase: (phase: TimePhase) => void;
  onToggleQueueTimer: () => void;
  onToggleTouchControls: () => void;
  /** Only on the first day; null once there is nothing left to show. */
  panduanOn: boolean | null;
  onTogglePanduan: () => void;
  onToggleSound: () => void;
  onChangeBgmVolume: (volume: number) => void;
  onChangeDisplayPreference: (pref: DisplayPreference) => void;
  onToggleFullscreen: () => void;
  onTriggerRandomEvent: () => void;
  onResetGame: () => void;
  onDeleteAccount: () => void;
  onBackToTitle: () => void;
}

export function PauseMenuModal({
  open,
  authUser,
  authLoading,
  cloudSyncStatus,
  authError,
  queueTimerEnabled,
  showTouchControls,
  soundEnabled,
  bgmVolume,
  currentMap,
  displayPreference,
  displayDevice,
  isFullscreen,
  layar,
  onPutar,
  onGoogleSignIn,
  onGoogleSignOut,
  onClose,
  onSetTimePhase,
  onToggleQueueTimer,
  onToggleTouchControls,
  panduanOn,
  onTogglePanduan,
  onToggleSound,
  onChangeBgmVolume,
  onChangeDisplayPreference,
  onToggleFullscreen,
  onTriggerRandomEvent,
  onResetGame,
  onDeleteAccount,
  onBackToTitle,
}: PauseMenuModalProps) {
  if (!open) return null;

  const volumePct = Math.round(bgmVolume * 100);
  const trackLabel =
    currentMap === 'school' ? 'Musik Sekolah' : 'Musik Toko Grosir';

  const isIfp = displayDevice === 'ifp';

  const phases: { phase: TimePhase; label: string; clock: string }[] = [
    { phase: 'SUBUH', label: 'Subuh', clock: '05:00' },
    { phase: 'PAGI', label: 'Pagi', clock: '07:30' },
    { phase: 'ISTIRAHAT', label: 'Istirahat (Ramai)', clock: '09:40' },
    { phase: 'SIANG', label: 'Siang', clock: '11:30' },
    { phase: 'PULANG', label: 'Sore', clock: '14:15' },
    { phase: 'MALAM', label: 'Malam', clock: '19:05' },
  ];

  return (
    <div className="fixed inset-0 z-40 bg-[#1C1411]/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 safe-pt safe-pb">
      <div
        className={`w-full ${
          isIfp ? 'max-w-lg p-6' : 'max-w-md p-4 sm:p-6'
        } max-h-[90dvh] overflow-y-auto scroll-touch bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl text-[#2C1E18]`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E5D3B3]">
          <h2 className="font-display text-xl font-bold">Menu Permainan</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DFCDAE] hover:bg-[#F5ECD8] flex items-center justify-center cursor-pointer"
            aria-label="Tutup Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Google Account & Cloud Save */}
        <div className="mt-4 p-3.5 rounded-xl bg-white border border-[#DFCDAE]">
          {authUser ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {authUser.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt={authUser.displayName ?? 'Foto profil Google'}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full border border-[#DFCDAE] object-cover shrink-0"
                  />
                ) : (
                  <span className="w-9 h-9 rounded-full bg-[#1D4ED8] text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {(authUser.displayName?.[0] || authUser.email?.[0] || 'G').toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#2C1E18] truncate">
                    {authUser.displayName || authUser.email}
                  </p>
                  <p className="text-[11px] text-[#6D5647] flex items-center gap-1 truncate">
                    {cloudSyncStatus === 'saving' ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-[#2563EB]" />
                        <span>Menyimpan ke Cloud...</span>
                      </>
                    ) : (
                      <>
                        <CloudCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                        <span>Progres Tersimpan di Google Cloud</span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoogleSignOut}
                disabled={authLoading}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#2C1E18]">
                  Mode Lokal (Belum Masuk Google)
                </p>
                <p className="text-[11px] text-[#6D5647]">
                  Masuk agar progres tersimpan ke akun Google.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={authLoading}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#93C5FD] text-[#1E3A8A] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
              >
                {authLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span>Masuk Google</span>
              </button>
            </div>
          )}
          {authError && (
            <p className="mt-1.5 text-[11px] font-semibold text-[#B91C1C]">
              {authError}
            </p>
          )}
          <div className="mt-2 pt-1 border-t border-[#F0E4CC] flex flex-wrap items-center gap-x-5 text-xs font-semibold">
            <a href="/privasi.html" target="_blank" rel="noopener" className="min-h-[44px] inline-flex items-center text-[#0F766E] underline underline-offset-2">
              Kebijakan privasi
            </a>
            {authUser && (
              <button type="button" onClick={onDeleteAccount} disabled={authLoading} className="min-h-[44px] text-[#B91C1C] underline underline-offset-2 cursor-pointer">
                Hapus akun
              </button>
            )}
          </div>
        </div>

        {/* BGM & Audio Volume Control */}
        <div className="mt-4 p-3.5 rounded-xl bg-white border border-[#DFCDAE]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <Music className="w-4 h-4 text-[#0F766E] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#3E2723] leading-tight">
                  Volume Musik Latar (BGM)
                </p>
                <p className="text-[11px] text-[#6D5647] truncate">
                  {soundEnabled ? `${trackLabel} · Aktif` : `${trackLabel} · Dibisukan`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg border border-[#DFCDAE] hover:bg-[#FAF3E3] text-[#2C1E18] inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
              aria-label={soundEnabled ? 'Bisukan Suara' : 'Aktifkan Suara'}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#0F766E]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#8C715D]" />
              )}
              <span>{soundEnabled ? 'Aktif' : 'Bisukan'}</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={volumePct}
              onChange={(e) => onChangeBgmVolume(Number(e.target.value) / 100)}
              aria-label="Volume Musik Latar (BGM)"
              className="flex-1 h-2.5 accent-[#0F766E] cursor-pointer"
            />
            <span className="font-mono-num text-xs sm:text-sm font-bold text-[#2C1E18] w-11 text-right">
              {volumePct}%
            </span>
          </div>
        </div>

        {/* Display Profile Switcher */}
        <div className="mt-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#3E2723] mb-2">
            <Monitor className="w-4 h-4 text-[#0F766E]" />
            <span>Mode Tampilan Layar</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DISPLAY_MODE_OPTIONS.map((opt) => {
              const active = displayPreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeDisplayPreference(opt.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#ECFDF5] border-[#0F766E] ring-1 ring-[#0F766E]'
                      : 'bg-white hover:bg-[#FAF3E3] border-[#DFCDAE]'
                  }`}
                >
                  <span className="block text-xs font-bold text-[#2C1E18]">
                    {opt.label}
                  </span>
                  <span className="block text-[11px] text-[#6D5647] leading-tight mt-0.5">
                    {opt.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time Phase Switcher */}
        <div className="mt-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#3E2723] mb-2">
            <Clock className="w-4 h-4 text-[#D97706]" />
            <span>Ubah Waktu (Simulasi)</span>
          </div>
          <p className="text-xs text-[#6D5647] mb-2.5">
            Pilih Istirahat agar murid-murid berjalan ke Koperasi dan mengantre membawa daftar belanja!
          </p>
          <div className="grid grid-cols-2 gap-2">
            {phases.map((p) => (
              <button
                key={p.phase}
                type="button"
                onClick={() => {
                  onSetTimePhase(p.phase);
                  onClose();
                }}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-white hover:bg-[#FEF3C7] border border-[#DFCDAE] text-left cursor-pointer transition-colors"
              >
                <span className="block text-xs font-bold text-[#2C1E18]">
                  {p.label}
                </span>
                <span className="block font-mono-num text-[11px] text-[#6D5647]">
                  {p.clock}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Queue Timer, Touch Controls, Fullscreen & Random Event */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onToggleQueueTimer}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FAF3E3] border border-[#DFCDAE] text-xs sm:text-sm font-bold flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Timer className="w-4 h-4 text-[#0F766E]" />
              <span>Timer Antrean Memanjang</span>
            </span>
            <span
              className={
                queueTimerEnabled ? 'text-[#B45309]' : 'text-[#0F766E]'
              }
            >
              {queueTimerEnabled ? 'Aktif' : 'Dimatikan'}
            </span>
          </button>

          {panduanOn !== null && (
            <button
              type="button"
              onClick={onTogglePanduan}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FAF3E3] border border-[#DFCDAE] text-xs sm:text-sm font-bold flex items-center justify-between cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#B45309]" />
                <span>Panduan Hari Pertama</span>
              </span>
              <span className={panduanOn ? 'text-[#0F766E]' : 'text-[#6D5647]'}>{panduanOn ? 'Tampil' : 'Sembunyi'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTouchControls}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FAF3E3] border border-[#DFCDAE] text-xs sm:text-sm font-bold flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-[#D97706]" />
              <span>Joystick & Tombol Sentuh</span>
            </span>
            <span
              className={
                showTouchControls ? 'text-[#0F766E]' : 'text-[#6D5647]'
              }
            >
              {showTouchControls ? 'Tampil' : 'Sembunyi'}
            </span>
          </button>

          {layar && (
            <button
              type="button"
              onClick={onPutar}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FAF3E3] border border-[#DFCDAE] text-xs sm:text-sm font-bold flex items-center justify-between cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <RotateCw className="w-4 h-4 text-[#0F766E]" />
                <span>{layar === 'Tegak' ? 'Putar ke Mendatar' : 'Kembali ke Tegak'}</span>
              </span>
              <span className="text-[#0F766E]">{layar}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#FAF3E3] border border-[#DFCDAE] text-xs sm:text-sm font-bold flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-[#1E3A8A]" />
              ) : (
                <Maximize2 className="w-4 h-4 text-[#1E3A8A]" />
              )}
              <span>Mode Layar Penuh</span>
            </span>
            <span className="text-[#1E3A8A]">
              {isFullscreen ? 'Aktif' : 'Standar'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onTriggerRandomEvent();
            }}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F59E0B]/50 text-[#92400E] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Simulasi Kejadian Acak Koperasi</span>
          </button>
        </div>

        {/* Controls Guide */}
        <div className="mt-4 p-3.5 rounded-xl bg-[#F5ECD8] border border-[#DFCDAE] text-xs text-[#5D473A] space-y-1">
          <p className="font-bold text-[#2C1E18]">Panduan Kontrol</p>
          <p>HP & Tablet: Joystick untuk berjalan (dorong penuh untuk lari), geser layar untuk memutar kamera, cubit untuk memperbesar.</p>
          <p>Papan Interaktif Digital: Ketuk orang atau meja, pemain akan berjalan ke sana. Gunakan Papan Angka sentuh.</p>
          <p>Laptop: W A S D / Panah untuk berjalan, Shift lari, E / Spasi interaksi, geser mouse atau Q / R memutar kamera, V ganti sudut pandang.</p>
        </div>

        {/* Actions */}
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#CBB695] hover:bg-[#F5ECD8] font-semibold text-sm text-[#2C1E18] cursor-pointer"
          >
            Kembali ke Layar Utama
          </button>
          <button
            type="button"
            onClick={onResetGame}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] font-semibold text-sm text-[#B91C1C] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Hapus Progres & Mulai Ulang</span>
          </button>
        </div>
      </div>
    </div>
  );
}

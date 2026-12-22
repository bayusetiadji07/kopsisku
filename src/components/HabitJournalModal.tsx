import { BookOpenText, CheckCircle2, Circle, Moon, Navigation, X } from 'lucide-react';
import { InteractableType, ResolvedDevice } from '../types/game';
import { BEDTIME_FROM, SLEEP_BY, jam } from '../utils/dayCycle';
import { HABITS, HEALTHY_DAY, Habit, HabitLog, closedNote, doneOn, openTarget } from '../utils/habits';

interface HabitJournalModalProps {
  log: HabitLog;
  day: number;
  timeMinutes: number;
  guideId: string | null;
  displayDevice: ResolvedDevice;
  onGuide: (habit: Habit, target: InteractableType) => void;
  onClose: () => void;
}

export function HabitJournalModal({ log, day, timeMinutes, guideId, displayDevice, onGuide, onClose }: HabitJournalModalProps) {
  const isIfp = displayDevice === 'ifp';
  const done = doneOn(log, day);
  const week = Array.from({ length: 7 }, (_, i) => day - 6 + i).filter((d) => d >= 1);
  const { asked, firstTry } = log.literasi;

  return (
    <div className="fixed inset-0 z-40 bg-[#1C1411]/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 safe-pt safe-pb">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="journal-title"
        className={`w-full ${isIfp ? 'max-w-3xl p-6' : 'max-w-xl p-4 sm:p-6'} max-h-[90dvh] overflow-y-auto scroll-touch bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl text-[#2C1E18]`}
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E5D3B3]">
          <div>
            <h2 id="journal-title" className="font-display text-xl sm:text-2xl font-bold">Jurnal 7 Kebiasaan</h2>
            <p className="text-xs sm:text-sm text-[#6D5647] mt-0.5">
              Hari ke-{day} · pukul {jam(timeMinutes)} ·{' '}
              <span className="font-bold text-[#0F766E]">{done.length} dari 7 selesai</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Jurnal"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DFCDAE] hover:bg-[#F5ECD8] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="mt-3 divide-y divide-[#EFE4D0]">
          {HABITS.map((h) => {
            const ok = done.includes(h.id);
            const target = openTarget(h, timeMinutes);
            const guiding = target !== undefined && guideId === target;
            return (
              <li key={h.id} className="py-2.5 flex items-center gap-3">
                {ok ? (
                  <CheckCircle2 className="w-6 h-6 shrink-0 text-[#0F766E]" aria-label="Selesai" />
                ) : (
                  <Circle className="w-6 h-6 shrink-0 text-[#CBB695]" aria-label="Belum" />
                )}
                <div className="flex-1 min-w-0">
                  <p className={`font-bold ${isIfp ? 'text-lg' : 'text-sm sm:text-base'}`}>{h.label}</p>
                  <p className="text-xs sm:text-sm text-[#6D5647]">{h.where}</p>
                </div>
                {!ok && (!target ? (
                  <span className="text-xs text-[#6D5647] text-right max-w-28">{closedNote(h, timeMinutes)}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onGuide(h, target)}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      guiding ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]' : 'bg-white border-[#DFCDAE] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <Navigation className="w-4 h-4 text-[#D97706]" />
                    {guiding ? 'Sedang ditunjukkan' : 'Tunjukkan jalan'}
                  </button>
                ))}
              </li>
            );
          })}
        </ul>

        <p className="mt-2 text-xs sm:text-sm text-[#5D473A]">
          Selesaikan {HEALTHY_DAY} kebiasaan atau lebih sebelum tidur. Badan yang bugar membuat pelayananmu ramah, dan kepuasan pembeli naik 0,2.
        </p>

        <div className="mt-4 grid sm:grid-cols-2 gap-4">
          <div>
            <h3 className="text-sm font-bold">Tujuh hari terakhir</h3>
            <div className="mt-2 flex items-end gap-1.5 h-20">
              {week.map((d) => {
                const n = doneOn(log, d).length;
                return (
                  <div key={d} className="flex-1 max-w-10 h-full flex flex-col justify-end items-center">
                    <span className="font-mono-num text-xs font-bold">{n}</span>
                    <div className={`w-full rounded-t ${n >= HEALTHY_DAY ? 'bg-[#0F766E]' : 'bg-[#D9A95B]'}`} style={{ height: `${Math.max(3, n * 6)}px` }} />
                    <span className="font-mono-num text-[11px] text-[#6D5647]">H{d}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <BookOpenText className="w-4 h-4 text-[#1E3A8A]" /> Literasi
            </h3>
            <p className="mt-2 text-sm">
              {asked === 0 ? (
                'Belum ada bacaan yang dikerjakan. Setiap kegiatan harian diawali satu bacaan pendek.'
              ) : (
                <>
                  <span className="font-mono-num text-2xl font-bold text-[#1E3A8A]">{firstTry}</span> dari{' '}
                  <span className="font-mono-num font-bold">{asked}</span> pertanyaan bacaan dijawab benar pada percobaan pertama.
                </>
              )}
            </p>
          </div>
        </div>
        <p className="mt-4 text-xs text-[#6D5647]">Jurnal ini tersimpan di perangkat ini saja.</p>
      </div>
    </div>
  );
}

interface NightModalProps {
  log: HabitLog;
  day: number;
  timeMinutes: number;
  onSleep: () => void;
  onRest: () => void;
  onClose: () => void;
}

/** What the bed offers: the night's sleep, or a rest until it is time for one. */
export function NightModal({ log, day, timeMinutes, onSleep, onRest, onClose }: NightModalProps) {
  const night = timeMinutes >= BEDTIME_FROM;
  const done = doneOn(log, day);
  const missed = HABITS.filter((h) => !done.includes(h.id) && h.id !== 'tidur_cepat' && h.id !== 'bangun_pagi');
  return (
    <div className="fixed inset-0 z-40 bg-[#0E1738]/70 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="night-title" className="w-full max-w-md p-5 bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl text-[#2C1E18]">
        <h2 id="night-title" className="font-display text-xl font-bold flex items-center gap-2">
          <Moon className="w-5 h-5 text-[#4338CA]" /> {night ? 'Tidur sekarang?' : 'Belum waktunya tidur malam'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed">
          {night
            ? `Sekarang pukul ${jam(timeMinutes)}. ${timeMinutes <= SLEEP_BY ? 'Tidur sebelum pukul ' + jam(SLEEP_BY) + ' membuatmu bangun segar pukul 04.45.' : 'Sudah larut, tetapi lebih baik tidur daripada begadang.'}`
            : `Sekarang pukul ${jam(timeMinutes)}. Kamu bisa beristirahat di rumah sampai pukul ${jam(BEDTIME_FROM)}, atau kembali beraktivitas.`}
        </p>
        {missed.length > 0 && (
          <p className="mt-2 text-sm text-[#5D473A]">
            Belum dikerjakan hari ini: <strong>{missed.map((h) => h.label).join(', ')}</strong>.
          </p>
        )}
        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          <button type="button" autoFocus onClick={night ? onSleep : onRest} className="flex-1 min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold cursor-pointer">
            {night ? 'Tidur' : `Istirahat sampai ${jam(BEDTIME_FROM)}`}
          </button>
          <button type="button" onClick={onClose} className="flex-1 min-h-[48px] rounded-xl border border-[#DFCDAE] bg-white hover:bg-[#F5ECD8] font-bold cursor-pointer">
            Nanti saja
          </button>
        </div>
      </div>
    </div>
  );
}

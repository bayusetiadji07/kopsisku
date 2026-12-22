import { CheckCircle2, Lock, MapPin, Star, Wallet } from 'lucide-react';
import { BONUS, BonusLog, BonusMission, bonusDone, bonusState, bonusStop, rewardOf } from '../utils/bonus';
import { jam } from '../utils/dayCycle';
import { HOURS, isOpen } from '../utils/habits';
import { GameSaveState } from '../types/game';
import { formatRupiah } from '../utils/storage';

interface BonusListProps {
  log: BonusLog;
  save: GameSaveState;
  onGuide: (m: BonusMission) => void;
  onDrop: () => void;
}

const ORDER = { jalan: 0, baru: 1, ulang: 2, besok: 3, terkunci: 4 };

/** Every favour in one list: the one in hand first, then what can be asked for. */
export function BonusList({ log, save, onGuide, onDrop }: BonusListProps) {
  const stop = bonusStop(log);
  const rows = BONUS.map((m) => ({ m, state: bonusState(log, m, save.day, save) })).sort((a, b) => ORDER[a.state] - ORDER[b.state]);
  return (
    <div className="mt-4">
      <p className="text-sm text-[#5D473A]">
        Bantu orang-orang di sekolah dan kampung untuk mendapat skor bonus dan uang saku. Ambil satu misi dulu, selesaikan, lalu ambil yang lain.{' '}
        <strong>{bonusDone(log)} dari {BONUS.length} selesai.</strong>
      </p>
      <ul className="mt-3 space-y-2">
        {rows.map(({ m, state }) => {
          const active = state === 'jalan';
          const locked = state === 'terkunci';
          const at = active ? stop!.at : m.from;
          const pay = rewardOf(log, m);
          const hours = HOURS[at.id];
          const shut = !locked && hours && !isOpen(at.id, save.timeMinutes);
          const canGo = active || ((state === 'baru' || state === 'ulang') && !stop);
          return (
            <li
              key={m.id}
              className={`rounded-xl border p-3 ${active ? 'bg-[#FEF3C7] border-[#D97706]' : locked ? 'bg-[#FAF5EB] border-[#E5D3B3]/70' : 'bg-white border-[#E5D3B3]'}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={`font-bold leading-snug ${locked ? 'text-[#755D4C]' : ''}`}>{m.title}</p>
                  <p className="text-xs sm:text-sm text-[#6D5647]">
                    {active ? stop!.task : `Dari ${m.from.name}`}
                    {shut && ` · bisa ditemui pukul ${jam(hours.from)}–${jam(hours.to)}`}
                  </p>
                </div>
                {log.done[m.id] && <CheckCircle2 className="w-5 h-5 shrink-0 text-[#0F766E]" aria-label="Pernah diselesaikan" />}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <p className="flex items-center gap-3 text-xs sm:text-sm font-bold font-mono-num">
                  <span className="inline-flex items-center gap-1 text-[#92400E]"><Star className="w-4 h-4 fill-[#F59E0B] text-[#D97706]" aria-hidden="true" />+{pay.score} skor</span>
                  <span className="inline-flex items-center gap-1 text-[#0F766E]"><Wallet className="w-4 h-4" aria-hidden="true" />{formatRupiah(pay.saku)}</span>
                </p>
                {canGo ? (
                  <span className="flex gap-2">
                    {active && (
                      <button type="button" onClick={onDrop} className="min-h-[40px] px-3 rounded-lg border border-[#CBB695] bg-white hover:bg-[#F5ECD8] text-xs sm:text-sm font-bold cursor-pointer">
                        Batalkan
                      </button>
                    )}
                    <button type="button" onClick={() => onGuide(m)} className="min-h-[40px] px-3 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer">
                      <MapPin className="w-4 h-4" aria-hidden="true" />
                      Tunjukkan jalan
                    </button>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs sm:text-sm text-[#6D5647]">
                    {locked && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
                    {locked ? `Terbuka di Bab ${m.chapter}` : state === 'besok' ? 'Bisa diulang besok' : 'Selesaikan misi yang berjalan dulu'}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

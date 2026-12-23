import { CheckCircle2, ChevronDown, PencilLine, RotateCcw } from 'lucide-react';
import { GameSaveState, NumeracyCategory } from '../types/game';
import { Entry, OPENS_AFTER, PLAN_PAY, PLAN_SIZE, Practice, isMastered, planDone, weakTopics } from '../utils/latihan';
import { formatRupiah } from '../utils/storage';

interface LatihanPanelProps {
  practice: Practice;
  save: GameSaveState;
  onDrill: (key: string, category: NumeracyCategory) => void;
}

const when = (e: Entry, day: number) => (e.due <= day ? 'Saatnya diulang' : e.due === day + 1 ? 'Diulang besok' : `Diulang ${e.due - day} hari lagi`);

/** Two worksheets for today, and every mistake with the way it should have gone. */
export function LatihanPanel({ practice, save, onDrill }: LatihanPanelProps) {
  const { day, categoryStats, challengesSolved } = save;
  const plan = practice.plan?.day === day ? practice.plan : null;
  const weakest = weakTopics(categoryStats)[0];
  const { attempts, correct } = categoryStats[weakest];
  const open = practice.book.filter((e) => !isMastered(e)).sort((a, b) => a.due - b.due);
  const mastered = practice.book.filter(isMastered);

  return (
    <div className="mt-4 space-y-6">
      <section aria-labelledby="latihan-hari-ini">
        <h3 id="latihan-hari-ini" className="font-display font-bold">Latihan Hari Ini</h3>
        {plan ? (
          <>
            <p className="text-sm text-[#5D473A]">
              {planDone(practice)
                ? 'Latihan hari ini sudah selesai. Besok Bu Rahma menyiapkan yang baru.'
                : `Selesaikan ${PLAN_SIZE} soal untuk ${PLAN_PAY.score} skor bonus dan ${formatRupiah(PLAN_PAY.saku)} uang saku.`}{' '}
              {attempts > 0 ? (
                <>Topik yang perlu diperkuat: <strong>{weakest}</strong>, benar {correct} dari {attempts} percobaan.</>
              ) : (
                <>Topik yang belum pernah kamu coba: <strong>{weakest}</strong>.</>
              )}
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {plan.items.map((i) => (
                <li key={i.key} className={`rounded-xl border p-3 flex flex-col gap-2 ${i.done ? 'bg-white border-[#E5D3B3]' : 'bg-[#ECFDF5] border-[#0F766E]/50'}`}>
                  <div className="min-w-0">
                    <p className="font-bold leading-snug">{i.title}</p>
                    <p className="text-xs sm:text-sm text-[#6D5647]">{i.category} · {i.why === 'ulang' ? 'mengulang soal yang pernah salah' : 'menguatkan topik'}</p>
                  </div>
                  <div className="mt-auto">
                    {i.done ? (
                      <span className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-bold text-[#0F766E]"><CheckCircle2 className="w-4 h-4" aria-hidden="true" />Selesai</span>
                    ) : (
                      <button type="button" onClick={() => onDrill(i.key, i.category)} aria-label={`Kerjakan ${i.title}`} className="min-h-[40px] px-3 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer">
                        <PencilLine className="w-4 h-4" aria-hidden="true" />
                        Kerjakan
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-[#5D473A]">Selesaikan {OPENS_AFTER} soal dulu ({Math.min(challengesSolved, OPENS_AFTER)} dari {OPENS_AFTER}). Setelah itu Bu Rahma tahu apa yang perlu kamu latih.</p>
        )}
      </section>

      <section aria-labelledby="buku-kesalahan">
        <h3 id="buku-kesalahan" className="font-display font-bold">Buku Kesalahan</h3>
        <p className="text-sm text-[#5D473A]">
          {open.length
            ? 'Buka catatannya, pahami caranya, lalu coba dengan angka baru. Soal dianggap dikuasai setelah tiga kali benar tanpa salah pada hari yang berbeda.'
            : mastered.length
              ? 'Tidak ada kesalahan yang tersisa. Hebat!'
              : 'Masih kosong. Jawaban yang belum tepat akan dicatat di sini bersama cara mengerjakannya.'}
        </p>
        {open.length > 0 && (
          <ul className="mt-3 space-y-2">
            {open.map((e) => (
              <li key={e.key} className="rounded-xl border border-[#E5D3B3] bg-white">
                <details className="group">
                  <summary className="p-3 min-h-[56px] flex items-center justify-between gap-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden rounded-xl">
                    <span className="min-w-0">
                      <span className="block font-bold leading-snug">{e.title}</span>
                      <span className="block text-xs sm:text-sm text-[#6D5647]">
                        {e.category} · <span className={e.due <= day ? 'font-bold text-[#B45309]' : ''}>{when(e, day)}</span>
                        {e.level > 0 && ` · benar ${e.level} dari 3`}
                      </span>
                    </span>
                    <ChevronDown className="w-5 h-5 shrink-0 text-[#6D5647] transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="px-3 pb-3 space-y-3">
                    {e.slips.map((s) => (
                      <div key={s.title} className="rounded-lg bg-[#FAF5EB] p-3 text-sm break-words">
                        <p className="font-semibold">{s.ask}</p>
                        <p className="mt-1 text-[#991B1B]">Jawabanmu: {s.yours}</p>
                        <p className="mt-1 text-[#065F46]"><strong>Cara yang tepat:</strong> {s.cara}</p>
                        <p className="mt-1 text-[#5D473A]"><strong>Ingat:</strong> {s.konsep}</p>
                      </div>
                    ))}
                    <button type="button" onClick={() => onDrill(e.key, e.category)} className="min-h-[44px] px-3 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer">
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      Coba angka baru
                    </button>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
        {mastered.length > 0 && (
          <p className="mt-3 text-sm text-[#065F46]"><CheckCircle2 className="inline w-4 h-4 mr-1 -mt-0.5" aria-hidden="true" />Sudah dikuasai: {mastered.map((e) => e.title).join(', ')}.</p>
        )}
      </section>
    </div>
  );
}

import { useState } from 'react';
import { BookOpen, MessageCircle } from 'lucide-react';
import { ResolvedDevice } from '../types/game';
import { DEBT_LIMIT, Debt, DebtBook, Terms, Tone, nextPart, owedAll, owedBy, recordOf, reminders } from '../utils/debt';
import { shuffled } from '../utils/shopChallenges';
import { formatRupiah as rp } from '../utils/storage';
import { Modal } from './Modal';

const OPTION =
  'w-full min-h-[56px] px-4 py-2.5 rounded-xl border border-[#DFCDAE] bg-white hover:bg-[#FEF3C7] hover:border-[#D97706] focus-visible:border-[#D97706] outline-none text-left cursor-pointer';

export interface CreditAsk {
  who: string;
  short: number;
  paid: number;
}

/** "Boleh utang dulu?" The page shows the record; the answer is the pupil's. */
export function CreditModal({ ask, book, day, displayDevice, onDecide }: {
  ask: CreditAsk;
  book: DebtBook;
  day: number;
  displayDevice: ResolvedDevice;
  onDecide: (terms: Terms | null) => void;
}) {
  const { who, short } = ask;
  const { tepat, telat } = recordOf(book, who);
  const late = book.debts.filter((d) => d.who === who && d.late).length;
  const facts = [
    ['Dibayar tepat waktu', `${tepat} kali`],
    ['Dibayar telat', `${telat} kali`],
    ['Utang yang belum lunas', rp(owedBy(book, who))],
    ['Lewat janji sekarang', late ? `${late} utang` : 'Tidak ada'],
  ];
  const half = nextPart({ id: 0, who, left: short, taken: day, due: [day + 1, day + 3], late: false, asked: 0 });
  return (
    <Modal
      id="minta-utang"
      title={`${who}: "Boleh utang dulu?"`}
      subtitle={`Uangnya ${rp(ask.paid)}, masih kurang ${rp(short)}.`}
      displayDevice={displayDevice}
      wide
      onClose={() => onDecide(null)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          <section>
            <h3 className="text-sm font-bold flex items-center gap-1.5"><BookOpen className="w-4 h-4 text-[#B45309]" aria-hidden="true" /> Catatan {who}</h3>
            <dl className="mt-1.5 rounded-xl border border-[#E5D3B3] bg-white divide-y divide-[#EFE4D0] text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-3 py-1.5">
                  <dt className="text-[#5D473A]">{k}</dt>
                  <dd className="font-mono-num font-bold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="rounded-xl bg-[#F5ECD8] border border-[#DFCDAE] px-3 py-2.5 text-sm">
            <h3 className="font-bold">Aturan utang koperasi</h3>
            <ol className="mt-1 list-decimal pl-5 space-y-0.5">
              <li>Seluruh utang paling banyak {rp(DEBT_LIMIT)} per orang.</li>
              <li>Tidak punya utang yang lewat janji.</li>
              <li>Lebih sering membayar tepat waktu daripada telat.</li>
            </ol>
          </section>
        </div>
        <ul className="space-y-2" aria-label="Keputusanmu">
          <li>
            <button type="button" className={OPTION} onClick={() => onDecide('penuh')}>
              <span className="block font-bold">Boleh, lunas hari ke-{day + 2}</span>
              <span className="block text-xs sm:text-sm text-[#6D5647]">{rp(short)} dibayar sekaligus, dua hari lagi.</span>
            </button>
          </li>
          <li>
            <button type="button" className={OPTION} onClick={() => onDecide('cicil')}>
              <span className="block font-bold">Boleh, dicicil dua kali</span>
              <span className="block text-xs sm:text-sm text-[#6D5647]">{rp(half)} hari ke-{day + 1}, sisanya {rp(short - half)} hari ke-{day + 3}. Lebih ringan, tetapi uangnya kembali lebih lama.</span>
            </button>
          </li>
          <li>
            <button type="button" className={OPTION} onClick={() => onDecide(null)}>
              <span className="block font-bold">Tolak dengan sopan</span>
              <span className="block text-xs sm:text-sm text-[#6D5647]">{who} hanya membeli barang seharga {rp(ask.paid)}.</span>
            </button>
          </li>
        </ul>
      </div>
    </Modal>
  );
}

/** Every open debt, and the way to ask for the late ones. */
export function DebtBookModal({ book, day, displayDevice, onAsk, onPractice, onClose }: {
  book: DebtBook;
  day: number;
  displayDevice: ResolvedDevice;
  /** Returns what the debtor says. */
  onAsk: (id: number, tone: Tone) => string;
  onPractice: () => void;
  onClose: () => void;
}) {
  const [asking, setAsking] = useState<{ debt: Debt; lines: { tone: Tone; text: string }[] } | null>(null);
  const [answer, setAnswer] = useState<{ who: string; says: string } | null>(null);

  if (asking) {
    return (
      <Modal
        id="tagih"
        title={`Menagih ${asking.debt.who}`}
        subtitle={`Utang ${rp(asking.debt.left)} sudah lewat janji. Mana kalimat yang paling tepat?`}
        displayDevice={displayDevice}
        onClose={() => setAsking(null)}
      >
        <ul className="space-y-2">
          {asking.lines.map((l) => (
            <li key={l.tone}>
              <button
                type="button"
                className={OPTION}
                onClick={() => {
                  setAnswer({ who: asking.debt.who, says: onAsk(asking.debt.id, l.tone) });
                  setAsking(null);
                }}
              >
                &ldquo;{l.text}&rdquo;
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    );
  }

  return (
    <Modal
      id="buku-utang"
      title="Buku Utang Koperasi"
      subtitle={book.debts.length ? `${book.debts.length} utang belum lunas, seluruhnya ${rp(owedAll(book))}` : 'Tidak ada utang yang belum lunas.'}
      displayDevice={displayDevice}
      onClose={onClose}
      footer={
        <button type="button" onClick={onPractice} className="w-full min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-bold cursor-pointer">
          Bantu hitung utang warga sekolah
        </button>
      }
    >
      {answer && (
        <p role="status" className="mb-3 p-3 rounded-xl bg-[#ECFDF5] border border-[#0F766E]/40 text-sm flex gap-2">
          <MessageCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#0F766E]" aria-hidden="true" />
          <span><strong>{answer.who}:</strong> {answer.says}</span>
        </p>
      )}
      {book.debts.length === 0 ? (
        <p className="text-sm text-[#5D473A]">Kalau ada pembeli yang uangnya kurang dan kamu izinkan berutang, catatannya muncul di sini.</p>
      ) : (
        <ul className="space-y-2">
          {book.debts.map((d) => (
            <li key={d.id} className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${d.late ? 'border-[#DC2626]/40 bg-[#FEF2F2]' : 'border-[#E5D3B3] bg-white'}`}>
              <div className="min-w-0 text-sm">
                <p className="font-bold">{d.who} · <span className="font-mono-num">{rp(d.left)}</span></p>
                <p className={d.late ? 'text-[#991B1B]' : 'text-[#6D5647]'}>
                  {d.late
                    ? `Lewat janji sejak hari ke-${d.due[0]}`
                    : d.due.length > 1
                    ? `Cicilan ${rp(nextPart(d))} hari ke-${d.due[0]}, sisanya hari ke-${d.due[1]}`
                    : `Lunas hari ke-${d.due[0]}`}
                </p>
              </div>
              {d.late && (d.asked === day ? (
                <span className="text-xs text-[#6D5647] text-right">Sudah ditagih hari ini</span>
              ) : (
                <button
                  type="button"
                  onClick={() => { setAnswer(null); setAsking({ debt: d, lines: shuffled(reminders(d)) }); }}
                  className="min-h-[44px] px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm cursor-pointer"
                >
                  Tagih
                </button>
              ))}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

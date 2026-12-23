import { useEffect, useRef, useState } from 'react';
import { Check, Coins, Delete, PartyPopper } from 'lucide-react';
import { GradeLevel, ResolvedDevice } from '../types/game';
import {
  DREAMS,
  Dream,
  DreamId,
  Fund,
  GIFTS,
  SHARES,
  daysLeft,
  dreamById,
  facts,
  isDone,
  isReady,
  missing,
  target,
  working,
} from '../utils/impian';
import { soundFX } from '../utils/sound';
import { formatRupiah as rp } from '../utils/storage';
import { Modal } from './Modal';

const PRIMARY = 'min-h-[48px] px-5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold cursor-pointer disabled:bg-[#EFE4D0] disabled:text-[#6D5647] disabled:cursor-default';
const PLAIN = 'min-h-[48px] px-4 rounded-xl border border-[#CBB695] bg-white hover:bg-[#FEF3C7] font-bold cursor-pointer disabled:opacity-50 disabled:cursor-default';

function Bar({ fund, dream }: { fund: Fund; dream: Dream }) {
  const have = Math.min(fund.saved, target(dream));
  const percent = Math.floor((have / target(dream)) * 100);
  return (
    <div>
      <div className="h-3 rounded-full bg-[#EADBC0] overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`Tabungan ${dream.title}`}>
        <div className="h-full bg-[#0F766E]" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 flex justify-between gap-3 text-sm">
        <span className="font-mono-num font-bold">{rp(have)} <span className="font-normal text-[#5D473A]">dari {rp(target(dream))}</span></span>
        <span className="font-bold text-[#0F766E]">{percent}%</span>
      </p>
    </div>
  );
}

/** The dreams on the board, the tin beneath it, and the sum that starts a plan. */
export function ImpianModal({ fund, grade, dompet, gaveToday, displayDevice, onPlan, onGive, onFulfil, onClose }: {
  fund: Fund;
  grade: GradeLevel;
  dompet: number;
  gaveToday: boolean;
  displayDevice: ResolvedDevice;
  onPlan: (id: DreamId, share: number, tries: number) => void;
  onGive: (amount: number) => void;
  onFulfil: () => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<DreamId | null>(null);
  const [share, setShare] = useState<number>(fund.plan?.share ?? SHARES[0]);
  const [typed, setTyped] = useState('');
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const dream = picked && dreamById(picked);

  useEffect(() => {
    if (picked && displayDevice !== 'mobile') field.current?.focus();
  }, [picked, displayDevice]);

  const pick = (id: DreamId) => {
    setPicked(id);
    setShare(fund.plan?.share ?? SHARES[0]);
    setTyped('');
    setTries(0);
    setNote('');
  };

  if (dream) {
    const answer = daysLeft(fund, dream, share);
    const check = () => {
      if (!typed) return;
      const n = Number(typed);
      if (n === answer) {
        soundFX.playSuccess();
        onPlan(dream.id, share, tries + 1);
        setPicked(null);
        return;
      }
      soundFX.playError();
      setTries((t) => t + 1);
      setNote(
        n === answer - 1
          ? `${n} hari belum cukup, masih ada yang kurang.`
          : n < answer
          ? 'Terlalu cepat, uangnya belum terkumpul.'
          : 'Terlalu lama, sebelum itu uangnya sudah cukup.'
      );
      setTyped('');
    };
    const steps = working(grade, fund, dream, share);
    return (
      <Modal id="impian-rencana" title={dream.title} subtitle={dream.about} displayDevice={displayDevice} wide onClose={() => setPicked(null)}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <fieldset>
              <legend className="text-sm font-bold">Sisihkan dari untung koperasi tiap hari</legend>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {SHARES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={share === s}
                    disabled={tries > 0}
                    onClick={() => setShare(s)}
                    className={`min-h-[44px] rounded-xl border-2 font-mono-num text-sm font-bold cursor-pointer disabled:cursor-default ${share === s ? 'border-[#0F766E] bg-[#D1FAE5]' : 'border-[#DFCDAE] bg-white hover:bg-[#FEF3C7] disabled:opacity-50'}`}
                  >
                    {rp(s)}
                  </button>
                ))}
              </div>
            </fieldset>
            <dl className="mt-3 rounded-xl border border-[#DFCDAE] bg-white divide-y divide-[#EFE4D0]">
              {facts(grade, fund, dream, share).map((f) => (
                <div key={f.label} className="px-3 py-2 [@media(max-height:480px)]:py-1 flex flex-wrap justify-between gap-x-3 text-sm">
                  <dt className="text-[#5D473A]">{f.label}</dt>
                  <dd className="font-mono-num font-bold">{f.value}</dd>
                </div>
              ))}
            </dl>
            {tries >= 2 && (
              <ol className="mt-3 rounded-xl bg-[#FEF3C7] px-3 py-2 text-sm space-y-1" aria-label="Langkah menghitung">
                {(tries >= 3 ? steps : steps.slice(0, -1)).map((s) => <li key={s}>{s}</li>)}
              </ol>
            )}
          </div>
          <form
            className="min-w-0"
            onSubmit={(e) => {
              e.preventDefault();
              check();
            }}
          >
            <label htmlFor="impian-hari" className="block font-bold">Berapa hari sampai uangnya cukup?</label>
            <div className="mt-1.5 flex gap-2">
              <input
                ref={field}
                id="impian-hari"
                inputMode="none"
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value.replace(/\D/g, '').slice(0, 3))}
                aria-describedby="impian-catatan"
                className="min-w-0 w-0 flex-1 min-h-[48px] px-3 rounded-xl border-2 border-[#CBB695] bg-white font-mono-num text-xl font-bold"
              />
              <span className="self-center font-bold">hari</span>
              <button type="submit" disabled={!typed} className={PRIMARY}>Periksa</button>
            </div>
            <p id="impian-catatan" role="status" className="mt-1 min-h-[1.25rem] text-sm font-semibold text-[#991B1B]">{note}</p>
            {/* A day count is short, so the digits fit in two rows and nothing needs scrolling */}
            <div className="mt-1 grid grid-cols-6 gap-1.5 rounded-xl bg-[#F5ECD8] border border-[#DFCDAE] p-2" role="group" aria-label="Papan angka">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, i) => (
                <button key={n} type="button" onClick={() => setTyped((v) => (v + n).slice(0, 3))} style={{ gridColumn: (i % 5) + 1, gridRow: i < 5 ? 1 : 2 }} className="min-h-[46px] rounded-xl border border-[#CBB695] bg-white hover:bg-[#FEF3C7] font-mono-num text-lg font-bold cursor-pointer">{n}</button>
              ))}
              <button type="button" disabled={!typed} onClick={() => setTyped((v) => v.slice(0, -1))} aria-label="Hapus satu angka" className="col-start-6 row-start-1 row-span-2 rounded-xl border border-[#CBB695] bg-[#FFFBF2] hover:bg-[#FEE2E2] text-[#991B1B] inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-default">
                <Delete className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      </Modal>
    );
  }

  const now = fund.plan && dreamById(fund.plan.id);
  const ready = isReady(fund);
  const recent = fund.book.slice(-5).reverse();
  return (
    <Modal
      id="impian"
      title="Papan Impian Bersama"
      subtitle={<>Isi kaleng <span className="font-mono-num font-bold text-[#0F766E]">{rp(fund.saved)}</span></>}
      displayDevice={displayDevice}
      wide
      onClose={onClose}
    >
      {now && fund.plan && (
        <section aria-labelledby="impian-kini" className="mb-4 rounded-xl border border-[#DFCDAE] bg-white p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 id="impian-kini" className="font-display text-lg font-bold">{now.title}</h3>
            {!ready && <button type="button" onClick={() => pick(now.id)} className={`${PLAIN} min-h-[44px] shrink-0 text-sm`}>Ubah rencana</button>}
          </div>
          <Bar fund={fund} dream={now} />
          {ready ? (
            <button type="button" onClick={onFulfil} className={`${PRIMARY} mt-3 w-full inline-flex items-center justify-center gap-2`}>
              <PartyPopper className="w-5 h-5" aria-hidden="true" />Wujudkan sekarang
            </button>
          ) : (
            <>
              <p className="mt-2 text-sm">
                Kurang <strong className="font-mono-num">{rp(missing(fund, now))}</strong>, kira-kira <strong>{daysLeft(fund, now, fund.plan.share)} hari lagi</strong>. Kaleng diisi saat hari berganti.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold inline-flex items-center gap-1.5"><Coins className="w-4 h-4 text-[#B45309]" aria-hidden="true" />{gaveToday ? 'Kamu sudah ikut iuran hari ini.' : 'Ikut iuran dari dompetmu:'}</span>
                {!gaveToday && GIFTS.map((g) => (
                  <button key={g} type="button" disabled={dompet < g} onClick={() => onGive(g)} className={`${PLAIN} min-h-[44px] font-mono-num text-sm`}>{rp(g)}</button>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      <ul className="grid gap-2 sm:grid-cols-2">
        {DREAMS.filter((d) => d.id !== now?.id).map((d) => {
          const done = isDone(fund, d.id);
          return (
            <li key={d.id} className={`rounded-xl border p-3 flex flex-col ${done ? 'border-[#0F766E] bg-[#ECFDF5]' : 'border-[#DFCDAE] bg-white'}`}>
              <p className="flex justify-between gap-2 font-bold"><span>{d.title}</span><span className="font-mono-num text-sm text-[#92400E]">{rp(d.price)}</span></p>
              <p className="text-sm text-[#5D473A]">{d.about}</p>
              <p className="mb-2 text-xs font-semibold text-[#0F766E]">{d.perk}</p>
              {done ? (
                <p className="mt-auto min-h-[44px] inline-flex items-center gap-1.5 text-sm font-bold text-[#0F766E]"><Check className="w-4 h-4" aria-hidden="true" />Terwujud di hari {fund.done.find((x) => x.id === d.id)!.day}</p>
              ) : (
                <button type="button" onClick={() => pick(d.id)} className={`${PLAIN} mt-auto min-h-[44px] text-sm`}>
                  {fund.plan ? 'Pindah ke impian ini' : 'Buat rencana'}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {recent.length > 0 && (
        <section className="mt-4" aria-labelledby="impian-buku">
          <h3 id="impian-buku" className="font-bold">Catatan kaleng</h3>
          <div className="mt-1 overflow-x-auto rounded-xl border border-[#DFCDAE] bg-white">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#F5ECD8] text-xs">
                <tr>{['Hari', 'Iuran', 'Koperasi', 'Kamu', 'Jumlah'].map((h) => <th key={h} scope="col" className="px-2 py-2 first:text-left">{h}</th>)}</tr>
              </thead>
              <tbody className="font-mono-num">
                {recent.map((e) => (
                  <tr key={e.day} className="border-t border-[#EFE4D0]">
                    <th scope="row" className="px-2 py-1.5 text-left">{e.day}</th>
                    {[e.dues, e.profit, e.gift].map((n, i) => <td key={i} className="px-2 py-1.5">{n.toLocaleString('id-ID')}</td>)}
                    <td className="px-2 py-1.5 font-bold">{(e.dues + e.profit + e.gift).toLocaleString('id-ID')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </Modal>
  );
}

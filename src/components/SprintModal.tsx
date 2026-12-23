import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Star, Timer, X } from 'lucide-react';
import { GradeLevel, ResolvedDevice } from '../types/game';
import { soundFX } from '../utils/sound';
import {
  CALM_ROUND,
  Question,
  SPRINTS,
  SPRINT_SCORE,
  Sprint,
  SprintId,
  SprintLog,
  nextQuestion,
  paidToday,
} from '../utils/sprint';
import { formatRupiah as rp } from '../utils/storage';
import { Modal } from './Modal';

export interface SprintResult {
  right: number;
  wrong: number;
  timed: boolean;
}
interface Outcome {
  stars: number;
  score: number;
  record: boolean;
}

const CARD = 'rounded-xl border border-[#DFCDAE] bg-white';
const PRIMARY = 'min-h-[48px] px-5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold cursor-pointer disabled:opacity-40 disabled:cursor-default';
const PLAIN = 'min-h-[48px] px-4 rounded-xl border border-[#CBB695] bg-white hover:bg-[#FEF3C7] font-bold cursor-pointer';
const SHOW_WRONG = 1500;
const SHOW_RIGHT = 280;

const priceOf = (q: Question & { kind: 'bungkus' }, ids: string[]) =>
  q.goods.filter((g) => ids.includes(g.id)).reduce((n, g) => n + g.price, 0);

/** What was asked, in one line, for the list of misses. */
const asked = (q: Question) =>
  q.kind === 'kembalian'
    ? `Belanja ${rp(q.total)}, dibayar ${rp(q.paid)}`
    : q.kind === 'bungkus'
    ? `Barang seharga pas ${rp(q.target)}`
    : `${q.line} = ${rp(q.shown)}`;

function Stars({ n }: { n: number }) {
  return (
    <span className="inline-flex gap-1" role="img" aria-label={`${n} dari 3 bintang`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} className={`w-8 h-8 ${i <= n ? 'fill-[#F59E0B] text-[#B45309]' : 'text-[#CBB695]'}`} aria-hidden="true" />
      ))}
    </span>
  );
}

export function SprintModal({ log, grade, day, calmFirst, displayDevice, onFinish, onClose }: {
  log: SprintLog;
  grade: GradeLevel;
  day: number;
  /** The player has asked for no clocks in the settings. */
  calmFirst: boolean;
  displayDevice: ResolvedDevice;
  onFinish: (id: SprintId, result: SprintResult) => Outcome;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<'menu' | 'ready' | 'play' | 'done'>('menu');
  const [calm, setCalm] = useState(calmFirst);
  const [sprint, setSprint] = useState<Sprint>(SPRINTS[0]);
  const [count, setCount] = useState(3);
  const [q, setQ] = useState<Question | null>(null);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [misses, setMisses] = useState<Question[]>([]);
  const [bag, setBag] = useState<string[]>([]);
  const [said, setSaid] = useState<{ ok: boolean; pick: number | boolean | null } | null>(null);
  const [left, setLeft] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const clock = useRef(0);

  const start = (s: Sprint) => {
    clock.current = s.seconds * 1000;
    setSprint(s);
    setLeft(clock.current);
    setScore({ right: 0, wrong: 0 });
    setMisses([]);
    setBag([]);
    setSaid(null);
    setOutcome(null);
    setQ(nextQuestion(s.id, grade, 0, null));
    setCount(3);
    setPhase('ready');
  };

  // The game behind redraws several times a second; that must not restart the
  // timers below, so they reach the latest callback through a ref
  const report = useRef(onFinish);
  useEffect(() => {
    report.current = onFinish;
  });
  const finish = useCallback(() => {
    setOutcome(report.current(sprint.id, { ...score, timed: !calm }));
    setPhase('done');
  }, [sprint, score, calm]);

  useEffect(() => {
    if (phase !== 'ready') return;
    const t = window.setTimeout(() => (count > 1 ? setCount(count - 1) : setPhase('play')), 700);
    return () => window.clearTimeout(t);
  }, [phase, count]);

  // The clock stands still while an answer is shown, and while the tab is hidden
  useEffect(() => {
    if (phase !== 'play' || said || calm) return;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      clock.current -= Math.min(250, now - last);
      last = now;
      setLeft(Math.max(0, clock.current));
      if (clock.current <= 0) {
        window.clearInterval(t);
        finish();
      }
    }, 100);
    return () => window.clearInterval(t);
  }, [phase, said, calm, finish]);

  useEffect(() => {
    if (phase !== 'play' || !said) return;
    const t = window.setTimeout(() => {
      if (calm && score.right + score.wrong >= CALM_ROUND) return finish();
      setQ((prev) => nextQuestion(sprint.id, grade, score.right, prev?.key ?? null));
      setBag([]);
      setSaid(null);
    }, said.ok ? SHOW_RIGHT : SHOW_WRONG);
    return () => window.clearTimeout(t);
  }, [phase, said, calm, score, sprint, grade, finish]);

  const answer = (ok: boolean, pick: number | boolean | null) => {
    if (said || phase !== 'play' || !q) return;
    if (ok) soundFX.playCoin();
    else {
      soundFX.playError();
      setMisses((m) => [...m, q]);
    }
    setScore((s) => (ok ? { ...s, right: s.right + 1 } : { ...s, wrong: s.wrong + 1 }));
    setSaid({ ok, pick });
  };
  const toggle = (id: string) => !said && setBag((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  const handOver = () => q?.kind === 'bungkus' && bag.length > 0 && answer(priceOf(q, bag) === q.target, null);

  useEffect(() => {
    if (phase !== 'play' || !q) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const n = Number(e.key) - 1;
      if (q.kind === 'kembalian' && q.options[n] !== undefined) answer(q.options[n] === q.answer, q.options[n]);
      if (q.kind === 'nota' && (n === 0 || n === 1)) answer((n === 0) === q.answer, n === 0);
      if (q.kind === 'bungkus') {
        if (q.goods[n]) toggle(q.goods[n].id);
        if (e.key === 'Enter') {
          e.preventDefault();
          handOver();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (phase === 'menu')
    return (
      <Modal id="kilat" title="Papan Hitung Cepat" subtitle={`Tiap bintang baru hari ini bernilai ${SPRINT_SCORE} skor. Main lagi tetap boleh, untuk mengejar rekor.`} displayDevice={displayDevice} wide onClose={onClose}>
        <ul className="sprint-list grid gap-2 sm:grid-cols-3">
          {SPRINTS.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => start(s)}
                className={`${CARD} w-full h-full min-h-[72px] px-4 py-3 text-left hover:bg-[#FEF3C7] hover:border-[#D97706] cursor-pointer`}
              >
                <span className="block font-display text-lg font-bold leading-tight">{s.title}</span>
                <span className="block text-sm text-[#5D473A]">{s.about}</span>
                <span className="mt-1 block text-xs font-bold text-[#92400E]">
                  {calm ? `${CALM_ROUND} soal` : `${s.seconds} detik`} · Rekor {log.best[s.id] ?? 'belum ada'} · Bintang hari ini {paidToday(log, s.id, day)}/3
                </span>
              </button>
            </li>
          ))}
        </ul>
        <label className="mt-3 min-h-[44px] inline-flex items-center gap-2.5 text-sm font-bold cursor-pointer">
          <input type="checkbox" checked={calm} onChange={(e) => setCalm(e.target.checked)} className="w-5 h-5 accent-[#0F766E]" />
          Main tanpa batas waktu ({CALM_ROUND} soal, tidak masuk rekor)
        </label>
      </Modal>
    );

  if (phase === 'done' && outcome)
    return (
      <Modal
        id="kilat-hasil"
        title={outcome.record ? 'Rekor baru!' : 'Selesai!'}
        subtitle={sprint.title}
        displayDevice={displayDevice}
        wide
        onClose={onClose}
        footer={
          <div className="flex flex-wrap gap-2">
            <button type="button" autoFocus className={PRIMARY} onClick={() => start(sprint)}>Main Lagi</button>
            <button type="button" className={PLAIN} onClick={() => setPhase('menu')}>Pilih Permainan Lain</button>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Stars n={outcome.stars} />
          <p className="text-sm">
            <b className="text-[#065F46]">{score.right} benar</b>, <b className="text-[#991B1B]">{score.wrong} salah</b>.{' '}
            {outcome.score ? `+${outcome.score} skor.` : outcome.stars ? 'Bintang hari ini sudah pernah kamu dapat.' : 'Belum dapat bintang. Coba lagi pelan-pelan.'}
          </p>
        </div>
        {!calm && <p className="mt-1 text-xs text-[#6D5647]">Hasil dihitung benar dikurangi salah. Rekormu {log.best[sprint.id] ?? 0}. Tiga bintang mulai {sprint.goals[2]}.</p>}
        {misses.length > 0 ? (
          <section className="mt-3">
            <h3 className="text-sm font-bold">Cara cepatnya</h3>
            <ul className={`mt-1.5 ${CARD} divide-y divide-[#EFE4D0]`}>
              {misses.slice(0, 5).map((m, i) => (
                <li key={`${m.key}${i}`} className="px-3.5 py-2 text-sm">
                  <span className="block font-bold">{asked(m)}</span>
                  <span className="block text-[#5D473A]">{m.how}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          score.right > 0 && <p className="mt-3 text-sm font-bold text-[#065F46]">Tidak ada yang salah. Teliti sekali!</p>
        )}
      </Modal>
    );

  const total = sprint.seconds * 1000;
  const seconds = Math.ceil(left / 1000);
  const low = !calm && seconds <= 10;
  const tone = (isRight: boolean, isPick: boolean) =>
    !said ? 'border-[#CBB695] bg-white hover:bg-[#FEF3C7]' : isRight ? 'border-[#0F766E] bg-[#D1FAE5]' : isPick ? 'border-[#B91C1C] bg-[#FEE2E2]' : 'border-[#E5D3B3] bg-white opacity-60';
  const big = 'min-h-[56px] rounded-xl border-2 px-2 font-bold cursor-pointer active:scale-[0.98] transition-transform';

  return (
    <Modal id="kilat-main" title={sprint.title} displayDevice={displayDevice} wide onClose={onClose}>
      <div className="flex items-center gap-3 text-sm font-bold">
        <Timer className={`w-5 h-5 shrink-0 ${low ? 'text-[#B91C1C]' : 'text-[#B45309]'}`} aria-hidden="true" />
        <div className="flex-1 h-3 rounded-full bg-[#EADBC0] overflow-hidden" aria-hidden="true">
          <div
            className={`h-full origin-left ${low ? 'bg-[#DC2626]' : 'bg-[#D97706]'}`}
            style={{ transform: `scaleX(${calm ? (score.right + score.wrong) / CALM_ROUND : left / total})` }}
          />
        </div>
        <span className="font-mono-num w-[6ch] text-right">{calm ? `${Math.min(CALM_ROUND, score.right + score.wrong + (said ? 0 : 1))}/${CALM_ROUND}` : `${seconds} dtk`}</span>
        <span className="inline-flex items-center gap-1 text-[#065F46]"><Check className="w-4 h-4" aria-hidden="true" /><span className="sr-only">Benar</span>{score.right}</span>
        <span className="inline-flex items-center gap-1 text-[#991B1B]"><X className="w-4 h-4" aria-hidden="true" /><span className="sr-only">Salah</span>{score.wrong}</span>
      </div>

      {phase === 'ready' || !q ? (
        <div className="min-h-[150px] flex flex-col items-center justify-center text-center" role="status">
          <span className="font-display text-6xl font-extrabold text-[#D97706]">{count}</span>
          <span className="mt-1 text-sm text-[#5D473A]">{sprint.about}</span>
        </div>
      ) : (
        <div className="mt-2 grid gap-3 sm:grid-cols-2 sm:items-center">
          <div className="text-center" aria-live="polite">
            {q.kind === 'kembalian' && (
              <dl className="grid grid-cols-2 gap-2">
                <div className={`${CARD} py-2`}><dt className="text-xs text-[#6D5647]">Belanja</dt><dd className="font-mono-num text-xl font-bold">{rp(q.total)}</dd></div>
                <div className={`${CARD} py-2`}><dt className="text-xs text-[#6D5647]">Dibayar</dt><dd className="font-mono-num text-xl font-bold">{rp(q.paid)}</dd></div>
              </dl>
            )}
            {q.kind === 'bungkus' && (
              <>
                <p className="text-sm text-[#5D473A]">Uang pembeli pas</p>
                <p className="font-mono-num text-3xl font-bold">{rp(q.target)}</p>
              </>
            )}
            {q.kind === 'nota' && (
              <div className={`${CARD} px-3 py-3 font-mono-num font-bold`}>
                <p className="text-lg">{q.line}</p>
                <p className="mt-0.5 text-2xl">= {rp(q.shown)}</p>
              </div>
            )}
            <p className="mt-1.5 min-h-[20px] text-sm font-bold">
              {said?.ok && <span className="text-[#065F46]">Tepat!</span>}
              {said && !said.ok && (
                <span className="text-[#991B1B]">
                  {q.kind === 'kembalian' ? `Seharusnya ${rp(q.answer)}` : q.kind === 'nota' ? `Hasilnya ${rp(q.right)}` : `Yang kamu pilih ${rp(priceOf(q, bag))}`}
                </span>
              )}
            </p>
          </div>

          {q.kind === 'kembalian' && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Pilih kembalian">
              {q.options.map((n) => (
                <button key={n} type="button" disabled={!!said} onClick={() => answer(n === q.answer, n)} className={`${big} font-mono-num text-lg ${tone(n === q.answer, said?.pick === n)}`}>{rp(n)}</button>
              ))}
            </div>
          )}
          {q.kind === 'nota' && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Periksa nota">
              {[true, false].map((v) => (
                <button key={String(v)} type="button" disabled={!!said} onClick={() => answer(v === q.answer, v)} className={`${big} min-h-[72px] text-lg ${tone(v === q.answer, said?.pick === v)}`}>{v ? 'Cocok' : 'Salah hitung'}</button>
              ))}
            </div>
          )}
          {q.kind === 'bungkus' && (
            <div>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Pilih barang">
                {q.goods.map((g) => {
                  const on = bag.includes(g.id);
                  const hint = said && !said.ok && q.sample.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      aria-pressed={on}
                      disabled={!!said}
                      onClick={() => toggle(g.id)}
                      className={`min-h-[56px] rounded-xl border-2 px-1 py-1 text-center cursor-pointer ${hint ? 'border-[#0F766E] bg-[#D1FAE5]' : on ? 'border-[#D97706] bg-[#FEF3C7]' : 'border-[#DFCDAE] bg-white hover:bg-[#FFF7E0]'}`}
                    >
                      <span className="block text-xs font-bold leading-tight">{g.name}</span>
                      <span className="block font-mono-num text-sm font-bold text-[#92400E]">{rp(g.price)}</span>
                    </button>
                  );
                })}
              </div>
              <button type="button" className={`${PRIMARY} mt-2 w-full`} disabled={!bag.length || !!said} onClick={handOver}>Serahkan</button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

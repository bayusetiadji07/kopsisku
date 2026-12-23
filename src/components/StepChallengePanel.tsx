import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Keyboard,
  Lightbulb,
  NotebookPen,
  X,
} from 'lucide-react';
import { ChallengeData, ChallengeStep, ResolvedDevice } from '../types/game';
import {
  HintLevel,
  MAX_HINT_LEVEL,
  hintLevelAfterRequest,
  hintLevelAfterWrongAnswer,
  nextRequestRevealsAnswer,
} from '../utils/hints';
import { pointsFor, pointsForSteps } from '../utils/scoring';
import { soundFX } from '../utils/sound';
import { formatRupiah, parseNumericInput } from '../utils/storage';
import { ChallengeOutcomeMeta, Given, HINT_TITLES, written } from './ChallengePanel';
import { CharacterPortrait } from './CharacterPortrait';
import { NumberPad } from './NumberPad';
import { ShelfPicker } from './ShelfPicker';

interface StepChallengePanelProps {
  /** Said once, over the first sheet a newcomer opens. */
  tip?: string;
  challenge: ChallengeData;
  displayDevice?: ResolvedDevice;
  onChallengeComplete: (benar: boolean, meta?: ChallengeOutcomeMeta) => void;
  onWrongAttempt?: (challenge: ChallengeData, given: Given) => void;
  onClose: () => void;
}

/** Tinted like the real notes, so pupils recognise them at a glance. */
const NOTE_STYLE: Record<number, string> = {
  100000: 'bg-[#F6C6C4] border-[#B4423E] text-[#7F1D1D]',
  50000: 'bg-[#C5DAF3] border-[#2F6BB0] text-[#1E3A8A]',
  20000: 'bg-[#CBE8CD] border-[#3C8A45] text-[#14532D]',
  10000: 'bg-[#DCCBEF] border-[#7B4FB0] text-[#4C1D95]',
  5000: 'bg-[#E8D2B4] border-[#96682F] text-[#5C3A14]',
  2000: 'bg-[#DADDE2] border-[#6B7280] text-[#1F2937]',
  1000: 'bg-[#EFE8AE] border-[#9A8B22] text-[#4D4507]',
  500: 'bg-[#E3E5E8] border-[#8A9099] text-[#1F2937] rounded-full',
};

interface StepRecord {
  hintLevel: HintLevel;
  wrongAttempts: number;
}
const FRESH: StepRecord = { hintLevel: 0, wrongAttempts: 0 };

export function StepChallengePanel({
  challenge,
  displayDevice = 'desktop',
  tip,
  onChallengeComplete,
  onWrongAttempt,
  onClose,
}: StepChallengePanelProps) {
  const steps = challenge.steps ?? [];
  const isIfp = displayDevice === 'ifp';
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [records, setRecords] = useState<StepRecord[]>(() => steps.map(() => FRESH));
  const [text, setText] = useState('');
  const [choice, setChoice] = useState<string | null>(null);
  /** Notes handed over so far, by value. */
  const [given, setGiven] = useState<Record<number, number>>({});
  /** Goods in the buyer's bag, by id. */
  const [bag, setBag] = useState<Record<string, number>>({});
  const [solved, setSolved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPad, setShowPad] = useState(isIfp || displayDevice === 'tablet');
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const step: ChallengeStep = steps[index];
  const record = records[index];
  const isLast = index === steps.length - 1;
  const handed = Object.entries(given).reduce((n, [v, c]) => n + Number(v) * c, 0);

  useEffect(() => {
    // A phone would throw its keyboard over the question
    if (displayDevice === 'desktop') inputRef.current?.focus();
  }, [index, displayDevice]);

  useEffect(() => {
    if (solved) nextRef.current?.focus();
  }, [solved]);

  const note = (patch: (r: StepRecord) => StepRecord) =>
    setRecords((all) => all.map((r, i) => (i === index ? patch(r) : r)));

  const reject = (message: string) => {
    soundFX.playError();
    setError(message);
  };

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (solved) return;
    let right: boolean;
    let yours: string;
    let message = 'Belum tepat. Coba baca petunjuk Bu Rahma di bawah.';
    if (step.inputType === 'choice') {
      if (!choice) return reject('Pilih dulu salah satu jawaban.');
      right = choice === step.expectedChoiceId;
      yours = step.choices?.find((c) => c.id === choice)?.label ?? choice;
    } else if (step.inputType === 'basket') {
      if (!Object.values(bag).some(Boolean)) return reject('Ambil dulu barangnya dari rak.');
      right = step.shelf!.every((i) => (bag[i.id] ?? 0) === (step.wanted![i.id] ?? 0));
      yours = step.shelf!.filter((i) => bag[i.id]).map((i) => `${bag[i.id]} ${i.name}`).join(', ');
      message = 'Isi kantong belum cocok dengan catatan. Baca lagi nama barang dan jumlahnya.';
    } else if (step.inputType === 'cash') {
      if (handed === 0) return reject('Ambil dulu uang dari laci.');
      right = handed === step.expectedAnswer;
      yours = formatRupiah(handed);
      message = 'Uang kembaliannya belum pas. Hitung lagi selisihnya, lalu ubah uang di tanganmu.';
    } else {
      const parsed = parseNumericInput(text, step.inputType);
      if (parsed === null) return reject('Tulis jawabannya dengan angka dulu, ya.');
      right = Math.abs(parsed - step.expectedAnswer) < 0.01;
      yours = written(parsed, step);
    }
    if (right) {
      soundFX.playSuccess();
      setError(null);
      setSolved(true);
      return;
    }
    reject(message);
    note((r) => ({
      hintLevel: hintLevelAfterWrongAnswer(r.hintLevel),
      wrongAttempts: r.wrongAttempts + 1,
    }));
    onWrongAttempt?.(challenge, { step: index, yours });
  };

  const next = () => {
    if (!isLast) {
      setIndex(index + 1);
      setText('');
      setChoice(null);
      setGiven({});
      setBag({});
      setSolved(false);
      setError(null);
      return;
    }
    onChallengeComplete(true, {
      category: challenge.category,
      pointsEarned: pointsForSteps(records),
      hintsUsed: Math.max(...records.map((r) => r.hintLevel)),
      hadWrongAttempt: records.some((r) => r.wrongAttempts > 0),
      reading: {
        asked: steps.filter((s) => s.skill === 'literasi').length,
        firstTry: steps.filter((s, i) => s.skill === 'literasi' && !records[i].wrongAttempts && !records[i].hintLevel).length,
      },
    });
  };

  const move = (value: number, by: 1 | -1) => {
    if (solved) return;
    soundFX.playBlip(by > 0 ? 620 : 400, 0.03, 0.05);
    setGiven((g) => ({ ...g, [value]: Math.max(0, (g[value] ?? 0) + by) }));
  };

  const moveGood = (id: string, by: 1 | -1) => {
    if (solved) return;
    soundFX.playBlip(by > 0 ? 620 : 400, 0.03, 0.05);
    setBag((b) => ({ ...b, [id]: Math.max(0, (b[id] ?? 0) + by) }));
  };

  // Figures of this step, such as the receipt once the bag is filled
  const table = step.table ?? challenge.table;

  const maxBar = Math.max(1, ...(challenge.chart?.bars.map((b) => b.value) ?? []));
  const body = isIfp ? 'text-base sm:text-lg' : 'text-sm sm:text-[15px]';

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 bg-[#1C1411]/60 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 safe-pt safe-pb"
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="step-title"
        className={`step-panel w-full ${
          isIfp ? 'max-w-6xl p-6 sm:p-7' : 'max-w-3xl lg:max-w-5xl p-4 sm:p-6'
        } max-h-[94dvh] overflow-y-auto scroll-touch bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl text-[#2C1E18]`}
      >
        <div className="step-head flex items-start justify-between gap-3 pb-3 border-b border-[#E5D3B3]">
          <div>
            <p className={`${isIfp ? 'text-sm' : 'text-xs'} font-semibold text-[#B45309]`}>
              {challenge.chapterLabel} · {challenge.category} · Poin: +{pointsForSteps(records)}
            </p>
            <h2
              id="step-title"
              className={`font-display font-bold mt-0.5 ${isIfp ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'}`}
            >
              {challenge.stationTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Tantangan"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DFCDAE] hover:bg-[#F5ECD8] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Where we are in the job */}
        <ol className="step-list mt-3 flex gap-1.5" aria-label="Langkah pengerjaan">
          {steps.map((s, i) => {
            const done = i < index || (i === index && solved);
            return (
              <li
                key={s.title}
                aria-current={i === index ? 'step' : undefined}
                className={`flex-1 min-w-0 rounded-lg px-2 py-1.5 border text-[11px] sm:text-xs font-bold flex items-center gap-1.5 ${
                  done
                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                    : i === index
                    ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                    : 'bg-white border-[#E5D3B3] text-[#6D5647]'
                }`}
              >
                <span className="shrink-0 font-mono-num">
                  {done ? <Check className="w-3.5 h-3.5" /> : i + 1}
                </span>
                <span className={`truncate ${i === index ? '' : 'hidden sm:inline'}`}>{s.title}</span>
              </li>
            );
          })}
        </ol>

        {tip && index === 0 && <p className="mt-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/60 px-3 py-2 text-xs sm:text-sm font-medium text-[#92400E]">{tip}</p>}

        {/* Side by side on a laptop: the figures stay in view while answering */}
        <div className="step-cols lg:grid lg:grid-cols-2 lg:gap-5 lg:items-start">
        <div>
        <p className={`mt-3.5 leading-relaxed font-medium ${body}`}>{challenge.prompt}</p>

        {challenge.passage && !step.table && (
          <article className="mt-3 p-3.5 sm:p-4 rounded-xl bg-white border border-[#E5D3B3]">
            <h3 className="font-display font-bold text-base sm:text-lg leading-tight">{challenge.passage.title}</h3>
            <p className="text-xs text-[#6D5647] mt-0.5">{challenge.passage.byline}</p>
            {challenge.passage.paragraphs.map((p) => (
              <p key={p} className={`mt-2 leading-relaxed ${body}`}>{p}</p>
            ))}
          </article>
        )}

        {challenge.contextData.length > 0 && <dl className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
          {challenge.contextData.map((row) => (
            <div key={row.label} className="p-2.5 rounded-xl bg-white border border-[#E5D3B3]">
              <dt className="text-[11px] text-[#6D5647]">{row.label}</dt>
              <dd className="font-mono-num text-xs sm:text-sm font-bold mt-0.5">{row.value}</dd>
            </div>
          ))}
        </dl>}

        {table && (
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#E5D3B3] bg-white">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="bg-[#F5ECD8] text-[#3E2723]">
                <tr>
                  {table.head.map((h, i) => (
                    <th key={h} className={`px-3 py-2 font-bold ${i ? 'text-right' : ''}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE4D0]">
                {table.rows.map((cells) => (
                  <tr key={cells.join('|')}>
                    {cells.map((c, i) => (
                      <td key={i} className={`px-3 py-1.5 ${i ? 'text-right font-mono-num' : 'font-semibold'}`}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {challenge.chart && (
          <figure className="mt-3 p-3 rounded-xl bg-white border border-[#E5D3B3]">
            <figcaption className="text-xs font-bold text-[#3E2723]">{challenge.chart.title}</figcaption>
            <div className="mt-2 flex items-end gap-3 h-36 border-b-2 border-[#CBB695]">
              {challenge.chart.bars.map((b) => (
                <div key={b.label} className="flex-1 h-full flex flex-col justify-end items-center gap-1">
                  <span className="font-mono-num text-xs font-bold">{b.value}{challenge.chart!.unit}</span>
                  <div
                    className="w-full max-w-14 rounded-t-md bg-[#0F766E]"
                    style={{ height: `${(b.value / maxBar) * 78}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-3">
              {challenge.chart.bars.map((b) => (
                <span key={b.label} className="flex-1 text-center text-[11px] font-semibold text-[#5D473A]">{b.label}</span>
              ))}
            </div>
          </figure>
        )}

        {/* What has been worked out so far, since the next step needs it */}
        {index > 0 && (
          <div className="mt-3 p-3 rounded-xl bg-[#ECFDF5] border border-[#059669]/35">
            <p className="text-xs font-bold text-[#065F46] flex items-center gap-1.5">
              <NotebookPen className="w-3.5 h-3.5" /> Catatanmu
            </p>
            <ul className="mt-1 text-xs sm:text-sm text-[#064E3B] space-y-0.5">
              {steps.slice(0, index).map((s, i) => (
                <li key={s.title}>
                  <span className="font-mono-num font-bold">{i + 1}.</span> {s.explanation}
                </li>
              ))}
            </ul>
          </div>
        )}

        </div>
        <div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.form
            key={index}
            onSubmit={check}
            initial={reduceMotion ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: -24 }}
            transition={{ duration: 0.16 }}
            className="mt-4 p-3.5 sm:p-4 rounded-xl border-2 border-[#D97706]/60 bg-white"
          >
            <p className={`font-bold leading-relaxed ${body}`}>
              <span className="text-[#B45309]">Langkah {index + 1} dari {steps.length}.</span> {step.prompt}
            </p>

            {step.inputType === 'choice' && (
              <div className={`mt-3 grid grid-cols-1 gap-2 ${step.skill ? '' : 'sm:grid-cols-3'}`} role="radiogroup" aria-label={step.inputLabel}>
                {step.choices!.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={choice === o.id}
                    disabled={solved}
                    onClick={() => setChoice(o.id)}
                    className={`min-h-[52px] p-3 rounded-xl border text-left cursor-pointer ${
                      choice === o.id
                        ? 'bg-[#ECFDF5] border-[#0F766E] ring-1 ring-[#0F766E]'
                        : 'bg-[#FFFBF2] border-[#DFCDAE] hover:bg-[#FAF3E3]'
                    }`}
                  >
                    <span className="block text-sm font-bold">{o.label}</span>
                    {o.detail && <span className="block font-mono-num text-xs text-[#B45309] font-bold">{o.detail}</span>}
                  </button>
                ))}
              </div>
            )}

            {step.inputType === 'cash' && (
              <div className="mt-3">
                <p className="text-xs font-bold text-[#5D473A]">Laci uang (ketuk untuk mengambil)</p>
                <div className="cash-drawer mt-1.5 grid grid-cols-3 sm:grid-cols-7 lg:grid-cols-4 gap-2">
                  {step.drawer!.map(({ value, count }) => {
                    const left = count - (given[value] ?? 0);
                    return (
                      <button
                        key={value}
                        type="button"
                        disabled={left <= 0 || solved}
                        onClick={() => move(value, 1)}
                        aria-label={`Ambil ${formatRupiah(value)}, sisa ${left}`}
                        className={`min-h-[52px] rounded-lg border-2 px-1 font-mono-num font-extrabold text-xs sm:text-[13px] cursor-pointer active:scale-95 transition-transform disabled:opacity-35 disabled:cursor-not-allowed ${NOTE_STYLE[value]}`}
                      >
                        {formatRupiah(value).slice(2)}
                        <span className="block text-[10px] font-semibold">{left > 0 ? `sisa ${left}` : 'habis'}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 p-2.5 rounded-xl bg-[#F5ECD8] border border-[#DFCDAE]">
                  <p className="text-xs font-bold text-[#5D473A] flex justify-between gap-2">
                    <span>Uang di tanganmu (ketuk untuk mengembalikan)</span>
                    <span className="font-mono-num text-sm text-[#2C1E18]" aria-live="polite">{formatRupiah(handed)}</span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 min-h-[36px]">
                    {step.drawer!.flatMap(({ value }) =>
                      Array.from({ length: given[value] ?? 0 }, (_, i) => (
                        <button
                          key={`${value}-${i}`}
                          type="button"
                          disabled={solved}
                          onClick={() => move(value, -1)}
                          aria-label={`Kembalikan ${formatRupiah(value)}`}
                          className={`min-h-[36px] px-2.5 rounded-md border-2 font-mono-num font-bold text-xs cursor-pointer ${NOTE_STYLE[value]}`}
                        >
                          {formatRupiah(value).slice(2)}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {step.inputType === 'basket' && (
              <ShelfPicker items={step.shelf!} bag={bag} locked={solved} onMove={moveGood} />
            )}

            {step.inputType !== 'choice' && step.inputType !== 'cash' && step.inputType !== 'basket' && (
              <div className="mt-3">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="step-input" className={`font-bold text-[#5D473A] ${isIfp ? 'text-sm' : 'text-xs'}`}>
                    {step.inputLabel}
                  </label>
                  {!solved && (
                    <button
                      type="button"
                      onClick={() => setShowPad((v) => !v)}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#DFCDAE] bg-white hover:bg-[#F5ECD8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Keyboard className="w-3.5 h-3.5 text-[#D97706]" />
                      {showPad ? 'Tutup Papan Angka' : 'Papan Angka'}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="step-input"
                    ref={inputRef}
                    type="text"
                    autoComplete="off"
                    inputMode={showPad ? 'none' : 'decimal'}
                    disabled={solved}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={step.inputPlaceholder}
                    className={`w-full ${isIfp ? 'min-h-[54px] text-lg' : 'min-h-[46px] text-base'} pl-4 pr-24 rounded-xl bg-white border-2 border-[#CBB695] font-mono-num font-bold focus:outline-none focus:border-[#0F766E] disabled:bg-[#FAF5EB]`}
                  />
                  {step.unitSuffix && (
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#6D5647]">{step.unitSuffix}</span>
                  )}
                </div>
                {showPad && !solved && (
                  <NumberPad
                    large={isIfp}
                    onAppend={(t) => setText((v) => (v.length >= 16 ? v : v + t))}
                    onBackspace={() => setText((v) => v.slice(0, -1))}
                    onClear={() => setText('')}
                  />
                )}
              </div>
            )}

            {error && (
              <p role="alert" className="mt-3 p-2.5 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/40 text-sm text-[#991B1B] flex gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
              </p>
            )}
            {solved && (
              <p role="status" className="mt-3 p-2.5 rounded-lg bg-[#ECFDF5] border border-[#059669]/40 text-sm font-semibold text-[#065F46] flex gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> Tepat! {step.explanation}
              </p>
            )}

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
              {!solved && record.hintLevel < MAX_HINT_LEVEL ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playBlip(480, 0.05, 0.04);
                    note((r) => ({ ...r, hintLevel: hintLevelAfterRequest(r.hintLevel) }));
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#DFCDAE] bg-white hover:bg-[#FEF3C7] text-[#92400E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-4 h-4" />
                  {nextRequestRevealsAnswer(record.hintLevel)
                    ? 'Lihat Pembahasan (jawaban terlihat)'
                    : `Petunjuk Bu Rahma (${record.hintLevel}/3)`}
                </button>
              ) : (
                <span className="text-xs font-semibold text-[#6D5647]">
                  Nilai langkah ini: {pointsFor(record.hintLevel, record.wrongAttempts)}
                </span>
              )}
              {solved ? (
                <button
                  key="next"
                  ref={nextRef}
                  type="button"
                  onClick={next}
                  className="min-h-[46px] px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-bold text-sm cursor-pointer"
                >
                  {isLast ? `Selesai (+${pointsForSteps(records)} Poin)` : 'Lanjut ke langkah berikutnya'}
                </button>
              ) : (
                <button
                  key="check"
                  type="submit"
                  className="min-h-[46px] px-5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm cursor-pointer"
                >
                  {step.inputType === 'cash' ? 'Serahkan Kembalian' : step.inputType === 'basket' ? 'Bungkus Pesanan' : 'Periksa Jawaban'}
                </button>
              )}
            </div>
          </motion.form>
        </AnimatePresence>

        {record.hintLevel > 0 && !solved && (
          <div className="mt-3 p-3.5 rounded-xl bg-[#FEF3C7]/75 border border-[#F59E0B]/50 flex items-start gap-3">
            <CharacterPortrait characterId="bu_rahma" size={52} />
            <div className="flex-1 min-w-0 text-xs sm:text-sm space-y-1.5">
              <p className="font-bold text-[#92400E]">Bu Rahma · {HINT_TITLES[record.hintLevel]}</p>
              <p><span className="font-semibold">Konsep:</span> {step.hints.konsep}</p>
              {record.hintLevel >= 2 && (
                <p><span className="font-semibold">Langkah:</span> {step.hints.langkah}</p>
              )}
              {record.hintLevel >= 3 && (
                <p className="text-[#065F46] font-medium"><span className="font-bold">Pembahasan:</span> {step.hints.pembahasan}</p>
              )}
            </div>
          </div>
        )}
        </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

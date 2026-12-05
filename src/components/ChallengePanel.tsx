import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Delete,
  Keyboard,
  Lightbulb,
  X,
} from 'lucide-react';
import { ChallengeData, NumeracyCategory, ResolvedDevice } from '../types/game';
import {
  MAX_HINT_LEVEL,
  hintLevelAfterRequest,
  hintLevelAfterWrongAnswer,
  nextRequestRevealsAnswer,
} from '../utils/hints';
import { soundFX } from '../utils/sound';
import { formatRupiah, parseNumericInput } from '../utils/storage';
import { CharacterPortrait } from './CharacterPortrait';

export interface ChallengeOutcomeMeta {
  category: NumeracyCategory;
  pointsEarned: number;
  hintsUsed: number;
  hadWrongAttempt: boolean;
}

interface ChallengePanelProps {
  challenge: ChallengeData | null;
  displayDevice?: ResolvedDevice;
  onChallengeComplete: (benar: boolean, meta?: ChallengeOutcomeMeta) => void;
  onWrongAttempt?: (challenge: ChallengeData) => void;
  onClose: () => void;
}

const HINT_TITLES = [
  '',
  'Petunjuk 1 · Konsep Dasar (-20 Poin)',
  'Petunjuk 2 · Langkah Pengerjaan (-20 Poin)',
  'Petunjuk 3 · Pembahasan Lengkap (-30 Poin)',
];

export function ChallengePanel({
  challenge,
  displayDevice = 'desktop',
  onChallengeComplete,
  onWrongAttempt,
  onClose,
}: ChallengePanelProps) {
  const isIfp = displayDevice === 'ifp';
  const isTouchDevice =
    displayDevice === 'ifp' || displayDevice === 'tablet';
  const shouldReduceMotion = useReducedMotion();

  const [answerText, setAnswerText] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [showKeypad, setShowKeypad] = useState(isTouchDevice);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    setAnswerText('');
    setSelectedChoice(null);
    setHintLevel(0);
    setWrongAttempts(0);
    setFeedback(null);
    setShowKeypad(displayDevice === 'ifp' || displayDevice === 'tablet');
  }, [challenge?.id, displayDevice]);

  const isPriceBoard = challenge?.stationKind === 'papan_harga';

  const handlePadAppend = (token: string) => {
    if (feedback?.ok) return;
    soundFX.playBlip(540, 0.03, 0.04);
    setAnswerText((prev) => (prev.length >= 16 ? prev : prev + token));
  };

  const handlePadBackspace = () => {
    if (feedback?.ok) return;
    soundFX.playBlip(420, 0.03, 0.03);
    setAnswerText((prev) => prev.slice(0, -1));
  };

  const handlePadClear = () => {
    if (feedback?.ok) return;
    soundFX.playBlip(360, 0.03, 0.03);
    setAnswerText('');
  };

  const potentialPoints = challenge
    ? Math.max(
        20,
        100 -
          (hintLevel === 1 ? 20 : hintLevel === 2 ? 40 : hintLevel === 3 ? 70 : 0) -
          wrongAttempts * 10
      )
    : 100;

  const handleRequestHint = () => {
    if (hintLevel < MAX_HINT_LEVEL) {
      soundFX.playBlip(480, 0.05, 0.04);
      setHintLevel((h) => hintLevelAfterRequest(h));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge || feedback?.ok) return;

    // 1. Validate choice if required (Promo trap or Bab 4 wrong row)
    if (challenge.expectedChoiceId && !selectedChoice) {
      soundFX.playError();
      setFeedback({
        ok: false,
        message: challenge.compareOptions
          ? 'Pilih dulu salah satu paket yang menurutmu paling murah per buah.'
          : 'Klik dulu baris di Buku Kas yang catatannya tidak sesuai dengan grafik!',
      });
      return;
    }

    // 2. Parse typed numeric answer
    const parsed = parseNumericInput(answerText, challenge.inputType);
    if (parsed === null) {
      soundFX.playError();
      setFeedback({
        ok: false,
        message:
          challenge.inputType === 'currency'
            ? 'Masukkan angka yang valid (contoh: 15000, 15.000, atau Rp15.000).'
            : 'Masukkan angka yang valid terlebih dahulu.',
      });
      return;
    }

    const choiceCorrect =
      !challenge.expectedChoiceId ||
      selectedChoice === challenge.expectedChoiceId;
    const numberCorrect = Math.abs(parsed - challenge.expectedAnswer) < 0.01;

    if (choiceCorrect && numberCorrect) {
      soundFX.playSuccess();
      setFeedback({
        ok: true,
        message: challenge.explanationCorrect,
      });
      return;
    }

    // Wrong answer: trigger penalty callback & unlock progressive Bu Rahma hint
    soundFX.playError();
    setWrongAttempts((w) => w + 1);
    onWrongAttempt?.(challenge);

    let specificMsg = 'Jawaban belum tepat. Perhatikan petunjuk Bu Rahma di bawah!';
    if (!choiceCorrect && numberCorrect) {
      specificMsg = challenge.compareOptions
        ? 'Hitungan angka satuannya sudah benar, tetapi pilihan paket yang kamu klik masih yang jebakan!'
        : 'Persentasenya benar, tetapi baris hari yang salah di Buku Kas belum tepat!';
    } else if (choiceCorrect && !numberCorrect) {
      specificMsg =
        'Pilihanmu sudah tepat! Sekarang periksa kembali hitungan angkanya menggunakan petunjuk Bu Rahma.';
    }

    setHintLevel((h) => hintLevelAfterWrongAnswer(h));
    setFeedback({
      ok: false,
      message: specificMsg,
    });
  };

  const handleConfirmNext = () => {
    if (!challenge) return;
    onChallengeComplete(true, {
      category: challenge.category,
      pointsEarned: potentialPoints,
      hintsUsed: hintLevel,
      hadWrongAttempt: wrongAttempts > 0,
    });
  };

  const renderBab4LedgerAndChart = () => {
    if (!challenge?.ledgerRows) return null;
    const maxSale = Math.max(
      ...challenge.ledgerRows.map((r) => Math.max(r.actualSales, r.recordedIncome)),
      1
    );

    return (
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Buku Kas Table */}
        <div className="p-3 rounded-xl bg-white border border-[#E5D3B3]">
          <p className="text-xs font-bold text-[#3E2723] mb-2">
            Buku Kas Sari (Klik baris yang salah!)
          </p>
          <div className="space-y-1.5">
            {challenge.ledgerRows.map((row) => {
              const active = selectedChoice === row.day;
              return (
                <button
                  key={row.day}
                  type="button"
                  onClick={() => !feedback?.ok && setSelectedChoice(row.day)}
                  className={`w-full px-3 py-2 rounded-lg border text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FEF3C7] border-[#D97706] ring-1 ring-[#D97706]'
                      : 'bg-[#FAF5EB] border-[#E5D3B3] hover:bg-[#F5ECD8]'
                  }`}
                >
                  <span className="font-bold text-[#2C1E18]">{row.day}</span>
                  <span className="font-mono-num font-bold text-[#0F766E]">
                    {formatRupiah(row.recordedIncome)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SVG Bar Chart of Actual Sales */}
        <div className="p-3 rounded-xl bg-white border border-[#E5D3B3]">
          <p className="text-xs font-bold text-[#3E2723] mb-2">
            Grafik Penjualan Asli (Sesuai Nota)
          </p>
          <svg
            viewBox="0 0 260 150"
            className="w-full h-36"
            role="img"
            aria-label="Grafik Batang Penjualan Asli"
          >
            <line
              x1="14"
              y1="122"
              x2="248"
              y2="122"
              stroke="#CBB695"
              strokeWidth="1.5"
            />
            {challenge.ledgerRows.map((row, idx) => {
              const barW = 36;
              const gap = 20;
              const x = 24 + idx * (barW + gap);
              const barH = Math.round((row.actualSales / maxSale) * 84);
              const y = 122 - barH;
              return (
                <g key={row.day}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx="4"
                    fill="#0F766E"
                  />
                  <text
                    x={x + barW / 2}
                    y={y - 5}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#2C1E18"
                  >
                    {Math.round(row.actualSales / 1000)}rb
                  </text>
                  <text
                    x={x + barW / 2}
                    y="138"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#5D473A"
                  >
                    {row.day.slice(0, 3)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  };

  const renderBab6ShuTable = () => {
    if (!challenge?.shuTable) return null;
    const { members, totalModal, totalUsaha, targetMember } = challenge.shuTable;
    return (
      <div className="mt-4 overflow-x-auto rounded-xl border border-[#E5D3B3] bg-white">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#F5ECD8] text-[#3E2723]">
            <tr>
              <th className="px-3 py-2 font-bold">Anggota</th>
              <th className="px-3 py-2 font-bold text-right">
                Simpanan (Modal)
              </th>
              <th className="px-3 py-2 font-bold text-right">
                Belanja (Usaha)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE4D0]">
            {members.map((m) => {
              const isTarget = m.name === targetMember;
              return (
                <tr
                  key={m.name}
                  className={isTarget ? 'bg-[#FEF3C7]/70 font-bold' : ''}
                >
                  <td className="px-3 py-2 text-[#2C1E18]">
                    {m.name} {isTarget ? '(Target Hitung)' : ''}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-num text-[#2C1E18]">
                    {formatRupiah(m.simpanan)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-num text-[#0F766E]">
                    {formatRupiah(m.belanja)}
                  </td>
                </tr>
              );
            })}
            <tr className="bg-[#FAF5EB] font-bold border-t border-[#CBB695]">
              <td className="px-3 py-2">TOTAL (5 Anggota)</td>
              <td className="px-3 py-2 text-right font-mono-num">
                {formatRupiah(totalModal)}
              </td>
              <td className="px-3 py-2 text-right font-mono-num">
                {formatRupiah(totalUsaha)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <AnimatePresence mode="wait">
      {challenge && (
        <motion.div
          key={challenge.id}
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
          className="fixed inset-0 z-50 bg-[#1C1411]/75 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 safe-pt safe-pb"
        >
          <motion.div
            initial={
              shouldReduceMotion
                ? false
                : isPriceBoard
                ? { opacity: 0, scale: 0.9, y: 22, rotateX: 11 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0, rotateX: 0 }
            }
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : isPriceBoard
                ? { opacity: 0, scale: 0.93, y: 14, rotateX: -6 }
                : { opacity: 0, scale: 0.97, y: 8 }
            }
            transition={{
              duration: shouldReduceMotion ? 0 : isPriceBoard ? 0.28 : 0.2,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={
              isPriceBoard && !shouldReduceMotion
                ? { transformPerspective: 1000 }
                : undefined
            }
            className={`w-full ${
              isIfp ? 'max-w-4xl p-6 sm:p-7' : 'max-w-2xl p-4 sm:p-6'
            } max-h-[92dvh] overflow-y-auto scroll-touch bg-[#FFFBF2] border-2 ${
              isPriceBoard ? 'border-[#5D4037]' : 'border-[#3E2723]'
            } rounded-2xl shadow-2xl text-[#2C1E18]`}
          >
            {/* Header (Wooden Chalkboard styling for Papan Harga) */}
            <div
              className={`flex items-start justify-between gap-3 ${
                isPriceBoard
                  ? '-mx-4 -mt-4 sm:-mx-6 sm:-mt-6 px-4 py-4 sm:px-6 sm:py-4.5 mb-4 bg-[#1F3A2E] text-[#FFFBF2] border-b-4 border-[#8D6E63]'
                  : 'pb-3.5 border-b border-[#E5D3B3]'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`${
                    isIfp ? 'w-12 h-12' : 'w-10 h-10'
                  } rounded-xl ${
                    isPriceBoard
                      ? 'bg-[#2C4F3F] border border-amber-300/40'
                      : 'bg-[#FEF3C7] border border-[#F59E0B]/50'
                  } flex items-center justify-center shrink-0`}
                >
                  <Calculator
                    className={`${isIfp ? 'w-6 h-6' : 'w-5 h-5'} ${
                      isPriceBoard ? 'text-amber-300' : 'text-[#B45309]'
                    }`}
                  />
                </div>
                <div>
                  <p
                    className={`${isIfp ? 'text-sm' : 'text-xs'} font-semibold ${
                      isPriceBoard ? 'text-amber-200' : 'text-[#B45309]'
                    }`}
                  >
                    {challenge.chapterLabel} · Kategori: {challenge.category} · Poin: +{potentialPoints}
                  </p>
                  <h2
                    className={`font-display ${
                      isIfp ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                    } font-bold ${
                      isPriceBoard ? 'text-[#FFFBF2]' : 'text-[#2C1E18]'
                    } mt-0.5`}
                  >
                    {challenge.stationTitle}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center cursor-pointer shrink-0 ${
                  isPriceBoard
                    ? 'border-[#FFFBF2]/30 hover:bg-[#2C4F3F] text-[#FFFBF2]'
                    : 'border-[#DFCDAE] hover:bg-[#F5ECD8] text-[#2C1E18]'
                }`}
                aria-label="Tutup Tantangan"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Context Data Strip */}
            <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
              {challenge.contextData.map((row, idx) => (
                <motion.div
                  key={row.label}
                  initial={
                    shouldReduceMotion || !isPriceBoard
                      ? false
                      : { opacity: 0, y: 10, scale: 0.96 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.22,
                    delay: shouldReduceMotion || !isPriceBoard ? 0 : 0.06 + idx * 0.045,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`p-2.5 rounded-xl border ${
                    isPriceBoard
                      ? 'bg-[#FFFDF7] border-[#CBB695] shadow-xs'
                      : 'bg-white border-[#E5D3B3]'
                  }`}
                >
                  <span className="block text-[11px] text-[#6D5647]">
                    {row.label}
                  </span>
                  <span className="block font-mono-num text-xs sm:text-sm font-bold text-[#2C1E18] mt-0.5">
                    {row.value}
                  </span>
                </motion.div>
              ))}
            </div>

        {/* Optional Promo Comparison Cards */}
        {challenge.compareOptions && (
          <div className="mt-4">
            <p className="text-xs sm:text-sm font-bold text-[#3E2723] mb-2">
              {challenge.comparePrompt}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {challenge.compareOptions.map((opt) => {
                const picked = selectedChoice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => !feedback?.ok && setSelectedChoice(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      picked
                        ? 'bg-[#ECFDF5] border-[#0F766E] ring-1 ring-[#0F766E]'
                        : 'bg-white border-[#DFCDAE] hover:bg-[#FAF3E3]'
                    }`}
                  >
                    <span className="block text-sm font-bold text-[#2C1E18]">
                      {opt.title}
                    </span>
                    <span className="block text-xs text-[#6D5647] mt-0.5">
                      {opt.packDescription}
                    </span>
                    <span className="block font-mono-num text-sm font-bold text-[#B45309] mt-1.5">
                      {formatRupiah(opt.packPrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Bab 4 Ledger + Bar Chart */}
        {challenge.ledgerRows && (
          <div className="mt-2">
            {challenge.ledgerQuestionPrompt && (
              <p className="mt-3 text-xs sm:text-sm font-bold text-[#3E2723]">
                {challenge.ledgerQuestionPrompt}
              </p>
            )}
            {renderBab4LedgerAndChart()}
          </div>
        )}

        {/* Bab 6 Proportional SHU Table */}
        {renderBab6ShuTable()}

        {/* Main Prompt */}
        <p
          className={`mt-4 leading-relaxed font-semibold text-[#2C1E18] ${
            isIfp ? 'text-base sm:text-lg' : 'text-sm sm:text-[15px]'
          }`}
        >
          {challenge.prompt}
        </p>

        {/* Student Typed Input Form + Optional Touch Digit Pad */}
        <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="numeracy-input"
                className={`block font-bold text-[#5D473A] ${
                  isIfp ? 'text-sm' : 'text-xs'
                }`}
              >
                {challenge.inputLabel}
              </label>
              {!feedback?.ok && (
                <button
                  type="button"
                  onClick={() => setShowKeypad((v) => !v)}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#DFCDAE] bg-white hover:bg-[#F5ECD8] text-xs font-semibold text-[#3E2723] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Keyboard className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>{showKeypad ? 'Tutup Papan Angka' : 'Papan Angka'}</span>
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <input
                  id="numeracy-input"
                  type="text"
                  inputMode={showKeypad ? 'none' : 'numeric'}
                  disabled={Boolean(feedback?.ok)}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder={challenge.inputPlaceholder}
                  className={`w-full ${
                    isIfp ? 'min-h-[54px] text-lg' : 'min-h-[46px] text-base'
                  } px-4 py-2.5 rounded-xl bg-white border-2 border-[#CBB695] font-mono-num font-bold text-[#2C1E18] focus:outline-none focus:border-[#0F766E] disabled:bg-[#FAF5EB]`}
                />
                {challenge.unitSuffix && (
                  <span
                    className={`absolute right-3.5 top-1/2 -translate-y-1/2 font-mono-num font-bold text-[#6D5647] ${
                      isIfp ? 'text-base' : 'text-sm'
                    }`}
                  >
                    {challenge.unitSuffix}
                  </span>
                )}
              </div>

              {!feedback?.ok && (
                <button
                  type="submit"
                  className={`${
                    isIfp ? 'min-h-[54px] px-6 text-base' : 'min-h-[46px] px-5 text-sm'
                  } py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] active:scale-[0.99] text-white font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0`}
                >
                  Periksa Jawaban
                </button>
              )}
            </div>

            {/* Digit-Only Touch Keypad for Smartboards, Tablets & Phones (No Math Operators) */}
            {showKeypad && !feedback?.ok && (
              <div
                className="mt-3 p-2.5 rounded-xl bg-[#F5ECD8] border border-[#DFCDAE]"
                aria-label="Papan Angka Sentuh"
              >
                <div className="grid grid-cols-4 gap-2">
                  {['1', '2', '3'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handlePadAppend(d)}
                      className={`${
                        isIfp ? 'min-h-[54px] text-xl' : 'min-h-[46px] text-lg'
                      } rounded-xl bg-white hover:bg-[#FEF3C7] active:scale-95 border border-[#CBB695] font-mono-num font-bold text-[#2C1E18] cursor-pointer transition-transform`}
                    >
                      {d}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handlePadBackspace}
                    className={`${
                      isIfp ? 'min-h-[54px] text-sm' : 'min-h-[46px] text-xs'
                    } rounded-xl bg-[#FFFBF2] hover:bg-[#FEE2E2] active:scale-95 border border-[#CBB695] font-bold text-[#991B1B] inline-flex items-center justify-center gap-1 cursor-pointer transition-transform`}
                    aria-label="Hapus Satu Angka"
                  >
                    <Delete className="w-4 h-4" />
                    <span>Hapus</span>
                  </button>

                  {['4', '5', '6'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handlePadAppend(d)}
                      className={`${
                        isIfp ? 'min-h-[54px] text-xl' : 'min-h-[46px] text-lg'
                      } rounded-xl bg-white hover:bg-[#FEF3C7] active:scale-95 border border-[#CBB695] font-mono-num font-bold text-[#2C1E18] cursor-pointer transition-transform`}
                    >
                      {d}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handlePadClear}
                    className={`${
                      isIfp ? 'min-h-[54px] text-sm' : 'min-h-[46px] text-xs'
                    } rounded-xl bg-[#FFFBF2] hover:bg-[#F5ECD8] active:scale-95 border border-[#CBB695] font-bold text-[#5D473A] cursor-pointer transition-transform`}
                  >
                    Bersih
                  </button>

                  {['7', '8', '9'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handlePadAppend(d)}
                      className={`${
                        isIfp ? 'min-h-[54px] text-xl' : 'min-h-[46px] text-lg'
                      } rounded-xl bg-white hover:bg-[#FEF3C7] active:scale-95 border border-[#CBB695] font-mono-num font-bold text-[#2C1E18] cursor-pointer transition-transform`}
                    >
                      {d}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handlePadAppend('000')}
                    className={`${
                      isIfp ? 'min-h-[54px] text-lg' : 'min-h-[46px] text-sm'
                    } rounded-xl bg-white hover:bg-[#FEF3C7] active:scale-95 border border-[#CBB695] font-mono-num font-bold text-[#0F766E] cursor-pointer transition-transform`}
                  >
                    000
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePadAppend('.')}
                    className={`${
                      isIfp ? 'min-h-[54px] text-xl' : 'min-h-[46px] text-lg'
                    } rounded-xl bg-white hover:bg-[#FEF3C7] active:scale-95 border border-[#CBB695] font-mono-num font-bold text-[#2C1E18] cursor-pointer transition-transform`}
                  >
                    .
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePadAppend('0')}
                    className={`col-span-2 ${
                      isIfp ? 'min-h-[54px] text-xl' : 'min-h-[46px] text-lg'
                    } rounded-xl bg-white hover:bg-[#FEF3C7] active:scale-95 border border-[#CBB695] font-mono-num font-bold text-[#2C1E18] cursor-pointer transition-transform`}
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePadAppend(',')}
                    className={`${
                      isIfp ? 'min-h-[54px] text-xl' : 'min-h-[46px] text-lg'
                    } rounded-xl bg-white hover:bg-[#FEF3C7] active:scale-95 border border-[#CBB695] font-mono-num font-bold text-[#2C1E18] cursor-pointer transition-transform`}
                  >
                    ,
                  </button>
                </div>
              </div>
            )}

            {challenge.inputType === 'currency' && (
              <p className="text-[11px] text-[#8C715D] mt-1">
                Kamu bisa menulis 15000, 15.000, atau Rp15.000. Hitung mandiri tanpa kalkulator otomatis ya!
              </p>
            )}
          </div>
        </form>

        {/* Progressive Hint from Bu Rahma */}
        {hintLevel > 0 && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#FEF3C7]/75 border border-[#F59E0B]/50 flex items-start gap-3">
            <CharacterPortrait characterId="bu_rahma" size={52} />
            <div className="flex-1 min-w-0 text-xs sm:text-sm space-y-1.5">
              <p className="font-bold text-[#92400E]">
                Bu Rahma · {HINT_TITLES[hintLevel]}
              </p>
              <p className="text-[#2C1E18]">
                <span className="font-semibold">Konsep:</span>{' '}
                {challenge.hints.konsep}
              </p>
              {hintLevel >= 2 && (
                <p className="text-[#2C1E18]">
                  <span className="font-semibold">Langkah:</span>{' '}
                  {challenge.hints.langkah}
                </p>
              )}
              {hintLevel >= 3 && (
                <p className="text-[#065F46] font-medium">
                  <span className="font-bold">Pembahasan:</span>{' '}
                  {challenge.hints.pembahasan}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Result Feedback */}
        {feedback && (
          <div
            className={`mt-4 p-3.5 rounded-xl border text-sm flex items-start gap-2.5 ${
              feedback.ok
                ? 'bg-[#ECFDF5] border-[#059669]/40 text-[#065F46]'
                : 'bg-[#FEF2F2] border-[#DC2626]/40 text-[#991B1B]'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold">
                {feedback.ok ? 'Jawaban Tepat!' : 'Belum Tepat'}
              </p>
              <p className="mt-0.5 leading-relaxed">{feedback.message}</p>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {!feedback?.ok && hintLevel < MAX_HINT_LEVEL ? (
            <button
              type="button"
              onClick={handleRequestHint}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#DFCDAE] bg-white hover:bg-[#FEF3C7] text-[#92400E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Lightbulb className="w-4 h-4" />
              <span>
                {nextRequestRevealsAnswer(hintLevel)
                  ? 'Lihat Pembahasan Lengkap (jawaban terlihat · poin turun)'
                  : `Petunjuk Bu Rahma (${hintLevel}/3 · Mengurangi Poin)`}
              </span>
            </button>
          ) : (
            <span />
          )}

          {feedback?.ok ? (
            <button
              type="button"
              onClick={handleConfirmNext}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Selesaikan & Lanjut (+{potentialPoints} Poin)
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#CBB695] hover:bg-[#F5ECD8] text-[#3E2723] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Kembali ke Dunia
            </button>
          )}
        </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

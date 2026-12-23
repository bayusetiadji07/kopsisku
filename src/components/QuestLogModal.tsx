import { useState } from 'react';
import { CheckCircle2, ChevronDown, Circle, Download, Star, X } from 'lucide-react';
import { CHAPTER_TITLES, STORY_STEPS } from '../data/storyData';
import {
  ChapterNumber,
  GameSaveState,
  NumeracyCategory,
  QuestStep,
  ResolvedDevice,
} from '../types/game';
import { BonusLog, BonusMission, bonusDone } from '../utils/bonus';
import { STORIES, Story, StoryLog, partsDone, storiesTold } from '../utils/cerita';
import { Conduct, decided } from '../utils/conduct';
import { DREAMS, Fund, dreamById } from '../utils/impian';
import { Practice, dueOn, isMastered } from '../utils/latihan';
import { Nilai } from '../utils/incidents';
import { SPRINTS, SprintLog } from '../utils/sprint';
import { downloadRekapCSV, formatRupiah } from '../utils/storage';
import { BonusList } from './BonusList';
import { LatihanPanel } from './LatihanPanel';
import { StoryList } from './StoryList';

export type QuestTab = 'misi' | 'bonus' | 'latihan' | 'rekap';

interface QuestLogModalProps {
  open: boolean;
  tab: QuestTab;
  onTab: (tab: QuestTab) => void;
  onClose: () => void;
  save: GameSaveState;
  activeStep: QuestStep | null;
  literasi: { asked: number; firstTry: number };
  bonus: BonusLog;
  conduct: Conduct;
  sprints: SprintLog;
  fund: Fund;
  stories: StoryLog;
  practice: Practice;
  onDrill: (key: string, category: NumeracyCategory) => void;
  onGuideBonus: (m: BonusMission) => void;
  onDropBonus: () => void;
  onGuideStory: (s: Story) => void;
  displayDevice?: ResolvedDevice;
}

const NILAI_LOOK: Record<Nilai, { label: string; tone: string }> = {
  baik: { label: 'Tepat', tone: 'bg-[#ECFDF5] text-[#065F46]' },
  cukup: { label: 'Bisa lebih baik', tone: 'bg-[#FEF3C7] text-[#92400E]' },
  kurang: { label: 'Perlu dipikirkan', tone: 'bg-[#FEF2F2] text-[#991B1B]' },
};

const CATEGORIES: NumeracyCategory[] = [
  'Bilangan',
  'Konversi Satuan',
  'Persentase',
  'Data',
  'Proporsi',
];

export function QuestLogModal({
  open,
  tab,
  onTab,
  onClose,
  save,
  activeStep,
  literasi,
  bonus,
  conduct,
  sprints,
  fund,
  stories,
  practice,
  onDrill,
  onGuideBonus,
  onDropBonus,
  onGuideStory,
  displayDevice = 'desktop',
}: QuestLogModalProps) {
  const [openChapter, setOpenChapter] = useState<ChapterNumber | null>(null);

  if (!open) return null;

  const isIfp = displayDevice === 'ifp';
  const shownChapter = openChapter ?? save.chapter;

  const {
    chapter,
    stepIndex,
    storyCompleted,
    cash,
    stock,
    pricesSet,
    challengesSolved,
    satisfaction,
    numeracyPoints,
    categoryStats,
  } = save;

  const avgStock = Math.round(
    (stock.alatTulis + stock.snack + stock.atribut) / 3
  );
  const koperasiStatus = storyCompleted
    ? 'Sehat & Juara'
    : chapter >= 4
    ? 'Membaik Pesat'
    : chapter >= 2
    ? 'Mulai Stabil'
    : 'Kritis (Butuh Stok)';

  return (
    <div className="fixed inset-0 z-40 bg-[#1C1411]/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 safe-pt safe-pb">
      <div
        className={`w-full ${
          isIfp ? 'max-w-4xl p-6 sm:p-7' : 'max-w-2xl p-4 sm:p-6'
        } max-h-[90dvh] overflow-y-auto scroll-touch bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl text-[#2C1E18]`}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E5D3B3]">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold">
              Buku Misi
            </h2>
            <p className="text-xs sm:text-sm text-[#6D5647] mt-0.5">
              {save.profile.name} · Kelas {save.profile.gradeLevel} · Skor:{' '}
              <span className="font-mono-num font-bold text-[#1E3A8A]">
                {numeracyPoints}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DFCDAE] hover:bg-[#F5ECD8] flex items-center justify-center cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="mt-4 flex items-center gap-1.5 p-1 bg-[#F5ECD8] rounded-xl border border-[#E5D3B3]">
          {([['misi', 'Misi Wajib'], ['bonus', 'Misi Bonus'], ['latihan', 'Latihan'], ['rekap', 'Rekap']] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => onTab(id)}
              className={`flex-1 min-h-[40px] px-2 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                tab === id ? 'bg-white text-[#2C1E18] shadow-sm' : 'text-[#6D5647] hover:text-[#2C1E18]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'bonus' ? (
          <>
            <StoryList log={stories} save={save} onGuide={onGuideStory} />
            <h3 className="mt-6 -mb-3 font-display font-bold">Bantuan Sekali Jalan</h3>
            <BonusList log={bonus} save={save} onGuide={onGuideBonus} onDrop={onDropBonus} />
          </>
        ) : tab === 'latihan' ? (
          <LatihanPanel practice={practice} save={save} onDrill={onDrill} />
        ) : tab === 'misi' ? (
          <>
            {/* Active Objective */}
            <div className="mt-4 p-4 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40">
              <p className="text-xs font-semibold text-[#92400E]">
                {storyCompleted ? 'Status Cerita' : activeStep?.chapterTitle}
              </p>
              <p className="font-display text-base sm:text-lg font-bold text-[#2C1E18] mt-1">
                {storyCompleted
                  ? 'Seluruh 6 Bab Cerita Selesai!'
                  : activeStep?.objective}
              </p>
              <p className="text-sm text-[#5D473A] mt-1">
                {storyCompleted
                  ? 'Kamu dapat terus melayani antrean istirahat, menghadapi kejadian acak, atau mengunduh Rekap CSV di tab sebelah.'
                  : activeStep?.hint}
              </p>
            </div>

            {/* Koperasi Health Metrics */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-white border border-[#E5D3B3]">
                <p className="text-xs text-[#6D5647]">Kas Koperasi</p>
                <p className="font-mono-num text-sm sm:text-base font-bold text-[#0F766E] mt-1">
                  {formatRupiah(cash)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#E5D3B3]">
                <p className="text-xs text-[#6D5647]">Kepuasan Siswa</p>
                <p className="font-mono-num text-sm sm:text-base font-bold text-[#B45309] mt-1 inline-flex items-center gap-1">
                  <Star className="w-4 h-4 fill-[#F59E0B] text-[#D97706]" />
                  <span>{satisfaction.toFixed(1)} / 5.0</span>
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#E5D3B3]">
                <p className="text-xs text-[#6D5647]">Rata-rata Stok</p>
                <p className="font-mono-num text-sm sm:text-base font-bold text-[#2C1E18] mt-1">
                  {avgStock}% · {pricesSet ? 'Harga Ada' : 'Belum Harga'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#E5D3B3]">
                <p className="text-xs text-[#6D5647]">Kondisi</p>
                <p className="text-sm font-bold text-[#B45309] mt-1">
                  {koperasiStatus}
                </p>
              </div>
            </div>

            {/* 6 Chapters Overview */}
            <div className="mt-5">
              <h3 className="text-sm font-bold text-[#3E2723] mb-2">
                Daftar Bab Cerita ({challengesSolved} tantangan selesai)
              </h3>
              <div className="space-y-2">
                {([1, 2, 3, 4, 5, 6] as ChapterNumber[]).map((num) => {
                  const isDone = storyCompleted || num < chapter;
                  const isCurrent = !storyCompleted && num === chapter;
                  const locked = !isDone && !isCurrent;
                  const steps = STORY_STEPS.map((s, i) => ({ s, i })).filter(({ s }) => s.chapter === num);
                  const passed = isDone ? steps.length : isCurrent ? steps.filter(({ i }) => i < stepIndex).length : 0;
                  const open = !locked && shownChapter === num;
                  return (
                    <div
                      key={num}
                      className={`rounded-xl border text-sm ${
                        isCurrent ? 'bg-[#ECFDF5] border-[#0F766E]' : isDone ? 'bg-white border-[#E5D3B3]' : 'bg-[#FAF5EB] border-[#E5D3B3]/70'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={locked}
                        aria-expanded={open}
                        onClick={() => setOpenChapter(num)}
                        className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2 text-left ${
                          locked ? 'text-[#755D4C]' : 'cursor-pointer'
                        } ${isCurrent ? 'font-semibold text-[#064E3B]' : ''}`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-[#0F766E]' : 'text-[#CBB695]'}`} aria-hidden="true" />
                        )}
                        <span className="flex-1">{CHAPTER_TITLES[num]}</span>
                        <span className="text-xs whitespace-nowrap">{locked ? `${steps.length} misi` : `${passed}/${steps.length} misi`}</span>
                        {!locked && <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />}
                      </button>
                      {open && (
                        <ol className="px-3.5 pb-3 space-y-1.5">
                          {steps.map(({ s, i }) => {
                            const done = isDone || i < stepIndex;
                            const now = !storyCompleted && i === stepIndex;
                            return (
                              <li key={s.id} className={`flex items-start gap-2 ${now ? 'font-bold text-[#064E3B]' : done ? 'text-[#6D5647]' : 'text-[#5D473A]'}`}>
                                {done ? (
                                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#0F766E]" aria-label="Selesai" />
                                ) : (
                                  <Circle className={`w-4 h-4 mt-0.5 shrink-0 ${now ? 'text-[#D97706]' : 'text-[#CBB695]'}`} aria-label={now ? 'Sekarang' : 'Belum'} />
                                )}
                                <span>{s.objective}</span>
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white border border-[#E5D3B3]">
              <div>
                <p className="text-xs text-[#6D5647]">Ringkasan Skor Numerasi</p>
                <p className="font-mono-num text-xl font-bold text-[#1E3A8A]">
                  {numeracyPoints} Poin · {challengesSolved} Soal Tuntas
                </p>
              </div>
              <button
                type="button"
                onClick={() => downloadRekapCSV(save, literasi, { baik: conduct.count.baik, semua: decided(conduct) })}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Rekap (CSV)</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E5D3B3] bg-white">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-[#F5ECD8] text-[#3E2723]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-bold">Kategori</th>
                    <th className="px-3.5 py-2.5 font-bold text-right">Benar</th>
                    <th className="px-3.5 py-2.5 font-bold text-right">Percobaan</th>
                    <th className="px-3.5 py-2.5 font-bold text-right">Akurasi</th>
                    <th className="px-3.5 py-2.5 font-bold text-right">Skor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE4D0]">
                  {CATEGORIES.map((cat) => {
                    const st = categoryStats[cat];
                    const acc =
                      st.attempts > 0
                        ? Math.round((st.correct / st.attempts) * 100)
                        : 0;
                    return (
                      <tr key={cat}>
                        <td className="px-3.5 py-2.5 font-semibold text-[#2C1E18]">
                          {cat}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono-num">
                          {st.correct}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono-num text-[#6D5647]">
                          {st.attempts}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono-num text-[#0F766E] font-bold">
                          {acc}%
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono-num font-bold text-[#1E3A8A]">
                          {st.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <section className="p-4 rounded-xl bg-white border border-[#E5D3B3]">
              <h3 className="text-sm font-bold">Rekor Hitung Cepat</h3>
              {sprints.rounds === 0 ? (
                <p className="mt-1 text-sm text-[#6D5647]">Belum pernah main. Papannya ada di halaman, di sebelah koperasi.</p>
              ) : (
                <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
                  {SPRINTS.map((s) => (
                    <div key={s.id} className="rounded-lg bg-[#FAF5EB] px-1.5 py-2">
                      <dt className="text-xs text-[#5D473A]">{s.title}</dt>
                      <dd className="font-mono-num text-lg font-bold text-[#0F766E]">{sprints.best[s.id] ?? '-'}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            <section className="p-4 rounded-xl bg-white border border-[#E5D3B3]">
              <h3 className="text-sm font-bold">Impian bersama</h3>
              <p className="mt-1 text-sm text-[#5D473A]">
                {fund.done.length
                  ? `Terwujud ${fund.done.length} dari ${DREAMS.length}: ${fund.done.map((d) => `${dreamById(d.id).title} (hari ${d.day})`).join(', ')}.`
                  : 'Belum ada yang terwujud. Papannya ada di halaman, di depan koperasi.'}
                {fund.plan && ` Sedang menabung untuk ${dreamById(fund.plan.id).title.toLowerCase()}, terkumpul ${formatRupiah(fund.saved)}.`}
              </p>
            </section>

            <section className="p-4 rounded-xl bg-white border border-[#E5D3B3]">
              <h3 className="text-sm font-bold">Buku kesalahan</h3>
              <p className="mt-1 text-sm text-[#5D473A]">
                {practice.book.length
                  ? `${practice.book.length} jenis soal pernah salah: ${practice.book.filter(isMastered).length} sudah dikuasai, ${dueOn(practice, save.day).length} perlu diulang hari ini.`
                  : 'Belum ada kesalahan yang tercatat.'}
              </p>
            </section>

            <section className="p-4 rounded-xl bg-white border border-[#E5D3B3]">
              <h3 className="text-sm font-bold">Cerita warga</h3>
              {STORIES.some((s) => stories[s.id]) ? (
                <>
                  <p className="mt-1 text-sm text-[#5D473A]">
                    <span className="font-mono-num font-bold text-[#0F766E]">{storiesTold(stories)} dari {STORIES.length}</span> cerita tamat.
                  </p>
                  <ul className="mt-2 divide-y divide-[#EFE4D0]">
                    {STORIES.filter((s) => stories[s.id]).map((s) => {
                      const { choice } = stories[s.id]!;
                      return (
                        <li key={s.id} className="py-2 flex items-start justify-between gap-3 text-sm">
                          <span className="min-w-0">
                            <span className="font-semibold">{s.title}</span>
                            {choice && <span className="block text-[#6D5647]">Saranmu: {s.parts(save.profile.gradeLevel, choice)[1].decide!.options[choice].label.toLowerCase()}</span>}
                          </span>
                          <span className="shrink-0 font-mono-num font-bold text-[#0F766E]">{partsDone(stories, s)}/3</span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <p className="mt-1 text-sm text-[#6D5647]">Belum ada cerita yang kamu ikuti. Mulailah dari Bu Tini di kantin.</p>
              )}
            </section>

            <section className="p-4 rounded-xl bg-white border border-[#E5D3B3]">
              <h3 className="text-sm font-bold">Sikap saat ada kejadian</h3>
              {decided(conduct) === 0 ? (
                <p className="mt-1 text-sm text-[#6D5647]">Mulai Bab 2, kadang ada kejadian yang meminta keputusanmu. Catatannya muncul di sini.</p>
              ) : (
                <>
                  <p className="mt-1 text-sm text-[#5D473A]">
                    <span className="font-mono-num font-bold text-[#0F766E]">{conduct.count.baik} dari {decided(conduct)}</span> keputusan sudah tepat.
                  </p>
                  <ul className="mt-2 divide-y divide-[#EFE4D0]">
                    {conduct.recent.slice(0, 5).map((d) => (
                      <li key={`${d.day}${d.title}`} className="py-2 flex items-start justify-between gap-3 text-sm">
                        <span className="min-w-0">
                          <span className="block font-semibold">{d.title}</span>
                          <span className="block text-xs sm:text-sm text-[#6D5647]">Hari ke-{d.day} · {d.label}</span>
                        </span>
                        <span className={`shrink-0 px-2 py-1 rounded-lg text-xs font-bold ${NILAI_LOOK[d.nilai].tone}`}>{NILAI_LOOK[d.nilai].label}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

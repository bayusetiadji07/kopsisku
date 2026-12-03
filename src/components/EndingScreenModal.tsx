import { Award, Download, RotateCcw, Star } from 'lucide-react';
import { EndingTier, GameSaveState, ResolvedDevice } from '../types/game';
import { downloadRekapCSV, formatRupiah } from '../utils/storage';
import { CharacterPortrait } from './CharacterPortrait';

interface EndingScreenModalProps {
  open: boolean;
  save: GameSaveState;
  displayDevice?: ResolvedDevice;
  onFreeRoam: () => void;
  onRestart: () => void;
}

export function getEndingTier(cash: number): EndingTier {
  if (cash >= 320000) return 'baik';
  if (cash >= 220000) return 'cukup';
  return 'pas_pasan';
}

export function EndingScreenModal({
  open,
  save,
  displayDevice = 'desktop',
  onFreeRoam,
  onRestart,
}: EndingScreenModalProps) {
  if (!open) return null;

  const isIfp = displayDevice === 'ifp';

  const tier = getEndingTier(save.cash);

  const config = (() => {
    if (tier === 'baik') {
      return {
        headerBg: 'bg-[#0F766E] text-white',
        kicker: 'Ending Terbaik · Kesehatan Kas Gemilang',
        title: 'Koperasi Juara Percontohan!',
        summary: `Luar biasa, ${save.profile.name}! Dengan kas akhir ${formatRupiah(save.cash)}, koperasi sekolah tidak hanya selamat, tetapi menjadi koperasi percontohan di tingkat kota. Bu Rahma, Sari, dan Dimas bangga atas ketelitianmu!`,
        rahmaExpr: 'happy' as const,
        sariExpr: 'happy' as const,
        dimasExpr: 'happy' as const,
        playerExpr: 'happy' as const,
      };
    }
    if (tier === 'cukup') {
      return {
        headerBg: 'bg-[#B45309] text-white',
        kicker: 'Ending Cukup · Kesehatan Kas Stabil',
        title: 'Koperasi Kembali Sehat & Stabil',
        summary: `Kerja bagus, ${save.profile.name}! Kas akhir sebesar ${formatRupiah(save.cash)} cukup untuk menjaga stok dan operasional koperasi tetap aman. Kepala Sekolah resmi membatalkan rencana penutupan koperasi!`,
        rahmaExpr: 'happy' as const,
        sariExpr: 'happy' as const,
        dimasExpr: 'normal' as const,
        playerExpr: 'happy' as const,
      };
    }
    return {
      headerBg: 'bg-[#57534E] text-white',
      kicker: 'Ending Pas-Pasan · Kas Tipis',
      title: 'Koperasi Diselamatkan Pas-Pasan!',
      summary: `Hampir saja, ${save.profile.name}! Dengan kas akhir ${formatRupiah(save.cash)}, koperasi berhasil lolos dari penutupan di detik terakhir. Ke depannya pengurus harus lebih hemat belanja stok dan lebih teliti menghitung kembalian!`,
      rahmaExpr: 'normal' as const,
      sariExpr: 'annoyed' as const,
      dimasExpr: 'normal' as const,
      playerExpr: 'normal' as const,
    };
  })();

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1411]/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 safe-pt safe-pb">
      <div
        className={`w-full ${
          isIfp ? 'max-w-3xl' : 'max-w-2xl'
        } max-h-[92dvh] overflow-y-auto scroll-touch bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl text-[#2C1E18]`}
      >
        <div className={`px-6 py-5 ${config.headerBg}`}>
          <div className="flex items-center gap-2 text-xs font-semibold opacity-90">
            <Award className="w-4 h-4" />
            <span>{config.kicker}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold mt-1">
            {config.title}
          </h2>
        </div>

        <div className="p-6 space-y-5">
          {/* Team Portraits */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <CharacterPortrait
              characterId="player"
              uniform={save.profile.uniform}
              gender={save.profile.gender}
              expression={config.playerExpr}
              size={68}
            />
            <CharacterPortrait
              characterId="bu_rahma"
              expression={config.rahmaExpr}
              size={68}
            />
            <CharacterPortrait
              characterId="sari"
              expression={config.sariExpr}
              size={68}
            />
            <CharacterPortrait
              characterId="dimas"
              expression={config.dimasExpr}
              size={68}
            />
          </div>

          <p className="text-sm sm:text-[15px] leading-relaxed text-[#2C1E18]">
            {config.summary}
          </p>

          {/* Final Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-white border border-[#E5D3B3]">
              <span className="block text-xs text-[#6D5647]">Kas Akhir</span>
              <span className="block font-mono-num text-sm sm:text-base font-bold text-[#0F766E] mt-1">
                {formatRupiah(save.cash)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E5D3B3]">
              <span className="block text-xs text-[#6D5647]">Kepuasan</span>
              <span className="font-mono-num text-sm sm:text-base font-bold text-[#B45309] mt-1 inline-flex items-center gap-1">
                <Star className="w-4 h-4 fill-[#F59E0B] text-[#D97706]" />
                <span>{save.satisfaction.toFixed(1)}</span>
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E5D3B3]">
              <span className="block text-xs text-[#6D5647]">Skor Numerasi</span>
              <span className="block font-mono-num text-sm sm:text-base font-bold text-[#1E3A8A] mt-1">
                {save.numeracyPoints}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => downloadRekapCSV(save)}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Rekap (CSV)</span>
            </button>
            <button
              type="button"
              onClick={onFreeRoam}
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm cursor-pointer transition-colors whitespace-nowrap"
            >
              Lanjut Jelajah Bebas
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#CBB695] hover:bg-[#F5ECD8] text-[#3E2723] font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Main Lagi</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

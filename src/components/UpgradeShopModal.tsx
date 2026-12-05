import { ArrowUpCircle, Check, Store, X } from 'lucide-react';
import { GameSaveState, ResolvedDevice } from '../types/game';
import { formatRupiah } from '../utils/storage';
import {
  MAX_UPGRADE_LEVEL,
  UPGRADE_SPECS,
  UpgradeKey,
  nextUpgradeCost,
} from '../utils/upgrades';

interface UpgradeShopModalProps {
  open: boolean;
  save: GameSaveState;
  displayDevice?: ResolvedDevice;
  onBuy: (key: UpgradeKey) => void;
  onClose: () => void;
}

export function UpgradeShopModal({
  open,
  save,
  displayDevice = 'desktop',
  onBuy,
  onClose,
}: UpgradeShopModalProps) {
  if (!open) return null;
  const isIfp = displayDevice === 'ifp';

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1411]/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 safe-pt safe-pb">
      <div
        className={`w-full ${
          isIfp ? 'max-w-3xl' : 'max-w-2xl'
        } max-h-[92dvh] overflow-y-auto scroll-touch bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl text-[#2C1E18]`}
      >
        <div className="px-5 py-4 bg-[#0F766E] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold opacity-90">
              <Store className="w-4 h-4" />
              <span>Pengembangan Koperasi</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold mt-0.5">
              Tingkatkan Koperasimu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="shrink-0 w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-sm text-[#5D473A] leading-relaxed">
            Uang yang kamu belanjakan di sini tidak hilang — ia menjadi aset
            koperasi dan tetap dihitung pada penilaian akhir. Kas sekarang{' '}
            <span className="font-mono-num font-bold text-[#0F766E]">
              {formatRupiah(save.cash)}
            </span>
            .
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {UPGRADE_SPECS.map((spec) => {
              const level = save.upgrades[spec.key] ?? 0;
              const cost = nextUpgradeCost(level);
              const maxed = cost === null;
              const affordable = cost !== null && save.cash >= cost;

              return (
                <div
                  key={spec.key}
                  className="p-3.5 rounded-2xl border border-[#E5D3B3] bg-white flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display font-extrabold text-[15px] text-[#2C1E18]">
                      {spec.title}
                    </span>
                    <span className="shrink-0 font-mono-num text-xs font-bold text-[#0F766E] bg-[#CCFBF1] border border-[#5EEAD4] rounded-full px-2 py-0.5">
                      Lv {level}/{MAX_UPGRADE_LEVEL}
                    </span>
                  </div>

                  <p className="text-xs text-[#5D473A] leading-snug">
                    {spec.blurb}
                  </p>

                  <p className="text-xs font-semibold text-[#1E3A8A]">
                    Sekarang: {spec.levelLabel(level)}
                  </p>
                  {!maxed && (
                    <p className="text-xs font-semibold text-[#15803D]">
                      Setelah naik: {spec.levelLabel(level + 1)}
                    </p>
                  )}

                  {maxed ? (
                    <span className="mt-auto min-h-[40px] rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-[#5D473A] font-bold text-sm inline-flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4" />
                      Sudah Maksimal
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => onBuy(spec.key)}
                      className={`mt-auto min-h-[40px] px-3 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-1.5 transition-colors ${
                        affordable
                          ? 'bg-[#D97706] hover:bg-[#B45309] text-white cursor-pointer'
                          : 'bg-[#F1F5F9] border border-[#CBD5E1] text-[#94A3B8] cursor-not-allowed'
                      }`}
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      <span className="font-mono-num">
                        {formatRupiah(cost)}
                      </span>
                    </button>
                  )}
                  {!maxed && !affordable && (
                    <span className="text-[11px] text-[#B91C1C] leading-tight">
                      Kas belum cukup. Layani lebih banyak pembeli dulu.
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

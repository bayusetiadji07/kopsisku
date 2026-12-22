import { Check, Lock, Trophy } from 'lucide-react';
import { GameSaveState, ResolvedDevice } from '../types/game';
import { STAGES, coopStage, nextStage, targetsFor } from '../utils/coop';
import { formatRupiah } from '../utils/storage';
import { MAX_UPGRADE_LEVEL, UPGRADE_SPECS, UpgradeKey, clampLevel, nextUpgradeCost } from '../utils/upgrades';
import { Modal } from './Modal';
import { TargetList } from './TargetList';

interface UpgradeShopModalProps {
  open: boolean;
  save: GameSaveState;
  displayDevice?: ResolvedDevice;
  onBuy: (key: UpgradeKey) => void;
  onReview: () => void;
  onClose: () => void;
}

/** Where the co-op stands, what the next stage asks, and what to buy for it. */
export function UpgradeShopModal({ open, save, displayDevice = 'desktop', onBuy, onReview, onClose }: UpgradeShopModalProps) {
  if (!open) return null;
  const stage = coopStage(save);
  const next = nextStage(stage);

  return (
    <Modal
      id="kembangkan"
      title="Kembangkan Koperasi"
      subtitle={<>Tahap {stage.id} dari 4 · {stage.name} · Kas <span className="font-mono-num font-bold text-[#0F766E]">{formatRupiah(save.cash)}</span></>}
      displayDevice={displayDevice}
      wide
      onClose={onClose}
    >
      <ol className="grid grid-cols-4 gap-1.5" aria-label="Tahap koperasi">
        {STAGES.map((s) => {
          const here = s.id === stage.id;
          const past = s.id < stage.id;
          return (
            <li key={s.id} aria-current={here ? 'step' : undefined} className="min-w-0">
              <span className={`block h-2 rounded-full ${past || here ? 'bg-[#0F766E]' : 'bg-[#EADBC0]'}`} aria-hidden="true" />
              <span className={`mt-1 block text-[11px] sm:text-sm leading-tight ${here ? 'font-bold text-[#0F766E]' : past ? 'font-semibold' : 'text-[#6D5647]'}`}>{s.name}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-sm text-[#5D473A]">{stage.about}</p>

      <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section aria-labelledby="syarat-h">
          <h3 id="syarat-h" className="font-bold mb-2">{next ? `Syarat menuju ${next.name}` : 'Semua tahap tercapai'}</h3>
          <TargetList targets={targetsFor(next?.id ?? stage.id, save)} />
          {save.storyCompleted && (
            <button type="button" onClick={onReview} className="mt-4 w-full min-h-[44px] rounded-xl border border-[#CBB695] bg-white hover:bg-[#FEF3C7] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer">
              <Trophy className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
              Lihat hasil Rapat Anggota
            </button>
          )}
        </section>

        <section aria-labelledby="perabot-h">
          <h3 id="perabot-h" className="font-bold">Perabot koperasi</h3>
          <p className="text-xs text-[#6D5647]">Yang dibeli akan terpasang di koperasi dan tetap dihitung sebagai nilai koperasi.</p>
          <ul className="mt-1 divide-y divide-[#EFE4D0]">
            {UPGRADE_SPECS.map((spec) => {
              const level = clampLevel(save.upgrades[spec.key]);
              const cost = nextUpgradeCost(level);
              const locked = cost !== null && level >= stage.maxLevel;
              return (
                <li key={spec.key} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold flex items-center gap-2">
                      {spec.title}
                      <span className="flex gap-0.5" role="img" aria-label={`Level ${level} dari ${MAX_UPGRADE_LEVEL}`}>
                        {Array.from({ length: MAX_UPGRADE_LEVEL }, (_, i) => (
                          <span key={i} className={`w-3.5 h-2 rounded-sm ${i < level ? 'bg-[#0F766E]' : 'bg-[#EADBC0]'}`} />
                        ))}
                      </span>
                    </p>
                    <p className="text-xs text-[#5D473A] leading-snug">{spec.blurb}</p>
                    <p className="text-xs font-semibold text-[#0F766E]">
                      {spec.levelLabel(level)}
                      {cost !== null && <span className="text-[#6D5647]"> → {spec.levelLabel(level + 1)}</span>}
                    </p>
                  </div>
                  {cost === null ? (
                    <span className="shrink-0 text-xs font-bold text-[#0F766E] inline-flex items-center gap-1"><Check className="w-4 h-4" aria-hidden="true" />Penuh</span>
                  ) : locked ? (
                    <span className="shrink-0 max-w-[7.5rem] text-xs text-right text-[#6D5647] inline-flex items-center gap-1.5"><Lock className="w-4 h-4 shrink-0" aria-hidden="true" />Buka di tahap {next?.name}</span>
                  ) : (
                    <button
                      type="button"
                      disabled={save.cash < cost}
                      onClick={() => onBuy(spec.key)}
                      aria-label={`Beli ${spec.title} level ${level + 1}, ${formatRupiah(cost)}`}
                      className="shrink-0 min-h-[44px] px-3 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-mono-num text-sm font-bold cursor-pointer disabled:bg-[#EFE4D0] disabled:text-[#6D5647] disabled:cursor-default"
                    >
                      {formatRupiah(cost)}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </Modal>
  );
}

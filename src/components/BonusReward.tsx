import { Star, Wallet } from 'lucide-react';
import { ResolvedDevice } from '../types/game';
import { BONUS } from '../utils/bonus';
import { formatRupiah } from '../utils/storage';
import { Modal } from './Modal';

export interface Reward {
  title: string;
  from: string;
  score: number;
  saku: number;
  done: number;
  again: boolean;
}

/** What a favour earned, said once and clearly. */
export function BonusReward({ reward, displayDevice, onClose }: { reward: Reward; displayDevice: ResolvedDevice; onClose: () => void }) {
  return (
    <Modal
      id="hadiah"
      title="Misi Bonus Selesai!"
      subtitle={`${reward.title} · ${reward.from}`}
      displayDevice={displayDevice}
      onClose={onClose}
      footer={
        <button type="button" autoFocus onClick={onClose} className="w-full min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-bold cursor-pointer">
          Terima Hadiah
        </button>
      }
    >
      <div className="reward-row grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#F59E0B]/50 bg-[#FEF3C7] p-3 text-center">
          <Star className="w-8 h-8 mx-auto fill-[#F59E0B] text-[#D97706]" aria-hidden="true" />
          <p className="font-mono-num text-2xl font-bold text-[#92400E] mt-1">+{reward.score}</p>
          <p className="text-xs sm:text-sm text-[#6D5647]">skor bonus</p>
        </div>
        <div className="rounded-xl border border-[#0F766E]/40 bg-[#ECFDF5] p-3 text-center">
          <Wallet className="w-8 h-8 mx-auto text-[#0F766E]" aria-hidden="true" />
          <p className="font-mono-num text-2xl font-bold text-[#064E3B] mt-1">+{formatRupiah(reward.saku)}</p>
          <p className="text-xs sm:text-sm text-[#6D5647]">uang saku</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-[#5D473A] text-center">
        {reward.again
          ? 'Misi yang diulang memberi setengah hadiah.'
          : reward.done === BONUS.length
            ? 'Semua misi bonus sudah selesai. Seluruh warga berterima kasih kepadamu!'
            : `${reward.done} dari ${BONUS.length} misi bonus sudah selesai.`}
      </p>
    </Modal>
  );
}

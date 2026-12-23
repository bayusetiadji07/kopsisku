import { ResolvedDevice } from '../types/game';
import { Modal } from './Modal';

export interface Choice {
  title: string;
  subtitle?: string;
  /** No way round it: one of the options has to be picked. */
  must?: boolean;
  options: { label: string; about: string; run: () => void }[];
}

/** For someone who can both sell you lunch and teach you to price it. */
export function ChoiceModal({ choice, displayDevice, onClose }: { choice: Choice; displayDevice: ResolvedDevice; onClose: () => void }) {
  return (
    <Modal id="pilihan" title={choice.title} subtitle={choice.subtitle} displayDevice={displayDevice} onClose={choice.must ? undefined : onClose}>
      <ul className="choice-list space-y-2">
        {choice.options.map((o, i) => (
          <li key={o.label}>
            <button
              type="button"
              autoFocus={i === 0}
              onClick={() => { onClose(); o.run(); }}
              className="w-full min-h-[56px] px-4 py-2.5 rounded-xl border border-[#DFCDAE] bg-white hover:bg-[#FEF3C7] hover:border-[#D97706] focus-visible:border-[#D97706] outline-none text-left cursor-pointer"
            >
              <span className="block font-bold">{o.label}</span>
              <span className="block text-xs sm:text-sm text-[#6D5647]">{o.about}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

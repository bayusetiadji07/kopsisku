import { ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';
import { ResolvedDevice } from '../types/game';

interface ModalProps {
  id: string;
  title: string;
  subtitle?: ReactNode;
  displayDevice: ResolvedDevice;
  wide?: boolean;
  /** Left out when the player has to answer first. */
  onClose?: () => void;
  children: ReactNode;
  /** Stays in view below the scrolling part. */
  footer?: ReactNode;
}

/** The paper card every in-game panel sits on. */
export function Modal({ id, title, subtitle, displayDevice, wide, onClose, children, footer }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const width = displayDevice === 'ifp' ? (wide ? 'max-w-5xl' : 'max-w-3xl') : wide ? 'max-w-3xl' : 'max-w-xl';
  return (
    <div className="fixed inset-0 z-40 bg-[#1C1411]/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 safe-pt safe-pb">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        className={`w-full ${width} max-h-[92dvh] flex flex-col bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl text-[#2C1E18] overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-4 sm:px-6 pt-4 pb-3 border-b border-[#E5D3B3]">
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="font-display text-xl sm:text-2xl font-bold leading-tight">{title}</h2>
            {subtitle && <p className="text-xs sm:text-sm text-[#6D5647] mt-0.5">{subtitle}</p>}
          </div>
          {onClose && <button
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${title}`}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[#DFCDAE] hover:bg-[#F5ECD8] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto scroll-touch px-4 sm:px-6 py-4">{children}</div>
        {footer && <div className="px-4 sm:px-6 py-3 border-t border-[#E5D3B3] bg-[#FBF3E2]">{footer}</div>}
      </div>
    </div>
  );
}

/** Plus and minus round a number, with targets big enough for a thumb. */
export function Stepper({ value, label, canAdd, onChange, step = 1, format = String }: {
  value: number;
  label: string;
  canAdd: boolean;
  onChange: (next: number) => void;
  step?: number;
  format?: (n: number) => string;
}) {
  const btn = 'w-11 h-11 rounded-xl border border-[#CBB695] bg-white hover:bg-[#FEF3C7] disabled:opacity-35 disabled:hover:bg-white font-bold text-lg cursor-pointer disabled:cursor-default';
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <button type="button" className={btn} disabled={value < step} onClick={() => onChange(value - step)} aria-label={`Kurangi ${label}`}>−</button>
      <span className="min-w-[2ch] text-center font-mono-num font-bold text-sm sm:text-base" aria-live="polite">{format(value)}</span>
      <button type="button" className={btn} disabled={!canAdd} onClick={() => onChange(value + step)} aria-label={`Tambah ${label}`}>+</button>
    </div>
  );
}

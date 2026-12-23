import { X } from 'lucide-react';

interface PanduanCardProps {
  no: number;
  total: number;
  title: string;
  how: string;
  small: boolean;
  isIfp: boolean;
  onHide: () => void;
}

/** One thing to do, and how. It stands where the quest is named on other days. */
export function PanduanCard({ no, total, title, how, small, isIfp, onHide }: PanduanCardProps) {
  return (
    <section
      aria-label="Panduan hari pertama"
      className={`pointer-events-auto rounded-xl bg-[#2C1E18]/95 border-2 border-amber-400 text-[#FFFBF2] shadow-md flex items-start gap-1 ${isIfp ? 'max-w-md pl-4' : small ? 'max-w-[15.5rem] [@media(max-height:480px)]:max-w-[19rem] pl-3' : 'max-w-xs pl-3.5'}`}
    >
      <div role="status" className={`min-w-0 flex-1 ${small ? 'py-1.5' : 'py-2.5'}`}>
        <p className={`font-semibold text-amber-300 leading-tight ${isIfp ? 'text-sm' : 'text-xs'}`}>
          Panduan {no} dari {total}
        </p>
        <p className={`font-bold leading-snug ${isIfp ? 'text-lg' : small ? 'text-sm' : 'text-base'}`}>{title}</p>
        <p className={`leading-snug ${isIfp ? 'mt-1 text-base' : small ? 'text-xs' : 'mt-0.5 text-sm'}`}>{how}</p>
      </div>
      <button type="button" onClick={onHide} title="Tutup panduan" aria-label="Tutup panduan" className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-[#FFFBF2]/80 hover:text-white cursor-pointer">
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </section>
  );
}

import { Delete } from 'lucide-react';

interface NumberPadProps {
  /** Smartboard sizing. */
  large?: boolean;
  onAppend: (token: string) => void;
  onBackspace: () => void;
  onClear: () => void;
}

/** Digits only, no operators: the pupil does the arithmetic. */
export function NumberPad({ large = false, onAppend, onBackspace, onClear }: NumberPadProps) {
  const base =
    'rounded-xl active:scale-95 border border-[#CBB695] font-bold cursor-pointer transition-transform';
  const size = large ? 'min-h-[54px] text-xl' : 'min-h-[46px] text-lg';
  const small = large ? 'min-h-[54px] text-sm' : 'min-h-[46px] text-xs';
  const digit = (d: string, extra = '') => (
    <button
      key={d}
      type="button"
      onClick={() => onAppend(d)}
      className={`${base} ${size} ${extra} bg-white hover:bg-[#FEF3C7] font-mono-num text-[#2C1E18]`}
    >
      {d}
    </button>
  );

  return (
    <div
      className="mt-3 p-2.5 rounded-xl bg-[#F5ECD8] border border-[#DFCDAE]"
      aria-label="Papan Angka Sentuh"
    >
      <div className="grid grid-cols-4 gap-2">
        {['1', '2', '3'].map((d) => digit(d))}
        <button
          type="button"
          onClick={onBackspace}
          className={`${base} ${small} bg-[#FFFBF2] hover:bg-[#FEE2E2] text-[#991B1B] inline-flex items-center justify-center gap-1`}
          aria-label="Hapus Satu Angka"
        >
          <Delete className="w-4 h-4" />
          <span>Hapus</span>
        </button>
        {['4', '5', '6'].map((d) => digit(d))}
        <button
          type="button"
          onClick={onClear}
          className={`${base} ${small} bg-[#FFFBF2] hover:bg-[#F5ECD8] text-[#5D473A]`}
        >
          Bersih
        </button>
        {['7', '8', '9'].map((d) => digit(d))}
        {digit('000')}
        {digit('.')}
        {digit('0', 'col-span-2')}
        {digit(',')}
      </div>
    </div>
  );
}

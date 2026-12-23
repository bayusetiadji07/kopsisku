import {
  Banana, Croissant, CupSoda, Eraser, GlassWater, GraduationCap, LucideIcon, NotebookText, Palette, PenLine, Pencil, Ruler, Shirt, ShoppingBag, X,
} from 'lucide-react';
import { ShelfItem } from '../types/game';
import { formatRupiah } from '../utils/storage';

const LOOK: Record<string, { icon: LucideIcon; tint: string }> = {
  buku_tulis: { icon: NotebookText, tint: 'text-[#1D4ED8]' },
  buku_gambar: { icon: Palette, tint: 'text-[#BE185D]' },
  pensil: { icon: Pencil, tint: 'text-[#B45309]' },
  pulpen: { icon: PenLine, tint: 'text-[#1E3A8A]' },
  penghapus: { icon: Eraser, tint: 'text-[#9D174D]' },
  penggaris: { icon: Ruler, tint: 'text-[#0F766E]' },
  air: { icon: GlassWater, tint: 'text-[#0369A1]' },
  teh: { icon: CupSoda, tint: 'text-[#92400E]' },
  roti: { icon: Croissant, tint: 'text-[#B45309]' },
  keripik: { icon: Banana, tint: 'text-[#A16207]' },
  dasi: { icon: Shirt, tint: 'text-[#1E3A8A]' },
  topi: { icon: GraduationCap, tint: 'text-[#374151]' },
};
const look = (id: string) => LOOK[id] ?? { icon: ShoppingBag, tint: 'text-[#5D473A]' };

const PER_PLANK = 4;

interface ShelfPickerProps {
  items: ShelfItem[];
  /** What is in the bag, by id. */
  bag: Record<string, number>;
  locked: boolean;
  onMove: (id: string, by: 1 | -1) => void;
}

/** The co-op's shelves, to take goods from by hand. */
export function ShelfPicker({ items, bag, locked, onMove }: ShelfPickerProps) {
  const planks = Array.from({ length: Math.ceil(items.length / PER_PLANK) }, (_, i) => items.slice(i * PER_PLANK, (i + 1) * PER_PLANK));
  const count = Object.values(bag).reduce((n, c) => n + c, 0);
  return (
    <div className="mt-3">
      <div role="group" aria-label="Rak koperasi" className="shelf-rack rounded-xl bg-[#6B4226] p-2 space-y-1.5">
        {planks.map((plank) => (
          <div key={plank[0].id} className="shelf-plank grid grid-cols-4 gap-1.5 pb-1.5 border-b-4 border-[#3E2412] rounded-b">
            {plank.map((item) => {
              const { icon: Icon, tint } = look(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={locked || item.out || (bag[item.id] ?? 0) >= 9}
                  onClick={() => onMove(item.id, 1)}
                  aria-label={item.out ? `${item.name}, habis` : `Ambil ${item.name}, ${formatRupiah(item.price)}`}
                  className="shelf-tile relative min-h-[68px] min-w-0 rounded-lg bg-[#FFFBF2] hover:bg-[#FEF3C7] px-0.5 py-1.5 flex flex-col items-center justify-between text-center cursor-pointer active:scale-95 transition-transform disabled:cursor-not-allowed disabled:hover:bg-[#FFFBF2]"
                >
                  {bag[item.id] > 0 && (
                    <span aria-hidden="true" className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 rounded-full bg-[#0F766E] text-white font-mono-num text-xs font-bold leading-5">{bag[item.id]}</span>
                  )}
                  <Icon className={`w-5 h-5 shrink-0 ${item.out ? 'text-[#A89584]' : tint}`} aria-hidden="true" />
                  <span className={`text-[11px] sm:text-xs font-bold leading-tight ${item.out ? 'text-[#7A6555]' : ''}`}>{item.name}</span>
                  <span className="font-mono-num text-[11px] font-semibold text-[#92400E]">{item.out ? 'Habis' : formatRupiah(item.price)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="shelf-bag mt-2.5 p-2.5 rounded-xl bg-[#F5ECD8] border border-[#DFCDAE]">
        <p className="text-xs font-bold text-[#5D473A] flex items-center gap-1.5" aria-live="polite">
          <ShoppingBag className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
          {count ? `Isi kantong: ${count} barang (ketuk untuk mengembalikan)` : 'Kantong masih kosong'}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5 min-h-[36px]">
          {items.filter((i) => bag[i.id]).map((i) => (
            <button
              key={i.id}
              type="button"
              disabled={locked}
              onClick={() => onMove(i.id, -1)}
              aria-label={`Kembalikan satu ${i.name}, ada ${bag[i.id]} di kantong`}
              className="min-h-[36px] px-2.5 rounded-lg border border-[#CBB695] bg-white hover:bg-[#FEF3C7] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-default disabled:hover:bg-white"
            >
              <span className="font-mono-num">{bag[i.id]}×</span> {i.name}
              {!locked && <X className="w-3 h-3 text-[#7A6555]" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

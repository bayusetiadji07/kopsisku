import { FormEvent, useState } from 'react';
import { ResolvedDevice } from '../types/game';
import { Cart, Diri, NEEDS, SHOPS, ShopId, cartLines, cartTotal, payWith } from '../utils/needs';
import { formatRibuan, formatRupiah as rp, parseNumericInput } from '../utils/storage';
import { Modal, Stepper } from './Modal';
import { NEED_ICON, needColor } from './needIcons';

interface BelanjaModalProps {
  shop: ShopId;
  diri: Diri;
  displayDevice: ResolvedDevice;
  onBuy: (cart: Cart, firstTry: boolean) => void;
  onWrong: () => void;
  onClose: () => void;
}

/** Shopping with one's own money: choose, work out the change, then pay. */
export function BelanjaModal({ shop, diri, displayDevice, onBuy, onWrong, onClose }: BelanjaModalProps) {
  const { name, seller, items } = SHOPS[shop];
  const [cart, setCart] = useState<Cart>({});
  const [paying, setPaying] = useState(false);
  const [answer, setAnswer] = useState('');
  const [wrong, setWrong] = useState(0);
  const total = cartTotal(shop, cart);
  const lines = cartLines(shop, cart);
  const paid = payWith(total, diri.dompet);
  const change = paid - total;
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const planLeft = diri.plan ? { makan: diri.plan.makan - diri.spent.makan, perlu: diri.plan.perlu - diri.spent.perlu } : null;
  const overPlan = planLeft && (['makan', 'perlu'] as const).some((p) => lines.filter((l) => l.item.pos === p).reduce((s, l) => s + l.item.price * l.qty, 0) > Math.max(0, planLeft[p]));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (parseNumericInput(answer, 'currency') === (change || total)) onBuy(cart, wrong === 0);
    else {
      setWrong((w) => w + 1);
      onWrong();
    }
  };

  return (
    <Modal
      id="belanja"
      title={name}
      subtitle={<>Isi dompetmu <strong className="font-mono-num text-[#2C1E18]">{rp(diri.dompet)}</strong>{planLeft && <> · sisa pos makan <span className="font-mono-num">{rp(Math.max(0, planLeft.makan))}</span></>}</>}
      displayDevice={displayDevice}
      onClose={onClose}
      footer={
        paying ? undefined : (
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm">
              {count ? `${count} barang dipilih` : 'Pilih yang kamu butuhkan'}
              {overPlan && <span className="block text-xs font-semibold text-[#B45309]">Ini melebihi rencanamu hari ini</span>}
            </span>
            <button type="button" disabled={!count} onClick={() => setPaying(true)} className="min-h-[48px] px-5 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:bg-[#CBB695] text-white font-bold cursor-pointer disabled:cursor-default">
              Bayar
            </button>
          </div>
        )
      }
    >
      {paying ? (
        <form onSubmit={submit}>
          <table className="w-full text-sm">
            <tbody>
              {lines.map(({ item, qty }) => (
                <tr key={item.id} className="border-b border-[#EFE4D0]">
                  <td className="py-2 font-semibold">{item.label}</td>
                  <td className="py-2 text-right font-mono-num">{qty} × {rp(item.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <label htmlFor="belanja-jawab" className="mt-4 block font-bold">
            {change ? `Kamu membayar dengan ${rp(paid)}. Berapa kembalianmu?` : 'Kamu membayar dengan uang pas. Berapa yang kamu bayar?'}
          </label>
          <input
            id="belanja-jawab"
            autoFocus
            inputMode="numeric"
            autoComplete="off"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Contoh: 4000"
            className="mt-2 w-full min-h-[52px] px-4 rounded-xl border-2 border-[#CBB695] focus:border-[#D97706] outline-none bg-white font-mono-num text-lg font-bold"
          />
          {wrong > 0 && (
            <p role="alert" className="mt-2 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] px-3 py-2 text-sm text-[#991B1B]">
              {wrong === 1
                ? `${seller} menggeleng. ${change ? 'Jumlahkan dulu semua harga, lalu kurangkan dari uangmu.' : 'Kalikan jumlah dengan harga, lalu jumlahkan semuanya.'}`
                : `Total belanja: ${lines.map((l) => (l.qty > 1 ? `${l.qty} × ${formatRibuan(l.item.price)}` : formatRibuan(l.item.price))).join(' + ')} = ${rp(total)}.${change ? ` Kembalian: ${formatRibuan(paid)} − ${formatRibuan(total)}.` : ''}`}
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => { setPaying(false); setAnswer(''); }} className="min-h-[48px] px-4 rounded-xl border border-[#DFCDAE] bg-white hover:bg-[#F5ECD8] font-bold cursor-pointer">Ubah pilihan</button>
            <button type="submit" className="flex-1 min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold cursor-pointer">Periksa</button>
          </div>
        </form>
      ) : (
        <ul className="divide-y divide-[#EFE4D0] -my-2">
          {items.map((item) => (
            <li key={item.id} className="py-2.5 flex items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block font-semibold text-sm sm:text-base">{item.label}</span>
                <span className="block font-mono-num text-sm font-bold text-[#B45309]">{rp(item.price)}</span>
                <span className="mt-0.5 flex flex-wrap gap-x-2.5 text-xs text-[#5D473A]">
                  {NEEDS.filter((n) => item.gives?.[n.id]).map((n) => {
                    const Icon = NEED_ICON[n.id];
                    const by = item.gives![n.id]!;
                    return (
                      <span key={n.id} className="inline-flex items-center gap-0.5">
                        <Icon className="w-3.5 h-3.5" style={{ color: needColor(n.id, 100) }} />
                        {n.label} {by > 0 ? `+${by}` : `−${-by}`}
                      </span>
                    );
                  })}
                  {item.stock && <span>Untuk {item.stock.uses} kali {item.stock.key === 'sabun' ? 'mandi' : 'belajar'}</span>}
                </span>
              </span>
              <Stepper
                label={item.label}
                value={cart[item.id] ?? 0}
                canAdd={(cart[item.id] ?? 0) < 9 && total + item.price <= diri.dompet}
                onChange={(n) => setCart((c) => ({ ...c, [item.id]: n }))}
              />
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

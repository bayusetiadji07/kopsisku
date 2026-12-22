import { useState } from 'react';
import { PiggyBank, Wallet } from 'lucide-react';
import { ResolvedDevice } from '../types/game';
import { Diri, GOALS, GoalId, NEEDS, POS, Pos } from '../utils/needs';
import { formatRupiah as rp } from '../utils/storage';
import { Modal, Stepper } from './Modal';
import { LOW, NEED_ICON, needColor } from './needIcons';

interface DiriModalProps {
  diri: Diri;
  name: string;
  displayDevice: ResolvedDevice;
  onPlan: (plan: Record<Pos, number>) => void;
  onBuyGoal: (id: GoalId) => void;
  onClose: () => void;
}

/** The student's condition and purse, on one page. */
export function DiriModal({ diri, name, displayDevice, onPlan, onBuyGoal, onClose }: DiriModalProps) {
  const [draft, setDraft] = useState<Record<Pos, number>>({ makan: 0, perlu: 0, tabung: 0 });
  const left = diri.dompet - draft.makan - draft.perlu - draft.tabung;
  // An odd remainder from old play still has to be placeable
  const step = Math.min(1000, Math.max(1, left || 1000));

  return (
    <Modal id="diri" title="Kondisi dan Uang Saku" subtitle={`${name} · hari ke-${diri.day}`} displayDevice={displayDevice} wide onClose={onClose}>
      <div className="grid md:grid-cols-2 gap-x-8 gap-y-6">
        <section aria-labelledby="kondisi-h">
          <h3 id="kondisi-h" className="font-bold">Kondisi badan</h3>
          <ul className="mt-2 space-y-3">
            {NEEDS.map((n) => {
              const v = Math.round(diri.needs[n.id]);
              const Icon = NEED_ICON[n.id];
              const color = needColor(n.id, v);
              return (
                <li key={n.id}>
                  <div className="flex items-center gap-2">
                    <Icon className="w-5 h-5 shrink-0" style={{ color }} />
                    <span className="font-bold text-sm w-16">{n.label}</span>
                    <span className="flex-1 h-3 rounded-full bg-[#EADBC0] overflow-hidden" role="meter" aria-label={n.label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
                      <span className="block h-full rounded-full" style={{ width: `${v}%`, background: color }} />
                    </span>
                    <span className="font-mono-num text-sm font-bold w-8 text-right">{v}</span>
                  </div>
                  <p className={`ml-7 mt-0.5 text-xs ${v < LOW ? 'font-semibold text-[#B91C1C]' : 'text-[#6D5647]'}`}>{v < LOW ? `${n.warn} ` : ''}{n.how}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-[#5D473A]">
            Persediaan di rumah: sabun untuk <strong>{diri.items.sabun}</strong> kali mandi, alat tulis untuk <strong>{diri.items.tulis}</strong> kali belajar.
          </p>
        </section>

        <section aria-labelledby="uang-h">
          <div className="flex gap-3">
            <p className="flex-1 rounded-xl bg-[#FEF3C7] px-3 py-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#92400E]"><Wallet className="w-4 h-4" /> Dompet</span>
              <span className="font-mono-num text-lg font-bold">{rp(diri.dompet)}</span>
            </p>
            <p className="flex-1 rounded-xl bg-[#D1FAE5] px-3 py-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#065F46]"><PiggyBank className="w-4 h-4" /> Celengan</span>
              <span className="font-mono-num text-lg font-bold">{rp(diri.celengan)}</span>
            </p>
          </div>

          <h3 id="uang-h" className="mt-4 font-bold">Rencana hari ini</h3>
          {diri.plan ? (
            <ul className="mt-2 space-y-2.5">
              {POS.map((p) => {
                const plan = diri.plan![p.id];
                const used = p.id === 'tabung' ? plan : diri.spent[p.id];
                const over = used > plan;
                return (
                  <li key={p.id} className="text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold">{p.label}</span>
                      <span className={`font-mono-num ${over ? 'text-[#B91C1C] font-bold' : ''}`}>
                        {p.id === 'tabung' ? rp(plan) : `${rp(used)} dari ${rp(plan)}`}
                      </span>
                    </div>
                    <span className="mt-1 block h-2 rounded-full bg-[#EADBC0] overflow-hidden">
                      <span className="block h-full rounded-full" style={{ width: `${plan ? Math.min(100, (used / plan) * 100) : used ? 100 : 0}%`, background: over ? '#DC2626' : '#0F766E' }} />
                    </span>
                    {over && <p className="text-xs text-[#B91C1C]">Melebihi rencana {rp(used - plan)}. Catat untuk rencana besok.</p>}
                  </li>
                );
              })}
            </ul>
          ) : diri.dompet > 0 ? (
            <div className="mt-1">
              <p className="text-xs sm:text-sm text-[#5D473A]">Bagi seluruh isi dompetmu ke tiga pos. Uang ini milikmu, terpisah dari kas koperasi.</p>
              <ul className="mt-2 space-y-2">
                {POS.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{p.label}</span>
                      <span className="block text-xs text-[#6D5647]">{p.about}</span>
                    </span>
                    <Stepper
                      label={p.label}
                      value={draft[p.id]}
                      step={step}
                      canAdd={left >= step}
                      format={(n) => rp(n)}
                      onChange={(n) => setDraft((d) => ({ ...d, [p.id]: Math.max(0, n) }))}
                    />
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-sm">
                  Belum dibagi: <strong className="font-mono-num">{rp(left)}</strong>
                  {left > 0 && (
                    <button type="button" onClick={() => setDraft((d) => ({ ...d, tabung: d.tabung + left }))} className="block min-h-[32px] text-xs font-bold text-[#0F766E] underline underline-offset-2 cursor-pointer">
                      Tabung semua sisanya
                    </button>
                  )}
                </span>
                <button
                  type="button"
                  disabled={left !== 0}
                  onClick={() => onPlan(draft)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:bg-[#CBB695] text-white text-sm font-bold whitespace-nowrap cursor-pointer disabled:cursor-default"
                >
                  Pakai rencana ini
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-sm text-[#5D473A]">Dompetmu kosong. Uang saku berikutnya datang besok pagi. Botol bekas bisa dijual di bank sampah.</p>
          )}
        </section>

        <section aria-labelledby="target-h">
          <h3 id="target-h" className="font-bold">Target celengan</h3>
          <ul className="mt-1 divide-y divide-[#EFE4D0]">
            {GOALS.map((g) => {
              const owned = diri.owned.includes(g.id);
              const short = g.price - diri.celengan;
              return (
                <li key={g.id} className="py-2 flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{g.label} · <span className="font-mono-num">{rp(g.price)}</span></span>
                    <span className="block text-xs text-[#6D5647]">{g.perk}</span>
                  </span>
                  {owned ? (
                    <span className="text-xs font-bold text-[#0F766E]">Sudah punya</span>
                  ) : short <= 0 ? (
                    <button type="button" onClick={() => onBuyGoal(g.id)} className="min-h-[44px] px-3 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-bold cursor-pointer whitespace-nowrap">Beli</button>
                  ) : (
                    <span className="text-xs text-right text-[#6D5647] whitespace-nowrap">Kurang<br /><span className="font-mono-num font-bold">{rp(short)}</span></span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="catatan-h">
          <h3 id="catatan-h" className="font-bold">Catatan uangmu</h3>
          <ul className="mt-1 divide-y divide-[#EFE4D0] text-sm">
            {[...diri.notes].reverse().slice(0, 6).map((n, i) => (
              <li key={i} className="py-1.5 flex justify-between gap-3">
                <span className="min-w-0 truncate"><span className="font-mono-num text-xs text-[#6D5647]">H{n.day}</span> {n.label}</span>
                <span className={`font-mono-num font-bold whitespace-nowrap ${n.amount < 0 ? 'text-[#B91C1C]' : 'text-[#0F766E]'}`}>{n.amount < 0 ? '−' : '+'}{rp(Math.abs(n.amount))}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-[#6D5647]">Kondisi dan uang saku tersimpan di perangkat ini saja.</p>
        </section>
      </div>
    </Modal>
  );
}

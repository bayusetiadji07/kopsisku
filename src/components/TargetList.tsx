import { Check } from 'lucide-react';
import { Target } from '../utils/coop';

/** Requirements with a bar each: done ones settle, the rest show the gap. */
export function TargetList({ targets }: { targets: Target[] }) {
  return (
    <ul className="space-y-2.5">
      {targets.map((t) => (
        <li key={t.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className={`font-semibold flex items-center gap-1.5 ${t.met ? 'text-[#0F766E]' : ''}`}>
              {t.met && <Check className="w-4 h-4 shrink-0 self-center" aria-hidden="true" />}
              {t.label}
            </span>
            <span className="font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap">
              {t.met ? <span className="text-[#0F766E]">{t.now}</span> : <>{t.now} <span className="text-[#6D5647] font-semibold">/ {t.goal}</span></>}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-[#EADBC0] overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full" style={{ width: `${Math.max(3, Math.floor(t.share * 100))}%`, background: t.met ? '#0F766E' : '#D97706' }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

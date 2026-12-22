import { useEffect, useState } from 'react';
import { Loader2, Trophy } from 'lucide-react';
import { fetchLeaderboard } from '../firebase';
import { GameSaveState } from '../types/game';
import { STAGES, leaderScore } from '../utils/coop';
import { RankedEntry } from '../utils/leaderboard';

interface LeaderboardPanelProps {
  save: GameSaveState | null;
  uid: string | null;
  joined: boolean;
  /** Changes when our own row was written or removed. */
  version: number;
  onJoin: (joined: boolean) => void;
  /** The dialog round it already carries the title. */
  untitled?: boolean;
}

const MEDAL = ['#FACC15', '#CBD5E1', '#F59E0B'];
const FEW = 5;

/** The public board on the title screen, with the player's own score below. */
export function LeaderboardPanel({ save, uid, joined, version, onJoin, untitled }: LeaderboardPanelProps) {
  const [rows, setRows] = useState<RankedEntry[] | 'loading' | 'failed'>('loading');
  const [all, setAll] = useState(false);

  useEffect(() => {
    let gone = false;
    fetchLeaderboard()
      .then((top) => !gone && setRows(top))
      .catch((err) => {
        console.warn('Leaderboard unavailable:', err);
        if (!gone) setRows('failed');
      });
    return () => {
      gone = true;
    };
  }, [version]);

  const list = Array.isArray(rows) ? rows : [];
  const shown = all ? list : list.slice(0, FEW);

  return (
    <section aria-labelledby="papan-h" className="wood-panel rounded-2xl p-3 text-white">
      <div className={untitled ? 'sr-only' : 'wood-header-pill rounded-full px-3.5 py-1.5 mb-2 flex items-center justify-center gap-2'}>
        <Trophy className="w-[18px] h-[18px] text-[#FACC15]" aria-hidden="true" />
        <h2 id="papan-h" className="text-[0.9375rem] font-bold text-[#FEF3C7]">Papan Peringkat</h2>
      </div>

      {rows === 'loading' && (
        <p className="py-3 flex items-center justify-center gap-2 text-[0.8125rem] text-[#FEF3C7]"><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />Memuat peringkat…</p>
      )}
      {rows === 'failed' && <p className="px-1 py-1.5 text-[0.8125rem] leading-snug text-[#FEF3C7]">Papan peringkat belum bisa dimuat. Kamu tetap bisa bermain seperti biasa.</p>}
      {Array.isArray(rows) && !list.length && <p className="px-1 py-1.5 text-[0.8125rem] leading-snug text-[#FEF3C7]">Belum ada nama di papan. Jadilah yang pertama!</p>}

      {shown.length > 0 && (
        <ol className={`space-y-1 ${all ? 'max-h-[220px] overflow-y-auto scroll-touch pr-1' : ''}`}>
          {shown.map((r, i) => (
            <li key={r.id} className={`flex items-center gap-2 rounded-lg px-2 py-1 text-[0.8125rem] ${r.id === uid ? 'bg-[#FACC15] text-[#2C1E18]' : 'bg-black/20'}`}>
              <span className="w-5 h-5 shrink-0 rounded-full flex items-center justify-center font-mono-num text-[0.6875rem] font-bold text-[#2C1E18]" style={{ background: MEDAL[i] ?? '#EADBC0' }}>{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-bold" title={`${r.name}, kelas ${r.gradeLevel}, tahap ${STAGES[r.stage - 1]?.name ?? ''}`}>{r.name}</span>
              <span className="text-[0.6875rem] opacity-90 whitespace-nowrap">Kls {r.gradeLevel}</span>
              <span className="font-mono-num font-bold whitespace-nowrap">{r.score.toLocaleString('id-ID')}</span>
            </li>
          ))}
        </ol>
      )}
      {list.length > FEW && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-1 w-full min-h-[36px] text-[0.8125rem] font-bold text-[#FDE68A] hover:text-white cursor-pointer">
          {all ? 'Tampilkan lima teratas' : `Lihat ${list.length} teratas`}
        </button>
      )}

      <div className="mt-2 pt-2 border-t border-white/20 px-1 text-[0.8125rem] text-[#FEF3C7]">
        {save ? (
          <p className="flex justify-between gap-2"><span>Skormu sekarang</span><span className="font-mono-num font-bold text-white">{leaderScore(save).toLocaleString('id-ID')}</span></p>
        ) : (
          <p className="leading-snug">Skormu muncul setelah kamu mulai bermain.</p>
        )}
        {save && uid && (
          <label className="mt-1 min-h-[40px] flex items-center gap-2.5 cursor-pointer leading-snug">
            <input type="checkbox" checked={joined} onChange={(e) => onJoin(e.target.checked)} className="w-5 h-5 shrink-0 accent-[#FACC15] cursor-pointer" />
            <span>Tampilkan namaku sebagai “{save.profile.name}”</span>
          </label>
        )}
        {!uid && <p className="mt-1 text-xs leading-snug">Masuk dengan Google untuk ikut papan ini. Yang tampil hanya nama pemain, kelas, tahap, dan skor.</p>}
      </div>
    </section>
  );
}

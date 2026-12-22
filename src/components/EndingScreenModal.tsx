import { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { ENDINGS } from '../data/endings';
import { GameSaveState, ResolvedDevice } from '../types/game';
import { leaderScore, outcome, targetsFor } from '../utils/coop';
import { downloadRekapCSV } from '../utils/storage';
import { CharacterPortrait } from './CharacterPortrait';
import { TargetList } from './TargetList';

interface EndingScreenModalProps {
  open: boolean;
  save: GameSaveState;
  displayDevice?: ResolvedDevice;
  onFreeRoam: () => void;
  onRestart: () => void;
}

/** The members' meeting: what was decided, and what the best result still asks. */
export function EndingScreenModal({ open, save, displayDevice = 'desktop', onFreeRoam, onRestart }: EndingScreenModalProps) {
  const [sure, setSure] = useState(false);
  if (!open) return null;

  const tier = outcome(save);
  const end = ENDINGS[tier];
  const { name, uniform, gender } = save.profile;
  const portrait = displayDevice === 'ifp' ? 92 : displayDevice === 'mobile' ? 56 : 72;

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1411]/85 flex items-center justify-center p-3 sm:p-4 safe-pt safe-pb">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hasil-h"
        className={`w-full ${displayDevice === 'ifp' ? 'max-w-4xl' : 'max-w-3xl'} max-h-[94dvh] flex flex-col overflow-hidden bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl text-[#2C1E18]`}
      >
        <div className="px-5 sm:px-7 pt-4 text-white flex items-end justify-between gap-3" style={{ background: end.color }}>
          <div className="pb-4 min-w-0">
            <p className="text-sm font-semibold opacity-90">Rapat Anggota · {end.kicker}</p>
            <h2 id="hasil-h" className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">{end.title}</h2>
          </div>
          <div className="hidden sm:flex items-end shrink-0" aria-hidden="true">
            <CharacterPortrait characterId="player" uniform={uniform} gender={gender} expression={end.faces.player} size={portrait} />
            <CharacterPortrait characterId="bu_rahma" expression={end.faces.rahma} size={portrait} />
            <CharacterPortrait characterId="sari" expression={end.faces.sari} size={portrait} />
            <CharacterPortrait characterId="dimas" expression={end.faces.dimas} size={portrait} />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto scroll-touch px-5 sm:px-7 py-4 space-y-4">
          <p className="text-[15px] sm:text-base leading-relaxed max-w-[65ch]">{end.story(name)}</p>
          <section aria-labelledby="nilai-h">
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <h3 id="nilai-h" className="font-bold">{end.ahead}</h3>
              <span className="shrink-0 text-sm text-[#6D5647]">Skor <span className="font-mono-num text-lg font-bold text-[#1D4ED8]">{leaderScore(save).toLocaleString('id-ID')}</span></span>
            </div>
            <TargetList targets={targetsFor(4, save)} />
          </section>
        </div>

        <div className="px-5 sm:px-7 py-3 border-t border-[#E5D3B3] bg-[#FBF3E2] flex flex-wrap gap-2.5">
          <button type="button" onClick={onFreeRoam} className="flex-1 min-w-[14rem] min-h-[46px] px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-sm sm:text-base cursor-pointer">
            {tier === 'juara' ? 'Lanjut mengelola koperasi' : 'Lanjut mengembangkan koperasi'}
          </button>
          <button type="button" onClick={() => downloadRekapCSV(save)} className="min-h-[46px] px-4 rounded-xl border border-[#CBB695] bg-white hover:bg-[#FEF3C7] font-bold text-sm inline-flex items-center gap-2 cursor-pointer">
            <Download className="w-4 h-4" aria-hidden="true" />
            Rekap CSV
          </button>
          <button
            type="button"
            onClick={() => (sure ? onRestart() : setSure(true))}
            onBlur={() => setSure(false)}
            className={`min-h-[46px] px-4 rounded-xl border font-bold text-sm inline-flex items-center gap-2 cursor-pointer ${sure ? 'border-[#B91C1C] bg-[#B91C1C] text-white' : 'border-[#CBB695] bg-white hover:bg-[#FEF3C7]'}`}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            {sure ? 'Hapus progres dan mulai baru' : 'Main dari awal'}
          </button>
        </div>
      </div>
    </div>
  );
}

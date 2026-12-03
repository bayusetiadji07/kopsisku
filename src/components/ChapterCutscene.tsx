import { useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { CutsceneData, PlayerGender, ResolvedDevice, UniformId } from '../types/game';
import { soundFX } from '../utils/sound';
import { CharacterPortrait } from './CharacterPortrait';

interface ChapterCutsceneProps {
  cutscene: CutsceneData | null;
  playerUniform: UniformId;
  playerGender?: PlayerGender;
  displayDevice?: ResolvedDevice;
  onContinue: () => void;
}

export function ChapterCutscene({
  cutscene,
  playerUniform,
  playerGender = 'female',
  displayDevice = 'desktop',
  onContinue,
}: ChapterCutsceneProps) {
  useEffect(() => {
    if (!cutscene) return;
    soundFX.playNotification();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'e') {
        e.preventDefault();
        soundFX.playBlip(600, 0.05, 0.04);
        onContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cutscene, onContinue]);

  if (!cutscene) return null;

  const isEnd = cutscene.kind === 'end';
  const isIfp = displayDevice === 'ifp';

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1411]/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 safe-pt safe-pb">
      <div
        className={`w-full ${
          isIfp ? 'max-w-2xl' : 'max-w-lg'
        } max-h-[90dvh] overflow-y-auto scroll-touch bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-2xl overflow-hidden text-[#2C1E18]`}
      >
        <div
          className={`px-5 sm:px-6 py-4 border-b border-[#E5D3B3] ${
            isEnd ? 'bg-[#0F766E] text-white' : 'bg-[#2C1E18] text-[#FFFBF2]'
          }`}
        >
          <p
            className={`${isIfp ? 'text-sm' : 'text-xs'} font-semibold ${
              isEnd ? 'text-emerald-100' : 'text-amber-300'
            }`}
          >
            {cutscene.subtitle}
          </p>
          <h2
            className={`font-display ${
              isIfp ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
            } font-extrabold mt-0.5`}
          >
            {cutscene.title}
          </h2>
        </div>

        <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start gap-4">
          <CharacterPortrait
            characterId={cutscene.speakerId}
            uniform={playerUniform}
            gender={playerGender}
            expression={cutscene.expression}
            size={isIfp ? 96 : 80}
          />
          <p
            className={`${
              isIfp ? 'text-base sm:text-lg' : 'text-sm sm:text-[15px]'
            } leading-relaxed text-[#2C1E18] text-center sm:text-left`}
          >
            {cutscene.narration}
          </p>
        </div>

        <div className="px-5 sm:px-6 pb-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundFX.playBlip(600, 0.05, 0.04);
              onContinue();
            }}
            className={`${
              isIfp ? 'min-h-[50px] px-6 text-base' : 'min-h-[44px] px-5 text-sm'
            } py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap`}
          >
            <span>{isEnd ? 'Lanjut ke Bab Berikutnya' : 'Mulai Bab Ini'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { DialogLine, PlayerGender, ResolvedDevice, UniformId } from '../types/game';
import { soundFX } from '../utils/sound';
import { CharacterPortrait } from './CharacterPortrait';

interface DialogBoxProps {
  lines: DialogLine[];
  playerUniform: UniformId;
  playerGender?: PlayerGender;
  displayDevice?: ResolvedDevice;
  onFinish: () => void;
}

export function DialogBox({
  lines,
  playerUniform,
  playerGender = 'female',
  displayDevice = 'desktop',
  onFinish,
}: DialogBoxProps) {
  const [lineIndex, setLineIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const currentLine = lines[lineIndex];
  const fullText = currentLine?.text ?? '';
  const isTyping = charCount < fullText.length;

  useEffect(() => {
    setLineIndex(0);
    setCharCount(0);
  }, [lines]);

  useEffect(() => {
    if (!currentLine) return;
    if (charCount >= fullText.length) return;

    const timer = window.setTimeout(() => {
      setCharCount((c) => c + 1);
      if (charCount % 3 === 0) {
        soundFX.playTypeTick();
      }
    }, 20);

    return () => window.clearTimeout(timer);
  }, [charCount, fullText, currentLine]);

  const handleAdvance = () => {
    if (!currentLine) return;
    if (isTyping) {
      setCharCount(fullText.length);
      return;
    }
    soundFX.playBlip(580, 0.04, 0.04);
    if (lineIndex + 1 < lines.length) {
      setLineIndex((i) => i + 1);
      setCharCount(0);
    } else {
      onFinish();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'e') {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!currentLine) return null;

  const isLastLine = lineIndex + 1 >= lines.length;
  const isIfp = displayDevice === 'ifp';

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 safe-pb safe-px sm:p-5 flex justify-center pointer-events-none">
      <div
        onClick={handleAdvance}
        role="dialog"
        aria-label={`Dialog ${currentLine.speakerName}`}
        className={`pointer-events-auto w-full ${
          isIfp ? 'max-w-4xl p-5 sm:p-6' : 'max-w-3xl p-3.5 sm:p-5'
        } bg-[#FFFBF2] border-2 border-[#3E2723] rounded-2xl shadow-xl cursor-pointer`}
      >
        <div className="flex items-start gap-3 sm:gap-4">
          <CharacterPortrait
            characterId={currentLine.speakerId}
            uniform={playerUniform}
            gender={playerGender}
            expression={currentLine.expression ?? 'normal'}
            look={currentLine.look}
            size={isIfp ? 92 : 68}
          />

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mb-1.5">
              <span
                className={`font-display ${
                  isIfp ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
                } font-bold text-[#2C1E18]`}
              >
                {currentLine.speakerName}
              </span>
              <span
                className={`${isIfp ? 'text-sm' : 'text-xs'} text-[#6D5647]`}
              >
                · {currentLine.speakerRole}
              </span>
            </div>

            <p
              className={`leading-relaxed text-[#2C1E18] ${
                isIfp
                  ? 'text-base sm:text-lg md:text-xl min-h-[3.8rem]'
                  : 'text-sm sm:text-base min-h-[3.2rem]'
              }`}
            >
              {fullText.slice(0, charCount)}
            </p>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span
                className={`${
                  isIfp ? 'text-sm' : 'text-xs'
                } font-mono-num text-[#8C715D]`}
              >
                {lineIndex + 1} / {lines.length}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAdvance();
                }}
                className={`${
                  isIfp
                    ? 'min-h-[48px] px-5 py-2 text-base'
                    : 'min-h-[44px] px-4 py-1.5 text-xs sm:text-sm'
                } rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap`}
              >
                <span>{isTyping ? 'Tampilkan' : isLastLine ? 'Tutup' : 'Lanjut'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

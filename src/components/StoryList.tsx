import { Check, Lock, MapPin } from 'lucide-react';
import { GameSaveState } from '../types/game';
import { PARTS, STORIES, Story, StoryLog, nextPart, partsDone, storiesTold, storyState } from '../utils/cerita';
import { jam } from '../utils/dayCycle';
import { HOURS, isOpen } from '../utils/habits';

interface StoryListProps {
  log: StoryLog;
  save: GameSaveState;
  onGuide: (s: Story) => void;
}

/** The neighbours' stories: how far each has come, and what was advised along the way. */
export function StoryList({ log, save, onGuide }: StoryListProps) {
  const { gradeLevel } = save.profile;
  return (
    <section className="mt-4" aria-labelledby="cerita-warga">
      <h3 id="cerita-warga" className="font-display font-bold">Cerita Warga</h3>
      <p className="text-sm text-[#5D473A]">
        Setiap cerita punya tiga bagian dan berlanjut keesokan harinya. <strong>{storiesTold(log)} dari {STORIES.length} tamat.</strong>
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {STORIES.map((s) => {
          const state = storyState(log, s, save.day, save);
          const done = partsDone(log, s);
          const made = log[s.id]?.choice;
          const advice = made && s.parts(gradeLevel, made)[1].decide!.options[made].label;
          const hours = HOURS[s.from.id];
          const locked = state === 'terkunci';
          return (
            <li key={s.id} className={`rounded-xl border p-3 flex flex-col gap-2 ${locked ? 'bg-[#FAF5EB] border-[#E5D3B3]/70' : state === 'siap' ? 'bg-[#ECFDF5] border-[#0F766E]/50' : 'bg-white border-[#E5D3B3]'}`}>
              <div className="flex items-start justify-between gap-3">
                <p className={`min-w-0 font-bold leading-snug ${locked ? 'text-[#755D4C]' : ''}`}>{s.title}</p>
                <span className="shrink-0 flex gap-1 pt-0.5" role="img" aria-label={`${done} dari ${PARTS} bagian selesai`}>
                  {Array.from({ length: PARTS }, (_, i) => (
                    <span key={i} className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs font-bold ${i < done ? 'bg-[#0F766E] border-[#0F766E] text-white' : 'bg-white border-[#CBB695] text-[#6D5647]'}`}>
                      {i < done ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : i + 1}
                    </span>
                  ))}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#6D5647]">
                {state === 'siap' && done > 0 ? `Berikutnya: ${nextPart(log, s, gradeLevel)!.title}.` : s.about}
                {advice && ` Saranmu: ${advice.toLowerCase()}.`}
                {state === 'siap' && hours && !isOpen(s.from.id, save.timeMinutes) && ` Bisa ditemui pukul ${jam(hours.from)}–${jam(hours.to)}.`}
              </p>
              <div className="mt-auto">
                {state === 'siap' ? (
                  <button type="button" onClick={() => onGuide(s)} className="min-h-[40px] px-3 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    Temui {s.from.name}
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#6D5647]">
                    {locked && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
                    {locked ? `Terbuka di Bab ${s.chapter}` : state === 'besok' ? 'Berlanjut besok' : 'Tamat'}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

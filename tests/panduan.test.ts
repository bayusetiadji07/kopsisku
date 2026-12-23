/** The first day's guide: one thing at a time, never stuck, never shown to someone who knows the game. */
import { describe, expect, it } from 'vitest';
import { STORY_STEPS } from '../src/data/storyData';
import { HabitId } from '../src/types/game';
import { SCHOOL_OPENS, WAKE_EARLY } from '../src/utils/dayCycle';
import { getWorldMap } from '../src/world/mapData';
import { NEW_PANDUAN, NO_PANDUAN, PANDUAN, Situation, panduanStep, parsePanduan } from '../src/utils/panduan';

type Change = Omit<Partial<Situation>, 'save'> & { save?: Partial<Situation['save']> };
const at = ({ save, ...rest }: Change = {}): Situation => ({
  habits: [], planned: false, seen: NEW_PANDUAN, ...rest,
  save: { day: 1, timeMinutes: WAKE_EARLY, stepIndex: 0, storyCompleted: false, ...save },
});
const now = (c?: Change) => panduanStep(at(c))?.id ?? null;
const morning: HabitId[] = ['bangun_pagi', 'beribadah', 'makan_sehat'];

describe('the first day', () => {
  it('walks through the day in order', () => {
    const seen = [
      now(),
      now({ habits: ['bangun_pagi'] }),
      now({ habits: ['bangun_pagi', 'beribadah'] }),
      now({ habits: morning }),
      ...[0, 1, 2, 3, 4, 5].map((stepIndex) => now({ habits: morning, planned: true, save: { stepIndex, timeMinutes: 420 } })),
      now({ seen: { ...NEW_PANDUAN, buku: true }, habits: morning, planned: true, save: { stepIndex: 5, timeMinutes: 1070 } }),
    ];
    expect(seen).toEqual(PANDUAN.map((p) => p.id));
  });

  it('leaves the morning behind once the player is at school', () => {
    expect(now({ planned: true, save: { timeMinutes: SCHOOL_OPENS } })).toBe('rahma');
    expect(now({ planned: true, save: { stepIndex: 2, timeMinutes: 420 } })).toBe('anggaran');
  });

  it('does not ask for the alarm clock when it has stopped ringing', () => {
    expect(now({ save: { timeMinutes: 365 } })).toBe('ibadah');
  });

  it('is silent between the last lesson and the evening, then leads home whatever is left', () => {
    const busy = { seen: { ...NEW_PANDUAN, buku: true }, planned: true };
    expect(now({ ...busy, save: { stepIndex: 7, timeMinutes: 700 } })).toBeNull();
    expect(now({ save: { timeMinutes: 1100 } })).toBe('tidur');
  });

  it('ends with the first night, and stays away when closed or never started', () => {
    expect(now({ save: { day: 2 } })).toBeNull();
    expect(now({ seen: NO_PANDUAN })).toBeNull();
  });

  it('points at things that stand in the first map', () => {
    const ids = new Set(getWorldMap('school').stations.map((i) => i.id));
    for (const p of PANDUAN) if (p.target) expect(ids.has(p.target), p.id).toBe(true);
  });

  it('follows the opening of the story, in its order', () => {
    expect(STORY_STEPS.slice(0, 5).map((s) => s.id)).toEqual(['b1_intro_bu_rahma', 'b1_check_shelf', 'b1_anggaran', 'b1_go_wholesale', 'b1_kemas']);
  });

  it('keeps every line short enough for a phone', () => {
    for (const p of PANDUAN) for (const touch of [true, false]) expect(p.how(touch).length, p.id).toBeLessThanOrEqual(95);
  });
});

describe('what is kept on the device', () => {
  it('comes back the same, and an older game gets no guide', () => {
    expect(parsePanduan(JSON.stringify(NEW_PANDUAN))).toEqual(NEW_PANDUAN);
    for (const raw of [null, '', 'x', '[]', '5', '{"on":"ya"}']) expect(parsePanduan(raw)).toEqual(NO_PANDUAN);
  });
});

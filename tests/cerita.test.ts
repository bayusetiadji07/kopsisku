/** Stories of the neighbours: sums that carry over, one night between parts, and advice that shows in the world. */
import { describe, expect, it } from 'vitest';
import {
  EMPTY_STORIES, PARTS, STORIES, Saran, StoryLog, finishPart, nextPart, parseStories, partsDone, signs, storiesTold, storyOf, storyState, tellers,
} from '../src/utils/cerita';
import { NO_FITTINGS, getWorldMap, isFitted } from '../src/world/mapData';

const at = (chapter: number, storyCompleted = false) => ({ chapter, storyCompleted });
const [tini] = STORIES;
const choices: Saran[] = ['a', 'b'];
const every = STORIES.flatMap((s) => ([7, 8, 9] as const).flatMap((g) => choices.map((c) => ({ s, g, c, parts: s.parts(g, c) }))));

describe('the worksheets', () => {
  it('have clean answers and right options at every grade and after either decision', () => {
    for (const { s, g, c, parts } of every) {
      expect(parts).toHaveLength(PARTS);
      parts.forEach((p, i) => {
        const where = `${s.id} ${i + 1} kelas ${g} ${c}`;
        const ch = p.make();
        expect(ch.id).toBe(`cerita_${s.id}_${i + 1}`);
        expect(ch.steps!.some((x) => x.skill === 'literasi'), where).toBe(true);
        expect(ch.steps!.filter((x) => x.inputType !== 'choice').length, where).toBeGreaterThanOrEqual(2);
        for (const x of ch.steps!) {
          if (x.inputType === 'choice') {
            expect(new Set(x.choices!.map((o) => o.id)).size, where).toBe(3);
            expect(x.choices!.some((o) => o.id === x.expectedChoiceId), where).toBe(true);
          } else {
            expect(Number.isInteger(x.expectedAnswer) && x.expectedAnswer > 0, `${where}: ${x.title} ${x.expectedAnswer}`).toBe(true);
          }
        }
        expect(JSON.stringify([ch, p])).not.toMatch(/NaN|undefined|Infinity/);
      });
    }
  });

  it('really work out to what the worked solution says', () => {
    let checked = 0;
    for (const { s, g, parts } of every) for (const p of parts) for (const x of p.make().steps!) {
      if (x.inputType === 'choice') continue;
      const sum = x.hints.pembahasan.split(' = ')[0].replace(/Rp|\./g, '').replace(/,/g, '.').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
      if (!/^[\d\s.+\-*/()]+$/.test(sum)) continue;
      const got = Function(`return ${sum}`)() as number;
      expect(got, `${s.id} kelas ${g} ${x.title}: ${sum}`).toBeCloseTo(x.expectedAnswer, 6);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(200);
  });

  it('carry the figure of one part into the next', () => {
    for (const g of [7, 8, 9] as const) for (const c of choices) {
      const [one, , three] = tini.parts(g, c);
      const laba = one.make().steps!.find((x) => x.title === 'Laba sehari')!.expectedAnswer;
      expect(three.make().passage!.paragraphs.join(' ')).toContain(laba.toLocaleString('id-ID'));
    }
  });

  it('ask for advice once, at the end of the second part', () => {
    for (const { parts } of every) expect(parts.map((p) => Boolean(p.decide))).toEqual([false, true, false]);
  });
});

describe('how a story goes on', () => {
  it('opens with its chapter, then waits a night between parts', () => {
    for (const s of STORIES) {
      if (s.chapter > 1) expect(storyState(EMPTY_STORIES, s, 1, at(s.chapter - 1))).toBe('terkunci');
      expect(storyState(EMPTY_STORIES, s, 1, at(s.chapter))).toBe('siap');
    }
    let log: StoryLog = finishPart(EMPTY_STORIES, 'tini', 3);
    expect(storyState(log, tini, 3, at(1))).toBe('besok');
    expect(tellers(log, 3, at(1))).not.toContain(tini);
    expect(storyState(log, tini, 4, at(1))).toBe('siap');
    log = finishPart(finishPart(log, 'tini', 4, 'b'), 'tini', 5);
    expect(log.tini).toEqual({ parts: 3, day: 5, choice: 'b' });
    expect(storyState(log, tini, 9, at(6))).toBe('tamat');
    expect(nextPart(log, tini, 8)).toBeNull();
    expect([partsDone(log, tini), storiesTold(log)]).toEqual([3, 1]);
  });

  it('only counts the worksheet that is due', () => {
    expect(storyOf(EMPTY_STORIES, 'cerita_tini_1')).toBe(tini);
    expect(storyOf(EMPTY_STORIES, 'cerita_tini_2')).toBeNull();
    expect(storyOf(finishPart(EMPTY_STORIES, 'tini', 1), 'cerita_tini_1')).toBeNull();
    expect(storyOf(EMPTY_STORIES, 'bonus_menu')).toBeNull();
  });
});

describe('what the advice leaves behind', () => {
  const props = getWorldMap('school').props;

  it('stands there the next morning, and only what was chosen', () => {
    for (const s of STORIES) for (const c of choices) {
      const log = finishPart(finishPart(EMPTY_STORIES, s.id, 1), s.id, 2, c);
      expect(Object.values(signs(log, 2)).every((n) => n === 0)).toBe(true);
      const up = signs(log, 3);
      expect(Object.entries(up).filter(([, n]) => n).map(([k]) => k)).toEqual([`${s.id}_${c}`]);
      const extra = props.filter((p) => isFitted(p, { ...NO_FITTINGS, ...up }) && !isFitted(p, NO_FITTINGS));
      expect(extra).toHaveLength(1);
      expect(signs(finishPart(log, s.id, 3), 3)).toEqual(up);
    }
  });
});

describe('what is kept on the device', () => {
  it('comes back the same', () => {
    const log = finishPart(finishPart(finishPart(EMPTY_STORIES, 'budi', 1), 'budi', 2, 'a'), 'ijah', 2);
    expect(parseStories(JSON.stringify(log))).toEqual(log);
  });

  it('survives nonsense, and asks again when the advice is lost', () => {
    for (const raw of [null, '', 'x', 'null', '[]', '5', '{"tini":{"parts":9,"day":1},"jali":3,"hantu":{"parts":1,"day":1}}']) expect(parseStories(raw)).toEqual({});
    expect(parseStories('{"tini":{"parts":3,"day":4,"choice":"z"}}')).toEqual({ tini: { parts: 1, day: 4 } });
  });
});

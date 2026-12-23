/** Practice from the pupil's own mistakes: what is written down, when it returns, and which topic comes up. */
import { describe, expect, it } from 'vitest';
import { createInitialSaveState } from '../src/data/storyData';
import { ChallengeData } from '../src/types/game';
import {
  BANK, EMPTY_PRACTICE, MASTERED, PLAN_SIZE, Practice, addSlip, dueOn, familyOf, finishSheet, isMastered, makeDrill, nextItem, parsePractice,
  planDone, planFor, weakTopics,
} from '../src/utils/latihan';

const fresh = () => createInitialSaveState('Alya', 'smp-biru').categoryStats;
const sheet = (key: string, grade: 7 | 8 | 9 = 7) => BANK[key].make(grade);
const wrong = (p: Practice, c: ChallengeData, day: number, step = 0, yours = 'Rp1.000') => addSlip(p, c, { step, yours }, day);

describe('the bank', () => {
  it('files every worksheet under the id and topic it really has', () => {
    for (const [key, { category, make }] of Object.entries(BANK)) for (const g of [7, 8, 9] as const) {
      const c = make(g);
      expect([familyOf(c.id), c.category], key).toEqual([key, category]);
    }
  });

  it('has enough in each topic not to repeat itself within days', () => {
    const count: Record<string, number> = {};
    for (const { category } of Object.values(BANK)) count[category] = (count[category] ?? 0) + 1;
    expect(Object.keys(count)).toHaveLength(5);
    expect(Math.min(...Object.values(count))).toBeGreaterThanOrEqual(5);
  });

  it('practises without touching cash, stock, habits or debts', () => {
    for (const key of [...Object.keys(BANK), 'sikap_uang_temuan', 'cerita_tini']) {
      const c = makeDrill(key, BANK[key]?.category ?? 'Data', 8);
      expect(c.id).toBe(`latihan_${key}`);
      expect(familyOf(c.id)).toBe(key);
      expect([c.stationKind, c.cashDeltaCorrect, c.cashDeltaWrong, c.satisfactionDeltaCorrect, c.satisfactionDeltaWrong]).toEqual(['kebiasaan', 0, 0, 0, 0]);
      expect([c.habit, c.goods, c.credit, c.triggersDeliveryBox].some(Boolean)).toBe(false);
      if (!BANK[key]) expect(c.category).toBe('Data');
    }
  });

  it('takes the time stamp off a random event', () => {
    expect(familyOf('event_roti_1798005399050')).toBe('event_roti');
    expect(familyOf('cerita_tini_2')).toBe('cerita_tini');
    expect(familyOf('challenge_b4_opname')).toBe('challenge_b4_opname');
  });
});

describe('the book of mistakes', () => {
  it('keeps the question, the answer given and the worked solution', () => {
    const c = sheet('bonus_struk');
    const [e] = wrong(EMPTY_PRACTICE, c, 3, 2, 'Rp5.000').book;
    expect(e).toMatchObject({ key: 'bonus_struk', title: c.stationTitle, day: 3, due: 4, level: 0 });
    expect(e.slips[0]).toMatchObject({ ask: c.steps![2].prompt, yours: 'Rp5.000', cara: c.steps![2].hints.pembahasan });
  });

  it('writes one line per question, and starts over with new figures another day', () => {
    const c = sheet('bonus_struk');
    let p = wrong(EMPTY_PRACTICE, c, 3, 2, 'Rp1');
    p = wrong(p, c, 3, 2, 'Rp2');
    p = wrong(p, c, 3, 3, 'Rp3');
    expect(p.book).toHaveLength(1);
    expect(p.book[0].slips.map((s) => s.yours)).toEqual(['Rp2', 'Rp3']);
    expect(wrong(p, sheet('bonus_struk'), 5).book[0].slips).toHaveLength(1);
  });

  it('comes back after one, two and four days, then counts as mastered', () => {
    let p = wrong(EMPTY_PRACTICE, sheet('bonus_kaos'), 1);
    const days: number[] = [];
    for (let day = 1; day < 20; day++) {
      if (!dueOn(p, day).length) continue;
      days.push(day);
      p = finishSheet(p, 'latihan_bonus_kaos', true, day);
    }
    expect(days).toEqual([2, 4, 8]);
    expect(p.book[0].level).toBe(MASTERED);
    expect(isMastered(p.book[0])).toBe(true);
  });

  it('is not fooled by doing it again at once, by a slip, or by reading the solution', () => {
    const p = wrong(EMPTY_PRACTICE, sheet('bonus_kaos'), 1);
    expect(finishSheet(p, 'bonus_kaos', true, 1)).toEqual(p);
    expect(finishSheet(p, 'bonus_kaos', false, 2).book[0].level).toBe(0);
    const up = finishSheet(p, 'bonus_kaos', true, 2);
    expect(up.book[0]).toMatchObject({ level: 1, due: 4 });
    expect(wrong(up, sheet('bonus_kaos'), 4).book[0]).toMatchObject({ level: 0, due: 5 });
  });

  it('keeps its own title when practised with a question of the same topic', () => {
    const c = { ...sheet('data_cuaca'), id: 'cerita_budi_1', stationTitle: 'Siapa yang Datang?' };
    const p = wrong(EMPTY_PRACTICE, c, 1);
    expect(wrong(p, makeDrill('cerita_budi', 'Data', 7), 2).book).toMatchObject([{ key: 'cerita_budi', title: 'Siapa yang Datang?' }]);
  });

  it('never grows without end, and lets go of what is mastered first', () => {
    let p = EMPTY_PRACTICE;
    const base = sheet('coop_laci');
    p = wrong(p, { ...base, id: 'lama' }, 1);
    p = wrong(p, { ...base, id: 'dikuasai' }, 1);
    p = { ...p, book: p.book.map((e) => (e.key === 'dikuasai' ? { ...e, level: MASTERED } : e)) };
    for (let i = 0; i < 39; i++) p = wrong(p, { ...base, id: `soal${i}x` }, 2);
    expect(p.book).toHaveLength(40);
    expect(p.book.some((e) => e.key === 'dikuasai')).toBe(false);
    expect(p.book.some((e) => e.key === 'lama')).toBe(true);
  });
});

describe('the practice of the day', () => {
  it('puts the shakiest topic first, and one lucky answer is not enough', () => {
    const s = fresh();
    s.Bilangan = { attempts: 10, correct: 9, points: 0 };
    s.Persentase = { attempts: 8, correct: 2, points: 0 };
    s.Data = { attempts: 1, correct: 1, points: 0 };
    s['Konversi Satuan'] = { attempts: 9, correct: 9, points: 0 };
    const order = weakTopics(s);
    expect(order[0]).toBe('Persentase');
    expect(order.indexOf('Proporsi')).toBeLessThan(order.indexOf('Data'));
    expect(order.indexOf('Data')).toBeLessThan(order.indexOf('Bilangan'));
  });

  it('sets out what is due and a weak topic, and stays the same all day', () => {
    const s = fresh();
    s.Proporsi = { attempts: 6, correct: 1, points: 0 };
    const p = planFor(wrong(EMPTY_PRACTICE, sheet('bonus_kaos'), 1), s, 2);
    expect(p.plan!.items).toHaveLength(PLAN_SIZE);
    expect(p.plan!.items[0]).toMatchObject({ key: 'bonus_kaos', why: 'ulang' });
    expect(p.plan!.items[1]).toMatchObject({ category: 'Proporsi', why: 'lemah' });
    expect(planFor(p, s, 2)).toBe(p);
    expect(nextItem(p, 3)).toBeNull();
  });

  it('is done when both are, whatever the score, and only through practice', () => {
    let p = planFor(EMPTY_PRACTICE, fresh(), 5);
    const [a, b] = p.plan!.items;
    expect(a.key).not.toBe(b.key);
    p = finishSheet(p, a.key, true, 5);
    expect(nextItem(p, 5)?.key).toBe(a.key);
    p = finishSheet(p, `latihan_${a.key}`, false, 5);
    expect([nextItem(p, 5)?.key, planDone(p)]).toEqual([b.key, false]);
    p = finishSheet(p, `latihan_${b.key}`, true, 5);
    expect([nextItem(p, 5), planDone(p)]).toEqual([null, true]);
  });

  it('does not set the same worksheet two days running', () => {
    let p = EMPTY_PRACTICE;
    let before: string[] = [];
    for (let day = 1; day <= 30; day++) {
      p = planFor(p, fresh(), day);
      const now = p.plan!.items.map((i) => i.key);
      expect(now.some((k) => before.includes(k))).toBe(false);
      before = now;
    }
  });
});

describe('what is kept on the device', () => {
  it('comes back the same', () => {
    const p = planFor(wrong(EMPTY_PRACTICE, sheet('bonus_kaos'), 1), fresh(), 2);
    expect(parsePractice(JSON.stringify(p))).toEqual(p);
  });

  it('survives nonsense', () => {
    for (const raw of [null, '', 'x', 'null', '[]', '5', '{"book":[null,{"key":"a"}],"plan":{"day":1,"items":[{"key":1}]},"recent":3}']) expect(parsePractice(raw)).toEqual(EMPTY_PRACTICE);
  });
});

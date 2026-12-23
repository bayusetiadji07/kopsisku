import { describe, expect, it } from 'vitest';
import { GradeLevel } from '../src/types/game';
import {
  EMPTY_SPRINT,
  Question,
  SPRINTS,
  SPRINT_SCORE,
  countUp,
  finishSprint,
  nextQuestion,
  parseSprint,
  sprintById,
  starsFor,
} from '../src/utils/sprint';
import { formatRupiah as rp } from '../src/utils/storage';

const GRADES: GradeLevel[] = [7, 8, 9];
const many = (id: Question['kind'], grade: GradeLevel, right: number) =>
  Array.from({ length: 300 }, () => nextQuestion(id, grade, right, null));

describe.each(GRADES)('hitung cepat kelas %i', (grade) => {
  it.each([0, 6])('gives change questions with one right answer out of four, streak %i', (right) => {
    for (const q of many('kembalian', grade, right)) {
      if (q.kind !== 'kembalian') throw new Error('jenis');
      expect(q.answer).toBe(q.paid - q.total);
      expect(q.answer).toBeGreaterThan(0);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options.filter((n) => n === q.answer)).toHaveLength(1);
      for (const n of q.options) {
        expect(n).toBeGreaterThan(0);
        expect(n).toBeLessThan(q.paid);
      }
      expect(q.how).toContain(`Kembaliannya ${rp(q.answer)}.`);
    }
  });

  it.each([0, 6])('asks for goods that can add up to the money, streak %i', (right) => {
    for (const q of many('bungkus', grade, right)) {
      if (q.kind !== 'bungkus') throw new Error('jenis');
      expect(new Set(q.goods.map((g) => g.id)).size).toBe(6);
      const sum = q.goods.filter((g) => q.sample.includes(g.id)).reduce((n, g) => n + g.price, 0);
      expect(sum).toBe(q.target);
      // One item alone would need no adding
      expect(q.sample.length).toBeGreaterThanOrEqual(2);
      expect(q.how).toContain(rp(q.target));
    }
  });

  it.each([0, 6])('shows bills that are right about half the time, streak %i', (right) => {
    const all = many('nota', grade, right);
    for (const q of all) {
      if (q.kind !== 'nota') throw new Error('jenis');
      const [a, b] = q.line.split(/ [×+] /).map((t) => Number(t.replace(/\D/g, '')));
      expect(q.right).toBe(q.line.includes('×') ? a * b : a + b);
      expect(q.shown === q.right).toBe(q.answer);
      expect(q.shown).toBeGreaterThan(0);
      expect(q.how).toContain(rp(q.right));
    }
    const honest = all.filter((q) => q.kind === 'nota' && q.answer).length;
    expect(honest).toBeGreaterThan(90);
    expect(honest).toBeLessThan(210);
  });

  it('does not ask the same thing twice running', () => {
    for (const { id } of SPRINTS) {
      let last: string | null = null;
      for (let i = 0; i < 200; i++) {
        const q: Question = nextQuestion(id, grade, i % 8, last);
        expect(q.key).not.toBe(last);
        last = q.key;
      }
    }
  });
});

it('counts on in steps that add up to the change', () => {
  for (const [total, paid] of [[7500, 10000], [12300, 50000], [5000, 10000], [99900, 100000], [30000, 100000]]) {
    const steps = [...countUp(total, paid).matchAll(/Rp([\d.]+) sampai/g)].map((m) => Number(m[1].replace(/\./g, '')));
    expect(steps.every((n) => n > 0)).toBe(true);
    expect(steps.reduce((a, b) => a + b, 0)).toBe(paid - total);
  }
});

describe('bintang dan rekor', () => {
  it('takes wrong answers off, so guessing does not pay', () => {
    const nota = sprintById('nota');
    expect(starsFor(nota, 12, 0, true)).toBe(3);
    expect(starsFor(nota, 15, 15, true)).toBe(0);
    expect(starsFor(nota, 9, 1, false)).toBe(3);
    expect(starsFor(nota, 5, 5, false)).toBe(1);
  });

  it('pays each star once a day', () => {
    const one = finishSprint(EMPTY_SPRINT, 'kembalian', 3, { right: 4, wrong: 0, timed: true });
    expect(one).toMatchObject({ stars: 1, score: SPRINT_SCORE, record: true });
    const same = finishSprint(one.log, 'kembalian', 3, { right: 4, wrong: 0, timed: true });
    expect(same).toMatchObject({ stars: 1, score: 0, record: false });
    const better = finishSprint(same.log, 'kembalian', 3, { right: 9, wrong: 0, timed: true });
    expect(better).toMatchObject({ stars: 3, score: 2 * SPRINT_SCORE, record: true });
    const worse = finishSprint(better.log, 'kembalian', 3, { right: 0, wrong: 2, timed: true });
    expect(worse).toMatchObject({ stars: 0, score: 0 });
    expect(finishSprint(worse.log, 'kembalian', 3, { right: 9, wrong: 0, timed: true }).score).toBe(0);
    expect(finishSprint(worse.log, 'kembalian', 4, { right: 9, wrong: 0, timed: true }).score).toBe(3 * SPRINT_SCORE);
  });

  it('keeps calm rounds out of the records', () => {
    const calm = finishSprint(EMPTY_SPRINT, 'bungkus', 1, { right: 10, wrong: 0, timed: false });
    expect(calm).toMatchObject({ stars: 3, record: false });
    expect(calm.log.best.bungkus).toBeUndefined();
  });

  it('survives a damaged save', () => {
    const { log } = finishSprint(EMPTY_SPRINT, 'nota', 2, { right: 8, wrong: 1, timed: true });
    expect(parseSprint(JSON.stringify(log))).toEqual(log);
    for (const bad of [null, '', '{', '[]', '5', '{"best":{"nota":-3,"kembalian":"9"},"paid":{"nota":{"day":1,"stars":9}},"rounds":-1}'])
      expect(parseSprint(bad)).toEqual(EMPTY_SPRINT);
  });
});

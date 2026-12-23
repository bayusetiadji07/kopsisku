import { describe, expect, it } from 'vitest';
import { GradeLevel } from '../src/types/game';
import { BUYERS, GOODS, drawFor, generateLayani } from '../src/utils/serve';
import { SALE_DRAW } from '../src/utils/shopStock';
import {
  DebtBook, EMPTY_BOOK, addDebt, askDebt, canAsk, checkRules, mayOwe, nextPart, owedAll, owedBy, parseDebts, payChance, recordOf, settleDebts,
} from '../src/utils/debt';

const GRADES: GradeLevel[] = [7, 8, 9];
const always = () => 0;
const never = () => 0.999;

describe('melayani pembeli', () => {
  it.each(GRADES)('the bag adds up to the total, grade %i', (grade) => {
    for (let i = 0; i < 200; i++) {
      const c = generateLayani(grade);
      const [take, sum] = c.steps!;
      const worth = take.shelf!.reduce((n, g) => n + g.price * (take.wanted![g.id] ?? 0), 0);
      expect(sum.expectedAnswer).toBe(worth);
      expect(c.cashDeltaCorrect).toBe(worth);
      const units = Object.values(take.wanted!).reduce((n, q) => n + q, 0);
      expect(c.goods!.alatTulis + c.goods!.snack + c.goods!.atribut).toBe(units);
    }
  });

  it('never asks for goods from an empty shelf', () => {
    for (let i = 0; i < 150; i++) {
      const c = generateLayani(GRADES[i % 3], { stock: { alatTulis: 40, snack: 0, atribut: 0 } });
      expect(c.goods!.snack + c.goods!.atribut).toBe(0);
      expect(c.steps![0].shelf!.find((g) => g.id === 'air')!.out).toBe(true);
    }
  });

  it('still works when every shelf is bare', () => {
    expect(generateLayani(8, { stock: { alatTulis: 0, snack: 0, atribut: 0 } }).steps).toHaveLength(3);
  });

  it('asks in riddles only above grade 7, and keeps the receipt for later', () => {
    const clues = GOODS.flatMap((g) => g.clues);
    const has = (grade: GradeLevel) => {
      const note = generateLayani(grade).passage!.paragraphs[0];
      return clues.some((q) => note.includes(q));
    };
    for (let i = 0; i < 40; i++) {
      expect(has(7)).toBe(false);
      expect(has(8)).toBe(true);
      expect(has(9)).toBe(true);
    }
    const c = generateLayani(9);
    expect(c.table).toBeUndefined();
    expect(c.steps![0].table).toBeUndefined();
    expect(c.steps![1].table!.rows.length).toBeGreaterThan(1);
  });

  it('gives each article one riddle of its own', () => {
    const clues = GOODS.flatMap((g) => g.clues);
    expect(new Set(clues).size).toBe(clues.length);
    const price = (id: string) => GOODS.find((g) => g.id === id)!.price;
    expect(price('buku_tulis')).toBeLessThan(price('buku_gambar'));
    expect(price('air')).toBeLessThan(price('teh'));
    expect(price('teh')).toBeGreaterThan(4000);
    expect(price('roti')).toBe(3000);
  });

  it('takes the stock from the shelves the buyer used', () => {
    expect(drawFor({ alatTulis: 3, snack: 0, atribut: 0 }, SALE_DRAW)).toEqual({ alatTulis: 9, snack: 0, atribut: 0 });
    expect(drawFor({ alatTulis: 9, snack: 0, atribut: 0 }, SALE_DRAW)).toEqual({ alatTulis: 20, snack: 0, atribut: 0 });
    expect(drawFor({ alatTulis: 1, snack: 1, atribut: 0 }, SALE_DRAW)).toEqual({ alatTulis: 3, snack: 3, atribut: 0 });
    expect(drawFor({ alatTulis: 0, snack: 0, atribut: 0 }, SALE_DRAW)).toEqual(SALE_DRAW);
  });

  it('counts what is paid now and what is owed', () => {
    for (let i = 0; i < 150; i++) {
      const c = generateLayani(GRADES[i % 3], { buyer: 'Maya', credit: { owed: 4000 } });
      const { who, short, paid } = c.credit!;
      expect(who).toBe('Maya');
      expect(paid).toBeGreaterThan(0);
      expect(short).toBeGreaterThan(0);
      expect(short + paid).toBe(c.steps![1].expectedAnswer);
      expect(c.cashDeltaCorrect).toBe(paid);
      expect(c.steps![2].expectedAnswer).toBe(short + 4000);
    }
  });
});

describe('buku utang', () => {
  it('lets the record decide who may owe', () => {
    expect(BUYERS.map((b) => mayOwe(EMPTY_BOOK, b, 8000))).toEqual([true, true, false, false]);
    expect(mayOwe(EMPTY_BOOK, 'Riko', 25500)).toBe(false);
    const book = addDebt(EMPTY_BOOK, 'Riko', 20000, 'penuh', 4);
    expect(mayOwe(book, 'Riko', 5000)).toBe(true);
    expect(checkRules(book, 'Riko', 5500).map((r) => r.ok)).toEqual([false, true, true]);
    expect(canAsk(book, 4)).toBe(false);
    expect(canAsk(book, 5)).toBe(true);
  });

  it('is settled on the promised day, not before', () => {
    const book = addDebt(EMPTY_BOOK, 'Nabila', 7500, 'penuh', 1);
    expect(settleDebts(book, 2, always)).toEqual({ book, paid: 0, news: [] });
    const done = settleDebts(book, 3, always);
    expect(done.paid).toBe(7500);
    expect(done.book.debts).toHaveLength(0);
    expect(recordOf(done.book, 'Nabila')).toEqual({ tepat: 5, telat: 0 });
  });

  it('pays instalments that add up, in coins that exist', () => {
    for (const short of [500, 3500, 7500, 24000]) {
      let book = addDebt(EMPTY_BOOK, 'Riko', short, 'cicil', 1);
      expect(nextPart(book.debts[0]) % 500).toBe(0);
      let paid = 0;
      for (let day = 2; day <= 4; day++) {
        const s = settleDebts(book, day, always);
        paid += s.paid;
        book = s.book;
      }
      expect(paid).toBe(short);
      expect(owedAll(book)).toBe(0);
      expect(recordOf(book, 'Riko')).toEqual({ tepat: 6, telat: 1 });
    }
  });

  it('marks a broken promise once and then waits to be asked', () => {
    let book = settleDebts(addDebt(EMPTY_BOOK, 'Bagus', 9000, 'penuh', 1), 3, never).book;
    expect(book.debts[0].late).toBe(true);
    book = settleDebts(book, 4, always).book;
    expect(owedBy(book, 'Bagus')).toBe(9000);
    expect(recordOf(book, 'Bagus')).toEqual({ tepat: 1, telat: 5 });

    const vague = askDebt(book, 1, 'samar', 4, always);
    expect([vague.paid, vague.mood]).toEqual([0, 0]);
    expect(askDebt(vague.book, 1, 'jelas', 4, always).paid).toBe(0);
    const clear = askDebt(vague.book, 1, 'jelas', 5, always);
    expect(clear.paid).toBe(9000);
    expect(clear.book.debts).toHaveLength(0);
    expect(askDebt(book, 1, 'kasar', 5, never)).toMatchObject({ paid: 9000, mood: -0.4 });
  });

  it('trusts a good record more', () => {
    const chance = (who: string) => {
      const b = addDebt(EMPTY_BOOK, who, 5000, 'penuh', 1);
      return payChance(b, b.debts[0]);
    };
    expect(chance('Nabila')).toBeGreaterThan(chance('Maya'));
    expect(chance('Maya')).toBeGreaterThan(chance('Bagus'));
  });

  it('survives a damaged save', () => {
    const book: DebtBook = addDebt(EMPTY_BOOK, 'Maya', 5000, 'cicil', 2);
    expect(parseDebts(JSON.stringify(book))).toEqual(book);
    for (const bad of [null, '', '{', '[]', '7', '{"debts":[null,{"who":1}],"record":{"a":null},"askedDay":"x"}']) {
      expect(parseDebts(bad)).toEqual(EMPTY_BOOK);
    }
  });
});

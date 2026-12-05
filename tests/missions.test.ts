/**
 * The five co-op missions added for realism: pricing from cost, clearing
 * stock near its expiry date, a stock count against the book, consignment
 * from a pupil, and member savings.
 *
 * The invariant that matters most here is not arithmetic in the abstract.
 * It is that the worked solution a pupil reads agrees with the number the
 * checker accepts. ChallengePanel accepts an answer within 0.01 of
 * `expectedAnswer`; if `pembahasan` rounds to something else, a pupil who
 * follows the explanation exactly is told they are wrong.
 */
import { describe, expect, it } from 'vitest';
import { GradeLevel } from '../src/types/game';
import {
  generateHppMarginChallenge,
  generateKedaluwarsaChallenge,
  generateSimpananChallenge,
  generateStokOpnameChallenge,
  generateTitipanChallenge,
} from '../src/utils/numeracyEngine';
import { formatRupiah } from '../src/utils/storage';

const GRADES: GradeLevel[] = [7, 8, 9];
const MISSIONS = {
  'harga jual dari HPP': generateHppMarginChallenge,
  'barang kedaluwarsa': generateKedaluwarsaChallenge,
  'stok opname': generateStokOpnameChallenge,
  'barang titipan': generateTitipanChallenge,
  'simpanan anggota': generateSimpananChallenge,
};

describe.each(Object.entries(MISSIONS))('%s', (_name, generate) => {
  it.each(GRADES)('is answerable at grade %i', (grade) => {
    // generators pick randomly, so sample rather than trust one draw
    for (let i = 0; i < 40; i++) {
      const c = generate(grade);
      expect(Number.isFinite(c.expectedAnswer)).toBe(true);
      expect(c.expectedAnswer).toBeGreaterThan(0);
      expect(c.prompt.length).toBeGreaterThan(20);
      expect(c.hints.konsep.length).toBeGreaterThan(10);
      expect(c.hints.langkah.length).toBeGreaterThan(10);
      expect(c.hints.pembahasan.length).toBeGreaterThan(10);
      expect(c.contextData.length).toBeGreaterThan(1);
    }
  });

  it.each(GRADES)(
    'states an answer the checker accepts, at grade %i',
    (grade) => {
      for (let i = 0; i < 40; i++) {
        const c = generate(grade);
        const shown =
          c.inputType === 'currency'
            ? formatRupiah(c.expectedAnswer)
            : `${c.expectedAnswer}`;
        expect(c.hints.pembahasan).toContain(shown);
      }
    }
  );
});

describe('answers land on values a pupil can actually type', () => {
  it.each(GRADES)('prices are whole rupiah at grade %i', (grade) => {
    for (let i = 0; i < 40; i++) {
      for (const generate of [
        generateHppMarginChallenge,
        generateKedaluwarsaChallenge,
        generateTitipanChallenge,
        generateSimpananChallenge,
      ]) {
        expect(Number.isInteger(generate(grade).expectedAnswer)).toBe(true);
      }
    }
  });

  it.each(GRADES)(
    'the stock-count percentage is exact, not a recurring decimal, at grade %i',
    (grade) => {
      // the checker allows 0.01; a pupil reading "11.1%" off a 11.111%
      // answer would be marked wrong, so the numbers must divide cleanly
      for (let i = 0; i < 40; i++) {
        const pct = generateStokOpnameChallenge(grade).expectedAnswer;
        expect(Math.abs(pct * 10 - Math.round(pct * 10))).toBeLessThan(1e-9);
      }
    }
  );

  it.each(GRADES)('the board price is a multiple of 500 at grade %i', (grade) => {
    for (let i = 0; i < 40; i++) {
      expect(generateHppMarginChallenge(grade).expectedAnswer % 500).toBe(0);
    }
  });
});

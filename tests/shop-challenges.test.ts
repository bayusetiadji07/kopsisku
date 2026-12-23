/**
 * Multi-step problems. As in missions.test.ts, the invariant is that a pupil
 * who follows the worked solution exactly is marked right -- here at every
 * step, and for change that the drawer can really make.
 */
import { describe, expect, it } from 'vitest';
import { ChallengeData, GradeLevel } from '../src/types/game';
import { canGiveChange, pointsFor, pointsForSteps } from '../src/utils/scoring';
import {
  generateBukuUtang,
  generateDataPengunjung,
  generateDiskonBertingkat,
  generateKemasUlang,
  generatePanenKebun,
  generatePesanStok,
  generateResepKantin,
  generateStrategiHarga,
} from '../src/utils/shopChallenges';
import {
  generateAmanah,
  generateBankSampah,
  generateBukuHarian,
  generateJadwalPagi,
  generateKelasBuNila,
  generateKerjaBakti,
  generateLabelGizi,
  generateLombaLari,
  generatePojokBaca,
} from '../src/utils/habitChallenges';
import {
  generateAnggaran,
  generateHitungLaci,
  generateImpas,
  generateJadwalPiket,
  generateKuorum,
  generateLabaRugi,
  generatePoster,
  generateStanBazar,
  generateSurvei,
} from '../src/utils/coopChallenges';
import { BONUS } from '../src/utils/bonus';
import { generateLayani } from '../src/utils/serve';
import { formatRibuan, formatRupiah, parseNumericInput } from '../src/utils/storage';

const GRADES: GradeLevel[] = [7, 8, 9];
const ALL: Record<string, (g: GradeLevel) => ChallengeData> = {
  layani: (g) => generateLayani(g),
  layaniBab3: (g) => generateLayani(g, { mode: 'bab3' }),
  layaniUtang: (g) => generateLayani(g, { credit: { owed: 6500 } }),
  utang: generateBukuUtang,
  stok: generatePesanStok,
  resep: generateResepKantin,
  data: generateDataPengunjung,
  kebun: generatePanenKebun,
  harga: generateStrategiHarga,
  diskon: generateDiskonBertingkat,
  timbangan: generateKemasUlang,
  jadwalPagi: generateJadwalPagi,
  amanah: generateAmanah,
  lombaLari: generateLombaLari,
  labelGizi: generateLabelGizi,
  kelasBuNila: generateKelasBuNila,
  pojokBaca: generatePojokBaca,
  bukuHarian: generateBukuHarian,
  kerjaBakti: generateKerjaBakti,
  bankSampah: generateBankSampah,
  anggaran: generateAnggaran,
  poster: generatePoster,
  piket: generateJadwalPiket,
  laci: generateHitungLaci,
  survei: generateSurvei,
  impas: generateImpas,
  stan: generateStanBazar,
  labaRugi: generateLabaRugi,
  kuorum: generateKuorum,
  ...Object.fromEntries(BONUS.map((b) => [`bonus ${b.id}`, b.make])),
};

describe.each(Object.entries(ALL))('%s', (_name, make) => {
  it.each(GRADES)('every step accepts its own worked answer, grade %i', (grade) => {
    for (let i = 0; i < 80; i++) {
      const c = make(grade);
      expect(c.steps!.length).toBeGreaterThanOrEqual(3);
      for (const s of c.steps!) {
        expect(s.expectedAnswer).toBeGreaterThanOrEqual(0);
        if (s.inputType === 'choice') {
          const right = s.choices!.find((o) => o.id === s.expectedChoiceId)!;
          expect(s.hints.pembahasan).toContain(right.label);
          continue;
        }
        expect(s.expectedAnswer).toBeGreaterThan(0);
        if (s.inputType === 'basket') {
          for (const item of s.shelf!) {
            const n = s.wanted![item.id];
            if (!n) continue;
            expect(item.out).toBe(false);
            expect(s.hints.pembahasan).toContain(`${n} ${item.name}`);
          }
          continue;
        }
        if (s.inputType === 'cash') {
          expect(s.hints.pembahasan).toContain(formatRupiah(s.expectedAnswer));
          expect(canGiveChange(s.drawer!, s.expectedAnswer)).toBe(true);
          continue;
        }
        const shown =
          s.inputType === 'currency' ? formatRupiah(s.expectedAnswer)
            : s.inputType === 'percent' ? `${`${s.expectedAnswer}`.replace('.', ',')}%`
              : formatRibuan(s.expectedAnswer);
        if (s.inputType !== 'percent') expect(Number.isInteger(s.expectedAnswer)).toBe(true);
        expect(s.hints.pembahasan).toContain(shown);
        // typed exactly as shown, it must be accepted
        const typed = parseNumericInput(shown, s.inputType);
        expect(Math.abs(typed! - s.expectedAnswer)).toBeLessThan(0.01);
      }
    }
  });

  it.each(GRADES)('gives no step away in the text around it, grade %i', (grade) => {
    for (let i = 0; i < 30; i++) {
      for (const s of make(grade).steps!) {
        if (s.inputType !== 'currency' && s.inputType !== 'cash') continue;
        for (const text of [s.prompt, s.hints.konsep, s.hints.langkah]) {
          expect(text.split(/[^\dRp.]+/)).not.toContain(formatRupiah(s.expectedAnswer));
        }
      }
    }
  });
});

it('moves the best price around, and it is never simply the dearest', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 90; i++) {
    const c = generateStrategiHarga(GRADES[i % 3]);
    const right = c.steps![2].expectedChoiceId!;
    seen.add(right);
    const prices = c.table!.rows.map((row) => parseNumericInput(row[1], 'currency')!);
    expect(prices['ABC'.indexOf(right)]).toBeLessThan(Math.max(...prices));
  }
  expect(seen.size).toBe(3);
});

describe('nilai soal bertingkat', () => {
  it('stays within the 20 to 100 the ending grade expects', () => {
    const clean = { hintLevel: 0 as const, wrongAttempts: 0 };
    const worst = { hintLevel: 3 as const, wrongAttempts: 9 };
    expect(pointsForSteps([clean, clean, clean, clean])).toBe(100);
    expect(pointsForSteps([worst, worst, worst])).toBe(20);
    expect(pointsForSteps([clean, worst])).toBe(60);
    expect(pointsFor(2, 1)).toBe(50);
  });
});

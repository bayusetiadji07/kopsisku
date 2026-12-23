import { describe, expect, it } from 'vitest';
import { GradeLevel } from '../src/types/game';
import { Conduct, EMPTY_CONDUCT, decide, decided, nextIncident, parseConduct, settleConduct } from '../src/utils/conduct';
import { INCIDENTS, INCIDENT_IDS } from '../src/utils/incidents';
import { formatRibuan, formatRupiah, parseNumericInput } from '../src/utils/storage';

const GRADES: GradeLevel[] = [7, 8, 9];

describe.each(INCIDENT_IDS)('kejadian %s', (id) => {
  it.each(GRADES)('has sums that hold and give nothing away, grade %i', (grade) => {
    for (let i = 0; i < 60; i++) {
      const { challenge } = INCIDENTS[id](grade);
      expect(challenge.id).toBe(`sikap_${id}`);
      expect(challenge.steps).toHaveLength(2);
      for (const s of challenge.steps!) {
        if (s.inputType === 'choice') {
          expect(s.choices!.some((c) => c.id === s.expectedChoiceId)).toBe(true);
          expect(new Set(s.choices!.map((c) => c.label)).size).toBe(3);
          expect(s.hints.pembahasan).toContain(s.expectedChoiceId!);
          continue;
        }
        expect(s.expectedAnswer).toBeGreaterThan(0);
        const shown =
          s.inputType === 'currency' ? formatRupiah(s.expectedAnswer)
            : s.inputType === 'percent' ? `${`${s.expectedAnswer}`.replace('.', ',')}%`
              : formatRibuan(s.expectedAnswer);
        if (s.inputType !== 'percent') expect(Number.isInteger(s.expectedAnswer)).toBe(true);
        expect(s.hints.pembahasan).toContain(shown);
        expect(parseNumericInput(shown, s.inputType as 'currency')).toBeCloseTo(s.expectedAnswer);
        if (s.inputType === 'currency')
          for (const text of [s.prompt, s.hints.konsep, s.hints.langkah]) expect(text.split(/[^\dRp.]+/)).not.toContain(shown);
      }
    }
  });

  it.each(GRADES)('offers three choices whose worth shows in time, grade %i', (grade) => {
    for (let i = 0; i < 20; i++) {
      const { options } = INCIDENTS[id](grade);
      expect(options.map((o) => o.nilai).sort()).toEqual(['baik', 'cukup', 'kurang']);
      const net = (nilai: string) => {
        const o = options.find((x) => x.nilai === nilai)!;
        const sum = (k: 'cash' | 'mood' | 'saku') => (o.now[k] ?? 0) + (o.later[k] ?? 0);
        return { money: sum('cash') + sum('saku'), mood: sum('mood') };
      };
      // Doing right never leaves the co-op or the player worse off than doing wrong
      expect(net('baik').mood).toBeGreaterThan(net('cukup').mood);
      expect(net('cukup').mood).toBeGreaterThan(net('kurang').mood);
      expect(net('baik').money).toBeGreaterThanOrEqual(net('kurang').money);
      for (const o of options) {
        expect(o.later.days).toBeGreaterThan(0);
        for (const t of [o.about, o.says, o.rahma, o.later.text]) expect(t).not.toMatch(/undefined|NaN|\[object/);
      }
    }
  });
});

describe('catatan sikap', () => {
  it('meets every incident once before any comes back, one a day', () => {
    let c: Conduct = EMPTY_CONDUCT;
    const seen: string[] = [];
    for (let day = 1; day <= INCIDENT_IDS.length; day++) {
      const id = nextIncident(c, day)!;
      seen.push(id);
      const incident = INCIDENTS[id](7);
      c = decide(c, incident, incident.options[0], day);
      expect(nextIncident(c, day)).toBeNull();
    }
    expect(new Set(seen).size).toBe(INCIDENT_IDS.length);
    expect(decided(c)).toBe(INCIDENT_IDS.length);
    const again = INCIDENTS[nextIncident(c, 20)!](7);
    expect(decide(c, again, again.options[0], 20).met).toEqual([again.id]);
  });

  it('pays out each consequence once, on its day', () => {
    const incident = INCIDENTS.kembalian_lebih(8);
    const wrong = incident.options.find((o) => o.nilai === 'kurang')!;
    const c = decide(EMPTY_CONDUCT, incident, wrong, 3);
    expect(settleConduct(c, 4).news).toEqual([]);
    const s = settleConduct(c, 5);
    expect(s.news).toEqual([wrong.later.text]);
    expect(s.cash).toBe(wrong.later.cash);
    expect(s.mood).toBe(wrong.later.mood);
    expect(settleConduct(s.conduct, 6)).toMatchObject({ cash: 0, mood: 0, news: [] });
  });

  it('survives a damaged save', () => {
    const incident = INCIDENTS.uang_temuan(7);
    const c = decide(EMPTY_CONDUCT, incident, incident.options[2], 2);
    expect(settleConduct(parseConduct(JSON.stringify(c)), 9).saku).toBe(incident.options[2].later.saku);
    expect(parseConduct(JSON.stringify(c)).recent).toEqual(c.recent);
    for (const bad of [null, '', '{', '[]', '5', '{"met":"x","recent":[null,{"day":1}],"due":[{"day":1}],"count":{"baik":-4}}']) {
      expect(parseConduct(bad)).toEqual(EMPTY_CONDUCT);
    }
  });
});

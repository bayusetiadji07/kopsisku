import { describe, expect, it } from 'vitest';
import {
  DREAMS, EMPTY_FUND, Fund, IURAN, SHARES, built, closeDay, daysLeft, dreamById, duesOf, ease, facts, fulfil, give, isReady, missing,
  parseFund, startPlan, target, working,
} from '../src/utils/impian';
import { affect, newDiri, passTime } from '../src/utils/needs';
import { formatRupiah as rp } from '../src/utils/storage';

const kipas = dreamById('kipas');
const saving = (over: Partial<Fund> = {}): Fund => ({
  ...EMPTY_FUND, plan: { id: 'kipas', share: 10000, since: 1 }, morning: { day: 1, value: 200000 }, ...over,
});

describe('the sum behind a plan', () => {
  it('rounds a part of a day up, for every dream and share', () => {
    for (const d of DREAMS) for (const share of SHARES) for (const saved of [0, 1000, 37000]) {
      const f = { ...EMPTY_FUND, saved };
      const n = daysLeft(f, d, share);
      const daily = duesOf(d) + share;
      expect(saved + n * daily).toBeGreaterThanOrEqual(target(d));
      expect(saved + (n - 1) * daily).toBeLessThan(target(d));
      expect(n).toBeLessThanOrEqual(10);
    }
  });

  it('gives each grade enough to work the answer out, and older ones less of it done', () => {
    const f = { ...EMPTY_FUND, saved: 5000 };
    const text = (g: 7 | 8 | 9) => facts(g, f, kipas, 10000).map((x) => x.value).join(' ');
    expect(text(7)).toContain(rp(80000));
    expect(text(7)).toContain(rp(12000));
    expect(text(8)).toContain(`12 siswa × ${rp(IURAN)}`);
    expect(text(8)).toContain(rp(20000));
    expect(text(8)).not.toContain(rp(80000));
    expect(text(9)).toContain('20%');
    expect(text(9)).not.toContain(rp(20000));
  });

  it('shows working that lands on the answer', () => {
    for (const g of [7, 8, 9] as const) for (const d of DREAMS) for (const share of SHARES)
      expect(working(g, EMPTY_FUND, d, share).at(-1)).toContain(`${daysLeft(EMPTY_FUND, d, share)} hari`);
  });

  it('pays score once for each dream, less for more tries', () => {
    const first = startPlan(EMPTY_FUND, 'kipas', 10000, 1, 1);
    expect(first.score).toBe(30);
    expect(startPlan(first.fund, 'kipas', 25000, 1, 1).score).toBe(0);
    expect(startPlan(first.fund, 'bacaan', 10000, 1, 2).score).toBe(15);
  });
});

describe('closing the day', () => {
  it('puts in dues and the promised share of the profit, and takes just that from the till', () => {
    const { fund, fromShop } = closeDay(saving(), 1, 260000, 260000);
    expect(fromShop).toBe(10000);
    expect(fund.saved).toBe(22000);
    expect(fund.book).toEqual([{ day: 1, dues: 12000, profit: 10000, gift: 0 }]);
    expect(fund.morning).toEqual({ day: 2, value: 250000 });
  });

  it('never dips into what was there in the morning', () => {
    expect(closeDay(saving(), 1, 200000, 200000).fromShop).toBe(0);
    expect(closeDay(saving(), 1, 150000, 150000).fromShop).toBe(0);
    expect(closeDay(saving(), 1, 204700, 204700).fromShop).toBe(4000);
    // All of the profit went into fittings: there is no cash to give
    expect(closeDay(saving(), 1, 290000, 0).fromShop).toBe(0);
    expect(closeDay(saving({ morning: null }), 1, 260000, 260000).fromShop).toBe(0);
  });

  it('says why the shop gave less than it promised, and never that it gave nothing at all in rupiah', () => {
    const news = (value: number, cash: number) => closeDay(saving(), 1, value, cash).news;
    expect(news(260000, 260000)).not.toMatch(/koperasi|kas/);
    expect(news(207500, 207500)).toContain(`hanya cukup menyumbang ${rp(7000)}`);
    expect(news(200000, 200000)).toContain('Kemarin koperasi belum untung');
    expect(news(290000, 0)).toContain('Uang kas kemarin sudah terpakai');
    expect(news(200000, 200000)).not.toContain(`${rp(0)}.`);
  });

  it('asks nothing of anyone without a plan, or once there is enough', () => {
    expect(closeDay({ ...saving(), plan: null }, 1, 260000, 260000)).toMatchObject({ fromShop: 0, news: '' });
    const full = closeDay(saving({ saved: 80000 }), 1, 260000, 260000);
    expect([full.fromShop, full.fund.saved]).toEqual([0, 80000]);
  });

  it('arrives on the day the player worked out when every day earns enough', () => {
    for (const d of DREAMS) for (const share of SHARES) {
      let f: Fund = { ...EMPTY_FUND, plan: { id: d.id, share, since: 1 }, morning: { day: 1, value: 0 } };
      const promised = daysLeft(f, d, share);
      let day = 1;
      for (; !isReady(f); day++) f = closeDay(f, day, f.morning!.value + 40000, 1e6).fund;
      expect(day - 1).toBe(promised);
    }
  });
});

describe('a dream come true', () => {
  it('needs the money, keeps the change, and cannot be had twice', () => {
    expect(fulfil(saving({ saved: 79000 }), 4)).toBeNull();
    const done = fulfil(saving({ saved: 83000 }), 4)!;
    expect(done).toMatchObject({ saved: 3000, plan: null, done: [{ id: 'kipas', day: 4 }] });
    expect(built(done)).toEqual({ kipas: 1, bacaan: 0, cuci: 0, wisata: 0 });
    expect(startPlan(done, 'kipas', 10000, 5, 1).fund).toBe(done);
    expect(missing(done, dreamById('bacaan'))).toBe(137000);
  });

  it('slows down the need it was built for', () => {
    const f: Fund = { ...EMPTY_FUND, done: [{ id: 'kipas', day: 1 }, { id: 'cuci', day: 1 }] };
    const d = affect(newDiri(1), { ceria: 100, bersih: 100 });
    const [plain, eased] = [passTime(d, 100), passTime(d, 100, undefined, ease(f))];
    expect(eased.needs.ceria).toBeGreaterThan(plain.needs.ceria);
    expect(eased.needs.bersih).toBeGreaterThan(plain.needs.bersih);
    expect(eased.needs.minum).toBe(plain.needs.minum);
  });
});

describe('what is kept on the device', () => {
  it('comes back the same', () => {
    const f = give(closeDay(saving(), 1, 260000, 260000).fund, 2, 2000);
    expect(parseFund(JSON.stringify(f))).toEqual(f);
  });

  it('survives nonsense', () => {
    for (const raw of [null, '', 'x', 'null', '[]', '{"plan":{"id":"mobil"},"done":[null,{"id":"x"}],"book":3,"saved":-5}'])
      expect(parseFund(raw)).toEqual(EMPTY_FUND);
    const twice = parseFund('{"done":[{"id":"kipas","day":2},{"id":"kipas","day":3}],"plan":{"id":"kipas","share":10000}}');
    expect(twice.done).toHaveLength(1);
    expect(twice.plan).toBeNull();
  });
});

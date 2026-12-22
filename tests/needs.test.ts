/** The student's own purse and condition: what drains, what restores, what adds up. */
import { describe, expect, it } from 'vitest';
import { GradeLevel, TimePhase } from '../src/types/game';
import { generateTanyaTeman } from '../src/utils/crowdTalk';
import { getTimePhase } from '../src/utils/dayCycle';
import {
  GOALS, NEEDS, SHOPS, ShopId, UANG_SAKU, UPAH_BANK_SAMPAH, afterJob, affect, bathe, buy, buyGoal, cartTotal,
  exert, homeMeal, isTired, makePlan, newDiri, nextDay, parseDiri, passTime, payWith, servesWell,
} from '../src/utils/needs';
import { collectSolids } from '../src/world/collision';
import { RoamKind, SPOTS, makeCrowd, nextSpot } from '../src/world/crowd';
import { SCHOOL_MAP, TILE_SIZE } from '../src/world/mapData';
import { NavGrid } from '../src/world/navGrid';

const day1 = newDiri(1);

describe('kondisi', () => {
  it('runs every condition down with time, and none below zero', () => {
    const later = passTime(day1, 60);
    for (const { id } of NEEDS) expect(later.needs[id]).toBeLessThan(day1.needs[id]);
    let d = day1;
    for (let i = 0; i < 40; i++) d = passTime(d, 180);
    for (const { id } of NEEDS) expect(d.needs[id]).toBe(0);
  });

  it('does not starve anyone when the story jumps the clock', () => {
    expect(passTime(day1, 600)).toEqual(passTime(day1, 180));
  });

  it('tires a runner, faster on an empty stomach', () => {
    const run = exert(day1, 20);
    expect(run.needs.stamina).toBeLessThan(day1.needs.stamina - 8);
    const hungry = affect(day1, { kenyang: -100 });
    expect(exert(hungry, 20).needs.stamina).toBeLessThan(run.needs.stamina);
  });

  it('keeps someone tired until they have really rested', () => {
    const at = (stamina: number) => ({ ...day1, needs: { ...day1.needs, stamina } });
    expect([isTired(at(18), false), isTired(at(10), false), isTired(at(18), true), isTired(at(30), true)]).toEqual([false, true, true, false]);
  });

  it('bathes better with soap, and uses it up', () => {
    let d = affect(day1, { bersih: -100 });
    d = bathe(d);
    expect([d.needs.bersih, d.items.sabun]).toEqual([100, 2]);
    const none = bathe({ ...affect(d, { bersih: -100 }), items: { sabun: 0, tulis: 0 } });
    expect([none.needs.bersih, none.items.sabun]).toEqual([35, 0]);
    expect(servesWell(affect(d, { bersih: -90 }))).toBe(false);
  });

  it('can be kept up through a whole day on one day of pocket money', () => {
    let d = affect(bathe(day1), { kenyang: 60, minum: 30, stamina: 12 }); // mandi dan sarapan
    for (let m = 340; m < 720; m += 20) d = passTime(d, 20);
    d = buy(d, 'kantin', { pecel: 1, air: 1 })!;
    for (let m = 720; m < 1140; m += 20) d = exert(passTime(d, 20), 3);
    for (const { id } of NEEDS) expect(d.needs[id], id).toBeGreaterThan(5);
    expect(d.dompet).toBe(UANG_SAKU - 9000);
  });
});

describe('uang saku', () => {
  it('accepts only a plan that adds up to the purse, once a day', () => {
    expect(makePlan(day1, { makan: 9000, perlu: 0, tabung: 5000 })).toBeNull();
    expect(makePlan(day1, { makan: 20000, perlu: 0, tabung: -5000 })).toBeNull();
    const d = makePlan(day1, { makan: 9000, perlu: 1000, tabung: 5000 })!;
    expect([d.dompet, d.celengan]).toEqual([10000, 5000]);
    expect(makePlan(d, { makan: 10000, perlu: 0, tabung: 0 })).toBeNull();
    const late = makePlan(buy(day1, 'kantin', { pecel: 1 })!, { makan: 4000, perlu: 0, tabung: 5000 })!;
    expect([late.plan!.makan, late.spent.makan]).toEqual([10000, 6000]);
  });

  it('charges the right pocket and never goes into debt', () => {
    const d = buy(day1, 'warung', { sabun: 1, roti: 2 })!;
    expect(d.dompet).toBe(UANG_SAKU - 10000);
    expect(d.spent).toEqual({ makan: 6000, perlu: 4000 });
    expect(d.items.sabun).toBe(day1.items.sabun + 5);
    expect(buy(d, 'warung', { tulis: 1 })).toBeNull();
    expect(buy(d, 'warung', {})).toBeNull();
  });

  it('prices everything so that any plan can be spent exactly', () => {
    for (const shop of Object.keys(SHOPS) as ShopId[]) for (const i of SHOPS[shop].items) expect(i.price % 1000, i.id).toBe(0);
    expect(cartTotal('kantin', { pecel: 2, gorengan: 3 })).toBe(15000);
  });

  it('pays with the smallest note that covers it, or exact money', () => {
    expect([payWith(9000, 15000), payWith(4000, 15000), payWith(12000, 15000), payWith(5000, 9000)]).toEqual([10000, 5000, 12000, 5000]);
  });

  it('pays for used bottles once a day', () => {
    const once = afterJob(day1, 'habit_bank_sampah');
    expect(once.dompet).toBe(day1.dompet + UPAH_BANK_SAMPAH);
    expect(afterJob(once, 'habit_bank_sampah').dompet).toBe(once.dompet);
  });

  it('buys a goal from the money box only', () => {
    const [botol] = GOALS;
    expect(buyGoal({ ...day1, dompet: 999000 }, botol.id)).toBeNull();
    const d = buyGoal({ ...day1, celengan: botol.price + 500 }, botol.id)!;
    expect([d.celengan, d.owned]).toEqual([500, [botol.id]]);
    expect(buyGoal(d, botol.id)).toBeNull();
    expect(passTime(d, 60).needs.minum).toBeGreaterThan(passTime(day1, 60).needs.minum);
  });

  it('starts each day with new pocket money and a clean plan', () => {
    const spent = buy(makePlan(day1, { makan: 9000, perlu: 0, tabung: 6000 })!, 'kantin', { pecel: 1 })!;
    const d = nextDay(spent, 2, true);
    expect([d.day, d.dompet, d.celengan, d.plan]).toEqual([2, 3000 + UANG_SAKU, 6000, null]);
    expect(d.needs.stamina).toBe(100);
    expect(nextDay(spent, 2, false).needs.stamina).toBeLessThan(100);
  });

  it('offers a free meal at home in the morning and the evening', () => {
    expect([homeMeal(340), homeMeal(700), homeMeal(1100)]).toEqual(['sarapan', null, 'makan malam']);
  });

  it('reads back what it wrote, and shrugs off a damaged file', () => {
    const d = buy(day1, 'kantin', { teh: 1 })!;
    expect(parseDiri(JSON.stringify(d), 1)).toEqual(d);
    expect(parseDiri('{"needs":', 3)).toEqual(newDiri(3));
    const odd = parseDiri(JSON.stringify({ needs: { stamina: 900, ceria: 'x' }, dompet: -5, owned: ['jet'], notes: [null] }), 4);
    expect([odd.needs.stamina, odd.dompet, odd.owned, odd.notes]).toEqual([100, 0, [], []]);
  });
});

describe('karakter acak', () => {
  const grid = new NavGrid(SCHOOL_MAP, collectSolids(SCHOOL_MAP));
  const from = { x: SCHOOL_MAP.spawn.x * TILE_SIZE, y: SCHOOL_MAP.spawn.y * TILE_SIZE };

  it.each(Object.entries(SPOTS))('%s is open ground that can be walked to', (_zone, spots) => {
    for (const [x, y] of spots) {
      expect(grid.isFree(x * TILE_SIZE, y * TILE_SIZE), `${x},${y}`).toBe(true);
      expect(grid.findPath(from, { x: x * TILE_SIZE, y: y * TILE_SIZE }), `${x},${y}`).not.toBeNull();
    }
  });

  it('differs from day to day, with no name twice', () => {
    const size = { siswa: 12, warga: 7, ayam: 5, kucing: 2 };
    const a = makeCrowd('PAGI', size);
    const b = makeCrowd('PAGI', size);
    expect(a).toHaveLength(26);
    expect(a.map((n) => n.name)).not.toEqual(b.map((n) => n.name));
    const people = a.filter((n) => n.name).map((n) => n.name.split(' (')[0]);
    expect(new Set(people).size).toBe(people.length);
    expect(new Set(a.map((n) => n.id)).size).toBe(26);
  });

  it('sends pupils home after dark', () => {
    for (const [kind, minutes, out] of [['siswa', 600, true], ['siswa', 1200, false], ['siswa', 300, false], ['warga', 1200, true]] as [RoamKind, number, boolean][]) {
      const phase: TimePhase = getTimePhase(minutes);
      expect(nextSpot(kind, phase) !== null, `${kind} ${phase}`).toBe(out);
    }
  });

  it.each([7, 8, 9] as GradeLevel[])('asks grade %s pupils a sum with a whole answer', (grade) => {
    for (let i = 0; i < 40; i++) {
      const c = generateTanyaTeman('Fajar', grade);
      expect(Number.isInteger(c.expectedAnswer)).toBe(true);
      expect(c.expectedAnswer).toBeGreaterThanOrEqual(0);
    }
  });
});

import { describe, expect, it, vi } from 'vitest';
import { createInitialSaveState } from '../src/data/storyData';
import { ENDINGS } from '../src/data/endings';
import { GameSaveState } from '../src/types/game';
import { coopStage, leaderScore, levelCap, nextStage, outcome, targetsFor } from '../src/utils/coop';
import { toLeaderEntry } from '../src/utils/leaderboard';
import { affect, newDiri, passTime } from '../src/utils/needs';
import { generateDataCuaca } from '../src/utils/shopChallenges';
import { buyUpgrade } from '../src/utils/upgrades';
import { Weather, advice, demand, forecast, isRain, weatherAt, withDemand } from '../src/utils/weather';
import { collectSolids } from '../src/world/collision';
import { nextSpot, SPOTS } from '../src/world/crowd';
import { Fittings, SCHOOL_MAP, TILE_SIZE, roofOver } from '../src/world/mapData';
import { NavGrid } from '../src/world/navGrid';
import { WorldBridge, WorldSim } from '../src/world/simulation';

const save = (over: Partial<GameSaveState> = {}): GameSaveState => ({ ...createInitialSaveState('Alya', 'smp-biru', 7, 'female'), ...over });
const up = (rak: number, kulkas: number, etalase: number, gudang: number) => ({ rak, kulkas, etalase, gudang });
const model = save({
  chapter: 6, storyCompleted: true, cash: 300000, upgrades: up(2, 2, 1, 1), satisfaction: 4.5, numeracyPoints: 1800, challengesSolved: 20,
});

describe('tahap koperasi', () => {
  it('starts at the bottom and climbs one stage at a time', () => {
    expect(coopStage(save()).name).toBe('Rintisan');
    expect(coopStage(save({ chapter: 3, cash: 170000, upgrades: up(1, 0, 0, 0) })).name).toBe('Berkembang');
    expect(coopStage(save({ chapter: 5, cash: 200000, upgrades: up(1, 1, 1, 0), numeracyPoints: 480, challengesSolved: 6 })).name).toBe('Mandiri');
    expect(coopStage(model).name).toBe('Percontohan');
    expect(nextStage(coopStage(model))).toBeNull();
  });

  it('does not let money alone skip the work', () => {
    expect(coopStage(save({ cash: 5_000_000 })).id).toBe(1);
    expect(coopStage({ ...model, numeracyPoints: 20 * 60 }).id).toBe(3);
    expect(coopStage({ ...model, satisfaction: 4.1 }).id).toBe(3);
    expect(coopStage({ ...model, upgrades: up(3, 3, 3, 0) }).id).toBe(3);
  });

  it('never leaves a stage unreachable because of its own level cap', () => {
    // Four fittings at the cap of a stage must be enough for the next one
    for (const [id, cap] of [[2, 1], [3, 2], [4, 3]] as const) {
      const t = targetsFor(id, { ...model, upgrades: up(cap, cap, cap, cap) }).find((x) => x.label === 'Jumlah level perabot')!;
      expect(t.met, `tahap ${id}`).toBe(true);
    }
  });

  it('holds back levels the stage has not opened', () => {
    const s = save({ cash: 500000, upgrades: up(1, 0, 0, 0) });
    expect(levelCap(s)).toBe(1);
    expect(buyUpgrade(s.cash, s.upgrades, 'rak', levelCap(s)).ok).toBe(false);
    expect(buyUpgrade(s.cash, s.upgrades, 'kulkas', levelCap(s)).ok).toBe(true);
  });
});

describe('akhir cerita', () => {
  it('has a story for every result, and the best one asks for everything', () => {
    expect(outcome(model)).toBe('juara');
    expect(outcome({ ...model, satisfaction: 4 })).toBe('baik');
    expect(outcome({ ...model, satisfaction: 3 })).toBe('cukup');
    expect(outcome({ ...model, numeracyPoints: 400 })).toBe('pas_pasan');
    for (const e of Object.values(ENDINGS)) expect(e.story('Alya')).toContain('Alya');
  });
});

describe('skor papan peringkat', () => {
  it('stays inside what firestore.rules accepts', () => {
    const best = save({ ...model, cash: 90_000_000, upgrades: up(3, 3, 3, 3), satisfaction: 5, numeracyPoints: 2000, challengesSolved: 20 });
    for (const s of [save(), model, best]) {
      const e = toLeaderEntry(s);
      expect(Number.isInteger(e.score)).toBe(true);
      expect(e.score).toBeLessThanOrEqual(1001 + Math.floor(e.points / 20));
    }
    expect(leaderScore(best)).toBe(1100);
    expect(leaderScore(model)).toBeGreaterThan(leaderScore(save()));
  });

  it('carries the typed name and nothing personal', () => {
    expect(Object.keys(toLeaderEntry(model)).sort()).toEqual(['day', 'gradeLevel', 'name', 'points', 'score', 'stage']);
  });
});

describe('cuaca', () => {
  it('keeps to its own forecast', () => {
    expect(weatherAt(1, 400)).toBe('cerah');
    expect(weatherAt(1, 900)).toBe('hujan');
    expect(forecast(1)).toBe('Pagi cerah, siang berawan, sore hujan deras, malam gerimis.');
    for (let d = 1; d < 40; d++) expect(weatherAt(d, 700)).toBe(weatherAt(d, 830));
  });

  it('brings every kind of weather within two weeks', () => {
    const seen = new Set<Weather>();
    for (let d = 1; d <= 14; d++) for (const t of [500, 700, 900, 1200]) seen.add(weatherAt(d, t));
    expect(seen.size).toBe(5);
  });

  it('mentions the umbrella only when rain is coming', () => {
    expect(advice(1, false)).toContain('belum punya payung');
    expect(advice(1, true)).toContain('sudah siap');
  });

  it('helps trade and never harms it', () => {
    for (const w of ['cerah', 'panas', 'berawan', 'gerimis', 'hujan'] as Weather[]) expect(demand(w, 0).factor).toBeGreaterThanOrEqual(1);
    expect(demand('panas', 1).factor).toBeGreaterThan(demand('panas', 0).factor);
    expect(withDemand({ alatTulis: 5, snack: 5, atribut: 5 }, demand('hujan', 0)).atribut).toBeGreaterThan(5);
  });

  it('wets only those outside without an umbrella', () => {
    const d = affect(newDiri(1), { bersih: 100, minum: 100 });
    const after = (weather: Weather, outside: boolean, umbrella = false) => {
      let x = umbrella ? { ...d, owned: [...d.owned, 'payung' as const] } : d;
      for (let i = 0; i < 20; i++) x = passTime(x, 1, { weather, outside });
      return x.needs;
    };
    expect(after('hujan', true).bersih).toBeLessThan(after('hujan', false).bersih);
    expect(after('hujan', true, true).bersih).toBe(after('hujan', false).bersih);
    expect(after('panas', true).minum).toBeLessThan(after('cerah', true).minum);
    // Twenty minutes in a downpour is unpleasant, not a disaster
    expect(after('hujan', true).bersih).toBeGreaterThan(50);
  });

  it('asks sums about it that come out whole', () => {
    for (const grade of [7, 8, 9] as const) for (let i = 0; i < 60; i++) {
      const c = generateDataCuaca(grade);
      const bars = c.chart!.bars.map((b) => b.value);
      expect(c.steps).toHaveLength(grade === 9 ? 4 : 3);
      expect(Math.min(...bars)).toBeGreaterThan(0);
      const [share, days, need] = c.steps!.map((s) => s.expectedAnswer);
      expect(share).toBeCloseTo((bars[2] / bars.reduce((a, b) => a + b)) * 100, 9);
      expect(Number.isInteger(days) && Number.isInteger(need) && need > 0, `${grade}: ${days} ${need}`).toBe(true);
    }
  });
});

describe('perabot dan hujan di dunia', () => {
  const full: Fittings = {
    rak: 3, kulkas: 3, etalase: 3, gudang: 3, stage: 4, kipas: 1, bacaan: 1, cuci: 1, wisata: 1,
    tini_a: 1, tini_b: 1, jali_a: 1, jali_b: 1, budi_a: 1, budi_b: 1, ijah_a: 1, ijah_b: 1,
  };
  const bridge: WorldBridge = {
    mapId: 'school', playerX: 17.5 * TILE_SIZE, playerY: 21 * TILE_SIZE, uniform: 'smp-biru', gender: 'female', displayDevice: 'desktop',
    playerName: 'Alya', timePhase: 'ISTIRAHAT', day: 1, stock: { alatTulis: 50, snack: 50, atribut: 50 }, shelfCapacity: 100, satisfaction: 4.5,
    activeTargetId: null, activeTargetMap: null, paused: false, queueTimerEnabled: true, cashierFeedbackSeq: 0, cashierFeedbackType: null,
    deliveryAnimSeq: 0, coinBurstSeq: 0, warpSeq: 0, tired: false, weather: 'cerah', umbrella: false, fittings: full,
  };
  const cb = { onNearestChange: vi.fn(), onInteract: vi.fn(), onPlayerMove: vi.fn(), onDeliveryAnimPlayed: vi.fn(), onCustomerWalkout: vi.fn() };

  it('leaves every station, queue slot and patrol reachable once fully fitted', () => {
    const grid = new NavGrid(SCHOOL_MAP, collectSolids(SCHOOL_MAP, full));
    const door = { x: 19 * TILE_SIZE, y: 12 * TILE_SIZE };
    const inside = (p: { x: number; y: number }) => (p.x > 13 && p.x < 24 && p.y > 2 && p.y < 12) || (p.x > 37 && p.x < 45 && p.y > 2 && p.y < 10);
    const places = [
      ...SCHOOL_MAP.stations, ...SCHOOL_MAP.queueSlots, ...SCHOOL_MAP.npcs.flatMap((n) => [n, ...(n.patrol ?? [])]),
    ].filter(inside);
    expect(places.length).toBeGreaterThan(8);
    for (const p of places) {
      const to = { x: p.x * TILE_SIZE, y: p.y * TILE_SIZE };
      const path = grid.findPath(door, to);
      expect(path, `${p.x},${p.y}`).not.toBeNull();
      const end = path![path!.length - 1];
      expect(Math.hypot(end.x - to.x, end.y - to.y), `${p.x},${p.y}`).toBeLessThan(TILE_SIZE * 1.1);
    }
  });

  it('moves the player out of the way of a new fitting', () => {
    const sim = new WorldSim({ ...bridge, playerX: 19.5 * TILE_SIZE, playerY: 5.4 * TILE_SIZE, fittings: { ...full, etalase: 0 } }, cb);
    sim.sync({ ...sim.bridge, fittings: full });
    expect(sim.grid.isFree(sim.player.x, sim.player.y)).toBe(true);
  });

  it('keeps passers-by from standing inside each other', () => {
    for (const weather of ['cerah', 'hujan'] as const) {
      const sim = new WorldSim({ ...bridge, weather }, cb);
      let overlaps = 0;
      let samples = 0;
      for (let i = 0; i < 90 * 30; i++) {
        sim.update(1 / 30);
        if (i < 600 || i % 30) continue;
        const crowd = sim.npcs.filter((n) => n.spawn.roams && !n.absent);
        for (const a of crowd) {
          samples++;
          if (crowd.some((b) => b !== a && Math.hypot(a.x - b.x, a.y - b.y) < 14)) overlaps++;
        }
        expect(crowd.every((n) => sim.grid.isFree(n.x, n.y) || n.path.length > 0 || !n.goal)).toBe(true);
      }
      expect(overlaps / samples, weather).toBeLessThan(0.03);
    }
  });

  it('shelters pupils and hens from the rain', () => {
    expect(SPOTS.teduh.every(([x, y]) => roofOver(SCHOOL_MAP, x * TILE_SIZE, y * TILE_SIZE))).toBe(true);
    const at = nextSpot('siswa', 'ISTIRAHAT', Math.random, true)!;
    expect(roofOver(SCHOOL_MAP, at.x * TILE_SIZE, at.y * TILE_SIZE)).toBeDefined();
    expect(nextSpot('ayam', 'SIANG', Math.random, true)).toBeNull();

    const sim = new WorldSim(bridge, cb);
    const under = () => sim.npcs.filter((n) => n.spawn.roams === 'siswa' && !n.absent && roofOver(SCHOOL_MAP, n.x, n.y)).length;
    for (let i = 0; i < 60 * 30; i++) sim.update(1 / 30);
    sim.sync({ ...sim.bridge, weather: 'hujan' });
    expect(isRain(sim.bridge.weather)).toBe(true);
    for (let i = 0; i < 60 * 30; i++) sim.update(1 / 30);
    const pupils = sim.npcs.filter((n) => n.spawn.roams === 'siswa' && !n.absent).length;
    expect(under()).toBeGreaterThan(pupils * 0.9);
  });
});

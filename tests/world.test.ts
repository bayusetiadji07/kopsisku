/**
 * The world, played rather than inspected. These rules used to live inside
 * the Phaser scene, where the queue, the walkouts and the walls could only be
 * checked by hand.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORY_STEPS } from '../src/data/storyData';
import { InteractableType } from '../src/types/game';
import { WALKOUT_AFTER } from '../src/utils/queue';
import { BODY_RADIUS, collectSolids, wallBetween } from '../src/world/collision';
import {
  SCHOOL_MAP,
  SCHOOL_RETURN,
  TILE_SIZE,
  WHOLESALE_MAP,
  WorldMap,
  NO_FITTINGS,
} from '../src/world/mapData';
import { NavGrid } from '../src/world/navGrid';
import { WorldBridge, WorldSim } from '../src/world/simulation';

const px = (t: { x: number; y: number }) => ({ x: t.x * TILE_SIZE, y: t.y * TILE_SIZE });
const MAPS: [string, WorldMap][] = [
  ['sekolah', SCHOOL_MAP],
  ['grosir', WHOLESALE_MAP],
];

describe.each(MAPS)('peta %s', (_n, map) => {
  const solids = collectSolids(map);
  const grid = new NavGrid(map, solids);
  const spawn = px(map.spawn);

  it('fits inside the coordinates a save may hold', () => {
    expect(map.cols * TILE_SIZE).toBeLessThanOrEqual(2000);
    expect(map.rows * TILE_SIZE).toBeLessThanOrEqual(2000);
  });

  it('starts the player somewhere they can stand', () => {
    expect(grid.isFree(spawn.x, spawn.y)).toBe(true);
  });

  it.each(map.stations.map((s) => [s.id, s] as const))(
    '%s can be walked to and used',
    (_id, s) => {
      const at = px(s);
      const path = grid.findPath(spawn, at);
      expect(path).not.toBeNull();
      const end = path![path!.length - 1];
      expect(Math.hypot(end.x - at.x, end.y - at.y)).toBeLessThan(60);
      expect(wallBetween(end.x, end.y, at.x, at.y, solids)).toBe(false);
    }
  );

  it.each(map.npcs.filter((n) => n.patrol).map((n) => [n.name, n] as const))(
    '%s patrols over open ground',
    (_name, n) => {
      for (const wp of n.patrol!) {
        expect(grid.isFree(wp.x * TILE_SIZE, wp.y * TILE_SIZE)).toBe(true);
        expect(grid.findPath(px(n), px(wp))).not.toBeNull();
      }
    }
  );

  it('keeps every queue slot clear and apart', () => {
    map.queueSlots.forEach((a, i) => {
      expect(grid.isFree(a.x * TILE_SIZE, a.y * TILE_SIZE)).toBe(true);
      for (const b of map.queueSlots.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y) * TILE_SIZE).toBeGreaterThan(BODY_RADIUS * 2);
      }
    });
  });
});

it('returns from the wholesaler clear of the portal', () => {
  const portal = SCHOOL_MAP.stations.find((s) => s.id === 'portal_to_wholesale')!;
  expect(Math.hypot(portal.x - SCHOOL_RETURN.x, portal.y - SCHOOL_RETURN.y)).toBeGreaterThan(2);
});

it('gives every story step a target that exists on its map', () => {
  for (const step of STORY_STEPS) {
    const map = step.targetMap === 'school' ? SCHOOL_MAP : WHOLESALE_MAP;
    expect(map.stations.map((s) => s.id)).toContain(step.targetId);
  }
});

const base: WorldBridge = {
  mapId: 'school', playerX: 17.5 * TILE_SIZE, playerY: 21 * TILE_SIZE,
  uniform: 'smp-biru', gender: 'female', displayDevice: 'desktop', playerName: 'Alya',
  timePhase: 'PAGI', day: 1, stock: { alatTulis: 50, snack: 50, atribut: 50 },
  shelfCapacity: 100, satisfaction: 4.5, activeTargetId: null, activeTargetMap: null,
  paused: false, queueTimerEnabled: true, cashierFeedbackSeq: 0, cashierFeedbackType: null,
  deliveryAnimSeq: 0, coinBurstSeq: 0, warpSeq: 0, tired: false, weather: 'cerah' as const, umbrella: false, fittings: NO_FITTINGS,
};
const callbacks = () => ({
  onNearestChange: vi.fn(), onInteract: vi.fn<(id: InteractableType) => void>(),
  onPlayerMove: vi.fn(), onDeliveryAnimPlayed: vi.fn(), onCustomerWalkout: vi.fn(),
});
const play = (sim: WorldSim, seconds: number, each?: () => void) => {
  for (let i = 0; i < seconds * 30; i++) {
    sim.update(1 / 30);
    each?.();
  }
};

describe('bermain', () => {
  let cb: ReturnType<typeof callbacks>;
  beforeEach(() => {
    cb = callbacks();
  });

  it('stops the player at walls instead of passing through', () => {
    const sim = new WorldSim({ ...base, playerX: 14.5 * TILE_SIZE, playerY: 11.2 * TILE_SIZE }, cb);
    sim.setMove(0, -1, true);
    play(sim, 3);
    expect(sim.player.y).toBeGreaterThan(10 * TILE_SIZE);
  });

  it('frees a player whose old save stands inside something', () => {
    const sim = new WorldSim({ ...base, playerX: 15.5 * TILE_SIZE, playerY: 5.2 * TILE_SIZE }, cb);
    expect(sim.grid.isFree(sim.player.x, sim.player.y)).toBe(true);
  });

  it('walks round buildings to a tapped station and opens it', () => {
    const sim = new WorldSim(base, cb);
    const till = px(SCHOOL_MAP.stations.find((s) => s.id === 'obj_kasir')!);
    sim.tapAt(till.x, till.y);
    play(sim, 15);
    expect(cb.onInteract).toHaveBeenCalledTimes(1);
    expect(cb.onInteract).toHaveBeenCalledWith('obj_kasir');
  });

  it('cannot use a shelf through the wall behind it', () => {
    const sim = new WorldSim({ ...base, playerX: 21.4 * TILE_SIZE, playerY: 1.4 * TILE_SIZE }, cb);
    play(sim, 0.2);
    expect(sim.nearest?.id).not.toBe('obj_rak_tulis');
  });

  it('steps into the portal once', () => {
    const sim = new WorldSim({ ...base, playerX: 55 * TILE_SIZE, playerY: 15.5 * TILE_SIZE }, cb);
    sim.setMove(1, 0);
    play(sim, 1.4);
    expect(cb.onInteract.mock.calls).toEqual([['portal_to_wholesale']]);
  });

  it('turns an idle character to face the player', () => {
    const rahma = SCHOOL_MAP.npcs.find((n) => n.id === 'bu_rahma')!;
    const sim = new WorldSim(
      { ...base, playerX: (rahma.x + 1.6) * TILE_SIZE, playerY: rahma.y * TILE_SIZE }, cb
    );
    play(sim, 1.5);
    const npc = sim.npcs.find((n) => n.spawn.id === 'bu_rahma')!;
    expect(Math.abs(npc.heading - Math.PI / 2)).toBeLessThan(0.15);
  });

  it('brings customers to the counter at break without crossing a wall', () => {
    const sim = new WorldSim({ ...base, timePhase: 'ISTIRAHAT' }, cb);
    const last = new Map(sim.npcs.map((n) => [n.spawn.id, { x: n.x, y: n.y }]));
    play(sim, 25, () => {
      for (const n of sim.npcs) {
        const p = last.get(n.spawn.id)!;
        expect(wallBetween(p.x, p.y, n.x, n.y, sim.solids)).toBe(false);
        last.set(n.spawn.id, { x: n.x, y: n.y });
      }
    });
    expect(sim.npcs.filter((n) => n.atCounter).length).toBeGreaterThanOrEqual(2);
  });

  it('serves the front of the line, who then goes to the back', () => {
    const sim = new WorldSim({ ...base, timePhase: 'ISTIRAHAT' }, cb);
    play(sim, 22);
    const front = sim.frontCustomer()!;
    const before = sim.npcs.filter((n) => n.queueIndex >= 0).length;
    sim.sync({ ...sim.bridge, cashierFeedbackSeq: 1, cashierFeedbackType: 'correct' });
    expect(front.queueIndex).toBe(before - 1);
    expect(front.awayTimer).toBeGreaterThan(0);
    expect(sim.npcs.filter((n) => n.queueIndex >= 0)).toHaveLength(before);
    play(sim, 6);
    expect(sim.frontCustomer()).not.toBe(front);
    expect(sim.frontCustomer()).not.toBeNull();
  });

  it('loses a customer who is ignored for too long', () => {
    const sim = new WorldSim({ ...base, timePhase: 'ISTIRAHAT' }, cb);
    play(sim, WALKOUT_AFTER - 2);
    expect(cb.onCustomerWalkout).not.toHaveBeenCalled();
    play(sim, 25);
    expect(cb.onCustomerWalkout).toHaveBeenCalled();
  });

  it('freezes patience while a question is open', () => {
    const sim = new WorldSim({ ...base, timePhase: 'ISTIRAHAT' }, cb);
    play(sim, 20);
    sim.sync({ ...sim.bridge, paused: true });
    play(sim, 120);
    expect(cb.onCustomerWalkout).not.toHaveBeenCalled();
  });

  it('plays a delivery once the player is back from the wholesaler', () => {
    const sim = new WorldSim({ ...base, mapId: 'wholesale', playerX: 110, playerY: 336 }, cb);
    sim.sync({ ...sim.bridge, deliveryAnimSeq: 1 });
    expect(cb.onDeliveryAnimPlayed).not.toHaveBeenCalled();
    sim.sync({ ...sim.bridge, mapId: 'school', ...{ playerX: 1843, playerY: 496 } });
    expect(cb.onDeliveryAnimPlayed).toHaveBeenCalledTimes(1);
  });
});

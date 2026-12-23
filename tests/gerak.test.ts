import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InteractableType } from '../src/types/game';
import { GERAK, GERAK_BERSAMA, Gerak, GerakId, TANYA_DULU, gerakUntuk } from '../src/world/gerak';
import { NO_FITTINGS, SCHOOL_MAP, TILE_SIZE, WHOLESALE_MAP } from '../src/world/mapData';
import { pose } from '../src/world/render/poses';
import { WorldBridge, WorldSim } from '../src/world/simulation';

const base: WorldBridge = {
  mapId: 'school', playerX: 18 * TILE_SIZE, playerY: 13 * TILE_SIZE, uniform: 'smp-biru', gender: 'female', displayDevice: 'desktop',
  playerName: 'Alya', timePhase: 'PAGI', day: 2, stock: { alatTulis: 10, snack: 10, atribut: 10 }, shelfCapacity: 100, satisfaction: 4.5,
  activeTargetId: null, activeTargetMap: null, paused: false, queueTimerEnabled: true, cashierFeedbackSeq: 0, cashierFeedbackType: null,
  deliveryAnimSeq: 0, coinBurstSeq: 0, warpSeq: 0, tired: false, weather: 'cerah', umbrella: false, fittings: NO_FITTINGS,
};
const callbacks = () => ({
  onNearestChange: vi.fn(), onInteract: vi.fn<(id: InteractableType) => void>(), onPlayerMove: vi.fn(),
  onDeliveryAnimPlayed: vi.fn(), onCustomerWalkout: vi.fn(), onGerakSeen: vi.fn<(seq: number) => void>(),
});
const play = (sim: WorldSim, seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) sim.update(1 / 30);
};
const stationOf = (id: InteractableType) => SCHOOL_MAP.stations.find((s) => s.id === id)!;
const beside = (id: InteractableType, cb: ReturnType<typeof callbacks>, extra: Partial<WorldBridge> = {}) => {
  const s = stationOf(id);
  const sim = new WorldSim({ ...base, playerX: s.x * TILE_SIZE, playerY: s.y * TILE_SIZE, ...extra }, cb);
  play(sim, 0.1);
  return sim;
};

describe('daftar gerakan', () => {
  it('gives every place in the world a movement of its own', () => {
    for (const s of [...SCHOOL_MAP.stations, ...WHOLESALE_MAP.stations]) {
      if (s.id.startsWith('portal')) expect(gerakUntuk(s.id)).toBeNull();
      else if (TANYA_DULU.includes(s.id)) expect(gerakUntuk(s.id)).toBeNull();
      else expect(gerakUntuk(s.id), s.id).not.toBeNull();
    }
    for (const id of Object.values(GERAK_BERSAMA)) expect(id && GERAK[id]).toBeDefined();
  });

  it('never keeps a pupil waiting long', () => {
    for (const [id, g] of Object.entries(GERAK) as [GerakId, Gerak][]) expect(g.tunggu, id).toBeLessThan(3);
  });

  it('puts every joint at a real angle, at any moment', () => {
    for (const g of Object.values(GERAK) as Gerak[]) {
      for (let t = 0; t < 6; t += 0.13) {
        const p = pose(g.sikap, g.laku, g.di?.tinggi ?? 0, t);
        for (const v of Object.values(p).flat()) expect(Number.isFinite(v) && Math.abs(v) < Math.PI).toBe(true);
      }
    }
  });

  it('folds the legs to sit and lies flat to sleep', () => {
    expect(pose('duduk', 'diam', 0.45, 1).paha[0]).toBeLessThan(-1.3);
    expect(pose('berdiri', 'diam', 0, 1).paha[0]).toBe(0);
    expect(pose('baring', 'tidur', 0.8, 1).rebah).toBeLessThan(-1.4);
  });
});

describe('melakukan sesuatu di dunia', () => {
  let cb: ReturnType<typeof callbacks>;
  beforeEach(() => {
    cb = callbacks();
  });

  it('sits on the bench itself before anything is counted', () => {
    const sim = beside('obj_bangku_sekolah', cb);
    sim.interact();
    play(sim, 0.3);
    expect(cb.onInteract).not.toHaveBeenCalled();
    play(sim, 3);
    expect(cb.onInteract.mock.calls).toEqual([['obj_bangku_sekolah']]);
    const seat = GERAK.duduk_sekolah.di;
    expect(sim.player.x).toBeCloseTo(seat.x * TILE_SIZE, 0);
    expect(sim.player.y).toBeCloseTo(seat.y * TILE_SIZE, 0);
    expect(Math.cos(sim.player.heading - seat.heading)).toBeGreaterThan(0.99);
  });

  it('stays seated until the player walks off, then stands on free floor', () => {
    const sim = beside('obj_sofa', cb);
    sim.interact();
    play(sim, 30);
    expect(sim.act?.gerak.sikap).toBe('duduk');
    expect(sim.nearest?.actionLabel).toBe('Berdiri');
    sim.setMove(0, 1);
    play(sim, 0.5);
    expect(sim.act).toBeNull();
    expect(sim.grid.isFree(sim.player.x, sim.player.y)).toBe(true);
  });

  it('does not stand up at once when the stick was never let go', () => {
    const sim = beside('obj_sofa', cb);
    sim.setMove(1, 0);
    sim.interact();
    play(sim, 4);
    expect(sim.act?.gerak.sikap).toBe('duduk');
    sim.setMove(0, 0);
    play(sim, 0.2);
    sim.setMove(1, 0);
    play(sim, 0.5);
    expect(sim.act).toBeNull();
  });

  it('stands up when the action is pressed again', () => {
    const sim = beside('obj_bangku_lapangan', cb);
    sim.interact();
    play(sim, 4);
    sim.interact();
    play(sim, 0.6);
    expect(sim.act).toBeNull();
    expect(cb.onInteract).toHaveBeenCalledTimes(1);
  });

  it('gets up and goes where the ground was tapped', () => {
    // At home, where no passer-by can be tapped by accident
    const sim = beside('obj_sofa', cb);
    sim.interact();
    play(sim, 3);
    sim.tapAt(9 * TILE_SIZE, 54 * TILE_SIZE);
    play(sim, 6);
    expect(Math.hypot(sim.player.x - 9 * TILE_SIZE, sim.player.y - 54 * TILE_SIZE)).toBeLessThan(20);
  });

  it('remembers the floor beside the seat in a save, not the seat', () => {
    const sim = beside('obj_kasur', cb);
    sim.interact();
    play(sim, 4);
    const [x, y] = cb.onPlayerMove.mock.calls.at(-1)!;
    expect(sim.grid.isFree(x, y)).toBe(true);
  });

  it('keeps the pose while a worksheet is open, and rises after it', () => {
    const sim = beside('obj_pojok_baca', cb);
    cb.onInteract.mockImplementation(() => sim.sync({ ...sim.bridge, paused: true }));
    sim.interact();
    play(sim, 60);
    expect(sim.act?.gerak.laku).toBe('baca');
    expect(sim.act?.k).toBe(1);
    sim.sync({ ...sim.bridge, paused: false });
    play(sim, 2);
    expect(sim.act).toBeNull();
  });

  it('eats at the table where the player already sits', () => {
    const sim = beside('obj_meja_makan', cb);
    cb.onInteract.mockImplementation(() => sim.sync({ ...sim.bridge, paused: true }));
    sim.interact();
    play(sim, 3);
    sim.sync({ ...sim.bridge, paused: false, gerak: { seq: 1, id: 'makan_rumah' } });
    expect(sim.act?.phase).toBe('lakukan');
    expect(sim.act?.k).toBe(1);
    play(sim, 1);
    expect(cb.onGerakSeen).not.toHaveBeenCalled();
    play(sim, 3);
    expect(cb.onGerakSeen.mock.calls).toEqual([[1]]);
    play(sim, 3);
    expect(sim.act).toBeNull();
  });

  it('acts on the spot when the seat is too far, or on another map', () => {
    const sim = beside('npc_bu_ijah', cb);
    sim.sync({ ...sim.bridge, gerak: { seq: 1, id: 'makan_kantin' } });
    expect(sim.act?.gerak.sikap).toBe('berdiri');
    play(sim, 6);
    expect(sim.act).toBeNull();
    expect(cb.onGerakSeen).toHaveBeenCalledTimes(1);
  });

  it('skips the show on a second press', () => {
    const sim = beside('obj_ibadah', cb);
    sim.interact();
    play(sim, 0.8);
    sim.interact();
    play(sim, 0.3);
    expect(cb.onInteract).toHaveBeenCalledTimes(1);
  });

  it('wakes on their feet on a new day', () => {
    const sim = beside('obj_kasur', cb);
    sim.interact();
    play(sim, 3);
    sim.sync({ ...sim.bridge, day: 3, warpSeq: 1 });
    expect(sim.act).toBeNull();
    expect(sim.grid.isFree(sim.player.x, sim.player.y)).toBe(true);
  });

  it('can walk to every seat from its own station', () => {
    for (const s of SCHOOL_MAP.stations) {
      const id = gerakUntuk(s.id);
      const g: Gerak | null = id && GERAK[id];
      if (!g?.di) continue;
      const c = callbacks();
      const sim = beside(s.id, c);
      sim.interact();
      play(sim, 6);
      expect(c.onInteract, s.id).toHaveBeenCalledWith(s.id);
      const seat = Math.hypot(sim.player.x - g.di.x * TILE_SIZE, sim.player.y - g.di.y * TILE_SIZE);
      if (sim.act) expect(seat, s.id).toBeLessThan(2);
    }
  });
});

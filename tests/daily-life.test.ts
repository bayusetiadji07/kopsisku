/**
 * The student's day: the clock, the seven habits and their journal, and the
 * reading questions. A wrong turn here would cost a pupil a day's work or
 * mark a careful reader wrong.
 */
import { describe, expect, it } from 'vitest';
import { createInitialSaveState } from '../src/data/storyData';
import { GradeLevel } from '../src/types/game';
import {
  BEDTIME_FROM, DAY_ENDS, SLEEP_BY, WAKE_EARLY, atLeast, getTimePhase, jam, nextBreak, spend,
} from '../src/utils/dayCycle';
import { generateAmanah } from '../src/utils/habitChallenges';
import {
  EMPTY_LOG, HABITS, HABIT_JOBS, closedNote, doneOn, healthyDayBonus, openTarget, nextHabit, parseLog, recordHabit, recordReading,
} from '../src/utils/habits';
import { HOME_WAKE, NO_FITTINGS, SCHOOL_MAP, TILE_SIZE, placeName } from '../src/world/mapData';
import { WorldSim } from '../src/world/simulation';

const GRADES: GradeLevel[] = [7, 8, 9];

describe('jam sehari', () => {
  it('runs dawn to night, with the queue at both breaks only', () => {
    const at = (h: number, m = 0) => getTimePhase(h * 60 + m);
    expect([at(4, 45), at(7), at(9, 30), at(10, 29), at(10, 30), at(12), at(13), at(13, 30), at(17, 45), at(21)])
      .toEqual(['SUBUH', 'PAGI', 'ISTIRAHAT', 'ISTIRAHAT', 'SIANG', 'ISTIRAHAT', 'SIANG', 'PULANG', 'MALAM', 'MALAM']);
  });

  it('never turns the clock back, and never lets a task end the day', () => {
    for (let now = WAKE_EARLY; now < DAY_ENDS; now += 7) {
      for (const next of [atLeast(now, 665), nextBreak(now), spend(now, 60)]) {
        expect(next).toBeGreaterThanOrEqual(now);
        expect(next).toBeLessThan(DAY_ENDS);
      }
    }
    expect(getTimePhase(nextBreak(300))).toBe('ISTIRAHAT');
    expect(getTimePhase(nextBreak(660))).toBe('ISTIRAHAT');
  });

  it('writes the time as pupils read it', () => {
    expect([jam(285), jam(1290), jam(1440)]).toEqual(['04.45', '21.30', '00.00']);
  });

  it('starts a new game beside the bed, inside what a cloud save allows', () => {
    const s = createInitialSaveState('Alya', 'smp-biru');
    expect(s.timeMinutes).toBe(WAKE_EARLY);
    expect(placeName('school', s.playerX, s.playerY)).toBe('Rumah');
    expect(Number.isInteger(s.timeMinutes)).toBe(true);
    // the rules pin the save to its fields; the journal must stay outside it
    expect(Object.keys(s)).not.toContain('habits');
  });
});

describe('jurnal 7 kebiasaan', () => {
  it('holds all seven, each reachable at a station on the map', () => {
    expect(HABITS).toHaveLength(7);
    const ids = SCHOOL_MAP.stations.map((s) => s.id);
    for (const h of HABITS) for (const t of [h.target, ...(h.also ?? [])]) expect(ids).toContain(t);
  });

  it('counts a habit once a day, and starts afresh the next', () => {
    let log = recordHabit(EMPTY_LOG, 3, 'beribadah');
    expect(recordHabit(log, 3, 'beribadah')).toBe(log);
    log = recordHabit(log, 3, 'makan_sehat');
    expect(doneOn(log, 3)).toEqual(['beribadah', 'makan_sehat']);
    expect(doneOn(log, 4)).toEqual([]);
    expect(EMPTY_LOG.days).toEqual({});
  });

  it('forgets old days instead of growing for ever', () => {
    let log = EMPTY_LOG;
    for (let day = 1; day <= 200; day++) log = recordHabit(log, day, 'beribadah');
    expect(Object.keys(log.days).length).toBe(60);
  });

  it('survives a damaged journal', () => {
    expect(parseLog(null)).toEqual(EMPTY_LOG);
    expect(parseLog('{oops')).toEqual(EMPTY_LOG);
    expect(parseLog('{"days":{"2":["beribadah","beribadah","mencuri"],"x":["beribadah"]},"literasi":{"asked":2,"firstTry":9}}'))
      .toEqual({ days: { 2: ['beribadah'] }, literasi: { asked: 2, firstTry: 2 } });
    const log = recordReading(recordHabit(EMPTY_LOG, 1, 'beribadah'), 2, 1);
    expect(parseLog(JSON.stringify(log))).toEqual(log);
  });

  it('suggests only what can still be done at that hour', () => {
    expect(nextHabit(EMPTY_LOG, 1, WAKE_EARLY)?.id).toBe('bangun_pagi');
    expect(nextHabit(EMPTY_LOG, 1, 600)?.id).toBe('beribadah');
    let log = EMPTY_LOG;
    for (const h of HABITS.slice(0, 6)) log = recordHabit(log, 1, h.id);
    expect(nextHabit(log, 1, 900)).toBeUndefined();
    expect(nextHabit(recordHabit(EMPTY_LOG, 1, 'beribadah'), 1, 1000)?.id).toBe('berolahraga');
    expect(nextHabit(log, 1, BEDTIME_FROM)?.id).toBe('tidur_cepat');
    expect(SLEEP_BY).toBeLessThan(DAY_ENDS);
    expect([healthyDayBonus(4), healthyDayBonus(5)]).toEqual([0, 0.2]);
  });
});

it('leaves room for all seven in one school day, and says when the rest open', () => {
  for (const h of HABITS) {
    const open = Array.from({ length: DAY_ENDS - WAKE_EARLY }, (_, i) => WAKE_EARLY + i).filter((m) => openTarget(h, m));
    expect(open.length).toBeGreaterThanOrEqual(75);
    for (const m of [WAKE_EARLY, 450, 600, 900, 1100, 1300]) expect(Boolean(closedNote(h, m))).toBe(!openTarget(h, m));
  }
  const social = HABITS.find((h) => h.id === 'bermasyarakat')!;
  expect(closedNote(social, 600)).toBe('Mulai pukul 13.30');
  expect(closedNote(HABITS[0], 600)).toBe('Coba lagi besok');
  // with the morning ones done at home, learning moves to the desk after class
  const learn = HABITS.find((h) => h.id === 'gemar_belajar')!;
  expect([openTarget(learn, 600), openTarget(learn, 1200)]).toEqual(['npc_bu_nila', 'obj_meja_belajar']);
});

describe('literasi', () => {
  it.each([...Object.entries(HABIT_JOBS), ['amanah', generateAmanah] as const])('%s reads before it counts', (_id, make) => {
    for (const grade of GRADES) for (let i = 0; i < 20; i++) {
      const c = make!(grade);
      expect(c.steps![0].skill).toBe('literasi');
      expect(c.passage!.paragraphs.join(' ').length).toBeGreaterThan(120);
      expect(c.steps!.filter((s) => !s.skill).length).toBeGreaterThanOrEqual(2);
      expect(c.minutes).toBeGreaterThan(0);
      for (const s of c.steps!) {
        if (!s.choices) continue;
        expect(new Set(s.choices.map((o) => o.label)).size).toBe(s.choices.length);
        // the right answer must not stand out as the first option every time
        if (s.skill) for (const t of [s.prompt, s.hints.konsep, s.hints.langkah]) expect(t).not.toContain(s.expectedChoiceId!);
      }
    }
  });
});

it('puts the player back beside the bed without changing maps', () => {
  const noop = () => {};
  const bridge = {
    mapId: 'school' as const, playerX: 600, playerY: 672, uniform: 'smp-biru' as const, gender: 'female' as const,
    displayDevice: 'desktop' as const, playerName: 'Alya', timePhase: 'MALAM' as const, day: 1,
    stock: { alatTulis: 5, snack: 5, atribut: 5 }, shelfCapacity: 100, satisfaction: 4, activeTargetId: null,
    activeTargetMap: null, paused: false, queueTimerEnabled: true, cashierFeedbackSeq: 0, cashierFeedbackType: null,
    deliveryAnimSeq: 0, coinBurstSeq: 0, warpSeq: 0, tired: false, weather: 'cerah' as const, umbrella: false, fittings: NO_FITTINGS,
  };
  const sim = new WorldSim(bridge, {
    onNearestChange: noop, onInteract: noop, onPlayerMove: noop, onDeliveryAnimPlayed: noop, onCustomerWalkout: noop,
  });
  expect(sim.npcs.filter((n) => n.absent).length).toBeGreaterThan(4);
  const bed = { playerX: Math.round(HOME_WAKE.x * TILE_SIZE), playerY: Math.round(HOME_WAKE.y * TILE_SIZE) };
  sim.sync({ ...bridge, ...bed, timePhase: 'SUBUH', warpSeq: 1 });
  expect(Math.hypot(sim.player.x - bed.playerX, sim.player.y - bed.playerY)).toBeLessThan(TILE_SIZE);
  sim.sync({ ...sim.bridge, timePhase: 'PAGI' });
  expect(sim.npcs.some((n) => n.absent)).toBe(false);
});

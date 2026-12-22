/**
 * The story has to be walkable, not just correct. Five missions once shipped
 * without dialog: DialogBox drew nothing, the world stayed paused behind it,
 * and every player froze at the second chapter.
 */
import { describe, expect, it } from 'vitest';
import {
  STORY_STEPS,
  createInitialSaveState,
  getStepDialog,
  reconcileStoryStep,
} from '../src/data/storyData';
import { ChapterNumber } from '../src/types/game';

describe('every story step can be played through', () => {
  it.each(STORY_STEPS.map((s) => [s.id, s] as const))(
    '%s opens a dialog with something in it',
    (id) => {
      const lines = getStepDialog(id, 'Alya');
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) expect(line.text.trim()).not.toBe('');
    }
  );

  it.each(STORY_STEPS.map((s) => [s.id, s] as const))(
    '%s has somewhere to go',
    (_id, step) => {
      expect(step.targetId).toBeTruthy();
      expect(step.targetMap).toBeTruthy();
      if (step.requiresChallenge) expect(step.challengeId).toBeTruthy();
    }
  );

  it('never goes back a chapter, and has no repeated ids', () => {
    for (let i = 1; i < STORY_STEPS.length; i++) {
      expect(STORY_STEPS[i].chapter).toBeGreaterThanOrEqual(STORY_STEPS[i - 1].chapter);
    }
    expect(new Set(STORY_STEPS.map((s) => s.id)).size).toBe(STORY_STEPS.length);
  });
});

describe('saves from before missions were added', () => {
  // the eighteen-step story, by chapter, as it stood in production
  const before: ChapterNumber[] = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6];

  it.each(before.map((chapter, i) => [i, chapter] as const))(
    'step %i of chapter %i resumes in its own chapter',
    (stepIndex, chapter) => {
      const save = { ...createInitialSaveState('Alya', 'smp-biru'), stepIndex, chapter };
      expect(STORY_STEPS[reconcileStoryStep(save).stepIndex].chapter).toBe(chapter);
    }
  );

  it('leaves a current save and a finished story alone', () => {
    const save = createInitialSaveState('Alya', 'smp-biru');
    for (let i = 0; i < STORY_STEPS.length; i++) {
      const s = { ...save, stepIndex: i, chapter: STORY_STEPS[i].chapter };
      expect(reconcileStoryStep(s)).toBe(s);
    }
    const done = { ...save, storyCompleted: true, stepIndex: 17, chapter: 6 as ChapterNumber };
    expect(reconcileStoryStep(done)).toBe(done);
  });

  it('stays inside the step range the database accepts', () => {
    expect(STORY_STEPS.length).toBeLessThanOrEqual(50);
  });
});

/**
 * The story has to be walkable, not just correct. Five missions once shipped
 * without dialog: DialogBox drew nothing, the world stayed paused behind it,
 * and every player froze at the second chapter.
 */
import { describe, expect, it } from 'vitest';
import { STORY_STEPS, getStepDialog } from '../src/data/storyData';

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

import { isCleared } from '@kiyuv/content';
import { describe, expect, it } from 'vitest';
import {
  badgesFor,
  EMPTY_PROGRESS,
  mergeProgress,
  parseProgress,
  recordCorrect,
  recordWrong,
} from './progress';

describe('mobile progress', () => {
  it('clears a topic at seven first-try answers and adds stars', () => {
    let progress = EMPTY_PROGRESS;
    for (let score = 1; score <= 7; score += 1) {
      progress = recordCorrect(progress, 'early', 'k-count5', score);
    }
    expect(isCleared(progress.topics['k-count5'])).toBe(true);
    expect(progress.stars).toBe(21);
  });

  it('keeps the best round when a later one is worse', () => {
    const good = recordCorrect(EMPTY_PROGRESS, 'primary', 'y-add-e', 8);
    expect(recordCorrect(good, 'primary', 'y-add-e', 1).topics['y-add-e']?.b).toBe(8);
  });

  it('resets the streak on a wrong answer but keeps the best run for badges', () => {
    let progress = EMPTY_PROGRESS;
    for (let score = 1; score <= 3; score += 1) {
      progress = recordCorrect(progress, 'primary', 'y-add-e', score);
    }
    progress = recordWrong(progress, 'y-add-e');
    expect(progress.streak).toBe(0);
    expect(progress.bestStreak).toBe(3);
    expect(badgesFor(progress)).toContain('streak3');
  });

  it('gives stars for a challenge without recording it as a topic', () => {
    const progress = recordWrong(recordCorrect(EMPTY_PROGRESS, 'primary', 'challenge', 1), 'challenge');
    expect(progress.stars).toBe(2);
    expect(progress.topics).toEqual({});
  });

  it('never loses what either device earned when merging', () => {
    const phone = recordCorrect(EMPTY_PROGRESS, 'primary', 'y-add-e', 5);
    const web = recordCorrect(EMPTY_PROGRESS, 'primary', 'y-sub-e', 9);
    const merged = mergeProgress(phone, { ...web, stars: 40 });
    expect(merged.stars).toBe(40);
    expect(merged.topics['y-add-e']?.b).toBe(5);
    expect(merged.topics['y-sub-e']?.b).toBe(9);
  });

  it('lets a parent reset win over an older copy on the phone', () => {
    const phone = recordCorrect(EMPTY_PROGRESS, 'primary', 'y-add-e', 9);
    const reset = { ...EMPTY_PROGRESS, resetEpoch: 1 };
    expect(mergeProgress(phone, reset)).toEqual(reset);
  });

  it('survives a round trip and drops damaged data', () => {
    const progress = recordCorrect(EMPTY_PROGRESS, 'young', 'g-add10', 1);
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
    expect(parseProgress('not json')).toEqual(EMPTY_PROGRESS);
    expect(parseProgress('{"stars":-4,"topics":{"x":{"p":"?"}}}')).toEqual(EMPTY_PROGRESS);
  });
});

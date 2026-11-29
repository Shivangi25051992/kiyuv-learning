import { describe, expect, it } from 'vitest';
import { evaluateEarnedBadgeIds, isCleared } from '@kiyuv/content';
import { EMPTY_PROGRESS, parseProgress, recordCorrect, recordWrong } from './progress';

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
    expect(progress.topics['y-add-e']?.p).toBe(4);
    const earned = evaluateEarnedBadgeIds({ ...progress, topics: { ...progress.topics } });
    expect(earned).toContain('streak3');
  });

  it('survives a round trip and drops damaged data', () => {
    const progress = recordCorrect(EMPTY_PROGRESS, 'young', 'g-add10', 1);
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
    expect(parseProgress('not json')).toEqual(EMPTY_PROGRESS);
    expect(parseProgress('{"stars":-4,"topics":{"x":{"p":"?"}}}')).toEqual(EMPTY_PROGRESS);
  });
});

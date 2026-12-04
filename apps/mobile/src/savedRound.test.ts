import { beforeEach, describe, expect, it } from 'vitest';
import { answer, nextQuestion, startRound } from './quiz';
import { loadRound, saveRound } from './savedRound';

describe('unfinished round', () => {
  const memory = new Map<string, string>();
  beforeEach(() => {
    memory.clear();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => memory.get(k) ?? null,
        setItem: (k: string, v: string) => memory.set(k, v),
        removeItem: (k: string) => memory.delete(k),
      },
    });
  });

  it('comes back at the same question for the same child only', () => {
    let round = startRound('k-count5');
    round = nextQuestion(answer(round, round.questions[0]!.correctValue));
    saveRound('u1.k1', 'k-count5', round);
    expect(loadRound('u1.k1', 'k-count5')?.index).toBe(1);
    expect(loadRound('u1.k2', 'k-count5')).toBeNull();
  });

  it('is forgotten once finished, and ignores damaged data', () => {
    const round = startRound('k-count5');
    saveRound('o', 't', round);
    saveRound('o', 't', { ...round, index: round.questions.length });
    expect(loadRound('o', 't')).toBeNull();
    memory.set('kiyuv_round:o:t', '{"round":{"index":99},"at":1}');
    expect(loadRound('o', 't')).toBeNull();
  });
});

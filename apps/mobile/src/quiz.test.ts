import { describe, expect, it } from 'vitest';
import { CURRICULUM, PATHWAYS } from '@kiyuv/content';
import { answer, isFinished, nextQuestion, ROUND_LENGTH, startRound } from './quiz';

describe('mobile quiz round', () => {
  it('counts only the first tap on each question', () => {
    const round = startRound('k-count5');
    const correct = round.questions[0]!.correctValue;
    const tapped = answer(round, 'wrong');
    expect(answer(tapped, correct)).toBe(tapped);
    expect(tapped.score).toBe(0);
    expect(answer(round, correct).score).toBe(1);
  });

  it('does not move on before an answer', () => {
    const round = startRound('k-count5');
    expect(nextQuestion(round)).toBe(round);
  });

  it('finishes after the last question with a full score', () => {
    let round = startRound('k-count10');
    while (!isFinished(round)) {
      round = nextQuestion(answer(round, round.questions[round.index]!.correctValue));
    }
    expect(round.score).toBe(ROUND_LENGTH);
  });

  it('gives every topic offered in the app a question whose answer is one of its options', () => {
    for (const pathway of PATHWAYS) {
      for (const subject of CURRICULUM[pathway].subjects) {
        for (const topic of subject.topics) {
          const question = startRound(topic.id).questions[0]!;
          expect(
            question.options.map((o) => o.value),
            `${pathway}/${topic.id}`,
          ).toContain(question.correctValue);
        }
      }
    }
  });
});

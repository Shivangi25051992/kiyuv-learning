import { describe, expect, it } from 'vitest';
import { COURSES, CURRICULUM, PATHWAYS, TOPIC_LEVEL } from '@kiyuv/content';
import { answer, forgive, isFinished, nextQuestion, ROUND_LENGTH, startRound, triesUsed } from './quiz';

describe('mobile quiz round', () => {
  it('lets the child try again but only counts a first-try answer', () => {
    const round = startRound('k-count5');
    const correct = round.questions[0]!.correctValue;
    const missed = answer(round, 'wrong');
    expect(missed.solved).toBe(false);
    expect(triesUsed(answer(missed, 'wrong'))).toBe(2);
    expect(triesUsed(forgive(missed))).toBe(0);
    const solved = answer(missed, correct);
    expect(solved.solved).toBe(true);
    expect(solved.score).toBe(0);
    expect(answer(round, correct).score).toBe(1);
  });

  it('does not move on before a correct answer', () => {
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

  it('has a name for every topic placed in a level', () => {
    for (const pathway of PATHWAYS) {
      const named = CURRICULUM[pathway].subjects.flatMap((s) => s.topics.map((t) => t.id));
      const missing = Object.keys(TOPIC_LEVEL[pathway]).filter((id) => !named.includes(id));
      expect(missing, pathway).toEqual([]);
    }
  });

  it('gives every topic offered in the app a question whose answer is one of its options', () => {
    for (const pathway of PATHWAYS) {
      for (const id of Object.keys(TOPIC_LEVEL[pathway])) {
        const question = startRound(id).questions[0]!;
        expect(
          question.options.map((o) => o.value),
          `${pathway}/${id}`,
        ).toContain(question.correctValue);
      }
    }
  });

  it('can ask a question from every free course', () => {
    for (const course of COURSES.filter((c) => c.free)) {
      const question = startRound(course.id).questions[0]!;
      expect(question.options.map((o) => o.value), course.id).toContain(question.correctValue);
    }
  });
});

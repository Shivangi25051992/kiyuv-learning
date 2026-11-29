import { generateQuestionForTopic, type GeneratedQuestion } from '@kiyuv/content';

export const ROUND_LENGTH = 10;
const REPEAT_RETRIES = 8;

export interface Round {
  questions: readonly GeneratedQuestion[];
  index: number;
  score: number;
  /** The answer tapped for the current question, or null while waiting. */
  picked: string | null;
}

const sameQuestion = (a: GeneratedQuestion, b: GeneratedQuestion): boolean =>
  a.prompt === b.prompt && a.correctValue === b.correctValue && a.heroEmoji === b.heroEmoji;

export function startRound(topicId: string, generate = generateQuestionForTopic): Round {
  const questions: GeneratedQuestion[] = [];
  for (let i = 0; i < ROUND_LENGTH; i += 1) {
    let next = generate(topicId);
    for (let tries = 0; tries < REPEAT_RETRIES; tries += 1) {
      if (!questions.some((q) => sameQuestion(q, next))) break;
      next = generate(topicId);
    }
    questions.push(next);
  }
  return { questions, index: 0, score: 0, picked: null };
}

/** Records the first tap on a question. Later taps are ignored. */
export function answer(round: Round, value: string): Round {
  const question = round.questions[round.index];
  if (!question || round.picked !== null) return round;
  const gained = value === question.correctValue ? 1 : 0;
  return { ...round, picked: value, score: round.score + gained };
}

export function nextQuestion(round: Round): Round {
  if (round.picked === null) return round;
  return { ...round, index: round.index + 1, picked: null };
}

export const isFinished = (round: Round): boolean => round.index >= round.questions.length;

import { generateQuestionForTopic, pick, type GeneratedQuestion } from '@kiyuv/content';

/** A generator that mixes questions from every cleared topic, for the challenge round. */
export const fromPool = (pool: readonly string[]) => (): GeneratedQuestion =>
  generateQuestionForTopic(pick(pool));

export const ROUND_LENGTH = 10;
const REPEAT_RETRIES = 8;

export interface Round {
  questions: readonly GeneratedQuestion[];
  index: number;
  /** Questions answered right on the first try. Only these count toward clearing a topic. */
  score: number;
  /** Wrong answers already tapped for the current question. */
  missed: readonly string[];
  /** True once the current question has been answered correctly. */
  solved: boolean;
  /** Wrong tries a parent has given back after helping. */
  forgiven?: number;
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
  return { questions, index: 0, score: 0, missed: [], solved: false };
}

/** A wrong tap is remembered and the child tries again, as on the website. */
export function answer(round: Round, value: string): Round {
  const question = round.questions[round.index];
  if (!question || round.solved) return round;
  if (value !== question.correctValue) return { ...round, missed: [...round.missed, value] };
  const gained = round.missed.length === 0 ? 1 : 0;
  return { ...round, solved: true, score: round.score + gained };
}

export function nextQuestion(round: Round): Round {
  if (!round.solved) return round;
  return { ...round, index: round.index + 1, missed: [], solved: false, forgiven: 0 };
}

export const triesUsed = (round: Round): number => round.missed.length - (round.forgiven ?? 0);

/** After a parent has helped, the child gets the full number of tries again. */
export const forgive = (round: Round): Round => ({ ...round, forgiven: round.missed.length });

export const isFinished = (round: Round): boolean => round.index >= round.questions.length;

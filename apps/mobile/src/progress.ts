import type { Pathway } from '@kiyuv/content';
import { starsPerCorrectForTrack, TopicProgressSchema, type TopicProgress } from '@kiyuv/shared';
import { ROUND_LENGTH } from './quiz';

export interface Progress {
  stars: number;
  /** Right answers in a row, and the longest such run. */
  streak: number;
  bestStreak: number;
  topics: Readonly<Record<string, TopicProgress>>;
}

export const EMPTY_PROGRESS: Progress = { stars: 0, streak: 0, bestStreak: 0, topics: {} };

/** Applies one correctly answered question, using the website's scoring. */
export function recordCorrect(
  progress: Progress,
  pathway: Pathway,
  topicId: string,
  roundScore: number,
): Progress {
  const before = progress.topics[topicId] ?? { p: 0, c: 0, b: 0, m: false };
  const best = Math.max(before.b, roundScore);
  const streak = progress.streak + 1;
  return {
    streak,
    bestStreak: Math.max(progress.bestStreak, streak),
    stars: progress.stars + starsPerCorrectForTrack(pathway === 'early' ? 'early' : 'primary'),
    topics: {
      ...progress.topics,
      [topicId]: {
        p: before.p + 1,
        c: before.c + 1,
        b: best,
        m: best >= ROUND_LENGTH || before.m,
      },
    },
  };
}

/** A wrong tap ends the streak and counts as an attempt at the topic. */
export function recordWrong(progress: Progress, topicId: string): Progress {
  const before = progress.topics[topicId] ?? { p: 0, c: 0, b: 0, m: false };
  return {
    ...progress,
    streak: 0,
    topics: { ...progress.topics, [topicId]: { ...before, p: before.p + 1 } },
  };
}

const count = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;

/** Reads saved text back. Anything damaged is dropped, never trusted. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const data = JSON.parse(raw) as Partial<Record<keyof Progress, unknown>>;
    const topics: Record<string, TopicProgress> = {};
    for (const [id, value] of Object.entries((data.topics ?? {}) as Record<string, unknown>)) {
      const parsed = TopicProgressSchema.safeParse(value);
      if (parsed.success) topics[id] = parsed.data;
    }
    return {
      stars: count(data.stars),
      streak: count(data.streak),
      bestStreak: count(data.bestStreak),
      topics,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

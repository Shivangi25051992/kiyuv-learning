import type { Pathway } from '@kiyuv/content';
import { starsPerCorrectForTrack, TopicProgressSchema, type TopicProgress } from '@kiyuv/shared';
import { ROUND_LENGTH } from './quiz';

export interface Progress {
  stars: number;
  topics: Readonly<Record<string, TopicProgress>>;
}

export const EMPTY_PROGRESS: Progress = { stars: 0, topics: {} };

/** Applies one correctly answered question, using the website's scoring. */
export function recordCorrect(
  progress: Progress,
  pathway: Pathway,
  topicId: string,
  roundScore: number,
): Progress {
  const before = progress.topics[topicId] ?? { p: 0, c: 0, b: 0, m: false };
  const best = Math.max(before.b, roundScore);
  return {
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

/** Reads saved text back. Anything damaged is dropped, never trusted. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const data = JSON.parse(raw) as { stars?: unknown; topics?: unknown };
    const stars = typeof data.stars === 'number' && data.stars >= 0 ? data.stars : 0;
    const topics: Record<string, TopicProgress> = {};
    for (const [id, value] of Object.entries((data.topics ?? {}) as Record<string, unknown>)) {
      const parsed = TopicProgressSchema.safeParse(value);
      if (parsed.success) topics[id] = parsed.data;
    }
    return { stars, topics };
  } catch {
    return EMPTY_PROGRESS;
  }
}

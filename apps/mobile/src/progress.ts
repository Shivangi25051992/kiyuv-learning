import { CHALLENGE_ID, evaluateEarnedBadgeIds, type Pathway } from '@kiyuv/content';
import { starsPerCorrectForTrack, TopicProgressSchema, type TopicProgress } from '@kiyuv/shared';
import { ROUND_LENGTH } from './quiz';

export interface Progress {
  stars: number;
  /** Right answers in a row, and the longest such run. */
  streak: number;
  bestStreak: number;
  totalCorrect: number;
  totalWrong: number;
  /** Goes up when a parent resets progress. Older copies are then discarded. */
  resetEpoch: number;
  topics: Readonly<Record<string, TopicProgress>>;
}

export const EMPTY_PROGRESS: Progress = {
  stars: 0,
  streak: 0,
  bestStreak: 0,
  totalCorrect: 0,
  totalWrong: 0,
  resetEpoch: 0,
  topics: {},
};

const NEW_TOPIC: TopicProgress = { p: 0, c: 0, b: 0, m: false };

/** Applies one correctly answered question, using the website's scoring. */
export function recordCorrect(
  progress: Progress,
  pathway: Pathway,
  topicId: string,
  roundScore: number,
): Progress {
  const streak = progress.streak + 1;
  const next: Progress = {
    ...progress,
    streak,
    bestStreak: Math.max(progress.bestStreak, streak),
    totalCorrect: progress.totalCorrect + 1,
    stars: progress.stars + starsPerCorrectForTrack(pathway === 'early' ? 'early' : 'primary'),
  };
  // A challenge earns stars and streaks but never changes a topic's best score.
  if (topicId === CHALLENGE_ID) return next;
  const before = progress.topics[topicId] ?? NEW_TOPIC;
  const best = Math.max(before.b, roundScore);
  return {
    ...next,
    topics: {
      ...progress.topics,
      [topicId]: { p: before.p + 1, c: before.c + 1, b: best, m: best >= ROUND_LENGTH || before.m },
    },
  };
}

/** A wrong tap ends the streak and counts as an attempt at the topic. */
export function recordWrong(progress: Progress, topicId: string): Progress {
  const next = { ...progress, streak: 0, totalWrong: progress.totalWrong + 1 };
  if (topicId === CHALLENGE_ID) return next;
  const before = progress.topics[topicId] ?? NEW_TOPIC;
  return { ...next, topics: { ...progress.topics, [topicId]: { ...before, p: before.p + 1 } } };
}

export const addStars = (progress: Progress, stars: number): Progress => ({
  ...progress,
  stars: progress.stars + stars,
});

/** The website's merge: nothing earned on either device is lost, and a reset wins. */
export function mergeProgress(local: Progress, remote: Progress): Progress {
  if (remote.resetEpoch > local.resetEpoch) return remote;
  if (local.resetEpoch > remote.resetEpoch) return local;
  const ids = new Set([...Object.keys(local.topics), ...Object.keys(remote.topics)]);
  const topics: Record<string, TopicProgress> = {};
  for (const id of ids) {
    const l = local.topics[id] ?? NEW_TOPIC;
    const r = remote.topics[id] ?? NEW_TOPIC;
    const b = Math.max(l.b, r.b);
    topics[id] = {
      p: Math.max(l.p, r.p),
      c: Math.max(l.c, r.c),
      b,
      m: b >= ROUND_LENGTH || l.m || r.m,
    };
  }
  return {
    ...local,
    stars: Math.max(local.stars, remote.stars),
    bestStreak: Math.max(local.bestStreak, remote.bestStreak),
    totalCorrect: Math.max(local.totalCorrect, remote.totalCorrect),
    totalWrong: Math.max(local.totalWrong, remote.totalWrong),
    topics,
  };
}

export const badgesFor = (progress: Progress): string[] =>
  evaluateEarnedBadgeIds({ ...progress, topics: { ...progress.topics } });

const count = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;

/** Reads a stored or cloud record. Anything damaged is dropped, never trusted. */
export function toProgress(data: unknown): Progress {
  if (typeof data !== 'object' || data === null) return EMPTY_PROGRESS;
  const record = data as Partial<Record<keyof Progress, unknown>>;
  const topics: Record<string, TopicProgress> = {};
  for (const [id, value] of Object.entries((record.topics ?? {}) as Record<string, unknown>)) {
    const parsed = TopicProgressSchema.safeParse(value);
    if (parsed.success) topics[id] = parsed.data;
  }
  return {
    stars: count(record.stars),
    streak: count(record.streak),
    bestStreak: count(record.bestStreak),
    totalCorrect: count(record.totalCorrect),
    totalWrong: count(record.totalWrong),
    resetEpoch: count(record.resetEpoch),
    topics,
  };
}

export function parseProgress(raw: string | null): Progress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    return toProgress(JSON.parse(raw));
  } catch {
    return EMPTY_PROGRESS;
  }
}

import { KID_IDS, TopicProgressSchema, type KidId, type TopicProgress } from '@kiyuv/shared';
import type { Progress } from './progress';

/** What the app needs from a child's cloud profile. The encrypted first name is not read. */
export interface CloudKid {
  kidId: KidId;
  nickname: string;
  avatar: string;
  age: number;
  progress: Progress;
  /** Where this child's progress is kept on the phone: the family and the child. */
  owner?: string;
}

const count = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;

/** Returns null for a record the app cannot safely use. */
export function parseCloudKid(id: string, raw: Record<string, unknown>): CloudKid | null {
  if (!KID_IDS.includes(id as KidId)) return null;
  const age = raw['age'];
  if (typeof age !== 'number' || age < 2 || age > 13) return null;
  const topics: Record<string, TopicProgress> = {};
  for (const [topicId, value] of Object.entries((raw['topics'] ?? {}) as object)) {
    const parsed = TopicProgressSchema.safeParse(value);
    if (parsed.success) topics[topicId] = parsed.data;
  }
  const nickname = typeof raw['nickname'] === 'string' && raw['nickname'] ? raw['nickname'] : 'Learner';
  const avatar = typeof raw['avatar'] === 'string' && raw['avatar'] ? raw['avatar'] : '🧒';
  return {
    kidId: id as KidId,
    nickname,
    avatar,
    age,
    progress: {
      stars: count(raw['stars']),
      streak: count(raw['streak']),
      bestStreak: count(raw['bestStreak']),
      topics,
    },
  };
}

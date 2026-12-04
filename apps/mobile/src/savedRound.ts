import type { Round } from './quiz';

const KEEP_MS = 14 * 24 * 60 * 60 * 1000;
const slot = (owner: string, topicId: string): string => `kiyuv_round:${owner}:${topicId}`;

/** An unfinished round, so a child can leave and come back to the same question. */
export function loadRound(owner: string, topicId: string): Round | null {
  try {
    const raw = localStorage.getItem(slot(owner, topicId));
    if (!raw) return null;
    const saved = JSON.parse(raw) as { round?: Round; at?: number };
    const round = saved.round;
    if (!round || typeof saved.at !== 'number' || Date.now() - saved.at > KEEP_MS) return null;
    const usable =
      Array.isArray(round.questions) &&
      Array.isArray(round.missed) &&
      typeof round.score === 'number' &&
      Number.isInteger(round.index) &&
      round.index >= 0 &&
      round.index < round.questions.length &&
      round.questions.every((q) => Array.isArray(q?.options) && typeof q.correctValue === 'string');
    return usable ? round : null;
  } catch {
    return null;
  }
}

export function saveRound(owner: string, topicId: string, round: Round): void {
  if (round.index >= round.questions.length) localStorage.removeItem(slot(owner, topicId));
  else localStorage.setItem(slot(owner, topicId), JSON.stringify({ round, at: Date.now() }));
}

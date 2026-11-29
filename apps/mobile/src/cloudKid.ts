import { FAV_COLORS, KID_IDS, type FavColor, type KidId } from '@kiyuv/shared';
import { toProgress, type Progress } from './progress';

/** What the app needs from a child's cloud profile. The encrypted first name is not read. */
export interface CloudKid {
  kidId: KidId;
  nickname: string;
  avatar: string;
  age: number;
  country: string;
  /** State or region, optional. */
  state: string;
  /** The encrypted first name. Only the server can read it. */
  nameEnc: string;
  favColor: FavColor;
  /** Tries per question set by a parent. 0 means unlimited. */
  maxTries: number;
  progress: Progress;
  /** Where this child's data is kept on the phone: the family and the child. */
  owner: string;
}

const text = (value: unknown, fallback: string): string =>
  typeof value === 'string' && value ? value : fallback;

/** Returns null for a record the app cannot safely use. */
export function parseCloudKid(
  uid: string,
  id: string,
  raw: Record<string, unknown>,
): CloudKid | null {
  if (!KID_IDS.includes(id as KidId)) return null;
  const age = raw['age'];
  if (typeof age !== 'number' || age < 2 || age > 13) return null;
  const favColor = raw['favColor'] as FavColor;
  const maxTries = raw['maxTries'];
  return {
    kidId: id as KidId,
    nickname: text(raw['nickname'], 'Learner'),
    avatar: text(raw['avatar'], '🧒'),
    age,
    country: text(raw['country'], 'IN'),
    state: text(raw['state'], ''),
    nameEnc: text(raw['nameEnc'], ''),
    favColor: FAV_COLORS.includes(favColor) ? favColor : 'blue',
    maxTries: typeof maxTries === 'number' && maxTries >= 0 && maxTries <= 4 ? maxTries : 0,
    progress: toProgress(raw),
    // The random child id keeps a new child in a reused slot apart from the old one.
    owner: typeof raw['childId'] === 'string' ? `${uid}.${id}.${raw['childId']}` : `${uid}.${id}`,
  };
}

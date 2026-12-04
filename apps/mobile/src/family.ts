import AsyncStorage from '@react-native-async-storage/async-storage';
import { computeAgeBand, suggestTrack, type KidId, type KidProfile } from '@kiyuv/shared';
import { loadChildren, pushProgress } from './account';
import type { CloudKid } from './cloudKid';
import { badgesFor, mergeProgress, parseProgress, type Progress } from './progress';

/** The shape the website's shared screens logic works with. */
export function toProfile(kid: CloudKid, progress: Progress = kid.progress): KidProfile {
  return {
    ...progress,
    topics: { ...progress.topics },
    badges: badgesFor(progress),
    kidId: kid.kidId,
    name: '',
    nickname: kid.nickname,
    avatar: kid.avatar,
    age: kid.age,
    ageBand: computeAgeBand(kid.age),
    track: suggestTrack(kid.age),
    country: kid.country,
    state: kid.state,
    favColor: kid.favColor,
    maxTries: kid.maxTries,
  } as unknown as KidProfile;
}

const familyKey = (uid: string): string => `kiyuv.family.${uid}`;

/**
 * The family's children. Anything earned offline is merged in and sent up. Without a
 * connection the list saved on this phone is used, as the website does.
 */
export async function loadFamily(uid: string): Promise<CloudKid[]> {
  let cloud: CloudKid[];
  try {
    cloud = await loadChildren(uid);
  } catch (error) {
    const saved = await AsyncStorage.getItem(familyKey(uid));
    if (saved) return JSON.parse(saved) as CloudKid[];
    throw error;
  }
  const merged = await Promise.all(
    cloud.map(async (kid) => {
      const local = parseProgress(await AsyncStorage.getItem(`kiyuv.progress.${kid.owner}`));
      let progress = mergeProgress(local, kid.progress);
      const ahead =
        progress.stars > kid.progress.stars ||
        progress.totalCorrect + progress.totalWrong > kid.progress.totalCorrect + kid.progress.totalWrong;
      if (ahead) progress = await pushProgress(uid, kid.kidId, progress).catch(() => progress);
      return { ...kid, progress };
    }),
  );
  await AsyncStorage.setItem(familyKey(uid), JSON.stringify(merged)).catch(() => {});
  return merged;
}

const activeKey = (uid: string): string => `kiyuv.activekid.${uid}`;
export const getActiveKidForDevice = (uid: string): KidId | null =>
  localStorage.getItem(activeKey(uid)) as KidId | null;
export const setActiveKidForDevice = (uid: string, kidId: KidId): void =>
  localStorage.setItem(activeKey(uid), kidId);

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Pathway } from '@kiyuv/content';
import { useCallback, useEffect, useState } from 'react';
import { EMPTY_PROGRESS, parseProgress, recordCorrect, recordWrong, type Progress } from './progress';

/** Progress is kept on this device: one per child, or one per learning path for a guest. */
const keyFor = (pathway: Pathway, owner: string): string => `kiyuv.progress.${owner}.${pathway}`;

interface Saved {
  key: string;
  progress: Progress;
}

export function useProgress(pathway: Pathway, owner = 'guest', seed?: Progress) {
  const key = keyFor(pathway, owner);
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    let current = true;
    AsyncStorage.getItem(key)
      .then((raw) => {
        // Whichever is further ahead wins: the account copy or this phone's copy.
        const local = parseProgress(raw);
        return seed && seed.stars >= local.stars ? seed : local;
      })
      .catch(() => seed ?? EMPTY_PROGRESS)
      .then((progress) => {
        if (current) setSaved({ key, progress });
      });
    return () => {
      current = false;
    };
  }, [key, seed]);

  useEffect(() => {
    if (!saved) return;
    // A failed save only loses progress on the next launch, so play carries on.
    AsyncStorage.setItem(saved.key, JSON.stringify(saved.progress)).catch(() => {});
  }, [saved]);

  const update = useCallback(
    (change: (progress: Progress) => Progress) => {
      setSaved((state) => {
        if (!state || state.key !== key) return state;
        return { key, progress: change(state.progress) };
      });
    },
    [key],
  );

  const addCorrect = useCallback(
    (topicId: string, roundScore: number) =>
      update((progress) => recordCorrect(progress, pathway, topicId, roundScore)),
    [pathway, update],
  );

  const addWrong = useCallback(
    (topicId: string) => update((progress) => recordWrong(progress, topicId)),
    [update],
  );

  return { progress: saved?.key === key ? saved.progress : null, addCorrect, addWrong };
}

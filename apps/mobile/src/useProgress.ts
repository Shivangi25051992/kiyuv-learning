import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Pathway } from '@kiyuv/content';
import { useCallback, useEffect, useState } from 'react';
import { EMPTY_PROGRESS, parseProgress, recordCorrect, recordWrong, type Progress } from './progress';

/** Progress is kept on this device only, one per learning path, until sign-in is added. */
const keyFor = (pathway: Pathway): string => `kiyuv.progress.${pathway}`;

interface Saved {
  pathway: Pathway;
  progress: Progress;
}

export function useProgress(pathway: Pathway) {
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    let current = true;
    AsyncStorage.getItem(keyFor(pathway))
      .then(parseProgress)
      .catch(() => EMPTY_PROGRESS)
      .then((progress) => {
        if (current) setSaved({ pathway, progress });
      });
    return () => {
      current = false;
    };
  }, [pathway]);

  useEffect(() => {
    if (!saved) return;
    // A failed save only loses progress on the next launch, so play carries on.
    AsyncStorage.setItem(keyFor(saved.pathway), JSON.stringify(saved.progress)).catch(() => {});
  }, [saved]);

  const update = useCallback(
    (change: (progress: Progress) => Progress) => {
      setSaved((state) => {
        if (!state || state.pathway !== pathway) return state;
        return { pathway, progress: change(state.progress) };
      });
    },
    [pathway],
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

  return { progress: saved?.pathway === pathway ? saved.progress : null, addCorrect, addWrong };
}

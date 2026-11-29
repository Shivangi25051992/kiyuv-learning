import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Pathway } from '@kiyuv/content';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { currentUid, pushProgress } from './account';
import type { CloudKid } from './cloudKid';
import {
  addStars,
  EMPTY_PROGRESS,
  mergeProgress,
  parseProgress,
  recordCorrect,
  recordWrong,
  type Progress,
} from './progress';

/** The server accepts one save per child every five seconds. */
const SAVE_DELAY_MS = 8000;

interface Saved {
  key: string;
  progress: Progress;
}

export type SyncState = 'local' | 'saved' | 'waiting' | 'failed';

/** Progress is kept on the phone, and also in the account for a signed-in child. */
export function useProgress(pathway: Pathway, child: CloudKid | null) {
  const key = child ? `kiyuv.progress.${child.owner}` : `kiyuv.progress.guest.${pathway}`;
  const [saved, setSaved] = useState<Saved | null>(null);
  const [sync, setSync] = useState<SyncState>('local');
  const latest = useRef<Saved | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    let current = true;
    AsyncStorage.getItem(key)
      .then(parseProgress)
      .catch(() => EMPTY_PROGRESS)
      .then((local) => {
        if (!current) return;
        const progress = child ? mergeProgress(local, child.progress) : local;
        // Anything earned offline is sent up on the next save.
        dirty.current = child !== null && progress.stars > child.progress.stars;
        setSync(child ? (dirty.current ? 'waiting' : 'saved') : 'local');
        setSaved({ key, progress });
      });
    return () => {
      current = false;
    };
  }, [key, child]);

  const flush = useCallback(async () => {
    const state = latest.current;
    const uid = currentUid();
    if (!dirty.current || !child || !uid || !state || !child.owner.startsWith(uid)) return;
    // While switching children the held progress can still be the previous child's.
    if (state.key !== `kiyuv.progress.${child.owner}`) return;
    dirty.current = false;
    try {
      await pushProgress(uid, child.kidId, state.progress);
      setSync('saved');
    } catch {
      // Offline, or the PIN unlock ran out. The phone copy is kept and sent later.
      dirty.current = true;
      setSync('failed');
    }
  }, [child]);

  useEffect(() => {
    latest.current = saved;
    if (!saved) return;
    // A failed phone save only loses progress on the next launch, so play carries on.
    AsyncStorage.setItem(saved.key, JSON.stringify(saved.progress)).catch(() => {});
    const timer = setTimeout(() => void flush(), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [saved, flush]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') void flush();
    });
    return () => {
      subscription.remove();
      void flush();
    };
  }, [flush]);

  const update = useCallback(
    (change: (progress: Progress) => Progress) => {
      if (child) {
        dirty.current = true;
        setSync('waiting');
      }
      setSaved((state) =>
        state && state.key === key ? { key, progress: change(state.progress) } : state,
      );
    },
    [key, child],
  );

  return {
    progress: saved?.key === key ? saved.progress : null,
    sync,
    addCorrect: useCallback(
      (topicId: string, score: number) =>
        update((p) => recordCorrect(p, pathway, topicId, score)),
      [pathway, update],
    ),
    addWrong: useCallback(
      (topicId: string) => update((p) => recordWrong(p, topicId)),
      [update],
    ),
    addBonus: useCallback((stars: number) => update((p) => addStars(p, stars)), [update]),
  };
}

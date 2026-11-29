import { weekKey } from '@kiyuv/shared';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from './firebase';

export interface MyGroup {
  groupId: string;
  name: string;
  role: 'owner' | 'member';
}

export interface BoardRow {
  entryId: string;
  boardName: string;
  avatar: string;
  stars: number;
}

export async function groupCall<T = { ok: true }>(name: string, data: Record<string, unknown>): Promise<T> {
  return (await httpsCallable<Record<string, unknown>, T>(functions, name)(data)).data;
}

export async function loadGroups(uid: string): Promise<MyGroup[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'groups'));
  return snap.docs.map((d) => ({
    groupId: d.id,
    name: String(d.data()['name'] ?? 'Group'),
    role: d.data()['role'] === 'owner' ? 'owner' : 'member',
  }));
}

/** This week's stars. A row last updated in an earlier week counts as zero. */
export async function loadBoard(groupId: string): Promise<BoardRow[]> {
  const [group, board] = await Promise.all([
    getDoc(doc(db, 'groups', groupId)),
    getDoc(doc(db, 'groups', groupId, 'board', 'current')),
  ]);
  const week = weekKey(Date.now(), String(group.data()?.['timezone'] ?? 'Asia/Kolkata'));
  const entries = (board.data()?.['entries'] ?? {}) as Record<string, Record<string, unknown>>;
  return Object.entries(entries)
    .map(([entryId, row]) => ({
      entryId,
      boardName: String(row['boardName'] ?? ''),
      avatar: String(row['avatar'] ?? '🧒'),
      stars: row['weekKey'] === week ? Number(row['weekStars'] ?? 0) : 0,
    }))
    .sort((a, b) => b.stars - a.stars);
}

export async function loadMembers(groupId: string): Promise<{ uid: string; names: string }[]> {
  const snap = await getDocs(collection(db, 'groups', groupId, 'members'));
  return snap.docs
    .filter((d) => d.data()['role'] !== 'owner')
    .map((d) => {
      const shared = (d.data()['shared'] ?? {}) as Record<string, { boardName?: string }>;
      return { uid: d.id, names: Object.values(shared).map((c) => c.boardName ?? '').join(', ') };
    });
}

export async function loadRequests(groupId: string): Promise<{ uid: string; names: string }[]> {
  const snap = await getDocs(collection(db, 'groups', groupId, 'requests'));
  return snap.docs.map((d) => {
    const children = (d.data()['children'] ?? {}) as Record<string, { boardName?: string }>;
    return { uid: d.id, names: Object.values(children).map((c) => c.boardName ?? '').join(', ') };
  });
}

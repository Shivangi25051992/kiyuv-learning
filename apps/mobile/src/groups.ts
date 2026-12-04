import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from './firebase';

// The same reads as the website (apps/client/src/lib/firebase/index.ts).

export interface MyGroup {
  groupId: string;
  name: string;
  role: 'owner' | 'member';
}

export interface BoardEntry {
  entryId: string;
  boardName: string;
  avatar: string;
  favColor: string;
  weekKey: string;
  weekStars: number;
}

export interface GroupBoard {
  groupId: string;
  name: string;
  ownerUid: string;
  memberCount: number;
  timezone: string;
  entries: BoardEntry[];
}

export interface GroupMemberInfo {
  uid: string;
  role: 'owner' | 'member';
  /** kidId -> what that child is called on the board. */
  shared: Record<string, { entryId: string; boardName: string }>;
}

export interface GroupJoinRequest {
  uid: string;
  children: Record<string, { boardName: string; avatar: string; favColor: string }>;
}

export interface GroupAdmin {
  members: GroupMemberInfo[];
  requests: GroupJoinRequest[];
}

const asRecord = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const asString = (v: unknown): string => (typeof v === 'string' ? v : '');
const asNumber = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export async function groupCall<T = { ok: true }>(name: string, data: Record<string, unknown>): Promise<T> {
  return (await httpsCallable<Record<string, unknown>, T>(functions, name)(data)).data;
}

export async function loadGroups(uid: string): Promise<MyGroup[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'groups'));
  return snap.docs
    .map((d) => ({
      groupId: d.id,
      name: asString(d.data()['name']),
      role: d.data()['role'] === 'owner' ? ('owner' as const) : ('member' as const),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Member count, and for the owner how many families are waiting. */
export async function loadStatus(groupId: string, isOwner: boolean): Promise<{ memberCount: number; waiting: number }> {
  const group = await getDoc(doc(db, 'groups', groupId));
  const waiting = isOwner ? (await getDocs(collection(db, 'groups', groupId, 'requests'))).size : 0;
  return { memberCount: asNumber(group.data()?.['memberCount']), waiting };
}

export async function loadBoard(groupId: string): Promise<GroupBoard | null> {
  const [group, board] = await Promise.all([
    getDoc(doc(db, 'groups', groupId)),
    getDoc(doc(db, 'groups', groupId, 'board', 'current')),
  ]);
  if (!group.exists()) return null;
  const g = group.data();
  const entries = Object.entries(asRecord(board.data()?.['entries'])).map(([entryId, value]) => {
    const e = asRecord(value);
    return {
      entryId,
      boardName: asString(e['boardName']),
      avatar: asString(e['avatar']),
      favColor: asString(e['favColor']),
      weekKey: asString(e['weekKey']),
      weekStars: asNumber(e['weekStars']),
    };
  });
  return {
    groupId,
    name: asString(g['name']),
    ownerUid: asString(g['ownerUid']),
    memberCount: asNumber(g['memberCount']),
    timezone: asString(g['timezone']) || 'Asia/Kolkata',
    entries,
  };
}

function parseMember(uid: string, data: Record<string, unknown>): GroupMemberInfo {
  const shared: GroupMemberInfo['shared'] = {};
  for (const [kidId, value] of Object.entries(asRecord(data['shared']))) {
    const e = asRecord(value);
    shared[kidId] = { entryId: asString(e['entryId']), boardName: asString(e['boardName']) };
  }
  return { uid, role: data['role'] === 'owner' ? 'owner' : 'member', shared };
}

export async function loadMembership(groupId: string, uid: string): Promise<GroupMemberInfo | null> {
  const snap = await getDoc(doc(db, 'groups', groupId, 'members', uid));
  return snap.exists() ? parseMember(uid, snap.data()) : null;
}

/** Owner only: every family in the group, and who is waiting to join. */
export async function loadAdmin(groupId: string): Promise<GroupAdmin> {
  const [members, requests] = await Promise.all([
    getDocs(collection(db, 'groups', groupId, 'members')),
    getDocs(collection(db, 'groups', groupId, 'requests')),
  ]);
  return {
    members: members.docs.map((d) => parseMember(d.id, d.data())),
    requests: requests.docs.map((d) => {
      const children: GroupJoinRequest['children'] = {};
      for (const [kidId, value] of Object.entries(asRecord(d.data()['children']))) {
        const c = asRecord(value);
        children[kidId] = {
          boardName: asString(c['boardName']),
          avatar: asString(c['avatar']),
          favColor: asString(c['favColor']),
        };
      }
      return { uid: d.id, children };
    }),
  };
}

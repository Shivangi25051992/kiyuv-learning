import {
  extractInviteCode,
  isBoardNameAllowed,
  isGroupNameAllowed,
  isInviteCodeShape,
  presetBoardNames,
  type KidProfile,
} from '@kiyuv/shared';
import { useCallback, useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import {
  groupCall,
  loadAdmin,
  loadBoard,
  loadGroups,
  loadMembership,
  loadStatus,
  type GroupAdmin,
  type GroupBoard,
  type GroupMemberInfo,
  type MyGroup,
} from '../groups';
import { IconRefresh } from '../icons';
import { Mascot } from '../Mascot';
import { BackButton, Btn, CheckRow, colors, confirm, ErrorBox, Field, IconBtn, Page, TapCard, text } from '../ui';
import { BoardList, useGroupAction } from './GroupBoard';

interface Props {
  uid: string;
  profiles: readonly KidProfile[];
  requirePin: (action: () => void) => void;
}

type View_ = { kind: 'home' } | { kind: 'create' } | { kind: 'join' } | { kind: 'group'; groupId: string };
type Status = { memberCount: number; waiting: number };

/** kidId -> board name. A child who is not in the map is not shared. */
type ShareChoice = Record<string, string>;

const SHARING_NOTE =
  'The group will see only this child’s board name, picture, colour and stars for the week. ' +
  'No real name, nickname, age or place is shared. You can stop sharing at any time, and everyone in the group can see the board name.';

const PRESETS = presetBoardNames();
const randomPreset = (): string => PRESETS[Math.floor(Math.random() * PRESETS.length)]!;
const choiceIsValid = (choice: ShareChoice): boolean => Object.values(choice).every((n) => isBoardNameAllowed(n));

/** Pick which children appear on a group's board, and the name each one uses there. */
function SharePicker({ profiles, value, onChange }: { profiles: readonly KidProfile[]; value: ShareChoice; onChange: (next: ShareChoice) => void }) {
  return (
    <>
      {profiles.map((p) => {
        const shared = p.kidId in value;
        const name = value[p.kidId] ?? '';
        return (
          <View key={p.kidId} style={styles.box}>
            <CheckRow
              label={`${p.avatar} Share ${p.nickname}`}
              checked={shared}
              onChange={(on) => {
                const next = { ...value };
                if (on) next[p.kidId] = randomPreset();
                else delete next[p.kidId];
                onChange(next);
              }}
            />
            {shared && (
              <>
                <Field label="Name on the board" value={name} maxLength={20} autoCorrect={false} onChangeText={(v) => onChange({ ...value, [p.kidId]: v })} />
                <Btn label="Surprise me" kind="secondary" small onPress={() => onChange({ ...value, [p.kidId]: randomPreset() })} />
                {name.trim() && !isBoardNameAllowed(name) ? (
                  <Text style={text.error}>Use 2 to 20 English letters or numbers. Please keep it kind, and not a real name.</Text>
                ) : null}
              </>
            )}
          </View>
        );
      })}
    </>
  );
}

export function GroupsScreen({ uid, profiles, requirePin }: Props) {
  const [view, setView] = useState<View_>({ kind: 'home' });
  const [groups, setGroups] = useState<MyGroup[] | null>(null);
  const [status, setStatus] = useState<Record<string, Status>>({});
  const [loadError, setLoadError] = useState('');

  const reload = useCallback(async () => {
    try {
      const mine = await loadGroups(uid);
      setGroups(mine);
      setLoadError('');
      // Member counts and waiting requests are a nicety: a failure here is not an error.
      const results = await Promise.allSettled(mine.map((g) => loadStatus(g.groupId, g.role === 'owner')));
      const next: Record<string, Status> = {};
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') next[mine[i]!.groupId] = r.value;
      });
      setStatus(next);
    } catch {
      setLoadError('Could not load your groups. Check your connection and try again.');
    }
  }, [uid]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const home = () => {
    setView({ kind: 'home' });
    void reload();
  };

  if (view.kind === 'group') return <Detail uid={uid} groupId={view.groupId} profiles={profiles} requirePin={requirePin} onBack={home} />;
  if (view.kind === 'join') return <Join profiles={profiles} requirePin={requirePin} onDone={home} />;
  if (view.kind === 'create') return <Create requirePin={requirePin} onCreated={(groupId) => setView({ kind: 'group', groupId })} onCancel={home} />;

  return (
    <Page>
      <Text style={text.title}>Groups</Text>
      <Text style={text.body}>Play along with friends and family. Each week the stars start again.</Text>
      <ErrorBox message={loadError} />
      {groups?.length === 0 && !loadError && (
        <View style={styles.centre}>
          <Mascot mood="cheer" size={110} />
          <Text style={text.body}>You are not in a group yet.</Text>
        </View>
      )}
      {groups?.map((g) => {
        const s = status[g.groupId];
        return (
          <TapCard key={g.groupId} label={g.name} onPress={() => setView({ kind: 'group', groupId: g.groupId })}>
            <Text style={text.sub}>{g.name}</Text>
            <Text style={text.hint}>
              {g.role === 'owner' ? 'You run this group' : 'Member'}
              {s ? ` · ${s.memberCount} ${s.memberCount === 1 ? 'family' : 'families'}` : ''}
            </Text>
            {s && s.waiting > 0 ? <Text style={text.strong}>{s.waiting} waiting to join</Text> : null}
          </TapCard>
        );
      })}
      <Btn label="Create a group" big onPress={() => setView({ kind: 'create' })} />
      <Btn label="Join with a code" kind="secondary" big onPress={() => setView({ kind: 'join' })} />
    </Page>
  );
}

function Create({ requirePin, onCreated, onCancel }: { requirePin: Props['requirePin']; onCreated: (groupId: string) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const { busy, error, run } = useGroupAction(requirePin);
  return (
    <Page>
      <Text style={text.title}>Create a group</Text>
      <Text style={text.body}>For example a class, a neighbourhood or the cousins. You invite other families with a link and approve each one.</Text>
      <Field label="Group name" hint="3 to 30 English letters or numbers. Keep it kind, and do not use a child's real name." value={name} maxLength={30} onChangeText={setName} />
      <ErrorBox message={error} />
      <Btn
        label={busy ? 'Creating…' : 'Create group'}
        big
        disabled={!isGroupNameAllowed(name) || busy}
        onPress={() => run(async () => onCreated((await groupCall<{ groupId: string }>('createGroup', { name })).groupId))}
      />
      <Btn label="Cancel" kind="secondary" big onPress={onCancel} />
    </Page>
  );
}

function Join({ profiles, requirePin, onDone }: { profiles: readonly KidProfile[]; requirePin: Props['requirePin']; onDone: () => void }) {
  const [typed, setTyped] = useState('');
  const [choice, setChoice] = useState<ShareChoice>({});
  const [agreed, setAgreed] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const { busy, error, run } = useGroupAction(requirePin);
  const code = extractInviteCode(typed);
  const ready = isInviteCodeShape(code) && Object.keys(choice).length > 0 && choiceIsValid(choice) && agreed;

  if (sent !== null) {
    return (
      <Page>
        <View style={styles.centre}>
          <Mascot mood="cheer" size={110} />
        </View>
        <Text style={text.title}>Request sent</Text>
        <Text style={text.body}>The owner of {sent} needs to approve your family. Come back here later to see the group.</Text>
        <Btn label="Done" big onPress={onDone} />
      </Page>
    );
  }
  return (
    <Page>
      <Text style={text.title}>Join a group</Text>
      <Field label="Invite code or link" value={typed} autoCapitalize="characters" autoCorrect={false} onChangeText={setTyped} />
      <Text style={text.heading}>Who will take part?</Text>
      <SharePicker profiles={profiles} value={choice} onChange={setChoice} />
      <Text style={text.hint}>{SHARING_NOTE}</Text>
      <CheckRow label="I am the parent, and I agree to share what is described above." checked={agreed} onChange={setAgreed} />
      <ErrorBox message={error} />
      <Btn
        label={busy ? 'Sending…' : 'Ask to join'}
        big
        disabled={!ready || busy}
        onPress={() =>
          run(async () => {
            const children = Object.entries(choice).map(([kidId, boardName]) => ({ kidId, boardName }));
            setSent((await groupCall<{ groupName: string }>('requestJoin', { code, children })).groupName);
          })
        }
      />
      <Btn label="Cancel" kind="secondary" big onPress={onDone} />
    </Page>
  );
}

interface Loaded {
  board: GroupBoard;
  membership: GroupMemberInfo | null;
  admin: GroupAdmin | null;
}

const choiceFrom = (membership: GroupMemberInfo | null): ShareChoice =>
  Object.fromEntries(Object.entries(membership?.shared ?? {}).map(([kidId, e]) => [kidId, e.boardName]));

function Detail({ uid, groupId, profiles, requirePin, onBack }: Props & { groupId: string; onBack: () => void }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState('');
  const [choice, setChoice] = useState<ShareChoice>({});
  const [notice, setNotice] = useState('');
  const { busy, error, run } = useGroupAction(requirePin);

  const load = useCallback(async () => {
    try {
      const board = await loadBoard(groupId);
      if (!board) return setLoadError('This group is no longer available.');
      const membership = await loadMembership(groupId, uid);
      const admin = board.ownerUid === uid ? await loadAdmin(groupId) : null;
      setData({ board, membership, admin });
      setChoice(choiceFrom(membership));
      setLoadError('');
    } catch {
      // A removed family can no longer read the group, so treat that the same way.
      setLoadError('Could not open this group. You may have been removed, or the group was closed.');
    }
  }, [groupId, uid]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loadError || !data) {
    return (
      <Page>
        <BackButton onPress={onBack} />
        {loadError ? <ErrorBox message={loadError} /> : <Text style={text.body}>Loading…</Text>}
      </Page>
    );
  }

  const { board, membership, admin } = data;
  const isOwner = board.ownerUid === uid;
  const mine = new Set(Object.values(membership?.shared ?? {}).map((s) => s.entryId));
  const changed = JSON.stringify(choice) !== JSON.stringify(choiceFrom(membership));
  const act = (name: string, extra: Record<string, unknown>, message: string) =>
    run(
      async () => {
        await groupCall(name, { groupId, ...extra });
        setNotice(message);
      },
      () => void load(),
    );

  return (
    <Page>
      <View style={styles.row}>
        <BackButton onPress={onBack} />
        <IconBtn label="Refresh the board" onPress={() => void load()}>
          <IconRefresh />
        </IconBtn>
      </View>
      <Text style={text.title}>{board.name}</Text>
      <Text style={text.body}>
        {board.memberCount} {board.memberCount === 1 ? 'family' : 'families'} · weekly stars, new week every Monday
      </Text>
      <Text style={text.heading}>This week</Text>
      <BoardList board={board} mine={mine} isOwner={isOwner} disabled={busy} onReport={(entryId) => act('reportEntry', { entryId }, 'Thank you. We will look at it.')} onHide={(entryId) => act('hideEntry', { entryId }, 'Hidden from the board.')} />
      <Text style={text.heading}>Your children in this group</Text>
      <SharePicker profiles={profiles} value={choice} onChange={setChoice} />
      <Text style={text.hint}>{SHARING_NOTE}</Text>
      <Btn
        label={busy ? 'Saving…' : 'Save'}
        disabled={!changed || !choiceIsValid(choice) || busy}
        onPress={() => act('setSharedChildren', { children: Object.entries(choice).map(([kidId, boardName]) => ({ kidId, boardName })) }, 'Saved.')}
      />
      {isOwner && admin && <Owner uid={uid} groupId={groupId} name={board.name} admin={admin} requirePin={requirePin} onChanged={() => void load()} onClosed={onBack} />}
      {!isOwner && (
        <Btn
          label="Leave group"
          kind="danger"
          disabled={busy}
          onPress={() => confirm('Leave this group? Your children will be taken off the board.', () => run(async () => void (await groupCall('leaveGroup', { groupId })), onBack))}
        />
      )}
      {notice ? <Text style={text.hint}>{notice}</Text> : null}
      <ErrorBox message={error} />
    </Page>
  );
}

interface OwnerProps {
  uid: string;
  groupId: string;
  name: string;
  admin: GroupAdmin;
  requirePin: Props['requirePin'];
  onChanged: () => void;
  onClosed: () => void;
}

/** Everything only the group owner can do. */
function Owner({ uid, groupId, name, admin, requirePin, onChanged, onClosed }: OwnerProps) {
  const [invite, setInvite] = useState<{ code: string; link: string } | null>(null);
  const [newName, setNewName] = useState(name);
  const { busy, error, run } = useGroupAction(requirePin);
  const call = (fn: string, extra: Record<string, unknown> = {}, then: () => void = onChanged) =>
    run(async () => void (await groupCall(fn, { groupId, ...extra })), then);
  const others = admin.members.filter((m) => m.uid !== uid);
  return (
    <View style={styles.box}>
      <Text style={text.heading}>You run this group</Text>
      <Text style={text.sub}>Families waiting to join</Text>
      {admin.requests.length === 0 && <Text style={text.hint}>Nobody is waiting.</Text>}
      {admin.requests.map((r, i) => (
        <View key={r.uid} style={styles.box}>
          <Text style={text.strong}>New family {i + 1}</Text>
          <Text style={text.plain}>
            {Object.values(r.children)
              .map((c) => `${c.avatar} ${c.boardName}`)
              .join(', ')}
          </Text>
          <Btn label="Approve" small disabled={busy} onPress={() => call('approveMember', { uid: r.uid })} />
          <Btn label="Decline" kind="secondary" small disabled={busy} onPress={() => call('declineMember', { uid: r.uid })} />
        </View>
      ))}
      <Text style={text.sub}>Invite a family</Text>
      <Text style={text.hint}>The link works for 3 days and 10 families. You still approve each family before it joins.</Text>
      <Btn label="Make an invite link" small disabled={busy} onPress={() => run(async () => setInvite(await groupCall<{ code: string; link: string }>('createInvite', { groupId })))} />
      <Btn label="Turn off old links" kind="secondary" small disabled={busy} onPress={() => call('revokeInvites', {}, () => setInvite(null))} />
      {invite && (
        <View style={styles.box}>
          <Text style={text.sub} selectable>
            Code: {invite.code}
          </Text>
          <Text style={text.hint} selectable>
            {invite.link}
          </Text>
          <Btn label="Share" kind="secondary" small onPress={() => void Share.share({ title: name, message: `${name}\nCode: ${invite.code}\n${invite.link}` })} />
        </View>
      )}
      <Text style={text.sub}>Families in the group</Text>
      {others.length === 0 && <Text style={text.hint}>Only your family is here so far.</Text>}
      {others.map((m, i) => (
        <View key={m.uid} style={styles.box}>
          <Text style={text.strong}>Family {i + 1}</Text>
          <Text style={text.plain}>
            {Object.values(m.shared)
              .map((s) => s.boardName)
              .join(', ') || 'No children shared'}
          </Text>
          <Btn label="Make owner" kind="secondary" small disabled={busy} onPress={() => confirm('Make this family the owner? You will become a member.', () => call('transferOwnership', { uid: m.uid }))} />
          <Btn label="Remove" kind="danger" small disabled={busy} onPress={() => confirm('Remove this family? They cannot rejoin with the same link.', () => call('removeMember', { uid: m.uid }))} />
        </View>
      ))}
      <Field label="Group name" value={newName} maxLength={30} onChangeText={setNewName} />
      <Btn label="Rename" kind="secondary" small disabled={busy || newName === name || !isGroupNameAllowed(newName)} onPress={() => call('renameGroup', { name: newName })} />
      <Text style={text.sub}>Close the group</Text>
      <Text style={text.hint}>This removes the group and its board for everyone, straight away.</Text>
      <Btn label="Close group" kind="danger" disabled={busy} onPress={() => confirm(`Close "${name}" for everyone? This cannot be undone.`, () => call('closeGroup', {}, onClosed))} />
      <ErrorBox message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { alignItems: 'center', gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  box: { gap: 8, padding: 12, borderRadius: 18, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card },
});

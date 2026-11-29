import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, TextInput } from 'react-native';
import { currentUid } from '../account';
import type { CloudKid } from '../cloudKid';
import { groupCall, loadBoard, loadGroups, loadMembers, loadRequests, type BoardRow, type MyGroup } from '../groups';
import { BackButton, TapCard, colors, text } from '../ui';

function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <TapCard label={label} onPress={onPress} disabled={disabled}>
      <Text style={styles.action}>{label}</Text>
    </TapCard>
  );
}

export function GroupsScreen({ kids, onBack }: { kids: CloudKid[]; onBack: () => void }) {
  const [groups, setGroups] = useState<MyGroup[]>([]);
  const [open, setOpen] = useState<MyGroup | null>(null);
  const [board, setBoard] = useState<BoardRow[]>([]);
  const [requests, setRequests] = useState<{ uid: string; names: string }[]>([]);
  const [members, setMembers] = useState<{ uid: string; names: string }[]>([]);
  const [name, setName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [newName, setNewName] = useState('');
  const [code, setCode] = useState('');
  const [boardNames, setBoardNames] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const run = useCallback(async (task: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try {
      await task();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }, []);

  const reload = useCallback(async () => {
    const uid = currentUid();
    if (uid) setGroups(await loadGroups(uid));
  }, []);

  useEffect(() => {
    void run(reload);
  }, [run, reload]);

  const show = (group: MyGroup) =>
    run(async () => {
      setOpen(group);
      setBoard(await loadBoard(group.groupId));
      setRequests(group.role === 'owner' ? await loadRequests(group.groupId) : []);
      setMembers(group.role === 'owner' ? await loadMembers(group.groupId) : []);
    });

  const shared = kids
    .filter((k) => boardNames[k.kidId]?.trim())
    .map((k) => ({ kidId: k.kidId, boardName: boardNames[k.kidId]!.trim() }));

  const boardNameInputs = (
    <>
      <Text style={text.body}>
        Sharing is off unless you type a board name. Do not use a child's real name.
      </Text>
      {kids.map((kid) => (
        <TextInput
          key={kid.kidId}
          accessibilityLabel={`Board name for ${kid.nickname}`}
          style={styles.input}
          maxLength={20}
          placeholder={`Board name for ${kid.nickname}`}
          value={boardNames[kid.kidId] ?? ''}
          onChangeText={(value) => setBoardNames({ ...boardNames, [kid.kidId]: value })}
        />
      ))}
    </>
  );

  const back = open ? () => setOpen(null) : onBack;

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <BackButton onPress={back} />
      <Text style={text.title}>{open ? open.name : 'Family groups'}</Text>
      {message !== '' && <Text style={text.body} accessibilityLiveRegion="polite">{message}</Text>}

      {open ? (
        <>
          {board.length === 0 && <Text style={text.body}>No one is on the board yet.</Text>}
          {board.map((row, index) => (
            <Text key={row.entryId} style={styles.row}>
              {index + 1}. {row.avatar} {row.boardName} · ⭐ {row.stars}
            </Text>
          ))}
          {requests.map((request) => (
            <Button
              key={request.uid}
              label={`Approve ${request.names}`}
              disabled={busy}
              onPress={() => run(async () => { await groupCall('approveMember', { groupId: open.groupId, uid: request.uid }); await show(open); })}
            />
          ))}
          {requests.map((request) => (
            <Button
              key={`decline-${request.uid}`}
              label={`Decline ${request.names}`}
              disabled={busy}
              onPress={() => run(async () => { await groupCall('declineMember', { groupId: open.groupId, uid: request.uid }); await show(open); })}
            />
          ))}
          {members.map((member) => (
            <Button
              key={`remove-${member.uid}`}
              label={`Remove ${member.names || 'a family'}`}
              disabled={busy}
              onPress={() => run(async () => { await groupCall('removeMember', { groupId: open.groupId, uid: member.uid }); await show(open); })}
            />
          ))}
          {board.map((row) => (
            <Button
              key={`report-${row.entryId}`}
              label={`${open.role === 'owner' ? 'Hide' : 'Report'} ${row.boardName}`}
              disabled={busy}
              onPress={() => run(async () => {
                await groupCall(open.role === 'owner' ? 'hideEntry' : 'reportEntry', { groupId: open.groupId, entryId: row.entryId });
                await show(open);
              })}
            />
          ))}
          {open.role === 'owner' && (
            <Button label="Get an invite code" disabled={busy} onPress={() => run(async () => {
              const invite = await groupCall<{ code: string }>('createInvite', { groupId: open.groupId });
              const link = `https://kiyuv-learning.web.app/join#${invite.code}`;
              setMessage(`Invite code: ${invite.code}`);
              await Share.share({ message: `Join our Kiyuv Learning group.\nCode: ${invite.code}\n${link}` });
            })} />
          )}
          {open.role === 'owner' && (
            <>
              <TextInput accessibilityLabel="New group name" style={styles.input} maxLength={30} placeholder="New group name" value={newName} onChangeText={setNewName} />
              <Button label="Rename group" disabled={busy || !newName.trim()} onPress={() => run(async () => {
                await groupCall('renameGroup', { groupId: open.groupId, name: newName.trim() });
                setOpen({ ...open, name: newName.trim() });
                setNewName('');
                await reload();
              })} />
              {members.map((member) => (
                <Button
                  key={`owner-${member.uid}`}
                  label={`Make ${member.names || 'a family'} the owner`}
                  disabled={busy}
                  onPress={() => run(async () => {
                    await groupCall('transferOwnership', { groupId: open.groupId, uid: member.uid });
                    setOpen(null);
                    await reload();
                  })}
                />
              ))}
              <Button label="Cancel all invite codes" disabled={busy} onPress={() => run(async () => {
                await groupCall('revokeInvites', { groupId: open.groupId });
                setMessage('All invite codes are cancelled.');
              })} />
            </>
          )}
          {boardNameInputs}
          <Button label="Save who is shared" disabled={busy} onPress={() => run(async () => {
            await groupCall('setSharedChildren', { groupId: open.groupId, children: shared });
            await show(open);
          })} />
          <Button label={open.role === 'owner' ? 'Close this group' : 'Leave this group'} disabled={busy} onPress={() => run(async () => {
            await groupCall(open.role === 'owner' ? 'closeGroup' : 'leaveGroup', { groupId: open.groupId });
            setOpen(null);
            await reload();
          })} />
        </>
      ) : (
        <>
          {groups.map((group) => (
            <Button key={group.groupId} label={`👥 ${group.name}`} onPress={() => show(group)} />
          ))}
          <Text style={styles.heading}>Start a group</Text>
          <TextInput accessibilityLabel="Group name" style={styles.input} maxLength={30} placeholder="Group name" value={name} onChangeText={setName} />
          <Button label="Create group" disabled={busy || !name.trim()} onPress={() => run(async () => {
            await groupCall('createGroup', { name: name.trim() });
            setName('');
            await reload();
          })} />
          <Text style={styles.heading}>Join a group</Text>
          <TextInput accessibilityLabel="Invite code" style={styles.input} placeholder="Invite code or link" autoCapitalize="characters" value={code} onChangeText={setCode} />
          {boardNameInputs}
          <Button
            label={`${agreed ? '☑' : '☐'} I am the parent, and I agree to share each board name, picture and weekly stars with this group.`}
            onPress={() => setAgreed(!agreed)}
          />
          <Button label="Ask to join" disabled={busy || !agreed || !code.trim() || shared.length === 0} onPress={() => run(async () => {
            const joined = await groupCall<{ groupName: string }>('requestJoin', { code: code.trim(), children: shared });
            setCode('');
            setMessage(`Request sent to ${joined.groupName}. The owner needs to approve it.`);
          })} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    fontSize: 18,
    color: colors.text,
  },
  heading: { fontSize: 19, fontWeight: '800', color: colors.text },
  row: { fontSize: 18, fontWeight: '700', color: colors.text },
  action: { fontSize: 17, fontWeight: '800', color: colors.primary, textAlign: 'center' },
});

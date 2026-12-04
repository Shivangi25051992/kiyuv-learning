import { FAV_COLOR_THEMES, visibleWeekStars, weekKey, type FavColor } from '@kiyuv/shared';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { groupCall, loadBoard, loadMembership, type GroupBoard, type GroupMemberInfo } from '../groups';
import { IconRefresh } from '../icons';
import { Btn, confirm, ErrorBox, IconBtn, text } from '../ui';

/** Turns a Cloud Function error into a sentence a parent can act on. */
function friendly(error: unknown): string {
  const raw = error instanceof Error ? error.message : '';
  const message = raw.replace(/^(Firebase|FirebaseError):\s*/i, '').trim();
  return !message || /^internal$/i.test(message) ? 'Something went wrong. Please try again.' : message;
}

/** Runs a group change behind the parent PIN check, tracking "working" and errors. */
export function useGroupAction(requirePin: (action: () => void) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = useCallback(
    (task: () => Promise<void>, done?: () => void) => {
      requirePin(() => {
        setBusy(true);
        setError('');
        task()
          .then(() => done?.())
          .catch((err: unknown) => setError(friendly(err)))
          .finally(() => setBusy(false));
      });
    },
    [requirePin],
  );
  return { busy, error, run };
}

interface ListProps {
  board: GroupBoard;
  mine: ReadonlySet<string>;
  isOwner: boolean;
  disabled: boolean;
  onReport: (entryId: string) => void;
  onHide: (entryId: string) => void;
}

/** The weekly ranking for one group. Last week's stars never count. */
export function BoardList({ board, mine, isOwner, disabled, onReport, onHide }: ListProps) {
  const week = weekKey(Date.now(), board.timezone);
  const ranked = board.entries
    .map((e) => ({ ...e, stars: visibleWeekStars(e, week) }))
    .sort((a, b) => b.stars - a.stars || a.boardName.localeCompare(b.boardName));
  if (ranked.length === 0) {
    return <Text style={text.body}>No children are on the board yet. Share a child from the Groups tab to start.</Text>;
  }
  return (
    <>
      {ranked.map((e, i) => {
        const theme = FAV_COLOR_THEMES[e.favColor as FavColor] ?? FAV_COLOR_THEMES.blue;
        const own = mine.has(e.entryId);
        return (
          <View key={e.entryId} style={[styles.row, { borderColor: theme.accent, backgroundColor: theme.bgLight }]}>
            <View style={styles.line}>
              <Text style={text.sub}>{i === 0 && e.stars > 0 ? '👑' : `#${i + 1}`}</Text>
              <Text style={text.sub}>{e.avatar}</Text>
              <Text style={[text.sub, styles.flex, { color: theme.hex }]}>
                {e.boardName}
                {own ? ' (yours)' : ''}
              </Text>
              <Text style={text.strong}>⭐ {e.stars}</Text>
            </View>
            {!own && (
              <View style={styles.line}>
                <Btn label="Report" kind="link" small disabled={disabled} onPress={() => confirm('Report this name to the group owner?', () => onReport(e.entryId))} />
                {isOwner && <Btn label="Hide" kind="link" small disabled={disabled} onPress={() => onHide(e.entryId)} />}
              </View>
            )}
          </View>
        );
      })}
      <Text style={text.hint}>Stars come from each child&apos;s app and are not checked, so this board is just for fun.</Text>
    </>
  );
}

/** One group's weekly board, as shown under Trophies. */
export function GroupBoardPanel({ uid, groupId, requirePin }: { uid: string; groupId: string; requirePin: (action: () => void) => void }) {
  const [board, setBoard] = useState<GroupBoard | null>(null);
  const [membership, setMembership] = useState<GroupMemberInfo | null>(null);
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const { busy, error, run } = useGroupAction(requirePin);
  const load = useCallback(async () => {
    try {
      const loaded = await loadBoard(groupId);
      setBoard(loaded);
      if (!loaded) return setProblem('This group is no longer available.');
      setMembership(await loadMembership(groupId, uid));
      setProblem('');
    } catch {
      setProblem('Could not open this board. Check your connection, or you may no longer be in the group.');
    }
  }, [groupId, uid]);
  useEffect(() => {
    void load();
  }, [load]);

  if (problem) return <ErrorBox message={problem} />;
  if (!board) return <Text style={text.body}>Loading…</Text>;
  const mine = new Set(Object.values(membership?.shared ?? {}).map((s) => s.entryId));
  const act = (name: string, entryId: string, message: string) =>
    run(
      async () => {
        await groupCall(name, { groupId, entryId });
        setNotice(message);
      },
      () => void load(),
    );
  return (
    <View style={styles.stack}>
      <View style={styles.line}>
        <Text style={[text.heading, styles.flex]}>{board.name}</Text>
        <IconBtn label="Refresh the board" onPress={() => void load()}>
          <IconRefresh />
        </IconBtn>
      </View>
      <Text style={text.body}>
        {board.memberCount} {board.memberCount === 1 ? 'family' : 'families'} · weekly stars, a new week every Monday
      </Text>
      <BoardList board={board} mine={mine} isOwner={board.ownerUid === uid} disabled={busy} onReport={(id) => act('reportEntry', id, 'Thank you. We will look at it.')} onHide={(id) => act('hideEntry', id, 'Hidden from the board.')} />
      {notice ? <Text style={text.hint}>{notice}</Text> : null}
      <ErrorBox message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stack: { gap: 10 },
  row: { gap: 4, padding: 12, borderRadius: 18, borderWidth: 3 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});

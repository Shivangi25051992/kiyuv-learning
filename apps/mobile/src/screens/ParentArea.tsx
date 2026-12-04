import {
  computeAgeBand,
  FAV_COLOR_THEMES,
  MAX_KIDS_PER_FAMILY,
  TRIES_CHOICES,
  triesLabel,
  type KidId,
} from '@kiyuv/shared';
import { useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { feelingsEnabled, setFeelingsEnabled } from '../../../client/src/features/feelings/feelingsState';
import { deleteMyAccount, exportMyData, loadFirstNames, resetProgress, setMaxTries } from '../account';
import type { CloudKid } from '../cloudKid';
import { isCompanionOn, setCompanionOn } from '../companion';
import { isSoundOn } from '../sounds';
import { englishVoices, savedVoice, setVoice, speak } from '../speak';
import { Btn, CheckRow, colors, ErrorBox, Field, Select, Sheet, text } from '../ui';
import { AboutLink } from './About';

const DELETE_WORD = 'DELETE';

interface Props {
  uid: string;
  email: string;
  kids: readonly CloudKid[];
  onAdd: () => void;
  onEdit: (kid: CloudKid) => void;
  /** Reloads the family after a change. */
  onChanged: () => Promise<void>;
  onDeleted: () => void;
  onClose: () => void;
}

function friendly(error: unknown, what: string): string {
  const code = (error as { code?: string })?.code ?? '';
  if (/permission-denied|unauthenticated/.test(code)) {
    return 'Your PIN has timed out. Close this window, open the Parent area again with your PIN, then try again.';
  }
  return `Could not ${what}. Check your connection and try again.`;
}

export function ParentArea({ uid, email, kids, onAdd, onEdit, onChanged, onDeleted, onClose }: Props) {
  const [names, setNames] = useState<Record<string, string>>({});
  const [target, setTarget] = useState<'all' | KidId | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Names are stored encrypted. They are decrypted here, in memory only, because this
  // screen is only reachable with a freshly entered PIN.
  useEffect(() => {
    let current = true;
    loadFirstNames(kids)
      .then((loaded) => {
        if (current) setNames(loaded);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [kids]);

  const run = async (what: string, task: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (err) {
      setError(friendly(err, what));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title="👨‍👩‍👧‍👦 Parent area" onClose={onClose}>
      <Text style={text.hint}>Signed in as {email} · PIN verified</Text>
      <View style={styles.row}>
        <Text style={text.sub}>
          Child Profiles ({kids.length}/{MAX_KIDS_PER_FAMILY})
        </Text>
        {kids.length < MAX_KIDS_PER_FAMILY && <Btn label="＋ Add Profile" small onPress={onAdd} />}
      </View>
      {kids.map((kid) => (
        <View key={kid.kidId} style={styles.box}>
          <Text style={[text.sub, { color: FAV_COLOR_THEMES[kid.favColor].hex }]}>
            {kid.avatar} {kid.nickname}
            {names[kid.kidId] ? ` (${names[kid.kidId]})` : ''}
          </Text>
          <Text style={text.hint}>
            Age {kid.age} (Band {computeAgeBand(kid.age)}) · {kid.country}
            {kid.state ? `, ${kid.state}` : ''} · ⭐ {kid.progress.stars}
          </Text>
          <View style={styles.row}>
            <Btn label="✏️ Edit" kind="secondary" small onPress={() => onEdit(kid)} />
            <Btn label="Reset Stars" kind="outline" small onPress={() => setTarget(kid.kidId)} />
          </View>
          <Select
            label="Tries per question"
            value={kid.maxTries}
            options={TRIES_CHOICES.map((n) => ({ value: n as number, label: triesLabel(n) }))}
            onChange={(n) =>
              void run('save', async () => {
                await setMaxTries(uid, kid.kidId, n);
                await onChanged();
              })
            }
          />
        </View>
      ))}
      <ErrorBox message={error} />
      {target && (
        <View style={styles.box}>
          <Text style={text.error}>
            {target === 'all'
              ? "⚠️ Reset ALL children's stars, streaks, badges, and topic progress across all devices?"
              : `⚠️ Reset ${kids.find((k) => k.kidId === target)?.nickname ?? 'this child'}'s progress across all devices?`}
          </Text>
          <Btn label="Cancel" kind="secondary" onPress={() => setTarget(null)} />
          <Btn
            label={busy ? 'Resetting...' : 'Confirm Reset'}
            kind="danger"
            disabled={busy}
            onPress={() =>
              void run('reset', async () => {
                await resetProgress(uid, kids, target === 'all' ? undefined : target);
                setTarget(null);
                await onChanged();
              })
            }
          />
        </View>
      )}

      <VoiceSettings />
      <HelperSettings />
      <DataSection childCount={kids.length} onDeleted={onDeleted} />
      <AboutLink />
      <Btn label="🗑️ Reset All Profiles Progress" kind="outline" onPress={() => setTarget('all')} />
      <Btn label="Done" kind="secondary" onPress={onClose} />
    </Sheet>
  );
}

function VoiceSettings() {
  const [voices, setVoices] = useState<{ id: string; label: string }[]>([]);
  const [chosen, setChosen] = useState(savedVoice() ?? '');
  useEffect(() => {
    void englishVoices().then(setVoices);
  }, []);
  return (
    <View style={styles.box}>
      <Text style={text.sub}>Reading voice</Text>
      <Select
        label="Voice that reads questions aloud"
        value={chosen}
        options={[{ value: '', label: 'Automatic' }, ...voices.map((v) => ({ value: v.id, label: v.label }))]}
        onChange={(v) => {
          setChosen(v);
          setVoice(v || null);
        }}
      />
      <Btn label="Hear it" kind="secondary" small disabled={!isSoundOn()} onPress={() => speak("Hello! Let's learn together.")} />
      <Text style={text.hint}>
        {isSoundOn() ? 'The voices come from this device.' : 'Turn the sound on (speaker button at the top) to hear a voice.'}
      </Text>
    </View>
  );
}

function HelperSettings() {
  const [kiyu, setKiyu] = useState(isCompanionOn);
  const [feelings, setFeelings] = useState(feelingsEnabled);
  return (
    <View style={styles.box}>
      <Text style={text.sub}>Kiyu, the helper</Text>
      <CheckRow
        label="Show Kiyu cheering and running across the screen"
        checked={kiyu}
        onChange={(v) => {
          setKiyu(v);
          setCompanionOn(v);
        }}
      />
      <Text style={text.hint}>Kiyu appears for a few seconds, never covers a button, and never collects anything.</Text>
      <CheckRow
        label="Ask each day how the child is feeling"
        checked={feelings}
        onChange={(v) => {
          setFeelings(v);
          setFeelingsEnabled(v);
        }}
      />
      <Text style={text.hint}>
        The answer stays on this device. It is not sent anywhere, saved online or shown to anyone. Kiyu only uses it to
        choose kind words.
      </Text>
    </View>
  );
}

function DataSection({ childCount, onDeleted }: { childCount: number; onDeleted: () => void }) {
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');

  const download = async () => {
    setBusy('export');
    setError('');
    setMessage('');
    try {
      await Share.share({ title: 'kiyuv-my-data.json', message: await exportMyData() });
      setMessage('Your data file is ready.');
    } catch (err) {
      setError(friendly(err, 'prepare your data'));
    } finally {
      setBusy(null);
    }
  };
  const remove = async () => {
    setBusy('delete');
    setError('');
    try {
      await deleteMyAccount();
      onDeleted();
    } catch (err) {
      setError(friendly(err, 'delete the account'));
      setBusy(null);
    }
  };

  return (
    <View style={styles.box}>
      <Text style={text.sub}>Your data</Text>
      <Text style={text.hint}>Download everything we keep about your family, or delete your account and all of it.</Text>
      <Btn label={busy === 'export' ? 'Preparing...' : '⬇️ Download my data'} kind="secondary" disabled={busy !== null} onPress={() => void download()} />
      {message ? <Text style={text.hint}>{message}</Text> : null}
      {!confirming ? (
        <Btn label="Delete my account" kind="outline" disabled={busy !== null} onPress={() => setConfirming(true)} />
      ) : (
        <>
          <Text style={text.error}>
            This permanently deletes your account, {childCount === 1 ? 'the child profile' : `all ${childCount} child profiles`},
            their stars and progress, and any groups you are in. It cannot be undone.
          </Text>
          <Field label={`Type ${DELETE_WORD} to confirm`} value={typed} autoCapitalize="characters" autoCorrect={false} onChangeText={setTyped} />
          <Btn
            label="Keep my account"
            kind="secondary"
            disabled={busy === 'delete'}
            onPress={() => {
              setConfirming(false);
              setTyped('');
            }}
          />
          <Btn
            label={busy === 'delete' ? 'Deleting...' : 'Delete everything'}
            kind="danger"
            disabled={typed.trim().toUpperCase() !== DELETE_WORD || busy !== null}
            onPress={() => void remove()}
          />
        </>
      )}
      <ErrorBox message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  box: { gap: 8, padding: 12, borderRadius: 18, borderWidth: 2, borderColor: colors.border },
});

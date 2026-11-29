import { PIN_LENGTH, TRIES_CHOICES } from '@kiyuv/shared';
import type { User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, Share, StyleSheet, Text, TextInput } from 'react-native';
import {
  addChild,
  appleSignInOffered,
  signInWithApple,
  createPin,
  deleteMyAccount,
  exportMyData,
  hasPin,
  loadChildren,
  loadFirstNames,
  removeChild,
  resetProgress,
  setMaxTries,
  signInParent,
  signOutParent,
  unlockWithPin,
  updateChild,
  watchParent,
  type ChildInput,
} from '../account';
import type { CloudKid } from '../cloudKid';
import { feelingsEnabled, setFeelingsEnabled } from '../../../client/src/features/feelings/feelingsState';
import { isCompanionOn, setCompanionOn } from '../companion';
import { englishVoices, savedVoice, setVoice, speak } from '../speak';
import { BackButton, Choice, TapCard, colors, text } from '../ui';
import { ChildForm } from './ChildForm';

interface Props {
  onPickChild: (child: CloudKid) => void;
  onGroups: (children: CloudKid[]) => void;
  onBack: () => void;
}

type Editing = { kind: 'new' } | { kind: 'edit'; child: CloudKid } | null;

const SITE = 'https://kiyuv-learning.web.app';

function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <TapCard label={label} onPress={onPress} disabled={disabled}>
      <Text style={styles.action}>{label}</Text>
    </TapCard>
  );
}

function PinInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <TextInput
      accessibilityLabel="Parent PIN"
      style={styles.pin}
      value={value}
      onChangeText={(next) => onChange(next.replace(/\D/g, ''))}
      keyboardType="number-pad"
      secureTextEntry
      maxLength={PIN_LENGTH}
      placeholder="Parent PIN (6 numbers)"
    />
  );
}

export function ParentScreen({ onPickChild, onGroups, onBack }: Props) {
  const [user, setUser] = useState<User | null>(null);
  const [needsPin, setNeedsPin] = useState(false);
  const [pin, setPin] = useState('');
  const [children, setChildren] = useState<CloudKid[] | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [firstNames, setFirstNames] = useState<Record<string, string>>({});
  const [managing, setManaging] = useState(false);
  const [deleteWord, setDeleteWord] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(
    () =>
      watchParent((next) => {
        setUser(next);
        setPin('');
        if (!next) setChildren(null);
        if (next) hasPin(next.uid).then((has) => setNeedsPin(!has)).catch(() => {});
      }),
    [],
  );

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try {
      await task();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const reload = async (uid: string) => {
    const list = await loadChildren(uid);
    setChildren(list);
    // Names need a PIN from the last five minutes. Without one they are simply not shown.
    setFirstNames(await loadFirstNames(list).catch(() => ({})));
  };

  /** Changes need a PIN entered in the last five minutes, which the server checks. */
  const unlock = () =>
    run(async () => {
      if (!user) return;
      if (needsPin) {
        await createPin(pin);
        setNeedsPin(false);
      } else {
        const result = await unlockWithPin(pin);
        if (!result.ok) {
          setPin('');
          setMessage('That PIN did not work. Please check it and try again.');
          return;
        }
      }
      setPin('');
      await reload(user.uid);
    });

  const save = (input: ChildInput) =>
    run(async () => {
      if (!user || !children || !editing) return;
      if (editing.kind === 'new') await addChild(user.uid, children, input);
      else await updateChild(user.uid, editing.child.kidId, input);
      setEditing(null);
      await reload(user.uid);
    });

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <BackButton onPress={onBack} />
      <Text style={text.title}>For parents</Text>
      {message !== '' && (
        <Text style={styles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
      {busy && <Text style={text.body}>Please wait…</Text>}

      {!user && <Button label="Sign in with Google" disabled={busy} onPress={() => run(signInParent)} />}
      {!user && appleSignInOffered && (
        <Button label="Sign in with Apple" disabled={busy} onPress={() => run(signInWithApple)} />
      )}
      {user && <Text style={text.body}>Signed in as {user.email}</Text>}

      {user && !children && (
        <>
          {needsPin && <Text style={text.body}>Choose a new parent PIN. Keep it from children.</Text>}
          <PinInput value={pin} onChange={setPin} />
          <Button label={needsPin ? 'Save PIN' : 'Unlock'} disabled={busy || pin.length !== PIN_LENGTH} onPress={unlock} />
        </>
      )}

      {editing && (
        <ChildForm
          initial={
            editing.kind === 'edit'
              ? { ...editing.child, firstName: firstNames[editing.child.kidId] ?? '' }
              : undefined
          }
          busy={busy}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}

      {children && !editing && (
        <>
          <Text style={styles.heading}>Who is playing?</Text>
          {children.map((child) => (
            <TapCard key={child.kidId} label={`Play as ${child.nickname}`} onPress={() => onPickChild(child)}>
              <Text style={styles.child}>
                {child.avatar} {child.nickname} · age {child.age} · ⭐ {child.progress.stars}
              </Text>
            </TapCard>
          ))}
          <Text style={styles.heading}>Family leaderboard</Text>
          {[...children]
            .sort((a, b) => b.progress.stars - a.progress.stars)
            .map((child, index) => {
              const { stars, bestStreak, totalCorrect, totalWrong, topics } = child.progress;
              const asked = totalCorrect + totalWrong;
              const mastered = Object.values(topics).filter((t) => t.m).length;
              return (
                <Text key={child.kidId} style={styles.child}>
                  {index + 1}. {child.avatar} {child.nickname} · ⭐ {stars} · 🔥 {bestStreak} · 🎯{' '}
                  {asked ? Math.round((totalCorrect / asked) * 100) : 0}% · 🏆 {mastered}
                </Text>
              );
            })}
          <Button label={managing ? 'Close settings' : '⚙️ Parent settings'} onPress={() => setManaging(!managing)} />
        </>
      )}

      {user && children && managing && !editing && (
        <>
          <Text style={text.body}>If a change is refused, close this screen and enter your PIN again.</Text>
          {children.map((child) => (
            <ChildSettings
              key={child.kidId}
              child={child}
              firstName={firstNames[child.kidId]}
              busy={busy}
              onEdit={() => setEditing({ kind: 'edit', child })}
              onTries={(tries) => run(async () => { await setMaxTries(user.uid, child.kidId, tries); await reload(user.uid); })}
              onReset={() => run(async () => { await resetProgress(user.uid, children, child.kidId); await reload(user.uid); })}
              onRemove={() => run(async () => { await removeChild(user.uid, child.kidId); await reload(user.uid); })}
            />
          ))}
          <HelperSettings />
          <Button label="➕ Add a child" disabled={children.length >= 6} onPress={() => setEditing({ kind: 'new' })} />
          <Button label="👥 Family groups" onPress={() => onGroups(children)} />
          <Button label="⬇️ Download my data" disabled={busy} onPress={() => run(async () => { await Share.share({ message: await exportMyData() }); })} />
          <Button label="Privacy policy" onPress={() => void Linking.openURL(`${SITE}/privacy.html`)} />
          <Button label="Terms of use" onPress={() => void Linking.openURL(`${SITE}/terms.html`)} />
          <Text style={styles.heading}>Delete my account</Text>
          <Text style={text.body}>This permanently removes your account, every child and all progress. Type DELETE to confirm.</Text>
          <TextInput accessibilityLabel="Type DELETE" style={styles.pin} value={deleteWord} onChangeText={setDeleteWord} autoCapitalize="characters" placeholder="DELETE" />
          <Button label="Delete my account" disabled={busy || deleteWord !== 'DELETE'} onPress={() => run(async () => { await deleteMyAccount(); setDeleteWord(''); setManaging(false); })} />
        </>
      )}

      {user && !editing && <Button label="Sign out" disabled={busy} onPress={() => run(signOutParent)} />}
    </ScrollView>
  );
}

function HelperSettings() {
  const [kiyu, setKiyu] = useState(isCompanionOn);
  const [feelings, setFeelings] = useState(feelingsEnabled);
  const [voice, setChosenVoice] = useState(savedVoice() ?? '');
  const [voices, setVoices] = useState<{ id: string; label: string }[]>([]);

  useEffect(() => {
    void englishVoices().then(setVoices);
  }, []);

  const yesNo = [
    { value: 'on', label: 'On' },
    { value: 'off', label: 'Off' },
  ];
  return (
    <>
      <Choice
        label="Kiyu cheers on screen"
        value={kiyu ? 'on' : 'off'}
        options={yesNo}
        onChange={(v) => {
          setCompanionOn(v === 'on');
          setKiyu(v === 'on');
        }}
      />
      <Choice
        label="Ask each day how the child is feeling (answer stays on this phone)"
        value={feelings ? 'on' : 'off'}
        options={yesNo}
        onChange={(v) => {
          setFeelingsEnabled(v === 'on');
          setFeelings(v === 'on');
        }}
      />
      <Choice
        label="Reading voice"
        value={voice}
        options={[{ value: '', label: 'Automatic' }, ...voices.slice(0, 12).map((v) => ({ value: v.id, label: v.label }))]}
        onChange={(v) => {
          setVoice(v || null);
          setChosenVoice(v);
          speak('Hello! Shall we learn together?');
        }}
      />
    </>
  );
}

interface ChildSettingsProps {
  child: CloudKid;
  firstName?: string;
  busy: boolean;
  onEdit: () => void;
  onTries: (tries: number) => void;
  onRemove: () => void;
  onReset: () => void;
}

function ChildSettings({ child, firstName, busy, onEdit, onTries, onRemove, onReset }: ChildSettingsProps) {
  const [confirming, setConfirming] = useState(false);
  const [resetting, setResetting] = useState(false);
  return (
    <>
      <Text style={styles.heading}>
        {child.avatar} {child.nickname}
        {firstName ? ` (${firstName})` : ''}
      </Text>
      <Choice
        label="Tries per question"
        value={child.maxTries}
        onChange={onTries}
        options={TRIES_CHOICES.map((n) => ({ value: n as number, label: n === 0 ? 'No limit' : String(n) }))}
      />
      <Button label={`Edit ${child.nickname}`} disabled={busy} onPress={onEdit} />
      <Button
        label={resetting ? 'Tap again to erase all stars' : `Reset ${child.nickname}'s progress`}
        disabled={busy}
        onPress={() => (resetting ? onReset() : setResetting(true))}
      />
      <Button
        label={confirming ? `Tap again to remove ${child.nickname}` : `Remove ${child.nickname}`}
        disabled={busy}
        onPress={() => (confirming ? onRemove() : setConfirming(true))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  pin: {
    minHeight: 56,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    fontSize: 20,
    textAlign: 'center',
    color: colors.text,
  },
  heading: { fontSize: 19, fontWeight: '800', color: colors.text },
  action: { fontSize: 17, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  child: { fontSize: 18, fontWeight: '700', color: colors.text },
  message: { fontSize: 16, textAlign: 'center', color: colors.text },
});

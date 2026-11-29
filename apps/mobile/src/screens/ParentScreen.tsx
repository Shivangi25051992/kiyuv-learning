import { PIN_LENGTH } from '@kiyuv/shared';
import type { User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import {
  hasPin,
  loadChildren,
  signInParent,
  signOutParent,
  unlockWithPin,
  watchParent,
} from '../account';
import type { CloudKid } from '../cloudKid';
import { BackButton, TapCard, colors, text } from '../ui';

interface Props {
  onPickChild: (child: CloudKid) => void;
  onBack: () => void;
}

export function ParentScreen({ onPickChild, onBack }: Props) {
  const [user, setUser] = useState<User | null>(null);
  const [pin, setPin] = useState('');
  const [children, setChildren] = useState<CloudKid[] | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(
    () =>
      watchParent((next) => {
        setUser(next);
        setChildren(null);
        setPin('');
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

  const unlock = () =>
    run(async () => {
      if (!user) return;
      if (!(await hasPin(user.uid))) {
        setMessage('Set your parent PIN on the website first, then come back.');
        return;
      }
      const result = await unlockWithPin(pin);
      setPin('');
      if (!result.ok) {
        setMessage('That PIN did not work. Please check it and try again.');
        return;
      }
      setChildren(await loadChildren(user.uid));
    });

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <BackButton onPress={onBack} />
      <Text style={text.title}>For parents</Text>

      {!user && (
        <TapCard label="Sign in with Google" disabled={busy} onPress={() => run(signInParent)}>
          <Text style={styles.action}>Sign in with Google</Text>
        </TapCard>
      )}

      {user && <Text style={text.body}>Signed in as {user.email}</Text>}

      {user && !children && (
        <>
          <TextInput
            accessibilityLabel="Parent PIN"
            style={styles.pin}
            value={pin}
            onChangeText={(value) => setPin(value.replace(/\D/g, ''))}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={PIN_LENGTH}
            placeholder="Parent PIN"
          />
          <TapCard label="Unlock" disabled={busy || pin.length !== PIN_LENGTH} onPress={unlock}>
            <Text style={styles.action}>Unlock</Text>
          </TapCard>
        </>
      )}

      {children?.length === 0 && (
        <Text style={text.body}>No child profiles yet. Add one on the website.</Text>
      )}
      {children?.map((child) => (
        <TapCard key={child.kidId} label={child.nickname} onPress={() => onPickChild(child)}>
          <Text style={styles.child}>
            {child.avatar} {child.nickname} · age {child.age} · ⭐ {child.progress.stars}
          </Text>
        </TapCard>
      ))}
      {children && (
        <Text style={text.body}>Preview: play in this app is not yet saved back to your account.</Text>
      )}

      {busy && <Text style={text.body}>Please wait…</Text>}
      {message !== '' && (
        <Text style={styles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}

      {user && (
        <TapCard label="Sign out" disabled={busy} onPress={() => run(signOutParent)}>
          <Text style={styles.action}>Sign out</Text>
        </TapCard>
      )}
    </ScrollView>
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
    fontSize: 22,
    textAlign: 'center',
    color: colors.text,
  },
  action: { fontSize: 19, fontWeight: '800', color: colors.primary },
  child: { fontSize: 18, fontWeight: '700', color: colors.text },
  message: { fontSize: 16, textAlign: 'center', color: colors.text },
});

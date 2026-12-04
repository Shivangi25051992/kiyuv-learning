import { validateStrongPin } from '@kiyuv/shared';
import type { User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { appleSignInOffered, currentUid, signInParent, signInWithApple } from '../account';
import { Mascot } from '../Mascot';
import { checkParentPin, clearParentPin, refreshPinConfigured, saveParentPin } from '../pin';
import { Btn, colors, ErrorBox, PinField, text } from '../ui';
import { AboutLink } from './About';

type Step = 'provider' | 'checking' | 'setpin' | 'verifypin';

/** The website's front door: the parent signs in, then enters the PIN. */
export function LoginScreen({ user, onUnlocked }: { user: User | null; onUnlocked: (user: User) => void }) {
  const [step, setStep] = useState<Step>(user ? 'checking' : 'provider');
  // After "Forgot PIN" the parent signs in again and then chooses a new PIN.
  const [resetting, setResetting] = useState(false);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const chooseStep = useCallback(async (uid: string, forceNew: boolean) => {
    if (forceNew) return setStep('setpin');
    setStep('checking');
    try {
      setStep((await refreshPinConfigured(uid)) ? 'verifypin' : 'setpin');
    } catch {
      setError('Cannot reach the server. Check your connection and try again.');
      setStep('provider');
    }
  }, []);

  const uid = user?.uid;
  useEffect(() => {
    if (!uid) setStep('provider');
    else void chooseStep(uid, false);
  }, [uid, chooseStep]);

  const signIn = async (provider: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await provider();
      const signedIn = currentUid();
      if (signedIn) await chooseStep(signedIn, resetting);
    } catch (err) {
      setError((err as Error)?.message || 'Sign-in failed. Check your connection.');
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!user) return;
    const entered = pin;
    setPin('');
    const problem =
      step === 'setpin'
        ? validateStrongPin(entered).valid
          ? ''
          : (validateStrongPin(entered).reason ?? 'Invalid 6-digit PIN')
        : /^[0-9]{6}$/.test(entered)
          ? ''
          : 'Enter your 6-digit Parent PIN';
    if (problem) return setError(problem);
    setBusy(true);
    try {
      if (step === 'setpin') {
        await saveParentPin(user.uid, entered);
        setResetting(false);
        onUnlocked(user);
      } else {
        const result = await checkParentPin(user.uid, entered);
        if (result.ok) onUnlocked(user);
        else setError(result.message || 'Wrong PIN. Try again.');
      }
    } catch (err) {
      setError((err as Error)?.message || 'Failed to save PIN');
    } finally {
      setBusy(false);
    }
  };

  const forgot = () => {
    if (user) clearParentPin(user.uid);
    setResetting(true);
    setPin('');
    setError('');
    setStep('provider');
  };

  const firstName = user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'Parent';

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Mascot mood={step === 'provider' ? 'cheer' : step === 'verifypin' ? 'happy' : 'think'} size={132} />
        <Text style={text.title}>Kiyuv Learning</Text>
        <Text style={text.body}>A happy place to learn and play</Text>

        {step === 'checking' && <Text style={text.body}>Checking your account…</Text>}

        {step === 'provider' && (
          <>
            {resetting && <Text style={text.body}>Sign in again to choose a new PIN.</Text>}
            <Btn label="Continue with Google" kind="secondary" big disabled={busy} style={styles.wide} onPress={() => void signIn(signInParent)} />
            {appleSignInOffered && (
              <Btn label="Continue with Apple" kind="secondary" big disabled={busy} style={styles.wide} onPress={() => void signIn(signInWithApple)} />
            )}
            <ErrorBox message={error} />
            <Text style={text.hint}>Grown-ups sign in once and add the children. Kids never need an account.</Text>
            <AboutLink />
          </>
        )}

        {(step === 'setpin' || step === 'verifypin') && user && (
          <>
            <Text style={text.body}>
              {step === 'setpin'
                ? `Hi ${firstName}! Choose a secret 6-digit PIN for grown-ups.`
                : `Welcome back, ${firstName}! Enter your PIN.`}
            </Text>
            <PinField
              label={step === 'setpin' ? 'New 6-digit parent PIN' : '6-digit parent PIN'}
              value={pin}
              onChange={(v) => {
                setError('');
                setPin(v);
              }}
              onSubmit={() => void submit()}
            />
            <Btn
              label={step === 'setpin' ? (busy ? 'Saving…' : 'Save PIN and start') : busy ? 'Checking…' : 'Unlock'}
              big
              disabled={busy}
              style={styles.wide}
              onPress={() => void submit()}
            />
            <ErrorBox message={error} />
            {step === 'setpin' ? (
              <Text style={text.hint}>Not 111111 or 123456. The PIN keeps kids out of the grown-up settings.</Text>
            ) : (
              <Btn label="Forgot your PIN? Sign in again" kind="link" onPress={forgot} />
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  card: { alignItems: 'center', gap: 14, padding: 22, borderRadius: 30, backgroundColor: colors.card, borderWidth: 3, borderColor: colors.border },
  wide: { alignSelf: 'stretch' },
});

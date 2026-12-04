import { useState } from 'react';
import { Text, View } from 'react-native';
import { Mascot } from '../Mascot';
import { checkParentPin, hasConfiguredPin, saveParentPin } from '../pin';
import { Btn, ErrorBox, PinField, Sheet, text } from '../ui';

interface Props {
  uid: string;
  onVerified: () => void;
  onCancel: () => void;
}

/** Asks for the PIN again before a grown-up action (it stays fresh for five minutes). */
export function PinPrompt({ uid, onVerified, onCancel }: Props) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const entered = pin;
    setPin('');
    setBusy(true);
    try {
      if (!hasConfiguredPin(uid)) {
        await saveParentPin(uid, entered);
        return onVerified();
      }
      const result = await checkParentPin(uid, entered);
      if (result.ok) onVerified();
      else setError(result.message || 'Incorrect PIN. Please try again.');
    } catch (err) {
      setError((err as Error)?.message || 'Invalid PIN');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet title="Parent Verification" onClose={onCancel}>
      <View style={{ alignItems: 'center' }}>
        <Mascot mood="think" size={88} />
      </View>
      <Text style={text.body}>
        {hasConfiguredPin(uid)
          ? 'Enter your 6-digit Parent PIN to continue'
          : 'Create a 6-digit parent PIN (not 111111 or 123456)'}
      </Text>
      <PinField
        label="6-digit parent PIN"
        value={pin}
        onChange={(v) => {
          setError('');
          setPin(v);
        }}
        onSubmit={() => void submit()}
      />
      <ErrorBox message={error} />
      <Btn label={busy ? 'Checking…' : 'Unlock'} disabled={busy || pin.length !== 6} onPress={() => void submit()} />
      <Btn label="Cancel" kind="secondary" onPress={onCancel} />
    </Sheet>
  );
}

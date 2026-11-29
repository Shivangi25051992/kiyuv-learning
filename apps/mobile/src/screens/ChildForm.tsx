import { COUNTRIES, FAV_COLORS, type FavColor } from '@kiyuv/shared';
import { useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import type { ChildInput } from '../account';
import { Choice, TapCard, colors, text } from '../ui';

const AGES = Array.from({ length: 12 }, (_, i) => i + 2);
const AVATARS = ['🧒', '👦', '👧', '🦁', '🐼', '🦊', '🐸', '🦄', '🐯', '🐰'];

interface Props {
  initial?: ChildInput;
  busy: boolean;
  onSave: (input: ChildInput) => void;
  onCancel: () => void;
}

export function ChildForm({ initial, busy, onSave, onCancel }: Props) {
  const [nickname, setNickname] = useState(initial?.nickname ?? '');
  const [age, setAge] = useState(initial?.age ?? 5);
  const [avatar, setAvatar] = useState(initial?.avatar ?? '🧒');
  const [favColor, setFavColor] = useState<FavColor>(initial?.favColor ?? 'blue');
  const [country, setCountry] = useState(initial?.country ?? 'IN');
  const [state, setState] = useState(initial?.state ?? '');
  const [firstName, setFirstName] = useState(initial?.firstName ?? '');
  const states = COUNTRIES.find((c) => c.code === country)?.states ?? [];

  return (
    <>
      <Text style={text.body}>Use a nickname, not the child's full name.</Text>
      <TextInput
        accessibilityLabel="Nickname"
        style={styles.input}
        value={nickname}
        onChangeText={setNickname}
        maxLength={20}
        placeholder="Nickname"
      />
      <Choice label="Age" value={age} onChange={setAge} options={AGES.map((a) => ({ value: a, label: String(a) }))} />
      <Choice label="Picture" value={avatar} onChange={setAvatar} options={AVATARS.map((a) => ({ value: a, label: a }))} />
      <Choice label="Favourite colour" value={favColor} onChange={setFavColor} options={FAV_COLORS.map((c) => ({ value: c, label: c }))} />
      <Choice
        label="Country"
        value={country}
        onChange={(next) => {
          // A state or region belongs to its country.
          setState('');
          setCountry(next);
        }}
        options={COUNTRIES.map((c) => ({ value: c.code, label: c.name }))}
      />
      {states.length > 0 && (
        <Choice
          label="State or region (optional)"
          value={state}
          onChange={setState}
          options={[{ value: '', label: 'None' }, ...states.map((s) => ({ value: s, label: s }))]}
        />
      )}
      <TextInput
        accessibilityLabel="First name, optional"
        style={styles.input}
        value={firstName}
        onChangeText={setFirstName}
        maxLength={30}
        placeholder="First name (optional, stored encrypted)"
      />
      <TapCard
        label="Save"
        disabled={busy || !nickname.trim()}
        onPress={() => onSave({
            nickname,
            age,
            avatar,
            favColor,
            country,
            state,
            // Left alone unless the parent changed it.
            ...(firstName === (initial?.firstName ?? '') ? {} : { firstName }),
          })}
      >
        <Text style={styles.action}>Save</Text>
      </TapCard>
      <TapCard label="Cancel" onPress={onCancel}>
        <Text style={styles.action}>Cancel</Text>
      </TapCard>
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    fontSize: 20,
    color: colors.text,
  },
  action: { fontSize: 19, fontWeight: '800', color: colors.primary },
});

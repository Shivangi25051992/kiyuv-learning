import { PATHWAY_LABEL, pathwayOf } from '@kiyuv/content';
import {
  AVATAR_PRESETS,
  computeAgeBand,
  COUNTRIES,
  FAV_COLOR_THEMES,
  FAV_COLORS,
  KidOnboardingInputSchema,
  suggestTrack,
  type FavColor,
} from '@kiyuv/shared';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { loadFirstNames, type ChildInput } from '../account';
import type { CloudKid } from '../cloudKid';
import { IconCheck } from '../icons';
import { Mascot, type MascotMood } from '../Mascot';
import { Btn, colors, ErrorBox, Field, KidTheme, Page, Select, TapCard, text } from '../ui';

const AGES = Array.from({ length: 12 }, (_, i) => i + 2);
const STEPS: readonly { title: string; hint: string; mood: MascotMood }[] = [
  { title: "Who's learning?", hint: 'Pick a nickname and a picture.', mood: 'cheer' },
  { title: 'How old are they?', hint: 'We use this to pick the right questions.', mood: 'happy' },
  { title: 'Almost done!', hint: 'Just a few last details.', mood: 'cheer' },
];

interface Props {
  existing: CloudKid | null;
  isFirst: boolean;
  onSave: (input: ChildInput) => Promise<void>;
  onCancel?: () => void;
  onDelete?: () => Promise<void>;
}

/** The website's three-step form for adding or editing a learner. */
export function OnboardingForm({ existing, isFirst, onSave, onCancel, onDelete }: Props) {
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState(existing?.nickname ?? '');
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [age, setAge] = useState(existing?.age ?? 6);
  const [country, setCountry] = useState(existing?.country ?? 'IN');
  const [state, setState] = useState(existing?.state ?? '');
  const [favColor, setFavColor] = useState<FavColor>(existing?.favColor ?? 'blue');
  const [avatar, setAvatar] = useState(existing?.avatar ?? '🧒');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // The saved name is encrypted in the cloud. Fetch it so the parent can edit it.
  useEffect(() => {
    if (!existing) return;
    let current = true;
    loadFirstNames([existing])
      .then((names) => {
        const plain = names[existing.kidId];
        if (current && plain) setName((typed) => typed || plain);
      })
      .catch(() => {
        // Leave the field empty; an untouched field keeps the stored name.
      });
    return () => {
      current = false;
    };
  }, [existing]);

  const theme = FAV_COLOR_THEMES[favColor];
  const info = STEPS[step]!;
  const last = step === STEPS.length - 1;
  const states = COUNTRIES.find((c) => c.code === country)?.states ?? [];

  const submit = async () => {
    setError('');
    if (step === 0 && !nickname.trim()) return setError('Please type a nickname so we know who is learning.');
    if (!last) return setStep(step + 1);
    const parsed = KidOnboardingInputSchema.safeParse({
      name,
      nickname,
      age,
      country,
      state,
      favColor,
      avatar,
      ageBand: computeAgeBand(age),
      track: suggestTrack(age),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue?.message ?? 'Please check the details');
      if (issue?.path[0] === 'nickname') setStep(0);
      return;
    }
    setBusy(true);
    try {
      await onSave({ nickname, age, avatar, favColor, country, state, ...(nameTouched ? { firstName: name } : {}) });
    } catch (err) {
      setError((err as Error)?.message || 'Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KidTheme.Provider value={theme}>
      <Page>
        <View style={[styles.card, { borderColor: theme.accent }]}>
          {onCancel && <Btn label="Cancel" kind="link" style={styles.cancel} onPress={onCancel} />}
          <View style={styles.head}>
            <Text style={styles.big}>{avatar}</Text>
            <Mascot mood={info.mood} size={84} />
          </View>
          <View style={styles.steps} accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}>
            {STEPS.map((s, i) => (
              <View key={s.title} style={[styles.dot, i <= step && { backgroundColor: theme.hex, borderColor: theme.hex }]}>
                {i < step ? <IconCheck size={16} color="#ffffff" /> : <Text style={[text.strong, i === step && styles.white]}>{i + 1}</Text>}
              </View>
            ))}
          </View>
          <Text style={text.title}>{existing && step === 0 ? `Edit ${existing.nickname}` : info.title}</Text>
          <Text style={text.body}>
            {isFirst && step === 0 ? 'Let’s set up your first learner. It takes a minute.' : info.hint}
          </Text>

          {step === 0 && (
            <>
              <Field
                label="Nickname (needed)"
                hint="This is the name your child sees on screen."
                value={nickname}
                maxLength={20}
                autoCorrect={false}
                placeholder="For example: Ari"
                onChangeText={(v) => {
                  setError('');
                  setNickname(v);
                }}
              />
              <Text style={text.strong}>Pick a picture</Text>
              <View style={styles.grid}>
                {AVATAR_PRESETS.map((em) => (
                  <TapCard key={em} label={`Picture ${em}`} selected={avatar === em} onPress={() => setAvatar(em)} style={[styles.choice, avatar === em && { borderColor: theme.hex, backgroundColor: theme.bgLight }]}>
                    <Text style={styles.emoji}>{em}</Text>
                  </TapCard>
                ))}
              </View>
            </>
          )}

          {step === 1 && (
            <>
              <Text style={text.strong}>Age in years</Text>
              <View style={styles.grid}>
                {AGES.map((yr) => (
                  <TapCard key={yr} label={`${yr} years old`} selected={age === yr} onPress={() => setAge(yr)} style={[styles.choice, age === yr && { borderColor: theme.hex, backgroundColor: theme.bgLight }]}>
                    <Text style={text.sub}>{yr}</Text>
                  </TapCard>
                ))}
              </View>
              <Text style={text.strong}>
                Favourite colour: <Text style={{ color: theme.hex }}>{theme.label}</Text>
              </Text>
              <View style={styles.grid}>
                {FAV_COLORS.map((key) => (
                  <TapCard key={key} label={FAV_COLOR_THEMES[key].label} selected={favColor === key} onPress={() => setFavColor(key)} style={[styles.swatch, { backgroundColor: FAV_COLOR_THEMES[key].accent }]}>
                    {favColor === key ? <IconCheck size={22} color="#ffffff" /> : null}
                  </TapCard>
                ))}
              </View>
              <Text style={text.hint}>Learning stage: {PATHWAY_LABEL[pathwayOf({ age })]}. It changes with the age.</Text>
            </>
          )}

          {step === 2 && (
            <>
              <Select
                label="Country"
                value={country}
                options={COUNTRIES.map((c) => ({ value: c.code as string, label: c.name }))}
                onChange={(next) => {
                  setCountry(next);
                  setState('');
                }}
              />
              <Select
                label="State or region (optional)"
                value={state}
                options={[{ value: '', label: 'Prefer not to say' }, ...states.map((s) => ({ value: s as string, label: s as string }))]}
                onChange={setState}
              />
              <Field
                label="First name (optional)"
                hint="Only grown-ups see this. We never ask for a birthday, address, email or phone."
                value={name}
                maxLength={30}
                autoCorrect={false}
                placeholder="First name only"
                onChangeText={(v) => {
                  setName(v);
                  setNameTouched(true);
                }}
              />
            </>
          )}

          <ErrorBox message={error} />
          <View style={styles.actions}>
            {step > 0 ? <Btn label="Back" kind="secondary" onPress={() => { setError(''); setStep(step - 1); }} /> : <View />}
            <Btn
              label={last ? (busy ? 'Saving…' : existing ? 'Save changes' : 'Start learning!') : 'Next'}
              disabled={busy}
              onPress={() => void submit()}
            />
          </View>

          {existing && onDelete && last && !confirmDelete && (
            <Btn label={`Delete ${existing.nickname}'s profile`} kind="outline" onPress={() => setConfirmDelete(true)} />
          )}
          {existing && onDelete && last && confirmDelete && (
            <>
              <Text style={text.error}>
                This removes {existing.nickname}&apos;s {existing.progress.stars} stars, badges and progress for good.
              </Text>
              <Btn label="Keep profile" kind="secondary" onPress={() => setConfirmDelete(false)} />
              <Btn label="Yes, delete" kind="danger" disabled={busy} onPress={() => { setBusy(true); onDelete().catch(() => setError('Could not delete. Please try again.')).finally(() => setBusy(false)); }} />
            </>
          )}
        </View>
      </Page>
    </KidTheme.Provider>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: 16, borderRadius: 30, borderWidth: 3, backgroundColor: colors.card },
  cancel: { alignSelf: 'flex-end' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  big: { fontSize: 56 },
  steps: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  dot: { width: 34, height: 34, borderRadius: 17, borderWidth: 3, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  white: { color: '#ffffff' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  choice: { width: 62, minHeight: 62, padding: 4 },
  emoji: { fontSize: 30 },
  swatch: { width: 58, height: 58, minHeight: 58, borderRadius: 29, padding: 0 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
});

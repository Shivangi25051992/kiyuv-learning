import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BINS,
  FOODS,
  PLANT_STAGES,
  PLATE_ROUNDS,
  RUBBISH,
  SCRUB_SECONDS,
  SCRUB_STEP,
  WASH_STEPS,
} from '../../../client/src/features/habits/habits';
import {
  DIGEST_STEPS,
  WATER_STEPS,
  type SeqStep,
} from '../../../client/src/features/habits/sequences';
import { cheer } from '../companion';
import { speak } from '../speak';
import { BackButton, TapCard, colors, text } from '../ui';
import { Breathe, CrossRoad, Heart } from './bodyHabits';

const mixed = <T,>(items: readonly T[]): T[] =>
  items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map((x) => x.item);

function Action({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <TapCard label={label} onPress={onPress} disabled={disabled}>
      <Text style={styles.action}>{label}</Text>
    </TapCard>
  );
}

function WashHands() {
  const [step, setStep] = useState(0);
  const [left, setLeft] = useState(SCRUB_SECONDS);
  const current = WASH_STEPS[step];
  const scrubbing = step === SCRUB_STEP && left > 0;

  useEffect(() => {
    if (step === WASH_STEPS.length) cheer('habit-done');
  }, [step]);

  useEffect(() => {
    if (!scrubbing) return;
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [scrubbing, left]);

  if (!current) {
    return (
      <>
        <Text style={text.title}>Clean hands! 🌟</Text>
        <Action label="Again" onPress={() => { setStep(0); setLeft(SCRUB_SECONDS); }} />
      </>
    );
  }
  return (
    <>
      <Text style={styles.big}>{current.emoji}</Text>
      <Text style={text.title}>{current.label}</Text>
      <Text style={text.body}>{current.say}</Text>
      {scrubbing && <Text style={styles.big}>{left}</Text>}
      <Action label="🔊 Listen" onPress={() => speak(current.say)} />
      <Action label="Done →" disabled={scrubbing} onPress={() => setStep(step + 1)} />
    </>
  );
}

interface Sorting {
  emoji: string;
  name: string;
  answer: string;
  fact: string;
}

function Sorter({ items, choices }: { items: () => Sorting[]; choices: { key: string; name: string }[] }) {
  const [list, setList] = useState(items);
  const [index, setIndex] = useState(0);
  const [note, setNote] = useState('');
  const current = list[index];

  if (!current) {
    return (
      <>
        <Text style={text.title}>All sorted! 🌟</Text>
        <Text style={text.body}>{note}</Text>
        <Action label="Again" onPress={() => { setList(items()); setIndex(0); setNote(''); }} />
      </>
    );
  }
  return (
    <>
      <Text style={styles.big}>{current.emoji}</Text>
      <Text style={text.title}>{current.name}</Text>
      <Text style={text.body} accessibilityLiveRegion="polite">{note}</Text>
      {choices.map((choice) => (
        <Action
          key={choice.key}
          label={choice.name}
          onPress={() => {
            if (choice.key !== current.answer) {
              setNote('Not that one. Try again!');
              return;
            }
            setNote(current.fact);
            setIndex(index + 1);
            if (index + 1 === list.length) cheer('habit-done');
          }}
        />
      ))}
    </>
  );
}

const plate = (): Sorting[] => {
  const half = PLATE_ROUNDS / 2;
  const pick = (kind: 'daily' | 'treat') => mixed(FOODS.filter((f) => f.kind === kind)).slice(0, half);
  return mixed([...pick('daily'), ...pick('treat')]).map((f) => ({ ...f, answer: f.kind }));
};

const rubbish = (): Sorting[] => mixed(RUBBISH).map((r) => ({ ...r, answer: r.bin }));

function GrowPlant() {
  const [stage, setStage] = useState(0);
  const current = PLANT_STAGES[stage]!;
  const last = stage === PLANT_STAGES.length - 1;
  return (
    <>
      <Text style={styles.big}>{current.emoji}</Text>
      <Text style={text.title}>{current.name}</Text>
      <Text style={text.body}>{current.fact}</Text>
      <Action label={last ? 'Plant a new seed' : '💧 Water and sunshine'} onPress={() => setStage(last ? 0 : stage + 1)} />
    </>
  );
}

function InOrder({ steps }: { steps: readonly SeqStep[] }) {
  const [shuffledSteps] = useState(() => mixed(steps));
  const [done, setDone] = useState(0);
  const [note, setNote] = useState('Tap the steps in the right order.');
  return (
    <>
      <Text style={text.body} accessibilityLiveRegion="polite">{note}</Text>
      {shuffledSteps.map((step) => {
        const position = steps.findIndex((s) => s.key === step.key);
        const placed = position < done;
        return (
          <TapCard
            key={step.key}
            label={step.name}
            disabled={placed}
            style={placed && styles.done}
            onPress={() => {
              if (position !== done) {
                setNote('Not yet. Try another one.');
                return;
              }
              setNote(step.fact);
              setDone(done + 1);
              if (done + 1 === steps.length) cheer('habit-done');
            }}
          >
            <Text style={styles.option}>
              {placed ? `${position + 1}. ` : ''}
              {step.emoji} {step.name}
            </Text>
          </TapCard>
        );
      })}
    </>
  );
}

const ACTIVITIES = [
  { name: '🧼 Wash your hands', view: () => <WashHands /> },
  {
    name: '🍽️ Healthy plate',
    view: () => (
      <Sorter items={plate} choices={[{ key: 'daily', name: 'Every day food' }, { key: 'treat', name: 'Sometimes treat' }]} />
    ),
  },
  { name: '♻️ Recycle sort', view: () => <Sorter items={rubbish} choices={[...BINS]} /> },
  { name: '🌱 Grow a plant', view: () => <GrowPlant /> },
  { name: '😌 Calm breathing', view: () => <Breathe /> },
  { name: '🚦 Cross safely', view: () => <CrossRoad /> },
  { name: '🫀 Your heart', view: () => <Heart /> },
  { name: '🍲 How food travels', view: () => <InOrder steps={DIGEST_STEPS} /> },
  { name: '🌧️ The water cycle', view: () => <InOrder steps={WATER_STEPS} /> },
] as const;

interface Props {
  /** Opens straight on calm breathing, from the feelings check-in. */
  start?: 'breathe';
  onStories: () => void;
  onBack: () => void;
}

export function HabitsScreen({ start, onStories, onBack }: Props) {
  const [activity, setActivity] = useState<(typeof ACTIVITIES)[number] | null>(
    () => (start === 'breathe' ? (ACTIVITIES.find((a) => a.name.includes('breathing')) ?? null) : null),
  );
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={activity && !start ? () => setActivity(null) : onBack} />
      <Text style={text.title}>{activity ? activity.name : 'Good habits'}</Text>
      {activity ? (
        <View key={activity.name} style={styles.stack}>{activity.view()}</View>
      ) : (
        <>
          {ACTIVITIES.map((a) => (
            <Action key={a.name} label={a.name} onPress={() => setActivity(a)} />
          ))}
          <Action label="🤝 What would you do?" onPress={onStories} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  stack: { gap: 12 },
  big: { fontSize: 80, textAlign: 'center', color: colors.text },
  action: { fontSize: 18, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  option: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' },
  done: { backgroundColor: colors.right },
});

import {
  CHALLENGE_ID,
  CURRICULUM,
  isChallengeUnlocked,
  isCleared,
  isTopicUnlocked,
  LEVEL_COUNT,
  levelStatus,
  pathwayOf,
  topicsInLevel,
} from '@kiyuv/content';
import type { KidProfile } from '@kiyuv/shared';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { todaysDaily } from '../../../client/src/features/learn/dailyChallenge';
import {
  dayStreakOf,
  isDailyDone,
  loadDaily,
  markActiveToday,
} from '../../../client/src/features/learn/dailyState';
import { rankOf } from '../../../client/src/features/learn/rank';
import {
  FEELINGS,
  GROWN_UP_LINE,
  replyFor,
  type Feeling,
} from '../../../client/src/features/feelings/feelings';
import { answeredToday, saveFeeling } from '../../../client/src/features/feelings/feelingsState';
import { resolveLook } from '../../../client/src/features/wardrobe/looks';
import { Mascot } from '../Mascot';
import type { Progress } from '../progress';
import type { Route } from '../routes';
import { BackButton, TapCard, colors, text } from '../ui';

interface Props {
  age: number;
  name: string;
  /** Where this child's daily notes are kept. */
  storeKey: string;
  progress: Progress;
  status: string;
  onOpen: (route: Route) => void;
  onBack: () => void;
}

const LEVELS = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1);

function FeelingsCard({ name, storeKey }: { name: string; storeKey: string }) {
  const [chosen, setChosen] = useState<Feeling | null>(null);
  const [hidden, setHidden] = useState(() => answeredToday(storeKey));
  const choose = (value: Feeling | null) => {
    saveFeeling(storeKey, value?.key ?? 'skip');
    setChosen(value);
    setHidden(true);
  };

  if (chosen) {
    return (
      <View style={styles.card}>
        <Text style={text.body}>{replyFor(chosen, name)}</Text>
        {chosen.big ? <Text style={text.body}>{GROWN_UP_LINE}</Text> : null}
      </View>
    );
  }
  if (hidden) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>How are you feeling today?</Text>
      <View style={styles.faces}>
        {FEELINGS.map((f) => (
          <TapCard key={f.key} label={f.label} onPress={() => choose(f)} style={styles.face}>
            <Text style={styles.faceEmoji}>{f.emoji}</Text>
            <Text>{f.label}</Text>
          </TapCard>
        ))}
      </View>
      <TapCard label="Not now" onPress={() => choose(null)}>
        <Text style={styles.link}>Not now</Text>
      </TapCard>
    </View>
  );
}

export function LearnScreen({ age, name, storeKey, progress, status, onOpen, onBack }: Props) {
  const pathway = pathwayOf({ age });
  const track = CURRICULUM[pathway];
  const names = new Map(
    track.subjects.flatMap((s) => s.topics.map((t) => [t.id, `${s.emoji} ${t.name}`] as const)),
  );
  const { current } = levelStatus(pathway, progress.topics);
  const rank = rankOf(progress.stars);
  const [days] = useState(() => dayStreakOf(markActiveToday(storeKey)));
  // The shared picker only reads the age and the topics.
  const profile = { age, topics: progress.topics } as unknown as KidProfile;
  const daily = todaysDaily(storeKey, profile);
  const dailyDone = isDailyDone(loadDaily(storeKey));

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={onBack} />
      <View style={styles.centre}>
        <Mascot mood="wave" size={110} accessory={resolveLook(storeKey, progress.stars)} />
      </View>
      <Text style={text.title}>Hi {name}!</Text>
      <Text style={text.body}>
        ⭐ {progress.stars} · {rank.emoji} {rank.name} · 📅 {days} day{days === 1 ? '' : 's'}
      </Text>
      <Text style={text.body}>
        Level {current} of {LEVEL_COUNT}
        {rank.next ? ` · ${rank.need - rank.into} stars to ${rank.next}` : ''}
      </Text>
      {status ? <Text style={styles.status}>{status}</Text> : null}
      <FeelingsCard name={name} storeKey={storeKey} />
      {daily ? (
        <TapCard
          label={`Daily challenge: ${daily.name}`}
          onPress={() => onOpen({ name: 'quiz', id: daily.id })}
        >
          <Text style={styles.topic}>
            🎁 Today: {daily.emoji} {daily.name}
            {dailyDone ? ' ✅' : ' (+5 ⭐)'}
          </Text>
        </TapCard>
      ) : null}
      {isChallengeUnlocked(pathway, progress.topics) ? (
        <TapCard label="Mixed challenge" onPress={() => onOpen({ name: 'quiz', id: CHALLENGE_ID })}>
          <Text style={styles.topic}>⚡ Mixed challenge</Text>
        </TapCard>
      ) : null}
      <TapCard label="Kiyu's wardrobe" onPress={() => onOpen({ name: 'wardrobe' })}>
        <Text style={styles.topic}>👑 Kiyu&apos;s wardrobe</Text>
      </TapCard>
      <View style={styles.row}>
        <TapCard label="My trophies" onPress={() => onOpen({ name: 'trophies' })} style={styles.half}>
          <Text style={styles.topic}>🏆 Trophies</Text>
        </TapCard>
        <TapCard label="Courses" onPress={() => onOpen({ name: 'courses' })} style={styles.half}>
          <Text style={styles.topic}>📚 Courses</Text>
        </TapCard>
      </View>
      {LEVELS.map((level) => (
        <View key={level} style={styles.level}>
          <Text style={styles.heading}>Level {level}</Text>
          {topicsInLevel(pathway, level).map((id) => {
            const label = names.get(id) ?? id;
            const open = isTopicUnlocked(pathway, progress.topics, id);
            const done = isCleared(progress.topics[id]);
            return (
              <TapCard
                key={id}
                label={`${label}, ${done ? 'cleared' : open ? 'open' : 'locked'}`}
                disabled={!open}
                onPress={() => onOpen({ name: 'quiz', id })}
                style={!open && styles.locked}
              >
                <Text style={styles.topic}>
                  {done ? '✅' : open ? '▶️' : '🔒'} {label}
                </Text>
              </TapCard>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  centre: { alignItems: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  card: { gap: 10, padding: 14, borderRadius: 18, backgroundColor: colors.card },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  face: { width: '30%' },
  faceEmoji: { fontSize: 36 },
  level: { gap: 10 },
  heading: { fontSize: 20, fontWeight: '800', color: colors.text },
  locked: { opacity: 0.45 },
  topic: { fontSize: 17, fontWeight: '600', color: colors.text, textAlign: 'center' },
  link: { fontSize: 16, fontWeight: '700', color: colors.primary },
  status: { fontSize: 13, textAlign: 'center', color: colors.muted },
});

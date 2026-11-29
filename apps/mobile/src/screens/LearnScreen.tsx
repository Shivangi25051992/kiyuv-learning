import {
  CHALLENGE_ID,
  isChallengeUnlocked,
  LEVEL_COUNT,
  levelStatus,
  pathwayOf,
} from '@kiyuv/content';
import type { KidProfile } from '@kiyuv/shared';
import { useEffect, useState } from 'react';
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
import { buildPath } from '../../../client/src/features/learn/learnPath';
import { themeOfLevel } from '../../../client/src/features/learn/levelThemes';
import { cheer } from '../companion';
import { Pic } from '../Pic';
import { loadRound } from '../savedRound';
import { feelingsEnabled, feelingToday } from '../../../client/src/features/feelings/feelingsState';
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

function FeelingsCard({ name, storeKey, onBreathe }: { name: string; storeKey: string; onBreathe: () => void }) {
  const [chosen, setChosen] = useState<Feeling | null>(null);
  const [hidden, setHidden] = useState(() => !feelingsEnabled() || answeredToday(storeKey));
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
        {chosen.big ? (
          <TapCard label="Breathe with Kiyu" onPress={onBreathe}>
            <Text style={styles.link}>😌 Breathe with Kiyu</Text>
          </TapCard>
        ) : null}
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
  const { current } = levelStatus(pathway, progress.topics);
  const rank = rankOf(progress.stars);
  const [days] = useState(() => dayStreakOf(markActiveToday(storeKey)));
  // Kiyu says hello once when the page opens.
  useEffect(() => {
    cheer('greet', { name, days, feeling: feelingToday(storeKey) ?? undefined });
  }, [name, days, storeKey]);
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
      <FeelingsCard name={name} storeKey={storeKey} onBreathe={() => onOpen({ name: 'habits', start: 'breathe' })} />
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
      {buildPath(profile).map((stop) => {
        const theme = themeOfLevel(stop.level);
        return (
          <View key={stop.level} style={styles.level}>
            <View style={[styles.place, { backgroundColor: theme.color }, stop.state === 'locked' && styles.locked]}>
              <Pic emoji={theme.emoji} size={44} />
              <View style={styles.placeText}>
                <Text style={styles.placeName}>
                  {stop.level}. {theme.name}
                </Text>
                <Text style={styles.placeNote}>
                  {stop.state === 'done'
                    ? 'All done ✓'
                    : stop.state === 'locked'
                      ? `Finish Level ${stop.level - 1} to unlock this place.`
                      : `${stop.cleared} of ${stop.topics.length} cleared`}
                </Text>
              </View>
            </View>
            {stop.state !== 'locked' &&
              stop.topics.map((topic) => {
                const open = topic.state !== 'locked';
                const saved = loadRound(storeKey, topic.id);
                const action = saved
                  ? `Continue · Q${saved.index + 1}`
                  : topic.state === 'cleared'
                    ? 'Replay'
                    : open
                      ? 'Play'
                      : 'Locked';
                return (
                  <TapCard
                    key={topic.id}
                    label={`${topic.name}, ${action}`}
                    disabled={!open}
                    onPress={() => onOpen({ name: 'quiz', id: topic.id })}
                    style={!open && styles.locked}
                  >
                    <Text style={styles.topic}>
                      {topic.state === 'cleared' ? '✅' : open ? '▶️' : '🔒'} {topic.emoji} {topic.name}
                    </Text>
                    <Text style={styles.status}>
                      {action}
                      {topic.best > 0 ? ` · best ${topic.best} of 10` : ''}
                    </Text>
                  </TapCard>
                );
              })}
          </View>
        );
      })}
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
  place: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18 },
  placeText: { flex: 1 },
  placeName: { fontSize: 19, fontWeight: '800', color: '#ffffff' },
  placeNote: { fontSize: 14, color: '#ffffff' },
  topic: { fontSize: 17, fontWeight: '600', color: colors.text, textAlign: 'center' },
  link: { fontSize: 16, fontWeight: '700', color: colors.primary },
  status: { fontSize: 13, textAlign: 'center', color: colors.muted },
});

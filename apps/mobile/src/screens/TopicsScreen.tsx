import {
  CURRICULUM,
  isCleared,
  isTopicUnlocked,
  LEVEL_COUNT,
  levelStatus,
  topicsInLevel,
  type Pathway,
} from '@kiyuv/content';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Progress } from '../progress';
import { BackButton, TapCard, colors, text } from '../ui';

interface Props {
  pathway: Pathway;
  progress: Progress;
  onPick: (topicId: string) => void;
  onTrophies: () => void;
  onBack: () => void;
}

const LEVELS = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1);

export function TopicsScreen({ pathway, progress, onPick, onTrophies, onBack }: Props) {
  const track = CURRICULUM[pathway];
  const names = new Map(
    track.subjects.flatMap((s) => s.topics.map((t) => [t.id, `${s.emoji} ${t.name}`] as const)),
  );
  const { current } = levelStatus(pathway, progress.topics);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={onBack} />
      <Text style={text.title}>{track.label}</Text>
      <Text style={text.body}>
        ⭐ {progress.stars} · Level {current} of {LEVEL_COUNT}
      </Text>
      <TapCard label="My trophies" onPress={onTrophies}>
        <Text style={styles.topic}>🏆 My trophies</Text>
      </TapCard>
      {LEVELS.map((level) => (
        <View key={level} style={styles.level}>
          <Text style={styles.levelName}>Level {level}</Text>
          {topicsInLevel(pathway, level).map((id) => {
            const name = names.get(id) ?? id;
            const open = isTopicUnlocked(pathway, progress.topics, id);
            const done = isCleared(progress.topics[id]);
            const mark = done ? '✅' : open ? '▶️' : '🔒';
            const state = done ? 'cleared' : open ? 'open' : 'locked';
            return (
              <TapCard
                key={id}
                label={`${name}, ${state}`}
                disabled={!open}
                onPress={() => onPick(id)}
                style={!open && styles.locked}
              >
                <Text style={styles.topic}>
                  {mark} {name}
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
  page: { padding: 16, gap: 16 },
  level: { gap: 10 },
  levelName: { fontSize: 21, fontWeight: '800', color: colors.text },
  locked: { opacity: 0.45 },
  topic: { fontSize: 18, fontWeight: '600', color: colors.text, textAlign: 'center' },
});

import { CURRICULUM, pathwayOf } from '@kiyuv/content';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BackButton, TapCard, colors, text } from '../ui';

interface Props {
  age: number;
  onPick: (topicId: string) => void;
  onBack: () => void;
}

export function TopicsScreen({ age, onPick, onBack }: Props) {
  const track = CURRICULUM[pathwayOf({ age })];
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={onBack} />
      <Text style={text.title}>{track.label}</Text>
      {track.subjects.map((subject) => (
        <View key={subject.name} style={styles.subject}>
          <Text style={styles.subjectName}>
            {subject.emoji} {subject.name}
          </Text>
          {subject.topics.map((topic) => (
            <TapCard key={topic.id} label={topic.name} onPress={() => onPick(topic.id)}>
              <Text style={styles.topic}>{topic.name}</Text>
            </TapCard>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16 },
  subject: { gap: 10 },
  subjectName: { fontSize: 21, fontWeight: '800', color: colors.text },
  topic: { fontSize: 18, fontWeight: '600', color: colors.text, textAlign: 'center' },
});

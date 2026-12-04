import {
  ALIGNMENT_LABELS,
  CURRICULUM,
  EXAM_PREP_BY_TRACK,
  isTopicUnlocked,
  levelOf,
  PASS_MARK,
  pathwayOf,
} from '@kiyuv/content';
import type { KidProfile } from '@kiyuv/shared';
import { StyleSheet, Text, View } from 'react-native';
import { SUBJECT_COLORS } from '../../../client/src/features/play/subjectColors';
import { Pic } from '../Pic';
import { loadRound } from '../savedRound';
import { BackButton, colors, Page, TapCard, text } from '../ui';

interface Props {
  profile: KidProfile;
  storeKey: string;
  onBack: () => void;
  onStart: (id: string) => void;
}

/** Every topic, grouped by subject. A topic opens when the one before it is cleared. */
export function SubjectsView({ profile, storeKey, onBack, onStart }: Props) {
  const pathway = pathwayOf(profile);
  const curriculum = CURRICULUM[pathway];
  const exams = EXAM_PREP_BY_TRACK[pathway];
  return (
    <Page>
      <BackButton onPress={onBack} />
      <Text style={text.title}>Browse by subject</Text>
      <Text style={text.body}>
        {curriculum.label}. {curriculum.subtitle}
      </Text>
      <Text style={text.hint}>
        Pick any open topic. Get {PASS_MARK} or more right first time to clear it and open the next one. A topic turns gold at
        10 out of 10.
      </Text>
      {curriculum.subjects.map((subject, i) => {
        const tone = SUBJECT_COLORS[i % SUBJECT_COLORS.length]!;
        return (
          <View key={subject.name} style={[styles.card, { borderColor: tone.main }]}>
            <View style={styles.head}>
              <Pic emoji={subject.emoji} size={44} />
              <View style={styles.flex}>
                <Text style={[text.heading, { color: tone.text }]}>{subject.name}</Text>
                <Text style={text.hint}>
                  {subject.systems.map((s) => ALIGNMENT_LABELS[s]).join(' · ')} · {subject.grade}
                </Text>
              </View>
            </View>
            {subject.topics.map((topic) => {
              const stat = profile.topics[topic.id];
              const best = stat?.b ?? 0;
              const mastered = best >= 10 || Boolean(stat?.m);
              const unlocked = isTopicUnlocked(pathway, profile.topics, topic.id);
              const saved = unlocked ? loadRound(storeKey, topic.id) : null;
              const state = !unlocked
                ? `🔒 Level ${levelOf(pathway, topic.id)}`
                : `${'★'.repeat(topic.diff)} ${mastered ? '✓ Mastered' : best > 0 ? `${best}/10` : ''}${saved ? ` · Continue · Q${saved.index + 1}` : ''}`;
              return (
                <TapCard
                  key={topic.id}
                  label={`${topic.name}. ${state}`}
                  disabled={!unlocked}
                  silent
                  onPress={() => onStart(topic.id)}
                  style={[styles.topic, { backgroundColor: mastered ? '#fff4cc' : tone.soft }]}
                >
                  <Text style={text.strong}>{topic.name}</Text>
                  <Text style={text.hint}>{state}</Text>
                  <View style={styles.bar}>
                    <View style={{ height: 6, width: `${Math.min(100, best * 10)}%`, backgroundColor: tone.main }} />
                  </View>
                </TapCard>
              );
            })}
          </View>
        );
      })}
      {exams.length > 0 && <Text style={text.heading}>Exam practice</Text>}
      {exams.map((exam) => (
        <View key={exam.name} style={styles.card}>
          <Text style={text.strong}>{exam.name}</Text>
          <Text style={text.hint}>
            {exam.org} · {exam.target}
          </Text>
        </View>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: 8, padding: 12, borderRadius: 22, borderWidth: 3, borderColor: colors.border, backgroundColor: colors.card },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  topic: { alignItems: 'stretch', gap: 4 },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#ffffff', overflow: 'hidden' },
});

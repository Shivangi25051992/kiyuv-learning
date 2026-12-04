import {
  CHALLENGE_ID,
  CHALLENGE_MIN_TOPICS,
  CHALLENGE_WIN,
  challengePool,
  CURRICULUM,
  isChallengeUnlocked,
  isTopicUnlocked,
  levelOf,
  pathwayOf,
} from '@kiyuv/content';
import type { KidProfile } from '@kiyuv/shared';
import { StyleSheet, Text, View } from 'react-native';
import { SUBJECT_COLORS } from '../../../client/src/features/play/subjectColors';
import { PLAY_TIME_ID } from '../../../client/src/features/toddler/playTime';
import { IconLock, IconPlay } from '../icons';
import { Pic } from '../Pic';
import { Page, TapCard, text } from '../ui';

function Wide({ emoji, title, line, bg, onPress }: { emoji: string; title: string; line: string; bg: string; onPress: () => void }) {
  return (
    <TapCard label={`${title}. ${line}`} silent onPress={onPress} style={[styles.wide, { backgroundColor: bg, borderColor: 'rgba(0,0,0,0.15)' }]}>
      <Pic emoji={emoji} size={46} />
      <View style={styles.flex}>
        <Text style={[text.sub, styles.white]}>{title}</Text>
        <Text style={[text.hint, styles.white]}>{line}</Text>
      </View>
      <IconPlay size={28} color="#ffffff" />
    </TapCard>
  );
}

/** The Play tab. */
export function PlayTab({ profile, onStart }: { profile: KidProfile; onStart: (id: string) => void }) {
  const pathway = pathwayOf(profile);
  const { subjects } = CURRICULUM[pathway];
  const open = (id: string) => isTopicUnlocked(pathway, profile.topics, id);

  const surprise = () => {
    const all = subjects.flatMap((s) => s.topics).filter((t) => open(t.id));
    const fresh = all.filter((t) => (profile.topics[t.id]?.b ?? 0) < 10);
    const pool = fresh.length > 0 ? fresh : all;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    if (chosen) onStart(chosen.id);
  };

  return (
    <Page>
      {pathway === 'early' && <Wide emoji="🎈" title="Play time" line="Tap, pop and play" bg="#ad1457" onPress={() => onStart(PLAY_TIME_ID)} />}
      <Wide emoji="🎲" title="Surprise me!" line="A random game, just for you" bg="#6d28d9" onPress={surprise} />
      {isChallengeUnlocked(pathway, profile.topics) ? (
        <Wide emoji="🏅" title="Mixed Challenge" line={`Win with ${CHALLENGE_WIN} or more out of 10`} bg="#b3350a" onPress={() => onStart(CHALLENGE_ID)} />
      ) : (
        <Text style={text.body}>
          🔒 Clear {CHALLENGE_MIN_TOPICS} topics to unlock the Mixed Challenge ({challengePool(pathway, profile.topics).length}/
          {CHALLENGE_MIN_TOPICS}).
        </Text>
      )}
      <Text style={text.heading}>Pick a game</Text>
      <View style={styles.grid}>
        {subjects.map((subject, i) => {
          const tone = SUBJECT_COLORS[i % SUBJECT_COLORS.length]!;
          const ready = subject.topics.filter((t) => open(t.id));
          const topic = ready.find((t) => (profile.topics[t.id]?.b ?? 0) < 10) ?? ready[0];
          return (
            <TapCard
              key={subject.name}
              label={topic ? `Play ${subject.name}` : `${subject.name}. Locked. Clear the topics before it to play.`}
              disabled={!topic}
              silent
              onPress={() => topic && onStart(topic.id)}
              style={[styles.game, { backgroundColor: tone.soft, borderColor: tone.main }]}
            >
              <Pic emoji={subject.emoji} size={52} />
              <Text style={[text.sub, styles.centre, { color: tone.text }]}>{subject.name}</Text>
              <View style={styles.go}>
                {topic ? <IconPlay size={18} color={tone.text} /> : <IconLock size={16} color={tone.text} />}
                <Text style={[text.strong, { color: tone.text }]}>
                  {topic ? 'Play' : `Level ${Math.min(...subject.topics.map((t) => levelOf(pathway, t.id)))}`}
                </Text>
              </View>
            </TapCard>
          );
        })}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  white: { color: '#ffffff' },
  centre: { textAlign: 'center' },
  wide: { flexDirection: 'row', justifyContent: 'flex-start', gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  game: { width: '46%', minHeight: 150, gap: 8 },
  go: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});

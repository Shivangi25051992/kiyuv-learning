import { BADGES, evaluateEarnedBadgeIds } from '@kiyuv/content';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Progress } from '../progress';
import { BackButton, colors, text } from '../ui';

export function TrophiesScreen({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const earned = new Set(evaluateEarnedBadgeIds({ ...progress, topics: { ...progress.topics } }));

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={onBack} />
      <Text style={text.title}>My trophies</Text>
      <Text style={text.body}>
        ⭐ {progress.stars} stars · 🔥 best run {progress.bestStreak}
      </Text>
      <View style={styles.grid}>
        {BADGES.map((badge) => {
          const has = earned.has(badge.id);
          return (
            <View
              key={badge.id}
              accessible
              accessibilityLabel={`${badge.name}, ${has ? 'earned' : 'not earned yet'}`}
              style={[styles.badge, !has && styles.locked]}
            >
              <Text style={styles.emoji}>{has ? badge.emoji : '🔒'}</Text>
              <Text style={styles.name}>{badge.name}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  badge: {
    width: '45%',
    padding: 14,
    gap: 6,
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  locked: { opacity: 0.5 },
  emoji: { fontSize: 44 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text, textAlign: 'center' },
});

import { BADGES, evaluateEarnedBadgeIds, PATHWAY_LABEL, pathwayOf } from '@kiyuv/content';
import { FAV_COLOR_THEMES, type KidProfile } from '@kiyuv/shared';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { loadGroups, type MyGroup } from '../groups';
import { IconGroup } from '../icons';
import { Btn, Choice, Page, text } from '../ui';
import { GroupBoardPanel } from './GroupBoard';

interface Props {
  uid: string;
  profiles: readonly KidProfile[];
  requirePin: (action: () => void) => void;
  onOpenParentReset: () => void;
  onOpenGroups: () => void;
}

const FAMILY = 'family';

/** Trophies: the family board, plus a weekly board for each group the family is in. */
export function TrophiesScreen({ uid, profiles, requirePin, onOpenParentReset, onOpenGroups }: Props) {
  const [groups, setGroups] = useState<MyGroup[]>([]);
  const [selected, setSelected] = useState(FAMILY);
  useEffect(() => {
    let current = true;
    loadGroups(uid)
      .then((list) => {
        if (current) setGroups(list);
      })
      .catch(() => {
        // Offline: the family board still works on its own.
      });
    return () => {
      current = false;
    };
  }, [uid]);
  const shown = selected === FAMILY || groups.some((g) => g.groupId === selected) ? selected : FAMILY;

  return (
    <Page>
      {groups.length > 0 && (
        <Choice label="Choose a leaderboard" value={shown} onChange={setSelected} options={[{ value: FAMILY, label: 'My family' }, ...groups.map((g) => ({ value: g.groupId, label: g.name }))]} />
      )}
      {shown === FAMILY ? (
        <Family profiles={profiles} onOpenParentReset={onOpenParentReset} />
      ) : (
        <GroupBoardPanel key={shown} uid={uid} groupId={shown} requirePin={requirePin} />
      )}
      {groups.length === 0 && <Text style={text.body}>Play along with friends and family in a group.</Text>}
      <Btn label={groups.length === 0 ? 'Play with friends' : 'Open Groups'} kind="secondary" big icon={<IconGroup />} onPress={onOpenGroups} />
    </Page>
  );
}

function Family({ profiles, onOpenParentReset }: { profiles: readonly KidProfile[]; onOpenParentReset: () => void }) {
  const ranked = [...profiles].sort((a, b) => b.stars - a.stars);
  const top = ranked[0]?.stars ?? 0;
  return (
    <>
      <Text style={text.title}>🏆 Family Leaderboard</Text>
      {ranked.length === 0 && <Text style={text.body}>No learner profiles created yet.</Text>}
      {ranked.map((p, i) => {
        const theme = FAV_COLOR_THEMES[p.favColor];
        const asked = p.totalCorrect + p.totalWrong;
        const metrics = [
          [`⭐ ${p.stars}`, 'Stars'],
          [`🏅 ${p.bestStreak}`, 'Best Streak'],
          [`✅ ${p.totalCorrect}`, 'Correct'],
          [`🎯 ${asked ? Math.round((p.totalCorrect / asked) * 100) : 0}%`, 'Accuracy'],
          [`🏆 ${Object.values(p.topics).filter((t) => t.b >= 10 || t.m).length}`, 'Mastered'],
        ];
        return (
          <View key={p.kidId} style={[styles.card, { borderColor: theme.accent, backgroundColor: theme.bgLight }]}>
            <Text style={text.heading}>{top > 0 && p.stars === top ? '👑' : `#${i + 1}`}</Text>
            <Text style={styles.avatar}>{p.avatar}</Text>
            <Text style={[text.heading, { color: theme.hex }]}>{p.nickname}</Text>
            <Text style={text.hint}>
              Ages {p.ageBand} · {PATHWAY_LABEL[pathwayOf(p)]}
            </Text>
            <View style={styles.metrics}>
              {metrics.map(([value, label]) => (
                <View key={label} style={styles.metric}>
                  <Text style={text.strong}>{value}</Text>
                  <Text style={text.hint}>{label}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      })}
      {profiles.map((p) => {
        const earned = new Set(evaluateEarnedBadgeIds({ stars: p.stars, bestStreak: p.bestStreak, topics: p.topics }));
        return (
          <View key={p.kidId} style={styles.badgeSet}>
            <Text style={[text.sub, styles.centre, { color: FAV_COLOR_THEMES[p.favColor].hex }]}>
              {p.avatar} {p.nickname}&apos;s Badges ({earned.size}/{BADGES.length})
            </Text>
            <View style={styles.metrics}>
              {BADGES.map((b) => {
                const has = earned.has(b.id) || p.badges.includes(b.id);
                return (
                  <View key={b.id} style={[styles.badge, !has && styles.locked]} accessible accessibilityLabel={`${b.name}, ${has ? 'earned' : 'not earned yet'}`}>
                    <Text style={text.strong}>
                      {b.emoji} {b.name}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
      <Btn label="🔒 Parent Area & Progress Reset" kind="outline" onPress={onOpenParentReset} />
    </>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 4, padding: 14, borderRadius: 22, borderWidth: 3 },
  avatar: { fontSize: 48 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  metric: { alignItems: 'center', minWidth: 80 },
  badgeSet: { gap: 10 },
  centre: { textAlign: 'center' },
  badge: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#fff4cc', borderWidth: 2, borderColor: '#f5b700' },
  locked: { opacity: 0.4 },
});

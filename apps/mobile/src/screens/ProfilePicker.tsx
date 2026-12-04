import { FAV_COLOR_THEMES, MAX_KIDS_PER_FAMILY } from '@kiyuv/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { CloudKid } from '../cloudKid';
import { IconFlame, IconLock, IconPencil, IconPlus, IconStar } from '../icons';
import { Mascot } from '../Mascot';
import { Btn, colors, Page, TapCard, text } from '../ui';

interface Props {
  kids: readonly CloudKid[];
  activeKidId: string | null;
  onSelect: (kid: CloudKid) => void;
  onAdd: () => void;
  onEdit: (kid: CloudKid) => void;
}

export function ProfilePicker({ kids, activeKidId, onSelect, onAdd, onEdit }: Props) {
  const [manage, setManage] = useState(false);
  return (
    <Page>
      <View style={styles.centre}>
        <Mascot mood={manage ? 'think' : 'cheer'} size={104} />
      </View>
      <Text style={text.title}>{manage ? 'Edit learners' : "Who's learning today?"}</Text>
      <Text style={text.body}>
        {manage ? 'Tap a learner to change their details. A grown-up PIN is needed.' : 'Tap your picture to start.'}
      </Text>
      <View style={styles.grid}>
        {kids.map((kid) => {
          const theme = FAV_COLOR_THEMES[kid.favColor];
          return (
            <TapCard
              key={kid.kidId}
              label={manage ? `Edit ${kid.nickname}` : `Start learning as ${kid.nickname}`}
              onPress={() => (manage ? onEdit(kid) : onSelect(kid))}
              style={[styles.tile, { backgroundColor: theme.bgLight, borderColor: theme.border }]}
            >
              <Text style={styles.avatar}>{kid.avatar}</Text>
              {manage && <IconPencil size={18} color={theme.hex} />}
              <Text style={[text.sub, { color: theme.hex }]}>{kid.nickname}</Text>
              <View style={styles.stats}>
                <IconStar size={16} color="#b45309" />
                <Text style={text.strong}>{kid.progress.stars}</Text>
                <IconFlame size={16} color="#c2410c" />
                <Text style={text.strong}>{kid.progress.bestStreak}</Text>
              </View>
              {kid.kidId === activeKidId && !manage && <Text style={text.hint}>Playing here</Text>}
            </TapCard>
          );
        })}
        {kids.length < MAX_KIDS_PER_FAMILY && (
          <TapCard label="Add a learner (grown-up PIN needed)" onPress={onAdd} style={[styles.tile, styles.add]}>
            <IconPlus size={44} color={colors.muted} />
            <Text style={text.sub}>Add a learner</Text>
            <View style={styles.stats}>
              <IconLock size={14} color={colors.muted} />
              <Text style={text.hint}>Grown-ups only</Text>
            </View>
          </TapCard>
        )}
      </View>
      {kids.length > 0 && (
        <Btn label={manage ? 'Done' : 'Edit learners'} kind="secondary" onPress={() => setManage(!manage)} />
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  centre: { alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  tile: { width: '46%', minHeight: 170, gap: 6 },
  add: { borderStyle: 'dashed' },
  avatar: { fontSize: 54 },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});

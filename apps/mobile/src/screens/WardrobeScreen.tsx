import type { KidProfile } from '@kiyuv/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { rankOf } from '../../../client/src/features/learn/rank';
import {
  isUnlocked,
  loadLookChoice,
  LOOKS,
  rankNameOf,
  resolveLook,
  saveLookChoice,
  starsNeeded,
  type LookChoice,
} from '../../../client/src/features/wardrobe/looks';
import { Mascot } from '../Mascot';
import { BackButton, Page, TapCard, text, useKidTheme } from '../ui';

interface Props {
  profile: KidProfile;
  storeKey: string;
  onBack: () => void;
}

/** Kiyu's wardrobe. Every rank earned with stars unlocks something new to wear. */
export function WardrobeScreen({ profile, storeKey, onBack }: Props) {
  const theme = useKidTheme();
  const [choice, setChoice] = useState<LookChoice>(() => loadLookChoice(storeKey));
  const wearing = resolveLook(storeKey, profile.stars);
  const next = LOOKS.find((l) => !isUnlocked(l, profile.stars));
  const wear = (c: LookChoice) => {
    saveLookChoice(storeKey, c);
    setChoice(c);
  };
  const on = { borderColor: theme.hex, backgroundColor: theme.bgLight };
  return (
    <Page>
      <BackButton onPress={onBack} />
      <Text style={text.title}>Kiyu&apos;s wardrobe</Text>
      <Text style={text.body}>
        {next
          ? `Earn stars to unlock more. Next: ${next.name} at ${rankNameOf(next)} (${starsNeeded(next)} stars).`
          : 'You unlocked everything. Kiyu is a Legend!'}
      </Text>
      <View style={styles.stage}>
        <Mascot mood="happy" size={170} accessory={wearing} />
        <Text style={text.strong}>
          {wearing ? `Kiyu is wearing: ${LOOKS.find((l) => l.key === wearing)!.name}` : 'Kiyu is wearing no extras'}
        </Text>
        <Text style={text.hint}>
          Your rank: {rankOf(profile.stars).name} · {profile.stars} stars
        </Text>
      </View>
      <View style={styles.grid}>
        <TapCard label="No extras" silent selected={choice === 'none'} onPress={() => wear('none')} style={[styles.look, choice === 'none' && on]}>
          <Mascot mood="happy" size={72} accessory={null} />
          <Text style={text.strong}>No extras</Text>
          <Text style={text.hint}>Just Kiyu</Text>
        </TapCard>
        {LOOKS.map((look) => {
          const open = isUnlocked(look, profile.stars);
          const worn = open && (choice === look.key || (choice === 'auto' && wearing === look.key));
          return (
            <TapCard
              key={look.key}
              label={open ? look.name : `${look.name}. Locked. Reach ${rankNameOf(look)} at ${starsNeeded(look)} stars.`}
              silent
              disabled={!open}
              selected={worn}
              onPress={() => wear(look.key)}
              style={[styles.look, worn && on, !open && styles.locked]}
            >
              <Mascot mood={open ? 'happy' : 'sleepy'} size={72} accessory={look.key} />
              <Text style={text.strong}>{look.name}</Text>
              <Text style={text.hint}>
                {open ? (worn ? 'Wearing' : 'Tap to wear') : `🔒 ${rankNameOf(look)} · ${starsNeeded(look)} stars`}
              </Text>
            </TapCard>
          );
        })}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', gap: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  look: { width: '46%', gap: 4 },
  locked: { opacity: 0.55 },
});

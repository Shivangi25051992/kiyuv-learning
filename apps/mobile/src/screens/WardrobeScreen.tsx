import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  isUnlocked,
  loadLookChoice,
  LOOKS,
  resolveLook,
  saveLookChoice,
  starsNeeded,
  type LookChoice,
} from '../../../client/src/features/wardrobe/looks';
import { Mascot } from '../Mascot';
import { BackButton, TapCard, colors, text } from '../ui';

interface Props {
  stars: number;
  storeKey: string;
  onBack: () => void;
}

export function WardrobeScreen({ stars, storeKey, onBack }: Props) {
  const [choice, setChoice] = useState<LookChoice>(() => loadLookChoice(storeKey));
  const choose = (next: LookChoice) => {
    saveLookChoice(storeKey, next);
    setChoice(next);
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={onBack} />
      <Text style={text.title}>Kiyu&apos;s wardrobe</Text>
      <View style={styles.centre}>
        <Mascot mood="excited" size={180} accessory={resolveLook(storeKey, stars)} />
      </View>
      <TapCard label="Newest look" onPress={() => choose('auto')} style={choice === 'auto' && styles.on}>
        <Text style={styles.name}>✨ Newest look</Text>
      </TapCard>
      <TapCard label="Nothing extra" onPress={() => choose('none')} style={choice === 'none' && styles.on}>
        <Text style={styles.name}>Nothing extra</Text>
      </TapCard>
      {LOOKS.map((look) => {
        const open = isUnlocked(look, stars);
        return (
          <TapCard
            key={look.key}
            label={open ? look.name : `${look.name}, locked until ${starsNeeded(look)} stars`}
            disabled={!open}
            onPress={() => choose(look.key)}
            style={[choice === look.key && styles.on, !open && styles.locked]}
          >
            <Text style={styles.name}>
              {open ? '' : '🔒 '}
              {look.name}
              {open ? '' : ` · ⭐ ${starsNeeded(look)}`}
            </Text>
          </TapCard>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  centre: { alignItems: 'center' },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  on: { borderColor: colors.primary, backgroundColor: '#dbe7ff' },
  locked: { opacity: 0.5 },
});

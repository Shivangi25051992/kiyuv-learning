import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ANIMAL_GROUPS,
  animalCaption,
  animalsInGroup,
  animalSpoken,
} from '../../../client/src/features/toddler/animals';
import {
  DAY_STEPS,
  FOODS,
  VEHICLES,
  type TapItem,
} from '../../../client/src/features/toddler/playData';
import { HOME_THINGS, SKY_THINGS, WEATHER } from '../../../client/src/features/toddler/playMore';
import { playClip, stopSound } from '../sounds';
import { BackButton, TapCard, colors, text } from '../ui';

interface Board {
  name: string;
  emoji: string;
  items: readonly TapItem[];
}

const ANIMAL_BOARDS: Board[] = ANIMAL_GROUPS.map((group) => {
  const animals = animalsInGroup(group);
  return {
    name: `${group} animals`,
    emoji: animals[0]?.emoji ?? '🐾',
    items: animals.map((a) => ({
      key: a.name,
      emoji: a.emoji,
      label: a.name,
      say: animalSpoken(a),
      caption: animalCaption(a),
      clip: a.clip,
    })),
  };
});

const BOARDS: Board[] = [
  ...ANIMAL_BOARDS,
  { name: 'Go go go', emoji: '🚒', items: VEHICLES },
  { name: 'Yummy food', emoji: '🍓', items: FOODS },
  { name: 'My day', emoji: '🪥', items: DAY_STEPS },
  { name: 'Sun, moon and stars', emoji: '🌙', items: SKY_THINGS },
  { name: 'Weather', emoji: '🌧️', items: WEATHER },
  { name: 'Things at home', emoji: '🛏️', items: HOME_THINGS },
];

export function PlayScreen({ onBack }: { onBack: () => void }) {
  const [board, setBoard] = useState<Board | null>(null);
  const [caption, setCaption] = useState('');

  useEffect(() => stopSound, [board]);

  const open = (next: Board | null) => {
    setCaption('');
    setBoard(next);
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={board ? () => open(null) : onBack} />
      <Text style={text.title}>{board ? board.name : 'Play time'}</Text>
      {board ? (
        <>
          <Text style={text.body} accessibilityLiveRegion="polite">
            {caption || 'Tap a picture'}
          </Text>
          <View style={styles.grid}>
            {board.items.map((item) => (
              <TapCard
                key={item.key}
                label={item.label}
                style={styles.tile}
                onPress={() => {
                  setCaption(item.caption);
                  playClip(item.clip, item.say);
                }}
              >
                <Text style={styles.emoji}>{item.emoji}</Text>
                <Text style={styles.name}>{item.label}</Text>
              </TapCard>
            ))}
          </View>
        </>
      ) : (
        <View style={styles.grid}>
          {BOARDS.map((b) => (
            <TapCard key={b.name} label={b.name} style={styles.tile} onPress={() => open(b)}>
              <Text style={styles.emoji}>{b.emoji}</Text>
              <Text style={styles.name}>{b.name}</Text>
            </TapCard>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  tile: { width: '45%', minHeight: 120 },
  emoji: { fontSize: 56 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text, textAlign: 'center' },
});

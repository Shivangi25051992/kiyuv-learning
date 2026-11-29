import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { TapCard, colors, text } from '../ui';

/** Ages 2 and 3 use Play time, which has not been moved to this app yet. */
const AGES = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

interface Props {
  onPick: (age: number) => void;
  onOpen: (page: 'play' | 'stories' | 'parent' | 'credits') => void;
}

const PAGES = [
  { id: 'play', label: '🎈 Play time' },
  { id: 'stories', label: '🤝 What would you do?' },
  { id: 'parent', label: '👪 For parents (sign in)' },
  { id: 'credits', label: 'ℹ️ Credits' },
] as const;

export function AgeScreen({ onPick, onOpen }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={text.title}>Kiyuv Learning Academy</Text>
      <Text style={text.body}>How old are you?</Text>
      <View style={styles.grid}>
        {AGES.map((age) => (
          <TapCard key={age} label={`${age} years old`} onPress={() => onPick(age)} style={styles.age}>
            <Text style={styles.ageText}>{age}</Text>
          </TapCard>
        ))}
      </View>
      {PAGES.map((page) => (
        <TapCard key={page.id} label={page.label} onPress={() => onOpen(page.id)}>
          <Text style={styles.link}>{page.label}</Text>
        </TapCard>
      ))}
      <Text style={styles.note}>Test version. Progress is saved on this phone only.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  age: { width: 88, height: 88 },
  ageText: { fontSize: 32, fontWeight: '800', color: colors.primary },
  link: { fontSize: 18, fontWeight: '700', color: colors.text },
  note: { textAlign: 'center', color: colors.muted },
});

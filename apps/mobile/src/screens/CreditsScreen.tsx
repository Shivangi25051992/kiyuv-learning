import { ScrollView, StyleSheet, Text } from 'react-native';
import { SOUND_CREDITS } from '../credits';
import { BackButton, colors, text } from '../ui';

export function CreditsScreen({ onBack }: { onBack: () => void }) {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={onBack} />
      <Text style={text.title}>Credits</Text>
      <Text style={styles.body}>{SOUND_CREDITS}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  body: { fontSize: 13, color: colors.muted },
});

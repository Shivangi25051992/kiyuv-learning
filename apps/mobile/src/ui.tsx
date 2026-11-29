import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

export const colors = {
  background: '#fff7fb',
  card: '#ffffff',
  text: '#2b2450',
  muted: '#6b6590',
  primary: '#4f8bff',
  border: '#eadff5',
  right: '#bff0cc',
  wrong: '#ffd0d0',
};

interface TapCardProps {
  label: string;
  onPress: () => void;
  children: ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A large, child-sized button. */
export function TapCard({ label, onPress, children, disabled, style }: TapCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <TapCard label="Back" onPress={onPress} style={styles.back}>
      <Text style={styles.backText}>← Back</Text>
    </TapCard>
  );
}

export const text = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '800', color: colors.text, textAlign: 'center' },
  body: { fontSize: 17, color: colors.muted, textAlign: 'center' },
});

const styles = StyleSheet.create({
  card: {
    minHeight: 56,
    padding: 14,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.97 }] },
  back: { alignSelf: 'flex-start', minHeight: 48, paddingVertical: 8 },
  backText: { fontSize: 17, fontWeight: '700', color: colors.primary },
  choice: { gap: 6 },
  choiceLabel: { fontSize: 16, fontWeight: '700', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 48, minWidth: 48, padding: 10 },
  chipOn: { borderColor: colors.primary, backgroundColor: '#dbe7ff' },
  chipText: { fontSize: 15, color: colors.text },
});

interface ChoiceProps<T extends string | number> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A row of chips where one is selected. */
export function Choice<T extends string | number>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <View style={styles.choice} accessibilityLabel={label}>
      <Text style={styles.choiceLabel}>{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => (
          <TapCard
            key={option.value}
            label={`${label}: ${option.label}${option.value === value ? ', selected' : ''}`}
            onPress={() => onChange(option.value)}
            style={[styles.chip, option.value === value && styles.chipOn]}
          >
            <Text style={styles.chipText}>{option.label}</Text>
          </TapCard>
        ))}
      </View>
    </View>
  );
}

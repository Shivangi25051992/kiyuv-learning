import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import {
  KIND_SCENARIOS,
  ONLINE_SCENARIOS,
  SCREEN_SCENARIOS,
  type Scenario,
} from '../../../client/src/features/habits/scenarios';
import { speak } from '../speak';
import { BackButton, TapCard, colors, text } from '../ui';

interface Set {
  name: string;
  scenarios: readonly Scenario[];
}

const SETS: readonly Set[] = [
  { name: '🤝 Being kind', scenarios: KIND_SCENARIOS },
  { name: '🛡️ Staying safe online', scenarios: ONLINE_SCENARIOS },
  { name: '📱 Screen time', scenarios: SCREEN_SCENARIOS },
];

export function StoriesScreen({ onBack }: { onBack: () => void }) {
  const [set, setSet] = useState<Set | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const scenario = set?.scenarios[index];
  const choice = picked === null ? undefined : scenario?.options[picked];

  const open = (next: Set | null) => {
    setSet(next);
    setIndex(0);
    setPicked(null);
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={set ? () => open(null) : onBack} />
      <Text style={text.title}>{set ? set.name : 'What would you do?'}</Text>
      {!set &&
        SETS.map((s) => (
          <TapCard key={s.name} label={s.name} onPress={() => open(s)}>
            <Text style={styles.option}>{s.name}</Text>
          </TapCard>
        ))}
      {set && !scenario && <Text style={text.title}>🌟 Well done!</Text>}
      {scenario && (
        <>
          <Text style={styles.prompt}>{scenario.prompt}</Text>
          <TapCard label="Listen" onPress={() => speak(scenario.prompt)}>
            <Text style={styles.action}>🔊 Listen</Text>
          </TapCard>
          {scenario.options.map((option, i) => (
            <TapCard
              key={option.text}
              label={option.text}
              disabled={choice?.good === true}
              onPress={() => setPicked(i)}
              style={picked === i && (option.good ? styles.right : styles.wrong)}
            >
              <Text style={styles.option}>{option.text}</Text>
            </TapCard>
          ))}
          {choice && (
            <Text style={text.body} accessibilityLiveRegion="polite">
              {choice.feedback}
            </Text>
          )}
          {choice?.good && (
            <TapCard
              label="Next"
              onPress={() => {
                setIndex(index + 1);
                setPicked(null);
              }}
            >
              <Text style={styles.action}>Next →</Text>
            </TapCard>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  prompt: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' },
  option: { fontSize: 18, fontWeight: '600', color: colors.text, textAlign: 'center' },
  action: { fontSize: 20, fontWeight: '800', color: colors.primary },
  right: { backgroundColor: colors.right },
  wrong: { backgroundColor: colors.wrong },
});

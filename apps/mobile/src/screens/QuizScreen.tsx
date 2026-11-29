import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { answer, isFinished, nextQuestion, startRound } from '../quiz';
import { BackButton, TapCard, colors, text } from '../ui';

export function QuizScreen({ topicId, onBack }: { topicId: string; onBack: () => void }) {
  const [round, setRound] = useState(() => startRound(topicId));
  const question = round.questions[round.index];

  if (isFinished(round) || !question) {
    return (
      <View style={styles.page}>
        <Text style={text.title}>
          ⭐ {round.score} out of {round.questions.length}
        </Text>
        <TapCard label="Play again" onPress={() => setRound(startRound(topicId))}>
          <Text style={styles.action}>Play again</Text>
        </TapCard>
        <BackButton onPress={onBack} />
      </View>
    );
  }

  const answered = round.picked !== null;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={onBack} />
      <Text style={text.body}>
        Question {round.index + 1} of {round.questions.length}
      </Text>
      {question.heroEmoji ? <Text style={styles.hero}>{question.heroEmoji}</Text> : null}
      {question.visualEmojis ? (
        <Text style={styles.visuals}>{question.visualEmojis.join(' ')}</Text>
      ) : null}
      <Text style={text.title}>{question.prompt}</Text>
      {question.highlightText ? (
        <Text style={[styles.highlight, { color: question.highlightColor ?? colors.primary }]}>
          {question.highlightText}
        </Text>
      ) : null}
      {question.subPrompt ? <Text style={text.body}>{question.subPrompt}</Text> : null}

      <View style={styles.options}>
        {question.options.map((option) => {
          const isRight = answered && option.value === question.correctValue;
          const isWrongPick = option.value === round.picked && !isRight;
          return (
            <TapCard
              key={option.value}
              label={option.label || option.value}
              disabled={answered}
              onPress={() => setRound((r) => answer(r, option.value))}
              style={[isRight && styles.right, isWrongPick && styles.wrong]}
            >
              {option.colorHex ? (
                <View style={[styles.swatch, { backgroundColor: option.colorHex }]} />
              ) : null}
              <Text style={option.isLargeEmoji ? styles.bigOption : styles.option}>
                {isRight ? '✓ ' : isWrongPick ? '✗ ' : ''}
                {option.label}
              </Text>
            </TapCard>
          );
        })}
      </View>

      {answered ? (
        <TapCard label="Next" onPress={() => setRound(nextQuestion)}>
          <Text style={styles.action}>Next →</Text>
        </TapCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  hero: { fontSize: 88, textAlign: 'center' },
  visuals: { fontSize: 34, textAlign: 'center' },
  highlight: { fontSize: 40, fontWeight: '800', textAlign: 'center' },
  options: { gap: 10 },
  option: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' },
  bigOption: { fontSize: 48, textAlign: 'center' },
  swatch: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.border },
  right: { backgroundColor: colors.right },
  wrong: { backgroundColor: colors.wrong },
  action: { fontSize: 20, fontWeight: '800', color: colors.primary },
});

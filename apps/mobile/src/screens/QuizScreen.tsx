import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { answer, fromPool, isFinished, nextQuestion, startRound } from '../quiz';
import { playTone } from '../sounds';
import { speak, stopSpeaking } from '../speak';
import { BackButton, TapCard, colors, text } from '../ui';

interface Props {
  topicId: string;
  /** Topics a mixed challenge round draws from. */
  pool?: readonly string[];
  /** Wrong answers allowed per question, set by a parent. 0 means unlimited. */
  maxTries: number;
  /** Called when a round ends with its first-try score. */
  onFinish: (score: number) => void;
  /** Called once for each question answered correctly, with the round's score so far. */
  onCorrect: (topicId: string, roundScore: number) => void;
  onWrong: (topicId: string) => void;
  onBack: () => void;
}

export function QuizScreen({ topicId, pool, maxTries, onFinish, onCorrect, onWrong, onBack }: Props) {
  const begin = () => startRound(topicId, pool ? fromPool(pool) : undefined);
  const [round, setRound] = useState(begin);
  const question = round.questions[round.index];

  // Stops the voice when the question changes or the screen closes.
  useEffect(() => stopSpeaking, [round.index]);

  const blocked = maxTries > 0 && !round.solved && round.missed.length >= maxTries;

  const goNext = (from: typeof round) => {
    const next = nextQuestion(from);
    setRound(next);
    if (isFinished(next)) {
      playTone('fanfare');
      onFinish(next.score);
    }
  };

  const handleAnswer = (value: string) => {
    const next = answer(round, value);
    setRound(next);
    if (next.solved && !round.solved) {
      playTone('correct');
      onCorrect(topicId, next.score);
    } else if (next.missed.length > round.missed.length) {
      playTone('wrong');
      onWrong(topicId);
    }
  };

  if (isFinished(round) || !question) {
    return (
      <View style={styles.page}>
        <Text style={text.title}>
          ⭐ {round.score} out of {round.questions.length}
        </Text>
        <TapCard label="Play again" onPress={() => setRound(begin())}>
          <Text style={styles.action}>Play again</Text>
        </TapCard>
        <BackButton onPress={onBack} />
      </View>
    );
  }

  const spoken = [question.prompt, question.highlightText, question.subPrompt]
    .filter(Boolean)
    .join('. ');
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
      <TapCard label="Listen to the question" onPress={() => speak(spoken)}>
        <Text style={styles.action}>🔊 Listen</Text>
      </TapCard>
      {question.highlightText ? (
        <Text style={[styles.highlight, { color: question.highlightColor ?? colors.primary }]}>
          {question.highlightText}
        </Text>
      ) : null}
      {question.subPrompt ? <Text style={text.body}>{question.subPrompt}</Text> : null}

      <View style={styles.options}>
        {question.options.map((option) => {
          const isRight = round.solved && option.value === question.correctValue;
          const isWrongPick = round.missed.includes(option.value);
          return (
            <TapCard
              key={option.value}
              label={option.label || option.value}
              disabled={round.solved || isWrongPick || blocked}
              onPress={() => handleAnswer(option.value)}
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

      {blocked ? (
        <>
          <Text style={text.body} accessibilityLiveRegion="polite">
            Ask a grown-up to help with this one.
          </Text>
          <TapCard label="Skip this question" onPress={() => goNext({ ...round, solved: true })}>
            <Text style={styles.action}>Skip →</Text>
          </TapCard>
        </>
      ) : null}

      {!blocked && !round.solved && round.missed.length > 0 ? (
        <Text style={text.body} accessibilityLiveRegion="polite">
          Not quite. Try again!
        </Text>
      ) : null}

      {round.solved ? (
        <TapCard label="Next" onPress={() => goNext(round)}>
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

import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PIN_LENGTH } from '@kiyuv/shared';
import { cheer } from '../companion';
import { loadRound, saveRound } from '../savedRound';
import { answer, fromPool, isFinished, nextQuestion, startRound } from '../quiz';
import { codeOf, Pic } from '../Pic';
import { PICS } from '../pics';
import { playTone } from '../sounds';
import { speak, stopSpeaking } from '../speak';
import { BackButton, TapCard, colors, text } from '../ui';

interface Props {
  topicId: string;
  /** Topics a mixed challenge round draws from. */
  pool?: readonly string[];
  /** Wrong answers allowed per question, set by a parent. 0 means unlimited. */
  maxTries: number;
  /** Where this child's unfinished rounds are kept. */
  owner: string;
  name: string;
  /** Checks the parent PIN, so a grown-up can show the answer. */
  checkPin: (pin: string) => Promise<boolean>;
  /** Called when a round ends with its first-try score. */
  onFinish: (score: number) => void;
  /** Called once for each question answered correctly, with the round's score so far. */
  onCorrect: (topicId: string, roundScore: number) => void;
  onWrong: (topicId: string) => void;
  onBack: () => void;
}

export function QuizScreen({ topicId, pool, owner, name, checkPin, maxTries, onFinish, onCorrect, onWrong, onBack }: Props) {
  const begin = () => startRound(topicId, pool ? fromPool(pool) : undefined);
  const [round, setRound] = useState(() => loadRound(owner, topicId) ?? begin());
  const [run, setRun] = useState(0);
  const [helping, setHelping] = useState(false);

  useEffect(() => saveRound(owner, topicId, round), [owner, topicId, round]);
  const question = round.questions[round.index];

  // Stops the voice when the question changes or the screen closes.
  useEffect(() => stopSpeaking, [round.index]);

  const blocked = maxTries > 0 && !round.solved && round.missed.length >= maxTries;

  const goNext = (from: typeof round) => {
    const next = nextQuestion(from);
    setRound(next);
    setHelping(false);
    if (isFinished(next)) {
      playTone('fanfare');
      cheer(next.score >= 9 ? 'finish-great' : 'finish-ok', { name });
      onFinish(next.score);
    }
  };

  const handleAnswer = (value: string) => {
    const next = answer(round, value);
    setRound(next);
    if (next.solved && !round.solved) {
      const inARow = run + 1;
      setRun(inARow);
      playTone(inARow >= 5 ? 'streak' : 'correct');
      if (inARow === 3 || inARow === 5 || inARow === 10) cheer(`streak${inARow}` as const, { name });
      onCorrect(topicId, next.score);
    } else if (next.missed.length > round.missed.length) {
      setRun(0);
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
      {question.heroEmoji ? (
        <View style={styles.centre}>
          <Pic emoji={question.heroEmoji} size={110} />
        </View>
      ) : null}
      {question.visualEmojis ? (
        <View style={styles.visuals}>
          {question.visualEmojis.map((emoji, i) => (
            <Pic key={`${emoji}-${i}`} emoji={emoji} size={40} />
          ))}
        </View>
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
          const isRight = (round.solved || helping) && option.value === question.correctValue;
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
              {option.isLargeEmoji || PICS[codeOf(option.label)] !== undefined ? (
                <>
                  <Pic emoji={option.label} size={64} />
                  {isRight || isWrongPick ? <Text style={styles.option}>{isRight ? '✓' : '✗'}</Text> : null}
                </>
              ) : (
                <Text style={styles.option}>
                  {isRight ? '✓ ' : isWrongPick ? '✗ ' : ''}
                  {option.label}
                </Text>
              )}
            </TapCard>
          );
        })}
      </View>

      {blocked ? (
        <>
          <Text style={text.body} accessibilityLiveRegion="polite">
            {helping ? 'The right answer is marked.' : 'Ask a grown-up to help with this one.'}
          </Text>
          {!helping && <ParentHelp checkPin={checkPin} onUnlocked={() => setHelping(true)} />}
          <TapCard label="Skip this question" onPress={() => goNext({ ...round, solved: true })}>
            <Text style={styles.action}>{helping ? 'Next question →' : 'Skip →'}</Text>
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

function ParentHelp({ checkPin, onUnlocked }: { checkPin: Props['checkPin']; onUnlocked: () => void }) {
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState('');
  const submit = async () => {
    const ok = await checkPin(pin).catch(() => false);
    setPin('');
    if (ok) onUnlocked();
    else setMessage('That PIN did not work.');
  };
  return (
    <>
      <TextInput
        accessibilityLabel="Parent PIN"
        style={styles.pin}
        value={pin}
        onChangeText={(value) => setPin(value.replace(/\D/g, ''))}
        keyboardType="number-pad"
        secureTextEntry
        maxLength={PIN_LENGTH}
        placeholder="Parent PIN"
      />
      <TapCard label="Show the answer" disabled={pin.length !== PIN_LENGTH} onPress={() => void submit()}>
        <Text style={styles.action}>Show the answer</Text>
      </TapCard>
      {message ? <Text style={text.body}>{message}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  pin: { minHeight: 52, borderRadius: 18, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card, textAlign: 'center', fontSize: 20, color: colors.text },
  page: { padding: 16, gap: 14 },
  centre: { alignItems: 'center' },
  visuals: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  highlight: { fontSize: 40, fontWeight: '800', textAlign: 'center' },
  options: { gap: 10 },
  option: { fontSize: 22, fontWeight: '700', color: colors.text, textAlign: 'center' },
  swatch: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.border },
  right: { backgroundColor: colors.right },
  wrong: { backgroundColor: colors.wrong },
  action: { fontSize: 20, fontWeight: '800', color: colors.primary },
});

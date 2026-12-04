import {
  BADGES,
  CHALLENGE_ID,
  CHALLENGE_WIN,
  CURRICULUM,
  evaluateEarnedBadgeIds,
  levelOf,
  levelStatus,
  PASS_MARK,
  pathwayOf,
  pick,
  upNextTopics,
  type GeneratedQuestion,
} from '@kiyuv/content';
import { starsPerCorrectForTrack, type KidProfile } from '@kiyuv/shared';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { celebrate, cheer } from '../companion';
import { IconBook, IconCheck, IconFlame, IconPlay, IconRefresh, IconSpeaker, IconStar } from '../icons';
import { Mascot, type MascotMood } from '../Mascot';
import { setMusicInRound } from '../music';
import { codeOf, Pic } from '../Pic';
import { PICS } from '../pics';
import {
  answer,
  forgive,
  fromPool,
  isFinished,
  nextQuestion,
  ROUND_LENGTH,
  startRound,
  triesUsed,
  type Round,
} from '../quiz';
import { loadRound, saveRound } from '../savedRound';
import { playTone } from '../sounds';
import { speak, stopSpeaking } from '../speak';
import { BackButton, Btn, colors, fonts, Page, TapCard, text, useKidTheme } from '../ui';

const PRIMARY_PRAISES = ['Awesome!', 'Correct!', 'Great!', 'Bravo!', 'Brilliant!', 'Nice!', 'Wow!'] as const;
const EARLY_PRAISES = ['Yay!', 'Clever!', 'Woohoo!', 'Amazing!', 'Super!', 'Hooray!'] as const;
const NEXT_AFTER_MS = 1250;
const CLEAR_WRONG_MS = 900;

interface Props {
  profile: KidProfile;
  topicId: string;
  /** Topics a mixed challenge round draws from. */
  pool?: readonly string[];
  /** Where this child's unfinished rounds are kept. */
  storeKey: string;
  onCorrect: (topicId: string, roundScore: number) => void;
  onWrong: (topicId: string) => void;
  /** Called when a round ends. Returns the daily bonus stars it earned, if any. */
  onFinish: (score: number) => number;
  onExit: () => void;
  onPlayTopic: (topicId: string) => void;
  requirePin: (action: () => void) => void;
}

const speechFor = (q: GeneratedQuestion): string =>
  q.highlightText && q.highlightColor ? `Tap ${q.highlightText}!` : [q.subPrompt, q.prompt].filter(Boolean).join('. ');

export function QuizScreen(props: Props) {
  const { profile, topicId, pool, storeKey, onCorrect, onWrong, onFinish, onExit, onPlayTopic, requirePin } = props;
  const theme = useKidTheme();
  const pathway = pathwayOf(profile);
  const isEarly = pathway === 'early';
  const isChallenge = topicId === CHALLENGE_ID;
  const begin = () => startRound(topicId, pool ? fromPool(pool) : undefined);
  const [round, setRound] = useState<Round>(() => loadRound(storeKey, topicId) ?? begin());
  const [selected, setSelected] = useState<{ value: string; right: boolean } | null>(null);
  const maxTries = profile.maxTries ?? 0;
  const blocked = maxTries > 0 && !round.solved && triesUsed(round) >= maxTries;
  const [helping, setHelping] = useState(false);
  const [message, setMessage] = useState(() => (blocked ? 'You used all your tries. Please ask a parent to help!' : ''));
  const [bonus, setBonus] = useState(0);
  // Where the child stood when this round began, so the end screen can say "Level cleared!"
  const levelAtStart = useRef(levelStatus(pathway, profile.topics));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The timer that ends a round must see the progress as it is by then.
  const latest = useRef(profile);
  latest.current = profile;
  const finished = isFinished(round);
  const question = round.questions[round.index];

  // A question already answered is saved as the next one, so it never comes back.
  useEffect(() => saveRound(storeKey, topicId, round.solved ? nextQuestion(round) : round), [storeKey, topicId, round]);
  useEffect(() => stopSpeaking, [round.index]);
  useEffect(() => {
    setMusicInRound(true);
    return () => {
      setMusicInRound(false);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const restart = () => {
    setRound(begin());
    setSelected(null);
    setMessage('');
    setHelping(false);
    setBonus(0);
    levelAtStart.current = levelStatus(pathway, profile.topics);
  };

  const advance = (solved: Round) => {
    const next = nextQuestion(solved);
    setRound(next);
    setSelected(null);
    setMessage('');
    setHelping(false);
    if (!isFinished(next)) return;
    const earned = onFinish(next.score);
    setBonus(earned);
    if (next.score >= 9) {
      playTone('fanfare');
      celebrate();
    } else {
      playTone('fanfare');
      if (next.score >= 6) celebrate();
    }
    const now = levelStatus(pathway, latest.current.topics);
    const before = levelAtStart.current;
    const levelUp = now.allCleared ? !before.allCleared : now.current > before.current;
    const context = { name: profile.nickname };
    if (earned > 0) cheer('daily-done', context);
    else if (levelUp && !isChallenge) cheer('level-up', context);
    else cheer(next.score >= 9 ? 'finish-great' : 'finish-ok', context);
  };

  const choose = (value: string) => {
    if (!question || round.solved || blocked || selected?.right) return;
    const next = answer(round, value);
    if (timer.current) clearTimeout(timer.current);
    setRound(next);
    if (next.solved) {
      setSelected({ value, right: true });
      const earnedStars = starsPerCorrectForTrack(profile.track);
      const stars = profile.stars + earnedStars;
      const streak = profile.streak + 1;
      const had = new Set(evaluateEarnedBadgeIds({ stars: profile.stars, bestStreak: profile.bestStreak, topics: profile.topics }));
      const best = Math.max(profile.topics[topicId]?.b ?? 0, next.score);
      const badge = BADGES.find(
        (b) =>
          !had.has(b.id) &&
          evaluateEarnedBadgeIds({
            stars,
            bestStreak: Math.max(profile.bestStreak, streak),
            topics: isChallenge ? profile.topics : { ...profile.topics, [topicId]: { p: 1, c: 1, b: best, m: best >= ROUND_LENGTH } },
          }).includes(b.id),
      );
      onCorrect(topicId, next.score);
      playTone(streak >= 5 ? 'streak' : 'correct');
      if (streak === 3 || streak === 5 || streak === 10) cheer(`streak${streak}` as const, { name: profile.nickname });
      if (badge || stars % 25 === 0 || (streak >= 3 && streak % 3 === 0)) celebrate();
      const praise = round.missed.length === 0 ? pick(isEarly ? EARLY_PRAISES : PRIMARY_PRAISES) : 'You got it!';
      setMessage(
        badge
          ? `New badge: ${badge.emoji} ${badge.name}!`
          : `${praise}${streak >= 3 ? ` ${streak} in a row!` : ''} You earned ${earnedStars} ${earnedStars === 1 ? 'star' : 'stars'}.`,
      );
      timer.current = setTimeout(() => advance(next), NEXT_AFTER_MS);
      return;
    }
    setSelected({ value, right: false });
    onWrong(topicId);
    playTone('wrong');
    if (maxTries > 0 && triesUsed(next) >= maxTries) {
      setMessage('You used all your tries. Please ask a parent to help!');
      return;
    }
    const left = maxTries > 0 ? maxTries - triesUsed(next) : 0;
    const leftText = left > 0 ? ` ${left} ${left === 1 ? 'try' : 'tries'} left.` : '';
    const chosen = question.options.find((o) => o.value === value)?.label;
    setMessage(
      (chosen && chosen.length <= 20 ? `${chosen} is not right. Try again!` : isEarly ? 'Oopsie! Try again!' : 'Not quite. Try again!') +
        leftText,
    );
    timer.current = setTimeout(() => setSelected(null), CLEAR_WRONG_MS);
  };

  if (finished || !question) {
    const score = round.score;
    const medal = score >= 9 ? '🏆' : score >= 7 ? '🥇' : score >= 5 ? '🥈' : '🥉';
    const verdict = isChallenge
      ? score >= CHALLENGE_WIN
        ? 'Challenge won! You are a champion.'
        : `Good try! Get ${CHALLENGE_WIN} or more right first time to win the challenge.`
      : score >= 9
        ? 'Mastered! Brilliant work.'
        : score >= PASS_MARK
          ? 'Topic cleared! Play again to score even higher.'
          : `Good try! Get ${PASS_MARK} or more right first time to clear this topic.`;
    const now = levelStatus(pathway, profile.topics);
    const before = levelAtStart.current;
    const levelUp = now.allCleared
      ? !before.allCleared
        ? 'You cleared all 10 levels!'
        : ''
      : now.current > before.current
        ? `Level ${before.current} cleared! Level ${now.current} is open.`
        : '';
    const upNext = upNextTopics(pathway, profile.topics, topicId, 2).flatMap((id) => {
      for (const subject of CURRICULUM[pathway].subjects) {
        const found = subject.topics.find((t) => t.id === id);
        if (found) return [{ id, name: found.name, emoji: subject.emoji, level: levelOf(pathway, id) }];
      }
      return [];
    });
    return (
      <Page>
        <View style={styles.centre}>
          <Mascot mood={score >= PASS_MARK ? 'cheer' : 'happy'} size={140} />
          <Text style={styles.medal}>{medal}</Text>
        </View>
        <Text style={text.title}>Great practice, {profile.nickname}!</Text>
        <Text style={[styles.score, { color: theme.hex }]}>
          {score} / {ROUND_LENGTH}
        </Text>
        <Text style={text.body}>{verdict}</Text>
        {levelUp ? <Text style={text.body}>🎉 {levelUp}</Text> : null}
        {bonus > 0 ? <Text style={text.body}>🎁 Daily challenge done! +{bonus} bonus stars</Text> : null}
        {upNext.length > 0 && <Text style={text.heading}>Next up</Text>}
        {upNext.map((t) => (
          <TapCard key={t.id} label={t.name} silent onPress={() => onPlayTopic(t.id)} style={styles.row}>
            <Pic emoji={t.emoji} size={40} />
            <View style={styles.flex}>
              <Text style={text.sub}>{t.name}</Text>
              <Text style={text.hint}>Level {t.level}</Text>
            </View>
            <IconPlay size={24} />
          </TapCard>
        ))}
        <Btn label="Play again" big silent icon={<IconRefresh size={22} color="#ffffff" />} onPress={restart} />
        <Btn label="Back to topics" kind="secondary" big icon={<IconBook size={22} />} onPress={onExit} />
      </Page>
    );
  }

  const mood: MascotMood = selected ? (selected.right ? (profile.streak >= 3 ? 'excited' : 'cheer') : 'oops') : 'think';
  const answerLabel = question.options.find((o) => o.value === question.correctValue)?.label ?? question.correctValue;
  const wide = question.options.some((o) => !o.colorHex && !o.isLargeEmoji && o.label.length > 8);
  return (
    <Page>
      <View style={styles.top}>
        <BackButton label="Topics" onPress={onExit} />
        <View style={styles.pills}>
          <View style={styles.pill}>
            <IconStar size={18} color="#b45309" />
            <Text style={text.strong}>{profile.stars}</Text>
          </View>
          <View style={styles.pill}>
            <IconCheck size={18} color="#047857" />
            <Text style={text.strong}>{round.score}</Text>
          </View>
          <View style={styles.pill}>
            <IconFlame size={18} color="#c2410c" />
            <Text style={text.strong}>{profile.streak}</Text>
          </View>
        </View>
      </View>
      <View style={styles.dots} accessibilityLabel={`Question ${round.index + 1} of ${ROUND_LENGTH}`}>
        {round.questions.map((_, i) => (
          <View
            key={i}
            style={[styles.dot, i < round.index && { backgroundColor: theme.hex }, i === round.index && { backgroundColor: theme.accent, transform: [{ scale: 1.35 }] }]}
          />
        ))}
      </View>
      <View style={[styles.card, { borderColor: theme.accent }]}>
        <Mascot mood={mood} size={isEarly ? 96 : 76} />
        {question.subPrompt ? <Text style={text.body}>{question.subPrompt}</Text> : null}
        {question.highlightText && question.highlightColor ? (
          <Text style={text.title}>
            Tap <Text style={{ color: question.highlightColor }}>{question.highlightText}</Text>!
          </Text>
        ) : (
          <Text style={[text.title, topicId.startsWith('y-spell') && styles.spaced]}>{question.prompt}</Text>
        )}
        <Btn label="Listen" kind="secondary" small silent icon={<IconSpeaker size={22} />} onPress={() => speak(speechFor(question))} />
        {question.heroEmoji ? <Pic emoji={question.heroEmoji} size={110} /> : null}
        {question.visualEmojis ? (
          <View style={styles.visuals}>
            {question.visualEmojis.map((emoji, i) => (
              <Pic key={`${emoji}-${i}`} emoji={emoji} size={40} />
            ))}
          </View>
        ) : null}
        {question.hint ? <Text style={text.hint}>Hint: {question.hint}</Text> : null}
      </View>

      <View style={styles.options}>
        {question.options.map((option) => {
          const right = (helping && option.value === question.correctValue) || (selected?.right && selected.value === option.value);
          const wrong = !!selected && !selected.right && selected.value === option.value;
          const picture = !option.colorHex && (option.isLargeEmoji || PICS[codeOf(option.label)] !== undefined);
          return (
            <TapCard
              key={option.value}
              label={option.label || option.value}
              silent
              disabled={blocked}
              onPress={() => choose(option.value)}
              style={[
                wide ? styles.wideOption : styles.option,
                option.colorHex ? { backgroundColor: option.colorHex, borderColor: right ? '#047857' : wrong ? colors.danger : 'rgba(0,0,0,0.15)', borderWidth: right || wrong ? 6 : 2 } : null,
                !option.colorHex && right ? styles.right : null,
                !option.colorHex && wrong ? styles.wrong : null,
              ]}
            >
              {option.colorHex ? (
                <Text style={styles.mark}>{right ? '✓' : wrong ? '✗' : ' '}</Text>
              ) : picture ? (
                <>
                  <Pic emoji={option.label} size={64} />
                  {right || wrong ? <Text style={text.strong}>{right ? '✓' : '✗'}</Text> : null}
                </>
              ) : (
                <Text style={[styles.answer, option.label.length > 14 && styles.answerLong]}>
                  {right ? '✓ ' : wrong ? '✗ ' : ''}
                  {option.label}
                </Text>
              )}
            </TapCard>
          );
        })}
      </View>

      {(blocked || helping) && (
        <View style={styles.card}>
          {!helping ? (
            <>
              <Text style={text.body}>You used all your tries. Please ask a parent to help you.</Text>
              <Btn label="Parent help" big onPress={() => requirePin(() => setHelping(true))} />
            </>
          ) : (
            <>
              <Text style={text.body}>
                Parent: the answer is {answerLabel}. Please help {profile.nickname} understand it, then let them try again.
              </Text>
              <Btn
                label={`Let ${profile.nickname} try again`}
                big
                onPress={() => {
                  setRound(forgive(round));
                  setHelping(false);
                  setSelected(null);
                  setMessage('Try again. You can do it!');
                }}
              />
            </>
          )}
        </View>
      )}
      <Text style={text.body} accessibilityLiveRegion="polite">
        {message}
      </Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centre: { alignItems: 'center' },
  row: { flexDirection: 'row', justifyContent: 'flex-start', gap: 12 },
  medal: { fontSize: 56 },
  score: { fontFamily: fonts.display, fontSize: 52, textAlign: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pills: { flexDirection: 'row', gap: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.border },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.border },
  card: { alignItems: 'center', gap: 10, padding: 16, borderRadius: 30, borderWidth: 3, borderColor: colors.border, backgroundColor: colors.card },
  spaced: { letterSpacing: 6 },
  visuals: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  option: { width: '46%', minHeight: 84 },
  wideOption: { width: '100%', minHeight: 64 },
  answer: { fontFamily: fonts.display, fontSize: 28, color: colors.text, textAlign: 'center' },
  answerLong: { fontSize: 20 },
  mark: { fontSize: 32, fontWeight: '800', color: '#ffffff' },
  right: { backgroundColor: colors.right, borderColor: '#047857' },
  wrong: { backgroundColor: colors.wrong, borderColor: colors.danger },
});

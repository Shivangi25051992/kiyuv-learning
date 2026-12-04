import {
  CHALLENGE_ID,
  CHALLENGE_WIN,
  COURSES_PAGE_ID,
  coursesForChild,
  freeCourseCount,
  LEVEL_COUNT,
  levelStatus,
  PASS_MARK,
  pathwayOf,
} from '@kiyuv/content';
import { FAV_COLOR_THEMES, type KidProfile } from '@kiyuv/shared';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FEELINGS, GROWN_UP_LINE, replyFor, type Feeling } from '../../../client/src/features/feelings/feelings';
import {
  answeredToday,
  feelingsEnabled,
  feelingToday,
  saveFeeling,
} from '../../../client/src/features/feelings/feelingsState';
import { HABITS_PAGE_ID } from '../../../client/src/features/habits/habits';
import { DAILY_BONUS_STARS, todaysDaily } from '../../../client/src/features/learn/dailyChallenge';
import { dayStreakOf, isDailyDone, loadDaily } from '../../../client/src/features/learn/dailyState';
import {
  buildPath,
  challengeProgress,
  recommend,
  upNext,
  type LevelStop,
} from '../../../client/src/features/learn/learnPath';
import { themeOfLevel } from '../../../client/src/features/learn/levelThemes';
import { SUBJECTS_PAGE_ID } from '../../../client/src/features/learn/pages';
import { rankOf } from '../../../client/src/features/learn/rank';
import { PLAY_TIME_ID } from '../../../client/src/features/toddler/playTime';
import { WARDROBE_PAGE_ID } from '../../../client/src/features/wardrobe/looks';
import { cheer } from '../companion';
import { IconCheck, IconFlame, IconLock, IconPlay, IconTrophy } from '../icons';
import { Mascot } from '../Mascot';
import { Pic } from '../Pic';
import { loadRound } from '../savedRound';
import { Btn, colors, fonts, Page, TapCard, text } from '../ui';

interface Props {
  profile: KidProfile;
  /** Where this child's on-device notes are kept. */
  storeKey: string;
  onStart: (id: string) => void;
}

/** Kiyu says hello once each time the app is opened. */
let greeted = false;

interface ExtraProps {
  emoji: string;
  title: string;
  line: string;
  action: string;
  tone: string;
  onPress: () => void;
}

/** A card with a picture, a title, a line of plain words and one clear action. */
function ExtraCard({ emoji, title, line, action, tone, onPress }: ExtraProps) {
  return (
    <TapCard label={`${title}. ${line}`} silent onPress={onPress} style={styles.row}>
      <Pic emoji={emoji} size={44} />
      <View style={styles.flex}>
        <Text style={text.sub}>{title}</Text>
        <Text style={text.hint}>{line}</Text>
      </View>
      <Text style={[styles.go, { color: tone }]}>{action}</Text>
    </TapCard>
  );
}

/** Who is learning and how far they have come. */
function Banner({ profile, days }: { profile: KidProfile; days: number }) {
  const theme = FAV_COLOR_THEMES[profile.favColor];
  const rank = rankOf(profile.stars);
  const status = levelStatus(pathwayOf(profile), profile.topics);
  const mastered = Object.values(profile.topics).filter((t) => t.b >= 10 || t.m).length;
  const where =
    pathwayOf(profile) === 'tots'
      ? 'Play time'
      : status.allCleared
        ? `All ${LEVEL_COUNT} levels cleared`
        : `Level ${status.current} of ${LEVEL_COUNT} · ${themeOfLevel(status.current).name}`;
  return (
    <View style={[styles.banner, { backgroundColor: theme.hex }]}>
      <View style={styles.line}>
        <View style={styles.avatar}>
          <Pic emoji={profile.avatar} size={44} />
        </View>
        <View style={styles.flex}>
          <Text style={[text.heading, styles.white]}>{profile.nickname}</Text>
          <Text style={[text.hint, styles.white]}>
            Age {profile.age} · {where}
          </Text>
        </View>
      </View>
      <View style={styles.chips}>
        <View style={styles.chip}>
          <Pic emoji={rank.emoji} size={20} />
          <Text style={text.strong}>{rank.name}</Text>
        </View>
        <View style={styles.chip}>
          <IconFlame size={18} color="#c2410c" />
          <Text style={text.strong}>
            {days} {days === 1 ? 'day' : 'days'}
          </Text>
        </View>
        <View style={styles.chip}>
          <IconTrophy size={18} />
          <Text style={text.strong}>{mastered} mastered</Text>
        </View>
      </View>
      <View style={styles.line}>
        <Text style={[text.hint, styles.white, styles.flex]}>{rank.maxed ? 'Top rank!' : `Next rank: ${rank.next}`}</Text>
        <Text style={[text.hint, styles.white]}>{rank.maxed ? `${profile.stars} ⭐` : `${rank.into}/${rank.need} ⭐`}</Text>
      </View>
      <View style={styles.xp}>
        <View style={[styles.xpFill, { width: `${rank.pct}%` }]} />
      </View>
    </View>
  );
}

function FeelingsCard({ name, storeKey, onBreathe }: { name: string; storeKey: string; onBreathe: () => void }) {
  const [chosen, setChosen] = useState<Feeling | null>(null);
  const [hidden, setHidden] = useState(() => !feelingsEnabled() || answeredToday(storeKey));
  if (hidden && !chosen) return null;
  if (chosen) {
    return (
      <View style={styles.card}>
        <View style={styles.centre}>
          <Mascot mood={chosen.kiyu} size={72} />
        </View>
        <Text style={text.body}>{replyFor(chosen, name)}</Text>
        {chosen.big && <Text style={text.body}>{GROWN_UP_LINE}</Text>}
        {chosen.big && <Btn label="Breathe with Kiyu" silent onPress={onBreathe} />}
        <Btn label="Thanks, Kiyu" kind="secondary" silent onPress={() => setChosen(null)} />
      </View>
    );
  }
  const answer = (feeling: Feeling | null) => {
    saveFeeling(storeKey, feeling?.key ?? 'skip');
    setChosen(feeling);
    setHidden(true);
  };
  return (
    <View style={styles.card}>
      <Text style={[text.heading, styles.centreText]}>How are you feeling today?</Text>
      <View style={styles.faces}>
        {FEELINGS.map((f) => (
          <TapCard key={f.key} label={f.label} silent onPress={() => answer(f)} style={styles.face}>
            <Pic emoji={f.emoji} size={40} />
            <Text style={text.hint}>{f.label}</Text>
          </TapCard>
        ))}
      </View>
      <Btn label="Not now" kind="link" silent onPress={() => answer(null)} />
    </View>
  );
}

function levelStatusText(stop: LevelStop): string {
  if (stop.state === 'done') return 'All done';
  if (stop.state === 'now') return `${stop.cleared} of ${stop.topics.length} cleared`;
  if (stop.state === 'open') return `${stop.topics.filter((t) => t.state !== 'locked').length} open`;
  return 'Locked';
}

/** Ten places, one per level. The level being worked on is open. Tap any level to peek inside. */
function AdventureMap({ profile, storeKey, onStart }: Props) {
  const path = buildPath(profile);
  const [openLevel, setOpenLevel] = useState<number | null>(() => path.find((s) => s.state === 'now')?.level ?? null);
  return (
    <View style={styles.stack}>
      {path.map((stop) => {
        const theme = themeOfLevel(stop.level);
        const expanded = openLevel === stop.level;
        const status = levelStatusText(stop);
        return (
          <View key={stop.level} style={[styles.level, { borderColor: theme.color }, stop.state === 'locked' && styles.dim]}>
            <TapCard
              label={`Level ${stop.level}, ${theme.name}. ${status}.`}
              onPress={() => setOpenLevel(expanded ? null : stop.level)}
              style={[styles.row, styles.flat]}
            >
              <View style={[styles.node, { backgroundColor: theme.color }]}>
                {stop.state === 'done' ? (
                  <IconCheck color="#ffffff" />
                ) : stop.state === 'locked' ? (
                  <IconLock size={20} color="#ffffff" />
                ) : (
                  <Text style={[text.sub, styles.white]}>{stop.level}</Text>
                )}
              </View>
              <View style={styles.flex}>
                <Text style={text.sub}>Level {stop.level}</Text>
                {stop.state === 'now' && <Text style={[styles.go, { color: theme.color }]}>You are here</Text>}
                <View style={styles.line}>
                  <Pic emoji={theme.emoji} size={18} />
                  <Text style={[text.hint, styles.flex]}>
                    {theme.name} · {status}
                  </Text>
                </View>
              </View>
              <Text style={text.sub}>{expanded ? '▲' : '▼'}</Text>
            </TapCard>
            {expanded && (
              <View style={styles.topics}>
                {stop.state === 'locked' && stop.level > 1 && (
                  <Text style={text.hint}>Finish Level {stop.level - 1} to unlock this place.</Text>
                )}
                {stop.state === 'open' && <Text style={text.hint}>Clear the topic before it to open the next one.</Text>}
                {stop.topics.map((topic) => {
                  const locked = topic.state === 'locked';
                  const saved = locked ? null : loadRound(storeKey, topic.id);
                  const action = saved
                    ? `Continue · Q${saved.index + 1}`
                    : topic.state === 'cleared'
                      ? 'Replay'
                      : topic.best > 0
                        ? 'Try again'
                        : 'Play';
                  return (
                    <TapCard
                      key={topic.id}
                      label={`${topic.name}. ${locked ? 'Locked' : action}`}
                      disabled={locked}
                      silent
                      onPress={() => onStart(topic.id)}
                      style={styles.row}
                    >
                      {topic.state === 'cleared' ? (
                        <IconCheck size={20} color="#047857" />
                      ) : locked ? (
                        <IconLock size={18} color={colors.muted} />
                      ) : (
                        <IconPlay size={18} color={theme.color} />
                      )}
                      <View style={styles.flex}>
                        <Text style={text.strong}>{topic.name}</Text>
                        <Text style={text.hint}>
                          {locked ? topic.subject : `${topic.subject} · ${topic.best > 0 ? `Best ${topic.best}/10` : 'New'}`}
                        </Text>
                      </View>
                      {!locked && <Text style={[styles.go, { color: theme.color }]}>{action}</Text>}
                    </TapCard>
                  );
                })}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

/** The Learn tab: one clear next step, the adventure path, then challenges and extras. */
export function LearnHome({ profile, storeKey, onStart }: Props) {
  const [now] = useState(() => new Date());
  const [daily] = useState(() => todaysDaily(storeKey, profile, now));
  const [how, setHow] = useState(false);
  const dayState = loadDaily(storeKey);
  const days = dayStreakOf(dayState, now);
  const nickname = profile.nickname;
  useEffect(() => {
    if (greeted) return;
    greeted = true;
    cheer('greet', { name: nickname, days, feeling: feelingToday(storeKey) ?? undefined });
  }, [nickname, days, storeKey]);

  const pathway = pathwayOf(profile);
  const theme = themeOfLevel(levelStatus(pathway, profile.topics).current);
  const next = upNext(profile);
  const recs = recommend(profile, daily?.id);
  const challenge = challengeProgress(profile);
  const saved = next ? loadRound(storeKey, next.id) : null;
  const courses = coursesForChild(profile);
  const wardrobe = (
    <ExtraCard emoji="🌟" title="Kiyu's wardrobe" line="Earn stars to unlock a new look for Kiyu." action="Dress up" tone="#b45309" onPress={() => onStart(WARDROBE_PAGE_ID)} />
  );

  // Ages 2 and 3 play. There are no levels, scores or questions to read.
  if (pathway === 'tots') {
    return (
      <Page>
        <TapCard label="Play time. Tap, pop and play" silent onPress={() => onStart(PLAY_TIME_ID)} style={[styles.row, styles.playtime]}>
          <Pic emoji="🎈" size={48} />
          <View style={styles.flex}>
            <Text style={[text.sub, styles.white]}>Play time</Text>
            <Text style={[text.hint, styles.white]}>Tap, pop and play</Text>
          </View>
          <IconPlay size={28} color="#ffffff" />
        </TapCard>
        <Banner profile={profile} days={days} />
        <Text style={text.heading}>More to do</Text>
        {courses.length > 0 && (
          <ExtraCard emoji="🖼️" title="Look and pick" line="Little picture games. Listen, then tap the right picture." action="Open" tone="#4c1d95" onPress={() => onStart(COURSES_PAGE_ID)} />
        )}
        {wardrobe}
      </Page>
    );
  }

  const day = now.toLocaleDateString('en-US', { weekday: 'short' });
  const left = challenge.need - challenge.have;
  return (
    <Page>
      <Banner profile={profile} days={days} />
      <View style={[styles.upnext, { backgroundColor: theme.color }]}>
        <View style={styles.line}>
          <View style={styles.flex}>
            <Text style={[styles.eyebrow, styles.white]}>{next ? 'Up next' : 'Amazing!'}</Text>
            <Text style={[text.heading, styles.white]}>{next ? next.name : 'You cleared all 10 levels!'}</Text>
            <Text style={[text.hint, styles.white]}>
              {next
                ? `${next.subject}. Get ${PASS_MARK} or more right first time to clear it and open the next topic.`
                : 'Keep your skills sharp: try a Mixed Challenge or a bonus course, or replay any topic for a higher score.'}
            </Text>
          </View>
          <Mascot mood="cheer" size={80} />
        </View>
        {next && (
          <Btn
            label={saved ? `Continue · Question ${saved.index + 1}` : next.best > 0 ? 'Try again' : 'Play'}
            kind="secondary"
            big
            silent
            icon={<IconPlay size={22} color={theme.color} />}
            onPress={() => onStart(next.id)}
          />
        )}
      </View>

      <FeelingsCard name={nickname} storeKey={storeKey} onBreathe={() => onStart('habit-breathe')} />

      {daily &&
        (isDailyDone(dayState, now) ? (
          <View style={[styles.card, styles.line]}>
            <IconCheck size={30} color="#047857" />
            <View style={styles.flex}>
              <Text style={text.hint}>Daily challenge · {day}</Text>
              <Text style={text.sub}>Done for today!</Text>
              <Text style={text.hint}>Come back tomorrow for a new one.</Text>
            </View>
            <IconFlame size={28} color="#c2410c" />
          </View>
        ) : (
          <TapCard label={`Daily challenge: ${daily.name}`} silent onPress={() => onStart(daily.id)} style={[styles.row, styles.daily]}>
            <Pic emoji="🎁" size={44} />
            <View style={styles.flex}>
              <Text style={text.hint}>Daily challenge · {day}</Text>
              <Text style={text.sub}>{daily.name}</Text>
              <Text style={text.hint}>
                {daily.subject} · {PASS_MARK}+ right first time for {DAILY_BONUS_STARS} bonus stars
              </Text>
            </View>
            <IconPlay size={22} />
          </TapCard>
        ))}

      {recs.length > 0 && (
        <View style={styles.stack}>
          <Text style={text.heading}>Recommended for you</Text>
          {recs.map((r) => (
            <TapCard key={r.kind + r.id} label={r.title} silent onPress={() => onStart(r.id)} style={styles.row}>
              <Pic emoji={r.emoji} size={36} />
              <View style={styles.flex}>
                <Text style={text.sub}>{r.title}</Text>
                <Text style={text.hint}>{r.reason}</Text>
              </View>
              <IconPlay size={22} />
            </TapCard>
          ))}
        </View>
      )}

      <View style={styles.card}>
        <Btn label={`How does this work? ${how ? '▲' : '▼'}`} kind="link" onPress={() => setHow(!how)} />
        {how && (
          <>
            <Text style={text.plain}>1. Tap Play on your next topic and answer 10 questions.</Text>
            <Text style={text.plain}>2. Get {PASS_MARK} or more right to clear it. The next topic opens.</Text>
            <Text style={text.plain}>3. Clear every topic in a level to finish that place and walk on to the next one.</Text>
          </>
        )}
      </View>

      <Text style={text.heading}>Your adventure</Text>
      <AdventureMap profile={profile} storeKey={storeKey} onStart={onStart} />

      <Text style={text.heading}>Challenges and extras</Text>
      {challenge.unlocked ? (
        <ExtraCard emoji="🏅" title="Mixed Challenge" line={`10 mixed questions from topics you cleared. Get ${CHALLENGE_WIN} or more right first time to win!`} action="Play" tone="#b3350a" onPress={() => onStart(CHALLENGE_ID)} />
      ) : (
        <View style={[styles.card, styles.line, styles.dim]}>
          <Pic emoji="🏅" size={44} />
          <View style={styles.flex}>
            <Text style={text.sub}>🔒 Mixed Challenge</Text>
            <Text style={text.hint}>
              10 mixed questions from topics you cleared. Clear {left} more {left === 1 ? 'topic' : 'topics'} to unlock it.
            </Text>
            <View style={styles.meter}>
              <View style={[styles.meterFill, { width: `${(challenge.have / challenge.need) * 100}%` }]} />
            </View>
            <Text style={text.hint}>
              {challenge.have} of {challenge.need} cleared
            </Text>
          </View>
        </View>
      )}
      {courses.length > 0 && (
        <ExtraCard emoji="📚" title="Bonus courses" line={`${courses.length} extra courses, ${freeCourseCount(courses)} free. Space, animals and more.`} action="See all" tone="#4c1d95" onPress={() => onStart(COURSES_PAGE_ID)} />
      )}
      {pathway === 'early' && (
        <ExtraCard emoji="🎈" title="Play time" line="Tap, pop and play. No questions." action="Open" tone="#ad1457" onPress={() => onStart(PLAY_TIME_ID)} />
      )}
      <ExtraCard emoji="🧼" title="Good habits" line="Wash hands, eat well, cross safely, recycle and grow a plant." action="Try" tone="#0f7a4f" onPress={() => onStart(HABITS_PAGE_ID)} />
      {wardrobe}
      <ExtraCard emoji="🔢" title="Browse by subject" line="See every topic grouped by subject." action="Browse" tone="#0277bd" onPress={() => onStart(SUBJECTS_PAGE_ID)} />
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stack: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  centre: { alignItems: 'center' },
  centreText: { textAlign: 'center' },
  white: { color: '#ffffff' },
  go: { fontFamily: fonts.bold, fontSize: 15 },
  playtime: { backgroundColor: '#ad1457', borderColor: 'rgba(0,0,0,0.15)' },
  banner: { gap: 10, padding: 16, borderRadius: 30 },
  avatar: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#ffffff' },
  xp: { height: 12, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.25)', overflow: 'hidden' },
  xpFill: { height: 12, backgroundColor: '#ffd54a' },
  upnext: { gap: 12, padding: 16, borderRadius: 30 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 },
  card: { gap: 10, padding: 14, borderRadius: 22, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  face: { width: '30%', padding: 8 },
  daily: { backgroundColor: '#fff4cc', borderColor: '#f5b700' },
  level: { borderRadius: 22, borderWidth: 3, backgroundColor: colors.card, overflow: 'hidden' },
  flat: { borderWidth: 0, borderBottomWidth: 0, borderRadius: 0 },
  node: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  topics: { gap: 8, padding: 10 },
  dim: { opacity: 0.65 },
  meter: { height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: 'hidden', marginVertical: 4 },
  meterFill: { height: 10, backgroundColor: '#b3350a' },
});

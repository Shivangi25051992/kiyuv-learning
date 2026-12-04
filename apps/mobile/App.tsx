import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka';
import { Nunito_600SemiBold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { CHALLENGE_ID, challengePool, COURSES_PAGE_ID, isCourseId, pathwayOf } from '@kiyuv/content';
import { FAV_COLOR_THEMES, IDLE_PICKER_TIMEOUT_MS, type KidId } from '@kiyuv/shared';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import type { User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  clearDeviceUnlock,
  isDeviceStillUnlocked,
  markDeviceUnlocked,
} from '../client/src/features/auth/deviceUnlock';
import {
  HABITS_PAGE_ID,
  isHabitActivity,
  isHabitScreen,
} from '../client/src/features/habits/habits';
import { DAILY_BONUS_STARS, dailyRunFor } from '../client/src/features/learn/dailyChallenge';
import { markActiveToday, markDailyDone } from '../client/src/features/learn/dailyState';
import { SUBJECTS_PAGE_ID } from '../client/src/features/learn/pages';
import { isPlayActivity, isPlayScreen, PLAY_TIME_ID } from '../client/src/features/toddler/playTime';
import { WARDROBE_PAGE_ID } from '../client/src/features/wardrobe/looks';
import { addChild, removeChild, signOutParent, updateChild, watchParent, type ChildInput } from './src/account';
import type { CloudKid } from './src/cloudKid';
import { Companion } from './src/companion';
import { getActiveKidForDevice, loadFamily, setActiveKidForDevice, toProfile } from './src/family';
import { IconBook, IconGame, IconGroup, IconTrophy } from './src/icons';
import { Mascot } from './src/Mascot';
import { followAppState, setMusicUnlocked } from './src/music';
import { isPinFreshForParentAction, refreshPinConfigured } from './src/pin';
import type { Progress } from './src/progress';
import { CoursesScreen } from './src/screens/CoursesScreen';
import { GroupsScreen } from './src/screens/GroupsScreen';
import { HabitsScreen } from './src/screens/HabitsScreen';
import { LearnHome } from './src/screens/LearnHome';
import { LoginScreen } from './src/screens/LoginScreen';
import { OnboardingForm } from './src/screens/OnboardingForm';
import { ParentArea } from './src/screens/ParentArea';
import { PinPrompt } from './src/screens/PinPrompt';
import { PlayScreen } from './src/screens/PlayScreen';
import { PlayTab } from './src/screens/PlayTab';
import { ProfilePicker } from './src/screens/ProfilePicker';
import { QuizScreen } from './src/screens/QuizScreen';
import { StoriesScreen } from './src/screens/StoriesScreen';
import { SubjectsView } from './src/screens/SubjectsView';
import { TopBar } from './src/screens/TopBar';
import { TrophiesScreen } from './src/screens/TrophiesScreen';
import { WardrobeScreen } from './src/screens/WardrobeScreen';
import { prepareStorage } from './src/storage';
import { colors, fonts, KidTheme, PageTop, TapCard, text } from './src/ui';
import { useProgress } from './src/useProgress';

const PASS_SCORE = 7;
const STORIES_ID = 'app-stories';

type ScreenMode = 'picker' | 'onboarding' | 'app';
type Tab = 'curriculum' | 'games' | 'groups' | 'leader';

const TABS = [
  { id: 'curriculum', label: 'Learn', Icon: IconBook },
  { id: 'games', label: 'Play', Icon: IconGame },
  { id: 'groups', label: 'Groups', Icon: IconGroup },
  { id: 'leader', label: 'Trophies', Icon: IconTrophy },
] as const;

/** Where leaving a round goes: a bonus course returns to the course list, the rest to the topic list. */
const backTarget = (current: string | null): string | null => {
  if (current && isCourseId(current)) return COURSES_PAGE_ID;
  if (current && isPlayActivity(current)) return PLAY_TIME_ID;
  if (current && isHabitActivity(current)) return HABITS_PAGE_ID;
  return null;
};

export default function App() {
  const [stored, setStored] = useState(false);
  const [fontsLoaded, fontError] = useFonts({ Fredoka_600SemiBold, Nunito_600SemiBold, Nunito_800ExtraBold });

  useEffect(() => {
    void prepareStorage().finally(() => setStored(true));
    return followAppState();
  }, []);

  const ready = stored && (fontsLoaded || fontError !== null);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.app}>
        <StatusBar style="dark" />
        {ready ? <Family /> : <Splash />}
        {ready ? <Companion /> : null}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Splash() {
  return (
    <View style={styles.splash}>
      <Mascot mood="happy" size={132} />
      <Text style={styles.splashTitle}>Kiyuv Learning</Text>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

/** The same flow as the website: parent sign-in and PIN, "Who's learning?", then the app. */
function Family() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [kids, setKids] = useState<CloudKid[]>([]);
  /** Progress newer than the loaded list, by child. */
  const [latest, setLatest] = useState<Record<string, Progress>>({});
  const [activeKidId, setActiveKidId] = useState<KidId | null>(null);
  const [mode, setMode] = useState<ScreenMode>('picker');
  const [editing, setEditing] = useState<CloudKid | null>(null);
  const [tab, setTab] = useState<Tab>('curriculum');
  const [topicId, setTopicId] = useState<string | null>(null);
  const [pending, setPending] = useState<{ act: () => void } | null>(null);
  const [parentOpen, setParentOpen] = useState(false);
  const [problem, setProblem] = useState('');
  const lastTouch = useRef(Date.now());

  const activeKid = kids.find((k) => k.kidId === activeKidId) ?? kids[0] ?? null;
  const pathway = pathwayOf({ age: activeKid?.age ?? 6 });
  const { progress, addCorrect, addWrong, addBonus } = useProgress(pathway, mode === 'app' ? activeKid : null);

  useEffect(() => {
    if (mode === 'app' && activeKid && progress) {
      setLatest((all) => (all[activeKid.owner] === progress ? all : { ...all, [activeKid.owner]: progress }));
    }
  }, [mode, activeKid, progress]);

  const profiles = kids.map((k) => toProfile(k, latest[k.owner] ?? k.progress));
  const shownKids = kids.map((k) => ({ ...k, progress: latest[k.owner] ?? k.progress }));
  const profile =
    activeKid && progress ? toProfile(activeKid, progress) : (profiles.find((p) => p.kidId === activeKid?.kidId) ?? null);
  const theme = FAV_COLOR_THEMES[(mode === 'app' ? activeKid?.favColor : undefined) ?? 'blue'];

  const reload = useCallback(async (uid: string) => {
    const list = await loadFamily(uid);
    setLatest({});
    setKids(list);
    return list;
  }, []);

  const unlockedBy = useCallback(
    async (next: User, fromLogin: boolean) => {
      setProblem('');
      try {
        const list = await reload(next.uid);
        // Remember this unlock for 12 hours, so reopening does not ask for the PIN again.
        if (fromLogin) markDeviceUnlocked(next.uid);
        const remembered = getActiveKidForDevice(next.uid);
        setActiveKidId(remembered);
        setTopicId(null);
        setTab('curriculum');
        setEditing(null);
        if (list.length === 0) setMode('onboarding');
        else if (list.length === 1 && list[0]!.kidId === remembered) setMode('app');
        else setMode('picker');
        setUnlocked(true);
      } catch {
        setProblem('Cannot reach the server. Check your connection and try again.');
      }
    },
    [reload],
  );

  useEffect(
    () =>
      watchParent((next) => {
        setUser(next);
        setAuthReady(true);
        if (!next) {
          setUnlocked(false);
          setResuming(false);
          setKids([]);
          setLatest({});
          setActiveKidId(null);
          setParentOpen(false);
          setPending(null);
          return;
        }
        if (isDeviceStillUnlocked(next.uid)) {
          setResuming(true);
          void refreshPinConfigured(next.uid)
            .then((configured) => {
              if (!configured) throw new Error('no PIN set');
              return unlockedBy(next, false);
            })
            // If restoring fails, fall back to the normal unlock screen.
            .catch(() => clearDeviceUnlock(next.uid))
            .finally(() => setResuming(false));
        }
      }),
    [unlockedBy],
  );

  // Music belongs to the signed-in app, never to the sign-in or PIN screens.
  useEffect(() => setMusicUnlocked(unlocked), [unlocked]);

  const toPicker = useCallback(() => {
    setTopicId(null);
    setMode('picker');
  }, []);

  // After ten quiet minutes the app returns to "Who's learning?".
  useEffect(() => {
    if (!unlocked || mode !== 'app') return;
    const check = () => {
      if (Date.now() - lastTouch.current >= IDLE_PICKER_TIMEOUT_MS) toPicker();
    };
    const interval = setInterval(check, 30_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [unlocked, mode, toPicker]);

  // Android's back button steps back one screen before it leaves the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!unlocked) return false;
      if (mode === 'onboarding' && kids.length > 0) {
        setEditing(null);
        setMode('picker');
        return true;
      }
      if (mode !== 'app') return false;
      if (topicId) {
        setTopicId(topicId === STORIES_ID ? HABITS_PAGE_ID : backTarget(topicId));
        return true;
      }
      if (tab !== 'curriculum') {
        setTab('curriculum');
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [unlocked, mode, topicId, tab, kids.length]);

  const uid = user?.uid;
  const requirePin = useCallback(
    (act: () => void) => {
      if (!uid) return;
      if (isPinFreshForParentAction(uid)) act();
      else setPending({ act });
    },
    [uid],
  );

  if (!authReady || resuming) return <Splash />;
  if (!user || !unlocked) {
    return (
      <>
        {problem ? <Text style={text.error}>{problem}</Text> : null}
        <LoginScreen user={user} onUnlocked={(next) => void unlockedBy(next, true)} />
      </>
    );
  }

  const storeKey = activeKid?.owner ?? user.uid;
  const select = (kid: CloudKid) => {
    setActiveKidForDevice(user.uid, kid.kidId);
    setActiveKidId(kid.kidId);
    setTopicId(null);
    setTab('curriculum');
    setMode('app');
    lastTouch.current = Date.now();
    // Pick up anything played on another device.
    void reload(user.uid).catch(() => {});
  };
  const openForm = (kid: CloudKid | null) => {
    setParentOpen(false);
    setEditing(kid);
    setMode('onboarding');
  };
  const save = async (input: ChildInput) => {
    if (editing) {
      await updateChild(user.uid, editing.kidId, input);
      await reload(user.uid);
      setActiveKidId(editing.kidId);
    } else {
      const before = new Set(kids.map((k) => k.kidId));
      await addChild(user.uid, kids, input);
      const added = (await reload(user.uid)).find((k) => !before.has(k.kidId));
      if (added) {
        setActiveKidForDevice(user.uid, added.kidId);
        setActiveKidId(added.kidId);
      }
    }
    setEditing(null);
    setTopicId(null);
    setMode('app');
  };
  const remove = async () => {
    if (!editing) return;
    await removeChild(user.uid, editing.kidId);
    const left = await reload(user.uid);
    setEditing(null);
    setMode(left.length === 0 ? 'onboarding' : 'picker');
  };
  const signOut = () => {
    clearDeviceUnlock(user.uid);
    setTopicId(null);
    setUnlocked(false);
    void signOutParent();
  };
  const openTopic = (id: string) => {
    lastTouch.current = Date.now();
    setTopicId(id);
  };
  /** Passing today's daily challenge earns bonus stars, once a day. */
  const finishRound = (id: string, score: number): number => {
    if (activeKid) markActiveToday(storeKey);
    if (score < PASS_SCORE) return 0;
    const run = dailyRunFor(storeKey, id, () => markDailyDone(storeKey));
    if (!run) return 0;
    run.onComplete();
    addBonus(DAILY_BONUS_STARS);
    return DAILY_BONUS_STARS;
  };

  const learnerScreen = () => {
    if (!profile || !progress) return <Splash />;
    const close = () => setTopicId(null);
    if (topicId === WARDROBE_PAGE_ID) return <WardrobeScreen profile={profile} storeKey={storeKey} onBack={close} />;
    if (topicId === STORIES_ID) return <StoriesScreen onBack={() => setTopicId(HABITS_PAGE_ID)} />;
    if (topicId && isHabitScreen(topicId)) {
      return (
        <HabitsScreen
          start={topicId === 'habit-breathe' ? 'breathe' : undefined}
          onStories={() => setTopicId(STORIES_ID)}
          onBack={close}
        />
      );
    }
    if (topicId && isPlayScreen(topicId)) return <PlayScreen onBack={close} />;
    if (topicId === SUBJECTS_PAGE_ID) return <SubjectsView profile={profile} storeKey={storeKey} onBack={close} onStart={openTopic} />;
    if (topicId === COURSES_PAGE_ID) return <CoursesScreen profile={profile} onBack={close} onStart={openTopic} />;
    if (topicId) {
      return (
        <QuizScreen
          key={`${storeKey}:${topicId}`}
          profile={profile}
          topicId={topicId}
          storeKey={storeKey}
          pool={topicId === CHALLENGE_ID ? challengePool(pathway, profile.topics) : undefined}
          onCorrect={addCorrect}
          onWrong={addWrong}
          onFinish={(score) => finishRound(topicId, score)}
          onExit={() => setTopicId(backTarget(topicId))}
          onPlayTopic={openTopic}
          requirePin={requirePin}
        />
      );
    }
    if (tab === 'groups') return <GroupsScreen uid={user.uid} profiles={profiles} requirePin={requirePin} />;
    if (tab === 'leader') {
      return (
        <TrophiesScreen
          uid={user.uid}
          profiles={profiles}
          requirePin={requirePin}
          onOpenParentReset={() => requirePin(() => setParentOpen(true))}
          onOpenGroups={() => setTab('groups')}
        />
      );
    }
    if (tab === 'games') return <PlayTab profile={profile} onStart={openTopic} />;
    return <LearnHome key={storeKey} profile={profile} storeKey={storeKey} onStart={openTopic} />;
  };

  const hello =
    mode === 'app' && profile && !topicId ? (
      <View style={styles.hello}>
        <Mascot mood="happy" size={84} />
        <View style={styles.flex}>
          <Text style={text.heading}>Hi {profile.nickname}!</Text>
          <Text style={text.plain}>
            {profile.streak >= 3 ? `${profile.streak} in a row. You're on fire!` : 'Ready to learn something fun today?'}
          </Text>
        </View>
      </View>
    ) : null;

  return (
    <KidTheme.Provider value={theme}>
      <View
        style={styles.flex}
        onTouchStart={() => {
          lastTouch.current = Date.now();
        }}
      >
        <TopBar
          profile={mode === 'app' ? profile : null}
          onSwitch={toPicker}
          onParent={() => requirePin(() => setParentOpen(true))}
          onSignOut={signOut}
        />
        <PageTop.Provider value={hello}>
          <View style={styles.flex}>
            {mode === 'picker' && (
              <ProfilePicker
                kids={shownKids}
                activeKidId={activeKidId}
                onSelect={select}
                onAdd={() => requirePin(() => openForm(null))}
                onEdit={(kid) => requirePin(() => openForm(kid))}
              />
            )}
            {mode === 'onboarding' && (
              <OnboardingForm
                key={editing?.kidId ?? 'new'}
                existing={editing}
                isFirst={kids.length === 0}
                onSave={save}
                onCancel={
                  kids.length > 0
                    ? () => {
                        setEditing(null);
                        setMode('picker');
                      }
                    : undefined
                }
                onDelete={editing ? remove : undefined}
              />
            )}
            {mode === 'app' && learnerScreen()}
          </View>
        </PageTop.Provider>
        {mode === 'app' && !topicId && (
          <View style={styles.tabs}>
            {TABS.map(({ id, label, Icon }) => (
              <TapCard key={id} label={label} selected={tab === id} onPress={() => setTab(id)} style={[styles.tab, tab === id && { backgroundColor: theme.bgLight }]}>
                <Icon size={26} color={tab === id ? theme.hex : colors.muted} />
                <Text style={[styles.tabText, { color: tab === id ? theme.hex : colors.muted }]}>{label}</Text>
              </TapCard>
            ))}
          </View>
        )}
        {parentOpen && (
          <ParentArea
            uid={user.uid}
            email={user.email ?? user.displayName ?? 'Parent'}
            kids={shownKids}
            onAdd={() => openForm(null)}
            onEdit={openForm}
            onChanged={async () => void (await reload(user.uid))}
            onDeleted={() => {
              clearDeviceUnlock(user.uid);
              setParentOpen(false);
            }}
            onClose={() => setParentOpen(false)}
          />
        )}
        {pending && (
          <PinPrompt
            uid={user.uid}
            onCancel={() => setPending(null)}
            onVerified={() => {
              const { act } = pending;
              setPending(null);
              act();
            }}
          />
        )}
      </View>
    </KidTheme.Provider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  splashTitle: { fontFamily: fonts.display, fontSize: 28, color: colors.text },
  hello: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tabs: { flexDirection: 'row', gap: 4, padding: 6, backgroundColor: colors.card, borderTopWidth: 2, borderTopColor: colors.border },
  tab: { flex: 1, minHeight: 58, padding: 4, gap: 2, borderWidth: 0, borderBottomWidth: 0 },
  tabText: { fontFamily: fonts.bold, fontSize: 13 },
});

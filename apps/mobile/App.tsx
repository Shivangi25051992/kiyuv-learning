import { CHALLENGE_ID, challengePool, pathwayOf } from '@kiyuv/content';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  DAILY_BONUS_STARS,
  dailyRunFor,
} from '../client/src/features/learn/dailyChallenge';
import { markDailyDone } from '../client/src/features/learn/dailyState';
import { unlockWithPin } from './src/account';
import type { CloudKid } from './src/cloudKid';
import { cheer, Companion } from './src/companion';
import { applyMusic, followAppState } from './src/music';
import type { Route } from './src/routes';
import { AgeScreen } from './src/screens/AgeScreen';
import { CoursesScreen } from './src/screens/CoursesScreen';
import { CreditsScreen } from './src/screens/CreditsScreen';
import { GroupsScreen } from './src/screens/GroupsScreen';
import { HabitsScreen } from './src/screens/HabitsScreen';
import { LearnScreen } from './src/screens/LearnScreen';
import { ParentScreen } from './src/screens/ParentScreen';
import { PlayScreen } from './src/screens/PlayScreen';
import { QuizScreen } from './src/screens/QuizScreen';
import { StoriesScreen } from './src/screens/StoriesScreen';
import { TrophiesScreen } from './src/screens/TrophiesScreen';
import { WardrobeScreen } from './src/screens/WardrobeScreen';
import { prepareStorage } from './src/storage';
import { colors } from './src/ui';
import { useProgress, type SyncState } from './src/useProgress';

const PASS_SCORE = 7;

const SYNC_TEXT: Record<SyncState, string> = {
  local: 'Saved on this phone only.',
  saved: 'Saved to your account.',
  waiting: 'Saving soon…',
  failed: 'Not saved to your account yet. A parent can unlock again to save.',
};

export default function App() {
  const [ready, setReady] = useState(false);
  const [stack, setStack] = useState<readonly Route[]>([{ name: 'home' }]);
  const [age, setAge] = useState(5);
  const [child, setChild] = useState<CloudKid | null>(null);
  const [kids, setKids] = useState<CloudKid[]>([]);
  const route = stack[stack.length - 1]!;
  const pathway = pathwayOf({ age });
  const { progress, sync, addCorrect, addWrong, addBonus } = useProgress(pathway, child);
  const storeKey = child ? child.owner : `guest.${pathway}`;

  const open = (next: Route) => setStack((s) => [...s, next]);
  const back = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  const goHome = () => {
    setStack([{ name: 'home' }]);
    setChild(null);
  };
  const startAs = (years: number) => {
    setAge(years);
    open(years <= 3 ? { name: 'play' } : { name: 'learn' });
  };

  useEffect(() => {
    prepareStorage().finally(() => {
      setReady(true);
      applyMusic();
    });
    return followAppState();
  }, []);

  // Android's back button steps back one screen before it leaves the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length <= 1) return false;
      setStack(stack.slice(0, -1));
      return true;
    });
    return () => subscription.remove();
  }, [stack]);

  const finishRound = (id: string, score: number) => {
    if (score < PASS_SCORE) return;
    const run = dailyRunFor(storeKey, id, () => markDailyDone(storeKey));
    if (!run) return;
    run.onComplete();
    addBonus(DAILY_BONUS_STARS);
    cheer('daily-done');
  };

  const screen = () => {
    switch (route.name) {
      case 'home':
        return (
          <AgeScreen
            onPick={(years) => {
              setChild(null);
              startAs(years);
            }}
            onOpen={(page) => open({ name: page })}
          />
        );
      case 'play':
        return <PlayScreen onBack={back} />;
      case 'habits':
        return (
          <HabitsScreen start={route.start} onStories={() => open({ name: 'stories' })} onBack={back} />
        );
      case 'stories':
        return <StoriesScreen onBack={back} />;
      case 'credits':
        return <CreditsScreen onBack={back} />;
      case 'parent':
        return (
          <ParentScreen
            onBack={goHome}
            onPickChild={(next) => {
              setChild(next);
              startAs(next.age);
            }}
            onGroups={(list) => {
              setKids(list);
              open({ name: 'groups' });
            }}
          />
        );
      case 'groups':
        return <GroupsScreen kids={kids} onBack={back} />;
      default:
        break;
    }
    if (!progress) return <ActivityIndicator size="large" color={colors.primary} />;
    switch (route.name) {
      case 'learn':
        return (
          <LearnScreen
            age={age}
            name={child?.nickname ?? 'friend'}
            storeKey={storeKey}
            progress={progress}
            status={SYNC_TEXT[sync]}
            onOpen={open}
            onBack={back}
          />
        );
      case 'trophies':
        return <TrophiesScreen progress={progress} onBack={back} />;
      case 'wardrobe':
        return <WardrobeScreen stars={progress.stars} storeKey={storeKey} onBack={back} />;
      case 'courses':
        return (
          <CoursesScreen age={age} onBack={back} onPick={(id) => open({ name: 'quiz', id })} />
        );
      case 'quiz': {
        return (
          <QuizScreen
            key={route.id}
            topicId={route.id}
            owner={storeKey}
            name={child?.nickname ?? 'friend'}
            checkPin={async (pin) => (await unlockWithPin(pin)).ok}
            pool={route.id === CHALLENGE_ID ? challengePool(pathway, progress.topics) : undefined}
            maxTries={child?.maxTries ?? 0}
            onCorrect={addCorrect}
            onWrong={addWrong}
            onFinish={(score) => finishRound(route.id, score)}
            onBack={back}
          />
        );
      }
      default:
        return null;
    }
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.app}>
        <StatusBar style="dark" />
        {ready ? screen() : <ActivityIndicator size="large" color={colors.primary} />}
        {ready ? <Companion /> : null}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
});

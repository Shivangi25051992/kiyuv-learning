import { pathwayOf } from '@kiyuv/content';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { CloudKid } from './src/cloudKid';
import { AgeScreen } from './src/screens/AgeScreen';
import { CreditsScreen } from './src/screens/CreditsScreen';
import { ParentScreen } from './src/screens/ParentScreen';
import { PlayScreen } from './src/screens/PlayScreen';
import { StoriesScreen } from './src/screens/StoriesScreen';
import { QuizScreen } from './src/screens/QuizScreen';
import { TopicsScreen } from './src/screens/TopicsScreen';
import { TrophiesScreen } from './src/screens/TrophiesScreen';
import { colors } from './src/ui';
import { useProgress } from './src/useProgress';

export default function App() {
  const [age, setAge] = useState<number | null>(null);
  const [child, setChild] = useState<CloudKid | null>(null);
  const [page, setPage] = useState<'play' | 'stories' | 'parent' | 'credits' | null>(null);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [showTrophies, setShowTrophies] = useState(false);
  const pathway = pathwayOf({ age: age ?? 4 });
  const { progress, addCorrect, addWrong } = useProgress(
    pathway,
    child?.owner,
    child?.progress,
  );

  // Android's back button steps back one screen before it leaves the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page !== null) setPage(null);
      else if (showTrophies) setShowTrophies(false);
      else if (topicId !== null) setTopicId(null);
      else if (age !== null) {
        setAge(null);
        setChild(null);
      }
      else return false;
      return true;
    });
    return () => subscription.remove();
  }, [age, topicId, showTrophies, page]);

  const home = () => setPage(null);
  const leaveChild = () => {
    setAge(null);
    setChild(null);
  };
  const pickChild = (next: CloudKid) => {
    setChild(next);
    setAge(next.age);
    setPage(null);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.app}>
        <StatusBar style="dark" />
        {page === 'play' ? (
          <PlayScreen onBack={home} />
        ) : page === 'stories' ? (
          <StoriesScreen onBack={home} />
        ) : page === 'parent' ? (
          <ParentScreen onPickChild={pickChild} onBack={home} />
        ) : page === 'credits' ? (
          <CreditsScreen onBack={home} />
        ) : age !== null && age <= 3 ? (
          <PlayScreen onBack={leaveChild} />
        ) : age === null ? (
          <AgeScreen onPick={setAge} onOpen={setPage} />
        ) : progress === null ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : showTrophies ? (
          <TrophiesScreen progress={progress} onBack={() => setShowTrophies(false)} />
        ) : topicId === null ? (
          <TopicsScreen
            pathway={pathway}
            progress={progress}
            onPick={setTopicId}
            onTrophies={() => setShowTrophies(true)}
            onBack={leaveChild}
          />
        ) : (
          <QuizScreen
            topicId={topicId}
            onCorrect={addCorrect}
            onWrong={addWrong}
            onBack={() => setTopicId(null)}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
});

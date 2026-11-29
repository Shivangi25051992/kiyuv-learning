import { pathwayOf } from '@kiyuv/content';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AgeScreen } from './src/screens/AgeScreen';
import { QuizScreen } from './src/screens/QuizScreen';
import { TopicsScreen } from './src/screens/TopicsScreen';
import { TrophiesScreen } from './src/screens/TrophiesScreen';
import { colors } from './src/ui';
import { useProgress } from './src/useProgress';

export default function App() {
  const [age, setAge] = useState<number | null>(null);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [showTrophies, setShowTrophies] = useState(false);
  const pathway = pathwayOf({ age: age ?? 4 });
  const { progress, addCorrect, addWrong } = useProgress(pathway);

  // Android's back button steps back one screen before it leaves the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showTrophies) setShowTrophies(false);
      else if (topicId !== null) setTopicId(null);
      else if (age !== null) setAge(null);
      else return false;
      return true;
    });
    return () => subscription.remove();
  }, [age, topicId, showTrophies]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.app}>
        <StatusBar style="dark" />
        {age === null ? (
          <AgeScreen onPick={setAge} />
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
            onBack={() => setAge(null)}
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

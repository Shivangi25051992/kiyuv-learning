import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GREEN_MS, RED_MS } from '../../../client/src/features/habits/habits';
import {
  HEART_CALM_BPM,
  HEART_GOAL_JUMPS,
  HEART_JUMP_STEP,
  HEART_MAX_BPM,
  HEART_REST_BPM,
} from '../../../client/src/features/habits/sequences';
import { speak } from '../speak';
import { TapCard, colors, text } from '../ui';

const BREATH_SECONDS = 4;
const BREATH_CYCLES = 5;

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TapCard label={label} onPress={onPress}>
      <Text style={styles.action}>{label}</Text>
    </TapCard>
  );
}

export function Breathe() {
  // Even steps breathe in, odd steps breathe out. -1 means not started.
  const [step, setStep] = useState(-1);
  const running = step >= 0 && step < BREATH_CYCLES * 2;
  const breathingIn = step % 2 === 0;

  useEffect(() => {
    if (!running) return;
    speak(step % 2 === 0 ? 'Breathe in, slowly.' : 'Breathe out, slowly.');
    const timer = setTimeout(() => setStep(step + 1), BREATH_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [step, running]);

  return (
    <>
      <View style={[styles.circle, running && breathingIn && styles.circleIn]}>
        <Text style={styles.circleText}>{running ? (breathingIn ? 'In' : 'Out') : '😌'}</Text>
      </View>
      <Text style={text.body}>
        {running
          ? `Breath ${Math.floor(step / 2) + 1} of ${BREATH_CYCLES}`
          : step < 0
            ? 'Breathe in through your nose, and out through your mouth.'
            : 'Well done. You did it.'}
      </Text>
      {!running && <Action label="Start" onPress={() => setStep(0)} />}
    </>
  );
}

export function CrossRoad() {
  const [green, setGreen] = useState(false);
  const [looked, setLooked] = useState<readonly string[]>([]);
  const [note, setNote] = useState('Wait for the green man, then look both ways.');
  const [crossed, setCrossed] = useState(false);

  useEffect(() => {
    if (crossed) return;
    const timer = setTimeout(
      () => {
        setGreen(!green);
        setLooked([]);
      },
      green ? GREEN_MS : RED_MS,
    );
    return () => clearTimeout(timer);
  }, [green, crossed]);

  const look = (side: string) => setLooked((l) => (l.includes(side) ? l : [...l, side]));

  return (
    <>
      <Text style={styles.big}>{crossed ? '🎉' : green ? '🟢 🚶' : '🔴 ✋'}</Text>
      <Text style={text.body} accessibilityLiveRegion="polite">{note}</Text>
      {!crossed && (
        <>
          <Action label={`👀 Look left${looked.includes('left') ? ' ✓' : ''}`} onPress={() => look('left')} />
          <Action label={`👀 Look right${looked.includes('right') ? ' ✓' : ''}`} onPress={() => look('right')} />
          <Action
            label="Cross the road"
            onPress={() => {
              if (!green) setNote('Stop! The light is red. Wait.');
              else if (looked.length < 2) setNote('Look left and right before you cross.');
              else {
                setCrossed(true);
                setNote('You crossed safely!');
              }
            }}
          />
        </>
      )}
      {crossed && (
        <Action
          label="Again"
          onPress={() => {
            setCrossed(false);
            setGreen(false);
            setLooked([]);
            setNote('Wait for the green man, then look both ways.');
          }}
        />
      )}
    </>
  );
}

export function Heart() {
  const [bpm, setBpm] = useState(HEART_REST_BPM);
  const [jumps, setJumps] = useState(0);
  const resting = jumps >= HEART_GOAL_JUMPS;

  useEffect(() => {
    if (!resting || bpm <= HEART_REST_BPM) return;
    const timer = setTimeout(() => setBpm(Math.max(HEART_REST_BPM, bpm - HEART_JUMP_STEP)), 1000);
    return () => clearTimeout(timer);
  }, [resting, bpm]);

  return (
    <>
      <Text style={styles.big}>🫀</Text>
      <Text style={text.title}>{bpm} beats a minute</Text>
      <Text style={text.body}>
        {!resting
          ? `Jump ${HEART_GOAL_JUMPS - jumps} more times. Your muscles need more blood, so your heart beats faster.`
          : bpm > HEART_CALM_BPM
            ? 'Now rest. Watch your heart slow down.'
            : 'Your heart is calm again. Exercise makes it stronger.'}
      </Text>
      {!resting ? (
        <Action
          label="🤸 Jump!"
          onPress={() => {
            setJumps(jumps + 1);
            setBpm(Math.min(HEART_MAX_BPM, bpm + HEART_JUMP_STEP));
          }}
        />
      ) : (
        <Action
          label="Again"
          onPress={() => {
            setJumps(0);
            setBpm(HEART_REST_BPM);
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  big: { fontSize: 72, textAlign: 'center' },
  action: { fontSize: 18, fontWeight: '800', color: colors.primary },
  circle: {
    alignSelf: 'center',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#cfe0ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleIn: { transform: [{ scale: 1.35 }] },
  circleText: { fontSize: 36, fontWeight: '800', color: colors.text },
});

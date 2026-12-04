import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';
import {
  reactionFor,
  type CompanionEvent,
  type LineContext,
  type Reaction,
} from '../../client/src/features/companion/lines';
import { Mascot } from './Mascot';
import { colors } from './ui';

const KEY = 'kiyuv.companion';
const BIG_MOMENTS: readonly CompanionEvent[] = ['finish-great', 'level-up', 'daily-done', 'streak10'];
const CONFETTI = ['🎉', '⭐', '🌟', '🎈', '✨', '💫'];

export const isCompanionOn = (): boolean => localStorage.getItem(KEY) !== '0';
export const setCompanionOn = (on: boolean): void => localStorage.setItem(KEY, on ? '1' : '0');

type Listener = (reaction: Reaction | null, celebrate: boolean) => void;
let listener: Listener | null = null;

/** Asks Kiyu to react. Does nothing when a parent has turned Kiyu off. */
export function cheer(event: CompanionEvent, context: LineContext = {}): void {
  if (!isCompanionOn()) return;
  listener?.(reactionFor(event, { hour: new Date().getHours(), ...context }), BIG_MOMENTS.includes(event));
}

/** Confetti without Kiyu, for stars and badges. */
export const celebrate = (): void => listener?.(null, true);

function Confetti() {
  const fall = useRef(new Animated.Value(0)).current;
  const { width, height } = Dimensions.get('window');
  const [pieces] = useState(() =>
    Array.from({ length: 24 }, (_, i) => ({
      left: Math.random() * (width - 30),
      start: -40 - Math.random() * height * 0.5,
      mark: CONFETTI[i % CONFETTI.length]!,
    })),
  );

  useEffect(() => {
    Animated.timing(fall, { toValue: 1, duration: 2600, useNativeDriver: true }).start();
  }, [fall]);

  return (
    <>
      {pieces.map((piece, i) => (
        <Animated.Text
          key={i}
          style={[
            styles.piece,
            {
              left: piece.left,
              transform: [
                { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [piece.start, height] }) },
              ],
            },
          ]}
        >
          {piece.mark}
        </Animated.Text>
      ))}
    </>
  );
}

/** Kiyu appears for a few seconds at the bottom and never takes a tap. */
export function Companion() {
  const [shown, setShown] = useState<{ reaction: Reaction | null; celebrate: boolean; id: number } | null>(null);
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    listener = (reaction, celebrate) => setShown({ reaction, celebrate, id: Date.now() });
    return () => {
      listener = null;
    };
  }, []);

  useEffect(() => {
    if (!shown) return;
    slide.setValue(0);
    Animated.spring(slide, { toValue: 1, useNativeDriver: true }).start();
    const timer = setTimeout(() => setShown(null), shown.reaction?.ms ?? 2600);
    return () => clearTimeout(timer);
  }, [shown, slide]);

  if (!shown) return null;
  return (
    <View style={styles.layer} pointerEvents="none">
      {shown.celebrate ? <Confetti key={shown.id} /> : null}
      {shown.reaction ? (
        <Animated.View
          style={[
            styles.kiyu,
            { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [160, 0] }) }] },
          ]}
        >
          {shown.reaction.line ? (
            <Text style={styles.bubble} accessibilityLiveRegion="polite">
              {shown.reaction.line}
            </Text>
          ) : null}
          <Mascot mood={shown.reaction.mood} size={96} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  piece: { position: 'absolute', top: 0, fontSize: 24 },
  kiyu: { position: 'absolute', right: 12, bottom: 12, alignItems: 'flex-end' },
  bubble: {
    maxWidth: 240,
    padding: 10,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    color: colors.text,
    fontWeight: '700',
  },
});

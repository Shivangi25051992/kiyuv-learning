import { Image } from 'expo-image';
import { Text } from 'react-native';
import { PICS } from './pics';

/** "🐶" becomes "1f436", the name of its picture file. */
export const codeOf = (emoji: string): string =>
  Array.from(emoji)
    .filter((c) => c.codePointAt(0) !== 0xfe0f)
    .map((c) => c.codePointAt(0)!.toString(16))
    .join('-');

/** The website's drawing for an emoji. An emoji with no drawing stays as text. */
export function Pic({ emoji, size = 56 }: { emoji: string; size?: number }) {
  const source = PICS[codeOf(emoji)];
  if (source === undefined) return <Text style={{ fontSize: size * 0.85 }}>{emoji}</Text>;
  return (
    <Image
      source={source}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessibilityLabel={emoji}
    />
  );
}

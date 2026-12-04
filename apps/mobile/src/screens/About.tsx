import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { SOUND_CREDITS } from '../credits';
import { Btn, Sheet, text } from '../ui';

const SITE = 'https://kiyuv-learning.web.app';
const OTHER_CREDITS = [
  'Pictures: Noto Emoji by Google (github.com/googlefonts/noto-emoji), Apache License 2.0.',
  'Fonts: Fredoka and Nunito, SIL Open Font License 1.1.',
];

const open = (page: string) => void Linking.openURL(`${SITE}/${page}.html`).catch(() => {});

/** Privacy and terms links, and credits for the sounds and pictures. Shown to parents only. */
export function AboutLink() {
  const [shown, setShown] = useState(false);
  return (
    <View>
      <Btn label="About, privacy and credits" kind="link" onPress={() => setShown(true)} />
      {shown && (
        <Sheet title="About and credits" onClose={() => setShown(false)}>
          <Btn label="Privacy policy" kind="secondary" onPress={() => open('privacy')} />
          <Btn label="Terms of use" kind="secondary" onPress={() => open('terms')} />
          <Text style={text.sub}>Credits</Text>
          {OTHER_CREDITS.map((credit) => (
            <Text key={credit} style={text.hint}>
              • {credit}
            </Text>
          ))}
          <Text style={text.hint}>{SOUND_CREDITS}</Text>
          <Btn label="Done" onPress={() => setShown(false)} />
        </Sheet>
      )}
    </View>
  );
}

import type { KidProfile } from '@kiyuv/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IconLogout, IconMusic, IconMusicOff, IconParent, IconSoundOff, IconSoundOn, IconStar, IconSwitch } from '../icons';
import { Mascot } from '../Mascot';
import { applyMusic, getMusicVolume, isMusicOn, setMusicOn, setMusicVolume } from '../music';
import { isSoundOn, setSoundOn } from '../sounds';
import { Btn, colors, fonts, IconBtn, Sheet, TapCard, text, useKidTheme } from '../ui';

interface Props {
  /** The learner in use, when one has been picked. */
  profile: KidProfile | null;
  onSwitch: () => void;
  onParent: () => void;
  onSignOut: () => void;
}

/** The website's top bar. */
export function TopBar({ profile, onSwitch, onParent, onSignOut }: Props) {
  const theme = useKidTheme();
  const [sound, setSound] = useState(isSoundOn);
  const [music, setMusic] = useState(isMusicOn);
  const [volume, setVolume] = useState(getMusicVolume);
  const [panel, setPanel] = useState(false);
  return (
    <View style={styles.bar}>
      <View style={styles.row}>
        <Mascot size={38} />
        <Text style={[styles.brand, { color: theme.hex }]}>Kiyuv</Text>
        {profile && (
          <View style={styles.stars} accessible accessibilityLabel={`${profile.stars} stars`}>
            <IconStar size={20} color="#b45309" />
            <Text style={text.sub}>{profile.stars}</Text>
          </View>
        )}
      </View>
      <View style={styles.actions}>
        {profile && (
          <TapCard label={`Switch learner, now ${profile.nickname}`} onPress={onSwitch} style={[styles.who, { borderColor: theme.accent, backgroundColor: theme.bgLight }]}>
            <Text style={text.sub}>{profile.avatar}</Text>
            <Text style={[text.strong, styles.name, { color: theme.hex }]} numberOfLines={1}>
              {profile.nickname}
            </Text>
            <IconSwitch size={18} color={theme.hex} />
          </TapCard>
        )}
        <IconBtn label="Parent area (PIN needed)" onPress={onParent}>
          <IconParent />
        </IconBtn>
        <IconBtn label="Music settings" off={!music} silent onPress={() => setPanel(true)}>
          {music ? <IconMusic /> : <IconMusicOff />}
        </IconBtn>
        <IconBtn
          label={sound ? 'Sound on' : 'Sound off'}
          off={!sound}
          silent
          onPress={() => {
            setSoundOn(!sound);
            setSound(!sound);
            applyMusic();
          }}
        >
          {sound ? <IconSoundOn /> : <IconSoundOff />}
        </IconBtn>
        <IconBtn label="Sign out" onPress={onSignOut}>
          <IconLogout color={colors.muted} />
        </IconBtn>
      </View>
      {panel && (
        <Sheet title="Music" onClose={() => setPanel(false)}>
          <Btn
            label={music ? 'Music is on' : 'Music is off'}
            kind={music ? 'primary' : 'secondary'}
            silent
            onPress={() => {
              setMusicOn(!music);
              setMusic(!music);
            }}
          />
          <Text style={text.strong}>Volume {Math.round(volume * 100)}%</Text>
          <View style={styles.slider}>
            {Array.from({ length: 10 }, (_, i) => (i + 1) / 10).map((level) => (
              <Pressable
                key={level}
                accessibilityRole="button"
                accessibilityLabel={`Volume ${Math.round(level * 100)} percent`}
                onPress={() => {
                  setMusicVolume(level);
                  setVolume(level);
                  setMusicOn(true);
                  setMusic(true);
                }}
                style={[styles.step, { backgroundColor: level <= volume + 0.001 ? theme.hex : colors.border }]}
              />
            ))}
          </View>
        </Sheet>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 12, paddingVertical: 8, gap: 6, backgroundColor: 'rgba(255,255,255,0.9)', borderBottomWidth: 2, borderBottomColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { flex: 1, fontFamily: fonts.display, fontSize: 24 },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: '#fff4cc', borderWidth: 2, borderColor: '#f5b700' },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  who: { flex: 1, flexDirection: 'row', gap: 6, minHeight: 44, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  name: { flexShrink: 1 },
  slider: { flexDirection: 'row', gap: 4 },
  step: { flex: 1, height: 40, borderRadius: 8 },
});

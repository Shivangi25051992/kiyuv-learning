import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  BALLOON_COLOURS,
  MAX_APPLES,
  SHAPES,
  XYLOPHONE_COLOURS,
} from '../../../client/src/features/toddler/playTime';
import {
  BODY_PARTS,
  BODY_ROUNDS,
  COLOURS,
  LAMB_BARS,
  LAMB_SONG,
  OPPOSITES,
  PEEKABOO_COUNT,
} from '../../../client/src/features/toddler/playData';
import { ANIMALS, animalCaption, animalSpoken } from '../../../client/src/features/toddler/animals';
import { speak } from '../speak';
import { playClip, playTone, type Tone } from '../sounds';
import { TapCard, colors, text } from '../ui';

const shuffled = <T,>(items: readonly T[]): T[] =>
  items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map((x) => x.item);

function Again({ onPress }: { onPress: () => void }) {
  return (
    <TapCard label="Play again" onPress={onPress}>
      <Text style={styles.action}>Play again</Text>
    </TapCard>
  );
}

export function Balloons() {
  const [popped, setPopped] = useState<readonly string[]>([]);
  const done = popped.length === BALLOON_COLOURS.length;
  return (
    <>
      <Text style={text.body}>{done ? 'You popped them all!' : 'Tap a balloon to pop it'}</Text>
      <View style={styles.grid}>
        {BALLOON_COLOURS.map((b) => {
          const gone = popped.includes(b.name);
          return (
            <TapCard
              key={b.name}
              label={`${b.name} balloon`}
              disabled={gone}
              style={styles.tile}
              onPress={() => {
                speak(`${b.name}. Pop!`);
                setPopped([...popped, b.name]);
              }}
            >
              {gone ? (
                <Text style={styles.big}>💥</Text>
              ) : (
                <View style={[styles.balloon, { backgroundColor: b.hex }]} />
              )}
              <Text style={styles.name}>{b.name}</Text>
            </TapCard>
          );
        })}
      </View>
      {done && <Again onPress={() => setPopped([])} />}
    </>
  );
}

export function CountApples() {
  const [count, setCount] = useState(0);
  return (
    <>
      <Text style={text.title}>{count === 0 ? 'Tap each apple' : String(count)}</Text>
      <View style={styles.grid}>
        {Array.from({ length: MAX_APPLES }, (_, i) => (
          <TapCard
            key={i}
            label={`Apple ${i + 1}`}
            disabled={i !== count}
            style={[styles.tile, i < count && styles.done]}
            onPress={() => {
              speak(String(i + 1));
              setCount(i + 1);
            }}
          >
            <Text style={styles.big}>🍎</Text>
          </TapCard>
        ))}
      </View>
      {count === MAX_APPLES && <Again onPress={() => setCount(0)} />}
    </>
  );
}

export function ColourSplash() {
  const [chosen, setChosen] = useState<(typeof COLOURS)[number] | null>(null);
  return (
    <>
      <Text style={text.title}>
        {chosen ? `${chosen.name}, like ${chosen.thing} ${chosen.thingEmoji}` : 'Tap a colour'}
      </Text>
      <View style={styles.grid}>
        {COLOURS.map((c) => (
          <TapCard
            key={c.name}
            label={c.name}
            style={styles.tile}
            onPress={() => {
              setChosen(c);
              speak(`${c.name}, like ${c.thing}`);
            }}
          >
            <View style={[styles.swatch, { backgroundColor: c.hex }]} />
            <Text style={styles.name}>{c.name}</Text>
          </TapCard>
        ))}
      </View>
    </>
  );
}

const SHAPE_PICTURES: Record<string, string> = {
  Circle: '🔴',
  Square: '🟦',
  Triangle: '🔺',
  Star: '⭐',
  Diamond: '🔷',
};

export function Shapes() {
  const [chosen, setChosen] = useState('Tap a shape');
  return (
    <>
      <Text style={text.title}>{chosen}</Text>
      <View style={styles.grid}>
        {SHAPES.map((s) => (
          <TapCard
            key={s.name}
            label={s.name}
            style={styles.tile}
            onPress={() => {
              setChosen(s.name);
              speak(s.name);
            }}
          >
            <Text style={styles.big}>{SHAPE_PICTURES[s.name]}</Text>
            <Text style={styles.name}>{s.name}</Text>
          </TapCard>
        ))}
      </View>
    </>
  );
}

export function Opposites() {
  return (
    <>
      {OPPOSITES.map((pair) => (
        <View key={pair.a.word} style={styles.grid}>
          {[pair.a, pair.b].map((side) => (
            <TapCard
              key={side.word}
              label={side.word}
              style={styles.tile}
              onPress={() => speak(side.word)}
            >
              <Text style={{ fontSize: 64 * side.scale }}>{side.emoji}</Text>
              <Text style={styles.name}>{side.word}</Text>
            </TapCard>
          ))}
        </View>
      ))}
    </>
  );
}

export function FindMyBody() {
  const [order, setOrder] = useState(() => shuffled(BODY_PARTS).slice(0, BODY_ROUNDS));
  const [index, setIndex] = useState(0);
  const target = order[index];
  if (!target) {
    return (
      <>
        <Text style={text.title}>You found them all! 🌟</Text>
        <Again
          onPress={() => {
            setOrder(shuffled(BODY_PARTS).slice(0, BODY_ROUNDS));
            setIndex(0);
          }}
        />
      </>
    );
  }
  const question = `Where is the ${target.name}?`;
  return (
    <>
      <Text style={text.title}>{question}</Text>
      <TapCard label="Listen" onPress={() => speak(question)}>
        <Text style={styles.action}>🔊 Listen</Text>
      </TapCard>
      <View style={styles.grid}>
        {BODY_PARTS.map((part) => (
          <TapCard
            key={part.name}
            label={part.name}
            style={styles.tile}
            onPress={() => {
              if (part.name === target.name) {
                speak(`Yes! That is the ${part.name}.`);
                setIndex(index + 1);
              } else speak(`That is the ${part.name}.`);
            }}
          >
            <Text style={styles.big}>{part.emoji}</Text>
          </TapCard>
        ))}
      </View>
    </>
  );
}

export function Peekaboo() {
  const [hidden, setHidden] = useState(() => shuffled(ANIMALS).slice(0, PEEKABOO_COUNT));
  const [open, setOpen] = useState<readonly string[]>([]);
  const [caption, setCaption] = useState('Open a present');
  return (
    <>
      <Text style={text.body}>{caption}</Text>
      <View style={styles.grid}>
        {hidden.map((animal) => (
          <TapCard
            key={animal.name}
            label={open.includes(animal.name) ? animal.name : 'A present'}
            style={styles.tile}
            onPress={() => {
              setOpen([...open, animal.name]);
              setCaption(animalCaption(animal));
              playClip(animal.clip, animalSpoken(animal));
            }}
          >
            <Text style={styles.big}>{open.includes(animal.name) ? animal.emoji : '🎁'}</Text>
          </TapCard>
        ))}
      </View>
      <Again
        onPress={() => {
          setHidden(shuffled(ANIMALS).slice(0, PEEKABOO_COUNT));
          setOpen([]);
          setCaption('Open a present');
        }}
      />
    </>
  );
}

export function Xylophone() {
  return (
    <View style={styles.bars}>
      {XYLOPHONE_COLOURS.map((colour, i) => (
        <TapCard
          key={colour}
          label={`Note ${i + 1}`}
          style={[styles.bar, { backgroundColor: colour, marginHorizontal: i * 6 }]}
          onPress={() => playTone(`bar${i + 1}` as Tone)}
        >
          <Text style={styles.barText}>♪</Text>
        </TapCard>
      ))}
    </View>
  );
}

/** "Mary had a little lamb": the child taps the glowing bar. */
export function SingAlong() {
  const [step, setStep] = useState(0);
  const wanted = LAMB_SONG[step];
  // The song's four bars are C, D, E and G.
  const tones: Tone[] = ['bar1', 'bar2', 'bar3', 'bar4'];
  return (
    <>
      <Text style={text.body}>
        {wanted === undefined ? 'You played the whole song! 🌟' : 'Tap the glowing bar'}
      </Text>
      <View style={styles.bars}>
        {LAMB_BARS.map((colour, i) => (
          <TapCard
            key={colour}
            label={`Bar ${i + 1}${wanted === i ? ', glowing' : ''}`}
            style={[styles.bar, { backgroundColor: colour, opacity: wanted === i ? 1 : 0.35 }]}
            onPress={() => {
              playTone(tones[i]!);
              if (wanted === i) setStep(step + 1);
            }}
          >
            <Text style={styles.barText}>{wanted === i ? '★' : '♪'}</Text>
          </TapCard>
        ))}
      </View>
      {wanted === undefined && <Again onPress={() => setStep(0)} />}
    </>
  );
}

const styles = StyleSheet.create({
  bars: { gap: 8 },
  bar: { minHeight: 64, borderWidth: 0 },
  barText: { fontSize: 26, color: '#ffffff', fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  tile: { width: '45%', minHeight: 110 },
  big: { fontSize: 56 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  action: { fontSize: 18, fontWeight: '800', color: colors.primary },
  balloon: { width: 56, height: 68, borderRadius: 34 },
  swatch: { width: 64, height: 64, borderRadius: 32, borderWidth: 1, borderColor: colors.border },
  done: { backgroundColor: colors.right },
});

// Generated from apps/client/src/ui/Mascot.tsx: the same drawing with react-native-svg.
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { AccessoryKey } from '../../client/src/features/wardrobe/lookStore';

export type MascotMood =
  | 'happy' | 'cheer' | 'oops' | 'think' | 'sleepy' | 'excited'
  | 'proud' | 'wave' | 'surprised' | 'love' | 'wink' | 'laugh';

interface MascotProps {
  mood?: MascotMood;
  size?: number;
  /** What Kiyu is wearing. */
  accessory?: AccessoryKey | null;
}

export function Mascot({ mood = 'happy', size = 120, accessory = null }: MascotProps) {
  const look = accessory;
  const gradientId = 'mascot-body';
  const eyesClosed = mood === 'cheer' || mood === 'sleepy' || mood === 'proud' || mood === 'laugh';
  const lookUp = mood === 'think';
  const wide = mood === 'oops' || mood === 'surprised';
  const heartEyes = mood === 'love';
  const winking = mood === 'wink';
  // Both arms up for big happy moods; one arm up and waving for "wave".
  const armsUp = mood === 'cheer' || mood === 'excited' || mood === 'laugh';
  const waving = mood === 'wave';

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
    >
      <Defs>
        <RadialGradient id={gradientId} cx="38%" cy="30%" r="80%">
          <Stop offset="0%" stopColor="#8fb4ff" />
          <Stop offset="100%" stopColor="#4f7bff" />
        </RadialGradient>
      </Defs>

      {/* Ground shadow */}
      <Ellipse cx="60" cy="112" rx="30" ry="5" fill="rgba(40,50,100,0.16)" />

      <G>
        {look === 'cape' && (
          <Path d="M30 52 Q6 92 24 114 L96 114 Q114 92 90 52 Z" fill="#e53935" stroke="#b3201f" strokeWidth="2" />
        )}
        {look === 'jetpack' && (
          <G>
            <Rect x="10" y="60" width="16" height="38" rx="8" fill="#9aa5c8" stroke="#6b77a0" strokeWidth="2" />
            <Rect x="94" y="60" width="16" height="38" rx="8" fill="#9aa5c8" stroke="#6b77a0" strokeWidth="2" />
            <Ellipse cx="18" cy="104" rx="5" ry="8" fill="#ffb02e" />
            <Ellipse cx="102" cy="104" rx="5" ry="8" fill="#ffb02e" />
          </G>
        )}
        {/* Learning sprout */}
        <G>
          <Path d="M60 22 C60 14 60 10 60 6" stroke="#2f9e6e" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <Path d="M60 10 C52 4 44 8 44 14 C52 16 58 14 60 10Z" fill="#3ddc97" />
          <Path d="M60 8 C68 2 77 6 77 12 C69 14 63 12 60 8Z" fill="#6ee7b7" />
        </G>

        {/* Arms (raised when cheering) */}
        <G>
          <Ellipse cx="20" cy={armsUp ? 54 : 72} rx="9" ry="12" fill={`url(#${gradientId})`} transform={armsUp ? 'rotate(-28 20 54)' : 'rotate(18 20 72)'} />
          <Ellipse
            cx="100"
            cy={armsUp || waving ? 54 : 72}
            rx="9"
            ry="12"
            fill={`url(#${gradientId})`}
            transform={armsUp || waving ? 'rotate(28 100 54)' : 'rotate(-18 100 72)'}
          />
        </G>

        {/* Ears */}
        <Circle cx="30" cy="32" r="11" fill={`url(#${gradientId})`} />
        <Circle cx="90" cy="32" r="11" fill={`url(#${gradientId})`} />
        <Circle cx="30" cy="32" r="5.5" fill="#ffc4de" />
        <Circle cx="90" cy="32" r="5.5" fill="#ffc4de" />

        {/* Body */}
        <Ellipse cx="60" cy="66" rx="42" ry="42" fill={`url(#${gradientId})`} />
        <Ellipse cx="60" cy="78" rx="26" ry="24" fill="#ffffff" opacity="0.92" />

        {/* Eyes */}
        {heartEyes ? (
          <G fill="#ff4f8b">
            <Path d="M44 62 C34 55 34 46 41 46 C44 46 44 49 44 49 C44 49 44 46 47 46 C54 46 54 55 44 62Z" />
            <Path d="M76 62 C66 55 66 46 73 46 C76 46 76 49 76 49 C76 49 76 46 79 46 C86 46 86 55 76 62Z" />
          </G>
        ) : eyesClosed ? (
          <G stroke="#27305e" strokeWidth="4" strokeLinecap="round" fill="none">
            <Path d="M38 56 Q44 48 50 56" />
            <Path d="M70 56 Q76 48 82 56" />
          </G>
        ) : (
          <G>
            <Ellipse cx="44" cy="56" rx={wide ? 9 : 7.5} ry={wide ? 11 : 9} fill="#ffffff" />
            {winking ? (
              <Path d="M70 56 Q76 48 82 56" stroke="#27305e" strokeWidth="4" strokeLinecap="round" fill="none" />
            ) : (
              <>
                <Ellipse cx="76" cy="56" rx={wide ? 9 : 7.5} ry={wide ? 11 : 9} fill="#ffffff" />
                <Circle cx={lookUp ? 78 : 77} cy={lookUp ? 53 : 57} r="4.6" fill="#27305e" />
              </>
            )}
            <Circle cx={lookUp ? 46 : 45} cy={lookUp ? 53 : 57} r="4.6" fill="#27305e" />
            <Circle cx="46.8" cy={lookUp ? 51 : 55} r="1.6" fill="#ffffff" />
            {!winking && <Circle cx="78.8" cy={lookUp ? 51 : 55} r="1.6" fill="#ffffff" />}
          </G>
        )}

        {/* Cheeks */}
        <Ellipse cx="32" cy="72" rx="6.5" ry="4.5" fill="#ff9fc6" opacity="0.75" />
        <Ellipse cx="88" cy="72" rx="6.5" ry="4.5" fill="#ff9fc6" opacity="0.75" />

        {/* Mouth */}
        {(mood === 'cheer' || mood === 'excited' || mood === 'laugh') && (
          <Path d="M46 70 Q60 92 74 70 Q60 76 46 70Z" fill="#27305e" stroke="#27305e" strokeWidth="2" strokeLinejoin="round" />
        )}
        {mood === 'surprised' && <Ellipse cx="60" cy="78" rx="6.5" ry="8" fill="#27305e" />}
        {mood === 'proud' && (
          <Path d="M46 72 Q60 90 74 72" stroke="#27305e" strokeWidth="4" strokeLinecap="round" fill="none" />
        )}
        {(mood === 'happy' || mood === 'wave' || mood === 'love' || mood === 'wink') && (
          <Path d="M48 72 Q60 84 72 72" stroke="#27305e" strokeWidth="4" strokeLinecap="round" fill="none" />
        )}
        {mood === 'oops' && (
          <Path d="M50 80 Q60 72 70 80" stroke="#27305e" strokeWidth="4" strokeLinecap="round" fill="none" />
        )}
        {mood === 'think' && <Ellipse cx="60" cy="77" rx="5" ry="6" fill="#27305e" />}
        {mood === 'sleepy' && (
          <Path d="M52 76 Q60 80 68 76" stroke="#27305e" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        )}
        {look === 'butterfly' && (
          <G transform="translate(100 16)">
            <Ellipse cx="-7" cy="-3" rx="8" ry="6" fill="#ff8fc7" stroke="#d9559d" strokeWidth="1.5" transform="rotate(-25 -7 -3)" />
            <Ellipse cx="7" cy="-3" rx="8" ry="6" fill="#b28cff" stroke="#7d58d6" strokeWidth="1.5" transform="rotate(25 7 -3)" />
            <Ellipse cx="-5" cy="5" rx="6" ry="4.5" fill="#ffb3da" stroke="#d9559d" strokeWidth="1.5" transform="rotate(20 -5 5)" />
            <Ellipse cx="5" cy="5" rx="6" ry="4.5" fill="#cdb4ff" stroke="#7d58d6" strokeWidth="1.5" transform="rotate(-20 5 5)" />
            <Rect x="-1.2" y="-6" width="2.4" height="15" rx="1.2" fill="#27305e" />
          </G>
        )}
        {look === 'star' && (
          <Path d="M26 6 L29.5 14.5 L38.5 15.2 L31.6 21 L33.8 29.8 L26 25 L18.2 29.8 L20.4 21 L13.5 15.2 L22.5 14.5 Z" fill="#ffc83d" stroke="#d99a00" strokeWidth="2" strokeLinejoin="round" />
        )}
        {look === 'medal' && (
          <G>
            <Path d="M48 82 L60 104 L72 82" stroke="#e53935" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" fill="none" />
            <Circle cx="60" cy="106" r="8.5" fill="#ffc83d" stroke="#d99a00" strokeWidth="2.5" />
            <Path d="M60 101 L61.8 105 L66 105.4 L62.9 108.2 L63.8 112.3 L60 110 L56.2 112.3 L57.1 108.2 L54 105.4 L58.2 105 Z" fill="#fff4c2" />
          </G>
        )}
        {look === 'crown' && (
          <G>
            <Path d="M40 30 L45 11 L54 23 L60 6 L66 23 L75 11 L80 30 Z" fill="#ffc83d" stroke="#d99a00" strokeWidth="2.5" strokeLinejoin="round" />
            <Circle cx="60" cy="24" r="3" fill="#e53935" />
            <Circle cx="47" cy="26" r="2.2" fill="#3b7bff" />
            <Circle cx="73" cy="26" r="2.2" fill="#1faa72" />
          </G>
        )}
      </G>
    </Svg>
  );
}

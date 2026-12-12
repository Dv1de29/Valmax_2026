import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { SemanticColors } from '@/theme/colors';

interface SunsetArtProps {
  art: SemanticColors['festival'];
  /** Shifts the sun and skyline so neighbouring cards don't look identical. */
  variant: number;
}

/** Drawn sunset over a city skyline with palms: the line-up card's picture (no photos of real people). */
export function SunsetArt({ art, variant }: SunsetArtProps) {
  const sunX = 230 + (variant % 3) * 25;
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={art.night} />
          <Stop offset="0.55" stopColor={art.glow} />
          <Stop offset="1" stopColor={art.sunset} />
        </LinearGradient>
        <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.45" stopColor={art.night} stopOpacity={0} />
          <Stop offset="1" stopColor={art.night} stopOpacity={0.95} />
        </LinearGradient>
      </Defs>
      <Rect width="320" height="220" fill="url(#sky)" />
      <Circle cx={sunX} cy="130" r="34" fill={art.neon} opacity={0.85} />
      {/* Skyline */}
      <Path
        d={`M150 220 V120 h18 v-20 h14 v40 h12 V90 h20 v50 h10 v-26 h16 v106 Z`}
        fill={art.night}
        opacity={0.85}
      />
      {/* Palms */}
      <Path d="M40 220 C44 170 48 140 58 110" stroke={art.night} strokeWidth="5" fill="none" />
      <Path d="M58 110 c-20 -6 -34 2 -42 12 M58 110 c-6 -18 -22 -24 -36 -22 M58 110 c10 -16 28 -18 40 -12 M58 110 c18 -2 30 8 34 20" stroke={art.night} strokeWidth="5" fill="none" strokeLinecap="round" />
      <Path d="M100 220 C102 185 104 165 112 145" stroke={art.night} strokeWidth="4" fill="none" />
      <Path d="M112 145 c-14 -4 -24 2 -30 10 M112 145 c-4 -14 -16 -18 -26 -16 M112 145 c8 -12 20 -14 30 -8" stroke={art.night} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Rect width="320" height="220" fill="url(#shade)" />
    </Svg>
  );
}

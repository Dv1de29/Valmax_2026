import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { useColors } from '@/hooks/use-colors';
import type { SceneId } from '@/store/benibiru/benibiru.types';
import type { SemanticColors } from '@/theme/colors';

type Palette = SemanticColors['festival'];
type SceneProps = { f: Palette; id: string };

const CROWD = [
  [14, 356, 15, false],
  [50, 342, 17, true],
  [86, 358, 14, false],
  [122, 346, 16, true],
  [158, 354, 15, false],
  [194, 340, 17, true],
  [230, 352, 15, false],
  [266, 344, 16, true],
  [298, 358, 14, false],
] as const;

const BEAMS = [0, 60, 120, 180, 240, 300];

const BOKEH = [
  [40, 60, 26],
  [252, 86, 34],
  [74, 150, 18],
  [232, 210, 22],
  [28, 252, 30],
  [276, 300, 20],
] as const;

export function ScenePhoto({ scene }: { scene: SceneId }) {
  const f = useColors().festival;
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width="100%" height="100%" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
      {scene === 'mainstage' ? <StageScene f={f} id={id} /> : null}
      {scene === 'beach' ? <BeachScene f={f} id={id} /> : null}
      {scene === 'arch' ? <ArchScene f={f} id={id} /> : null}
      {scene === 'selfie-neon' ? <SelfieScene f={f} id={id} tint={f.neon} /> : null}
      {scene === 'selfie-cyan' ? <SelfieScene f={f} id={id} tint={f.cyan} /> : null}
      {scene === 'selfie-sunset' ? <SelfieScene f={f} id={id} tint={f.sunset} /> : null}
    </Svg>
  );
}

function Crowd({ color, scale = 1 }: { color: string; scale?: number }) {
  return (
    <G fill={color}>
      {CROWD.map(([x, y, r, hands]) => {
        const radius = r * scale;
        const top = 400 - (400 - y) * scale;
        return (
          <G key={x}>
            <Circle cx={x} cy={top} r={radius} />
            <Rect x={x - radius * 1.5} y={top + radius * 0.7} width={radius * 3} height={400 - top} rx={radius} />
            {hands ? <Line x1={x - radius} y1={top + radius} x2={x - radius * 1.7} y2={top - radius * 2.2} stroke={color} strokeWidth={6 * scale} strokeLinecap="round" /> : null}
          </G>
        );
      })}
    </G>
  );
}

function StageScene({ f, id }: SceneProps) {
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={f.night} />
          <Stop offset="0.6" stopColor={f.glow} stopOpacity={0.55} />
          <Stop offset="1" stopColor={f.neon} stopOpacity={0.75} />
        </LinearGradient>
        <RadialGradient id={`${id}spot`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={f.neon} stopOpacity={0.85} />
          <Stop offset="1" stopColor={f.neon} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={300} height={400} fill={f.night} />
      <Rect width={300} height={400} fill={`url(#${id}sky)`} />
      {BEAMS.map((x, index) => (
        <Line key={x} x1={150} y1={214} x2={x} y2={0} stroke={index % 2 ? f.cyan : f.neon} strokeWidth={3} strokeOpacity={0.55} />
      ))}
      <Circle cx={150} cy={214} r={96} fill={`url(#${id}spot)`} />
      <Rect x={58} y={128} width={184} height={8} fill={f.veil} />
      <Rect x={88} y={146} width={124} height={66} rx={4} fill={f.night} stroke={f.cyan} strokeWidth={2} />
      <SvgText x={150} y={188} fill={f.neon} fontSize={24} fontWeight="900" fontStyle="italic" textAnchor="middle">
        NIBIRU
      </SvgText>
      <Crowd color={f.night} />
    </>
  );
}

function BeachScene({ f, id }: SceneProps) {
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={f.glow} />
          <Stop offset="0.45" stopColor={f.neon} />
          <Stop offset="0.65" stopColor={f.sunset} />
        </LinearGradient>
      </Defs>
      <Rect width={300} height={400} fill={`url(#${id}sky)`} />
      <Circle cx={150} cy={240} r={56} fill={f.sunset} />
      <Rect y={252} width={300} height={148} fill={f.night} opacity={0.88} />
      {[0, 1, 2, 3].map((row) => (
        <Rect key={row} x={112 + row * 9} y={262 + row * 14} width={76 - row * 18} height={4} rx={2} fill={f.sunset} opacity={0.55 - row * 0.1} />
      ))}
      <G stroke={f.night} strokeLinecap="round" fill="none">
        <Path d="M 40 400 Q 52 300 78 205" strokeWidth={9} />
        <Path d="M 78 205 Q 40 178 8 200" strokeWidth={7} />
        <Path d="M 78 205 Q 58 158 26 150" strokeWidth={7} />
        <Path d="M 78 205 Q 102 160 142 166" strokeWidth={7} />
        <Path d="M 78 205 Q 122 192 150 218" strokeWidth={7} />
        <Path d="M 78 205 Q 86 150 70 128" strokeWidth={7} />
      </G>
      <G fill={f.night}>
        <Circle cx={226} cy={352} r={13} />
        <Rect x={208} y={362} width={36} height={40} rx={13} />
        <Circle cx={262} cy={344} r={14} />
        <Rect x={243} y={355} width={38} height={46} rx={14} />
      </G>
    </>
  );
}

function ArchScene({ f, id }: SceneProps) {
  const arch = 'M 62 400 L 62 150 Q 62 108 104 108 L 196 108 Q 238 108 238 150 L 238 400';
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={f.night} />
          <Stop offset="1" stopColor={f.glow} stopOpacity={0.7} />
        </LinearGradient>
        <RadialGradient id={`${id}orb`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={f.neon} stopOpacity={0.9} />
          <Stop offset="1" stopColor={f.neon} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={300} height={400} fill={f.night} />
      <Rect width={300} height={400} fill={`url(#${id}sky)`} />
      {[
        [30, 40],
        [90, 22],
        [210, 30],
        [270, 56],
        [160, 14],
      ].map(([x, y]) => (
        <Circle key={x} cx={x} cy={y} r={1.6} fill={f.onArt} opacity={0.7} />
      ))}
      <Circle cx={150} cy={300} r={78} fill={`url(#${id}orb)`} />
      <Path d={arch} stroke={f.cyan} strokeWidth={26} strokeOpacity={0.22} fill="none" />
      <Path d={arch} stroke={f.cyan} strokeWidth={9} fill="none" />
      <SvgText x={150} y={92} fill="none" stroke={f.cyan} strokeWidth={6} strokeOpacity={0.35} fontSize={30} fontWeight="900" textAnchor="middle">
        NIBIRU
      </SvgText>
      <SvgText x={150} y={92} fill={f.onArt} fontSize={30} fontWeight="900" textAnchor="middle">
        NIBIRU
      </SvgText>
      <Crowd color={f.night} scale={0.8} />
    </>
  );
}

function SelfieScene({ f, id, tint }: SceneProps & { tint: string }) {
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={f.night} />
          <Stop offset="1" stopColor={f.glow} stopOpacity={0.65} />
        </LinearGradient>
      </Defs>
      <Rect width={300} height={400} fill={f.night} />
      <Rect width={300} height={400} fill={`url(#${id}bg)`} />
      {BOKEH.map(([x, y, r], index) => (
        <Circle key={x} cx={x} cy={y} r={r} fill={index % 2 ? tint : f.cyan} opacity={0.22 + (index % 3) * 0.1} />
      ))}
      <Path d="M 30 400 Q 40 312 150 300 Q 260 312 270 400 Z" fill={f.night} stroke={tint} strokeWidth={2.5} strokeOpacity={0.6} />
      <Rect x={128} y={250} width={44} height={60} fill={f.night} />
      <Ellipse cx={150} cy={200} rx={60} ry={74} fill={f.night} stroke={tint} strokeWidth={2.5} strokeOpacity={0.85} />
      <Path d="M 90 185 Q 92 116 150 112 Q 212 116 212 185 Q 196 140 150 142 Q 108 140 90 185 Z" fill={f.night} />
      <Rect x={104} y={180} width={40} height={24} rx={9} fill={tint} opacity={0.92} />
      <Rect x={156} y={180} width={40} height={24} rx={9} fill={tint} opacity={0.92} />
      <Line x1={144} y1={189} x2={156} y2={189} stroke={tint} strokeWidth={3} />
      <Line x1={112} y1={187} x2={124} y2={185} stroke={f.onArt} strokeWidth={2} strokeOpacity={0.8} strokeLinecap="round" />
      <Line x1={164} y1={187} x2={176} y2={185} stroke={f.onArt} strokeWidth={2} strokeOpacity={0.8} strokeLinecap="round" />
      <Path d="M 130 238 Q 150 254 170 238" stroke={f.onArt} strokeWidth={3} strokeOpacity={0.9} strokeLinecap="round" fill="none" />
      <Circle cx={120} cy={224} r={3} fill={tint} />
      <Circle cx={180} cy={224} r={3} fill={tint} />
    </>
  );
}

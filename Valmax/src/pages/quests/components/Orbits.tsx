import { StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useColors } from '@/hooks/use-colors';

/** Thin orbit rings with two small planets: the featured card's galaxy mark, drawn as lines, not glow. */
export function Orbits({ size }: { size: number }) {
  const colors = useColors();
  const c = size / 2;
  return (
    <Svg width={size} height={size} style={styles.svg} pointerEvents="none" aria-hidden>
      {[0.48, 0.36, 0.24].map((r, i) => (
        <Circle key={r} cx={c} cy={c} r={size * r} stroke={colors.quest.sky} strokeOpacity={0.1 + i * 0.06} strokeWidth={1} fill="none" />
      ))}
      <Circle cx={c + size * 0.36 * Math.cos(-0.6)} cy={c + size * 0.36 * Math.sin(-0.6)} r={5} fill={colors.quest.pink} />
      <Circle cx={c + size * 0.48 * Math.cos(2.4)} cy={c + size * 0.48 * Math.sin(2.4)} r={3} fill={colors.quest.sky} />
      <Circle cx={c} cy={c} r={size * 0.1} fill={colors.quest.sky} fillOpacity={0.16} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  svg: {
    position: 'absolute',
  },
});

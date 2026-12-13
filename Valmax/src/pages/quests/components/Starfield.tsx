import { StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useColors } from '@/hooks/use-colors';

/** Fixed pseudo-random stars (x, y in %, radius, opacity), so the sky looks the same on every render. */
const STARS = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { x: r(1) * 100, y: r(2) * 100, size: 0.6 + r(3) * 1.2, opacity: 0.12 + r(4) * 0.5, sky: r(5) > 0.82 };
});

/** A quiet field of stars behind the quest board's header: the galaxy feel, without gradients or glow. */
export function Starfield() {
  const colors = useColors();
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      {STARS.map((star, i) => (
        <Circle
          key={i}
          cx={`${star.x}%`}
          cy={`${star.y}%`}
          r={star.size}
          fill={star.sky ? colors.quest.sky : colors.quest.text}
          fillOpacity={star.opacity}
        />
      ))}
    </Svg>
  );
}

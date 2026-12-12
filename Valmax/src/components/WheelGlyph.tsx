import Svg, { Circle, Path } from 'react-native-svg';

import { useColors } from '@/hooks/use-colors';
import { slicePath } from '@/utils/wheel-geometry';

const SLICES = 8;

/** A tiny prize wheel (8 pink/white slices, crimson rim), for buttons that open the wheel. */
export function WheelGlyph({ size }: { size: number }) {
  const colors = useColors();
  const center = size / 2;
  const rim = Math.max(1.5, size * 0.08);
  const radius = center - rim;
  const sliceAngle = 360 / SLICES;

  return (
    <Svg width={size} height={size}>
      {Array.from({ length: SLICES }, (_, i) => (
        <Path
          key={i}
          d={slicePath(center, radius, i * sliceAngle, (i + 1) * sliceAngle)}
          fill={i % 2 === 0 ? colors.wheel.sliceA : colors.wheel.sliceB}
        />
      ))}
      <Circle cx={center} cy={center} r={center - rim / 2} stroke={colors.wheel.rim} strokeWidth={rim} fill="none" />
      <Circle cx={center} cy={center} r={rim} fill={colors.wheel.rim} />
    </Svg>
  );
}

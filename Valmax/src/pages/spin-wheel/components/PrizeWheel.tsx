import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { WheelPrizeIcon } from '@/components/WheelPrizeIcon';
import { Elevation } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { WheelSegmentApiResponse } from '@/services/api/api.types';
import { pointAt, slicePath } from '@/utils/wheel-geometry';

const SPIN_DURATION_MS = 4500;
/** Full turns before the wheel settles on the prize. */
const EXTRA_TURNS = 5;
/** Sizes as fractions of the wheel's diameter. */
const RIM_WIDTH = 0.022;
/** Fixed hub in the middle, as a fraction of the size. */
const HUB_SIZE = 0.16;
const ICON_SIZE = 0.1;
const POINTER_WIDTH = 0.09;
/** How far out the icons sit, as a fraction of the slice radius. */
const ICON_DISTANCE = 0.7;

interface PrizeWheelProps {
  /** Slices clockwise from the top, as the backend sends them. */
  segments: WheelSegmentApiResponse[];
  /** Diameter in points. */
  size: number;
  /**
   * Set it to spin: the wheel turns and stops with slice `segmentIndex` under the pointer,
   * then calls `onSpinEnd`. A new object spins again, even to the same slice.
   */
  spinTo: { segmentIndex: number } | null;
  onSpinEnd: () => void;
}

/** Prize wheel drawn with SVG: alternating pink/white slices, an icon per prize, a pointer on top. */
export function PrizeWheel({ segments, size, spinTo, onSpinEnd }: PrizeWheelProps) {
  const colors = useColors();
  const rotation = useSharedValue(0);

  const sliceAngle = 360 / segments.length;
  const center = size / 2;
  const rim = size * RIM_WIDTH;
  const radius = center - rim;
  const iconSize = size * ICON_SIZE;
  const pointerWidth = size * POINTER_WIDTH;

  useEffect(() => {
    if (!spinTo) return;
    const current = rotation.get();
    // Turning by -angle brings a slice's centre to the top, where the pointer is.
    const stop = -(spinTo.segmentIndex + 0.5) * sliceAngle;
    const forward = (((stop - current) % 360) + 360) % 360;
    rotation.set(
      withTiming(current + EXTRA_TURNS * 360 + forward, {
        duration: SPIN_DURATION_MS,
        easing: Easing.out(Easing.cubic),
      }),
    );
    const timer = setTimeout(onSpinEnd, SPIN_DURATION_MS);
    return () => clearTimeout(timer);
  }, [spinTo, sliceAngle, rotation, onSpinEnd]);

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.get()}deg` }] }));

  return (
    <View style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel="Prize wheel">
      <Animated.View style={[StyleSheet.absoluteFill, spinStyle]}>
        <Svg width={size} height={size}>
          {segments.map((segment, i) => (
            <Path
              key={segment.id}
              d={slicePath(center, radius, i * sliceAngle, (i + 1) * sliceAngle)}
              fill={i % 2 === 0 ? colors.wheel.sliceA : colors.wheel.sliceB}
              stroke={colors.wheel.rim}
              strokeOpacity={0.12}
              strokeWidth={1}
            />
          ))}
          <Circle cx={center} cy={center} r={center - rim / 2} stroke={colors.wheel.rim} strokeWidth={rim} fill="none" />
        </Svg>

        {segments.map((segment, i) => {
          const angle = (i + 0.5) * sliceAngle;
          const { x, y } = pointAt(center, radius * ICON_DISTANCE, angle);
          return (
            <View
              key={segment.id}
              style={[
                styles.icon,
                {
                  width: iconSize,
                  height: iconSize,
                  left: x - iconSize / 2,
                  top: y - iconSize / 2,
                  transform: [{ rotate: `${angle}deg` }],
                },
              ]}>
              <WheelPrizeIcon icon={segment.icon} size={iconSize} />
            </View>
          );
        })}
      </Animated.View>

      {/* The hub stays still while the wheel turns under it. */}
      <View
        style={[
          styles.hub,
          {
            width: size * HUB_SIZE,
            height: size * HUB_SIZE,
            borderRadius: (size * HUB_SIZE) / 2,
            left: center - (size * HUB_SIZE) / 2,
            top: center - (size * HUB_SIZE) / 2,
            backgroundColor: colors.surface.top,
            borderColor: colors.wheel.rim,
          },
        ]}>
        <View style={[styles.hubDot, { backgroundColor: colors.wheel.rim }]} />
      </View>

      <Svg
        width={pointerWidth}
        height={pointerWidth}
        style={[styles.pointer, { left: center - pointerWidth / 2, top: -pointerWidth * 0.3 }]}>
        <Path
          d={`M 1 1 H ${pointerWidth - 1} L ${pointerWidth / 2} ${pointerWidth - 1} Z`}
          fill={colors.wheel.rim}
          stroke={colors.wheel.sliceB}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: {
    position: 'absolute',
  },
  pointer: {
    position: 'absolute',
  },
  hub: {
    position: 'absolute',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    ...Elevation.low,
  },
  hubDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});

import { useId } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export interface GradientFillProps {
  from: string;
  to: string;
  /** `diagonal` (top-left → bottom-right, default), `vertical` or `horizontal`. */
  direction?: 'diagonal' | 'vertical' | 'horizontal';
  /** Overall opacity of the fill. */
  opacity?: number;
  /** Opacity of each end, overriding `opacity` (e.g. `fromOpacity={0}` to fade in from transparent). */
  fromOpacity?: number;
  toOpacity?: number;
  style?: StyleProp<ViewStyle>;
}

const VECTORS = {
  diagonal: { x1: '0', y1: '0', x2: '1', y2: '1' },
  vertical: { x1: '0', y1: '0', x2: '0', y2: '1' },
  horizontal: { x1: '0', y1: '0', x2: '1', y2: '0' },
} as const;

/**
 * Absolute linear gradient filling its parent (react-native-svg, no extra package). Put it first
 * inside a view with `overflow: 'hidden'` and a border radius. Use it sparingly: primary actions,
 * XP progress, special rewards and image fades only; every other surface is solid.
 */
export function GradientFill({ from, to, direction = 'diagonal', opacity = 1, fromOpacity, toOpacity, style }: GradientFillProps) {
  const id = `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    // Explicit 100% size: on web an Svg without width/height defaults to 300×150.
    <Svg width="100%" height="100%" style={[StyleSheet.absoluteFill, style]} preserveAspectRatio="none" aria-hidden pointerEvents="none">
      <Defs>
        <LinearGradient id={id} {...VECTORS[direction]}>
          <Stop offset="0" stopColor={from} stopOpacity={fromOpacity ?? opacity} />
          <Stop offset="1" stopColor={to} stopOpacity={toOpacity ?? opacity} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

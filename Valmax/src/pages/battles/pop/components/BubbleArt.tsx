import { memo, useId } from 'react';
import Svg, { Circle, Defs, Ellipse, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

import { useColors } from '@/hooks/use-colors';

type BubbleArtProps = {
  size: number;
  /** Drawn in greys (the battle hasn't started, or I'm done). */
  muted?: boolean;
};

/**
 * A soap bubble, drawn: a clear body tinted towards the rim, a rainbow edge (pink → purple → cyan) and two
 * white glints. Artwork, so it keeps the festival colours in both themes.
 */
export const BubbleArt = memo(function BubbleArt({ size, muted = false }: BubbleArtProps) {
  const colors = useColors();
  const art = colors.festival;
  const rim = muted ? [colors.border.strong, colors.border.stronger, colors.border.strong] : [art.neon, art.glow, art.cyan];
  const tint = muted ? colors.border.strong : art.cyan;
  const r = size / 2;
  // Gradient ids are global in an SVG document (web): each bubble gets its own.
  const id = useId().replace(/:/g, '');

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <RadialGradient id={`body${id}`} cx="45%" cy="40%" r="60%">
          <Stop offset="0" stopColor={tint} stopOpacity={0.04} />
          <Stop offset="0.75" stopColor={tint} stopOpacity={0.12} />
          <Stop offset="1" stopColor={rim[1]} stopOpacity={0.35} />
        </RadialGradient>
        <LinearGradient id={`rim${id}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={rim[0]} />
          <Stop offset="0.5" stopColor={rim[1]} />
          <Stop offset="1" stopColor={rim[2]} />
        </LinearGradient>
      </Defs>
      <Circle cx={r} cy={r} r={r - 3} fill={`url(#body${id})`} stroke={`url(#rim${id})`} strokeWidth={4} />
      <Ellipse
        cx={r * 0.62}
        cy={r * 0.52}
        rx={r * 0.26}
        ry={r * 0.13}
        fill={art.onArt}
        opacity={0.85}
        transform={`rotate(-35 ${r * 0.62} ${r * 0.52})`}
      />
      <Circle cx={r * 0.42} cy={r * 0.78} r={r * 0.05} fill={art.onArt} opacity={0.7} />
      <Circle cx={r * 1.42} cy={r * 1.4} r={r * 0.09} fill={art.onArt} opacity={0.18} />
    </Svg>
  );
});

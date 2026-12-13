import { Platform, type ViewStyle } from 'react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useColors } from '@/hooks/use-colors';

type ShadowTier = 'subtle' | 'card' | 'hero';

/**
 * Seated drop shadows for Home page cards. Keeps cards grounded against the vivid photo backdrop
 * in both dark mode (deep black) and light mode (violet-ink `#191724`), with zero JS cost.
 */
export function useHomeShadow(tier: ShadowTier = 'card'): ViewStyle {
  const colors = useColors();
  const isDark = useColorScheme() === 'dark';

  const spec =
    tier === 'hero'
      ? isDark
        ? { height: 7, opacity: 0.55, radius: 14, elevation: 8 }
        : { height: 7, opacity: 0.24, radius: 14, elevation: 7 }
      : tier === 'subtle'
        ? isDark
          ? { height: 2, opacity: 0.38, radius: 6, elevation: 3 }
          : { height: 3, opacity: 0.18, radius: 6, elevation: 3 }
        : isDark
          ? { height: 5, opacity: 0.48, radius: 11, elevation: 6 }
          : { height: 5, opacity: 0.18, radius: 11, elevation: 5 };

  const webRgb = isDark ? '0, 0, 0' : '25, 23, 36';

  return Platform.select<ViewStyle>({
    web: {
      boxShadow: `0px ${spec.height}px ${spec.radius * 1.3}px rgba(${webRgb}, ${spec.opacity})`,
    } as ViewStyle,
    default: {
      shadowColor: colors.shadow.dark,
      shadowOffset: { width: 0, height: spec.height },
      shadowOpacity: spec.opacity,
      shadowRadius: spec.radius,
      elevation: spec.elevation,
    },
  })!;
}

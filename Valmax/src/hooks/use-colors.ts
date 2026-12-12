import { useColorScheme } from '@/hooks/use-color-scheme';
import { type SemanticColors, semanticColors } from '@/theme/colors';
import { useColorsOverride } from '@/theme/ColorsOverrideProvider';

/**
 * Returns the semantic color tokens for the current light/dark mode.
 * Inside a `ColorsOverrideProvider` (dev Colors page) it returns the overridden palette.
 *
 * @example
 * const colors = useColors();
 * <View style={{ backgroundColor: colors.surface.background }} />
 */
export function useColors(): SemanticColors {
  const mode = useColorScheme();
  const override = useColorsOverride();
  return override ?? semanticColors[mode];
}

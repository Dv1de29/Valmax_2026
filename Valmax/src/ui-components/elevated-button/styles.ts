import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

import type { SemanticColors } from '@/theme/colors';

/** Height of a text button. */
export const ELEVATED_BUTTON_FACE_HEIGHT = 54;

/** Diameter of an icon-only button. */
export const ICON_ONLY_SIZE = 52;

export const LOADER_SIZE = 22;

/** Outline widths: filled pills have none, `flat` has a thin one. */
export const PRESS_3D = {
  borderWidth: 0,
  borderWidthThick: 1.5,
} as const;

export type ElevatedButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'pink'
  | 'positive'
  | 'destructive'
  | 'flat';

interface VariantColors {
  /** Face color (the gradient's first stop for gradient variants). */
  face: string;
  /** Second gradient stop; `null` for a solid face. */
  faceEnd: string | null;
  /** Outline color (`flat` only). */
  lip: string;
  /** Label, icon and spinner color. */
  content: string;
  /** Outline width. */
  outline: number;
}

/**
 * Colors per variant, from the semantic tokens in `@/theme/colors`.
 * - `primary` / `accent`: the brand purple → magenta gradient (one per screen, ideally)
 * - `pink`: solid pink, no gradient, like the Quests buttons (list-row actions)
 * - `secondary`: raised surface, for the second action
 * - `flat`: transparent with a hairline outline, lowest emphasis
 * - `positive` / `destructive`: solid success / danger
 */
export const getVariantColors = (colors: SemanticColors, variant: ElevatedButtonVariant): VariantColors => {
  switch (variant) {
    case 'secondary':
      return { face: colors.surface.selected, faceEnd: null, lip: colors.surface.selected, content: colors.text.primary, outline: PRESS_3D.borderWidth };
    case 'positive':
      return { face: colors.positive.solid, faceEnd: null, lip: colors.positive.solid, content: colors.positive.onSolid, outline: PRESS_3D.borderWidth };
    case 'destructive':
      return { face: colors.negative.solid, faceEnd: null, lip: colors.negative.solid, content: colors.negative.onSolid, outline: PRESS_3D.borderWidth };
    case 'pink':
      return { face: colors.quest.pink, faceEnd: null, lip: colors.quest.pink, content: colors.quest.onPink, outline: PRESS_3D.borderWidth };
    case 'flat':
      return { face: 'transparent', faceEnd: null, lip: colors.border.stronger, content: colors.text.primary, outline: PRESS_3D.borderWidthThick };
    case 'accent':
    case 'primary':
    default:
      return { face: colors.brand.gradientStart, faceEnd: colors.brand.gradientEnd, lip: colors.brand.gradientStart, content: colors.accent.onSolid, outline: PRESS_3D.borderWidth };
  }
};

/** Button label: 16 / bold, slightly open tracking. */
export const LABEL_TEXT: TextStyle = {
  fontSize: 16,
  lineHeight: 22,
  fontWeight: '700',
  letterSpacing: 0.2,
  textAlign: 'center',
};

export const styles = StyleSheet.create({
  // Wrapper that moves down on press. Hugs its content unless full width.
  outer: { alignSelf: 'flex-start' },
  outerFullWidth: { alignSelf: 'stretch' },
  pressable: { alignSelf: 'stretch' },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  iconOnly: {
    paddingHorizontal: 0,
  },
  iconGap: {
    marginRight: 8,
  },
  disabled: {
    opacity: 0.45,
  },
  face: {
    overflow: 'hidden',
  },
  loaderContainer: {
    maxWidth: LOADER_SIZE,
    maxHeight: LOADER_SIZE,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconOnlyLoader: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

/** A text button's resting height. */
export const getRestHeight = (faceHeight: number) => faceHeight;

export const getIconOnlySizeStyle = (size: number): ViewStyle => ({
  width: size,
  height: size,
  borderRadius: size / 2,
});

/**
 * Fonts, spacing and layout constants.
 * Colors live in `@/theme/colors` (read them with `useColors()`).
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const MaxContentWidth = 800;

/** Horizontal padding of screen content. */
export const ScreenPadding = 20;

/** Corner radii. Cards are generous, controls are pills. */
export const Radius = {
  /** Chips inside cards, small tiles. */
  sm: 12,
  /** Inputs, list rows, small cards. */
  md: 18,
  /** Standard cards. */
  lg: 24,
  /** Hero cards and sheets. */
  xl: 32,
  pill: 999,
} as const;

/**
 * Type scale (system font: SF Pro on iOS, Roboto on Android). Headlines are heavy and tightly
 * tracked; labels are small uppercase with open tracking. Combine with a text color token.
 *
 * @example <Text style={[Type.title, { color: colors.text.primary }]}>Shop</Text>
 */
export const Type = {
  /** Screen-defining numbers and hero headlines (XP, "EXPLORE NIBIRU"). */
  display: { fontSize: 44, lineHeight: 48, fontWeight: '800', letterSpacing: -1.2 },
  /** Screen titles. */
  title: { fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8 },
  /** Section titles. */
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4 },
  /** Card titles. */
  subheading: { fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.2 },
  /** Body copy. */
  body: { fontSize: 15, lineHeight: 22, fontWeight: '500' },
  /** Secondary body, captions. */
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  /** Small uppercase metadata ("DAY 2 · MAINSTAGE"). */
  label: { fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' },
  /** Buttons. */
  button: { fontSize: 16, lineHeight: 22, fontWeight: '700', letterSpacing: 0.2 },
} as const;

/** Soft, colored-black shadows for floating elements (tab bar, sheets, hero cards). */
export const Elevation = {
  low: { shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  high: { shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
} as const;

/** Icon sizes: inline with text, in buttons, standalone. */
export const IconSize = {
  sm: 16,
  md: 20,
  lg: 24,
} as const;

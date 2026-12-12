import type { CSSProperties } from 'react';
import { semanticColors, type ColorMode, type SemanticColors } from '@valmax/theme/colors';

type ThemeCssVars = CSSProperties & Record<`--${string}`, string>;

export function buildThemeCssVars(colors: SemanticColors): ThemeCssVars {
  return {
    '--surface-underground': colors.surface.underground,
    '--surface-background': colors.surface.background,
    '--surface-top': colors.surface.top,
    '--surface-selected': colors.surface.selected,
    '--surface-skeleton': colors.surface.skeleton,

    '--text-primary': colors.text.primary,
    '--text-secondary': colors.text.secondary,
    '--text-tertiary': colors.text.tertiary,
    '--text-disabled': colors.text.disabled,
    '--text-inverted': colors.text.inverted,
    '--text-interactive': colors.text.interactive,

    '--border-subtle': colors.border.subtle,
    '--border-default': colors.border.default,
    '--border-strong': colors.border.strong,
    '--border-stronger': colors.border.stronger,
    '--border-accent': colors.border.accent,

    '--cta-primary': colors.cta.primary,
    '--cta-secondary': colors.cta.secondary,

    '--shadow-flat': colors.shadow.flat,
    '--shadow-dark': colors.shadow.dark,
    '--shadow-light': colors.shadow.light,

    '--accent-surface': colors.accent.surface,
    '--accent-solid': colors.accent.solid,
    '--accent-text': colors.accent.text,
    '--accent-on-solid': colors.accent.onSolid,

    '--pro-surface': colors.pro.surface,
    '--pro-solid': colors.pro.solid,
    '--pro-text': colors.pro.text,
    '--pro-on-solid': colors.pro.on_solid,

    '--positive-surface': colors.positive.surface,
    '--positive-solid': colors.positive.solid,
    '--positive-text': colors.positive.text,
    '--positive-on-solid': colors.positive.onSolid,

    '--negative-surface': colors.negative.surface,
    '--negative-solid': colors.negative.solid,
    '--negative-text': colors.negative.text,
    '--negative-on-solid': colors.negative.onSolid,

    '--caution-surface': colors.caution.surface,
    '--caution-solid': colors.caution.solid,
    '--caution-text': colors.caution.text,
    '--caution-on-solid': colors.caution.onSolid,

    '--streak-primary': colors.streak.primary,
    '--streak-text': colors.streak.text,
    '--streak-surface': colors.streak.surface,
    '--streak-solid': colors.streak.solid,
    '--streak-on-solid': colors.streak.onSolid,

    '--freeze-primary': colors.freeze.primary,
    '--freeze-text': colors.freeze.text,
    '--freeze-surface': colors.freeze.surface,
    '--freeze-solid': colors.freeze.solid,
    '--freeze-on-solid': colors.freeze.onSolid,

    '--avatar-lavender': colors.avatar.lavender,
    '--avatar-sky': colors.avatar.sky,
    '--avatar-mint': colors.avatar.mint,
    '--avatar-sun': colors.avatar.sun,
    '--avatar-peach': colors.avatar.peach,
    '--avatar-rose': colors.avatar.rose,
    '--avatar-on-color': colors.avatar.onColor,
  };
}

export function getThemeCssVars(mode: ColorMode = 'dark'): ThemeCssVars {
  return buildThemeCssVars(semanticColors[mode]);
}

import { createContext, type ReactNode, useContext } from 'react';

import type { SemanticColors } from './colors';

/**
 * Token overrides keyed by path, e.g. `{ 'accent.solid': '#FF0055' }`.
 * Used by the dev Colors page to try out new palette values.
 */
export type ColorOverrides = Record<string, string>;

const ColorsOverrideContext = createContext<SemanticColors | null>(null);

/**
 * Makes `useColors()` return `colors` for everything rendered inside, instead of the
 * app palette. Only the dev Colors page uses it; the rest of the app is unaffected.
 */
export function ColorsOverrideProvider({
  colors,
  children,
}: {
  colors: SemanticColors;
  children: ReactNode;
}) {
  return <ColorsOverrideContext.Provider value={colors}>{children}</ColorsOverrideContext.Provider>;
}

/** The overriding palette, or `null` outside a `ColorsOverrideProvider`. */
export function useColorsOverride(): SemanticColors | null {
  return useContext(ColorsOverrideContext);
}

/** Returns a copy of `base` with each `group.token` path in `overrides` replaced. */
export function applyColorOverrides(base: SemanticColors, overrides: ColorOverrides): SemanticColors {
  const result = { ...base } as Record<string, Record<string, string>>;
  for (const [path, value] of Object.entries(overrides)) {
    const [group, token] = path.split('.');
    if (!group || !token || !(group in result)) continue;
    result[group] = { ...result[group], [token]: value };
  }
  return result as unknown as SemanticColors;
}

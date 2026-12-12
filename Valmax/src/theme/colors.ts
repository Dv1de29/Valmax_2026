/**
 * Semantic color tokens for light and dark mode.
 *
 * Components read colors by role (`colors.surface.background`, `colors.text.primary`)
 * instead of raw hex values, so the palette can change without touching components.
 *
 * The values below are a starting palette: change them here to restyle the whole app.
 */

export type ColorMode = 'light' | 'dark';

export interface SemanticColors {
  /** Text colors for various text elements */
  text: {
    /** Primary text color - Use for body text, headings */
    primary: string;
    /** Secondary text color - Use for subtitles, captions */
    secondary: string;
    /** Tertiary text color - Use for de-emphasized supporting text */
    tertiary: string;
    /** Disabled text color - Use for disabled text */
    disabled: string;
    /** Inverted text color - Use for text on colored backgrounds */
    inverted: string;
    /** Interactive text color - Use for clickable text, links. Aliases accent.solid */
    interactive: string;
  };

  /** Surface colors for backgrounds and cards */
  surface: {
    /** Top-level surface - Main background */
    top: string;
    /** Background surface - Content areas */
    background: string;
    /** Underground surface - Nested surfaces, cards */
    underground: string;
    /** Selected surface - Selected state */
    selected: string;
    /** Skeleton surface - Loading placeholder blocks */
    skeleton: string;
  };

  /** CTA (Call-to-Action) colors for interactive elements */
  cta: {
    /** Primary CTA - Main buttons */
    primary: string;
    /** Secondary CTA - Secondary buttons */
    secondary: string;
  };

  /** Shadow colors */
  shadow: {
    flat: string;
    dark: string;
    light: string;
  };

  /** Border colors */
  border: {
    /** Default border - Cards, interactive surfaces */
    default: string;
    /** Subtle border - Hairline dividers */
    subtle: string;
    /** Strong border - Emphasized borders */
    strong: string;
    /** Stronger border - Maximum emphasis */
    stronger: string;
    /** Accent border - Follows accent.solid */
    accent: string;
  };

  /** Brand accent colors */
  accent: {
    /** Tinted accent background */
    surface: string;
    /** Solid accent fill */
    solid: string;
    /** Accent-colored text on plain surfaces */
    text: string;
    /** Text/icon color on top of a solid accent fill */
    onSolid: string;
  };

  /** Positive colors (success messaging) */
  positive: {
    surface: string;
    solid: string;
    text: string;
    onSolid: string;
  };

  /** Pro colors */
  pro: {
    surface: string;
    solid: string;
    text: string;
    on_solid: string;
  };

  /** Negative colors (errors, destructive actions) */
  negative: {
    surface: string;
    solid: string;
    text: string;
    onSolid: string;
  };

  /** Caution colors (warnings) */
  caution: {
    surface: string;
    solid: string;
    text: string;
    onSolid: string;
  };

  /** Success colors */
  success: {
    primary: string;
    text: string;
  };

  /** Destructive/Error colors */
  destructive: {
    primary: string;
    text: string;
  };

  /** Streak colors */
  streak: {
    primary: string;
    text: string;
    surface: string;
    solid: string;
    onSolid: string;
  };

  /** Freeze colors */
  freeze: {
    primary: string;
    text: string;
    surface: string;
    solid: string;
    onSolid: string;
  };

  /** Overlays drawn over the screen. */
  overlay: {
    /** Dims the screen behind dialogs and sheets. */
    scrim: string;
  };

  /** Backgrounds for initials avatars (no photo); each user gets one by name. */
  avatar: {
    lavender: string;
    sky: string;
    mint: string;
    sun: string;
    peach: string;
    rose: string;
    /** Initials on top of any avatar color. */
    onColor: string;
  };

  /**
   * QR codes. Always dark squares on a white background, in dark mode too: many camera scanners
   * can't read an inverted (light-on-dark) QR. The background also forms the quiet zone around it.
   */
  qr: {
    foreground: string;
    background: string;
  };

  /** Prize wheel. A bright object in both modes, so the values are the same in light and dark. */
  wheel: {
    /** Even slices (0, 2, 4…) */
    sliceA: string;
    /** Odd slices */
    sliceB: string;
    /** Outer ring and pointer */
    rim: string;
    /** Ticket icons */
    icon: string;
    /** Special prizes (gift, star, clover) */
    iconHighlight: string;
  };

  /**
   * Festival artwork on Home (hero glow, line-up cards, map teaser). Drawn scenes, not UI chrome,
   * so the values are the same in light and dark. Text on them uses `onArt`.
   */
  festival: {
    /** Deep night sky behind the art. */
    night: string;
    /** Purple glow of the hero planet and card washes. */
    glow: string;
    /** Neon pink: highlights, sunsets, the "Explore" button. */
    neon: string;
    /** Neon cyan: map paths and pins. */
    cyan: string;
    /** Warm sunset orange. */
    sunset: string;
    /** Text and icons on top of the artwork. */
    onArt: string;
    /** Secondary text on the artwork. */
    onArtMuted: string;
  };
}

const lightColors: SemanticColors = {
  text: {
    primary: '#111111',
    secondary: '#444444',
    tertiary: '#666666',
    disabled: '#AAAAAA',
    inverted: '#FFFFFF',
    interactive: '#2563EB',
  },
  surface: {
    top: '#FAFAFA',
    background: '#F2F2F2',
    underground: '#D9D9D9',
    selected: '#FFFFFF',
    skeleton: '#D9D9D9',
  },
  cta: {
    primary: '#222222',
    secondary: '#666666',
  },
  shadow: {
    flat: '#111111',
    dark: '#000000',
    light: '#D9D9D9',
  },
  border: {
    default: '#E5E5E5',
    subtle: '#F2F2F2',
    strong: '#AAAAAA',
    stronger: '#666666',
    accent: '#2563EB',
  },
  accent: {
    surface: '#EFF6FF',
    solid: '#2563EB',
    text: '#1E40AF',
    onSolid: '#FFFFFF',
  },
  positive: {
    surface: '#ECFDF5',
    solid: '#059669',
    text: '#065F46',
    onSolid: '#FFFFFF',
  },
  pro: {
    surface: '#F0F9FF',
    solid: '#0284C7',
    text: '#0284C7',
    on_solid: '#FFFFFF',
  },
  negative: {
    surface: '#FEF2F2',
    solid: '#DC2626',
    text: '#991B1B',
    onSolid: '#FFFFFF',
  },
  caution: {
    surface: '#FFFBEB',
    solid: '#FBBF24',
    text: '#92400E',
    onSolid: '#FFFFFF',
  },
  success: {
    primary: '#10B981',
    text: '#34D399',
  },
  destructive: {
    primary: '#B91C1C',
    text: '#DC2626',
  },
  streak: {
    primary: '#CD7F32',
    text: '#A0612A',
    surface: '#F5E6D3',
    solid: '#D9954E',
    onSolid: '#FFFFFF',
  },
  freeze: {
    primary: '#4FB3C8',
    text: '#2E8A9E',
    surface: '#DDF2F6',
    solid: '#4FB3C8',
    onSolid: '#FFFFFF',
  },
  overlay: {
    scrim: 'rgba(0, 0, 0, 0.5)',
  },
  avatar: {
    lavender: '#D8C8FF',
    sky: '#A8D8FF',
    mint: '#BDEFB5',
    sun: '#FFD166',
    peach: '#FFC7A8',
    rose: '#FFB3D1',
    onColor: '#111111',
  },
  qr: {
    foreground: '#111111',
    background: '#FFFFFF',
  },
  wheel: {
    sliceA: '#F2DCE3',
    sliceB: '#F7F5F6',
    rim: '#A8174A',
    icon: '#2E3A8C',
    iconHighlight: '#B3123E',
  },
  festival: {
    night: '#140A24',
    glow: '#A855F7',
    neon: '#F472B6',
    cyan: '#5EEAD4',
    sunset: '#FB923C',
    onArt: '#FFFFFF',
    onArtMuted: '#E9D5FF',
  },
};

const darkColors: SemanticColors = {
  text: {
    primary: '#FAFAFA',
    secondary: '#D4D4D4',
    tertiary: '#A3A3A3',
    disabled: '#A3A3A3',
    inverted: '#111111',
    interactive: '#2563EB',
  },
  surface: {
    top: '#1A1A1A',
    background: '#111111',
    underground: '#000000',
    selected: '#2A2A2A',
    skeleton: '#2A2A2A',
  },
  cta: {
    primary: '#2563EB',
    secondary: '#1E40AF',
  },
  shadow: {
    flat: '#111111',
    dark: '#000000',
    light: '#000000',
  },
  border: {
    default: '#2A2A2A',
    subtle: '#111111',
    strong: '#404040',
    stronger: '#666666',
    accent: '#2563EB',
  },
  accent: {
    surface: '#172554',
    solid: '#2563EB',
    text: '#BFDBFE',
    onSolid: '#FFFFFF',
  },
  positive: {
    surface: '#022C22',
    solid: '#10B981',
    text: '#A7F3D0',
    onSolid: '#FFFFFF',
  },
  pro: {
    surface: '#075985',
    solid: '#0284C7',
    text: '#7DD3FC',
    on_solid: '#FFFFFF',
  },
  negative: {
    surface: '#450A0A',
    solid: '#EF4444',
    text: '#FECACA',
    onSolid: '#FFFFFF',
  },
  caution: {
    surface: '#451A03',
    solid: '#F59E0B',
    text: '#FDE68A',
    onSolid: '#FFFFFF',
  },
  success: {
    primary: '#10B981',
    text: '#34D399',
  },
  destructive: {
    primary: '#B91C1C',
    text: '#DC2626',
  },
  streak: {
    primary: '#CD7F32',
    text: '#E0A872',
    surface: '#5C3A1A',
    solid: '#D9954E',
    onSolid: '#FFFFFF',
  },
  freeze: {
    primary: '#4FB3C8',
    text: '#8FD3E2',
    surface: '#1D4F5A',
    solid: '#4FB3C8',
    onSolid: '#FFFFFF',
  },
  overlay: {
    scrim: 'rgba(0, 0, 0, 0.5)',
  },
  avatar: {
    lavender: '#D8C8FF',
    sky: '#A8D8FF',
    mint: '#BDEFB5',
    sun: '#FFD166',
    peach: '#FFC7A8',
    rose: '#FFB3D1',
    onColor: '#111111',
  },
  qr: {
    foreground: '#111111',
    background: '#FFFFFF',
  },
  wheel: {
    sliceA: '#F2DCE3',
    sliceB: '#F7F5F6',
    rim: '#A8174A',
    icon: '#2E3A8C',
    iconHighlight: '#B3123E',
  },
  festival: {
    night: '#140A24',
    glow: '#A855F7',
    neon: '#F472B6',
    cyan: '#5EEAD4',
    sunset: '#FB923C',
    onArt: '#FFFFFF',
    onArtMuted: '#E9D5FF',
  },
};

export const semanticColors: Record<ColorMode, SemanticColors> = {
  light: lightColors,
  dark: darkColors,
};

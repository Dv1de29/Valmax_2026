/**
 * Semantic color tokens for light and dark mode.
 *
 * Components read colors by role (`colors.surface.background`, `colors.text.primary`)
 * instead of raw hex values, so the palette can change without touching components.
 *
 * Valmax design language: a premium dark festival universe. Deep night backgrounds, layered
 * violet-tinted surfaces, and neon used as an accent (purple, magenta, cyan, warm sunset), never as
 * the whole design. Light mode keeps the same hues on soft lilac-white surfaces.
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
    /** Dark frosted pills and chips floating on the artwork. */
    glass: string;
    /** Faint white for tracks and dividers on the artwork. */
    veil: string;
    /** Text and icons on top of the artwork. */
    onArt: string;
    /** Secondary text on the artwork. */
    onArtMuted: string;
  };

  /**
   * The Quests screen: an always-dark, immersive space (like the map), so the same in light and dark.
   * Pink is the accent, sky blue the secondary accent; no purple, no gradients.
   */
  quest: {
    night: string;
    panel: string;
    panelRaised: string;
    line: string;
    lineStrong: string;
    text: string;
    textMuted: string;
    textFaint: string;
    pink: string;
    pinkSoft: string;
    sky: string;
    skySoft: string;
    success: string;
    successSoft: string;
    onPink: string;
  };

  /**
   * Shop product illustrations: one sky (start → end) per category. Artwork, so the same in light
   * and dark; icons and text on it use `festival.onArt`.
   */
  shopArt: {
    foodStart: string;
    foodEnd: string;
    drinksStart: string;
    drinksEnd: string;
    merchStart: string;
    merchEnd: string;
    perksStart: string;
    perksEnd: string;
    /** The featured banner: sky blue, with navy text. */
    banner: string;
    bannerText: string;
  };

  /**
   * The one brand gradient (purple → pink). Only for primary actions, XP progress and special
   * rewards; every other surface is solid.
   */
  brand: {
    gradientStart: string;
    gradientEnd: string;
    /** Translucent floating surface: the tab bar. */
    glass: string;
  };
}

const lightColors: SemanticColors = {
  text: {
    primary: '#191724',
    secondary: '#696779',
    tertiary: '#8C8A9B',
    disabled: '#B9B7C6',
    inverted: '#FFFFFF',
    interactive: '#7234CF',
  },
  surface: {
    top: '#FFFFFF',
    background: '#F7F6FC',
    underground: '#F0EFF7',
    selected: '#ECEAF4',
    skeleton: '#ECEAF4',
  },
  cta: {
    primary: '#8B45E8',
    secondary: '#F0EFF7',
  },
  shadow: {
    flat: '#191724',
    dark: '#191724',
    light: '#E2E0EB',
  },
  border: {
    default: '#EAE8F1',
    subtle: '#F2F1F7',
    strong: '#DCD9E6',
    stronger: '#A9A6B8',
    accent: '#8B45E8',
  },
  accent: {
    surface: '#F3ECFD',
    solid: '#8B45E8',
    text: '#7234CF',
    onSolid: '#FFFFFF',
  },
  positive: {
    surface: '#E3F6EE',
    solid: '#1FA676',
    text: '#137351',
    onSolid: '#FFFFFF',
  },
  pro: {
    surface: '#C4EEFE',
    solid: '#1C98B3',
    text: '#126C80',
    on_solid: '#FFFFFF',
  },
  negative: {
    surface: '#FCE8EE',
    solid: '#DC3D63',
    text: '#B0274A',
    onSolid: '#FFFFFF',
  },
  caution: {
    surface: '#FDF0E4',
    solid: '#E58A3F',
    text: '#A0571A',
    onSolid: '#FFFFFF',
  },
  success: {
    primary: '#1FA676',
    text: '#137351',
  },
  destructive: {
    primary: '#DC3D63',
    text: '#B0274A',
  },
  streak: {
    primary: '#FC4F9A',
    text: '#C42A6E',
    surface: '#FFE8F2',
    solid: '#FC4F9A',
    onSolid: '#FFFFFF',
  },
  freeze: {
    primary: '#1C98B3',
    text: '#126C80',
    surface: '#E3F4F8',
    solid: '#1C98B3',
    onSolid: '#FFFFFF',
  },
  overlay: {
    scrim: 'rgba(25, 23, 36, 0.40)',
  },
  avatar: {
    lavender: '#E6DAFB',
    sky: '#D6ECF6',
    mint: '#D5F1E4',
    sun: '#FBEACB',
    peach: '#FBDCCB',
    rose: '#FADBEA',
    onColor: '#191724',
  },
  qr: {
    foreground: '#111111',
    background: '#FFFFFF',
  },
  wheel: {
    sliceA: '#EFE4FD',
    sliceB: '#FFFFFF',
    rim: '#8B45E8',
    icon: '#7234CF',
    iconHighlight: '#E0559F',
  },
  festival: {
    night: '#0D0B1C',
    glow: '#A855F7',
    neon: '#F4519E',
    cyan: '#55DDF5',
    sunset: '#FF9B64',
    glass: 'rgba(13, 11, 28, 0.62)',
    veil: 'rgba(255, 255, 255, 0.16)',
    onArt: '#FFFFFF',
    onArtMuted: '#D9D1F2',
  },
  quest: {
    night: '#0A0C12',
    panel: '#12151D',
    panelRaised: '#191D28',
    line: 'rgba(255, 255, 255, 0.07)',
    lineStrong: 'rgba(255, 255, 255, 0.14)',
    text: '#F4F6FA',
    textMuted: '#A0A8B8',
    textFaint: '#626B7D',
    pink: '#FC4F9A',
    pinkSoft: 'rgba(252, 79, 154, 0.14)',
    sky: '#46C8FC',
    skySoft: 'rgba(70, 200, 252, 0.12)',
    success: '#3DDC97',
    successSoft: 'rgba(61, 220, 151, 0.13)',
    onPink: '#FFFFFF',
  },
  shopArt: {
    foodStart: '#FFB36B',
    foodEnd: '#E8574A',
    drinksStart: '#FF8BC2',
    drinksEnd: '#B547E0',
    merchStart: '#1B2A5C',
    merchEnd: '#2F86D9',
    perksStart: '#5B2BC4',
    perksEnd: '#EF65B2',
    banner: '#46C8FC',
    bannerText: '#0B1A3D',
  },
  brand: {
    gradientStart: '#8B45E8',
    gradientEnd: '#EF65B2',
    glass: 'rgba(255, 255, 255, 0.94)',
  },
};

/** Sophisticated neutral dark: graphite surfaces, purple and pink only as accents. */
const darkColors: SemanticColors = {
  text: {
    primary: '#F7F7FA',
    secondary: '#A7A9B5',
    tertiary: '#7E8190',
    disabled: '#555866',
    inverted: '#101116',
    interactive: '#C6A4FA',
  },
  surface: {
    top: '#191B23',
    background: '#101116',
    underground: '#14151B',
    selected: '#22252F',
    skeleton: '#22252F',
  },
  cta: {
    primary: '#A066F0',
    secondary: '#22252F',
  },
  shadow: {
    flat: '#000000',
    dark: '#000000',
    light: '#000000',
  },
  border: {
    default: '#252833',
    subtle: '#1D1F28',
    strong: '#30333F',
    stronger: '#454959',
    accent: '#A066F0',
  },
  accent: {
    surface: '#2A2438',
    solid: '#A066F0',
    text: '#C6A4FA',
    onSolid: '#FFFFFF',
  },
  positive: {
    surface: '#16292A',
    solid: '#45C996',
    text: '#7ADDB6',
    onSolid: '#06150F',
  },
  pro: {
    surface: '#172A33',
    solid: '#4CC4DD',
    text: '#86D8EA',
    on_solid: '#04161B',
  },
  negative: {
    surface: '#33191F',
    solid: '#F2617F',
    text: '#FF93A8',
    onSolid: '#FFFFFF',
  },
  caution: {
    surface: '#30251B',
    solid: '#F09A5C',
    text: '#F6BB8E',
    onSolid: '#1A0D04',
  },
  success: {
    primary: '#45C996',
    text: '#7ADDB6',
  },
  destructive: {
    primary: '#F2617F',
    text: '#FF93A8',
  },
  streak: {
    primary: '#F4579F',
    text: '#F79AC4',
    surface: '#35202B',
    solid: '#F4579F',
    onSolid: '#FFFFFF',
  },
  freeze: {
    primary: '#4CC4DD',
    text: '#86D8EA',
    surface: '#172A33',
    solid: '#4CC4DD',
    onSolid: '#04161B',
  },
  overlay: {
    scrim: 'rgba(5, 5, 8, 0.68)',
  },
  avatar: {
    lavender: '#C9B5F5',
    sky: '#A9D9EC',
    mint: '#A9E2C9',
    sun: '#F2D39A',
    peach: '#F2BFA4',
    rose: '#F2B3D2',
    onColor: '#14151B',
  },
  qr: {
    foreground: '#111111',
    background: '#FFFFFF',
  },
  wheel: {
    sliceA: '#2A2438',
    sliceB: '#22252F',
    rim: '#A066F0',
    icon: '#C6A4FA',
    iconHighlight: '#EF65B2',
  },
  festival: {
    night: '#0D0B1C',
    glow: '#A855F7',
    neon: '#F4519E',
    cyan: '#55DDF5',
    sunset: '#FF9B64',
    glass: 'rgba(13, 11, 28, 0.62)',
    veil: 'rgba(255, 255, 255, 0.16)',
    onArt: '#FFFFFF',
    onArtMuted: '#D9D1F2',
  },
  quest: {
    night: '#0A0C12',
    panel: '#12151D',
    panelRaised: '#191D28',
    line: 'rgba(255, 255, 255, 0.07)',
    lineStrong: 'rgba(255, 255, 255, 0.14)',
    text: '#F4F6FA',
    textMuted: '#A0A8B8',
    textFaint: '#626B7D',
    pink: '#FC4F9A',
    pinkSoft: 'rgba(252, 79, 154, 0.14)',
    sky: '#46C8FC',
    skySoft: 'rgba(70, 200, 252, 0.12)',
    success: '#3DDC97',
    successSoft: 'rgba(61, 220, 151, 0.13)',
    onPink: '#FFFFFF',
  },
  shopArt: {
    foodStart: '#FFB36B',
    foodEnd: '#E8574A',
    drinksStart: '#FF8BC2',
    drinksEnd: '#B547E0',
    merchStart: '#1B2A5C',
    merchEnd: '#2F86D9',
    perksStart: '#5B2BC4',
    perksEnd: '#EF65B2',
    banner: '#46C8FC',
    bannerText: '#0B1A3D',
  },
  brand: {
    gradientStart: '#9B5CF0',
    gradientEnd: '#E95DAA',
    glass: 'rgba(25, 27, 35, 0.94)',
  },
};

export const semanticColors: Record<ColorMode, SemanticColors> = {
  light: lightColors,
  dark: darkColors,
};

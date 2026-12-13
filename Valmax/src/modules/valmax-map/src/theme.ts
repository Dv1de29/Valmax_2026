import { Platform } from 'react-native';
import type { MapPin } from './types';

/** Valmax palette, matched to the app's design tokens (`theme/colors.ts`, dark mode). */
export const VX = {
  obsidian: '#080812',
  glass: 'rgba(22, 20, 38, 0.88)',
  glassStrong: 'rgba(22, 20, 38, 0.97)',
  glassSoft: 'rgba(22, 20, 38, 0.62)',
  magenta: '#F4519E',
  amber: '#FF9B64',
  cyan: '#55DDF5',
  violet: '#A855F7',
  white: '#FFFFFF',
  text: '#FFFFFF',
  textDim: 'rgba(255, 255, 255, 0.66)',
  textMute: 'rgba(255, 255, 255, 0.42)',
  line: 'rgba(255, 255, 255, 0.10)',
  lineStrong: 'rgba(255, 255, 255, 0.22)',
  locked: '#74718A',
  success: '#45D6A0',
  danger: '#FF5C8A',
  coral: '#FF7A59',
  coralSoft: 'rgba(255, 122, 89, 0.16)',
  star: '#FFB547',
  violetSoft: 'rgba(168, 85, 247, 0.14)',
  coralDeep: '#C2412D',
  violetDeep: '#7C3AED',
} as const;

export const FONT = {
  /** Heavy condensed-looking system face; swap for your brand font (e.g. a GTA-style display face). */
  display: Platform.select({ ios: 'AvenirNext-HeavyItalic', default: undefined }),
  body: Platform.select({ ios: 'AvenirNext-DemiBold', default: undefined }),
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }),
} as const;

/** Neon colour per official legend category. */
export const CATEGORY_COLORS: Record<string, string> = {
  'LOCATII NIBIRU': VX.magenta,
  EXPERIENTE: VX.cyan,
  'MUSIC SPOT': VX.violet,
  SPORT: VX.amber,
  'FOOD CORNER': '#FFB547',
  'CAFENEA / BAR': '#FF7A59',
  'FASHION STREET': '#FF6FD8',
  PARTENERI: '#FF8FC7',
  FACILITATI: '#7CF7FF',
  HARTA: '#B9B3D9',
};

/** Preferred chip order; unknown categories are appended. */
export const CATEGORY_ORDER = [
  'LOCATII NIBIRU',
  'EXPERIENTE',
  'MUSIC SPOT',
  'SPORT',
  'FOOD CORNER',
  'CAFENEA / BAR',
  'FASHION STREET',
  'PARTENERI',
  'FACILITATI',
  'HARTA',
];

export function categoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? VX.cyan;
}

/** Short glyph drawn inside a marker: the legend code when there is one, otherwise a facility symbol. */
export function pinGlyph(pin: MapPin): string {
  if (pin.code && pin.code.length <= 2) return pin.code;
  const n = pin.officialName.toUpperCase();
  if (pin.id.startsWith('acces_')) return '⇥';
  if (n.includes('TOALETA')) return 'WC';
  if (n.includes('SPITAL') || n.includes('MEDICI')) return '+';
  if (n.includes('ATM') || n.includes('TOP-UP')) return '$';
  if (n.includes('HELP')) return 'i';
  if (n.includes('MAI')) return '⛉';
  if (n.includes('BILETE')) return '▤';
  if (pin.category === 'FOOD CORNER') return '◉';
  if (pin.category === 'FASHION STREET') return '◈';
  if (pin.category === 'CAFENEA / BAR') return '◍';
  if (pin.category === 'HARTA') return '◇';
  return '•';
}

/** Compact display name for markers (drops "by ..." sponsor suffixes and bracketed notes). */
export function shortName(pin: MapPin, max = 18): string {
  let s = pin.officialName.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+by\s+.*/i, '').trim();
  if (s.includes(':')) s = s.split(':')[0];
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export function formatXp(xp: number): string {
  return String(Math.round(xp)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function radiusLabel(pin: MapPin): string {
  switch (pin.radiusType) {
    case 'DISTRICT':
      return 'DISTRICT ZONE · LARGE RADIUS';
    case 'GATE':
      return 'ENTRANCE ZONE';
    default:
      return 'LOCAL SPOT · SMALL RADIUS';
  }
}

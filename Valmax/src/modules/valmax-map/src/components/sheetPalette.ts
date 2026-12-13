import { VX } from '../theme';

/**
 * Solid colours of the venue / package sheet. A host app passes its own (from its light or dark theme) through
 * `<ValmaxFestivalMap sheetPalette>`, so the sheet looks native to it; the default is a neutral dark one.
 * One accent (`accent`) and one secondary accent (`info`); no gradients, no glow.
 */
export interface SheetPalette {
  /** The sheet itself. */
  background: string;
  /** Cards and the close button on the sheet. */
  surface: string;
  /** Hairlines: card edges, dividers. */
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  /** Primary actions, XP, progress. */
  accent: string;
  onAccent: string;
  accentSoft: string;
  /** Location / status information. */
  info: string;
  infoSoft: string;
  success: string;
  successSoft: string;
  /** Dims the map behind the sheet. */
  scrim: string;
}

export const DEFAULT_SHEET_PALETTE: SheetPalette = {
  background: '#101116',
  surface: '#191B23',
  border: 'rgba(255, 255, 255, 0.08)',
  text: '#F4F6FA',
  textMuted: '#A0A8B8',
  textFaint: '#7C8597',
  accent: '#FC4F9A',
  onAccent: '#FFFFFF',
  accentSoft: 'rgba(252, 79, 154, 0.14)',
  info: '#46C8FC',
  infoSoft: 'rgba(70, 200, 252, 0.12)',
  success: '#3DDC97',
  successSoft: 'rgba(61, 220, 151, 0.13)',
  scrim: 'rgba(5, 5, 8, 0.55)',
};

export interface SheetAccentTones {
  coral: string;
  violet: string;
}

export function sheetAccentTones(palette: SheetPalette): SheetAccentTones {
  return isLightHex(palette.background) ? { coral: VX.coralDeep, violet: VX.violetDeep } : { coral: VX.coral, violet: VX.violet };
}

function isLightHex(color: string): boolean {
  const match = /^#([0-9a-f]{6})$/i.exec(color);
  if (!match) return false;
  const value = parseInt(match[1], 16);
  const r = value >> 16;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

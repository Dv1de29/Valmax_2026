import { VX } from '../theme';
import type { SellyReaction } from './sellyAssets';

export type SellyTarget = 'mainStage' | 'package' | 'nextZone';
export type SellyTaskId = 'mainStage' | 'package' | 'explore';

export interface CaptionCue {
  at: number;
  text: string;
}

export interface TourCue {
  at: number;
  target: SellyTarget;
  spotlight?: boolean;
}

export const BRIEFING_CAPTIONS: CaptionCue[] = [
  { at: 0, text: 'Salut! Bine ai venit la Nibiru!' },
  { at: 1.9, text: 'Uite care-i treaba pe azi.' },
  { at: 3.3, text: 'Ai de explorat harta, de deblocat scenele principale' },
  { at: 6.3, text: 'și de prins pachetele ascunse prin festival.' },
  { at: 8.75, text: 'Fiecare zonă descoperită îți aduce XP și recompense în aplicație.' },
  { at: 13, text: 'Hai, dă-i drumul și ne vedem la Main Stage!' },
];

export const CAPTION_KEYWORDS: { word: string; color: string }[] = [
  { word: 'pachetele ascunse', color: VX.amber },
  { word: 'Main Stage', color: VX.magenta },
  { word: 'Nibiru', color: VX.cyan },
  { word: 'XP', color: VX.amber },
];

export const BRIEFING_TOUR: TourCue[] = [
  { at: 6.6, target: 'package' },
  { at: 8.7, target: 'mainStage', spotlight: true },
];

export const SELLY_TASKS: { id: SellyTaskId; label: string; target: SellyTarget; color: string }[] = [
  { id: 'mainStage', label: 'Deblochează Main Stage', target: 'mainStage', color: VX.magenta },
  { id: 'package', label: 'Prinde 1 Hidden Package', target: 'package', color: VX.amber },
  { id: 'explore', label: 'Descoperă 25% din hartă', target: 'nextZone', color: VX.cyan },
];

export const EXPLORE_GOAL_PERCENT = 25;

export const REACTION_LINES: Record<SellyReaction, string> = {
  zoneUnlock: 'Forță! Tocmai ai deblocat o nouă zonă!',
  packageFound: 'Bine bă! Ai găsit pachetul ascuns! Vezi ce-ai primit în profil!',
};

export const REACTION_COLORS: Record<SellyReaction, string> = {
  zoneUnlock: VX.magenta,
  packageFound: VX.amber,
};

export const SELLY_COPY = {
  badge: 'SELLY · FESTIVAL HOST',
  playing: 'BRIEFING-UL ZILEI',
  muted: 'PE MUT · DOAR SUBTITRARE',
  blocked: 'ATINGE ▶ CA S-O AUZI PE SELLY',
  listen: 'Ascultă briefing-ul',
  mute: 'Oprește sunetul',
  unmute: 'Pornește sunetul',
  replay: 'Reia briefing-ul',
  close: 'Închide briefing-ul',
  open: 'Deschide briefing-ul Selly',
  spotlight: 'MAIN STAGE',
} as const;

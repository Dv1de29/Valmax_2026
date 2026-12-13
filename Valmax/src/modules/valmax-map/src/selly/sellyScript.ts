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
  { at: 3.25, text: 'Ai de explorat harta, de deblocat scenele principale' },
  { at: 6.55, text: 'și de prins pachetele ascunse prin festival.' },
  { at: 9.05, text: 'Fiecare zonă descoperită îți aduce XP și recompense în aplicație.' },
  { at: 13.4, text: 'Hai, dă-i drumul și ne vedem la Nibiru Arena!' },
];

export const CAPTION_KEYWORDS: { word: string; color: string }[] = [
  { word: 'pachetele ascunse', color: VX.amber },
  { word: 'Nibiru Arena', color: VX.magenta },
  { word: 'Nibiru', color: VX.cyan },
  { word: 'XP', color: VX.amber },
];

export const BRIEFING_TOUR: TourCue[] = [
  { at: 6.95, target: 'package' },
  { at: 9, target: 'mainStage', spotlight: true },
];

export const SELLY_TASKS: { id: SellyTaskId; label: string; target: SellyTarget; color: string }[] = [
  { id: 'mainStage', label: 'Deblochează Nibiru Arena', target: 'mainStage', color: VX.magenta },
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
  blocked: 'ATINGE ▶ CA SĂ-L AUZI PE SELLY',
  listen: 'Ascultă briefing-ul',
  mute: 'Oprește sunetul',
  unmute: 'Pornește sunetul',
  replay: 'Reia briefing-ul',
  close: 'Închide briefing-ul',
  open: 'Deschide briefing-ul Selly',
  spotlight: 'NIBIRU ARENA',
  ask: 'Întreabă-l pe Selly AI',
} as const;

export const SELLY_LIVE_PROMPTS = [
  'Am 40 min până la concert, mi-e foame și vreau XP',
  'Unde mănânc bun și fără coadă acum?',
  'Ce quest-uri și drop-uri rapide am aproape?',
] as const;

export const SELLY_LIVE_INTRO =
  'Salut! Sunt Selly, co-pilotul tău AI la Nibiru. Întreabă-mă unde mănânci, ce quest-uri ai aproape sau cum prinzi concertul de la Nibiru Arena.';

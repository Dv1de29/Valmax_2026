import type { AudioSource } from 'expo-audio';
import type { ImageSourcePropType } from 'react-native';

export type SellyClip = 'briefing' | 'zoneUnlock' | 'packageFound';
export type SellyReaction = Exclude<SellyClip, 'briefing'>;

export interface SellyClipAsset {
  source: AudioSource | null;
  fallbackSeconds: number;
}

const files = require.context('../../assets/selly', false, /^\.\/(selly-avatar\.png|briefing\.mp3|zone-unlock\.mp3|package-found\.mp3)$/);
const available = new Set(files.keys());

function pick<T>(fileName: string): T | null {
  const key = `./${fileName}`;
  return available.has(key) ? files<T>(key) : null;
}

export const SELLY_AVATAR = pick<ImageSourcePropType>('selly-avatar.png');

export const SELLY_CLIPS: Record<SellyClip, SellyClipAsset> = {
  briefing: { source: pick<AudioSource>('briefing.mp3'), fallbackSeconds: 16.58 },
  zoneUnlock: { source: pick<AudioSource>('zone-unlock.mp3'), fallbackSeconds: 3.1 },
  packageFound: { source: pick<AudioSource>('package-found.mp3'), fallbackSeconds: 3.5 },
};

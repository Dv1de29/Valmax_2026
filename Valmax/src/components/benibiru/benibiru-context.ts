import { createContext, useContext } from 'react';

import type { DualPhoto, MyInstant } from '@/store/benibiru/benibiru.types';

export interface BeNibiruContextValue {
  enabled: boolean;
  liveDeadline: number | null;
  openCapture: () => void;
  dismissLive: () => void;
  triggerNow: () => void;
  notifyIn: (ms: number) => void;
  resetDemo: () => void;
  publish: (photo: DualPhoto) => MyInstant;
}

export const BeNibiruContext = createContext<BeNibiruContextValue | null>(null);

export function useBeNibiru(): BeNibiruContextValue {
  const value = useContext(BeNibiruContext);
  if (!value) throw new Error('useBeNibiru must be used inside BeNibiruProvider');
  return value;
}

import type { RefObject } from 'react';

import { BENIBIRU_COPY } from '@/constants/benibiru';

import type { DualPhotoCardElement } from './components/DualPhotoCard';

export async function shareDualPhoto(_card: RefObject<DualPhotoCardElement | null>): Promise<boolean> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return true;
  try {
    await navigator.share({ title: 'BeNibiru', text: BENIBIRU_COPY.shareMessage });
    return true;
  } catch {
    return false;
  }
}

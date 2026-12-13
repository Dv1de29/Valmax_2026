import type { RefObject } from 'react';

import { BENIBIRU_COPY } from '@/constants/benibiru';

import type { DualPhotoCardElement } from './components/DualPhotoCard';
import type { ShareOutcome } from './share-outcome';

async function copyShareText(): Promise<void> {
  try {
    await navigator.clipboard?.writeText(BENIBIRU_COPY.shareMessage);
  } catch {
    return;
  }
}

export async function shareDualPhoto(_card: RefObject<DualPhotoCardElement | null>, _signal: AbortSignal): Promise<ShareOutcome> {
  if (typeof navigator === 'undefined') return 'failed';
  if (typeof navigator.share !== 'function') {
    await copyShareText();
    return 'confirm';
  }
  try {
    await navigator.share({ title: 'BeNibiru', text: BENIBIRU_COPY.shareMessage });
    return 'shared';
  } catch (error) {
    return error instanceof Error && error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}

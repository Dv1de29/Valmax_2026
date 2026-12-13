import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import { Share } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { BENIBIRU_COPY } from '@/constants/benibiru';

import type { DualPhotoCardElement } from './components/DualPhotoCard';
import { shareWithHandoff } from './share-handoff';
import type { ShareOutcome } from './share-outcome';

async function openShareSheet(card: RefObject<DualPhotoCardElement | null>): Promise<() => Promise<unknown>> {
  if (card.current && (await Sharing.isAvailableAsync())) {
    const uri = await captureRef(card, { format: 'jpg', quality: 0.92, result: 'tmpfile' });
    return () => Sharing.shareAsync(uri, { mimeType: 'image/jpeg', dialogTitle: 'Distribuie BeNibiru' });
  }
  return () => Share.share({ message: BENIBIRU_COPY.shareMessage });
}

export async function shareDualPhoto(card: RefObject<DualPhotoCardElement | null>, signal: AbortSignal): Promise<ShareOutcome> {
  try {
    const open = await openShareSheet(card);
    return (await shareWithHandoff(open, signal)) ? 'shared' : 'cancelled';
  } catch {
    return 'failed';
  }
}

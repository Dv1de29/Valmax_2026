import type { RefObject } from 'react';
import { Share } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { BENIBIRU_COPY } from '@/constants/benibiru';

import type { DualPhotoCardElement } from './components/DualPhotoCard';
import type { ShareOutcome } from './share-outcome';

const toFileUrl = (path: string) => (path.startsWith('file://') ? path : `file://${path}`);

export async function shareDualPhoto(card: RefObject<DualPhotoCardElement | null>, _signal: AbortSignal): Promise<ShareOutcome> {
  try {
    const url = card.current ? toFileUrl(await captureRef(card, { format: 'jpg', quality: 0.92, result: 'tmpfile' })) : undefined;
    const result = await Share.share(url ? { url, message: BENIBIRU_COPY.shareMessage } : { message: BENIBIRU_COPY.shareMessage });
    return result.action === Share.sharedAction ? 'shared' : 'cancelled';
  } catch {
    return 'failed';
  }
}

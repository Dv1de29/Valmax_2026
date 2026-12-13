import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import { Share } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { BENIBIRU_COPY } from '@/constants/benibiru';

import type { DualPhotoCardElement } from './components/DualPhotoCard';

export async function shareDualPhoto(card: RefObject<DualPhotoCardElement | null>): Promise<boolean> {
  try {
    if (card.current && (await Sharing.isAvailableAsync())) {
      const uri = await captureRef(card, { format: 'jpg', quality: 0.92, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle: 'Distribuie BeNibiru' });
      return true;
    }
    const result = await Share.share({ message: BENIBIRU_COPY.shareMessage });
    return result.action !== Share.dismissedAction;
  } catch {
    return false;
  }
}

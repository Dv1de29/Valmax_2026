import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Platform } from 'react-native';

import { apiErrorMessage } from '@/services/api/api-error';
import { useAppDispatch } from '@/store';
import { changeAvatar, clearAvatar } from '@/store/auth/auth.thunks';

/** Photos are shrunk to this width before upload (~50-100 KB as JPEG). */
const AVATAR_WIDTH = 512;
const JPEG_QUALITY = 0.8;

/**
 * Change or remove the profile photo: opens the photo library (square crop), shrinks the
 * picked image, uploads it and updates the signed-in user. The system photo picker
 * needs no permission prompt.
 */
export function useAvatarPicker(hasPhoto: boolean) {
  const dispatch = useAppDispatch();
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (task: () => Promise<void>, fallback: string) => {
    setError(null);
    setIsUploading(true);
    try {
      await task();
    } catch (cause) {
      setError(apiErrorMessage(cause, fallback));
    } finally {
      setIsUploading(false);
    }
  };

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (result.canceled) return;
    const asset = result.assets[0];

    await run(async () => {
      const context = ImageManipulator.manipulate(asset.uri);
      if (asset.width > AVATAR_WIDTH) context.resize({ width: AVATAR_WIDTH });
      const image = await context.renderAsync();
      const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
      await dispatch(changeAvatar({ uri: saved.uri, mimeType: 'image/jpeg', name: 'avatar.jpg' }));
    }, "Couldn't update your photo. Please try again.");
  };

  const removePhoto = () => run(() => dispatch(clearAvatar()), "Couldn't remove your photo. Please try again.");

  /** Tap on the photo: pick directly, or offer Change / Remove when there is one. */
  const onPressPhoto = () => {
    // Alert buttons don't work on web, so it always opens the picker there.
    if (!hasPhoto || Platform.OS === 'web') {
      void pickPhoto();
      return;
    }
    Alert.alert('Profile photo', undefined, [
      { text: 'Choose new photo', onPress: () => void pickPhoto() },
      { text: 'Remove photo', style: 'destructive', onPress: () => void removePhoto() },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return { onPressPhoto, isUploading, error };
}

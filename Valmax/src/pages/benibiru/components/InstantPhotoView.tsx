import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import type { InstantPhoto } from '@/store/benibiru/benibiru.types';

import { ScenePhoto } from './ScenePhoto';

export function InstantPhotoView({ photo }: { photo: InstantPhoto }) {
  if (photo.kind === 'scene') return <ScenePhoto scene={photo.scene} />;
  return <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={0} />;
}

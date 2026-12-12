import type { ImageSourcePropType } from 'react-native';
import type { MapVariant } from './types';

/** Self-contained map artwork (2400×1500, same camera as nibiru_pins.json). */
export const MAP_IMAGES: Record<MapVariant | 'fog', ImageSourcePropType> = {
  night: require('../assets/nibiru_map_night.webp'),
  day: require('../assets/nibiru_map_day.webp'),
  fog: require('../assets/nibiru_map_fog.webp'),
};

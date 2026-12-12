export { ValmaxFestivalMap, type ValmaxFestivalMapProps } from './src/ValmaxFestivalMap';
export { useValmaxMap, type ValmaxMapController, type UseValmaxMapOptions, type UnlockMethod } from './src/hooks/useValmaxMap';

export { MapViewport, type MapViewportHandle, type MapViewportProps, type CanvasSize } from './src/components/MapViewport';
export { FogOfWarLayer, type FogOfWarLayerProps } from './src/components/FogOfWarLayer';
export { PinOverlay, isPinVisible, type PinOverlayProps } from './src/components/PinOverlay';
export { SecretDropsLayer, type SecretDropsLayerProps } from './src/components/SecretDropsLayer';
export { VenueBottomSheet, type VenueBottomSheetProps, type VenueSheetContent } from './src/components/VenueBottomSheet';
export { ValmaxHud, type ValmaxHudProps, type HudFilter } from './src/components/ValmaxHud';
export { UnlockBanner, type UnlockBannerProps } from './src/components/UnlockBanner';
export { DemoDrawer, type DemoDrawerProps } from './src/components/DemoDrawer';

export {
  API_BASE_URL,
  USE_MOCK_API,
  FALLBACK_TO_MOCK_ON_NETWORK_ERROR,
  createValmaxMapApi,
  valmaxMapApi,
  HttpValmaxMapApi,
  MockMapBackend,
  ValmaxApiError,
  type ValmaxApiOptions,
  type ValmaxMapApi,
} from './src/services/valmaxMapApi';

export { NIBIRU_PINS_FILE, DEFAULT_MAP_MODEL, buildMapModel, type MapModel } from './src/data/pins';
export { MAP_IMAGES } from './src/assets';
export { VX as VALMAX_COLORS, CATEGORY_COLORS } from './src/theme';
export * from './src/types';

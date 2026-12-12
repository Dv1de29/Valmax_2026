export { ValmaxFestivalMap, type ValmaxFestivalMapProps } from './src/ValmaxFestivalMap';
export { useValmaxMap, type ValmaxMapController, type UseValmaxMapOptions } from './src/hooks/useValmaxMap';
export { usePlayerLocation, type PlayerLocation, type UsePlayerLocationOptions } from './src/hooks/usePlayerLocation';
export { useExploration, type Exploration } from './src/hooks/useExploration';

export { MapViewport, type MapViewportHandle, type MapViewportProps, type MapPressEvent, type CanvasSize } from './src/components/MapViewport';
export { FogOfWarLayer, type FogOfWarLayerProps } from './src/components/FogOfWarLayer';
export { PinOverlay, isPinVisible, type PinOverlayProps } from './src/components/PinOverlay';
export { SecretDropsLayer, type SecretDropsLayerProps } from './src/components/SecretDropsLayer';
export { VenueBottomSheet, type VenueBottomSheetProps, type VenueSheetContent } from './src/components/VenueBottomSheet';
export { ValmaxHud, HUD_BAR_HEIGHT, HUD_MARGIN, type ValmaxHudProps, type HudFilter } from './src/components/ValmaxHud';
export { PlayerDot, type PlayerDotProps } from './src/components/PlayerDot';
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
export { FESTIVAL_GROUNDS, type Polygon } from './src/data/grounds';
export { createGeoMapper, type GeoMapper } from './src/logic/geo';
export { MAP_IMAGES } from './src/assets';
export { VX as VALMAX_COLORS, CATEGORY_COLORS } from './src/theme';
export * from './src/types';

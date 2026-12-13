export { ValmaxFestivalMap, type ValmaxFestivalMapProps } from './src/ValmaxFestivalMap';
export { useValmaxMap, type ValmaxMapController, type UseValmaxMapOptions } from './src/hooks/useValmaxMap';
export { useFestivalLocation, type FestivalLocation, type UseFestivalLocationOptions } from './src/hooks/useFestivalLocation';
export { usePlayerHeading, shortestTurn, type PlayerHeading, type HeadingTracker } from './src/hooks/usePlayerHeading';
export { useSimulatedWalk, type SimulatedWalk, type UseSimulatedWalkOptions } from './src/hooks/useSimulatedWalk';
export { useDayNightVariant, variantAt, type DayNightVariant } from './src/hooks/useDayNightVariant';
export { useExploration, loadSavedExploration, type Exploration } from './src/hooks/useExploration';

export {
  MapViewport,
  type MapViewportHandle,
  type MapViewportProps,
  type MapPressEvent,
  type MapPoint,
  type MapFit,
  type CanvasSize,
} from './src/components/MapViewport';
export { screenX, screenY, type MapCamera, type CanvasFrame } from './src/components/mapCamera';
export { FogOfWarLayer, type FogOfWarLayerProps } from './src/components/FogOfWarLayer';
export { PinOverlay, isPinVisible, type PinOverlayProps } from './src/components/PinOverlay';
export { SecretDropsLayer, type SecretDropsLayerProps } from './src/components/SecretDropsLayer';
export { VenueBottomSheet, type VenueBottomSheetProps, type VenueSheetContent } from './src/components/VenueBottomSheet';
export { DEFAULT_SHEET_PALETTE, type SheetPalette } from './src/components/sheetPalette';
export { ValmaxHud, HUD_BAR_HEIGHT, HUD_MARGIN, type ValmaxHudProps, type HudFilter } from './src/components/ValmaxHud';
export { PlayerDot, type PlayerDotProps } from './src/components/PlayerDot';
export { UnlockBanner, type UnlockBannerProps } from './src/components/UnlockBanner';
export { DemoDrawer, type DemoDrawerProps } from './src/components/DemoDrawer';
export { RestaurantSheet, type RestaurantSheetProps, type RestaurantSheetView } from './src/components/RestaurantSheet';
export { RestaurantMarkersLayer, type RestaurantMarkersLayerProps } from './src/components/RestaurantMarkersLayer';
export { useRestaurantReviews, type RestaurantInsight, type RestaurantReviews } from './src/hooks/useRestaurantReviews';
export { useRestaurantMode, type RestaurantMode, type UseRestaurantModeOptions } from './src/hooks/useRestaurantMode';
export {
  RESTAURANTS,
  RESTAURANT_BY_ID,
  type PriceLevel,
  type Restaurant,
  type RestaurantDish,
  type RestaurantReview,
  type RestaurantSeedReview,
} from './src/data/restaurants';
export { summarizeReviews, ratingStats, type ReviewSummary, type SummaryChip, type RatingStats, type ReviewInput, type ReviewAspect } from './src/utils/reviewSummaryAi';
export { RESTAURANT_FILTER } from './src/config';
export type {
  AiChipTone,
  AiReviewInput,
  ConciergeContext,
  ConciergeDrop,
  ConciergeLineupItem,
  ConciergeQuest,
  ConciergeRequest,
  ConciergeResponse,
  ConciergeRestaurant,
  ConciergeStop,
  ConciergeStopType,
  ConciergeTurn,
  HostConciergeContext,
  HostLineupItem,
  RemoteReviewSummary,
  RestaurantSummaryRequest,
  ValmaxMapAi,
} from './src/services/aiTypes';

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
export {
  GROUND_CONTROL_POINTS,
  CALIBRATION,
  NORTH_ENTRANCE,
  gpsToMap,
  mapToGps,
  bearingToMapAngle,
  distanceMeters,
  isInsideFestivalBounds,
  type GroundControlPoint,
  type LatLng,
  type MapPercent,
} from './src/utils/gpsCalibration';
export { MAP_IMAGES } from './src/assets';
export { VX as VALMAX_COLORS, CATEGORY_COLORS } from './src/theme';
export * from './src/types';

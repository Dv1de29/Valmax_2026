import { MapPage } from '@/pages/map/MapPage';

/**
 * Route `/settings/developer/map` — dev-only shortcut to the festival map, opened from the
 * Developer menu. Reachable signed out too (see `app/_layout.tsx`), so the map can be tried without a backend.
 */
export default function DeveloperMapRoute() {
  return <MapPage pushed />;
}

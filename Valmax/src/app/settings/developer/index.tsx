import { DeveloperPage } from '@/pages/settings/developer/DeveloperPage';

/**
 * Route `/settings/developer` — dev-only tools, opened from Settings.
 * Only registered when `__DEV__` (see the `Stack.Protected` in `app/_layout.tsx`),
 * like every screen in `settings/developer/`.
 */
export default function DeveloperRoute() {
  return <DeveloperPage />;
}

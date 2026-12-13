import type { Href } from 'expo-router';
import { House, Map, type LucideIcon, ShoppingBag, Swords, User, Users } from 'lucide-react-native';

import { ROUTES } from './routes';

export interface TabConfig {
  /** Route file name inside `(tabs)/` (`index` is the `/` route). */
  name: string;
  /** URL of the route (used by the web tab bar). */
  href: Href;
  title: string;
  /** A Lucide icon (https://lucide.dev/icons); tinted active/inactive by the tab bar. */
  icon: LucideIcon;
}

/**
 * The bottom tabs, in order. Single source of truth for both tab bars
 * (`AppTabs.tsx`, the floating bar on iOS, Android and web).
 *
 * To add a tab: create `src/app/(tabs)/<name>.tsx`, then add an entry here.
 */
export const TABS: readonly TabConfig[] = [
  { name: 'index', href: ROUTES.home, title: 'Home', icon: House },
  { name: 'map', href: ROUTES.map, title: 'Map', icon: Map },
  { name: 'quests', href: ROUTES.quests, title: 'Quests', icon: Swords },
  { name: 'friends', href: ROUTES.friends, title: 'Friends', icon: Users },
  { name: 'shop', href: ROUTES.shop, title: 'Shop', icon: ShoppingBag },
  { name: 'profile', href: ROUTES.profile, title: 'Profile', icon: User },
];

import { ROUTES } from './routes';

/**
 * The bottom tabs, in order. Single source of truth for both tab bars
 * (`AppTabs.tsx` native, `AppTabs.web.tsx` web).
 *
 * To add a tab: create `src/app/(tabs)/<name>.tsx`, then add an entry here.
 * - `name`: route file name inside `(tabs)/` (`index` is the `/` route)
 * - `href`: URL of the route (used by the web tab bar)
 * - `icon.sf`: SF Symbol for iOS (https://developer.apple.com/sf-symbols/)
 * - `icon.md`: Material icon for Android (https://fonts.google.com/icons)
 */
export const TABS = [
  {
    name: 'index',
    href: ROUTES.home,
    title: 'Home',
    icon: { sf: { default: 'house', selected: 'house.fill' }, md: 'home' },
  },
  {
    name: 'friends',
    href: ROUTES.friends,
    title: 'Friends',
    icon: { sf: { default: 'person.2', selected: 'person.2.fill' }, md: 'group' },
  },
  {
    name: 'shop',
    href: ROUTES.shop,
    title: 'Shop',
    icon: { sf: { default: 'bag', selected: 'bag.fill' }, md: 'shopping_bag' },
  },
  {
    name: 'profile',
    href: ROUTES.profile,
    title: 'Profile',
    icon: { sf: { default: 'person', selected: 'person.fill' }, md: 'person' },
  },
] as const;

export type TabConfig = (typeof TABS)[number];

import { type BottomTabBarProps, Tabs } from 'expo-router/js-tabs';
import { useCallback } from 'react';

import { useColors } from '@/hooks/use-colors';
import { TABS } from '@/navigation/tabs';

import { FloatingTabBar } from './tab-bar/FloatingTabBar';
import { TabBarCollapseProvider } from './tab-bar/TabBarCollapse';

/**
 * Bottom tab bar (iOS / Android). Tabs come from `@/navigation/tabs`.
 *
 * JS tabs (not `expo-router/native-tabs`) so we can draw our own bar: a floating pill
 * (`FloatingTabBar`) that collapses while a tab screen scrolls down. It floats over the
 * screens, so each tab screen's scroll view uses `useTabBarScroll()` for its bottom padding.
 */
export function AppTabs() {
  const colors = useColors();
  const renderTabBar = useCallback((props: BottomTabBarProps) => <FloatingTabBar {...props} />, []);

  return (
    <TabBarCollapseProvider>
      <Tabs
        tabBar={renderTabBar}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.surface.background },
          tabBarHideOnKeyboard: true,
        }}>
        {TABS.map(({ name, title }) => (
          <Tabs.Screen key={name} name={name} options={{ title }} />
        ))}
      </Tabs>
    </TabBarCollapseProvider>
  );
}

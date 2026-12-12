import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet } from 'react-native';

import { useColors } from '@/hooks/use-colors';
import { TABS } from '@/navigation/tabs';

/**
 * Bottom tab bar (iOS / Android). Tabs come from `@/navigation/tabs`.
 *
 * JS tabs (not `expo-router/native-tabs`) so the bar uses our `surface.background`:
 * on iOS 26+ the system draws native tab bars as "Liquid Glass" and ignores custom colors.
 * Screens sit above the bar, so they need no extra bottom padding for it.
 */
export function AppTabs() {
  const colors = useColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.surface.background },
        tabBarStyle: {
          backgroundColor: colors.surface.background,
          borderTopColor: colors.border.default,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
        tabBarActiveTintColor: colors.text.primary,
        tabBarInactiveTintColor: colors.text.tertiary,
        tabBarLabelStyle: styles.label,
        tabBarHideOnKeyboard: true,
      }}>
      {TABS.map(({ name, title, icon: Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => <Icon color={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 11,
    fontWeight: 600,
  },
});

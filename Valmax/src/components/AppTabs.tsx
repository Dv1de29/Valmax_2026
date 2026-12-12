import { NativeTabs } from 'expo-router/native-tabs';

import { useColors } from '@/hooks/use-colors';
import { TABS } from '@/navigation/tabs';

/** Native bottom tab bar (iOS / Android). Tabs come from `@/navigation/tabs`. */
export function AppTabs() {
  const colors = useColors();

  return (
    <NativeTabs
      backgroundColor={colors.surface.background}
      indicatorColor={colors.surface.top}
      labelStyle={{ selected: { color: colors.text.primary } }}>
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={tab.icon.sf} md={tab.icon.md} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}

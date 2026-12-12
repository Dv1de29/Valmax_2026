import { NativeTabs } from 'expo-router/native-tabs';

import { useColors } from '@/hooks/use-colors';

export default function AppTabs() {
  const colors = useColors();

  return (
    <NativeTabs
      backgroundColor={colors.surface.background}
      indicatorColor={colors.surface.top}
      labelStyle={{ selected: { color: colors.text.primary } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="explore">
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/explore.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

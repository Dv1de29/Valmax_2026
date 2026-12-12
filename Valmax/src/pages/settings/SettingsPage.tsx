import { useRouter } from 'expo-router';
import { Bell, CircleHelp, Info, LockOpen } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppearancePicker } from '@/components/AppearancePicker';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { ROUTES } from '@/navigation/routes';
import { ScreenHeader } from '@/ui-components';

import { SETTING_ROW_PADDING, SettingRow } from './components/setting-row';
import { SettingsSection } from './components/settings-section';

export function SettingsPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Settings" showBack />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        {/* Dev builds only; the route itself is also guarded in app/_layout.tsx. */}
        {__DEV__ && (
          <SettingsSection title="Developer">
            <SettingRow
              icon={(color, size) => <LockOpen color={color} size={size} />}
              label="Developer menu"
              onPress={() => router.push(ROUTES.developer)}
            />
          </SettingsSection>
        )}

        <SettingsSection title="Appearance">
          <View style={styles.pickerContainer}>
            <AppearancePicker />
          </View>
        </SettingsSection>

        {/* TODO: wire these rows to their screens; rows without onPress aren't tappable yet. */}
        <SettingsSection title="General">
          <SettingRow
            icon={(color, size) => <Bell color={color} size={size} />}
            label="Notifications"
          />
          <SettingRow
            icon={(color, size) => <CircleHelp color={color} size={size} />}
            label="Help & feedback"
          />
          <SettingRow
            icon={(color, size) => <Info color={color} size={size} />}
            label="About"
          />
        </SettingsSection>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.five,
  },
  pickerContainer: {
    padding: SETTING_ROW_PADDING,
  },
});

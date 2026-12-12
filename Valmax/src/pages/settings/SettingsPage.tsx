import { StyleSheet, View } from 'react-native';

import { AppearancePicker } from '@/components/AppearancePicker';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { ScreenHeader } from '@/ui-components';

export function SettingsPage() {
  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Settings" showBack />
      <View style={styles.content}>
        <View style={styles.section}>
          <ThemedText type="smallBold" themeColor="secondary">
            Appearance
          </ThemedText>
          <AppearancePicker />
        </View>
      </View>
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
    gap: Spacing.four,
  },
  section: {
    gap: Spacing.two,
  },
});

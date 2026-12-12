import { useRouter } from 'expo-router';
import { PartyPopper } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { ROUTES } from '@/navigation/routes';
import { apiErrorMessage } from '@/services/api/api-error';
import type { ActivityTaskApiResponse } from '@/services/api/api.types';
import { getActivities } from '@/services/api/tasks.api';
import { ElevatedButton, ScreenHeader } from '@/ui-components';

import { SettingRow } from '../../components/setting-row';
import { SettingsSection } from '../../components/settings-section';

/**
 * Dev entry to activities until tasks get their own screens (e.g. from the map): every activity I can
 * start; tap one to get its QR. Settings → Developer menu.
 */
export function ActivitiesPage() {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [activities, setActivities] = useState<ActivityTaskApiResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setActivities(await getActivities());
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load the activities."));
    }
  }, []);
  useLoadOnFocus(load);

  const renderBody = () => {
    if (error) {
      return (
        <View style={styles.center}>
          <ThemedText themeColor="secondary" style={styles.centerText}>
            {error}
          </ThemedText>
          <ElevatedButton variant="secondary" onPress={() => void load()}>
            Try again
          </ElevatedButton>
        </View>
      );
    }
    if (!activities) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} />
        </View>
      );
    }
    if (activities.length === 0) {
      return (
        <View style={styles.center}>
          <ThemedText themeColor="secondary">There are no activities right now.</ThemedText>
        </View>
      );
    }
    return (
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        <ThemedText type="small" themeColor="secondary">
          Start one to get your QR; a staff member of its organization scans it to confirm.
        </ThemedText>
        <SettingsSection title="Activities">
          {activities.map((activity) => (
            <SettingRow
              key={activity.taskId}
              icon={(color, size) => <PartyPopper color={color} size={size} />}
              label={activity.title}
              value={`${activity.points} pts`}
              onPress={() => router.push(ROUTES.activity(activity.taskId))}
            />
          ))}
        </SettingsSection>
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Activities" showBack />
      {renderBody()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
});

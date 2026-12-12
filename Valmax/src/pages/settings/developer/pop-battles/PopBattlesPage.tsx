import { useRouter } from 'expo-router';
import { Zap } from 'lucide-react-native';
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
import type { PopBattleAllowanceApiResponse, PopBattleVariantApiResponse } from '@/services/api/api.types';
import { getPopBattleAllowance, getPopBattleVariants } from '@/services/api/battles.api';
import { ElevatedButton, ScreenHeader } from '@/ui-components';

import { SettingRow } from '../../components/setting-row';
import { SettingsSection } from '../../components/settings-section';

/**
 * Pick a pop-battle variant to host, with how many battles I have left today. Dev entry for now
 * (Settings → Developer menu) until battles get their own place in the app; the battle screens live in
 * `pages/battles/pop/`.
 */
export function PopBattlesPage() {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [variants, setVariants] = useState<PopBattleVariantApiResponse[] | null>(null);
  const [allowance, setAllowance] = useState<PopBattleAllowanceApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [nextVariants, nextAllowance] = await Promise.all([getPopBattleVariants(), getPopBattleAllowance()]);
      setVariants(nextVariants);
      setAllowance(nextAllowance);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load the battles."));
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
    if (!variants || !allowance) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} />
        </View>
      );
    }
    return (
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        <ThemedText type="smallBold" style={{ color: allowance.remaining > 0 ? colors.text.secondary : colors.negative.solid }}>
          {allowance.remaining > 0
            ? `${allowance.remaining} of ${allowance.max} battles left today`
            : 'No battles left today. Come back tomorrow!'}
        </ThemedText>
        <ThemedText type="small" themeColor="secondary">
          Host one, then let the player next to you scan your QR with Scan on their Home screen.
        </ThemedText>
        {variants.length === 0 ? (
          <ThemedText themeColor="secondary">There are no battles right now.</ThemedText>
        ) : (
          <SettingsSection title="Pop battles">
            {variants.map((variant) => (
              <SettingRow
                key={variant.taskId}
                icon={(color, size) => <Zap color={color} size={size} />}
                label={variant.title}
                value={`${variant.targetTaps} pops · ${variant.durationSeconds}s · ${variant.points} XP`}
                onPress={allowance.remaining > 0 ? () => router.push(ROUTES.popBattleHost(variant.taskId)) : undefined}
              />
            ))}
          </SettingsSection>
        )}
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Pop battles" showBack />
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

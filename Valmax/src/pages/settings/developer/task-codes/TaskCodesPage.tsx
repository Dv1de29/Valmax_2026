import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { apiErrorMessage } from '@/services/api/api-error';
import type { QrTaskCodeApiResponse } from '@/services/api/api.types';
import { getDevQrCodes } from '@/services/api/tasks.api';
import { ElevatedButton, ScreenHeader } from '@/ui-components';
import { qrTaskLink } from '@/utils/task-links';

const QR_SIZE = 200;

/**
 * Every QR task with the QR code players scan to complete it, for testing: show it here and scan it
 * from another phone. Dev only: Settings → Developer menu (route guarded by `__DEV__`, list from the
 * dev-only `GET /api/dev/tasks/qr/codes`); players never see it.
 * The QR's link is built here ({@link qrTaskLink}), so in Expo Go it's an `exp://` link the phone
 * camera can open; printed codes for the real app should come from a store build (`valmax://`).
 */
export function TaskCodesPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [codes, setCodes] = useState<QrTaskCodeApiResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setCodes(await getDevQrCodes());
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load the task QR codes."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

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
    if (!codes) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} />
        </View>
      );
    }
    if (codes.length === 0) {
      return (
        <View style={styles.center}>
          <ThemedText themeColor="secondary" style={styles.centerText}>
            There are no QR tasks yet.
          </ThemedText>
        </View>
      );
    }
    return (
      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + Spacing.five }]}>
        <ThemedText type="small" themeColor="secondary">
          Players scan these to complete the task. Keep them where the task happens.
        </ThemedText>
        {codes.map((code) => (
          <View key={code.taskId} style={[styles.card, { backgroundColor: colors.surface.selected }]}>
            <View style={[styles.qr, { backgroundColor: colors.qr.background }, !code.active && styles.faded]}>
              <QRCode value={qrTaskLink(code.qrToken)} size={QR_SIZE} color={colors.qr.foreground} backgroundColor={colors.qr.background} />
            </View>
            <ThemedText type="subtitle" style={styles.centerText}>
              {code.title}
            </ThemedText>
            <ThemedText type="smallBold" themeColor={code.active ? 'secondary' : 'tertiary'}>
              {code.points} points · {code.organizationName}
              {code.location ? ` · ${code.location.name}` : ''}
              {code.active ? '' : ' · inactive'}
            </ThemedText>
            {/* What the QR holds, to check it or open it by hand. */}
            <ThemedText type="small" themeColor="tertiary" style={styles.centerText} selectable>
              {qrTaskLink(code.qrToken)}
            </ThemedText>
          </View>
        ))}
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Task QR codes" showBack />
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
  list: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  card: {
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: 24,
  },
  qr: {
    padding: Spacing.three,
    borderRadius: 16,
    marginBottom: Spacing.two,
  },
  faded: {
    opacity: 0.4,
  },
});

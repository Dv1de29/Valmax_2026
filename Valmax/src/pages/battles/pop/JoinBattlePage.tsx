import { useRouter } from 'expo-router';
import { CircleAlert, Info } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { ApiError, apiErrorMessage } from '@/services/api/api-error';
import { joinPopBattle } from '@/services/api/battles.api';
import { ElevatedButton, Outcome } from '@/ui-components';

/**
 * What a hosted battle's QR opens (scanner or link): joins it once and goes straight to the battle, which
 * starts for both players after a 3-2-1. Shows why if the server refuses (expired, used, daily limit, …).
 */
export function JoinBattlePage({ code }: { code: string }) {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [failure, setFailure] = useState<{ code: string | undefined; message: string } | null>(null);
  const joinedFor = useRef<string | null>(null);

  useEffect(() => {
    if (joinedFor.current === code) return;
    joinedFor.current = code;
    joinPopBattle(code)
      .then((battle) => router.replace(ROUTES.popBattle(battle.battleId)))
      .catch((cause: unknown) =>
        setFailure({
          code: cause instanceof ApiError ? cause.code : undefined,
          message: apiErrorMessage(cause, "Couldn't join this battle."),
        }),
      );
  }, [code, router]);

  const close = () => (router.canGoBack() ? router.back() : router.replace(ROUTES.home));

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + Spacing.four }]}>
      {failure ? (
        <Outcome
          icon={failure.code?.includes('daily_limit') ? Info : CircleAlert}
          color={failure.code?.includes('daily_limit') ? colors.accent.solid : colors.negative.solid}
          title="Can't join this battle"
          subtitle={failure.message}>
          <ElevatedButton isFullWidth onPress={() => router.replace(ROUTES.taskScan)}>
            Scan again
          </ElevatedButton>
          <ElevatedButton variant="flat" isFullWidth onPress={close}>
            Close
          </ElevatedButton>
        </Outcome>
      ) : (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} size="large" />
          <ThemedText themeColor="secondary">Joining the battle…</ThemedText>
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.four,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
});

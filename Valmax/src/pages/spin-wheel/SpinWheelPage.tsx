import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { ElevatedButton, IconButton, ScreenHeader } from '@/ui-components';

import { PrizeWheel } from './components/PrizeWheel';
import { SpinResult } from './components/SpinResult';
import { useSpinWheel } from './use-spin-wheel';

const MAX_WHEEL_SIZE = 360;

/** Modal with the prize wheel: one spin a day. The slices and the prize both come from the backend. */
export function SpinWheelPage() {
  const router = useRouter();
  const colors = useColors();
  const { width } = useWindowDimensions();
  const { segments, canSpin, nextSpinAt, status, result, error, reload, spin, onSpinEnd } = useSpinWheel();
  const wheelSize = Math.min(width - Spacing.four * 2, MAX_WHEEL_SIZE);

  const renderBody = () => {
    if (status === 'loading') {
      return <ActivityIndicator color={colors.accent.solid} />;
    }
    if (status === 'loadError') {
      return (
        <>
          <ThemedText themeColor="secondary" style={styles.center}>
            {error}
          </ThemedText>
          <ElevatedButton variant="secondary" onPress={reload}>
            Try again
          </ElevatedButton>
        </>
      );
    }
    if (segments.length === 0) {
      return (
        <ThemedText themeColor="secondary" style={styles.center}>
          The wheel is empty right now. Check back later.
        </ThemedText>
      );
    }
    return (
      <>
        <PrizeWheel segments={segments} size={wheelSize} spinTo={result} onSpinEnd={onSpinEnd} />
        <SpinResult status={status} result={result} error={error} canSpin={canSpin} nextSpinAt={nextSpinAt} />
        {renderAction()}
      </>
    );
  };

  // One spin a day: after it, the button leads to the prizes instead.
  const renderAction = () => {
    if (status === 'won') {
      return (
        <ElevatedButton variant="accent" isFullWidth onPress={() => router.replace(ROUTES.prizes)}>
          See my prizes
        </ElevatedButton>
      );
    }
    if (!canSpin && status !== 'spinning') {
      return (
        <ElevatedButton variant="secondary" isFullWidth disabled>
          Come back tomorrow
        </ElevatedButton>
      );
    }
    return (
      <ElevatedButton variant="accent" isFullWidth isLoading={status === 'spinning'} onPress={spin}>
        Spin
      </ElevatedButton>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader
        eyebrow="Daily reward"
        title="Spin the wheel"
        right={
          <IconButton
            variant="filled"
            size={40}
            icon={(color) => <X color={color} size={20} />}
            accessibilityLabel="Close"
            onPress={() => router.back()}
          />
        }
      />
      <View style={styles.content}>{renderBody()}</View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.five,
  },
  center: {
    textAlign: 'center',
  },
});

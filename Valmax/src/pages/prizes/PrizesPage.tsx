import { useRouter } from 'expo-router';
import { Gift, X } from 'lucide-react-native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { ElevatedButton, EmptyState, IconButton, ScreenHeader } from '@/ui-components';

import { PrizeRow } from './components/PrizeRow';
import { usePrizes } from './use-prizes';

/** Modal with every prize and voucher I won on the wheel, newest first. */
export function PrizesPage() {
  const router = useRouter();
  const colors = useColors();
  const { prizes, hasMore, isLoading, isLoadingMore, error, reload, loadMore } = usePrizes();

  const renderBody = () => {
    if (isLoading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} />
        </View>
      );
    }
    if (error && prizes.length === 0) {
      return (
        <View style={styles.center}>
          <ThemedText themeColor="secondary" style={styles.centerText}>
            {error}
          </ThemedText>
          <ElevatedButton variant="secondary" onPress={reload}>
            Try again
          </ElevatedButton>
        </View>
      );
    }
    if (prizes.length === 0) {
      return (
        <View style={styles.center}>
          <EmptyState
            icon={Gift}
            title="No prizes yet"
            message="Spin the wheel or grab something in the Shop to fill this up."
            action={
              <ElevatedButton variant="primary" onPress={() => router.replace(ROUTES.spinWheel)}>
                Spin the wheel
              </ElevatedButton>
            }
          />
        </View>
      );
    }
    return (
      <FlatList
        data={prizes}
        keyExtractor={(prize) => prize.id}
        renderItem={({ item }) => <PrizeRow prize={item} onPress={() => router.push(ROUTES.prize(item.id))} />}
        contentContainerStyle={styles.list}
        ListFooterComponent={
          hasMore ? (
            <ElevatedButton variant="flat" isFullWidth isLoading={isLoadingMore} onPress={loadMore}>
              Show more
            </ElevatedButton>
          ) : undefined
        }
      />
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader
        eyebrow="Your rewards"
        title="My prizes"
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
    gap: Spacing.four,
    padding: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  list: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.two,
  },
});

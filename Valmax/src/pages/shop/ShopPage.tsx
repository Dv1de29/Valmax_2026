import { ShoppingBag } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarScroll } from '@/components/tab-bar/TabBarCollapse';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopItemApiResponse } from '@/services/api/api.types';
import { ElevatedButton, EmptyState } from '@/ui-components';

import { BuySheet } from './components/BuySheet';
import { CategoryChips, matchesFilter, type ShopFilter } from './components/CategoryChips';
import { FeaturedCarousel } from './components/FeaturedCarousel';
import { ShopHeader } from './components/ShopHeader';
import { ShopItemCard } from './components/ShopItemCard';
import { VoucherSheet } from './components/VoucherSheet';
import { useShop } from './use-shop';

/** Shop tab: spend coins on items; bought ones show "Purchased" and open their voucher QR. */
export function ShopPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { scrollProps, bottomSpace } = useTabBarScroll();
  const { shop, isLoading, error, reload, buy } = useShop();
  const [filter, setFilter] = useState<ShopFilter>(null);
  const [toBuy, setToBuy] = useState<ShopItemApiResponse | null>(null);
  const [voucher, setVoucher] = useState<{ item: ShopItemApiResponse; isJustBought: boolean } | null>(null);

  const open = (item: ShopItemApiResponse) =>
    item.purchased ? setVoucher({ item, isJustBought: false }) : setToBuy(item);

  const confirmBuy = async (item: ShopItemApiResponse) => {
    const bought = await buy(item.id);
    setToBuy(null);
    setVoucher({ item: bought, isJustBought: true });
  };

  const renderBody = () => {
    if (isLoading) {
      return <ActivityIndicator color={colors.accent.solid} style={styles.loader} />;
    }
    if (!shop) {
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
    const visible = shop.items.filter((item) => matchesFilter(filter, item.category));
    const featured = visible.filter((item) => item.featured);
    const grid = visible.filter((item) => !item.featured);
    return (
      <>
        {featured.length > 0 && (
          // Re-mounted per filter so it starts on its first page.
          <FeaturedCarousel
            key={filter?.join() ?? 'all'}
            items={featured}
            onBuy={setToBuy}
            onShowVoucher={(item) => setVoucher({ item, isJustBought: false })}
          />
        )}
        <View style={styles.grid}>
          {pairs(grid).map(([left, right]) => (
            <View key={left.id} style={styles.gridRow}>
              <ShopItemCard item={left} onPress={() => open(left)} />
              {right ? <ShopItemCard item={right} onPress={() => open(right)} /> : <View style={styles.gridSpacer} />}
            </View>
          ))}
        </View>
        {visible.length === 0 && (
          <EmptyState icon={ShoppingBag} title="Nothing here yet" message="New rewards land in this category soon." />
        )}
      </>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        {...scrollProps}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.three, paddingBottom: Spacing.five + bottomSpace },
        ]}>
        <ShopHeader coins={shop?.coins ?? null} />
        <CategoryChips value={filter} onChange={setFilter} />
        {renderBody()}
      </ScrollView>

      <BuySheet item={toBuy} coins={shop?.coins ?? 0} onCancel={() => setToBuy(null)} onConfirm={confirmBuy} />
      <VoucherSheet item={voucher?.item ?? null} isJustBought={voucher?.isJustBought ?? false} onClose={() => setVoucher(null)} />
    </ThemedView>
  );
}

/** [a, b, c] → [[a, b], [c, undefined]], for a 2-column grid. */
function pairs<T>(list: T[]): [T, T | undefined][] {
  const rows: [T, T | undefined][] = [];
  for (let i = 0; i < list.length; i += 2) rows.push([list[i], list[i + 1]]);
  return rows;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: ScreenPadding,
    gap: Spacing.four - 4,
  },
  loader: {
    marginTop: Spacing.five,
  },
  center: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.five,
  },
  centerText: {
    textAlign: 'center',
  },
  grid: {
    gap: Spacing.three,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  gridSpacer: {
    flex: 1,
  },
});

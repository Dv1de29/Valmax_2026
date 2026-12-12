import { useState } from 'react';
import { type NativeScrollEvent, type NativeSyntheticEvent, ScrollView, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopItemApiResponse } from '@/services/api/api.types';

import { FeaturedOfferCard } from './FeaturedOfferCard';

interface FeaturedCarouselProps {
  items: ShopItemApiResponse[];
  onBuy: (item: ShopItemApiResponse) => void;
  onShowVoucher: (item: ShopItemApiResponse) => void;
}

/** The featured offers, one banner per page (swipe), with dots underneath when there's more than one. */
export function FeaturedCarousel({ items, onBuy, onShowVoucher }: FeaturedCarouselProps) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setPage(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <View style={styles.container} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          // Web has no momentum events; settle the dots on every scroll there.
          onScroll={onScrollEnd}
          scrollEventThrottle={64}>
          {items.map((item) => (
            <View key={item.id} style={{ width }}>
              <FeaturedOfferCard item={item} onBuy={() => onBuy(item)} onShowVoucher={() => onShowVoucher(item)} />
            </View>
          ))}
        </ScrollView>
      ) : null}
      {items.length > 1 ? (
        <View style={styles.dots} accessibilityLabel={`Offer ${page + 1} of ${items.length}`}>
          {items.map((item, i) => (
            <View
              key={item.id}
              style={[
                styles.dot,
                i === page ? [styles.dotActive, { backgroundColor: colors.streak.solid }] : { backgroundColor: colors.border.strong },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two + 2,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 18,
  },
});

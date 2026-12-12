import { ArrowRight, Check, Coins } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopIconApi, ShopItemApiResponse } from '@/services/api/api.types';
import { GradientFill } from '@/ui-components';

import { ShopItemArt } from './ShopItemArt';

const BANNER_HEIGHT = 136;

/** One short line under the featured name, by what the item is. */
const TAGLINES: Record<ShopIconApi, string> = {
  SHIRT: 'Get the festival look.',
  DRINK: 'Bring a friend, pay for one.',
  QUEUE: 'Skip the line at merch.',
  FOOD: 'Fuel up between sets.',
  FAST_LANE: 'Straight to the front of the bar.',
  FRAME: 'Make your profile glow.',
};

interface FeaturedOfferCardProps {
  item: ShopItemApiResponse;
  onBuy: () => void;
  onShowVoucher: () => void;
}

/**
 * A featured offer as a sky-blue banner: the product photo fills the right side and fades into the
 * blue, with label, name, tagline and a pink price button on the left. Artwork, so the same in both themes.
 */
export function FeaturedOfferCard({ item, onBuy, onShowVoucher }: FeaturedOfferCardProps) {
  const colors = useColors();
  const art = colors.shopArt;

  return (
    <View style={[styles.card, { backgroundColor: art.banner }]}>
      <View style={styles.photo}>
        <ShopItemArt id={item.id} icon={item.icon} category={item.category} iconSize={56} style={StyleSheet.absoluteFill} />
        <GradientFill from={art.banner} to={art.banner} direction="horizontal" fromOpacity={1} toOpacity={0} style={styles.fade} />
      </View>

      <View style={styles.text}>
        <Text style={[styles.label, { color: art.bannerText }]}>Featured</Text>
        <Text style={[styles.name, { color: art.bannerText }]} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={[styles.tagline, { color: art.bannerText }]} numberOfLines={1}>
          {TAGLINES[item.icon]}
        </Text>

        {item.purchased ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, purchased, show voucher`}
            onPress={onShowVoucher}
            style={({ pressed }) => [styles.cta, { backgroundColor: colors.positive.solid }, pressed && styles.pressed]}>
            <Check color={colors.positive.onSolid} size={16} strokeWidth={2.6} />
            <Text style={[styles.ctaText, { color: colors.positive.onSolid }]}>Voucher</Text>
            <ArrowRight color={colors.positive.onSolid} size={16} strokeWidth={2.4} />
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Buy ${item.name}, ${item.price} coins`}
            onPress={onBuy}
            style={({ pressed }) => [styles.cta, { backgroundColor: colors.streak.solid }, pressed && styles.pressed]}>
            <Coins color={colors.streak.onSolid} size={16} strokeWidth={2.4} />
            <Text style={[styles.ctaText, { color: colors.streak.onSolid }]}>{item.price.toLocaleString()}</Text>
            <ArrowRight color={colors.streak.onSolid} size={18} strokeWidth={2.4} style={styles.arrow} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: BANNER_HEIGHT,
    borderRadius: Radius.sm + 2,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  photo: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: '52%',
  },
  /** Blends the photo's left edge into the banner. */
  fade: {
    width: '45%',
  },
  text: {
    width: '58%',
    paddingLeft: Spacing.three,
    gap: 2,
    alignItems: 'flex-start',
  },
  label: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  name: {
    fontSize: 21,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  tagline: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  cta: {
    marginTop: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
  ctaText: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  arrow: {
    marginLeft: Spacing.two,
  },
  pressed: {
    opacity: 0.85,
  },
});

import { UtensilsCrossed } from 'lucide-react-native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { RestaurantInsight } from '../hooks/useRestaurantReviews';
import { FONT, VX } from '../theme';
import { formatRating } from '../utils/restaurantFormat';
import { screenX, screenY, type MapCamera } from './mapCamera';

const BOX_W = 150;
const LABEL_H = 20;
const LABEL_GAP = 4;
const PILL_H = 28;
const POINTER = 7;
const BOX_H = LABEL_H + LABEL_GAP + PILL_H + POINTER;

export const RESTAURANT_MARKER_LIFT = POINTER + PILL_H / 2;

export interface RestaurantMarkersLayerProps {
  insights: RestaurantInsight[];
  camera: MapCamera;
  selectedId: string | null;
  showNames: boolean;
  onPress: (restaurantId: string) => void;
}

export const RestaurantMarkersLayer = memo(function RestaurantMarkersLayer({ insights, camera, selectedId, showNames, onPress }: RestaurantMarkersLayerProps) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {insights.map((insight) => (
        <RestaurantMarker
          key={insight.restaurant.id}
          insight={insight}
          camera={camera}
          selected={insight.restaurant.id === selectedId}
          showName={showNames || insight.restaurant.id === selectedId}
          onPress={onPress}
        />
      ))}
    </View>
  );
});

type RestaurantMarkerProps = {
  insight: RestaurantInsight;
  camera: MapCamera;
  selected: boolean;
  showName: boolean;
  onPress: (restaurantId: string) => void;
};

const RestaurantMarker = memo(function RestaurantMarker({ insight, camera, selected, showName, onPress }: RestaurantMarkerProps) {
  const { tx, ty, scale, frame } = camera;
  const { id, name, xPercent, yPercent } = insight.restaurant;
  const rating = formatRating(insight.stats.average);
  const place = useAnimatedStyle(() => ({
    transform: [
      { translateX: screenX(frame.value, tx.value, scale.value, xPercent) - BOX_W / 2 },
      { translateY: screenY(frame.value, ty.value, scale.value, yPercent) - BOX_H },
    ],
  }));

  return (
    <Animated.View pointerEvents="box-none" style={[styles.box, place]}>
      {showName ? (
        <View style={styles.label} pointerEvents="none">
          <Text style={styles.labelText} numberOfLines={1}>
            {name}
          </Text>
        </View>
      ) : null}
      <Pressable
        onPress={() => onPress(id)}
        hitSlop={8}
        style={[styles.pill, selected && styles.pillSelected]}
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${rating} stele`}>
        <View style={styles.icon}>
          <UtensilsCrossed size={12} color={VX.white} strokeWidth={2.6} />
        </View>
        <Text style={styles.star}>★</Text>
        <Text style={styles.rating}>{rating}</Text>
      </Pressable>
      <View style={styles.pointer} pointerEvents="none" />
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  box: { position: 'absolute', left: 0, top: 0, width: BOX_W, height: BOX_H, alignItems: 'center', justifyContent: 'flex-end' },
  label: {
    maxWidth: BOX_W,
    height: LABEL_H,
    marginBottom: LABEL_GAP,
    paddingHorizontal: 8,
    borderRadius: LABEL_H / 2,
    justifyContent: 'center',
    backgroundColor: VX.glassStrong,
  },
  labelText: { color: VX.white, fontSize: 10.5, fontWeight: '800', fontFamily: FONT.body },
  pill: {
    height: PILL_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 3,
    paddingRight: 9,
    borderRadius: PILL_H / 2,
    borderWidth: 1.5,
    borderColor: VX.coral,
    backgroundColor: VX.glassStrong,
    shadowColor: VX.coral,
    shadowOpacity: 0.45,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  pillSelected: { borderWidth: 2.5, borderColor: VX.white, shadowOpacity: 0.9, shadowRadius: 12 },
  icon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: VX.coral },
  star: { color: VX.star, fontSize: 12, fontWeight: '900' },
  rating: { color: VX.white, fontSize: 12.5, fontWeight: '900', fontVariant: ['tabular-nums'], fontFamily: FONT.body },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: POINTER,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: VX.coral,
  },
});

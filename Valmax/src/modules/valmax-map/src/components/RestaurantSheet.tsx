import React, { memo, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import type { RestaurantReviews } from '../hooks/useRestaurantReviews';
import { RestaurantDetail } from './RestaurantDetail';
import { RestaurantList } from './RestaurantList';
import { DEFAULT_SHEET_PALETTE, type SheetPalette } from './sheetPalette';

export type RestaurantSheetView = { kind: 'list' } | { kind: 'detail'; id: string; fromList: boolean };

export interface RestaurantSheetProps {
  view: RestaurantSheetView | null;
  reviews: RestaurantReviews;
  bottomInset: number;
  palette?: SheetPalette;
  onClose: () => void;
  onOpen: (restaurantId: string) => void;
  onBackToList: () => void;
  onShowOnMap: (restaurantId: string) => void;
}

const SPRING = { damping: 20, stiffness: 190, mass: 0.8 };
const OFFSCREEN = 40;
const TOP_GAP = 48;
const MAX_HEIGHT = 720;

export const RestaurantSheet = memo(function RestaurantSheet({ view, reviews, bottomInset, palette = DEFAULT_SHEET_PALETTE, onClose, onOpen, onBackToList, onShowOnMap }: RestaurantSheetProps) {
  const { height: winH } = useWindowDimensions();
  const [availableH, setAvailableH] = useState(winH);
  const sheetH = Math.max(240, Math.min(winH * 0.82, MAX_HEIGHT, availableH - TOP_GAP - bottomInset));
  const fullH = sheetH + bottomInset;
  const hiddenY = fullH + OFFSCREEN;
  const open = view !== null;
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const last = useRef<RestaurantSheetView | null>(null);
  if (view) last.current = view;
  const shown = view ?? last.current;

  const y = useSharedValue(hiddenY);
  const dragStart = useSharedValue(0);

  useEffect(() => {
    if (open) {
      y.value = withSpring(0, SPRING);
    } else if (mounted) {
      y.value = withTiming(hiddenY, { duration: 240, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [open, mounted, hiddenY, y]);

  const drag = Gesture.Pan()
    .onStart(() => {
      'worklet';
      dragStart.value = y.value;
    })
    .onUpdate((e) => {
      'worklet';
      y.value = Math.max(0, dragStart.value + e.translationY);
    })
    .onEnd((e) => {
      'worklet';
      if (y.value > sheetH * 0.28 || e.velocityY > 900) runOnJS(onClose)();
      else y.value = withSpring(0, SPRING);
    });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, fullH], [1, 0]) }));

  if (!mounted || !shown) return null;

  const insight = shown.kind === 'detail' ? reviews.byId[shown.id] : undefined;
  const goBack = shown.kind === 'detail' && shown.fromList ? onBackToList : undefined;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={goBack ?? onClose}>
      <GestureHandlerRootView style={styles.flex}>
        <View style={styles.flex} pointerEvents={open ? 'auto' : 'none'} onLayout={(e) => setAvailableH(e.nativeEvent.layout.height)}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }, backdropStyle]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Închide" />
          </Animated.View>
          <Animated.View
            style={[styles.sheet, { height: fullH, paddingBottom: bottomInset, backgroundColor: palette.background, borderColor: palette.border }, sheetStyle]}>
            <GestureDetector gesture={drag}>
              <View style={styles.handleArea}>
                <View style={[styles.handle, { backgroundColor: palette.border }]} />
              </View>
            </GestureDetector>
            {shown.kind === 'list' ? (
              <RestaurantList insights={reviews.insights} palette={palette} onOpen={onOpen} onShowOnMap={onShowOnMap} onClose={onClose} />
            ) : insight ? (
              <RestaurantDetail
                key={insight.restaurant.id}
                insight={insight}
                updating={reviews.updatingId === insight.restaurant.id}
                palette={palette}
                onBack={goBack}
                onClose={onClose}
                onShowOnMap={onShowOnMap}
                onSubmitReview={reviews.addReview}
              />
            ) : null}
          </Animated.View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  handleArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  handle: { width: 40, height: 5, borderRadius: 3 },
});

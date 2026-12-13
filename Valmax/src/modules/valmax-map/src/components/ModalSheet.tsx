import React, { useEffect, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

export interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  onRequestClose?: () => void;
  bottomInset: number;
  background: string;
  border: string;
  scrim: string;
  handle?: string;
  heightRatio?: number;
  maxHeight?: number;
  children: ReactNode;
}

const SPRING = { damping: 20, stiffness: 190, mass: 0.8 };
const OFFSCREEN = 40;
const TOP_GAP = 48;
const MIN_HEIGHT = 240;

export function ModalSheet({
  open,
  onClose,
  onRequestClose,
  bottomInset,
  background,
  border,
  scrim,
  handle,
  heightRatio = 0.82,
  maxHeight = 720,
  children,
}: ModalSheetProps) {
  const { height: winH } = useWindowDimensions();
  const [availableH, setAvailableH] = useState(winH);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const keyboardH = useKeyboardHeight(open);
  const keyboardCover = Platform.OS === 'android' && keyboardH > 0 ? keyboardH + bottomInset : keyboardH;
  const bottomSpace = Math.max(bottomInset, keyboardCover);
  const sheetH = Math.max(MIN_HEIGHT, Math.min(winH * heightRatio, maxHeight, availableH - TOP_GAP - bottomSpace));
  const fullH = sheetH + bottomSpace;
  const hiddenY = fullH + OFFSCREEN;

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

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onRequestClose ?? onClose}>
      <GestureHandlerRootView style={styles.flex}>
        <View style={styles.flex} pointerEvents={open ? 'auto' : 'none'} onLayout={(e) => setAvailableH(e.nativeEvent.layout.height)}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: scrim }, backdropStyle]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Închide" />
          </Animated.View>
          <Animated.View style={[styles.sheet, { height: fullH, paddingBottom: bottomSpace, backgroundColor: background, borderColor: border }, sheetStyle]}>
            <GestureDetector gesture={drag}>
              <View style={styles.handleArea}>
                <View style={[styles.handle, { backgroundColor: handle ?? border }]} />
              </View>
            </GestureDetector>
            {children}
          </Animated.View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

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

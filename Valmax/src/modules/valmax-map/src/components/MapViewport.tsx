import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { ZOOM } from '../config';
import { FONT, VX } from '../theme';

export interface CanvasSize {
  width: number;
  height: number;
}

export interface MapViewportHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  recenter: () => void;
  /** Centre the given map point (percent of the image) on screen, optionally zooming. */
  focusOn: (xPercent: number, yPercent: number, zoom?: number) => void;
}

export interface MapViewportProps {
  /** Image width / height from nibiru_pins.json (2400 / 1500). The canvas is locked to it. */
  aspectRatio: number;
  /** Zoom shared value (owned by the parent so overlays can counter-scale markers). */
  scale: SharedValue<number>;
  /** cover = fill the screen (pan to see the rest), contain = whole map visible at 1x. */
  fit?: 'cover' | 'contain';
  minZoom?: number;
  maxZoom?: number;
  doubleTapZoom?: number;
  zoomStep?: number;
  zoomThreshold?: number;
  onZoomThresholdChange?: (above: boolean) => void;
  showControls?: boolean;
  controlsStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  renderCanvas: (size: CanvasSize) => React.ReactNode;
}

interface Dims {
  cw: number;
  ch: number;
  vw: number;
  vh: number;
}

const TIMING = { duration: 280, easing: Easing.out(Easing.cubic) };

function clampW(v: number, lo: number, hi: number): number {
  'worklet';
  return Math.min(Math.max(v, lo), hi);
}

function limitsW(s: number, d: Dims): { mx: number; my: number } {
  'worklet';
  return { mx: Math.max(0, (d.cw * s - d.vw) / 2), my: Math.max(0, (d.ch * s - d.vh) / 2) };
}

function rubberW(v: number, lim: number): number {
  'worklet';
  const a = Math.abs(v);
  if (a <= lim) return v;
  return Math.sign(v) * (lim + (a - lim) * 0.3);
}

export function fitCanvas(vw: number, vh: number, aspect: number, fit: 'cover' | 'contain'): CanvasSize {
  if (vw <= 0 || vh <= 0) return { width: 0, height: 0 };
  const widthBased = { width: vw, height: vw / aspect };
  const heightBased = { width: vh * aspect, height: vh };
  if (fit === 'cover') return widthBased.height >= vh ? widthBased : heightBased;
  return widthBased.height <= vh ? widthBased : heightBased;
}

export const MapViewport = forwardRef<MapViewportHandle, MapViewportProps>(function MapViewport(
  {
    aspectRatio,
    scale,
    fit = 'cover',
    minZoom = ZOOM.min,
    maxZoom = ZOOM.max,
    doubleTapZoom = ZOOM.doubleTap,
    zoomStep = ZOOM.step,
    zoomThreshold = ZOOM.secondaryPinsAt,
    onZoomThresholdChange,
    showControls = true,
    controlsStyle,
    style,
    renderCanvas,
  },
  ref,
) {
  const [view, setView] = useState({ w: 0, h: 0 });
  const canvas = useMemo(() => fitCanvas(view.w, view.h, aspectRatio, fit), [view.w, view.h, aspectRatio, fit]);

  const dims = useSharedValue<Dims>({ cw: 0, ch: 0, vw: 0, vh: 0 });
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const s0 = useSharedValue(1);
  const tx0 = useSharedValue(0);
  const ty0 = useSharedValue(0);
  const fx0 = useSharedValue(0);
  const fy0 = useSharedValue(0);

  useEffect(() => {
    dims.value = { cw: canvas.width, ch: canvas.height, vw: view.w, vh: view.h };
    // keep the current view valid after rotation / resize
    const L = limitsW(scale.value, dims.value);
    tx.value = clampW(tx.value, -L.mx, L.mx);
    ty.value = clampW(ty.value, -L.my, L.my);
  }, [canvas.width, canvas.height, view.w, view.h, dims, scale, tx, ty]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setView((v) => (v.w === width && v.h === height ? v : { w: width, h: height }));
  }, []);

  /** Animate to a scale + translation (translation is clamped to the map edges). */
  const animateTo = useCallback(
    (target: number, ntx: number, nty: number) => {
      const s = clampW(target, minZoom, maxZoom);
      const L = limitsW(s, dims.value);
      scale.value = withTiming(s, TIMING);
      tx.value = withTiming(clampW(ntx, -L.mx, L.mx), TIMING);
      ty.value = withTiming(clampW(nty, -L.my, L.my), TIMING);
    },
    [dims, maxZoom, minZoom, scale, tx, ty],
  );

  const zoomBy = useCallback(
    (factor: number) => {
      const cur = scale.value;
      const target = clampW(cur * factor, minZoom, maxZoom);
      const k = target / cur;
      animateTo(target, tx.value * k, ty.value * k);
    },
    [animateTo, maxZoom, minZoom, scale, tx, ty],
  );

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => zoomBy(zoomStep),
      zoomOut: () => zoomBy(1 / zoomStep),
      recenter: () => animateTo(minZoom, 0, 0),
      focusOn: (xPercent: number, yPercent: number, zoom?: number) => {
        const d = dims.value;
        const target = clampW(zoom ?? Math.max(scale.value, 2), minZoom, maxZoom);
        const dx = (xPercent / 100 - 0.5) * d.cw;
        const dy = (yPercent / 100 - 0.5) * d.ch;
        animateTo(target, -target * dx, -target * dy);
      },
    }),
    [animateTo, dims, maxZoom, minZoom, scale, zoomBy, zoomStep],
  );

  const gesture = useMemo(() => {
    const settle = () => {
      'worklet';
      const target = clampW(scale.value, minZoom, maxZoom);
      const k = target / scale.value;
      const L = limitsW(target, dims.value);
      scale.value = withTiming(target, TIMING);
      tx.value = withTiming(clampW(tx.value * k, -L.mx, L.mx), TIMING);
      ty.value = withTiming(clampW(ty.value * k, -L.my, L.my), TIMING);
    };

    const pinch = Gesture.Pinch()
      .onStart((e) => {
        s0.value = scale.value;
        tx0.value = tx.value;
        ty0.value = ty.value;
        fx0.value = e.focalX - dims.value.vw / 2;
        fy0.value = e.focalY - dims.value.vh / 2;
      })
      .onUpdate((e) => {
        const s = clampW(s0.value * e.scale, minZoom * 0.8, maxZoom * 1.25);
        const k = s / s0.value;
        const fx = e.focalX - dims.value.vw / 2;
        const fy = e.focalY - dims.value.vh / 2;
        // keep the canvas point under the fingers fixed while scaling (and follow two-finger drags)
        tx.value = fx - k * (fx0.value - tx0.value);
        ty.value = fy - k * (fy0.value - ty0.value);
        scale.value = s;
      })
      .onEnd(() => {
        settle();
      });

    const pan = Gesture.Pan()
      .maxPointers(1)
      .minDistance(4)
      .onStart(() => {
        tx0.value = tx.value;
        ty0.value = ty.value;
      })
      .onUpdate((e) => {
        const L = limitsW(scale.value, dims.value);
        tx.value = rubberW(tx0.value + e.translationX, L.mx);
        ty.value = rubberW(ty0.value + e.translationY, L.my);
      })
      .onEnd((e) => {
        const L = limitsW(scale.value, dims.value);
        if (Math.abs(tx.value) > L.mx) tx.value = withTiming(clampW(tx.value, -L.mx, L.mx), TIMING);
        else tx.value = withDecay({ velocity: e.velocityX, clamp: [-L.mx, L.mx] });
        if (Math.abs(ty.value) > L.my) ty.value = withTiming(clampW(ty.value, -L.my, L.my), TIMING);
        else ty.value = withDecay({ velocity: e.velocityY, clamp: [-L.my, L.my] });
      });

    const doubleTap = Gesture.Tap()
      .numberOfTaps(2)
      .maxDelay(260)
      .onEnd((e, success) => {
        if (!success) return;
        const d = dims.value;
        const cur = scale.value;
        if (cur > minZoom + 0.25) {
          const k = minZoom / cur;
          const L = limitsW(minZoom, d);
          scale.value = withTiming(minZoom, TIMING);
          tx.value = withTiming(clampW(tx.value * k, -L.mx, L.mx), TIMING);
          ty.value = withTiming(clampW(ty.value * k, -L.my, L.my), TIMING);
          return;
        }
        const target = Math.min(doubleTapZoom, maxZoom);
        const k = target / cur;
        const fx = e.x - d.vw / 2;
        const fy = e.y - d.vh / 2;
        const L = limitsW(target, d);
        scale.value = withTiming(target, TIMING);
        tx.value = withTiming(clampW(fx - k * (fx - tx.value), -L.mx, L.mx), TIMING);
        ty.value = withTiming(clampW(fy - k * (fy - ty.value), -L.my, L.my), TIMING);
      });

    return Gesture.Simultaneous(pinch, pan, doubleTap);
  }, [dims, doubleTapZoom, fx0, fy0, maxZoom, minZoom, s0, scale, tx, tx0, ty, ty0]);

  useAnimatedReaction(
    () => scale.value >= zoomThreshold,
    (above, prev) => {
      if (above !== prev && onZoomThresholdChange) runOnJS(onZoomThresholdChange)(above);
    },
    [zoomThreshold, onZoomThresholdChange],
  );

  const canvasStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  return (
    <View style={[styles.root, style]} onLayout={onLayout}>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          {canvas.width > 0 ? (
            <Animated.View
              style={[
                {
                  position: 'absolute',
                  left: (view.w - canvas.width) / 2,
                  top: (view.h - canvas.height) / 2,
                  width: canvas.width,
                  height: canvas.height,
                },
                canvasStyle,
              ]}
            >
              {renderCanvas(canvas)}
            </Animated.View>
          ) : null}
        </View>
      </GestureDetector>

      {showControls ? (
        <View style={[styles.controls, controlsStyle]} pointerEvents="box-none">
          <ControlButton label="+" onPress={() => zoomBy(zoomStep)} />
          <ControlButton label="−" onPress={() => zoomBy(1 / zoomStep)} />
          <ControlButton label="◎" small onPress={() => animateTo(minZoom, 0, 0)} accessibilityLabel="Recenter map" />
        </View>
      ) : null}
    </View>
  );
});

function ControlButton({ label, onPress, small, accessibilityLabel }: { label: string; onPress: () => void; small?: boolean; accessibilityLabel?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (label === '+' ? 'Zoom in' : 'Zoom out')}
      style={({ pressed }) => [styles.ctrl, pressed && styles.ctrlPressed]}
      hitSlop={6}
    >
      <Text style={[styles.ctrlText, small && styles.ctrlTextSmall]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: VX.obsidian },
  controls: { position: 'absolute', right: 14, bottom: 32, gap: 10 },
  ctrl: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: VX.glass,
    borderWidth: 1,
    borderColor: 'rgba(0, 240, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: VX.cyan,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  ctrlPressed: { backgroundColor: 'rgba(0, 240, 255, 0.18)', transform: [{ scale: 0.95 }] },
  ctrlText: { color: VX.cyan, fontSize: 24, fontWeight: '900', fontFamily: FONT.display, marginTop: -2 },
  ctrlTextSmall: { fontSize: 20 },
});

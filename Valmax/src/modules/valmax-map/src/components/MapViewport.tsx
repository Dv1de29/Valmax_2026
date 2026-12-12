import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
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
  /** Centre the given map point (percent of the image) in the visible area, optionally zooming. */
  focusOn: (xPercent: number, yPercent: number, zoom?: number) => void;
}

export interface MapPressEvent {
  xPercent: number;
  yPercent: number;
  /** On-screen width of the whole canvas at the current zoom (for hit-testing markers). */
  canvasScreenWidth: number;
}

export interface MapViewportProps {
  /** Image width / height from nibiru_pins.json (2400 / 1500). The canvas is locked to it. */
  aspectRatio: number;
  /** Zoom shared value (owned by the parent so overlays can counter-scale markers). */
  scale: SharedValue<number>;
  /** contain (default) = whole map visible at 1x, cover = fill the visible area (pan to see the rest). */
  fit?: 'cover' | 'contain';
  /**
   * Floating UI over the viewport (HUD on top, bars at the bottom). At 1x the map fits between them, and panning
   * can bring every edge of the map to the edge of that visible area.
   */
  insets?: { top?: number; bottom?: number };
  minZoom?: number;
  maxZoom?: number;
  zoomStep?: number;
  zoomThreshold?: number;
  onZoomThresholdChange?: (above: boolean) => void;
  /** Tap or long-press on the map (Walk Mode). The gestures are off while this is undefined. */
  onMapPress?: (e: MapPressEvent) => void;
  showControls?: boolean;
  controlsStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  renderCanvas: (size: CanvasSize) => React.ReactNode;
}

/** Canvas size, visible area size and the canvas centre on screen (= centre of the visible area). */
interface Dims {
  cw: number;
  ch: number;
  vw: number;
  vh: number;
  cx: number;
  cy: number;
}

const TIMING = { duration: 280, easing: Easing.out(Easing.cubic) };
const WHEEL_TIMING = { duration: 140, easing: Easing.out(Easing.quad) };
/** Wheel ticks closer than this chain onto the previous target instead of the mid-animation value. */
const WHEEL_CHAIN_MS = 250;

function clampW(v: number, lo: number, hi: number): number {
  'worklet';
  return Math.min(Math.max(v, lo), hi);
}

/** Max |translation| so the zoomed canvas can reach, but never leave, the edges of the visible area. */
function limitsW(s: number, d: Dims): { mx: number; my: number } {
  'worklet';
  return { mx: Math.max(0, (d.cw * s - d.vw) / 2), my: Math.max(0, (d.ch * s - d.vh) / 2) };
}

/** One whole-pixel box locked to the image aspect ratio. */
export function fitCanvas(vw: number, vh: number, aspect: number, fit: 'cover' | 'contain'): CanvasSize {
  if (vw <= 0 || vh <= 0) return { width: 0, height: 0 };
  const byWidth = fit === 'cover' ? vw / aspect >= vh : vw / aspect <= vh;
  const width = Math.round(byWidth ? vw : vh * aspect);
  return { width, height: Math.round(width / aspect) };
}

export const MapViewport = forwardRef<MapViewportHandle, MapViewportProps>(function MapViewport(
  {
    aspectRatio,
    scale,
    fit = 'contain',
    insets,
    minZoom = ZOOM.min,
    maxZoom = ZOOM.max,
    zoomStep = ZOOM.step,
    zoomThreshold = ZOOM.secondaryPinsAt,
    onZoomThresholdChange,
    onMapPress,
    showControls = true,
    controlsStyle,
    style,
    renderCanvas,
  },
  ref,
) {
  const rootRef = useRef<React.ComponentRef<typeof View>>(null);
  const [view, setView] = useState({ w: 0, h: 0 });
  const insetTop = insets?.top ?? 0;
  const visibleH = Math.max(0, view.h - insetTop - (insets?.bottom ?? 0));
  const canvas = useMemo(() => fitCanvas(view.w, visibleH, aspectRatio, fit), [view.w, visibleH, aspectRatio, fit]);
  const left = Math.round((view.w - canvas.width) / 2);
  const top = Math.round(insetTop + (visibleH - canvas.height) / 2);

  const dims = useSharedValue<Dims>({ cw: 0, ch: 0, vw: 0, vh: 0, cx: 0, cy: 0 });
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const s0 = useSharedValue(1);
  const tx0 = useSharedValue(0);
  const ty0 = useSharedValue(0);
  const fx0 = useSharedValue(0);
  const fy0 = useSharedValue(0);
  const wheelTarget = useRef<{ s: number; tx: number; ty: number; at: number } | null>(null);

  useEffect(() => {
    dims.value = { cw: canvas.width, ch: canvas.height, vw: view.w, vh: visibleH, cx: left + canvas.width / 2, cy: top + canvas.height / 2 };
    // keep the current view valid after rotation / resize / HUD changes
    const L = limitsW(scale.value, dims.value);
    tx.value = clampW(tx.value, -L.mx, L.mx);
    ty.value = clampW(ty.value, -L.my, L.my);
  }, [canvas.width, canvas.height, view.w, visibleH, left, top, dims, scale, tx, ty]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setView((v) => (v.w === width && v.h === height ? v : { w: width, h: height }));
  }, []);

  /** Animate to a scale + translation (translation is clamped to the visible area). */
  const animateTo = useCallback(
    (target: number, ntx: number, nty: number) => {
      const s = clampW(target, minZoom, maxZoom);
      const L = limitsW(s, dims.value);
      wheelTarget.current = null;
      scale.value = withTiming(s, TIMING);
      tx.value = withTiming(clampW(ntx, -L.mx, L.mx), TIMING);
      ty.value = withTiming(clampW(nty, -L.my, L.my), TIMING);
    },
    [dims, maxZoom, minZoom, scale, tx, ty],
  );

  /** Zoom by `factor` keeping the screen point (fx, fy) — relative to the canvas centre — fixed. */
  const zoomAround = useCallback(
    (factor: number, fx: number, fy: number, wheel = false) => {
      const now = Date.now();
      const w = wheelTarget.current;
      const base = wheel && w && now - w.at < WHEEL_CHAIN_MS ? w : { s: scale.value, tx: tx.value, ty: ty.value };
      const s = clampW(base.s * factor, minZoom, maxZoom);
      const k = s / base.s;
      const L = limitsW(s, dims.value);
      const ntx = clampW(fx - k * (fx - base.tx), -L.mx, L.mx);
      const nty = clampW(fy - k * (fy - base.ty), -L.my, L.my);
      wheelTarget.current = wheel ? { s, tx: ntx, ty: nty, at: now } : null;
      const timing = wheel ? WHEEL_TIMING : TIMING;
      scale.value = withTiming(s, timing);
      tx.value = withTiming(ntx, timing);
      ty.value = withTiming(nty, timing);
    },
    [dims, maxZoom, minZoom, scale, tx, ty],
  );

  const zoomBy = useCallback((factor: number) => zoomAround(factor, 0, 0), [zoomAround]);
  const recenter = useCallback(() => animateTo(minZoom, 0, 0), [animateTo, minZoom]);

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => zoomBy(zoomStep),
      zoomOut: () => zoomBy(1 / zoomStep),
      recenter,
      focusOn: (xPercent: number, yPercent: number, zoom?: number) => {
        const d = dims.value;
        const target = clampW(zoom ?? Math.max(scale.value, 2), minZoom, maxZoom);
        const dx = (xPercent / 100 - 0.5) * d.cw;
        const dy = (yPercent / 100 - 0.5) * d.ch;
        animateTo(target, -target * dx, -target * dy);
      },
    }),
    [animateTo, dims, maxZoom, minZoom, recenter, scale, zoomBy, zoomStep],
  );

  // mouse wheel / trackpad pinch (web), zooming around the cursor
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = rootRef.current as unknown as HTMLElement | null;
    if (!node || typeof node.addEventListener !== 'function') return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = node.getBoundingClientRect();
      const d = dims.value;
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * rect.height : e.deltaY;
      const factor = Math.exp(-delta * (e.ctrlKey ? ZOOM.pinchSensitivity : ZOOM.wheelSensitivity));
      zoomAround(factor, e.clientX - rect.left - d.cx, e.clientY - rect.top - d.cy, true);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [dims, zoomAround]);

  /** Screen point → percent of the image; outside the canvas is ignored. */
  const handlePress = useCallback(
    (x: number, y: number) => {
      if (!onMapPress) return;
      const d = dims.value;
      const s = scale.value;
      const px = (x - d.cx - tx.value) / s + d.cw / 2;
      const py = (y - d.cy - ty.value) / s + d.ch / 2;
      if (d.cw <= 0 || px < 0 || py < 0 || px > d.cw || py > d.ch) return;
      onMapPress({ xPercent: (px / d.cw) * 100, yPercent: (py / d.ch) * 100, canvasScreenWidth: d.cw * s });
    },
    [dims, onMapPress, scale, tx, ty],
  );

  const pressEnabled = !!onMapPress;
  const gesture = useMemo(() => {
    const pinch = Gesture.Pinch()
      .onStart((e) => {
        s0.value = scale.value;
        tx0.value = tx.value;
        ty0.value = ty.value;
        fx0.value = e.focalX - dims.value.cx;
        fy0.value = e.focalY - dims.value.cy;
      })
      .onUpdate((e) => {
        const s = clampW(s0.value * e.scale, minZoom * 0.8, maxZoom * 1.25);
        const k = s / s0.value;
        const fx = e.focalX - dims.value.cx;
        const fy = e.focalY - dims.value.cy;
        // keep the canvas point under the fingers fixed while scaling (and follow two-finger drags)
        tx.value = fx - k * (fx0.value - tx0.value);
        ty.value = fy - k * (fy0.value - ty0.value);
        scale.value = s;
      })
      .onEnd(() => {
        const target = clampW(scale.value, minZoom, maxZoom);
        const k = target / scale.value;
        const L = limitsW(target, dims.value);
        scale.value = withTiming(target, TIMING);
        tx.value = withTiming(clampW(tx.value * k, -L.mx, L.mx), TIMING);
        ty.value = withTiming(clampW(ty.value * k, -L.my, L.my), TIMING);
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
        tx.value = clampW(tx0.value + e.translationX, -L.mx, L.mx);
        ty.value = clampW(ty0.value + e.translationY, -L.my, L.my);
      })
      .onEnd((e) => {
        const L = limitsW(scale.value, dims.value);
        tx.value = withDecay({ velocity: e.velocityX, clamp: [-L.mx, L.mx] });
        ty.value = withDecay({ velocity: e.velocityY, clamp: [-L.my, L.my] });
      });

    // Walk Mode: tap or hold to walk there (whichever of pan / hold / tap activates first wins)
    const tap = Gesture.Tap()
      .enabled(pressEnabled)
      .maxDistance(10)
      .runOnJS(true)
      .onEnd((e, success) => {
        if (success) handlePress(e.x, e.y);
      });
    const hold = Gesture.LongPress()
      .enabled(pressEnabled)
      .minDuration(350)
      .runOnJS(true)
      .onStart((e) => handlePress(e.x, e.y));

    return Gesture.Simultaneous(pinch, Gesture.Race(pan, hold, tap));
  }, [dims, fx0, fy0, handlePress, maxZoom, minZoom, pressEnabled, s0, scale, tx, tx0, ty, ty0]);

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
    <View ref={rootRef} style={[styles.root, style]} onLayout={onLayout}>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          {canvas.width > 0 ? (
            // the ONE canvas box: base map, fog, ripples, pins, drops and the player all live in here
            <Animated.View style={[styles.canvas, { left, top, width: canvas.width, height: canvas.height }, canvasStyle]}>
              {renderCanvas(canvas)}
            </Animated.View>
          ) : null}
        </View>
      </GestureDetector>

      {showControls ? (
        <View style={[styles.controls, controlsStyle]} pointerEvents="box-none">
          <ControlButton label="+" onPress={() => zoomBy(zoomStep)} accessibilityLabel="Zoom in" />
          <ControlButton label="−" onPress={() => zoomBy(1 / zoomStep)} accessibilityLabel="Zoom out" />
          <ControlButton label="◎" small onPress={recenter} accessibilityLabel="Recenter map" />
        </View>
      ) : null}
    </View>
  );
});

function ControlButton({ label, onPress, small, accessibilityLabel }: { label: string; onPress: () => void; small?: boolean; accessibilityLabel: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.ctrl, pressed && styles.ctrlPressed]}
      hitSlop={6}
    >
      <Text style={[styles.ctrlText, small && styles.ctrlTextSmall]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: VX.obsidian, userSelect: 'none' },
  canvas: { position: 'absolute', overflow: 'hidden' },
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

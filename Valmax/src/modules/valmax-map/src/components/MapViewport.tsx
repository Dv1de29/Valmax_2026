import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withDecay, withTiming, type SharedValue } from 'react-native-reanimated';
import { WALK_PAN_MIN_DISTANCE, ZOOM } from '../config';
import { FONT, VX } from '../theme';
import type { CanvasFrame, MapCamera } from './mapCamera';

export interface CanvasSize {
  width: number;
  height: number;
}

const FIT_FILL = 0.62;
const FIT_MAX_ZOOM = 2.4;
const FIT_MS = 750;

export interface MapViewportHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  recenter: () => void;
  /** Centre the given map point (percent of the image) in the visible area, optionally zooming. */
  focusOn: (xPercent: number, yPercent: number, zoom?: number, durationMs?: number) => void;
  fitTo: (points: MapPoint[], maxZoom?: number) => void;
}

export interface MapPressEvent {
  xPercent: number;
  yPercent: number;
  /** On-screen width of the whole canvas at the current zoom (for hit-testing markers). */
  canvasScreenWidth: number;
}

export interface MapPoint {
  xPercent: number;
  yPercent: number;
}

/** auto: cover on portrait / narrow screens (no empty bars), contain on wide ones (no awkward cropping). */
export type MapFit = 'auto' | 'cover' | 'contain';

export interface MapViewportProps {
  /** Image width / height from nibiru_pins.json (2400 / 1500). The canvas is locked to it. */
  aspectRatio: number;
  /** Zoom shared value (1 = fitted), owned by the parent. */
  scale: SharedValue<number>;
  fit?: MapFit;
  /**
   * Floating UI over the viewport: HUD at the top, tab bar / system bar at the bottom. Cover fills the whole
   * viewport (the UI floats over the map); contain fits the whole map between the insets. Either way, panning
   * can bring every edge of the map into the unobstructed area between them.
   */
  insets?: { top?: number; bottom?: number };
  minZoom?: number;
  /** Max zoom relative to the cover size, whatever the fit. */
  maxZoomOverCover?: number;
  zoomStep?: number;
  /** Where the map opens and where Recenter goes (e.g. the player). Defaults to the map centre. */
  homeTarget?: () => MapPoint;
  /** Called with the final scale whenever a zoom settles (end of pinch, buttons, wheel, focus). */
  onZoomEnd?: (scale: number) => void;
  /** Tap or long-press on the map (Walk Mode). The gestures are off while this is undefined. */
  onMapPress?: (e: MapPressEvent) => void;
  onUserGesture?: () => void;
  showControls?: boolean;
  controlsStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  /** Static map content (base map, fog, pins). On Android it is cached as one GPU texture while a gesture runs. */
  renderCanvas: (size: CanvasSize) => React.ReactNode;
  /** Live, animated canvas content (ripples), drawn above the static layer and never cached. */
  renderLive?: (size: CanvasSize) => React.ReactNode;
  /**
   * Screen-space overlay (pins, labels, packages, the player): drawn at native scale above the canvas, so text and
   * icons stay sharp at any zoom; position each item on the UI thread from `camera` (see mapCamera.ts).
   */
  renderOverlay?: (camera: MapCamera, size: CanvasSize) => React.ReactNode;
}

type Dims = CanvasFrame;

interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const TIMING = { duration: 280, easing: Easing.out(Easing.cubic) };
const WHEEL_TIMING = { duration: 140, easing: Easing.out(Easing.quad) };
/** Wheel ticks closer than this chain onto the previous target instead of the mid-animation value. */
const WHEEL_CHAIN_MS = 250;
const CENTER: MapPoint = { xPercent: 50, yPercent: 50 };
const CONTROL_SIZE = 46;
const CONTROLS_RIGHT = 14;
export const CONTROLS_GUTTER = CONTROLS_RIGHT + CONTROL_SIZE + 10;

function clampW(v: number, lo: number, hi: number): number {
  'worklet';
  return Math.min(Math.max(v, lo), hi);
}

/** One axis: the map edges may reach, but never pass, the area's edges; a map smaller than the area is centred. */
function axisW(centre: number, size: number, lo: number, hi: number): [number, number] {
  'worklet';
  const min = hi - (centre + size / 2); // far edge stays at or past `hi`
  const max = lo - (centre - size / 2); // near edge stays at or before `lo`
  if (min <= max) return [min, max];
  const mid = (lo + hi) / 2 - centre;
  return [mid, mid];
}

/** Translation range at scale s that keeps every edge of the map reachable in the unobstructed area. */
function boundsW(s: number, d: Dims): Bounds {
  'worklet';
  const [minX, maxX] = axisW(d.cx, d.cw * s, d.left, d.right);
  const [minY, maxY] = axisW(d.cy, d.ch * s, d.top, d.bottom);
  return { minX, maxX, minY, maxY };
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
    fit = 'auto',
    insets,
    minZoom = ZOOM.min,
    maxZoomOverCover = ZOOM.maxOverCover,
    zoomStep = ZOOM.step,
    homeTarget,
    onZoomEnd,
    onMapPress,
    onUserGesture,
    showControls = true,
    controlsStyle,
    style,
    renderCanvas,
    renderLive,
    renderOverlay,
  },
  ref,
) {
  const rootRef = useRef<React.ComponentRef<typeof View>>(null);
  const [view, setView] = useState({ w: 0, h: 0 });
  // the unobstructed area between the HUD and the bottom bars
  const clearTop = Math.min(insets?.top ?? 0, view.h);
  const clearBottom = Math.max(clearTop, view.h - (insets?.bottom ?? 0));
  const clearH = clearBottom - clearTop;
  const mode = fit === 'auto' ? (view.w / Math.max(1, clearH) < aspectRatio ? 'cover' : 'contain') : fit;
  // cover fills the whole viewport (UI floats over the map); contain keeps the whole map in the clear area
  const rectTop = mode === 'cover' ? 0 : clearTop;
  const rectH = mode === 'cover' ? view.h : clearH;
  const canvas = useMemo(() => fitCanvas(view.w, rectH, aspectRatio, mode), [view.w, rectH, aspectRatio, mode]);
  const coverWidth = useMemo(() => fitCanvas(view.w, view.h, aspectRatio, 'cover').width, [view.w, view.h, aspectRatio]);
  const maxZoom = canvas.width > 0 ? Math.max(minZoom, (maxZoomOverCover * coverWidth) / canvas.width) : maxZoomOverCover;
  const left = Math.round((view.w - canvas.width) / 2);
  const top = Math.round(rectTop + (rectH - canvas.height) / 2);

  const dims = useSharedValue<Dims>({ cw: 0, ch: 0, cx: 0, cy: 0, left: 0, right: 0, top: 0, bottom: 0 });
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  // pinch baseline: scale / gesture scale / translation / focal point when it (re)started, and the finger count
  const s0 = useSharedValue(1);
  const e0 = useSharedValue(1);
  const tx0 = useSharedValue(0);
  const ty0 = useSharedValue(0);
  const fx0 = useSharedValue(0);
  const fy0 = useSharedValue(0);
  const pointers = useSharedValue(0);
  // pan baseline, separate from the pinch's
  const px0 = useSharedValue(0);
  const py0 = useSharedValue(0);
  /** While two fingers pinch, the pinch owns the translation; the pan re-bases once it ends. */
  const pinching = useSharedValue(false);
  const rebasePan = useSharedValue(false);
  const panActive = useSharedValue(false);
  /** Android: cache the static canvas as a GPU texture while a gesture runs (off at rest, so zoom stays crisp). */
  const [gpuLayer, setGpuLayer] = useState(false);
  const wheelTarget = useRef<{ s: number; tx: number; ty: number; at: number } | null>(null);
  const placed = useRef(false);

  /** Translation that puts `p` (percent of the image) in the middle of the clear area at scale `s`, clamped. */
  const translationFor = useCallback(
    (p: MapPoint, s: number) => {
      const d = dims.value;
      const b = boundsW(s, d);
      return {
        x: clampW((d.left + d.right) / 2 - d.cx - s * (p.xPercent / 100 - 0.5) * d.cw, b.minX, b.maxX),
        y: clampW((d.top + d.bottom) / 2 - d.cy - s * (p.yPercent / 100 - 0.5) * d.ch, b.minY, b.maxY),
      };
    },
    [dims],
  );

  useEffect(() => {
    dims.value = {
      cw: canvas.width,
      ch: canvas.height,
      cx: left + canvas.width / 2,
      cy: top + canvas.height / 2,
      left: 0,
      right: view.w,
      top: clearTop,
      bottom: clearBottom,
    };
    if (canvas.width <= 0) return;
    if (!placed.current) {
      // open on the home target (the player) at the fitted scale
      placed.current = true;
      const t = translationFor(homeTarget?.() ?? CENTER, scale.value);
      tx.value = t.x;
      ty.value = t.y;
      return;
    }
    // keep the current view valid after rotation / resize / fit / inset changes
    const b = boundsW(scale.value, dims.value);
    tx.value = clampW(tx.value, b.minX, b.maxX);
    ty.value = clampW(ty.value, b.minY, b.maxY);
  }, [canvas.width, canvas.height, view.w, clearTop, clearBottom, left, top, dims, homeTarget, scale, translationFor, tx, ty]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setView((v) => (v.w === width && v.h === height ? v : { w: width, h: height }));
  }, []);

  /** Animate scale + translation (clamped) and report the final zoom. */
  const settleAt = useCallback(
    (s: number, ntx: number, nty: number, timing: typeof TIMING) => {
      const b = boundsW(s, dims.value);
      scale.value = withTiming(s, timing);
      tx.value = withTiming(clampW(ntx, b.minX, b.maxX), timing);
      ty.value = withTiming(clampW(nty, b.minY, b.maxY), timing);
      onZoomEnd?.(s);
    },
    [dims, onZoomEnd, scale, tx, ty],
  );

  const animateTo = useCallback(
    (target: number, ntx: number, nty: number, timing: typeof TIMING = TIMING) => {
      wheelTarget.current = null;
      settleAt(clampW(target, minZoom, maxZoom), ntx, nty, timing);
    },
    [maxZoom, minZoom, settleAt],
  );

  /** Zoom by `factor` keeping the screen point (fx, fy) — relative to the canvas centre — fixed. */
  const zoomAround = useCallback(
    (factor: number, fx: number, fy: number, wheel = false) => {
      const now = Date.now();
      const w = wheelTarget.current;
      const base = wheel && w && now - w.at < WHEEL_CHAIN_MS ? w : { s: scale.value, tx: tx.value, ty: ty.value };
      const s = clampW(base.s * factor, minZoom, maxZoom);
      const k = s / base.s;
      const b = boundsW(s, dims.value);
      const ntx = clampW(fx - k * (fx - base.tx), b.minX, b.maxX);
      const nty = clampW(fy - k * (fy - base.ty), b.minY, b.maxY);
      wheelTarget.current = wheel ? { s, tx: ntx, ty: nty, at: now } : null;
      settleAt(s, ntx, nty, wheel ? WHEEL_TIMING : TIMING);
    },
    [dims, maxZoom, minZoom, scale, settleAt, tx, ty],
  );

  /** Buttons zoom around the middle of the clear area. */
  const zoomBy = useCallback(
    (factor: number) => {
      const d = dims.value;
      zoomAround(factor, (d.left + d.right) / 2 - d.cx, (d.top + d.bottom) / 2 - d.cy);
    },
    [dims, zoomAround],
  );
  const recenter = useCallback(() => {
    const t = translationFor(homeTarget?.() ?? CENTER, minZoom);
    animateTo(minZoom, t.x, t.y);
  }, [animateTo, homeTarget, minZoom, translationFor]);

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => zoomBy(zoomStep),
      zoomOut: () => zoomBy(1 / zoomStep),
      recenter,
      focusOn: (xPercent: number, yPercent: number, zoom?: number, durationMs?: number) => {
        const target = clampW(zoom ?? Math.max(scale.value, 2), minZoom, maxZoom);
        const t = translationFor({ xPercent, yPercent }, target);
        animateTo(target, t.x, t.y, durationMs ? { duration: durationMs, easing: Easing.inOut(Easing.cubic) } : TIMING);
      },
      fitTo: (points: MapPoint[], maxTarget: number = FIT_MAX_ZOOM) => {
        const d = dims.value;
        if (points.length === 0 || d.cw <= 0) return;
        const xs = points.map((p) => p.xPercent);
        const ys = points.map((p) => p.yPercent);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        const spanW = ((maxX - minX) / 100) * d.cw;
        const spanH = ((maxY - minY) / 100) * d.ch;
        const fit = Math.min(((d.right - d.left) * FIT_FILL) / Math.max(spanW, 1), ((d.bottom - d.top) * FIT_FILL) / Math.max(spanH, 1));
        const target = clampW(Math.min(fit, maxTarget), minZoom, maxZoom);
        const t = translationFor({ xPercent: (minX + maxX) / 2, yPercent: (minY + maxY) / 2 }, target);
        animateTo(target, t.x, t.y, { duration: FIT_MS, easing: Easing.inOut(Easing.cubic) });
      },
    }),
    [animateTo, dims, maxZoom, minZoom, recenter, scale, translationFor, zoomBy, zoomStep],
  );

  // mouse wheel / trackpad pinch (web), zooming around the cursor
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = rootRef.current as unknown as HTMLElement | null;
    if (!node || typeof node.addEventListener !== 'function') return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      onUserGesture?.();
      const rect = node.getBoundingClientRect();
      const d = dims.value;
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * rect.height : e.deltaY;
      const factor = Math.exp(-delta * (e.ctrlKey ? ZOOM.pinchSensitivity : ZOOM.wheelSensitivity));
      zoomAround(factor, e.clientX - rect.left - d.cx, e.clientY - rect.top - d.cy, true);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [dims, onUserGesture, zoomAround]);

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
  // Every pan / pinch callback is an explicit worklet: it runs on the UI thread and only writes shared values, so a
  // gesture never touches React. The marker counter-scale and the zoom report happen once, when the zoom settles.
  const gesture = useMemo(() => {
    /** (Re)start the pinch from the current transform, so a finger joining or leaving never jumps the map. */
    const basePinch = (focalX: number, focalY: number, gestureScale: number, fingers: number) => {
      'worklet';
      s0.value = scale.value;
      e0.value = gestureScale;
      tx0.value = tx.value;
      ty0.value = ty.value;
      fx0.value = focalX - dims.value.cx;
      fy0.value = focalY - dims.value.cy;
      pointers.value = fingers;
    };

    const pinch = Gesture.Pinch()
      .onStart((e) => {
        'worklet';
        pinching.value = true;
        // Android reports the scale already reached when the pinch activates, not 1: start from it
        basePinch(e.focalX, e.focalY, e.scale, e.numberOfPointers);
        runOnJS(setGpuLayer)(true);
        if (onUserGesture) runOnJS(onUserGesture)();
      })
      .onUpdate((e) => {
        'worklet';
        // the frame where a finger lifts has a focal point that jumps to the remaining finger: skip it
        if (e.numberOfPointers < 2) return;
        if (e.numberOfPointers !== pointers.value) basePinch(e.focalX, e.focalY, e.scale, e.numberOfPointers);
        const s = clampW(s0.value * (e.scale / e0.value), minZoom * 0.85, maxZoom * 1.2);
        const k = s / s0.value;
        const fx = e.focalX - dims.value.cx;
        const fy = e.focalY - dims.value.cy;
        // the canvas point that was under the fingers' midpoint stays under it (zoom + two-finger drag together)
        tx.value = fx - k * (fx0.value - tx0.value);
        ty.value = fy - k * (fy0.value - ty0.value);
        scale.value = s;
      })
      .onEnd(() => {
        'worklet';
        const target = clampW(scale.value, minZoom, maxZoom);
        const k = target / scale.value;
        const b = boundsW(target, dims.value);
        scale.value = withTiming(target, TIMING);
        tx.value = withTiming(clampW(tx.value * k, b.minX, b.maxX), TIMING);
        ty.value = withTiming(clampW(ty.value * k, b.minY, b.maxY), TIMING);
        if (onZoomEnd) runOnJS(onZoomEnd)(target);
      })
      .onFinalize(() => {
        'worklet';
        pinching.value = false;
        rebasePan.value = true;
        if (!panActive.value) runOnJS(setGpuLayer)(false);
      });

    const pan = Gesture.Pan()
      .minPointers(1)
      .maxPointers(1)
      .minDistance(pressEnabled ? WALK_PAN_MIN_DISTANCE : 4)
      .onStart(() => {
        'worklet';
        panActive.value = true;
        px0.value = tx.value;
        py0.value = ty.value;
        rebasePan.value = false;
        runOnJS(setGpuLayer)(true);
        if (onUserGesture) runOnJS(onUserGesture)();
      })
      .onUpdate((e) => {
        'worklet';
        if (pinching.value) return;
        if (rebasePan.value) {
          // a pinch moved the map meanwhile: continue from where it left it, without a jump
          px0.value = tx.value - e.translationX;
          py0.value = ty.value - e.translationY;
          rebasePan.value = false;
        }
        const b = boundsW(scale.value, dims.value);
        tx.value = clampW(px0.value + e.translationX, b.minX, b.maxX);
        ty.value = clampW(py0.value + e.translationY, b.minY, b.maxY);
      })
      .onEnd((e) => {
        'worklet';
        if (pinching.value) return;
        const b = boundsW(scale.value, dims.value);
        tx.value = withDecay({ velocity: e.velocityX, clamp: [b.minX, b.maxX] });
        ty.value = withDecay({ velocity: e.velocityY, clamp: [b.minY, b.maxY] });
      })
      .onFinalize(() => {
        'worklet';
        if (!panActive.value) return;
        panActive.value = false;
        if (!pinching.value) runOnJS(setGpuLayer)(false);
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
  }, [dims, e0, fx0, fy0, handlePress, maxZoom, minZoom, onUserGesture, onZoomEnd, panActive, pinching, pointers, pressEnabled, px0, py0, rebasePan, s0, scale, tx, tx0, ty, ty0]);

  const camera = useMemo<MapCamera>(() => ({ tx, ty, scale, frame: dims }), [dims, scale, tx, ty]);
  const byUser = (action: () => void) => () => {
    onUserGesture?.();
    action();
  };

  const canvasStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  return (
    <View ref={rootRef} style={[styles.root, style]} onLayout={onLayout}>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          {canvas.width > 0 ? (
            // the ONE canvas box: base map, fog and ripples share it; only it is panned and zoomed
            <Animated.View style={[styles.canvas, { left, top, width: canvas.width, height: canvas.height }, canvasStyle]}>
              <View style={StyleSheet.absoluteFill} pointerEvents="box-none" collapsable={false} renderToHardwareTextureAndroid={gpuLayer}>
                {renderCanvas(canvas)}
              </View>
              {renderLive?.(canvas)}
            </Animated.View>
          ) : null}
          {/* screen-space overlay: inside the gesture area (dragging from a pin still pans), never scaled */}
          {canvas.width > 0 && renderOverlay ? (
            <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
              {renderOverlay(camera, canvas)}
            </View>
          ) : null}
        </View>
      </GestureDetector>

      {showControls ? (
        <View style={[styles.controls, controlsStyle]} pointerEvents="box-none">
          <ControlButton label="+" onPress={byUser(() => zoomBy(zoomStep))} accessibilityLabel="Zoom in" />
          <ControlButton label="−" onPress={byUser(() => zoomBy(1 / zoomStep))} accessibilityLabel="Zoom out" />
          <ControlButton label="◎" small onPress={byUser(recenter)} accessibilityLabel="Recenter map" />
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
  controls: { position: 'absolute', right: CONTROLS_RIGHT, bottom: 32, gap: 10 },
  ctrl: {
    width: CONTROL_SIZE,
    height: CONTROL_SIZE,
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

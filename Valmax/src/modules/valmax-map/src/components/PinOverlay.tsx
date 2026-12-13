import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { RESTAURANT_FILTER, ZOOM } from '../config';
import { FONT, VX, categoryColor, pinGlyph, shortName } from '../theme';
import type { MapFilter, MapPin } from '../types';
import { screenX, screenY, type MapCamera } from './mapCamera';

export interface PinOverlayProps {
  pins: MapPin[];
  /** Live pan / zoom: markers sit in screen space at native scale (sharp at any zoom), placed on the UI thread. */
  camera: MapCamera;
  canvasWidth: number;
  canvasHeight: number;
  discoveredPinIds: Set<string>;
  unlockedPinIds: Set<string>;
  openTaskPinIds: Set<string>;
  selectedPinId: string | null;
  filter: MapFilter;
  /** Settled zoom (React only learns it when a zoom ends): secondary pins and label placement follow it. */
  zoom: number;
  onPressPin: (pin: MapPin) => void;
}

const PRIMARY_SIZE = 34;
const SECONDARY_SIZE = 24;
const LABEL_GAP = 6;

/** Landmark names grow a little as you zoom in. */
function labelFontSize(zoom: number): number {
  return zoom < 1.5 ? 8.5 : zoom < 2.5 ? 9.5 : 10.5;
}

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

const overlaps = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/**
 * Text labels are for primary landmarks only (minor spots stay icon-only; their name is in the sheet). Greedy
 * placement in screen space (labels keep their on-screen size while the map scales): the selected pin first,
 * then unlocked zones, then the rest; a label that would overlap another label or a landmark marker is skipped.
 */
function placeLabels(
  visible: MapPin[],
  o: { canvasWidth: number; canvasHeight: number; zoom: number; fontSize: number; unlocked: Set<string>; selectedPinId: string | null },
): Map<string, string> {
  const at = (p: MapPin) => ({ x: (p.xPercent / 100) * o.canvasWidth * o.zoom, y: (p.yPercent / 100) * o.canvasHeight * o.zoom });
  const primaries = visible.filter((p) => p.tier === 'primary');
  const half = PRIMARY_SIZE / 2;
  const markers = primaries.map((p) => {
    const c = at(p);
    return { id: p.id, rect: { x0: c.x - half, y0: c.y - half, x1: c.x + half, y1: c.y + half } };
  });
  const zoomedIn = o.zoom >= ZOOM.secondaryPinsAt;
  const rank = (p: MapPin) => (p.id === o.selectedPinId ? 0 : o.unlocked.has(p.id) ? 1 : 2);
  const candidates = primaries.filter((p) => rank(p) < 2 || zoomedIn).sort((a, b) => rank(a) - rank(b));
  const placed: Rect[] = [];
  const out = new Map<string, string>();
  for (const p of candidates) {
    const text = shortName(p, 18).toUpperCase();
    const c = at(p);
    const w = text.length * o.fontSize * 0.66 + 12; // heavy caps + padding
    const top = c.y + half + LABEL_GAP;
    const r = { x0: c.x - w / 2, y0: top, x1: c.x + w / 2, y1: top + o.fontSize + 6 };
    if (placed.some((q) => overlaps(r, q)) || markers.some((m) => m.id !== p.id && overlaps(r, m.rect))) continue;
    placed.push(r);
    out.set(p.id, text);
  }
  return out;
}

/**
 * Anti-clutter rules:
 *  ALL      → primary quest hubs; secondary pins only once zoomed in
 *  QUESTS   → every pin that still has open quests
 *  DROPS    → none (only Hidden Packages are shown)
 *  category → every pin of that official category, at any zoom
 * The selected pin is always shown.
 */
export function isPinVisible(pin: MapPin, filter: MapFilter, zoomedIn: boolean, openTaskPinIds: Set<string>, selectedPinId: string | null): boolean {
  if (filter === RESTAURANT_FILTER) return false;
  if (pin.id === selectedPinId) return true;
  switch (filter) {
    case 'ALL':
      return pin.tier === 'primary' || zoomedIn;
    case 'QUESTS':
      return openTaskPinIds.has(pin.id);
    case 'DROPS':
      return false;
    default:
      return pin.category === filter;
  }
}

export const PinOverlay = memo(function PinOverlay(props: PinOverlayProps) {
  const { pins, filter, zoom, openTaskPinIds, selectedPinId, canvasWidth, canvasHeight, unlockedPinIds } = props;
  const zoomedIn = zoom >= ZOOM.secondaryPinsAt;
  const visible = useMemo(
    () =>
      pins
        .filter((p) => isPinVisible(p, filter, zoomedIn, openTaskPinIds, selectedPinId))
        // draw secondary first so primary hubs sit on top
        .sort((a, b) => (a.tier === b.tier ? a.yPercent - b.yPercent : a.tier === 'primary' ? 1 : -1)),
    [pins, filter, zoomedIn, openTaskPinIds, selectedPinId],
  );
  const fontSize = labelFontSize(zoom);
  const labels = useMemo(
    () => placeLabels(visible, { canvasWidth, canvasHeight, zoom, fontSize, unlocked: unlockedPinIds, selectedPinId }),
    [visible, canvasWidth, canvasHeight, zoom, fontSize, unlockedPinIds, selectedPinId],
  );
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {visible.map((pin) => (
        <PinMarker
          key={pin.id}
          pin={pin}
          camera={props.camera}
          discovered={props.discoveredPinIds.has(pin.id)}
          unlocked={props.unlockedPinIds.has(pin.id)}
          hasQuest={openTaskPinIds.has(pin.id)}
          selected={pin.id === selectedPinId}
          label={labels.get(pin.id) ?? null}
          labelFontSize={fontSize}
          onPress={props.onPressPin}
        />
      ))}
    </View>
  );
});

const BOX = 132;

interface PinMarkerProps {
  pin: MapPin;
  camera: MapCamera;
  discovered: boolean;
  unlocked: boolean;
  hasQuest: boolean;
  selected: boolean;
  /** Landmark name to show under the marker, or null (minor spots never get one). */
  label: string | null;
  labelFontSize: number;
  onPress: (pin: MapPin) => void;
}

const PinMarker = memo(function PinMarker({ pin, camera, discovered, unlocked, hasQuest, selected, label, labelFontSize, onPress }: PinMarkerProps) {
  const primary = pin.tier === 'primary';
  const size = primary ? PRIMARY_SIZE : SECONDARY_SIZE;
  const color = discovered ? categoryColor(pin.category) : VX.locked;
  const { tx, ty, scale, frame } = camera;
  const { xPercent, yPercent } = pin;
  // screen position follows pan / zoom on the UI thread; the marker itself is never scaled
  const place = useAnimatedStyle(() => ({
    transform: [
      { translateX: screenX(frame.value, tx.value, scale.value, xPercent) - BOX / 2 },
      { translateY: screenY(frame.value, ty.value, scale.value, yPercent) - BOX / 2 },
    ],
  }));

  return (
    <Animated.View pointerEvents="box-none" style={[styles.box, place]}>
      {selected ? <View style={[styles.selectRing, { width: size + 18, height: size + 18, borderRadius: (size + 18) / 2, borderColor: color }]} /> : null}
      <Pressable
        onPress={() => onPress(pin)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={`${pin.officialName}${discovered ? '' : ', locked'}`}
        style={({ pressed }) => [
          primary ? styles.diamond : styles.dot,
          {
            width: size,
            height: size,
            borderRadius: primary ? 7 : size / 2,
            borderColor: color,
            backgroundColor: discovered ? 'rgba(10, 8, 20, 0.92)' : 'rgba(10, 8, 20, 0.78)',
            shadowColor: color,
            shadowOpacity: discovered ? 0.95 : 0.3,
          },
          pressed && { transform: [...(primary ? [{ rotate: '45deg' }] : []), { scale: 0.9 }] },
        ]}
      >
        <View style={primary ? styles.unrotate : undefined}>
          <Text
            numberOfLines={1}
            style={[
              styles.glyph,
              { color: discovered ? VX.white : VX.textMute, fontSize: primary ? (pinGlyph(pin).length > 1 ? 12 : 15) : 10 },
            ]}
          >
            {discovered ? pinGlyph(pin) : primary ? pinGlyph(pin) : '?'}
          </Text>
        </View>
      </Pressable>
      {!discovered && primary ? (
        <View style={[styles.lock, { top: BOX / 2 - size / 2 - 7, left: BOX / 2 + size / 2 - 7 }]}>
          <Text style={styles.lockText}>🔒</Text>
        </View>
      ) : null}
      {hasQuest && discovered ? (
        <View style={[styles.questDot, { top: BOX / 2 - size / 2 - 5, left: BOX / 2 + size / 2 - 5 }]} />
      ) : null}
      {label ? (
        <View style={[styles.label, { top: BOX / 2 + size / 2 + LABEL_GAP, borderColor: unlocked ? color : VX.line }]}>
          <Text numberOfLines={1} style={[styles.labelText, { fontSize: labelFontSize }]}>
            {label}
          </Text>
        </View>
      ) : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  box: { position: 'absolute', left: 0, top: 0, width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' },
  diamond: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    transform: [{ rotate: '45deg' }],
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  unrotate: { transform: [{ rotate: '-45deg' }] },
  glyph: { fontWeight: '900', fontFamily: FONT.display, textAlign: 'center', includeFontPadding: false },
  selectRing: { position: 'absolute', borderWidth: 2, opacity: 0.85 },
  lock: { position: 'absolute', width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  lockText: { fontSize: 9 },
  questDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: VX.amber,
    borderWidth: 1.5,
    borderColor: VX.obsidian,
  },
  label: {
    position: 'absolute',
    maxWidth: 160,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    backgroundColor: 'rgba(10, 8, 20, 0.86)',
  },
  labelText: { color: VX.text, fontSize: 8.5, fontWeight: '800', letterSpacing: 0.6, fontFamily: FONT.body },
});

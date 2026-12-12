import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { FONT, VX, categoryColor, pinGlyph, shortName } from '../theme';
import type { MapFilter, MapPin } from '../types';

export interface PinOverlayProps {
  pins: MapPin[];
  /** 1 / zoom, updated when a zoom settles: markers keep their on-screen size without per-frame work in a pinch. */
  counterScale: SharedValue<number>;
  canvasWidth: number;
  canvasHeight: number;
  discoveredPinIds: Set<string>;
  unlockedPinIds: Set<string>;
  openTaskPinIds: Set<string>;
  selectedPinId: string | null;
  filter: MapFilter;
  /** True once the viewport is zoomed past ZOOM.secondaryPinsAt. */
  zoomedIn: boolean;
  onPressPin: (pin: MapPin) => void;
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
  const { pins, filter, zoomedIn, openTaskPinIds, selectedPinId } = props;
  const visible = useMemo(
    () =>
      pins
        .filter((p) => isPinVisible(p, filter, zoomedIn, openTaskPinIds, selectedPinId))
        // draw secondary first so primary hubs sit on top
        .sort((a, b) => (a.tier === b.tier ? a.yPercent - b.yPercent : a.tier === 'primary' ? 1 : -1)),
    [pins, filter, zoomedIn, openTaskPinIds, selectedPinId],
  );
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {visible.map((pin) => (
        <PinMarker
          key={pin.id}
          pin={pin}
          counterScale={props.counterScale}
          x={(pin.xPercent / 100) * props.canvasWidth}
          y={(pin.yPercent / 100) * props.canvasHeight}
          discovered={props.discoveredPinIds.has(pin.id)}
          unlocked={props.unlockedPinIds.has(pin.id)}
          hasQuest={openTaskPinIds.has(pin.id)}
          selected={pin.id === selectedPinId}
          showLabel={pin.tier === 'primary' && (zoomedIn || props.unlockedPinIds.has(pin.id))}
          onPress={props.onPressPin}
        />
      ))}
    </View>
  );
});

const BOX = 132;

interface PinMarkerProps {
  pin: MapPin;
  counterScale: SharedValue<number>;
  x: number;
  y: number;
  discovered: boolean;
  unlocked: boolean;
  hasQuest: boolean;
  selected: boolean;
  showLabel: boolean;
  onPress: (pin: MapPin) => void;
}

const PinMarker = memo(function PinMarker({ pin, counterScale, x, y, discovered, unlocked, hasQuest, selected, showLabel, onPress }: PinMarkerProps) {
  const primary = pin.tier === 'primary';
  const size = primary ? 34 : 24;
  const color = discovered ? categoryColor(pin.category) : VX.locked;
  // markers keep a constant on-screen size once a zoom settles (they scale with the map during a pinch)
  const sizeStyle = useAnimatedStyle(() => ({ transform: [{ scale: counterScale.value }] }));

  return (
    <Animated.View pointerEvents="box-none" style={[styles.box, { left: x - BOX / 2, top: y - BOX / 2 }, sizeStyle]}>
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
      {showLabel ? (
        <View style={[styles.label, { top: BOX / 2 + size / 2 + 6, borderColor: unlocked ? color : VX.line }]}>
          <Text numberOfLines={1} style={styles.labelText}>
            {shortName(pin, 18).toUpperCase()}
          </Text>
        </View>
      ) : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  box: { position: 'absolute', width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' },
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
    maxWidth: BOX,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    backgroundColor: 'rgba(10, 8, 20, 0.86)',
  },
  labelText: { color: VX.text, fontSize: 8.5, fontWeight: '800', letterSpacing: 0.6, fontFamily: FONT.body },
});

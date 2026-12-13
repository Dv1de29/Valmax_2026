import React, { memo, useEffect, useId, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { FONT, VX, formatXp } from '../theme';
import type { LocationSource, MapFilter, MapVariant } from '../types';

export interface HudFilter {
  key: MapFilter;
  label: string;
  color?: string;
  count?: number;
  icon?: (color: string) => React.ReactNode;
  emphasis?: boolean;
}

export interface ValmaxHudProps {
  topInset: number;
  discoveredPercent: number;
  totalXp: number;
  variant: MapVariant;
  onToggleVariant: () => void;
  filters: HudFilter[];
  filter: MapFilter;
  onFilter: (f: MapFilter) => void;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  walkMode: boolean;
  onToggleWalk: () => void;
  locationSource: LocationSource;
  /** Small status pill under the bar (e.g. OFF-SITE, ANCHOR 5X). */
  statusPill: { label: string; color: string } | null;
  showDemo: boolean;
  demoActive: boolean;
  onDemoPress: () => void;
}

/** Height of the floating bar, its gap to the edges, and the row under it (status pill, Walk Mode hint). */
export const HUD_BAR_HEIGHT = 40;
export const HUD_MARGIN = 6;
export const HUD_SUBROW_HEIGHT = 24;
export const HUD_CHIPS_HEIGHT = 30;
/** Below this width (phones) the bar shows just the percentage, without the word DISCOVERED. */
const WIDE_HUD_MIN_WIDTH = 480;

/** Screen space the HUD can cover (bar, filter chips while open, status row): the map can always be dragged out from under it. */
export function hudClearance(topInset: number, filtersOpen: boolean): number {
  const chips = filtersOpen ? HUD_CHIPS_HEIGHT + HUD_MARGIN : 0;
  return topInset + HUD_MARGIN + HUD_BAR_HEIGHT + HUD_MARGIN + chips + HUD_SUBROW_HEIGHT + HUD_MARGIN;
}
const LINE_H = 3;

/**
 * One slim floating bar: VALMAX badge, % DISCOVERED (with a thin neon line along the bottom), XP, Day/Night,
 * Filters (chips open as a single row underneath), WALK and DEMO.
 */
export const ValmaxHud = memo(function ValmaxHud(props: ValmaxHudProps) {
  const { topInset, discoveredPercent, totalXp, variant, filters, filter, filtersOpen, walkMode, locationSource } = props;
  const wide = useWindowDimensions().width >= WIDE_HUD_MIN_WIDTH;
  // real GPS (on site or anchored) moves the player unless Walk Mode overrides it
  const gpsDriven = !walkMode && locationSource !== 'demo';

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingTop: topInset + HUD_MARGIN }]}>
      <View style={styles.bar}>
        <View style={styles.logo}>
          <Text style={[styles.logoText, { color: VX.magenta }]}>VAL</Text>
          <Text style={[styles.logoText, { color: VX.cyan }]}>MAX</Text>
        </View>
        {/* the value never shrinks; phones show just the value (4-digit XP leaves no room for the word) */}
        <Text style={styles.percentValue} numberOfLines={1} accessibilityLabel={`${formatPercent(discoveredPercent)} discovered`}>
          {formatPercent(discoveredPercent)}
        </Text>
        {wide ? (
          <Text style={styles.percentLabel} numberOfLines={1}>
            DISCOVERED
          </Text>
        ) : (
          <View style={styles.flex} />
        )}
        <Text style={styles.xp} numberOfLines={1}>
          ★ {formatXp(totalXp)}
        </Text>
        <HudButton
          label={variant === 'night' ? '☾' : '☀'}
          onPress={props.onToggleVariant}
          accessibilityLabel={variant === 'night' ? 'Switch to day map' : 'Switch to night map'}
        />
        <HudButton
          label="≡"
          active={filtersOpen}
          dot={filter !== 'ALL'}
          onPress={props.onToggleFilters}
          accessibilityLabel={filtersOpen ? 'Hide filters' : 'Show filters'}
        />
        <HudButton
          label={gpsDriven ? 'GPS' : 'WALK'}
          wide
          active={walkMode}
          color={gpsDriven ? VX.success : VX.cyan}
          onPress={props.onToggleWalk}
          accessibilityLabel="Walk mode"
        />
        {props.showDemo ? <HudButton label="DEMO" wide active={props.demoActive} color={VX.violet} onPress={props.onDemoPress} accessibilityLabel="Demo controls" /> : null}
        <DiscoveryLine percent={discoveredPercent} />
      </View>

      {filtersOpen ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
          {filters.map((f) => {
            const active = f.key === filter;
            const c = f.color ?? VX.cyan;
            return (
              <Pressable
                key={f.key}
                onPress={() => props.onFilter(f.key)}
                style={[
                  styles.chip,
                  f.emphasis && { borderColor: c, backgroundColor: VX.coralSoft },
                  active && { borderColor: c, backgroundColor: f.emphasis ? c : 'rgba(255, 255, 255, 0.08)', shadowColor: c, shadowOpacity: 0.8 },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                {f.icon ? <View style={styles.chipIcon}>{f.icon(active ? VX.white : c)}</View> : f.color ? <View style={[styles.chipDot, { backgroundColor: c }]} /> : null}
                <Text style={[styles.chipText, (active || f.emphasis) && { color: VX.white }]}>{f.label}</Text>
                {typeof f.count === 'number' ? <Text style={[styles.chipCount, active && { color: f.emphasis ? VX.white : c }]}>{f.count}</Text> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
      {props.statusPill || walkMode ? (
        <View style={styles.subRow} pointerEvents="none">
          {props.statusPill ? (
            <View style={[styles.pill, { borderColor: props.statusPill.color }]}>
              <Text style={[styles.pillText, { color: props.statusPill.color }]}>{props.statusPill.label}</Text>
            </View>
          ) : null}
          {walkMode ? (
            <View style={[styles.pill, styles.hint]}>
              <Text style={[styles.pillText, { color: VX.cyan }]} numberOfLines={1}>
                WALK MODE · TAP OR HOLD THE MAP{Platform.OS === 'web' ? ' · ARROWS / WASD' : ''}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

function formatPercent(p: number): string {
  return p >= 100 ? '100%' : `${p.toFixed(1)}%`;
}

function HudButton({
  label,
  onPress,
  accessibilityLabel,
  active = false,
  wide = false,
  dot = false,
  color = VX.cyan,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel: string;
  active?: boolean;
  wide?: boolean;
  dot?: boolean;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.btn,
        wide && styles.btnWide,
        { borderColor: active ? color : VX.lineStrong },
        active && { backgroundColor: color },
        pressed && styles.btnPressed,
      ]}
    >
      <Text style={[wide ? styles.btnLabel : styles.btnGlyph, { color: active ? VX.obsidian : wide ? color : VX.text }]}>{label}</Text>
      {dot ? <View style={[styles.btnDot, { backgroundColor: VX.amber }]} /> : null}
    </Pressable>
  );
}

/** Thin neon progress line along the bottom edge of the bar. */
function DiscoveryLine({ percent }: { percent: number }) {
  const [w, setW] = useState(0);
  const gid = `vxBar${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = useSharedValue(percent);
  useEffect(() => {
    p.value = withTiming(percent, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [p, percent]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(1.5, Math.min(100, p.value))}%` }));
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <View style={styles.track} onLayout={onLayout} pointerEvents="none">
      <Animated.View style={[styles.fill, fill]}>
        {w > 0 ? (
          <Svg width={w} height={LINE_H}>
            <Defs>
              <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={VX.magenta} />
                <Stop offset="0.55" stopColor={VX.amber} />
                <Stop offset="1" stopColor={VX.cyan} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={w} height={LINE_H} fill={`url(#${gid})`} />
          </Svg>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 8, gap: HUD_MARGIN },
  bar: {
    height: HUD_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 5,
    paddingRight: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: VX.lineStrong,
    backgroundColor: VX.glass,
    overflow: 'hidden',
  },
  logo: {
    flexDirection: 'row',
    height: 26,
    paddingHorizontal: 5,
    borderRadius: 9,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 46, 147, 0.6)',
    flexShrink: 0,
  },
  logoText: { fontSize: 11, fontWeight: '900', fontStyle: 'italic', letterSpacing: 0.5, fontFamily: FONT.display },
  percentValue: { flexShrink: 0, color: VX.white, fontSize: 13, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display },
  flex: { flex: 1 },
  percentLabel: { flex: 1, minWidth: 0, color: VX.textDim, fontSize: 9.5, fontWeight: '900', fontStyle: 'italic', letterSpacing: 0.8, fontFamily: FONT.display },
  xp: { color: VX.amber, fontSize: 11, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display, flexShrink: 0 },
  btn: {
    minWidth: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: VX.glassSoft,
    flexShrink: 0,
  },
  btnWide: { paddingHorizontal: 5 },
  btnPressed: { transform: [{ scale: 0.94 }] },
  btnGlyph: { fontSize: 15, fontWeight: '900', fontFamily: FONT.body },
  btnLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 0.8, fontFamily: FONT.body },
  btnDot: { position: 'absolute', top: 3, right: 3, width: 6, height: 6, borderRadius: 3 },
  track: { position: 'absolute', left: 0, right: 0, bottom: 0, height: LINE_H, backgroundColor: 'rgba(255, 255, 255, 0.08)' },
  fill: { height: LINE_H, overflow: 'hidden' },
  chipScroll: { marginHorizontal: -8, flexGrow: 0, height: HUD_CHIPS_HEIGHT },
  chips: { paddingHorizontal: 8, gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: HUD_CHIPS_HEIGHT,
    paddingHorizontal: 11,
    borderRadius: HUD_CHIPS_HEIGHT / 2,
    borderWidth: 1,
    borderColor: VX.lineStrong,
    backgroundColor: VX.glassStrong,
    shadowOpacity: 0,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  chipDot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  chipIcon: { marginRight: 6 },
  chipText: { color: VX.textDim, fontSize: 10.5, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
  chipCount: { color: VX.textMute, fontSize: 10, fontWeight: '800', marginLeft: 6, fontFamily: FONT.body },
  subRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, height: HUD_SUBROW_HEIGHT },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, borderWidth: 1, backgroundColor: VX.glassStrong },
  pillText: { fontSize: 9.5, fontWeight: '900', letterSpacing: 1.2, fontFamily: FONT.body },
  hint: { flexShrink: 1, borderColor: 'rgba(0, 240, 255, 0.45)' },
});

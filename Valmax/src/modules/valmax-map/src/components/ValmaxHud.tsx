import React, { memo, useEffect } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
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
  statusPill: { label: string; color: string } | null;
  showDemo: boolean;
  demoActive: boolean;
  onDemoPress: () => void;
}

export const HUD_BAR_HEIGHT = 52;
export const HUD_MARGIN = 6;
export const HUD_ROW_GAP = 8;
export const HUD_SUBROW_HEIGHT = 24;
export const HUD_CHIPS_HEIGHT = 34;
const WIDE_HUD_MIN_WIDTH = 480;
const ROOMY_HUD_MIN_WIDTH = 393;

export function hudClearance(topInset: number, filtersOpen: boolean): number {
  const chips = filtersOpen ? HUD_CHIPS_HEIGHT + HUD_ROW_GAP : 0;
  return topInset + HUD_MARGIN + HUD_BAR_HEIGHT + HUD_ROW_GAP + chips + HUD_SUBROW_HEIGHT + HUD_MARGIN;
}

const LINE_H = 3;
const LINE_INSET = 24;
const HUD_BUTTON_HIT_SLOP = { top: 7, bottom: 7, left: 2, right: 2 };

interface HudMetrics {
  padding: number;
  gap: number;
  button: number;
  buttonInset: number;
  logoFont: number;
  logoInset: number;
  percentFont: number;
  xpFont: number;
}

const COMPACT: HudMetrics = { padding: 8, gap: 4, button: 30, buttonInset: 6, logoFont: 11, logoInset: 6, percentFont: 14, xpFont: 11.5 };
const ROOMY: HudMetrics = { padding: 12, gap: 5, button: 32, buttonInset: 7, logoFont: 12, logoInset: 6, percentFont: 14.5, xpFont: 12 };

export const ValmaxHud = memo(function ValmaxHud(props: ValmaxHudProps) {
  const { topInset, discoveredPercent, totalXp, variant, filters, filter, filtersOpen, walkMode, locationSource } = props;
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_HUD_MIN_WIDTH;
  const m = width >= ROOMY_HUD_MIN_WIDTH ? ROOMY : COMPACT;
  const gpsDriven = !walkMode && locationSource !== 'demo';

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingTop: topInset + HUD_MARGIN }]}>
      <View style={[styles.bar, { paddingHorizontal: m.padding, gap: m.gap }]}>
        <View style={[styles.logo, { paddingHorizontal: m.logoInset }]}>
          <Text style={[styles.logoText, { fontSize: m.logoFont, color: VX.magenta }]}>VAL</Text>
          <Text style={[styles.logoText, { fontSize: m.logoFont, color: VX.cyan }]}>MAX</Text>
        </View>
        <Text style={[styles.percentValue, { fontSize: m.percentFont }]} numberOfLines={1} accessibilityLabel={`${formatPercent(discoveredPercent)} discovered`}>
          {formatPercent(discoveredPercent)}
        </Text>
        {wide ? (
          <Text style={styles.percentLabel} numberOfLines={1}>
            DISCOVERED
          </Text>
        ) : null}
        <Text style={[styles.xp, { fontSize: m.xpFont }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          ★ {formatXp(totalXp)}
        </Text>
        <HudButton
          label={variant === 'night' ? '☾' : '☀'}
          metrics={m}
          onPress={props.onToggleVariant}
          accessibilityLabel={variant === 'night' ? 'Switch to day map' : 'Switch to night map'}
        />
        <HudButton
          label="≡"
          metrics={m}
          active={filtersOpen}
          dot={filter !== 'ALL'}
          onPress={props.onToggleFilters}
          accessibilityLabel={filtersOpen ? 'Hide filters' : 'Show filters'}
        />
        <HudButton
          label={gpsDriven ? 'GPS' : 'WALK'}
          metrics={m}
          wide
          active={walkMode}
          color={gpsDriven ? VX.success : VX.cyan}
          onPress={props.onToggleWalk}
          accessibilityLabel="Walk mode"
        />
        {props.showDemo ? <HudButton label="DEMO" metrics={m} wide active={props.demoActive} color={VX.violet} onPress={props.onDemoPress} accessibilityLabel="Demo controls" /> : null}
        <DiscoveryLine percent={discoveredPercent} />
      </View>

      {filtersOpen ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
          {filters.map((f) => {
            const active = f.key === filter;
            const c = f.color ?? VX.cyan;
            const filled = active && f.emphasis;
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
                {f.icon ? <View style={styles.chipIcon}>{f.icon(filled ? VX.obsidian : active ? VX.white : c)}</View> : f.color ? <View style={[styles.chipDot, { backgroundColor: c }]} /> : null}
                <Text style={[styles.chipText, (active || f.emphasis) && { color: filled ? VX.obsidian : VX.white }]}>{f.label}</Text>
                {typeof f.count === 'number' ? <Text style={[styles.chipCount, active && { color: filled ? VX.obsidian : c }]}>{f.count}</Text> : null}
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
  metrics,
  onPress,
  accessibilityLabel,
  active = false,
  wide = false,
  dot = false,
  color = VX.cyan,
}: {
  label: string;
  metrics: HudMetrics;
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
      hitSlop={HUD_BUTTON_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.btn,
        { minWidth: metrics.button, height: metrics.button, borderRadius: metrics.button / 2 },
        wide && { paddingHorizontal: metrics.buttonInset },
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

function DiscoveryLine({ percent }: { percent: number }) {
  const p = useSharedValue(percent);
  useEffect(() => {
    p.value = withTiming(percent, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [p, percent]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(1.5, Math.min(100, p.value))}%` }));

  return (
    <View style={styles.track} pointerEvents="none">
      <Animated.View style={[styles.fill, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 8, gap: HUD_ROW_GAP },
  bar: {
    height: HUD_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: HUD_BAR_HEIGHT / 2,
    borderWidth: 1,
    borderColor: VX.lineStrong,
    backgroundColor: VX.glass,
    overflow: 'hidden',
  },
  logo: {
    flexDirection: 'row',
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 46, 147, 0.6)',
    flexShrink: 0,
  },
  logoText: { fontWeight: '900', fontStyle: 'italic', letterSpacing: 0.5, fontFamily: FONT.display },
  percentValue: { flexShrink: 0, color: VX.white, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display },
  percentLabel: { flex: 1, minWidth: 0, color: VX.textDim, fontSize: 10, fontWeight: '900', fontStyle: 'italic', letterSpacing: 0.8, fontFamily: FONT.display },
  xp: { marginLeft: 'auto', flexShrink: 1, minWidth: 0, color: VX.amber, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display },
  btn: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: VX.glassSoft,
    flexShrink: 0,
  },
  btnPressed: { transform: [{ scale: 0.94 }] },
  btnGlyph: { fontSize: 16, fontWeight: '900', fontFamily: FONT.body },
  btnLabel: { fontSize: 9.5, fontWeight: '900', letterSpacing: 0.8, fontFamily: FONT.body },
  btnDot: { position: 'absolute', top: 3, right: 3, width: 7, height: 7, borderRadius: 3.5 },
  track: { position: 'absolute', left: LINE_INSET, right: LINE_INSET, bottom: 2, height: LINE_H, borderRadius: LINE_H / 2, overflow: 'hidden', backgroundColor: 'rgba(255, 255, 255, 0.08)' },
  fill: { height: LINE_H, borderRadius: LINE_H / 2, backgroundColor: VX.magenta },
  chipScroll: { marginHorizontal: -8, flexGrow: 0, height: HUD_CHIPS_HEIGHT },
  chips: { paddingHorizontal: 8, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: HUD_CHIPS_HEIGHT,
    paddingHorizontal: 13,
    borderRadius: HUD_CHIPS_HEIGHT / 2,
    borderWidth: 1,
    borderColor: VX.lineStrong,
    backgroundColor: VX.glassStrong,
    shadowOpacity: 0,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  chipDot: { width: 7, height: 7, borderRadius: 4, marginRight: 7 },
  chipIcon: { marginRight: 7 },
  chipText: { color: VX.textDim, fontSize: 11, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
  chipCount: { color: VX.textMute, fontSize: 10.5, fontWeight: '800', marginLeft: 7, fontFamily: FONT.body },
  subRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, height: HUD_SUBROW_HEIGHT },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, borderWidth: 1, backgroundColor: VX.glassStrong },
  pillText: { fontSize: 9.5, fontWeight: '900', letterSpacing: 1.2, fontFamily: FONT.body },
  hint: { flexShrink: 1, borderColor: 'rgba(0, 240, 255, 0.45)' },
});

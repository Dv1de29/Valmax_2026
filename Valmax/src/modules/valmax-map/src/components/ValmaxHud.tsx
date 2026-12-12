import React, { memo, useEffect, useId, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { FONT, VX, formatXp } from '../theme';
import type { MapFilter, MapVariant } from '../types';

export interface HudFilter {
  key: MapFilter;
  label: string;
  color?: string;
  count?: number;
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
  showDemo: boolean;
  demoActive: boolean;
  onDemoPress: () => void;
  apiMode: 'mock' | 'http';
}

/** Top HUD: VALMAX pill, % DISCOVERED neon bar, XP, Day/Night toggle, DEMO pill and category chips. */
export const ValmaxHud = memo(function ValmaxHud(props: ValmaxHudProps) {
  const { topInset, discoveredPercent, totalXp, variant, filters, filter } = props;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingTop: topInset + 6 }]}>
      <View style={styles.row} pointerEvents="box-none">
        <View style={styles.logo}>
          <Text style={[styles.logoText, { color: VX.magenta }]}>VAL</Text>
          <Text style={[styles.logoText, { color: VX.cyan }]}>MAX</Text>
        </View>
        <View style={styles.flex} />
        <View style={styles.xp}>
          <Text style={styles.xpStar}>★</Text>
          <Text style={styles.xpText}>{formatXp(totalXp)} XP</Text>
        </View>
        <Pressable onPress={props.onToggleVariant} style={styles.pill} accessibilityRole="switch" accessibilityState={{ checked: variant === 'day' }} hitSlop={6}>
          <Text style={styles.pillText}>{variant === 'night' ? '☾ NIGHT' : '☀ DAY'}</Text>
        </Pressable>
        {props.showDemo ? (
          <Pressable onPress={props.onDemoPress} style={[styles.demo, props.demoActive && styles.demoActive]} hitSlop={6} accessibilityRole="button">
            <Text style={[styles.demoText, props.demoActive && { color: VX.obsidian }]}>DEMO</Text>
          </Pressable>
        ) : null}
      </View>

      <DiscoveryBar percent={discoveredPercent} apiMode={props.apiMode} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
        {filters.map((f) => {
          const active = f.key === filter;
          const c = f.color ?? VX.cyan;
          return (
            <Pressable
              key={f.key}
              onPress={() => props.onFilter(f.key)}
              style={[styles.chip, active && { borderColor: c, backgroundColor: 'rgba(255, 255, 255, 0.08)', shadowColor: c, shadowOpacity: 0.8 }]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              {f.color ? <View style={[styles.chipDot, { backgroundColor: c }]} /> : null}
              <Text style={[styles.chipText, active && { color: VX.white }]}>{f.label}</Text>
              {typeof f.count === 'number' ? <Text style={[styles.chipCount, active && { color: c }]}>{f.count}</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

function DiscoveryBar({ percent, apiMode }: { percent: number; apiMode: 'mock' | 'http' }) {
  const [w, setW] = useState(0);
  const gid = `vxBar${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = useSharedValue(percent);
  useEffect(() => {
    p.value = withTiming(percent, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [p, percent]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(1.5, Math.min(100, p.value))}%` }));
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <View style={styles.bar}>
      <View style={styles.barHead}>
        <Text style={styles.barLabel}>
          <Text style={{ color: VX.white }}>{percent.toFixed(1)}%</Text> DISCOVERED
        </Text>
        <Text style={styles.barMode}>{apiMode === 'mock' ? 'DEMO DATA' : 'LIVE'}</Text>
      </View>
      <View style={styles.track} onLayout={onLayout}>
        <Animated.View style={[styles.fill, fill]}>
          {w > 0 ? (
            <Svg width={w} height={8}>
              <Defs>
                <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={VX.magenta} />
                  <Stop offset="0.55" stopColor={VX.amber} />
                  <Stop offset="1" stopColor={VX.cyan} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width={w} height={8} fill={`url(#${gid})`} />
            </Svg>
          ) : null}
        </Animated.View>
      </View>
    </View>
  );
}

const glass = {
  backgroundColor: VX.glass,
  borderWidth: 1,
  borderColor: VX.lineStrong,
};

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 12, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  logo: {
    ...glass,
    flexDirection: 'row',
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    borderColor: 'rgba(255, 46, 147, 0.6)',
    shadowColor: VX.magenta,
    shadowOpacity: 0.7,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  logoText: { fontSize: 18, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1.5, fontFamily: FONT.display },
  xp: { ...glass, flexDirection: 'row', alignItems: 'center', height: 32, paddingHorizontal: 10, borderRadius: 16, borderColor: 'rgba(255, 158, 44, 0.55)' },
  xpStar: { color: VX.amber, fontSize: 13, marginRight: 4 },
  xpText: { color: VX.amber, fontSize: 13, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display },
  pill: { ...glass, height: 32, paddingHorizontal: 10, borderRadius: 16, justifyContent: 'center' },
  pillText: { color: VX.text, fontSize: 11, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
  demo: { height: 24, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.28)', justifyContent: 'center', backgroundColor: VX.glassSoft },
  demoActive: { backgroundColor: VX.cyan, borderColor: VX.cyan },
  demoText: { color: VX.textDim, fontSize: 9, fontWeight: '900', letterSpacing: 1.5, fontFamily: FONT.body },
  bar: { ...glass, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  barHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  barLabel: { color: VX.textDim, fontSize: 12, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1.4, fontFamily: FONT.display },
  barMode: { color: VX.textMute, fontSize: 9, fontWeight: '800', letterSpacing: 1.2, fontFamily: FONT.body },
  track: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255, 255, 255, 0.08)', overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, overflow: 'hidden' },
  chipScroll: { marginHorizontal: -12 },
  chips: { paddingHorizontal: 12, gap: 6 },
  chip: {
    ...glass,
    flexDirection: 'row',
    alignItems: 'center',
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 15,
    shadowOpacity: 0,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  chipDot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  chipText: { color: VX.textDim, fontSize: 10.5, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
  chipCount: { color: VX.textMute, fontSize: 10, fontWeight: '800', marginLeft: 6, fontFamily: FONT.body },
});

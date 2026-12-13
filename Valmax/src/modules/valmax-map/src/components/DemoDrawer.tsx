import React, { memo, useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { GpsDiagnostics } from '../hooks/useFestivalLocation';
import type { HeadingInfo } from '../hooks/usePlayerHeading';
import type { SellyReaction } from '../selly/sellyAssets';
import { useTick } from '../hooks/useTick';
import { DAY_NIGHT } from '../config';
import { FONT, VX, formatXp } from '../theme';
import type { GpsStatus, MapDemoActionGroup, MapVariant, MapVariantMode } from '../types';
import { NeonButton } from './NeonButton';

export interface DemoDrawerProps {
  visible: boolean;
  top: number;
  bottomInset: number;
  busyKey: string | null;
  walkMode: boolean;
  onToggleWalkMode: (v: boolean) => void;
  gpsStatus: GpsStatus;
  anchored: boolean;
  /** Anchoring needs a working GPS (any location, e.g. the hackathon room). */
  canAnchor: boolean;
  onToggleAnchor: (v: boolean) => void;
  /** Active multiplier (one real metre = this many map metres) and the presets to choose from. */
  anchorScale: number;
  anchorScales: readonly number[];
  onAnchorScale: (scale: number) => void;
  /** Re-anchor at the current real position without toggling off / on. */
  onReanchor: () => void;
  /** Live GPS health for the diagnostics line (read on demand). */
  getGpsDiagnostics: () => GpsDiagnostics;
  getLiveStatus: () => LiveStatus;
  /** Auto-walk is only possible while the player is simulated (not driven by GPS). */
  canAutoWalk: boolean;
  onSpawnBottleneck: () => void;
  onWalkToNextZone: () => void;
  onUnlockAll: () => void;
  onReplayBriefing: () => void;
  onTestReaction: (kind: SellyReaction) => void;
  variant: MapVariant;
  variantMode: MapVariantMode;
  onVariantMode: (mode: MapVariantMode) => void;
  onResetFog: () => void;
  extraActions?: MapDemoActionGroup;
  onClose: () => void;
  stats: { discoveredPercent: number; unlocked: number; totalPins: number; activeDrops: number; totalXp: number };
  apiMode: 'mock' | 'http';
}

export interface LiveStatus {
  mode: string;
  x: number;
  y: number;
  ticks: number;
  heading: HeadingInfo;
}

/** Organizer crowd-control drawer for live pitches (opened from the DEMO pill in the HUD). */
export const DemoDrawer = memo(function DemoDrawer(props: DemoDrawerProps) {
  const { width } = useWindowDimensions();
  const drawerW = Math.min(340, width * 0.88);
  const x = useSharedValue(drawerW + 24);
  useEffect(() => {
    x.value = withTiming(props.visible ? 0 : drawerW + 24, { duration: 280, easing: Easing.out(Easing.cubic) });
  }, [drawerW, props.visible, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const busy = props.busyKey;

  return (
    <Animated.View
      pointerEvents={props.visible ? 'auto' : 'none'}
      style={[styles.drawer, { width: drawerW, top: props.top, bottom: props.bottomInset + 18 }, style]}
    >
      <View style={styles.head}>
        <View>
          <Text style={styles.kicker}>ORGANIZER //</Text>
          <Text style={styles.title}>CROWD CONTROL</Text>
        </View>
        <Pressable onPress={props.onClose} hitSlop={12} style={styles.close} accessibilityRole="button" accessibilityLabel="Close demo drawer">
          <Text style={styles.closeText}>✕</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.stats}>
          <Stat label="DISCOVERED" value={`${props.stats.discoveredPercent.toFixed(1)}%`} color={VX.cyan} />
          <Stat label="ZONES" value={`${props.stats.unlocked}/${props.stats.totalPins}`} color={VX.magenta} />
          <Stat label="LIVE DROPS" value={String(props.stats.activeDrops)} color={VX.amber} />
          <Stat label="XP" value={formatXp(props.stats.totalXp)} color={VX.white} />
        </View>

        {props.extraActions ? (
          <>
            <Text style={styles.section}>{props.extraActions.title}</Text>
            {props.extraActions.actions.map((action) => (
              <NeonButton key={action.key} label={action.label} variant={action.variant} compact onPress={action.onPress} />
            ))}
          </>
        ) : null}

        <Text style={styles.section}>SELLY · FESTIVAL HOST</Text>
        <NeonButton label="REPLAY SELLY BRIEFING" onPress={props.onReplayBriefing} />
        <NeonButton label="TEST UNLOCK VOICE" variant="secondary" compact onPress={() => props.onTestReaction('zoneUnlock')} />
        <NeonButton label="TEST PACKAGE VOICE" variant="secondary" compact onPress={() => props.onTestReaction('packageFound')} />

        <Text style={styles.section}>MAP THEME</Text>
        <View style={styles.chipRow}>
          {VARIANT_MODES.map(({ mode, label }) => {
            const active = mode === props.variantMode;
            return (
              <Pressable
                key={mode}
                onPress={() => props.onVariantMode(mode)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.hint}>
          {props.variantMode === 'auto'
            ? `Following local time: day ${DAY_WINDOW}, night ${NIGHT_WINDOW}. Showing ${props.variant}.`
            : `Manual ${props.variant} · auto-switching paused until AUTO or RESET FOG.`}
        </Text>

        <Text style={styles.section}>CROWD REDISTRIBUTION</Text>
        <NeonButton
          label="SIMULATE CROWD BOTTLENECK AT ARENA → SPAWN SECRET DROP"
          onPress={props.onSpawnBottleneck}
          loading={busy === 'spawn'}
          disabled={!!busy && busy !== 'spawn'}
          style={styles.tall}
        />
        <Text style={styles.hint}>Spawns a live Hidden Package (2X XP) in the most under-visited area, far from Nibiru Arena.</Text>

        <Text style={styles.section}>LIVE DEMO</Text>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.switchLabel}>WALK MODE</Text>
            <Text style={styles.hint}>Tap or hold the map (arrow keys / WASD on web) to walk there. Fog clears along the path and zones unlock as you reach them.</Text>
          </View>
          <Switch
            value={props.walkMode}
            onValueChange={props.onToggleWalkMode}
            trackColor={{ false: 'rgba(255,255,255,0.18)', true: 'rgba(0, 240, 255, 0.55)' }}
            thumbColor={props.walkMode ? VX.cyan : '#cfcbe6'}
          />
        </View>
        <Text style={styles.hint}>GPS: {GPS_LABEL[props.gpsStatus]}</Text>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.switchLabel}>ANCHOR GPS HERE ({props.anchorScale}X)</Text>
            <Text style={styles.hint}>
              Your real position becomes the North Entrance and every real metre counts {props.anchorScale} m on the map, so a short
              walk in the room crosses Nibiru with live GPS.
            </Text>
          </View>
          <Switch
            value={props.anchored}
            onValueChange={props.onToggleAnchor}
            disabled={!props.canAnchor && !props.anchored}
            trackColor={{ false: 'rgba(255,255,255,0.18)', true: 'rgba(61, 255, 180, 0.55)' }}
            thumbColor={props.anchored ? VX.success : '#cfcbe6'}
          />
        </View>
        <View style={styles.chipRow}>
          {props.anchorScales.map((k) => {
            const active = k === props.anchorScale;
            return (
              <Pressable
                key={k}
                onPress={() => props.onAnchorScale(k)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Anchor multiplier ${k} times`}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{k}X</Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={props.onReanchor}
            disabled={!props.anchored}
            style={[styles.chip, styles.reanchor, !props.anchored && styles.chipDisabled]}
            accessibilityRole="button"
            accessibilityState={{ disabled: !props.anchored }}
          >
            <Text style={[styles.chipText, { color: VX.success }]}>RE-ANCHOR HERE</Text>
          </Pressable>
        </View>
        <GpsDiagnosticsLine get={props.getGpsDiagnostics} active={props.visible} />
        <LiveStatusLine get={props.getLiveStatus} active={props.visible} />
        <NeonButton label="AUTO-WALK TO NEXT ZONE" variant="secondary" onPress={props.onWalkToNextZone} disabled={!props.canAutoWalk} />
        <NeonButton label="UNLOCK 100% MAP" variant="success" onPress={props.onUnlockAll} disabled={props.stats.discoveredPercent >= 100} />
        <NeonButton label="RESET FOG" variant="danger" onPress={props.onResetFog} loading={busy === 'reset'} disabled={!!busy && busy !== 'reset'} />

        <Text style={styles.footer}>API: {props.apiMode === 'mock' ? 'LOCAL DEMO MODE (USE_MOCK_API)' : 'SPRING BOOT BACKEND'}</Text>
      </ScrollView>
    </Animated.View>
  );
});

const VARIANT_MODES: { mode: MapVariantMode; label: string }[] = [
  { mode: 'auto', label: 'AUTO · LOCAL TIME' },
  { mode: 'day', label: '☀ DAY' },
  { mode: 'night', label: '☾ NIGHT' },
];

const clock = (hour: number, minute: number) => `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
const DAY_WINDOW = `${clock(DAY_NIGHT.dayStartHour, 0)}–${clock(DAY_NIGHT.nightStartHour - 1, 59)}`;
const NIGHT_WINDOW = `${clock(DAY_NIGHT.nightStartHour, 0)}–${clock(DAY_NIGHT.dayStartHour - 1, 59)}`;

const GPS_LABEL: Record<GpsStatus, string> = {
  locating: 'LOCATING…',
  denied: 'PERMISSION DENIED · DEMO WALKING',
  unavailable: 'NOT AVAILABLE HERE · DEMO WALKING',
  offsite: 'OFF-SITE · DEMO WALKING',
  onsite: 'ON THE MAP · LIVE LOCATION',
};

/**
 * One line telling app delay from hardware delay: "ago" = since the last accepted fix, "os" = how old that fix
 * already was when it reached the app, "dropped" = readings rejected by the accuracy filter.
 */
function GpsDiagnosticsLine({ get, active }: { get: () => GpsDiagnostics; active: boolean }) {
  useTick(500, active);
  const d = get();
  const mode = d.profile === 'anchor' ? 'ANCHOR' : 'STRICT';
  const text =
    d.lastFixAt === null
      ? `GPS ${mode}: no fix yet · dropped ${d.dropped}`
      : `GPS ${mode}: ${((Date.now() - d.lastFixAt) / 1000).toFixed(1)}s ago · ±${d.accuracyM === null ? '?' : Math.round(d.accuracyM)}m` +
        `${d.osDelayMs === null ? '' : ` · os ${(d.osDelayMs / 1000).toFixed(1)}s`} · dropped ${d.dropped}`;
  return (
    <Text style={styles.diag} numberOfLines={1}>
      {text}
    </Text>
  );
}

const HEADING_LABEL: Record<HeadingInfo['source'], string> = { move: 'MOVE', compass: 'COMPASS', none: 'NO HEADING' };

function LiveStatusLine({ get, active }: { get: () => LiveStatus; active: boolean }) {
  useTick(250, active);
  const { mode, x, y, ticks, heading } = get();
  const angle = heading.degrees === null ? '' : ` · ${Math.round(heading.degrees)}°`;
  return (
    <Text style={styles.diag} numberOfLines={1}>
      {`${mode} · x ${Math.round(x)} y ${Math.round(y)} · ticks ${ticks} · ${HEADING_LABEL[heading.source]}${angle}`}
    </Text>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: {
    position: 'absolute',
    right: 10,
    backgroundColor: VX.glassStrong,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(0, 240, 255, 0.4)',
    overflow: 'hidden',
    shadowColor: VX.cyan,
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 24,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: VX.line },
  kicker: { color: VX.cyan, fontSize: 10, fontWeight: '900', letterSpacing: 2, fontFamily: FONT.body },
  title: { color: VX.white, fontSize: 19, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1, fontFamily: FONT.display },
  close: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: VX.lineStrong, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: VX.textDim, fontSize: 13, fontWeight: '900' },
  body: { padding: 16, gap: 10 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { flexGrow: 1, flexBasis: '45%', borderWidth: 1, borderColor: VX.line, borderRadius: 10, padding: 10, backgroundColor: 'rgba(255, 255, 255, 0.03)' },
  statValue: { fontSize: 18, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display },
  statLabel: { color: VX.textMute, fontSize: 9, fontWeight: '900', letterSpacing: 1.4, marginTop: 2, fontFamily: FONT.body },
  section: { color: VX.white, fontSize: 12, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, marginTop: 6, fontFamily: FONT.display },
  tall: { height: 60 },
  hint: { color: VX.textDim, fontSize: 11, lineHeight: 15, fontFamily: FONT.body },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  diag: { color: VX.cyan, fontSize: 10, fontFamily: FONT.mono },
  chip: { height: 30, paddingHorizontal: 11, borderRadius: 15, borderWidth: 1, borderColor: VX.lineStrong, justifyContent: 'center' },
  chipActive: { backgroundColor: VX.success, borderColor: VX.success },
  chipDisabled: { opacity: 0.4 },
  chipText: { color: VX.textDim, fontSize: 10.5, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
  chipTextActive: { color: VX.obsidian },
  reanchor: { borderColor: 'rgba(61, 255, 180, 0.6)' },
  flex: { flex: 1 },
  switchLabel: { color: VX.text, fontSize: 11, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
  footer: { color: VX.textMute, fontSize: 9, fontWeight: '800', letterSpacing: 1.2, marginTop: 8, fontFamily: FONT.body },
});

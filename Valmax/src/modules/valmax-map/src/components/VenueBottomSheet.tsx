import React, { memo, useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import type { UnlockMethod } from '../hooks/useValmaxMap';
import { FONT, VX, categoryColor, formatXp, pinGlyph, radiusLabel } from '../theme';
import type { FestivalTaskDto, MapPin, SecretDropDto, TaskType } from '../types';
import { NeonButton } from './NeonButton';

export type VenueSheetContent =
  | { kind: 'pin'; pin: MapPin; tasks: FestivalTaskDto[]; discovered: boolean; unlocked: boolean }
  | { kind: 'drop'; drop: SecretDropDto };

export interface VenueBottomSheetProps {
  content: VenueSheetContent | null;
  bottomInset: number;
  busyKey: string | null;
  instantUnlock: boolean;
  hasQrHook: boolean;
  hasProximityHook: boolean;
  onClose: () => void;
  onUnlock: (pinId: string, method: UnlockMethod) => void;
  onClaimTask: (taskId: string) => void;
  onCompleteTask: (taskId: string) => void;
  onCollectDrop: (dropId: string, method: UnlockMethod) => void;
}

const TASK_LABEL: Record<TaskType, string> = {
  CHECK_IN: 'CHECK-IN',
  PHOTO: 'SQUAD PHOTO',
  TRY_STAND: 'TRY A STAND',
  WATCH_SET: 'WATCH A SET',
  PLAY: 'PLAY',
  VISIT: 'VISIT',
  SOCIAL: 'SOCIAL',
};

/** GTA 6-styled bottom sheet for a venue (zone status + quests) or a Hidden Package. */
export const VenueBottomSheet = memo(function VenueBottomSheet(props: VenueBottomSheetProps) {
  const { height: winH } = useWindowDimensions();
  const sheetH = Math.min(winH * 0.68, 600);
  const open = props.content !== null;
  // keep rendering the last content while the sheet animates out
  const last = useRef<VenueSheetContent | null>(null);
  if (props.content) last.current = props.content;
  const content = props.content ?? last.current;

  const y = useSharedValue(sheetH);
  const dragStart = useSharedValue(0);

  useEffect(() => {
    y.value = open ? withSpring(0, { damping: 20, stiffness: 190, mass: 0.8 }) : withTiming(sheetH + 40, { duration: 240, easing: Easing.in(Easing.cubic) });
  }, [open, sheetH, y]);

  const onClose = props.onClose;
  const drag = Gesture.Pan()
    .onStart(() => {
      dragStart.value = y.value;
    })
    .onUpdate((e) => {
      y.value = Math.max(0, dragStart.value + e.translationY);
    })
    .onEnd((e) => {
      if (y.value > sheetH * 0.28 || e.velocityY > 900) runOnJS(onClose)();
      else y.value = withSpring(0, { damping: 20, stiffness: 190 });
    });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, sheetH], [1, 0]) }));

  if (!content) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? 'auto' : 'none'}>
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={props.onClose} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View style={[styles.sheet, { height: sheetH + props.bottomInset, paddingBottom: props.bottomInset }, sheetStyle]}>
        <View style={styles.topLine} />
        <GestureDetector gesture={drag}>
          <View style={styles.handleArea}>
            <View style={styles.handle} />
          </View>
        </GestureDetector>
        {content.kind === 'pin' ? <PinContent {...props} content={content} /> : <DropContent {...props} content={content} />}
      </Animated.View>
    </View>
  );
});

function Header({ glyph, color, kicker, title, onClose }: { glyph: string; color: string; kicker: string; title: string; onClose: () => void }) {
  return (
    <View style={styles.header}>
      <View style={[styles.tile, { borderColor: color, shadowColor: color }]}>
        <Text style={[styles.tileText, { color }]} numberOfLines={1} adjustsFontSizeToFit>
          {glyph}
        </Text>
      </View>
      <View style={styles.headerText}>
        <Text style={[styles.kicker, { color }]}>{kicker}</Text>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
      </View>
      <Pressable onPress={onClose} hitSlop={12} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
    </View>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

function PinContent(props: VenueBottomSheetProps & { content: Extract<VenueSheetContent, { kind: 'pin' }> }) {
  const { pin, tasks, discovered, unlocked } = props.content;
  const color = categoryColor(pin.category);
  const zoneBusy = props.busyKey === `pin:${pin.id}`;
  const statusColor = unlocked ? VX.success : discovered ? VX.cyan : VX.magenta;
  const statusText = unlocked ? 'ZONE UNLOCKED' : discovered ? 'VISIBLE · ZONE NOT CLAIMED' : 'FOGGED';
  const statusHint = unlocked
    ? 'Quests here are live. Claim one, do it, then complete it for XP.'
    : discovered
      ? 'You can see this spot from a nearby zone. Check in to claim its zone and XP.'
      : 'Check in on site (QR at the entrance of the venue) to lift the fog.';
  const done = tasks.filter((t) => t.status === 'COMPLETED').length;

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Header
        glyph={pinGlyph(pin)}
        color={color}
        kicker={pin.tier === 'primary' ? 'QUEST HUB' : 'FESTIVAL SPOT'}
        title={pin.officialName.toUpperCase()}
        onClose={props.onClose}
      />
      <View style={styles.badges}>
        <Badge label={pin.category} color={color} />
        {pin.zone ? <Badge label={`ZONE ${pin.zone}`} color={VX.text} /> : null}
        <Badge label={radiusLabel(pin)} color={pin.radiusType === 'DISTRICT' ? VX.amber : VX.cyan} />
      </View>

      <View style={[styles.status, { borderColor: statusColor }]}>
        <View style={[styles.statusDot, { backgroundColor: statusColor, shadowColor: statusColor }]} />
        <View style={styles.flex}>
          <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
          <Text style={styles.statusHint}>{statusHint}</Text>
        </View>
        {!unlocked && pin.unlockXp > 0 ? <Text style={styles.statusXp}>+{pin.unlockXp} XP</Text> : null}
      </View>

      {!unlocked ? (
        <View style={styles.actions}>
          <NeonButton
            label={discovered ? 'CHECK IN · CLAIM ZONE (QR)' : 'UNLOCK ZONE (CHECK-IN / QR)'}
            onPress={() => props.onUnlock(pin.id, props.instantUnlock ? 'DEMO' : props.hasQrHook ? 'QR' : 'AUTO')}
            loading={zoneBusy}
            disabled={!!props.busyKey && !zoneBusy}
          />
          {props.hasProximityHook && !props.instantUnlock ? (
            <NeonButton label="I'M HERE · GPS CHECK" variant="secondary" onPress={() => props.onUnlock(pin.id, 'GEOFENCE')} disabled={!!props.busyKey} />
          ) : null}
        </View>
      ) : null}

      <View style={styles.sectionHead}>
        <Text style={styles.section}>TASKS / QUESTS</Text>
        <Text style={styles.sectionCount}>
          {done}/{tasks.length} DONE
        </Text>
      </View>
      {tasks.length === 0 ? <Text style={styles.empty}>No quests here yet. Check the hubs nearby.</Text> : null}
      {tasks.map((t) => (
        <TaskCard key={t.id} task={t} locked={!discovered} busy={props.busyKey === `task:${t.id}`} anyBusy={!!props.busyKey} onClaim={props.onClaimTask} onComplete={props.onCompleteTask} />
      ))}
    </ScrollView>
  );
}

function TaskCard({
  task,
  locked,
  busy,
  anyBusy,
  onClaim,
  onComplete,
}: {
  task: FestivalTaskDto;
  locked: boolean;
  busy: boolean;
  anyBusy: boolean;
  onClaim: (id: string) => void;
  onComplete: (id: string) => void;
}) {
  const statusColor = task.status === 'COMPLETED' ? VX.success : task.status === 'CLAIMED' ? VX.amber : VX.cyan;
  return (
    <View style={[styles.task, task.status === 'COMPLETED' && styles.taskDone]}>
      <View style={[styles.taskAccent, { backgroundColor: statusColor }]} />
      <View style={styles.taskBody}>
        <View style={styles.taskTop}>
          <Text style={styles.taskType}>{TASK_LABEL[task.type] ?? task.type}</Text>
          <Text style={[styles.taskStatus, { color: statusColor, borderColor: statusColor }]}>{task.status}</Text>
        </View>
        <Text style={styles.taskTitle}>{task.title}</Text>
        <Text style={styles.taskDesc}>{task.description}</Text>
        <View style={styles.taskBottom}>
          <Text style={styles.taskXp}>+{formatXp(task.xp)} XP</Text>
          {task.status === 'COMPLETED' ? (
            <Text style={styles.taskDoneText}>✓ COMPLETED</Text>
          ) : locked ? (
            <Text style={styles.taskLocked}>🔒 UNLOCK ZONE FIRST</Text>
          ) : task.status === 'AVAILABLE' ? (
            <NeonButton compact variant="secondary" label="CLAIM TASK" onPress={() => onClaim(task.id)} loading={busy} disabled={anyBusy && !busy} />
          ) : (
            <NeonButton compact variant="primary" label="COMPLETE TASK" onPress={() => onComplete(task.id)} loading={busy} disabled={anyBusy && !busy} />
          )}
        </View>
      </View>
    </View>
  );
}

function DropContent(props: VenueBottomSheetProps & { content: Extract<VenueSheetContent, { kind: 'drop' }> }) {
  const { drop } = props.content;
  const busy = props.busyKey === `drop:${drop.id}`;
  const hot = drop.reason !== 'SEED';
  const collected = drop.status === 'COLLECTED';
  const minsLeft = drop.expiresAt ? Math.max(0, Math.round((Date.parse(drop.expiresAt) - Date.now()) / 60000)) : null;
  const noHooks = !props.hasQrHook && !props.hasProximityHook;

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Header glyph="?" color={hot ? VX.amber : VX.magenta} kicker={hot ? 'SECRET DROP · LIVE' : 'HIDDEN PACKAGE'} title={`SOMEWHERE IN ${drop.areaName}`} onClose={props.onClose} />
      <View style={styles.badges}>
        <Badge label={`+${formatXp(drop.rewardXp)} XP`} color={VX.amber} />
        {drop.multiplier > 1 ? <Badge label={`${drop.multiplier}X XP`} color={VX.magenta} /> : null}
        {drop.perk ? <Badge label={drop.perk} color={VX.cyan} /> : null}
        {hot ? <Badge label="CROWD REDISTRIBUTION" color={VX.violet} /> : null}
        {minsLeft !== null && !collected ? <Badge label={`${minsLeft} MIN LEFT`} color={VX.text} /> : null}
      </View>
      <Text style={styles.dropText}>
        {hot
          ? 'The Arena is at capacity. Head here instead: the first squads to find this drop get double XP and a free drink. The building stays hidden until you collect it.'
          : 'A package is hidden in this fogged area. Find it on site to grab the XP and lift the fog around it.'}
      </Text>
      {collected ? (
        <View style={[styles.status, { borderColor: VX.success }]}>
          <View style={[styles.statusDot, { backgroundColor: VX.success }]} />
          <Text style={[styles.statusText, { color: VX.success }]}>COLLECTED</Text>
        </View>
      ) : (
        <View style={styles.actions}>
          {props.hasQrHook || noHooks ? (
            <NeonButton
              label="SCAN QR TO COLLECT"
              onPress={() => props.onCollectDrop(drop.id, props.instantUnlock ? 'DEMO' : 'QR')}
              loading={busy}
              disabled={!!props.busyKey && !busy}
            />
          ) : null}
          {props.hasProximityHook || noHooks ? (
            <NeonButton
              label="PROXIMITY CHECK (GPS)"
              variant="secondary"
              onPress={() => props.onCollectDrop(drop.id, props.instantUnlock ? 'DEMO' : 'GEOFENCE')}
              disabled={!!props.busyKey}
            />
          ) : null}
          {props.instantUnlock || noHooks ? (
            <NeonButton label="INSTANT COLLECT (DEMO)" variant="ghost" onPress={() => props.onCollectDrop(drop.id, 'DEMO')} disabled={!!props.busyKey} />
          ) : null}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5, 3, 12, 0.55)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: VX.glassStrong,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 46, 147, 0.35)',
    overflow: 'hidden',
    shadowColor: VX.magenta,
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -4 },
    elevation: 20,
  },
  topLine: { height: 3, backgroundColor: VX.magenta, opacity: 0.9 },
  handleArea: { alignItems: 'center', paddingVertical: 10 },
  handle: { width: 44, height: 4, borderRadius: 2, backgroundColor: VX.lineStrong },
  content: { paddingHorizontal: 18, paddingBottom: 28, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: {
    width: 56,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    shadowOpacity: 0.9,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  tileText: { fontSize: 26, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display, paddingHorizontal: 4 },
  headerText: { flex: 1 },
  kicker: { fontSize: 10, fontWeight: '900', letterSpacing: 2, fontFamily: FONT.body },
  title: { color: VX.white, fontSize: 21, fontWeight: '900', fontStyle: 'italic', letterSpacing: 0.4, fontFamily: FONT.display, marginTop: 2 },
  close: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: VX.lineStrong, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: VX.textDim, fontSize: 14, fontWeight: '900' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 7, paddingVertical: 3, backgroundColor: 'rgba(255, 255, 255, 0.03)' },
  badgeText: { fontSize: 9.5, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
  status: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 10, padding: 12, backgroundColor: 'rgba(255, 255, 255, 0.03)' },
  statusDot: { width: 10, height: 10, borderRadius: 5, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  statusText: { fontSize: 13, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1.2, fontFamily: FONT.display },
  statusHint: { color: VX.textDim, fontSize: 11.5, marginTop: 2, fontFamily: FONT.body },
  statusXp: { color: VX.amber, fontSize: 13, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display },
  actions: { gap: 8 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 6 },
  section: { color: VX.white, fontSize: 14, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, fontFamily: FONT.display },
  sectionCount: { color: VX.textMute, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, fontFamily: FONT.body },
  empty: { color: VX.textDim, fontSize: 12, fontFamily: FONT.body },
  task: { flexDirection: 'row', borderRadius: 10, borderWidth: 1, borderColor: VX.line, backgroundColor: 'rgba(255, 255, 255, 0.035)', overflow: 'hidden' },
  taskDone: { opacity: 0.7 },
  taskAccent: { width: 4 },
  taskBody: { flex: 1, padding: 12, gap: 4 },
  taskTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  taskType: { color: VX.textMute, fontSize: 9.5, fontWeight: '900', letterSpacing: 1.6, fontFamily: FONT.body },
  taskStatus: { fontSize: 9, fontWeight: '900', letterSpacing: 1.2, borderWidth: 1, borderRadius: 3, paddingHorizontal: 5, paddingVertical: 1, fontFamily: FONT.body },
  taskTitle: { color: VX.white, fontSize: 15, fontWeight: '800', fontFamily: FONT.body },
  taskDesc: { color: VX.textDim, fontSize: 12, fontFamily: FONT.body },
  taskBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 10 },
  taskXp: { color: VX.amber, fontSize: 14, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display },
  taskDoneText: { color: VX.success, fontSize: 11, fontWeight: '900', letterSpacing: 1.2, fontFamily: FONT.body },
  taskLocked: { color: VX.textMute, fontSize: 10, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
  dropText: { color: VX.textDim, fontSize: 13, lineHeight: 19, fontFamily: FONT.body },
});

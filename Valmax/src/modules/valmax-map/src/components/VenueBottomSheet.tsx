import React, { createContext, memo, useContext, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useTick } from '../hooks/useTick';
import { formatXp, pinGlyph } from '../theme';
import type { FestivalTaskDto, LocationSource, MapPin, SecretDropDto, TaskType } from '../types';
import { DEFAULT_SHEET_PALETTE, type SheetPalette } from './sheetPalette';

export type VenueSheetContent =
  | { kind: 'pin'; pin: MapPin; tasks: FestivalTaskDto[]; discovered: boolean; unlocked: boolean }
  | { kind: 'drop'; drop: SecretDropDto };

export interface VenueBottomSheetProps {
  content: VenueSheetContent | null;
  /** System bottom inset (home indicator / Android navigation buttons): the sheet opens in a full-screen modal. */
  bottomInset: number;
  busyKey: string | null;
  /** demo: offer "Walk here"; gps / anchor: show how far away the spot is. */
  locationSource: LocationSource;
  /** Real-world metres from the player to the open pin / package (GPS only), read live by the sheet. */
  getDistanceMeters: () => number | null;
  onClose: () => void;
  /** Demo: walk the player to the open pin / package. */
  onWalkHere: () => void;
  onClaimTask: (taskId: string) => void;
  onCompleteTask: (taskId: string) => void;
  /** Tasks done through the host app's own flow: a task with an `actionLabel` shows that one button, calling this. */
  onOpenTask?: (task: FestivalTaskDto) => void;
  /** Host app's quest list for the pin, replacing the built-in task cards (see `ValmaxFestivalMapProps`). */
  renderPinQuests?: (pin: MapPin, leave: (go: () => void) => void) => React.ReactNode;
  /** Closes the sheet, then runs `go` once it's gone (it's a Modal, which would cover a pushed screen). */
  leaveSheet: (go: () => void) => void;
  /** Colours; defaults to a neutral dark palette (see `SheetPalette`). */
  palette?: SheetPalette;
}

const TASK_LABEL: Record<TaskType, string> = {
  CHECK_IN: 'Check-in',
  PHOTO: 'Squad photo',
  TRY_STAND: 'Try a stand',
  WATCH_SET: 'Watch a set',
  PLAY: 'Play',
  VISIT: 'Visit',
  SOCIAL: 'Social',
};

const SPRING = { damping: 20, stiffness: 190, mass: 0.8 };
/** Extra distance below the screen when closed. */
const OFFSCREEN = 40;

const PaletteContext = createContext<SheetPalette>(DEFAULT_SHEET_PALETTE);
const usePalette = () => useContext(PaletteContext);

/** "NIBIRU ARENA" → "Nibiru Arena": the pin file's names are all caps. */
function titleCase(name: string): string {
  return name.toLowerCase().replace(/(^|[\s/(-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
}

/**
 * Bottom sheet for a venue (zone status + quests) or a Hidden Package, in solid colours from `palette` (the host
 * app's theme). It opens in a transparent <Modal>, so it always sits above a floating tab bar, and pads for the
 * system navigation bar. Closed, it is not rendered at all: it mounts on open and unmounts once its slide-out ends.
 */
export const VenueBottomSheet = memo(function VenueBottomSheet(props: VenueBottomSheetProps) {
  const palette = props.palette ?? DEFAULT_SHEET_PALETTE;
  const { height: winH } = useWindowDimensions();
  const sheetH = Math.min(winH * 0.78, 680);
  const fullH = sheetH + props.bottomInset;
  const hiddenY = fullH + OFFSCREEN;
  const open = props.content !== null;
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  // keep rendering the last content while the sheet animates out
  const last = useRef<VenueSheetContent | null>(null);
  if (props.content) last.current = props.content;
  const content = props.content ?? last.current;

  const y = useSharedValue(hiddenY);
  const dragStart = useSharedValue(0);

  useEffect(() => {
    if (open) {
      y.value = withSpring(0, SPRING);
    } else if (mounted) {
      y.value = withTiming(hiddenY, { duration: 240, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [open, mounted, hiddenY, y]);

  const onClose = props.onClose;
  const drag = Gesture.Pan()
    .onStart(() => {
      'worklet';
      dragStart.value = y.value;
    })
    .onUpdate((e) => {
      'worklet';
      y.value = Math.max(0, dragStart.value + e.translationY);
    })
    .onEnd((e) => {
      'worklet';
      if (y.value > sheetH * 0.28 || e.velocityY > 900) runOnJS(onClose)();
      else y.value = withSpring(0, SPRING);
    });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, fullH], [1, 0]) }));

  if (!mounted || !content) return null;

  return (
    <PaletteContext.Provider value={palette}>
      <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
        {/* a modal is its own native root: gestures inside it need their own GestureHandlerRootView */}
        <GestureHandlerRootView style={styles.flex}>
          <View style={styles.flex} pointerEvents={open ? 'auto' : 'none'}>
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }, backdropStyle]}>
              <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
            </Animated.View>
            <Animated.View
              style={[
                styles.sheet,
                { height: fullH, paddingBottom: props.bottomInset, backgroundColor: palette.background, borderColor: palette.border },
                sheetStyle,
              ]}>
              <GestureDetector gesture={drag}>
                <View style={styles.handleArea}>
                  <View style={[styles.handle, { backgroundColor: palette.border }]} />
                </View>
              </GestureDetector>
              {content.kind === 'pin' ? <PinContent {...props} content={content} /> : <DropContent {...props} content={content} />}
            </Animated.View>
          </View>
        </GestureHandlerRootView>
      </Modal>
    </PaletteContext.Provider>
  );
});

/** Glyph tile, eyebrow, title, one quiet meta line, and the close button aligned with the title. */
function Header({ glyph, eyebrow, title, meta, onClose }: { glyph: string; eyebrow: string; title: string; meta?: string; onClose: () => void }) {
  const p = usePalette();
  return (
    <View style={styles.header}>
      <View style={[styles.tile, { backgroundColor: p.accentSoft }]}>
        <Text style={[styles.tileText, { color: p.accent }]} numberOfLines={1} adjustsFontSizeToFit>
          {glyph}
        </Text>
      </View>
      <View style={styles.headerText}>
        <Text style={[styles.eyebrow, { color: p.textMuted }]}>{eyebrow}</Text>
        <Text style={[styles.title, { color: p.text }]} numberOfLines={2}>
          {title}
        </Text>
        {meta ? (
          <Text style={[styles.meta, { color: p.textFaint }]} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      <Pressable
        onPress={onClose}
        hitSlop={10}
        style={({ pressed }) => [styles.close, { backgroundColor: p.surface, borderColor: p.border }, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Close">
        <Text style={[styles.closeText, { color: p.textMuted }]}>✕</Text>
      </Pressable>
    </View>
  );
}

/** A soft tinted row: dot + status label + explanation, with an optional reward on the right. */
function InfoPanel({ tone, label, hint, reward }: { tone: 'info' | 'success'; label: string; hint?: string; reward?: string }) {
  const p = usePalette();
  const color = tone === 'success' ? p.success : p.info;
  const soft = tone === 'success' ? p.successSoft : p.infoSoft;
  return (
    <View style={[styles.info, { backgroundColor: soft }]}>
      <View style={[styles.infoDot, { backgroundColor: color }]} />
      <View style={styles.flex}>
        <Text style={[styles.infoLabel, { color: p.text }]}>{label}</Text>
        {hint ? <Text style={[styles.infoHint, { color: p.textMuted }]}>{hint}</Text> : null}
      </View>
      {reward ? <Text style={[styles.reward, { color: p.accent }]}>{reward}</Text> : null}
    </View>
  );
}

/** Solid button: accent fill (primary) or a quiet surface with a hairline (secondary). */
function SheetButton({
  label,
  onPress,
  variant = 'primary',
  compact = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  compact?: boolean;
  disabled?: boolean;
}) {
  const p = usePalette();
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.button,
        compact ? styles.buttonCompact : styles.buttonFull,
        isPrimary ? { backgroundColor: p.accent } : { backgroundColor: p.surface, borderColor: p.border, borderWidth: StyleSheet.hairlineWidth },
        (pressed || hovered) && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Text style={[styles.buttonText, compact && styles.buttonTextCompact, { color: isPrimary ? p.onAccent : p.text }]}>{label}</Text>
    </Pressable>
  );
}

function PinContent(props: VenueBottomSheetProps & { content: Extract<VenueSheetContent, { kind: 'pin' }> }) {
  const p = usePalette();
  const { pin, tasks, discovered, unlocked } = props.content;
  const done = tasks.filter((t) => t.status === 'COMPLETED').length;
  const status = unlocked
    ? { tone: 'success' as const, label: 'Zone unlocked', hint: props.renderPinQuests ? 'Its quests are below.' : 'Claim a quest, do it, then complete it for XP.' }
    : {
        tone: 'info' as const,
        label: discovered ? 'Not visited yet' : 'Still in the fog',
        hint: 'Walk up to this spot and it unlocks by itself. No QR needed.',
      };
  const meta = [titleCase(pin.category), pin.zone ? `Zone ${pin.zone}` : null, pin.radiusType === 'DISTRICT' ? 'Large area' : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Header
        glyph={pinGlyph(pin)}
        eyebrow={pin.tier === 'primary' ? 'Quest hub' : 'Festival spot'}
        title={titleCase(pin.officialName)}
        meta={meta}
        onClose={props.onClose}
      />

      <InfoPanel
        tone={status.tone}
        label={status.label}
        hint={status.hint}
        reward={!unlocked && pin.unlockXp > 0 ? `+${formatXp(pin.unlockXp)} XP` : undefined}
      />

      {!unlocked ? <GetThere {...props} /> : null}

      <View style={styles.sectionHead}>
        <View style={styles.sectionRow}>
          <Text style={[styles.section, { color: p.text }]}>Quests here</Text>
          {tasks.length > 0 ? (
            <Text style={[styles.sectionCount, { color: p.textMuted }]}>
              {done} of {tasks.length} done
            </Text>
          ) : null}
        </View>
        {tasks.length > 0 ? (
          <View style={[styles.track, { backgroundColor: p.border }]}>
            <View style={[styles.trackFill, { backgroundColor: p.accent, width: `${(done / tasks.length) * 100}%` }]} />
          </View>
        ) : null}
      </View>

      {props.renderPinQuests ? (
        props.renderPinQuests(pin, props.leaveSheet)
      ) : (
        <View style={styles.list}>
          {tasks.length === 0 ? <Text style={[styles.empty, { color: p.textMuted }]}>No quests here yet. Check the hubs nearby.</Text> : null}
          {tasks.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              locked={!unlocked}
              busy={props.busyKey === `task:${t.id}`}
              anyBusy={!!props.busyKey}
              onClaim={props.onClaimTask}
              onComplete={props.onCompleteTask}
              onOpen={props.onOpenTask}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

/** How to reach a spot: simulated walking offers a button, real GPS shows the distance. */
function GetThere({ locationSource, getDistanceMeters, busyKey, onWalkHere }: VenueBottomSheetProps) {
  if (locationSource === 'demo') {
    return <SheetButton label="Walk here (demo)" onPress={onWalkHere} disabled={!!busyKey} />;
  }
  return <DistanceInfo getDistanceMeters={getDistanceMeters} />;
}

/** Live distance, refreshed every second by this row only (GPS fixes never re-render the map for it). */
function DistanceInfo({ getDistanceMeters }: { getDistanceMeters: () => number | null }) {
  useTick(1000);
  const meters = getDistanceMeters();
  return (
    <InfoPanel
      tone="info"
      label={meters === null ? 'Locating you…' : `${Math.round(meters)} m away`}
      hint="Keep walking: it unlocks when you arrive."
    />
  );
}

/** The map's own quest card (used when the host app doesn't render its quests): compact, white, one status chip. */
function TaskCard({
  task,
  locked,
  busy,
  anyBusy,
  onClaim,
  onComplete,
  onOpen,
}: {
  task: FestivalTaskDto;
  locked: boolean;
  busy: boolean;
  anyBusy: boolean;
  onClaim: (id: string) => void;
  onComplete: (id: string) => void;
  onOpen?: (task: FestivalTaskDto) => void;
}) {
  const p = usePalette();
  const isDone = task.status === 'COMPLETED';
  const chip = isDone
    ? { label: 'Completed', fg: p.success, bg: p.successSoft }
    : task.status === 'CLAIMED'
      ? { label: 'In progress', fg: p.accent, bg: p.accentSoft }
      : locked
        ? { label: 'Locked', fg: p.textMuted, bg: p.border }
        : { label: 'Available', fg: p.info, bg: p.infoSoft };

  const action = isDone || locked ? null : onOpen && task.actionLabel ? (
    <SheetButton compact label={titleCase(task.actionLabel)} onPress={() => onOpen(task)} />
  ) : task.status === 'AVAILABLE' ? (
    <SheetButton compact variant="secondary" label={busy ? 'Claiming…' : 'Claim'} onPress={() => onClaim(task.id)} disabled={anyBusy} />
  ) : (
    <SheetButton compact label={busy ? 'Completing…' : 'Complete'} onPress={() => onComplete(task.id)} disabled={anyBusy} />
  );

  return (
    <View style={[styles.task, { backgroundColor: p.surface, borderColor: p.border }, locked && !isDone && styles.dimmed]}>
      <View style={styles.taskTop}>
        <View style={[styles.taskIcon, { backgroundColor: p.infoSoft }]}>
          <Text style={[styles.taskIconText, { color: p.info }]}>{TASK_LABEL[task.type]?.charAt(0) ?? '•'}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={[styles.taskType, { color: p.info }]}>{TASK_LABEL[task.type] ?? task.type}</Text>
          <Text style={[styles.taskTitle, { color: p.text }]} numberOfLines={2}>
            {task.title}
          </Text>
        </View>
        <Text style={[styles.taskXp, { color: isDone ? p.success : p.accent }]}>+{formatXp(task.xp)} XP</Text>
      </View>
      {task.description ? (
        <Text style={[styles.taskDesc, { color: p.textMuted }]} numberOfLines={2}>
          {task.description}
        </Text>
      ) : null}
      <View style={styles.taskBottom}>
        <View style={[styles.chip, { backgroundColor: chip.bg }]}>
          <Text style={[styles.chipText, { color: chip.fg }]}>{chip.label}</Text>
        </View>
        {locked && !isDone ? <Text style={[styles.lockHint, { color: p.textFaint }]}>Walk here to unlock</Text> : action}
      </View>
    </View>
  );
}

function DropContent(props: VenueBottomSheetProps & { content: Extract<VenueSheetContent, { kind: 'drop' }> }) {
  const p = usePalette();
  const { drop } = props.content;
  const hot = drop.reason !== 'SEED';
  const collected = drop.status === 'COLLECTED';
  const minsLeft = drop.expiresAt ? Math.max(0, Math.round((Date.parse(drop.expiresAt) - Date.now()) / 60000)) : null;
  const meta = [
    drop.multiplier > 1 ? `${drop.multiplier}× XP` : null,
    drop.perk,
    minsLeft !== null && !collected ? `${minsLeft} min left` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Header
        glyph="?"
        eyebrow={hot ? 'Secret drop · live' : 'Hidden package'}
        title={`Somewhere in ${titleCase(drop.areaName)}`}
        meta={meta || undefined}
        onClose={props.onClose}
      />
      <Text style={[styles.dropText, { color: p.textMuted }]}>
        {hot
          ? 'The Arena is at capacity. Head here instead: the first squads to find this drop get double XP and a free drink. The building stays hidden until you collect it.'
          : 'A package is hidden in this fogged area. Walk up to it to grab the XP and lift the fog around it.'}
      </Text>
      {collected ? (
        <InfoPanel tone="success" label="Collected" reward={`+${formatXp(drop.rewardXp)} XP`} />
      ) : (
        <>
          <InfoPanel tone="info" label="Not found yet" hint="Walk up to it to collect it." reward={`+${formatXp(drop.rewardXp)} XP`} />
          <GetThere {...props} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  handleArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  handle: { width: 40, height: 5, borderRadius: 3 },
  content: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40, gap: 16 },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.5 },
  dimmed: { opacity: 0.6 },

  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  tile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontSize: 20, fontWeight: '800', paddingHorizontal: 4 },
  headerText: { flex: 1, gap: 2 },
  eyebrow: { fontSize: 12, fontWeight: '600' },
  title: { fontSize: 22, lineHeight: 27, fontWeight: '700', letterSpacing: -0.4 },
  meta: { fontSize: 13, marginTop: 2 },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 13, fontWeight: '700' },

  info: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16 },
  infoDot: { width: 8, height: 8, borderRadius: 4 },
  infoLabel: { fontSize: 15, fontWeight: '700' },
  infoHint: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  reward: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },

  button: { alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  buttonFull: { height: 50, alignSelf: 'stretch' },
  buttonCompact: { height: 36, paddingHorizontal: 16, borderRadius: 12 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  buttonTextCompact: { fontSize: 14 },

  sectionHead: { gap: 10, marginTop: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  section: { fontSize: 18, fontWeight: '700', letterSpacing: -0.2 },
  sectionCount: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: 2 },
  list: { gap: 10 },
  empty: { fontSize: 14 },

  task: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 10 },
  taskTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  taskIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  taskIconText: { fontSize: 15, fontWeight: '800' },
  taskType: { fontSize: 12, fontWeight: '600' },
  taskTitle: { fontSize: 16, lineHeight: 21, fontWeight: '700', marginTop: 1 },
  taskXp: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  taskDesc: { fontSize: 13, lineHeight: 18 },
  taskBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  chip: { height: 26, paddingHorizontal: 10, borderRadius: 13, justifyContent: 'center' },
  chipText: { fontSize: 12, fontWeight: '700' },
  lockHint: { fontSize: 12, fontWeight: '600' },

  dropText: { fontSize: 14, lineHeight: 20 },
});

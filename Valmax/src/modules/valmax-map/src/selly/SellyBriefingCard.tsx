import { Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react-native';
import React, { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOutDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { FONT, VX } from '../theme';
import { SellyCaptions } from './SellyCaptions';
import { SellyPortrait } from './SellyPortrait';
import { SELLY_COPY } from './sellyScript';
import { SellyTaskPills } from './SellyTaskPills';
import { SellyWaveform } from './SellyWaveform';
import type { SellyTask } from './useSellyStage';
import type { SellyVoice } from './useSellyVoice';

export interface SellyBriefingCardProps {
  voice: SellyVoice;
  tasks: SellyTask[];
  bottom: number;
  right: number;
  onReplay: () => void;
  onClose: () => void;
  onTaskPress: (task: SellyTask) => void;
}

const PORTRAIT = 58;
const PAD = 12;
const ICON = 14;

export function SellyBriefingCard({ voice, tasks, bottom, right, onReplay, onClose, onTaskPress }: SellyBriefingCardProps) {
  const status = voice.isBlocked ? SELLY_COPY.blocked : voice.isMuted ? SELLY_COPY.muted : SELLY_COPY.playing;

  return (
    <Animated.View entering={FadeInDown.duration(320)} exiting={FadeOutDown.duration(220)} style={[styles.card, { bottom, right }]}>
      <View style={styles.portrait} pointerEvents="none">
        <SellyPortrait size={PORTRAIT} speaking={voice.isAudible} />
      </View>

      <View style={styles.header}>
        <View style={styles.row}>
          <View style={[styles.liveDot, voice.isAudible && styles.liveDotOn]} />
          <Text style={styles.badge} numberOfLines={1}>
            {SELLY_COPY.badge}
          </Text>
          <CardButton onPress={onClose} label={SELLY_COPY.close}>
            <X size={ICON} color={VX.textDim} strokeWidth={3} />
          </CardButton>
        </View>
        <View style={styles.row}>
          <SellyWaveform active={voice.isAudible} />
          <Text style={[styles.status, voice.isBlocked && styles.statusBlocked]} numberOfLines={1}>
            {status}
          </Text>
          <CardButton onPress={voice.toggleMute} label={voice.isMuted ? SELLY_COPY.unmute : SELLY_COPY.mute} active={voice.isMuted}>
            {voice.isMuted ? <VolumeX size={ICON} color={VX.amber} strokeWidth={2.5} /> : <Volume2 size={ICON} color={VX.cyan} strokeWidth={2.5} />}
          </CardButton>
          <CardButton onPress={onReplay} label={voice.isBlocked ? SELLY_COPY.listen : SELLY_COPY.replay} active={voice.isBlocked}>
            {voice.isBlocked ? <Play size={ICON} color={VX.magenta} strokeWidth={2.5} /> : <RotateCcw size={ICON} color={VX.cyan} strokeWidth={2.5} />}
          </CardButton>
        </View>
      </View>

      <Pressable onPress={onReplay} disabled={!voice.isBlocked} accessibilityLabel={voice.isBlocked ? SELLY_COPY.listen : undefined} style={styles.captions}>
        <SellyCaptions position={voice.position} dim={voice.isBlocked} />
      </Pressable>

      <SellyTaskPills tasks={tasks} onPress={onTaskPress} />
      <ProgressLine progress={voice.progress} />
    </Animated.View>
  );
}

function CardButton({ onPress, label, active = false, children }: { onPress: () => void; label: string; active?: boolean; children: ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, active && styles.buttonActive, pressed && styles.buttonPressed]}
    >
      {children}
    </Pressable>
  );
}

function ProgressLine({ progress }: { progress: number }) {
  const p = useSharedValue(progress);
  useEffect(() => {
    p.value = withTiming(progress, { duration: 120, easing: Easing.linear });
  }, [p, progress]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.min(100, p.value * 100)}%` }));

  return (
    <View style={styles.track} pointerEvents="none">
      <Animated.View style={[styles.fill, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 10,
    maxWidth: 420,
    paddingHorizontal: PAD,
    paddingTop: PAD,
    paddingBottom: PAD + 4,
    gap: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(0, 240, 255, 0.45)',
    backgroundColor: 'rgba(13, 10, 26, 0.92)',
    shadowColor: VX.magenta,
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 14,
  },
  portrait: { position: 'absolute', left: PAD, top: -PORTRAIT * 0.4 },
  header: { marginLeft: PORTRAIT + 8, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: VX.cyan, opacity: 0.55 },
  liveDotOn: { opacity: 1, shadowColor: VX.cyan, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  badge: { flex: 1, color: VX.cyan, fontSize: 10.5, fontWeight: '900', letterSpacing: 1.3, fontFamily: FONT.body },
  status: { flex: 1, color: VX.textMute, fontSize: 9, fontWeight: '900', letterSpacing: 1.1, fontFamily: FONT.body },
  statusBlocked: { color: VX.magenta },
  button: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: VX.lineStrong,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: { borderColor: VX.magenta, backgroundColor: 'rgba(255, 46, 147, 0.14)' },
  buttonPressed: { transform: [{ scale: 0.92 }] },
  captions: { paddingTop: 2 },
  track: { position: 'absolute', left: 16, right: 16, bottom: 6, height: 2, borderRadius: 1, backgroundColor: 'rgba(255, 255, 255, 0.08)', overflow: 'hidden' },
  fill: { height: 2, backgroundColor: VX.cyan, shadowColor: VX.cyan, shadowOpacity: 1, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
});

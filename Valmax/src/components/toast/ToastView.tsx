import { CircleCheck, Info, Sparkles } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export type ToastTone = 'info' | 'success' | 'reward';

export interface Toast {
  id: number;
  title: string;
  message?: string;
  tone?: ToastTone;
}

const VISIBLE_MS = 2_800;
const FADE_MS = 220;
const ICONS = { info: Info, success: CircleCheck, reward: Sparkles } as const;

export function ToastView({ toast, onDone }: { toast: Toast; onDone: (id: number) => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(0);
  const tone = toast.tone ?? 'info';
  const Icon = ICONS[tone];
  const accent = tone === 'reward' ? colors.festival.neon : tone === 'success' ? colors.positive.solid : colors.festival.cyan;

  useEffect(() => {
    shown.set(withTiming(1, { duration: reduceMotion ? 0 : FADE_MS }));
    const hide = setTimeout(() => shown.set(withTiming(0, { duration: reduceMotion ? 0 : FADE_MS })), VISIBLE_MS);
    const done = setTimeout(() => onDone(toast.id), VISIBLE_MS + FADE_MS);
    return () => {
      clearTimeout(hide);
      clearTimeout(done);
    };
  }, [onDone, reduceMotion, shown, toast.id]);

  const animated = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * -12 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.toast, { top: insets.top + Spacing.two, backgroundColor: colors.festival.night, borderColor: accent, shadowColor: colors.shadow.dark }, animated]}>
      <View style={[styles.icon, { backgroundColor: colors.festival.glass }]}>
        <Icon color={accent} size={18} strokeWidth={2.4} />
      </View>
      <View style={styles.text}>
        <Text style={[Type.subheading, { color: colors.festival.onArt }]}>{toast.title}</Text>
        {toast.message ? <Text style={[Type.caption, { color: colors.festival.onArtMuted }]}>{toast.message}</Text> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    padding: Spacing.three - 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
});

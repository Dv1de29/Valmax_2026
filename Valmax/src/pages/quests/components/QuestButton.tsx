import * as Haptics from 'expo-haptics';
import { ArrowRight } from 'lucide-react-native';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

import { useHover } from '../use-hover';

interface QuestButtonProps {
  label: string;
  onPress: () => void;
  /** `solid` pink for the main action, `outline` for a secondary one. */
  variant?: 'solid' | 'outline';
  size?: 'md' | 'lg';
  isFullWidth?: boolean;
}

/** The quest board's button: solid pink (no gradient), a springy press, a light haptic, a hover lift on web. */
export function QuestButton({ label, onPress, variant = 'solid', size = 'md', isFullWidth = false }: QuestButtonProps) {
  const colors = useColors();
  const q = colors.quest;
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const { isHovered, hoverProps } = useHover();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const isSolid = variant === 'solid';
  const foreground = isSolid ? q.onPink : q.pink;

  const pressTo = (to: number) => {
    if (!reduceMotion) scale.set(withSpring(to, { damping: 18, stiffness: 320 }));
  };

  return (
    <Animated.View style={[animated, isFullWidth && styles.full]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        onPressIn={() => {
          pressTo(0.96);
          if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }}
        onPressOut={() => pressTo(1)}
        {...hoverProps}
        style={[
          styles.button,
          size === 'lg' ? styles.lg : styles.md,
          isSolid ? { backgroundColor: q.pink } : { borderColor: q.pink, borderWidth: 1.5 },
          isHovered && (isSolid ? styles.hoverSolid : { backgroundColor: q.pinkSoft }),
        ]}>
        <Text style={[styles.label, size === 'lg' && styles.labelLg, { color: foreground }]}>{label}</Text>
        <ArrowRight color={foreground} size={size === 'lg' ? 20 : 17} strokeWidth={2.4} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  full: {
    alignSelf: 'stretch',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Radius.pill,
  },
  md: {
    height: 40,
    paddingHorizontal: Spacing.three + 2,
  },
  lg: {
    height: 54,
    paddingHorizontal: Spacing.four,
  },
  hoverSolid: {
    opacity: 0.9,
  },
  label: {
    fontSize: 14,
    fontWeight: '800',
  },
  labelLg: {
    fontSize: 16,
  },
});

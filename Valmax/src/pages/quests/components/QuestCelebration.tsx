import * as Haptics from 'expo-haptics';
import { Check } from 'lucide-react-native';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { Radius, ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

import type { CompletedQuest } from '../use-quest-board';
import { XpReward } from './XpReward';

/** How long the banner stays before it slides away on its own. */
const SHOW_MS = 3400;

interface QuestCelebrationProps {
  quest: CompletedQuest;
  topInset: number;
  onDone: () => void;
}

/** "Quest complete" sliding in from the top with the XP earned and a success haptic; tap to dismiss. */
export function QuestCelebration({ quest, topInset, onDone }: QuestCelebrationProps) {
  const colors = useColors();
  const q = colors.quest;
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(reduceMotion ? 0 : -160);
  const ring = useSharedValue(reduceMotion ? 1 : 0.4);

  useEffect(() => {
    if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (!reduceMotion) {
      offset.set(withSpring(0, { damping: 16, stiffness: 180 }));
      ring.set(withSpring(1, { damping: 8, stiffness: 160 }));
    }
    const timer = setTimeout(onDone, SHOW_MS);
    return () => clearTimeout(timer);
  }, [offset, onDone, reduceMotion, ring]);

  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: ring.get() }] }));

  return (
    <Animated.View style={[styles.wrap, { top: topInset + Spacing.two }, slide]} accessibilityLiveRegion="polite">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Quest complete: ${quest.title}, ${quest.xp} XP`}
        onPress={() => {
          if (!reduceMotion) offset.set(withTiming(-160, { duration: 200 }));
          setTimeout(onDone, reduceMotion ? 0 : 200);
        }}
        style={[styles.banner, { backgroundColor: q.panelRaised, borderColor: q.success }]}>
        <Animated.View style={[styles.check, { backgroundColor: q.success }, pop]}>
          <Check color={q.night} size={22} strokeWidth={3.2} />
        </Animated.View>
        <View style={styles.text}>
          <Text style={[styles.label, { color: q.success }]}>Quest complete</Text>
          <Text style={[styles.title, { color: q.text }]} numberOfLines={1}>
            {quest.title}
          </Text>
        </View>
        <XpReward points={quest.xp} color={q.success} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: ScreenPadding,
    right: ScreenPadding,
    zIndex: 10,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  check: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
});

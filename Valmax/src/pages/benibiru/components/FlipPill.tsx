import { RefreshCcw } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export function FlipPill() {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    pulse.set(withRepeat(withTiming(0.55, { duration: 420 }), -1, true));
    return () => cancelAnimation(pulse);
  }, [pulse, reduceMotion]);

  const animated = useAnimatedStyle(() => ({ opacity: pulse.get() }));

  return (
    <Animated.View style={[styles.pill, { backgroundColor: colors.festival.glass, borderColor: colors.festival.cyan }, animated]}>
      <RefreshCcw color={colors.festival.cyan} size={16} strokeWidth={2.4} />
      <Text style={[Type.button, { color: colors.festival.onArt }]}>Stai pe loc · Camera față...</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    height: 44,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
});

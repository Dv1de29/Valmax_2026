import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { useColors } from '@/hooks/use-colors';

export const SHUTTER_SIZE = 76;
const CORE_SIZE = 58;
const SPRING = { damping: 16, stiffness: 320, mass: 0.6 };

type ShutterButtonProps = {
  busy: boolean;
  onPress: () => void;
};

export function ShutterButton({ busy, onPress }: ShutterButtonProps) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      hitSlop={8}
      onPressIn={() => {
        if (!reduceMotion) scale.set(withSpring(0.9, SPRING));
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }}
      onPressOut={() => scale.set(withSpring(1, SPRING))}
      style={styles.hit}
      accessibilityRole="button"
      accessibilityLabel="Fă poza"
      accessibilityState={{ disabled: busy, busy }}>
      <Animated.View style={[styles.ring, { borderColor: colors.festival.onArt, shadowColor: colors.festival.cyan }, animated]}>
        <View style={[styles.core, { backgroundColor: busy ? colors.festival.veil : colors.festival.onArt }]}>
          {busy ? <ActivityIndicator color={colors.festival.night} /> : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: {
    width: SHUTTER_SIZE,
    height: SHUTTER_SIZE,
    alignSelf: 'center',
  },
  ring: {
    width: SHUTTER_SIZE,
    height: SHUTTER_SIZE,
    borderRadius: 999,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.7,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
  },
  core: {
    width: CORE_SIZE,
    height: CORE_SIZE,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

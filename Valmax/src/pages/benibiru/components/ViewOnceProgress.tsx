import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { useColors } from '@/hooks/use-colors';

export function ViewOnceProgress({ progress }: { progress: SharedValue<number> }) {
  const colors = useColors();
  const fill = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));
  return (
    <View style={[styles.track, { backgroundColor: colors.festival.veil }]}>
      <Animated.View style={[styles.fill, { backgroundColor: colors.festival.cyan }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: 3,
  },
});

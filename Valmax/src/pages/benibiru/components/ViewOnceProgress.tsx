import { StyleSheet, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { useColors } from '@/hooks/use-colors';

type SegmentState = 'done' | 'active' | 'todo';

type ViewOnceProgressProps = {
  count: number;
  index: number;
  progress: SharedValue<number>;
};

export function ViewOnceProgress({ count, index, progress }: ViewOnceProgressProps) {
  return (
    <View style={styles.row}>
      {Array.from({ length: count }, (_, position) => (
        <Segment key={position} state={position < index ? 'done' : position === index ? 'active' : 'todo'} progress={progress} />
      ))}
    </View>
  );
}

function Segment({ state, progress }: { state: SegmentState; progress: SharedValue<number> }) {
  const colors = useColors();
  const fill = useAnimatedStyle(() => {
    const amount = state === 'done' ? 1 : state === 'active' ? progress.get() : 0;
    return { width: `${amount * 100}%` };
  });
  return (
    <View style={[styles.track, { backgroundColor: colors.festival.veil }]}>
      <Animated.View style={[styles.fill, { backgroundColor: colors.festival.cyan }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 4,
  },
  track: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: 3,
  },
});

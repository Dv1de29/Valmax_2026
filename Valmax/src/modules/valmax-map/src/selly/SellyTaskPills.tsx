import { Check } from 'lucide-react-native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONT, VX } from '../theme';
import type { SellyTask } from './useSellyStage';

export interface SellyTaskPillsProps {
  tasks: SellyTask[];
  onPress: (task: SellyTask) => void;
}

export const SellyTaskPills = memo(function SellyTaskPills({ tasks, onPress }: SellyTaskPillsProps) {
  return (
    <View style={styles.row}>
      {tasks.map((task) => (
        <Pressable
          key={task.id}
          onPress={() => onPress(task)}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={task.label}
          accessibilityState={{ checked: task.done }}
          style={({ pressed }) => [styles.pill, { borderColor: task.done ? VX.success : task.color }, task.done && styles.pillDone, pressed && styles.pressed]}
        >
          {task.done ? <Check size={12} color={VX.success} strokeWidth={3.5} /> : <View style={[styles.dot, { backgroundColor: task.color, shadowColor: task.color }]} />}
          <Text style={[styles.label, task.done && styles.labelDone]} numberOfLines={1}>
            {task.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  pillDone: { backgroundColor: 'rgba(61, 255, 180, 0.10)' },
  pressed: { transform: [{ scale: 0.95 }], backgroundColor: 'rgba(0, 240, 255, 0.16)' },
  dot: { width: 6, height: 6, borderRadius: 3, shadowOpacity: 1, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
  label: { color: VX.text, fontSize: 10.5, fontWeight: '900', letterSpacing: 0.4, fontFamily: FONT.body },
  labelDone: { color: VX.success },
});

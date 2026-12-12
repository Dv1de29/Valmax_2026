import { StyleSheet, Text, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';


export interface LevelBadgeProps {
  level: number;
  size?: 'sm' | 'md';
}

/** "LVL 5" in a purple → magenta capsule. */
export function LevelBadge({ level, size = 'md' }: LevelBadgeProps) {
  const colors = useColors();
  const small = size === 'sm';
  return (
    <View
      style={[styles.badge, small ? styles.small : styles.medium, { backgroundColor: colors.accent.surface }]}
      accessibilityLabel={`Level ${level}`}>
      <Text style={[styles.label, { color: colors.accent.text, fontSize: small ? 10 : 11 }]}>LVL</Text>
      <Text style={[styles.value, { color: colors.accent.text, fontSize: small ? 12 : 14 }]}>{level}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  small: {
    paddingHorizontal: 8,
    height: 22,
  },
  medium: {
    paddingHorizontal: 10,
    height: 26,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 1,
    opacity: 0.85,
  },
  value: {
    fontWeight: '800',
  },
});

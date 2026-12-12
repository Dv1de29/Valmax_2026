import { LogOut, Trash2 } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface SquadExitButtonsProps {
  /** Opens the "leave squad?" confirmation. */
  onLeave: () => void;
  /** Leader only: opens the "delete squad?" confirmation. Omit to hide Delete squad. */
  onDelete?: () => void;
}

/** Low-key red "Leave squad" (and, for the leader, "Delete squad") text buttons at the bottom of the squad card. */
export function SquadExitButtons({ onLeave, onDelete }: SquadExitButtonsProps) {
  const colors = useColors();
  const color = colors.negative.solid;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        onPress={onLeave}
        hitSlop={8}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <LogOut color={color} size={18} />
        <ThemedText type="smallBold" style={{ color }}>
          Leave squad
        </ThemedText>
      </Pressable>
      {onDelete ? (
        <Pressable
          accessibilityRole="button"
          onPress={onDelete}
          hitSlop={8}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Trash2 color={color} size={18} />
          <ThemedText type="smallBold" style={{ color }}>
            Delete squad
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.five,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  pressed: {
    opacity: 0.6,
  },
});

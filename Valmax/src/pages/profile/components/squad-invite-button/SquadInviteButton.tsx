import { Plus } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface SquadInviteButtonProps {
  /** Opens the invite screen. */
  onPress: () => void;
  /** The squad has reached its member limit: the button is disabled and says so. */
  isSquadFull: boolean;
}

/** Dashed "+ Invite from friends" button under the member list ("Squad is full" at the limit). */
export function SquadInviteButton({ onPress, isSquadFull }: SquadInviteButtonProps) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isSquadFull }}
      disabled={isSquadFull}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { borderColor: colors.border.strong },
        (pressed || isSquadFull) && styles.dimmed,
      ]}>
      {isSquadFull ? null : <Plus color={colors.text.primary} size={18} />}
      <ThemedText type="smallBold" themeColor={isSquadFull ? 'secondary' : 'primary'}>
        {isSquadFull ? 'Squad is full' : 'Invite from friends'}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  dimmed: {
    opacity: 0.6,
  },
});

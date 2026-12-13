import { Crown } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { SquadMemberApiResponse } from '@/services/api/api.types';
import { Avatar } from '@/ui-components';

export interface SquadMemberRowProps {
  member: SquadMemberApiResponse;
  /** Adds "(you)" after the name. */
  isMe: boolean;
  /** Shows "Kick" (when I'm the leader and this isn't me). */
  onKick?: () => void;
  /** Tapping the person (photo and names), e.g. to open their profile. */
  onPress?: () => void;
}

/** A squad member: avatar, name, @username, and a Leader badge or a Kick button. */
export function SquadMemberRow({ member, isMe, onKick, onPress }: SquadMemberRowProps) {
  const colors = useColors();
  const { user } = member;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={onPress ? `Open ${user.displayName}'s profile` : undefined}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [styles.person, pressed && styles.pressed]}>
        <Avatar name={user.displayName} imageUrl={user.avatarUrl} size={44} />
        <View style={styles.text}>
          <ThemedText type="smallBold" style={styles.name} numberOfLines={1}>
            {user.displayName}
            {isMe ? ' (you)' : ''}
          </ThemedText>
          <ThemedText type="small" themeColor="secondary" numberOfLines={1}>
            @{user.username}
          </ThemedText>
        </View>
      </Pressable>

      {member.leader ? (
        <View style={[styles.badge, { backgroundColor: colors.surface.top }]}>
          <Crown color={colors.caution.solid} size={14} />
          <ThemedText type="smallBold" style={{ color: colors.caution.solid }}>
            Leader
          </ThemedText>
        </View>
      ) : onKick ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${user.displayName} from the squad`}
          onPress={onKick}
          style={({ pressed }) => [
            styles.kick,
            { borderColor: colors.border.strong },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold" style={{ color: colors.negative.solid }}>
            Kick
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  person: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  text: {
    flex: 1,
    gap: Spacing.half,
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two + Spacing.one,
    paddingVertical: Spacing.one + Spacing.half,
    borderRadius: 999,
  },
  kick: {
    minWidth: 64,
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.5,
  },
});

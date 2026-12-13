import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { LeaderboardEntryApiResponse } from '@/services/api/api.types';
import { Avatar } from '@/ui-components';

/** Ranks drawn as a filled badge instead of a plain number. */
const PODIUM_RANKS = 3;

type LeaderboardRowProps = {
  entry: LeaderboardEntryApiResponse;
  /** Tapping the row, e.g. to open the player's profile. */
  onPress?: () => void;
};

/** One player on the board: rank, photo, name, XP. My own row is highlighted. */
export function LeaderboardRow({ entry, onPress }: LeaderboardRowProps) {
  const colors = useColors();
  const isPodium = entry.rank <= PODIUM_RANKS;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`Rank ${entry.rank}, ${entry.user.displayName}${entry.isMe ? ' (you)' : ''}, ${entry.xp} XP`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, entry.isMe && { backgroundColor: colors.accent.surface }, pressed && styles.pressed]}>
      <View style={[styles.rank, isPodium && { backgroundColor: colors.accent.solid }]}>
        <ThemedText type="smallBold" style={{ color: isPodium ? colors.accent.onSolid : colors.text.secondary }}>
          {entry.rank}
        </ThemedText>
      </View>
      <Avatar name={entry.user.displayName} imageUrl={entry.user.avatarUrl} size={40} />
      <View style={styles.names}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {entry.isMe ? `${entry.user.displayName} (you)` : entry.user.displayName}
        </ThemedText>
        <ThemedText type="small" themeColor="tertiary" numberOfLines={1}>
          @{entry.user.username}
        </ThemedText>
      </View>
      <ThemedText type="smallBold" style={{ color: colors.accent.text }}>
        {entry.xp.toLocaleString()} XP
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
  },
  rank: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  names: {
    flex: 1,
    gap: 2,
  },
});

import { useRouter } from 'expo-router';
import { ChevronRight, Users } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import type { SquadApiResponse } from '@/services/api/api.types';
import { Avatar } from '@/ui-components';
import { activeTier, formatMultiplier } from '@/utils/squad-multiplier';

import { useHomeShadow } from './home-shadow';

const AVATAR_SIZE = 36;
const MAX_AVATARS = 4;

interface SquadTodayCardProps {
  /** `null` when I'm not in a squad. */
  squad: SquadApiResponse | null;
  myUserId: string;
}

/**
 * Compact squad summary for Home: overlapping avatars, "You + 3 friends", the XP multiplier.
 * Tapping it opens Profile, where the squad is managed (invite, kick, leave).
 */
export function SquadTodayCard({ squad, myUserId }: SquadTodayCardProps) {
  const router = useRouter();
  const colors = useColors();
  const shadow = useHomeShadow('card');
  const openProfile = () => router.push(ROUTES.profile);

  if (!squad) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="No squad yet. Create or join one on Profile"
        onPress={openProfile}
        style={({ pressed }) => [styles.card, shadow, { backgroundColor: colors.surface.top, borderColor: colors.border.default }, pressed && styles.pressed]}>
        <View style={[styles.emptyIcon, { backgroundColor: colors.surface.selected }]}>
          <Users color={colors.text.secondary} size={20} />
        </View>
        <View style={styles.text}>
          <Text style={[styles.title, { color: colors.text.primary }]}>No squad yet</Text>
          <Text style={[styles.subtitle, { color: colors.text.tertiary }]}>Create or join one for bonus XP</Text>
        </View>
        <ChevronRight color={colors.text.tertiary} size={20} />
      </Pressable>
    );
  }

  // Me first, then the others, so my face leads the stack.
  const members = [...squad.members].sort((a, b) => Number(b.user.id === myUserId) - Number(a.user.id === myUserId));
  const friends = members.length - 1;
  const tier = activeTier(squad.multiplierTiers, members.length);
  const multiplier = formatMultiplier(tier?.multiplier ?? 1);
  const hidden = members.length - MAX_AVATARS;
  const summary = friends === 0 ? 'Just you so far' : `You + ${friends} ${friends === 1 ? 'friend' : 'friends'}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${squad.name}: ${summary}, ${multiplier} XP. Open Profile`}
      onPress={openProfile}
      style={({ pressed }) => [styles.card, shadow, { backgroundColor: colors.surface.top, borderColor: colors.border.default }, pressed && styles.pressed]}>
      <View style={styles.avatars}>
        {members.slice(0, MAX_AVATARS).map((member, i) => (
          <Avatar
            key={member.user.id}
            name={member.user.displayName}
            imageUrl={member.user.avatarUrl}
            size={AVATAR_SIZE}
            style={[styles.avatar, { borderColor: colors.surface.top, marginLeft: i === 0 ? 0 : -10 }]}
          />
        ))}
        {hidden > 0 && (
          <View style={[styles.more, styles.avatar, { backgroundColor: colors.surface.selected, borderColor: colors.surface.top }]}>
            <Text style={[styles.moreText, { color: colors.text.primary }]}>+{hidden}</Text>
          </View>
        )}
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: colors.text.primary }]} numberOfLines={1}>
          {summary}
        </Text>
        <Text style={[styles.subtitle, { color: colors.text.tertiary }]} numberOfLines={1}>
          {squad.name}
        </Text>
      </View>
      <Text style={[styles.multiplier, { color: colors.festival.neon }]}>{multiplier}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.8,
  },
  avatars: {
    flexDirection: 'row',
  },
  avatar: {
    borderWidth: 2,
    borderRadius: AVATAR_SIZE / 2 + 2,
  },
  more: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    marginLeft: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    fontSize: 12,
    fontWeight: '800',
  },
  emptyIcon: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
  },
  multiplier: {
    fontSize: 22,
    fontWeight: '800',
  },
});

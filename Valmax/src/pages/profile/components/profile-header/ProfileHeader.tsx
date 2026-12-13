import { Image } from 'expo-image';
import { Camera } from 'lucide-react-native';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import {
  ARCHETYPE_AVATARS,
  PROFILE_ARCHETYPES,
} from '@/pages/home/components/profile-archetype';
import type { PlayerProgressApiResponse } from '@/services/api/api.types';
import { Avatar, CoinBalance, XpBar } from '@/ui-components';

import { AVATAR_SIZE, styles } from './styles';

export interface ProfileHeaderProps {
  username: string;
  displayName: string;
  imageUrl: string | null;
  /** Level / XP / coins; `null` while loading or offline (the stats card is then hidden). */
  progress: PlayerProgressApiResponse | null;
  /** Pick / change / remove the photo. Omit to make the header read-only. */
  onPressPhoto?: () => void;
  /** Open the full Archetypes showcase screen when tapping the archetype badge. */
  onPressArchetype?: () => void;
  /** Someone else's profile: "Archetype" instead of "Your archetype". */
  isOtherUser?: boolean;
  isUploading?: boolean;
}

/**
 * Profile identity on the page itself (no hero card): photo or initials, name, @username and the
 * photo action, then one compact solid card with level, XP progress and coins.
 */
export function ProfileHeader({
  username,
  displayName,
  imageUrl,
  progress,
  onPressPhoto,
  onPressArchetype,
  isOtherUser = false,
  isUploading,
}: ProfileHeaderProps) {
  const colors = useColors();
  const span = progress ? progress.nextLevelXp - progress.levelStartXp : 0;
  const fraction = progress && span > 0 ? (progress.xp - progress.levelStartXp) / span : 0;
  const archetype =
    progress?.profileType && progress.profileType in PROFILE_ARCHETYPES
      ? PROFILE_ARCHETYPES[progress.profileType]
      : progress
        ? PROFILE_ARCHETYPES.ROOKIE
        : null;

  return (
    <View style={styles.container}>
      <View style={styles.identity}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={imageUrl ? 'Change profile photo' : 'Add profile photo'}
          accessibilityState={{ busy: isUploading }}
          disabled={!onPressPhoto || isUploading}
          onPress={onPressPhoto}
          style={({ pressed }) => pressed && styles.pressed}>
          <Avatar name={displayName} imageUrl={imageUrl} size={AVATAR_SIZE} />
          {isUploading && (
            <View style={[styles.uploading, { backgroundColor: colors.overlay.scrim }]}>
              <ActivityIndicator color={colors.text.inverted} />
            </View>
          )}
          {onPressPhoto && (
            <View style={[styles.badge, { backgroundColor: colors.surface.top, borderColor: colors.surface.background }]}>
              <Camera color={colors.text.primary} size={14} />
            </View>
          )}
        </Pressable>

        <View style={styles.names}>
          <Text style={[Type.heading, { color: colors.text.primary }]} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={[Type.body, { color: colors.text.secondary }]} numberOfLines={1}>
            @{username}
          </Text>
          {onPressPhoto ? (
            <Pressable
              accessibilityRole="button"
              disabled={isUploading}
              onPress={onPressPhoto}
              hitSlop={8}
              style={({ pressed }) => [styles.edit, { backgroundColor: colors.surface.selected }, pressed && styles.pressed]}>
              <Text style={[Type.caption, styles.editText, { color: colors.text.primary }]}>
                {imageUrl ? 'Edit photo' : 'Add photo'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {progress ? (
        <View style={[styles.stats, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
          {archetype ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${isOtherUser ? 'Archetype' : 'Your archetype'}: ${archetype.label}. View all archetypes`}
              disabled={!onPressArchetype}
              onPress={onPressArchetype}
              style={({ pressed }) => [
                styles.archetypeRow,
                { borderBottomColor: colors.border.default },
                pressed && onPressArchetype ? styles.pressed : undefined,
              ]}>
              <Image
                source={ARCHETYPE_AVATARS[archetype.id]}
                style={styles.archetypeAvatar}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={0}
                accessibilityIgnoresInvertColors
              />
              <View style={styles.archetypeText}>
                <Text style={[Type.label, { color: colors.text.tertiary }]}>{isOtherUser ? 'Archetype' : 'Your archetype'}</Text>
                <Text style={[Type.subheading, { color: colors.text.primary }]} numberOfLines={1}>
                  {archetype.label}
                </Text>
                <Text style={[Type.caption, { color: colors.text.secondary }]} numberOfLines={1}>
                  {archetype.tagline}
                </Text>
              </View>
            </Pressable>
          ) : null}
          <View style={styles.statRow}>
            <Stat label="Level" value={String(progress.level)} />
            <View style={[styles.divider, { backgroundColor: colors.border.default }]} />
            <Stat label="Total XP" value={progress.xp.toLocaleString()} />
            <View style={[styles.divider, { backgroundColor: colors.border.default }]} />
            <View style={styles.stat}>
              <CoinBalance amount={progress.coins} size="md" />
              <Text style={[Type.label, { color: colors.text.tertiary }]}>Coins</Text>
            </View>
          </View>
          <View style={styles.progress}>
            <XpBar progress={fraction} trackColor={colors.surface.selected} />
            <Text style={[Type.caption, { color: colors.text.secondary }]}>
              {Math.max(0, progress.nextLevelXp - progress.xp).toLocaleString()} XP to level {progress.level + 1}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: colors.text.primary }]}>{value}</Text>
      <Text style={[Type.label, { color: colors.text.tertiary }]}>{label}</Text>
    </View>
  );
}

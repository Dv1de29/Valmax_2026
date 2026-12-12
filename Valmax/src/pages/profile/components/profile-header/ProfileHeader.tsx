import { Image } from 'expo-image';
import { Camera, User } from 'lucide-react-native';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useColors } from '@/hooks/use-colors';
import { resolveFileUrl } from '@/services/api/config';

import { AVATAR_SIZE, styles } from './styles';

export interface ProfileHeaderProps {
  username: string;
  email: string;
  /** The user's `avatarUrl` from the API. Without one, a person icon is shown. */
  imageUrl?: string | null;
  /** Tapping the photo; omit to make it non-interactive. */
  onPressPhoto?: () => void;
  /** Shows a spinner over the photo. */
  isUploading?: boolean;
}

/** Round profile photo with the username and email centered under it. */
export function ProfileHeader({ username, email, imageUrl, onPressPhoto, isUploading }: ProfileHeaderProps) {
  const colors = useColors();
  const uri = resolveFileUrl(imageUrl);

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={uri ? 'Change profile photo' : 'Add profile photo'}
        accessibilityState={{ busy: isUploading }}
        disabled={!onPressPhoto || isUploading}
        onPress={onPressPhoto}
        style={({ pressed }) => pressed && styles.pressed}>
        {/* The background also shows while the photo loads. */}
        <View style={[styles.avatar, { backgroundColor: colors.surface.underground }]}>
          {uri ? (
            <Image
              source={uri}
              style={styles.avatar}
              contentFit="cover"
              transition={200}
              accessibilityLabel={`${username}'s profile photo`}
            />
          ) : (
            <User color={colors.text.tertiary} size={AVATAR_SIZE / 2} />
          )}
          {isUploading && (
            <View style={styles.uploading}>
              <ActivityIndicator color="#FFFFFF" />
            </View>
          )}
        </View>
        {onPressPhoto && (
          <View
            style={[
              styles.badge,
              { backgroundColor: colors.cta.primary, borderColor: colors.surface.background },
            ]}>
            <Camera color="#FFFFFF" size={16} />
          </View>
        )}
      </Pressable>

      <Text style={[styles.username, { color: colors.text.primary }]}>@{username}</Text>
      <Text style={[styles.email, { color: colors.text.secondary }]}>{email}</Text>
    </View>
  );
}

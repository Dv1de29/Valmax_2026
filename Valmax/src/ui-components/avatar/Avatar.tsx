import { Image } from 'expo-image';
import type { LucideIcon } from 'lucide-react-native';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { useColors } from '@/hooks/use-colors';
import { resolveFileUrl } from '@/services/api/config';

export interface AvatarProps {
  /** Used for the initials when there's no photo, and for screen readers. */
  name: string;
  /** The user's `avatarUrl` from the API (a backend path or a full URL). */
  imageUrl?: string | null;
  /** Shown instead of a photo or initials, e.g. `Users` for "+3 participants". */
  icon?: LucideIcon;
  /** Diameter. Default 32. */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/**
 * Round profile photo, falling back to initials (or an icon) on `surface.underground`.
 *
 * @example
 * <Avatar name={user.displayName} imageUrl={user.avatarUrl} size={40} />
 */
export function Avatar({ name, imageUrl, icon: Icon, size = 32, style }: AvatarProps) {
  const colors = useColors();
  const uri = resolveFileUrl(imageUrl);

  return (
    <View
      accessibilityLabel={`${name}'s profile photo`}
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2 },
        { backgroundColor: colors.surface.underground },
        style,
      ]}>
      {Icon ? (
        <Icon color={colors.text.secondary} size={size * 0.55} />
      ) : uri ? (
        <Image source={uri} style={styles.image} contentFit="cover" transition={150} />
      ) : (
        <Text style={[styles.initials, { color: colors.text.primary, fontSize: size * 0.36 }]}>
          {initials(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initials: {
    fontWeight: '700',
  },
});

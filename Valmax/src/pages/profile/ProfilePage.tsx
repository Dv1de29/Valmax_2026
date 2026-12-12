import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { useAppSelector } from '@/store';
import { selectCurrentUser } from '@/store/auth/auth.slice';
import { IconButton, ScreenHeader } from '@/ui-components';

import { ProfileHeader } from './components/profile-header';
import { useAvatarPicker } from './use-avatar-picker';

export function ProfilePage() {
  const router = useRouter();
  const colors = useColors();
  const user = useAppSelector(selectCurrentUser);
  const avatar = useAvatarPicker(Boolean(user?.avatarUrl));

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader
        title="Profile"
        right={
          <IconButton
            icon={(color) => <Settings color={color} size={24} />}
            accessibilityLabel="Settings"
            onPress={() => router.push(ROUTES.settings)}
          />
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* `user` is null when the app opened offline and the profile couldn't load. */}
        {user && (
          <ProfileHeader
            username={user.username}
            email={user.email}
            imageUrl={user.avatarUrl}
            onPressPhoto={avatar.onPressPhoto}
            isUploading={avatar.isUploading}
          />
        )}
        {avatar.error ? (
          <ThemedText type="small" style={[styles.error, { color: colors.negative.solid }]}>
            {avatar.error}
          </ThemedText>
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
  },
  error: {
    textAlign: 'center',
  },
});

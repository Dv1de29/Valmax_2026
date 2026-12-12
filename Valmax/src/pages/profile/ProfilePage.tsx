import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useTabBarScroll } from '@/components/tab-bar/TabBarCollapse';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { useAppSelector } from '@/store';
import { selectCurrentUser } from '@/store/auth/auth.slice';
import { IconButton, ScreenHeader } from '@/ui-components';

import { ProfileHeader } from './components/profile-header';
import { SquadSection } from './components/squad-section';
import { useAvatarPicker } from './use-avatar-picker';

/** The whole page scrolls: title bar, photo header, then the content (squad, …) with a 16 gap. */
export function ProfilePage() {
  const router = useRouter();
  const colors = useColors();
  const { scrollProps, bottomSpace } = useTabBarScroll();
  const user = useAppSelector(selectCurrentUser);
  const avatar = useAvatarPicker(Boolean(user?.avatarUrl));

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        {...scrollProps}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.five + bottomSpace }]}>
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

        <View style={styles.content}>{user && <SquadSection myUserId={user.id} />}</View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.five,
  },
  content: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  error: {
    textAlign: 'center',
    paddingHorizontal: Spacing.four,
  },
});

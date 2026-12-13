import { useRouter } from 'expo-router';
import { CircleAlert } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/ThemedView';
import { ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { ROUTES } from '@/navigation/routes';
import { ProfileHeader } from '@/pages/profile/components/profile-header';
import { apiErrorMessage } from '@/services/api/api-error';
import type { UserProfileApiResponse } from '@/services/api/api.types';
import { getUserProfile } from '@/services/api/users.api';
import { ElevatedButton, Outcome, ScreenHeader } from '@/ui-components';

/**
 * A player's profile page, opened by tapping them anywhere (Friends, search, squad, leaderboard): the same
 * header as my Profile (photo, name, archetype, level, XP, coins), read-only, from `GET /api/users/profile/{id}`.
 */
export function UserProfilePage({ userId }: { userId: string }) {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<UserProfileApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setProfile(await getUserProfile(userId));
      setError(null);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load this profile."));
    }
  }, [userId]);
  useLoadOnFocus(load);

  const renderBody = () => {
    if (!profile) {
      return error ? (
        <Outcome icon={CircleAlert} color={colors.negative.solid} title="Profile unavailable" subtitle={error}>
          <ElevatedButton isFullWidth onPress={() => void load()}>
            Try again
          </ElevatedButton>
        </Outcome>
      ) : (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} size="large" />
        </View>
      );
    }
    const { user, progress, me } = profile;
    return (
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        <ProfileHeader
          username={user.username}
          displayName={user.displayName}
          imageUrl={user.avatarUrl}
          progress={progress}
          isOtherUser={!me}
          onPressArchetype={() => router.push(ROUTES.archetypes)}
        />
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title={profile ? profile.user.displayName : 'Profile'} showBack />
      {renderBody()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: ScreenPadding,
  },
});

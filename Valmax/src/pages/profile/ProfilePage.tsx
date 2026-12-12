import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { ROUTES } from '@/navigation/routes';
import { useAppSelector } from '@/store';
import { selectCurrentUser } from '@/store/auth/auth.slice';
import { IconButton, ScreenHeader } from '@/ui-components';

export function ProfilePage() {
  const router = useRouter();
  const user = useAppSelector(selectCurrentUser);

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
      {/* `user` is null when the app opened offline and the profile couldn't load. */}
      {user && (
        <View style={styles.identity}>
          <ThemedText type="smallBold" style={styles.name}>
            {user.displayName}
          </ThemedText>
          <ThemedText themeColor="secondary">@{user.username}</ThemedText>
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  identity: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.half,
  },
  name: {
    fontSize: 20,
    lineHeight: 26,
  },
});

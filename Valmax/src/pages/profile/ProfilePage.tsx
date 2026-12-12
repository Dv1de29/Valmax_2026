import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { ThemedView } from '@/components/ThemedView';
import { ROUTES } from '@/navigation/routes';
import { IconButton, ScreenHeader } from '@/ui-components';

export function ProfilePage() {
  const router = useRouter();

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
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

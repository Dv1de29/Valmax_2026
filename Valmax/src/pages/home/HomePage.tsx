import { useRouter } from 'expo-router';
import { Gift } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/ThemedView';
import { WheelGlyph } from '@/components/WheelGlyph';
import { Spacing } from '@/constants/theme';
import { ROUTES } from '@/navigation/routes';
import { IconButton } from '@/ui-components';

const ROUND_BUTTON_SIZE = 44;

export function HomePage() {
  const router = useRouter();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <View style={styles.topBar}>
          <IconButton
            variant="filled"
            size={ROUND_BUTTON_SIZE}
            icon={() => <WheelGlyph size={ROUND_BUTTON_SIZE - 14} />}
            accessibilityLabel="Spin the wheel"
            onPress={() => router.push(ROUTES.spinWheel)}
          />
          <IconButton
            variant="filled"
            size={ROUND_BUTTON_SIZE}
            icon={(color) => <Gift color={color} size={22} />}
            accessibilityLabel="My prizes"
            onPress={() => router.push(ROUTES.prizes)}
          />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
});

import { useRouter } from 'expo-router';
import { Gift, ScanLine, Search } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { WheelGlyph } from '@/components/WheelGlyph';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { Avatar, IconButton } from '@/ui-components';

const BUTTON_SIZE = 44;

interface HomeTopBarProps {
  name: string;
  avatarUrl: string | null;
  /** Today's wheel spin is waiting: shows a "1" badge on the wheel. */
  canSpin: boolean;
}

/** Avatar (to Profile), people search, the task QR scanner, the prize wheel (with a badge when a spin waits) and My prizes. */
export function HomeTopBar({ name, avatarUrl, canSpin }: HomeTopBarProps) {
  const router = useRouter();
  const colors = useColors();

  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push(ROUTES.profile)}>
        <Avatar name={name} imageUrl={avatarUrl} size={BUTTON_SIZE} />
      </Pressable>

      <Pressable
        accessibilityRole="search"
        accessibilityLabel="Search people"
        onPress={() => router.push(ROUTES.friendSearch)}
        style={[styles.search, { backgroundColor: colors.surface.top }]}>
        <Search color={colors.text.tertiary} size={18} />
        <Text style={[styles.searchText, { color: colors.text.tertiary }]}>Search</Text>
      </Pressable>

      <IconButton
        variant="filled"
        size={BUTTON_SIZE}
        icon={(color) => <ScanLine color={color} size={22} />}
        accessibilityLabel="Scan a task QR code"
        onPress={() => router.push(ROUTES.taskScan)}
      />

      <View>
        <IconButton
          variant="filled"
          size={BUTTON_SIZE}
          icon={() => <WheelGlyph size={BUTTON_SIZE - 14} />}
          accessibilityLabel={canSpin ? 'Prize wheel, 1 spin waiting' : 'Prize wheel'}
          onPress={() => router.push(ROUTES.spinWheel)}
        />
        {canSpin && (
          <View style={[styles.badge, { backgroundColor: colors.negative.solid, borderColor: colors.surface.background }]}>
            <Text style={[styles.badgeText, { color: colors.negative.onSolid }]}>1</Text>
          </View>
        )}
      </View>

      <IconButton
        variant="filled"
        size={BUTTON_SIZE}
        icon={(color) => <Gift color={color} size={22} />}
        accessibilityLabel="My prizes"
        onPress={() => router.push(ROUTES.prizes)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  search: {
    flex: 1,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  searchText: {
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
});

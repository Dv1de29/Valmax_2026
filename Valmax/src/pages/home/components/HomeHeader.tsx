import { useRouter } from 'expo-router';
import { ScanLine } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { Avatar, CoinBalance, IconButton } from '@/ui-components';

const AVATAR_SIZE = 46;

interface HomeHeaderProps {
  name: string;
  avatarUrl: string | null;
  coins: number | null;
}

function greeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 5) return 'Still up';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Personal, uncluttered header: avatar (to Profile), greeting, coins (to Shop), task QR scanner. */
export function HomeHeader({ name, avatarUrl, coins }: HomeHeaderProps) {
  const router = useRouter();
  const colors = useColors();
  const firstName = name.split(' ')[0] || 'there';

  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={() => router.push(ROUTES.profile)}>
        <View style={[styles.avatarRing, { borderColor: colors.accent.solid }]}>
          <Avatar name={name} imageUrl={avatarUrl} size={AVATAR_SIZE} />
        </View>
      </Pressable>

      <View style={styles.greeting}>
        <Text style={[Type.label, { color: colors.text.tertiary }]} numberOfLines={1}>
          {greeting()}
        </Text>
        <Text style={[Type.heading, { color: colors.text.primary }]} numberOfLines={1}>
          {firstName}
        </Text>
      </View>

      {coins !== null ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${coins} coins, open the shop`} onPress={() => router.push(ROUTES.shop)}>
          <CoinBalance amount={coins} variant="pill" size="sm" />
        </Pressable>
      ) : null}

      <IconButton
        variant="filled"
        size={40}
        icon={(color) => <ScanLine color={color} size={20} />}
        accessibilityLabel="Scan a task QR code"
        onPress={() => router.push(ROUTES.taskScan)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
  },
  avatarRing: {
    padding: 2,
    borderRadius: AVATAR_SIZE,
    borderWidth: 1.5,
  },
  greeting: {
    flex: 1,
    gap: 2,
  },
});

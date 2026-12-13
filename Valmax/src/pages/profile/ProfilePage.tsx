import { useRouter } from 'expo-router';
import { ChevronRight, Mail, Settings, SlidersHorizontal, Sparkles, Trophy, UserRound, Zap } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTabBarScroll } from '@/components/tab-bar/TabBarCollapse';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Radius, ScreenPadding, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { ROUTES } from '@/navigation/routes';
import type { PlayerProgressApiResponse } from '@/services/api/api.types';
import { getMyProgress } from '@/services/api/users.api';
import { useAppSelector } from '@/store';
import { selectCurrentUser } from '@/store/auth/auth.slice';
import { EmptyState, IconButton, ScreenHeader, SectionHeader, SettingRow, SettingsSection } from '@/ui-components';

import { ProfileHeader } from './components/profile-header';
import { SquadSection } from './components/squad-section';
import { useAvatarPicker } from './use-avatar-picker';

/** Profile: personal hero (photo, level, XP, coins), the squad, the leaderboard, games (pop battles), then account and settings. */
export function ProfilePage() {
  const router = useRouter();
  const colors = useColors();
  const { scrollProps, bottomSpace } = useTabBarScroll();
  const user = useAppSelector(selectCurrentUser);
  const avatar = useAvatarPicker(Boolean(user?.avatarUrl));
  const [progress, setProgress] = useState<PlayerProgressApiResponse | null>(null);

  const loadProgress = useCallback(async () => {
    try {
      setProgress(await getMyProgress());
    } catch {
      // The hero still shows the photo and names; the numbers come back on the next focus.
    }
  }, []);
  useLoadOnFocus(loadProgress);

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        {...scrollProps}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Spacing.five + bottomSpace }]}>
        <ScreenHeader
          title="Profile"
          right={
            <IconButton
              variant="filled"
              size={40}
              icon={(color) => <Settings color={color} size={20} />}
              accessibilityLabel="Settings"
              onPress={() => router.push(ROUTES.settings)}
            />
          }
        />

        <View style={styles.content}>
          {/* `user` is null in the dev demo session or when the app opened offline. */}
          {!user && (
            <EmptyState
              icon={UserRound}
              title="No profile loaded"
              message="You're browsing without an account (demo or offline). Log in to see your level, coins and squad."
            />
          )}
          {user && (
            <ProfileHeader
              username={user.username}
              displayName={user.displayName}
              imageUrl={user.avatarUrl}
              progress={progress}
              onPressPhoto={avatar.onPressPhoto}
              onPressArchetype={() => router.push(ROUTES.archetypes)}
              isUploading={avatar.isUploading}
            />
          )}
          {avatar.error ? (
            <ThemedText type="small" style={[styles.error, { color: colors.negative.text }]}>
              {avatar.error}
            </ThemedText>
          ) : null}

          {user && (
            <SquadSection myUserId={user.id} />
          )}

          {user && (
            <SettingsSection title="Archetypes">
              <SettingRow
                icon={(color, size) => <Sparkles color={color} size={size} />}
                label="All festival archetypes"
                onPress={() => router.push(ROUTES.archetypes)}
              />
            </SettingsSection>
          )}

          {user && (
            <SettingsSection title="Leaderboard">
              <SettingRow
                icon={(color, size) => <Trophy color={color} size={size} />}
                label="Daily & festival rankings"
                onPress={() => router.push(ROUTES.leaderboard)}
              />
            </SettingsSection>
          )}

          {user && (
            <SettingsSection title="Games">
              <SettingRow
                icon={(color, size) => <Zap color={color} size={size} />}
                label="Pop battles"
                onPress={() => router.push(ROUTES.popBattles)}
              />
            </SettingsSection>
          )}

          {user && (
            <View style={styles.section}>
              <SectionHeader title="Account" />
              <View style={[styles.group, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
                <View style={styles.row}>
                  <Mail color={colors.text.secondary} size={20} />
                  <View style={styles.rowText}>
                    <Text style={[Type.label, { color: colors.text.tertiary }]}>Email</Text>
                    <Text style={[Type.body, { color: colors.text.primary }]} numberOfLines={1}>
                      {user.email}
                    </Text>
                  </View>
                </View>
                <View style={[styles.separator, { backgroundColor: colors.border.default }]} />
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push(ROUTES.settings)}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                  <SlidersHorizontal color={colors.text.secondary} size={20} />
                  <Text style={[Type.body, styles.rowText, { color: colors.text.primary }]}>Settings</Text>
                  <ChevronRight color={colors.text.tertiary} size={20} />
                </Pressable>
              </View>
            </View>
          )}
        </View>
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
    gap: Spacing.five - 4,
    paddingHorizontal: ScreenPadding,
  },
  section: {
    gap: Spacing.three,
  },
  error: {
    textAlign: 'center',
    paddingHorizontal: Spacing.four,
  },
  group: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    minHeight: 60,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.three + 20 + Spacing.three,
  },
  pressed: {
    opacity: 0.6,
  },
});

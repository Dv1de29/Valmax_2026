import { useFocusEffect, useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useTabBarScroll } from '@/components/tab-bar/TabBarCollapse';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import type { UserSummaryApiResponse } from '@/services/api/api.types';
import { useAppSelector } from '@/store';
import { selectCurrentUser } from '@/store/auth/auth.slice';
import { ConfirmDialog, IconButton, ScreenHeader } from '@/ui-components';

import { CreateSquadSheet } from './components/create-squad-sheet';
import { JoinSquadSheet } from './components/join-squad-sheet';
import { MySquad } from './components/my-squad';
import { ProfileHeader } from './components/profile-header';
import { useAvatarPicker } from './use-avatar-picker';
import { useMySquad } from './use-my-squad';
import { useSquadExitDialog } from './use-squad-exit-dialog';

/** The whole page scrolls: title bar, photo header, then the content (squad, …) with a 16 gap. */
export function ProfilePage() {
  const router = useRouter();
  const colors = useColors();
  const { scrollProps, bottomSpace } = useTabBarScroll();
  const user = useAppSelector(selectCurrentUser);
  const avatar = useAvatarPicker(Boolean(user?.avatarUrl));
  const mySquad = useMySquad();
  const { reload: reloadSquad } = mySquad;

  /** Who the leader is about to kick. Kept after closing so the text doesn't change while the dialog fades out. */
  const [kickTarget, setKickTarget] = useState<UserSummaryApiResponse | null>(null);
  const [isKickDialogOpen, setIsKickDialogOpen] = useState(false);
  const askToKick = (member: UserSummaryApiResponse) => {
    setKickTarget(member);
    setIsKickDialogOpen(true);
  };

  const squadExit = useSquadExitDialog(mySquad, user?.id);
  const [isCreateSheetOpen, setIsCreateSheetOpen] = useState(false);
  const [isJoinSheetOpen, setIsJoinSheetOpen] = useState(false);

  // Squad membership can change elsewhere (joined, kicked), so refresh when the tab comes back.
  const hasFocusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedBefore.current) void reloadSquad();
      hasFocusedBefore.current = true;
    }, [reloadSquad]),
  );

  // Close at once; the member vanishes optimistically and the squad is refetched when the
  // server confirms (see useMySquad.kick), so there is nothing to wait for here.
  const confirmKick = () => {
    if (!kickTarget) return;
    setIsKickDialogOpen(false);
    void mySquad.kick(kickTarget.id);
  };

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

        <View style={styles.content}>
          {user && (
            <MySquad
              squad={mySquad.squad}
              invites={mySquad.invites}
              status={mySquad.status}
              error={mySquad.error}
              myUserId={user.id}
              onRetry={() => void reloadSquad()}
              onKick={askToKick}
              onInvite={() => router.push(ROUTES.squadInvite)}
              onLeave={squadExit.askToLeave}
              onDelete={squadExit.askToDelete}
              onCreate={() => setIsCreateSheetOpen(true)}
              onJoinWithCode={() => setIsJoinSheetOpen(true)}
              onAcceptInvite={mySquad.acceptInvite}
              onDeclineInvite={mySquad.declineInvite}
            />
          )}
          {mySquad.actionError ? (
            <ThemedText type="small" style={[styles.error, { color: colors.negative.solid }]}>
              {mySquad.actionError}
            </ThemedText>
          ) : null}
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={isKickDialogOpen}
        title="Kick member"
        message={`Are you sure you want to kick @${kickTarget?.username ?? ''} from your squad?`}
        confirmLabel="Kick"
        destructive
        onConfirm={confirmKick}
        onCancel={() => setIsKickDialogOpen(false)}
      />

      <ConfirmDialog {...squadExit.dialogProps} />

      <CreateSquadSheet
        visible={isCreateSheetOpen}
        onClose={() => setIsCreateSheetOpen(false)}
        onCreate={mySquad.create}
      />
      <JoinSquadSheet
        visible={isJoinSheetOpen}
        onClose={() => setIsJoinSheetOpen(false)}
        onJoin={mySquad.join}
      />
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

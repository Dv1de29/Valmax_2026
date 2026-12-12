import { useFocusEffect, useRouter } from 'expo-router';
import { UserPlus, X } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedView } from '@/components/ThemedView';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { ROUTES } from '@/navigation/routes';
import type { FriendshipApiResponse } from '@/services/api/api.types';
import {
  acceptFriendRequest,
  declineFriendRequest,
  getFriends,
  getIncomingRequests,
} from '@/services/api/friends.api';
import { IconButton, ScreenHeader, SearchBar } from '@/ui-components';

import { ActionRow } from './components/action-row';
import { RowButton } from './components/row-button';
import { UserListSection, type UserListSectionActions } from './components/user-list-section';

/** Accept / ✕ on an incoming request. */
function RequestActions({ request, actions, onAccepted }: {
  request: FriendshipApiResponse;
  actions: UserListSectionActions;
  onAccepted: () => void;
}) {
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null);

  const run = async (kind: 'accept' | 'decline') => {
    setBusy(kind);
    try {
      if (kind === 'accept') await acceptFriendRequest(request.id);
      else await declineFriendRequest(request.id);
      actions.removeItem();
      if (kind === 'accept') onAccepted();
    } catch {
      // Answered elsewhere or gone: show the current state.
      actions.reload();
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <IconButton
        variant="filled"
        size={36}
        disabled={busy !== null}
        icon={(color) => <X color={color} size={18} />}
        accessibilityLabel={`Decline ${request.user.displayName}`}
        onPress={() => run('decline')}
      />
      <RowButton isLoading={busy === 'accept'} disabled={busy !== null} onPress={() => run('accept')}>
        Accept
      </RowButton>
    </>
  );
}

/** Friends tab: incoming requests, the friends list, and the way into search. */
export function FriendsPage() {
  const router = useRouter();
  const [friendsKey, setFriendsKey] = useState(0);
  const [requestsKey, setRequestsKey] = useState(0);
  const openSearch = () => router.push(ROUTES.friendSearch);

  // Coming back to the tab (e.g. from search, where requests may have been sent or accepted)
  // reloads both lists. The first focus is the mount, which loads anyway.
  const hasFocusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedBefore.current) {
        setFriendsKey((key) => key + 1);
        setRequestsKey((key) => key + 1);
      }
      hasFocusedBefore.current = true;
    }, []),
  );

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Friends" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: BottomTabInset + Spacing.five }]}>
        <View style={styles.searchRow}>
          <SearchBar placeholder="Search friends" onPressBar={openSearch} />
        </View>

        <UserListSection<FriendshipApiResponse>
          strings={{ title: 'Friend requests', empty: 'No pending requests.' }}
          fetchPage={(page) => getIncomingRequests(page)}
          reloadKey={requestsKey}
          hideWhenEmpty
          renderAction={(request, actions) => (
            <RequestActions
              request={request}
              actions={actions}
              onAccepted={() => setFriendsKey((key) => key + 1)}
            />
          )}
        />

        <UserListSection<FriendshipApiResponse>
          strings={{ title: 'Your friends', empty: 'No friends yet. Add someone to explore the festival together!' }}
          fetchPage={(page) => getFriends(page)}
          reloadKey={friendsKey}
          header={<ActionRow icon={UserPlus} label="Add a friend" subtitle="Search by name or @username" onPress={openSearch} />}
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});

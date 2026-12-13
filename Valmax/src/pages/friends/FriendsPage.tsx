import { useRouter } from 'expo-router';
import { UserPlus, X } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/ThemedView';
import { ScreenPadding, Spacing } from '@/constants/theme';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { useOpenUserProfile } from '@/hooks/use-open-user-profile';
import { useSocketEvent } from '@/hooks/use-socket-event';
import { ROUTES } from '@/navigation/routes';
import type { FriendshipApiResponse, UserSearchResultApiResponse } from '@/services/api/api.types';
import {
  acceptFriendRequest,
  declineFriendRequest,
  getFriends,
  getIncomingRequests,
  getSuggestedFriends,
} from '@/services/api/friends.api';
import {
  asSinglePage,
  IconButton,
  RowButton,
  ScreenHeader,
  SearchBar,
  UserListSection,
  type UserListSectionActions,
} from '@/ui-components';

import { ActionRow } from './components/action-row';
import { RelationshipButton } from './components/relationship-button';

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

/** Friends (Profile → My friends, pushed over the tabs): incoming requests, the friends list, suggestions, and the way into search. */
export function FriendsPage() {
  const router = useRouter();
  const openProfile = useOpenUserProfile();
  const insets = useSafeAreaInsets();
  const [friendsKey, setFriendsKey] = useState(0);
  const [requestsKey, setRequestsKey] = useState(0);
  const [suggestionsKey, setSuggestionsKey] = useState(0);
  const openSearch = () => router.push(ROUTES.friendSearch);

  // Coming back to the screen (e.g. from search, where requests may have been sent or accepted)
  // reloads every list. Not on mount: each list loads itself then.
  const reloadLists = useCallback(() => {
    setFriendsKey((key) => key + 1);
    setRequestsKey((key) => key + 1);
    setSuggestionsKey((key) => key + 1);
  }, []);
  useLoadOnFocus(reloadLists, { onMount: false });
  // Live: a new request shows at once, and a friend who removed me disappears.
  useSocketEvent(['FRIEND_REQUEST', 'FRIEND_REMOVED'], reloadLists);

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader eyebrow="Your people" title="Friends" showBack />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingBottom: Spacing.five + insets.bottom }]}>
        <View style={styles.searchRow}>
          <SearchBar placeholder="Search friends" onPressBar={openSearch} />
        </View>

        <UserListSection<FriendshipApiResponse>
          onPressUser={openProfile}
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
          onPressUser={openProfile}
          strings={{ title: 'Your friends', empty: 'No friends yet. Add someone to explore the festival together!' }}
          fetchPage={(page) => getFriends(page)}
          reloadKey={friendsKey}
          header={<ActionRow icon={UserPlus} label="Add a friend" subtitle="Search by name or @username" onPress={openSearch} />}
        />

        {/* Random people you're not connected with yet; reshuffled each time you return to the tab. */}
        <UserListSection<UserSearchResultApiResponse>
          onPressUser={openProfile}
          strings={{ title: 'Suggested for you', empty: 'No suggestions right now. You know everyone!' }}
          showCount={false}
          fetchPage={async () => asSinglePage(await getSuggestedFriends())}
          reloadKey={suggestionsKey}
          renderAction={(suggestion) => (
            <RelationshipButton
              key={suggestion.relationship}
              user={suggestion.user}
              initial={suggestion.relationship}
            />
          )}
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
    paddingHorizontal: ScreenPadding,
    gap: Spacing.five - 4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});

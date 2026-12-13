import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useOpenUserProfile } from '@/hooks/use-open-user-profile';
import type { InvitableFriendApiResponse } from '@/services/api/api.types';
import { getInvitableFriends, getMySquad } from '@/services/api/squads.api';
import { IconButton, SearchBar, UserListSection } from '@/ui-components';

import { InviteFriendButton } from './components/invite-friend-button';

/**
 * Invite friends to my squad: searchable, paged list of my friends who aren't in it
 * (`GET /api/squads/me/invitable`). Friends already in a squad show a red note instead of
 * a button. Invited friends join by accepting. Opened from the squad card on Profile.
 */
export function SquadInvitePage() {
  const router = useRouter();
  const openProfile = useOpenUserProfile();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query.trim(), 300);
  /** Free spots in the squad; `null` until loaded. */
  const [spotsLeft, setSpotsLeft] = useState<number | null>(null);
  const isFull = spotsLeft !== null && spotsLeft <= 0;
  /** Friends the server said joined a squad since the list loaded. */
  const [nowInSquad, setNowInSquad] = useState<ReadonlySet<string>>(new Set());
  const isInSquad = (friend: InvitableFriendApiResponse) =>
    friend.reason === 'IN_SQUAD' || nowInSquad.has(friend.user.id);

  useEffect(() => {
    getMySquad()
      .then((squad) => setSpotsLeft(squad ? squad.maxMembers - squad.members.length : 0))
      .catch(() => setSpotsLeft(null)); // Unknown: the server still enforces the limit.
  }, []);

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing.two }]}>
      <View style={styles.searchRow}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          placeholder="Search your friends"
        />
        <IconButton
          variant="filled"
          size={48}
          icon={(color) => <X color={color} size={22} />}
          accessibilityLabel="Close"
          onPress={() => router.back()}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        {spotsLeft !== null ? (
          <ThemedText
            type="smallBold"
            style={{ color: isFull ? colors.negative.solid : colors.text.secondary }}>
            {isFull
              ? 'Your squad is full.'
              : `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left in your squad`}
          </ThemedText>
        ) : null}

        <UserListSection<InvitableFriendApiResponse>
          onPressUser={openProfile}
          strings={{
            title: 'Invite to your squad',
            empty: search
              ? `None of your friends match “${search}”.`
              : 'No friends to invite. Your friends are all in your squad, or add some friends first.',
          }}
          reloadKey={search}
          fetchPage={(page) => getInvitableFriends(search, page)}
          getNote={(friend) =>
            isInSquad(friend) ? { text: 'Already in a squad', tone: 'error' } : undefined
          }
          renderAction={(friend) =>
            // In a squad already: no button, just the red note under their username.
            isInSquad(friend) ? null : (
              <InviteFriendButton
                friend={friend}
                isSquadFull={isFull}
                onSquadFull={() => setSpotsLeft(0)}
                onUnavailable={() => setNowInSquad((ids) => new Set(ids).add(friend.user.id))}
              />
            )
          }
        />
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
});

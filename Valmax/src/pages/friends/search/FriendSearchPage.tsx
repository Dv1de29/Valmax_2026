import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useOpenUserProfile } from '@/hooks/use-open-user-profile';
import type { UserSearchResultApiResponse } from '@/services/api/api.types';
import { getSuggestedFriends } from '@/services/api/friends.api';
import { searchUsers } from '@/services/api/users.api';
import { asSinglePage, IconButton, SearchBar, UserListSection } from '@/ui-components';

import { RelationshipButton } from '../components/relationship-button';

const RESULT_LIMIT = 20;
const SUGGESTION_COUNT = 10;

const relationshipAction = (result: UserSearchResultApiResponse) => (
  // Keyed by relationship so a refreshed list resets the button's own state.
  <RelationshipButton key={result.relationship} user={result.user} initial={result.relationship} />
);

/**
 * Find people to add. Empty box → random suggestions; typing → matches by name or
 * `@username` (debounced). Pushed over the tabs from the Friends tab.
 */
export function FriendSearchPage() {
  const router = useRouter();
  const openProfile = useOpenUserProfile();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query.trim(), 300);

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing.two }]}>
      <View style={styles.searchRow}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          placeholder="Name or @username"
          autoFocus
        />
        <IconButton
          variant="filled"
          size={48}
          icon={(color) => <X color={color} size={22} />}
          accessibilityLabel="Close search"
          onPress={() => router.back()}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        {search ? (
          <UserListSection<UserSearchResultApiResponse>
            onPressUser={openProfile}
            key="results"
            strings={{ title: 'Results', empty: `No one matches “${search}”.` }}
            showCount={false}
            reloadKey={search}
            fetchPage={async () => asSinglePage(await searchUsers(search, RESULT_LIMIT))}
            renderAction={relationshipAction}
          />
        ) : (
          <UserListSection<UserSearchResultApiResponse>
            onPressUser={openProfile}
            key="suggestions"
            strings={{ title: 'Suggestions for you', empty: 'No suggestions right now.' }}
            showCount={false}
            fetchPage={async () => asSinglePage(await getSuggestedFriends(SUGGESTION_COUNT))}
            renderAction={relationshipAction}
          />
        )}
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
    gap: Spacing.four,
  },
});

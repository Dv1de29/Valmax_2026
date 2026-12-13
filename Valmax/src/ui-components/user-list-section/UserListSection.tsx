import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { apiErrorMessage } from '@/services/api/api-error';
import type { PageApiResponse, UserSummaryApiResponse } from '@/services/api/api.types';

import { USER_ROW_PADDING, UserRow, type UserRowNote } from '../user-row';

/** Anything with a person in it: friendships, requests, search results. */
type HasUser = { user: UserSummaryApiResponse };

export interface UserListSectionStrings {
  /** Shown as "{title} · {total}". */
  title: string;
  /** Shown inside the card when there's nobody. */
  empty: string;
  /** Link next to the title that loads the next page. Default "Show more". */
  showMore?: string;
}

/** Handed to `renderAction` so a row can change the list after its button is pressed. */
export interface UserListSectionActions {
  /** Drops this row (e.g. after Accept / Decline) and lowers the count. */
  removeItem: () => void;
  /** Reloads the section from the first page. */
  reload: () => void;
}

export interface UserListSectionProps<T extends HasUser> {
  strings: UserListSectionStrings;
  /** Loads one page (`page` starts at 0). Called on mount, on "Show more" and on reload. */
  fetchPage: (page: number) => Promise<PageApiResponse<T>>;
  /** Buttons on the right of each row. */
  renderAction?: (item: T, actions: UserListSectionActions) => ReactNode;
  /** Second line under the name; defaults to `@username`. */
  getSubtitle?: (item: T) => string | undefined;
  /** Third line, e.g. why the row's action isn't available (`tone: 'error'` for red). */
  getNote?: (item: T) => UserRowNote | undefined;
  /** Rows above the list inside the card (e.g. "Add a friend"). */
  header?: ReactNode;
  /** Change it to reload from the first page (e.g. after another section changed the data). */
  reloadKey?: unknown;
  /** Tapping a person (photo and names), e.g. to open their profile (`useOpenUserProfile`). */
  onPressUser?: (user: T['user']) => void;
  /** Render nothing at all while the list is empty (e.g. no pending requests). */
  hideWhenEmpty?: boolean;
  /** Show "· {total}" after the title. Default true. */
  showCount?: boolean;
}

type Status = 'loading' | 'ready' | 'error';

/**
 * A titled card listing people, one page at a time: the first page (up to the page size,
 * 10 by default) loads on mount, and "Show more" next to the title appends the next page.
 *
 * Generic over the item type: pass any `fetchPage` returning items with a `user`.
 *
 * @example
 * <UserListSection
 *   strings={{ title: 'Your friends', empty: 'No friends yet.' }}
 *   fetchPage={(page) => getFriends(page)}
 * />
 */
export function UserListSection<T extends HasUser>({
  strings,
  fetchPage,
  renderAction,
  getSubtitle,
  getNote,
  header,
  reloadKey,
  onPressUser,
  hideWhenEmpty = false,
  showCount = true,
}: UserListSectionProps<T>) {
  const colors = useColors();
  const [items, setItems] = useState<T[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Ignore answers to requests that were superseded (reload while a page was loading).
  const requestId = useRef(0);
  // Latest fetchPage without re-running the load effect when the parent re-renders.
  const fetchPageRef = useRef(fetchPage);
  useLayoutEffect(() => {
    fetchPageRef.current = fetchPage;
  });

  const reload = useCallback(async () => {
    const id = ++requestId.current;
    setStatus((current) => (current === 'ready' ? current : 'loading'));
    setError(null);
    try {
      const result = await fetchPageRef.current(0);
      if (id !== requestId.current) return;
      setItems(result.items);
      setTotalItems(result.totalItems);
      setHasMore(result.hasMore);
      setPage(0);
      setStatus('ready');
    } catch (cause) {
      if (id !== requestId.current) return;
      setError(apiErrorMessage(cause, "Couldn't load this list."));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload, reloadKey]);

  const showMore = async () => {
    const id = requestId.current;
    setIsLoadingMore(true);
    try {
      const result = await fetchPageRef.current(page + 1);
      if (id !== requestId.current) return;
      setItems((current) => {
        const seen = new Set(current.map((item) => item.user.id));
        return [...current, ...result.items.filter((item) => !seen.has(item.user.id))];
      });
      setTotalItems(result.totalItems);
      setHasMore(result.hasMore);
      setPage(page + 1);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load more."));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const removeItem = (userId: string) => {
    setItems((current) => current.filter((item) => item.user.id !== userId));
    setTotalItems((current) => Math.max(0, current - 1));
  };

  if (hideWhenEmpty && status !== 'error' && items.length === 0) {
    return null;
  }

  const title = showCount && status === 'ready' ? `${strings.title} · ${totalItems}` : strings.title;

  return (
    <View style={styles.section}>
      <View style={styles.titleRow}>
        <Text style={[Type.heading, styles.title, { color: colors.text.primary }]} accessibilityRole="header">
          {title}
        </Text>
        {hasMore ? (
          <Pressable
            accessibilityRole="button"
            disabled={isLoadingMore}
            onPress={showMore}
            hitSlop={Spacing.two}
            style={({ pressed }) => pressed && styles.pressed}>
            {isLoadingMore ? (
              <ActivityIndicator size="small" color={colors.text.interactive} />
            ) : (
              <Text style={[Type.button, styles.showMore, { color: colors.accent.text }]}>{strings.showMore ?? 'Show more'}</Text>
            )}
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
        {header}
        {status === 'loading' ? (
          <ActivityIndicator style={styles.placeholder} color={colors.text.secondary} />
        ) : status === 'error' ? (
          <Pressable accessibilityRole="button" onPress={() => void reload()} style={styles.placeholder}>
            <ThemedText type="small" themeColor="secondary" style={styles.centered}>
              {error} Tap to retry.
            </ThemedText>
          </Pressable>
        ) : (
          // Not scrollable: the page scrolls. Rows are capped by the page size anyway.
          <FlatList
            data={items}
            scrollEnabled={false}
            keyExtractor={(item) => item.user.id}
            renderItem={({ item }) => (
              <UserRow
                user={item.user}
                subtitle={getSubtitle?.(item)}
                note={getNote?.(item)}
                action={renderAction?.(item, { removeItem: () => removeItem(item.user.id), reload: () => void reload() })}
                onPress={onPressUser ? () => onPressUser(item.user) : undefined}
              />
            )}
            ItemSeparatorComponent={() => (
              <View style={[styles.divider, { backgroundColor: colors.border.default }]} />
            )}
            ListEmptyComponent={
              <ThemedText type="small" themeColor="secondary" style={[styles.placeholder, styles.centered]}>
                {strings.empty}
              </ThemedText>
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flexShrink: 1,
  },
  showMore: {
    fontSize: 14,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingVertical: Spacing.one,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: USER_ROW_PADDING,
  },
  placeholder: {
    paddingVertical: Spacing.four,
    paddingHorizontal: USER_ROW_PADDING,
  },
  centered: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.5,
  },
});

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { UserSummaryApiResponse } from '@/services/api/api.types';
import { Avatar } from '../avatar';

export const USER_ROW_PADDING = Spacing.three;
const AVATAR_SIZE = 48;

export interface UserRowNote {
  text: string;
  tone?: 'secondary' | 'error';
}

export interface UserRowProps {
  user: UserSummaryApiResponse;
  /** Second line; defaults to `@username`. */
  subtitle?: string;
  /** Third line, e.g. why an action isn't available. `error` shows it in the error color. */
  note?: UserRowNote;
  /** Buttons on the right (Accept, Add, ✕ …). */
  action?: ReactNode;
}

/** A person in a list: avatar, name, `@username`, an optional note, and actions on the right. */
export function UserRow({ user, subtitle, note, action }: UserRowProps) {
  const colors = useColors();

  return (
    <View style={styles.row}>
      <Avatar name={user.displayName} imageUrl={user.avatarUrl} size={AVATAR_SIZE} />
      <View style={styles.text}>
        <ThemedText type="smallBold" style={styles.name} numberOfLines={1}>
          {user.displayName}
        </ThemedText>
        <ThemedText type="small" themeColor="secondary" numberOfLines={1}>
          {subtitle ?? `@${user.username}`}
        </ThemedText>
        {note ? (
          <ThemedText
            type="small"
            numberOfLines={2}
            style={{ color: note.tone === 'error' ? colors.negative.solid : colors.text.secondary }}>
            {note.text}
          </ThemedText>
        ) : null}
      </View>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: USER_ROW_PADDING,
    paddingVertical: Spacing.two + Spacing.one,
  },
  text: {
    flex: 1,
    gap: Spacing.half,
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});

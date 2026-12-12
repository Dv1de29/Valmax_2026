import { X } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import type { SquadInviteApiResponse } from '@/services/api/api.types';
import { Avatar, IconButton, RowButton } from '@/ui-components';

export interface SquadInviteRowProps {
  invite: SquadInviteApiResponse;
  onAccept: () => Promise<void>;
  onDecline: () => Promise<void>;
}

/** A pending squad invite: who invited me to which squad, with ✕ (decline) and Accept. */
export function SquadInviteRow({ invite, onAccept, onDecline }: SquadInviteRowProps) {
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null);

  const run = async (kind: 'accept' | 'decline') => {
    setBusy(kind);
    try {
      await (kind === 'accept' ? onAccept() : onDecline());
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.row}>
      <Avatar name={invite.invitedBy.displayName} imageUrl={invite.invitedBy.avatarUrl} size={44} />
      <View style={styles.text}>
        <ThemedText type="smallBold" style={styles.name} numberOfLines={1}>
          {invite.squadName}
        </ThemedText>
        <ThemedText type="small" themeColor="secondary" numberOfLines={1}>
          @{invite.invitedBy.username} · {invite.memberCount}/{invite.maxMembers} members
        </ThemedText>
      </View>
      <IconButton
        variant="filled"
        size={36}
        disabled={busy !== null}
        icon={(color) => <X color={color} size={18} />}
        accessibilityLabel={`Decline the invite to ${invite.squadName}`}
        onPress={() => run('decline')}
      />
      <RowButton isLoading={busy === 'accept'} disabled={busy !== null} onPress={() => run('accept')}>
        Accept
      </RowButton>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  text: {
    flex: 1,
    gap: Spacing.half,
    marginLeft: Spacing.one,
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
  },
});

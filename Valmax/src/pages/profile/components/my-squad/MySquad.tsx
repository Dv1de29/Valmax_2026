import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { SquadApiResponse, SquadInviteApiResponse, UserSummaryApiResponse } from '@/services/api/api.types';
import { ElevatedButton } from '@/ui-components';
import { activeTier, formatMultiplier } from '@/utils/squad-multiplier';

import { SquadExitButtons } from '../squad-exit-buttons';
import { MultiplierTiers } from '../multiplier-tiers';
import { SquadInviteButton } from '../squad-invite-button';
import { SquadInviteRow } from '../squad-invite-row';
import { SquadList } from '../squad-list';

export interface MySquadProps {
  squad: SquadApiResponse | null;
  /** Invites waiting for my answer; shown while I'm not in a squad. */
  invites: SquadInviteApiResponse[];
  status: 'loading' | 'ready' | 'error';
  error?: string | null;
  myUserId: string;
  onRetry: () => void;
  /** Kick was pressed on `user`; passed down only when I lead the squad. */
  onKick: (user: UserSummaryApiResponse) => void;
  /** "Invite from friends" was pressed (only possible while the squad has room). */
  onInvite: () => void;
  /** "Leave squad" was pressed (any member, the leader included). */
  onLeave: () => void;
  /** "Delete squad" was pressed; the button is shown only to the leader. */
  onDelete: () => void;
  /** "Create squad" was pressed (only shown while I'm not in a squad). */
  onCreate: () => void;
  /** "Join with code" was pressed (only shown while I'm not in a squad). */
  onJoinWithCode: () => void;
  onAcceptInvite: (inviteId: string) => Promise<void>;
  onDeclineInvite: (inviteId: string) => Promise<void>;
}

/**
 * The Profile page's squad card: "YOUR SQUAD · 4/6", the name, the current XP multiplier,
 * the members (`SquadList`), an invite button, the multiplier table, Leave squad and (leader) Delete squad. Not in a squad: a
 * "No squad yet" title, Create squad / Join with code buttons and the pending squad invites (Accept / Decline).
 */
export function MySquad({
  squad,
  invites,
  status,
  error,
  myUserId,
  onRetry,
  onKick,
  onInvite,
  onLeave,
  onDelete,
  onCreate,
  onJoinWithCode,
  onAcceptInvite,
  onDeclineInvite,
}: MySquadProps) {
  const colors = useColors();
  const cardStyle = [styles.card, { backgroundColor: colors.surface.top, borderColor: colors.border.default }];

  if (status === 'loading') {
    return (
      <View style={cardStyle}>
        <ActivityIndicator color={colors.text.secondary} />
      </View>
    );
  }
  if (status === 'error') {
    return (
      <Pressable accessibilityRole="button" onPress={onRetry} style={cardStyle}>
        <ThemedText type="small" themeColor="secondary" style={styles.centered}>
          {error ?? "Couldn't load your squad."} Tap to retry.
        </ThemedText>
      </Pressable>
    );
  }
  if (!squad) {
    return (
      <View style={cardStyle}>
        <View style={styles.titleBlock}>
          <ThemedText type="smallBold" themeColor="secondary" style={styles.label}>
            YOUR SQUAD
          </ThemedText>
          <ThemedText style={styles.name}>No squad yet</ThemedText>
        </View>
        <ThemedText themeColor="secondary">
          {invites.length > 0
            ? 'Create your own squad or accept an invite to team up and earn an XP multiplier.'
            : 'Create a squad and invite friends to team up and earn an XP multiplier.'}
        </ThemedText>
        <View style={styles.buttons}>
          <View style={styles.button}>
            <ElevatedButton isFullWidth onPress={onCreate}>
              Create squad
            </ElevatedButton>
          </View>
          <View style={styles.button}>
            <ElevatedButton variant="flat" isFullWidth onPress={onJoinWithCode}>
              Join with code
            </ElevatedButton>
          </View>
        </View>
        {invites.length > 0 ? (
          <View>
            <ThemedText type="smallBold" style={styles.invitesTitle}>
              Squad invites · {invites.length}
            </ThemedText>
            {invites.map((invite) => (
              <SquadInviteRow
                key={invite.id}
                invite={invite}
                onAccept={() => onAcceptInvite(invite.id)}
                onDecline={() => onDeclineInvite(invite.id)}
              />
            ))}
          </View>
        ) : null}
      </View>
    );
  }

  const memberCount = squad.members.length;
  const tier = activeTier(squad.multiplierTiers, memberCount);
  const amLeader = squad.leader.id === myUserId;

  return (
    <View style={cardStyle}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <ThemedText type="smallBold" themeColor="secondary" style={styles.label}>
            YOUR SQUAD · {memberCount}/{squad.maxMembers}
          </ThemedText>
          <ThemedText style={styles.name} numberOfLines={1}>
            {squad.name}
          </ThemedText>
        </View>
        <View style={styles.multiplierBlock}>
          <ThemedText style={[styles.multiplier, { color: colors.accent.solid }]}>
            {formatMultiplier(tier?.multiplier ?? 1)}
          </ThemedText>
          <ThemedText type="small" themeColor="secondary">
            XP multiplier
          </ThemedText>
        </View>
      </View>

      <SquadList members={squad.members} myUserId={myUserId} onKick={amLeader ? onKick : undefined} />

      <SquadInviteButton onPress={onInvite} isSquadFull={memberCount >= squad.maxMembers} />

      <MultiplierTiers tiers={squad.multiplierTiers} active={tier} />

      <SquadExitButtons onLeave={onLeave} onDelete={amLeader ? onDelete : undefined} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  titleBlock: {
    flex: 1,
    gap: Spacing.one,
  },
  label: {
    letterSpacing: 0.5,
  },
  name: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: 700,
  },
  multiplierBlock: {
    alignItems: 'flex-end',
  },
  multiplier: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: 800,
  },
  centered: {
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  button: {
    flex: 1,
  },
  invitesTitle: {
    marginTop: Spacing.two,
  },
});

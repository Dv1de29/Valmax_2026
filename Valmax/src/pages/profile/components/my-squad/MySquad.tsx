import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { SquadApiResponse, SquadInviteApiResponse, UserSummaryApiResponse } from '@/services/api/api.types';

import { activeTier, formatMultiplier } from '@/utils/squad-multiplier';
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
  onAcceptInvite: (inviteId: string) => Promise<void>;
  onDeclineInvite: (inviteId: string) => Promise<void>;
}

/**
 * The Profile page's squad card: "YOUR SQUAD · 4/6", the name, the current XP multiplier,
 * the members (`SquadList`), an invite button and the multiplier table. Not in a squad: the
 * pending squad invites, each with Accept / Decline.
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
  onAcceptInvite,
  onDeclineInvite,
}: MySquadProps) {
  const colors = useColors();
  const cardStyle = [styles.card, { backgroundColor: colors.surface.selected }];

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
        <ThemedText type="smallBold" themeColor="secondary" style={styles.label}>
          YOUR SQUAD
        </ThemedText>
        <ThemedText themeColor="secondary">
          {invites.length > 0
            ? "You're not in a squad yet. Accept an invite to team up and earn an XP multiplier."
            : "You're not in a squad yet. Team up with friends to earn an XP multiplier."}
        </ThemedText>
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
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 24,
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
  invitesTitle: {
    marginTop: Spacing.two,
  },
});

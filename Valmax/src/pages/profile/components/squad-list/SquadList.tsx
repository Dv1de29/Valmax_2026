import { FlatList } from 'react-native';

import { useOpenUserProfile } from '@/hooks/use-open-user-profile';
import type { SquadMemberApiResponse, UserSummaryApiResponse } from '@/services/api/api.types';

import { SquadMemberRow } from '../squad-member-row';

export interface SquadListProps {
  members: SquadMemberApiResponse[];
  myUserId: string;
  /** When I'm the leader: Kick was pressed on `user` (others get a Kick button). */
  onKick?: (user: UserSummaryApiResponse) => void;
}

/**
 * The squad's members, oldest first, one `SquadMemberRow` each (tap one to open their profile). Not scrollable:
 * it sits inside the Profile page's ScrollView (and a squad has at most 6 people).
 */
export function SquadList({ members, myUserId, onKick }: SquadListProps) {
  const openProfile = useOpenUserProfile();
  return (
    <FlatList
      data={members}
      scrollEnabled={false}
      keyExtractor={(member) => member.user.id}
      renderItem={({ item }) => {
        const isMe = item.user.id === myUserId;
        return (
          <SquadMemberRow
            member={item}
            isMe={isMe}
            onKick={onKick && !isMe ? () => onKick(item.user) : undefined}
            onPress={() => openProfile(item.user)}
          />
        );
      }}
    />
  );
}

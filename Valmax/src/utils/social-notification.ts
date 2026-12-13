import { ROUTES } from '@/navigation/routes';
import type { SocketEventApi } from '@/services/api/api.types';
import type { AppNotification } from '@/services/notifications/in-app-notifications';

/** The message for a friend or squad socket event; `null` for events that aren't notifications. */
export function socialNotificationFor(event: SocketEventApi): AppNotification | null {
  switch (event.type) {
    case 'FRIEND_REQUEST':
      return { title: 'New friend request', body: `${event.from.displayName} wants to be friends.`, href: ROUTES.friends };
    case 'FRIEND_REMOVED':
      return { title: 'Friend removed', body: `${event.by.displayName} removed you from their friends.`, href: ROUTES.friends };
    case 'SQUAD_INVITE':
      return {
        title: 'Squad invite',
        body: `${event.invite.invitedBy.displayName} invited you to ${event.invite.squadName}.`,
        href: ROUTES.profile,
      };
    case 'SQUAD_KICKED':
      return { title: 'Removed from squad', body: `${event.by.displayName} removed you from ${event.squadName}.`, href: ROUTES.profile };
    case 'SQUAD_DELETED':
      return { title: 'Squad deleted', body: `${event.by.displayName} deleted ${event.squadName}.`, href: ROUTES.profile };
    default:
      return null;
  }
}

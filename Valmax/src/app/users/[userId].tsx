import { useLocalSearchParams } from 'expo-router';

import { UserProfilePage } from '@/pages/user-profile/UserProfilePage';

/** `/users/<userId>`: a player's profile page. */
export default function UserProfileRoute() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  return <UserProfilePage userId={userId} />;
}

import { useLocalSearchParams } from 'expo-router';

import { StaffClaimPage } from '@/pages/tasks/activity/StaffClaimPage';

/** `/tasks/activity/claim/<code>`: what a player's activity QR opens (staff confirm it). */
export default function ActivityClaimRoute() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <StaffClaimPage code={code} />;
}

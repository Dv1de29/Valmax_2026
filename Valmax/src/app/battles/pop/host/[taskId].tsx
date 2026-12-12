import { useLocalSearchParams } from 'expo-router';

import { HostBattlePage } from '@/pages/battles/pop/HostBattlePage';

/** `/battles/pop/host/<taskId>`: host a battle of that variant and show my join QR. */
export default function HostBattleRoute() {
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  return <HostBattlePage taskId={taskId} />;
}

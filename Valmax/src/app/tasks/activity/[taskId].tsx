import { useLocalSearchParams } from 'expo-router';

import { ActivityQrPage } from '@/pages/tasks/activity/ActivityQrPage';

/** `/tasks/activity/<taskId>`: start an activity and show my QR for staff. */
export default function ActivityRoute() {
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  return <ActivityQrPage taskId={taskId} />;
}

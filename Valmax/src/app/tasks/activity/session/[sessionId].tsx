import { useLocalSearchParams } from 'expo-router';

import { ActivityResultPage } from '@/pages/tasks/activity/ActivityResultPage';

/** `/tasks/activity/session/<sessionId>`: my activity's result, opened by the TASK_COMPLETED socket event. */
export default function ActivityResultRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  return <ActivityResultPage sessionId={sessionId} />;
}

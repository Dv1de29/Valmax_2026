import { useLocalSearchParams } from 'expo-router';

import { HearingTaskPage } from '@/pages/tasks/hearing/HearingTaskPage';

/** `/tasks/hearing/<taskId>`: a hearing check (digits-in-noise test before and after the shows). */
export default function HearingTaskRoute() {
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  return <HearingTaskPage taskId={taskId} />;
}

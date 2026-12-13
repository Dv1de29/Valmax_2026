import { useLocalSearchParams } from 'expo-router';

import { TaskSuccessPage } from '@/pages/tasks/qr/TaskSuccessPage';

/** `/tasks/qr/<token>`: opened by a task QR's deep link (`valmax://tasks/qr/<token>`) or the in-app scanner. */
export default function TaskQrRoute() {
  const { token } = useLocalSearchParams<{ token: string }>();
  return <TaskSuccessPage token={token} />;
}

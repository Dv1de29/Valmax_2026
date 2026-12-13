import { useLocalSearchParams } from 'expo-router';

import { BeNibiruInstantViewer } from '@/pages/benibiru/BeNibiruInstantViewer';

export default function BeNibiruInstantRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <BeNibiruInstantViewer instantId={id} />;
}

import { useLocalSearchParams } from 'expo-router';

import { JoinBattlePage } from '@/pages/battles/pop/JoinBattlePage';

/** `/battles/pop/join/<code>`: what a hosted battle's QR opens: join it. */
export default function JoinBattleRoute() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <JoinBattlePage code={code} />;
}

import { useLocalSearchParams } from 'expo-router';

import { PopBattlePage } from '@/pages/battles/pop/PopBattlePage';

/** `/battles/pop/<battleId>`: the battle (countdown, bubble, result). */
export default function PopBattleRoute() {
  const { battleId } = useLocalSearchParams<{ battleId: string }>();
  return <PopBattlePage battleId={battleId} />;
}

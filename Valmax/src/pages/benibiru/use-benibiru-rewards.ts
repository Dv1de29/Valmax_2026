import { useCallback, useState } from 'react';

import { type ToastInput, useToast } from '@/components/toast/ToastProvider';
import { BENIBIRU_REWARDS } from '@/constants/benibiru';
import { useAppDispatch, useAppSelector } from '@/store';
import { selectClaimedRewardKeys } from '@/store/benibiru/benibiru.slice';
import { claimReward, type RewardOutcome } from '@/store/benibiru/benibiru.thunks';
import type { BeNibiruRewardType, MyInstant } from '@/store/benibiru/benibiru.types';
import { rewardKey } from '@/utils/benibiru-cycle';

export type RewardStatus = 'available' | 'pending' | 'claimed' | 'failed';

type Flags = Partial<Record<BeNibiruRewardType, boolean>>;

export function formatReward(type: BeNibiruRewardType): string {
  const { coins, xp } = BENIBIRU_REWARDS[type];
  return `+${coins} coins · +${xp} XP`;
}

const TITLES: Record<BeNibiruRewardType, Record<RewardOutcome['kind'], string>> = {
  CAPTURE: {
    credited: 'BeNibiru publicat pentru prieteni!',
    alreadyClaimed: 'BeNibiru publicat pentru prieteni',
    failed: 'BeNibiru publicat pentru prieteni',
  },
  SHARE: {
    credited: 'Bonus Social Media! 🎉',
    alreadyClaimed: 'Bonusul e deja primit',
    failed: 'Bonusul nu a fost adăugat',
  },
};

const ALREADY_CLAIMED: Record<BeNibiruRewardType, string> = {
  CAPTURE: 'Recompensa pentru această rundă a fost deja primită.',
  SHARE: 'Bonusul de share se primește o singură dată pe rundă.',
};

function rewardToast(type: BeNibiruRewardType, outcome: RewardOutcome): ToastInput {
  const title = TITLES[type][outcome.kind];
  switch (outcome.kind) {
    case 'credited':
      return { title, message: `+${outcome.coins} coins · +${outcome.xp} XP`, tone: 'reward' };
    case 'alreadyClaimed':
      return { title, message: ALREADY_CLAIMED[type], tone: 'info' };
    case 'failed':
      return { title, message: outcome.message, tone: 'info' };
  }
}

export function useBeNibiruRewards(instant: MyInstant) {
  const dispatch = useAppDispatch();
  const toast = useToast();
  const claimedKeys = useAppSelector(selectClaimedRewardKeys);
  const [pending, setPending] = useState<Flags>({});
  const [failed, setFailed] = useState<Flags>({});

  const statusOf = (type: BeNibiruRewardType): RewardStatus => {
    if (pending[type]) return 'pending';
    if (claimedKeys.includes(rewardKey(type, instant))) return 'claimed';
    return failed[type] ? 'failed' : 'available';
  };

  const claim = useCallback(
    async (type: BeNibiruRewardType) => {
      setPending((flags) => ({ ...flags, [type]: true }));
      setFailed((flags) => ({ ...flags, [type]: false }));
      const outcome = await dispatch(claimReward(type, instant));
      setPending((flags) => ({ ...flags, [type]: false }));
      if (outcome.kind === 'failed') setFailed((flags) => ({ ...flags, [type]: true }));
      toast(rewardToast(type, outcome));
    },
    [dispatch, instant, toast],
  );

  return {
    capture: statusOf('CAPTURE'),
    share: statusOf('SHARE'),
    claimCapture: useCallback(() => claim('CAPTURE'), [claim]),
    claimShare: useCallback(() => claim('SHARE'), [claim]),
  };
}

import { BENIBIRU_REWARDS } from '@/constants/benibiru';
import { ApiError, apiErrorMessage } from '@/services/api/api-error';
import { claimBeNibiruReward } from '@/services/api/benibiru.api';
import { rewardCycleId, rewardKey } from '@/utils/benibiru-cycle';

import type { AppThunk } from '..';
import { selectCurrentUser } from '../auth/auth.slice';
import { rewardClaimed, rewardReleased, selectClaimedRewardKeys } from './benibiru.slice';
import type { BeNibiruRewardType, MyInstant } from './benibiru.types';

export type RewardOutcome =
  | { kind: 'credited'; coins: number; xp: number }
  | { kind: 'alreadyClaimed' }
  | { kind: 'failed'; message: string };

function failureMessage(error: unknown): string {
  if (error instanceof ApiError && error.isNetworkError) return 'Serverul nu răspunde. Reîncearcă când ești online.';
  return apiErrorMessage(error, 'Nu am putut adăuga recompensa. Reîncearcă.');
}

export const claimReward =
  (type: BeNibiruRewardType, instant: MyInstant): AppThunk<Promise<RewardOutcome>> =>
  async (dispatch, getState) => {
    const key = rewardKey(type, instant);
    const state = getState();
    if (selectClaimedRewardKeys(state).includes(key)) return { kind: 'alreadyClaimed' };
    dispatch(rewardClaimed(key));
    if (!selectCurrentUser(state)) return { kind: 'credited', ...BENIBIRU_REWARDS[type] };
    try {
      const reward = await claimBeNibiruReward({ type, cycleId: rewardCycleId(instant), captureId: instant.id });
      return { kind: 'credited', coins: reward.coinsAwarded, xp: reward.xpAwarded };
    } catch (error) {
      if (error instanceof ApiError && error.code === 'reward_already_claimed') return { kind: 'alreadyClaimed' };
      dispatch(rewardReleased(key));
      return { kind: 'failed', message: failureMessage(error) };
    }
  };

import type { BeNibiruRewardApiResponse, ClaimBeNibiruRewardApiRequest } from './api.types';
import { postRequest } from './client';

export const claimBeNibiruReward = (request: ClaimBeNibiruRewardApiRequest): Promise<BeNibiruRewardApiResponse> =>
  postRequest<BeNibiruRewardApiResponse, ClaimBeNibiruRewardApiRequest>('/benibiru/rewards', request);

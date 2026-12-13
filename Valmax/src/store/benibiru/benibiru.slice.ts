import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { BeNibiruCycle, FriendInstant, MyInstant } from './benibiru.types';

export interface BeNibiruState {
  cycle: BeNibiruCycle | null;
  mine: MyInstant | null;
  friends: FriendInstant[];
  viewedIds: string[];
  claimedRewardKeys: string[];
}

const initialState: BeNibiruState = {
  cycle: null,
  mine: null,
  friends: [],
  viewedIds: [],
  claimedRewardKeys: [],
};

const benibiruSlice = createSlice({
  name: 'benibiru',
  initialState,
  reducers: {
    cycleStarted(state, action: PayloadAction<BeNibiruCycle>) {
      state.cycle = action.payload;
    },
    cycleDismissed(state) {
      if (state.cycle) state.cycle.dismissed = true;
    },
    instantPublished(state, action: PayloadAction<MyInstant>) {
      state.mine = action.payload;
      if (state.cycle && state.cycle.id === action.payload.cycleId) state.cycle.completedAt = action.payload.takenAt;
    },
    friendsSeeded(state, action: PayloadAction<FriendInstant[]>) {
      state.friends = action.payload;
    },
    instantViewed(state, action: PayloadAction<string>) {
      if (!state.viewedIds.includes(action.payload)) state.viewedIds.push(action.payload);
    },
    rewardClaimed(state, action: PayloadAction<string>) {
      if (!state.claimedRewardKeys.includes(action.payload)) state.claimedRewardKeys.push(action.payload);
    },
    rewardReleased(state, action: PayloadAction<string>) {
      state.claimedRewardKeys = state.claimedRewardKeys.filter((key) => key !== action.payload);
    },
    demoReset(state, action: PayloadAction<{ cycle: BeNibiruCycle; friends: FriendInstant[] }>) {
      state.cycle = action.payload.cycle;
      state.friends = action.payload.friends;
      state.mine = null;
      state.viewedIds = [];
      state.claimedRewardKeys = [];
    },
  },
  selectors: {
    selectBeNibiruCycle: (state) => state.cycle,
    selectMyInstant: (state) => state.mine,
    selectFriendInstants: (state) => state.friends,
    selectViewedInstantIds: (state) => state.viewedIds,
    selectClaimedRewardKeys: (state) => state.claimedRewardKeys,
    selectHasActiveInstant: (state) => state.mine !== null && state.mine.cycleId === (state.cycle?.id ?? null),
  },
});

export const {
  cycleStarted,
  cycleDismissed,
  instantPublished,
  friendsSeeded,
  instantViewed,
  rewardClaimed,
  rewardReleased,
  demoReset,
} = benibiruSlice.actions;
export const {
  selectBeNibiruCycle,
  selectMyInstant,
  selectFriendInstants,
  selectViewedInstantIds,
  selectClaimedRewardKeys,
  selectHasActiveInstant,
} = benibiruSlice.selectors;
export const benibiruReducer = benibiruSlice.reducer;

import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { UserApiResponse } from '@/services/api/api.types';

/**
 * - `unknown`: app just started, checking for a saved session (show nothing / splash)
 * - `signedIn` / `signedOut`: decides which route group the root stack shows
 */
export type AuthStatus = 'unknown' | 'signedIn' | 'signedOut';

/**
 * Who is signed in. Not persisted: tokens live in secure storage and the
 * profile is re-fetched on launch.
 *
 * SECURITY: never put tokens or passwords in Redux.
 */
export interface AuthState {
  status: AuthStatus;
  /** `null` while signed out, or signed in but the profile couldn't load (offline). */
  user: UserApiResponse | null;
}

const initialState: AuthState = {
  status: 'unknown',
  user: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<UserApiResponse | null>) {
      state.status = 'signedIn';
      state.user = action.payload;
    },
    signedOut(state) {
      state.status = 'signedOut';
      state.user = null;
    },
    /** The profile changed on the server (e.g. new photo); ignored if signed out meanwhile. */
    userUpdated(state, action: PayloadAction<UserApiResponse>) {
      if (state.status === 'signedIn') state.user = action.payload;
    },
  },
  selectors: {
    selectAuthStatus: (state) => state.status,
    selectIsSignedIn: (state) => state.status === 'signedIn',
    selectCurrentUser: (state) => state.user,
  },
});

export const { signedIn, signedOut, userUpdated } = authSlice.actions;
export const { selectAuthStatus, selectIsSignedIn, selectCurrentUser } = authSlice.selectors;
export const authReducer = authSlice.reducer;

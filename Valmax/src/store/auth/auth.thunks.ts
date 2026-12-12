import { ApiError } from '@/services/api/api-error';
import type { AuthApiResponse, LoginPayload, RegisterPayload } from '@/services/api/api.types';
import * as authApi from '@/services/api/auth.api';
import { getMe, type LocalImage, removeAvatar, uploadAvatar } from '@/services/api/users.api';
import { tokenStorage } from '@/services/auth/token-storage';
import type { AppThunk } from '@/store';

import { signedIn, signedOut, userUpdated } from './auth.slice';

/**
 * On launch: signed in if secure storage has tokens, then loads the profile.
 * Offline, the user stays signed in (profile `null`) so the app still opens.
 * If the tokens are rejected, the API client wipes them and `sessionExpired` signs out.
 */
export const restoreSession = (): AppThunk<Promise<void>> => async (dispatch) => {
  const tokens = await tokenStorage.load();
  if (!tokens) {
    dispatch(signedOut());
    return;
  }
  try {
    dispatch(signedIn(await getMe()));
  } catch (error) {
    if (error instanceof ApiError && error.isNetworkError) {
      dispatch(signedIn(null));
      return;
    }
    await tokenStorage.clear();
    dispatch(signedOut());
  }
};

/** Saves the tokens and marks the user signed in (the route guard then shows the tabs). */
const startSession =
  (session: AuthApiResponse): AppThunk<Promise<void>> =>
  async (dispatch) => {
    await tokenStorage.save({ accessToken: session.accessToken, refreshToken: session.refreshToken });
    dispatch(signedIn(session.user));
  };

/** Throws `ApiError` on failure, e.g. 401 `invalid_credentials`; show it with `apiErrorMessage`. */
export const logIn =
  (credentials: LoginPayload): AppThunk<Promise<void>> =>
  async (dispatch) => {
    await dispatch(startSession(await authApi.login(credentials)));
  };

/**
 * Creates the account and signs it in. Throws `ApiError` on failure: 409 `email_taken` /
 * `username_taken`, or 400 `validation_failed` with per-field messages.
 */
export const signUp =
  (payload: RegisterPayload): AppThunk<Promise<void>> =>
  async (dispatch) => {
    await dispatch(startSession(await authApi.register(payload)));
  };

/** Revokes the session on the server (best effort) and forgets it locally. */
export const logOut = (): AppThunk<Promise<void>> => async (dispatch) => {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (refreshToken) {
    // Offline or already revoked: still log out locally.
    await authApi.logout({ refreshToken }).catch(() => undefined);
  }
  await tokenStorage.clear();
  dispatch(signedOut());
};

/**
 * Dev only (Developer menu → Open main app): signed in with no tokens and no profile, like an offline session,
 * so the tab shell opens without the Spring backend. If a backend IS running, its first 401 signs you out
 * again (no refresh token): log in normally instead. Settings → Log out leaves it.
 */
export const startDemoSession = (): AppThunk => (dispatch) => {
  dispatch(signedIn(null));
};

/** The API client couldn't refresh the session (tokens already wiped). */
export const sessionExpired = (): AppThunk => (dispatch) => {
  dispatch(signedOut());
};

/** Uploads a new profile photo and updates the signed-in user. Throws `ApiError` on failure. */
export const changeAvatar =
  (image: LocalImage): AppThunk<Promise<void>> =>
  async (dispatch) => {
    dispatch(userUpdated(await uploadAvatar(image)));
  };

/** Removes the profile photo. Throws `ApiError` on failure. */
export const clearAvatar = (): AppThunk<Promise<void>> => async (dispatch) => {
  dispatch(userUpdated(await removeAvatar()));
};

import { combineReducers, configureStore, type ThunkAction, type UnknownAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import {
  createMigrate,
  FLUSH,
  type MigrationManifest,
  PAUSE,
  PERSIST,
  type PersistedState,
  persistReducer,
  persistStore,
  PURGE,
  REGISTER,
  REHYDRATE,
} from 'redux-persist';

import { authReducer } from './auth/auth.slice';
import { benibiruReducer } from './benibiru/benibiru.slice';
import { settingsReducer } from './settings/settings.slice';
import { reduxPersistStorage } from './storage';

const rootReducer = combineReducers({
  // Not in the persist whitelist below: rebuilt from secure storage on launch.
  auth: authReducer,
  settings: settingsReducer,
  benibiru: benibiruReducer,
});

const migrations: MigrationManifest = {
  2: (state: PersistedState) => {
    if (!state) return state;
    const next: Record<string, unknown> = { ...state };
    delete next.benibiru;
    return next as PersistedState;
  },
};

const persistedReducer = persistReducer(
  {
    key: 'root',
    version: 2,
    migrate: createMigrate(migrations),
    storage: reduxPersistStorage,
    // Slices saved on the device so they survive a restart. Add a slice's key here to persist it.
    // Keep secrets (tokens, passwords) out: AsyncStorage is not encrypted.
    whitelist: ['settings', 'benibiru'],
  },
  rootReducer,
);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      // redux-persist dispatches actions carrying functions; that's expected.
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;
export type AppThunk<ReturnType = void> = ThunkAction<ReturnType, RootState, unknown, UnknownAction>;

/** Typed hooks: use these in components instead of plain `useDispatch` / `useSelector`. */
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

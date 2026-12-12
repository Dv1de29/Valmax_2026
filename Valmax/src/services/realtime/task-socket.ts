import { AppState, type NativeEventSubscription } from 'react-native';

import type { SocketEventApi } from '@/services/api/api.types';
import { API_HOST } from '@/services/api/config';
import { getMe } from '@/services/api/users.api';
import { tokenStorage } from '@/services/auth/token-storage';

/**
 * The app's live connection to the backend (`/ws`, plain WebSocket, JSON messages). The server pushes
 * events such as `TASK_COMPLETED` (a staff member confirmed my activity).
 *
 * Protocol: on open the app sends `{ type: 'auth', token }`; the server answers `{ type: 'ready' }`, or
 * closes with 1008 if the token is rejected (usually expired: one API call refreshes it, then we retry).
 * Drops reconnect with backoff (1 s doubling to 30 s), and at once when the app returns to the foreground.
 * Sockets can miss events while down: screens waiting for one re-check the server on `onSocketReady`.
 *
 * Use through `useTaskSocket` (root layout); screens subscribe with `onSocketEvent` / `onSocketReady`.
 */

const SOCKET_URL = `${API_HOST.replace(/^http/, 'ws')}/ws`;
const FIRST_RETRY_MS = 1_000;
const MAX_RETRY_MS = 30_000;
const POLICY_VIOLATION = 1008;

type EventListener = (event: SocketEventApi) => void;
type ReadyListener = () => void;

let socket: WebSocket | null = null;
let wanted = false;
let retryMs = FIRST_RETRY_MS;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let appStateSubscription: NativeEventSubscription | null = null;
const eventListeners = new Set<EventListener>();
const readyListeners = new Set<ReadyListener>();

function log(message: string) {
  if (__DEV__) console.log(`[SOCKET]: ${message}`);
}

async function connect(): Promise<void> {
  const token = await tokenStorage.getAccessToken();
  if (!wanted || socket || !token) return;
  const ws = new WebSocket(SOCKET_URL);
  socket = ws;

  ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token }));
  ws.onmessage = (message) => {
    let event: { type?: string };
    try {
      event = JSON.parse(String(message.data));
    } catch {
      return;
    }
    if (event.type === 'ready') {
      log('connected');
      retryMs = FIRST_RETRY_MS;
      readyListeners.forEach((listener) => listener());
      return;
    }
    eventListeners.forEach((listener) => listener(event as SocketEventApi));
  };
  // An error is always followed by close, which handles the retry.
  ws.onerror = () => undefined;
  ws.onclose = (closed) => {
    if (socket === ws) socket = null;
    if (!wanted) return;
    log(`closed (${closed.code}), retrying`);
    if (closed.code === POLICY_VIOLATION) {
      // Token rejected, most likely expired: any API call refreshes it (see services/api/client.ts).
      void getMe()
        .catch(() => undefined)
        .finally(scheduleReconnect);
      return;
    }
    scheduleReconnect();
  };
}

function scheduleReconnect(): void {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void connect();
  }, retryMs);
  retryMs = Math.min(retryMs * 2, MAX_RETRY_MS);
}

/** Opens the connection (signed in). Safe to call again. */
export function startTaskSocket(): void {
  if (wanted) return;
  wanted = true;
  retryMs = FIRST_RETRY_MS;
  appStateSubscription = AppState.addEventListener('change', (state) => {
    // The OS often kills sockets in the background; come back connected without waiting for a retry.
    if (state === 'active' && wanted && !socket) {
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = null;
      retryMs = FIRST_RETRY_MS;
      void connect();
    }
  });
  void connect();
}

/** Closes it for good (signed out). */
export function stopTaskSocket(): void {
  wanted = false;
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  appStateSubscription?.remove();
  appStateSubscription = null;
  socket?.close();
  socket = null;
}

/** Calls `listener` for every server event; returns the unsubscribe function. */
export function onSocketEvent(listener: EventListener): () => void {
  eventListeners.add(listener);
  return () => eventListeners.delete(listener);
}

/** Calls `listener` each time the socket (re)connects, a moment events may have been missed. */
export function onSocketReady(listener: ReadyListener): () => void {
  readyListeners.add(listener);
  return () => readyListeners.delete(listener);
}

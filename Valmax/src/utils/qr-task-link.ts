import * as Linking from 'expo-linking';

/**
 * The link to put in a task's QR code, for the app that's running now: `exp://<dev-machine>:8081/--/tasks/qr/<token>`
 * in Expo Go (so the phone camera opens the project in Expo Go), `valmax://tasks/qr/<token>` in a dev or store
 * build. The backend's `link` is always the `valmax://` form because it can't know the Expo dev server's address.
 */
export function qrTaskLink(token: string): string {
  return Linking.createURL(`tasks/qr/${token}`);
}

/**
 * The task token in a scanned QR code, or `null` if it isn't a Valmax task QR. Accepts every form of the
 * link: `valmax://tasks/qr/<token>`, `exp://…/--/tasks/qr/<token>` (Expo Go) and `https://…/tasks/qr/<token>`.
 */
export function qrTaskTokenFrom(scanned: string): string | null {
  const match = /tasks\/qr\/([A-Za-z0-9_-]{16,64})(?:[/?#]|$)/.exec(scanned.trim());
  return match ? match[1] : null;
}

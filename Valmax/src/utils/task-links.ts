import * as Linking from 'expo-linking';

/**
 * Links in task QR codes, built for the app that's running now: `exp://<dev-machine>:8081/--/<path>` in
 * Expo Go (so the phone camera opens the project in Expo Go), `valmax://<path>` in a dev or store build.
 * The backend's `link` fields are always the `valmax://` form, since it can't know the Expo dev server.
 */

/** What a QR task's code holds: any player scans it to complete the task. */
export function qrTaskLink(token: string): string {
  return Linking.createURL(`tasks/qr/${token}`);
}

/** What a player's activity QR holds: staff of the task's organization scan it to confirm. */
export function activityClaimLink(claimCode: string): string {
  return Linking.createURL(`tasks/activity/claim/${claimCode}`);
}

export type ScannedTaskLink = { kind: 'qrTask'; token: string } | { kind: 'activityClaim'; code: string };

const CODE = '([A-Za-z0-9_-]{16,64})(?:[/?#]|$)';
const QR_TASK = new RegExp(`tasks/qr/${CODE}`);
const ACTIVITY_CLAIM = new RegExp(`tasks/activity/claim/${CODE}`);

/**
 * What a scanned QR is, or `null` if it isn't a Valmax task code. Accepts every form of the links:
 * `valmax://…`, `exp://…/--/…` (Expo Go) and `https://…`. The server still checks every code.
 */
export function parseTaskLink(scanned: string): ScannedTaskLink | null {
  const text = scanned.trim();
  const claim = ACTIVITY_CLAIM.exec(text);
  if (claim) return { kind: 'activityClaim', code: claim[1] };
  const qr = QR_TASK.exec(text);
  return qr ? { kind: 'qrTask', token: qr[1] } : null;
}

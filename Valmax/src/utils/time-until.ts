/** Time left until `iso` as `5h 12m` or `12m` (at least `1m`). */
export function formatTimeUntil(iso: string, now: Date = new Date()): string {
  const minutes = Math.max(1, Math.ceil((new Date(iso).getTime() - now.getTime()) / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

export const BENIBIRU = {
  triggerMinMs: 45_000,
  triggerMaxMs: 90_000,
  windowMs: 120_000,
  cooldownMs: 30 * 60_000,
  demoNotifyMs: 5_000,
  flipSettleMs: 600,
  cameraReadyTimeoutMs: 800,
  viewMs: 6_000,
  shareHandoffWaitMs: 800,
  shareMinAwayMs: 3_000,
} as const;

export const BENIBIRU_REWARDS = {
  CAPTURE: { coins: 50, xp: 100 },
  SHARE: { coins: 100, xp: 150 },
} as const;

export const BENIBIRU_COPY = {
  title: '⚡ TIME TO BeNibiru!',
  body: 'Ai 2 minute să faci poza față + spate pentru prietenii tăi din Nibiru!',
  badge: 'BeNibiru · VALMAX 2026',
  viewedTitle: 'Poza a fost văzută deja',
  viewedMessage: 'Instants dispar după prima vizualizare.',
  shareMessage: 'BeNibiru · VALMAX 2026 ⚡ Poza mea de la Nibiru!',
  shareCancelled: 'Distribuire anulată — distribuie poza pentru a primi bonusul!',
  shareCancelledAndroid: 'Distribuire anulată — alege o aplicație pentru a primi bonusul!',
} as const;

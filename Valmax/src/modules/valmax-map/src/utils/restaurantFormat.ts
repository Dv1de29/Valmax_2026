import type { PriceLevel } from '../data/restaurants';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatPriceLevel(level: PriceLevel): string {
  return '€'.repeat(level);
}

export function formatRating(average: number): string {
  return average > 0 ? average.toFixed(1) : '–';
}

export function formatLei(value: number): string {
  return `${value} lei`;
}

export function formatReviewAge(createdAt: number, now: number): string {
  const elapsed = Math.max(0, now - createdAt);
  if (elapsed < MINUTE) return 'acum';
  if (elapsed < HOUR) return `acum ${Math.floor(elapsed / MINUTE)} min`;
  if (elapsed < DAY) return `acum ${Math.floor(elapsed / HOUR)} h`;
  if (elapsed < 2 * DAY) return 'ieri';
  return `acum ${Math.floor(elapsed / DAY)} zile`;
}

export function reviewCountLabel(count: number): string {
  return count === 1 ? '1 recenzie' : `${count} recenzii`;
}

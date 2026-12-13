import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RESTAURANTS_UI } from '../config';
import { SEED_REVIEWS } from '../data/restaurantReviews';
import { RESTAURANTS, type Restaurant, type RestaurantReview } from '../data/restaurants';
import { STORAGE_KEYS, loadJson, saveJson } from '../services/progressStorage';
import { ratingStats, summarizeReviews, type RatingStats, type ReviewSummary } from '../utils/reviewSummaryAi';

export interface RestaurantInsight {
  restaurant: Restaurant;
  reviews: RestaurantReview[];
  stats: RatingStats;
  summary: ReviewSummary;
}

export interface RestaurantReviews {
  insights: RestaurantInsight[];
  byId: Record<string, RestaurantInsight>;
  updatingId: string | null;
  addReview: (restaurantId: string, rating: number, text: string) => void;
}

type UserReviews = Record<string, RestaurantReview[]>;

const MINUTE = 60_000;

function isReview(value: unknown): value is RestaurantReview {
  if (typeof value !== 'object' || value === null) return false;
  const review = value as Record<string, unknown>;
  return (
    typeof review.id === 'string' &&
    typeof review.author === 'string' &&
    typeof review.rating === 'number' &&
    typeof review.text === 'string' &&
    typeof review.createdAt === 'number'
  );
}

function isUserReviews(value: unknown): value is UserReviews {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value as Record<string, unknown>).every((list) => Array.isArray(list) && list.every(isReview))
  );
}

function seedReviews(restaurantId: string, seededAt: number): RestaurantReview[] {
  return (SEED_REVIEWS[restaurantId] ?? []).map((seed, index) => ({
    id: `${restaurantId}-seed-${index}`,
    author: seed.author,
    rating: seed.rating,
    text: seed.text,
    createdAt: seededAt - seed.minutesAgo * MINUTE,
    mine: false,
  }));
}

function mergeReviews(saved: UserReviews, current: UserReviews): UserReviews {
  const merged: UserReviews = { ...saved };
  Object.entries(current).forEach(([restaurantId, reviews]) => {
    const known = new Set((merged[restaurantId] ?? []).map((review) => review.id));
    merged[restaurantId] = [...reviews.filter((review) => !known.has(review.id)), ...(merged[restaurantId] ?? [])];
  });
  return merged;
}

export function useRestaurantReviews(): RestaurantReviews {
  const [seededAt] = useState(() => Date.now());
  const [userReviews, setUserReviews] = useState<UserReviews>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const loaded = useRef(false);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadJson(STORAGE_KEYS.restaurantReviews, isUserReviews).then((saved) => {
      if (cancelled) return;
      loaded.current = true;
      if (saved) setUserReviews((current) => mergeReviews(saved, current));
    });
    return () => {
      cancelled = true;
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, []);

  useEffect(() => {
    if (loaded.current) void saveJson(STORAGE_KEYS.restaurantReviews, userReviews);
  }, [userReviews]);

  const insights = useMemo(
    () =>
      RESTAURANTS.map((restaurant) => {
        const reviews = [...(userReviews[restaurant.id] ?? []), ...seedReviews(restaurant.id, seededAt)].sort((a, b) => b.createdAt - a.createdAt);
        return { restaurant, reviews, stats: ratingStats(reviews), summary: summarizeReviews(reviews) };
      }),
    [userReviews, seededAt],
  );
  const byId = useMemo(() => Object.fromEntries(insights.map((insight) => [insight.restaurant.id, insight])), [insights]);

  const addReview = useCallback((restaurantId: string, rating: number, text: string) => {
    const review: RestaurantReview = {
      id: `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      author: 'Tu',
      rating,
      text: text.trim(),
      createdAt: Date.now(),
      mine: true,
    };
    loaded.current = true;
    setUserReviews((current) => ({ ...current, [restaurantId]: [review, ...(current[restaurantId] ?? [])] }));
    setUpdatingId(restaurantId);
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => setUpdatingId(null), RESTAURANTS_UI.summaryRefreshMs);
  }, []);

  return { insights, byId, updatingId, addReview };
}

import { useEffect, useRef, useState } from 'react';
import type { AiChipTone, RemoteReviewSummary, ValmaxMapAi } from '../services/aiTypes';
import { aiRecentlyFailed, markAiFailure, markAiSuccess, withTimeout } from '../utils/aiCircuit';
import { formatPriceLevel } from '../utils/restaurantFormat';
import type { ReviewSummary } from '../utils/reviewSummaryAi';
import type { RestaurantInsight } from './useRestaurantReviews';

export type SummarySource = 'gemini' | 'local';

export interface DisplayChip {
  key: string;
  icon: string;
  label: string;
  tone: AiChipTone;
}

export interface DisplaySummary {
  sentence: string;
  chips: DisplayChip[];
  basedOn: number;
  source: SummarySource;
}

const REQUEST_TIMEOUT_MS = 8_000;
const MAX_REVIEWS = 40;
const TONE_ICON: Record<AiChipTone, string> = { positive: '✓', negative: '⚠', neutral: '•' };
const cache = new Map<string, RemoteReviewSummary>();

function hash(text: string): string {
  let value = 5381;
  for (let i = 0; i < text.length; i++) value = ((value << 5) + value + text.charCodeAt(i)) | 0;
  return (value >>> 0).toString(36);
}

export function summaryCacheKey(insight: RestaurantInsight): string {
  const latest = insight.reviews[0];
  return `${insight.restaurant.id}:${insight.reviews.length}:${hash(latest ? `${latest.id}|${latest.rating}|${latest.text}` : '')}`;
}

function isRemoteSummary(value: unknown): value is RemoteReviewSummary {
  if (typeof value !== 'object' || value === null) return false;
  const summary = value as Record<string, unknown>;
  return typeof summary.summary === 'string' && summary.summary.trim().length > 0 && Array.isArray(summary.chips);
}

function cleanRemote(value: unknown): RemoteReviewSummary | null {
  if (!isRemoteSummary(value)) return null;
  const chips = value.chips
    .filter((chip) => typeof chip?.label === 'string' && chip.label.trim().length > 0)
    .map((chip) => ({ label: chip.label.trim().slice(0, 28), tone: chip.tone === 'positive' || chip.tone === 'negative' ? chip.tone : ('neutral' as const) }))
    .slice(0, 4);
  return { summary: value.summary.trim().slice(0, 420), chips };
}

export function localDisplay(summary: ReviewSummary): DisplaySummary {
  return {
    sentence: summary.sentence,
    chips: summary.chips.map((chip) => ({ key: chip.aspect, icon: chip.icon, label: chip.label, tone: chip.tone })),
    basedOn: summary.basedOn,
    source: 'local',
  };
}

function remoteDisplay(remote: RemoteReviewSummary, basedOn: number): DisplaySummary {
  return {
    sentence: remote.summary,
    chips: remote.chips.map((chip, index) => ({ key: `${index}-${chip.label}`, icon: TONE_ICON[chip.tone], label: chip.label, tone: chip.tone })),
    basedOn,
    source: 'gemini',
  };
}

type Outcome = { key: string; remote: RemoteReviewSummary | null };

export function useRemoteReviewSummary(insight: RestaurantInsight, ai: ValmaxMapAi | undefined): { summary: DisplaySummary; loading: boolean } {
  const key = summaryCacheKey(insight);
  const insightRef = useRef(insight);
  useEffect(() => {
    insightRef.current = insight;
  });
  const [outcome, setOutcome] = useState<Outcome | null>(() => {
    const hit = ai ? cache.get(key) : undefined;
    return hit ? { key, remote: hit } : null;
  });

  useEffect(() => {
    if (!ai) return;
    const hit = cache.get(key);
    if (hit) {
      setOutcome({ key, remote: hit });
      return;
    }
    if (aiRecentlyFailed()) {
      setOutcome({ key, remote: null });
      return;
    }
    let cancelled = false;
    const { restaurant, reviews } = insightRef.current;
    withTimeout(
      ai.summarizeRestaurant({
        restaurantName: restaurant.name,
        category: restaurant.category,
        priceLevel: formatPriceLevel(restaurant.priceLevel),
        reviews: reviews.slice(0, MAX_REVIEWS).map((review) => ({ author: review.author, rating: review.rating, text: review.text })),
      }),
      REQUEST_TIMEOUT_MS,
    )
      .then((raw) => {
        const remote = cleanRemote(raw);
        if (remote) {
          cache.set(key, remote);
          markAiSuccess();
        } else {
          markAiFailure();
        }
        if (!cancelled) setOutcome({ key, remote });
      })
      .catch(() => {
        markAiFailure();
        if (!cancelled) setOutcome({ key, remote: null });
      });
    return () => {
      cancelled = true;
    };
  }, [ai, key]);

  const current = outcome && outcome.key === key ? outcome : null;
  return {
    summary: current?.remote ? remoteDisplay(current.remote, insight.reviews.length) : localDisplay(insight.summary),
    loading: Boolean(ai) && current === null,
  };
}

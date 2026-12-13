import type { MapModel } from '../data/pins';
import { fallbackLineup } from '../data/fallbackLineup';
import type { RestaurantInsight } from '../hooks/useRestaurantReviews';
import type { Point } from '../logic/geometry';
import type { ConciergeContext, ConciergeLineupItem, HostConciergeContext, HostLineupItem } from '../services/aiTypes';
import { shortName } from '../theme';
import type { FestivalTaskDto, SecretDropDto } from '../types';
import { metersBetweenPx } from '../utils/gpsCalibration';
import { formatPriceLevel } from '../utils/restaurantFormat';
import type { ReviewSummary } from '../utils/reviewSummaryAi';
import { foldText } from '../utils/textFold';

export interface ConciergeSources {
  model: MapModel;
  insights: RestaurantInsight[];
  drops: SecretDropDto[];
  tasks: FestivalTaskDto[];
  player: Point;
  discoveredPercent: number;
  xp: number;
  host?: HostConciergeContext;
  now: number;
}

const MINUTE = 60_000;
const WALK_METERS_PER_MIN = 75;
const LINEUP_PAST_MIN = -45;
const LINEUP_AHEAD_MIN = 12 * 60;
const LIMITS = { restaurants: 8, drops: 6, quests: 10, lineup: 6 } as const;
const STAGE_PIN = { arena: 'A', central: 'B', beraria: 'C', fool: 'D' } as const;

const pad = (value: number) => String(value).padStart(2, '0');
const round1 = (value: number) => Math.round(value * 10) / 10;

export function clockTime(at: number): string {
  const date = new Date(at);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function stagePinId(stage: string): string {
  const folded = foldText(stage);
  if (/(main|arena)/.test(folded)) return STAGE_PIN.arena;
  if (/(fool|comedy|stand)/.test(folded)) return STAGE_PIN.fool;
  if (/(berari|beer|ursus)/.test(folded)) return STAGE_PIN.beraria;
  return STAGE_PIN.central;
}

function queueOf(summary: ReviewSummary): 'short' | 'long' | 'unknown' {
  const wait = summary.chips.find((chip) => chip.aspect === 'wait');
  if (!wait) return 'unknown';
  return wait.tone === 'positive' ? 'short' : 'long';
}

function upcomingLineup(host: HostConciergeContext | undefined, now: number): HostLineupItem[] {
  const fresh = (host?.lineup ?? []).filter((item) => {
    const minutes = (Date.parse(item.startsAt) - now) / MINUTE;
    return minutes >= LINEUP_PAST_MIN && minutes <= LINEUP_AHEAD_MIN;
  });
  return fresh.length > 0 ? fresh : fallbackLineup(now);
}

export function buildConciergeContext({ model, insights, drops, tasks, player, discoveredPercent, xp, host, now }: ConciergeSources): ConciergeContext {
  const walk = (target: Point) => Math.max(1, Math.round(metersBetweenPx(player, target) / WALK_METERS_PER_MIN));
  const fromPercent = (x: number, y: number): Point => ({ x: (x / 100) * model.width, y: (y / 100) * model.height });
  const byWalk = <T extends { walkMin: number }>(a: T, b: T) => a.walkMin - b.walkMin;

  const restaurants = insights
    .map(({ restaurant, stats, summary }) => ({
      id: restaurant.id,
      name: restaurant.name,
      category: restaurant.category,
      priceLevel: formatPriceLevel(restaurant.priceLevel),
      rating: round1(stats.average),
      reviewCount: stats.count,
      summary: summary.sentence,
      queue: queueOf(summary),
      x: restaurant.xPercent,
      y: restaurant.yPercent,
      walkMin: walk(fromPercent(restaurant.xPercent, restaurant.yPercent)),
    }))
    .sort(byWalk)
    .slice(0, LIMITS.restaurants);

  const activeDrops = drops
    .filter((drop) => drop.status === 'ACTIVE')
    .map((drop) => ({
      id: drop.id,
      name: drop.areaName,
      rewardXp: drop.rewardXp,
      multiplier: drop.multiplier,
      perk: drop.perk,
      x: drop.xPercent,
      y: drop.yPercent,
      walkMin: walk(fromPercent(drop.xPercent, drop.yPercent)),
    }))
    .sort(byWalk)
    .slice(0, LIMITS.drops);

  const openQuests = tasks
    .filter((task) => task.status !== 'COMPLETED')
    .flatMap((task) => {
      const pin = model.pinById[task.pinId];
      if (!pin) return [];
      return [{ id: task.id, name: task.title, place: shortName(pin, 28), xp: task.xp, x: pin.xPercent, y: pin.yPercent, walkMin: walk({ x: pin.groundX, y: pin.groundY }) }];
    })
    .sort(byWalk)
    .slice(0, LIMITS.quests);

  const lineup = upcomingLineup(host, now)
    .flatMap((item): ConciergeLineupItem[] => {
      const pinId = stagePinId(item.stage);
      const pin = model.pinById[pinId];
      if (!pin) return [];
      const start = Date.parse(item.startsAt);
      return [
        {
          id: `set-${item.id}`,
          artist: item.artist,
          genre: item.genre,
          stage: pinId === STAGE_PIN.arena ? 'Nibiru Arena' : item.stage,
          startsAt: clockTime(start),
          minutesUntil: Math.round((start - now) / MINUTE),
          x: pin.xPercent,
          y: pin.yPercent,
          walkMin: walk({ x: pin.groundX, y: pin.groundY }),
        },
      ];
    })
    .sort((a, b) => a.minutesUntil - b.minutesUntil)
    .slice(0, LIMITS.lineup);

  return {
    currentTime: clockTime(now),
    playerPos: { x: round1((100 * player.x) / model.width), y: round1((100 * player.y) / model.height) },
    discoveredPct: round1(discoveredPercent),
    xp: Math.round(xp),
    coins: host?.coins ?? null,
    restaurants,
    activeDrops,
    openQuests,
    lineup,
  };
}

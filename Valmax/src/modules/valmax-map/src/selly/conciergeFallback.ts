import type { ConciergeContext, ConciergeDrop, ConciergeLineupItem, ConciergeQuest, ConciergeResponse, ConciergeRestaurant, ConciergeStop } from '../services/aiTypes';
import { formatRating } from '../utils/restaurantFormat';
import { foldText } from '../utils/textFold';
import { contextStops } from './conciergeStops';

const FOOD = /(manan|foame|mancare|restaurant|burger|pizza|coad|cina|pranz|gustare|desert)/;
const XP = /(xp|quest|drop|pachet|misiun|puncte|recompens)/;
const SHOW = /(concert|scen|arena|show|set|stand|fool|artist|muzic|party)/;
const QUEUE = /coad/;
const MUSIC = /(concert|muzic|dj|party|arena)/;
const COMEDY = /(stand|comedy|fool|glum)/;
const MAX_STOPS = 3;
const BUDGET = /(\d+)\s*(?:de\s*)?min/;
const SOON_MIN = 180;

function rankRestaurants(restaurants: ConciergeRestaurant[], avoidQueue: boolean): ConciergeRestaurant[] {
  const queueWeight = avoidQueue ? 3 : 1.5;
  const score = (r: ConciergeRestaurant) =>
    r.rating * 2 + (r.queue === 'short' ? queueWeight : r.queue === 'long' ? -queueWeight : 0) - r.walkMin * 0.1;
  return [...restaurants].sort((a, b) => score(b) - score(a));
}

function bestQuest(quests: ConciergeQuest[]): ConciergeQuest | undefined {
  return [...quests].sort((a, b) => b.xp / (b.walkMin + 2) - a.xp / (a.walkMin + 2))[0];
}

function nearestDrop(drops: ConciergeDrop[]): ConciergeDrop | undefined {
  return [...drops].sort((a, b) => a.walkMin - b.walkMin)[0];
}

function isComedy(set: ConciergeLineupItem): boolean {
  return COMEDY.test(foldText(`${set.genre} ${set.stage}`));
}

function pickSet(lineup: ConciergeLineupItem[], text: string, budget: number | null): ConciergeLineupItem | undefined {
  const upcoming = lineup.filter((set) => set.minutesUntil >= 0);
  const pool = upcoming.length > 0 ? upcoming : lineup;
  const wantsMusic = MUSIC.test(text);
  const wantsComedy = COMEDY.test(text);
  const matching = pool.filter((set) => (wantsComedy ? isComedy(set) : wantsMusic ? !isComedy(set) : true));
  const candidates = matching.length > 0 ? matching : pool;
  if (budget === null) return candidates[0];
  return [...candidates].sort((a, b) => Math.abs(a.minutesUntil - budget) - Math.abs(b.minutesUntil - budget))[0];
}

function foodLine(r: ConciergeRestaurant): string {
  return `${r.name} e alegerea mea: ${formatRating(r.rating)}★${r.queue === 'short' ? ', servire rapidă' : ''}, la ${r.walkMin} min de tine.`;
}

function dropLine(d: ConciergeDrop, after: boolean): string {
  return `${after ? 'Apoi prinde' : 'Prinde'} pachetul ascuns de la ${d.name}: +${d.rewardXp} XP${d.perk ? ` și ${d.perk}` : ''}.`;
}

function questLine(q: ConciergeQuest, after: boolean): string {
  return `${after ? 'Apoi fă' : 'Fă'} quest-ul „${q.name}” la ${q.place}: +${q.xp} XP.`;
}

function setLine(s: ConciergeLineupItem): string {
  const when = s.minutesUntil > 0 && s.minutesUntil <= SOON_MIN ? `, în ${s.minutesUntil} min` : s.minutesUntil <= 0 ? ', chiar acum' : '';
  return `${s.artist} urcă pe ${s.stage} la ${s.startsAt}${when}.`;
}

export function fallbackConcierge(message: string, context: ConciergeContext): ConciergeResponse {
  const text = foldText(message);
  const budgetMatch = BUDGET.exec(text);
  const budget = budgetMatch ? Number(budgetMatch[1]) : null;
  const wantsFood = FOOD.test(text);
  const wantsXp = XP.test(text);
  const wantsShow = SHOW.test(text) || budget !== null;
  const general = !wantsFood && !wantsXp && !wantsShow;
  const lookup = contextStops(context);
  const lines: string[] = [];
  const stops: ConciergeStop[] = [];
  const add = (id: string, line: string) => {
    const stop = lookup.get(id);
    if (!stop || stops.length >= MAX_STOPS || stops.some((existing) => existing.id === id)) return;
    stops.push(stop);
    lines.push(line);
  };

  if (wantsFood || general) {
    const [pick, runnerUp] = rankRestaurants(context.restaurants, QUEUE.test(text));
    if (pick) add(pick.id, foodLine(pick));
    if (runnerUp && wantsFood && !wantsXp && !wantsShow) add(runnerUp.id, `Alternativă: ${runnerUp.name}, ${formatRating(runnerUp.rating)}★, la ${runnerUp.walkMin} min.`);
  }
  if (wantsXp || general) {
    const drop = nearestDrop(context.activeDrops);
    const quest = bestQuest(context.openQuests);
    if (drop) add(drop.id, dropLine(drop, stops.length > 0));
    if (quest && (!drop || (!wantsFood && !wantsShow))) add(quest.id, questLine(quest, stops.length > 0));
  }
  if (wantsShow || general) {
    const set = pickSet(context.lineup, text, budget);
    if (set) add(set.id, setLine(set));
  }

  if (lines.length === 0) {
    return {
      reply: 'Momentan n-am date pentru asta, dar harta e plină de zone de descoperit. Întreabă-mă de mâncare, quest-uri sau concerte!',
      recommendations: [],
    };
  }
  const intro = budget !== null ? `Ai ${budget} de minute? Perfect, uite planul.` : 'Uite ce-ți recomand.';
  return { reply: [intro, ...lines].join(' '), recommendations: stops.slice(0, 3) };
}

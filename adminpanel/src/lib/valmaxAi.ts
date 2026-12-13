export type ChipTone = 'positive' | 'negative' | 'neutral';
export type StopType = 'restaurant' | 'quest' | 'drop' | 'landmark';

export interface SummaryReview {
  author: string;
  rating: number;
  text: string;
}

export interface RestaurantSummaryInput {
  restaurantName: string;
  category: string;
  priceLevel: string;
  reviews: SummaryReview[];
}

export interface RestaurantSummaryOutput {
  summary: string;
  chips: Array<{ label: string; tone: ChipTone }>;
}

export interface ConciergeTurn {
  role: 'user' | 'selly';
  text: string;
}

export interface ConciergeContextItem {
  id: string;
  name?: string;
  artist?: string;
  x: number;
  y: number;
  [key: string]: unknown;
}

export interface ConciergeContext {
  currentTime?: string;
  playerPos?: { x: number; y: number };
  discoveredPct?: number;
  xp?: number;
  coins?: number | null;
  restaurants: ConciergeContextItem[];
  activeDrops: ConciergeContextItem[];
  openQuests: ConciergeContextItem[];
  lineup: ConciergeContextItem[];
}

export interface ConciergeInput {
  message: string;
  history: ConciergeTurn[];
  context: ConciergeContext;
}

export interface ConciergeStop {
  id: string;
  type: StopType;
  name: string;
  subtitle: string;
  x: number;
  y: number;
}

export interface ConciergeOutput {
  reply: string;
  recommendations: ConciergeStop[];
}

const CHIP_TONES: readonly ChipTone[] = ['positive', 'negative', 'neutral'];
const STOP_TYPES: readonly StopType[] = ['restaurant', 'quest', 'drop', 'landmark'];
const MAX_REVIEWS = 40;
const MAX_CONTEXT_ITEMS = 25;
const MAX_HISTORY = 8;

export const RESTAURANT_SUMMARY_PROMPT = [
  'Ești motorul de rezumate al aplicației Valmax pentru locurile de mâncare din stațiunea NIBIRU.',
  'Scrii exact ca rezumatele de recenzii din Google Maps: 1–2 propoziții scurte și naturale, în limba română, cu diacritice.',
  'Sintetizezi doar ce spun recenziile despre gust și calitate, prețuri, porții, cozi și timp de așteptare, personal și atmosferă, cântărind cât de des apare fiecare lucru.',
  'Nu inventa nimic ce nu apare în recenzii, nu menționa numele recenzenților, nu folosi emoji și nu începe cu „Recenziile spun”.',
  'Adaugă 2–4 etichete scurte (1–3 cuvinte, ex. „Mâncare bună”, „Scump”, „Coadă seara”, „Servire rapidă”) cu tonul positive, negative sau neutral.',
].join(' ');

export const RESTAURANT_SUMMARY_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    chips: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { label: { type: 'STRING' }, tone: { type: 'STRING', enum: [...CHIP_TONES] } },
        required: ['label', 'tone'],
      },
    },
  },
  required: ['summary', 'chips'],
};

export const CONCIERGE_PROMPT = [
  'Ești Selly, co-pilotul AI energic și prietenos al aplicației Valmax pentru stațiunea NIBIRU, între Costinești și Tuzla.',
  'Răspunzi în română, natural și cu energie, în maximum 3 propoziții scurte.',
  'Folosești EXCLUSIV datele din CONTEXT: restaurante cu rating și rezumatul recenziilor, pachete ascunse active, quest-uri deschise, programul scenelor, poziția și progresul utilizatorului.',
  'Nu inventa niciodată locuri, prețuri, artiști, ore, quest-uri sau XP. Dacă nu ai date pentru ce se cere, spune sincer și propune ce există în context.',
  'Scena principală se numește mereu Nibiru Arena, niciodată Main Stage.',
  'Citează nume reale, ratingul cu ★, XP-ul și timpii: minutele de mers (walkMin) și ora seturilor (startsAt, minutesUntil).',
  'Alege 1–3 opriri concrete, în ordinea în care le-ar face utilizatorul, folosind doar id-uri din context: restaurants → restaurant, activeDrops → drop, openQuests → quest, lineup → landmark.',
  'Pentru fiecare oprire dă un subtitlu scurt de forma „4.6★ · 3 min” sau „+300 XP · 5 min” sau „Artist · 21:30”.',
].join(' ');

export const CONCIERGE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: { type: 'STRING' },
    recommendations: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          type: { type: 'STRING', enum: [...STOP_TYPES] },
          name: { type: 'STRING' },
          subtitle: { type: 'STRING' },
          x: { type: 'NUMBER' },
          y: { type: 'NUMBER' },
        },
        required: ['id', 'type', 'name', 'subtitle'],
      },
    },
  },
  required: ['reply', 'recommendations'],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function contextItems(value: unknown): ConciergeContextItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => isRecord(item) && typeof item.id === 'string' && Number.isFinite(item.x) && Number.isFinite(item.y))
    .slice(0, MAX_CONTEXT_ITEMS)
    .map((item) => ({ ...item, id: String(item.id), x: Number(item.x), y: Number(item.y) }));
}

export function parseRestaurantSummaryInput(body: unknown): RestaurantSummaryInput | null {
  if (!isRecord(body)) return null;
  const restaurantName = text(body.restaurantName, 80);
  const reviews = Array.isArray(body.reviews)
    ? body.reviews
        .filter(isRecord)
        .map((review) => ({
          author: text(review.author, 40),
          rating: Math.max(1, Math.min(5, Math.round(Number(review.rating) || 0))),
          text: text(review.text, 600),
        }))
        .filter((review) => review.text.length > 0)
        .slice(0, MAX_REVIEWS)
    : [];
  if (!restaurantName || reviews.length === 0) return null;
  return { restaurantName, category: text(body.category, 40), priceLevel: text(body.priceLevel, 4), reviews };
}

export function parseConciergeInput(body: unknown): ConciergeInput | null {
  if (!isRecord(body) || !isRecord(body.context)) return null;
  const message = text(body.message, 500);
  if (!message) return null;
  const history = Array.isArray(body.history)
    ? body.history
        .filter(isRecord)
        .map((turn): ConciergeTurn => ({ role: turn.role === 'selly' ? 'selly' : 'user', text: text(turn.text, 500) }))
        .filter((turn) => turn.text.length > 0)
        .slice(-MAX_HISTORY)
    : [];
  const raw = body.context;
  const context: ConciergeContext = {
    currentTime: text(raw.currentTime, 10),
    playerPos: isRecord(raw.playerPos) ? { x: Number(raw.playerPos.x) || 0, y: Number(raw.playerPos.y) || 0 } : undefined,
    discoveredPct: Number(raw.discoveredPct) || 0,
    xp: Number(raw.xp) || 0,
    coins: raw.coins === null ? null : Number(raw.coins) || 0,
    restaurants: contextItems(raw.restaurants),
    activeDrops: contextItems(raw.activeDrops),
    openQuests: contextItems(raw.openQuests),
    lineup: contextItems(raw.lineup),
  };
  return { message, history, context };
}

export function sanitizeRestaurantSummary(raw: unknown): RestaurantSummaryOutput | null {
  if (!isRecord(raw)) return null;
  const summary = text(raw.summary, 420);
  if (!summary) return null;
  const chips = Array.isArray(raw.chips)
    ? raw.chips
        .filter(isRecord)
        .map((chip) => ({ label: text(chip.label, 28), tone: CHIP_TONES.find((tone) => tone === chip.tone) ?? 'neutral' }))
        .filter((chip) => chip.label.length > 0)
        .slice(0, 4)
    : [];
  return { summary, chips };
}

export function sanitizeConcierge(raw: unknown, context: ConciergeContext): ConciergeOutput | null {
  if (!isRecord(raw)) return null;
  const reply = text(raw.reply, 600);
  if (!reply) return null;
  const known = new Map<string, { type: StopType; item: ConciergeContextItem }>();
  context.restaurants.forEach((item) => known.set(item.id, { type: 'restaurant', item }));
  context.activeDrops.forEach((item) => known.set(item.id, { type: 'drop', item }));
  context.openQuests.forEach((item) => known.set(item.id, { type: 'quest', item }));
  context.lineup.forEach((item) => known.set(item.id, { type: 'landmark', item }));
  const seen = new Set<string>();
  const recommendations = (Array.isArray(raw.recommendations) ? raw.recommendations : [])
    .filter(isRecord)
    .flatMap((stop): ConciergeStop[] => {
      const id = text(stop.id, 80);
      const match = known.get(id);
      if (!match || seen.has(id)) return [];
      seen.add(id);
      const fallbackName = text(match.item.name ?? match.item.artist, 80);
      return [
        {
          id,
          type: match.type,
          name: text(stop.name, 80) || fallbackName,
          subtitle: text(stop.subtitle, 80),
          x: match.item.x,
          y: match.item.y,
        },
      ];
    })
    .slice(0, 3);
  return { reply, recommendations };
}

export function restaurantSummaryContents(input: RestaurantSummaryInput) {
  return [{ role: 'user' as const, parts: [{ text: `RESTAURANT:\n${JSON.stringify(input)}` }] }];
}

export function conciergeContents(input: ConciergeInput) {
  const history = input.history.map((turn) => ({ role: turn.role === 'selly' ? ('model' as const) : ('user' as const), parts: [{ text: turn.text }] }));
  const latest = { role: 'user' as const, parts: [{ text: `CONTEXT:\n${JSON.stringify(input.context)}\n\nÎNTREBARE:\n${input.message}` }] };
  return [...history, latest];
}

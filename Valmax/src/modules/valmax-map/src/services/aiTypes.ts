export type AiChipTone = 'positive' | 'negative' | 'neutral';

export interface AiReviewInput {
  author: string;
  rating: number;
  text: string;
}

export interface RestaurantSummaryRequest {
  restaurantName: string;
  category: string;
  priceLevel: string;
  reviews: AiReviewInput[];
}

export interface RemoteReviewSummary {
  summary: string;
  chips: Array<{ label: string; tone: AiChipTone }>;
}

export type ConciergeStopType = 'restaurant' | 'quest' | 'drop' | 'landmark';

export interface ConciergeRestaurant {
  id: string;
  name: string;
  category: string;
  priceLevel: string;
  rating: number;
  reviewCount: number;
  summary: string;
  queue: 'short' | 'long' | 'unknown';
  x: number;
  y: number;
  walkMin: number;
}

export interface ConciergeDrop {
  id: string;
  name: string;
  rewardXp: number;
  multiplier: number;
  perk: string | null;
  x: number;
  y: number;
  walkMin: number;
}

export interface ConciergeQuest {
  id: string;
  name: string;
  place: string;
  xp: number;
  x: number;
  y: number;
  walkMin: number;
}

export interface ConciergeLineupItem {
  id: string;
  artist: string;
  genre: string;
  stage: string;
  startsAt: string;
  minutesUntil: number;
  x: number;
  y: number;
  walkMin: number;
}

export interface ConciergeContext {
  currentTime: string;
  playerPos: { x: number; y: number };
  discoveredPct: number;
  xp: number;
  coins: number | null;
  restaurants: ConciergeRestaurant[];
  activeDrops: ConciergeDrop[];
  openQuests: ConciergeQuest[];
  lineup: ConciergeLineupItem[];
}

export interface ConciergeTurn {
  role: 'user' | 'selly';
  text: string;
}

export interface ConciergeRequest {
  message: string;
  history: ConciergeTurn[];
  context: ConciergeContext;
}

export interface ConciergeStop {
  id: string;
  type: ConciergeStopType;
  name: string;
  subtitle: string;
  x: number;
  y: number;
}

export interface ConciergeResponse {
  reply: string;
  recommendations: ConciergeStop[];
}

export interface ValmaxMapAi {
  synthesizeSpeech?: (text: string) => Promise<string | null>;
  summarizeRestaurant: (request: RestaurantSummaryRequest) => Promise<RemoteReviewSummary>;
  askConcierge: (request: ConciergeRequest) => Promise<ConciergeResponse>;
}

export interface HostLineupItem {
  id: string;
  artist: string;
  genre: string;
  stage: string;
  startsAt: string;
}

export interface HostConciergeContext {
  coins: number | null;
  lineup: HostLineupItem[];
}

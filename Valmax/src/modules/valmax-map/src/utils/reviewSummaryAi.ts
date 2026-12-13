import {
  ASPECT_ORDER,
  CLAUSE_SPLIT,
  EVENING_PATTERN,
  LEXICON,
  MINUTES_PATTERN,
  MORNING_PATTERN,
  NEGATORS,
  SIZE_LARGE,
  SIZE_SMALL,
  STOCK_PATTERN,
  type AspectLexicon,
  type ReviewAspect,
} from './reviewLexicon';

export type { ReviewAspect };

export interface ReviewInput {
  rating: number;
  text: string;
}

export interface SummaryChip {
  aspect: ReviewAspect;
  icon: string;
  label: string;
  tone: 'positive' | 'negative';
}

export interface ReviewSummary {
  sentence: string;
  chips: SummaryChip[];
  basedOn: number;
}

export interface RatingStats {
  average: number;
  count: number;
  counts: number[];
}

interface AspectTally {
  weight: number;
  total: number;
  evening: number;
  morning: number;
}

interface RankedAspect {
  aspect: ReviewAspect;
  mentions: number;
  score: number;
  timeOfDay: '' | ' seara' | ' dimineața';
}

const NEGATION_WINDOW = 3;
const STRONG = 0.25;
const NO_CUE_WEIGHT = 0.5;
const MAX_CHIPS = 4;
const QUICK_MINUTES = 5;
const SLOW_MINUTES = 15;

const FOLD: Record<string, string> = { ă: 'a', â: 'a', î: 'i', ș: 's', ş: 's', ț: 't', ţ: 't', é: 'e', è: 'e', á: 'a', í: 'i', ó: 'o', ú: 'u', ü: 'u', ö: 'o' };

const POSITIVE_PHRASE: Record<ReviewAspect, (strength: number) => string> = {
  food: (strength) => (strength >= 0.75 ? 'mâncare foarte bună' : 'mâncare bună'),
  price: () => 'prețuri decente',
  portions: () => 'porții mari',
  wait: () => 'servire rapidă',
  service: () => 'personal amabil',
  vibe: () => 'atmosferă faină',
  stock: () => 'meniu mereu disponibil',
};

const NEGATIVE_PHRASE: Record<ReviewAspect, (timeOfDay: string) => string> = {
  food: () => 'gustul este mediu',
  price: () => 'prețurile sunt ridicate',
  portions: () => 'porțiile sunt mici',
  wait: (timeOfDay) => `se face coadă${timeOfDay}`,
  service: () => 'personalul nu este mereu amabil',
  vibe: () => 'locul este aglomerat',
  stock: () => 'unele preparate se termină devreme',
};

const MIXED_NOUN: Record<ReviewAspect, string> = {
  food: 'gust',
  price: 'prețuri',
  portions: 'porții',
  wait: 'timpul de așteptare',
  service: 'personal',
  vibe: 'atmosferă',
  stock: 'disponibilitatea meniului',
};

const POSITIVE_CHIP: Record<ReviewAspect, Omit<SummaryChip, 'aspect' | 'tone'>> = {
  food: { icon: '✓', label: 'Mâncare bună' },
  price: { icon: '✓', label: 'Prețuri ok' },
  portions: { icon: '✓', label: 'Porții mari' },
  wait: { icon: '⚡', label: 'Servire rapidă' },
  service: { icon: '✓', label: 'Personal amabil' },
  vibe: { icon: '✓', label: 'Atmosferă faină' },
  stock: { icon: '✓', label: 'Meniu complet' },
};

const NEGATIVE_CHIP: Record<ReviewAspect, Omit<SummaryChip, 'aspect' | 'tone'>> = {
  food: { icon: '⚠', label: 'Gust mediu' },
  price: { icon: '⚠', label: 'Scump' },
  portions: { icon: '⚠', label: 'Porții mici' },
  wait: { icon: '⏱', label: 'Coadă' },
  service: { icon: '⚠', label: 'Personal nepoliticos' },
  vibe: { icon: '⚠', label: 'Aglomerat' },
  stock: { icon: '⚠', label: 'Se termină devreme' },
};

function fold(text: string): string {
  return text.toLowerCase().replace(/[ăâîșşțţéèáíóúüö]/g, (char) => FOLD[char] ?? char);
}

function tokenize(clause: string): string[] {
  return clause.split(/[^a-z0-9]+/).filter(Boolean);
}

function tokenMatches(token: string | undefined, entry: string): boolean {
  if (token === undefined) return false;
  return entry.endsWith('*') ? token.startsWith(entry.slice(0, -1)) : token === entry;
}

function negated(tokens: string[], index: number): boolean {
  return tokens.slice(Math.max(0, index - NEGATION_WINDOW), index).some((token) => NEGATORS.has(token));
}

interface ClauseScan {
  detected: boolean;
  cues: number[];
}

function scanClause(tokens: string[], lexicon: AspectLexicon): ClauseScan {
  const consumed = new Set<number>();
  const cues: number[] = [];
  let detected = false;

  const phrases: [string[], number][] = [
    ...lexicon.positive.filter((entry) => entry.includes(' ')).map((entry): [string[], number] => [entry.split(' '), 1]),
    ...lexicon.negative.filter((entry) => entry.includes(' ')).map((entry): [string[], number] => [entry.split(' '), -1]),
    ...lexicon.detect.filter((entry) => entry.includes(' ')).map((entry): [string[], number] => [entry.split(' '), 0]),
  ];
  for (const [words, polarity] of phrases) {
    for (let start = 0; start + words.length <= tokens.length; start++) {
      const span = words.map((_, offset) => start + offset);
      if (span.some((index) => consumed.has(index)) || !words.every((word, offset) => tokenMatches(tokens[start + offset], word))) continue;
      span.forEach((index) => consumed.add(index));
      detected = true;
      if (polarity !== 0) cues.push(polarity);
    }
  }

  const words = (entries: readonly string[]) => entries.filter((entry) => !entry.includes(' '));
  tokens.forEach((token, index) => {
    if (consumed.has(index)) return;
    if (words(lexicon.detect).some((entry) => tokenMatches(token, entry))) detected = true;
    if (words(lexicon.positive).some((entry) => tokenMatches(token, entry))) cues.push(negated(tokens, index) ? -1 : 1);
    if (words(lexicon.negative).some((entry) => tokenMatches(token, entry))) cues.push(negated(tokens, index) ? 1 : -1);
  });
  return { detected, cues: detected ? cues : [] };
}

function clauseAspects(tokens: string[]): Map<ReviewAspect, number[]> {
  const found = new Map<ReviewAspect, number[]>();
  const joined = tokens.join(' ');
  (Object.keys(LEXICON) as Exclude<ReviewAspect, 'stock'>[]).forEach((aspect) => {
    const scan = scanClause(tokens, LEXICON[aspect]);
    if (scan.detected) found.set(aspect, scan.cues);
  });
  const price = found.get('price');
  if (price && !found.has('portions')) {
    tokens.forEach((token, index) => {
      const sign = negated(tokens, index) ? -1 : 1;
      if (SIZE_SMALL.has(token)) price.push(sign);
      if (SIZE_LARGE.has(token)) price.push(-sign);
    });
  }
  const minutes = MINUTES_PATTERN.exec(joined);
  if (minutes) {
    const cues = found.get('wait') ?? [];
    const value = Number(minutes[1]);
    if (value >= SLOW_MINUTES) cues.push(-1);
    if (value <= QUICK_MINUTES) cues.push(1);
    found.set('wait', cues);
  }
  if (STOCK_PATTERN.test(joined)) {
    found.set('stock', [-1]);
    found.delete('food');
  }
  return found;
}

function reviewPolarities(review: ReviewInput): Map<ReviewAspect, { polarity: number; weight: number }> {
  const explicit = new Map<ReviewAspect, number[]>();
  const mentioned = new Set<ReviewAspect>();
  fold(review.text)
    .split(CLAUSE_SPLIT)
    .map(tokenize)
    .filter((tokens) => tokens.length > 0)
    .forEach((tokens) => {
      clauseAspects(tokens).forEach((cues, aspect) => {
        mentioned.add(aspect);
        if (cues.length === 0) return;
        const sum = cues.reduce((total, cue) => total + cue, 0);
        explicit.set(aspect, [...(explicit.get(aspect) ?? []), Math.max(-1, Math.min(1, sum))]);
      });
    });
  const fallback = Math.max(-1, Math.min(1, (review.rating - 3) / 2));
  const result = new Map<ReviewAspect, { polarity: number; weight: number }>();
  mentioned.forEach((aspect) => {
    const values = explicit.get(aspect);
    result.set(
      aspect,
      values && values.length > 0
        ? { polarity: values.reduce((total, value) => total + value, 0) / values.length, weight: 1 }
        : { polarity: fallback, weight: NO_CUE_WEIGHT },
    );
  });
  return result;
}

function tallyReviews(reviews: ReviewInput[]): Map<ReviewAspect, AspectTally> {
  const tallies = new Map<ReviewAspect, AspectTally>();
  reviews.forEach((review) => {
    const text = fold(review.text);
    reviewPolarities(review).forEach(({ polarity, weight }, aspect) => {
      const tally = tallies.get(aspect) ?? { weight: 0, total: 0, evening: 0, morning: 0 };
      tally.weight += weight;
      tally.total += polarity * weight;
      if (EVENING_PATTERN.test(text)) tally.evening += weight;
      if (MORNING_PATTERN.test(text)) tally.morning += weight;
      tallies.set(aspect, tally);
    });
  });
  return tallies;
}

function rankAspects(reviews: ReviewInput[]): RankedAspect[] {
  const minMentions = Math.max(1, Math.ceil(reviews.length * 0.2));
  return [...tallyReviews(reviews).entries()]
    .filter(([, tally]) => tally.weight >= minMentions)
    .map(([aspect, tally]) => ({
      aspect,
      mentions: tally.weight,
      score: tally.total / tally.weight,
      timeOfDay: tally.evening > tally.weight / 2 ? (' seara' as const) : tally.morning > tally.weight / 2 ? (' dimineața' as const) : ('' as const),
    }))
    .sort(
      (a, b) =>
        b.mentions - a.mentions ||
        Math.abs(b.score) - Math.abs(a.score) ||
        ASPECT_ORDER.indexOf(a.aspect) - ASPECT_ORDER.indexOf(b.aspect),
    );
}

function joinPhrases(phrases: string[], connector = ' și '): string {
  return phrases.join(connector);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function composeSentence(ranked: RankedAspect[]): string {
  const positives = ranked.filter((item) => item.score >= STRONG).slice(0, 2);
  const negatives = ranked.filter((item) => item.score <= -STRONG).slice(0, 2);
  const mixed = ranked.find((item) => Math.abs(item.score) < STRONG);
  const good = positives.map((item) => POSITIVE_PHRASE[item.aspect](item.score));
  const bad = negatives.map((item) => NEGATIVE_PHRASE[item.aspect](item.timeOfDay));

  let first: string;
  if (good.length > 0 && bad.length > 0) first = `${capitalize(joinPhrases(good))}, ${bad.length > 1 ? 'însă' : 'dar'} ${joinPhrases(bad)}.`;
  else if (good.length > 0) first = `${capitalize(joinPhrases(good))}.`;
  else if (bad.length > 0) first = `${capitalize(joinPhrases(bad, ', iar '))}.`;
  else return 'Recenziile sunt încă prea puține sau prea scurte pentru un rezumat clar.';

  return mixed ? `${first} Părerile despre ${MIXED_NOUN[mixed.aspect]} sunt împărțite.` : first;
}

function composeChips(ranked: RankedAspect[]): SummaryChip[] {
  return ranked
    .filter((item) => Math.abs(item.score) >= STRONG)
    .slice(0, MAX_CHIPS)
    .map((item) => {
      const positive = item.score > 0;
      const chip = positive ? POSITIVE_CHIP[item.aspect] : NEGATIVE_CHIP[item.aspect];
      const label = !positive && item.aspect === 'wait' ? `${chip.label}${item.timeOfDay}` : chip.label;
      return { aspect: item.aspect, icon: chip.icon, label, tone: positive ? 'positive' : 'negative' };
    });
}

export function summarizeReviews(reviews: ReviewInput[]): ReviewSummary {
  const ranked = rankAspects(reviews);
  return { sentence: composeSentence(ranked), chips: composeChips(ranked), basedOn: reviews.length };
}

export function ratingStats(reviews: ReviewInput[]): RatingStats {
  const counts = [0, 0, 0, 0, 0];
  reviews.forEach((review) => {
    const stars = Math.max(1, Math.min(5, Math.round(review.rating)));
    counts[stars - 1] += 1;
  });
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return { average: reviews.length ? total / reviews.length : 0, count: reviews.length, counts };
}

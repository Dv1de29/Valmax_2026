export type ReviewAspect = 'food' | 'price' | 'portions' | 'wait' | 'service' | 'vibe' | 'stock';

export interface AspectLexicon {
  detect: readonly string[];
  positive: readonly string[];
  negative: readonly string[];
}

export const ASPECT_ORDER: readonly ReviewAspect[] = ['food', 'price', 'portions', 'wait', 'service', 'vibe', 'stock'];

export const LEXICON: Record<Exclude<ReviewAspect, 'stock'>, AspectLexicon> = {
  food: {
    detect: [
      'mancar*', 'gust*', 'calitat*', 'burger*', 'pizza*', 'margherita', 'diavola', 'taco*', 'quesadilla', 'nachos', 'ramen',
      'sushi', 'gyoza', 'gyros*', 'souvlaki', 'lipi*', 'cafea*', 'cafeaua', 'vaf*', 'waffle*', 'bowl*', 'poke', 'smoothie*',
      'gelato*', 'inghetat*', 'cannoli', 'desert*', 'carne*', 'cartof*', 'aluat*', 'sos', 'sosul', 'preparat*', 'ingredient*',
      'supa', 'taitei', 'food', 'taste*', 'tasty', 'delicious', 'proaspat*',
    ],
    positive: [
      'bun', 'buna', 'bune', 'buni', 'excelent*', 'delicio*', 'gustos*', 'gustoas*', 'perfect*', 'proaspat*', 'top', 'senzational*',
      'genial*', 'fain*', 'super', 'autentic*', 'crocant*', 'suculent*', 'savuros*', 'cremos*', 'intens*', 'spectaculos*', 'pufos*',
      'sanatos*', 'colorat*', 'tasty', 'great', 'amazing', 'fresh', 'best', 'delicious',
    ],
    negative: [
      'rece', 'fad', 'fada', 'mediu', 'medie', 'banal*', 'ars', 'arsa', 'uscat*', 'slab*', 'dezamag*', 'meh', 'average', 'cold', 'dry',
      'bland', 'crud', 'cruda', 'nu are gust', 'fara gust', 'prea iute', 'prea sarat', 'prea sarata',
    ],
  },
  price: {
    detect: ['pret*', 'scump*', 'ieftin*', 'bani', 'lei', 'cost*', 'price*', 'pricey', 'expensive', 'cheap', 'accesibil*', 'piperat*'],
    positive: ['ieftin*', 'accesibil*', 'decent*', 'corect*', 'rezonabil*', 'merita', 'cheap', 'affordable', 'worth', 'bun', 'buna', 'bune'],
    negative: ['scump*', 'piperat*', 'exagerat*', 'jaf', 'expensive', 'overpriced', 'ridicat*', 'prea mult', 'cam mult'],
  },
  portions: {
    detect: ['porti*', 'cantitat*', 'satul*', 'satios*', 'flamand*', 'portion*'],
    positive: ['mare', 'mari', 'generoas*', 'satul*', 'satios*', 'imens*', 'urias*', 'consistent*', 'bogat*', 'big', 'generous', 'huge'],
    negative: ['mic', 'mica', 'mici', 'putin*', 'flamand*', 'small', 'tiny'],
  },
  wait: {
    detect: ['coad*', 'astept*', 'rapid*', 'repede', 'lent*', 'incet*', 'durat*', 'dureaza', 'imediat', 'wait*', 'queue', 'fast', 'quick', 'slow', 'o ora'],
    positive: ['rapid*', 'repede', 'imediat', 'fast', 'quick', 'coada scurta', 'coada mica', 'fara coada', 'nu am asteptat', 'pe loc'],
    negative: ['coad*', 'lent*', 'incet*', 'dureaza', 'durat*', 'slow', 'coada mare', 'coada lunga', 'asteptat mult', 'stat mult', 'o ora'],
  },
  service: {
    detect: [
      'personal*', 'staff', 'serv*', 'vanzat*', 'casier*', 'barista', 'baiet*', 'fete', 'fetele', 'echip*', 'amabil*', 'politicos*',
      'prietenos*', 'prietenoas*', 'zambit*', 'morocan*', 'tejghea',
    ],
    positive: ['amabil*', 'zambit*', 'prietenos*', 'prietenoas*', 'politicos*', 'saritor*', 'dragut*', 'glumet*', 'ok', 'friendly', 'nice', 'helpful', 'de treaba'],
    negative: ['nepoliticos*', 'morocan*', 'nervos*', 'ignor*', 'obraznic*', 'plictisit*', 'confuz*', 'incurc*', 'rude', 'unfriendly'],
  },
  vibe: {
    detect: ['atmosfer*', 'vibe*', 'muzic*', 'loc', 'locul', 'terasa', 'decor*', 'ambient*', 'energie', 'tokyo'],
    positive: ['fain*', 'misto', 'superb*', 'tare', 'frumos*', 'chill', 'cool', 'placut*', 'bun', 'buna', 'great', 'awesome'],
    negative: ['aglomer*', 'galagie', 'murdar*', 'inghesu*', 'crowded', 'dirty', 'fara locuri', 'nu sunt mese'],
  },
};

export const NEGATORS = new Set(['nu', 'n', 'fara', 'nici', 'nimic', 'deloc', 'not', 'no', 'never', 'without']);
export const SIZE_SMALL = new Set(['mic', 'mica', 'mici']);
export const SIZE_LARGE = new Set(['mare', 'mari']);
export const STOCK_PATTERN = /\b(se termin\w*|s a termin\w*|terminat\w*|epuizat\w*|nu mai aveau|nu mai era|sold out|ran out)\b/;
export const MINUTES_PATTERN = /\b(\d+) (?:de )?min/;
export const EVENING_PATTERN = /\b(seara|noaptea|concert\w*|evening|night)\b/;
export const MORNING_PATTERN = /\b(dimineata|morning)\b/;
export const CLAUSE_SPLIT = /[.!?;,:()]+|\s+(?:dar|insa|iar|si|but|and|however|though)\s+/;

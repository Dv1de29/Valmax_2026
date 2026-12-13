export type PriceLevel = 1 | 2 | 3;

export interface RestaurantDish {
  name: string;
  priceLei: number;
}

export interface Restaurant {
  id: string;
  name: string;
  category: string;
  area: string;
  priceLevel: PriceLevel;
  hours: string;
  xPercent: number;
  yPercent: number;
  signature: RestaurantDish[];
}

export interface RestaurantSeedReview {
  author: string;
  rating: number;
  text: string;
  minutesAgo: number;
}

export interface RestaurantReview {
  id: string;
  author: string;
  rating: number;
  text: string;
  createdAt: number;
  mine: boolean;
}

export const RESTAURANTS: Restaurant[] = [
  {
    id: 'smash-burger-lab',
    name: 'Smash Burger Lab',
    category: 'Burgeri',
    area: 'Food Corner 4–13',
    priceLevel: 2,
    hours: '12:00 – 04:00',
    xPercent: 33.36,
    yPercent: 23.32,
    signature: [
      { name: 'Double Smash Burger', priceLei: 45 },
      { name: 'Cartofi cu trufe', priceLei: 22 },
      { name: 'Milkshake de vanilie', priceLei: 20 },
    ],
  },
  {
    id: 'pizza-napoletana',
    name: 'Pizza Napoletana',
    category: 'Pizza',
    area: 'Food Corner · Nord',
    priceLevel: 2,
    hours: '13:00 – 03:00',
    xPercent: 38.24,
    yPercent: 26.04,
    signature: [
      { name: 'Margherita DOP', priceLei: 42 },
      { name: 'Diavola', priceLei: 48 },
      { name: 'Tiramisu', priceLei: 22 },
    ],
  },
  {
    id: 'street-tacos-grill',
    name: 'Street Tacos & Grill',
    category: 'Mexican',
    area: 'Nibiru Promenade',
    priceLevel: 1,
    hours: '12:00 – 05:00',
    xPercent: 48.8,
    yPercent: 24.77,
    signature: [
      { name: 'Tacos al pastor (3 buc.)', priceLei: 32 },
      { name: 'Quesadilla cu pui', priceLei: 29 },
      { name: 'Nachos cu cheddar', priceLei: 24 },
    ],
  },
  {
    id: 'neon-ramen-sushi',
    name: 'Neon Ramen & Sushi',
    category: 'Asiatic',
    area: 'Food Corner 4–13',
    priceLevel: 3,
    hours: '14:00 – 02:00',
    xPercent: 46.21,
    yPercent: 15.19,
    signature: [
      { name: 'Tonkotsu ramen', priceLei: 55 },
      { name: 'Sushi box (12 buc.)', priceLei: 62 },
      { name: 'Gyoza (5 buc.)', priceLei: 28 },
    ],
  },
  {
    id: 'gyros-souvlaki',
    name: 'Gyros Souvlaki',
    category: 'Grecesc',
    area: 'Nibiru Promenade · Sud',
    priceLevel: 1,
    hours: '11:00 – 05:00',
    xPercent: 48.85,
    yPercent: 31.36,
    signature: [
      { name: 'Gyros de porc în lipie', priceLei: 28 },
      { name: 'Souvlaki de pui (2 frigărui)', priceLei: 30 },
      { name: 'Salată grecească', priceLei: 24 },
    ],
  },
  {
    id: 'coffee-waffles',
    name: 'Specialty Coffee & Waffles',
    category: 'Cafenea · Desert',
    area: 'Food Corner 1–3',
    priceLevel: 2,
    hours: '08:00 – 20:00',
    xPercent: 27.77,
    yPercent: 33.2,
    signature: [
      { name: 'Flat white', priceLei: 16 },
      { name: 'Vafă belgiană cu Nutella', priceLei: 24 },
      { name: 'Cold brew', priceLei: 18 },
    ],
  },
  {
    id: 'fresh-bowls',
    name: 'Fresh Bowls & Smoothies',
    category: 'Healthy',
    area: 'Nibiru Promenade · Est',
    priceLevel: 2,
    hours: '10:00 – 22:00',
    xPercent: 58.55,
    yPercent: 25.58,
    signature: [
      { name: 'Poke bowl cu somon', priceLei: 48 },
      { name: 'Buddha bowl vegan', priceLei: 40 },
      { name: 'Smoothie verde', priceLei: 22 },
    ],
  },
  {
    id: 'gelato-desserts',
    name: 'Gelato & Desserts',
    category: 'Desert',
    area: 'Nibiru Promenade · Sud',
    priceLevel: 1,
    hours: '12:00 – 02:00',
    xPercent: 44.03,
    yPercent: 34.9,
    signature: [
      { name: 'Gelato 2 arome', priceLei: 15 },
      { name: 'Cannoli sicilian', priceLei: 16 },
      { name: 'Affogato', priceLei: 17 },
    ],
  },
];

export const RESTAURANT_BY_ID: Record<string, Restaurant> = Object.fromEntries(RESTAURANTS.map((restaurant) => [restaurant.id, restaurant]));

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Valmax attendee AI proxy

Two public endpoints for the attendee app (no admin session, CORS `*`, about 40 requests per minute per IP), backed by the same Gemini key and model as the admin assistant (`src/lib/gemini.ts`):

- `POST /api/valmax-ai/restaurant-summary` `{ restaurantName, category, priceLevel, reviews: [{ author, rating, text }] }` → `{ summary, chips: [{ label, tone }] }`: a Google Maps-style Romanian summary of the reviews.
- `POST /api/valmax-ai/concierge` `{ message, history?, context }` → `{ reply, recommendations: [{ id, type, name, subtitle, x, y }] }`: Selly, grounded only in the `context` the app sends. Recommendations whose id isn't in the context are dropped, and coordinates always come from the context.

The key is read from `GEMINI_API_KEY` (environment or `adminpanel/.env.local`) or `app.gemini.api-key` in `backend/.env`; `GEMINI_MODEL` overrides the model. Without a key both endpoints answer 503, and the app falls back to its on-device logic. Run with `npm run dev` (port 3000) on the laptop the phone reaches.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

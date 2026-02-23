This is a [Next.js](https://nextjs.org) project (App Router + Tailwind) for a SaaS-style landing page similar in *structure* to simple onboarding sites (hero → steps → comparison → pricing → FAQ), with original UI/copy.

## Getting Started

Install dependencies (already installed if you used the scaffold command), then run the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Authentication + PostgreSQL (local)

1) Start Postgres:

```bash
docker compose up -d
```

2) Create your `.env` from `.env.example` and fill:
- `DATABASE_URL`
- `NEXTAUTH_SECRET`
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`

3) Create tables:

```bash
npm run db:migrate
```

## Where to edit

- **Landing page**: `app/page.tsx`
- **Site metadata (title/description/OG)**: `app/layout.tsx`
- **Turbopack root warning fix**: `next.config.ts`
- **Global styles / theme variables**: `app/globals.css`

## Important

- Update `metadataBase` in `app/layout.tsx` to your real domain before deploying.

## Production build

```bash
npm run build
npm run start
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

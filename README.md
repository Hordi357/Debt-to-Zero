# Debt to Zero

A cloud-based app for tracking debts and income, importing bank statements, and comparing avalanche vs. snowball payoff strategies — designed to accelerate debt payoff without sacrificing your normal lifestyle.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Requires a `.env.local` with:

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Run `supabase/schema.sql` in your Supabase project's SQL Editor once to create the required tables.

## Stack

Next.js (App Router, TypeScript, Tailwind) + Supabase (Postgres + Auth), deployed on Vercel.

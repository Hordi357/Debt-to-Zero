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

Schema is managed via Supabase CLI migrations in `supabase/migrations/`. Link the project once with
`npx supabase link --project-ref <ref>`, then apply migrations with `npx supabase db push`. New schema
changes go in a new file created with `npx supabase migration new <name>`.

## Stack

Next.js (App Router, TypeScript, Tailwind) + Supabase (Postgres + Auth), deployed on Vercel.

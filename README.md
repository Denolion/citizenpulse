# CitizenPulse

A pan-African civic opinion platform: create polls, vote (anonymously or signed in), and explore live results across all 54 African countries.

## Tech stack

- Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- Supabase: Postgres database, email/password auth, Row Level Security, Storage
- Recharts for analytics visualisations

## Getting started

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `VOTER_HASH_SALT` (any long random string; salts anonymous vote fingerprints)
3. Run the dev server: `npm run dev`

## Database setup

The full schema lives in [`supabase/schema.sql`](supabase/schema.sql). It is idempotent and safe to re-run.

1. Open the Supabase Dashboard → SQL Editor.
2. Paste the contents of `supabase/schema.sql` and run it. This creates:
   - Tables: `profiles`, `categories`, `polls`, `poll_options`, `votes`, `saved_polls`, `notifications`, `reports`, `poll_payments`
   - Row Level Security policies for every table (owner-scoped, admin-escalated)
   - Functions: `handle_new_user` (auto-creates a profile on signup), `is_admin`, `cast_vote` (atomic, duplicate-proof voting), `create_poll_with_options` (transactional poll creation with payment claim)
3. Create a **public** Storage bucket named `poll-images` for candidate/option photos.

## Roles

- New signups are regular users. To make someone an admin, update their `profiles.role` to `'admin'` from the Supabase dashboard or by an existing admin. Roles are never accepted from the client.

## Payments

Admins create polls for free. Regular users must hold a paid, unconsumed row in `poll_payments`, which the `create_poll_with_options` function claims atomically when their poll is created. No payment provider is mocked — wire a real provider before selling credits.

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run lint` — ESLint

# WellConnect - Wellness Marketplace Demo

A modern portfolio demo for a wellness marketplace platform targeted for Australian wellness brands.

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Supabase / PostgreSQL
- Stripe Checkout API structure
- Responsive SaaS marketplace UI

## Features Included

- Landing page
- Provider marketplace listing
- Provider profile page
- Booking preview flow
- Stripe checkout API route sample
- Provider dashboard prototype
- Login and registration screens
- Supabase schema and seed SQL
- Clean component structure

## Project Structure

```txt
app/
  page.tsx
  providers/
  provider/[id]/
  bookings/
  dashboard/
  login/
  register/
  api/create-checkout-session/
components/
  ui/
  providers/
  bookings/
  dashboard/
lib/
  mock-data.ts
  supabase.ts
  stripe.ts
supabase/
  schema.sql
  seed.sql
types/
  database.ts
```

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open:

```txt
http://localhost:3000
```

## Environment Variables

Create `.env.local` based on `.env.example`.

```txt
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Supabase Setup

1. Create a Supabase project.
2. Open SQL Editor.
3. Run `supabase/schema.sql`.
4. Run `supabase/seed.sql`.
5. Add your Supabase URL and anon key in `.env.local`.
6. Add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local` for server-side booking and webhook writes.
7. Run the app locally, sign up a provider account, and create the provider profile plus services directly from `/dashboard`.
8. Use `supabase/provider_setup.sql` only if you want to seed provider data manually.

## Stripe Setup

1. Create a Stripe test account.
2. Copy your test secret key.
3. Add it to `.env.local` as `STRIPE_SECRET_KEY`.
4. Add a webhook secret to `.env.local` as `STRIPE_WEBHOOK_SECRET`.
5. Point the Stripe webhook to `/api/stripe/webhook`.

## What Is Wired Now

- Supabase email/password login and registration
- Automatic profile creation from `auth.users`
- Server-side booking and payment record creation before Stripe checkout
- Stripe webhook route for booking confirmation
- Customer booking history API and provider dashboard API

## Local Verification Flow

1. Start the app with `npm run dev`.
2. Register one provider account and one customer account.
3. Sign in as the provider and open `/dashboard`.
4. Create a provider profile, then create at least one service from the dashboard CRUD forms.
5. Edit the profile and service once to verify update works.
6. Delete a test service with no bookings to verify delete works.
7. Sign in as the customer and start checkout from a provider profile page.
8. Use Stripe test card `4242 4242 4242 4242`.
9. Confirm that rows are created in `bookings` and `payments`.

## Deployment

1. Push the project to a Git repository.
2. Create a new site in Netlify and connect the repository.
3. Netlify will use `netlify.toml`, which sets:
   `build.command = npm run build`
   `build.environment.NODE_VERSION = 22`
4. Add these environment variables in Netlify:
   `NEXT_PUBLIC_SUPABASE_URL`
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   `SUPABASE_SERVICE_ROLE_KEY`
   `STRIPE_SECRET_KEY`
   `STRIPE_WEBHOOK_SECRET`
   `NEXT_PUBLIC_APP_URL`
5. Set `NEXT_PUBLIC_APP_URL` to your deployed Netlify site URL, for example `https://your-site.netlify.app`.
6. In Supabase Auth, set the site URL and redirect URLs to your Netlify domain.
7. In Stripe, create a webhook endpoint for `https://your-domain/api/stripe/webhook`.
8. Run a production smoke test with both customer and provider accounts.

## Portfolio Positioning

This project demonstrates:

- Building a SaaS-style marketplace from scratch
- Clean UI architecture
- PostgreSQL schema design
- Role-based marketplace thinking
- Booking and payment workflow planning
- Modern Next.js and Supabase stack

## Notes

This is an MVP/demo starter. It is intentionally designed to be easy to explain in interviews and simple to extend into a real product.

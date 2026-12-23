# Burger Delivery Tracker

A mobile-first Next.js delivery tracker for Burger House.

## Features
- Add delivery by choosing a driver and city.
- City prices are loaded from Supabase settings (seeded: Deir Hanna 25 ₪, Arraba 20 ₪).
- Daily totals and per-driver totals.
- Delivery history and owner-only deletion.
- Owner settings for drivers and city prices.
- Driver and owner PIN access.

## Setup
1. Run `supabase/schema.sql` in the Supabase SQL editor.
2. Configure these Vercel environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only; never expose to the browser)
   - `ADMIN_PIN`
   - `DRIVER_PIN`
   - `SESSION_SECRET` (random secret, at least 32 characters)
3. Deploy this repository on Vercel.

Built with Next.js 15, React 19, TypeScript, Tailwind CSS v4 and Supabase.

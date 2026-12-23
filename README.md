# Burger Delivery Tracker

A small, mobile-first delivery tracker for a burger restaurant. It records deliveries only: no customer orders, menu, or checkout.

## Features

- Add a delivery by selecting a driver and destination city.
- City prices are loaded from Supabase. Initial prices: Deir Hanna = 25 ₪ and Arraba = 20 ₪.
- Daily delivery count and total amount.
- Totals per driver.
- Delivery history with time, driver, city, and price.
- Owner-only deletion of incorrect delivery records.
- Owner settings to add, rename, activate, or deactivate drivers and update city prices.
- Deactivated drivers remain in historical records.
- Driver and owner access use separate PINs.

## 1. Create the database

In Supabase, open **SQL Editor → New query**. Copy the full contents of `supabase/schema.sql` from this repository, paste it into the editor, and run it.

This creates the `drivers`, `deliveries`, and `app_settings` tables and seeds the two initial city prices.

## 2. Deploy on Vercel (no local setup required)

1. In Vercel, choose **Add New → Project**.
2. Import the GitHub repository `fdelta430-code/Burger`.
3. Keep the project root as `./` and the framework as **Next.js**.
4. Before deploying, add these Environment Variables for Production (and Preview if you will use preview deployments):

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_SECRET_KEY` | Supabase Secret API key (server-only). Older projects may use `SUPABASE_SERVICE_ROLE_KEY`. |
| `DRIVER_PIN` | A private PIN shared with delivery drivers |
| `ADMIN_PIN` | A different private PIN for the owner |
| `SESSION_SECRET` | A random secret of at least 32 characters |

5. Click **Deploy**.

Do not add `NEXT_PUBLIC_` to the Supabase secret/service-role key. It must remain server-only. Never commit real credentials or PINs to GitHub.

## 3. First use

1. Open the deployed website.
2. Sign in using the `ADMIN_PIN`.
3. Open **Settings** and add the delivery drivers.
4. Check that the city prices are correct.
5. Share only the `DRIVER_PIN` with delivery drivers.
6. Drivers select their name and city, then tap **Add delivery**.

The owner PIN can access Settings and delete incorrect delivery records. Driver access can add deliveries but cannot manage drivers, prices, or delete history.

## Data notes

- Each delivery saves the driver, city, price at the time of delivery, and timestamp.
- The dashboard date filter uses the `Asia/Jerusalem` calendar day.
- Changing a city price affects new deliveries only; existing delivery prices are preserved.
- Deactivating a driver prevents new deliveries for that driver but preserves their past records.

## Stack

Next.js 15 · React 19 · TypeScript · Tailwind CSS v4 · Supabase PostgreSQL · Vercel

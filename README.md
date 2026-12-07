# SpendWise: Personal Expense Tracker

A full personal finance tracker built with **Next.js 16** (App Router, Cache Components), **Supabase** (Auth + Postgres with row level security), Tailwind CSS v4 and Recharts.

## Features

| Module | What it does |
|---|---|
| **Auth** | Register, login, logout, email verification, forgot/reset password. Session refresh and route protection in `src/proxy.js` |
| **Dashboard** | Total balance, monthly income/expenses/net savings, 6-month income vs expense chart, category donut, budget alerts, recent transactions |
| **Transactions** | Add/edit/delete income, expenses and transfers between accounts. Search, filters (type, category, account, date range), sorting, pagination, bulk delete, CSV export |
| **Accounts** | Cash, bank, card and wallet accounts with opening balance and live balance. Archive or delete |
| **Categories** | Income and expense categories with icon and color. Defaults are created on sign-up. Deleting one moves its transactions to another category |
| **Budgets** | Monthly limit per expense category with progress (green, then amber at 80%, red when over), month switcher, copy last month |
| **Recurring** | Daily/weekly/monthly/yearly templates, recorded automatically when due. Pause, resume, end date |
| **Goals** | Savings goals with target, deadline, add/withdraw, and the monthly saving needed |
| **Reports** | Date ranges (presets or custom), income vs expense, daily spending, category breakdowns, largest expenses, CSV export |
| **Settings** | Name, currency (INR, USD, EUR, …), theme (light/dark/system), change password, reset data |

## Setup

1. **Install**

   ```bash
   npm install
   ```

2. **Environment**: create `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable/anon key>
   ```

3. **Database**: in the Supabase dashboard, open **SQL Editor**, paste the whole of
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) and run it. It creates:
   - tables `profiles`, `accounts`, `categories`, `transactions`, `budgets`, `recurring_transactions`, `goals`, all with RLS so each user only sees their own rows
   - view `account_balances`
   - trigger `on_auth_user_created`, which gives every new user a profile, a Cash account and default categories
   - functions `process_recurring()`, `period_totals()` and `category_totals()`

   Users who signed up before the migration ran are set up automatically: each gets a profile, a Cash account and the default categories.

   > If the project already has tables from an older schema, the migration fails on its first statement with "relation already exists". In that case run [`supabase/reset.sql`](supabase/reset.sql) first. **It deletes all data in those tables.** Then run the migration.

4. **Auth URLs**: under **Authentication → URL Configuration**, set the Site URL (e.g. `http://localhost:3000`) and add these redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/auth/confirm`

5. **Run**

   ```bash
   npm run dev
   ```

## Android & iOS apps (Capacitor)

The native apps in `android/` and `ios/` are Capacitor shells around this same Next.js app. Because the app renders on
the server (Server Components and Server Actions), the shells **load the running site** from `server.url` in
[`capacitor.config.ts`](capacitor.config.ts) instead of bundling static files. Logins, data and features are identical to
the website. If the site can't be reached, the app shows `capacitor/www/offline.html`.

The apps load the live site, **https://spendwise-112.vercel.app**, by default.

### Install on an Android phone

`npm run cap:run:android` with the phone plugged in (USB debugging on), or open the project with
`npm run cap:android` and press Run in Android Studio. A debug APK is built at
`android/app/build/outputs/apk/debug/app-debug.apk`; copy it to the phone to install it directly.

### Develop against your PC instead

1. Put your PC's local IP (`ipconfig` → IPv4 Address) in `allowedDevOrigins` in `next.config.mjs`.
2. `npm run dev:mobile`, then point the apps at it and run:

   ```bash
   CAP_SERVER_URL=http://192.168.1.37:3000 npx cap sync   # PowerShell: $env:CAP_SERVER_URL="http://192.168.1.37:3000"; npx cap sync
   ```

3. Run `npx cap sync` without the variable to switch back to the live site.

### Release builds

1. **Android**: `npm run cap:android` → Android Studio → Build → Generate Signed App Bundle → upload the `.aab` to Google Play.
2. **iOS**: needs a Mac with Xcode and an Apple Developer account. Copy the project to the Mac, `npm install`,
   `npx cap sync ios`, `npx cap open ios`, then Product → Archive.

### App icon & splash

Source images live in `assets/` (`icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`,
`splash-dark.png`). After changing them, regenerate the native icons and splash screens:

```bash
npx capacitor-assets generate --android --ios --iconBackgroundColor "#059669" --splashBackgroundColor "#ffffff" --splashBackgroundColorDark "#0a0a0a"
```

The website uses `src/app/icon.svg`, `favicon.ico`, `apple-icon.png`, `src/app/manifest.js` (icons in `public/icons/`)
and the `<Logo />` component in `src/components/shared/logo.jsx`.

Change `appId` (`com.spendwise.app`) in `capacitor.config.ts` to an ID you own before the first store upload. Generated
native projects can be refreshed with `npx cap sync` at any time.

## Project structure

```
src/
  proxy.js                     session refresh + route protection
  app/
    (auth)/                    login, register, forgot/reset password
    auth/callback, auth/confirm  email link handlers
    (dashboard)/               app shell + one folder per module (page.jsx + actions.js)
  components/
    layout/                    sidebar nav, mobile drawer, user menu, theme toggle
    shared/                    form controls, dialogs, page primitives
    charts/                    Recharts components
    <module>/                  module-specific client components
  lib/
    data.js                    server-side queries
    validations.js             zod schemas (shared by client and server)
    format.js                  currency/date helpers
    supabase/                  browser, server and proxy clients
supabase/migrations/0001_init.sql
```

## Scripts

- `npm run dev`: development server
- `npm run build`: production build
- `npm run lint`: ESLint

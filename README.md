# Wonder Wash Exterior Cleaning

Business management system for [Wonder Wash Exterior Cleaning](https://www.wonderwashexteriorcleaning.com/) in Stafford, VA: Android owner app, public web quote form, and Supabase backend.

## Project Structure

```
apps/mobile/     Expo Android owner app (leads, schedule, jobs, photos)
apps/web/        Next.js public quote request page
packages/shared/ Shared TypeScript types and Supabase helpers
supabase/        SQL migrations for schema, RLS, and storage
```

## Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [Supabase](https://supabase.com/) account (free tier)
- [Expo Go](https://expo.dev/go) or Android device for mobile testing
- [Vercel](https://vercel.com/) account for web hosting (optional)

## 1. Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run these files in order:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_rls.sql`
   - `supabase/migrations/003_storage.sql`
   - `supabase/migrations/004_pricing.sql` (Wonder Wash services + pricing fields)
3. Go to **Authentication → Users** and create the owner account (email + password).
4. Copy your **Project URL** and **anon public** key from **Settings → API**.

## 2. Environment Variables

### Web (`apps/web/.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### Mobile (`apps/mobile/.env`)

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Or set `extra.supabaseUrl` and `extra.supabaseAnonKey` in `apps/mobile/app.json`.

## 3. Install and Run

```bash
npm install

# Web quote form (http://localhost:3000)
npm run web

# Owner pricing (browser): http://localhost:3000/admin/login

# Mobile owner app
npm run mobile
```

Scan the QR code with Expo Go on Android, or press `a` for Android emulator.

## 4. Deploy Web Quote Page

Deploy `apps/web` to Vercel:

1. Connect your repo to Vercel
2. Set root directory to `apps/web`
3. Add environment variables `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Share the deployed URL with customers

## 5. Build Android APK

```bash
cd apps/mobile
npx eas login
npx eas build:configure   # updates project ID in app.json
npx eas build -p android --profile preview
```

The `preview` profile produces an APK you can sideload. For Play Store, use the `production` profile (AAB).

## Features

### Owner App (Android)
- **Leads** — view quote requests, convert to clients, add clients manually
- **Schedule** — calendar view and upcoming jobs list
- **Jobs** — all jobs with status tracking
- **Photos** — capture before/after photos per job (camera or gallery)
- **Settings** — sign out

### Customer Web Page
- Request quotes with contact info, service selection, description, and optional photo
- No login required

## Hosting Cost

Typically **$0/month** on Supabase and Vercel free tiers for a small local business.

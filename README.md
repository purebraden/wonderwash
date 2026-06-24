# Wonder Wash Exterior Cleaning

Business management system for [Wonder Wash Exterior Cleaning](https://www.wonderwashexteriorcleaning.com/) in Stafford, VA: iOS and Android owner app, public web quote form, and Supabase backend.

## Project Structure

```
apps/mobile/     Expo owner app for iOS + Android (leads, schedule, jobs, photos, pricing)
apps/web/        Next.js public quote request page + owner pricing admin
packages/shared/ Shared TypeScript types and Supabase helpers
supabase/        SQL migrations for schema, RLS, and storage
```

## Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [Supabase](https://supabase.com/) account (free tier)
- [Expo Go](https://expo.dev/go) on iPhone or Android for mobile testing
- [Vercel](https://vercel.com/) account for web hosting (optional)
- [Apple Developer Program](https://developer.apple.com/programs/) ($99/year) — only needed to distribute on the App Store or TestFlight (not needed for Expo Go testing)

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

**iPhone (easiest):** Install Expo Go from the App Store, then connect using **LAN mode** (same Wi‑Fi as your PC):

```bash
npm run mobile:lan
```

Scan the QR code with your iPhone camera. If it times out, see **iPhone connection troubleshooting** below.

`npm run mobile:tunnel` is also available but Expo's built-in tunnel often fails with ngrok errors on Windows — use LAN first.

**Android:** Install Expo Go from Google Play, scan the QR code, or press `a` for an Android emulator.

**iOS Simulator (Mac only):** `npm run mobile:ios`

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

## 6. Build iPhone App

You can build for iPhone from **Windows** using [EAS Build](https://docs.expo.dev/build/introduction/) (Expo's cloud Mac builders). No local Mac required.

### Test on iPhone with Expo Go (free)

1. Install **Expo Go** from the App Store on your iPhone
2. Run `npm run mobile` on your PC
3. Scan the QR code with your iPhone camera
4. Sign in with the owner Supabase account

### Installable iPhone build (TestFlight / App Store)

1. Enroll in the [Apple Developer Program](https://developer.apple.com/programs/) ($99/year)
2. Configure EAS (one time):

```bash
cd apps/mobile
npx eas login
npx eas build:configure
```

3. Build for iPhone:

```bash
npm run build:ios        # internal/testing build
npm run build:ios:prod   # App Store build
```

4. EAS will prompt you to sign in with your Apple ID and set up certificates automatically
5. Install via **TestFlight** (recommended for your friend) or submit to the App Store with `eas submit -p ios`

## Features

### Owner App (iOS + Android)
- **Leads** — view quote requests, convert to clients, add clients manually
- **Schedule** — calendar view and upcoming jobs list
- **Jobs** — all jobs with status tracking
- **Photos** — capture before/after photos per job (camera or gallery)
- **Pricing** — set minimum price and per-sq-ft rates (also available on web at `/admin/login`)
- **Settings** — sign out

### Customer Web Page
- Request quotes with contact info, service selection, description, and optional photo
- No login required

## iPhone connection troubleshooting (Expo Go)

### 1. Use LAN mode (recommended)

```bash
npm run mobile:lan
```

- iPhone and PC must be on the **same Wi‑Fi**
- Turn off **cellular** on the iPhone temporarily (or enable Wi‑Fi only)
- Avoid guest/hotel Wi‑Fi that isolates devices

### 2. Allow through Windows Firewall

When Windows asks to allow **Node.js**, choose **Private networks**. If you already denied it:

1. Open **Windows Security** → **Firewall & network protection** → **Allow an app through firewall**
2. Find **Node.js** and enable **Private**
3. Restart `npm run mobile:lan`

### 3. Connect manually in Expo Go

1. On your PC run `ipconfig` and note your **IPv4 Address** (e.g. `192.168.1.42`)
2. Open **Expo Go** on iPhone → **Enter URL manually**
3. Type: `exp://192.168.1.42:8081` (use your IP)

### 4. Tunnel mode (often broken)

`npm run mobile:tunnel` uses Expo's ngrok integration, which frequently fails with `Cannot read properties of undefined (reading 'body')`. This is a known [Expo/ngrok issue](https://github.com/expo/expo/issues/43335), not your project. Prefer LAN mode above.

## Hosting Cost

Typically **$0/month** on Supabase and Vercel free tiers for a small local business.

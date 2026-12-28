# Deployment & Environment Guide

## 1. Prerequisites
- Node.js `>= 20` (tested on `v24.13.0`), npm `>= 10`
- Supabase CLI (`supabase`) for database migrations and Edge Functions
- Android Studio / JDK 21 (for Android APK/AAB local EAS or Gradle builds)

## 2. Supabase Backend Setup
1. Create a new Supabase project and enable the `postgis` and `pgcrypto` extensions (included at the top of `0001_initial_schema.sql`).
2. Apply migrations in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
   - `supabase/migrations/0003_seed_verified_madurai_civic.sql`
3. Create private storage bucket `complaint-evidence` (public = `false`, MIME allowlist `image/jpeg,image/png,image/webp`).
4. Deploy the Edge Function and optional Gemini API secret:
   ```bash
   supabase functions deploy ai-assist
   supabase secrets set GEMINI_API_KEY=your_server_side_gemini_key
   ```
5. Bootstrap your first Admin account by adding your authenticated `auth.users.id` row into `public.admin_users` (`role = 'super_admin'`, `is_active = TRUE`).

## 3. Mobile App (`mobile/`)
1. Copy `.env.example` -> `mobile/.env` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
2. Install dependencies, run typecheck & tests:
   ```bash
   cd mobile
   npm ci
   npm run typecheck
   npm test
   npm start
   ```

## 4. Admin Portal (`admin/`)
1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `admin/.env`.
2. Build & verify:
   ```bash
   cd admin
   npm ci
   npm run typecheck
   npm test
   npm run build
   ```
3. Deploy `admin/dist/` to Vercel, Cloudflare Pages, or Nginx static hosting with strict CSP headers.

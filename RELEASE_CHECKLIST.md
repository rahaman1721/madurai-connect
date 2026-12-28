# Madurai Connect — Production Release Checklist

Before promoting a hosted deployment or public APK/AAB build to production, verify every item with concrete evidence:

- [ ] **Supabase Credentials & Secrets:** Production `.env` configured locally/CI without committing secrets; `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` stored only in Supabase Edge Function secrets.
- [ ] **Dev Bypasses Disabled:** `EXPO_PUBLIC_ENABLE_DEV_AUTH=false` and `VITE_ENABLE_DEV_SANDBOX=false` in all release environments.
- [ ] **Database Migrations & RLS Verified:** `0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_seed_verified_madurai_civic.sql` applied; RLS isolation tested across citizen A vs citizen B vs non-admin vs active admin accounts.
- [ ] **Privacy-Safe Civic Map Verified:** Confirmed `public_civic_issue_summaries` exposes only ~330m snapped `public_latitude` / `public_longitude` and zero reporter phone/identity/exact coordinates.
- [ ] **Official Department Directory Re-Verified:** `department_source_verifications` reviewed against official government sites before release; broken links flagged.
- [ ] **AI Edge Function Privacy Audit:** `ai-assist` verifies `consentGranted=true`, redacts phone/email/12-digit numbers, and passes graceful fallback tests.
- [ ] **Automated Checks Passed:** `mobile` `tsc --noEmit` + `node --test`, `admin` `tsc --noEmit` + `node --test` + `vite build`, and GitHub Actions CI green.
- [ ] **Accessibility & Bilingual Review:** Verified English and Tamil text fit without clipping on mobile viewports (Light & Dark themes) and admin portal.
- [ ] **Legal & Governance Review:** `GOVERNMENT_DISCLAIMER.md`, `PRIVACY_POLICY.md`, and `TERMS_OF_SERVICE.md` updated with operator contact details and DPDP compliance review before public store listing.

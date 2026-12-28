# Security Architecture & Vulnerability Disclosure (`SECURITY.md`)

## 1. Threat Model & Trust Boundaries

Madurai Connect is an independent civic grievance assistant connecting citizens to verified official Madurai & Tamil Nadu grievance channels. It enforces strict separation between citizen private workspaces, anonymized public civic views, official authority handoffs, and administrative moderation.

### Key Protections Implemented
1. **No Secrets in Client Bundles:**
   - Only `EXPO_PUBLIC_SUPABASE_URL` / `VITE_SUPABASE_URL` and public `ANON_KEY` are exposed to clients.
   - `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` reside strictly in Supabase Edge Function / server secrets.
   - `.env` and keystores are excluded in `.gitignore`.
2. **Row-Level Security (RLS) by Default:**
   - Enabled on every PostgreSQL table in [`0002_rls_policies.sql`](supabase/migrations/0002_rls_policies.sql).
   - Citizens can read/write only their own `users`, `user_profiles`, `complaints`, `complaint_attachments`, `complaint_drafts`, `official_submission_references`, and `notifications`.
   - Administrative writes (`departments`, `department_category_mappings`, `department_source_verifications`, `complaint_categories`, `audit_logs`, `privacy_and_abuse_requests`) enforce `is_active_admin(auth.uid())` in SQL — never trusting frontend UI state or headers.
3. **Privacy-Safe Map Snapping:**
   - PostgreSQL trigger `prepare_complaint_geo()` automatically populates `public_latitude` and `public_longitude` snapped to a `0.003` degree grid (~330 meters).
   - The public view `public_civic_issue_summaries` omits `user_id`, exact coordinates, phone numbers, and private metadata.
4. **No Fake Verification or Credential Phishing:**
   - Madurai Connect **never** collects official government portal usernames, passwords, Aadhaar numbers, or third-party portal OTPs.
   - Status values strictly separate `submitted_user_confirmed` (`user_reported`) from `acknowledged_verified` / `resolved_verified` (`admin_verified` / `authorized_api`).
5. **Explicit Dev Auth Guard:**
   - Development OTP bypass is disabled by default (`EXPO_PUBLIC_ENABLE_DEV_AUTH=false` and `VITE_ENABLE_DEV_SANDBOX=false`) and blocked from acting as an authorized admin against PostgreSQL.
6. **Upload & Input Hygiene:**
   - Evidence uploads validate allowed MIME types (`image/jpeg`, `image/png`, `image/webp`) and file size bounds (`<= 8 MB`) before signed upload.
   - Strict Zod schema validation rejects private commercial/domestic service requests (e.g., private AC repair, home electrician) from entering civic queues.
   - AI Edge Function redacts Indian mobile numbers, email addresses, and 12-digit IDs before calling Gemini.

## 2. Reporting a Vulnerability

Please report security issues responsibly by opening a private security advisory on GitHub (`rahaman1721/madurai-connect`) or emailing `rahaman171920@gmail.com` with:
- Steps to reproduce
- Affected component (`mobile/`, `admin/`, `supabase/`)
- Potential security or privacy impact

Do not open public issues with active exploit payloads or personal data.

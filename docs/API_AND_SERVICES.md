# API, Database & Routing Services Contract

## 1. PostgreSQL Entities (`supabase/migrations/0001_initial_schema.sql`)
- Identity & RBAC: `users`, `user_profiles`, `admin_users`
- Civic Taxonomy: `complaint_categories` (8 core categories), `complaint_subcategories` (47 public civic subtypes)
- Authority Routing & Verification: `departments`, `department_jurisdictions`, `department_category_mappings`, `department_source_verifications`
- Grievance Lifecycle: `complaints`, `complaint_attachments`, `complaint_status_history`, `official_submission_references`, `complaint_drafts`
- Platform Safety & Operations: `notifications`, `audit_logs`, `privacy_and_abuse_requests`
- Public Map Read Model: `public_civic_issue_summaries` (security invoker / barrier view)

## 2. Deterministic Routing Engine (`mobile/src/services/routingEngine.ts`)
Inputs:
- `categoryId`, `subcategoryId` (e.g. `roads` / `pothole`)
- `localityId` / `highwayAuthorityOverride` (if a Madurai road belongs to State Highways instead of Corporation)
- Active `departments` + `department_category_mappings` ordered by `priority_order` and filtered by verified status

Outputs:
- Primary verified department (`departmentNameEn`, `departmentNameTa`, `officialPortalUrl`, `officialWebsiteUrl`, `helplineNumber`, `submissionMode`, `lastVerifiedDate`, `verificationStatus`)
- Escalation / fallback department (typically `tn_cm_helpline` / `1100` or `tn_highways`)
- Pre-formatted bilingual grievance summary ready for one-tap clipboard copy before portal handoff

## 3. Opt-In AI Edge Function (`supabase/functions/ai-assist/index.ts`)
- Endpoint: `POST /functions/v1/ai-assist`
- Requires `consentGranted: true` (returns `403` otherwise)
- Modes:
  - `classify`: Suggests civic category/subcategory and flags non-civic domestic repair topics (`rejected: true`)
  - `polish`: Cleans citizen grammar/clarity in Tamil or English without adding unverified facts
  - `duplicate_hint`: Compares candidate localized civic titles using token overlap
- Falls back cleanly to deterministic rule classification if `GEMINI_API_KEY` is absent in Edge Function secrets.

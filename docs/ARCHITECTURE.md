# System Architecture — Madurai Connect

## 1. High-Level Topology

```
┌──────────────────────────────────────────────────────────┐
│     Unified Madurai Connect Mobile App (Expo RN + Web)   │
│  EN/TA • Open-Browse • Report OTP Gate • GPS Camera      │
│  2 km Live Radar • Official Routing • Citizen Resolve    │
│  In-App Admin Operations (All Madurai, No GPS Needed)    │
└─────────────────────────────┬────────────────────────────┘
                              │ HTTPS + JWT (Anon Key Only; Admin JWT via is_active_admin())
                              ▼
┌──────────────────────────────────────────────────────────┐
│                Supabase Backend Platform                 │
│ • Auth (Mobile OTP Anti-Fake Gate + SQL admin_users RLS) │
│ • PostgreSQL + PostGIS (16 tables + strict RLS policies) │
│ • Privacy Snap Trigger (~330m public map coordinates)    │
│ • Storage (Private complaint-evidence photo bucket)      │
│ • Edge Function: ai-assist (Gemini 2.0 Flash Opt-In)     │
└──────────────────────────────────────────────────────────┘
```

## 2. Honest Two-Stage Grievance Lifecycle
1. **Local / Account Draft -> `ready_for_official_submission`:** Citizen enters civic issue in EN/TA, reviews non-civic guardrails, selects verified Madurai locality, and optionally attaches photo evidence.
2. **Official Channel Handoff -> `official_channel_opened` -> `submitted_user_confirmed`:** Deterministic routing engine matches `(categoryId, subcategoryId, jurisdictionOverride)` to verified Madurai departments, opens official portal/helpline, copies formatted EN/TA summary to clipboard, and lets user save official reference ID + receipt proof (`verification_source = 'user_reported'`).
3. **Verified Progression (`acknowledged_verified` -> `in_progress_verified` -> `resolved_verified` -> `reopened`):** Updated **only** when backed by an active admin verification or authorized department integration (`verification_source = 'admin_verified' | 'authorized_api'`).

## 3. Privacy-Safe Public Civic Map Architecture
- Citizens store private issue location locally/authenticated in `complaints.exact_latitude` / `exact_longitude`.
- PostgreSQL trigger `prepare_complaint_geo()` automatically derives `public_latitude = ROUND(lat / 0.003) * 0.003` (~330m neighborhood grid).
- Public / map readers query **only** the `public_civic_issue_summaries` SQL view (`is_public_map_visible = TRUE`, non-draft, zero reporter IDs, zero phone numbers, zero exact residential coordinates).

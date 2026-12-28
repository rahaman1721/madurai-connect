# Madurai Connect — *One City. One Platform. Better Madurai.*

> **Independent Civic Grievance Helper & Public Issue Routing Platform for Madurai, Tamil Nadu (Tamil & English)**  
> **Disclaimer:** Madurai Connect is an independent open-source civic platform and is **not** an official application of the Government of Tamil Nadu, Madurai City Municipal Corporation, TWAD Board, TNPDCL, or Tamil Nadu Police.

[![CI Verification](https://img.shields.io/badge/CI-Mobile_%2B_Admin_%2B_SQL-0D9488?style=for-the-badge)](.github/workflows/ci.yml)
[![Bilingual](https://img.shields.io/badge/Languages-English_%2B_%E0%AE%A4%E0%AE%AE%E0%AE%BF%E0%AE%B4%E0%AF%8D-0F3D73?style=for-the-badge)](#bilingual-experience-tamil--english)
[![Privacy By Design](https://img.shields.io/badge/Privacy-~330m_Grid_Snap_%2B_RLS-EA580C?style=for-the-badge)](SECURITY.md)

---

## Why Madurai Connect?

Citizens reporting potholes, drinking water shortages, overflowing sewage drains, broken streetlights, or exposed electrical wires often do not know which authority owns the issue — **Madurai Corporation**, **TWAD Board**, **TNPDCL (TANGEDCO)**, **TN Highways**, **Tamil Nadu Police**, or **CM Helpline 1100** — and lose track of complaint reference numbers after submitting externally.

Madurai Connect solves this **without pretending to be a government backend**:
1. **Strict Public Civic Scope:** Supports only 8 verified civic categories (47 subcategories). Private home services (AC repair, home electricians, plumbers) are explicitly blocked.
2. **Verified Authority Routing Engine:** Routes each complaint deterministically to verified Madurai/TN channels (portals, helplines, WhatsApp/CCMS links verified against official portals on **December 28, 2026**).
3. **Honest Two-Stage Submission & Tracking:** Copies structured EN/TA grievance summaries, launches the official channel, records user-reported reference numbers separately from verified official updates, and works offline via local draft queuing.
4. **Privacy-Safe Madurai Civic Map:** Automatically snaps public map coordinates to a ~330m neighborhood grid via PostgreSQL trigger `prepare_complaint_geo()` and omits reporter phone numbers and identities.
5. **Opt-In Gemini AI Assistance:** Optional Tamil/English grammar polish, civic category suggestion, and duplicate issue hints via Supabase Edge Function `ai-assist` with PII redaction and zero client-exposed API keys.
6. **Separate RBAC Web Admin Portal:** Clean React 19 + TypeScript portal backed by SQL `admin_users` RLS for managing categories, verified authorities, routing rules, Madurai localities, moderation, and audit logs.

---

## Repository Structure

```text
madurai-connect/
├── mobile/                      # React Native / Expo SDK 58 + Strict TypeScript Mobile App
│   ├── src/
│   │   ├── components/ui/       # Bilingual Civic Design System components
│   │   ├── data/                # Verified Madurai civic taxonomy, departments & localities
│   │   ├── localization/        # Complete English & Tamil UI dictionaries
│   │   ├── screens/             # Onboarding, Auth, Home, 8-step Wizard, Routing, Map, Profile
│   │   ├── services/            # Supabase, Routing Engine, Offline Queue, AI Assist, Privacy
│   │   ├── store/               # Zustand app state & offline draft store
│   │   ├── theme/               # Light & Dark civic palette (#0F3D73, #0D9488, #EA580C)
│   │   └── utils/               # Zod schemas, ~330m privacy snapping, duplicate checks
│   └── tests/                   # Unit & integration tests (node --test)
├── admin/                       # Separate Web Admin Portal (React 19 + TypeScript + Vite 8)
│   ├── src/                     # Role-gated CRUD for Categories, Depts, Routing, Moderation
│   └── tests/                   # Admin RBAC & validation tests
├── supabase/
│   ├── config.toml              # Local Supabase CLI project config
│   ├── functions/ai-assist/     # Opt-in Gemini 2.0 Flash Edge Function with PII redaction
│   └── migrations/              # 16-table schema, RLS policies & verified Madurai seed SQL
├── docs/                        # Architecture, Verified Departments, API & Deployment guides
├── GOVERNMENT_DISCLAIMER.md     # Non-affiliation statement
├── PRIVACY_POLICY.md            # DPDP-aligned draft privacy policy
├── TERMS_OF_SERVICE.md          # Community & civic scope rules
├── SECURITY.md                  # Threat model, RLS guarantees & reporting policy
└── RELEASE_CHECKLIST.md         # Pre-production verification checklist
```

---

## Verified Madurai Authorities Included

See full audit table & explicit omissions in [`docs/VERIFIED_DEPARTMENTS.md`](docs/VERIFIED_DEPARTMENTS.md):
- **Madurai City Municipal Corporation** (`maduraicorporation.co.in` | `madurai.grievancecell.org` | Helpline `7871661787`)
- **TWAD Board** (`twadboard.gov.in` | Toll-Free `1916` | WhatsApp `9499991916`)
- **TNPDCL / TANGEDCO** (`tnpdcl.org` | CCMS `tnebltd.gov.in/cgrfonline/` | Minnagam `94987 94987`)
- **TN Highways Dept & Madurai District Administration** (`tnhighways.tn.gov.in` | `madurai.nic.in`)
- **Tamil Nadu Police** (`eservices.tnpolice.gov.in` | ERSS `112` / `100` / Traffic `103` / Women `1091` / Cyber `1930`)
- **CM Helpline (Mudhalvarin Mugavari)** (`cmhelpline.tnega.org` | `1100`)

---

## Quick Start

```bash
# 1. Inspect environment variables (zero secrets committed)
cp .env.example mobile/.env

# 2. Mobile typecheck & automated test suite
cd mobile && npm install && npm run typecheck && npm test

# 3. Admin Dashboard typecheck, tests & production bundle
cd ../admin && npm install && npm run typecheck && npm test && npm run build
```

## Current MVP Status & What Remains for Live Launch
- **Implemented & Verified:** Relational 16-table PostgreSQL schema + RLS + ~330m privacy trigger, verified official department directory, deterministic routing engine, mobile app screens + offline queue, opt-in Gemini edge function, RBAC admin portal, unit/integration tests.
- **Requires Operator Provisioning Before Public Store Release:** Live Supabase project URL/anon key, deployed `ai-assist` Edge Function secrets, actual phone OTP SMS provider credentials in Supabase Auth, legal/DPDP review of draft policies, and EAS / Android release signing keystore setup.

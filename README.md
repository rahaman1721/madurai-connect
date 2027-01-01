<p align="center">
  <img src="docs/screenshots/madurai-connect-logo.jpg" alt="Madurai Connect — Find • Report • Connect" width="380" />
</p>

# Madurai Connect — *One City. One Platform. Better Madurai.*

> **Independent Civic Grievance Helper & Public Issue Routing Platform for Madurai, Tamil Nadu (Tamil & English)**  
> **Disclaimer:** Madurai Connect is an independent open-source civic platform and is **not** an official application of the Government of Tamil Nadu, Madurai City Municipal Corporation, TWAD Board, TNPDCL, or Tamil Nadu Police.

[![CI Verification](https://img.shields.io/badge/CI-Mobile_%2B_SQL_%2B_Hygiene-0D9488?style=for-the-badge)](.github/workflows/ci.yml)
[![Bilingual](https://img.shields.io/badge/Languages-English_%2B_%E0%AE%A4%E0%AE%AE%E0%AE%BF%E0%AE%B4%E0%AF%8D-0F3D73?style=for-the-badge)](#why-madurai-connect)
[![Privacy By Design](https://img.shields.io/badge/Privacy-~330m_Grid_Snap_%2B_RLS-EA580C?style=for-the-badge)](SECURITY.md)

---

## Why Madurai Connect?

Citizens reporting potholes, drinking water shortages, overflowing sewage drains, broken streetlights, or exposed electrical wires often do not know which authority owns the issue — **Madurai Corporation**, **TWAD Board**, **TNPDCL (TANGEDCO)**, **TN Highways**, **Tamil Nadu Police**, or **CM Helpline 1100** — and lose track of complaint reference numbers after submitting externally.

Madurai Connect solves this **inside a unified bilingual mobile app without pretending to be a government backend**:
1. **Strict Public Civic Scope:** Supports only 8 verified civic categories (47 subcategories). Private home services (AC repair, home electricians, plumbers) are explicitly blocked.
2. **Citizen & In-App Admin ID Login (Zero Forced Login Wall):** Anyone can browse Madurai civic issues and verified helplines immediately without signing in. To **submit a new report**, the citizen verifies their **Name + Indian Mobile Number via OTP** inside the report form (blocking fake/duplicate mobile numbers). Authorized Admin IDs operate inside the unified app's **Admin** tab (`Profile -> In-App Admin ID Access`) to watch **all Madurai localities & landmarks without requiring GPS coordinates**, verify reports, or moderate non-civic spam.
3. **GPS Camera Capture & Live 2 km Circular Civic Map:** Capture civic evidence directly with **GPS Camera Stamp** (embedding locality, coordinates, accuracy & UTC timestamp) alongside live GPS watching that dynamically moves the **2 km circular boundary radar** as the citizen moves, with clickable issue details (geotagged photos, landmark, nearby Madurai zones, and OpenStreetMap area link).
4. **Citizen Resolution Control & Two-Stage Tracking:** Citizens confirm official portal reference numbers OR mark their own issue **Resolved** (or **Reopen**) once fixed on the ground, with offline draft queuing via AsyncStorage/SQLite.
5. **Verified Authority Routing Engine:** Routes each complaint deterministically to verified Madurai/TN channels (portals and helplines verified against official sources on **December 28, 2026**).
6. **Opt-In Gemini AI Assistance:** Optional Tamil/English grammar polish, civic category suggestion, and duplicate issue hints via Supabase Edge Function `ai-assist` with PII redaction and zero client-exposed API keys.

---

## Verified Live Screenshots (390×844 Mobile Format)

| Onboarding & Official Logo | Namma Madurai Civic Hub | Dynamic 2 km Circular Radar |
| :---: | :---: | :---: |
| <img src="docs/screenshots/mobile_onboarding.png" width="230" alt="Madurai Connect Onboarding" /> | <img src="docs/screenshots/mobile_home.png" width="230" alt="Madurai Connect Home Dashboard" /> | <img src="docs/screenshots/mobile_radar_2km.png" width="230" alt="Madurai Connect 2 km Circular Map" /> |

| In-App Admin Operations (No GPS Needed) | Issue Detail Modal (Photos & Landmarks) |
| :---: | :---: |
| <img src="docs/screenshots/mobile_admin_ops.png" width="250" alt="Madurai Connect In-App Admin Operations" /> | <img src="docs/screenshots/mobile_issue_detail.png" width="250" alt="Madurai Connect Issue Detail with Photos & Landmarks" /> |

---

## Repository Structure

```text
madurai-connect/
├── mobile/                      # Unified Expo SDK 58 + Strict TypeScript App (Citizen + In-App Admin)
│   ├── assets/                  # App icon & Madurai Connect logo branding
│   ├── src/
│   │   ├── components/ui/       # Bilingual Civic Design System components
│   │   ├── data/                # Verified Madurai civic taxonomy, departments & localities
│   │   ├── localization/        # Complete English & Tamil UI dictionaries
│   │   ├── screens/             # Onboarding/Auth, Home, Report, Complaints, 2km Civic Map, Admin Ops, Profile
│   │   ├── services/            # Supabase, Live GPS Watcher, Routing Engine, Offline Queue, AI Assist, Privacy
│   │   ├── store/               # Zustand app state & offline draft store
│   │   ├── theme/               # Light & Dark civic palette (#0F3D73, #0D9488, #EA580C)
│   │   └── utils/               # Zod schemas, 2km radius filter, ~330m privacy snapping, duplicate checks
│   └── tests/                   # 47 unit & integration tests across 24 suites (node --test)
├── supabase/
│   ├── config.toml              # Local Supabase CLI project config
│   ├── functions/ai-assist/     # Opt-in Gemini 2.0 Flash Edge Function with PII redaction
│   └── migrations/              # 16-table schema, RLS policies & verified Madurai seed SQL
├── docs/                        # Architecture, Verified Departments, API, Deployment & live screenshots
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

# 2. Mobile typecheck, automated test suite (19 tests) & web preview bundle
cd mobile
npm install
npm run typecheck
npm test
npx expo export --platform web --output-dir dist-web
```

## Current MVP Status & What Remains for Live Launch
- **Implemented & Verified:** Unified Expo RN mobile app (Open-browse + Report OTP anti-fake gate + In-App Admin Ops), GPS Camera evidence stamping, live GPS watcher + 2 km circular radar, ~330m privacy snapping, interactive issue detail modal, citizen Resolve/Reopen actions, 16-table PostgreSQL schema + RLS + seed SQL, opt-in Gemini Edge Function, and 19/19 passing TypeScript tests + clean `dist-web` bundle.
- **Requires Operator Provisioning Before Public Store Release:** Live Supabase project URL/anon key, deployed `ai-assist` Edge Function secrets, actual phone OTP SMS provider credentials in Supabase Auth, legal/DPDP review of draft policies, and EAS / Android release signing keystore setup.

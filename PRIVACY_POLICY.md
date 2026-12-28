# Privacy Policy — Madurai Connect (Draft for Legal Review)

**Effective Date:** December 28, 2026  
**Platform Type:** Independent Civic Grievance Assistance & Official Channel Routing App (Non-Governmental)

> **Important Note:** Madurai Connect is an independent open-source civic technology project. Before publishing an official hosted commercial or public deployment, the operator must appoint a Data Protection / Grievance Officer contact in the Jurisdiction section below and verify alignment with the Digital Personal Data Protection Act, 2023 (DPDP Act, India) and applicable rules.

## 1. Data We Collect & Why

| Data Category | Purpose | Storage | Visibility |
| :--- | :--- | :--- | :--- |
| Mobile number / Auth ID | Account sign-in, session security, and preventing spam complaints | Supabase Auth + `users` | Strictly Private (Owner & Active Admin moderation) |
| Optional Display Name & Preferred Language (`EN`/`TA`) | Personalizing UI and formatting civic complaint summaries | `user_profiles` | Private |
| Complaint Title, Description, Category, Locality, Reference IDs | Routing your grievance to the official authority and tracking your progress | `complaints`, `official_submission_references` | Private to you; Category + snapped locality (~330m) shown on Civic Map if public visibility is selected |
| Complaint Photos (Optional) | Visual evidence attached by you for civic reporting | Private Storage Bucket + `complaint_attachments` | Private by default; never attached to public map without explicit opt-in |
| Approximate GPS Coordinates (Optional) | Identifying nearest Madurai locality & showing ~330m neighborhood grid pins | Trigger `prepare_complaint_geo` (`public_latitude`/`public_longitude`) | Exact pin private; only ~330m snapped coordinates appear on `public_civic_issue_summaries` |
| Offline Drafts | Saving unfinished complaints locally when internet is unavailable | Local device SQLite / storage + optional `complaint_drafts` | Private to device/account |

## 2. Explicit Consent Controls
- **GPS Location:** Optional; you may choose a Madurai locality manually without granting GPS permission.
- **Camera & Photo Library:** Optional; only accessed when you tap "Attach Evidence".
- **AI Writing / Categorization Assist:** Strictly opt-in (`ai_assistance_consent`). Phone numbers, emails, and 12-digit numeric identifiers are automatically redacted before processing.
- **Analytics & Third-Party Ad SDKs:** Zero third-party advertising trackers or data brokers are integrated.

## 3. Data Retention & User Rights (Access, Correction, Deletion)
- Users can review, edit drafts, toggle public map visibility (`is_public_map_visible`), export their complaints in JSON, or request full account deletion (`privacy_and_abuse_requests`) directly from **Profile -> Privacy & Data Controls**.
- Official acknowledgement numbers or receipts uploaded by the user remain linked to their account until deleted by the user.

## 4. Third-Party Official Portal Handoffs
When you tap **Open Official Channel**, you are redirected to the external website, phone dialer, or helpline operated by the respective government authority (e.g., Madurai Corporation, TWAD Board, TNPDCL, TN Highways, TN Police, CM Helpline 1100). Any information you submit directly on those external sites is governed by the privacy policy of that government department. Madurai Connect **never** asks for your external government portal password or OTP.

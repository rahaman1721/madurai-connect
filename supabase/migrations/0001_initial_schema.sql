-- 0001_initial_schema.sql
-- Madurai Connect — Relational PostgreSQL + PostGIS Schema (16 Core Entities)

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;

-- Reusable updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. users (Mirror / linkage table synced from Supabase auth.users via trigger; keeps PII isolated)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_e164 TEXT UNIQUE,
  account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended', 'deletion_requested', 'deleted')),
  deletion_requested_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. user_profiles
CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT '',
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ta')),
  default_area TEXT NOT NULL DEFAULT '',
  saved_areas JSONB NOT NULL DEFAULT '[]'::jsonb,
  notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  draft_reminders_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  safety_alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ai_assistance_consent BOOLEAN NOT NULL DEFAULT FALSE,
  privacy_policy_accepted_at TIMESTAMPTZ,
  terms_accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. complaint_categories (8 primary civic domains)
CREATE TABLE IF NOT EXISTS public.complaint_categories (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ta TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_ta TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'alert-circle',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. complaint_subcategories
CREATE TABLE IF NOT EXISTS public.complaint_subcategories (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES public.complaint_categories(id) ON DELETE CASCADE,
  name_en TEXT NOT NULL,
  name_ta TEXT NOT NULL,
  severity_default TEXT NOT NULL DEFAULT 'normal' CHECK (severity_default IN ('low', 'normal', 'urgent', 'hazard')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (category_id, name_en)
);

-- 5. departments (Official civic/state authorities)
CREATE TABLE IF NOT EXISTS public.departments (
  id TEXT PRIMARY KEY,
  short_code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ta TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_ta TEXT NOT NULL,
  official_website TEXT NOT NULL,
  official_complaint_portal TEXT NOT NULL,
  verified_contact TEXT NOT NULL DEFAULT '',
  official_helpline TEXT NOT NULL DEFAULT '',
  support_email TEXT NOT NULL DEFAULT '',
  jurisdiction_scope TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_verified_date DATE NOT NULL,
  source_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. department_jurisdictions (Madurai areas, zones, wards when verified, localities)
CREATE TABLE IF NOT EXISTS public.department_jurisdictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id TEXT NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  city TEXT NOT NULL DEFAULT 'Madurai',
  zone_name TEXT,
  ward_number TEXT,
  locality_name TEXT NOT NULL,
  locality_name_ta TEXT,
  street_pattern TEXT,
  boundary_point GEOGRAPHY(Point, 4326),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_note TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. department_category_mappings (Configurable routing table)
CREATE TABLE IF NOT EXISTS public.department_category_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id TEXT NOT NULL REFERENCES public.complaint_categories(id) ON DELETE CASCADE,
  subcategory_id TEXT REFERENCES public.complaint_subcategories(id) ON DELETE CASCADE,
  department_id TEXT NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  priority_rank INTEGER NOT NULL DEFAULT 1,
  routing_notes_en TEXT NOT NULL DEFAULT '',
  routing_notes_ta TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. complaints (Strict citizen ownership; private coordinates never exposed publicly)
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES public.complaint_categories(id),
  subcategory_id TEXT NOT NULL REFERENCES public.complaint_subcategories(id),
  recommended_department_id TEXT REFERENCES public.departments(id),
  selected_department_id TEXT REFERENCES public.departments(id),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 5 AND 160),
  description TEXT NOT NULL CHECK (char_length(trim(description)) BETWEEN 15 AND 4000),
  language_used TEXT NOT NULL DEFAULT 'en' CHECK (language_used IN ('en', 'ta')),
  locality TEXT NOT NULL,
  street_name TEXT NOT NULL DEFAULT '',
  zone_name TEXT,
  ward_number TEXT,
  landmark TEXT NOT NULL DEFAULT '',
  exact_latitude DOUBLE PRECISION CHECK (exact_latitude IS NULL OR (exact_latitude BETWEEN -90 AND 90)),
  exact_longitude DOUBLE PRECISION CHECK (exact_longitude IS NULL OR (exact_longitude BETWEEN -180 AND 180)),
  exact_location GEOGRAPHY(Point, 4326),
  -- Coarse ~300m grid coordinates for anonymized public hotspot map
  public_grid_latitude DOUBLE PRECISION,
  public_grid_longitude DOUBLE PRECISION,
  location_source TEXT NOT NULL DEFAULT 'manual' CHECK (location_source IN ('gps', 'map_pin', 'manual')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN (
      'draft',
      'ready_for_official_submission',
      'official_channel_opened',
      'submitted_user_confirmed',
      'acknowledged_verified',
      'in_progress_verified',
      'resolved_verified',
      'reopened'
    )
  ),
  is_public_map_visible BOOLEAN NOT NULL DEFAULT TRUE,
  is_moderated_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  ai_suggested_category_id TEXT,
  ai_disclaimer_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_to_portal_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. complaint_attachments
CREATE TABLE IF NOT EXISTS public.complaint_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  attachment_kind TEXT NOT NULL DEFAULT 'issue_photo' CHECK (attachment_kind IN ('issue_photo', 'submission_confirmation')),
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 5242880),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. complaint_status_history
CREATE TABLE IF NOT EXISTS public.complaint_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL CHECK (
    new_status IN (
      'draft',
      'ready_for_official_submission',
      'official_channel_opened',
      'submitted_user_confirmed',
      'acknowledged_verified',
      'in_progress_verified',
      'resolved_verified',
      'reopened'
    )
  ),
  verification_source TEXT NOT NULL DEFAULT 'user_reported' CHECK (
    verification_source IN ('system_local', 'user_reported', 'admin_verified', 'authorized_api')
  ),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. official_submission_references
CREATE TABLE IF NOT EXISTS public.official_submission_references (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES public.complaints(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  department_id TEXT NOT NULL REFERENCES public.departments(id),
  official_reference_number TEXT NOT NULL CHECK (char_length(trim(official_reference_number)) BETWEEN 2 AND 120),
  portal_url_opened TEXT NOT NULL,
  submission_channel TEXT NOT NULL DEFAULT 'web_portal' CHECK (submission_channel IN ('web_portal', 'helpline', 'email', 'mobile_app', 'in_person')),
  submitted_date DATE,
  confirmation_attachment_id UUID REFERENCES public.complaint_attachments(id) ON DELETE SET NULL,
  verification_label TEXT NOT NULL DEFAULT 'user_entered' CHECK (verification_label IN ('user_entered', 'independently_verified')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. complaint_drafts
CREATE TABLE IF NOT EXISTS public.complaint_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_draft_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  payload JSONB NOT NULL,
  sync_state TEXT NOT NULL DEFAULT 'synced' CHECK (sync_state IN ('pending_upload', 'synced', 'sync_failed')),
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, client_draft_id)
);

-- 13. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE, -- NULL only for global verified public safety alerts
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (
    kind IN ('submission_reminder', 'draft_reminder', 'reference_reminder', 'verified_status_update', 'public_safety_alert')
  ),
  title_en TEXT NOT NULL,
  title_ta TEXT NOT NULL,
  body_en TEXT NOT NULL,
  body_ta TEXT NOT NULL,
  source_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. admin_users
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'moderator' CHECK (role IN ('super_admin', 'directory_admin', 'moderator')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. department_source_verifications
CREATE TABLE IF NOT EXISTS public.department_source_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id TEXT NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  verified_by UUID REFERENCES public.admin_users(user_id) ON DELETE SET NULL,
  source_url TEXT NOT NULL,
  http_status INTEGER,
  verification_status TEXT NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('verified', 'needs_review', 'unreachable')),
  notes TEXT NOT NULL DEFAULT '',
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Abuse / Data Deletion Reports Table (auxiliary governance)
CREATE TABLE IF NOT EXISTS public.privacy_and_abuse_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  complaint_id UUID REFERENCES public.complaints(id) ON DELETE SET NULL,
  request_type TEXT NOT NULL CHECK (request_type IN ('account_deletion', 'data_export', 'data_deletion', 'abuse_report')),
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Automatic coarsening of public map grid & geography point on complaints insert/update
CREATE OR REPLACE FUNCTION public.prepare_complaint_geo()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.exact_latitude IS NOT NULL AND NEW.exact_longitude IS NOT NULL THEN
    NEW.exact_location = ST_SetSRID(ST_MakePoint(NEW.exact_longitude, NEW.exact_latitude), 4326)::geography;
    -- Snap public coordinates to ~0.003 deg (~330m) grid to prevent home-address disclosure
    NEW.public_grid_latitude = ROUND((NEW.exact_latitude / 0.003)::numeric, 0)::double precision * 0.003;
    NEW.public_grid_longitude = ROUND((NEW.exact_longitude / 0.003)::numeric, 0)::double precision * 0.003;
  ELSE
    NEW.exact_location = NULL;
    NEW.public_grid_latitude = NULL;
    NEW.public_grid_longitude = NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_complaints_geo ON public.complaints;
CREATE TRIGGER trg_complaints_geo
BEFORE INSERT OR UPDATE OF exact_latitude, exact_longitude ON public.complaints
FOR EACH ROW EXECUTE FUNCTION public.prepare_complaint_geo();

-- Apply updated_at triggers
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users', 'user_profiles', 'complaint_categories', 'complaint_subcategories',
    'departments', 'department_jurisdictions', 'department_category_mappings',
    'complaints', 'official_submission_references', 'complaint_drafts',
    'admin_users', 'privacy_and_abuse_requests'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END;
$$;

-- Privacy-safe anonymized view for Civic Issue Map (never exposes user_id, phone, exact lat/lng, or private house street)
CREATE OR REPLACE VIEW public.public_civic_issue_summaries AS
SELECT
  c.id,
  c.reference_code,
  c.category_id,
  c.subcategory_id,
  c.selected_department_id,
  c.locality,
  c.zone_name,
  c.public_grid_latitude AS latitude,
  c.public_grid_longitude AS longitude,
  c.status,
  c.created_at
FROM public.complaints c
WHERE
  c.is_public_map_visible = TRUE
  AND c.is_moderated_hidden = FALSE
  AND c.status <> 'draft';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_complaints_user_created ON public.complaints (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_category_locality ON public.complaints (category_id, locality, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_geo ON public.complaints USING GIST (exact_location);
CREATE INDEX IF NOT EXISTS idx_jurisdictions_geo ON public.department_jurisdictions USING GIST (boundary_point);
CREATE INDEX IF NOT EXISTS idx_jurisdictions_dept_locality ON public.department_jurisdictions (department_id, locality_name);
CREATE INDEX IF NOT EXISTS idx_mappings_cat_subcat ON public.department_category_mappings (category_id, subcategory_id, priority_rank);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs (created_at DESC);

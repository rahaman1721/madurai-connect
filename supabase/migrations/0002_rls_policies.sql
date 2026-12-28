-- 0002_rls_policies.sql
-- Strict Row Level Security (RLS) isolating citizen data & enforcing backend admin authorization

CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users a
    WHERE a.user_id = auth.uid()
      AND a.is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_admin() TO authenticated, anon;

-- Enable RLS on all 16 core tables + auxiliary governance table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.department_jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.department_category_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.official_submission_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.department_source_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_and_abuse_requests ENABLE ROW LEVEL SECURITY;

-- 1. users & 2. user_profiles (Owner or Active Admin only)
CREATE POLICY "users_select_own" ON public.users
  FOR SELECT USING (auth.uid() = id OR public.is_active_admin());
CREATE POLICY "users_insert_own" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (auth.uid() = id OR public.is_active_admin())
  WITH CHECK (auth.uid() = id OR public.is_active_admin());

CREATE POLICY "profiles_select_own" ON public.user_profiles
  FOR SELECT USING (auth.uid() = user_id OR public.is_active_admin());
CREATE POLICY "profiles_insert_own" ON public.user_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "profiles_update_own" ON public.user_profiles
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Public Read-Only Reference Catalogs (Admin Write Only)
CREATE POLICY "categories_public_read" ON public.complaint_categories
  FOR SELECT USING (is_active = TRUE OR public.is_active_admin());
CREATE POLICY "categories_admin_write" ON public.complaint_categories
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "subcategories_public_read" ON public.complaint_subcategories
  FOR SELECT USING (is_active = TRUE OR public.is_active_admin());
CREATE POLICY "subcategories_admin_write" ON public.complaint_subcategories
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "departments_public_read" ON public.departments
  FOR SELECT USING (is_active = TRUE OR public.is_active_admin());
CREATE POLICY "departments_admin_write" ON public.departments
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "jurisdictions_public_read" ON public.department_jurisdictions
  FOR SELECT USING (TRUE);
CREATE POLICY "jurisdictions_admin_write" ON public.department_jurisdictions
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "mappings_public_read" ON public.department_category_mappings
  FOR SELECT USING (is_active = TRUE OR public.is_active_admin());
CREATE POLICY "mappings_admin_write" ON public.department_category_mappings
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

CREATE POLICY "verifications_public_read" ON public.department_source_verifications
  FOR SELECT USING (TRUE);
CREATE POLICY "verifications_admin_write" ON public.department_source_verifications
  FOR ALL USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

-- Citizen Private Complaint Records (Strictly owner or active admin; public map reads public_civic_issue_summaries view)
CREATE POLICY "complaints_owner_select" ON public.complaints
  FOR SELECT USING (auth.uid() = user_id OR public.is_active_admin());
CREATE POLICY "complaints_owner_insert" ON public.complaints
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "complaints_owner_update" ON public.complaints
  FOR UPDATE USING (auth.uid() = user_id OR public.is_active_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_active_admin());
CREATE POLICY "complaints_owner_delete" ON public.complaints
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "attachments_owner_all" ON public.complaint_attachments
  FOR ALL USING (auth.uid() = user_id OR public.is_active_admin())
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "status_history_owner_read" ON public.complaint_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.complaints c
      WHERE c.id = complaint_id AND (c.user_id = auth.uid() OR public.is_active_admin())
    )
  );
CREATE POLICY "status_history_owner_insert" ON public.complaint_status_history
  FOR INSERT WITH CHECK (
    (
      EXISTS (SELECT 1 FROM public.complaints c WHERE c.id = complaint_id AND c.user_id = auth.uid())
      AND new_status IN ('draft', 'ready_for_official_submission', 'official_channel_opened', 'submitted_user_confirmed', 'reopened')
      AND verification_source IN ('system_local', 'user_reported')
    )
    OR public.is_active_admin()
  );

CREATE POLICY "official_refs_owner_all" ON public.official_submission_references
  FOR ALL USING (auth.uid() = user_id OR public.is_active_admin())
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "drafts_owner_all" ON public.complaint_drafts
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "notifications_owner_read" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL OR public.is_active_admin());
CREATE POLICY "notifications_owner_update" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "notifications_admin_insert" ON public.notifications
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_active_admin());

-- Admin Governance & Audit Tables
CREATE POLICY "admin_users_self_or_admin_read" ON public.admin_users
  FOR SELECT USING (auth.uid() = user_id OR public.is_active_admin());
CREATE POLICY "admin_users_super_write" ON public.admin_users
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.admin_users a WHERE a.user_id = auth.uid() AND a.role = 'super_admin' AND a.is_active = TRUE)
  );

CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT USING (public.is_active_admin());
CREATE POLICY "audit_logs_authenticated_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (auth.uid() = actor_user_id OR public.is_active_admin());

CREATE POLICY "privacy_requests_owner_or_admin" ON public.privacy_and_abuse_requests
  FOR ALL USING (auth.uid() = user_id OR public.is_active_admin())
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Grant anonymized map view read access
GRANT SELECT ON public.public_civic_issue_summaries TO anon, authenticated;

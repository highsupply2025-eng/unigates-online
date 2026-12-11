-- Isolated Multi-Tenant Workspace Schema for UNIGATES Institutions
-- Every college, institute, school, language center, training center, or tutoring center
-- is strictly isolated by institution_id (references public.college_registrations.id).

CREATE TABLE IF NOT EXISTS public.workspace_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.college_registrations(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  role_category TEXT NOT NULL CHECK (role_category IN ('staff', 'student')),
  job_title TEXT NOT NULL,
  permissions JSONB NOT NULL DEFAULT '{"create_live":false,"upload_lecture":false,"upload_assignment":false,"manage_exams":false,"approve_exam_results":false}'::jsonb,
  exam_approval_level INTEGER NOT NULL DEFAULT 0 CHECK (exam_approval_level BETWEEN 0 AND 3),
  used BOOLEAN NOT NULL DEFAULT false,
  used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  used_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.college_registrations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role_category TEXT NOT NULL CHECK (role_category IN ('admin', 'staff', 'student')),
  job_title TEXT NOT NULL,
  permissions JSONB NOT NULL DEFAULT '{"create_live":false,"upload_lecture":false,"upload_assignment":false,"manage_exams":false,"approve_exam_results":false}'::jsonb,
  exam_approval_level INTEGER NOT NULL DEFAULT 0 CHECK (exam_approval_level BETWEEN 0 AND 3),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institution_id, email)
);

CREATE TABLE IF NOT EXISTS public.workspace_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.college_registrations(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('live', 'lecture', 'assignment', 'exam')),
  title TEXT NOT NULL,
  description TEXT,
  url TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workspace_exam_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.college_registrations(id) ON DELETE CASCADE,
  exam_id UUID REFERENCES public.workspace_items(id) ON DELETE SET NULL,
  exam_title TEXT NOT NULL,
  student_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  student_name TEXT NOT NULL,
  score NUMERIC NOT NULL DEFAULT 0,
  max_score NUMERIC NOT NULL DEFAULT 100,
  current_level INTEGER NOT NULL DEFAULT 1 CHECK (current_level BETWEEN 1 AND 3),
  max_level INTEGER NOT NULL DEFAULT 3 CHECK (max_level BETWEEN 1 AND 3),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approvals JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workspace_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.college_registrations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_name TEXT NOT NULL,
  sender_title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'text' CHECK (kind IN ('text', 'video_call')),
  room_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ws_invitations_inst ON public.workspace_invitations(institution_id);
CREATE INDEX IF NOT EXISTS idx_ws_members_inst ON public.workspace_members(institution_id);
CREATE INDEX IF NOT EXISTS idx_ws_members_user ON public.workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_ws_items_inst ON public.workspace_items(institution_id);
CREATE INDEX IF NOT EXISTS idx_ws_results_inst ON public.workspace_exam_results(institution_id);
CREATE INDEX IF NOT EXISTS idx_ws_messages_inst ON public.workspace_messages(institution_id);

-- Helper: returns TRUE if current authenticated user belongs to _institution_id
-- (either as the approved institution email owner or as a member in workspace_members)
CREATE OR REPLACE FUNCTION public.is_workspace_member(_institution_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.college_registrations cr
    WHERE cr.id = _institution_id
      AND lower(cr.email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  )
  OR EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.institution_id = _institution_id
      AND (wm.user_id = auth.uid() OR lower(wm.email) = lower(COALESCE(auth.jwt() ->> 'email', '')))
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_admin(_institution_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.college_registrations cr
    WHERE cr.id = _institution_id
      AND lower(cr.email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
  )
  OR EXISTS (
    SELECT 1 FROM public.workspace_members wm
    WHERE wm.institution_id = _institution_id
      AND wm.role_category = 'admin'
      AND (wm.user_id = auth.uid() OR lower(wm.email) = lower(COALESCE(auth.jwt() ->> 'email', '')))
  );
$$;

ALTER TABLE public.workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_messages ENABLE ROW LEVEL SECURITY;

-- Strict tenant isolation policies
DROP POLICY IF EXISTS "ws_inv_read_by_code_or_admin" ON public.workspace_invitations;
CREATE POLICY "ws_inv_read_by_code_or_admin"
ON public.workspace_invitations FOR SELECT
TO anon, authenticated
USING (used = false OR public.is_workspace_admin(institution_id));

DROP POLICY IF EXISTS "ws_inv_admin_insert" ON public.workspace_invitations;
CREATE POLICY "ws_inv_admin_insert"
ON public.workspace_invitations FOR INSERT
TO authenticated
WITH CHECK (public.is_workspace_admin(institution_id));

DROP POLICY IF EXISTS "ws_inv_admin_update" ON public.workspace_invitations;
CREATE POLICY "ws_inv_admin_update"
ON public.workspace_invitations FOR UPDATE
TO authenticated
USING (public.is_workspace_admin(institution_id) OR used = false);

DROP POLICY IF EXISTS "ws_inv_admin_delete" ON public.workspace_invitations;
CREATE POLICY "ws_inv_admin_delete"
ON public.workspace_invitations FOR DELETE
TO authenticated
USING (public.is_workspace_admin(institution_id));

DROP POLICY IF EXISTS "ws_members_read" ON public.workspace_members;
CREATE POLICY "ws_members_read"
ON public.workspace_members FOR SELECT
TO authenticated
USING (public.is_workspace_member(institution_id));

DROP POLICY IF EXISTS "ws_members_insert" ON public.workspace_members;
CREATE POLICY "ws_members_insert"
ON public.workspace_members FOR INSERT
TO authenticated
WITH CHECK (public.is_workspace_admin(institution_id) OR user_id = auth.uid());

DROP POLICY IF EXISTS "ws_members_update" ON public.workspace_members;
CREATE POLICY "ws_members_update"
ON public.workspace_members FOR UPDATE
TO authenticated
USING (public.is_workspace_admin(institution_id));

DROP POLICY IF EXISTS "ws_members_delete" ON public.workspace_members;
CREATE POLICY "ws_members_delete"
ON public.workspace_members FOR DELETE
TO authenticated
USING (public.is_workspace_admin(institution_id));

DROP POLICY IF EXISTS "ws_items_read" ON public.workspace_items;
CREATE POLICY "ws_items_read"
ON public.workspace_items FOR SELECT
TO authenticated
USING (public.is_workspace_member(institution_id));

DROP POLICY IF EXISTS "ws_items_insert" ON public.workspace_items;
CREATE POLICY "ws_items_insert"
ON public.workspace_items FOR INSERT
TO authenticated
WITH CHECK (public.is_workspace_member(institution_id));

DROP POLICY IF EXISTS "ws_items_delete" ON public.workspace_items;
CREATE POLICY "ws_items_delete"
ON public.workspace_items FOR DELETE
TO authenticated
USING (public.is_workspace_admin(institution_id) OR created_by = auth.uid());

DROP POLICY IF EXISTS "ws_results_read" ON public.workspace_exam_results;
CREATE POLICY "ws_results_read"
ON public.workspace_exam_results FOR SELECT
TO authenticated
USING (public.is_workspace_member(institution_id));

DROP POLICY IF EXISTS "ws_results_insert" ON public.workspace_exam_results;
CREATE POLICY "ws_results_insert"
ON public.workspace_exam_results FOR INSERT
TO authenticated
WITH CHECK (public.is_workspace_member(institution_id));

DROP POLICY IF EXISTS "ws_results_update" ON public.workspace_exam_results;
CREATE POLICY "ws_results_update"
ON public.workspace_exam_results FOR UPDATE
TO authenticated
USING (public.is_workspace_member(institution_id));

DROP POLICY IF EXISTS "ws_messages_read" ON public.workspace_messages;
CREATE POLICY "ws_messages_read"
ON public.workspace_messages FOR SELECT
TO authenticated
USING (public.is_workspace_member(institution_id));

DROP POLICY IF EXISTS "ws_messages_insert" ON public.workspace_messages;
CREATE POLICY "ws_messages_insert"
ON public.workspace_messages FOR INSERT
TO authenticated
WITH CHECK (public.is_workspace_member(institution_id));

NOTIFY pgrst, 'reload schema';

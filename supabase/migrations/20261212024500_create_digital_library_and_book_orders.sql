-- Digital Library Catalog & Per-Institution Digital Copy Licensing
-- Platform Admin uploads books with prices to platform_library_books (Dar Obeid / UNIGATES).
-- Institution Admins order digital copy quantities; Platform Admin approves payment.
-- Only remaining approved copies can be assigned to students during student invitation/registration.

ALTER TABLE public.workspace_invitations
  ADD COLUMN IF NOT EXISTS assigned_book_order_ids JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.platform_library_books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  author TEXT,
  description TEXT,
  price_per_copy NUMERIC NOT NULL DEFAULT 0 CHECK (price_per_copy >= 0),
  currency TEXT NOT NULL DEFAULT 'EGP',
  cover_url TEXT,
  file_url TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.institution_book_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.college_registrations(id) ON DELETE CASCADE,
  institution_name TEXT NOT NULL DEFAULT '',
  book_id UUID NOT NULL REFERENCES public.platform_library_books(id) ON DELETE CASCADE,
  book_title TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC NOT NULL DEFAULT 0,
  total_price NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  payment_reference TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  used_copies INTEGER NOT NULL DEFAULT 0 CHECK (used_copies >= 0),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_assigned_books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.college_registrations(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.institution_book_orders(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.platform_library_books(id) ON DELETE CASCADE,
  book_title TEXT NOT NULL,
  student_email TEXT,
  student_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  invitation_id UUID REFERENCES public.workspace_invitations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inst_book_orders_inst ON public.institution_book_orders(institution_id);
CREATE INDEX IF NOT EXISTS idx_student_assigned_inst ON public.student_assigned_books(institution_id);
CREATE INDEX IF NOT EXISTS idx_student_assigned_user ON public.student_assigned_books(student_user_id);

-- Helper: Platform Admin check
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT lower(COALESCE(auth.jwt() ->> 'email', '')) IN ('highsupply2025@gmail.com', 'darobaid@unigates.online')
    OR EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin' AND ur.approved = true
    );
$$;

ALTER TABLE public.platform_library_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_book_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_assigned_books ENABLE ROW LEVEL SECURITY;

-- Books catalog policies
DROP POLICY IF EXISTS "lib_books_read_auth" ON public.platform_library_books;
CREATE POLICY "lib_books_read_auth"
ON public.platform_library_books FOR SELECT
TO authenticated
USING (active = true OR public.is_platform_admin());

DROP POLICY IF EXISTS "lib_books_admin_all" ON public.platform_library_books;
CREATE POLICY "lib_books_admin_all"
ON public.platform_library_books FOR ALL
TO authenticated
USING (public.is_platform_admin())
WITH CHECK (public.is_platform_admin());

-- Book orders policies (isolated per institution + platform admin)
DROP POLICY IF EXISTS "book_orders_read" ON public.institution_book_orders;
CREATE POLICY "book_orders_read"
ON public.institution_book_orders FOR SELECT
TO authenticated
USING (public.is_platform_admin() OR public.is_workspace_admin(institution_id));

DROP POLICY IF EXISTS "book_orders_insert" ON public.institution_book_orders;
CREATE POLICY "book_orders_insert"
ON public.institution_book_orders FOR INSERT
TO authenticated
WITH CHECK (public.is_workspace_admin(institution_id));

DROP POLICY IF EXISTS "book_orders_update" ON public.institution_book_orders;
CREATE POLICY "book_orders_update"
ON public.institution_book_orders FOR UPDATE
TO authenticated
USING (public.is_platform_admin() OR public.is_workspace_member(institution_id));

DROP POLICY IF EXISTS "book_orders_delete" ON public.institution_book_orders;
CREATE POLICY "book_orders_delete"
ON public.institution_book_orders FOR DELETE
TO authenticated
USING (public.is_platform_admin());

-- Assigned books policies (isolated per institution)
DROP POLICY IF EXISTS "assigned_books_read" ON public.student_assigned_books;
CREATE POLICY "assigned_books_read"
ON public.student_assigned_books FOR SELECT
TO authenticated
USING (public.is_platform_admin() OR public.is_workspace_member(institution_id));

DROP POLICY IF EXISTS "assigned_books_insert" ON public.student_assigned_books;
CREATE POLICY "assigned_books_insert"
ON public.student_assigned_books FOR INSERT
TO authenticated
WITH CHECK (public.is_workspace_member(institution_id));

NOTIFY pgrst, 'reload schema';

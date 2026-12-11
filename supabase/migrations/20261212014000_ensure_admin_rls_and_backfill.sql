-- 1. Ensure logo_url and type columns exist on college_registrations
ALTER TABLE public.college_registrations
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'college',
  ADD COLUMN IF NOT EXISTS message TEXT;

-- 2. Grant admin role in user_roles to approved platform admin emails
INSERT INTO public.user_roles (user_id, role, approved)
SELECT u.id, 'admin'::public.app_role, true
FROM auth.users u
WHERE lower(u.email) IN ('highsupply2025@gmail.com', 'darobaid@unigates.online')
ON CONFLICT (user_id, role) DO UPDATE SET approved = true;

-- 3. Ensure admin can always read and update college_registrations
DROP POLICY IF EXISTS "Platform admin emails can view college_registrations" ON public.college_registrations;
CREATE POLICY "Platform admin emails can view college_registrations"
ON public.college_registrations
FOR SELECT
TO authenticated
USING (
  lower(auth.jwt() ->> 'email') IN ('highsupply2025@gmail.com', 'darobaid@unigates.online')
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'admin' AND ur.approved = true
  )
);

DROP POLICY IF EXISTS "Platform admin emails can update college_registrations" ON public.college_registrations;
CREATE POLICY "Platform admin emails can update college_registrations"
ON public.college_registrations
FOR UPDATE
TO authenticated
USING (
  lower(auth.jwt() ->> 'email') IN ('highsupply2025@gmail.com', 'darobaid@unigates.online')
  OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role = 'admin' AND ur.approved = true
  )
);

-- 4. Backfill any institution admin users already created in auth.users (like تجارة شبين) into college_registrations
INSERT INTO public.college_registrations (
  college_name,
  dean_name,
  city,
  email,
  phone,
  student_count,
  status,
  type,
  message
)
SELECT
  COALESCE(NULLIF(u.raw_user_meta_data ->> 'institution_name', ''), NULLIF(u.raw_user_meta_data ->> 'full_name', ''), u.email),
  COALESCE(NULLIF(u.raw_user_meta_data ->> 'manager_name', ''), NULLIF(u.raw_user_meta_data ->> 'full_name', ''), 'مسؤول المؤسسة'),
  COALESCE(NULLIF(u.raw_user_meta_data ->> 'city', ''), 'غير محدد'),
  lower(u.email),
  COALESCE(NULLIF(u.raw_user_meta_data ->> 'phone', ''), '-'),
  0,
  'pending',
  COALESCE(NULLIF(u.raw_user_meta_data ->> 'institution_type', ''), 'college'),
  'تم استرجاع الطلب تلقائياً من حساب المؤسسة المسجل للمراجعة والاعتماد من قبل الإدارة.'
FROM auth.users u
WHERE (
  u.raw_user_meta_data ->> 'account_nature' = 'institution_administration'
  OR u.raw_user_meta_data ->> 'role' = 'institution_admin'
)
AND NOT EXISTS (
  SELECT 1 FROM public.college_registrations cr
  WHERE lower(cr.email) = lower(u.email)
);

NOTIFY pgrst, 'reload schema';

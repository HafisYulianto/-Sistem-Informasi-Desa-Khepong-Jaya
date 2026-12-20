-- Phase 1: authorization hardening.
-- Review and apply manually in the intended Supabase project. Do not run automatically.

BEGIN;

-- Never derive database authorization from user-editable Auth metadata.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'Operator Desa'),
        'editor'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

-- Replace broad profile policies. Profiles are not public authorization data.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'super_admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_editor()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
    );
$$;

DROP POLICY IF EXISTS "Public read profiles" ON public.profiles;
DROP POLICY IF EXISTS "User update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Super admin manage profiles" ON public.profiles;
DROP POLICY IF EXISTS "User read own profile" ON public.profiles;

CREATE POLICY "User read own profile" ON public.profiles
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Super admin manage profiles" ON public.profiles
FOR ALL
USING (
    public.is_super_admin()
)
WITH CHECK (
    public.is_super_admin()
);

-- Storage mutations are restricted to CMS roles; public reads remain unchanged.
DROP POLICY IF EXISTS "Authenticated user media upload" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated user media update" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated user media delete" ON storage.objects;
DROP POLICY IF EXISTS "CMS roles media upload" ON storage.objects;
DROP POLICY IF EXISTS "CMS roles media update" ON storage.objects;
DROP POLICY IF EXISTS "CMS roles media delete" ON storage.objects;

CREATE POLICY "CMS roles media upload" ON storage.objects
FOR INSERT
WITH CHECK (
    bucket_id = 'desa-media' AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
    )
);

CREATE POLICY "CMS roles media update" ON storage.objects
FOR UPDATE
USING (
    bucket_id = 'desa-media' AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
    )
)
WITH CHECK (
    bucket_id = 'desa-media' AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
    )
);

CREATE POLICY "CMS roles media delete" ON storage.objects
FOR DELETE
USING (
    bucket_id = 'desa-media' AND EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('super_admin', 'editor')
    )
);

-- Site settings and complaint administration are super_admin-only.
DROP POLICY IF EXISTS "Admin manage settings" ON public.site_settings;
DROP POLICY IF EXISTS "Super admin manage settings" ON public.site_settings;
CREATE POLICY "Super admin manage settings" ON public.site_settings
FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Public read public complaints" ON public.public_complaints;
DROP POLICY IF EXISTS "Admin manage complaints" ON public.public_complaints;
DROP POLICY IF EXISTS "Super admin read complaints" ON public.public_complaints;
DROP POLICY IF EXISTS "Super admin manage complaints" ON public.public_complaints;
CREATE POLICY "Public read public complaints" ON public.public_complaints
FOR SELECT USING (is_public = true AND auth.role() = 'anon');
CREATE POLICY "Super admin read complaints" ON public.public_complaints
FOR SELECT USING (public.is_super_admin());
CREATE POLICY "Super admin manage complaints" ON public.public_complaints
FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

COMMIT;

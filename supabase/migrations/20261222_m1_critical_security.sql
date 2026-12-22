-- Apply as the database owner after verifying the existing super_admin accounts.
-- Supports the verified legacy database and databases already hardened by Phase 1.
BEGIN;

CREATE SCHEMA IF NOT EXISTS cms_authorization;
REVOKE ALL ON SCHEMA cms_authorization FROM PUBLIC, anon, authenticated, service_role;

ALTER TABLE public.profiles ALTER COLUMN role DROP DEFAULT;
ALTER TABLE public.profiles ALTER COLUMN role DROP NOT NULL;
ALTER TABLE public.public_complaints ALTER COLUMN is_public SET DEFAULT false;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, role)
    VALUES (
        NEW.id,
        COALESCE(NULLIF(pg_catalog.btrim(NEW.raw_user_meta_data->>'full_name'), ''), 'Pengguna'),
        NULL
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION cms_authorization.current_cms_role()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT role FROM public.profiles WHERE id = (SELECT auth.uid());
$$;
REVOKE ALL ON FUNCTION cms_authorization.current_cms_role() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION cms_authorization.current_cms_role() TO authenticated;

-- Reset both table and any column ACLs on the known application tables.
-- Existing Supabase-managed Storage grants are left to Storage policies.
DO $$
DECLARE
    relation_name text;
    column_list text;
BEGIN
    FOREACH relation_name IN ARRAY ARRAY[
        'profiles', 'site_settings', 'homepage_sections', 'pages', 'village_officials',
        'categories', 'posts', 'apbdes_records', 'umkm_products', 'gallery_albums',
        'gallery_items', 'public_complaints'
    ]
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', relation_name);
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated, service_role', relation_name);
        SELECT string_agg(format('%I', a.attname), ', ') INTO column_list
        FROM pg_attribute a
        WHERE a.attrelid = format('public.%I', relation_name)::regclass
          AND a.attnum > 0 AND NOT a.attisdropped AND a.attacl IS NOT NULL;
        IF column_list IS NOT NULL THEN
            EXECUTE format(
                'REVOKE ALL (%s) ON TABLE public.%I FROM PUBLIC, anon, authenticated, service_role',
                column_list, relation_name
            );
        END IF;
    END LOOP;
END;
$$;

DROP POLICY IF EXISTS "Public read profiles" ON public.profiles;
DROP POLICY IF EXISTS "User update own profile" ON public.profiles;
DROP POLICY IF EXISTS "User read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Super admin manage profiles" ON public.profiles;
CREATE POLICY "Read own profile or super admin read" ON public.profiles
FOR SELECT TO authenticated
USING (id = (SELECT auth.uid()) OR (SELECT cms_authorization.current_cms_role()) = 'super_admin');
CREATE POLICY "Super admin change another user's role" ON public.profiles
FOR UPDATE TO authenticated
USING (id <> (SELECT auth.uid()) AND (SELECT cms_authorization.current_cms_role()) = 'super_admin')
WITH CHECK (id <> (SELECT auth.uid()) AND (SELECT cms_authorization.current_cms_role()) = 'super_admin');
GRANT SELECT, UPDATE (role) ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Public read settings" ON public.site_settings;
DROP POLICY IF EXISTS "Admin manage settings" ON public.site_settings;
DROP POLICY IF EXISTS "Super admin manage settings" ON public.site_settings;
CREATE POLICY "Read public website settings" ON public.site_settings
FOR SELECT TO anon, authenticated
USING (key IN ('identity', 'theme', 'navigation', 'footer'));
CREATE POLICY "Super admin manage website settings" ON public.site_settings
FOR ALL TO authenticated
USING ((SELECT cms_authorization.current_cms_role()) = 'super_admin')
WITH CHECK ((SELECT cms_authorization.current_cms_role()) = 'super_admin');
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.site_settings TO authenticated;

-- Split public reads from CMS mutations so anon does not execute the role helper.
DO $$
DECLARE
    entry record;
BEGIN
    FOR entry IN SELECT * FROM (VALUES
        ('homepage_sections', 'Public read active homepage sections', 'Admin manage homepage sections', 'is_active'),
        ('pages', 'Public read published pages', 'Admin manage pages', 'status = ''published'''),
        ('village_officials', 'Public read active officials', 'Admin manage officials', 'is_active'),
        ('categories', 'Public read categories', 'Admin manage categories', 'true'),
        ('posts', 'Public read published posts', 'Admin manage posts', 'status = ''published'''),
        ('apbdes_records', 'Public read apbdes', 'Admin manage apbdes', 'true'),
        ('umkm_products', 'Public read active umkm', 'Admin manage umkm', 'is_active'),
        ('gallery_albums', 'Public read gallery albums', 'Admin manage gallery albums', 'true'),
        ('gallery_items', 'Public read gallery items', 'Admin manage gallery items', 'true')
    ) AS known(table_name, read_policy, manage_policy, public_filter)
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', entry.read_policy, entry.table_name);
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', entry.manage_policy, entry.table_name);
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (%s)',
            entry.read_policy, entry.table_name, entry.public_filter
        );
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR ALL TO authenticated
             USING ((SELECT cms_authorization.current_cms_role()) IN (''editor'', ''super_admin''))
             WITH CHECK ((SELECT cms_authorization.current_cms_role()) IN (''editor'', ''super_admin''))',
            entry.manage_policy, entry.table_name
        );
        EXECUTE format('GRANT SELECT ON public.%I TO anon, authenticated', entry.table_name);
        EXECUTE format('GRANT INSERT, UPDATE, DELETE ON public.%I TO authenticated', entry.table_name);
    END LOOP;
END;
$$;

DROP POLICY IF EXISTS "Public insert complaint" ON public.public_complaints;
DROP POLICY IF EXISTS "Public read public complaints" ON public.public_complaints;
DROP POLICY IF EXISTS "Admin manage complaints" ON public.public_complaints;
DROP POLICY IF EXISTS "Super admin read complaints" ON public.public_complaints;
DROP POLICY IF EXISTS "Super admin manage complaints" ON public.public_complaints;
CREATE POLICY "Super admin read private complaints" ON public.public_complaints
FOR SELECT TO authenticated USING ((SELECT cms_authorization.current_cms_role()) = 'super_admin');
CREATE POLICY "Super admin respond to private complaints" ON public.public_complaints
FOR UPDATE TO authenticated
USING ((SELECT cms_authorization.current_cms_role()) = 'super_admin')
WITH CHECK ((SELECT cms_authorization.current_cms_role()) = 'super_admin');
GRANT SELECT, UPDATE (status, official_response, updated_at) ON public.public_complaints TO authenticated;

-- Until a publication contract is approved, there is no public complaint query.
-- Intake accepts only the fields used by the resident form and returns no data.
CREATE OR REPLACE FUNCTION public.submit_citizen_complaint(
    p_name text, p_nik text, p_phone text, p_title text, p_description text
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    citizen_name text := pg_catalog.btrim(p_name);
    citizen_nik text := NULLIF(pg_catalog.btrim(p_nik), '');
    citizen_phone text := pg_catalog.btrim(p_phone);
    complaint_title text := pg_catalog.btrim(p_title);
    complaint_description text := pg_catalog.btrim(p_description);
BEGIN
    IF citizen_name IS NULL OR pg_catalog.char_length(citizen_name) NOT BETWEEN 1 AND 120
       OR (citizen_nik IS NOT NULL AND citizen_nik !~ '^[0-9]{16}$')
       OR citizen_phone IS NULL OR pg_catalog.char_length(citizen_phone) > 25
       OR citizen_phone !~ '^\+?[0-9][0-9 ()-]{6,24}$'
       OR complaint_title IS NULL OR pg_catalog.char_length(complaint_title) NOT BETWEEN 1 AND 160
       OR complaint_description IS NULL OR pg_catalog.char_length(complaint_description) NOT BETWEEN 1 AND 5000
    THEN
        RAISE EXCEPTION 'Invalid complaint fields' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.public_complaints (citizen_name, citizen_nik, citizen_phone, title, description, status, is_public)
    VALUES (citizen_name, citizen_nik, citizen_phone, complaint_title, complaint_description, 'menunggu', false);
END;
$$;
REVOKE ALL ON FUNCTION public.submit_citizen_complaint(text, text, text, text, text)
FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.submit_citizen_complaint(text, text, text, text, text) TO anon, authenticated;

DROP POLICY IF EXISTS "Authenticated user media upload" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated user media update" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated user media delete" ON storage.objects;
DROP POLICY IF EXISTS "CMS roles media upload" ON storage.objects;
DROP POLICY IF EXISTS "CMS roles media update" ON storage.objects;
DROP POLICY IF EXISTS "CMS roles media delete" ON storage.objects;
CREATE POLICY "CMS roles media upload" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'desa-media' AND (SELECT cms_authorization.current_cms_role()) IN ('editor', 'super_admin'));
CREATE POLICY "CMS roles media update" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'desa-media' AND (SELECT cms_authorization.current_cms_role()) IN ('editor', 'super_admin'))
WITH CHECK (bucket_id = 'desa-media' AND (SELECT cms_authorization.current_cms_role()) IN ('editor', 'super_admin'));
CREATE POLICY "CMS roles media delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'desa-media' AND (SELECT cms_authorization.current_cms_role()) IN ('editor', 'super_admin'));

DROP FUNCTION IF EXISTS public.is_admin_or_editor();
DROP FUNCTION IF EXISTS public.is_super_admin();

COMMIT;

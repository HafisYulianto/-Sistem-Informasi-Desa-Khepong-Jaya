-- Run with psql -X -v ON_ERROR_STOP=1 on an isolated synthetic database.
BEGIN;

INSERT INTO auth.users (id, raw_user_meta_data) VALUES
('00000000-0000-0000-0000-000000000001', '{"full_name":"Synthetic resident","role":"super_admin"}'),
('00000000-0000-0000-0000-000000000002', '{}'),
('00000000-0000-0000-0000-000000000003', '{}');
UPDATE public.profiles SET role = 'editor' WHERE id = '00000000-0000-0000-0000-000000000002';
UPDATE public.profiles SET role = 'super_admin' WHERE id = '00000000-0000-0000-0000-000000000003';

INSERT INTO public.site_settings (key, value) VALUES ('identity', '{}'), ('private_fixture', '{}');
INSERT INTO public.posts (title, slug, content, status) VALUES
('Synthetic public post', 'm1-public-fixture', 'Fixture', 'published'),
('Synthetic draft', 'm1-draft-fixture', 'Fixture', 'draft');
INSERT INTO public.public_complaints (citizen_name, title, description, is_public)
VALUES ('Synthetic historic resident', 'Historic fixture', 'Fixture', true);
INSERT INTO storage.objects (id, bucket_id, name) VALUES (1, 'desa-media', 'fixture.webp');

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' AND role IS NULL
    ) THEN
        RAISE EXCEPTION 'New users must receive a profile without a CMS role';
    END IF;
    IF has_function_privilege('anon', 'public.handle_new_user()', 'EXECUTE')
        OR has_function_privilege('authenticated', 'public.handle_new_user()', 'EXECUTE')
        OR has_schema_privilege('authenticated', 'cms_authorization', 'USAGE') THEN
        RAISE EXCEPTION 'Trigger and policy helper must stay outside the public API';
    END IF;
END;
$$;

SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.role', 'anon', true);
DO $$
BEGIN
    IF (SELECT count(*) FROM public.posts WHERE slug LIKE 'm1-%') <> 1
       OR NOT EXISTS (SELECT 1 FROM public.site_settings WHERE key = 'identity')
       OR EXISTS (SELECT 1 FROM public.site_settings WHERE key = 'private_fixture')
       OR NOT EXISTS (SELECT 1 FROM storage.objects WHERE id = 1) THEN
        RAISE EXCEPTION 'Public content, settings or Storage read policy changed unexpectedly';
    END IF;
    IF has_any_column_privilege(current_user, 'public.public_complaints', 'SELECT')
        OR has_any_column_privilege(current_user, 'public.public_complaints', 'INSERT')
        OR has_table_privilege(current_user,'public.profiles','SELECT')
        OR has_table_privilege(current_user,'public.site_settings','INSERT') THEN
        RAISE EXCEPTION 'Anonymous role received forbidden table privileges';
    END IF;
    PERFORM public.submit_citizen_complaint(
        'Synthetic resident', NULL, '08123456789', 'Private fixture', 'Synthetic report'
    );
    BEGIN
        PERFORM public.submit_citizen_complaint(
            'Synthetic resident', 'invalid-NIK', '08123456789', 'Invalid fixture', 'Synthetic report'
        );
        RAISE EXCEPTION 'Invalid intake was accepted';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
END;
$$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
DO $$
BEGIN
    IF (SELECT count(*) FROM public.profiles) <> 1
        OR EXISTS (SELECT 1 FROM public.public_complaints)
        OR EXISTS (SELECT 1 FROM public.posts WHERE slug = 'm1-draft-fixture') THEN
        RAISE EXCEPTION 'Resident received privileged rows';
    END IF;
    UPDATE public.profiles SET role = 'super_admin' WHERE id = auth.uid();
    IF FOUND THEN RAISE EXCEPTION 'Resident role update was allowed'; END IF;
    UPDATE public.site_settings SET value = '{"fixture":true}' WHERE key = 'identity';
    IF FOUND THEN RAISE EXCEPTION 'Resident settings update was allowed'; END IF;
    UPDATE storage.objects SET name = 'changed.webp' WHERE id = 1;
    IF FOUND THEN RAISE EXCEPTION 'Resident Storage update was allowed'; END IF;
    DELETE FROM storage.objects WHERE id = 1;
    IF FOUND THEN RAISE EXCEPTION 'Resident Storage delete was allowed'; END IF;
    BEGIN
        INSERT INTO storage.objects (id, bucket_id, name) VALUES (2, 'desa-media', 'resident.webp');
        RAISE EXCEPTION 'Resident Storage insert was allowed';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END;
$$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.public_complaints)
        OR NOT EXISTS (SELECT 1 FROM public.posts WHERE slug = 'm1-draft-fixture') THEN
        RAISE EXCEPTION 'Editor visibility is incorrect';
    END IF;
    UPDATE public.profiles SET role = 'super_admin' WHERE id = auth.uid();
    IF FOUND THEN RAISE EXCEPTION 'Editor role update was allowed'; END IF;
    UPDATE public.site_settings SET value = '{"fixture":true}' WHERE key = 'identity';
    IF FOUND THEN RAISE EXCEPTION 'Editor settings update was allowed'; END IF;
    UPDATE public.public_complaints SET status = 'diproses';
    IF FOUND THEN RAISE EXCEPTION 'Editor complaint update was allowed'; END IF;
    INSERT INTO storage.objects (id, bucket_id, name) VALUES (3, 'desa-media', 'editor.webp');
    UPDATE storage.objects SET name = 'editor-updated.webp' WHERE id = 3;
    IF NOT FOUND THEN RAISE EXCEPTION 'Editor Storage update failed'; END IF;
    DELETE FROM storage.objects WHERE id = 3;
    IF NOT FOUND THEN RAISE EXCEPTION 'Editor Storage delete failed'; END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.public_complaints WHERE title = 'Private fixture' AND status = 'menunggu'
          AND NOT is_public AND citizen_phone IS NOT NULL AND photo_proof_url IS NULL AND official_response IS NULL
    ) THEN
        RAISE EXCEPTION 'Validated intake must persist a private report for super admin';
    END IF;
    UPDATE public.profiles SET role = NULL WHERE id = auth.uid();
    IF FOUND THEN RAISE EXCEPTION 'Super admin can change their own role'; END IF;
    UPDATE public.profiles SET role = 'editor' WHERE id = '00000000-0000-0000-0000-000000000001';
    IF NOT FOUND THEN RAISE EXCEPTION 'Super admin cannot assign CMS role'; END IF;
    INSERT INTO public.site_settings (key, value) VALUES ('identity', '{"fixture":true}'), ('theme', '{}')
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
    IF NOT EXISTS (SELECT 1 FROM public.site_settings WHERE key = 'identity' AND value = '{"fixture":true}')
       OR NOT EXISTS (SELECT 1 FROM public.site_settings WHERE key = 'theme') THEN
        RAISE EXCEPTION 'Super admin settings upsert failed';
    END IF;
    UPDATE public.public_complaints SET status = 'diproses', official_response = 'Synthetic response'
    WHERE title = 'Private fixture';
    IF NOT FOUND THEN RAISE EXCEPTION 'Super admin complaint response failed'; END IF;
    IF has_column_privilege(current_user, 'public.public_complaints', 'is_public', 'UPDATE')
        OR has_column_privilege(current_user, 'public.public_complaints', 'citizen_nik', 'UPDATE') THEN
        RAISE EXCEPTION 'Complaint response grant can change protected fields';
    END IF;
    INSERT INTO storage.objects (id, bucket_id, name) VALUES (4, 'desa-media', 'super-admin.webp');
END;
$$;

RESET ROLE;
ROLLBACK;

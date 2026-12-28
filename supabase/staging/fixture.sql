-- Run as the database owner of the verified staging project after M1.
BEGIN;

DO $$
BEGIN
    IF (
        SELECT count(*) FROM auth.users u
        JOIN public.profiles p ON p.id = u.id
        WHERE u.email IN ('m1-resident@example.com', 'm1-editor@example.com', 'm1-superadmin@example.com')
          AND u.email_confirmed_at IS NOT NULL
    ) <> 3 THEN
        RAISE EXCEPTION 'Create and confirm the three synthetic Auth accounts before applying the fixture';
    END IF;
END;
$$;

UPDATE public.profiles p
SET role = CASE u.email
    WHEN 'm1-editor@example.com' THEN 'editor'
    WHEN 'm1-superadmin@example.com' THEN 'super_admin'
    ELSE NULL
END
FROM auth.users u
WHERE p.id = u.id
  AND u.email IN ('m1-resident@example.com', 'm1-editor@example.com', 'm1-superadmin@example.com');

INSERT INTO public.site_settings (key, value)
VALUES ('identity', '{"village_name":"M1 Staging","tagline":"Synthetic fixture","logo_url":"/logo.png","meta_title":"M1 Staging","meta_description":"Synthetic fixture"}')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.posts (title, slug, content, status)
VALUES
    ('M1 public fixture', 'm1-staging-public', 'Synthetic public content', 'published'),
    ('M1 draft fixture', 'm1-staging-draft', 'Synthetic draft content', 'draft')
ON CONFLICT (slug) DO NOTHING;

COMMIT;

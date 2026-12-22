-- Local PostgreSQL only. Models the Supabase roles, request identity, and Storage
-- tables needed to test application policies without Supabase or resident data.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;

-- ============================================================================
-- ANVIKSHA - 004_readonly_security_audit.sql
-- 100% READ-ONLY PostgreSQL & Supabase Security Audit Queries (Phase 6.1 - 6.4).
-- Safe to run anytime in Supabase Dashboard -> SQL Editor (modifies NOTHING).
-- ============================================================================

-- 1. Table & View Privileges across anon, authenticated, service_role, PUBLIC
SELECT
    table_schema,
    table_name,
    grantee,
    string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('PUBLIC', 'anon', 'authenticated', 'service_role')
GROUP BY table_schema, table_name, grantee
ORDER BY table_name, grantee;

-- 2. Default Privileges (pg_default_acl) in schema public (explains inherited grants like TRUNCATE/REFERENCES/TRIGGER)
SELECT
    pg_get_userbyid(d.defaclrole) AS owner_role,
    n.nspname AS schema_name,
    CASE d.defaclobjtype
        WHEN 'r' THEN 'table'
        WHEN 'S' THEN 'sequence'
        WHEN 'f' THEN 'function'
        WHEN 'T' THEN 'type'
        ELSE d.defaclobjtype::text
    END AS object_type,
    d.defaclacl AS default_acl
FROM pg_default_acl d
LEFT JOIN pg_namespace n ON n.oid = d.defaclnamespace
WHERE n.nspname = 'public' OR d.defaclnamespace = 0
ORDER BY owner_role, object_type;

-- 3. Schema-level privileges on public
SELECT
    nspname AS schema_name,
    nspacl AS schema_acl
FROM pg_namespace
WHERE nspname IN ('public', 'storage', 'auth');

-- 4. Sequence privileges in schema public
SELECT
    sequence_schema,
    sequence_name,
    grantee,
    string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.usage_privileges
WHERE object_schema = 'public'
  AND object_type = 'SEQUENCE'
GROUP BY sequence_schema, sequence_name, grantee
ORDER BY sequence_name, grantee;

-- 5. RLS enabled & forced status on all 24 public tables
SELECT
    c.relname AS table_name,
    c.relrowsecurity AS rls_enabled,
    c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
ORDER BY c.relname;

-- 6. All RLS policies in public & storage
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
ORDER BY schemaname, tablename, policyname;

-- 7. Views & security_invoker options
SELECT
    c.relname AS view_name,
    pg_get_userbyid(c.relowner) AS view_owner,
    c.reloptions AS view_options
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'v'
ORDER BY c.relname;

-- 8. Functions in public: SECURITY DEFINER, search_path, and EXECUTE grants
SELECT
    p.proname AS function_name,
    p.prosecdef AS is_security_definer,
    p.proconfig AS function_config,
    pg_get_function_identity_arguments(p.oid) AS arguments,
    p.proacl AS acl
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
ORDER BY p.proname;

-- 9. Triggers across public and auth.users
SELECT
    event_object_schema,
    event_object_table,
    trigger_name,
    action_timing,
    event_manipulation,
    action_statement
FROM information_schema.triggers
WHERE event_object_schema IN ('public', 'auth')
ORDER BY event_object_schema, event_object_table, trigger_name;

-- 10. Storage buckets & public flags
SELECT
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
FROM storage.buckets
WHERE id IN ('learning-materials', 'profile-avatars')
ORDER BY id;

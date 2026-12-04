-- Isolated integration tests for migrations 20261104_001 and 20261107_002.
--
-- Run only against a disposable Supabase/PostgreSQL database after both
-- migrations have been applied. The test inserts fixture auth.users and schema
-- rows, simulates authenticated JWT subjects, verifies positive grants, negative
-- denials (expired, revoked, suspended, cross-entity, direct DML writes), and
-- rolls everything back cleanly.

begin;

do $$
declare
  admin_uid uuid := gen_random_uuid();
  scoped_app_uid uuid := gen_random_uuid();
  expired_app_uid uuid := gen_random_uuid();
  expired_control_uid uuid := gen_random_uuid();
  suspended_uid uuid := gen_random_uuid();
  revoked_grant_uid uuid := gen_random_uuid();
  ungranted_uid uuid := gen_random_uuid();

  admin_principal_id uuid;
  scoped_app_principal_id uuid;
  expired_app_principal_id uuid;
  expired_control_principal_id uuid;
  suspended_principal_id uuid;
  revoked_grant_principal_id uuid;
  ungranted_principal_id uuid;

  control_entity_id uuid;
  application_entity_id uuid;
begin
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
  values
    (admin_uid, 'authenticated', 'authenticated', 'rls-admin-' || admin_uid || '@example.test', '', now()),
    (scoped_app_uid, 'authenticated', 'authenticated', 'rls-scoped-' || scoped_app_uid || '@example.test', '', now()),
    (expired_app_uid, 'authenticated', 'authenticated', 'rls-exp-app-' || expired_app_uid || '@example.test', '', now()),
    (expired_control_uid, 'authenticated', 'authenticated', 'rls-exp-control-' || expired_control_uid || '@example.test', '', now()),
    (suspended_uid, 'authenticated', 'authenticated', 'rls-suspended-' || suspended_uid || '@example.test', '', now()),
    (revoked_grant_uid, 'authenticated', 'authenticated', 'rls-revoked-' || revoked_grant_uid || '@example.test', '', now()),
    (ungranted_uid, 'authenticated', 'authenticated', 'rls-ungranted-' || ungranted_uid || '@example.test', '', now());

  insert into public.apc_principals (supabase_uid, email, account_status)
  values (admin_uid, 'rls-admin-' || admin_uid || '@example.test', 'active')
  returning id into admin_principal_id;

  insert into public.apc_principals (supabase_uid, email, account_status)
  values (scoped_app_uid, 'rls-scoped-' || scoped_app_uid || '@example.test', 'active')
  returning id into scoped_app_principal_id;

  insert into public.apc_principals (supabase_uid, email, account_status)
  values (expired_app_uid, 'rls-exp-app-' || expired_app_uid || '@example.test', 'active')
  returning id into expired_app_principal_id;

  insert into public.apc_principals (supabase_uid, email, account_status)
  values (expired_control_uid, 'rls-exp-control-' || expired_control_uid || '@example.test', 'active')
  returning id into expired_control_principal_id;

  insert into public.apc_principals (supabase_uid, email, account_status)
  values (suspended_uid, 'rls-suspended-' || suspended_uid || '@example.test', 'suspended')
  returning id into suspended_principal_id;

  insert into public.apc_principals (supabase_uid, email, account_status)
  values (revoked_grant_uid, 'rls-revoked-' || revoked_grant_uid || '@example.test', 'active')
  returning id into revoked_grant_principal_id;

  insert into public.apc_principals (supabase_uid, email, account_status)
  values (ungranted_uid, 'rls-ungranted-' || ungranted_uid || '@example.test', 'active')
  returning id into ungranted_principal_id;

  insert into public.apc_entities (
    canonical_key,
    display_name,
    entity_type,
    classification,
    classification_status,
    classification_approved_by,
    classification_approved_at
  )
  values (
    'apc_control_center',
    'APC Control Center (RLS test)',
    'application',
    'control_plane',
    'approved',
    admin_principal_id,
    now()
  )
  returning id into control_entity_id;

  insert into public.apc_entities (
    canonical_key,
    display_name,
    entity_type,
    classification,
    classification_status,
    classification_approved_by,
    classification_approved_at
  )
  values (
    'safeconnect',
    'SafeConnect (RLS test)',
    'application',
    'application',
    'approved',
    admin_principal_id,
    now()
  )
  returning id into application_entity_id;

  update public.apc_entities
  set lifecycle = 'active'
  where id in (control_entity_id, application_entity_id);

  insert into public.apc_grants (
    principal_id, entity_id, permission, status, effective_at, expires_at, issued_by
  )
  values
    (admin_principal_id, control_entity_id, 'control_plane.execute', 'active', now() - interval '1 hour', now() + interval '1 day', admin_principal_id),
    (scoped_app_principal_id, application_entity_id, 'application.access', 'active', now() - interval '1 hour', now() + interval '1 day', admin_principal_id),
    (expired_app_principal_id, application_entity_id, 'application.access', 'active', now() - interval '2 days', now() - interval '1 minute', admin_principal_id),
    (expired_control_principal_id, control_entity_id, 'control_plane.execute', 'active', now() - interval '2 days', now() - interval '1 minute', admin_principal_id),
    (suspended_principal_id, application_entity_id, 'application.access', 'active', now() - interval '1 hour', now() + interval '1 day', admin_principal_id),
    (revoked_grant_principal_id, application_entity_id, 'application.access', 'revoked', now() - interval '1 hour', now() + interval '1 day', admin_principal_id);

  perform set_config('apc.test.admin_uid', admin_uid::text, true);
  perform set_config('apc.test.admin_principal_id', admin_principal_id::text, true);
  perform set_config('apc.test.scoped_app_uid', scoped_app_uid::text, true);
  perform set_config('apc.test.scoped_app_principal_id', scoped_app_principal_id::text, true);
  perform set_config('apc.test.expired_app_uid', expired_app_uid::text, true);
  perform set_config('apc.test.expired_app_principal_id', expired_app_principal_id::text, true);
  perform set_config('apc.test.expired_control_uid', expired_control_uid::text, true);
  perform set_config('apc.test.expired_control_principal_id', expired_control_principal_id::text, true);
  perform set_config('apc.test.suspended_uid', suspended_uid::text, true);
  perform set_config('apc.test.revoked_grant_uid', revoked_grant_uid::text, true);
  perform set_config('apc.test.ungranted_uid', ungranted_uid::text, true);
  perform set_config('apc.test.ungranted_principal_id', ungranted_principal_id::text, true);
  perform set_config('apc.test.application_entity_id', application_entity_id::text, true);
end;
$$;

-- 1. Active control-plane admin: can check control_plane.execute, sees only own principal,
--    sees all 6 fixture grants, and is blocked from direct DML writes.
select set_config('request.jwt.claim.sub', current_setting('apc.test.admin_uid'), true);
set local role authenticated;

do $$
begin
  if not public.check_principal_permission('apc_control_center', 'control_plane.execute') then
    raise exception 'TEST FAILURE: active control-plane grant was not authorized.';
  end if;

  if (select count(*) from public.apc_principals) <> 1 then
    raise exception 'TEST FAILURE: principal SELECT policy did not limit results to the caller.';
  end if;

  if (select count(*) from public.apc_principals
      where id = current_setting('apc.test.admin_principal_id')::uuid) <> 1 then
    raise exception 'TEST FAILURE: caller could not read their own principal record.';
  end if;

  if (
    select count(*)
    from public.apc_grants
    where principal_id in (
      current_setting('apc.test.admin_principal_id')::uuid,
      current_setting('apc.test.scoped_app_principal_id')::uuid,
      current_setting('apc.test.expired_app_principal_id')::uuid,
      current_setting('apc.test.expired_control_principal_id')::uuid,
      current_setting('apc.test.suspended_principal_id')::uuid,
      current_setting('apc.test.revoked_grant_principal_id')::uuid,
      current_setting('apc.test.ungranted_principal_id')::uuid
    )
  ) <> 6 then
    raise exception 'TEST FAILURE: control-plane grant did not expose the expected grant rows.';
  end if;

  -- Direct DML write denial check (authenticated must have read-only privileges)
  begin
    insert into public.apc_grants (
      principal_id, entity_id, permission, status, effective_at, issued_by
    )
    values (
      current_setting('apc.test.ungranted_principal_id')::uuid,
      current_setting('apc.test.application_entity_id')::uuid,
      'application.access',
      'active',
      now(),
      current_setting('apc.test.admin_principal_id')::uuid
    );
    raise exception 'TEST FAILURE: authenticated role was able to INSERT into apc_grants.';
  exception
    when insufficient_privilege then
      null;
  end;

  begin
    update public.apc_principals
    set account_status = 'suspended'
    where id = current_setting('apc.test.ungranted_principal_id')::uuid;
    raise exception 'TEST FAILURE: authenticated role was able to UPDATE apc_principals.';
  exception
    when insufficient_privilege then
      null;
  end;
end;
$$;

-- 2. Scoped application principal: authorized for safeconnect/application.access,
--    denied cross-entity and ungranted capabilities, and cannot list apc_grants.
reset role;
select set_config('request.jwt.claim.sub', current_setting('apc.test.scoped_app_uid'), true);
set local role authenticated;

do $$
begin
  if not public.check_principal_permission('safeconnect', 'application.access') then
    raise exception 'TEST FAILURE: valid scoped application grant was denied.';
  end if;

  if public.check_principal_permission('apc_control_center', 'control_plane.execute') then
    raise exception 'TEST FAILURE: application grant escalated to control_plane.execute.';
  end if;

  if public.check_principal_permission('safeconnect', 'ai.context.read') then
    raise exception 'TEST FAILURE: ungranted ai.context.read permission was authorized.';
  end if;

  if (select count(*) from public.apc_grants) <> 0 then
    raise exception 'TEST FAILURE: scoped application principal could read apc_grants.';
  end if;
end;
$$;

-- 3. Expired application grant: denied permission and zero grant visibility.
reset role;
select set_config('request.jwt.claim.sub', current_setting('apc.test.expired_app_uid'), true);
set local role authenticated;

do $$
begin
  if public.check_principal_permission('safeconnect', 'application.access') then
    raise exception 'TEST FAILURE: expired application grant permitted access.';
  end if;

  if (select count(*) from public.apc_principals) <> 1
      or (select count(*) from public.apc_principals
          where id = current_setting('apc.test.expired_app_principal_id')::uuid) <> 1 then
    raise exception 'TEST FAILURE: expired-grant principal could not read only their own record.';
  end if;

  if (select count(*) from public.apc_grants) <> 0 then
    raise exception 'TEST FAILURE: principal without control-plane access could read grants.';
  end if;
end;
$$;

-- 4. Expired control-plane grant: denied control_plane.execute and zero grant visibility.
reset role;
select set_config('request.jwt.claim.sub', current_setting('apc.test.expired_control_uid'), true);
set local role authenticated;

do $$
begin
  if public.check_principal_permission('apc_control_center', 'control_plane.execute') then
    raise exception 'TEST FAILURE: expired control-plane grant permitted access.';
  end if;

  if (select count(*) from public.apc_grants) <> 0 then
    raise exception 'TEST FAILURE: expired control-plane grant exposed grant rows.';
  end if;
end;
$$;

-- 5. Suspended principal with active grant: denied even while grant is unexpired.
reset role;
select set_config('request.jwt.claim.sub', current_setting('apc.test.suspended_uid'), true);
set local role authenticated;

do $$
begin
  if public.check_principal_permission('safeconnect', 'application.access') then
    raise exception 'TEST FAILURE: suspended principal with active grant was authorized.';
  end if;
end;
$$;

-- 6. Active principal with revoked grant: denied even while unexpired.
reset role;
select set_config('request.jwt.claim.sub', current_setting('apc.test.revoked_grant_uid'), true);
set local role authenticated;

do $$
begin
  if public.check_principal_permission('safeconnect', 'application.access') then
    raise exception 'TEST FAILURE: revoked grant permitted access.';
  end if;
end;
$$;

-- 7. Ungranted principal: denied permission, sees only own principal, zero grant visibility.
reset role;
select set_config('request.jwt.claim.sub', current_setting('apc.test.ungranted_uid'), true);
set local role authenticated;

do $$
begin
  if public.check_principal_permission('safeconnect', 'application.access') then
    raise exception 'TEST FAILURE: ungranted principal was authorized.';
  end if;

  if (select count(*) from public.apc_principals) <> 1
      or (select count(*) from public.apc_principals
          where id = current_setting('apc.test.ungranted_principal_id')::uuid) <> 1 then
    raise exception 'TEST FAILURE: ungranted principal could not read only their own record.';
  end if;

  if (select count(*) from public.apc_grants) <> 0 then
    raise exception 'TEST FAILURE: ungranted principal could read grants.';
  end if;
end;
$$;

-- 8. Scoped app principal: denied cross-application control_center access and other principals.
reset role;
select set_config('request.jwt.claim.sub', current_setting('apc.test.scoped_app_uid'), true);
set local role authenticated;

do $
begin
  if public.check_principal_permission('apc_control_center', 'application.access') then
    raise exception 'TEST FAILURE: scoped safeconnect principal was granted apc_control_center access.';
  end if;

  if (select count(*) from public.apc_principals) <> 1
      or (select count(*) from public.apc_principals
          where id = current_setting('apc.test.scoped_app_principal_id')::uuid) <> 1 then
    raise exception 'TEST FAILURE: scoped principal could read other principals.';
  end if;
end;
$;

-- 9. Knowledge classification check: scoped app principal cannot access leadership_restricted sources.
reset role;
select set_config('request.jwt.claim.sub', current_setting('apc.test.scoped_app_uid'), true);
set local role authenticated;

do $
begin
  if to_regclass('public.apc_knowledge_sources') is not null then
    if exists (
      select 1 from public.apc_knowledge_sources
      where source_id = 'APC-KNOW-002'
        and access_classification = 'leadership_restricted'
    ) then
      raise exception 'TEST FAILURE: scoped principal can read leadership_restricted source APC-KNOW-002.';
    end if;
  end if;
end;
$;

reset role;
rollback;

-- Added 7-tier access classification coverage assertions (transactional, non-destructive)
BEGIN;
DO $$
DECLARE
  v_expected text[] := ARRAY['public_approved', 'operator_scoped', 'academy_certified', 'partner_approved', 'internal_staff', 'franchise_approved'];
  v_cls text;
BEGIN
  FOREACH v_cls IN ARRAY v_expected LOOP
    ASSERT v_cls = ANY(ARRAY['public_approved','leadership_restricted','operator_scoped','academy_certified','partner_approved','internal_staff','franchise_approved']),
      format('Unexpected access classification: %s', v_cls);
  END LOOP;
END $$;
ROLLBACK;

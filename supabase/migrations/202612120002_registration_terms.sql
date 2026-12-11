-- POP! 新規登録者向け利用規約同意
-- 既存ユーザーは effective_at より前に作成されているため同意画面を表示しない。

create table if not exists public.pop_terms_policy (
  id boolean primary key default true check (id = true),
  terms_version text not null,
  effective_at timestamptz not null default now()
);

insert into public.pop_terms_policy (id, terms_version, effective_at)
values (true, '1.0.0', now())
on conflict (id) do nothing;

create table if not exists public.pop_user_terms_acceptances (
  user_id uuid primary key references auth.users(id) on delete cascade,
  terms_version text not null,
  accepted_at timestamptz not null default now()
);

alter table public.pop_terms_policy enable row level security;
alter table public.pop_user_terms_acceptances enable row level security;

revoke all on table public.pop_terms_policy from anon, authenticated;
revoke all on table public.pop_user_terms_acceptances from anon, authenticated;

create or replace function public.get_my_terms_status()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_created_at timestamptz;
  v_effective_at timestamptz;
  v_version text;
  v_accepted boolean := false;
  v_required boolean := false;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select u.created_at
    into v_created_at
    from auth.users as u
   where u.id = v_user_id;

  if v_created_at is null then
    raise exception 'USER_NOT_FOUND';
  end if;

  select p.effective_at, p.terms_version
    into v_effective_at, v_version
    from public.pop_terms_policy as p
   where p.id = true;

  if v_effective_at is null then
    raise exception 'TERMS_POLICY_NOT_CONFIGURED';
  end if;

  v_required := v_created_at >= v_effective_at;

  if not v_required then
    v_accepted := true;
  else
    select exists (
      select 1
        from public.pop_user_terms_acceptances as a
       where a.user_id = v_user_id
         and a.terms_version = v_version
    ) into v_accepted;
  end if;

  return jsonb_build_object(
    'required', v_required,
    'accepted', v_accepted,
    'version', v_version
  );
end;
$$;

create or replace function public.accept_my_terms()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_created_at timestamptz;
  v_effective_at timestamptz;
  v_version text;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select u.created_at
    into v_created_at
    from auth.users as u
   where u.id = v_user_id;

  if v_created_at is null then
    raise exception 'USER_NOT_FOUND';
  end if;

  select p.effective_at, p.terms_version
    into v_effective_at, v_version
    from public.pop_terms_policy as p
   where p.id = true;

  if v_effective_at is null then
    raise exception 'TERMS_POLICY_NOT_CONFIGURED';
  end if;

  if v_created_at < v_effective_at then
    return true;
  end if;

  insert into public.pop_user_terms_acceptances (user_id, terms_version, accepted_at)
  values (v_user_id, v_version, pg_catalog.now())
  on conflict (user_id) do update
    set terms_version = excluded.terms_version,
        accepted_at = excluded.accepted_at;

  return true;
end;
$$;

revoke all on function public.get_my_terms_status() from public, anon;
revoke all on function public.accept_my_terms() from public, anon;
grant execute on function public.get_my_terms_status() to authenticated;
grant execute on function public.accept_my_terms() to authenticated;
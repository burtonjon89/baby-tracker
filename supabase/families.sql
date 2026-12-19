-- Families: more than one family can use the Baby Tracker, each seeing only its own data.
-- Every login belongs to one family (family_members). tracker_docs rows carry family_id,
-- filled in by the database from the signed-in login, so the app never sends it.
-- The shopping list (shop_docs, push_subs) stays readable only by the 'burton' family.
-- Run once in the SQL editor. Nothing here names a person or holds baby data.

begin;

-- 0. Backup of the tracker table (RLS on, no policies: service role only).
create table if not exists public.tracker_docs_backup_20261219 as table public.tracker_docs;
alter table public.tracker_docs_backup_20261219 enable row level security;

-- 1. Families and who belongs to each.
create table public.families (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  created_at timestamptz not null default now());
create table public.family_members (
  user_id uuid primary key references auth.users on delete cascade,
  family_id uuid not null references public.families on delete cascade);
alter table public.families enable row level security;
alter table public.family_members enable row level security;

create function public.my_family() returns uuid language sql stable security definer set search_path = public as
  $$ select family_id from public.family_members where user_id = auth.uid() $$;
create function public.in_family(fam_slug text) returns boolean language sql stable security definer set search_path = public as
  $$ select exists (select 1 from public.family_members m join public.families f on f.id = m.family_id
                    where m.user_id = auth.uid() and f.slug = fam_slug) $$;
revoke execute on function public.my_family(), public.in_family(text) from public, anon;
grant execute on function public.my_family(), public.in_family(text) to authenticated;

-- The first family: every login that exists today.
insert into public.families (slug) values ('burton');
insert into public.family_members select u.id, f.id from auth.users u, public.families f where f.slug = 'burton';

-- 2. Tracker rows belong to a family.
alter table public.tracker_docs add column family_id uuid references public.families on delete cascade;
update public.tracker_docs set family_id = (select id from public.families where slug = 'burton');
alter table public.tracker_docs alter column family_id set not null,
  alter column family_id set default public.my_family();
alter table public.tracker_docs drop constraint tracker_docs_pkey, add primary key (family_id, path);

drop policy "family read" on public.tracker_docs;
drop policy "family add" on public.tracker_docs;
drop policy "family change" on public.tracker_docs;
drop policy "family delete" on public.tracker_docs;
create policy "own family read"   on public.tracker_docs for select to authenticated using (family_id = (select public.my_family()));
create policy "own family add"    on public.tracker_docs for insert to authenticated with check (family_id = (select public.my_family()));
create policy "own family change" on public.tracker_docs for update to authenticated using (family_id = (select public.my_family())) with check (family_id = (select public.my_family()));
create policy "own family delete" on public.tracker_docs for delete to authenticated using (family_id = (select public.my_family()));

-- 3. The shopping list stays with the Burton family.
drop policy "family read" on public.shop_docs;
drop policy "family add" on public.shop_docs;
drop policy "family change" on public.shop_docs;
drop policy "family delete" on public.shop_docs;
create policy "burton read"   on public.shop_docs for select to authenticated using ((select public.in_family('burton')));
create policy "burton add"    on public.shop_docs for insert to authenticated with check ((select public.in_family('burton')));
create policy "burton change" on public.shop_docs for update to authenticated using ((select public.in_family('burton'))) with check ((select public.in_family('burton')));
create policy "burton delete" on public.shop_docs for delete to authenticated using ((select public.in_family('burton')));
drop policy "family subs" on public.push_subs;
create policy "burton subs" on public.push_subs for all to authenticated using ((select public.in_family('burton'))) with check ((select public.in_family('burton')));

-- 4. Lock-screen and quiet-alert phones belong to a family, so pushes stay in the family.
alter table public.sleep_subs add column family_id uuid references public.families on delete cascade;
alter table public.quiet_subs add column family_id uuid references public.families on delete cascade;
update public.sleep_subs set family_id = (select id from public.families where slug = 'burton');
update public.quiet_subs set family_id = (select id from public.families where slug = 'burton');

-- Newest moment one family logged anything (used by the baby-quiet function, service role only).
create function public.quiet_last_logged(fam uuid) returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(max(least(
    (extract(epoch from now()) * 1000)::bigint,
    greatest(
      (data->>'t')::numeric,
      case when jsonb_typeof(data->'end') = 'number' then (data->>'end')::numeric else 0 end,
      (data->>'t')::numeric + case when jsonb_typeof(data->'dur') = 'number' then (data->>'dur')::numeric else 0 end
    )::bigint)), 0)
  from public.tracker_docs
  where family_id = fam and path like 'entries/%' and jsonb_typeof(data->'t') = 'number';
$$;
revoke execute on function public.quiet_last_logged(uuid) from public, anon, authenticated;

commit;

-- Once the new baby-quiet function is deployed, the old one-family version can go:
-- drop function public.quiet_last_logged();

-- Adding a family (after creating their login under Authentication → Add user):
--   insert into public.families (slug) values ('<short-name>');
--   insert into public.family_members select u.id, f.id from auth.users u, public.families f
--     where u.email = '<their login email>' and f.slug = '<short-name>';

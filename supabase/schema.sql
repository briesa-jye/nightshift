-- Nightshift: one saved workspace per account. Run once in the Supabase SQL Editor. Safe to run again.
create table if not exists public.workspaces (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 5000000),
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.workspaces enable row level security;

revoke all on public.workspaces from anon, authenticated;
grant select, insert, update, delete on public.workspaces to authenticated;

drop policy if exists "own workspace only" on public.workspaces;
create policy "own workspace only" on public.workspaces
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.touch_workspace() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists touch_workspace on public.workspaces;
create trigger touch_workspace before update on public.workspaces
  for each row execute function public.touch_workspace();

-- Make the API notice the new table straight away.
notify pgrst, 'reload schema';

-- Skema data akun Kelola Uang
-- Jalankan di Supabase Dashboard -> SQL Editor -> New query -> Run.

create table if not exists public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Satu pengguna hanya bisa membaca/menulis barisnya sendiri.
alter table public.user_data enable row level security;

drop policy if exists "user_data_milik_sendiri" on public.user_data;
create policy "user_data_milik_sendiri"
  on public.user_data
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on table public.user_data from anon;
grant select, insert, update, delete on table public.user_data to authenticated;

-- Perbarui updated_at otomatis saat data diubah.
create or replace function public.set_user_data_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_user_data_updated_at on public.user_data;
create trigger set_user_data_updated_at
  before update on public.user_data
  for each row
  execute function public.set_user_data_updated_at();

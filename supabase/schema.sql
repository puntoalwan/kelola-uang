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

-- ---------------------------------------------------------------------------
-- Kuota fitur suara (/api/ekstrak)
--
-- Kuota di memori fungsi Vercel tidak bertahan antar instans, jadi batas
-- pemakaian disimpan di database: satu baris per pengguna per jendela waktu.
-- Tabel tidak dapat dibaca langsung oleh klien; satu-satunya jalan adalah
-- fungsi naikkan_ekstrak yang menaikkan hitungan dan mengembalikan true bila
-- masih di bawah batas.
-- ---------------------------------------------------------------------------

create table if not exists public.ekstrak_kuota (
  user_id uuid not null references auth.users (id) on delete cascade,
  jendela timestamptz not null,
  jumlah integer not null default 0,
  primary key (user_id, jendela)
);

alter table public.ekstrak_kuota enable row level security;

-- Tanpa kebijakan apa pun, RLS menolak semua akses langsung dari anon dan
-- authenticated. Fungsi di bawah berjalan sebagai pemilik tabel.
revoke all on table public.ekstrak_kuota from anon, authenticated;

create or replace function public.naikkan_ekstrak(batas integer default 60, jendela_detik integer default 60)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  jendela_kini timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / jendela_detik) * jendela_detik);
  terpakai integer;
begin
  if auth.uid() is null then
    return false;
  end if;

  insert into public.ekstrak_kuota (user_id, jendela, jumlah)
    values (auth.uid(), jendela_kini, 1)
    on conflict (user_id, jendela)
    do update set jumlah = public.ekstrak_kuota.jumlah + 1
    returning jumlah into terpakai;

  -- Jendela lama dibuang agar tabel tidak tumbuh tanpa batas.
  delete from public.ekstrak_kuota
    where user_id = auth.uid()
      and jendela < jendela_kini - interval '10 minutes';

  return terpakai <= batas;
end;
$$;

-- Postgres memberi EXECUTE kepada PUBLIC secara bawaan saat fungsi dibuat.
-- Mencabut hanya dari anon tidak cukup: anon tetap mewarisi izin PUBLIC itu.
-- Karena itu izin dicabut dari PUBLIC, anon, dan authenticated sekaligus, lalu
-- hanya authenticated yang diberi lagi.
revoke all on function public.naikkan_ekstrak(integer, integer) from public, anon, authenticated;
grant execute on function public.naikkan_ekstrak(integer, integer) to authenticated;

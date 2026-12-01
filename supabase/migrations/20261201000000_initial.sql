-- This migration is safe to run again on a fresh or existing project.

do $$ begin
  create type public.complaint_category as enum ('akademik', 'fasilitas', 'layanan', 'lainnya');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.complaint_status as enum ('diterima', 'ditinjau', 'ditindaklanjuti', 'selesai');
exception when duplicate_object then null;
end $$;

create table if not exists public.app_config (
  id boolean primary key default true check (id),
  submit_per_minute integer not null default 20 check (submit_per_minute between 1 and 10000),
  submit_per_hour integer not null default 200 check (submit_per_hour between 1 and 100000),
  status_per_minute integer not null default 120 check (status_per_minute between 1 and 100000)
);
insert into public.app_config (id) values (true) on conflict (id) do nothing;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique check (ticket_code ~ '^SI-[0-9A-F]{32}$'),
  category public.complaint_category not null,
  subject text not null check (char_length(subject) between 5 and 120),
  description text not null check (char_length(description) between 20 and 5000),
  reporter_name text check (reporter_name is null or char_length(reporter_name) between 2 and 100),
  contact text check (contact is null or char_length(contact) between 3 and 200),
  status public.complaint_status not null default 'diterima',
  admin_note text check (admin_note is null or char_length(admin_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists complaints_created_at_idx on public.complaints (created_at desc);

-- Only aggregate attempts are stored. No IP, user ID, device, or ticket code is stored here.
create table if not exists public.status_attempts (
  minute_start timestamptz primary key,
  attempts integer not null default 0 check (attempts >= 0)
);

alter table public.app_config enable row level security;
alter table public.admins enable row level security;
alter table public.complaints enable row level security;
alter table public.status_attempts enable row level security;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select auth.jwt())->>'aal', '') = 'aal2'
    and exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

drop policy if exists "admins can read own membership" on public.admins;
create policy "admins can read own membership" on public.admins
for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "admins can read complaints" on public.complaints;
create policy "admins can read complaints" on public.complaints
for select to authenticated using ((select public.is_admin()));

drop policy if exists "admins can read config" on public.app_config;
create policy "admins can read config" on public.app_config
for select to authenticated using ((select public.is_admin()));

create or replace function public.submit_complaint(
  p_category text,
  p_subject text,
  p_description text,
  p_reporter_name text default null,
  p_contact text default null
)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_category public.complaint_category;
  v_subject text := nullif(btrim(p_subject), '');
  v_description text := nullif(btrim(p_description), '');
  v_name text := nullif(btrim(p_reporter_name), '');
  v_contact text := nullif(btrim(p_contact), '');
  v_config public.app_config%rowtype;
  v_ticket text;
  v_now timestamptz;
begin
  if p_category is null or p_category not in ('akademik', 'fasilitas', 'layanan', 'lainnya') then
    return jsonb_build_object('ok', false, 'error', 'Pilih kategori aduan.');
  end if;
  v_category := p_category::public.complaint_category;
  if v_subject is null or char_length(v_subject) not between 5 and 120 then
    return jsonb_build_object('ok', false, 'error', 'Judul harus 5–120 karakter.');
  end if;
  if v_description is null or char_length(v_description) not between 20 and 5000 then
    return jsonb_build_object('ok', false, 'error', 'Isi aduan harus 20–5000 karakter.');
  end if;
  if v_name is not null and char_length(v_name) not between 2 and 100 then
    return jsonb_build_object('ok', false, 'error', 'Nama harus 2–100 karakter.');
  end if;
  if v_contact is not null and char_length(v_contact) not between 3 and 200 then
    return jsonb_build_object('ok', false, 'error', 'Kontak harus 3–200 karakter.');
  end if;

  -- Serialize the count and insert, so concurrent submissions cannot pass the same limit.
  perform pg_advisory_xact_lock(71312001);
  v_now := clock_timestamp();
  select * into v_config from public.app_config where id = true;
  if (select count(*) from public.complaints where created_at >= v_now - interval '1 minute') >= v_config.submit_per_minute
    or (select count(*) from public.complaints where created_at >= v_now - interval '1 hour') >= v_config.submit_per_hour then
    return jsonb_build_object('ok', false, 'error', 'Terlalu banyak aduan saat ini. Coba lagi nanti.');
  end if;

  v_ticket := 'SI-' || upper(replace(gen_random_uuid()::text, '-', ''));
  insert into public.complaints (ticket_code, category, subject, description, reporter_name, contact, created_at, updated_at)
  values (v_ticket, v_category, v_subject, v_description, v_name, v_contact, v_now, v_now);
  return jsonb_build_object('ok', true, 'ticket_code', v_ticket);
end;
$$;

create or replace function public.get_ticket_status(p_ticket_code text)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_minute timestamptz := date_trunc('minute', now());
  v_attempts integer;
  v_limit integer;
  v_result jsonb;
begin
  delete from public.status_attempts where minute_start < v_minute - interval '1 day';
  -- Persist attempts even when blocked; raising an exception would roll back the counter.
  insert into public.status_attempts (minute_start, attempts)
  values (v_minute, 1)
  on conflict (minute_start) do update
    set attempts = public.status_attempts.attempts + 1
  returning attempts into v_attempts;

  select status_per_minute into v_limit from public.app_config where id = true;
  if v_attempts > v_limit then
    return jsonb_build_object('ok', false, 'error', 'Pengecekan status terlalu sering. Coba lagi sebentar.');
  end if;

  if p_ticket_code is null or p_ticket_code !~ '^SI-[0-9A-F]{32}$' then
    return jsonb_build_object('ok', false, 'error', 'Kode tiket tidak ditemukan.');
  end if;
  select jsonb_build_object(
    'ok', true,
    'ticket_code', ticket_code,
    'subject', subject,
    'category', category,
    'status', status,
    'admin_note', admin_note,
    'created_at', created_at,
    'updated_at', updated_at
  ) into v_result from public.complaints where ticket_code = p_ticket_code;
  return coalesce(v_result, jsonb_build_object('ok', false, 'error', 'Kode tiket tidak ditemukan.'));
end;
$$;

create or replace function public.update_complaint_status(
  p_id uuid,
  p_status text,
  p_admin_note text default null
)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_note text := nullif(btrim(p_admin_note), '');
  v_status public.complaint_status;
  v_result jsonb;
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Akses ditolak.');
  end if;
  if p_status is null or p_status not in ('diterima', 'ditinjau', 'ditindaklanjuti', 'selesai') then
    return jsonb_build_object('ok', false, 'error', 'Status tidak valid.');
  end if;
  if v_note is not null and char_length(v_note) > 2000 then
    return jsonb_build_object('ok', false, 'error', 'Catatan terlalu panjang.');
  end if;
  v_status := p_status::public.complaint_status;
  update public.complaints
  set status = v_status, admin_note = v_note, updated_at = now()
  where id = p_id
  returning jsonb_build_object('ok', true, 'id', id) into v_result;
  return coalesce(v_result, jsonb_build_object('ok', false, 'error', 'Aduan tidak ditemukan.'));
end;
$$;

revoke all on public.app_config, public.admins, public.complaints, public.status_attempts from anon, authenticated;
grant select on public.app_config, public.admins, public.complaints to authenticated;
revoke all on function public.is_admin() from public;
revoke all on function public.submit_complaint(text, text, text, text, text) from public;
revoke all on function public.get_ticket_status(text) from public;
revoke all on function public.update_complaint_status(uuid, text, text) from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.submit_complaint(text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_ticket_status(text) to anon, authenticated;
grant execute on function public.update_complaint_status(uuid, text, text) to authenticated;

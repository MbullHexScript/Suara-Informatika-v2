-- Jalankan SETELAH 20261201000000_initial.sql. Aman dijalankan ulang.
-- Pemetaan data lama: akademik/fasilitas -> jurusan; layanan/lainnya -> himpunan (cek ulang manual bila perlu).
-- diterima -> baru; ditinjau/ditindaklanjuti -> diproses; selesai -> selesai.

begin;

do $$ begin
  if not exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
                 where t.typname = 'complaint_category' and e.enumlabel = 'pribadi') then
    alter table public.complaints alter column category type text using category::text;
    alter table public.complaints alter column status drop default;
    alter table public.complaints alter column status type text using status::text;
    drop type public.complaint_category;
    drop type public.complaint_status;
    create type public.complaint_category as enum ('jurusan', 'himpunan', 'pribadi');
    create type public.complaint_status as enum ('baru', 'menunggu_rapat', 'diproses', 'dibahas', 'selesai');
    alter table public.complaints alter column category type public.complaint_category
      using (case category when 'akademik' then 'jurusan' when 'fasilitas' then 'jurusan' else 'himpunan' end)::public.complaint_category;
    alter table public.complaints alter column status type public.complaint_status
      using (case status when 'diterima' then 'baru' when 'ditinjau' then 'diproses' when 'ditindaklanjuti' then 'diproses' else 'selesai' end)::public.complaint_status;
    alter table public.complaints alter column status set default 'baru';
  end if;
end $$;

do $$ begin create type public.admin_role as enum ('owner', 'mental_health');
exception when duplicate_object then null; end $$;
alter table public.admins add column if not exists role public.admin_role not null default 'owner';

alter table public.complaints
  add column if not exists is_anonymous boolean,
  add column if not exists is_urgent boolean not null default false,
  add column if not exists involves_officials boolean not null default false,
  add column if not exists theme text check (theme is null or char_length(theme) <= 60);
update public.complaints set is_anonymous = (reporter_name is null and contact is null) where is_anonymous is null;
alter table public.complaints alter column is_anonymous set not null, alter column is_anonymous set default true;
alter table public.complaints drop constraint if exists complaints_anon_chk;
alter table public.complaints add constraint complaints_anon_chk
  check (not is_anonymous or (reporter_name is null and contact is null));
alter table public.complaints drop constraint if exists complaints_description_check;
alter table public.complaints add constraint complaints_description_check check (char_length(description) between 10 and 5000);

create table if not exists public.complaint_replies (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  is_public boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists complaint_replies_complaint_idx on public.complaint_replies (complaint_id, created_at);
alter table public.complaint_replies enable row level security;

do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'complaints' and column_name = 'admin_note') then
    insert into public.complaint_replies (complaint_id, body, is_public)
      select id, admin_note, true from public.complaints where admin_note is not null and btrim(admin_note) <> '';
    alter table public.complaints drop column admin_note;
  end if;
end $$;

create or replace function public.admin_role()
returns text language sql stable security definer set search_path = public as $$
  select a.role::text from public.admins a
  where a.user_id = (select auth.uid()) and coalesce((select auth.jwt())->>'aal', '') = 'aal2';
$$;

create or replace function public.can_manage(p_cat public.complaint_category)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select public.admin_role()) = 'owner'
    or ((select public.admin_role()) = 'mental_health' and p_cat = 'pribadi'), false);
$$;

drop policy if exists "admins can read complaints" on public.complaints;
drop policy if exists "admins read allowed complaints" on public.complaints;
create policy "admins read allowed complaints" on public.complaints
  for select to authenticated using ((select public.can_manage(category)));

drop policy if exists "admins read allowed replies" on public.complaint_replies;
create policy "admins read allowed replies" on public.complaint_replies
  for select to authenticated using (exists (
    select 1 from public.complaints c where c.id = complaint_id and (select public.can_manage(c.category))));

drop function if exists public.submit_complaint(text, text, text, text, text);
create or replace function public.submit_complaint(
  p_category text, p_subject text, p_description text,
  p_is_anonymous boolean default true, p_reporter_name text default null, p_contact text default null,
  p_is_urgent boolean default false, p_involves_officials boolean default false
) returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_cat public.complaint_category;
  v_anon boolean := coalesce(p_is_anonymous, true);
  v_subject text := nullif(btrim(p_subject), '');
  v_desc text := nullif(btrim(p_description), '');
  v_name text := case when coalesce(p_is_anonymous, true) then null else nullif(btrim(p_reporter_name), '') end;
  v_contact text := case when coalesce(p_is_anonymous, true) then null else nullif(btrim(p_contact), '') end;
  v_config public.app_config%rowtype;
  v_ticket text; v_now timestamptz; v_min integer;
begin
  if p_category is null or p_category not in ('jurusan', 'himpunan', 'pribadi') then
    return jsonb_build_object('ok', false, 'error', 'Pilih kategori aduan.');
  end if;
  v_cat := p_category::public.complaint_category;
  if v_cat = 'pribadi' then v_subject := coalesce(v_subject, 'Cerita pribadi'); v_min := 10; else v_min := 20; end if;
  if v_subject is null or char_length(v_subject) not between 5 and 120 then
    return jsonb_build_object('ok', false, 'error', 'Judul harus 5–120 karakter.');
  end if;
  if v_desc is null or char_length(v_desc) not between v_min and 5000 then
    return jsonb_build_object('ok', false, 'error', format('Isi aduan harus %s–5000 karakter.', v_min));
  end if;
  if v_name is not null and char_length(v_name) not between 2 and 100 then
    return jsonb_build_object('ok', false, 'error', 'Nama harus 2–100 karakter.');
  end if;
  if v_contact is not null and char_length(v_contact) not between 3 and 200 then
    return jsonb_build_object('ok', false, 'error', 'Kontak harus 3–200 karakter.');
  end if;

  perform pg_advisory_xact_lock(71312001);
  v_now := clock_timestamp();
  select * into v_config from public.app_config where id = true;
  if (select count(*) from public.complaints where created_at >= v_now - interval '1 minute') >= v_config.submit_per_minute
    or (select count(*) from public.complaints where created_at >= v_now - interval '1 hour') >= v_config.submit_per_hour then
    return jsonb_build_object('ok', false, 'error', 'Terlalu banyak aduan saat ini. Coba lagi nanti.');
  end if;

  v_ticket := 'SI-' || upper(replace(gen_random_uuid()::text, '-', ''));
  insert into public.complaints (ticket_code, category, subject, description, is_anonymous, reporter_name, contact,
                                 is_urgent, involves_officials, created_at, updated_at)
  values (v_ticket, v_cat, v_subject, v_desc, v_anon, v_name, v_contact,
          (v_cat = 'pribadi' and coalesce(p_is_urgent, false)),
          (v_cat = 'himpunan' and coalesce(p_involves_officials, false)), v_now, v_now);
  return jsonb_build_object('ok', true, 'ticket_code', v_ticket);
end; $$;

create or replace function public.get_ticket_status(p_ticket_code text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_minute timestamptz := date_trunc('minute', now());
  v_attempts integer; v_limit integer; v_result jsonb;
begin
  delete from public.status_attempts where minute_start < v_minute - interval '1 day';
  insert into public.status_attempts (minute_start, attempts) values (v_minute, 1)
  on conflict (minute_start) do update set attempts = public.status_attempts.attempts + 1
  returning attempts into v_attempts;
  select status_per_minute into v_limit from public.app_config where id = true;
  if v_attempts > v_limit then
    return jsonb_build_object('ok', false, 'error', 'Pengecekan status terlalu sering. Coba lagi sebentar.');
  end if;
  if p_ticket_code is null or p_ticket_code !~ '^SI-[0-9A-F]{32}$' then
    return jsonb_build_object('ok', false, 'error', 'Kode tiket tidak ditemukan.');
  end if;
  select jsonb_build_object('ok', true, 'ticket_code', c.ticket_code, 'subject', c.subject, 'category', c.category,
    'status', c.status, 'created_at', c.created_at, 'updated_at', c.updated_at,
    'replies', coalesce((select jsonb_agg(jsonb_build_object('body', r.body, 'created_at', r.created_at) order by r.created_at)
                         from public.complaint_replies r where r.complaint_id = c.id and r.is_public), '[]'::jsonb))
  into v_result from public.complaints c where c.ticket_code = p_ticket_code;
  return coalesce(v_result, jsonb_build_object('ok', false, 'error', 'Kode tiket tidak ditemukan.'));
end; $$;

drop function if exists public.update_complaint_status(uuid, text, text);
create or replace function public.update_complaint(
  p_id uuid, p_status text, p_theme text, p_is_urgent boolean, p_involves_officials boolean
) returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_cat public.complaint_category; v_theme text := nullif(btrim(p_theme), '');
begin
  select category into v_cat from public.complaints where id = p_id;
  if v_cat is null or not public.can_manage(v_cat) then
    return jsonb_build_object('ok', false, 'error', 'Akses ditolak.');
  end if;
  if p_status is null or p_status not in ('baru', 'menunggu_rapat', 'diproses', 'dibahas', 'selesai') then
    return jsonb_build_object('ok', false, 'error', 'Status tidak valid.');
  end if;
  if v_theme is not null and char_length(v_theme) > 60 then
    return jsonb_build_object('ok', false, 'error', 'Tema maksimal 60 karakter.');
  end if;
  update public.complaints set status = p_status::public.complaint_status, theme = v_theme,
    is_urgent = coalesce(p_is_urgent, false), involves_officials = coalesce(p_involves_officials, false), updated_at = now()
  where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end; $$;

create or replace function public.add_reply(p_complaint_id uuid, p_body text, p_is_public boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v_cat public.complaint_category; v_body text := nullif(btrim(p_body), '');
begin
  select category into v_cat from public.complaints where id = p_complaint_id;
  if v_cat is null or not public.can_manage(v_cat) then
    return jsonb_build_object('ok', false, 'error', 'Akses ditolak.');
  end if;
  if v_body is null or char_length(v_body) > 2000 then
    return jsonb_build_object('ok', false, 'error', 'Balasan harus 1–2000 karakter.');
  end if;
  insert into public.complaint_replies (complaint_id, body, is_public, created_by)
  values (p_complaint_id, v_body, coalesce(p_is_public, false), (select auth.uid()));
  update public.complaints set updated_at = now() where id = p_complaint_id;
  return jsonb_build_object('ok', true);
end; $$;

create or replace function public.delete_complaint(p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  if coalesce(public.admin_role(), '') <> 'owner' then
    return jsonb_build_object('ok', false, 'error', 'Hanya owner yang boleh menghapus.');
  end if;
  delete from public.complaints where id = p_id;
  return jsonb_build_object('ok', true);
end; $$;

revoke all on public.complaint_replies from anon, authenticated;
grant select on public.complaint_replies to authenticated;
revoke all on function public.admin_role() from public;
revoke all on function public.can_manage(public.complaint_category) from public;
revoke all on function public.submit_complaint(text, text, text, boolean, text, text, boolean, boolean) from public;
revoke all on function public.get_ticket_status(text) from public;
revoke all on function public.update_complaint(uuid, text, text, boolean, boolean) from public;
revoke all on function public.add_reply(uuid, text, boolean) from public;
revoke all on function public.delete_complaint(uuid) from public;
grant execute on function public.admin_role() to authenticated;
grant execute on function public.can_manage(public.complaint_category) to authenticated;
grant execute on function public.submit_complaint(text, text, text, boolean, text, text, boolean, boolean) to anon, authenticated;
grant execute on function public.get_ticket_status(text) to anon, authenticated;
grant execute on function public.update_complaint(uuid, text, text, boolean, boolean) to authenticated;
grant execute on function public.add_reply(uuid, text, boolean) to authenticated;
grant execute on function public.delete_complaint(uuid) to authenticated;

-- Beri role mental_health ke orang yang dipercaya (hanya melihat kategori pribadi):
-- insert into public.admins (user_id, role) values ('UUID', 'mental_health') on conflict (user_id) do update set role = excluded.role;

commit;

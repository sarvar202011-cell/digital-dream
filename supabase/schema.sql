-- =====================================================================
-- Digital Dream — Supabase maʼlumotlar bazasi sxemasi
--
-- Qanday ishlatiladi:
--   1) Supabase → Authentication → Users → "Add user": administrator
--      email va parolini kiriting ("Auto Confirm User" belgilangan boʻlsin).
--   2) Supabase → SQL Editor → shu faylni toʻliq joylab, "Run" bosing.
--      Oxirgi qadam 1-bosqichda yaratilgan foydalanuvchini administrator qiladi.
--   3) Authentication → Sign In / Providers → Email: "Confirm email" ni oʻchiring.
--
-- Faylni qayta ishga tushirish xavfsiz: mavjud jadval va maʼlumotlar saqlanadi.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Jadvallar ----------

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null default '',
  phone      text,
  email      text,
  role       text not null default 'student' check (role in ('admin', 'student')),
  created_at date not null default current_date
);

-- Telefon raqami oxirgi 9 raqami boʻyicha yagona ("+998 90 123 45 67" = "901234567")
create unique index if not exists profiles_phone_key
  on public.profiles (right(regexp_replace(phone, '\D', '', 'g'), 9))
  where phone is not null and phone <> '';

create table if not exists public.courses (
  id    text primary key,
  title text not null
);

insert into public.courses (id, title) values
  ('c1', 'CyberSecurity'),
  ('c2', 'Kompyuter savodxonligi')
on conflict (id) do nothing;

create table if not exists public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  course_id   text not null references public.courses (id),
  teacher     text not null,
  days        smallint[] not null,
  time        text not null,
  student_ids uuid[] not null default '{}',
  created_at  date not null default current_date
);

create unique index if not exists groups_name_key on public.groups (lower(name));

create table if not exists public.attendance (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  date       date not null,
  status     text not null check (status in ('keldi', 'kelmadi', 'sababli')),
  unique (group_id, student_id, date)
);

create table if not exists public.payments (
  id                uuid primary key default gen_random_uuid(),
  student_id        uuid not null references public.profiles (id) on delete cascade,
  group_id          uuid references public.groups (id) on delete set null,
  amount            integer not null check (amount > 0),
  paid_date         date,
  next_payment_date date not null,
  status            text not null check (status in ('tolangan', 'kutilmoqda', 'kechikkan')),
  note              text,
  -- Qaysi muddat uchun "toʻlov kechikdi" xati yuborilgan (api/cron-overdue.ts)
  overdue_notified_for date
);

create table if not exists public.applications (
  id         uuid primary key default gen_random_uuid(),
  full_name  text not null,
  phone      text not null,
  course_id  text not null references public.courses (id),
  email      text,
  comment    text,
  user_id    uuid references public.profiles (id) on delete set null,
  created_at date not null default current_date,
  status     text not null default 'yangi' check (status in ('yangi', 'qabul_qilindi', 'rad_etildi'))
);

-- Administrator oʻquvchiga kabinet ochishdan oldin shu yerga uning raqamini yozadi.
-- Taklifsiz hisobga profil berilmaydi: saytdan oʻzicha roʻyxatdan oʻtib boʻlmaydi.
create table if not exists public.student_invites (
  phone_key  text primary key,
  created_at timestamptz not null default now()
);

-- Avvalgi versiyadan yangilash uchun (jadvallar allaqachon boʻlsa)
alter table public.applications add column if not exists email text;
alter table public.payments add column if not exists overdue_notified_for date;

create index if not exists attendance_student_idx on public.attendance (student_id);
create index if not exists payments_student_idx on public.payments (student_id);
create index if not exists applications_user_idx on public.applications (user_id);

-- ---------- Yordamchi funksiyalar ----------

-- Joriy foydalanuvchi administratormi?
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Joriy foydalanuvchi telefonining oxirgi 9 raqami (arizalarni koʻrsatish uchun)
create or replace function public.my_phone_key()
returns text
language sql stable security definer set search_path = public
as $$
  select right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 9) from public.profiles where id = auth.uid();
$$;

-- Yangi hisob uchun profil. Faqat administrator taklif qilgan raqamga (student_invites)
-- "student" profili beriladi; taklifsiz roʻyxatdan oʻtish rad etiladi.
-- Telefonsiz hisoblar (Supabase panelida yaratilgan) profilsiz qoladi — administrator
-- ularni shu fayl oxiridagi SQL bilan tayinlaydi.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  key text;
begin
  if not (meta ? 'phone') then
    return new;
  end if;
  key := right(regexp_replace(meta ->> 'phone', '\D', '', 'g'), 9);
  delete from public.student_invites where phone_key = key;
  if not found then
    raise exception 'Kabinetni faqat administrator ochadi' using errcode = '42501';
  end if;
  insert into public.profiles (id, full_name, phone, email, role, created_at)
  values (
    new.id,
    coalesce(nullif(meta ->> 'full_name', ''), ''),
    nullif(meta ->> 'phone', ''),
    -- Texnik email (telefon raqamidan) saqlanmaydi, faqat oʻquvchi bergan haqiqiy email
    nullif(meta ->> 'email', ''),
    'student',
    coalesce((meta ->> 'created_at')::date, current_date)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Kirish: "admin" yoki profildagi email → Supabase Auth dagi email.
create or replace function public.auth_email(p_login text)
returns text
language sql stable security definer set search_path = public
as $$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where (lower(trim(p_login)) = 'admin' and p.role = 'admin')
     or (position('@' in p_login) > 0 and lower(p.email) = lower(trim(p_login)))
  order by (p.role = 'admin') desc, p.created_at
  limit 1;
$$;

-- Oʻquvchini butunlay oʻchirish (profil, davomat, toʻlovlar, kirish hisobi)
create or replace function public.delete_student(p_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Bu amal uchun ruxsat yoʻq' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles where id = p_id and role = 'admin') then
    raise exception 'Administratorni oʻchirib boʻlmaydi';
  end if;
  update public.groups set student_ids = array_remove(student_ids, p_id) where p_id = any (student_ids);
  delete from auth.users where id = p_id;
end;
$$;

-- Oʻquvchiga yangi parol (unutgan boʻlsa). Faqat administrator; oʻquvchining
-- boshqa qurilmalardagi sessiyalari yopiladi.
create or replace function public.set_student_password(p_id uuid, p_password text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Bu amal uchun ruxsat yoʻq' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = p_id and role = 'student') then
    raise exception 'Oʻquvchi topilmadi';
  end if;
  if length(coalesce(p_password, '')) < 6 then
    raise exception 'Parol kamida 6 ta belgidan iborat boʻlsin';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
         updated_at = now()
   where id = p_id;
  delete from auth.sessions where user_id = p_id;
end;
$$;

revoke all on function public.delete_student(uuid) from public, anon;
grant execute on function public.delete_student(uuid) to authenticated;
revoke all on function public.set_student_password(uuid, text) from public, anon;
grant execute on function public.set_student_password(uuid, text) to authenticated;
grant execute on function public.auth_email(text) to anon, authenticated;

-- ---------- Ruxsatlar (Row Level Security) ----------

-- Jadvallarga kirish huquqi; qaysi qatorni kim koʻrishi quyidagi siyosatlarda
grant usage on schema public to anon, authenticated;
grant select on public.courses, public.groups to anon;
grant insert on public.applications to anon;
grant select, insert, update, delete on
  public.profiles, public.courses, public.groups, public.attendance, public.payments, public.applications,
  public.student_invites
  to authenticated;

alter table public.profiles     enable row level security;
alter table public.courses      enable row level security;
alter table public.groups       enable row level security;
alter table public.attendance   enable row level security;
alter table public.payments     enable row level security;
alter table public.applications enable row level security;
alter table public.student_invites enable row level security;

drop policy if exists "profiles: oʻzi yoki admin oʻqiydi" on public.profiles;
create policy "profiles: oʻzi yoki admin oʻqiydi" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles: admin tahrirlaydi" on public.profiles;
create policy "profiles: admin tahrirlaydi" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "courses: hamma oʻqiydi" on public.courses;
create policy "courses: hamma oʻqiydi" on public.courses for select using (true);

-- Guruhlar va dars jadvali saytda hammaga koʻrinadi
drop policy if exists "groups: hamma oʻqiydi" on public.groups;
create policy "groups: hamma oʻqiydi" on public.groups for select using (true);
drop policy if exists "groups: admin yozadi" on public.groups;
create policy "groups: admin yozadi" on public.groups
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "attendance: oʻzi yoki admin oʻqiydi" on public.attendance;
create policy "attendance: oʻzi yoki admin oʻqiydi" on public.attendance
  for select using (student_id = auth.uid() or public.is_admin());
drop policy if exists "attendance: admin yozadi" on public.attendance;
create policy "attendance: admin yozadi" on public.attendance
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "payments: oʻzi yoki admin oʻqiydi" on public.payments;
create policy "payments: oʻzi yoki admin oʻqiydi" on public.payments
  for select using (student_id = auth.uid() or public.is_admin());
drop policy if exists "payments: admin yozadi" on public.payments;
create policy "payments: admin yozadi" on public.payments
  for all using (public.is_admin()) with check (public.is_admin());

-- Arizani saytdan istalgan kishi qoldira oladi (faqat "yangi" holatda)
drop policy if exists "applications: hamma yuboradi" on public.applications;
create policy "applications: hamma yuboradi" on public.applications
  for insert with check (status = 'yangi' and (user_id is null or user_id = auth.uid()));
drop policy if exists "applications: oʻzi yoki admin oʻqiydi" on public.applications;
create policy "applications: oʻzi yoki admin oʻqiydi" on public.applications
  for select using (
    public.is_admin()
    or user_id = auth.uid()
    or (auth.uid() is not null and right(regexp_replace(phone, '\D', '', 'g'), 9) = public.my_phone_key())
  );
drop policy if exists "applications: admin tahrirlaydi" on public.applications;
create policy "applications: admin tahrirlaydi" on public.applications
  for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "applications: admin oʻchiradi" on public.applications;
create policy "applications: admin oʻchiradi" on public.applications
  for delete using (public.is_admin());

drop policy if exists "student_invites: faqat admin" on public.student_invites;
create policy "student_invites: faqat admin" on public.student_invites
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Administrator ----------
-- Bazada hali administrator boʻlmasa, Authentication → Users dagi ENG BIRINCHI
-- foydalanuvchi administrator qilinadi (yangi loyihada bu siz yaratgan hisob).
-- Administrator bor boʻlsa, bu qadam hech narsa qilmaydi.
--
-- Keyinroq yana admin qoʻshish: Authentication → Users → Add user, soʻng:
--   insert into public.profiles (id, full_name, email, role)
--   select id, 'Administrator', email, 'admin' from auth.users where email = 'yangi@email.uz'
--   on conflict (id) do update set role = 'admin';
insert into public.profiles (id, full_name, email, role, created_at)
select u.id, 'Administrator', u.email, 'admin', current_date
from auth.users u
where not exists (select 1 from public.profiles where role = 'admin')
order by u.created_at
limit 1
on conflict (id) do update set role = 'admin';
